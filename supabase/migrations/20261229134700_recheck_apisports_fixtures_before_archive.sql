-- The midpoint run covers the time left before the next ordinary refresh,
-- with ten minutes for dispatch delay. It uses the existing provider budget.
create function private.expiring_apisports_events()
returns table (event_id uuid, starts_at timestamptz)
language sql stable set search_path = '' as $$
  select e.id, e.starts_at
  from private.event_reconciliation_queue q
  join public.events e on e.id = q.event_id
  where e.provider_key = 'apisports' and e.provider_event_id = q.external_id
    and e.provider_event_id ~ '^(baseball|basketball|handball|hockey|nfl|rugby):[0-9]+$'
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and e.status in ('scheduled', 'postponed') and q.outcome in ('pending', 'unconfirmed', 'postponed')
    and not (e.status = 'scheduled' and q.outcome = 'unconfirmed' and q.attempts >= 3)
    and e.starts_at >= now() - interval '45 days'
    and e.starts_at < now() - interval '45 days' + interval '3 hours 10 minutes'
    and q.next_attempt_at <= now() and (q.lease_until is null or q.lease_until < now());
$$;

revoke all on function private.expiring_apisports_events() from public, anon, authenticated;

create function public.claim_expiring_apisports_reconciliations()
returns table (event_id uuid, external_id text, lease uuid)
language sql security definer set search_path = '' as $$
  with due as (
    select q.event_id
    from private.expiring_apisports_events() e
    join private.event_reconciliation_queue q on q.event_id = e.event_id
    where q.next_attempt_at <= now() and (q.lease_until is null or q.lease_until < now())
    order by e.starts_at, q.attempts, q.event_id
    for update of q skip locked limit 4
  )
  update private.event_reconciliation_queue q
  set lease = extensions.gen_random_uuid(), lease_until = now() + interval '3 minutes',
      last_attempt_at = now(), attempts = q.attempts + 1
  from due where q.event_id = due.event_id
  returning q.event_id, q.external_id, q.lease;
$$;

revoke all on function public.claim_expiring_apisports_reconciliations() from public, anon, authenticated;
grant execute on function public.claim_expiring_apisports_reconciliations() to service_role;

select cron.schedule('reconcile-expiring-apisports', '57 3,9,15,21 * * *', $job$
  select private.enqueue_hydration(
    'provider-hydrate-apisports', '{"reconcile_only":true,"expiring_only":true}'::jsonb
  )
  where exists (select 1 from private.expiring_apisports_events())
    and (
      select count(*) from public.maintenance_hydration_requests
      where worker = 'provider-hydrate-apisports'
        and created_at >= date_trunc('day', now(), 'UTC')
    ) < 8 - floor((23 - extract(hour from now() at time zone 'UTC')) / 6);
$job$);

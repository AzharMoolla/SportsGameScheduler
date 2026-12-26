-- Keep the existing four requests per run. Spend them on live flags, first checks,
-- and recent games before repeatedly querying old scheduled listings.
create or replace function public.claim_event_reconciliations()
returns table(event_id uuid,external_id text,lease uuid)
language plpgsql security definer set search_path='' as $$
begin
  -- If a game was moved, let it enter the queue afresh after its new start.
  delete from private.event_reconciliation_queue q using public.events e
  where q.event_id=e.id and (q.lease_until is null or q.lease_until<now())
    and (e.provider_event_id is distinct from q.external_id or e.starts_at>=now()-interval '48 hours');

  insert into private.event_reconciliation_queue(event_id,external_id)
  select e.id,e.provider_event_id from public.events e
  where e.provider_key='apisports' and e.visibility='public' and e.custom_league_id is null
    and e.canonical_event_id is null and e.provider_event_id ~ '^(baseball|basketball|handball|hockey|nfl|rugby):[0-9]+$'
    and e.status in ('scheduled','live') and e.starts_at<now()-interval '48 hours'
    and (e.status='live' or e.starts_at>now()-interval '30 days')
    and not exists(select 1 from private.event_reconciliation_queue q where q.event_id=e.id)
  order by (e.status='live') desc,e.starts_at desc,e.id limit 200
  on conflict do nothing;

  update private.event_reconciliation_queue q set outcome='resolved',lease=null,lease_until=null
  from public.events e where e.id=q.event_id and q.outcome<>'resolved'
    and (e.status in ('finished','cancelled','postponed') or e.canonical_event_id is not null);

  update private.event_reconciliation_queue q
  set outcome='archived_unconfirmed',lease=null,lease_until=null
  from public.events e
  where e.id=q.event_id and e.status='scheduled'
    and q.outcome not in ('resolved','archived_unconfirmed')
    and (q.lease_until is null or q.lease_until<now())
    and (e.starts_at<now()-interval '45 days' or (q.attempts>=3 and q.outcome='unconfirmed'));

  return query
  with due as (
    select q.event_id from private.event_reconciliation_queue q join public.events e on e.id=q.event_id
    where (q.outcome not in ('resolved','archived_unconfirmed') or
           (q.outcome='archived_unconfirmed' and e.status='live'))
      and e.status in ('scheduled','live') and e.visibility='public' and e.provider_key='apisports'
      and e.canonical_event_id is null and e.custom_league_id is null and e.provider_event_id=q.external_id
      and e.starts_at<now()-interval '48 hours' and q.next_attempt_at<=now()
      and (q.lease_until is null or q.lease_until<now())
    order by (e.status='live') desc,(q.outcome='pending') desc,
      case when e.starts_at>=now()-interval '7 days' then 0 else 1 end,
      q.next_attempt_at,q.event_id
    for update of q skip locked limit 4
  )
  update private.event_reconciliation_queue q
  set lease=extensions.gen_random_uuid(),lease_until=now()+interval '3 minutes',
      last_attempt_at=now(),attempts=q.attempts+1
  from due where q.event_id=due.event_id
  returning q.event_id,q.external_id,q.lease;
end $$;

revoke all on function public.claim_event_reconciliations() from public,anon,authenticated;
grant execute on function public.claim_event_reconciliations() to service_role;

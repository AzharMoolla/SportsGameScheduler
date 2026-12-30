-- Give the oldest due fixture one of the existing claim slots before archive.
create or replace function public.claim_event_reconciliations()
returns table(event_id uuid,external_id text,lease uuid)
language plpgsql security definer set search_path='' as $$
begin
  -- If a game was moved, let it enter the queue afresh after its new start.
  delete from private.event_reconciliation_queue q using public.events e
  where q.event_id=e.id and (q.lease_until is null or q.lease_until<now())
    and (e.provider_event_id is distinct from q.external_id or e.starts_at>=now()-interval '48 hours');

  insert into private.event_reconciliation_queue(event_id,external_id,outcome,next_attempt_at)
  select e.id,e.provider_event_id,
    case when e.status='postponed' then 'postponed' else 'pending' end,
    case when e.status='postponed' then coalesce(e.last_checked_at,e.starts_at)+interval '7 days' else now() end
  from public.events e
  where e.provider_key='apisports' and e.visibility='public' and e.custom_league_id is null
    and e.canonical_event_id is null and e.provider_event_id ~ '^(baseball|basketball|handball|hockey|nfl|rugby):[0-9]+$'
    and e.status in ('scheduled','live','postponed') and e.starts_at<now()-interval '48 hours'
    and (e.status='live' or e.starts_at>=now()-interval '45 days')
    and not exists(select 1 from private.event_reconciliation_queue q where q.event_id=e.id)
  order by (e.status='live') desc,e.starts_at desc,e.id limit 200
  on conflict do nothing;

  update private.event_reconciliation_queue q set outcome='resolved',lease=null,lease_until=null
  from public.events e where e.id=q.event_id and q.outcome<>'resolved'
    and (e.status in ('finished','cancelled') or e.canonical_event_id is not null);

  -- Previously, a postponement closed recovery even without a replacement date.
  update private.event_reconciliation_queue q
  set outcome='postponed',next_attempt_at=coalesce(q.last_attempt_at,e.last_checked_at,e.starts_at)+interval '7 days'
  from public.events e
  where q.event_id=e.id and q.outcome='resolved' and e.status='postponed'
    and e.provider_key='apisports' and e.provider_event_id=q.external_id and e.visibility='public'
    and e.canonical_event_id is null and e.custom_league_id is null
    and e.starts_at<now()-interval '48 hours' and e.starts_at>=now()-interval '45 days'
    and (q.lease_until is null or q.lease_until<now());

  update private.event_reconciliation_queue q
  set outcome='archived_unconfirmed',lease=null,lease_until=null
  from public.events e
  where e.id=q.event_id and e.status in ('scheduled','postponed')
    and q.outcome not in ('resolved','archived_unconfirmed')
    and (q.lease_until is null or q.lease_until<now())
    and (e.starts_at<now()-interval '45 days' or (e.status='scheduled' and q.attempts>=3 and q.outcome='unconfirmed'));

  return query
  with eligible as (
    select q.event_id, e.status = 'live' as live, q.outcome = 'pending' as first_check,
      e.starts_at, q.next_attempt_at,
      e.status <> 'live' and e.starts_at <= now() - interval '42 days' as near_archive
    from private.event_reconciliation_queue q join public.events e on e.id = q.event_id
    where (q.outcome not in ('resolved', 'archived_unconfirmed') or
           (q.outcome = 'archived_unconfirmed' and e.status = 'live'))
      and e.status in ('scheduled', 'live', 'postponed') and e.visibility = 'public' and e.provider_key = 'apisports'
      and e.canonical_event_id is null and e.custom_league_id is null and e.provider_event_id = q.external_id
      and e.starts_at < now() - interval '48 hours' and q.next_attempt_at <= now()
      and (q.lease_until is null or q.lease_until < now())
  ), ranked as (
    select eligible.*, row_number() over (
      partition by eligible.live, eligible.first_check
      order by (eligible.first_check and eligible.starts_at >= now() - interval '7 days') desc,
        case when not eligible.live and eligible.starts_at <= now() - interval '42 days'
          then eligible.starts_at end asc nulls last,
        eligible.next_attempt_at, eligible.event_id
    ) as within_group,
    row_number() over (
      partition by eligible.near_archive
      order by eligible.starts_at, eligible.next_attempt_at, eligible.event_id
    ) as archive_priority
    from eligible
  ), due as (
    select q.event_id
    from ranked r
    join private.event_reconciliation_queue q on q.event_id = r.event_id
    where (q.lease_until is null or q.lease_until < now())
      and q.next_attempt_at <= now() and q.outcome <> 'resolved'
    order by r.live desc,
      case when r.near_archive and r.archive_priority = 1 then 0
        when r.first_check and r.within_group <= 2 then 1
        when not r.first_check and r.within_group = 1 then 2
        when r.first_check then 3 else 4 end,
      r.within_group, q.event_id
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

-- Recheck recent postponements at most weekly when the provider confirms no new date.
-- Reuse the due retry slot and existing four-request limit, with a 45-day age cutoff.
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
    and (e.status='live' or e.starts_at>now()-interval '30 days')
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
      e.starts_at, q.next_attempt_at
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
        eligible.next_attempt_at, eligible.event_id
    ) as within_group
    from eligible
  ), due as (
    select q.event_id
    from ranked r
    join private.event_reconciliation_queue q on q.event_id = r.event_id
    where (q.lease_until is null or q.lease_until < now())
      and q.next_attempt_at <= now() and q.outcome <> 'resolved'
    order by r.live desc,
      case when r.first_check and r.within_group <= 3 then 0
        when not r.first_check and r.within_group = 1 then 1
        when r.first_check then 2 else 3 end,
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

create or replace function public.finish_event_reconciliation(
  p_event_id uuid,p_lease uuid,p_outcome text,p_observation jsonb default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare q private.event_reconciliation_queue; retry_at timestamptz; confirmed boolean;
  fixture public.events; observed_starts_at timestamptz; moved integer; observed_status text;
begin
  if p_outcome is null or p_outcome<>all(array['confirmed','rescheduled','unconfirmed','provider_rejected','request_failed','budget_exhausted','deferred']) then
    raise exception 'Invalid reconciliation outcome';
  end if;
  select * into q from private.event_reconciliation_queue where event_id=p_event_id for update;
  if not found or p_lease is null or q.lease is null or q.lease_until is null or
    q.lease is distinct from p_lease or q.lease_until<now() then return false; end if;
  -- Lock in queue-first order and recheck after a concurrent date import.
  select e.* into fixture from public.events e where e.id=q.event_id for update;
  if fixture.provider_key is distinct from 'apisports' or fixture.provider_event_id is distinct from q.external_id
    or fixture.visibility is distinct from 'public' or fixture.canonical_event_id is not null
    or fixture.custom_league_id is not null or fixture.status not in ('scheduled','live','postponed')
    or fixture.starts_at is null or fixture.starts_at>=now()-interval '48 hours' then
    update private.event_reconciliation_queue
      set outcome='resolved',lease=null,lease_until=null where event_id=q.event_id;
    return true;
  end if;

  confirmed:=p_outcome='confirmed';
  observed_status:=p_observation->>'status';
  observed_starts_at:=(p_observation->>'source_starts_at')::timestamptz;
  if confirmed and observed_status='finished' and fixture.starts_at_tbd
    and (fixture.metadata ? 'official_schedule_window' or fixture.metadata ? 'official_postponement')
    and (observed_starts_at is null or observed_starts_at=fixture.starts_at) then
    confirmed:=false;
    p_outcome:='unconfirmed';
  end if;
  if p_outcome='rescheduled' or (
    confirmed and p_observation->>'status'='finished'
    and observed_starts_at is distinct from fixture.starts_at and observed_starts_at is not null
  ) then
    if p_observation->>'external_id' is distinct from q.external_id
      or (p_outcome='rescheduled' and p_observation->>'status' is distinct from 'scheduled') then
      raise exception 'Moved date requires a matching fixture observation';
    end if;
    select public.apply_apisports_fixture_time_observations(now(), jsonb_build_array(jsonb_build_object(
      'event_id', fixture.id, 'provider_id', q.external_id, 'starts_at', observed_starts_at,
      'status', p_observation->>'status',
      'result', p_observation->'result',
      'league_id', league.id, 'home_id', home.id, 'away_id', away.id
    ))) into moved
    from public.leagues league, public.competitors home, public.competitors away
    where league.id=fixture.league_id and league.provider_key='apisports'
      and league.provider_league_id=p_observation->>'provider_league_id'
      and home.id=fixture.home_competitor_id and home.provider_key='apisports'
      and home.provider_competitor_id=p_observation->>'home_provider_id'
      and away.id=fixture.away_competitor_id and away.provider_key='apisports'
      and away.provider_competitor_id=p_observation->>'away_provider_id';

    if moved=1 then
      update public.provider_event_sources set raw_payload=p_observation->'raw_payload',
        metadata=coalesce(metadata,'{}'::jsonb)||'{"recovery_query":"id"}'::jsonb
      where provider_key='apisports' and external_id=q.external_id and event_id=fixture.id
        and p_observation ? 'raw_payload';
      update private.event_reconciliation_queue
        set outcome='resolved',lease=null,lease_until=null where event_id=q.event_id;
      return true;
    end if;
    confirmed:=false;
    p_outcome:='unconfirmed';
  end if;
  if confirmed then
    if p_observation->>'external_id' is distinct from q.external_id or
       coalesce(p_observation->>'status','')<>all(array['finished','cancelled','postponed']) then
      raise exception 'Unconfirmed result cannot close a fixture';
    end if;
    update public.events e set status=observed_status,
      metadata=(coalesce(e.metadata,'{}'::jsonb)-'reconciliation') ||
        case when p_observation ? 'result' then jsonb_build_object('result',p_observation->'result') else '{}'::jsonb end,
      last_checked_at=now(),version=e.version+case
        when e.status is distinct from observed_status
          or (p_observation ? 'result' and e.metadata->'result' is distinct from p_observation->'result') then 1
        else 0 end
    where e.id=q.event_id and e.provider_key='apisports' and e.provider_event_id=q.external_id
      and e.canonical_event_id is null and e.custom_league_id is null
      and e.status in ('scheduled','live','postponed');
    if not found then return false; end if;
    update public.provider_event_sources set status=p_observation->>'status',last_seen_at=now(),
      raw_payload=p_observation->'raw_payload',metadata=coalesce(metadata,'{}'::jsonb)||'{"recovery_query":"id"}'::jsonb
    where provider_key='apisports' and external_id=q.external_id and p_observation ? 'raw_payload';
  end if;
  retry_at:=now()+case
    when p_outcome in ('deferred','budget_exhausted') then interval '1 hour'
    when p_outcome='provider_rejected' or (confirmed and observed_status='postponed') then interval '7 days'
    when fixture.status='postponed' then interval '24 hours'
    when q.attempts<3 then interval '6 hours'
    else interval '24 hours' end;
  update private.event_reconciliation_queue set outcome=case
      when confirmed and observed_status='postponed' then 'postponed'
      when confirmed then 'resolved'
      else p_outcome end,
    next_attempt_at=retry_at,lease=null,lease_until=null where event_id=q.event_id;
  if not confirmed and p_outcome not in ('deferred','budget_exhausted') then
    update public.events e set metadata=coalesce(e.metadata,'{}'::jsonb)||jsonb_build_object('reconciliation',jsonb_build_object(
      'state','unconfirmed','outcome',p_outcome,'last_attempt_at',now(),'next_attempt_at',retry_at))
    where e.id=q.event_id and e.status in ('scheduled','live');
  end if;
  return true;
end $$;

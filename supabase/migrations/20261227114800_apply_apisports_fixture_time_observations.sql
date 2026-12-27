-- A new date for a known API-Sports fixture keeps the existing event identity.
create or replace function public.apply_apisports_fixture_time_observations(
  p_observed_at timestamptz,
  p_observations jsonb
)
returns integer
language sql
set search_path = ''
as $$
  with candidates as (
    select observation.*, count(*) over (partition by observation.event_id) as identity_count
    from jsonb_to_recordset(p_observations) as observation(
      event_id uuid, provider_id text, starts_at timestamptz, status text,
      league_id uuid, home_id uuid, away_id uuid, result jsonb
    )
  ), eligible as materialized (
    select c.*, e.starts_at as old_starts_at, e.status as old_status
    from candidates c
    join public.events e on e.id = c.event_id and e.provider_event_id = c.provider_id
      and e.league_id = c.league_id and e.home_competitor_id = c.home_id and e.away_competitor_id = c.away_id
    join public.event_external_ids x on x.event_id = e.id and x.provider_key = 'apisports'
      and x.external_id = c.provider_id
    where c.identity_count = 1 and isfinite(p_observed_at) and isfinite(c.starts_at)
      and (
        c.status = 'scheduled' and c.starts_at > p_observed_at and c.result is null
        or c.status = 'finished' and c.starts_at <= p_observed_at and jsonb_typeof(c.result) = 'object'
          and c.result->>'source' = 'apisports'
          and jsonb_typeof(c.result->'home_score') = 'number' and jsonb_typeof(c.result->'away_score') = 'number'
      )
      and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
      and e.provider_key = 'apisports' and e.status in ('scheduled', 'postponed')
      and e.starts_at is distinct from c.starts_at
      and (e.last_checked_at is null or e.last_checked_at <= p_observed_at)
      and nullif(e.metadata->>'result_source_url', '') is null
      and (
        e.metadata#>>'{official_postponement,replacement_start}' is null
        or e.metadata#>>'{official_postponement,replacement_start}' = to_jsonb(c.starts_at)#>>'{}'
      )
    for update of e
  ), updated as (
    update public.events e
    set starts_at = c.starts_at, starts_at_tbd = false, status = c.status,
      metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation' - 'official_postponement')
        || case when c.result is null then '{}'::jsonb else jsonb_build_object('result', c.result) end,
      version = e.version + 1, last_checked_at = p_observed_at, updated_at = now()
    from eligible c
    where e.id = c.event_id
    returning e.id, e.starts_at, e.status, c.provider_id, c.old_status, c.old_starts_at
  ), recorded_history as (
    insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
    select id, old_status, status, old_starts_at, starts_at, 'apisports_schedule' from updated
  ), recorded_source as (
    update public.provider_event_sources s
    set starts_at = u.starts_at, status = u.status, last_seen_at = p_observed_at
    from updated u
    where s.event_id = u.id and s.provider_key = 'apisports' and s.external_id = u.provider_id
      and s.last_seen_at <= p_observed_at
  )
  select count(*)::integer from updated
$$;

revoke all on function public.apply_apisports_fixture_time_observations(timestamptz,jsonb) from public, anon, authenticated;
grant execute on function public.apply_apisports_fixture_time_observations(timestamptz,jsonb) to service_role;

-- A stale scheduled snapshot cannot reopen an independently verified postponement.
create or replace function public.apply_apisports_result_observations(
  p_observed_at timestamptz,
  p_observations jsonb
)
returns integer
language sql
set search_path = ''
as $$
  with candidates as (
    select observation.*, count(*) over (partition by observation.event_id) as identity_count
    from jsonb_to_recordset(p_observations)
      as observation(event_id uuid, status text, result jsonb)
  ), updated as (
    update public.events e
    set status = c.status,
      metadata = case
        when c.status in ('finished', 'cancelled', 'postponed') then e.metadata - 'reconciliation'
        else e.metadata
      end || case when c.result is null then '{}'::jsonb else jsonb_build_object('result', c.result) end,
      version = e.version + 1,
      last_checked_at = p_observed_at
    from candidates c
    where e.id = c.event_id and c.identity_count = 1
      and isfinite(p_observed_at)
      and c.status in ('scheduled', 'live', 'finished', 'cancelled', 'postponed')
      and (c.result is null or jsonb_typeof(c.result) = 'object' and c.result->>'source' = 'apisports')
      and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
      and e.provider_key in ('thesportsdb', 'apisports', 'pandascore', 'openf1', 'apisports_f1', 'ics')
      and (e.last_checked_at is null or e.last_checked_at <= p_observed_at)
      and (e.status <> 'finished' or c.status = 'finished' and nullif(e.metadata->>'result_source_url', '') is null)
      and (e.status <> 'postponed' or c.status <> 'scheduled' or e.metadata->'official_postponement' is null)
      and (e.status is distinct from c.status or c.result is not null and e.metadata->'result' is distinct from c.result)
    returning e.id
  )
  select count(*)::integer from updated
$$;

revoke all on function public.apply_apisports_result_observations(timestamptz,jsonb) from public, anon, authenticated;
grant execute on function public.apply_apisports_result_observations(timestamptz,jsonb) to service_role;

-- Reuse the date update for exact-ID recovery, without a second provider request.
create or replace function public.finish_event_reconciliation(
  p_event_id uuid,p_lease uuid,p_outcome text,p_observation jsonb default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare q private.event_reconciliation_queue; retry_at timestamptz; confirmed boolean;
  fixture public.events; observed_starts_at timestamptz; moved integer;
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
    or fixture.custom_league_id is not null or fixture.status not in ('scheduled','live')
    or fixture.starts_at>=now()-interval '48 hours' then
    update private.event_reconciliation_queue
      set outcome='resolved',lease=null,lease_until=null where event_id=q.event_id;
    return true;
  end if;

  confirmed:=p_outcome='confirmed';
  observed_starts_at:=(p_observation->>'source_starts_at')::timestamptz;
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
    update public.events e set status=p_observation->>'status',
      metadata=(coalesce(e.metadata,'{}'::jsonb)-'reconciliation') ||
        case when p_observation ? 'result' then jsonb_build_object('result',p_observation->'result') else '{}'::jsonb end,
      last_checked_at=now(),version=e.version+1
    where e.id=q.event_id and e.provider_key='apisports' and e.provider_event_id=q.external_id
      and e.canonical_event_id is null and e.custom_league_id is null
      and e.status in ('scheduled','live');
    if not found then return false; end if;
    update public.provider_event_sources set status=p_observation->>'status',last_seen_at=now(),
      raw_payload=p_observation->'raw_payload',metadata=coalesce(metadata,'{}'::jsonb)||'{"recovery_query":"id"}'::jsonb
    where provider_key='apisports' and external_id=q.external_id and p_observation ? 'raw_payload';
  end if;
  retry_at:=now()+case
    when p_outcome='provider_rejected' then interval '7 days'
    when p_outcome in ('deferred','budget_exhausted') then interval '1 hour'
    when q.attempts<3 then interval '6 hours'
    else interval '24 hours' end;
  update private.event_reconciliation_queue set outcome=case when confirmed then 'resolved' else p_outcome end,
    next_attempt_at=retry_at,lease=null,lease_until=null where event_id=q.event_id;
  if not confirmed and p_outcome not in ('deferred','budget_exhausted') then
    update public.events e set metadata=coalesce(e.metadata,'{}'::jsonb)||jsonb_build_object('reconciliation',jsonb_build_object(
      'state','unconfirmed','outcome',p_outcome,'last_attempt_at',now(),'next_attempt_at',retry_at))
    where e.id=q.event_id and e.status in ('scheduled','live');
  end if;
  return true;
end $$;

-- Use the official date or round window to qualify a provider clock.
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
    cross join lateral (
      select coalesce(e.metadata->'official_schedule_window', e.metadata->'official_postponement') as facts
    ) official
    cross join lateral (
      select coalesce(official.facts->>'window_start_local_date', official.facts->>'replacement_local_date') as first_date,
        coalesce(official.facts->>'window_end_local_date', official.facts->>'replacement_local_date') as last_date,
        official.facts->>'replacement_timezone' as zone
    ) horizon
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
      and case
        when official.facts->>'replacement_start' is not null then
          official.facts->>'replacement_start' = to_jsonb(c.starts_at)#>>'{}'
        when horizon.first_date is null then true
        when exists (select 1 from pg_catalog.pg_timezone_names tz where tz.name = horizon.zone) then
          to_char(c.starts_at at time zone horizon.zone, 'YYYY-MM-DD') between horizon.first_date and horizon.last_date
        else false
      end
    for update of e
  ), updated as (
    update public.events e
    set starts_at = c.starts_at, starts_at_tbd = false, status = c.status,
      metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation' - 'official_postponement' - 'official_schedule_window')
        || jsonb_build_object('starts_at_precision', 'exact')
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

-- Result-only snapshots cannot override a certified cancellation or an untimed round window.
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
      and (e.status <> 'cancelled' or e.metadata->'official_cancellation' is null
        or c.status = 'cancelled' and c.result is null)
      and (e.starts_at is not null or e.metadata->'official_schedule_window' is null)
      and (e.status is distinct from c.status or c.result is not null and e.metadata->'result' is distinct from c.result)
    returning e.id
  )
  select count(*)::integer from updated
$$;

revoke all on function public.apply_apisports_result_observations(timestamptz,jsonb) from public, anon, authenticated;
grant execute on function public.apply_apisports_result_observations(timestamptz,jsonb) to service_role;

-- The sanctioned competition day is the canonical entry when its provider day arrives late.
create function public.link_pdc_competition_days(p_observations jsonb)
returns table(provider_event_id text, event_id uuid)
language plpgsql
set search_path = '' as $$
begin
  if p_observations is null or jsonb_typeof(p_observations) <> 'array' then
    raise exception 'Expected an observation array';
  end if;
  if jsonb_array_length(p_observations) > 250 then
    raise exception 'Too many observations';
  end if;
  if not exists (
    select 1 from jsonb_array_elements(p_observations) as observation(row)
    where lower(observation.row->>'title') ~ '^paddy power world darts championship day[[:space:]]+(18|19|20)$'
  ) then
    return;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('silbo_pdc_world_championship_days'));

  return query
  with input as (
    select observation.*,
      count(*) over (partition by observation.provider_event_id) as observations_for_id
    from jsonb_to_recordset(p_observations) as observation(
      provider_event_id text, league_id uuid, title text, starts_at timestamptz, starts_at_tbd boolean,
      status text, checked_at timestamptz
    )
  ), matches as materialized (
    select observation.provider_event_id, official.id, observation.status, observation.checked_at,
      (observation.starts_at_tbd or observation.starts_at = official.starts_at) as compatible_clock,
      count(*) over (partition by official.id) as observations_for_day
    from input observation
    join public.events official on official.league_id = observation.league_id
      and official.provider_key = 'pdc_official' and official.visibility = 'public'
      and official.canonical_event_id is null and official.custom_league_id is null
      and regexp_replace(lower(official.title), '[[:space:]]+', ' ', 'g')
        = regexp_replace(lower(observation.title), '[[:space:]]+', ' ', 'g')
      and official.metadata #>> '{official_schedule_clock,provider_date}'
        = to_char(observation.starts_at at time zone 'Europe/London', 'YYYY-MM-DD')
    join public.leagues league on league.id = official.league_id
      and league.provider_key = 'thesportsdb' and league.provider_league_id = '4554'
    where observation.observations_for_id = 1 and observation.provider_event_id ~ '^[0-9]+$'
      and isfinite(observation.starts_at) and isfinite(observation.checked_at)
      and official.provider_event_id in (
        'wc-2026-27-jan1-day', 'wc-2026-27-jan2-day', 'wc-2026-27-jan3-day'
      )
      and not exists (
        select 1 from public.events native where native.provider_key = 'thesportsdb'
          and native.provider_event_id = observation.provider_event_id
          and native.canonical_event_id is distinct from official.id
      )
  ), linked as (
    insert into public.event_external_ids
      (provider_key, external_id, event_id, source_confidence, match_confidence, last_seen_at, metadata)
    select 'thesportsdb', match.provider_event_id, match.id, 'provider', 100, match.checked_at,
      '{"identity":"verified-pdc-competition-day"}'
    from matches match where match.observations_for_day = 1 and match.compatible_clock
    on conflict (provider_key, external_id) do nothing
    returning external_id, event_external_ids.event_id
  ), verified as materialized (
    select match.* from matches match
    where match.observations_for_day = 1 and match.compatible_clock and (
      exists (select 1 from linked l where (l.external_id, l.event_id) = (match.provider_event_id, match.id))
      or exists (
        select 1 from public.event_external_ids x where x.provider_key = 'thesportsdb'
          and (x.external_id, x.event_id) = (match.provider_event_id, match.id)
      )
    )
  ), updated as (
    update public.events e set status = 'finished', version = e.version + 1, updated_at = now(),
      last_checked_at = v.checked_at,
      metadata = e.metadata || jsonb_build_object('official_day_completion', jsonb_build_object(
        'provider', 'thesportsdb', 'provider_event_id', v.provider_event_id, 'observed_at', v.checked_at
      ))
    from verified v where e.id = v.id and e.status = 'scheduled' and v.status = 'finished'
      and v.checked_at >= (e.metadata #>> '{official_schedule_clock,last_session_at}')::timestamptz + interval '1 hour'
    returning e.id, e.starts_at
  ), history as (
    insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
    select u.id, 'scheduled', 'finished', u.starts_at, u.starts_at, 'thesportsdb' from updated u
  )
  select v.provider_event_id, v.id from verified v
  union all
  select distinct match.provider_event_id, null::uuid
  from matches match
  where not exists (select 1 from verified v where v.provider_event_id = match.provider_event_id);
end;
$$;

revoke all on function public.link_pdc_competition_days(jsonb) from public, anon, authenticated;
grant execute on function public.link_pdc_competition_days(jsonb) to service_role;

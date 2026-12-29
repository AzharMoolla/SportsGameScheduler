-- Retain the provider day IDs and use the venue's first-session wall clocks.
with evidence(provider_id, day, title, first_at, evening_at) as (
  values
    ('2941342', date '2026-12-29', 'Paddy Power World Darts Championship Day  16',
      timestamptz '2026-12-29 12:30 UTC', timestamptz '2026-12-29 19:00 UTC'),
    ('2941343', date '2026-12-30', 'Paddy Power World Darts Championship Day  17',
      timestamptz '2026-12-30 12:30 UTC', timestamptz '2026-12-30 19:00 UTC')
), ready as (
  select evidence.*, l.id as league_id, l.sport_id, v.id as venue_id, existing.id as prior_id, existing.starts_at as prior_start,
    'wc-2026-27-dec' || extract(day from evidence.day)::int || '-day' as official_id,
    jsonb_build_object('scope', 'first_session_of_day', 'provider_date', evidence.day,
      'starts_at', first_at, 'session_times', jsonb_build_array(first_at, evening_at),
      'source_url', 'https://www.alexandrapalace.com/blog/all-you-need-to-know-world-darts-championship/') as clocks
  from evidence
  join public.leagues l on l.id = '4a3db514-769d-4ba1-9bc7-a82fa0c883c7'
    and l.provider_key = 'thesportsdb' and l.provider_league_id = '4554'
  join public.venues v on v.id = '9071a887-c406-4d6d-bde6-27df93caf00c'
    and v.name = 'Alexandra Palace'
  left join public.events existing on existing.provider_key = 'thesportsdb'
    and existing.provider_event_id = evidence.provider_id
  where not exists (
    select 1 from public.provider_event_sources s
    where s.provider_key = 'pdc_official'
      and s.external_id = 'wc-2026-27-dec' || extract(day from evidence.day)::int || '-day'
  ) and not exists (
    select 1 from public.events other
    where other.league_id = l.id
      and other.starts_at >= (evidence.day::timestamp at time zone 'Europe/London')
      and other.starts_at < ((evidence.day + 1)::timestamp at time zone 'Europe/London')
      and other.visibility = 'public' and other.canonical_event_id is null and other.custom_league_id is null
      and other.title ilike '%world darts championship%'
      and (other.provider_key, other.provider_event_id) is distinct from ('thesportsdb', evidence.provider_id)
  )
), written as (
  insert into public.events as e (
    provider_key, provider_event_id, sport_id, league_id, venue_id, title, kind,
    status, visibility, source_confidence, timezone, starts_at, starts_at_tbd, metadata
  )
  select 'thesportsdb', provider_id, sport_id, league_id, venue_id, title, 'match',
    'scheduled', 'public', 'provider', 'Europe/London', first_at, false,
    jsonb_build_object('source', 'thesportsdb', 'season', '2026',
      'starts_at_precision', 'exact', 'official_schedule_clock', clocks)
  from ready
  on conflict (provider_key, provider_event_id) do update
  set starts_at = excluded.starts_at, starts_at_tbd = false, timezone = excluded.timezone,
    updated_at = now(), version = e.version + 1,
    metadata = coalesce(e.metadata, '{}'::jsonb) || jsonb_build_object(
      'starts_at_precision', 'exact', 'official_schedule_clock', excluded.metadata -> 'official_schedule_clock')
  where e.league_id = excluded.league_id and e.venue_id = excluded.venue_id
    and e.title = excluded.title and e.status = 'scheduled' and e.starts_at_tbd
    and e.starts_at = date_trunc('day', excluded.starts_at, 'UTC')
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
  returning e.id, e.provider_event_id, e.title, e.starts_at, e.status
), history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select w.id, w.status, w.status, r.prior_start, w.starts_at, 'pdc_official'
  from written w join ready r on r.prior_id = w.id
  where r.prior_start is distinct from w.starts_at
), sourced as (
  insert into public.provider_event_sources (
    event_id, provider_key, external_id, sport_key, provider_league_id,
    normalized_title, starts_at, status, source_confidence, metadata
  )
  select w.id, 'pdc_official', r.official_id, 'darts', 'world-darts-championship',
    lower(w.title), w.starts_at, w.status, 'official', r.clocks
  from written w join ready r on r.provider_id = w.provider_event_id
  on conflict (provider_key, external_id) do nothing
  returning event_id
)
update public.provider_targets
set next_due_at = now()
where provider_key = 'thesportsdb' and provider_league_id = '4554' and is_active
  and next_due_at > now()
  and exists (select 1 from sourced);

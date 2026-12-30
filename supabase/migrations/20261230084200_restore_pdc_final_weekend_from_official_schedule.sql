-- Use the same lock as provider matching so a late upstream day cannot race this fallback.
select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('silbo_pdc_world_championship_days'));

with days(day, title, official_id, first_at, last_at) as (
  values
    (date '2027-01-01', 'Paddy Power World Darts Championship Day 18', 'wc-2026-27-jan1-day',
      timestamptz '2027-01-01 12:30Z', timestamptz '2027-01-01 19:00Z'),
    (date '2027-01-02', 'Paddy Power World Darts Championship Day 19', 'wc-2026-27-jan2-day',
      timestamptz '2027-01-02 19:30Z', timestamptz '2027-01-02 19:30Z'),
    (date '2027-01-03', 'Paddy Power World Darts Championship Day 20', 'wc-2026-27-jan3-day',
      timestamptz '2027-01-03 20:00Z', timestamptz '2027-01-03 20:00Z')
), eligible as materialized (
  select d.*, l.id as league_id, l.sport_id, venue.id as venue_id,
    jsonb_build_object('scope', 'first_session_of_day', 'provider_date', d.day,
      'starts_at', d.first_at, 'last_session_at', d.last_at,
      'session_times', case when d.first_at = d.last_at then jsonb_build_array(d.first_at)
        else jsonb_build_array(d.first_at, d.last_at) end,
      'source_url', 'https://store.pdc.tv/wcfaq',
      'venue_source_url', 'https://www.alexandrapalace.com/blog/all-you-need-to-know-world-darts-championship/') as clocks
  from days d
  join public.leagues l on l.provider_key = 'thesportsdb' and l.provider_league_id = '4554'
  join public.venues venue on venue.id = '9071a887-c406-4d6d-bde6-27df93caf00c'
    and venue.name = 'Alexandra Palace'
  where d.first_at > now() and not exists (
    select 1 from public.events other where other.league_id = l.id and other.visibility = 'public'
      and other.canonical_event_id is null and other.custom_league_id is null
      and other.starts_at >= (d.day::timestamp at time zone 'Europe/London')
      and other.starts_at < ((d.day + 1)::timestamp at time zone 'Europe/London')
      and other.title ilike '%world darts championship%'
  )
), inserted as (
  insert into public.events (
    provider_key, provider_event_id, sport_id, league_id, venue_id, title, kind, status,
    visibility, source_confidence, timezone, starts_at, starts_at_tbd, metadata, last_checked_at
  )
  select 'pdc_official', official_id, sport_id, league_id, venue_id, title, 'match', 'scheduled',
    'public', 'official', 'Europe/London', first_at, false,
    jsonb_build_object('source', 'pdc_official', 'season', '2026/27',
      'starts_at_precision', 'exact', 'official_schedule_clock', clocks), now()
  from eligible
  on conflict (provider_key, provider_event_id) do nothing
  returning id, provider_event_id, title, starts_at, status
)
insert into public.provider_event_sources (
  event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
  starts_at, status, source_confidence, metadata
)
select i.id, 'pdc_official', e.official_id, 'darts', 'world-darts-championship',
  lower(regexp_replace(i.title, '[[:space:]]+', ' ', 'g')), i.starts_at, i.status, 'official', e.clocks
from inserted i join eligible e on e.official_id = i.provider_event_id
on conflict (provider_key, external_id) do nothing;

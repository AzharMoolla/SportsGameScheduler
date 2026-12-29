-- One organizer-confirmed terminal status for the existing Match 16 identity.
with evidence as (
  select '191f626f-e7e4-46d9-89e5-88fcee1c5b28'::uuid as event_id,
    timestamptz '2026-12-29 08:15 UTC' as starts_at,
    'https://www.cricket.com.au/matches/CA:40734'::text as source_url,
    'https://www.cricbuzz.com/live-cricket-scores/167541/hbh-vs-mls-16th-match-big-bash-league-2026-27'::text as corroborating_url
), current_fixture as (
  select e.id, e.status from public.events e join evidence v on v.event_id = e.id
  where e.status in ('scheduled', 'live')
  for update of e
), updated as (
  update public.events e
  set status = 'finished', updated_at = now(), version = e.version + 1
  from evidence v join current_fixture f on f.id = v.event_id
  where e.id = f.id and e.starts_at = v.starts_at and not e.starts_at_tbd
    and e.provider_key = 'thesportsdb' and e.provider_event_id = '2620652'
    and e.league_id = 'bdf6f833-e07e-4fb6-967d-bb871193a665'
    and e.title = 'Hobart Hurricanes vs Melbourne Stars' and e.status in ('scheduled', 'live')
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and not exists (
      select 1 from public.provider_event_sources s
      where s.provider_key = 'cricket_australia' and s.external_id = 'CA:40734'
        and s.event_id is distinct from e.id
    )
  returning e.id, e.starts_at, e.title, f.status as prior_status, v.source_url, v.corroborating_url
), history as (
  insert into public.event_status_history
    (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, prior_status, 'finished', starts_at, starts_at, 'cricket_australia' from updated
)
insert into public.provider_event_sources (
  event_id, provider_key, external_id, sport_key, provider_league_id,
  normalized_title, starts_at, status, source_confidence, metadata
)
select id, 'cricket_australia', 'CA:40734', 'cricket', 'CA:4691',
  lower(title), starts_at, 'finished', 'official',
  jsonb_build_object('source_url', source_url, 'corroborating_url', corroborating_url)
from updated
on conflict (provider_key, external_id) do update
set status = excluded.status, metadata = excluded.metadata, last_seen_at = now()
where provider_event_sources.event_id = excluded.event_id;

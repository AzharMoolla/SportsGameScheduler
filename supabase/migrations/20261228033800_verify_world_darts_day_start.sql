-- First advertised session for the existing 28 December day card.
with evidence as (
  select timestamptz '2026-12-28 12:30:00+00' as new_start,
    timestamptz '2026-12-28 00:00:00+00' as old_start,
    'https://www.pdc.tv/tournaments/paddy-power-world-darts-championship?tab-403e8df0=2026-event-info'::text as source_url
), updated as (
  update public.events e
  set starts_at = v.new_start, starts_at_tbd = false, timezone = 'Europe/London',
    updated_at = now(), version = e.version + 1,
    metadata = coalesce(e.metadata, '{}'::jsonb) || jsonb_build_object(
      'starts_at_precision', 'exact',
      'official_schedule_clock', jsonb_build_object(
        'scope', 'first_session_of_day', 'provider_date', '2026-12-28',
        'starts_at', v.new_start, 'source_url', v.source_url,
        'session_times', jsonb_build_array(v.new_start, timestamptz '2026-12-28 19:00:00+00')
      )
    )
  from evidence v, public.leagues l
  where e.id = '4171c649-c93a-4e02-bde3-501afce91925'::uuid
    and e.provider_key = 'thesportsdb' and e.provider_event_id = '2659999'
    and l.id = e.league_id and l.provider_key = 'thesportsdb' and l.provider_league_id = '4554'
    and e.title = 'Paddy Power World Darts Championship Round 3 Day 2'
    and e.status = 'scheduled' and e.starts_at = v.old_start and e.starts_at_tbd
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and not exists (
      select 1 from public.provider_event_sources s
      where s.provider_key = 'pdc_official' and s.external_id = 'wc-2026-27-dec28-day'
        and s.event_id is distinct from e.id
    )
  returning e.id, e.starts_at, v.old_start, e.title, e.metadata->'official_schedule_clock' as source_facts
), recorded_history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'scheduled', 'scheduled', old_start, starts_at, 'pdc_official' from updated
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, 'pdc_official', 'wc-2026-27-dec28-day', 'darts', 'world-darts-championship', lower(title),
  starts_at, 'scheduled', 'official', source_facts
from updated
on conflict (provider_key, external_id) do nothing;

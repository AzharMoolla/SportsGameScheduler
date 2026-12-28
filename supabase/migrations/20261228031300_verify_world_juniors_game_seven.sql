-- IIHF WM20 Canada 2027, preliminary round Group B, game 7.
with evidence as (
  select '2074d13e-53f7-4b8d-b89c-4b3173078456'::uuid as event_id,
    'https://www.iihf.com/tournaments/2027/iihf-world-junior-championship-2027/games/7-sui-nor/results'::text as source_url,
    jsonb_build_object(
      'home_score', 3, 'away_score', 2,
      'home_team', 'Switzerland U20', 'away_team', 'Norway U20',
      'source', 'iihf_official', 'ending', 'overtime'
    ) as result
), patched as (
  update public.events e
  set status = 'finished', version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'result', v.result, 'result_source_url', v.source_url, 'result_verified_at', now()
    )
  from evidence v, public.leagues l
  where e.id = v.event_id and e.provider_key = 'apisports' and e.provider_event_id = 'hockey:449717'
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and e.league_id = l.id and l.provider_key = 'apisports' and l.provider_league_id = 'hockey:153'
    and e.title = 'Switzerland U20 vs Norway U20'
    and e.status = 'live' and e.starts_at = timestamptz '2026-12-27 23:00:00+00'
    and e.metadata #>> '{result,home_team}' = 'Switzerland U20'
    and e.metadata #>> '{result,away_team}' = 'Norway U20'
    and nullif(e.metadata->>'result_source_url', '') is null
    and not exists (
      select 1 from public.provider_event_sources s
      where s.provider_key = 'iihf_official' and s.external_id = '2027-wm20-7'
        and s.event_id is distinct from e.id
    )
  returning e.id, e.starts_at, v.source_url, v.result
), recorded_history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'live', 'finished', starts_at, starts_at, 'iihf_official' from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, 'iihf_official', '2027-wm20-7', 'hockey', '2027-wm20', 'switzerland u20 vs norway u20',
  starts_at, 'finished', 'official',
  jsonb_build_object('source_url', source_url, 'game_number', 7, 'result', result)
from patched
on conflict (provider_key, external_id) do nothing;

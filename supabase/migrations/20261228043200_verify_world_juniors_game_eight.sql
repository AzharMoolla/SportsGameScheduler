-- IIHF WM20 Canada 2027, preliminary round Group A, game 8.
with fixture as materialized (
  select e.id, e.status as old_status, e.starts_at,
    'https://stats.iihf.com/Hydra/781/IHM781A08_74_3_0.pdf'::text as source_url,
    jsonb_build_object(
      'home_score', 2, 'away_score', 5, 'home_team', 'Germany U20', 'away_team', 'Finland U20',
      'source', 'iihf_official', 'ending', 'regulation'
    ) as result
  from public.events e
  join public.leagues l on l.id = e.league_id
  where e.id = '30e5801f-ecd9-4724-9ddf-3774ce7b9fa4'::uuid and e.provider_key = 'apisports'
    and e.provider_event_id = 'hockey:449718' and e.visibility = 'public'
    and e.canonical_event_id is null and e.custom_league_id is null
    and l.provider_key = 'apisports' and l.provider_league_id = 'hockey:153'
    and e.home_competitor_id = '8e491cdb-b0d6-4887-837e-61cce4c4d0fb'::uuid
    and e.away_competitor_id = '68b0fc3e-a018-4569-ad76-f1dd6946f8e2'::uuid
    and e.title = 'Germany U20 vs Finland U20'
    and e.status in ('scheduled', 'live') and e.starts_at = timestamptz '2026-12-28 01:30:00+00'
    and e.metadata #>> '{official_venue,game_number}' = '8'
    and nullif(e.metadata->>'result_source_url', '') is null
    and not exists (
      select 1 from public.provider_event_sources s
      where s.provider_key = 'iihf_official' and s.external_id = '2027-wm20-8'
        and s.event_id is distinct from e.id
    )
  for update of e
), patched as (
  update public.events e
  set status = 'finished', version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'result', v.result, 'result_source_url', v.source_url, 'result_verified_at', now()
    )
  from fixture v where e.id = v.id
  returning e.id, e.starts_at, v.old_status, v.source_url, v.result
), recorded_history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, old_status, 'finished', starts_at, starts_at, 'iihf_official' from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, 'iihf_official', '2027-wm20-8', 'hockey', '2027-wm20', 'germany u20 vs finland u20',
  starts_at, 'finished', 'official',
  jsonb_build_object('source_url', source_url, 'game_number', 8, 'result', result,
    'corroborating_url', 'https://stats.iihf.com/Hydra/781/index.html')
from patched
on conflict (provider_key, external_id) do nothing;

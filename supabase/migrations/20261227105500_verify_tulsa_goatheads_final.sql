-- ECHL game 396 ended 5–4 after a shootout. The API-Sports observation is preserved.
with eligible_queue as materialized (
  select q.event_id, q.external_id
  from private.event_reconciliation_queue q
  join public.events e on e.id = q.event_id and e.provider_key = 'apisports'
    and e.provider_event_id = q.external_id
  where q.external_id = 'hockey:429781' and q.outcome = 'unconfirmed'
    and (q.lease_until is null or q.lease_until < now())
  for update of q
), verified as (
  select q.event_id, q.external_id,
    'https://lscluster.hockeytech.com/game_reports/official-game-report.php?client_code=echl&game_id=25882'::text as source_url,
    jsonb_build_object(
      'home_score', 5, 'away_score', 4,
      'home_team', 'Tulsa Oilers', 'away_team', 'New Mexico Goatheads',
      'source', 'echl_official', 'ending', 'shootout'
    ) as result
  from eligible_queue q
), updated as (
  update public.events e
  set status = 'finished', version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'result', v.result, 'result_source_url', v.source_url, 'result_verified_at', now()
    )
  from verified v, public.leagues l
  where e.id = v.event_id and e.provider_key = 'apisports' and e.provider_event_id = v.external_id
    and e.canonical_event_id is null and e.custom_league_id is null and e.visibility = 'public'
    and e.league_id = l.id and l.provider_key = 'apisports' and l.provider_league_id = 'hockey:59'
    and e.title = 'Tulsa Oilers vs New Mexico Goatheads'
    and e.status = 'live' and e.starts_at = timestamptz '2026-12-20 21:05:00+00'
    and e.metadata #>> '{result,home_team}' = 'Tulsa Oilers'
    and e.metadata #>> '{result,away_team}' = 'New Mexico Goatheads'
    and not exists (
      select 1 from public.provider_event_sources s
      where s.provider_key = 'echl_official' and s.external_id = '25882' and s.event_id is distinct from e.id
    )
  returning e.id, e.starts_at, v.source_url, v.result
), resolved_queue as (
  update private.event_reconciliation_queue q
  set outcome = 'resolved', lease = null, lease_until = null
  from updated u where q.event_id = u.id
), recorded_history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'live', 'finished', starts_at, starts_at, 'echl_official' from updated
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, 'echl_official', '25882', 'hockey', 'echl', 'tulsa oilers vs new mexico goatheads',
  starts_at, 'finished', 'official',
  jsonb_build_object('source_url', source_url, 'game_number', 396, 'result', result)
from updated
on conflict (provider_key, external_id) do nothing;

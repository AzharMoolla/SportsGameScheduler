-- Certified clocks and scores can differ from the fallback feed's matchup.
with verified (provider_id, league_id, home_id, away_id, old_status, queue_outcome,
  original_start, played_start, zone, source_key, source_id, source_url, crosscheck_url,
  home_score, away_score, home_team, away_team, observed_at_source, observed_home, observed_away) as (
  values
    ('baseball:187380', 'baseball:25', 'baseball:321', 'baseball:827', 'postponed', 'postponed',
      timestamptz '2026-11-22 20:21Z', timestamptz '2026-12-14 23:26:03Z', 'America/Puerto_Rico',
      'lbprc_official', '872056', 'https://statsapi.mlb.com/api/v1.1/game/872056/feed/live',
      'https://statsapi.mlb.com/api/v1/schedule?sportId=17&startDate=2026-11-22&endDate=2026-11-22',
      5, 2, 'Criollos de Caguas', 'Leones de Ponce', '2026-12-12T23:21:00+00:00', '4', '1'),
    ('baseball:192351', 'baseball:9', 'baseball:134', 'baseball:126', 'scheduled', 'pending',
      '2026-11-24 18:30Z', '2026-11-26 16:00Z', 'America/Havana',
      'cuba_serie_nacional_box_score', '65:333',
      'https://www.baseballdecuba.com/content/files/2026/11/BEIM_Box-Score-Juego-333.pdf',
      'https://www.baseballdecuba.com/industriales-gana-dos-veces-a-matanzas-y-a-un-paso-de-la-clasificacion-cienfuegos-remonta-en-el-noveno-y-mayabeque-y-villa-clara-dividen-honores/',
      3, 1, 'Sancti Spiritus', 'Guantanamo', '2026-11-26T16:00:00+00:00', '3', '1')
), eligible as materialized (
  select e.id, e.title, v.*,
    jsonb_build_object('home_score', v.home_score, 'away_score', v.away_score, 'home_team', v.home_team,
      'away_team', v.away_team, 'source', v.source_key) as result,
    jsonb_build_object('source_url', v.source_url, 'crosscheck_url', v.crosscheck_url, 'source_id', v.source_id,
      'original_silbo_start', v.original_start, 'reported_start', v.played_start,
      'confirmed_start_basis', case when v.source_key = 'lbprc_official' then 'first_pitch_play_by_play'
        else 'official_box_score_clock' end,
      'stored_provider_observation', jsonb_build_object('start', v.observed_at_source,
        'home_score', v.observed_home::integer, 'away_score', v.observed_away::integer),
      'checked_at', now()) as evidence
  from verified v
  join public.events e on e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports' and l.provider_league_id = v.league_id
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = v.home_id
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = v.away_id
  join public.event_external_ids x on x.event_id = e.id and x.provider_key = 'apisports' and x.external_id = v.provider_id
  join public.provider_event_sources s on s.event_id = e.id and s.provider_key = 'apisports' and s.external_id = v.provider_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = v.provider_id
  where e.status = v.old_status and e.starts_at = v.original_start and not e.starts_at_tbd
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and nullif(e.metadata->>'result_source_url', '') is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['official_cancellation','official_postponement','official_schedule_window','result'])
    and q.outcome = v.queue_outcome and (q.lease_until is null or q.lease_until < now())
    and s.raw_payload #>> '{status,short}' = 'FT' and s.raw_payload->>'date' = v.observed_at_source
    and 'baseball:' || (s.raw_payload #>> '{teams,home,id}') = v.home_id
    and 'baseball:' || (s.raw_payload #>> '{teams,away,id}') = v.away_id
    and s.raw_payload #>> '{scores,home,total}' = v.observed_home
    and s.raw_payload #>> '{scores,away,total}' = v.observed_away
    and not exists (
      select 1 from public.events other
      where other.id <> e.id and other.league_id = e.league_id and other.visibility = 'public'
        and other.canonical_event_id is null and other.custom_league_id is null
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
        and other.starts_at between v.played_start - interval '90 minutes' and v.played_start + interval '90 minutes'
    )
    and not exists (
      select 1 from public.provider_event_sources other
      where other.provider_key = v.source_key and other.external_id = v.source_id and other.event_id is distinct from e.id
    )
  order by e.id for update of e, q
), patched as (
  update public.events e set status = 'finished', starts_at = p.played_start, timezone = p.zone,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'result', p.result, 'result_source_url', p.source_url, 'result_verified_at', now(),
      'official_result_evidence', p.evidence, 'starts_at_precision', 'exact')
  from eligible p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id and q.external_id = p.provider_id
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, old_status, 'finished', original_start, played_start, source_key from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
    starts_at, status, source_confidence, metadata)
select id, source_key, source_id, 'baseball',
  case when source_key = 'lbprc_official' then '173' else 'serie-nacional-65' end,
  lower(title), played_start, 'finished', 'official', evidence || jsonb_build_object('result', result)
from patched
on conflict (provider_key, external_id) do nothing;

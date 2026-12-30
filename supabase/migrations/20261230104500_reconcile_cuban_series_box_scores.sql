-- Retain the November 17 fixture identities, including the game completed the following day.
with verified (provider_id, home_id, away_id, game_number, home_score, away_score, home_team, away_team,
  original_report, continuation_at, following_event_id, following_home_score, following_away_score) as (
  values
    ('baseball:190113', 'baseball:133', 'baseball:124', '273', 4, 2, 'Pinar del Rio', 'Cienfuegos',
      'https://www.baseballdecuba.com/frank-l-medina-lanza-completo-por-pinar-del-rio-mayabeque-despacha-a-industriales-con-dos-jonrones-de-dennis-laza-las-tunas-decide-con-seis-carreras-en-el-noveno/',
      null::timestamptz, '143e5b5a-2a90-4e43-aec6-990c77fc84ee'::uuid, '2', '4'),
    ('baseball:190114', 'baseball:135', 'baseball:134', '279', 6, 10, 'Santiago de Cuba', 'Sancti Spiritus',
      'https://www.baseballdecuba.com/frank-l-medina-lanza-completo-por-pinar-del-rio-mayabeque-despacha-a-industriales-con-dos-jonrones-de-dennis-laza-las-tunas-decide-con-seis-carreras-en-el-noveno/',
      '2026-11-18 15:30Z', '2067e214-4319-4cde-8f3d-a6508d665bf6', '3', '5')
), eligible as materialized (
  select e.id, e.title, e.starts_at, v.*,
    'https://www.baseballdecuba.com/content/files/2026/11/BEIM_Box-Score-Juego-' || v.game_number || '.pdf' as source_url
  from verified v
  join public.events e on e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports' and l.provider_league_id = 'baseball:9'
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports' and h.provider_competitor_id = v.home_id
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports' and a.provider_competitor_id = v.away_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = v.provider_id
  join public.events following on following.id = v.following_event_id and following.league_id = e.league_id
    and (following.home_competitor_id, following.away_competitor_id) = (h.id, a.id)
    and following.starts_at = '2026-11-18 18:30Z' and following.status = 'finished'
    and following.metadata #>> '{result,home_score}' = v.following_home_score
    and following.metadata #>> '{result,away_score}' = v.following_away_score
  where e.status = 'scheduled' and e.starts_at = '2026-11-17 18:30Z' and not e.starts_at_tbd
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['official_postponement','official_schedule_window','official_cancellation','result'])
    and nullif(e.metadata->>'result_source_url','') is null
    and q.outcome = 'pending' and (q.lease_until is null or q.lease_until < now())
    and not exists (
      select 1 from public.events other
      where other.id not in (e.id, following.id) and other.league_id = e.league_id
        and other.canonical_event_id is null and other.visibility = 'public' and other.custom_league_id is null
        and (other.starts_at at time zone 'America/Havana')::date in ('2026-11-17', '2026-11-18')
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources s where s.provider_key = 'cuba_serie_nacional_box_score'
        and s.external_id = '65:' || v.game_number and s.event_id is distinct from e.id
    )
  order by e.id for update of e, q
), proof as (
  select eligible.*, jsonb_build_object(
    'home_score', home_score, 'away_score', away_score, 'home_team', home_team,
    'away_team', away_team, 'source', 'cuba_serie_nacional_box_score'
  ) as result,
  jsonb_strip_nulls(jsonb_build_object(
    'source_url', source_url, 'corroborating_url', original_report, 'original_start', starts_at,
    'continuation_at', continuation_at, 'official_game_number', game_number,
    'start_evidence', case when continuation_at is null then 'matching_local_clock_in_box_score'
      else 'original_provider_slot_retained_box_score_clock_is_continuation' end,
    'checked_at', now()
  )) as evidence
  from eligible
), patched as (
  update public.events e
  set status = 'finished', timezone = 'America/Havana', version = e.version + 1,
    updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'result', p.result, 'result_source_url', p.source_url, 'result_verified_at', now(),
      'official_result_evidence', p.evidence
    )
  from proof p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id
), history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'scheduled', 'finished', starts_at, starts_at, 'cuba_serie_nacional_box_score' from patched
)
insert into public.provider_event_sources (event_id, provider_key, external_id, sport_key, provider_league_id,
  normalized_title, starts_at, status, source_confidence, metadata)
select id, 'cuba_serie_nacional_box_score', '65:' || game_number, 'baseball', 'serie-nacional-65',
  lower(title), starts_at, 'finished', 'official', evidence || jsonb_build_object('result', result)
from patched
on conflict (provider_key, external_id) do nothing;

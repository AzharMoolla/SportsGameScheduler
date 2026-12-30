-- Preserve native fixture IDs while applying confirmed Bosnia and Kosovo results.
with verified (provider_id, league, home_id, away_id, before_at, provider_at, after_at, timezone,
  source_key, source_id, source_league, source_url, companion_url, home_team, away_team,
  provider_status, provider_home_score, provider_away_score, home_score, away_score) as (
  values
    ('basketball:521002', 'basketball:123', 'basketball:2552', 'basketball:2554', '2026-11-21 17:00Z'::timestamptz, '2026-11-26 16:30Z'::timestamptz, '2026-11-26 16:30Z'::timestamptz, 'Europe/Sarajevo', 'hkk_siroki_official', '2026-11-26:siroki-zrinjski', 'prvenstvo-bih', 'https://hkksiroki.com/', 'https://sportsport.ba/utakmica/hkk-siroki-kk-zrinjski-mostar-8-kolo-kosarkasko-prvenstvo-bih-m-20262027/127710', 'HKK Široki', 'HKK Zrinjski Mostar', 'FT', 92, 73, 92, 73),
    ('basketball:521004', 'basketball:123', 'basketball:2549', 'basketball:7503', '2026-11-21 17:00Z', '2026-11-24 18:00Z', '2026-11-24 18:00Z', 'Europe/Sarajevo', 'zivinice_city_results', '90017', 'prvenstvo-bih', 'https://zivinice.ba/sport/kosarkanovi-trijumf-basketa-90017.html', 'https://statshub.sportradar.com/sportradar/en/match/77030872', 'SL Takovo Leotar', 'Basket Živinice', 'FT', 74, 98, 74, 98),
    ('basketball:514857', 'basketball:59', 'basketball:784', 'basketball:6506', '2026-11-22 18:30Z', '2026-11-21 18:30Z', '2026-11-21 18:30Z', 'Europe/Belgrade', 'kosovo_fbk', '2958920', '150', 'https://www.basketbolli.com/Results?leagueId=150', 'https://www.basketbolli.com/Article/NewsSingle?articleId=15742', 'Rahoveci 029', 'Bora', 'FT', 64, 91, 64, 91),
    ('basketball:515035', 'basketball:398', 'basketball:6010', 'basketball:6013', '2026-12-12 17:00Z', '2026-12-12 17:00Z', '2026-12-06 12:00Z', 'Europe/Belgrade', 'kosovo_fbk', '2964378', '151', 'https://www.basketbolli.com/Results?leagueId=151', 'https://www.youtube.com/watch?v=zhkj0tEDOLo', 'Bashkimi', 'Trepça', 'NS', null, null, 89, 52)
), eligible as materialized (
  select e.id, e.title, e.status as previous_status, v.*
  from verified v
  join public.events e on e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports' and l.provider_league_id = v.league
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = v.home_id
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = v.away_id
  join public.event_external_ids x on x.event_id = e.id and x.provider_key = 'apisports' and x.external_id = v.provider_id
  join public.provider_event_sources s on s.event_id = e.id and s.provider_key = 'apisports' and s.external_id = v.provider_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = v.provider_id
  where e.starts_at = v.before_at and e.status in ('scheduled', 'postponed') and not e.starts_at_tbd
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['result', 'result_source_url',
      'official_cancellation', 'official_postponement', 'official_schedule_window'])
    and q.outcome in ('pending', 'postponed', 'unconfirmed') and (q.lease_until is null or q.lease_until < now())
    and s.raw_payload #>> '{teams,home,id}' = split_part(v.home_id, ':', 2)
    and s.raw_payload #>> '{teams,away,id}' = split_part(v.away_id, ':', 2)
    and s.raw_payload #>> '{status,short}' = v.provider_status
    and s.raw_payload->>'date' = to_char(v.provider_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"+00:00"')
    and (case when jsonb_typeof(s.raw_payload #> '{scores,home}') = 'object'
      then s.raw_payload #>> '{scores,home,total}' else s.raw_payload #>> '{scores,home}' end)
      is not distinct from v.provider_home_score::text
    and (case when jsonb_typeof(s.raw_payload #> '{scores,away}') = 'object'
      then s.raw_payload #>> '{scores,away,total}' else s.raw_payload #>> '{scores,away}' end)
      is not distinct from v.provider_away_score::text
    and v.after_at <= now()
    and not exists (
      select 1 from public.events other where other.id <> e.id and other.league_id = e.league_id
        and other.visibility = 'public' and other.canonical_event_id is null and other.custom_league_id is null
        and (other.starts_at between v.after_at - interval '14 days' and v.after_at + interval '14 days'
          or other.starts_at between v.before_at - interval '14 days' and v.before_at + interval '14 days')
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources other where other.provider_key = v.source_key
        and other.external_id = v.source_id and other.event_id is distinct from e.id
    )
  order by e.id for update of e, q
), reviewed as (
  select eligible.*, jsonb_build_object(
    'home_score', home_score, 'away_score', away_score, 'home_team', home_team,
    'away_team', away_team, 'source', source_key, 'ending', 'regulation'
  ) as result,
  jsonb_build_object('source_url', source_url, 'corroborating_url', companion_url,
    'original_start', before_at, 'replacement_start', after_at, 'replacement_timezone', timezone,
    'provider_reported_start', provider_at, 'provider_reported_status', provider_status, 'provider_reported_home_score', provider_home_score,
    'provider_reported_away_score', provider_away_score, 'checked_at', now()) as evidence
  from eligible
), patched as (
  update public.events e set starts_at = p.after_at, status = 'finished', timezone = p.timezone,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation')
      || jsonb_build_object('starts_at_precision', 'exact', 'result', p.result, 'result_source_url', p.source_url,
        'result_verified_at', now(), 'official_result_evidence', p.evidence)
  from reviewed p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id and q.external_id = p.provider_id
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, previous_status, 'finished', before_at, after_at, source_key from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, source_key, source_id, split_part(provider_id, ':', 1), source_league, lower(title),
  after_at, 'finished', 'official', evidence || jsonb_build_object('result', result)
from patched
on conflict (provider_key, external_id) do nothing;

-- The federation's round 14 schedule and results identify six placeholder fixtures.
with verified (provider_id, confirmed_start, home_id, away_id, home_team, away_team,
  home_score, away_score, source_id) as (
  values
    ('handball:197507', timestamptz '2026-12-12 16:00Z', '4894', '1162',
      'Mladost 1977', 'Vardar 1961', 19, 34, '2026-27:r14:mladost-vardar'),
    ('handball:197508', timestamptz '2026-12-13 17:00Z', '294', '292',
      'Ohrid', 'Butel Skopje', 39, 19, '2026-27:r14:ohrid-butel'),
    ('handball:197509', timestamptz '2026-12-12 18:00Z', '1161', '296',
      'Tikvesh', 'Prilep', 30, 26, '2026-27:r14:tikvesh-prilep'),
    ('handball:197510', timestamptz '2026-12-11 18:00Z', '2877', '3377',
      'Kumanovo', 'Alkaloid', 27, 33, '2026-27:r14:kumanovo-alkaloid'),
    ('handball:197511', timestamptz '2026-12-12 17:30Z', '1158', '4277',
      'Eurofarm Pelister 2', 'Multi Esens', 30, 23, '2026-27:r14:pelister-2-multi-esens'),
    ('handball:197512', timestamptz '2026-12-11 16:30Z', '1157', '299',
      'Eurofarm Pelister', 'Struga', 37, 26, '2026-27:r14:pelister-struga')
), eligible as materialized (
  select e.id, e.title, e.status as original_status, e.starts_at as original_start, v.*,
    jsonb_build_object('home_score', v.home_score, 'away_score', v.away_score, 'home_team', v.home_team,
      'away_team', v.away_team, 'source', 'rfm_official', 'ending', 'regulation') as result,
    jsonb_build_object('source_url', 'https://macedoniahandball.com.mk/wp-content/uploads/2026/12/bilten-br.14-mazhi.pdf',
      'schedule_url', 'https://macedoniahandball.com.mk/wp-content/uploads/2026/12/delegirane-super-liga-mazhi-kolo-14.pdf',
      'round', 14, 'original_start', e.starts_at,
      'reported_start', v.confirmed_start, 'checked_at', now()) as evidence
  from verified v
  join public.events e on e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports' and l.provider_league_id = 'handball:37'
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = 'handball:' || v.home_id
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = 'handball:' || v.away_id
  join public.event_external_ids x on x.event_id = e.id and x.provider_key = 'apisports' and x.external_id = v.provider_id
  join public.provider_event_sources s on s.event_id = e.id and s.provider_key = 'apisports' and s.external_id = v.provider_id
  where not e.starts_at_tbd and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and (coalesce(e.metadata, '{}'::jsonb) ?| array['result_source_url', 'official_cancellation',
      'official_postponement', 'official_schedule_window']) is false
    and s.raw_payload #>> '{status,short}' = 'FT'
    and s.raw_payload #>> '{teams,home,id}' = v.home_id and s.raw_payload #>> '{teams,away,id}' = v.away_id
    and s.raw_payload #>> '{scores,home}' = v.home_score::text and s.raw_payload #>> '{scores,away}' = v.away_score::text
    and s.raw_payload->>'date' = to_char(v.confirmed_start at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"+00:00"')
    and ((e.starts_at = timestamptz '2026-12-12 17:00Z' and e.status = 'scheduled'
      and v.provider_id in ('handball:197510', 'handball:197512')
      and exists (select 1 from private.event_reconciliation_queue q
        where q.event_id = e.id and q.external_id = v.provider_id and q.outcome in ('pending', 'unconfirmed')))
      or (e.starts_at in (timestamptz '2026-12-12 17:00Z', v.confirmed_start) and e.status = 'finished'
        and e.metadata #>> '{result,home_score}' = v.home_score::text
        and e.metadata #>> '{result,away_score}' = v.away_score::text))
    and not exists (
      select 1 from private.event_reconciliation_queue q where q.event_id = e.id and q.lease_until > now()
    )
    and not exists (
      select 1 from public.events other where other.id <> e.id and other.league_id = l.id
        and other.visibility = 'public' and other.canonical_event_id is null and other.custom_league_id is null
        and other.starts_at >= timestamptz '2026-12-08 00:00Z' and other.starts_at < timestamptz '2026-12-16 00:00Z'
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources other where other.provider_key = 'rfm_official'
        and other.external_id = v.source_id and other.event_id is distinct from e.id
    )
  order by e.id for update of e
), patched as (
  update public.events e set status = 'finished', starts_at = p.confirmed_start, timezone = 'Europe/Skopje',
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'result', p.result, 'result_source_url', p.evidence->>'source_url', 'result_verified_at', now(),
      'starts_at_precision', 'exact', 'official_result_evidence', p.evidence)
  from eligible p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id and q.external_id = p.provider_id and q.outcome <> 'resolved'
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, original_status, 'finished', original_start, confirmed_start, 'rfm_official' from patched
  where original_status <> 'finished' or original_start <> confirmed_start
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, 'rfm_official', source_id, 'handball', 'superliga-men', lower(title),
  confirmed_start, 'finished', 'official', evidence || jsonb_build_object('result', result)
from patched
on conflict (provider_key, external_id) do nothing;

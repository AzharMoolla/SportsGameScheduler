-- Preserve provider identity while recording four corroborated handball and basketball finals.
with verified (provider_id, league, home_id, away_id, before_at, provider_at, after_at, timezone,
  source_key, source_id, source_league, source_url, companion_url, home_team, away_team,
  provider_status, provider_home_score, provider_away_score, home_score, away_score, collision_radius) as (
  values
    ('handball:197493', 'handball:37', 'handball:4277', 'handball:1162', '2026-11-21 17:00Z'::timestamptz, '2026-11-20 14:30Z'::timestamptz, '2026-11-20 14:30Z'::timestamptz, 'Europe/Skopje', 'rfm_official', '2026-27:r11:multi-esens-vardar', 'super-liga-mazi', 'https://macedoniahandball.com.mk/wp-content/uploads/2026/11/bilten-br.11-mazhi.pdf', 'https://setaliste.mk/%D1%81%D1%83%D0%B4%D0%B8%D1%81%D0%BA%D0%B8%D0%BE%D1%82-%D1%80%D0%B0%D0%BA%D0%BE%D0%BC%D0%B5%D1%82%D0%B5%D0%BD-%D0%BF%D0%B0%D1%80-%D0%BE%D0%B4-%D0%B1%D0%B8%D1%82%D0%BE%D0%BB%D0%B0/', 'Multi Esens', 'Vardar 1961', 'FT', 33, 38, 33, 38, interval '14 days'),
    ('handball:197494', 'handball:37', 'handball:1161', 'handball:294', '2026-11-21 17:00Z', '2026-11-21 17:00Z', '2026-11-17 17:00Z', 'Europe/Skopje', 'rfm_official', '2026-27:r11:tikvesh-ohrid', 'super-liga-mazi', 'https://macedoniahandball.com.mk/wp-content/uploads/2026/11/bilten-br.11-mazhi.pdf', 'https://macedoniahandball.com.mk/wp-content/uploads/2026/11/delegirane-super-liga-mazhi-kolo-11.pdf', 'Tikvesh', 'Ohrid', 'NS', null, null, 25, 39, interval '14 days'),
    ('basketball:529412', 'basketball:409', 'basketball:8103', 'basketball:6359', '2026-11-30 18:30Z', '2026-12-03 18:30Z', '2026-12-03 18:30Z', 'Asia/Beirut', 'mtv_lebanon', '264394', 'decathlon-lebanese-basketball', 'https://www.mtv.com.lb/vod/ar/video/264394', 'https://boxscore961.com/games/21/atlas-ferzol-vs-hoops', 'Atlas Ferzol', 'Hoops', 'FT', 91, 86, 91, 86, interval '14 days'),
    ('basketball:529414', 'basketball:409', 'basketball:6361', 'basketball:6358', '2026-12-01 18:30Z', '2026-12-04 14:00Z', '2026-12-04 14:00Z', 'Asia/Beirut', 'mtv_lebanon', '264425', 'decathlon-lebanese-basketball', 'https://www.mtv.com.lb/vod/ar/video/264425', 'https://boxscore961.com/games/23/nsa-vs-homenetmen', 'NSA', 'Homenetmen Beirut', 'FT', 88, 79, 88, 79, interval '14 days')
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
        and (other.starts_at between v.after_at - v.collision_radius and v.after_at + v.collision_radius
          or other.starts_at between v.before_at - v.collision_radius and v.before_at + v.collision_radius)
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

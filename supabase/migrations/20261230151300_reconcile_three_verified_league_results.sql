-- Apply three confirmed results while preserving separate games in series and reverse fixtures.
with verified (provider_id, league, home_id, away_id, before_at, provider_at, after_at, timezone,
  source_key, source_id, source_league, source_url, companion_url, home_team, away_team,
  provider_status, provider_home_score, provider_away_score, home_score, away_score, collision_radius) as (
  values
    ('basketball:515031', 'basketball:398', 'basketball:6011', 'basketball:6013', '2026-11-28 17:00Z'::timestamptz, '2026-11-27 16:00Z'::timestamptz, '2026-11-27 16:00Z'::timestamptz, 'Europe/Belgrade', 'kosovo_shooter', '2504', 'superliga-femrat', 'https://kosovo.basketball/Shooter/Match/2504', 'https://kosovo.basketball/Shooter/Team/195?month=11', 'Penza', 'Trepça', 'FT', 77, 54, 77, 54, interval '14 days'),
    ('basketball:535200', 'basketball:426', 'basketball:7347', 'basketball:7371', '2026-11-22 10:30Z', '2026-11-24 10:30Z', '2026-11-24 10:30Z', 'Asia/Manila', 'mpbl_official', '2026:finals:1', 'mpbl', 'https://www.youtube.com/watch?v=JgGYbSe11kQ', 'https://www.dugout.ph/2026/11/abra-draws-1st-blood-in-mpbl-finals-vs.html', 'Abra Weavers', 'Quezon Huskers', 'FT', 72, 59, 72, 59, interval '48 hours'),
    ('hockey:427092', 'hockey:132', 'hockey:1066', 'hockey:1065', '2026-11-24 16:30Z', '2026-12-22 15:00Z', '2026-12-22 15:00Z', 'Europe/Prague', 'cesky_hokej', '178129', 'kb-extraliga-junioru', 'https://pardubicky.ceskyhokej.cz/game/detail/178129', 'https://www.hokej.cz/zapas/2928710', 'Bílí Tygři Liberec U20', 'HC Kometa Brno U20', 'FT', 5, 2, 5, 2, interval '14 days')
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
        -- Round 25 in Brno was a separate 2-6 game. Round 11 in Liberec finished 5-2.
        and not (v.provider_id = 'hockey:427092' and other.provider_key = 'apisports'
          and other.provider_event_id = 'hockey:427207' and other.starts_at = '2026-11-27 17:00Z'
          and other.status = 'finished' and (other.home_competitor_id, other.away_competitor_id) = (a.id, h.id))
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

-- The federation's round 15 assignment sheet and results bulletin establish
-- the throw-off and final score for these five provider fixtures.
with verified (game_id, old_status, confirmed_start, raw_home, raw_away,
  flip_teams, home_team, away_team, home_score, away_score, source_id) as (
  values
    ('197513', 'finished', '2026-12-18 18:00Z'::timestamptz, '4277', '2877', false,
      'Multi Esens', 'Kumanovo', 25, 21, '2026-27:r15:multi-esens-kumanovo'),
    ('197514', 'scheduled', '2026-12-18 16:00Z', '296', '294', false,
      'Prilep', 'Ohrid', 20, 30, '2026-27:r15:prilep-ohrid'),
    ('197515', 'finished', '2026-12-18 16:00Z', '1162', '1161', false,
      'Vardar 1961', 'Tikvesh', 38, 22, '2026-27:r15:vardar-tikvesh'),
    ('197516', 'finished', '2026-12-16 16:30Z', '1158', '1157', true,
      'Eurofarm Pelister', 'Eurofarm Pelister 2', 25, 35, '2026-27:r15:pelister-pelister-2'),
    ('197517', 'finished', '2026-12-18 18:30Z', '292', '299', false,
      'Butel Skopje', 'Struga', 27, 23, '2026-27:r15:butel-struga')
), eligible as materialized (
  select e.id, e.title as original_title, e.starts_at as original_start, v.*,
    v.home_team || ' vs ' || v.away_team as confirmed_title,
    case when v.flip_teams then a.id else h.id end as official_home,
    case when v.flip_teams then h.id else a.id end as official_away
  from verified v
  join public.events e on e.provider_key = 'apisports' and e.provider_event_id = 'handball:' || v.game_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports'
    and l.provider_league_id = 'handball:37'
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = 'handball:' || v.raw_home
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = 'handball:' || v.raw_away
  join public.provider_event_sources s on s.event_id = e.id and s.provider_key = 'apisports'
    and s.external_id = e.provider_event_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = e.provider_event_id
  where e.status = v.old_status and e.starts_at = '2026-12-19 17:00Z'::timestamptz
    and not e.starts_at_tbd and e.visibility = 'public'
    and e.canonical_event_id is null and e.custom_league_id is null
    and nullif(e.metadata->>'result_source_url', '') is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['official_cancellation', 'official_postponement', 'official_schedule_window'])
    and (q.lease_until is null or q.lease_until < now())
    and ((v.old_status = 'scheduled' and q.outcome in ('pending', 'unconfirmed'))
      or (v.old_status = 'finished' and q.outcome = 'resolved'))
    and s.raw_payload #>> '{status,short}' = 'FT'
    and s.raw_payload #>> '{teams,home,id}' = v.raw_home
    and s.raw_payload #>> '{teams,away,id}' = v.raw_away
    and s.raw_payload #>> '{scores,home}' = v.home_score::text
    and s.raw_payload #>> '{scores,away}' = v.away_score::text
    and s.raw_payload->>'date' = to_char(v.confirmed_start at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"+00:00"')
    and not exists (
      select 1 from public.events other where other.id <> e.id and other.league_id = l.id
        and other.visibility = 'public' and other.canonical_event_id is null and other.custom_league_id is null
        and other.starts_at >= date '2026-12-15' and other.starts_at < date '2026-12-23'
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources other where other.provider_key = 'rfm_official'
        and other.external_id = v.source_id and other.event_id is distinct from e.id
    )
  order by e.id for update of e, q
), proof as (
  select eligible.*, jsonb_build_object('home_score', home_score, 'away_score', away_score,
    'home_team', home_team, 'away_team', away_team, 'source', 'rfm_official', 'ending', 'regulation') as result,
    jsonb_build_object('source_url', 'https://macedoniahandball.com.mk/wp-content/uploads/2026/12/bilten-br.15-mazhi.pdf',
      'schedule_url', 'https://macedoniahandball.com.mk/wp-content/uploads/2026/12/delegirane-super-liga-mazhi-kolo-15.pdf',
      'round', 15, 'original_start', original_start, 'original_title', original_title, 'checked_at', now()) as evidence
  from eligible
), patched as (
  update public.events e set title = p.confirmed_title, status = 'finished', starts_at = p.confirmed_start,
    timezone = 'Europe/Skopje', home_competitor_id = p.official_home, away_competitor_id = p.official_away,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'result', p.result, 'result_source_url', p.evidence->>'source_url', 'result_verified_at', now(),
      'official_result_evidence', p.evidence)
  from proof p where e.id = p.id
  returning p.*
), participants as (
  insert into public.event_competitors (event_id, competitor_id, role, position)
  select p.id, member.competitor_id, member.role, member.position
  from patched p cross join lateral (values (p.official_home, 'home', 1), (p.official_away, 'away', 2))
    as member(competitor_id, role, position)
  where p.flip_teams
  order by p.id, member.competitor_id
  on conflict (event_id, competitor_id) do update set role = excluded.role, position = excluded.position
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id and q.outcome <> 'resolved'
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select p.id, p.old_status,
    'finished', p.original_start, p.confirmed_start, 'rfm_official' from patched p
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, 'rfm_official', source_id, 'handball', 'superliga-men', lower(confirmed_title),
  confirmed_start, 'finished', 'official', evidence || jsonb_build_object('result', result)
from patched
on conflict (provider_key, external_id) do nothing;

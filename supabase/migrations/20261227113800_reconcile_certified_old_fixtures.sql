-- Resolve only the published results and postponements for the original fixture IDs.
-- Maine and Army's NCAA result is a 4–4 tie despite a supplemental shootout.
-- The two Cholet dates depend on BCL qualification. The new start stays unset.
with verified (
  provider_id, provider_league_id, title, original_start, status,
  source_key, source_id, source_league, source_url,
  home_score, away_score, home_team, away_team, ending, replacement_start
) as (
  values
    ('hockey:449742', 'hockey:150', 'Slovakia U20 vs Switzerland U20', '2026-12-19 20:00Z'::timestamptz, 'finished', 'hockey_canada_official', '5892', 'world-juniors-2027-exhibition', 'https://video.hockeycanada.ca/en-ca/team-canada/men/junior/2026-27/world-championship/stats/game-summary?gameid=5892&pretournament=true', 2, 1, 'Slovakia U20', 'Switzerland U20', 'regulation', null::timestamptz),
    ('hockey:440490', 'hockey:256', 'Maine Black Bears vs Army Black Knights', '2026-12-19 21:00Z', 'finished', 'maine_athletics_official', '16537', 'ncaa-mens-hockey', 'https://goblackbears.com/sports/mens-ice-hockey/stats/2026-27/army/boxscore/16537', 4, 4, 'Maine Black Bears', 'Army Black Knights', 'overtime_draw', null),
    ('hockey:443409', 'hockey:32', 'Sanok vs Katowice', '2026-12-20 17:00Z', 'finished', 'pzhl_official', '4126', 'tauron-hokej-liga', 'https://polskihokej.eu/game/4126', 0, 1, 'Sanok', 'Katowice', 'regulation', null),
    ('hockey:443418', 'hockey:32', 'Zaglebie Sosnowiec vs Sanok', '2026-12-22 17:00Z', 'finished', 'pzhl_official', '4133', 'tauron-hokej-liga', 'https://polskihokej.eu/game/4133', 1, 0, 'Zaglebie Sosnowiec', 'Sanok', null, null),
    ('hockey:439319', 'hockey:69', 'Unterland vs Merano', '2026-12-22 19:00Z', 'postponed', 'alps_hockey_official', '2026-12-22-unterland-merano', 'alps-hockey-league', 'https://alps.hockey/en/pages/news/?id10737%2F254509=', null, null, null, null, null, '2027-01-26 19:00Z'),
    ('basketball:534505', 'basketball:9', 'Cholet vs Paris', '2026-12-02 19:00Z', 'postponed', 'cholet_basket_official', '2026-12-02-cholet-paris-coupe', 'coupe-de-france', 'https://www.cholet-basket.com/news/le-8eme-de-finale-de-la-coupe-de-france-entre-cb-et-paris-se-jouera-en-fevrier', null, null, null, null, null, null)
), eligible as materialized (
  select q.event_id, v.*
  from verified v
  join private.event_reconciliation_queue q on q.external_id = v.provider_id
  join public.events e on e.id = q.event_id and e.provider_event_id = q.external_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports'
    and l.provider_league_id = v.provider_league_id
  where q.outcome = 'unconfirmed'
    and (q.lease_until is null or q.lease_until < now())
    and e.provider_key = 'apisports' and e.title = v.title and e.starts_at = v.original_start
    and e.status = 'scheduled' and e.visibility = 'public'
    and e.canonical_event_id is null and e.custom_league_id is null
    and nullif(e.metadata->>'result_source_url', '') is null
    and not exists (
      select 1 from public.provider_event_sources other
      where other.provider_key = v.source_key and other.external_id = v.source_id
        and other.event_id is distinct from e.id
    )
  for update of q
), evidence as (
  select eligible.*,
    case when status = 'finished' then
      jsonb_strip_nulls(jsonb_build_object(
        'home_score', home_score, 'away_score', away_score,
        'home_team', home_team, 'away_team', away_team, 'source', source_key, 'ending', ending
      ))
    end as result
  from eligible
), patched as (
  update public.events e
  set status = v.status, version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') ||
      case when v.status = 'finished' then
        jsonb_build_object('result', v.result, 'result_source_url', v.source_url, 'result_verified_at', now())
      else jsonb_build_object('official_postponement', jsonb_strip_nulls(jsonb_build_object(
        'source_url', v.source_url, 'replacement_start', v.replacement_start, 'checked_at', now()
      ))) end
  from evidence v
  where e.id = v.event_id and e.status = 'scheduled' and e.starts_at = v.original_start
    and e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and nullif(e.metadata->>'result_source_url', '') is null
  returning e.id, v.*
), resolved_queue as (
  update private.event_reconciliation_queue q
  set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id
), recorded_history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'scheduled', status, original_start, original_start, source_key from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, source_key, source_id, split_part(provider_id, ':', 1), source_league, lower(title),
  original_start, status, 'official',
  jsonb_strip_nulls(jsonb_build_object('source_url', source_url, 'result', result, 'replacement_start', replacement_start))
from patched
on conflict (provider_key, external_id) do nothing;

with eligible as materialized (
  select e.id, e.starts_at as original_start, e.title as original_title,
    e.home_competitor_id as original_home, e.away_competitor_id as original_away,
    'Maccabi Tel Aviv vs Hapoel Kiryat Ono' as confirmed_title,
    timestamptz '2026-12-06 18:30Z' as confirmed_start
  from public.events e
  join public.leagues l on l.id = e.league_id
  join public.competitors h on h.id = e.home_competitor_id
  join public.competitors a on a.id = e.away_competitor_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = e.provider_event_id
  where e.provider_key = 'apisports' and e.provider_event_id = 'handball:202224'
    and l.provider_key = 'apisports' and l.provider_league_id = 'handball:55'
    and h.provider_key = 'apisports' and h.provider_competitor_id = 'handball:490'
    and a.provider_key = 'apisports' and a.provider_competitor_id = 'handball:1673'
    and e.status = 'scheduled' and e.starts_at = timestamptz '2026-12-04 13:00Z'
    and e.title = 'Hapoel Kiriyat vs Maccabi Tel Aviv' and not e.starts_at_tbd
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and e.metadata->'result' is null and nullif(e.metadata->>'result_source_url', '') is null
    and e.metadata->'official_postponement' is null and e.metadata->'official_cancellation' is null
    and e.metadata->'official_schedule_window' is null
    and q.outcome = 'unconfirmed' and (q.lease_until is null or q.lease_until < now())
    and not exists (
      select 1 from public.events other where other.id <> e.id
        and other.league_id = l.id and other.canonical_event_id is null
        and (other.starts_at at time zone 'Asia/Jerusalem')::date = date '2026-12-06'
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources s
      where s.provider_key = 'israel_handball_official' and s.external_id = 'winner:2026-27:12:maccabi-tel-aviv'
        and s.event_id is distinct from e.id
    )
  for update of e, q
), proof as (
  select eligible.*,
    'https://handballisr.co.il/team.asp?TId=5&cYear=2027' as source_url,
    jsonb_build_object('home_score', 33, 'away_score', 32, 'home_team', 'Maccabi Tel Aviv',
      'away_team', 'Hapoel Kiryat Ono', 'source', 'israel_handball_official', 'ending', 'regulation') as result
  from eligible
), patched as (
  update public.events e
  set title = p.confirmed_title, status = 'finished', starts_at = p.confirmed_start, timezone = 'Asia/Jerusalem',
    home_competitor_id = p.original_away, away_competitor_id = p.original_home,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'result', p.result, 'result_source_url', p.source_url, 'result_verified_at', now())
  from proof p where e.id = p.id
  returning p.*
), participants as (
  insert into public.event_competitors as existing(event_id, competitor_id, role, position)
  select p.id, member.competitor_id, member.role, member.position
  from patched p cross join lateral (values (p.original_away, 'home', 1), (p.original_home, 'away', 2))
    as member(competitor_id, role, position)
  order by p.id, member.competitor_id
  on conflict (event_id, competitor_id) do update
  set role = excluded.role, position = excluded.position
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'scheduled', 'finished', original_start, confirmed_start, 'israel_handball_official' from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, 'israel_handball_official', 'winner:2026-27:12:maccabi-tel-aviv', 'handball', '11554',
  lower(confirmed_title), confirmed_start, 'finished', 'official', jsonb_build_object(
    'source_url', source_url, 'postponement_url', 'https://handballisr.co.il/news.asp?id=36517',
    'corroborating_url', 'https://sports.walla.co.il/item/3878831',
    'earlier_title', original_title, 'earlier_start', original_start,
    'confirmed_venue_name', 'Hadar Yosef, Tel Aviv', 'result', result)
from patched
on conflict (provider_key, external_id) do nothing;

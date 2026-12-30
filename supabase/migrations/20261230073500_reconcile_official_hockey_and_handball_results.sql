with verified (
  event_id, provider_event_id, provider_league_id, title, home_id, away_id,
  original_start, confirmed_start, sport, source, external_id, source_league, source_url,
  companion_url, home_score, away_score, result_ending
) as (
  values
    ('a9862b2e-f24e-4801-9a99-45bba73ee4b2'::uuid, 'hockey:438030', 'hockey:60',
      'Pensacola Ice Flyers vs Athens Rock Lobsters',
      '82ae9951-c155-4899-b596-b1b6f0d59361'::uuid, 'a07eef8b-9ffa-42c6-b549-b3a564e04c8a'::uuid,
      timestamptz '2026-12-27 22:05Z', timestamptz '2026-12-27 22:05Z',
      'hockey', 'sphl_official', '5975', 'sphl',
      'https://www.thesphl.com/stats/game-center/5975',
      'https://iceflyers.com/preview-december-27-vs-athens/', 1, 5, 'regulation'),
    ('95551bbe-5f5b-408e-8d89-6674d34c07e5'::uuid, 'handball:196859', 'handball:140',
      'Dunajska Streda W vs Plzen W',
      '5c8ba811-996b-4e96-84bd-2e8de18049a1'::uuid, 'ef2d04e5-c4b3-4896-97de-a40dda6bc392'::uuid,
      timestamptz '2026-11-14 17:00Z', timestamptz '2026-11-21 17:00Z',
      'handball', 'doprastav_liga_official', 'afed7117-c134-4ab5-b2d7-07f4115538dd', 'doprastav-liga',
      'https://www.hcdac.sk/gyozelemmel-zarta-2026-os-bajnoki-szerepleset-hc-dac',
      'https://www.hcdac.sk/', 29, 23, 'regulation')
), eligible as materialized (
  select v.*, e.status as previous_status,
    jsonb_build_object('home_score', v.home_score, 'away_score', v.away_score,
      'home_team', split_part(v.title, ' vs ', 1), 'away_team', split_part(v.title, ' vs ', 2),
      'source', v.source, 'ending', v.result_ending) as result
  from verified v
  join public.events e on e.id = v.event_id
  join public.leagues l on l.id = e.league_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = v.provider_event_id
  where e.provider_key = 'apisports' and e.provider_event_id = v.provider_event_id
    and l.provider_key = 'apisports' and l.provider_league_id = v.provider_league_id
    and e.title = v.title and e.starts_at = v.original_start and not e.starts_at_tbd
    and e.home_competitor_id = v.home_id and e.away_competitor_id = v.away_id
    and e.status in ('scheduled', 'live') and e.visibility = 'public'
    and e.canonical_event_id is null and e.custom_league_id is null
    and nullif(e.metadata->>'result_source_url', '') is null
    and e.metadata->'official_cancellation' is null and e.metadata->'official_postponement' is null
    and (q.lease_until is null or q.lease_until < now())
    and not exists (
      select 1 from public.provider_event_sources s
      where s.provider_key = v.source and s.external_id = v.external_id
        and s.event_id is distinct from e.id
    )
    and not exists (
      select 1 from public.events other
      where other.id <> e.id and other.league_id = e.league_id and other.canonical_event_id is null
        and other.starts_at >= date_trunc('day', v.confirmed_start, 'UTC')
        and other.starts_at < date_trunc('day', v.confirmed_start, 'UTC') + interval '1 day'
        and ((other.home_competitor_id, other.away_competitor_id) in
          ((v.home_id, v.away_id), (v.away_id, v.home_id)))
    )
  for update of e, q
), patched as (
  update public.events e
  set starts_at = v.confirmed_start, status = 'finished', version = e.version + 1,
    updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'result', v.result, 'result_source_url', v.source_url, 'result_verified_at', now()
    )
  from eligible v where e.id = v.event_id
  returning v.*
), resolved_queue as (
  update private.event_reconciliation_queue q
  set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.event_id
), recorded_history as (
  insert into public.event_status_history
    (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select event_id, previous_status, 'finished', original_start, confirmed_start, source
  from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select event_id, source, external_id, sport, source_league, lower(title),
  confirmed_start, 'finished', 'official',
  jsonb_strip_nulls(jsonb_build_object('source_url', source_url, 'corroborating_url', companion_url,
    'organizer_match_url', case when sport = 'handball' then
      'https://doprastavliga.cz/zapas/afed7117-c134-4ab5-b2d7-07f4115538dd' end,
    'result', result, 'previous_start', original_start))
from patched
on conflict (provider_key, external_id) do nothing;

-- IIHF schedule IHM781000_08_4_1, preliminary games 14–16, Alberta Time UTC−06.
-- Enrich exact existing provider fixtures as they enter the import window.
with verified_schedule (game_number, event_id, provider_event_id, title, starts_at, arena, city) as (
  values
    (14, '123086db-5817-411d-9cff-3e3431520dcf'::uuid, 'hockey:449724',
      'Sweden U20 vs Germany U20', '2026-12-30 01:30:00+00'::timestamptz, 'Marchant Crane Centrium', 'Red Deer'),
    (15, '50e7a24f-c803-48ae-b049-b82b09ba5c76'::uuid, 'hockey:449725',
      'Norway U20 vs Latvia U20', '2026-12-30 19:00:00+00'::timestamptz, 'Rogers Place', 'Edmonton'),
    (16, 'd194a021-b8f3-4797-a98c-95d1331e3345'::uuid, 'hockey:449726',
      'Germany U20 vs Slovakia U20', '2026-12-30 22:30:00+00'::timestamptz, 'Marchant Crane Centrium', 'Red Deer')
)
update public.events e
set venue_id = v.id, version = e.version + 1, updated_at = now(),
  metadata = coalesce(e.metadata, '{}'::jsonb) || jsonb_build_object(
    'official_venue', jsonb_build_object(
      'edition', '2027-iihf-world-junior-championship',
      'game_number', g.game_number, 'arena', g.arena, 'scope', 'arena_building_name',
      'source_url', 'https://www.iihf.com/tournaments/2027/iihf-world-junior-championship-2027/games',
      'corroborating_url', 'https://stats.iihf.com/hydra/781/IHM781000_08_4_1.pdf#page=1'
    )
  )
from verified_schedule g
join public.venues v on v.name = g.arena and v.city = g.city and v.country in ('CA', 'Canada')
join public.leagues l on l.provider_key = 'apisports' and l.provider_league_id = 'hockey:153'
where e.id = g.event_id and e.provider_key = 'apisports' and e.provider_event_id = g.provider_event_id
  and e.league_id = l.id and e.title = g.title and e.starts_at = g.starts_at
  and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
  and e.venue_id is null;

-- Hockey Canada 2027 World Junior media guide, schedule on PDF page 3.
-- IIHF revised schedule IHM781000_08_4_1 names the same two arenas and thirteen games.
-- Venue records use names and cities. A geographic point requires separate approval.
with enriched_edmonton as (
  update public.venues v
  set city = coalesce(v.city, 'Edmonton'), region = coalesce(v.region, 'Alberta'),
    country = coalesce(v.country, 'Canada'), timezone = coalesce(v.timezone, 'America/Edmonton')
  where v.id = '5d091140-d514-4d7f-80e7-b203df6d3f40'::uuid and v.name = 'Rogers Place'
    and (v.city is null or v.region is null or v.country is null or v.timezone is null)
    and (v.city is null or v.city = 'Edmonton') and (v.country is null or v.country in ('CA', 'Canada'))
), new_red_deer_venue as (
  insert into public.venues (name, city, region, country, timezone)
  select 'Marchant Crane Centrium', 'Red Deer', 'Alberta', 'Canada', 'America/Edmonton'
  where not exists (select 1 from public.venues v where v.name ilike '%centrium%')
  on conflict (name) do nothing
  returning id, name
), reviewed_venues as (
  select id, name from public.venues
  where (id = '5d091140-d514-4d7f-80e7-b203df6d3f40'::uuid and name = 'Rogers Place'
      and (city is null or city = 'Edmonton') and (country is null or country in ('CA', 'Canada')))
    or (name = 'Marchant Crane Centrium' and city = 'Red Deer' and country in ('CA', 'Canada'))
  union all select id, name from new_red_deer_venue
), official_schedule (game_number, event_id, provider_event_id, title, starts_at, arena) as (
  values
    (1, 'f6d79f1c-6d43-48f6-a767-380f6e581773'::uuid, 'hockey:449711', 'Czech Republic U20 vs Norway U20', '2026-12-26 18:00:00+00'::timestamptz, 'Rogers Place'),
    (2, 'b93b1988-7589-46b6-839f-61af405b1885'::uuid, 'hockey:449712', 'Sweden U20 vs Finland U20', '2026-12-26 20:30:00+00'::timestamptz, 'Marchant Crane Centrium'),
    (3, '75ac3895-0585-4c80-86bc-25e5f9c4f102'::uuid, 'hockey:449713', 'Canada U20 vs Switzerland U20', '2026-12-26 23:00:00+00'::timestamptz, 'Rogers Place'),
    (4, '58964ba5-dd8e-4642-8363-1e0c6aca49ac'::uuid, 'hockey:449714', 'USA U20 vs Germany U20', '2026-12-27 01:30:00+00'::timestamptz, 'Marchant Crane Centrium'),
    (5, 'bbd38035-774d-43af-a78c-eb287e98956e'::uuid, 'hockey:449715', 'Latvia U20 vs Czech Republic U20', '2026-12-27 18:00:00+00'::timestamptz, 'Rogers Place'),
    (6, '2416da7e-7c4f-4ae9-aacc-cfe906c4a472'::uuid, 'hockey:449716', 'Slovakia U20 vs Sweden U20', '2026-12-27 20:30:00+00'::timestamptz, 'Marchant Crane Centrium'),
    (7, '2074d13e-53f7-4b8d-b89c-4b3173078456'::uuid, 'hockey:449717', 'Switzerland U20 vs Norway U20', '2026-12-27 23:00:00+00'::timestamptz, 'Rogers Place'),
    (8, '30e5801f-ecd9-4724-9ddf-3774ce7b9fa4'::uuid, 'hockey:449718', 'Germany U20 vs Finland U20', '2026-12-28 01:30:00+00'::timestamptz, 'Marchant Crane Centrium'),
    (9, 'f7cff6a0-1720-4e70-b701-d097b481e591'::uuid, 'hockey:449719', 'Slovakia U20 vs USA U20', '2026-12-28 20:30:00+00'::timestamptz, 'Marchant Crane Centrium'),
    (10, '841cb06e-cd39-46a3-8f9a-6e13ee39007d'::uuid, 'hockey:449720', 'Canada U20 vs Latvia U20', '2026-12-28 23:00:00+00'::timestamptz, 'Rogers Place'),
    (11, 'ab4443d3-2bab-48fc-8ef8-d5365033b21a'::uuid, 'hockey:449721', 'Switzerland U20 vs Czech Republic U20', '2026-12-29 18:00:00+00'::timestamptz, 'Rogers Place'),
    (12, '15d757ae-be6b-4172-a778-e935ba8288f4'::uuid, 'hockey:449722', 'Finland U20 vs USA U20', '2026-12-29 20:30:00+00'::timestamptz, 'Marchant Crane Centrium'),
    (13, '8923139f-c197-4668-a911-50149af466b6'::uuid, 'hockey:449723', 'Norway U20 vs Canada U20', '2026-12-29 23:00:00+00'::timestamptz, 'Rogers Place')
)
update public.events e
set venue_id = v.id, version = e.version + 1, updated_at = now(),
  metadata = coalesce(e.metadata, '{}'::jsonb) || jsonb_build_object(
    'official_venue', jsonb_build_object('edition', '2027-iihf-world-junior-championship',
      'game_number', g.game_number, 'arena', g.arena, 'scope', 'arena_building_name',
      'source_url', 'https://cdn.hockeycanada.ca/hockey-canada/Team-Canada/Men/Junior/2027/downloads/2027-wjc-can-media-guide.pdf#page=3',
      'corroborating_url', 'https://stats.iihf.com/hydra/781/IHM781000_08_4_1.pdf#page=1')
  )
from official_schedule g
join reviewed_venues v on v.name = g.arena
join public.leagues l on l.provider_key = 'apisports' and l.provider_league_id = 'hockey:153'
where e.id = g.event_id and e.provider_key = 'apisports' and e.provider_event_id = g.provider_event_id
  and e.title = g.title and e.starts_at = g.starts_at and e.league_id = l.id
  and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
  and e.venue_id is null;

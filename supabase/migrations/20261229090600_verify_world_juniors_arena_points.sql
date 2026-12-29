-- Building-level points for two public venues. Coordinates are from Wikidata
-- structured data (CC0): Q5339036 revision 2503875845 and Q5323711 revision
-- 2586781156. Both points were checked against the corresponding named
-- building footprints (OpenStreetMap ways 448626254 and 258844416).
-- A venue directory confirms the building names. These are venue points.
with verified_arenas (id, name, city, latitude, longitude) as (
  values
    ('5d091140-d514-4d7f-80e7-b203df6d3f40'::uuid,
      'Rogers Place', 'Edmonton', 53.546944444444, -113.49777777778),
    ('d087cae3-5af0-4616-8dae-f8b250349011'::uuid,
      'Marchant Crane Centrium', 'Red Deer', 52.2283, -113.806)
)
update public.venues as venue
set latitude = source.latitude, longitude = source.longitude
from verified_arenas as source
where venue.id = source.id
  and venue.name = source.name and venue.city = source.city
  and venue.country in ('CA', 'Canada') and venue.timezone = 'America/Edmonton'
  and venue.latitude is null and venue.longitude is null;

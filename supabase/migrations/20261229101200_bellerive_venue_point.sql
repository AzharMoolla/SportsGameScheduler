-- Cricket Australia identifies Ninja Stadium as Bellerive Oval.
-- This CC0 building-level point is from Wikidata Q1134044 revision 2241902976.
-- The point is inside the mapped Blundstone Arena footprint (OSM way 310737030).
update public.venues
set latitude = -42.877222222222, longitude = 147.37361111111
where id = '1ab8d6cf-33e4-4d3d-a496-67ebf729ee20'::uuid
  and name = 'Ninja Stadium'
  and latitude is null and longitude is null;

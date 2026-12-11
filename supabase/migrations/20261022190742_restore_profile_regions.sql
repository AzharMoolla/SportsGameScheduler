-- Persist the existing region preferences used by account sync and local-time alerts.
alter table public.profiles add column region_code text check(region_code is null or region_code ~ '^[A-Z]{2}$'), add column broadcast_region text check(broadcast_region is null or broadcast_region ~ '^[A-Z]{2}$');

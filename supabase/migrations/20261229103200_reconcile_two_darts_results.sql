-- Exact TheSportsDB event lookups 2659998 and 2659999 reported FT.
-- The upstream IDs each represent a competition day containing two sessions.
with confirmed (id, provider_event_id, starts_at, starts_at_tbd) as (
  values
    ('d9834008-0a4e-4b61-b4c4-3d4b56d280e4'::uuid, '2659998', '2026-12-27 00:00:00+00'::timestamptz, true),
    ('4171c649-c93a-4e02-bde3-501afce91925'::uuid, '2659999', '2026-12-28 12:30:00+00'::timestamptz, false)
)
update public.events as event
set status = 'finished',
    last_checked_at = '2026-12-29 10:30:50+00'::timestamptz
from confirmed
where event.id = confirmed.id and event.provider_event_id = confirmed.provider_event_id
  and event.starts_at = confirmed.starts_at and event.starts_at_tbd = confirmed.starts_at_tbd
  and event.provider_key = 'thesportsdb' and event.visibility = 'public' and event.status = 'scheduled'
  and event.canonical_event_id is null and event.custom_league_id is null
  and (event.last_checked_at is null or event.last_checked_at < '2026-12-29 10:30:50+00'::timestamptz);

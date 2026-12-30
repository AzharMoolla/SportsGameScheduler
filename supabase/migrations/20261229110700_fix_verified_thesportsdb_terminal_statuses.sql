-- Exact provider event lookups confirmed these statuses at 11:03 UTC.
-- EuroCup replaced Monaco with Bosna before play. Its original ID was cancelled.
with verified (id, provider_event_id, starts_at, status) as (
  values
    ('7d6e8b96-1fba-4bcc-b52c-53973a5a1864'::uuid, '2588552', '2026-12-22 16:00:00+00'::timestamptz, 'cancelled'),
    ('18ce3ab3-882a-4284-b76d-64c2c621571a'::uuid, '2514071', '2026-12-28 18:00:00+00'::timestamptz, 'finished'),
    ('cb930db2-5f10-4e2a-a20b-b099780abc71'::uuid, '2514076', '2026-12-28 18:45:00+00'::timestamptz, 'finished'),
    ('1328fbed-c5d9-4159-9dce-1d7c18ed9533'::uuid, '2514070', '2026-12-28 20:45:00+00'::timestamptz, 'finished')
)
update public.events as event
set status = verified.status,
    last_checked_at = '2026-12-29 11:03:00+00'::timestamptz
from verified
where event.id = verified.id and event.provider_event_id = verified.provider_event_id
  and event.starts_at = verified.starts_at and not event.starts_at_tbd
  and event.provider_key = 'thesportsdb' and event.visibility = 'public' and event.status = 'scheduled'
  and event.canonical_event_id is null and event.custom_league_id is null
  and (event.last_checked_at is null or event.last_checked_at < '2026-12-29 11:03:00+00'::timestamptz);

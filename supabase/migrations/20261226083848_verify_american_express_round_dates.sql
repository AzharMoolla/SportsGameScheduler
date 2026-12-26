-- Round dates independently verified in the PGA Tour's 2027 delivery schedule.
-- Broadcast airtimes do not establish tournament tee times.
with verified(external_id, round_number, round_date) as (
  values
    ('2635866', 1, date '2027-01-21'),
    ('2635867', 2, date '2027-01-22'),
    ('2635868', 3, date '2027-01-23')
), observations as (
  select v.round_number, e.id as event_id, e.title, e.starts_at as old_starts_at,
    (v.round_date::timestamp at time zone 'UTC') as starts_at,
    'https://internationalmedia.pgatour.com/uploads/other_resources/2027-international-delivery-schedule-12102026.pdf#page=4'::text as source_url
  from verified v join public.events e on e.provider_event_id = v.external_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'thesportsdb' and l.provider_league_id = '4425'
  where e.provider_key = 'thesportsdb' and e.status = 'scheduled' and e.visibility = 'public'
    and e.canonical_event_id is null and not e.starts_at_tbd
    and e.title = 'The American Express Round ' || v.round_number
    and e.starts_at = (v.round_date + time '17:30') at time zone 'UTC'
    and e.last_checked_at <= timestamptz '2026-12-16 15:14:00+00'
  for update of e
), updated as (
  update public.events e
  set starts_at = o.starts_at, starts_at_tbd = true, payload_hash = null,
    updated_at = now(), last_checked_at = now(), version = e.version + 1,
    source_confidence = 'official',
    metadata = coalesce(e.metadata, '{}'::jsonb) || jsonb_build_object(
      'round', o.round_number::text, 'starts_at_precision', 'date',
      'date_source_url', o.source_url, 'date_verified_at', now()
    )
  from observations o where e.id = o.event_id
  returning e.id, e.starts_at, o.old_starts_at
), recorded_history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'scheduled', 'scheduled', old_starts_at, starts_at, 'pga_tour_official' from updated
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select o.event_id, 'pga_tour_official', '2027-the-american-express-round-' || o.round_number,
  'golf', 'pga-tour', o.title, o.starts_at, 'scheduled', 'official',
  jsonb_build_object('starts_at_precision', 'date', 'source_url', o.source_url)
from observations o join updated u on u.id = o.event_id
on conflict (provider_key, external_id) do nothing;

-- Matchroom’s Group 1 results cover all 12 completed matches on each of December 21 and 22.
-- World Snooker Tour independently confirms the December 21 league matches and December 22 final.
with verified (id, external_id, title, event_date, group_day) as (
  values
    ('af4c7433-fa70-4d43-8eb8-54cab30b11e8'::uuid, '2655114', 'Championship League Invitation Group 1 Day 1', date '2026-12-21', 1),
    ('066fe10b-1a40-4c33-adaf-e500d3cf7688'::uuid, '2655115', 'Championship League Invitation Group 1 Day 2', date '2026-12-22', 2)
), updated as (
  update public.events as event
  set status = 'finished', version = event.version + 1,
      updated_at = now(), last_checked_at = now()
  from verified
  where event.id = verified.id and event.provider_event_id = verified.external_id
    and event.league_id = '34eea74a-e4ae-423d-b2fa-e07d20f43d32'::uuid
    and event.title = verified.title and event.starts_at = (verified.event_date::timestamp at time zone 'UTC')
    and event.starts_at_tbd and event.provider_key = 'thesportsdb'
    and event.visibility = 'public' and event.status = 'scheduled'
    and event.canonical_event_id is null and event.custom_league_id is null
    and (event.last_checked_at is null or event.last_checked_at < '2026-12-29 13:20:00+00'::timestamptz)
  returning event.id, event.title, event.starts_at, verified.group_day
), history as (
  insert into public.event_status_history
    (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'scheduled', 'finished', starts_at, starts_at, 'matchroom_league' from updated
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, 'matchroom_league', '2027-invitational-group-1-day-' || group_day, 'snooker',
  'championship-league-invitational', title, starts_at, 'finished', 'official',
  jsonb_build_object(
    'starts_at_precision', 'date',
    'source_url', 'https://championshipleaguesnooker.co.uk/invitational/2027-championship-league-snooker-invitational/group-1/',
    'result_scope', 'completed_competition_day'
  )
from updated
on conflict (provider_key, external_id) do nothing;

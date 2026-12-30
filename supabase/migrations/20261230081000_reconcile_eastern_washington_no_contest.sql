with eligible as materialized (
  select e.id, e.title, e.starts_at as original_start,
    timestamptz '2026-11-17 02:00Z' as cancelled_start
  from public.events e
  join public.leagues l on l.id = e.league_id
  join public.competitors h on h.id = e.home_competitor_id
  join public.competitors a on a.id = e.away_competitor_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = e.provider_event_id
  where e.provider_key = 'apisports' and e.provider_event_id = 'basketball:532980'
    and l.provider_key = 'apisports' and l.provider_league_id = 'basketball:423'
    and h.provider_key = 'apisports' and h.provider_competitor_id = 'basketball:6871'
    and a.provider_key = 'apisports' and a.provider_competitor_id = 'basketball:7213'
    and e.title = 'East. Washington W vs UC Irvine Anteaters W'
    and e.status = 'postponed' and e.starts_at = timestamptz '2026-11-15 22:00Z'
    and not e.starts_at_tbd and e.visibility = 'public'
    and e.canonical_event_id is null and e.custom_league_id is null
    and e.metadata->'official_postponement' is null and e.metadata->'official_cancellation' is null
    and e.metadata->'official_schedule_window' is null and e.metadata->'result' is null
    and nullif(e.metadata->>'result_source_url', '') is null
    and q.outcome = 'postponed' and (q.lease_until is null or q.lease_until < now())
    and not exists (
      select 1 from public.events other where other.id <> e.id
        and other.league_id = l.id and other.canonical_event_id is null
        and (other.starts_at at time zone 'America/Los_Angeles')::date = date '2026-11-16'
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources s
      where s.provider_key = 'ewu_athletics_official' and s.external_id = 'wbb:2026-11-16:uc-irvine'
        and s.event_id is distinct from e.id
    )
  for update of e, q
), proof as (
  select eligible.*, jsonb_build_object(
    'source_url', 'https://goeags.com/news/2026/11/16/eastern-washington-womens-basketball-game-against-uc-irvine-canceled-due-to-power-outage.aspx',
    'corroborating_url', 'https://ucirvinesports.com/news/2026/11/14/womens-basketball-game-at-ewu-moved-to-monday',
    'original_start', original_start, 'replacement_start', cancelled_start,
    'replacement_timezone', 'America/Los_Angeles', 'reason', 'venue_area_power_outage',
    'outcome', 'no_contest', 'checked_at', now()
  ) as evidence
  from eligible
), patched as (
  update public.events e
  set status = 'cancelled', starts_at = p.cancelled_start, timezone = 'America/Los_Angeles',
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation')
      || jsonb_build_object('official_cancellation', p.evidence)
  from proof p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id
), history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'postponed', 'cancelled', original_start, cancelled_start, 'ewu_athletics_official' from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, 'ewu_athletics_official', 'wbb:2026-11-16:uc-irvine', 'basketball', 'ncaa-women',
  lower(title), cancelled_start, 'cancelled', 'official', evidence
from patched
on conflict (provider_key, external_id) do nothing;

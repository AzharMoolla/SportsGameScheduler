with eligible as materialized (
  select e.id, e.title, e.starts_at as original_start, timestamptz '2027-01-16 00:00Z' as date_anchor
  from public.events e
  join public.leagues l on l.id = e.league_id
  join public.competitors h on h.id = e.home_competitor_id
  join public.competitors a on a.id = e.away_competitor_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = e.provider_event_id
  where e.provider_key = 'apisports' and e.provider_event_id = 'handball:201511'
    and l.provider_key = 'apisports' and l.provider_league_id = 'handball:81'
    and h.provider_key = 'apisports' and h.provider_competitor_id = 'handball:4571'
    and a.provider_key = 'apisports' and a.provider_competitor_id = 'handball:3508'
    and e.status = 'scheduled' and e.starts_at = timestamptz '2026-12-19 16:00Z' and not e.starts_at_tbd
    and e.title = 'Wybrzeze Gdansk II vs Jeziorak' and e.visibility = 'public'
    and e.canonical_event_id is null and e.custom_league_id is null
    and e.metadata->'official_postponement' is null and e.metadata->'official_cancellation' is null
    and e.metadata->'official_schedule_window' is null and e.metadata->'result' is null
    and nullif(e.metadata->>'result_source_url', '') is null
    and q.outcome = 'unconfirmed' and (q.lease_until is null or q.lease_until < now())
    and not exists (
      select 1 from public.events other where other.id <> e.id
        and other.league_id = l.id and other.canonical_event_id is null
        and (other.starts_at at time zone 'Europe/Warsaw')::date = date '2027-01-16'
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources s where s.provider_key = 'zprp_official'
        and s.external_id = '207679' and s.event_id is distinct from e.id
    )
  for update of e, q
), proof as (
  select eligible.*, jsonb_build_object(
    'source_url', 'https://rozgrywki.zprp.pl/index.php?Mecz=207679&Rozgrywki=12016&Sezon=195',
    'corroborating_url', 'https://pilkareczna.com/newsy/wisla-w-legionowie-industria-w-kwidzynie-w-spodku-medale-me-kobiet-ostatnie-ligowe-mecze-mezczyzn-w-2026-roku-zapowiedz-weekendu',
    'original_start', original_start, 'window_start_local_date', '2027-01-16',
    'window_end_local_date', '2027-01-16', 'replacement_timezone', 'Europe/Warsaw',
    'venue_name', 'Hala Sportowa GOS, Gdańsk', 'checked_at', now()
  ) as evidence
  from eligible
), patched as (
  update public.events e
  set starts_at = p.date_anchor, starts_at_tbd = true, timezone = 'Europe/Warsaw',
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'official_schedule_window', p.evidence, 'starts_at_precision', 'date')
  from proof p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'scheduled', 'scheduled', original_start, date_anchor, 'zprp_official' from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, 'zprp_official', '207679', 'handball', '12016', lower(title), date_anchor,
  'scheduled', 'official', evidence || jsonb_build_object('starts_at_precision', 'date')
from patched
on conflict (provider_key, external_id) do nothing;

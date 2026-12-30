with schedule as (
  select timestamptz '2026-11-14 16:00Z' as previous_start,
    timestamptz '2027-01-14 19:00Z' as replacement_start,
    'https://hvh.ch/team/frauen-1/'::text as source_url,
    'https://rotweissthun.ch/cup-achtelfinal-in-winterthur-copy/'::text as postponement_url,
    'spl1-2026-27-round-10-thun-herzogenbuchsee'::text as source_id
), eligible as materialized (
  select e.id, s.*,
    jsonb_build_object('source_url', s.source_url, 'companion_url', s.postponement_url,
      'original_start', s.previous_start, 'replacement_start', s.replacement_start,
      'replacement_local_date', '2027-01-14', 'replacement_timezone', 'Europe/Zurich',
      'precision', 'exact', 'venue', 'Thun Gotthelf', 'checked_at', now()) as facts
  from public.events e
  join public.leagues l on l.id = e.league_id
  join public.competitors h on h.id = e.home_competitor_id
  join public.competitors a on a.id = e.away_competitor_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = e.provider_event_id
  cross join schedule s
  where e.provider_key = 'apisports' and e.provider_event_id = 'handball:193511'
    and l.provider_key = 'apisports' and l.provider_league_id = 'handball:116'
    and h.provider_key = 'apisports' and h.provider_competitor_id = 'handball:1075'
    and a.provider_key = 'apisports' and a.provider_competitor_id = 'handball:1073'
    and e.title = 'Rotweiss Thun W vs Herzogenbuchsee W'
    and e.starts_at = s.previous_start and e.status = 'postponed'
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and e.metadata->'official_cancellation' is null and e.metadata->'official_postponement' is null
    and nullif(e.metadata->>'result_source_url', '') is null
    and s.replacement_start > now() and (q.lease_until is null or q.lease_until < now())
    and not exists (
      select 1 from public.events other
      where other.id <> e.id and other.league_id = e.league_id and other.canonical_event_id is null
        and other.starts_at >= timestamptz '2027-01-13 23:00Z'
        and other.starts_at < timestamptz '2027-01-14 23:00Z'
        and ((other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id)))
    )
    and not exists (
      select 1 from public.provider_event_sources other
      where other.provider_key = 'hvh_official' and other.external_id = s.source_id
        and other.event_id is distinct from e.id
    )
  for update of e, q
), patched as (
  update public.events e
  set starts_at = v.replacement_start, starts_at_tbd = false, status = 'scheduled', timezone = 'Europe/Zurich',
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') ||
      jsonb_build_object('official_postponement', v.facts, 'starts_at_precision', 'exact')
  from eligible v where e.id = v.id
  returning v.*
), reset_queue as (
  update private.event_reconciliation_queue q
  set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id
), recorded_history as (
  insert into public.event_status_history
    (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'postponed', 'scheduled', previous_start, replacement_start, 'hvh_official'
  from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, 'hvh_official', source_id, 'handball', 'spl1',
  'rotweiss thun w vs herzogenbuchsee w', replacement_start, 'scheduled', 'official', facts
from patched
on conflict (provider_key, external_id) do nothing;

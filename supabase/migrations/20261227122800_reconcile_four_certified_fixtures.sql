-- Preserve canonical identities and the source clock of each original fixture.
-- ZPRP lists two new dates with midnight placeholders. Retain the local dates
-- as postponement evidence until published kickoff times are available.
with verified (
  provider_id, provider_league_id, title, original_start, status,
  source_key, source_id, source_league, source_url,
  home_score, away_score, home_team, away_team, replacement_start,
  replacement_local_date, replacement_timezone
) as (
  values
    ('rugby:55545', 'rugby:72', 'Old Wesley vs Lansdowne', '2026-12-12 14:30Z'::timestamptz, 'finished',
      'old_wesley_official', '2026-12-12-old-wesley-lansdowne', 'ail-1a',
      'https://www.oldwesley.ie/wesley-go-fifth-after-lansdowne-win/',
      18, 15, 'Old Wesley', 'Lansdowne', null::timestamptz, null::date, null),
    ('hockey:433278', 'hockey:105', 'Thun vs Langenthal', '2026-12-23 19:00Z', 'scheduled',
      'sihf_official', '20271120000139', 'myhockey-league',
      'https://www.sihf.ch/de/game-center/game/20271120000139',
      null, null, null, null, '2027-01-13 19:00Z', '2027-01-13', 'Europe/Zurich'),
    ('handball:201509', 'handball:81', 'Trojka Ostroleka vs Konskie', '2026-12-19 16:00Z', 'postponed',
      'zprp_official', '2026-27-imc-93', 'i-liga-group-c',
      'https://lodzkizpr.pl/?n=0&p=4&r=12018&z=0',
      null, null, null, null, null, '2027-01-23', 'Europe/Warsaw'),
    ('handball:201519', 'handball:81', 'Zwolen vs Konin', '2026-12-20 15:30Z', 'postponed',
      'zprp_official', '208043', 'i-liga-group-c',
      'https://rozgrywki.zprp.pl/?Mecz=208043&Rozgrywki=12018&Sezon=195',
      null, null, null, null, null, '2027-01-16', 'Europe/Warsaw')
), eligible as materialized (
  select q.event_id, v.*
  from verified v
  join private.event_reconciliation_queue q on q.external_id = v.provider_id
  join public.events e on e.id = q.event_id and e.provider_event_id = q.external_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports'
    and l.provider_league_id = v.provider_league_id
  where q.outcome in ('pending', 'unconfirmed', 'request_failed', 'deferred', 'budget_exhausted', 'provider_rejected')
    and (q.lease_until is null or q.lease_until < now())
    and e.provider_key = 'apisports' and e.title = v.title and e.starts_at = v.original_start
    and e.status = 'scheduled' and e.visibility = 'public'
    and e.canonical_event_id is null and e.custom_league_id is null
    and e.metadata->'official_postponement' is null
    and nullif(e.metadata->>'result_source_url', '') is null
    and not exists (
      select 1 from public.provider_event_sources other
      where other.provider_key = v.source_key and other.external_id = v.source_id
        and other.event_id is distinct from e.id
    )
    and not exists (
      select 1 from public.events other
      where v.replacement_local_date is not null and other.id <> e.id
        and other.league_id = e.league_id
        and other.home_competitor_id = e.home_competitor_id
        and other.away_competitor_id = e.away_competitor_id
        and other.canonical_event_id is null
        and other.starts_at >= v.replacement_local_date::timestamp at time zone v.replacement_timezone
        and other.starts_at < (v.replacement_local_date::timestamp + interval '1 day') at time zone v.replacement_timezone
    )
  for update of q
), evidence as (
  select eligible.*,
    case when status = 'finished' then
      jsonb_build_object('home_score', home_score, 'away_score', away_score,
        'home_team', home_team, 'away_team', away_team, 'source', source_key)
    end as result,
    case when replacement_local_date is not null then
      jsonb_strip_nulls(jsonb_build_object('source_url', source_url, 'original_start', original_start,
        'replacement_start', replacement_start, 'replacement_local_date', replacement_local_date,
        'replacement_timezone', replacement_timezone, 'checked_at', now()))
    end as postponement
  from eligible
), patched as (
  update public.events e
  set status = v.status, starts_at = coalesce(v.replacement_start, e.starts_at),
    starts_at_tbd = case when v.replacement_start is not null then false else e.starts_at_tbd end,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') ||
      case when v.result is not null then
        jsonb_build_object('result', v.result, 'result_source_url', v.source_url, 'result_verified_at', now())
      else jsonb_build_object('official_postponement', v.postponement)
      end
  from evidence v
  where e.id = v.event_id and e.status = 'scheduled' and e.starts_at = v.original_start
    and e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and e.metadata->'official_postponement' is null
    and nullif(e.metadata->>'result_source_url', '') is null
  returning e.id, e.starts_at as effective_start, v.*
), resolved_queue as (
  update private.event_reconciliation_queue q
  set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id
), recorded_history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'scheduled', status, original_start, effective_start, source_key from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, source_key, source_id, split_part(provider_id, ':', 1), source_league, lower(title),
  effective_start, status, 'official',
  jsonb_strip_nulls(jsonb_build_object('source_url', source_url, 'result', result, 'reschedule', postponement))
from patched
on conflict (provider_key, external_id) do nothing;

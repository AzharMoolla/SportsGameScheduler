-- Exact vendor identity for the Lebanon final, exact federation date for the Greek fixture.
with verified (
  provider_id, league_id, title, original_start, new_start, new_title, new_status,
  timezone, date_only, flip_sides, source_key, source_id, source_league, source_url, companion_url
) as (
  values
    ('basketball:529419', 'basketball:409', 'Hoops vs NSA', '2026-12-06 18:30Z'::timestamptz,
      '2026-12-08 16:00Z'::timestamptz, 'NSA vs Hoops', 'finished', 'Asia/Beirut', false, true,
      'mtv_lebanon_official', '1766446', 'lebanon-division-1', 'https://www.mtv.com.lb/news/1766446',
      'https://sportmeridian.com/en/basketball/game/529419/'),
    ('handball:201901', 'handball:47', 'Ionikos vs PAOK', '2026-12-10 16:00Z',
      '2027-02-10 00:00Z', 'Ionikos vs PAOK', 'scheduled', 'Europe/Athens', true, false,
      'oche_official', '34670', 'handball-premier', 'https://statistics.handball.org.gr/gr/agperes.asp',
      'https://statistics.handball.org.gr/gr/agperMoreRes.asp?gid=34670')
), eligible as materialized (
  select q.event_id, e.home_competitor_id as previous_home, e.away_competitor_id as previous_away, v.*
  from verified v
  join private.event_reconciliation_queue q on q.external_id = v.provider_id
  join public.events e on e.id = q.event_id and e.provider_event_id = q.external_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports' and l.provider_league_id = v.league_id
  join public.competitors h on h.id = e.home_competitor_id
  join public.competitors a on a.id = e.away_competitor_id
  where q.outcome = 'unconfirmed' and (q.lease_until is null or q.lease_until < now())
    and e.provider_key = 'apisports' and e.title = v.title and e.starts_at = v.original_start
    and e.status = 'scheduled' and e.visibility = 'public'
    and e.canonical_event_id is null and e.custom_league_id is null
    and e.metadata->'official_postponement' is null and e.metadata->'official_schedule_window' is null
    and nullif(e.metadata->>'result_source_url', '') is null
    and ((v.flip_sides and h.name = 'Hoops' and a.name = 'NSA') or
      (not v.flip_sides and h.name = 'Ionikos' and a.name = 'PAOK'))
    and (select count(*) from public.event_competitors p where p.event_id = e.id and
      ((p.role = 'home' and p.position = 1 and p.competitor_id = h.id) or
       (p.role = 'away' and p.position = 2 and p.competitor_id = a.id))) = 2
    and not exists (
      select 1 from public.provider_event_sources other
      where other.provider_key = v.source_key and other.external_id = v.source_id
        and other.event_id is distinct from e.id
    )
    and not exists (
      select 1 from public.events other
      where other.id <> e.id and other.league_id = e.league_id and other.canonical_event_id is null
        and (other.starts_at at time zone v.timezone)::date = (v.new_start at time zone 'UTC')::date
        and ((other.home_competitor_id = h.id and other.away_competitor_id = a.id) or
             (other.home_competitor_id = a.id and other.away_competitor_id = h.id))
    )
  for update of q
), evidence as (
  select eligible.*,
    case when flip_sides then jsonb_build_object('home_score', 78, 'away_score', 61,
      'home_team', 'NSA', 'away_team', 'Hoops', 'source', source_key) end as result,
    jsonb_build_object('source_url', source_url, 'companion_url', companion_url,
      'original_start', original_start, 'replacement_local_date', (new_start at time zone 'UTC')::date,
      'replacement_timezone', timezone, 'precision', case when date_only then 'date' else 'exact' end,
      'checked_at', now()) as schedule_facts
  from eligible
), patched as (
  update public.events e
  set title = v.new_title, status = v.new_status, starts_at = v.new_start, starts_at_tbd = v.date_only,
    timezone = v.timezone,
    home_competitor_id = case when v.flip_sides then v.previous_away else v.previous_home end,
    away_competitor_id = case when v.flip_sides then v.previous_home else v.previous_away end,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'starts_at_precision', v.schedule_facts->>'precision',
      'official_postponement', v.schedule_facts
    ) || case when v.result is null then '{}'::jsonb else
      jsonb_build_object('result', v.result, 'result_source_url', v.source_url, 'result_verified_at', now())
      end
  from evidence v
  where e.id = v.event_id and e.status = 'scheduled' and e.starts_at = v.original_start
    and e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and e.home_competitor_id = v.previous_home and e.away_competitor_id = v.previous_away
    and nullif(e.metadata->>'result_source_url', '') is null
  returning e.id, v.*
), updated_roles as (
  update public.event_competitors p
  set role = case when p.competitor_id = v.previous_away then 'home' else 'away' end,
    position = case when p.competitor_id = v.previous_away then 1 else 2 end
  from patched v
  where v.flip_sides and p.event_id = v.id and p.competitor_id in (v.previous_home, v.previous_away)
), resolved_queue as (
  update private.event_reconciliation_queue q
  set outcome = 'resolved', lease = null, lease_until = null
  from patched v where q.event_id = v.id
), recorded_history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'scheduled', new_status, original_start, new_start, source_key from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, source_key, source_id, split_part(provider_id, ':', 1), source_league, lower(new_title),
  case when date_only then null else new_start end, new_status, 'official',
  jsonb_strip_nulls(jsonb_build_object('source_url', source_url, 'result', result, 'schedule', schedule_facts))
from patched
on conflict (provider_key, external_id) do nothing;

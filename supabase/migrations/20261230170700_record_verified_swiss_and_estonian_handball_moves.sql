-- The Swiss cup fixture has a new start. Its Estonian league counterpart remains postponed.
with verified (provider_id, league, home_id, away_id, original_start, replacement_start, timezone,
  source_key, source_id, source_league, source_url, corroborating_url) as (
  values
    ('handball:205163','handball:118','1071','1078','2026-11-21 18:00Z'::timestamptz,
      '2027-01-06 18:45Z'::timestamptz,'Europe/Zurich','gc_amicitia_official','2026-27:mobiliar:r16:amicitia-zug','mobiliar-cup-frauen',
      'https://www.gc-amicitia.ch/news/artikel/105/spl1-mobiliar-handball-cup-achtelfinal-gegen-lk-zug-verschoben/',
      'https://www.lkz-handball.ch/'),
    ('handball:204271','handball:26','206','205','2026-11-18 17:00Z',null,
      'Europe/Tallinn','estonia_handball_official','2026-27:2026-11-18:serviti-kehra','meistriliiga',
      'https://ekl.vercel.app/p/meistriliiga-klubide-tihe-mangugraafik-jatkub-kolme-kohtumisega-katsume-oma-mangu-taas-jooksma-saada-uhAbAP',
      'https://hckehra.ee/meeskond-ajakava/')
), eligible as materialized (
  select e.id, e.title, e.status as previous_status, v.*,
    coalesce(v.replacement_start, v.original_start) as display_start,
    case when v.replacement_start is null then 'postponed' else 'scheduled' end as new_status,
    jsonb_strip_nulls(jsonb_build_object(
      'source_url', v.source_url, 'corroborating_url', v.corroborating_url, 'original_start', v.original_start,
      'replacement_start', v.replacement_start, 'replacement_timezone', v.timezone, 'checked_at', now()
    )) as evidence
  from verified v
  join public.events e on e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports' and l.provider_league_id = v.league
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = 'handball:' || v.home_id
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = 'handball:' || v.away_id
  join public.event_external_ids x on x.event_id = e.id and x.provider_key = 'apisports' and x.external_id = v.provider_id
  join public.provider_event_sources s on s.event_id = e.id and s.provider_key = 'apisports' and s.external_id = v.provider_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = v.provider_id
  where e.starts_at = v.original_start and e.status = 'scheduled' and not e.starts_at_tbd
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['result', 'result_source_url',
      'official_cancellation', 'official_postponement', 'official_schedule_window'])
    and q.outcome = 'pending' and (q.lease_until is null or q.lease_until < now())
    and s.raw_payload #>> '{teams,home,id}' = v.home_id and s.raw_payload #>> '{teams,away,id}' = v.away_id
    and s.raw_payload #>> '{status,short}' = 'NS'
    and s.raw_payload->>'timestamp' = extract(epoch from v.original_start)::bigint::text
    and (v.replacement_start is null or v.replacement_start > now())
    and not exists (
      select 1 from public.events other where other.id <> e.id and other.league_id = e.league_id
        and other.visibility = 'public' and other.canonical_event_id is null and other.custom_league_id is null
        and (other.starts_at at time zone v.timezone)::date in (
          (v.original_start at time zone v.timezone)::date, (v.replacement_start at time zone v.timezone)::date
        )
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources other where other.provider_key = v.source_key
        and other.external_id = v.source_id and other.event_id is distinct from e.id
    )
  order by e.id for update of e, q
), patched as (
  update public.events e set starts_at = p.display_start, status = p.new_status, timezone = p.timezone,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object('official_postponement', p.evidence)
      || case when p.replacement_start is not null then '{"starts_at_precision":"exact"}'::jsonb else '{}'::jsonb end
  from eligible p where e.id = p.id
  returning p.*
), queue as (
  update private.event_reconciliation_queue q
  set outcome = case when p.replacement_start is null then 'postponed' else 'resolved' end,
    lease = null, lease_until = null
  from patched p where q.event_id = p.id and q.external_id = p.provider_id
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, previous_status, new_status, original_start, display_start, source_key from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, source_key, source_id, 'handball', source_league, lower(title),
  display_start, new_status, 'official', evidence
from patched
on conflict (provider_key, external_id) do nothing;

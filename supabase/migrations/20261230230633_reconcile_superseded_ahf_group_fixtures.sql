-- AHF moved Thailand out of Group B after Bangladesh withdrew. The December
-- Thailand–Australia placement match is a different fixture and is excluded.
with superseded (external_id, home_id, away_id, scheduled_at) as (
  values
    ('handball:205414', '2651', '2686', '2026-11-23 14:00Z'::timestamptz),
    ('handball:205417', '3314', '2686', '2026-11-24 10:00Z'::timestamptz)
), target as materialized (
  select e.id, e.status, e.starts_at, e.title, v.external_id,
    jsonb_build_object(
      'source_url', 'https://asianhandball.org/21awhc/',
      'results_url', 'https://asianhandball.org/21awhc/s/',
      'corroborating_url', 'https://handball.or.jp/system/prog/content.php?article_idno=1821&c=1&sc=1&sd=g',
      'reason', 'The original Group B schedule was superseded on November 16 after Thailand moved to Group A.',
      'original_start', v.scheduled_at, 'checked_at', now()
    ) as evidence
  from superseded v
  join public.events e on e.provider_key = 'apisports' and e.provider_event_id = v.external_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports'
    and l.provider_league_id = 'handball:185'
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = 'handball:' || v.home_id
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = 'handball:' || v.away_id
  join public.event_external_ids x on x.event_id = e.id and x.provider_key = 'apisports'
    and x.external_id = v.external_id
  join public.provider_event_sources s on s.event_id = e.id and s.provider_key = 'apisports'
    and s.external_id = v.external_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = v.external_id
  where e.status = 'scheduled' and e.starts_at = v.scheduled_at
    and not e.starts_at_tbd and e.visibility = 'public'
    and e.canonical_event_id is null and e.custom_league_id is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array[
      'result', 'result_source_url', 'official_cancellation', 'official_postponement', 'official_schedule_window'
    ])
    and q.outcome = 'pending' and (q.lease_until is null or q.lease_until < now())
    and s.raw_payload->>'date' = to_char(v.scheduled_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"+00:00"')
    and s.raw_payload#>>'{teams,home,id}' = v.home_id
    and s.raw_payload#>>'{teams,away,id}' = v.away_id
    and s.raw_payload#>>'{status,short}' = 'NS'
    and not exists (
      select 1 from public.provider_event_sources other
      where other.provider_key = 'ahf_schedule_notice' and other.external_id = v.external_id
        and other.event_id is distinct from e.id
    )
  for update of e, q
), patched as (
  update public.events e set status = 'cancelled', version = e.version + 1,
    updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation')
      || jsonb_build_object('official_cancellation', t.evidence)
  from target t where e.id = t.id
  returning t.*
), resolved as (
  update private.event_reconciliation_queue q
  set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id and q.external_id = p.external_id
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, status, 'cancelled', starts_at, starts_at, 'ahf_schedule_notice' from patched
)
insert into public.provider_event_sources (
  event_id, provider_key, external_id, sport_key, provider_league_id,
  normalized_title, starts_at, status, source_confidence, metadata
)
select id, 'ahf_schedule_notice', external_id, 'handball', '21awhc', lower(title), starts_at, 'cancelled', 'official', evidence
from patched
on conflict (provider_key, external_id) do nothing;

-- Restore the moved opener using both schedule legs under MLB Stats game 851294.
with eligible as materialized (
  select e.id, e.title, e.status, e.starts_at
  from public.events e
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports' and l.provider_league_id = 'baseball:6'
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = 'baseball:98'
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = 'baseball:100'
  join public.event_external_ids x on x.event_id = e.id and x.provider_key = 'apisports' and x.external_id = 'baseball:186619'
  join public.provider_event_sources s on s.event_id = e.id and s.provider_key = 'apisports' and s.external_id = x.external_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = x.external_id
  where e.provider_key = 'apisports' and e.provider_event_id = x.external_id
    and e.starts_at = '2026-11-19 08:30Z'::timestamptz and e.status in ('scheduled', 'postponed')
    and not e.starts_at_tbd and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['result', 'result_source_url',
      'official_cancellation', 'official_postponement', 'official_schedule_window'])
    and q.outcome in ('pending', 'postponed', 'unconfirmed') and (q.lease_until is null or q.lease_until < now())
    and s.raw_payload #>> '{teams,home,id}' = '98' and s.raw_payload #>> '{teams,away,id}' = '100'
    and s.raw_payload #>> '{status,short}' = 'FT' and s.raw_payload->>'date' = '2026-11-22T00:30:00+00:00'
    and s.raw_payload #>> '{scores,home,total}' = '8' and s.raw_payload #>> '{scores,away,total}' = '9'
    and not exists (
      select 1 from public.events other
      where other.id <> e.id and other.league_id = e.league_id and other.visibility = 'public'
        and other.canonical_event_id is null and other.custom_league_id is null
        and other.starts_at between '2026-11-19 00:00Z'::timestamptz and '2026-11-23 00:00Z'::timestamptz
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
        and not (
          other.provider_key = 'apisports' and other.status = 'finished'
          and exists (
            select 1 from (values
              ('baseball:186621', '2026-11-20 08:30Z'::timestamptz, '1', '2'),
              ('baseball:186623', '2026-11-21 04:30Z'::timestamptz, '5', '4'),
              ('baseball:186624', '2026-11-21 08:30Z'::timestamptz, '3', '8')
            ) companion(external_id, starts_at, home_score, away_score)
            where companion.external_id = other.provider_event_id and companion.starts_at = other.starts_at
              and companion.home_score = other.metadata #>> '{result,home_score}'
              and companion.away_score = other.metadata #>> '{result,away_score}'
          )
        )
    )
    and not exists (
      select 1 from public.provider_event_sources linked
      where linked.provider_key = 'mlb_stats' and linked.external_id = '851294' and linked.event_id is distinct from e.id
    )
  for update of e, q
), reviewed as (
  select eligible.*, '2026-11-22 00:30Z'::timestamptz after_at,
    jsonb_build_object('home_score', 8, 'away_score', 9, 'home_team', 'Adelaide Giants',
      'away_team', 'Brisbane Bandits', 'source', 'mlb_stats') result,
    jsonb_build_object(
      'source_url', 'https://adelaidegiants.com.au/game/851294/',
      'schedule_url', 'https://statsapi.mlb.com/api/v1/schedule?sportId=17&teamId=4064&startDate=2026-11-19&endDate=2026-11-22',
      'game_feed_url', 'https://statsapi.mlb.com/api/v1.1/game/851294/feed/live',
      'original_start', starts_at, 'replacement_start', '2026-11-22 00:30Z'::timestamptz,
      'completion_reason', 'Completed Early: Venue', 'checked_at', now()) evidence
  from eligible
), patched as (
  update public.events e set starts_at = p.after_at, status = 'finished', timezone = 'Australia/Adelaide',
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation')
      || jsonb_build_object('starts_at_precision', 'exact', 'result', p.result,
        'result_source_url', p.evidence->>'source_url', 'result_verified_at', now(), 'official_result_evidence', p.evidence)
  from reviewed p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id and q.external_id = 'baseball:186619'
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, status, 'finished', starts_at, after_at, 'mlb_stats' from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, 'mlb_stats', '851294', 'baseball', '17', lower(title),
  after_at, 'finished', 'official', evidence || jsonb_build_object('result', result)
from patched
on conflict (provider_key, external_id) do nothing;

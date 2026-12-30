-- The two schools explicitly identify November 28 as the replacement for November 14.
lock table public.calendar_feeds in share mode;

with target_pair as materialized (
  select e.*
  from public.events e
  join public.leagues l on l.id = e.league_id
  join public.competitors home on home.id = e.home_competitor_id
  join public.competitors away on away.id = e.away_competitor_id
  where e.provider_key = 'apisports'
    and e.provider_event_id in ('basketball:529979', 'basketball:535293')
    and l.provider_key = 'apisports' and l.provider_league_id = 'basketball:423'
    and home.provider_key = 'apisports' and home.provider_competitor_id = 'basketball:7100'
    and away.provider_key = 'apisports' and away.provider_competitor_id = 'basketball:6980'
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and e.title = 'Portland W vs Long Beach State W' and not e.starts_at_tbd
  order by e.id for update of e
), verified as materialized (
  select original.id as alias_id, played.id as canonical_id, to_jsonb(original) as original_alias
  from target_pair original
  join target_pair played on played.league_id = original.league_id
    and played.home_competitor_id = original.home_competitor_id
    and played.away_competitor_id = original.away_competitor_id
  join private.event_reconciliation_queue q on q.event_id = original.id and q.external_id = original.provider_event_id
  where original.provider_event_id = 'basketball:529979' and original.status = 'postponed'
    and original.starts_at = timestamptz '2026-11-15 01:00Z'
    and played.provider_event_id = 'basketball:535293' and played.status = 'finished'
    and played.starts_at = timestamptz '2026-11-28 23:00Z'
    and played.metadata #>> '{result,home_score}' = '104' and played.metadata #>> '{result,away_score}' = '53'
    and (q.lease_until is null or q.lease_until < now())
    and not exists (select 1 from public.calendar_feeds where is_active)
    and not exists (select 1 from public.user_follows where target_type = 'event' and target_id = original.id)
    and not exists (select 1 from public.alert_preferences where target_type = 'event' and target_id = original.id)
    and not exists (select 1 from public.notification_deliveries where event_id in (original.id,played.id))
  for update of q
), reviewed as (
  insert into private.event_identity_reviews
    (alias_event_id,canonical_event_id,evidence,original_alias,original_external_links,original_sources)
  select v.alias_id, v.canonical_id,
    jsonb_build_object('kind','reviewed-same-provider-reschedule',
      'canonicalProviderEventId','basketball:535293', 'aliasProviderEventId','basketball:529979',
      'original_postponement_url','https://portlandpilots.com/news/2026/11/13/update-on-portland-womens-basketball-game-against-long-beach-state.aspx',
      'reschedule_url','https://longbeachstate.com/news/2026/11/18/womens-basketball-womens-basketball-reschedules-matchup-at-portland',
      'result_source_url','https://portlandpilots.com/boxscore.aspx?id=13558&path=wbball'),
    v.original_alias,
    coalesce((select jsonb_agg(to_jsonb(x)) from public.event_external_ids x where x.event_id=v.alias_id),'[]'),
    coalesce((select jsonb_agg(to_jsonb(s)) from public.provider_event_sources s where s.event_id=v.alias_id),'[]')
  from verified v
  returning alias_event_id, canonical_event_id
), linked as (
  update public.events e set canonical_event_id = r.canonical_event_id, version = e.version + 1, updated_at = now()
  from reviewed r where e.id = r.alias_event_id
  returning r.alias_event_id,r.canonical_event_id
), moved_external_ids as (
  update public.event_external_ids e set event_id = l.canonical_event_id
  from linked l where e.event_id = l.alias_event_id
), moved_sources as (
  update public.provider_event_sources s set event_id = l.canonical_event_id
  from linked l where s.event_id = l.alias_event_id
)
update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
from linked l where q.event_id = l.alias_event_id;

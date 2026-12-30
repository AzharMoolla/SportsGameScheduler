-- EASL confirmed that the December 30 Taoyuan fixture was cancelled after Abra withdrew.
with target as materialized (
  select e.id, e.starts_at, e.title, e.status,
    jsonb_build_object(
      'source_url', 'https://www.gmanetwork.com/news/sports/basketball/1014146/easl-acknowledges-abra-s-exit-but-remains-mum-on-alleged-unpaid-financial-obligations/story/',
      'corroborating_url', 'https://www.abs-cbn.com/sports/basketball/2026/12/30/abra-weavers-withdraw-from-east-asia-super-league-cites-unpaid-obligations-0040',
      'reason', 'The league cancelled the game on December 30 following Abra Weavers’ withdrawal.',
      'original_start', e.starts_at, 'checked_at', now()
    ) as evidence
  from public.events e
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports'
    and l.provider_league_id = 'basketball:386'
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = 'basketball:6026'
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = 'basketball:7347'
  join public.event_external_ids x on x.event_id = e.id and x.provider_key = 'apisports'
    and x.external_id = 'basketball:524406'
  join public.provider_event_sources s on s.event_id = e.id and s.provider_key = 'apisports'
    and s.external_id = x.external_id
  where e.provider_key = 'apisports' and e.provider_event_id = x.external_id
    and e.status in ('scheduled','postponed','cancelled') and e.starts_at = '2026-12-30 11:10Z'
    and not e.starts_at_tbd and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and not (coalesce(e.metadata,'{}'::jsonb) ?| array['official_cancellation','result','result_source_url'])
    and s.raw_payload->>'date' = '2026-12-30T11:10:00+00:00'
    and s.raw_payload#>>'{teams,home,id}' = '6026' and s.raw_payload#>>'{teams,away,id}' = '7347'
    and not exists (select 1 from public.provider_event_sources other where other.provider_key = 'easl_statement'
      and other.external_id = '2026-27:taoyuan-abra:2026-12-30' and other.event_id is distinct from e.id)
  for update of e
), patched as (
  update public.events e set status = 'cancelled', version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata,'{}'::jsonb) - 'reconciliation')
      || jsonb_build_object('official_cancellation',t.evidence)
  from target t where t.id = e.id
  returning t.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where p.id = q.event_id and q.external_id = 'basketball:524406'
), history as (
  insert into public.event_status_history(event_id,old_status,new_status,old_starts_at,new_starts_at,source)
  select id,status,'cancelled',starts_at,starts_at,'easl_statement' from patched where status <> 'cancelled'
)
insert into public.provider_event_sources
  (event_id,provider_key,external_id,sport_key,provider_league_id,normalized_title,starts_at,status,source_confidence,metadata)
select id,'easl_statement','2026-27:taoyuan-abra:2026-12-30','basketball','easl',lower(title),starts_at,'cancelled','official',evidence
from patched
on conflict (provider_key, external_id) do nothing;

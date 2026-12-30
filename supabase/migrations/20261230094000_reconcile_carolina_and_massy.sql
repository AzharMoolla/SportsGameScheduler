-- Apply exact organizer decisions to two reviewed, still unresolved fixture identities.
with verified (
  provider_id, provider_league, home_id, away_id, before_status, queue_status, before_at,
  after_status, after_at, timezone, source_key, source_id, source_league, source_url, corroborating_url, result, reason
) as (
  values
    ('baseball:187368', 'baseball:25', 'baseball:323', 'baseball:322', 'postponed', 'postponed', '2026-11-17 23:21Z'::timestamptz,
      'finished', '2026-12-03 00:21Z'::timestamptz, 'America/Puerto_Rico', 'lbprc_official',
      '2026-12-02:mayaguez-carolina', 'lbprc',
      'https://ligapr.com/noticias/diaz-sella-el-triunfo-de-carolina',
      'https://eyboricua.com/mayaguez-recibe-a-carolina-esta-noche-en-el-cholo-garcia/',
      '{"home_score":4,"away_score":6,"home_team":"Indios de Mayaguez","away_team":"Gigantes de Carolina","source":"lbprc_official"}'::jsonb,
      'The league confirmed the November 17 rainout and December 2 reassignment. The team media notice listed 19:21 AST.'),
    ('handball:197167', 'handball:36', 'handball:284', 'handball:1318', 'postponed', 'archived_unconfirmed', '2026-11-13 19:30Z',
      'cancelled', '2026-11-13 19:30Z', 'Europe/Paris', 'lnh_official',
      'proligue:2026-27:r10:massy-draguignan', 'proligue',
      'https://www.lnh.fr/medias/shares/cp-lnh-les-enjeux-de-la-10e-journee-daikin-starligue-et-proligue_6ab4fe303d510ace.pdf#page=2',
      'https://www.lnh.fr/lnh/news/2026-11-09/retrait-draguignan-var-handball', null,
      'The league cancelled the exact round-ten fixture after the competition commission accepted Draguignan''s withdrawal.')
), eligible as materialized (
  select e.id, e.title, v.*
  from verified v
  join public.events e on e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports' and l.provider_league_id = v.provider_league
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports' and h.provider_competitor_id = v.home_id
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports' and a.provider_competitor_id = v.away_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = v.provider_id
  where e.status = v.before_status and e.starts_at = v.before_at and not e.starts_at_tbd
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['official_postponement','official_schedule_window','official_cancellation','result'])
    and nullif(e.metadata->>'result_source_url','') is null
    and q.outcome = v.queue_status and (q.lease_until is null or q.lease_until < now())
    and not exists (
      select 1 from public.events other
      where other.id <> e.id and other.league_id = e.league_id
        and other.canonical_event_id is null and other.visibility = 'public' and other.custom_league_id is null
        and (other.starts_at at time zone v.timezone)::date = (v.after_at at time zone v.timezone)::date
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id,a.id),(a.id,h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources s where s.provider_key = v.source_key
        and s.external_id = v.source_id and s.event_id is distinct from e.id
    )
  order by e.id for update of e, q
), proof as (
  select eligible.*, jsonb_strip_nulls(jsonb_build_object(
    'source_url', source_url, 'corroborating_url', corroborating_url, 'original_start', before_at,
    'replacement_start', case when after_at <> before_at then after_at end,
    'replacement_timezone', timezone, 'reason', reason, 'checked_at', now()
  )) as evidence
  from eligible
), patched as (
  update public.events e
  set status = p.after_status, starts_at = p.after_at, timezone = p.timezone,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata,'{}'::jsonb) - 'reconciliation') || case p.after_status
      when 'scheduled' then jsonb_build_object('official_postponement',p.evidence,'starts_at_precision','exact')
      when 'cancelled' then jsonb_build_object('official_cancellation',p.evidence)
      else jsonb_build_object('result',p.result,'result_source_url',p.source_url,'result_verified_at',now())
        || case when p.before_at <> p.after_at then jsonb_build_object('official_postponement',p.evidence) else '{}'::jsonb end
    end
  from proof p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id
), history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, before_status, after_status, before_at, after_at, source_key from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, source_key, source_id, split_part(provider_id, ':', 1), source_league, lower(title),
  after_at, after_status, 'official', evidence || jsonb_strip_nulls(jsonb_build_object('result',result))
from patched
on conflict (provider_key, external_id) do nothing;

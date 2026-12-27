-- EOK confirms PAOK's revised scheduled start and completed result.
-- FRB confirms Arad's replacement local date, with time to be announced.
-- The Bosnia federation replay corroborates the documented sixth-round result.
-- The Slovenian cup return leg is separate from the December 1 game at Polzela.
-- Preserve each canonical fixture and its original provider source.
with verified (
  provider_id, provider_league_id, title, original_start, status,
  source_key, source_id, source_league, source_url,
  home_score, away_score, home_team, away_team, replacement_start,
  replacement_local_date, replacement_timezone, schedule_url
) as (
  values
    ('basketball:512859', 'basketball:234', 'PAOK W vs Panseraikos W',
      '2026-11-28 11:00Z'::timestamptz, 'finished', 'eok_official', '2026-27-wbl1-8-paok-panserraikos',
      'allwyn-wbl1', 'https://www.basket.gr/ellinika/eidhseis/allwyn-wbl1-8i-agonistiki-apotelesmata/197020/',
      70, 57, 'PAOK', 'Panserraikos Fibran', '2026-11-29 11:00Z'::timestamptz, '2026-11-29'::date,
      'Europe/Athens', 'https://www.basket.gr/diaitites/diaitites-komisarioi-allwyn-wbl-1-wbl-2-wnl-28-29-11/196791/'),
    ('basketball:521447', 'basketball:79', 'Arad W vs Sepsi SIC W',
      '2026-11-28 16:00Z', 'postponed', 'frb_official', '2913115', 'lnbf',
      'https://www.romania.basketball/en/meciuri/2913115-fcc-baschet-uav-arad-acs-sepsi-sic-sfantu-gheorghe',
      null, null, null, null, null, '2027-02-01', 'Europe/Bucharest', null),
    ('basketball:521312', 'basketball:219', 'Play Off Sarajevo W vs Banovici W',
      '2026-11-28 17:00Z', 'finished', 'bhwbl_corroborated', '2026-27-round-6-play-off-banovici',
      'prvenstvo-bih-women', 'https://sportsport.ba/utakmica/zkk-play-off-zkk-rmu-banovici-6-kolo-kosarkasko-prvenstvo-bih-z-20262027/128006',
      63, 82, 'ŽKK Play Off', 'ŽKK RMU Banovići', '2026-12-02 17:00Z',
      '2026-12-02', 'Europe/Sarajevo', 'https://www.youtube.com/watch?v=AorW3G-Al7g'),
    ('basketball:535476', 'basketball:163', 'Terme Olimia Podčetrtek vs Polzela',
      '2026-12-01 17:00Z', 'finished', 'kzs_official', '111731',
      'pokal-spar', 'https://www.kzs.si/novica/pokal-spar-krka-po-preobratu-do-prednosti-terme-olimia-podcetrtek-izlocil-hopse',
      79, 58, 'Terme Olimia Podčetrtek', 'Hopsi Polzela', '2026-12-23 17:30Z',
      '2026-12-23', 'Europe/Ljubljana', 'https://podcetrtek.emesto.si/sport')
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
        'replacement_timezone', replacement_timezone, 'schedule_url', schedule_url, 'checked_at', now()))
    end as postponement
  from eligible
), patched as (
  update public.events e
  set status = v.status, starts_at = coalesce(v.replacement_start, e.starts_at),
    starts_at_tbd = case when v.replacement_start is not null then false else e.starts_at_tbd end,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') ||
      case when v.result is not null then
        jsonb_build_object('result', v.result, 'result_source_url', v.source_url, 'result_verified_at', now(),
          'official_postponement', v.postponement)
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
  effective_start, status,
  case when source_key = 'bhwbl_corroborated' then 'manual' else 'official' end,
  jsonb_strip_nulls(jsonb_build_object('source_url', source_url, 'result', result, 'reschedule', postponement))
from patched
on conflict (provider_key, external_id) do nothing;

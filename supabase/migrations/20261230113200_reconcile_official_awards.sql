-- Each original fixture already has the provider's Awarded code and the
-- matching score. Independent federation records establish the award.
with verified (
  provider_id, league_id, home_id, away_id, original_start, home_team, away_team,
  home_score, away_score, source_key, source_league, source_id, source_url, decision_url
) as (
  values
    ('hockey:443396', 'hockey:32', 'hockey:355', 'hockey:357', '2026-12-04 17:00Z'::timestamptz,
      'Krakow', 'Sanok', 1, 0, 'pzhl_official', 'tauron-hokej-liga', '4114',
      'https://polskihokej.eu/game/4114',
      'https://polskihokej.eu/artykul/sts-sanok-sokol-stracil-licencje-klubowa-i-nie-zagra-juz-w-tym-sezonie-tauron-hokej-ligi'),
    ('hockey:443400', 'hockey:32', 'hockey:356', 'hockey:357', '2026-12-06 17:00Z',
      'MMKS Podhale', 'Sanok', 1, 0, 'pzhl_official', 'tauron-hokej-liga', '4115',
      'https://polskihokej.eu/game/4115',
      'https://polskihokej.eu/artykul/26-kolejka-tauron-hokej-ligi-wicelider-wygrywa-w-sosnowcu'),
    ('hockey:443407', 'hockey:32', 'hockey:360', 'hockey:357', '2026-12-18 16:00Z',
      'Tychy', 'Sanok', 1, 0, 'pzhl_official', 'tauron-hokej-liga', '4124',
      'https://polskihokej.eu/game/4124',
      'https://polskihokej.eu/artykul/sts-sanok-sokol-stracil-licencje-klubowa-i-nie-zagra-juz-w-tym-sezonie-tauron-hokej-ligi'),
    ('handball:198095', 'handball:1', 'handball:4', 'handball:9', '2026-11-21 17:00Z',
      'Feldkirch W', 'Korneuburg W', 12, 0, 'oehb_official', 'wha-meisterliga', '90876',
      'https://www.oehb.at/de/bewerbe/oems/num-90876',
      'https://oehb-handball.liga.nu/cgi-bin/WebObjects/nuLigaDokumentHBAT.woa/wa/nuDokument?dokument=meetingReportHB&meeting=90876')
), eligible as materialized (
  select e.id, e.title, v.*
  from verified v
  join private.event_reconciliation_queue q on q.external_id = v.provider_id
  join public.events e on e.id = q.event_id and e.provider_key = 'apisports'
    and e.provider_event_id = v.provider_id and e.starts_at = v.original_start
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports'
    and l.provider_league_id = v.league_id
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = v.home_id
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = v.away_id
  join public.provider_event_sources s on s.provider_key = 'apisports'
    and s.external_id = v.provider_id and s.event_id = e.id
  where q.outcome in ('pending', 'unconfirmed')
    and (q.lease_until is null or q.lease_until < now())
    and e.status = 'scheduled' and e.visibility = 'public'
    and e.canonical_event_id is null and e.custom_league_id is null
    and nullif(e.metadata->>'result_source_url', '') is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['official_cancellation','official_postponement'])
    and s.raw_payload #>> '{status,short}' = 'AW'
    and s.raw_payload #>> '{scores,home}' = v.home_score::text
    and s.raw_payload #>> '{scores,away}' = v.away_score::text
    and not exists (
      select 1 from public.events other
      where other.id <> e.id and other.league_id = e.league_id and other.visibility = 'public'
        and other.canonical_event_id is null and other.custom_league_id is null
        and other.starts_at between e.starts_at - interval '24 hours' and e.starts_at + interval '24 hours'
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources other
      where other.provider_key = v.source_key and other.external_id = v.source_id
        and other.event_id is distinct from e.id
    )
  order by q.event_id for update of q, e
), proof as (
  select eligible.*, jsonb_build_object(
    'home_score', home_score, 'away_score', away_score, 'home_team', home_team,
    'away_team', away_team, 'source', source_key, 'ending', 'awarded'
  ) as result,
  jsonb_build_object('source_url', source_url, 'corroborating_url', decision_url,
    'original_start', original_start, 'checked_at', now()) as evidence
  from eligible
), patched as (
  update public.events e
  set status = 'finished', version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'result', p.result, 'result_source_url', p.source_url, 'result_verified_at', now(),
      'official_result_evidence', p.evidence
    )
  from proof p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id
), history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'scheduled', 'finished', original_start, original_start, source_key from patched
)
insert into public.provider_event_sources (event_id, provider_key, external_id, sport_key, provider_league_id,
  normalized_title, starts_at, status, source_confidence, metadata)
select id, source_key, source_id, split_part(provider_id, ':', 1), source_league,
  lower(title), original_start, 'finished', 'official', evidence || jsonb_build_object('result', result)
from patched
on conflict (provider_key, external_id) do nothing;

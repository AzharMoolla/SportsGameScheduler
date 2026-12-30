-- Reviewed matching fixture identities with results or replacement dates.
with verified (provider_id, league, home_id, away_id, before_at, after_at, timezone, precision,
  source_key, source_id, source_league, confidence, source_url, companion_url, home_team, away_team,
  home_score, away_score, raw_status) as (
  values
    ('basketball:535328', 'basketball:379', '5089', '8180', '2026-12-11 00:00Z'::timestamptz,
     '2026-12-18 00:00Z'::timestamptz, 'America/La_Paz', 'exact',
     'lapatria_match_report', 'libobasquet:2026-12-17:can-aremis', 'libobasquet', 'manual',
     'https://lapatria.bo/deportes/victoria-can-aremis-ultima-fecha-libobasquet/',
     'https://liboadictos.com/libobasquet-2026-27/fase-regional-libobasquet-2026-27/',
     'CAN Oruro', 'Aremis', 94, 74, 'FT'),
    ('basketball:537673', 'basketball:206', '5935', '7532', '2026-12-11 22:45Z',
     '2026-12-11 22:45Z', 'America/Argentina/Buenos_Aires', 'exact',
     'argentina_lfb_official', '2026-27:apertura-centro:instituto-independiente', 'lfb', 'official',
     'https://webadc.gesdeportiva.es/lfb/noticia/54091/grito-de-independiente-en-un-gran-segundo-tiempo',
     'https://webadc.gesdeportiva.es/lfb/partido/v2ikvgVXxYhmgMruVnZKqG9CXoeXeh3zH8bwCSzLabFpNoMPs7q2WI7A%3D%3D/instituto-vs-independiente-nqn',
     'Instituto Córdoba', 'Independiente de Neuquén', 74, 85, 'NS'),
    ('handball:200683', 'handball:66', '578', '4800', '2026-12-12 20:00Z',
     '2026-12-12 20:00Z', 'Europe/Amsterdam', 'exact',
     'eo_handbal_official', '2026-12-12:eo-unitas', 'next-handball-league-men', 'official',
     'https://www.eenohandbal.nl/%F0%9D%97%A2%F0%9D%97%BC%F0%9D%98%80%F0%9D%98%81%F0%9D%97%B6%F0%9D%97%BB%F0%9D%97%B4-%F0%9D%97%98%F0%9D%97%A2-%F0%9D%98%84%F0%9D%97%AE%F0%9D%97%B0%F0%9D%97%B5%F0%9D%98%81-%F0%9D%97%BD%F0%9D%97%B6/',
     'https://www.handbalinside.nl/eo-eindelijke-beste-in-drentse-derby-in-de-eredivisie/',
     'Oosting/E&O', 'HV Unitas', 31, 27, 'NS'),
    ('hockey:443865', 'hockey:74', '1491', '1085', '2026-12-09 19:00Z',
     '2027-01-25 19:00Z', 'Europe/Prague', 'exact',
     'ullh_official', '2461', 'ullh', 'official',
     'https://www.univerzitnihokej.cz/zapas/2461-aka-rup', 'https://www.czehockey.cz/game/detail/234058',
     'ZČU Akademici Plzeň', 'UPCE Riders Pardubice', null, null, 'NS'),
    ('handball:199927', 'handball:127', '5007', '753', '2026-12-05 17:00Z',
     '2027-02-06 00:00Z', 'Europe/Warsaw', 'date',
     'zprp_official', '206815', '12010', 'official',
     'https://rozgrywki.zprp.pl/?Mecz=206815&Rozgrywki=12010&Sezon=195', 'https://zprp.pl/archiwa/283960',
     'Aurum Gorzów', 'KPR Padwa Zamość', null, null, 'NS'),
    ('handball:199942', 'handball:127', '733', '691', '2026-12-19 17:00Z',
     '2027-03-13 00:00Z', 'Europe/Warsaw', 'date',
     'zprp_official', '206826', '12010', 'official',
     'https://rozgrywki.zprp.pl/?Mecz=206826&Rozgrywki=12010&Sezon=195', 'https://zprp.pl/archiwa/284825',
     'Siódemka Miedź Legnica', 'Sandra Spa Pogoń Szczecin', null, null, 'NS')
), eligible as materialized (
  select e.id, e.title, e.status as previous_status, v.*
  from verified v
  join public.events e on e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports' and l.provider_league_id = v.league
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = split_part(v.provider_id, ':', 1) || ':' || v.home_id
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = split_part(v.provider_id, ':', 1) || ':' || v.away_id
  join public.event_external_ids x on x.event_id = e.id and x.provider_key = 'apisports' and x.external_id = v.provider_id
  join public.provider_event_sources s on s.event_id = e.id and s.provider_key = 'apisports' and s.external_id = v.provider_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = v.provider_id
  where e.starts_at = v.before_at and e.status in ('scheduled', 'postponed') and not e.starts_at_tbd
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['result', 'result_source_url',
      'official_cancellation', 'official_postponement', 'official_schedule_window'])
    and q.outcome in ('pending', 'postponed', 'unconfirmed') and (q.lease_until is null or q.lease_until < now())
    and s.raw_payload #>> '{teams,home,id}' = v.home_id
    and s.raw_payload #>> '{teams,away,id}' = v.away_id
    and s.raw_payload #>> '{status,short}' = v.raw_status
    and s.raw_payload->>'date' = to_char(
      (case when v.raw_status = 'FT' then v.after_at else v.before_at end) at time zone 'UTC',
      'YYYY-MM-DD"T"HH24:MI:SS"+00:00"')
    and (v.raw_status <> 'FT' or (
      coalesce(s.raw_payload #>> '{scores,home,total}', s.raw_payload #>> '{scores,home}') = v.home_score::text
      and coalesce(s.raw_payload #>> '{scores,away,total}', s.raw_payload #>> '{scores,away}') = v.away_score::text))
    and ((v.home_score is null and v.after_at > now()) or (v.home_score is not null and v.after_at <= now()))
    and not exists (
      select 1 from public.events other where other.id <> e.id and other.league_id = e.league_id
        and other.visibility = 'public' and other.canonical_event_id is null and other.custom_league_id is null
        and (other.starts_at between v.after_at - interval '48 hours' and v.after_at + interval '48 hours'
          or other.starts_at between v.before_at - interval '48 hours' and v.before_at + interval '48 hours')
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources other where other.provider_key = v.source_key
        and other.external_id = v.source_id and other.event_id is distinct from e.id
    )
  order by e.id for update of e, q
), reviewed as (
  select eligible.*, case when home_score is null then 'scheduled' else 'finished' end as new_status,
    case when home_score is not null then jsonb_build_object(
      'home_score', home_score, 'away_score', away_score, 'home_team', home_team,
      'away_team', away_team, 'source', source_key, 'ending', 'regulation'
    ) end as result,
    jsonb_build_object('source_url', source_url, 'corroborating_url', companion_url,
      'original_start', before_at, 'replacement_timezone', timezone, 'checked_at', now())
      || case when precision = 'date' then jsonb_build_object(
        'window_start_local_date', (after_at at time zone timezone)::date,
        'window_end_local_date', (after_at at time zone timezone)::date)
      else jsonb_build_object('replacement_start', after_at) end as evidence
  from eligible
), patched as (
  update public.events e
  set starts_at = p.after_at, starts_at_tbd = p.precision = 'date', status = p.new_status, timezone = p.timezone,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation')
      || jsonb_build_object('starts_at_precision', p.precision)
      || case when p.precision = 'date' then jsonb_build_object('official_schedule_window', p.evidence)
        when p.result is null then jsonb_build_object('official_postponement', p.evidence)
        else jsonb_build_object('result', p.result, 'result_source_url', p.source_url,
          'result_verified_at', now(), 'official_result_evidence', p.evidence)
      end
  from reviewed p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id and q.external_id = p.provider_id
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, previous_status, new_status, before_at, after_at, source_key from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, source_key, source_id, split_part(provider_id, ':', 1), source_league, lower(title),
  after_at, new_status, confidence,
  evidence || jsonb_strip_nulls(jsonb_build_object('result', result, 'starts_at_precision', precision))
from patched
on conflict (provider_key, external_id) do nothing;

-- Two corroborated finals and three dated league reschedules. Preserve the existing provider identities.
with verified (provider_id, league, home_id, away_id, before_at, after_at, timezone, precision,
  source_key, source_id, source_league, confidence, source_url, companion_url, home_team, away_team,
  home_score, away_score, raw_status) as (
  values
    ('handball:201892', 'handball:47', '2172', '396', '2026-12-05 16:00Z'::timestamptz,
     '2026-12-05 16:00Z'::timestamptz, 'Europe/Athens', 'exact',
     'hellenic_handball_official', '2026-27:premier:r11:athinaikos-aris-nikaias', 'handball-premier', 'official',
     'https://www.handball.org.gr/handball-premier/5636-handball-premier-2026-2027-11',
     'https://www.handball.org.gr/press-room/diaitisia/5633-5-9-12-2026',
     'Athinaikos', 'Aris Nikaias', 28, 38, 'NS'),
    ('basketball:521014', 'basketball:123', '2554', '7952', '2026-12-05 17:00Z',
     '2026-12-07 14:30Z', 'Europe/Sarajevo', 'exact',
     'sportradar_match_result', '74998614', 'prvenstvo-bih', 'manual',
     'https://statshub.sportradar.com/sportradar/en/match/74998614',
     'https://sportsport.ba/utakmica/kk-zrinjski-mostar-kk-drina-princip-9-kolo-kosarkasko-prvenstvo-bih-m-20262027/127717',
     'Zrinjski Mostar', 'Drina Princip', 94, 79, 'FT'),
    ('handball:197000', 'handball:12', '110', '106', '2026-11-21 17:00Z',
     '2027-01-27 17:00Z', 'Europe/Prague', 'exact',
     'cz_handball_federation', '97798661-c166-4c80-acb6-856c0c9a17d9', 'chance-extraliga', 'official',
     'https://www.handball.cz/souteze/muzi/extraliga/detail/zapas/97798661-c166-4c80-acb6-856c0c9a17d9',
     'https://m.onlajny.com/match/index/date/2026-11-21/id/535018',
     'HCB Karviná', 'HC Dukla Praha', null, null, 'NS'),
    ('hockey:443865', 'hockey:74', '1491', '1085', '2026-12-09 19:00Z',
     '2027-01-25 19:00Z', 'Europe/Prague', 'exact',
     'cz_university_hockey_official', '2461', 'ullh', 'official',
     'https://www.univerzitnihokej.cz/zapas/2461-aka-rup',
     'https://www.czehockey.cz/game/detail/234058',
     'ZČU Akademici Plzeň', 'UPCE Riders Pardubice', null, null, 'NS'),
    ('basketball:523879', 'basketball:61', '6123', '6580', '2026-12-03 17:00Z',
     '2027-01-26 17:00Z', 'Europe/Vilnius', 'exact',
     'nkl_official', '125907', 'nkl', 'official',
     'https://nkl.lt/matches/125907/',
     'https://nkl.lt/komandos/jurbarko-jurbarkas-karys-manvesta/',
     'Jurbarko Jurbarkas-Karys-Manvesta', 'Kauno r. Omega-Tauras-LSU', null, null, 'NS')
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
    and s.raw_payload->>'timestamp' = extract(epoch from case when v.raw_status = 'FT' then v.after_at else v.before_at end)::bigint::text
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

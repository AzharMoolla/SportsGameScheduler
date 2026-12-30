-- Prefer official box scores, including the scoring order for two neutral-site fixtures.
with verified (provider_id, league, home_id, away_id, before_at, provider_at, after_at, timezone,
  source_key, source_id, source_league, source_url, companion_url, home_team, away_team,
  provider_home_score, provider_away_score, home_score, away_score) as (
  values
    ('handball:197390', 'handball:98', 'handball:902', 'handball:906',
      '2026-11-21 17:00Z'::timestamptz, '2026-11-20 17:30Z'::timestamptz, '2026-11-20 17:30Z'::timestamptz, 'Europe/Bratislava',
      'szh_official', '90530', 'extraliga', 'https://slovakhandball.sk/matches/90530',
      'https://hkkosice.sk/zapasy-vysledky-tabulky/nike-handball-extraliga/', 'HK Košice', 'MHC ŠTART Nové Zámky', 30, 38, 30, 38),
    ('handball:197393', 'handball:98', 'handball:909', 'handball:911',
      '2026-11-21 17:00Z', '2026-11-20 17:30Z', '2026-11-20 17:30Z', 'Europe/Bratislava',
      'szh_official', '90529', 'extraliga', 'https://slovakhandball.sk/matches/90529?seasonId=13',
      'https://www.hkto.sk/zapasy/', 'ŠKP Bratislava', 'HK AGRO Topoľčany', 27, 27, 27, 27),
    ('handball:200208', 'handball:82', 'handball:4464', 'handball:3487',
      '2026-11-21 15:00Z', '2026-11-25 18:30Z', '2026-11-21 15:00Z', 'Europe/Warsaw',
      'zprp_official', '207234', '12013', 'https://rozgrywki.zprp.pl/?Mecz=207234&Rozgrywki=12013&Sezon=195',
      'https://zgoda-rudaslaska.com.pl/mecz.php?id=39720', 'KS Zgoda Ruda Śląska', 'START Pietrowice Wielkie', 38, 18, 38, 18),
    ('basketball:512855', 'basketball:234', 'basketball:3688', 'basketball:3691',
      '2026-11-21 15:00Z', '2026-11-23 15:00Z', '2026-11-23 15:00Z', 'Europe/Athens',
      'hellenicbf_official', '196447', 'wbl1', 'https://www.basket.gr/ellinika/eidhseis/allwyn-wbl1-pas-giannina-paok-74-57/196447/',
      'https://www.basket.gr/ellinika/eidhseis/enimerosi-gia-to-programma-9-11-2/195061/', 'PAS Giannina', 'PAOK', 74, 57, 74, 57),
    ('handball:205412', 'handball:185', 'handball:3315', 'handball:3314',
      '2026-11-23 08:00Z', '2026-11-25 06:00Z', '2026-11-25 06:00Z', 'Asia/Almaty',
      'ahf_official', '45067', '21awhc', 'https://asianhandball.org/match/45067/',
      'https://asianhandball.org/21awhc/s/', 'India', 'Australia', 19, 28, 28, 19),
    ('handball:205413', 'handball:185', 'handball:2646', 'handball:2654',
      '2026-11-23 12:00Z', '2026-11-25 12:00Z', '2026-11-25 12:00Z', 'Asia/Almaty',
      'ahf_official', '45070', '21awhc', 'https://asianhandball.org/match/45070/',
      'https://www.ihf.info/index.php/media-center/news/japan-china-korea-and-kazakhstan-stay-unbeaten-after-three-matches-2026-ahf-asian', 'Kazakhstan', 'Uzbekistan', 32, 29, 32, 29),
    ('handball:205420', 'handball:185', 'handball:3315', 'handball:2654',
      '2026-11-25 06:00Z', '2026-11-28 08:00Z', '2026-11-28 08:00Z', 'Asia/Almaty',
      'ahf_official', '45076', '21awhc', 'https://asianhandball.org/match/45076/',
      'https://asianhandball.org/21awhc/s/', 'India', 'Uzbekistan', 28, 26, 26, 28),
    ('basketball:503112', 'basketball:34', 'basketball:2258', 'basketball:470',
      '2026-11-18 17:30Z', '2026-12-03 17:30Z', '2026-12-03 17:30Z', 'Europe/Copenhagen',
      'basketligaen_official', '2026-12-03:bears-academy-svendborg', 'basketligaen', 'https://www.basketligaen.dk/game-schedule',
      'https://statshub.sportradar.com/sportradar/en/match/76841526', 'Bears Academy', 'Svendborg Rabbits', 97, 105, 97, 105),
    ('basketball:523844', 'basketball:61', 'basketball:6123', 'basketball:5627',
      '2026-11-19 17:00Z', '2026-12-08 17:00Z', '2026-12-08 17:00Z', 'Europe/Vilnius',
      'urbo_nkl_official', '2026-12-08:jurbarkas-stekas', 'urbo-nkl', 'https://nkl.lt/30-rezultatyviu-perdavimu-isdalije-jurbarkieciai-nepaliko-vilciu-stekui/',
      'https://nkl.lt/komandos/ukmerges-stekas/', 'Jurbarkas-Karys-Manvesta', 'Ukmergės Stekas', 94, 74, 94, 74)
), eligible as materialized (
  select e.id, e.title, e.status as previous_status, v.*
  from verified v
  join public.events e on e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports' and l.provider_league_id = v.league
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = v.home_id
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = v.away_id
  join public.event_external_ids x on x.event_id = e.id and x.provider_key = 'apisports' and x.external_id = v.provider_id
  join public.provider_event_sources s on s.event_id = e.id and s.provider_key = 'apisports' and s.external_id = v.provider_id
  join private.event_reconciliation_queue q on q.event_id = e.id and q.external_id = v.provider_id
  where e.starts_at = v.before_at and e.status in ('scheduled', 'postponed') and not e.starts_at_tbd
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['result', 'result_source_url',
      'official_cancellation', 'official_postponement', 'official_schedule_window'])
    and q.outcome in ('pending', 'postponed', 'unconfirmed') and (q.lease_until is null or q.lease_until < now())
    and s.raw_payload #>> '{teams,home,id}' = split_part(v.home_id, ':', 2)
    and s.raw_payload #>> '{teams,away,id}' = split_part(v.away_id, ':', 2)
    and s.raw_payload #>> '{status,short}' = 'FT'
    and s.raw_payload->>'date' = to_char(v.provider_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"+00:00"')
    and coalesce(s.raw_payload #>> '{scores,home,total}', s.raw_payload #>> '{scores,home}') = v.provider_home_score::text
    and coalesce(s.raw_payload #>> '{scores,away,total}', s.raw_payload #>> '{scores,away}') = v.provider_away_score::text
    and v.after_at <= now()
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
  select eligible.*, jsonb_build_object(
    'home_score', home_score, 'away_score', away_score, 'home_team', home_team,
    'away_team', away_team, 'source', source_key, 'ending', 'regulation'
  ) as result,
  jsonb_build_object('source_url', source_url, 'corroborating_url', companion_url,
    'original_start', before_at, 'replacement_start', after_at, 'replacement_timezone', timezone,
    'provider_reported_start', provider_at, 'provider_reported_home_score', provider_home_score,
    'provider_reported_away_score', provider_away_score, 'checked_at', now()) as evidence
  from eligible
), patched as (
  update public.events e set starts_at = p.after_at, status = 'finished', timezone = p.timezone,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation')
      || jsonb_build_object('starts_at_precision', 'exact', 'result', p.result, 'result_source_url', p.source_url,
        'result_verified_at', now(), 'official_result_evidence', p.evidence)
  from reviewed p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id and q.external_id = p.provider_id
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, previous_status, 'finished', before_at, after_at, source_key from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, source_key, source_id, split_part(provider_id, ':', 1), source_league, lower(title),
  after_at, 'finished', 'official', evidence || jsonb_build_object('result', result)
from patched
on conflict (provider_key, external_id) do nothing;

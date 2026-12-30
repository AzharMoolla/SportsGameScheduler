-- Exact organizer evidence for five completed matches and one confirmed replacement date.
with verified (provider_id, league, home_id, away_id, original_start, confirmed_start, timezone,
  source_key, source_id, source_league, source_url, companion_url, home_team, away_team,
  home_score, away_score) as (
  values
    ('basketball:521569', 'basketball:265', '5656', '3931', '2026-12-19 17:00Z'::timestamptz,
      '2026-12-23 17:00Z'::timestamptz, 'Europe/Belgrade', 'rkscs_official', '1zls:67', '1zls',
      'https://rkscs.rs/utakmica/1zls/67', 'https://rkscs.rs/takmicenja?izvor=dscore&liga=282&tab=tabela',
      'Vojvodina 021', 'Duga', 73, 76),
    ('basketball:521571', 'basketball:265', '6584', '3940', '2026-12-19 17:00Z',
      '2026-12-23 14:00Z', 'Europe/Belgrade', 'rkscs_official', '1zls:70', '1zls',
      'https://rkscs.rs/utakmica/1zls/70', 'https://rkscs.rs/takmicenja?izvor=dscore&liga=282&tab=tabela',
      'Ras', 'Kraljevo', 83, 51),
    ('basketball:524145', 'basketball:85', '1058', '1055', '2026-12-15 17:00Z',
      '2026-12-23 14:30Z', 'Europe/Belgrade', 'kls_official', '2026-27:r11:beograd-kolubara', 'kls',
      'https://kls.rs/okk-beograd-preko-kolubare-do-druge-ovosezonske-pobede/',
      'https://host.srbijasport.net/club/152-beograd', 'OKK Beograd', 'Kolubara', 95, 87),
    ('basketball:524157', 'basketball:85', '5440', '1673', '2026-12-19 15:00Z',
      '2026-12-22 15:30Z', 'Europe/Belgrade', 'kls_official', '2026-27:r12:radnicki-sloga', 'kls',
      'https://kls.rs/krstasi-prekinuli-negativni-niz/',
      'https://kls.rs/krstasi-protiv-kraljevcana-traze-prvi-trijumf/', 'BKK Radnički', 'Sloga', 91, 80),
    ('handball:205583', 'handball:107', '981', '991', '2026-12-16 17:00Z',
      '2026-12-15 19:00Z', 'Europe/Madrid', 'villa_aranda_official', '2026-27:r2:eivissa-aranda', 'copa-del-rey',
      'https://www.bmvilladearanda.com/el-tubos-aranda-saca-el-billete-para-la-tercera-ronda-copera-en-ibiza/',
      'https://www.bmvilladearanda.com/el-tubos-aranda-busca-el-pase-a-la-tercera-ronda-copera-en-ibiza/',
      'Eivissa', 'Villa de Aranda', 21, 34),
    ('basketball:530708', 'basketball:423', '7058', '7067', '2026-12-06 19:00Z',
      '2027-01-28 00:00Z', 'America/Chicago', 'ndsu_athletics_official', 'wbb:17934', 'ncaa-women',
      'https://gobison.com/news/2026/12/6/womens-basketball-ndsu-womens-basketball-game-against-northern-iowa-rescheduled',
      'https://gobison.com/game-center/17934', 'North Dakota State', 'Northern Iowa', null, null)
), eligible as materialized (
  select e.id, e.title, e.status as old_status, v.*,
    case when v.home_score is null then 'scheduled' else 'finished' end as new_status,
    case when v.home_score is not null then jsonb_build_object(
      'home_score', v.home_score, 'away_score', v.away_score, 'home_team', v.home_team,
      'away_team', v.away_team, 'source', v.source_key, 'ending', 'regulation'
    ) end as result,
    jsonb_build_object('source_url', v.source_url, 'companion_url', v.companion_url,
      'original_start', v.original_start, 'replacement_start', v.confirmed_start,
      'replacement_timezone', v.timezone, 'checked_at', now()) as evidence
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
  where e.starts_at = v.original_start and e.status in ('scheduled', 'postponed') and not e.starts_at_tbd
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['result', 'result_source_url',
      'official_cancellation', 'official_postponement', 'official_schedule_window'])
    and q.outcome in ('pending', 'postponed', 'unconfirmed') and (q.lease_until is null or q.lease_until < now())
    and s.raw_payload #>> '{teams,home,id}' = v.home_id
    and s.raw_payload #>> '{teams,away,id}' = v.away_id
    and (
      (v.home_score is null and v.confirmed_start > now() and s.raw_payload #>> '{status,short}' in ('NS', 'POST')
        and s.raw_payload->>'date' = to_char(v.original_start at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"+00:00"'))
      or (v.home_score is not null and v.confirmed_start <= now() and s.raw_payload #>> '{status,short}' = 'FT'
        and s.raw_payload->>'date' = to_char(v.confirmed_start at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"+00:00"')
        and coalesce(s.raw_payload #>> '{scores,home,total}', s.raw_payload #>> '{scores,home}') = v.home_score::text
        and coalesce(s.raw_payload #>> '{scores,away,total}', s.raw_payload #>> '{scores,away}') = v.away_score::text)
    )
    and not exists (
      select 1 from public.events other where other.id <> e.id and other.league_id = e.league_id
        and other.visibility = 'public' and other.canonical_event_id is null and other.custom_league_id is null
        and other.starts_at between v.confirmed_start - interval '48 hours' and v.confirmed_start + interval '48 hours'
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
    )
    and not exists (
      select 1 from public.provider_event_sources other where other.provider_key = v.source_key
        and other.external_id = v.source_id and other.event_id is distinct from e.id
    )
  order by e.id for update of e, q
), patched as (
  update public.events e
  set starts_at = p.confirmed_start, status = p.new_status, timezone = p.timezone,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation')
      || jsonb_build_object('starts_at_precision', 'exact') || case when p.result is null
        then jsonb_build_object('official_postponement', p.evidence)
        else jsonb_build_object('result', p.result, 'result_source_url', p.source_url,
          'result_verified_at', now(), 'official_result_evidence', p.evidence)
      end
  from eligible p where e.id = p.id
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id and q.external_id = p.provider_id
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, old_status, new_status, original_start, confirmed_start, source_key from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, source_key, source_id, split_part(provider_id, ':', 1), source_league, lower(title),
  confirmed_start, new_status, 'official', evidence || jsonb_strip_nulls(jsonb_build_object('result', result))
from patched
on conflict (provider_key, external_id) do nothing;

-- Correct the existing API-Sports fixture, never import a second event.
with verified (
  provider_id, provider_league_id, title, original_start, new_start, new_status,
  source_key, source_id, source_league, source_url, timezone, window_start, window_end,
  corroborating_url
) as (
  values
    ('basketball:501986', 'basketball:228', 'Radotin vs USK Prague B',
      '2026-11-27 18:45Z'::timestamptz, '2027-01-17 18:45Z'::timestamptz, 'scheduled',
      'cz_basketball_official', '535450', '1-liga-west', 'https://www.cz.basketball/zapas/535450',
      'Europe/Prague', null::date, null::date, 'https://statshub.sportradar.com/sportradar/en/match/72628594/statistics'),
    ('basketball:523875', 'basketball:61', 'Silute vs Telsiai',
      '2026-12-03 16:00Z', '2027-01-26 16:00Z', 'scheduled',
      'nkl_official', '125915', 'urbo-nkl', 'https://nkl.lt/matches/125915/',
      'Europe/Vilnius', null, null, 'https://statshub.sportradar.com/sportradar/en/match/75110030'),
    ('handball:196262', 'handball:112', 'Drott Halmstad W vs Kroppskultur Dam W',
      '2026-12-19 14:00Z', '2027-01-10 12:45Z', 'scheduled',
      'kroppskultur_official', '26-1-1121-070', 'damallsvenskan',
      'https://www.kroppskultur.com/kalender/?AID=15878973&ID=488188',
      'Europe/Stockholm', null, null, null),
    ('rugby:56293', 'rugby:31', 'Agronomia vs AA Coimbra',
      '2026-11-28 14:00Z', null, 'scheduled',
      'super_xv_official', 'agronomia-rugby-aac-campeonato-2026-27', 'super-xv',
      'https://superxv.pt/jogos/agronomia-rugby-aac-campeonato-2026-27',
      'Europe/Lisbon', '2027-01-08', '2027-01-10', 'https://superxv.pt/calendario?jornada=9'),
    ('rugby:56294', 'rugby:31', 'Benfica vs CDUL',
      '2026-11-28 14:00Z', null, 'scheduled',
      'super_xv_official', 'sl-benfica-cdul-campeonato-2026-27', 'super-xv',
      'https://superxv.pt/jogos/sl-benfica-cdul-campeonato-2026-27',
      'Europe/Lisbon', '2027-01-08', '2027-01-10', 'https://superxv.pt/calendario?jornada=9'),
    ('rugby:56296', 'rugby:31', 'Santarem vs Tecnico',
      '2026-11-28 14:00Z', null, 'scheduled',
      'super_xv_official', 'rc-santarem-cr-tecnico-campeonato-2026-27', 'super-xv',
      'https://superxv.pt/jogos/rc-santarem-cr-tecnico-campeonato-2026-27',
      'Europe/Lisbon', '2027-01-08', '2027-01-10', 'https://superxv.pt/calendario?jornada=9'),
    ('hockey:446393', 'hockey:40', 'Sverdlovsk Region W vs Ufa W',
      '2026-12-20 08:00Z', '2026-12-20 08:00Z', 'cancelled',
      'whl_official', '905010', 'whl-women',
      'https://whl.ru/game/1434/905010/summary/',
      'Asia/Yekaterinburg', null, null, 'https://t.me/hcagidel/12931')
), eligible as materialized (
  select q.event_id, v.*
  from verified v
  join private.event_reconciliation_queue q on q.external_id = v.provider_id
  join public.events e on e.id = q.event_id and e.provider_event_id = q.external_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports'
    and l.provider_league_id = v.provider_league_id
  where q.outcome = 'unconfirmed' and (q.lease_until is null or q.lease_until < now())
    and e.provider_key = 'apisports' and e.title = v.title and e.starts_at = v.original_start
    and e.status = 'scheduled' and e.visibility = 'public'
    and e.canonical_event_id is null and e.custom_league_id is null
    and e.metadata->'official_postponement' is null and e.metadata->'official_schedule_window' is null
    and e.metadata->'official_cancellation' is null and nullif(e.metadata->>'result_source_url', '') is null
    and not exists (
      select 1 from public.provider_event_sources other
      where other.provider_key = v.source_key and other.external_id = v.source_id
        and other.event_id is distinct from e.id
    )
    and not exists (
      select 1 from public.events other
      where v.new_start is distinct from v.original_start and other.id <> e.id
        and other.league_id = e.league_id
        and other.home_competitor_id = e.home_competitor_id
        and other.away_competitor_id = e.away_competitor_id and other.canonical_event_id is null
        and (other.starts_at at time zone v.timezone)::date between
          coalesce(v.window_start, (v.new_start at time zone v.timezone)::date)
          and coalesce(v.window_end, (v.new_start at time zone v.timezone)::date)
    )
  for update of q
), evidence as (
  select eligible.*, jsonb_strip_nulls(jsonb_build_object(
    'source_url', source_url, 'original_start', original_start,
    'replacement_start', case when new_start is distinct from original_start then new_start end,
    'replacement_local_date', case when new_start is distinct from original_start then (new_start at time zone timezone)::date end,
    'replacement_timezone', timezone, 'window_start_local_date', window_start,
    'window_end_local_date', window_end, 'corroborating_url', corroborating_url, 'checked_at', now()
  )) as source_facts
  from eligible
), patched as (
  update public.events e
  set status = v.new_status, starts_at = v.new_start, starts_at_tbd = v.new_start is null,
    timezone = v.timezone, version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      case
        when v.new_status = 'cancelled' then 'official_cancellation'
        when v.window_start is not null then 'official_schedule_window'
        else 'official_postponement'
      end, v.source_facts
    )
  from evidence v
  where e.id = v.event_id and e.status = 'scheduled' and e.starts_at = v.original_start
    and e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and e.metadata->'official_postponement' is null and e.metadata->'official_schedule_window' is null
    and e.metadata->'official_cancellation' is null and nullif(e.metadata->>'result_source_url', '') is null
  returning e.id, v.*
), resolved_queue as (
  update private.event_reconciliation_queue q
  set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id
), recorded_history as (
  insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, 'scheduled', new_status, original_start, new_start, source_key from patched
)
insert into public.provider_event_sources
  (event_id, provider_key, external_id, sport_key, provider_league_id, normalized_title,
   starts_at, status, source_confidence, metadata)
select id, source_key, source_id, split_part(provider_id, ':', 1), source_league, lower(title),
  new_start, new_status, 'official', source_facts
from patched
on conflict (provider_key, external_id) do nothing;

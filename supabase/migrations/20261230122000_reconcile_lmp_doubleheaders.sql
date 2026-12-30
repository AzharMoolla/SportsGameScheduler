-- MLB's winter-ball schedule gives game two a nominal slot five minutes after
-- game one. The exact first pitch is in each gamePk's play-by-play record.
with verified (provider_id, game_pk, game_number, old_status, original_start, first_pitch, nominal_start,
  zone, home_id, away_id, home_team, away_team, home_score, away_score) as (
  values
    ('baseball:186364', '850405', 1, 'finished', '2026-11-22 01:10Z'::timestamptz,
      '2026-11-22 01:02:48Z'::timestamptz, '2026-11-22 01:00Z'::timestamptz, 'America/Hermosillo',
      '307', '299', 'Yaquis de Obregon', 'Aguilas de Mexicali', 6, 5),
    ('baseball:186357', '850397', 2, 'scheduled', '2026-11-21 02:10Z',
      '2026-11-22 03:47:40Z', '2026-11-22 01:05Z', 'America/Hermosillo',
      '307', '299', 'Yaquis de Obregon', 'Aguilas de Mexicali', 2, 3),
    ('baseball:186414', '850359', 1, 'finished', '2026-12-04 03:30Z',
      '2026-12-04 01:01:13Z', '2026-12-04 01:00Z', 'America/Tijuana',
      '299', '1012', 'Aguilas de Mexicali', 'Jaguares de Nayarit', 2, 3),
    ('baseball:186404', '850353', 2, 'postponed', '2026-12-02 03:30Z',
      '2026-12-04 03:35:30Z', '2026-12-04 01:05Z', 'America/Tijuana',
      '299', '1012', 'Aguilas de Mexicali', 'Jaguares de Nayarit', 5, 3)
), eligible as materialized (
  select e.id, e.title, v.*,
    'https://www.lmp.mx/boxscore/' || v.game_pk as box_score,
    'https://statsapi.mlb.com/api/v1.1/game/' || v.game_pk || '/feed/live' as play_by_play
  from verified v
  join public.events e on e.provider_key = 'apisports' and e.provider_event_id = v.provider_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports'
    and l.provider_league_id = 'baseball:22'
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = 'baseball:' || v.home_id
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = 'baseball:' || v.away_id
  join public.event_external_ids x on x.event_id = e.id and x.provider_key = 'apisports'
    and x.external_id = v.provider_id
  join public.provider_event_sources s on s.event_id = e.id and s.provider_key = 'apisports'
    and s.external_id = v.provider_id
  where e.status = v.old_status and e.starts_at = v.original_start and not e.starts_at_tbd
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and nullif(e.metadata->>'result_source_url', '') is null
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['official_cancellation', 'official_postponement', 'official_schedule_window'])
    and s.raw_payload #>> '{status,short}' = 'FT'
    and s.raw_payload #>> '{teams,home,id}' = v.home_id and s.raw_payload #>> '{teams,away,id}' = v.away_id
    and s.raw_payload #>> '{scores,home,total}' = v.home_score::text
    and s.raw_payload #>> '{scores,away,total}' = v.away_score::text
    and (v.old_status <> 'finished' or (
      e.metadata #>> '{result,home_score}' = v.home_score::text
      and e.metadata #>> '{result,away_score}' = v.away_score::text
    ))
    and not exists (
      select 1 from public.events other
      where other.id <> e.id and other.league_id = e.league_id and other.visibility = 'public'
        and other.canonical_event_id is null and other.custom_league_id is null
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
        and other.starts_at between v.first_pitch - interval '10 minutes' and v.first_pitch + interval '10 minutes'
        and not exists (select 1 from verified mate where mate.provider_id = other.provider_event_id
          and other.provider_key = 'apisports' and mate.original_start = other.starts_at)
    )
    and not exists (
      select 1 from public.provider_event_sources other
      where other.provider_key = 'lmp_official' and other.external_id = v.game_pk and other.event_id is distinct from e.id
    )
  order by e.id for update of e
), locked_queue as materialized (
  select q.event_id, q.outcome, q.lease_until
  from private.event_reconciliation_queue q
  join eligible e on e.id = q.event_id and e.provider_id = q.external_id
  order by q.event_id for update of q
), ready as (
  select e.*,
    jsonb_build_object('home_score', home_score, 'away_score', away_score,
      'home_team', home_team, 'away_team', away_team, 'source', 'lmp_official') as result,
    jsonb_build_object('source_url', play_by_play, 'league_box_score_url', box_score, 'gamePk', game_pk,
      'game_number', game_number, 'original_start', original_start, 'mlb_nominal_slot', nominal_start,
      'actual_first_pitch', first_pitch, 'checked_at', now()) as evidence
  from eligible e left join locked_queue q on q.event_id = e.id
  where (q.lease_until is null or q.lease_until < now())
    and ((e.old_status = 'finished' and (q.outcome is null or q.outcome = 'resolved'))
      or (e.old_status = 'scheduled' and q.outcome in ('pending', 'unconfirmed'))
      or (e.old_status = 'postponed' and q.outcome = 'postponed'))
), patched as (
  update public.events e
  set status = 'finished', starts_at = p.first_pitch, timezone = p.zone,
    version = e.version + 1, updated_at = now(), last_checked_at = now(),
    metadata = (coalesce(e.metadata, '{}'::jsonb) - 'reconciliation') || jsonb_build_object(
      'result', p.result, 'result_source_url', p.play_by_play, 'result_verified_at', now(),
      'official_result_evidence', p.evidence, 'starts_at_precision', 'exact')
  from ready p
  where e.id = p.id and (select count(*) from ready sibling where sibling.zone = p.zone) = 2
  returning p.*
), resolved as (
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  from patched p where q.event_id = p.id and q.external_id = p.provider_id and q.outcome <> 'resolved'
), history as (
  insert into public.event_status_history(event_id, old_status, new_status, old_starts_at, new_starts_at, source)
  select id, old_status, 'finished', original_start, first_pitch, 'lmp_official' from patched
)
insert into public.provider_event_sources (event_id, provider_key, external_id, sport_key, provider_league_id,
  normalized_title, starts_at, status, source_confidence, metadata)
select id, 'lmp_official', game_pk, 'baseball', '22', lower(title), first_pitch, 'finished',
  'official', evidence || jsonb_build_object('result', result)
from patched
on conflict (provider_key, external_id) do nothing;

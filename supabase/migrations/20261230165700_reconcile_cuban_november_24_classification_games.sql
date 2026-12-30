-- November 24 Cuban classification game sheets confirm exact start, home side and signed result.
with verified (provider_id, league, home_id, away_id, before_at, after_at, timezone, precision,
  source_key, source_id, source_league, confidence, source_url, companion_url, home_team, away_team,
  home_score, away_score, raw_status) as (
  values
    ('baseball:192345', 'baseball:9', '121', '124', '2026-11-24 18:30Z'::timestamptz, '2026-11-24 18:30Z'::timestamptz, 'America/Havana', 'exact',
     'cuba_serie_nacional_box_score', '65:313', 'serie-nacional-65', 'official',
     'https://www.baseballdecuba.com/content/files/2026/11/BEIM_Box-Score-Juego-313.pdf',
     'https://www.baseballdecuba.com/las-tunas-dispara-cinco-jonrones-industriales-blanquea-a-matanzas-y-cienfuegos-fabrica-11-carreras-en-un-inning/', 'Artemisa', 'Cienfuegos', 5, 18, 'NS'),
    ('baseball:192346', 'baseball:9', '122', '127', '2026-11-24 18:30Z'::timestamptz, '2026-11-24 18:30Z'::timestamptz, 'America/Havana', 'exact',
     'cuba_serie_nacional_box_score', '65:319', 'serie-nacional-65', 'official',
     'https://www.baseballdecuba.com/content/files/2026/11/BEIM_Box-Score-Juego-319.pdf',
     'https://www.baseballdecuba.com/las-tunas-dispara-cinco-jonrones-industriales-blanquea-a-matanzas-y-cienfuegos-fabrica-11-carreras-en-un-inning/', 'Camagüey', 'Holguín', 4, 3, 'NS'),
    ('baseball:192347', 'baseball:9', '123', '135', '2026-11-24 18:30Z'::timestamptz, '2026-11-24 18:30Z'::timestamptz, 'America/Havana', 'exact',
     'cuba_serie_nacional_box_score', '65:318', 'serie-nacional-65', 'official',
     'https://www.baseballdecuba.com/content/files/2026/11/BEIM_Box-Score-Juego-318.pdf',
     'https://www.baseballdecuba.com/las-tunas-dispara-cinco-jonrones-industriales-blanquea-a-matanzas-y-cienfuegos-fabrica-11-carreras-en-un-inning/', 'Ciego de Ávila', 'Santiago de Cuba', 2, 1, 'NS'),
    ('baseball:192348', 'baseball:9', '128', '131', '2026-11-24 18:30Z'::timestamptz, '2026-11-24 18:30Z'::timestamptz, 'America/Havana', 'exact',
     'cuba_serie_nacional_box_score', '65:314', 'serie-nacional-65', 'official',
     'https://www.baseballdecuba.com/content/files/2026/11/BEIM_Box-Score-Juego-314.pdf',
     'https://www.baseballdecuba.com/las-tunas-dispara-cinco-jonrones-industriales-blanquea-a-matanzas-y-cienfuegos-fabrica-11-carreras-en-un-inning/', 'Industriales', 'Matanzas', 11, 0, 'NS')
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
        and (other.starts_at at time zone v.timezone)::date = (v.after_at at time zone v.timezone)::date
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
      'away_team', away_team, 'source', source_key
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

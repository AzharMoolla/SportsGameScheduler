-- Reuse a stored exact-ID final during a normal recovery lease. Keep the
-- original observation time so a replay cannot simulate provider freshness.
create function public.reconcile_apisports_cached_final(
  p_event_id uuid,
  p_lease uuid,
  p_source_seen timestamptz,
  p_observation jsonb
)
returns boolean
language plpgsql security definer
set search_path = '' as $$
declare
  queued private.event_reconciliation_queue;
  fixture public.events;
  cached public.provider_event_sources;
  source_start timestamptz;
  saved integer;
begin
  if p_source_seen is null or not isfinite(p_source_seen) or p_source_seen > now()
    or p_observation->>'status' is distinct from 'finished'
    or p_observation #>> '{result,source}' is distinct from 'apisports'
    or jsonb_typeof(p_observation #> '{result,home_score}') is distinct from 'number'
    or jsonb_typeof(p_observation #> '{result,away_score}') is distinct from 'number'
    or not pg_catalog.pg_input_is_valid(p_observation->>'source_starts_at', 'timestamp with time zone')
  then return false; end if;
  source_start := (p_observation->>'source_starts_at')::timestamptz;
  if source_start is null or not isfinite(source_start) or source_start > p_source_seen then return false; end if;

  select q.* into queued from private.event_reconciliation_queue q
  where q.event_id = p_event_id and q.lease = p_lease and q.lease_until > now()
    and q.external_id = p_observation->>'external_id' and q.outcome not in ('resolved', 'archived_unconfirmed')
  for update;
  if not found then return false; end if;

  select e.* into fixture from public.events e
  join public.event_external_ids x on x.event_id = e.id and x.provider_key = 'apisports'
    and x.external_id = queued.external_id
  join public.leagues l on l.id = e.league_id and l.provider_key = 'apisports'
    and l.provider_league_id = p_observation->>'provider_league_id'
  join public.competitors h on h.id = e.home_competitor_id and h.provider_key = 'apisports'
    and h.provider_competitor_id = p_observation->>'home_provider_id'
  join public.competitors a on a.id = e.away_competitor_id and a.provider_key = 'apisports'
    and a.provider_competitor_id = p_observation->>'away_provider_id'
  where e.id = queued.event_id and e.provider_key = 'apisports' and e.provider_event_id = queued.external_id
    and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
    and e.status in ('scheduled', 'postponed') and not e.starts_at_tbd and e.starts_at < now() - interval '48 hours'
    and source_start between e.starts_at - interval '48 hours' and e.starts_at + interval '48 hours'
    and (e.last_checked_at is null or e.last_checked_at <= p_source_seen)
    and not (coalesce(e.metadata, '{}'::jsonb) ?| array['result_source_url', 'official_cancellation',
      'official_postponement', 'official_schedule_window'])
    and not exists (
      select 1 from public.events other where other.id <> e.id and other.league_id = e.league_id
        and other.visibility = 'public' and other.canonical_event_id is null and other.custom_league_id is null
        and other.starts_at between source_start - interval '6 hours' and source_start + interval '6 hours'
        and other.status <> 'cancelled'
        and (other.home_competitor_id, other.away_competitor_id) in ((h.id, a.id), (a.id, h.id))
    )
  for update of e;
  if not found then return false; end if;

  select s.* into cached from public.provider_event_sources s
  where s.event_id = fixture.id and s.provider_key = 'apisports' and s.external_id = queued.external_id
    and s.last_seen_at = p_source_seen and s.starts_at = source_start
    and s.raw_payload = p_observation->'raw_payload'
    and coalesce(s.raw_payload #>> '{game,status,short}', s.raw_payload #>> '{status,short}') = 'FT'
  for update;
  if not found then return false; end if;

  if fixture.starts_at is distinct from source_start then
    saved := public.apply_apisports_fixture_time_observations(p_source_seen, jsonb_build_array(jsonb_build_object(
      'event_id', fixture.id, 'provider_id', queued.external_id, 'starts_at', source_start, 'status', 'finished',
      'league_id', fixture.league_id, 'home_id', fixture.home_competitor_id, 'away_id', fixture.away_competitor_id,
      'result', p_observation->'result'
    )));
  else
    saved := public.apply_apisports_result_observations(p_source_seen, jsonb_build_array(jsonb_build_object(
      'event_id', fixture.id, 'status', 'finished', 'result', p_observation->'result'
    )));
    if saved = 1 then
      insert into public.event_status_history (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
      values (fixture.id, fixture.status, 'finished', fixture.starts_at, source_start, 'apisports_cached_reconciliation');
    end if;
  end if;
  if saved <> 1 then return false; end if;

  update public.provider_event_sources s set status = 'finished',
    metadata = coalesce(s.metadata, '{}'::jsonb) || '{"recovery_query":"stored_observation"}'::jsonb
  where s.id = cached.id;
  update private.event_reconciliation_queue q set outcome = 'resolved', lease = null, lease_until = null
  where q.event_id = fixture.id;
  return true;
end $$;

revoke all on function public.reconcile_apisports_cached_final(uuid, uuid, timestamptz, jsonb) from public, anon, authenticated;
grant execute on function public.reconcile_apisports_cached_final(uuid, uuid, timestamptz, jsonb) to service_role;

create or replace function public.apply_apisports_result_observations(
  p_observed_at timestamptz,
  p_observations jsonb
)
returns integer
language sql
set search_path = ''
as $$
  with candidates as (
    select observation.*, count(*) over (partition by observation.event_id) as identity_count
    from jsonb_to_recordset(p_observations)
      as observation(event_id uuid, status text, result jsonb)
  ), updated as (
    update public.events e
    set status = c.status,
      metadata = case
        when c.status in ('finished', 'cancelled', 'postponed') then e.metadata - 'reconciliation'
        else e.metadata
      end || case when c.result is null then '{}'::jsonb else jsonb_build_object('result', c.result) end,
      version = e.version + 1,
      last_checked_at = p_observed_at
    from candidates c
    where e.id = c.event_id and c.identity_count = 1
      and isfinite(p_observed_at)
      and c.status in ('scheduled', 'live', 'finished', 'cancelled', 'postponed')
      and (c.result is null or jsonb_typeof(c.result) = 'object' and c.result->>'source' = 'apisports')
      and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
      and e.provider_key in ('thesportsdb', 'apisports', 'pandascore', 'openf1', 'apisports_f1', 'ics')
      and (e.last_checked_at is null or e.last_checked_at <= p_observed_at)
      and (e.status <> 'finished' or c.status = 'finished' and nullif(e.metadata->>'result_source_url', '') is null)
      and (e.status is distinct from c.status or c.result is not null and e.metadata->'result' is distinct from c.result)
    returning e.id
  )
  select count(*)::integer from updated
$$;

revoke all on function public.apply_apisports_result_observations(timestamptz,jsonb) from public, anon, authenticated;
grant execute on function public.apply_apisports_result_observations(timestamptz,jsonb) to service_role;

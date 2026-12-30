-- Attach provider observations after the canonical identity has been recorded.
create function public.attach_apisports_staged_fixture_sources(
  p_observed_at timestamptz,
  p_sources jsonb
)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  linked integer;
begin
  if p_observed_at is null or p_sources is null or jsonb_typeof(p_sources) <> 'array' then
    raise exception 'Expected an observation clock and source array';
  end if;

  if jsonb_array_length(p_sources) not between 1 and 1000 then
    raise exception 'Expected between 1 and 1000 sources';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_sources) as value
    group by value->>'external_id'
    having count(*) > 1
  ) then
    raise exception 'Repeated API-Sports source identity';
  end if;

  update public.provider_event_sources source
  set event_id = incoming.event_id,
      provider_league_id = incoming.provider_league_id,
      normalized_title = incoming.normalized_title,
      starts_at = incoming.starts_at,
      status = incoming.status
  from jsonb_to_recordset(p_sources) as incoming(
    external_id text, event_id uuid, provider_league_id text, normalized_title text,
    starts_at timestamptz, status text
  )
  join public.event_external_ids identity on identity.provider_key = 'apisports'
    and identity.external_id = incoming.external_id and identity.event_id = incoming.event_id
  where source.provider_key = 'apisports' and source.external_id = incoming.external_id
    and source.last_seen_at = p_observed_at
    and (source.event_id, source.provider_league_id, source.normalized_title, source.starts_at, source.status)
      is distinct from (incoming.event_id, incoming.provider_league_id, incoming.normalized_title, incoming.starts_at, incoming.status);

  get diagnostics linked = row_count;
  return linked;
end;
$$;

revoke all on function public.attach_apisports_staged_fixture_sources(timestamptz, jsonb)
from public, anon, authenticated;
grant execute on function public.attach_apisports_staged_fixture_sources(timestamptz, jsonb)
to service_role;

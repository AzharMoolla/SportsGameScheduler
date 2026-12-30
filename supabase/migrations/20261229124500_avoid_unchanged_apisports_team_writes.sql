create function public.resolve_apisports_team_identifiers(p_sport_id uuid, p_teams jsonb)
returns table(id uuid, provider_competitor_id text)
language plpgsql
set search_path = ''
as $$
begin
  if p_sport_id is null or p_teams is null or jsonb_typeof(p_teams) <> 'array' then
    raise exception 'Expected a sport and team array';
  end if;

  if jsonb_array_length(p_teams) not between 1 and 500 then
    raise exception 'Expected between 1 and 500 teams';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_teams) as entry(external_id text, name text)
    where nullif(entry.external_id, '') is null or nullif(entry.name, '') is null
  ) then
    raise exception 'Expected a provider identity and name for each team';
  end if;

  insert into public.competitors as existing
    (sport_id, kind, name, provider_key, provider_competitor_id)
  select p_sport_id, 'team', entry.name, 'apisports', entry.external_id
  from jsonb_to_recordset(p_teams) as entry(external_id text, name text)
  order by entry.external_id
  on conflict on constraint competitors_provider_key_provider_competitor_id_key do update
  set sport_id = excluded.sport_id, kind = excluded.kind, name = excluded.name
  where (existing.sport_id, existing.kind, existing.name)
    is distinct from (excluded.sport_id, excluded.kind, excluded.name);

  return query
  select competitor.id, competitor.provider_competitor_id
  from jsonb_to_recordset(p_teams) as entry(external_id text)
  join public.competitors as competitor on competitor.provider_competitor_id = entry.external_id
  where competitor.provider_key = 'apisports';
end;
$$;

revoke all on function public.resolve_apisports_team_identifiers(uuid, jsonb)
from public, anon, authenticated;
grant execute on function public.resolve_apisports_team_identifiers(uuid, jsonb)
to service_role;

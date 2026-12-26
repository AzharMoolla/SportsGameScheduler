-- Fixture responses identify participants. Only roster responses update team metadata.
create function public.sync_thesportsdb_competitors(
  p_sport_id uuid, p_league_id uuid, p_roster boolean, p_competitors jsonb
)
returns table (provider_id text, competitor_id uuid)
language plpgsql
set search_path = ''
as $$
begin
  if jsonb_array_length(p_competitors) > 200 then
    raise exception 'Competitor batch exceeds 200 records';
  end if;

  insert into public.competitors as existing
    (sport_id, league_id, kind, name, logo_url, country, provider_key, provider_competitor_id)
  select p_sport_id, p_league_id, observation.kind, observation.name,
    nullif(btrim(observation.badge), ''), nullif(btrim(observation.country), ''), 'thesportsdb', observation.id
  from jsonb_to_recordset(p_competitors) as observation(id text, kind text, name text, badge text, country text)
  left join public.competitors saved
    on saved.provider_key = 'thesportsdb' and saved.provider_competitor_id = observation.id
  where p_roster or saved.id is null
  on conflict (provider_key, provider_competitor_id) do update set
    name = case when nullif(existing.theme->>'cito_fighter_id', '') is not null then existing.name else excluded.name end,
    logo_url = coalesce(excluded.logo_url, existing.logo_url),
    country = coalesce(excluded.country, existing.country)
  where p_roster and (
    (nullif(existing.theme->>'cito_fighter_id', '') is null and existing.name is distinct from excluded.name)
    or (excluded.logo_url is not null and existing.logo_url is distinct from excluded.logo_url)
    or (excluded.country is not null and existing.country is distinct from excluded.country)
  );

  return query
    select saved.provider_competitor_id, saved.id
    from public.competitors saved
    where saved.provider_key = 'thesportsdb'
      and saved.provider_competitor_id in (select observation.id from jsonb_to_recordset(p_competitors) observation(id text));
end;
$$;

revoke execute on function public.sync_thesportsdb_competitors(uuid, uuid, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.sync_thesportsdb_competitors(uuid, uuid, boolean, jsonb) to service_role;

-- Reviewed identities, not a merge-by-name heuristic. Preserve provider rows/UUIDs.
-- Deployment is deliberately separate from local preparation.
create or replace function private.canonical_league_id(value uuid)
returns uuid language sql immutable set search_path='' as $$
  select case value
    when '56532587-f612-4f12-9912-126af4ea38a7'::uuid then 'b17488a4-3f70-42d3-a39a-89475287af54'::uuid
    when '79831874-7e55-4cc0-89a0-3007df257d8b'::uuid then 'e7d30a9d-6cdc-4586-8800-eefd14270142'::uuid
    when '7fd390bc-3565-44df-accc-d0709044f842'::uuid then '38fc07a2-08ea-4fc9-ab02-f72ee1daf464'::uuid
    when 'dd9ba800-4869-4d79-aa9b-e1adb1f37772'::uuid then '04bc99e4-9123-4319-b576-c09e6a2b9a20'::uuid
    when '73ad74c7-a473-4d0b-921d-7e8771130b63'::uuid then 'a6d061b4-4500-4040-8988-97d883a7426e'::uuid
    else value end;
$$;
revoke all on function private.canonical_league_id(uuid) from public, anon, authenticated;

-- Abort rather than silently combine independent notification consents.
do $$
begin
  if (select count(*) from public.leagues a join public.leagues c on c.id=private.canonical_league_id(a.id)
      where a.id<>c.id and a.sport_id=c.sport_id and lower(a.name)=lower(c.name)) <> 5 then
    raise exception 'Reviewed league identities changed; inspect before migrating';
  end if;
  if exists(select 1 from public.user_follows where target_type='league'
    group by user_id,private.canonical_league_id(target_id),intent having count(*)>1)
    or exists(select 1 from public.alert_preferences where target_type='league'
    group by user_id,private.canonical_league_id(target_id) having count(*)>1) then
    raise exception 'Conflicting follows or alert consents need owner-preserving reconciliation';
  end if;
end $$;

-- All existing provider references retain their provenance and primary keys.
do $$
declare relation_name text;
begin
  foreach relation_name in array array['events','competitors','seasons','source_targets','watch_links','team_assets'] loop
    execute format('update public.%I set league_id=private.canonical_league_id(league_id) where league_id<>private.canonical_league_id(league_id)', relation_name);
  end loop;
end $$;
update public.user_follows set target_id=private.canonical_league_id(target_id)
  where target_type='league' and target_id<>private.canonical_league_id(target_id);
update public.alert_preferences set target_id=private.canonical_league_id(target_id)
  where target_type='league' and target_id<>private.canonical_league_id(target_id);
update public.leagues set is_public=false where id<>private.canonical_league_id(id);

-- Future hydrations must not reopen retired league pills or split references again.
create or replace function private.normalize_league_reference()
returns trigger language plpgsql set search_path='' as $$
begin
  new.league_id:=private.canonical_league_id(new.league_id);
  return new;
end $$;
create or replace function private.normalize_league_follow()
returns trigger language plpgsql set search_path='' as $$
begin
  if new.target_type='league' then new.target_id:=private.canonical_league_id(new.target_id); end if;
  return new;
end $$;
create or replace function private.keep_league_alias_private()
returns trigger language plpgsql set search_path='' as $$
begin
  if new.id<>private.canonical_league_id(new.id) then new.is_public:=false; end if;
  return new;
end $$;
-- These run as the caller: grant only what these non-privileged triggers need.
grant usage on schema private to authenticated, service_role;
grant execute on function private.canonical_league_id(uuid) to authenticated, service_role;
revoke all on function private.normalize_league_reference(), private.normalize_league_follow(), private.keep_league_alias_private() from public, anon, authenticated;
do $$
declare relation_name text;
begin
  foreach relation_name in array array['events','competitors','seasons','source_targets','watch_links','team_assets'] loop
    execute format('create trigger normalize_league_reference before insert or update of league_id on public.%I for each row execute function private.normalize_league_reference()',relation_name);
  end loop;
end $$;
create trigger normalize_league_follow before insert or update of target_type,target_id on public.user_follows
  for each row execute function private.normalize_league_follow();
create trigger normalize_league_alert before insert or update of target_type,target_id on public.alert_preferences
  for each row execute function private.normalize_league_follow();
create trigger keep_league_alias_private before insert or update on public.leagues
  for each row execute function private.keep_league_alias_private();
notify pgrst,'reload schema';

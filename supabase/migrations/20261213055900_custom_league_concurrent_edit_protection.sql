create or replace function private.touch_custom_league_revision()
returns trigger language plpgsql set search_path='' as $$
begin
  new.updated_at:=clock_timestamp();
  return new;
end;
$$;
revoke all on function private.touch_custom_league_revision() from public, anon, authenticated;
create trigger touch_custom_league_revision before update on public.custom_leagues
for each row execute function private.touch_custom_league_revision();

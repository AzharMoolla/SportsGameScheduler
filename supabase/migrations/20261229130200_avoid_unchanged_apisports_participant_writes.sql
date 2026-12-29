create function public.apply_apisports_fixture_participants(p_participants jsonb)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  saved integer;
begin
  if p_participants is null or jsonb_typeof(p_participants) <> 'array' then
    raise exception 'Expected a participant array';
  end if;

  if jsonb_array_length(p_participants) not between 1 and 1000 then
    raise exception 'Expected between 1 and 1000 participants';
  end if;

  insert into public.event_competitors as existing (event_id, competitor_id, role, position)
  select entry.event_id, entry.competitor_id, entry.role, entry.position
  from jsonb_to_recordset(p_participants) as entry(event_id uuid, competitor_id uuid, role text, position integer)
  join public.events as fixture on fixture.id = entry.event_id
    and fixture.provider_key = 'apisports' and fixture.canonical_event_id is null
  order by entry.event_id, entry.competitor_id
  on conflict (event_id, competitor_id) do update
  set role = excluded.role, position = excluded.position
  where (existing.role, existing.position) is distinct from (excluded.role, excluded.position);

  get diagnostics saved = row_count;
  return saved;
end;
$$;

revoke all on function public.apply_apisports_fixture_participants(jsonb)
from public, anon, authenticated;
grant execute on function public.apply_apisports_fixture_participants(jsonb)
to service_role;

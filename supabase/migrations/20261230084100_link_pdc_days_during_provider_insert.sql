create or replace function public.insert_thesportsdb_fixture_batch(p_fixtures jsonb)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  written integer;
begin
  if p_fixtures is null or jsonb_typeof(p_fixtures) <> 'array' then
    raise exception 'Expected a fixture array';
  end if;

  if jsonb_array_length(p_fixtures) not between 1 and 250 then
    raise exception 'Expected between 1 and 250 fixtures';
  end if;

  with pdc_linked as materialized (
    select * from public.link_pdc_competition_days((
      select coalesce(jsonb_agg(item || jsonb_build_object('checked_at', item->'last_checked_at')), '[]'::jsonb)
      from jsonb_array_elements(p_fixtures) item
      where lower(item->>'title') ~ '^paddy power world darts championship day[[:space:]]+(18|19|20)$'
    ))
  ), inserted as (
    insert into public.events (
      id, sport_id, league_id, venue_id, provider_key, provider_event_id,
      kind, status, title, short_title, starts_at, starts_at_tbd, visibility,
      home_competitor_id, away_competitor_id, metadata, payload_hash,
      last_checked_at, source_confidence
    )
    select fixture.id, fixture.sport_id, fixture.league_id, fixture.venue_id,
      'thesportsdb', fixture.provider_event_id, fixture.kind, fixture.status,
      fixture.title, fixture.short_title, fixture.starts_at, fixture.starts_at_tbd, 'public',
      fixture.home_competitor_id, fixture.away_competitor_id, fixture.metadata, fixture.payload_hash,
      fixture.last_checked_at, 'provider'
    from jsonb_to_recordset(p_fixtures) as fixture(
      id uuid, sport_id uuid, league_id uuid, venue_id uuid, provider_event_id text,
      kind text, status text, title text, short_title text, starts_at timestamptz,
      starts_at_tbd boolean, home_competitor_id uuid, away_competitor_id uuid,
      metadata jsonb, payload_hash text, last_checked_at timestamptz
    )
    where not exists (select 1 from pdc_linked l where l.provider_event_id = fixture.provider_event_id)
    returning id, kind, home_competitor_id, away_competitor_id
  ), inserted_participants as (
    insert into public.event_competitors (event_id, competitor_id, role, position)
    select fixture.id, participant.id, participant.role, participant.position
    from inserted as fixture
    cross join lateral (values
      (fixture.home_competitor_id, case when fixture.kind = 'fight_card' then 'participant' else 'home' end, 1),
      (fixture.away_competitor_id, case when fixture.kind = 'fight_card' then 'participant' else 'away' end, 2)
    ) as participant(id, role, position)
    where participant.id is not null and (
      participant.position = 1 or participant.id is distinct from fixture.home_competitor_id
    )
  ), inferred_bouts as (
    insert into public.event_bouts
      (event_id, red_corner_competitor_id, blue_corner_competitor_id, bout_order, status, metadata)
    select id, home_competitor_id, away_competitor_id, 1, 'scheduled',
      '{"source":"title_inference","completeness":"main_event_only"}'::jsonb
    from inserted
    where kind = 'fight_card' and home_competitor_id is not null and away_competitor_id is not null
      and home_competitor_id <> away_competitor_id
  )
  select count(*)::integer into written from inserted;
  return written;
end;
$$;

revoke all on function public.insert_thesportsdb_fixture_batch(jsonb) from public, anon, authenticated;
grant execute on function public.insert_thesportsdb_fixture_batch(jsonb) to service_role;

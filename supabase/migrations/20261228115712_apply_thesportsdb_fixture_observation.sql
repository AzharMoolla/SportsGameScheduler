-- A fixture revision, its audit history, and derived participation are one write.
create function public.apply_thesportsdb_fixture_observation(
  p_event_id uuid,
  p_expected_version integer,
  p_expected_payload_hash text,
  p_observation jsonb
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  previous public.events%rowtype;
  observed record;
begin
  select * into observed
  from jsonb_to_record(p_observation) as input(
    provider_event_id text, title text, status text, starts_at timestamptz,
    starts_at_tbd boolean, venue_id uuid, checked_at timestamptz,
    payload_hash text, metadata jsonb, clear_opponent_hold boolean,
    write_team_ids boolean, replace_participants boolean, is_combat boolean,
    home_id uuid, away_id uuid
  );

  select * into previous
  from public.events
  where id = p_event_id and provider_key = 'thesportsdb'
    and provider_event_id = observed.provider_event_id
    and canonical_event_id is null and custom_league_id is null
  for update;

  if not found or previous.version is distinct from p_expected_version
    or previous.payload_hash is distinct from p_expected_payload_hash
    or previous.last_checked_at > observed.checked_at
  then
    return false;
  end if;

  update public.events
  set title = observed.title, status = observed.status, starts_at = observed.starts_at,
    starts_at_tbd = observed.starts_at_tbd, venue_id = observed.venue_id,
    version = previous.version + 1, updated_at = observed.checked_at,
    last_checked_at = observed.checked_at, payload_hash = observed.payload_hash,
    source_confidence = 'provider', metadata = observed.metadata,
    visibility = case when observed.clear_opponent_hold then 'public' else previous.visibility end,
    home_competitor_id = case when observed.write_team_ids then observed.home_id else previous.home_competitor_id end,
    away_competitor_id = case when observed.write_team_ids then observed.away_id else previous.away_competitor_id end
  where id = previous.id;

  if previous.status is distinct from observed.status or previous.starts_at is distinct from observed.starts_at then
    insert into public.event_status_history
      (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
    values (previous.id, previous.status, observed.status, previous.starts_at, observed.starts_at, 'thesportsdb');
  end if;

  if observed.replace_participants then
    delete from public.event_competitors where event_id = previous.id;
    insert into public.event_competitors (event_id, competitor_id, role, position)
    select previous.id, participant.id, participant.role, participant.position
    from (values
      (observed.home_id, case when observed.is_combat then 'participant' else 'home' end, 1),
      (observed.away_id, case when observed.is_combat then 'participant' else 'away' end, 2)
    ) as participant(id, role, position)
    where participant.id is not null and (participant.position = 1 or participant.id is distinct from observed.home_id);

    if observed.is_combat and observed.home_id is not null and observed.away_id is not null
      and observed.home_id <> observed.away_id then
      delete from public.event_bouts where event_id = previous.id
        and metadata @> '{"source":"title_inference"}'::jsonb;
      insert into public.event_bouts
        (event_id, red_corner_competitor_id, blue_corner_competitor_id, bout_order, status, metadata)
      values (previous.id, observed.home_id, observed.away_id, 1, 'scheduled',
        '{"source":"title_inference","completeness":"main_event_only"}'::jsonb);
    end if;
  end if;

  return true;
end;
$$;

revoke all on function public.apply_thesportsdb_fixture_observation(uuid, integer, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.apply_thesportsdb_fixture_observation(uuid, integer, text, jsonb)
  to service_role;

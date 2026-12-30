create table private.thesportsdb_result_checks (
  event_id uuid primary key references public.events(id) on delete cascade,
  external_id text not null,
  starts_at timestamptz not null,
  attempted_at timestamptz not null,
  confirmed_status text check (confirmed_status in ('finished', 'cancelled'))
);

alter table private.thesportsdb_result_checks enable row level security;
alter table private.thesportsdb_result_checks force row level security;
revoke all on private.thesportsdb_result_checks from public, anon, authenticated, service_role;
grant select on private.thesportsdb_result_checks to silbo_backup_reader;

create function public.claim_thesportsdb_result_checks(p_limit integer)
returns table (event_id uuid, external_id text, provider_league_id text,
  sport_key text, starts_at timestamptz, starts_at_tbd boolean, attempted_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare
  checked_at timestamptz := now();
  slot timestamptz := date_trunc('hour', checked_at, 'UTC');
  remaining integer;
begin
  if extract(hour from slot at time zone 'UTC') not in (1, 13)
    or coalesce(p_limit, 0) < 1 or not pg_try_advisory_xact_lock(20261229, 11300)
  then return; end if;

  select least(p_limit, 2 - count(*)::integer) into remaining
  from private.thesportsdb_result_checks q where q.attempted_at >= slot;
  if remaining < 1 then return; end if;

  return query
  with due as (
    select e.id, e.provider_event_id, l.provider_league_id, s.key, e.starts_at, e.starts_at_tbd
    from public.events e
    join public.leagues l on l.id = e.league_id and l.provider_key = 'thesportsdb'
    join public.sports s on s.id = e.sport_id
    left join private.thesportsdb_result_checks q on q.event_id = e.id
      and q.external_id = e.provider_event_id and q.starts_at = e.starts_at
    where e.provider_key = 'thesportsdb' and e.provider_event_id ~ '^[0-9]+$'
      and l.provider_league_id ~ '^[0-9]+$' and e.visibility = 'public'
      and e.canonical_event_id is null and e.custom_league_id is null
      and e.status in ('live', 'scheduled')
      and e.starts_at between checked_at - interval '10 days' and checked_at - interval '36 hours'
      and (q.attempted_at is null or q.attempted_at <= checked_at - interval '36 hours')
    order by (e.status = 'live') desc, (q.attempted_at is null) desc, e.starts_at, e.id
    limit remaining
  ), claimed as (
    insert into private.thesportsdb_result_checks as q (event_id, external_id, starts_at, attempted_at)
    select due.id, due.provider_event_id, due.starts_at, checked_at from due
    on conflict on constraint thesportsdb_result_checks_pkey do update
      set external_id = excluded.external_id, starts_at = excluded.starts_at,
          attempted_at = excluded.attempted_at, confirmed_status = null
    returning q.event_id, q.attempted_at
  )
  select due.id, due.provider_event_id, due.provider_league_id, due.key,
    due.starts_at, due.starts_at_tbd, claimed.attempted_at
  from claimed join due on due.id = claimed.event_id;
end;
$$;

create function public.finish_thesportsdb_result_check(
  p_event_id uuid, p_external_id text, p_attempted_at timestamptz, p_status text
)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  claimed private.thesportsdb_result_checks%rowtype;
  prior public.events%rowtype;
begin
  if p_status is null or p_status not in ('finished', 'cancelled') then return false; end if;

  select * into claimed from private.thesportsdb_result_checks q
    where q.event_id = p_event_id and q.external_id = p_external_id
      and q.attempted_at = p_attempted_at and q.attempted_at > now() - interval '3 minutes'
      and q.confirmed_status is null for update;
  if not found then return false; end if;

  select * into prior from public.events e
    where e.id = claimed.event_id and e.provider_key = 'thesportsdb' and e.provider_event_id = claimed.external_id
      and e.visibility = 'public' and e.canonical_event_id is null and e.custom_league_id is null
      and e.starts_at = claimed.starts_at and e.status in ('scheduled', 'live')
      and (e.last_checked_at is null or e.last_checked_at <= claimed.attempted_at) for update;
  if not found then return false; end if;

  update public.events set status = p_status, version = prior.version + 1,
      updated_at = now(), last_checked_at = now()
    where id = claimed.event_id;
  insert into public.event_status_history
    (event_id, old_status, new_status, old_starts_at, new_starts_at, source)
    values (claimed.event_id, prior.status, p_status, prior.starts_at, prior.starts_at, 'thesportsdb');
  update private.thesportsdb_result_checks set confirmed_status = p_status where event_id = claimed.event_id;
  return true;
end;
$$;

revoke all on function public.claim_thesportsdb_result_checks(integer) from public, anon, authenticated;
revoke all on function public.finish_thesportsdb_result_check(uuid, text, timestamptz, text) from public, anon, authenticated;
grant execute on function public.claim_thesportsdb_result_checks(integer) to service_role;
grant execute on function public.finish_thesportsdb_result_check(uuid, text, timestamptz, text) to service_role;

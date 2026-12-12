-- 1. Normalize unconfirmed midnight-UTC (00:00:00Z) TheSportsDB session/tour rows to starts_at_tbd = true
--    without touching real 00:00:00Z North American team games (e.g. 7:00 PM EST NHL/NBA matchups).
update public.events e
set starts_at_tbd = true,
    metadata = coalesce(e.metadata,'{}'::jsonb) || '{"starts_at_precision":"date"}'::jsonb
from public.sports s
where e.sport_id = s.id
  and e.provider_key = 'thesportsdb'
  and e.starts_at >= now() - interval '2 days'
  and e.starts_at_tbd = false
  and extract(hour from e.starts_at at time zone 'UTC') = 0
  and extract(minute from e.starts_at at time zone 'UTC') = 0
  and extract(second from e.starts_at at time zone 'UTC') = 0
  and s.key='motorsport'
  and coalesce(e.metadata->>'starts_at_precision','')<>'exact'
  and exists(select 1 from public.events sibling where sibling.league_id=e.league_id
    and sibling.starts_at=e.starts_at and sibling.id<>e.id and sibling.title<>e.title);

-- 2. Add bounded 30-day retention on public.event_change_log inside the daily cleanup job
--    so bulk provider inserts do not exhaust Supabase Free tier storage.
create or replace function public.cleanup_past_events(retention interval default interval '90 days')
returns integer language plpgsql security definer set search_path='' as $$
declare deleted_count integer;
begin
  if retention < interval '90 days' or retention is null then
    raise exception 'Event retention must be at least 90 days';
  end if;

  -- Bounded 30-day event_change_log retention (batched to avoid long table locks).
  with expired_changes as (
    select c.id from public.event_change_log c
    where c.created_at < now() - interval '30 days'
    order by c.created_at
    limit 5000
  )
  delete from public.event_change_log c
  using expired_changes x
  where c.id = x.id;

  with candidates as (
    select e.id from public.events e
    where e.visibility='public' and e.custom_league_id is null
      and e.provider_key in ('thesportsdb','pandascore','openf1','apisports','apisports_f1','ics')
      and e.starts_at < now()-retention
      and (e.completed_at is null or e.completed_at < now()-retention)
      and e.status <> 'live'
      and (e.status <> 'postponed' or e.starts_at < now()-interval '365 days')
      and not exists(select 1 from public.user_follows f where f.target_type='event' and f.target_id=e.id)
      and not exists(select 1 from public.calendar_feeds f where f.is_active
        and coalesce(f.filters->'eventIds','[]'::jsonb) @> jsonb_build_array(e.id::text))
      and not exists(select 1 from public.bracket_slots b where b.event_id=e.id or b.source_event_id=e.id)
      and not exists(select 1 from public.event_sessions s where s.parent_event_id=e.id or s.child_event_id=e.id)
    order by e.starts_at limit 1000
  )
  delete from public.events e using candidates c where e.id=c.id;
  get diagnostics deleted_count=row_count;
  return deleted_count;
end;
$$;
revoke all on function public.cleanup_past_events(interval) from public,anon,authenticated;
grant execute on function public.cleanup_past_events(interval) to service_role;

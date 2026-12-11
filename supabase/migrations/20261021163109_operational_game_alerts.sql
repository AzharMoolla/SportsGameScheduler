-- Consent and event matching are shared by queue creation, claiming and dispatch.
create or replace function private.alert_matches(target_type text, target_id uuid, event_row public.events)
returns boolean language sql stable set search_path = '' as $$
  select case target_type
    when 'sport' then target_id = (event_row).sport_id
    when 'league' then target_id = (event_row).league_id
    when 'event' then target_id = (event_row).id
    when 'custom_league' then target_id = (event_row).custom_league_id
    when 'team' then exists(select 1 from public.event_competitors where event_id=(event_row).id and competitor_id=target_id)
    when 'competitor' then exists(select 1 from public.event_competitors where event_id=(event_row).id and competitor_id=target_id)
    when 'player' then exists(select 1 from public.event_competitors where event_id=(event_row).id and competitor_id=target_id)
    else false end;
$$;
revoke all on function private.alert_matches(text,uuid,public.events) from public,anon,authenticated;

create or replace function public.notification_delivery_allowed(recipient uuid, fixture uuid, delivery_channel text, delivery_kind text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.events e
    join public.user_follows f on f.user_id=recipient and private.alert_matches(f.target_type,f.target_id,e)
    join public.alert_preferences p on p.user_id=f.user_id and p.target_type=f.target_type and p.target_id=f.target_id
    where e.id=fixture and e.visibility='public'
      and case delivery_channel when 'email' then p.email_enabled when 'push' then p.push_enabled else false end
      and case delivery_kind
        when 'reminder' then true
        when 'time_change' then p.notify_time_changes when 'time_set' then p.notify_time_changes
        when 'cancellation' then p.notify_cancellations when 'new_event' then p.notify_new_events
        when 'participant_update' then p.notify_participant_updates when 'venue_change' then p.notify_venue_changes
        when 'broadcast_update' then p.notify_broadcast_updates else false end
  );
$$;
revoke all on function public.notification_delivery_allowed(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.notification_delivery_allowed(uuid,uuid,text,text) to service_role;

-- Each distinct change can notify; a second time change must not be lost behind the first.
alter table public.notification_deliveries drop constraint if exists notification_deliveries_user_id_event_id_channel_kind_key;
create unique index if not exists notification_deliveries_without_change_unique
  on public.notification_deliveries(user_id,event_id,channel,kind) where change_log_id is null;
create unique index if not exists notification_deliveries_change_unique
  on public.notification_deliveries(user_id,change_log_id,channel) where change_log_id is not null;
alter table public.notification_deliveries add column if not exists attempts integer not null default 0;
alter table public.notification_deliveries add column if not exists claimed_at timestamptz;

create or replace function public.materialize_reminders(horizon interval default interval '48 hours')
returns integer language plpgsql security definer set search_path = '' as $$
declare inserted_count integer;
begin
  -- Cancel unsent work immediately after an opt-out/unfollow. Sent history is immutable.
  update public.notification_deliveries d set status='skipped',error='No current alert consent'
    where d.status in ('pending','failed') and not public.notification_delivery_allowed(d.user_id,d.event_id,d.channel,d.kind);

  with interested as (
    select f.user_id,e.id as event_id,c.channel,
      e.starts_at-make_interval(mins=>max(p.remind_minutes_before)) as scheduled_for
    from public.events e
    join public.user_follows f on private.alert_matches(f.target_type,f.target_id,e)
    join public.alert_preferences p on p.user_id=f.user_id and p.target_type=f.target_type and p.target_id=f.target_id
    cross join lateral (select 'email'::text channel where p.email_enabled union all select 'push' where p.push_enabled) c
    where e.visibility='public' and e.status='scheduled' and not e.starts_at_tbd
      and e.starts_at > now() and e.starts_at <= now()+least(horizon,interval '8 days')
    group by f.user_id,e.id,e.starts_at,c.channel
  )
  insert into public.notification_deliveries(user_id,event_id,channel,kind,scheduled_for)
    select user_id,event_id,channel,'reminder',scheduled_for from interested
    -- Includes games first followed inside the lead window; sends on the next dispatch.
    on conflict(user_id,event_id,channel,kind) where change_log_id is null
    do update set scheduled_for=excluded.scheduled_for,status='pending',error=null
      where notification_deliveries.status='pending'
        or (notification_deliveries.status='skipped' and notification_deliveries.sent_at is null);
  get diagnostics inserted_count=row_count;
  return inserted_count;
end;
$$;

create or replace function public.materialize_change_notifications(lookback interval default interval '24 hours')
returns integer language plpgsql security definer set search_path = '' as $$
declare inserted_count integer;
begin
  with changes as (
    select c.id,c.event_id,case
      when c.change_type in ('cancellation','postponement') then 'cancellation'
      when c.change_type='time_set' then 'time_set'
      when c.change_type in ('participant_set','participant_update','bracket_slot_set','draw_set') then 'participant_update'
      when c.change_type in ('venue_set','venue_change') then 'venue_change'
      when c.change_type in ('broadcast_set','broadcast_update','watch_link_update') then 'broadcast_update'
      when c.change_type='new_event' then 'new_event' else 'time_change' end as kind
    from public.event_change_log c where c.significance='notify' and c.created_at>=now()-least(lookback,interval '24 hours')
  )
  insert into public.notification_deliveries(user_id,event_id,change_log_id,channel,kind,scheduled_for)
    select distinct f.user_id,e.id,c.id,ch.channel,c.kind,now()
    from changes c join public.events e on e.id=c.event_id
    join public.user_follows f on private.alert_matches(f.target_type,f.target_id,e)
    cross join (values ('email'::text),('push'::text)) ch(channel)
    where e.status<>'finished' and (e.starts_at is null or e.starts_at>now())
      and public.notification_delivery_allowed(f.user_id,e.id,ch.channel,c.kind)
    on conflict do nothing;
  get diagnostics inserted_count=row_count;
  return inserted_count;
end;
$$;

create or replace function public.claim_due_notifications(batch_size integer default 50)
returns setof public.notification_deliveries language plpgsql security definer set search_path = '' as $$
begin
  -- Reclaim interrupted work after a lease, bounded to three attempts.
  update public.notification_deliveries set status='pending',error='Retrying interrupted dispatch'
    where status='sending' and claimed_at<now()-interval '10 minutes' and attempts<3;
  update public.notification_deliveries d set status='skipped',error='Opted out, missing or stale event'
    where d.status='pending' and (
      not public.notification_delivery_allowed(d.user_id,d.event_id,d.channel,d.kind)
      or not exists(select 1 from public.events e where e.id=d.event_id and e.status<>'finished'
        and case when d.kind='reminder' then e.status='scheduled' and not e.starts_at_tbd and e.starts_at>now()
          else e.starts_at is null or e.starts_at>now() end));
  return query update public.notification_deliveries d
    set status='sending',claimed_at=now(),attempts=d.attempts+1
    where d.id in (select id from public.notification_deliveries where status='pending' and scheduled_for<=now()
      and attempts<3 order by scheduled_for limit greatest(1,least(batch_size,100)) for update skip locked)
    returning d.*;
end;
$$;
revoke all on function public.materialize_reminders(interval),public.materialize_change_notifications(interval),public.claim_due_notifications(integer) from public,anon,authenticated;
grant execute on function public.materialize_reminders(interval),public.materialize_change_notifications(interval),public.claim_due_notifications(integer) to service_role;

-- Ticket route uses the existing server-only maintenance queue; no service key in cron SQL.
alter table public.maintenance_hydration_requests drop constraint maintenance_hydration_requests_worker_check;
alter table public.maintenance_hydration_requests add constraint maintenance_hydration_requests_worker_check
check(worker in ('provider-hydrate','provider-hydrate-openf1','provider-hydrate-pandascore','provider-hydrate-players','provider-hydrate-broadcasts','ics-feed-ingest','provider-probe-apisports','provider-hydrate-apisports','notifications'));
create or replace function private.enqueue_notifications()
returns bigint language plpgsql security definer set search_path = '' as $$
declare ticket uuid; request_id bigint;
begin
  perform pg_advisory_xact_lock(21102026);
  if exists(select 1 from public.maintenance_hydration_requests where worker='notifications' and status in ('queued','running') and created_at>now()-interval '3 minutes') then return null; end if;
  delete from public.maintenance_hydration_requests where worker='notifications' and created_at<now()-interval '14 days';
  insert into public.maintenance_hydration_requests(worker,payload) values('notifications','{}') returning id into ticket;
  select net.http_post(url:='https://bgbkqxdsjnbsizwkslsr.supabase.co/functions/v1/notifications',
    headers:='{"Content-Type":"application/json"}'::jsonb,body:=jsonb_build_object('ticket',ticket),timeout_milliseconds:=140000) into request_id;
  return request_id;
end;
$$;
revoke all on function private.enqueue_notifications() from public,anon,authenticated;
-- Enabled by the rollout after channel readiness is verified, not by schema installation.

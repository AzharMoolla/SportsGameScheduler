-- Private community schedules must reach the same bounded queue as provider fixtures.
-- Only their owner can receive alerts; no public fixture is created or overwritten.
create or replace function private.sync_custom_league_alert_events()
returns trigger language plpgsql security definer set search_path='' as $$
declare item jsonb; fixture uuid; seen uuid[]:='{}'; starts timestamptz; next_status text;
begin
  if jsonb_typeof(coalesce(new.payload->'events','[]'::jsonb))<>'array'
    or jsonb_array_length(coalesce(new.payload->'events','[]'::jsonb))>1000 then
    raise exception 'A custom schedule must contain an array of at most 1000 events';
  end if;
  for item in select value from jsonb_array_elements(coalesce(new.payload->'events','[]'::jsonb)) loop
    if coalesce(item->>'id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Invalid custom event identifier';
    end if;
    fixture:=(item->>'id')::uuid;
    if fixture=any(seen) or exists(select 1 from public.events where id=fixture and (custom_league_id is distinct from new.id or provider_key is distinct from 'silbo_custom')) then
      raise exception 'Custom event identifier is already in use';
    end if;
    seen:=array_append(seen,fixture);
    starts:=nullif(item->>'startsAt','')::timestamptz;
    next_status:=case when item->>'status' in('scheduled','cancelled','postponed','finished','live','time_tbd') then item->>'status' else 'scheduled' end;
    insert into public.events(id,custom_league_id,provider_key,provider_event_id,visibility,source_confidence,
      kind,title,starts_at,starts_at_tbd,timezone,status,metadata)
    values(fixture,new.id,'silbo_custom',new.id::text||':'||fixture::text,'private','manual','match',
      left(coalesce(nullif(btrim(item->>'title'),''),'Community event')||case when nullif(item->>'opponent','') is not null then ' vs '||(item->>'opponent') else '' end,240),
      starts,starts is null,new.timezone,next_status,
      jsonb_build_object('customVenue',left(coalesce(item->>'venue',''),240),'customLeagueName',left(new.name,240),'ends_at',item->>'endsAt'))
    on conflict(id) do update set title=excluded.title,starts_at=excluded.starts_at,
      starts_at_tbd=excluded.starts_at_tbd,timezone=excluded.timezone,status=excluded.status,metadata=excluded.metadata,
      updated_at=now(),version=public.events.version+1
    where row(public.events.title,public.events.starts_at,public.events.starts_at_tbd,public.events.timezone,public.events.status,public.events.metadata)
      is distinct from row(excluded.title,excluded.starts_at,excluded.starts_at_tbd,excluded.timezone,excluded.status,excluded.metadata);
  end loop;
  -- Removing an upcoming event is a cancellation, not a silent loss of the pending alert.
  update public.events set status='cancelled',updated_at=now(),version=version+1
    where custom_league_id=new.id and provider_key='silbo_custom' and not(id=any(seen))
      and status not in('cancelled','finished') and (starts_at is null or starts_at>now());
  return null;
end;
$$;
revoke all on function private.sync_custom_league_alert_events() from public,anon,authenticated;
create trigger custom_league_alert_events after insert or update of payload,timezone,name on public.custom_leagues
  for each row execute function private.sync_custom_league_alert_events();

create or replace function public.notification_delivery_consent_allowed(recipient uuid, fixture uuid, delivery_channel text, delivery_kind text)
returns boolean language sql stable security definer set search_path='' as $$
  select exists (
    select 1 from public.events e
    join public.user_follows f on f.user_id=recipient and private.alert_matches(f.target_type,f.target_id,e)
    join public.alert_preferences p on p.user_id=f.user_id and p.target_type=f.target_type and p.target_id=f.target_id
    where e.id=fixture and (e.visibility='public' or exists(select 1 from public.custom_leagues l where l.id=e.custom_league_id and l.owner_user_id=recipient))
      and case delivery_channel when 'email' then p.email_enabled when 'push' then p.push_enabled else false end
      and case delivery_kind when 'reminder' then true
        when 'time_change' then p.notify_time_changes when 'time_set' then p.notify_time_changes
        when 'cancellation' then p.notify_cancellations when 'new_event' then p.notify_new_events
        when 'participant_update' then p.notify_participant_updates when 'venue_change' then p.notify_venue_changes
        when 'broadcast_update' then p.notify_broadcast_updates else false end
  );
$$;
revoke all on function public.notification_delivery_consent_allowed(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.notification_delivery_consent_allowed(uuid,uuid,text,text) to service_role;

create or replace function private.capture_custom_schedule_change()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.provider_key<>'silbo_custom' or new.status='finished' or (new.starts_at is not null and new.starts_at<=now()) then return null; end if;
  if tg_op='INSERT' then
    insert into public.event_change_log(event_id,change_type,significance,new_value,source) values(new.id,'new_event','notify',to_jsonb(new.title),'custom_schedule');
  else
    if new.title is distinct from old.title then
      insert into public.event_change_log(event_id,change_type,significance,old_value,new_value,source) values(new.id,'participant_update','notify',to_jsonb(old.title),to_jsonb(new.title),'custom_schedule');
    end if;
    if new.metadata->>'customVenue' is distinct from old.metadata->>'customVenue' then
      insert into public.event_change_log(event_id,change_type,significance,old_value,new_value,source) values(new.id,'venue_change','notify',old.metadata->'customVenue',new.metadata->'customVenue','custom_schedule');
    end if;
  end if;
  return null;
end;
$$;
revoke all on function private.capture_custom_schedule_change() from public,anon,authenticated;
create trigger custom_events_capture_change after insert or update of title,metadata on public.events
  for each row execute function private.capture_custom_schedule_change();

-- Backfill existing owner schedules without making any fixture public.
update public.custom_leagues set payload=payload;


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
    where public.notification_delivery_allowed(f.user_id,e.id,c.channel,'reminder') and e.status='scheduled' and not e.starts_at_tbd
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

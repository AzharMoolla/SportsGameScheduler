-- Do not replay changes from before a fan followed or opted in.
create or replace function public.materialize_change_notifications(lookback interval default interval '24 hours')
returns integer language plpgsql security definer set search_path = '' as $$
declare inserted_count integer;
begin
  with changes as (
    select c.id,c.event_id,c.created_at,case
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
    join public.alert_preferences p on p.user_id=f.user_id and p.target_type=f.target_type and p.target_id=f.target_id
    cross join (values ('email'::text),('push'::text)) ch(channel)
    where f.created_at<=c.created_at and p.created_at<=c.created_at
      and case ch.channel when 'email' then p.email_enabled else p.push_enabled end
      and case c.kind when 'cancellation' then p.notify_cancellations when 'new_event' then p.notify_new_events
        when 'participant_update' then p.notify_participant_updates when 'venue_change' then p.notify_venue_changes
        when 'broadcast_update' then p.notify_broadcast_updates else p.notify_time_changes end
      and e.status<>'finished' and (e.starts_at is null or e.starts_at>now())
      and public.notification_delivery_allowed(f.user_id,e.id,ch.channel,c.kind)
    on conflict do nothing;
  get diagnostics inserted_count=row_count;
  return inserted_count;
end;
$$;


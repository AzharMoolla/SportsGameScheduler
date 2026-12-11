-- Rollback-only regression: channel activation cannot replay old changes.
begin;
do $$
declare recipient uuid:=gen_random_uuid(); game uuid:=gen_random_uuid();
  old_change uuid:=gen_random_uuid(); new_change uuid:=gen_random_uuid(); queued uuid;
  first_stamp timestamptz;
begin
  insert into auth.users(id,email) values(recipient,'channel-consent@example.invalid');
  insert into public.billing_subscriptions(stripe_subscription_id,user_id,stripe_price_id,status,interval,livemode,paid_until)
    values('sub_channel_regression_'||recipient,recipient,'price_regression','active','year',true,now()+interval '1 day');
  insert into public.events(id,sport_id,kind,title,starts_at)
    values(game,(select id from public.sports where key='custom'),'match','Channel consent regression',now()+interval '1 day');
  insert into public.user_follows(user_id,target_type,target_id,created_at)
    values(recipient,'event',game,now()-interval '1 hour');
  insert into public.alert_preferences(user_id,target_type,target_id,email_enabled,push_enabled,email_enabled_at,push_enabled_at)
    values(recipient,'event',game,true,false,now()-interval '1 year',now()-interval '1 year');
  if (select email_enabled_at from public.alert_preferences where user_id=recipient)<>now()
    or (select push_enabled_at from public.alert_preferences where user_id=recipient) is not null then
    raise exception 'Client forged channel consent timestamps';
  end if;
  insert into public.event_change_log(id,event_id,change_type,significance,created_at)
    values(old_change,game,'venue_change','notify',now()-interval '5 minutes'),
          (new_change,game,'venue_change','notify',now());
  update public.alert_preferences set push_enabled=true where user_id=recipient;
  perform public.materialize_change_notifications();
  if exists(select 1 from public.notification_deliveries where user_id=recipient and change_log_id=old_change) then
    raise exception 'New channel replayed an old change';
  end if;
  if (select count(*) from public.notification_deliveries where user_id=recipient and change_log_id=new_change)<>2 then
    raise exception 'A current change did not reach both enabled channels';
  end if;
  select id into queued from public.notification_deliveries where user_id=recipient and change_log_id=new_change and channel='push';
  if not public.notification_dispatch_allowed(queued) then raise exception 'Valid change denied at dispatch'; end if;
  update public.event_change_log set created_at=now()-interval '5 minutes' where id=new_change;
  if public.notification_dispatch_allowed(queued) then raise exception 'Old queued change escaped dispatch consent check'; end if;
  select push_enabled_at into first_stamp from public.alert_preferences where user_id=recipient;
  update public.alert_preferences set remind_minutes_before=30,push_enabled_at=now()-interval '1 year' where user_id=recipient;
  if (select push_enabled_at from public.alert_preferences where user_id=recipient)<>first_stamp then raise exception 'Unrelated edit changed channel activation'; end if;
  update public.alert_preferences set push_enabled=false where user_id=recipient;
  if public.notification_dispatch_allowed(queued) then raise exception 'Opted-out queued change allowed'; end if;
  if has_function_privilege('authenticated','public.notification_dispatch_allowed(uuid)','execute')
    or has_function_privilege('anon','public.notification_dispatch_allowed(uuid)','execute') then raise exception 'Dispatch checker exposed to client roles'; end if;
end;
$$;
rollback;

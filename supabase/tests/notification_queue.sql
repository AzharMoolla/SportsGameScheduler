-- Run as one transaction against the restored project. No external sends; all fixtures roll back.
begin;
do $$
declare
  fan uuid:=gen_random_uuid(); game uuid:=gen_random_uuid(); other_game uuid:=gen_random_uuid();
  sport uuid:=gen_random_uuid(); league uuid; competitor uuid; queued integer;
begin
  insert into public.sports(id,key,name) values(sport,'notification-regression-'||sport,'Notification regression');
  select id into competitor from public.competitors limit 1;
  insert into auth.users(id,email) values(fan,'notification-regression@example.invalid');
  insert into public.billing_subscriptions(stripe_subscription_id,user_id,stripe_price_id,status,interval,livemode,paid_until)
    values('sub_notification_test_'||fan,fan,'price_test','active','year',true,now()+interval '1 year');
  insert into public.events(id,sport_id,league_id,kind,title,starts_at)
    values(game,sport,league,'match','Notification regression fixture',now()+interval '20 minutes'),
      (other_game,sport,league,'match','Notification TBD fixture',now()+interval '1 hour');
  update public.events set starts_at_tbd=true where id=other_game;
  insert into public.event_competitors(event_id,competitor_id,role) values(game,competitor,'home');
  insert into public.user_follows(user_id,target_type,target_id) values(fan,'sport',sport),(fan,'event',game),(fan,'competitor',competitor);
  insert into public.alert_preferences(user_id,target_type,target_id,email_enabled,push_enabled,remind_minutes_before)
    values(fan,'sport',sport,true,false,60),(fan,'event',game,true,true,15),(fan,'competitor',competitor,false,true,30);
  perform public.materialize_reminders();
  if (select count(*) from public.notification_deliveries where user_id=fan and kind='reminder')<>2 then
    raise exception 'Must deduplicate each channel across sport, game and competitor follows, exclude TBD'; end if;
  if not exists(select 1 from public.notification_deliveries where user_id=fan and channel='email' and scheduled_for < now()) then
    raise exception 'Late opt-in inside reminder lead window must queue'; end if;
  if not exists(select 1 from public.notification_deliveries where user_id=fan and channel='push' and scheduled_for=now()-interval '10 minutes') then
    raise exception 'Choose earliest lead per enabled channel'; end if;
  update public.events set starts_at=now()+interval '3 hours' where id=game;
  perform public.materialize_reminders();
  if not exists(select 1 from public.notification_deliveries where user_id=fan and channel='email' and scheduled_for=now()+interval '2 hours') then
    raise exception 'Reschedule pending reminders from current kickoff'; end if;
  update public.events set starts_at=now()+interval '4 hours' where id=game;
  perform public.materialize_change_notifications();
  select count(*) into queued from public.notification_deliveries where user_id=fan and kind='time_change' and channel='email';
  if queued<>2 then raise exception 'Repeated schedule changes must each queue: %',queued; end if;
  perform public.materialize_change_notifications();
  if (select count(*) from public.notification_deliveries where user_id=fan and kind='time_change' and channel='email')<>2 then
    raise exception 'Materialization must be idempotent'; end if;
  update public.events set title='Updated notification matchup' where id=game;
  insert into public.broadcasts(event_id,country,channel) values(game,'CA','Test Sports'),(game,'US','Test Network');
  perform public.materialize_change_notifications();
  if (select count(*) from public.notification_deliveries where user_id=fan and kind='participant_update' and channel='email')<>1 then
    raise exception 'Active hydrator matchup updates must queue'; end if;
  if (select count(*) from public.notification_deliveries where user_id=fan and kind='broadcast_update' and channel='email')<>1 then
    raise exception 'Broadcast imports must queue one alert per game batch'; end if;
  if not exists(select 1 from public.notification_deliveries where user_id=fan and kind='new_event') then
    raise exception 'Active hydrator new events must queue'; end if;
  update public.alert_preferences set email_enabled=false where user_id=fan;
  perform public.materialize_reminders();
  if exists(select 1 from public.notification_deliveries where user_id=fan and channel='email' and status='pending') then
    raise exception 'Email opt-out must cancel all pending emails'; end if;
  update public.notification_deliveries set scheduled_for=now()-interval '1 minute' where user_id=fan and channel='push';
  delete from public.user_follows where user_id=fan;
  perform public.claim_due_notifications(100);
  if exists(select 1 from public.notification_deliveries where user_id=fan and status='sending') then
    raise exception 'Unfollow must prevent claiming'; end if;
  if has_function_privilege('anon','public.claim_due_notifications(integer)','execute')
    or has_function_privilege('authenticated','public.notification_delivery_allowed(uuid,uuid,text,text)','execute') then
    raise exception 'Internal notification RPCs must not be client callable'; end if;
end $$;
rollback;

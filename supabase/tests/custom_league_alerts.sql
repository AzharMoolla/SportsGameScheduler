-- Rollback-only: no real recipients, queue dispatch or external calls.
begin;
do $$
declare owner_id uuid:=gen_random_uuid(); other_id uuid:=gen_random_uuid(); league uuid:=gen_random_uuid();
  game uuid:=gen_random_uuid(); public_game uuid:=gen_random_uuid(); event_payload jsonb; before_version int;
begin
  insert into auth.users(id,email) values(owner_id,'custom-owner@example.invalid'),(other_id,'custom-other@example.invalid');
  insert into public.billing_subscriptions(stripe_subscription_id,user_id,stripe_price_id,status,interval,livemode,paid_until)
    values('sub_custom_regression_'||owner_id,owner_id,'price_regression','active','year',true,now()+interval '1 day'),
          ('sub_custom_regression_'||other_id,other_id,'price_regression','active','year',true,now()+interval '1 day');
  insert into public.events(id,sport_id,kind,title,starts_at) values(public_game,(select id from public.sports where key='custom'),'match','Unrelated fixture',now()+interval '1 day');
  insert into public.custom_leagues(id,owner_user_id,name,timezone,public_token,share_enabled)
    values(league,owner_id,'Private regression league','America/Toronto',gen_random_uuid()::text,false);
  insert into public.user_follows(user_id,target_type,target_id) values(owner_id,'custom_league',league),(other_id,'custom_league',league);
  insert into public.alert_preferences(user_id,target_type,target_id,email_enabled,remind_minutes_before)
    values(owner_id,'custom_league',league,true,60),(other_id,'custom_league',league,true,60);
  event_payload:=jsonb_build_object('events',jsonb_build_array(jsonb_build_object('id',game,'title','Private practice','startsAt',now()+interval '30 minutes','venue','Rink A','status','scheduled')));
  update public.custom_leagues set payload=event_payload||jsonb_build_object('sportKey','hockey') where id=league;
  -- PL/pgSQL variable/column ambiguity is avoided in the updates below.
  if not exists(select 1 from public.events where id=game and visibility='private' and custom_league_id=league and title='Private practice') then raise exception 'Custom event not synchronized privately'; end if;
  if not public.notification_delivery_allowed(owner_id,game,'email','reminder') then raise exception 'Owner alert denied'; end if;
  if public.notification_delivery_allowed(other_id,game,'email','reminder') then raise exception 'Private custom schedule leaked to another follower'; end if;
  perform public.materialize_reminders();
  perform public.materialize_change_notifications();
  if (select count(*) from public.notification_deliveries where user_id=owner_id and event_id=game)<>2 then raise exception 'Owner reminder and new-event alert must queue'; end if;
  if exists(select 1 from public.notification_deliveries where user_id=other_id and event_id=game) then raise exception 'Other recipient queued'; end if;
  select version into before_version from public.events where id=game;
  update public.custom_leagues l set payload=l.payload where id=league;
  if (select version from public.events where id=game)<>before_version then raise exception 'Unchanged save must not bump calendar version'; end if;
  update public.custom_leagues l set payload=jsonb_set(jsonb_set(jsonb_set(l.payload,'{events,0,title}','"Private finals"'),'{events,0,venue}','"Rink B"'),'{events,0,startsAt}',to_jsonb(now()+interval '2 hours')) where id=league;
  perform public.materialize_change_notifications();
  if (select count(distinct kind) from public.notification_deliveries where user_id=owner_id and event_id=game and kind in('time_change','venue_change','participant_update'))<>3 then raise exception 'Custom schedule changes not queued'; end if;
  begin
    update public.custom_leagues l set payload=jsonb_set(l.payload,'{events,0,id}',to_jsonb(public_game::text)) where id=league;
    raise exception 'Collision was accepted';
  exception when raise_exception then if sqlerrm<>'Custom event identifier is already in use' then raise; end if; end;
  if (select title from public.events where id=public_game)<>'Unrelated fixture' then raise exception 'Public fixture overwritten'; end if;
  update public.custom_leagues l set payload=jsonb_set(l.payload,'{events}','[]') where id=league;
  if (select status from public.events where id=game)<>'cancelled' then raise exception 'Removed event must cancel'; end if;
  perform public.materialize_change_notifications();
  if not exists(select 1 from public.notification_deliveries where user_id=owner_id and event_id=game and kind='cancellation') then raise exception 'Cancellation not queued'; end if;
  update public.alert_preferences set email_enabled=false where user_id=owner_id;
  perform public.materialize_reminders();
  if exists(select 1 from public.notification_deliveries where user_id=owner_id and event_id=game and status='pending') then raise exception 'Opt-out did not cancel pending custom alerts'; end if;
end;
$$;
rollback;

-- Run inside the caller's transaction. Synthetic data only; no emails, pushes or Stripe calls.
do $$
declare
  fan uuid:=gen_random_uuid(); other_fan uuid:=gen_random_uuid(); fixture uuid:=gen_random_uuid();
  sport uuid; lease uuid; blocked boolean;
begin
  select id into sport from public.sports limit 1;
  insert into auth.users(id,email) values(fan,'billing-regression@example.invalid'),(other_fan,'billing-other@example.invalid');
  insert into public.events(id,sport_id,kind,title,starts_at) values(fixture,sport,'match','Billing regression fixture',now()+interval '1 hour');
  insert into public.user_follows(user_id,target_type,target_id) values(fan,'event',fixture);
  if private.has_fan_access(fan) then raise exception 'Free users cannot have Fan access'; end if;
  begin
    insert into public.alert_preferences(user_id,target_type,target_id,email_enabled) values(fan,'event',fixture,true);
    raise exception 'Unpaid alert write was accepted';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.calendar_feeds(user_id,name,timezone,token_hash,is_active) values(fan,'Regression','America/Toronto',repeat('1',64),true);
    raise exception 'Unpaid live feed write was accepted';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.push_subscriptions(user_id,endpoint,p256dh,auth) values(fan,'https://example.invalid/billing-regression','test','test');
    raise exception 'Unpaid device registration was accepted';
  exception when insufficient_privilege then null; end;
  insert into public.billing_subscriptions(stripe_subscription_id,user_id,stripe_price_id,status,interval,livemode,paid_until)
    values('sub_regression_'||fan,fan,'price_regression','active','year',false,now()+interval '1 year');
  if private.has_fan_access(fan) then raise exception 'Test-mode payment granted production access'; end if;
  update public.billing_subscriptions set livemode=true where user_id=fan;
  if not private.has_fan_access(fan) then raise exception 'Paid user denied'; end if;
  insert into public.alert_preferences(user_id,target_type,target_id,email_enabled) values(fan,'event',fixture,true);
  insert into public.calendar_feeds(user_id,name,timezone,token_hash,is_active) values(fan,'Regression','America/Toronto',repeat('1',64),true);
  if not public.notification_delivery_allowed(fan,fixture,'email','reminder') then raise exception 'Paid opted-in alert denied'; end if;
  update public.billing_subscriptions set paid_until=now()-interval '1 minute' where user_id=fan;
  if private.has_fan_access(fan) or public.notification_delivery_allowed(fan,fixture,'email','reminder') then raise exception 'Expired user retained delivery access'; end if;
  update public.alert_preferences set email_enabled=false,push_enabled=false where user_id=fan;
  update public.calendar_feeds set is_active=false where user_id=fan;
  delete from public.alert_preferences where user_id=fan;
  update public.billing_subscriptions set paid_until=now()+interval '1 day',access_blocked=true where user_id=fan;
  if private.has_fan_access(fan) then raise exception 'Refund/dispute block was bypassed'; end if;
  update public.billing_subscriptions set access_blocked=false,status='canceled' where user_id=fan;
  if private.has_fan_access(fan) then raise exception 'Canceled subscription retained access'; end if;
  update public.billing_subscriptions set status='active' where user_id=fan;
  perform set_config('request.jwt.claim.sub',fan::text,true);
  if not public.my_fan_access() then raise exception 'Own access RPC failed'; end if;
  perform set_config('request.jwt.claim.sub',other_fan::text,true);
  if public.my_fan_access() then raise exception 'Cross-account access RPC leak'; end if;
  if has_table_privilege('authenticated','public.billing_subscriptions','INSERT')
    or has_table_privilege('authenticated','public.billing_subscriptions','UPDATE')
    or has_function_privilege('authenticated','public.fan_access_for_user(uuid)','EXECUTE')
    or has_function_privilege('authenticated','public.acquire_billing_lock(text)','EXECUTE') then
      raise exception 'Client can forge billing state or inspect another account'; end if;
  lease:=public.acquire_billing_lock('regression:'||fan);
  if lease is null or public.acquire_billing_lock('regression:'||fan) is not null then raise exception 'Lock is not exclusive'; end if;
  perform public.release_billing_lock('regression:'||fan,gen_random_uuid());
  if public.acquire_billing_lock('regression:'||fan) is not null then raise exception 'Wrong owner released a lock'; end if;
  perform public.release_billing_lock('regression:'||fan,lease);
  if public.acquire_billing_lock('regression:'||fan) is null then raise exception 'Lock release failed'; end if;
end;
$$;

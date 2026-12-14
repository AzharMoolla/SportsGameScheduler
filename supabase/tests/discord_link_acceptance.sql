-- Run as a migration/test administrator. Everything, including synthetic Auth/billing rows, rolls back.
begin;
do $test$
declare
  a uuid := 'd15c0000-0000-4000-8000-000000000001';
  b uuid := 'd15c0000-0000-4000-8000-000000000002';
  d text := '999900000000000001'; code text := repeat('a',48); result jsonb; denied boolean;
  fixture uuid := 'd15c0000-0000-4000-8000-000000000003'; sport uuid;
begin
  if has_function_privilege('anon','public.discord_bot_action(text,text,text,text,text)','execute')
    or has_function_privilege('authenticated','public.discord_bot_action(text,text,text,text,text)','execute')
    or has_function_privilege('anon','public.request_discord_link(text)','execute') then raise exception 'RPC grants leak'; end if;
  insert into auth.users(id,email,aud,role,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
    values(a,'silbo-discord-a@example.invalid','authenticated','authenticated','{}','{}',now(),now()),
      (b,'silbo-discord-b@example.invalid','authenticated','authenticated','{}','{}',now(),now());
  result := public.discord_bot_action('myschedule',d,'999900000000000011');
  if result->>'status'<>'not_linked' then raise exception 'Unlinked access allowed'; end if;
  result := public.discord_bot_action('link',d,'999900000000000012',encode(extensions.digest(code,'sha256'),'hex'),'QA identity');
  if result->>'status'<>'link_ready' then raise exception 'Link setup failed'; end if;
  perform set_config('request.jwt.claim.sub',a::text,true);
  if public.preview_discord_link(code)->>'discord_user_id'<>d then raise exception 'Preview mismatch'; end if;
  perform public.request_discord_link(code);
  if public.my_discord_link()<>'null'::jsonb then raise exception 'Link activated before Discord confirmation'; end if;
  perform set_config('request.jwt.claim.sub',b::text,true);
  denied:=false;
  begin perform public.request_discord_link(code); exception when others then denied:=true; end;
  if not denied then raise exception 'Another account stole a pending link'; end if;
  result := public.discord_bot_action('confirm',d,'999900000000000013');
  if result->>'status'<>'linked' then raise exception 'Confirmation failed'; end if;
  if public.my_discord_link()<>'null'::jsonb then raise exception 'Cross-account identity leak'; end if;
  perform set_config('request.jwt.claim.sub',a::text,true);
  if public.my_discord_link()->>'discord_user_id'<>d then raise exception 'Owner cannot read own link'; end if;
  denied:=false;
  begin perform public.preview_discord_link(code); exception when others then denied:=true; end;
  if not denied then raise exception 'Consumed code reused'; end if;
  result:=public.discord_bot_action('status',d,'999900000000000014');
  if result->>'status'<>'fan_required' then raise exception 'Non-Fan access allowed'; end if;
  insert into public.billing_subscriptions(stripe_subscription_id,user_id,stripe_price_id,status,interval,livemode,paid_until)
    values('sub_discord_transaction_test',a,'price_transaction_test','active','month',true,now()+interval '1 day');
  result:=public.discord_bot_action('status',d,'999900000000000015');
  if result->>'status'<>'fan_active' then raise exception 'Existing Stripe-backed Fan access not recognized'; end if;
  select id into sport from public.sports limit 1;
  insert into public.events(id,sport_id,kind,title,starts_at,status,visibility) values(fixture,sport,'match','Discord rollback fixture',now()+interval '1 day','scheduled','public');
  insert into public.user_follows(user_id,target_type,target_id) values(a,'event',fixture);
  result:=public.discord_bot_action('myschedule',d,'999900000000000016');
  if jsonb_array_length(result->'events')<>1 or result->'events'->0->>'event_id'<>fixture::text then raise exception 'Saved event omitted'; end if;
  update public.events set visibility='private' where id=fixture;
  result:=public.discord_bot_action('myschedule',d,'999900000000000017');
  if jsonb_array_length(result->'events')<>0 then raise exception 'Private event leaked'; end if;
  update public.billing_subscriptions set paid_until=now()-interval '1 minute' where user_id=a;
  result:=public.discord_bot_action('myschedule',d,'999900000000000018');
  if result->>'status'<>'fan_required' or result ? 'events' then raise exception 'Expired Fan access retained'; end if;
  result:=public.discord_bot_action('myschedule',d,'999900000000000018');
  if result->>'status'<>'replay' then raise exception 'Interaction replay accepted'; end if;
  perform public.disconnect_my_discord();
  if public.my_discord_link()<>'null'::jsonb then raise exception 'Disconnect failed'; end if;
  for i in 21..35 loop result:=public.discord_bot_action('search',d,'9999000000000000'||i); end loop;
  if result->>'status'<>'rate_limited' then raise exception 'Command rate limit missing'; end if;
end;
$test$;
rollback;
select 'Discord ownership, two-sided confirmation, grants, paid access, expiry, privacy, replay, disconnect and rate checks passed; all test rows rolled back' as result;

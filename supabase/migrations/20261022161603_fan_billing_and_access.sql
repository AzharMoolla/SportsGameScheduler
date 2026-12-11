-- Owner-authorized paid access. No blanket beta grants: access requires a paid live subscription.
create table public.billing_customers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text not null unique check(stripe_customer_id like 'cus_%'),
  created_at timestamptz not null default now()
);
create table public.billing_subscriptions (
  stripe_subscription_id text primary key check(stripe_subscription_id like 'sub_%'),
  user_id uuid not null references auth.users(id) on delete cascade,
  stripe_price_id text not null,
  status text not null,
  interval text not null check(interval in ('month','year')),
  livemode boolean not null,
  paid_until timestamptz,
  cancel_at_period_end boolean not null default false,
  access_blocked boolean not null default false,
  reconciled_at timestamptz not null default now()
);
create index billing_subscriptions_user_idx on public.billing_subscriptions(user_id);
create table public.billing_events (
  event_id text primary key,
  event_type text not null,
  livemode boolean not null,
  completed_at timestamptz,
  received_at timestamptz not null default now()
);
create table public.billing_checkout_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  attempt_id uuid not null default gen_random_uuid(),
  stripe_price_id text not null,
  interval text not null check(interval in('month','year')),
  expires_at timestamptz not null default now()+interval '23 hours',
  stripe_session_id text,
  created_at timestamptz not null default now()
);
create table private.billing_locks (
  subject text primary key,
  token uuid not null,
  expires_at timestamptz not null
);
create table public.billing_configuration (
  id boolean primary key default true check(id),
  checkout_enabled boolean not null default false
);
insert into public.billing_configuration(id,checkout_enabled) values(true,false);

alter table public.billing_customers enable row level security;
alter table public.billing_subscriptions enable row level security;
alter table public.billing_events enable row level security;
alter table public.billing_configuration enable row level security;
alter table public.billing_checkout_attempts enable row level security;
alter table private.billing_locks enable row level security;
revoke all on public.billing_customers,public.billing_subscriptions,public.billing_events,public.billing_configuration from public,anon,authenticated;
grant all on public.billing_customers,public.billing_subscriptions,public.billing_events,public.billing_configuration to service_role;
revoke all on public.billing_checkout_attempts from public,anon,authenticated;
grant all on public.billing_checkout_attempts to service_role;
grant select on public.billing_subscriptions to authenticated;
create policy "read own subscriptions" on public.billing_subscriptions for select to authenticated using ((select auth.uid())=user_id);

create or replace function private.has_fan_access(recipient uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select recipient is not null and exists(
    select 1 from public.billing_subscriptions s where s.user_id=recipient and s.livemode
      and s.status in('active','past_due') and not s.access_blocked and s.paid_until>now()
  );
$$;
revoke all on function private.has_fan_access(uuid) from public,anon,authenticated;
grant execute on function private.has_fan_access(uuid) to service_role;

create or replace function public.my_fan_access()
returns boolean language sql stable security definer set search_path='' as $$
  select private.has_fan_access(auth.uid());
$$;
revoke all on function public.my_fan_access() from public,anon;
grant execute on function public.my_fan_access() to authenticated,service_role;

create or replace function public.fan_access_for_user(recipient uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select private.has_fan_access(recipient);
$$;
revoke all on function public.fan_access_for_user(uuid) from public,anon,authenticated;
grant execute on function public.fan_access_for_user(uuid) to service_role;

create or replace function private.guard_fan_features()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_table_name='alert_preferences' then
    if (new.email_enabled or new.push_enabled) and not private.has_fan_access(new.user_id) then
      raise exception 'Silbo Fan is required for managed alerts' using errcode='42501';
    end if;
  elsif tg_table_name='calendar_feeds' then
    if new.is_active and not private.has_fan_access(new.user_id) then
      raise exception 'Silbo Fan is required for live calendar feeds' using errcode='42501';
    end if;
  elsif not private.has_fan_access(new.user_id) then
    raise exception 'Silbo Fan is required for push registration' using errcode='42501';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_fan_features() from public,anon,authenticated;
create trigger require_fan_alerts before insert or update on public.alert_preferences for each row execute function private.guard_fan_features();
create trigger require_fan_calendars before insert or update on public.calendar_feeds for each row execute function private.guard_fan_features();
create trigger require_fan_push before insert or update on public.push_subscriptions for each row execute function private.guard_fan_features();

alter function public.notification_delivery_allowed(uuid,uuid,text,text) rename to notification_delivery_consent_allowed;
create function public.notification_delivery_allowed(recipient uuid,fixture uuid,delivery_channel text,delivery_kind text)
returns boolean language sql stable security definer set search_path='' as $$
  select private.has_fan_access(recipient)
    and public.notification_delivery_consent_allowed(recipient,fixture,delivery_channel,delivery_kind);
$$;
revoke all on function public.notification_delivery_allowed(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.notification_delivery_allowed(uuid,uuid,text,text) to service_role;

-- Durable per-user/per-subscription locks cover concurrent requests across Edge isolates.
create or replace function public.acquire_billing_lock(lock_subject text)
returns uuid language plpgsql security definer set search_path='' as $$
declare lease uuid;
begin
  insert into private.billing_locks(subject,token,expires_at)
  values(lock_subject,gen_random_uuid(),now()+interval '5 minutes')
  on conflict(subject) do update set token=excluded.token,expires_at=excluded.expires_at
    where private.billing_locks.expires_at<now()
  returning token into lease;
  return lease;
end;
$$;
create or replace function public.release_billing_lock(lock_subject text,lease_token uuid)
returns void language sql security definer set search_path='' as $$
  delete from private.billing_locks where subject=lock_subject and token=lease_token;
$$;
revoke all on function public.acquire_billing_lock(text),public.release_billing_lock(text,uuid) from public,anon,authenticated;
grant execute on function public.acquire_billing_lock(text),public.release_billing_lock(text,uuid) to service_role;

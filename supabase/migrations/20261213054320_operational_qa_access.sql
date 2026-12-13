-- Short-lived operational acceptance access, separate from Stripe subscription state.
-- Private, no Data API exposure, no client grants or user-editable metadata claims.
create table private.operational_qa_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  reason text not null check (length(reason) between 10 and 250),
  check (expires_at > created_at and expires_at <= created_at + interval '2 hours')
);
alter table private.operational_qa_access enable row level security;
revoke all on private.operational_qa_access from public, anon, authenticated;
grant select, insert, update, delete on private.operational_qa_access to service_role;

create or replace function private.has_fan_access(recipient uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select recipient is not null and (
    exists(select 1 from public.billing_subscriptions s where s.user_id=recipient and s.livemode
      and s.status in('active','past_due') and not s.access_blocked and s.paid_until>now())
    or exists(select 1 from private.operational_qa_access q where q.user_id=recipient
      and q.revoked_at is null and q.expires_at>now())
  );
$$;
revoke all on function private.has_fan_access(uuid) from public, anon, authenticated;
grant execute on function private.has_fan_access(uuid) to service_role;

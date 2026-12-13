-- Billing configuration already has RLS enabled and no client table privileges.
-- Owner acceptance grants are set separately, server-side, and expire automatically.
alter table public.billing_configuration
  add column launch_user_id uuid references auth.users(id) on delete set null,
  add column launch_until timestamptz;
comment on column public.billing_configuration.launch_user_id is 'Optional owner-only checkout acceptance; no client read/write access.';
comment on column public.billing_configuration.launch_until is 'Expiry of owner acceptance. Does not change public checkout_enabled.';

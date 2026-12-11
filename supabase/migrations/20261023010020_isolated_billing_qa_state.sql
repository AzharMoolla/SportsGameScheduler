-- Administrator-only state for the owner-authorized, isolated Stripe sandbox test.
create table public.billing_qa_runs (
  id text primary key,
  data jsonb not null default '{}',
  results jsonb not null default '{}',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '1 day'
);
alter table public.billing_qa_runs enable row level security;
revoke all on public.billing_qa_runs from public,anon,authenticated;
grant all on public.billing_qa_runs to service_role;

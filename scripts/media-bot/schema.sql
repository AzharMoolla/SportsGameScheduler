-- Optional non-destructive server-side ledger for Silbo Sports Automated Media Bot.
-- Kept staged in scripts/media-bot/schema.sql (not auto-applied to production without approval).
-- Local/VPS scheduled runs persist equivalent state in .cache/media-bot/ledger.json.

create table if not exists public.media_bot_publications (
  id uuid primary key default gen_random_uuid(),
  fingerprint text not null unique,
  canonical_entity_key text not null,
  event_id uuid references public.events(id) on delete set null,
  sport_key text,
  announcement_kind text not null,
  is_correction boolean not null default false,
  corrections_count integer not null default 0,
  newsworthiness_score integer not null,
  source_confidence numeric(4,3) not null,
  postiz_post_id text,
  platforms text[] not null default '{}',
  starts_at_snapshot timestamptz,
  status_snapshot text,
  venue_snapshot text,
  estimated_cost_usd numeric(8,4) not null default 0,
  published_at timestamptz not null default now()
);

create index if not exists media_bot_publications_entity_idx
  on public.media_bot_publications (canonical_entity_key, published_at desc);

create index if not exists media_bot_publications_published_idx
  on public.media_bot_publications (published_at desc);

alter table public.media_bot_publications enable row level security;
-- Service-role only: no anon or authenticated read/write policies.

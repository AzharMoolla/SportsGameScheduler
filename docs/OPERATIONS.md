# Silbo operations: one place to look

Updated 2026-12-21. Postgres + pg_cron + edge functions in Supabase project `bgbkqxdsjnbsizwkslsr` (free plan),
plus GitHub Actions for checks, social drafts and backups. No other platforms.

## Freshness SLO

| Tier | Rule | Effect |
| --- | --- | --- |
| Warning | Upcoming fixture (next 30 days) not re-checked in 12 h | Listed in `data-health.json`; no action needed |
| Quarantine | Not re-checked in 48 h, and at most 25% of upcoming fixtures affected | Job passes with a GitHub `Stale leagues quarantined` warning naming the leagues; those fixtures are never used in social drafts |
| Outage | More than 25% of upcoming fixtures past 48 h | `silbo-operations` and social drafts fail |

The media bot refuses any fixture with `last_checked_at` older than 48 h, so stale fixtures are never posted.

## Scheduled jobs

| Job | Schedule (UTC) | Budget | Purpose |
| --- | --- | --- | --- |
| `hydrate-current-schedules` (pg_cron) | `13 * * * *` | 20 TheSportsDB calls, 100 s, 80 changed rows per run; cap of 30 batches/day | Rotates the ~69 TheSportsDB targets, oldest cursor first: full season every 24 h, next fixtures every 6 h |
| `hydrate-published-future-seasons` | `35 1,9,17 * * *` | Same batch cap | Next-season calendars, weekly per target |
| `hydrate-apisports-near-term` | `57 0,6,12,18 * * *` | 8 batches/day | API-Sports near-term fixtures |
| `hydrate-esports-matches` | `17 6,18 * * *` | 4 batches/day | PandaScore |
| `hydrate-f1-sessions` | `47 4 * * *` | 2/day | OpenF1 |
| `hydrate-individual-rosters` | `17 2 * * *` | 2/day | Players |
| `hydrate-event-tv-listings` | `27 3 * * *` | 2/day | TV listings |
| `hydrate-official-date-calendars` | `31 5 * * *` | 4 feeds | Tennis/athletics ICS |
| `notifications-dispatch` | `*/5 * * * *` | | Email/push alerts |
| `cleanup-past-events`, retention jobs | daily 06:47–07:47 | | Housekeeping |
| `silbo-operations` (GitHub) | `13 0,6,12,18 * * *` | | Crawl + data health + endpoint checks + dry-run drafts |
| `Silbo social publishing` (GitHub `silbo-buffer-drafts`) | `23 13 * * *` | | Daily roundup to Buffer/X/Bluesky, gated on data health |
| Recovery backup (`AzharMoolla/silbo-recovery`) | `17 4,10,16,22 * * *` | One immutable daily dump; remaining jobs preflight/health only | Encrypted database + Auth archive, with retry opportunities |

`private.enqueue_hydration` refuses overlapping batches (160 s across workers) and enforces the daily caps.

API-Sports also reconciles up to four older unresolved game IDs per invocation, inside
the existing endpoint request ledger. Confirmed outcomes update the original ID. Missing
or inaccessible outcomes remain explicitly unconfirmed with bounded retries, not invented
finals. Private queue access is service RPC-only; backup-reader SELECT is preserved.
Managed unknowns remain quarantined; a stalled retry becomes a hard error. See the
[21 December release](releases/2026-12-21-operations-reliability.md).

Backup failures and staleness form one email incident with at most one reminder/day and
one recovery message. The R2 monitor checks all listing pages. Every private workflow
checks current freshness even when an immutable archive makes its upload unnecessary.

### Capacity maths (TheSportsDB)

- Demand: 69 targets × (1 season + ≤3 "next" calls) per day ≤ 276 calls/day. Off-season leagues need fewer.
- Supply: 24 hourly batches × 20 calls = 480 calls/day (1.7× worst case); 1,920 changed rows/day.
  Four batches is the call-only ideal for a rotation. The80-change and100-second limits can require
  more batches when a season needs many repairs; monitor actual target ages and partial_season counts.
  The theoretical call allowance alone does not establish a four-hour freshness guarantee.
- Before 2026-12-15 supply was 180 calls/day, below demand, and one league pinned the queue for two days.
- Cost: ~1,600 edge-function invocations/month for hydration vs 500,000 on the free plan.
  TheSportsDB premium allows 100 requests/min; the worker paces at about 28/min.

### Failure isolation

- Every upsert is idempotent and hash-compared (`payload_hash`); unchanged rows only bump `last_checked_at`.
- A target that hits the 80-row cap (`partial_season`) or errors (`error`, see `last_error`) moves to the back of
  the queue and resumes on its next turn, so one league can't block the others.
- Data health quarantines a stale league instead of failing everything (see SLO table).

## Owner alerts and the one action for each

| Alert | Meaning | Action |
| --- | --- | --- |
| GitHub warning "Stale leagues quarantined" | A few leagues are past 48 h; they are excluded from social posts | If it repeats for 24 h, check that league's row in `provider_targets` (`last_status`, `last_error`); fix or set `is_active=false` |
| `silbo-operations` failed: "Fixture data health failed" | Pipeline-wide outage (>25% stale) or a data-integrity error | Run the freshness query below; check `provider_sync_runs` for the last runs' `error` |
| `silbo-operations` failed: crawl/endpoint | Site, sitemap, billing or notifications endpoint down | Open the failing URL; check the Cloudflare Worker and the function logs |
| Email "Silbo backup job failed" | Backup workflow errored | Open the failed run in `AzharMoolla/silbo-recovery` and re-run it |
| Email "Silbo backup is overdue" | No archive in 26 h (GitHub skipped scheduled runs) | Run the backup workflow manually (`gh workflow run -R AzharMoolla/silbo-recovery backup.yml`) |
| Email "Silbo backup service recovered" | Informational | None |

## Freshness query (SQL editor)

```sql
select e.provider_key, l.name,
  count(*) filter (where e.last_checked_at < now() - interval '48 hours') as stale_48h,
  count(*) as upcoming_30d
from events e left join leagues l on l.id = e.league_id
where e.visibility = 'public' and e.canonical_event_id is null
  and e.starts_at between now() and now() + interval '30 days'
group by 1, 2 having count(*) filter (where e.last_checked_at < now() - interval '48 hours') > 0
order by 3 desc;
```

Queue state: `select expected_name, next_synced_at, events_synced_at, last_status, last_error from provider_targets
where provider_key='thesportsdb' and is_active order by next_synced_at nulls first limit 10;`

## Known follow-ups

- Target "Australian NBL" uses TheSportsDB id 4547, which is actually EuroCup Basketball; the real NBL isn't tracked.
- GitHub cron is best effort and has skipped backup slots; a Supabase-triggered `workflow_dispatch` would remove that
  dependency but needs a GitHub token stored in Supabase Vault (owner decision).

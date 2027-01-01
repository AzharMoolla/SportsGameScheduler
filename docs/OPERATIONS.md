# Silbo operations: one place to look

Updated 2026-12-30. Supabase project `bgbkqxdsjnbsizwkslsr` runs Postgres
maintenance and edge workers on the Free plan. GitHub Actions runs application
checks, the daily social posts and backups. Cloudflare runs the public app and the
backup monitor. Cloudflare R2 holds the encrypted archives.

The [Atlas delivery and usage budget](atlas-delivery-budget.md) covers editorial sources, R2 artwork, public cache measurement and growing alert demand.

## The rules

TheSportsDB league targets and calendar sources use `supabase/functions/_shared/refresh-policy.ts`.
Their source rows store a last check, `next_due_at` and `failure_count`. A run takes what is due, most overdue first.
API-Sports uses a short date window plus exact game rechecks. PandaScore, OpenF1, TV and rosters have their own
query types and fixed cron opportunities, listed below.
See everything at once in the SQL editor: `select * from private.refresh_schedule;`

| Next event | API source is checked | Why |
| --- | --- | --- |
| Within 2 days | every 6 h | Times and postponements change late |
| Within 30 days | every 24 h | Keeps every fixture inside the 48 h posting rule |
| Within 90 days | every 3 days | Rarely changes |
| Later | weekly | |
| Nothing published | every 3 days (priority below 100), else weekly | Notice a new season |

Priority 500 or more ("niche") doubles these. The source format sets a floor that proximity can't override:
calendar feed 24 h, web page 7 days, PDF 14 days, manual 30 days. After a failure an API is retried in 1 h, then
4 h, 16 h, 64 h; slower formats scale the same way, up to 30 days.

The design follows Azar, Horvitz et al., "Tractable near-optimal policies for crawling" (PNAS 2018): weigh importance
and change together, then serve the earliest deadline first. The tiers are hand-set, not a computed optimum.

### Adding a small or informal league

1. Research stays in `private.atlas_research_documents`. Nothing there is public or polled.
2. Register it in `source_targets` with `dry_run=true`. Run a bounded trial after source review. There is no automatic trial schedule. Trials use a separate execution path from published sources.
3. Publish with `dry_run=false`. The database refuses unless the source is official or a named provider, has a league,
   has a rights note, and uses a format with a tested reader. Today that is calendar feeds only; HTML and PDF can be
   registered but not published until a reader exists.

The daily calendar run takes 4 sources. Raise its `limit` (maximum 10) before publishing more than 4 daily feeds.

### What fails a run, and what doesn't

| Situation | Effect |
| --- | --- |
| A few bad records (stuck game, duplicate, wrong precision), up to 20 or 1% | Warning; those fixtures are held back from social posts |
| At most 25% of upcoming fixtures overdue (two missed checks, never under 48 h) | Warning naming the leagues |
| One or two sports below their usual fixture count | Warning |
| More than any of those limits, or the site/billing/notification endpoints down | `silbo-operations` fails |

Social posting doesn't depend on that result. The bot itself refuses fixtures the health report flagged or that were not
checked in 48 h, posts the rest, and skips the day if nothing is left. The second daily slot can't double-post: the
delivery ledger is keyed by Toronto date. A confirmed delivery skips the platform before fixture reads. Pending platforms
share one 26-hour fixture health report per slot, and its timestamp and coverage must include the full posting window.

## Scheduled jobs

| Job | Schedule (UTC) | Budget | Purpose |
| --- | --- | --- | --- |
| `hydrate-current-schedules` (pg_cron) | `13 * * * *` | 20 TheSportsDB calls, 100 s, 80 changed rows per run; cap of 30 batches/day | Takes the due TheSportsDB targets, most overdue first; full season at most every 24 h |
| `hydrate-published-future-seasons` | `35 1,9,17 * * *` | Same batch cap | Separate next-season due time. Weekly for distant or unpublished seasons, faster as fixtures approach |
| `hydrate-apisports-near-term` | `57 0,6,12,18 * * *` | 8 batches/day | API-Sports near-term fixtures |
| `reconcile-expiring-apisports` | `57 3,9,15,21 * * *` | Shares the 8-batch API-Sports cap and reserves the remaining regular slots | At most four exact IDs, only when a due fixture is within 3 h 10 min of its 45-day archive cutoff |
| `hydrate-esports-matches` | `17 6,18 * * *` | 4 batches/day | PandaScore |
| `hydrate-f1-sessions` | `47 4 * * *` | 2/day | OpenF1 |
| `hydrate-individual-rosters` | `17 2 * * *` | 2/day | Players |
| `hydrate-event-tv-listings` | `27 3 * * *` | 2/day | TV listings |
| `hydrate-official-date-calendars` | `31 5 * * *` | 4 feeds | Tennis/athletics ICS |
| `notifications-dispatch` | `*/5 * * * *` | | Email/push alerts |
| `cleanup-past-events`, retention jobs | daily 06:47–07:47 | | Housekeeping |
| `silbo-operations` (GitHub) | `13 6,18 * * *` | | Crawl + data health + endpoint checks + dry-run drafts |
| `Silbo social publishing` (GitHub `silbo-buffer-drafts`) | `23 13,17 * * *` | One post per platform per day; second slot is a retry | Daily roundup to Buffer/X/Bluesky |
| Recovery backup (`AzharMoolla/silbo-recovery`) | 00:17, 04:17, 11:17, 18:17 and 22:17 UTC | One immutable daily dump. Later completed runs verify an existing fresh archive. | Encrypted database + Auth archive, with retry opportunities |

`private.enqueue_hydration` refuses overlapping batches (160 s across workers) and enforces the daily caps.
The dispatcher records success only after a worker returns a matching HTTP
result with an explicit successful status and the database saves its receipt.
When a cron command succeeds but fixtures look stale, check the worker's
`maintenance_hydration_requests` receipt as well as `cron.job_run_details`.
[Dispatcher verification](https://github.com/AzharMoolla/SportsGameScheduler/pull/95)

API-Sports also reconciles up to four older unresolved game IDs per invocation, inside
the existing endpoint request ledger. Confirmed outcomes update the original ID. Missing
or inaccessible outcomes remain explicitly unconfirmed with bounded retries, not invented
finals. Private queue access is service RPC-only; backup-reader SELECT is preserved.
Live flags come first. When both groups have eligible rows, the four-claim batch normally leaves room for three first checks and one due retry. First checks from the previous seven days keep precedence. Eligible rows within three days of the archive deadline move ahead of other older rows in their group. Older scheduled records stop using provider requests
after three checks without a result or 45 days of age. Their source status, event ID and saved references are retained.
Unqueued scheduled and postponed fixtures can enter reconciliation throughout the same 45-day window.
A confirmed postponement can be rechecked after seven days while it remains in the window.
A failed recovery never stops the normal refresh. See the
[21 December release](releases/2026-12-21-operations-reliability.md).

TheSportsDB can recheck two recent unresolved public fixtures at 01:13 and 13:13 UTC.
The regular refresh runs first and recovery uses its remaining request and time budget.
Fixtures enter after 36 hours and age out after ten days. An unconfirmed lookup can retry
after 36 hours. An update requires the same provider event ID, provider league and
confirmed start or date. Only final and cancelled statuses close a result check. The
existing fixture identity, start precision and saved references remain intact.
[Result recovery](https://github.com/AzharMoolla/SportsGameScheduler/pull/73)

A verified competition date range can keep the existing provider target in rotation
when its fixture feed goes quiet. Store the organizer URL alongside the start and
expiry. The API keeps its six-hour minimum and existing request limit, and error
backoff still applies. The current PDC World Championship window expires at
04:00 UTC on January 4. Quiet-season intervals resume automatically.

Check a delayed backup by comparing the cron expression in the GitHub run title with its actual start time, then confirm the object verification receipt and the age of the latest verified archive. A late run can succeed by confirming an existing archive without making a new dump. The independent archive-age check determines whether a warning is due. [Recovery workflow](https://github.com/AzharMoolla/silbo-recovery/actions/workflows/backup.yml)

Backup failures and staleness form one email incident with at most one reminder/day and
one recovery message. The R2 monitor checks all listing pages. Every private workflow
checks current freshness even when an immutable archive makes its upload unnecessary.

The hourly Cloudflare monitor can dispatch `backup.yml` on `main` once the newest
archive reaches 22 hours or the bucket lacks a daily archive. A current UTC-date archive
or an active backup run suppresses dispatch. The monitor uses a conditional R2 write to
claim the attempt before making the request. It allows two attempts per UTC day with a
two-hour cooldown, including after a request failure. The 26-hour email check continues
independently of dispatch.

Activation requires the recovery repository's GitHub App installation and the Worker
secrets `RECOVERY_GITHUB_CLIENT_ID`, `RECOVERY_GITHUB_INSTALLATION_ID` and
`RECOVERY_GITHUB_PRIVATE_KEY`. Keep the installation limited to `silbo-recovery` with
Actions write. The app signs a short-lived JWT, and each installation token is requested
for that one repository and permission. The key never belongs in GitHub Actions or
Supabase. Without all three credentials the ordinary verification still runs. An absent
installation leaves the fallback inactive.

At 06:33 UTC on December 30, the recovery-only installation accepted a controlled
dispatch and the workflow verified the existing archive. The monitor still depends
on an available GitHub runner. Track a missing run in GitHub and confirm archive
freshness with the monitor. GitHub can start a scheduled run late or drop it.
[Dispatch receipt](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52695611230)

A healthy full fixture audit updates its own checkpoint before endpoint checks and
draft rendering. A subsequent failure still fails and reports the overall run. The
next scheduled run can use the active window if the last healthy full audit is
under 18 hours old. A failed or incomplete fixture audit leaves the full check due.

The World Athletics global calendar is a parked research source. Its maintenance
endpoint can preview one official page with `{"preview":true}`. Preview makes
no database writes. The normal staging path compares payloads by organizer
competition ID and writes only new or changed records to `provider_event_sources`.
One page can contain up to 50 competitions. The source's advertised count
describes its full filtered catalogue. Calendar days have date precision and
cannot establish a live session or an exact start. No scheduled job is attached.

### Plan limits: watch egress, not calls

Supabase Free limits checked on December 30 include 5 GB egress and 1 GB log ingestion per month, and 500 MB database. Workers Free:
100,000 invocations per day. GitHub Actions is free for this public repository; the private backup repository uses the
account's included minutes.

The 6 December-6 January cycle passed 8.4 GB egress; restrictions start 20 January 2027 if that continues. About 93,000
database requests were logged in 24 hours: 61,645 from ExaSearchBot running the whole app, 22,988 from our own Worker,
7,127 from Supabase functions. So:

- Anonymous public reads go through `/api/data/` on our Worker (`worker/public-data.ts`) and are cached 5-60 minutes.
  Public sport activity uses that shared cache even in a signed-in session. Private reads and writes go direct.
  If the cache fails, the browser falls back to Supabase.
- ExaSearchBot gets the complete HTML without the app's scripts, so it can still index every page.
- Images and fonts skip the Worker. Entity pages are cached 30 minutes.

- Browser tests start their own Vite server with a synthetic database URL and mocked data.
  The Chromium hostname rule adds a second guard. CI compiles the app through
  `npm run build:app`. The scheduled operations workflow checks the deployed
  sitemap and live data. The release command `npm run build` verifies live data and
  generates the live sitemap before deployment. Before 2026-12-24, under two hours
  of test runs made over 10,000 live requests.

If egress rises again, open Supabase Logs, group `edge_logs` by user agent, and look for a new crawler first.
On December 30 around 07:24 UTC, the organization meter showed 9.608 GB egress and
2.556 GB log ingestion in that billing cycle. Compare hourly meter readings for billed
volume. Request and row counts are troubleshooting signals.
[Usage meter](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage) · [Shared sports activity cache](https://github.com/AzharMoolla/SportsGameScheduler/pull/85)

### Capacity maths (TheSportsDB)

- Demand: at most 5 calls/day for a league playing within 2 days, 1-2 within 30 days, under 1 beyond that.
- Supply: 24 hourly batches × 20 calls = 480 calls/day (1.7× worst case); 1,920 changed rows/day.
  Four batches is the call-only ideal for a rotation. The80-change and100-second limits can require
  more batches when a season needs many repairs; monitor actual target ages and partial_season counts.
  The theoretical call allowance alone does not establish a four-hour freshness guarantee.
- Before 2026-12-15 supply was 180 calls/day, below demand, and one league pinned the queue for two days.
- Cost: ~1,600 edge-function invocations/month for hydration vs 500,000 on the free plan.
  TheSportsDB premium allows 100 requests/min; the worker paces at about 28/min.

### Failure isolation

- Every upsert is idempotent and hash-compared (`payload_hash`); unchanged rows only bump `last_checked_at`.
- A target that hits the 80-row cap (`partial_season`) or errors (`error`, see `last_error`) gets a later
  `next_due_at`, so one league can't block the others.
- Data health quarantines a stale league instead of failing everything (see the rules above).

## Owner alerts and the one action for each

| Alert | Meaning | Action |
| --- | --- | --- |
| GitHub warning "Stale leagues quarantined" | A few leagues missed two checks; they are excluded from social posts | If it repeats for 24 h, check that league's row in `private.refresh_schedule`; fix or set `is_active=false` |
| GitHub warning "Fixture records quarantined" | A few bad records, held back from social | None unless the count keeps growing |
| `silbo-operations` failed: "Fixture data health failed" | Pipeline-wide outage or a widespread import defect | Run the freshness query below; check `provider_sync_runs` for the last runs' `error` |
| `silbo-operations` failed: crawl/endpoint | Site, sitemap, billing or notifications endpoint down | Open the failing URL; check the Cloudflare Worker and the function logs |
| Email "Silbo backup job failed" | Backup workflow errored | Review its failing step and check whether a later run verified a fresh archive. Rerun after correcting a persisting failure. |
| Email "Silbo backup is overdue" | No verified archive inside the 26-hour window | Compare the archive age with the latest recovery workflow and Cloudflare monitor receipt. If the archive is still overdue and GitHub has no active run, dispatch `backup.yml` in the private recovery repository. |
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

## Known follow-ups

- EuroCup Basketball uses TheSportsDB id 4547, and the Australian NBL uses id 4434. Existing EuroCup fixtures retain their IDs.
- The first production fallback at an eligible archive age still needs an automated
  receipt. Native scheduling and Cloudflare dispatch share GitHub Actions execution.

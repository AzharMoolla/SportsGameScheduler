# Discord search and operations review — 16 December 2026

Batch sized before completion: forgiving Discord search5, operations/social verification3, scoped command/graphic roadmap2. Only verified items earn points in BENCHMARKS.md.

## Data pipeline reviewed

Reviewed2d4b32d,53f4cfc,31c7497 and6290598. Full-season completion advances the scheduling cursor; partial/error targets rotate instead of pinning the queue; settled results older than seven days avoid unnecessary rewrites. Hourly scheduling and30UTC-day batch cap are deployed. The existing20-call/100-second/80-change bounds remain. Recent four scheduled hourly runs succeeded; measured rolling24h SportsDB usage was179 calls across34 successful scheduled/manual invocations. The UTC-day cap differs from a rolling24h count.

At review,2 of1,803 upcoming30-day fixtures were beyond48h, both World Athletics Indoor Tour ICS entries. The official page returned200 but no longer supplied the expected __NEXT_DATA__ calendar, so Silbo's strict adapter returns503 and retains existing dates. This requires adapting and verifying the new source format in a separate data batch; it is not an upstream outage or silently repaired data. The full indoor feed is affected, although only two entries fall inside the current30-day health window. Social selection independently rejects stale observations. Quarantine below25% now permits healthy competitions to publish while retaining warnings; widespread staleness and integrity failures still fail the job. Quarantine does not repair or hide fixtures on the public website.

Latest manual operations acceptance succeeded after repairs. Earlier scheduled failures were genuine freshness failures; two consecutive scheduled passes were not yet available during this review. Recovery's latest inspected run succeeded, but GitHub's scheduled gaps remain a known issue; no promise of guaranteed cron execution is made. Live Data Monitor is a legacy workflow with its schedule disabled, not another active layer of monitoring. Source watch's latest completed runs passed.

## Social recovery

The last scheduled social run failed on stale-data gating for Bluesky and disconnected/locked X identity for X. The browser showed Buffer's explicit reconnect warning for @SilboSports. Refreshed the existing connection using its normal OAuth renewal; Buffer now lists both SilboSports and silbosports.bsky.social connected. No new permissions, key purchase, paid provider or ledger reset.

Added manual publishing mode check: verifies configured identity/connection and data health, skips rendering/public creates entirely. It uses the existing encrypted Silbo workflow credentials. The ChatGPT Buffer connector currently identifies another workspace; the browser and encrypted workflow are authoritative for Silbo. Actual current receipts are recorded at closeout. All existing portrait/caption/deduplication guards remain.

## Search implementation and safety

/next and /schedule accept accent/case differences, missing spaces, partial words in any order and sport-labeled autocomplete. PostgreSQL's shipped unaccent/pg_trgm modules supply normalization/similarity without an external search or AI provider. Typo candidates require the user's selection; submitted unmatched text receives did-you-mean alternatives rather than a silent guess. A selected entity uses a validated typed UUID, avoiding ambiguous same-name matches.

Public SECURITY INVOKER RPCs preserve existing RLS; explicit public/canonical/status/future and48h-observation filters precede LIMIT. Suggestions exclude identities that only appear in private or stale events. Ten choices maximum; no account-link service calls on keystrokes. Normalized catalog labels are stored per catalog write to avoid normalizing10k competitors per keystroke. Final public HTTP acceptance returned200 in438–818ms for typo suggestions, missing-space and reordered partial-word searches. End-to-end interaction requests retain signature/application verification, a bounded response deadline, private command replies and the existing account/rate/replay checks.

Hosted rollback tests pass for accents, partial/missing spaces, typo choices, exact selection, private event isolation under anon, freshness, wildcards, malformed IDs and league discovery. All synthetic rows roll back. Generated migration filenames match the hosted ledger. No provider cron, billing, user links, follows or alert consent changed in this batch.

## Next commands and graphics to scope

| Priority | Addition | Scope and dependency | Size |
| --- | --- | --- | --- |
|1|/today, /weekend|Sport/team filters, explicit viewing timezone; reuse verified public fixtures and current search. Compact list first, one public portrait on request.|3|
|2|/event and /watch|Pick a fixture, show one concise card with local time, venue and verified regional broadcast links. Reuse versioned event previews; label unavailable broadcasts.|3|
|3|/coverage|Explain published competition coverage, observation age and missing schedules. Useful when a search has no results; no internal credentials or private diagnostics.|2|
|4|Share schedule graphic|One readable card or paginated list with real selected events and alt text. Reuse Programme templates; protect personal/private schedules and avoid public preview tokens.|5|
|5|/calendar|Privately link to existing Calendar & exports; private subscribed feeds require linked Fan access and explicit request, never public channel previews.|2|
|6|Server digests/reminders|Fresh manager authorization, channel opt-in, timezone/quiet hours, filters, delivery logs, pause/test and quotas. Build the account dashboard alongside delivery.|8|
|7|Community competitions|Website registration links, roster approval, schedule generation, results/standings/brackets/trophies. Separate organizer permissions and subscription scope before implementation.|8|

These are proposals, not advertised delivered commands. First work should use existing data and renderer, no extra sports API or conversational AI calls. The search repair ships independently of these additions.

## Final receipts

- Sourcef177502 pushed main/branch; release built from clean detached origin/main worktree under .codex/worktrees/silbo-discord-search. Lockfile matched the tested dependency installation. Worker e575cdf2-33ef-4261-920d-ed106c9c033d and Discord Edgev4 ACTIVE. Global command update49732926777 succeeded; migrations20261216060638 and20261216061141 match hosted ledger. No new search security-advisor finding.
- CI49732911403 succeeded:318 units,123 desktop checks and one intentional skip, lint, TypeScript/translations and strict live-data build. Local full run initially had one unrelated reduced-motion timing failure (122passed/1skipped); all10 isolated motion cases passed, and full hosted CI passed without test relaxation.
- Read-only connection/data check49732916333 passed for both platforms. Live recovery49733243689 passed: X https://x.com/SilboSports/status/2133083907855692124 and Bluesky https://bsky.app/profile/did:plc:sa7aknm6c56d2pvrok44bh3v/post/3n4rcwefdsf2k . Both durable daily keys2026-12-16 confirmed sent. Existing daily schedule will reconcile today's key instead of reposting; no ledger reset.
- Public /discord200 and its specific preview verified. Actual browser autocomplete acceptance remains pending: Discord's remembered account requires sign-in again. Public RPC acceptance and signed-interaction unit tests passed; do not describe typing/click acceptance as observed yet.
- Remaining reliability follow-ups: indoor source format, daily-feed cadence jitter (a24h due check can miss a daily tick by seconds), GitHub timer gaps, and two consecutive scheduled operations passes. No owner alerts were muted to hide these limitations.

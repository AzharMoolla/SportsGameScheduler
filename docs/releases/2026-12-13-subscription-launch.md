# Subscription release acceptance — 13 December 2026

This checkpoint supersedes historical restoration and pending Google/push/data notes. Public subscriptions are LIVE following final CI and production acceptance. Checkout was enabled on 13 December 2026 at 22:32 UTC (5:32 PM Toronto).

## Data repairs and prevention

The public data-health audit passes: 484 reviewed aliases, zero upcoming or historical duplicate groups, zero stale-live errors older than seven days, and zero upcoming 48-hour freshness errors. Twelve-hour freshness warnings and unknown bracket participants remain visible warnings. These are measured snapshots, not a guarantee that external feeds never regress.

The final review reconciled 49 complete independently scored provider pairs and 11 additional independently verified archive aliases across ten matches. Eight remaining stale-live results were checked against public sources and repaired. Two records had incorrect participant identities: the USA Hockey development game was U17, and the Colombian baseball opponent was Vaqueros. Another baseball fixture had reversed home/away roles. Corrected only the reviewed events. Rosario/River's verified 0–0 final retains the 2–4 penalty result. Historical provider freshness was not invented.

The referenced Patriots/Vikings duplicate now preserves the real saved fixture. The narrowly scoped repair accepted only disabled alert preferences, preserved the earliest follow and retained private before-images. No active alert consent was merged or reopened. All historical batches passed rollback rehearsals and repeat-run checks. Source rows, old event URLs and private recovery evidence remain; aliases redirect to the canonical fixture.

Unresolved PandaScore bracket slots with distinct source match IDs remain separate. A shared “TBD vs TBD” title does not prove they are the same match. Health checks warn on unknown participants and still reject duplicate source-slot identities. No general historical-duplicate threshold was relaxed.

Recurring protection is implemented in ingestion, not just in cleanup scripts:

- SportsDB reuses a reviewed alias or existing external mapping before insertion. A new provider ID can reuse exactly one public canonical fixture only when league/sport, exact instant, normalized title and ordered known teams agree. Ambiguity is skipped and counted. Nearby times, reversed teams, unknown brackets and baseball doubleheaders are not automatically merged. Same-batch duplicates reuse the pending canonical UUID.
- Primary team updates keep denormalized home/away IDs consistent with participant links, including unchanged-payload repairs. Reviewed alias observations cannot rewrite or reopen the canonical result.
- Source links record actual secondary observations without pretending the primary provider was checked. Existing API-Sports monotonic-final protection and bounded PandaScore past-match reconciliation remain active.
- A real SportsDB acceptance refresh exposed the free-plan two-second CPU budget. The hydrator now bounds changed rows per invocation, stops early enough to flush observations, leaves unfinished target cursors unchanged, and uses a 15-second provider timeout. Interrupted work replays idempotently. Daily/API-call caps and cadence were not raised.
- Enabled daily retention, paced provider cron and six-hour GitHub data/crawl checks continue. Severe identity/freshness errors fail operations and block promotional drafts. Unknown source facts require review; the system does not manufacture scores to make a dashboard green.

## Tennis and athletics coverage

Four reviewed, public factual date calendars are active: Australian summer tennis, WTA 2027 tournaments, Diamond League 2027 and World Athletics Indoor Tour 2026/27. Current upcoming counts are **68 tennis tournament entries and 92 athletics meetings**. They are tournament/meeting dates, not complete individual matches, draws or heats. ATP-wide coverage remains incomplete. Cycling and the distant Olympic programme may be empty seasonally.

The Worker exposes four attributed all-day ICS feeds, caches source reads for six hours, caps source bodies at 4 MB and fails with 503 if the expected structured source changes. Ingestion runs daily at 05:31 UTC, at most four targets. Existing source IDs and observation hashes prevent duplicates and unchanged-version churn. Dry-run hashes cannot suppress the first real import. Unchanged verified feeds advance only their own actual checks. Invalid/empty or unsupported exact-time calendars fail closed. No new subscription or runtime LLM was added; no article text or images were imported.

Official sources: [Australian summer](https://ausopen.com/articles/news/australian-summer-tennis-calendar-locked-2027), [WTA](https://www.wtatennis.com/tournaments?status=all&year=2027), [Diamond League](https://www.diamondleague.com/calendar/), [Indoor Tour](https://worldathletics.org/competitions/world-athletics-indoor-tour).

Date-only event pages preserve the source calendar dates across user timezones, display the exclusive-end range correctly, and explicitly say the time is unconfirmed. Their calendar exports use DATE values and omit timed reminders. Exact kickoffs still convert to the selected timezone. Removed the duplicated introductory time paragraph and separate repeated time-answer panel while preserving metadata and structured data.

Hosted/local migration versions: `20261213211524`, `20261213212856`, `20261213213236`, `20261213222513`. ICS ingestion v10; SportsDB hydrator v24. Other existing providers retain their accepted versions. The final migration closes abandoned hydration diagnostic rows after a one-hour lease so normal 30-day sync-log/14-day request retention can remove them. It preserves actual failure reasons and never changes event/provider freshness; rollback rehearsal closed only the expired row, and post-apply checks show no expired running logs. All public tables retain RLS.

## Delivery, account and billing acceptance

The owner confirmed that the real Toronto Maple Leafs/Anaheim Ducks server notification appeared in Windows and clicking it opened the correct match. The delivery was sent in one attempt. The temporary owner-only follow and push-only preferences were removed afterwards; the event, genuine device registration and delivery evidence remain. No pending/sending/failed deliveries were left. Earlier acceptance covers all eight real email kinds, destination buttons, opt-out and calendar UID/change/cancellation behavior.

Google sign-in completed with the owner; original account identity, saved follows and paid Fan access were retained. All three actual owner-payment receipts completed normally: Checkout completion, paid invoice and subscription creation. Prior isolated billing tests cover renewal, failed payment, refund blocking, cancellation and account deletion. The actual owner monthly purchase and subscription portal were accepted; no extra charge, refund or cancellation was performed for this release.

Live Stripe account checks show charges/payouts enabled, no currently/past-due account requirements, the correct active USD $5/month and $25/year prices, and the restored signed webhook enabled. The default portal permits payment-method updates, invoices and cancellation at period end, with correct policy and return URLs. No tax registration was invented or new tax service enabled. Owner confirmed the SportsDB Small Business upgrade.

Encrypted nightly database and Auth backups, seven daily/four weekly retention, independent age alerts and actual restore/sign-in/RLS acceptance remain in place. GitHub recovery runs completed successfully. Secrets and private review snapshots are outside Git. This is engineering acceptance, not a claim of blanket legal compliance, complete translations, universal sports coverage or guaranteed OS delivery on every device.

## Release validation and activation

Local lint, 269 unit tests, translations validation, Deno checks and the strict live-data production build passed. Desktop/mobile focused acceptance covers alerts, Fan gates, event identity, date-only calendar exports, exact local times and penalty results. Final source CI, production deployment, post-deployment probes and the last budgeted refresh are recorded at closeout. Checkout was enabled only after these passed.

The budgeted production refresh passed in 21 seconds: two provider API calls, eight source IDs linked to canonical fixtures, zero new event rows, 80 genuine updates and a clean budget stop with the incomplete target cursor retained. A fresh public audit still passes over 22,894 source rows, with 484 aliases, zero duplicate groups and zero severe freshness/stale-live errors. The 387 twelve-hour warnings and 148 unresolved bracket participants remain explicitly reported.

Hosted [operations acceptance](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/49171877161) passed all seven service/data/crawl/graphics checks and strict fixture verification. The unchanged operations schedule is enabled; graphics remain dry-run only. The first source [CI acceptance](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/49171820527) passed 269 units, 110 desktop browser cases (one intentional skip), lint, translations and strict build. Final application source `66c20d4` additionally suppresses the default “Match” format for all-day calendars. Its final CI result is recorded at closeout. Final Worker `8dce232c-e766-4e28-b3ff-deb40e47b0b3` is live, and production browser/HTTP probes passed for real date ranges, exact Toronto kickoff, both new all-day feeds, available email/push and unauthenticated checkout rejection (401).

The legacy `verify:prod` helper reported four unproven local secret-presence checks because this machine's Supabase CLI cannot authenticate to list remote secret names. It did not establish missing deployed configuration. Actual provider calls, accepted email/push delivery, public runtime channel status and correct production destinations independently verify these services. No server secrets were copied locally or invented merely to satisfy that helper. This discovery limitation remains documented; do not report that helper as passing.

The separate design workshop contains the owner's original prompts and 17 original images in ignored local storage. Its open redesign proposals are not subscription benefits or implemented changes. X/Postiz account setup remains with the owner; the deterministic graphic bot is prepared but does not publish publicly.


## Final activation

Final application [CI49172087812](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/49172087812), source `66c20d4`, passed 269 units, 110 desktop browser checks (one intentional skip), lint, translations and strict production build. Its first attempt had one native Chromium process crash; all four contrast cases passed separately and the complete hosted rerun passed without weakening tests. The final log-retention migration was verified separately by rollback rehearsal, hosted application, active cron and RLS/expired-log queries.

At 22:32 UTC, the authorized singleton billing flag changed from false to true. Production GET confirms availability; both monthly and yearly purchase buttons are enabled, anonymous selection reaches the proper sign-in form, and unauthenticated checkout POST still returns 401. No extra payment, Stripe session, cancellation or refund was created. Live offer remains US$5/month or US$25/year. Current production Worker is `8dce232c-e766-4e28-b3ff-deb40e47b0b3`. All application changes are saved on main and the commercial-readiness branch; final documentation and the already-verified retention migration are saved separately without rebuilding unchanged application assets.

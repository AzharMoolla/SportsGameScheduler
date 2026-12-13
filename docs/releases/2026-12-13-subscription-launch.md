# Subscription release acceptance — 13 December 2026

This checkpoint supersedes historical restoration and pending Google/push/data notes. Public checkout activation is recorded separately below after final release acceptance; passing compilation alone does not enable it.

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

Hosted/local migration versions: `20261213211524`, `20261213212856`, `20261213213236`. ICS ingestion v10; SportsDB hydrator v24. Other existing providers retain their accepted versions.

## Delivery, account and billing acceptance

The owner confirmed that the real Toronto Maple Leafs/Anaheim Ducks server notification appeared in Windows and clicking it opened the correct match. The delivery was sent in one attempt. The temporary owner-only follow and push-only preferences were removed afterwards; the event, genuine device registration and delivery evidence remain. No pending/sending/failed deliveries were left. Earlier acceptance covers all eight real email kinds, destination buttons, opt-out and calendar UID/change/cancellation behavior.

Google sign-in completed with the owner; original account identity, saved follows and paid Fan access were retained. All three actual owner-payment receipts completed normally: Checkout completion, paid invoice and subscription creation. Prior isolated billing tests cover renewal, failed payment, refund blocking, cancellation and account deletion. The actual owner monthly purchase and subscription portal were accepted; no extra charge, refund or cancellation was performed for this release.

Live Stripe account checks show charges/payouts enabled, no currently/past-due account requirements, the correct active USD $5/month and $25/year prices, and the restored signed webhook enabled. The default portal permits payment-method updates, invoices and cancellation at period end, with correct policy and return URLs. No tax registration was invented or new tax service enabled. Owner confirmed the SportsDB Small Business upgrade.

Encrypted nightly database and Auth backups, seven daily/four weekly retention, independent age alerts and actual restore/sign-in/RLS acceptance remain in place. GitHub recovery runs completed successfully. Secrets and private review snapshots are outside Git. This is engineering acceptance, not a claim of blanket legal compliance, complete translations, universal sports coverage or guaranteed OS delivery on every device.

## Release validation and activation

Local lint, 269 unit tests, translations validation, Deno checks and the strict live-data production build passed. Desktop/mobile focused acceptance covers alerts, Fan gates, event identity, date-only calendar exports, exact local times and penalty results. Final source CI, production deployment, post-deployment probes and the last budgeted refresh are recorded at closeout. Checkout stays false until these pass.

The separate design workshop contains the owner's original prompts and 17 original images in ignored local storage. Its open redesign proposals are not subscription benefits or implemented changes. X/Postiz account setup remains with the owner; the deterministic graphic bot is prepared but does not publish publicly.

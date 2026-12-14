# Silbo operational handoff — 14 December 2026 UTC

Follow-up: X manager label is now verified publicly and X publishing is enabled. Live run49215024991 succeeded; https://x.com/SilboSports/status/2132337449489584175 is verified with text, both images, alt text and site link. This supersedes X-pending statements below. Both platforms use the existing daily13:23UTC schedule. See the social-automation release for receipts.

Subscriptions remain live at US$5/month or US$25/year. Existing live checkout, portal, Google linking, webhook, email and real Windows push/correct-event acceptance remain valid. No additional charge was made for Discord. Public beta coverage limits remain visible.

## Live release

- Source9a9849b, Worker a22efd55-93c8-47c2-a165-28aa7018b8d9, both silbosports.com domains.
- https://silbosports.com/discord provides installation, instructions, Free/Fan differences and Account management. Footer and Account links verified live. Installation reaches application1581876025359601876.
- All nine Discord commands globally registered by successful Actions run49213304941. Existing Fan identity link and saved public fixtures verified privately. Personal linking/disconnect is available; current server command permissions are managed in Discord Integrations. No conversation reading or unsolicited messages.
- Design Workshop's Programme link previews and whistle favicon/app icons shipped. Four representative live previews pass1200x630 image checks; all ten icon files match the release. Private/account previews contain no identity or capability tokens.
-314 units, six desktop/mobile Discord checks, lint, strict live-data build and Worker dry-run pass. Final patch [CI49213756480](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/49213756480) succeeded:314 units,123 desktop checks and one intentional skip, translations, lint and strict build.
- Live crawl18/18 passes. Data health passes22,867 source rows, zero duplicate groups, zero severe freshness/stale-live errors. Thirteen Scottish observations were re-fetched within the existing one-call/80-change budget; source timestamps are genuine.

## What runs without a chat

Supabase cron performs paced provider hydration, notification dispatch every five minutes, retention and hourly Discord challenge/replay/rate-state cleanup. All14 cron entries are active. Latest completed runs inspected succeeded; the recently added official-calendar daily job has its first scheduled tick ahead. GitHub operations, Live Data Monitor, source watch and social publishing workflows are active; their latest completed acceptance runs succeeded. Private encrypted database/Auth backups and independent age monitoring retain their previously accepted recovery setup.

Bluesky publishing and deterministic graphics use scheduled code, not conversational AI tokens. Preserve the silbo-bot-state branch/ledger: never reset it to repost a roundup. X remains deliberately disabled until the public automation-manager label is complete. Buffer's configured key expires2027-12-13 and will need rotation before then.

## Remaining work, without claiming it is delivered

- Review freshness and coverage warnings when monitoring reports a regression. Current482 twelve-hour warnings and148 unresolved bracket participants are visible; external sources can change or omit records. Monitoring prevents silent drift, not all upstream errors.
- Tennis/athletics calendars cover tournament/meeting dates rather than every individual match or heat. ATP coverage remains incomplete. Cycling/Olympics can be seasonally empty.
- Discord community registrations, results, standings, trophies, scheduled channel feeds and a server-owner web dashboard remain planned. No inert settings or paid server tier has been advertised. Verify fresh server-manager permissions before implementing controls.
- X manager automation label remains an owner-login task. No duplicate post or extra public post was created during this wrap-up.
- Runtime npm audit is clean after React Router7.18.7/Sharp0.35.5 patches. Development/build tooling still reports25 advisories, including a critical transitive Windows cross-spawn issue. Avoid untrusted local build inputs and schedule a deliberate tooling update with regression checks; no blanket audit-clean claim is made.
- The legacy verify:prod helper cannot discover deployed secret names through the unauthenticated local Supabase CLI. Real deployed acceptance remains the evidence; the helper is not reported as passing.

The public site, subscriptions and bot are usable. They require periodic maintenance and response to failed monitoring; this handoff is not a promise of unattended permanent operation or complete sports coverage.

## Independent server acceptance

The owner installed the public app into The Fruit Bowl, separate from the QA guild. Silbo's global /status command appeared in the existing bot-commands channel and its actual private reply recognized the already-linked Fan identity: no additional Discord subscription needed. Only you can see this was verified. No channel configuration, guild billing or other members' settings were changed. This confirms global installation and account-link reuse across servers, beyond the earlier guild-only pilot.

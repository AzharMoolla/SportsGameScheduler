# Programme social automation

## X feed crop correction

Owner confirmed X also crops two landscape cards into narrow side-by-side tiles. Scheduled daily X now uses the same single1080x1350 portrait as Bluesky, retaining all seven selected fixtures and their complete alt text. Workflow sourceeda5790 is pushed main/branch; no site deployment is required.32 focused renderer/caption/delivery tests passed, and the fresh local dry-run produced a visually checked complete one-page seven-fixture image. Hosted X dry-run49215327591 verifies the actual scheduled path without publishing again. Today's already-published two-image post is unchanged; the durable delivery ledger is preserved.

## Final X activation — 13 December 2026 Toronto / 14 December UTC

The owner completed managing-account authentication. X settings confirmed Managing account connected, and the public @SilboSports profile/post display Automated by @KingKvmquat. SILBO_X_AUTOMATION_READY=true now enables X alongside Bluesky in the existing daily13:23UTC schedule (08:23 Toronto winter/09:23 summer).

Live X-only run49215024991 succeeded with existing dedicated Buffer credentials, passing account identity and data/crawl health before rendering/delivery. Durable state confirms public:roundup:daily:2026-12-13, Buffer6b1f759ebee0e9daae216920, deliveryStatus sent. Public post: https://x.com/SilboSports/status/2132337449489584175 . Browser acceptance verified the automation label, spaced caption with two sport emojis, clickable site CTA, and both complete Programme images with individual alt text. No ledger reset, new credential, paid API purchase or Bluesky repost. Existing cross-process reservation/reconciliation and quota guards remain in force. This supersedes earlier X-gated statements below and in the operational handoff.

Owner delivered the Design Workshop kit and requested continued implementation of automated marketing. Kit commit61870bf was cherry-picked as e450f76, preserving design ownership. No site UI changes. The renderer is now a small adapter for the supplied Programme kit. It retains all selected fixtures, paginates landscape lists at four rows, passes up to four complete images in one post, and creates alt text from each actual page. Tournament shells/date-only starts remain explicit; cancellations do not display obsolete kickoff times. Attribution-required portraits remain unused until a complete credit treatment exists. No invented crests or unlicensed media fallback.

## Durable delivery

The dedicated `silbo-bot-state` GitHub branch is the authoritative delivery ledger, with `.silbo-state/x.json` and `bluesky.json`. It was explicitly initialized once with empty schemaVersion1 files. Do not merge this branch into main, delete it or silently reinitialize it. It contains only fingerprints, nonces, public post IDs, statuses and timestamps; no credentials, fan data or database backup material. Writes use an ephemeral workflow token with contents:write only in the publishing job; no extra persistent credential or paid service. Contents API writes require the prior file SHA and an acknowledged commit. Missing/corrupt state stops delivery.

Flow: verify exact account → check data/crawl health → render/validate every page → reserve fingerprint with an atomic state commit → upload every image → create one post → record its Buffer ID → verify public receipt → record sent status. Draft and public namespaces are separate; now/schedule share the public namespace. Confirmed records survive cache loss. An ambiguous reservation without a post ID blocks new public delivery for review. Known pending IDs are read and reconciled before any new write. Network errors never cause blind repeated public creates. Records retain180 days; hourly/daily/spacing/monthly gates also run against durable state. Maximum12 Buffer requests and24 state requests per client. Existing public source/data costs and API caps are unchanged.

## Operation

`.github/workflows/silbo-buffer-drafts.yml` retains its filename but is named Silbo social publishing. Daily13:23 UTC (08:23 Toronto winter /09:23 summer). Manual runs support dry-run, draft and now, with both/x/bluesky destination selection. Scheduled posting requires repository variable SILBO_BUFFER_PUBLISH_ENABLED=true; otherwise only explicitly enabled draft automation runs. Live posts use shareNow with fresh data, avoiding stale posts waiting in Buffer's default queue. Any health, rendering, identity, state or public receipt failure stops that destination. Other destination jobs are independent.

X additionally requires SILBO_X_AUTOMATION_READY=true, set only after its required public automation label/managing-account connection is verified. Owner authorized @KingKvmquat as managing handle. Until then schedules include only Bluesky; X drafts still work. Source: https://help.x.com/en/using-x/automated-account-labels . Account linking may need owner authentication.

Local 304 unit tests and 176 kit layouts pass, including cross-process deduplication, unresolved reservations, missing state, multiple images, sent receipts, pagination, unknown dates and byte budgets. Hosted draft acceptance 49201485607 passed for both destinations with two Programme images per draft. CI 49201485850 passed.

## Live acceptance

SILBO_BUFFER_PUBLISH_ENABLED=true. Bluesky live run 49202446746 passed on b4e23e6: Buffer ID 6b1f5c784e5641fbccfdde9e, status sent, two images with per-page alt text and seven actual fixtures. Public post: https://bsky.app/profile/silbosports.bsky.social/post/3n4lx6gvnci2n . Owner-facing page verified. Fresh-run replay 49202852793 passed without a restored publishing cache: same ID and URL, reconciled=true, no duplicate public create. Durable public key public:roundup:daily:2026-12-13 is confirmed.

Publishing no longer restores or saves Actions cache; durable state owns delivery and quota gates. The read-only health step explicitly uses dry-run mode, preserving its public-write guard. Postiz refuses a multi-page write it cannot deliver completely. No runtime AI calls, paid image generator, or chat quota dependency: scheduled Node code selects fixtures, renders the supplied kit and delivers through Buffer. Third-party quotas, key expiry and service failures still apply; failures stop delivery for review.

X remains gated by SILBO_X_AUTOMATION_READY until the public automation label is verified. Silbo authentication succeeded; the manager-link flow now requires authentication for owner-approved @KingKvmquat. No public X post has been made.

Both social profiles now use the owner-delivered Silbo-Profile-1024.png avatar and an accurate bio disclosing automated roundups and optional Fan reminders; X also has the website field set. Saved profiles were visually verified. Final local validation: 304 tests, lint and TypeScript pass.

## Feed readability follow-up

Owner observed the Bluesky two-image landscape grid cropping names and logo. Daily Bluesky workflow now renders one 1080x1350 portrait page (daily selection is bounded at seven fixtures), retaining all selected games and per-image alt text. Reuses the supplied portrait kit without modifying design geometry. X retains landscape pagination. Bluesky controls final client layout; single images avoid this particular two-column crop. Existing published media is unchanged; do not reset its delivery key or create a duplicate roundup to replace it.

X/Bluesky roundup captions now use sentence-case headings, at most two complete featured fixture blocks, one sport emoji per fixture, explicit local dates/ET or Time TBD, blank lines between blocks, and a clear local-time CTA followed by the clickable tracked link. Complete blocks are removed when necessary to respect platform budgets; links/times are never partially truncated. Fan reminder mention is optional on Sundays and longer-period roundups, only when space permits. No runtime AI, new dependency, private-data flow, tracker or paid service. Scoped pre-launch review: factual timing/plan copy, existing licensed kit and alt text preserved; delivery guardrails untouched. Regression checks include complete blocks, length limits, date-only handling and all seven fixtures on a single portrait.

Validation: 306 unit tests, lint and TypeScript pass. Hosted dry-run 49205095123 on main 28e3fc3 passed data health and generated the single portrait from current public fixtures. No new public post or ledger reset was needed. Future scheduled posts use this format; the first published post retains its original media.

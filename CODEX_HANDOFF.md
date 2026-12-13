# Silbo — current engineering handoff

Latest Dec 13 UI/recovery checkpoint: shared branded checkboxes and reduced-motion-aware panels are live; homepage explanations are compact with keyboard-accessible FAQ accordions. Fixed open-tab module failures with bounded previous-build asset retention, safe missing-asset responses and a branded route recovery screen. Deployed app 207cdb5, Worker 983c5b4f-de36-4c62-a10a-2e69e4431265; latest test/document commit 8ac5b88 passed CI 49078196683 (229 unit, 91 desktop browser checks, one skip, lint/TypeScript/strict build). Live recovery and accordion checks passed. Data/recovery/payment gates remain open; checkout stays disabled. See the live acceptance release notes for evidence.

Updated 13 December 2026. Branch: `codex/commercial-readiness`.

Newest checkpoint: [live release and alert acceptance](docs/releases/2026-12-13-live-acceptance.md). Owner-approved frontend/Worker deployed and six-hour monitoring is active; main CI passed. The 193 uncertain-time errors are corrected in production. All eight email kinds reached Gmail; email buttons, opt-out and calendar UID/cancellation passed. One push was provider-accepted; visible receipt is unconfirmed. Temporary owner-only QA access must be revoked and QA state cleaned before finishing. Community concurrency protection is prepared/tested and its timestamp trigger is applied; deploy its frontend and verify fresh account reads. API-Sports observation freshness is fixed; redeploy the final cache-regression guards. Remaining audit errors: 29 stale API-Sports live flags and 494 duplicate candidates. Do not invent finals or merge placeholder games by title.

The earlier groundwork and unresolved recovery/payment gates remain in [docs/releases/2026-12-12-readiness.md](docs/releases/2026-12-12-readiness.md). New live evidence above supersedes its deployment/notification statuses.

## Meaningful unresolved work

1. Reconcile existing duplicate event identities without breaking follows, external IDs, calendar UIDs or queued notifications. Five reviewed league aliases are implemented in browser/server code and a rollback-tested migration; same-name domestic/esports leagues must remain distinct. The league fix is not a duplicate-event merge.
2. Apply the staged migrations and deploy provider-hydrate, provider-hydrate-apisports, calendar-feed, notifications and the Worker/frontend together, after recovery preparation. Both migrations were independently exercised inside rolled-back transactions; no production fix is claimed deployed. Verify both together before release.
3. Configure private off-site recovery and test restoration including Auth identities. The encrypted nine-table export is only application-state recovery preparation, not a database backup service or a completed restore drill.
4. Confirm physical push receipt and actual inbox appearance of the new broadcast-style alert templates. Browser/mobile/blocked-image checks do not establish Gmail/Outlook/Apple Mail delivery.
5. Resolve tax posture, publish refund terms and fill the portal's privacy/terms URLs. Live Stripe charges/payouts, prices, webhook and cancellation portal were independently verified read-only on 12 December. Checkout remains off while service gates remain unresolved; the owner has already expressed intent to enable subscriptions after verification.
6. Owner deferred creation of Silbo X/Postiz accounts. The deterministic bot, hardened draft client, graphical previews and six-hour operations workflow are prepared. No public posts, new paid services, live charges or scheduled AI loops were activated. The GitHub runtime is gated by SILBO_OPERATIONS_ENABLED and defaults to dry-run.
7. Tennis has no upcoming match rows. Official tournament dates alone do not justify fabricated matches or precise session starts. Keep coverage availability truthful and establish a verified source before promoting tennis reminders.

The two inherited untracked notification scratch scripts were preserved and were not executed. Keep credentials out of chat, logs and commits. Four utility-guide drafts are prepared in marketing/evergreen-guides; they are not published.

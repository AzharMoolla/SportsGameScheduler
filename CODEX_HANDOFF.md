# Silbo — current engineering handoff

Updated 13 December 2026. Branch: `codex/commercial-readiness`.

Newest checkpoint: [schedule accuracy and data health](docs/releases/2026-12-13-schedule-data-health.md). Schedule filtering/date-only rendering, aligned actions and region suggestions are fixed locally. A new deterministic public audit fails on 193 uncertain times stored as exact, 29 stale live flags and 494 duplicate candidates; 1,376 twelve-hour freshness warnings. No production changes or new email tests yet. The operations workflow is still gated off. Preserve the owner's unavailable saved reference and never fabricate a Stripe subscription to grant QA access.

The verified checkpoint, exact evidence, staged changes and release sequence are in [docs/releases/2026-12-12-readiness.md](docs/releases/2026-12-12-readiness.md). This supersedes the Antigravity completion claims. Groundwork is prepared; production activation has not happened.

## Meaningful unresolved work

1. Reconcile existing duplicate event identities without breaking follows, external IDs, calendar UIDs or queued notifications. Five reviewed league aliases are implemented in browser/server code and a rollback-tested migration; same-name domestic/esports leagues must remain distinct. The league fix is not a duplicate-event merge.
2. Apply the staged migrations and deploy provider-hydrate, provider-hydrate-apisports, calendar-feed, notifications and the Worker/frontend together, after recovery preparation. Both migrations were independently exercised inside rolled-back transactions; no production fix is claimed deployed. Verify both together before release.
3. Configure private off-site recovery and test restoration including Auth identities. The encrypted nine-table export is only application-state recovery preparation, not a database backup service or a completed restore drill.
4. Confirm physical push receipt and actual inbox appearance of the new broadcast-style alert templates. Browser/mobile/blocked-image checks do not establish Gmail/Outlook/Apple Mail delivery.
5. Resolve tax posture, publish refund terms and fill the portal's privacy/terms URLs. Live Stripe charges/payouts, prices, webhook and cancellation portal were independently verified read-only on 12 December. Checkout remains off while service gates remain unresolved; the owner has already expressed intent to enable subscriptions after verification.
6. Owner deferred creation of Silbo X/Postiz accounts. The deterministic bot, hardened draft client, graphical previews and six-hour operations workflow are prepared. No public posts, new paid services, live charges or scheduled AI loops were activated. The GitHub runtime is gated by SILBO_OPERATIONS_ENABLED and defaults to dry-run.
7. Tennis has no upcoming match rows. Official tournament dates alone do not justify fabricated matches or precise session starts. Keep coverage availability truthful and establish a verified source before promoting tennis reminders.

The two inherited untracked notification scratch scripts were preserved and were not executed. Keep credentials out of chat, logs and commits. Four utility-guide drafts are prepared in marketing/evergreen-guides; they are not published.

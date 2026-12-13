# Event identity and subscription readiness — 13 December 2026

The owner authorized continued production repairs and launch verification. Checkout remains disabled.

## Reviewed upcoming fixtures

The current review covers 24 exact-start, confirmed matchups: 13 NFL, six NBA and five NHL. Each pair has one TheSportsDB row and one API-Sports row. Independent ordered home/away competitor names, provider team IDs, provider event IDs and the reviewed provider league keys agree. The older TheSportsDB UUID is retained. No pair had an explicit account event follow, event alert preference or queued delivery; no calendar subscription was active. These are preconditions, not an assumption about all historical candidates.

`reviewed_event_identity` is applied. It adds a nullable canonical-event reference and a private review ledger containing source evidence and original alias/link/source snapshots. The reviewed repair refuses changed revisions, mismatched teams/leagues/status/start, user-reference conflicts and active feeds. It does not delete provider rows or invent cancellation/final statuses. Alias chains/private targets are rejected. Old client follows are normalized under a row lock. Client roles cannot execute the repair or read its audit table.

The rolled-back production rehearsal successfully reconciled all 24 pairs, redirected external source identities, retained API-Sports team-follow matching, and materialized exactly one reminder after two passes. Deliberately mismatched pairs and an existing follow were rejected. Rollback was checked independently: no alias column, test grant or queued test delivery remained before the migration was applied.

Readers and listings now exclude retired aliases; browser-only saves normalize to the retained ID, old event URLs redirect, and provider ingestion uses the retained identity. Calendar readers resolve old filters. A pre-existing feed can receive a withdrawal under the old UID/advanced sequence, explicitly labelled a removed duplicate rather than a cancelled game; a feed created after the repair does not receive unnecessary tombstones. A missing identity refresh produces a retryable error instead of an unhandled rejection.

TheSportsDB hydration now preserves confirmed finals and complete scores from another provider when its own snapshot still reports scheduled/live or omits scores. Complete later final scores can still correct results. Function versions: provider-hydrate 21, provider-hydrate-apisports 17, calendar-feed 15. Their original live bundles are saved under ignored local rollback storage.

Local checks at this checkpoint: 234 unit tests plus the new five-case health suite; six Deno ingestion tests; Deno checks for all three changed functions; lint, TypeScript, strict-inventory production build and Worker dry-run. Desktop/mobile regression checks cover legacy local saves, old event pages and actual unfollowing. Production frontend deployment, the 24 data writes and post-release acceptance are the next coordinated steps.

## Billing and recovery

Read-only live Stripe review confirms the restored-project webhook is enabled and the deleted-project webhook is disabled. The cancellation portal is active with end-of-period cancellation and payment/invoice management, but its privacy/terms URLs are empty. Stripe lists no tax registrations. No payment, tax calculation, registration or financial configuration was created.

The owner resides in Ontario and does not expect to exceed a revenue threshold, but does not know their current registration status. This is not verified small-supplier status. CRA's general $30,000 tests concern relevant worldwide taxable revenue before expenses in one calendar quarter or four consecutive quarters; a sole proprietor includes their other businesses and associated persons as applicable. Existing voluntary registration also matters. [CRA registration guidance](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/when-register-charge.html).

Complete independent recovery including Auth, an isolated restore, visible push receipt and final paid lifecycle verification remain open. The existing encrypted nine-table export expressly excludes Auth/schema/storage. No paid backup plan or new off-site destination has been activated.

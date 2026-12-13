# Event identity and subscription readiness — 13 December 2026

The owner authorized continued production repairs and launch verification. Checkout remains disabled.

## Reviewed upcoming fixtures

The current review covers 24 exact-start, confirmed matchups: 13 NFL, six NBA and five NHL. Each pair has one TheSportsDB row and one API-Sports row. Independent ordered home/away competitor names, provider team IDs, provider event IDs and the reviewed provider league keys agree. The older TheSportsDB UUID is retained. No pair had an explicit account event follow, event alert preference or queued delivery; no calendar subscription was active. These are preconditions, not an assumption about all historical candidates.

`reviewed_event_identity` is applied. It adds a nullable canonical-event reference and a private review ledger containing source evidence and original alias/link/source snapshots. The reviewed repair refuses changed revisions, mismatched teams/leagues/status/start, user-reference conflicts and active feeds. It does not delete provider rows or invent cancellation/final statuses. Alias chains/private targets are rejected. Old client follows are normalized under a row lock. Client roles cannot execute the repair or read its audit table.

The rolled-back production rehearsal successfully reconciled all 24 pairs, redirected external source identities, retained API-Sports team-follow matching, and materialized exactly one reminder after two passes. Deliberately mismatched pairs and an existing follow were rejected. Rollback was checked independently: no alias column, test grant or queued test delivery remained before the migration was applied.

Readers and listings now exclude retired aliases; browser-only saves normalize to the retained ID, old event URLs redirect, and provider ingestion uses the retained identity. Calendar readers resolve old filters. A pre-existing feed can receive a withdrawal under the old UID/advanced sequence, explicitly labelled a removed duplicate rather than a cancelled game; a feed created after the repair does not receive unnecessary tombstones. A missing identity refresh produces a retryable error instead of an unhandled rejection.

TheSportsDB hydration now preserves confirmed finals and complete scores from another provider when its own snapshot still reports scheduled/live or omits scores. Complete later final scores can still correct results. Function versions: provider-hydrate 21, provider-hydrate-apisports 17, calendar-feed 15. Their original live bundles are saved under ignored local rollback storage.

Production app e0fd7ee was deployed, all 24 data repairs committed, and SEO assets regenerated. Current Worker at that checkpoint: cf3a228e-50cd-49a1-af10-84eec1c6e007. Live acceptance showed one football card, one normalized saved game, and HTTP 308 from the old event URL to the retained identity. A cache-only provider replay completed with zero created/updated events, so it did not resurrect duplicate records or pretend to fetch fresh data. Security advisor results remained unchanged (five existing findings); health advisors returned no findings.

A temporary five-minute owner-only calendar grant, with zero notification consent, tested the live calendar function. A synthetic pre-repair feed received the original alias UID withdrawal plus one active retained game and one alarm; a post-repair feed received only the retained game and its alarm. The feed was deactivated and the grant revoked; the URL now returns 404. Active test grants, feeds and queued deliveries are zero. This verifies server output, not a calendar vendor's polling.

The latest audit scanned 23,065 public source rows including 24 reviewed aliases: zero upcoming duplicate groups, 470 historical duplicate candidates, 29 stale-live errors and 866 twelve-hour freshness warnings. Overall health deliberately remains FAIL. Abandoned live reports are now labelled “Status unconfirmed” in event details instead of presented as current live status; stored provider status is preserved for review.

Checks: 236 unit tests, six Deno ingestion tests, Deno checks for all three changed functions, lint, TypeScript and strict-inventory production build. Four focused desktop/mobile checks cover legacy local saves, old event pages, actual unfollowing and stale-status disclosure. CI 49081146902 passed on e0fd7ee (235 unit tests, 91 desktop browser checks, one skip, lint/TypeScript/strict build). The new focused browser regression file and stale-status disclosure are included in the next source checkpoint.

## Billing and recovery

Read-only live Stripe review confirms the restored-project webhook is enabled and the deleted-project webhook is disabled. The cancellation portal is active with end-of-period cancellation and payment/invoice management, but its privacy/terms URLs are empty. Stripe lists no tax registrations. No payment, tax calculation, registration or financial configuration was created.

The owner resides in Ontario and does not expect to exceed a revenue threshold, but does not know their current registration status. This is not verified small-supplier status. CRA's general $30,000 tests concern relevant worldwide taxable revenue before expenses in one calendar quarter or four consecutive quarters; a sole proprietor includes their other businesses and associated persons as applicable. Existing voluntary registration also matters. [CRA registration guidance](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/when-register-charge.html).

Complete independent recovery including Auth, an isolated restore, visible push receipt and final paid lifecycle verification remain open. The existing encrypted nine-table export expressly excludes Auth/schema/storage. The owner explicitly approved private encrypted R2 nightly backups with seven daily/four weekly copies. The private silbo-recovery bucket and private AzharMoolla/silbo-recovery repository are created; public bucket access is disabled. Full export/restore and scheduling acceptance are in progress. No Supabase paid plan was purchased.

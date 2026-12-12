# Silbo commercial-readiness groundwork — 12 December 2026

This is a verified engineering checkpoint, not a commercial launch. Changes are local on `codex/commercial-readiness` in `C:/Users/azhar/OneDrive/Desktop/World Cup Scheduler`. Existing uncommitted Antigravity work was preserved and reviewed. The two untracked notification scratch scripts were not removed or executed.

The repository playbook and UI standards match the owner's Desktop copies by SHA-256. They guide this work; they do not replace the owner's scope. On 12 December the owner reconnected the live Stripe account, then deferred creation of X and Postiz accounts and asked for the remaining groundwork.

## Validation

- Lint, TypeScript and 214 Vitest unit tests pass.
- 91 desktop/mobile Playwright checks pass: 83 existing smoke, pricing, email and navigation checks plus eight loaded-fixture contrast checks. Five desktop-only/platform checks are intentionally skipped on other projects.
- Deno checks pass for the notification, calendar and both modified provider modules.
- Strict live-data verification and the normal production build pass. Seasonal zero-fixture warnings remain visible. The generated route count varies with live fixtures (712 at the initial build); alias URLs are now excluded from the sitemap and redirect at the Worker.
- Wrangler deploy dry-run passes; no Worker was deployed.
- Announcement/roundup rendering and all five operations health checks pass against live public data without sending posts or email.
- Canonical-league and midnight/retention migrations each pass independent rolled-back schema rehearsals. Rollback was independently confirmed. They have not been applied durably or rehearsed together as a release.

Event structured data now uses date-only values for TBD events and omits fabricated free-ticket offers. A free schedule page is not evidence that stadium admission is free. [Google event guidance](https://developers.google.com/search/docs/appearance/structured-data/event) supports date-only unknown starts and reserves event offers for actual admission/tickets.

## Verified production state

- Supabase `bgbkqxdsjnbsizwkslsr` is ACTIVE_HEALTHY in Canada Central. Twelve existing cron jobs are active, including four-hour schedule hydration and five-minute notification dispatch. No refresh schedule was enabled by this work.
- Public billing GET succeeds with `checkoutEnabled: false`. Notification capabilities report email and push enabled. Provider freshness was 20:05 UTC at the recorded check. These are capability checks, not inbox or device-delivery acceptance.
- Stripe live account `acct_1TF84XLPbJwd7wY2` has charging and payouts enabled, with no outstanding account requirements. Exact active USD prices are $5/month and $25/year on the same Fan product. The enabled webhook points at the restored project and subscribes to checkout, subscription, invoice, refund, dispute and fraud-warning events. The deleted-project webhook is disabled.
- The active default portal supports invoice history, payment-method changes and period-end cancellation. Its privacy/terms links are unset; stage the correct production links during release. No charges, customers, subscriptions or Stripe settings were created or changed here.
- 209 future motorsport records still have unconfirmed midnight UTC times in production. The change log had 34,914 rows, including 14,638 older than 30 days. Tennis has no upcoming match fixtures. Official tournament dates are available, but that does not establish individual match times: [Tennis Australia, 3 December 2026](https://ausopen.com/articles/news/australian-summer-tennis-calendar-locked-2027).
- Five reviewed cross-provider league pairs are genuine aliases (NFL, MLB, NBA, NHL, F1). Other repeated names include different countries and different esports games; do not merge them by name. A separate exact-title/time audit found 12 basketball, 12 NFL, 11 hockey and 11 golf duplicate groups. The league migration intentionally does not delete or merge these event identities.

## Implemented groundwork

### Honest times, leagues and readable UI

TheSportsDB ingestion now preserves time precision. Midnight normalization protects confirmed UTC midnight events with explicit precision and local-time evidence. Calendar feeds preserve date-only entries without false alarms. Alert emails and push render date-only events without shifting to the previous local evening; their countdown and timed calendar CTA are suppressed. Static SEO fixture summaries also respect TBD.

Reviewed aliases share an identity module across browser and server. Old local follows and saved feed filters resolve to both provider IDs during transition. League detail/personal schedule reads union those IDs; visible pills and search results deduplicate the reviewed pairs. Country-distinct same-name leagues are qualified in the sport catalogue and search results. API-Sports reconciles against canonical IDs.

The canonical-league migration preserves provider rows, normalizes references/follows/preferences, hides retired aliases and prevents hydrators reopening them. It aborts on identity changes or colliding user preferences rather than merging independent consents. It was exercised on the real schema inside `BEGIN … ROLLBACK`, including post-migration assertions. A follow-up query confirmed rollback and checkout still disabled. Deployment has NOT occurred.

The inherited retention/midnight migration is staged. Its backfill is narrowed to simultaneous, differently named motorsport sessions without explicit exact precision. It does not blanket-relabel every sport's UTC-midnight games. The cleanup function batches old change-log rows. Neither purge nor backfill has been committed to production.

All web fonts are local WOFF2. Opaque semantic muted-text colors replace unreadable low-opacity metadata across shared components. Contrast is re-enabled in the existing accessibility smoke test, and loaded soccer/motorsport content is separately checked in both themes. Some artwork backgrounds yield incomplete axe results; passing automated checks is not a claim of full WCAG compliance.

### Broadcast-style email notifications

All eight match-alert previews use the approved broadcast direction: charcoal canvas, signal bars, green brand header, colored status labels, a split date/competition ticket, broadcaster rows and usable CTAs. Tables and inline styles carry the layout; no remote font or whole-email image is required. The optional brand image has alt text. Plain-text messages and alert-management links remain.

Desktop 680px and phone 360px previews were visually inspected, including stacked ticket cells and buttons. Browser tests cover narrow layouts, dark mode and blocked images. Actual Gmail, Apple Mail and Outlook inbox rendering of the new layout remains unverified; Outlook may lose rounded corners while retaining content. No new message was sent.

Preview gallery: `docs/previews/emails/index.html`. Local screenshots: `.cache/audit/email-broadcast-680.png` and `email-broadcast-360.png`.

### Deterministic maintenance and marketing

`npm run operations:run` performs website, sitemap, billing, notification-capability and provider-freshness checks, runs bounded announcement generation, creates a daily roundup, and refreshes the weekly report. Monday/first-of-month runs also prepare weekly/monthly roundups. It uses no LLM and defaults to dry-run. Latest machine-readable status is `.cache/operations/latest.json`; a failure returns a nonzero process status. A process lock prevents overlapping local runs.

The bot now fails on database errors. This uncovered and corrected the nonexistent `spotlight_events.provider_confidence` query; the real column is `source_confidence`. It no longer invents fresh announcements when the change log is empty. Explicitly confirmed midnight games are retained as real times. Daily output says “next 24 hours” because the source window is rolling, and graphics no longer imply that automatic sync is free or already active.

The persistent ledger is atomically saved per successful submission, rejects damaged state, deduplicates roundups and bounds retries. Pending/exhausted retries cannot be reintroduced by the lookback scan. Roundups use the same rate checks and actual target platforms as announcements. Ambiguous create failures are quarantined for review rather than blindly posted again. An unresolved process lock after a crash must be inspected before removing it. Postiz has no cross-system exactly-once guarantee: reconciliation remains necessary after a crash between remote success and local persistence.

The Postiz request includes required X reply settings, Instagram post type and valid empty tags instead of invented tag strings. [Postiz request reference](https://docs.postiz.com/public-api/posts/create), [X settings](https://docs.postiz.com/public-api/providers/x). Request-contract tests use a mock server; actual drafts await the owner's account.

The GitHub workflow `.github/workflows/silbo-operations.yml` is ready for a manual run or six-hour schedule. The scheduled job is gated by `SILBO_OPERATIONS_ENABLED=true` and is NOT active. It has a ten-minute timeout, concurrency control, persistent local-state cache and 14-day report/image artifacts. It intentionally runs dry-run only. Configure GitHub failure notifications and check the repository's Actions allowance before enabling it. Estimated local API budgets do not enforce the third party's actual invoice; configure provider-side limits before X posting.

Four reviewed utility-guide drafts are in `marketing/evergreen-guides/`: calendar download versus subscription, race-weekend time zones, fight-card start versus walkout, and community calendar/poster sharing. They are not published and contain no invented fixtures, testimonials or promises of instant calendar refresh. Existing evergreen sport pages and entity SEO remain the primary search surface; do not build a generic article farm.

### Recovery preparation

`npm run backup:fan-state` creates authenticated AES-256-GCM application-state archives with verification manifests. It validates project origin and passphrase before reading private tables and has encryption/tamper/pagination tests. This is NOT a complete database recovery system: Auth identities, schema and object storage are outside its scope, paginated reads are not a transactionally consistent database dump, no remote destination is configured, and no restore drill has been performed. It must not be used as evidence that the paid-data backup gate is closed.

## Release sequence and unresolved gates

1. Reconcile existing duplicate event identities, including external IDs, explicit follows, calendar UIDs and queued notifications. Do not hard-delete provider events or use only fuzzy titles. The staged league migration alone does not solve duplicate reminders.
2. Rehearse both migrations together, capture a real recovery point, deploy schema/functions/frontend as one coordinated release, then rerun live fixture/feed/notification checks. Required functions include provider-hydrate, provider-hydrate-apisports, calendar-feed and notifications. Recheck `private` privileges, RLS and public advisor warnings after deployment.
3. Establish a private off-site recovery destination, server-side backup credentials, retention and an isolated restore drill including Auth identities. Confirm physical push receipt and a real inbox rendering of the new email. Existing October sandbox acceptance is historical evidence, not a new December end-to-end payment test.
4. Resolve tax registration/collection posture and publish the staged refund terms, then add portal privacy/terms links. Stripe prices currently have unspecified tax behavior; automatic tax is not certified. Do not invent a registration or promise that toggling automatic tax satisfies obligations. [Stripe recurring tax setup](https://docs.stripe.com/billing/taxes/collect-taxes).
5. After the service gates pass, perform final billing-readiness and authenticated lifecycle verification before enabling checkout. The owner has expressed intent to enable live subscriptions; there is no reason to ask that intent again, but unresolved operational checks must not be silently treated as passed.
6. The owner will create the Silbo X and Postiz accounts and return with destination details. Store credentials only in the selected runtime's secrets. Review actual drafts before public posting. No DubDubDone channels were altered.

Live account advisor warnings also include intentional SECURITY DEFINER entry points (`get_shared_league`, `my_fan_access`), pg_net in public, and disabled leaked-password protection. Review their actual authorization boundaries; do not remove working public share/authenticated entitlement functions merely to silence a linter. Full compliance and source-rights review are not certified by this checkpoint.

# Billing and notification implementation — 22 October 2026

**23 October update:** actual sandbox lifecycle acceptance and cleanup now pass; shared billing handlers are deployed and live readiness passes. Public checkout remains off for the remaining checks. The pending acceptance/key statements below describe the earlier state and are superseded by [completed acceptance](2026-10-23-billing-acceptance.md).

This replaces the earlier unimplemented CAD proposal. The approved live offer is US$5/month or US$25/year, annual first. No blanket beta access is granted.

## Stripe resources

- Account: acct_1TF84XLPbJwd7wY2, now Silbo Sports; existing legal owner retained.
- Product: prod_VUMoKvWyFmLGrl (Silbo Fan).
- Monthly: price_1UTO78LPbJwd7wY2hyWIuxBQ, USD 500 cents, monthly.
- Yearly/default: price_1UTO7TLPbJwd7wY25hJvN270, USD 2500 cents, yearly.
- Webhook: we_1UTQsgLPbJwd7wY2VUKGIMRe, correct Silbo Supabase stripe-webhook URL, 13 selected billing lifecycle events, API 2026-09-30.endive.
- The old WasFirst endpoint is disabled; old products and the earlier CAD price are archived.
- Customer support email is now support@silbosports.com, with the real site as support URL. Cloudflare routes support/privacy and auth/alerts replies to the existing verified owner inbox. A test to support/privacy was recorded as Forwarded for both recipients; sender-reply aliases are configured but not separately exercised. The stale business product description remains in the shared legal-entity editor; no shared legal identity was changed.
- A dedicated restricted runtime key and signing secret are stored server-side. An earlier unused key was created before its one-time reveal was closed; review and revoke that unused key separately. No secret values belong in this document or Git.

## Server boundary

Stripe SDK 23.0.0 with pinned API version, hosted Checkout and portal. Allowed server-owned prices/amounts/currency are validated; client amounts, customer IDs and return URLs are ignored. Auth uses the verified Supabase user. Customer mappings and checkout attempts are durable, unique and serialized. The webhook verifies the raw signature, mode and known customer/price and reconciles current Stripe state under a customer lock. Minimal event receipts deduplicate replay. Full refunds and active disputes block access; paid-through dates limit failed renewals and period-end cancellation. Deletion cancels/invalidates renewable and pending billing before deleting Auth.

The database denies forged entitlement writes, unpaid alert/feed activation and unpaid push registration. Dispatch and live feed reads recheck access. Shared private schedules cannot leak notifications to other followers. Opt-out/revocation remains available without Fan.

Checkout configuration remains false pending sandbox acceptance; no real charge was executed. Administrator-only billing-readiness v3 passes account identity, charge capability, both prices, active default portal and all reconciliation read scopes (subscriptions, invoices/invoice payments, intents, charges, disputes, customers and Checkout). Unsigned calls return 401. Do not use mocked tests as evidence of an actual successful payment.

## Notification fixes found by live testing

- Auth SMTP and production redirect URLs were missing; configured with the verified Silbo domain and branded templates.
- Follow upserts named a nonexistent three-column conflict key; fixed to match the actual four-column unique index including intent. Sync failures now surface instead of silently reporting success.
- The restored profile table lacked region_code and broadcast_region; restored so local-time/profile sync works.
- Custom league JSON events were disconnected from the reminder queue. Private normalized events now track adds/edits/removals; only the owner can receive those alerts. Collision guards prevent overwriting unrelated fixtures. A schema follow-up supplies the required catalog sport identity.
- Pending notices re-read current state: cancelled games suppress obsolete time/venue notices, reinstated games suppress old cancellations, and live/finished games do not get pregame alerts.
- Browser permission, service-worker activation and push registration now have bounded waits, with a regression check for an unanswered permission request.
- The embedded Chromium browser uses Google's documented staging push host. Added only that exact host; lookalikes, credentials, non-TLS and custom ports stay rejected. Google accepted both encrypted test pushes; visible OS receipt remains a separate check.
- Per-channel activation timestamps prevent newly enabled push from replaying email-era changes. A server-only dispatch check rejects changes from an earlier consent period, and client upserts cannot forge timestamps. Existing channels start at the migration cutover rather than replaying historical changes.
- A NULL provider ID accidentally entered the custom-only capture trigger because SQL inequality yields NULL. An explicit distinctness guard prevents duplicate matchup/new-event capture for those fixtures.

## Validation and current deployment

166 unit tests and all 26 focused desktop/mobile browser checks pass; lint and TypeScript pass. Deno checks pass for billing, signed webhook, rates, calendar, deletion, notification worker and readiness probe. Rollback-only database checks pass for billing/ownership, the notification queue, private custom leagues and channel consent/dispatch. Runtime npm audit reports zero vulnerabilities; existing development-tool advisories are separate.

Published frontend: Cloudflare version a1c488fc-de8f-40cc-91bb-d04cc96d6d17, including bounded push waits and country-aware currencies. Notification worker v12 includes current-state guards, custom league URLs/venues, provider compatibility and dispatch consent checks. Its post-deployment queue run returned HTTP 200, no failures and no remaining QA work. Normal production data checks pass; empty seasonal/limited sources remain disclosed warnings.

Real tests: owner sign-in completes on silbosports.com; eight email kinds reached the authorized Gmail inbox; Google Calendar imported the private QA event. A live feed preserved UID, advanced SEQUENCE and represented cancellation without an alarm. Google accepted two encrypted pushes after browser registration. Physical push receipt and real Stripe lifecycle acceptance remain separate open checks.

QA cleanup verified: alerts opted out through the app, no pending QA deliveries, device subscription removed, Google QA calendar unsubscribed, feed removed (404), private league/events/follow and temporary grant removed. Owner Fan access is false. Temporary bearer URL/ICS files were removed. The real account and existing calendar remain intact.

Security advisor review: no-policy RLS tables are intentionally server-only; get_shared_league is the explicit share resolver, and my_fan_access returns only the caller's entitlement. Existing pg_net schema and leaked-password-protection advisories remain follow-ups. Full recovery/account lifecycle, owner support/refund handling and applicable tax decisions still gate paid release; support contact routing itself is now verified.

Existing isolated sandbox: acct_1TF84oLHV2S9Q1gZ, WasFirst sandbox under Silbo Sports. A restricted test key is prepared but not created pending action-time owner confirmation; it cannot change live payments. Do not replace live STRIPE_* secrets with test credentials.

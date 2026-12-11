# Billing acceptance — 23 October 2026

This supersedes the pending Stripe acceptance statements in the 22 October notes. No real charge, ad spend or marketing tracker was introduced. Public checkout remains disabled pending the remaining release checks.

## Actual sandbox results

The owner approved a restricted key in the existing WasFirst sandbox under Silbo Sports, acct_1TF84oLHV2S9Q1gZ. STRIPE_QA_SECRET_KEY and its separate signing secret are held only in Supabase server secrets. Live STRIPE_* credentials were not replaced. The administrator-only driver pins the account, test-key prefix, false livemode and disposable QA identities. Its state table is service-role-only and the run is time-bounded.

Production and test wiring use the same Checkout, webhook and reconciliation factories. Actual hosted Checkout accepted Stripe's fictional test card for USD25/year. Real signed provider deliveries reconciled the subscription before the driver manually refreshed it. Test subscriptions did not grant live Fan access. The hosted portal showed the annual price, paid invoice and period-end cancellation.

| Scenario | Verified result |
| --- | --- |
| Repeated Checkout | Same session reused; switching interval expires the old session. |
| Forged amount/price | Server-owned USD price wins. |
| Existing subscriber | Routed to the billing portal, without a second subscription. |
| Monthly and annual test clocks | Successful renewals advance paid-through dates. |
| Failed renewal | past_due; paid-through date does not advance beyond the unpaid period. |
| Payment recovery | Paying the invoice with a working test method restores the paid period. |
| Period-end cancellation | Current paid time preserved; subscription becomes canceled at the boundary. |
| Full refund | Refunded entitlement becomes blocked. |
| Real event replays | Duplicates ignored; bad signatures and wrong-mode events rejected. Current state is re-read rather than trusting event order. |
| Cancellation before Auth deletion | An additional pending Checkout was expired, recurring billing cancelled, and disposable Auth users deleted with cascading mappings. |

Concurrent lock conflicts produced retryable 503s and recovered on automatic Stripe retry. Final verification found zero incomplete test event receipts. The deletion check exercises the production cancellation service and actual Auth cleanup, not a real customer's live payment or the entire browser deletion journey. Test-clock expiry is evaluated against the simulated clock; the database's normal entitlement clock is not changed.

## Cleanup and live deployment

- Zero QA Auth users and zero test subscription rows remain; owner Fan access is false.
- Test clocks deleted; QA prices/product archived. Stripe refuses deactivation of its default portal configuration, so that sandbox-only default remains active.
- Sandbox webhook we_1UTWw4LHV2S9Q1gZFmUuhqaW is disabled. The run is complete and rejects further mutations. Minimal historical receipts/results remain as evidence.
- Deployed billing v8, stripe-webhook v8, delete-account v10 and billing-readiness v6.
- Live read-only readiness passes account identity, charging capability, exact USD prices, active default portal and all reconciliation read scopes.
- Post-deployment: billing GET 200 with checkoutEnabled false; anonymous billing POST/readiness/deletion/QA calls 401; unsigned live webhook 400.
- 172 unit tests, lint, TypeScript and Deno checks pass. The normal production build and strict live-data check pass. Earlier 26 focused desktop/mobile checks remain recorded separately.

## Refund policy prepared for review

The owner selected a full refund of the first subscription payment requested within seven days, on either interval. Later service failures and billing mistakes are reviewed individually. Terms and pricing FAQ copy are staged locally, not published yet. Support uses support@silbosports.com and the account email/invoice reference; customers must not send card details.

Operator procedure: verify the account and first-payment date; cancel renewal without a new charge; issue the approved refund through Stripe to the original payment method; confirm cancelled renewal and blocked access before replying. A refund webhook blocks access but does not itself cancel recurring billing. Free schedules/follows remain. Bank processing time and mandatory consumer rights are preserved in the draft.

## Tax and remaining release checks

The owner is unsure of registration and asked to leave collection unchanged. Automatic tax remains off; no tax registration was invented. CRA's general C$30,000 small-supplier test concerns worldwide taxable supplies across all of a sole proprietor's businesses and associates, in a single calendar quarter and across four consecutive quarters. Incorporation and this website's revenue alone do not determine it. Registration status and other applicable tax obligations are not certified here. [CRA guidance](https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/when-register-charge.html).

The owner's inbox screenshot confirms the eight real test alert kinds. Cloudflare recorded support/privacy tests as Forwarded; its notices explain Gmail deduplication of a message forwarded back to the sending account. This was not a routing bounce.

Visible supported-device push receipt is still unconfirmed: the owner answered “I wasn’t watching.” Provider acceptance and registration/opt-out pass. Google Calendar imported the QA feed and server changes pass; Google's later polling is not proven or promised to be immediate.

Before accepting payment: review/publish the staged policy, complete supported-device delivery acceptance, establish appropriate recovery for paid user data, and resolve applicable registration obligations. The existing free project has no automatic database backup service. SMS remains a proposal, not a charged benefit. Broader retention/source-rights/legal checks are not certified by payment acceptance.

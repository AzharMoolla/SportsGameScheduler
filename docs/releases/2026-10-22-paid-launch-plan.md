# Silbo Sports paid launch — 22 October 2026

**23 October update:** isolated payment acceptance is complete, disposable users/billing are cleaned up, and the test webhook is disabled. The owner selected seven-day first-purchase refunds and requested leaving tax collection unchanged while registration is uncertain. Refund wording is staged for review. Physical push receipt, recovery and applicable registration obligations remain release checks. See [current evidence](2026-10-23-billing-acceptance.md); it supersedes pending sandbox statements below.

Owner-approved offer: free core plus Silbo Fan at US$5 monthly or US$25 yearly. Yearly is selected first; it saves US$35 (58.3%) against twelve monthly payments. The same benefits apply to both billing periods. Earlier CAD price proposals and beta grandfathering proposals are superseded.

## Published offer

- Free: browse available fixtures, follow teams/events, local-time schedules, custom leagues and one-time exports.
- Fan: managed opt-in email and browser push alerts, supported schedule-change alerts, and live calendar feeds.
- Built in Canada, for fans everywhere. Base billing remains USD. A selector supports USD, CAD, EUR, GBP and AUD; local amounts are labelled estimates using dated Bank of Canada rates. Cloudflare supplies a coarse country suggestion; manual choice wins. No GPS request or additional tracking is added.
- Coverage varies. Inspect actual teams and upcoming games before subscribing. Snooker's current permitted provider returned no upcoming fixtures after a fresh 22 October import; other seasonal/limited lanes also have gaps. The release gate now reports Snooker as a disclosed coverage warning instead of pretending it is verified coverage. Active core sport checks remain strict.

## Live configuration and evidence

The existing WasFirst account was repurposed as Silbo Sports under its existing legal owner. No legal identity or bank details were changed. Public website/policy links, statement descriptor, catalog, branding and cancellation portal were configured. Old WasFirst products are archived, its old webhook is disabled, and Silbo's signed webhook is active. The obsolete CAD price is archived. Credentials are held in Supabase server secrets/SMTP only.

Billing tables, ownership policies, signed webhook reconciliation and server gates are deployed. Browser redirect parameters cannot grant access. Opt-out, feed pause and cancellation remain available after access expires. Checkout is deliberately disabled until remaining billing verification is complete; no real customer has been charged by this work.

Custom SMTP is enabled with a sending-only Resend key restricted to silbosports.com. DKIM and Forge return-path records verify; root inbound MX records were preserved. Site URL and allowed production redirects were repaired from localhost. A real sign-in link reached the authorized owner inbox and completed login on the live pricing page.

Inbound support@silbosports.com and privacy@silbosports.com now forward to the existing verified owner destination. Cloudflare recorded both route-test recipients as Forwarded. Auth/alerts reply aliases are active too. Stripe's public support contact is support@silbosports.com. No catch-all, existing alias or legal identity was changed.

Private owner-only QA fixtures verified all eight email kinds: reminder, time change, time confirmed, new event, matchup update, venue update, watch-info update and cancellation. They reached the real inbox from alerts@silbosports.com. The reminder used America/Toronto rather than the event's timezone. Temporary QA access is not a Stripe payment or evidence of paid billing.

Google Calendar imported the private live feed at the expected local time. Backend checks verified stable UID, increased SEQUENCE, changed time/venue, and cancellation without a remaining alarm. Google controls its own polling interval; immediate propagation of edits in Google's UI is not promised or proven by a browser refresh.

Browser registration/opt-out and two Google-accepted encrypted pushes pass. Visible OS receipt awaits owner confirmation. Per-channel activation/dispatch checks prevent old changes replaying after opt-in. QA cleanup is complete: no temporary grant, calendar subscription, feed, league, follow, device registration or pending delivery remains. The removed feed returns 404 and the owner account is unpaid again.

Cloudflare already allows Google, Bing, OAI-SearchBot, ChatGPT-User, Perplexity and the other reviewed crawlers, with allowed requests recorded. robots.txt, sitemap and crawlable entity text/structured data are present. Agent diagnostics report 3/5 basic items complete; optional Cloudflare Markdown conversion requires a paid plan, so no upgrade was made. These settings do not promise search placement, citations or traffic.

## Release sequence

1. Live capability/key/price/portal/read-scope checks pass. Finish isolated sandbox lifecycle tests, including failed renewal, refunds, duplicate requests and deletion. Validate customer support and applicable tax configuration; do not invent a registration or enable a tax flag without it.
2. Confirm visible supported-device push receipt. Registration/provider acceptance pass; permission requests have bounded waits.
3. Opt-out, expired-access behavior and QA cleanup pass. Keep temporary access separate from billing evidence in future tests.
4. Recheck deployed pricing, free exports, gates, sign-in return, currency overrides, and legal copy. Enable purchases only after the billing/entitlement path is proven.
5. Run a small manually approved campaign using the existing finished creatives. Keep an actual spend cap, measured signup-to-paid conversion and contribution margin. No ad spend or marketing pixels have been enabled here.

## SMS expansion proposal — not a shipped benefit

SMS is a separate opt-in channel, not automatically enabled by paying. Begin with selected supported countries and a small per-month segment allowance or explicit top-up; do not advertise unlimited texts. The annual offer provides only US$2.08/month gross before fees and operating costs, so carrier charges, number rental, registration, phone verification and multi-segment messages must fit the budget before publishing an allowance.

Use verified E.164 numbers, explicit transactional consent, STOP/HELP handling, quiet hours in the user's timezone and one pregame text per selected game by default. Keep email/push as the default for frequent changes. Reserve quota atomically, deduplicate/retry safely, respect opt-out immediately and enforce a global spend ceiling. Store numbers and provider receipts server-side with ownership controls, minimal retention and deletion handling. Confirm country-specific sender registration and consent requirements against the chosen provider before launch. Directory setup was inspected; no SMS provider, phone number, contract or paid service was provisioned during this work.

## Outstanding launch evidence

The website and feature gates can be reviewed now. A real inbox/calendar check is distinct from a completed Stripe subscription test, a physical phone push, or Google eventually polling a changed feed. Keep these evidence categories separate. Broader recovery, retention, account lifecycle and source-rights items in PRE_LAUNCH_GATE.md remain open; this is not a legal/compliance certification.

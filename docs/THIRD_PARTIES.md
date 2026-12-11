# Third parties — current update 2026-10-22

Current operational changes supersede the historical disabled/planned entries below. Supabase remains the Canada Central database/Auth/Edge host. Cloudflare serves the published frontend and coarse country suggestion; no additional tracking provider was installed. Resend now sends Supabase Auth and requested sports alerts for verified silbosports.com through a domain-limited sending key. Existing inbound Cloudflare MX records were preserved. Root mail handling did not migrate to Resend.

Cloudflare Email Routing forwards support/privacy and auth/alerts aliases to the pre-existing verified owner inbox; tests for support/privacy were recorded as Forwarded. This is inbound customer correspondence, separate from Resend's outbound transactional delivery. Existing aliases and catch-all were preserved.

Stripe's existing WasFirst live account is now Silbo Sports under the same legal owner. It receives hosted payment/customer/billing data; Supabase holds only IDs and entitlement/event state. Live keys/signing secrets are server-only. Portal, USD prices, charge capability and reconciliation read scopes verify, but checkout is disabled pending lifecycle acceptance. An isolated sandbox is available; no real card was charged. Bank of Canada supplies public rates without fan identity. Calendar consumers receive selected content through a revocable bearer URL; Google import was verified and Google controls polling. Browser push providers receive encrypted payloads and endpoint metadata only after device opt-in. Google accepted two QA pushes after the exact staging-host compatibility fix. SMS has no provider or phone-number collection yet.

## Historical restoration inventory

2026-10-07. The old Supabase database and Cloudflare hosting were deleted. New database schema/configuration and provider data are restored in Canada Central. Cloudflare is resumed with a temporary restoration Worker. The full frontend remains local for review.

| Service | Role / data boundary | Current state and next verification |
| --- | --- | --- |
| Supabase | Auth emails, account identifiers, preferences, follows, calendar feeds, alert subscriptions and application data; server secrets | New project `bgbkqxdsjnbsizwkslsr` restored in `ca-central-1`; 40 tables have RLS. Ownership/share SQL checks passed. Verify real account flows, retention and recovery before launch. Old credentials/config references need replacement together. |
| Cloudflare | App hosting, request/network metadata and logs | Zone resumed; restoration Worker and canonical redirect verified. Full app publication and log retention remain to verify. |
| TheSportsDB | Server-side sports fixtures, teams, metadata and TV channel listings | Premium key operational; bounded current/future-season, roster and TV jobs enabled 2026-10-08 at the user's request. 9,012 public events across connected sources; 1,342 TV listings. Server secrets only, no fan identity needed for ingestion. Image/mark rights require per-asset review. |
| API-Sports / PandaScore | Server-side sports/esports ingestion | API-Sports key verified on 12 active Free endpoints; near-term basketball, hockey, handball, American football and rugby import added 775 events. Four bounded batches/day enabled; current-season and MMA date restrictions remain. PandaScore operational. No fan identity sent to ingestion providers. See data/apisports-access-2026-10-08.md. |
| OpenF1 | Public racing schedule/session data | Read-only public feed verified; no fan identity required. |
| World Athletics / TFRRS / Cricsheet / Openfootball | Supplementary public/experimental ingestion sources | Some probes succeeded; prove coverage, attribution and permitted use before production inclusion. |
| Resend | Auth and requested reminder email | Operational verified Silbo domain/SMTP; eight real QA alert kinds arrived. See current update above. |
| Browser push providers | Opt-in push endpoint/key material and notification delivery | Regenerate VAPID credentials; verify opt-in, revocation and endpoint cleanup. |
| Remote image hosts | Team/league imagery; browser requests expose normal network metadata | Inventory actual hosts, caching and rights before release; they are external requests even without advertising. |
| Wikimedia Commons thumbnails | Two attributed athlete photos loaded by browsers from thumb.wikimedia.org | Explicit creator/source/CC licence records and footer credits added. Requests expose ordinary IP/network metadata. Broader coverage and local asset rights remain incomplete. |
| Broadcasters | Direct outbound viewing links | 111 destinations audited 2026-10-08: 107 reachable, four need browser/network follow-up, zero confirmed 404/410 after repairs. Country-level routing improved; no guarantee of postcode-level entitlement. No affiliate commission links intended. |
| Anthropic | Optional offline blog-drafting script | Not an app runtime feature. Review script inputs and authorization before any use; do not send private user data. |
| Stripe | Fan subscription billing | Implemented; live readiness passes; checkout remains off pending isolated payment lifecycle acceptance. |

Ads and affiliate UI/configuration were removed locally; this has not been deployed. No analytics or tracking provider was added. Re-audit network requests when the restored app is running.

2026-10-09: the frontend was published on October 9 (superseding historical restoration-only status above). Google/Apple/Microsoft sign-in is prepared but disabled. Choosing an enabled provider sends account identity through that provider and Supabase; no provider SDK/tracker runs before selection. Owner authorized a separate Google project; consent/credentials await owner completion. Auth SMTP is disabled, so Resend event credentials alone do not enable public magic links. Templates remove external font requests and use first-party brand imagery. Event delivery remains paused. See [account/message evidence](auth-and-messages-2026-10-09.md).

2026-10-14: owner-authorized Cito UFC manual batch uses factual event/bout data with provider attribution and source identities. Seven new API calls, no recurring Cito job or media imports. No user/account information sent to Cito; key excluded from snapshots and source control. Review plan/reuse terms before expanding production use. See data/cito-ufc-2026-10-14.md.

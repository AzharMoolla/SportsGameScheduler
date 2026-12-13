# Latest task — SEO / Cloudflare, 13 December 2026

SEO release `03d6c5b` is live (Worker `54efbef8-c440-4ecc-b5f4-4ae0a4b69050`), CI 49089983493 green: 249 unit/94 desktop browser/one skip plus lint/TypeScript/strict build. See [SEO acceptance](docs/releases/2026-12-13-seo.md) for details. Public sitemap is live, automatically refreshed and approximately 7,500 URLs; three evergreen guides published. Readable initial HTML, true 404/503 handling, normalized canonical routes, public-only edge caching and factual shared Event markup deployed. Explicit Cloudflare asset `drop-trailing-slash` fixes the live-acceptance redirect loop; exact old HTTP/www how-it-works URL returns canonical 200. Seventeen live crawl checks pass and run within the enabled six-hour operations job. Overall operations still correctly fail on 470 historical candidates/29 stale live/699 freshness warnings; zero upcoming duplicate groups.

Search Console is authenticated in IAB tab 7. New sitemap submission succeeded; calendar guide live test is available/indexable and indexing request queued; old soft-404 validation started. Manual actions and Security issues both show no issues. Do not claim Google has indexed the new inventory. Lighthouse lab scores were 39 before, 67/77 after; CLS improved from .577 to 0/.039, latest LCP1.14s, but CPU benchmark varied and startup blocking still needs work. Not a field-vitals or ranking guarantee.

NEXT REQUIRED STEP: Cloudflare dashboard authentication. IAB tab 6 holds the normal GitHub login for the owner's existing Cloudflare profile (azharmoolla@gmail.com). Request takeover for authentication at turn end; after the owner signs in, inspect the live zone settings/rules/DNS/bots/cache/TLS/Crawler Hints. Wrangler OAuth can deploy but zone-settings/DNS/rules reads return403; never invent their state or create a broad token. Zone36aaf13e9bbd5a5bcb969718f43fef19 is active/unpaused/Free. Public DNS/cert tests pass, TLS1.3, cert expires2027-03-05; existing MX/SPF/Google-verification preserved. No new analytics, paid service, social post or checkout activation. Browser tab7 is marked as a deliverable for validation status. Takeover state must be checked on the next turn.

Previous recovery, launch and cleanup details follow. Do not execute inherited notification scratch files.
# Silbo — current engineering handoff

Updated 13 December 2026. Branch: `codex/commercial-readiness`.

## Production status

Checkout remains disabled. The restored live Stripe webhook and prices are present; do not claim paid launch readiness until the remaining service/payment gates pass. Owner approved production repairs and private encrypted R2 backups (seven daily/four weekly). No paid Supabase upgrade, new live charge, public social posting or invented tax registration is authorized.

The 24 reviewed upcoming duplicate pairs are repaired (13 NFL, six NBA, five NHL). Original UUIDs/source rows remain as aliases, old URLs redirect, saved picks normalize, provider ingestion reuses canonical identities, and calendar withdrawal/new-feed cases passed. Cache replay created zero events and changed zero event rows. See [event identity evidence](docs/releases/2026-12-13-event-identity.md). Latest source checkpoint before recovery: `2f8ef5f`; Worker `05643caf-a086-4d12-aea8-fa72ae68d166`. Its CI failed only the light-theme ticker contrast test; the ticker now uses theme primary and focused desktop/mobile accessibility checks pass. Recovery release `6eb193d` passed [CI 49086194009](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/49086194009): 241 unit tests, 93 desktop browser tests, one skip, lint and strict build. Deployed app Worker: `7ffbeae5-6de4-41e1-859d-0b174d507dbd`.

Latest public data audit: zero upcoming duplicate candidates; 470 historical candidates, 29 stale live records and 699 freshness warnings remain (08:18 UTC audit). The health job deliberately fails and blocks promotional drafts. Do not invent results or bulk-merge historical games by title. Old abandoned live rows display “Status unconfirmed” while retaining their source status.

## Recovery deployment

Private bucket `silbo-recovery` (public access disabled), private [recovery repository](https://github.com/AzharMoolla/silbo-recovery). Dedicated `silbo-recovery` Worker has only its R2 binding and upload/restore/alert tokens; no database password or encryption key. Application worker remains separate. Hourly backup-age checks run at minute 47.

Applied migrations: `20261213074111_recovery_reader_access`, `20261213080648_recovery_alert_delivery`, `20261213081006_recovery_auth_history`. Dedicated reader has public/private SELECT + narrowly authorized private Auth export, no Vault/cron or system reader membership. TLS verify-full succeeds with the pinned Supabase CA. Application and Auth export share one PostgreSQL snapshot; encrypt before any off-site transfer. Auth migration history is preserved, active sessions/challenges omitted. Zero Storage objects at setup; object recovery must be added if uploads are introduced.

Private local checkout: `C:/Users/azhar/.codex/repos/silbo-recovery`. Protected credentials/key directory: `C:/Users/azhar/.codex/secrets/silbo-recovery`; NEVER print contents or commit it. The owner must independently retain `recovery-key.txt`; encrypted GitHub secrets cannot be read back as a recovery key. Local Docker was started hidden, which resumed existing Postiz/Temporal containers: leave those untouched.

Manual GitHub recovery run [49085843204](https://github.com/AzharMoolla/silbo-recovery/actions/runs/49085843204) succeeded. A downloaded encrypted archive restored in a network-disabled local Supabase Postgres container: 44,498 events, 26 follows, four Auth users/four identities, custom league, mappings and billing checks matched. Fresh local magic-link sign-in preserved the user UUID, email stayed in isolated Mailpit, and restored RLS hid another user's rows. Owner backup-alert test reached Gmail's Primary inbox at 03:08 EST. Private endpoint rejects bad credentials; upload and restore privileges are separate. Nightly schedule is enabled (`RECOVERY_ENABLED=true`), 08:17 UTC; independent hourly Worker monitor `e5e591ab-faf0-482d-a75b-66c6b8eb71ef` is healthy. The GitHub-produced daily archive also passed complete Auth-content comparison, restore and fresh sign-in/RLS tests. Same-day safe rerun [49086466816](https://github.com/AzharMoolla/silbo-recovery/actions/runs/49086466816) passed without overwriting an archive.

## Remaining launch checks

- Historical identity review and truthful stale-source recovery; no blind application of the two older staged migrations (midnight pruning / canonical league normalization).
- Final current sandbox Stripe lifecycle and entitlement reconciliation. Portal terms/privacy URLs now link to the live pages, independently re-read; cancellation remains at period end. Published terms currently state seven-day first-payment refunds; owner final policy review remains open.
- Owner resides in Ontario, expects low revenue and does not know tax registration status. Do not infer a registration or enable automatic tax from that answer.
- Actual visible physical push receipt remains unconfirmed. Provider acceptance alone is insufficient. Email alert cases and buttons/calendar UID/cancellation checks previously passed; owner-only QA grant revoked and feed deactivated (404), no active QA grants or queued deliveries remained.
- X/Postiz account details deferred by owner. Deterministic draft bot and six-hour health operations exist; no public posts or scheduled AI generation enabled. SMS excluded by owner agreement.

Preserve inherited untracked `.notification-edit.cjs` and `.notification-worker-edit.cjs`; neither was executed. The real repository is the Desktop path, not the Documents cwd. Use `wrangler deploy --keep-vars` for the app and the explicit `wrangler.recovery.jsonc` only for the backup gateway.

Cleanup limitation: automatic approval review blocked deletion of seven local `C:/Users/azhar/AppData/Local/Temp/silbo-restore-*` directories, including an attempt with exact literal paths. Reason returned: blocked by policy. Do not route around this restriction. The seven directories now allow only the current user and SYSTEM; a sample dump ACL was checked. Test Docker containers are removed. Owner manual deletion remains required; no plaintext recovery data was uploaded. See the recovery release note for exact folder names.



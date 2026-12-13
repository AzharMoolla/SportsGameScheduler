# Silbo — current engineering handoff

Updated 13 December 2026. Branch: `codex/commercial-readiness`.

## Production status

Checkout remains disabled. The restored live Stripe webhook and prices are present; do not claim paid launch readiness until the remaining service/payment gates pass. Owner approved production repairs and private encrypted R2 backups (seven daily/four weekly). No paid Supabase upgrade, new live charge, public social posting or invented tax registration is authorized.

The 24 reviewed upcoming duplicate pairs are repaired (13 NFL, six NBA, five NHL). Original UUIDs/source rows remain as aliases, old URLs redirect, saved picks normalize, provider ingestion reuses canonical identities, and calendar withdrawal/new-feed cases passed. Cache replay created zero events and changed zero event rows. See [event identity evidence](docs/releases/2026-12-13-event-identity.md). Latest source checkpoint before recovery: `2f8ef5f`; Worker `05643caf-a086-4d12-aea8-fa72ae68d166`. Its CI failed only the light-theme ticker contrast test; the ticker now uses theme primary and focused desktop/mobile accessibility checks pass. Full CI for the recovery release must be checked before claiming green.

Latest public data audit: zero upcoming duplicate candidates; 470 historical candidates, 29 stale live records and 866 freshness warnings remain. The health job deliberately fails and blocks promotional drafts. Do not invent results or bulk-merge historical games by title. Old abandoned live rows display “Status unconfirmed” while retaining their source status.

## Recovery deployment

Private bucket `silbo-recovery` (public access disabled), private [recovery repository](https://github.com/AzharMoolla/silbo-recovery). Dedicated `silbo-recovery` Worker has only its R2 binding and upload/restore/alert tokens; no database password or encryption key. Application worker remains separate. Hourly backup-age checks run at minute 47.

Applied migrations: `20261213074111_recovery_reader_access`, `20261213080648_recovery_alert_delivery`, `20261213081006_recovery_auth_history`. Dedicated reader has public/private SELECT + narrowly authorized private Auth export, no Vault/cron or system reader membership. TLS verify-full succeeds with the pinned Supabase CA. Application and Auth export share one PostgreSQL snapshot; encrypt before any off-site transfer. Auth migration history is preserved, active sessions/challenges omitted. Zero Storage objects at setup; object recovery must be added if uploads are introduced.

Private local checkout: `C:/Users/azhar/.codex/repos/silbo-recovery`. Protected credentials/key directory: `C:/Users/azhar/.codex/secrets/silbo-recovery`; NEVER print contents or commit it. The owner must independently retain `recovery-key.txt`; encrypted GitHub secrets cannot be read back as a recovery key. Local Docker was started hidden, which resumed existing Postiz/Temporal containers: leave those untouched.

Manual GitHub recovery run [49085843204](https://github.com/AzharMoolla/silbo-recovery/actions/runs/49085843204) succeeded. A downloaded encrypted archive restored in a network-disabled local Supabase Postgres container: 44,498 events, 26 follows, four Auth users/four identities, custom league, mappings and billing checks matched. Fresh local magic-link sign-in preserved the user UUID, email stayed in isolated Mailpit, and restored RLS hid another user's rows. Owner backup-alert test reached Gmail's Primary inbox at 03:08 EST. Private endpoint rejects bad credentials; upload and restore privileges are separate. Check the release note for final schedule state and archive drill evidence.

## Remaining launch checks

- Historical identity review and truthful stale-source recovery; no blind application of the two older staged migrations (midnight pruning / canonical league normalization).
- Final current sandbox Stripe lifecycle and entitlement reconciliation. Portal terms/privacy links still need completing. Published terms currently state seven-day first-payment refunds; owner final policy review remains open.
- Owner resides in Ontario, expects low revenue and does not know tax registration status. Do not infer a registration or enable automatic tax from that answer.
- Actual visible physical push receipt remains unconfirmed. Provider acceptance alone is insufficient. Email alert cases and buttons/calendar UID/cancellation checks previously passed; owner-only QA grant revoked and feed deactivated (404), no active QA grants or queued deliveries remained.
- X/Postiz account details deferred by owner. Deterministic draft bot and six-hour health operations exist; no public posts or scheduled AI generation enabled. SMS excluded by owner agreement.

Preserve inherited untracked `.notification-edit.cjs` and `.notification-worker-edit.cjs`; neither was executed. The real repository is the Desktop path, not the Documents cwd. Use `wrangler deploy --keep-vars` for the app and the explicit `wrangler.recovery.jsonc` only for the backup gateway.

# Recovery proposal for owner review

Prepared 13 December 2026. No new service, bucket, secret or paid plan is activated by this document.

## Proposed low-cost route

Use a private Cloudflare R2 bucket for encrypted nightly database backups, run by a private GitHub Actions repository. These are existing vendors for this project, but sending fan/Auth backup data to them is a new data flow requiring the owner's approval. Keep seven daily snapshots and four weekly snapshots; encrypt before upload, and keep an independently recoverable decryption key outside the production database and outside the backup bucket.

Export schema/roles, public application tables, required private operational configuration and Auth users/identities using the documented Supabase/Postgres backup route. Do not use the existing nine-table application export as the full backup. Do not preserve live sessions or refresh tokens as a promise that users will stay signed in after disaster recovery; restore tests must verify fresh sign-in. Do not export vendor API keys into ordinary database snapshots. Edge function source is already versioned; provider secrets and SMTP/OAuth configuration need a separate secured recovery record. Inventory Storage objects separately: a database backup does not include their bytes.

Use narrowly scoped database/export access and an R2 token restricted to the one private bucket. The bucket must have no public domain. Keep the encryption key in protected runner secrets and in an owner-controlled password manager/recovery store, never in the backup object, Git, chat or ordinary build artifacts. Use a repository dedicated to private recovery operations; do not upload customer backups to the public site's Actions artifacts. Request database credentials through a protected local/secret-manager setup, never in chat.

Before enabling a schedule, perform one complete export, encrypt/decrypt integrity check and restore into an isolated database/project. Verify Auth user UUIDs, fresh sign-in, custom league/event UUIDs, follows/preferences, calendar token revocation and subscription entitlement state. Keep outbound notifications, provider jobs, checkout and webhooks disabled in the restore target. Compare row counts and selected content checksums; prove RLS owner isolation. Record actual restore duration and the newest restorable snapshot. Test again after schema changes. Backup failures/age beyond 26 hours must trigger an owner alert; a successful upload alone is not recovery acceptance.

Initial objective: one backup nightly and a maximum expected recovery gap of 24 hours when jobs succeed. This is a design target, not a verified SLA. Retention is a proposed operations policy requiring owner acceptance. Monitor aggregate R2 usage and Actions minutes; other projects share account allowances. An alert threshold cannot be represented as a guaranteed platform spending cap.

Cloudflare currently includes 10 GB-month of Standard storage, one million Class A and ten million Class B operations per month; egress is free. This site's initial backup volume should be measured before estimating cost. Free allowance is shared and overages can be charged. [R2 pricing](https://developers.cloudflare.com/r2/pricing/).

## Managed alternative

Supabase Pro currently starts at US$25/month, with the first project included and seven days of daily backups. Extra projects/usage can cost more. This provides a managed baseline; it does not replace independent recovery evidence or an isolated restore drill. Database backups do not contain Storage object bytes. [Supabase pricing](https://supabase.com/pricing), [backup coverage](https://supabase.com/docs/guides/platform/backups).

## Current blockers

- The local environment has Docker installed but its engine is not running; no local Postgres dump tools or database-export credentials were found in the project environment.
- The existing encrypted application export excludes Auth/schema/storage. No complete export/restore has been demonstrated.
- Choose/approve the backup destination and protected credential/key setup before private data leaves the production provider. Paid-plan activation also needs explicit approval.
- Checkout remains disabled until the service, recovery and release checks pass.

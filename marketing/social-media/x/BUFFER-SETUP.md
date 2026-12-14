# Silbo social publishing

Owner selected dedicated Free Buffer for X `@SilboSports` and Bluesky `silbosports.bsky.social`. The old personal/DubDubDone Buffer connector and shared Postiz instance remain separate; never use them for Silbo publishing.

## Credentials and cost

The one-year key is stored only as the encrypted `SILBO_BUFFER_API_KEY` Actions secret. Scopes: account:read, posts:read/write, assets:read/write. No DMs, engagement, channel/account writes or insights. The exposed initial key was regenerated and owner securely saved its replacement. `SILBO_BUFFER_KEY_EXPIRES_AT=2027-12-13`; discovery stops two weeks before expiry. Never print/copy credentials into files or chat.

No runtime LLM, paid rendering, new database provider, public media bucket or always-on computer. Buffer receives generated PNG bytes directly through documented tus upload; GraphQL creates the post. No automatic credit purchase. [Current API limits](https://developers.buffer.com/guides/api-limits.md): Free requests scale with connected channels; uploads have separate rate limits. Normal daily volume is well within the free allowance.

## Schedule and controls

Workflow: `.github/workflows/silbo-buffer-drafts.yml`, displayed as **Silbo social publishing**.

- Daily13:23 UTC:08:23 Toronto winter /09:23 summer. Fresh daily roundup, up to seven selected fixtures, up to four images in one post. Landscape pages show at most four full-width rows.
- `SILBO_BUFFER_PUBLISH_ENABLED=true` enables public scheduling. `SILBO_BUFFER_DRAFTS_ENABLED=true` enables only drafts when live publishing is off. Both off pauses automatic deliveries.
- `SILBO_X_AUTOMATION_READY=true` is required before X can post publicly, after its automation label and public manager connection are verified. Owner authorized @KingKvmquat. Until ready, scheduled runs include only Bluesky; manual X drafts remain available.
- Manual dispatch: mode dry-run/draft/now and destination both/bluesky/x. Public mode additionally requires the live flag and destination readiness. Live publishing uses shareNow, avoiding stale daily posts in default Buffer queue slots.
- Exact brand handle, organization, channel ID, connection and pause state are checked. Read-only health runs explicitly use dry-run mode; failed data/crawl health stops all publishing writes. Accounts have independent delivery jobs.

## Durable state and receipts

`silbo-bot-state` is the authoritative branch, initialized with `.silbo-state/{x,bluesky}.json`. **Do not delete, reset or merge that branch.** It contains only public-post metadata/fingerprints, with180-day retention. It uses the ephemeral job GitHub token; no extra persistent key. SHA-checked commits reserve each delivery before uploads. Missing/corrupt state, unknown write outcomes and unresolved public receipts stop new public writes. Confirmed public/draft scopes are separate; now/schedule share a public key. Same-day reruns reconcile confirmed records instead of posting again.

Publishing jobs do not restore an Actions ledger cache. Local ledger files are diagnostics/supplementary state; durable limits and duplicate checks remain authoritative. One creation/hour, two/rolling day,90-minute spacing,60 X posts/month; default automation is one daily roundup. Every image validates before uploading; all pages upload before one create mutation. No partial carousel or text-only replacement on failure. A known Buffer ID is recorded before receipt polling. Only sent counts as live acceptance; pending/error posts are read and reconciled before any new public delivery. Unknown reservations require operator review, never blind retries.

Programme draft acceptance run49201485607 succeeded for both destinations, with two actual image pages, per-page alt text, Fan CTA and Silbo links. This supersedes legacy single-image draft tests. Final live acceptance evidence is recorded in `docs/releases/2026-12-13-social-automation.md` and the handoff.

See [template contract](../brand/SOCIAL-TEMPLATE-CONTRACT.md), [release architecture](../../../docs/releases/2026-12-13-social-automation.md), [Buffer uploads](https://developers.buffer.com/guides/hosting-media.md) and [X label requirement](https://help.x.com/en/using-x/automated-account-labels).

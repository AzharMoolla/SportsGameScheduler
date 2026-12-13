# Silbo Buffer pipeline

Owner selected a dedicated **Free Buffer account** on 13 December 2026, replacing Postiz as Silbo's publishing route. The separate shared Postiz installation remains intact. The verified X channel is `@SilboSports`, with Toronto timezone. Its initial queue, drafts and sent tabs were empty.

The approved one-year key has only `account:read`, `posts:read`, `posts:write`, `assets:read` and `assets:write`. The first stored value was the masked display text; the initial cloud draft stopped before contacting Buffer. A subsequent browser state response exposed the corrected key in tool output. The owner authorized regeneration, which was completed; GitHub's replacement save is still unconfirmed. Do not run credential-dependent jobs until the encrypted Actions secret's update timestamp changes and discovery succeeds. Never print credentials or store them in local files. Key expiry: 13 December 2027. Account/channel writes, DMs, engagements, notes, ideas, snippets and insights are off. The separate existing Buffer connector still belongs to the older account; do not replace its login or use it for Silbo publishing.

## Runtime

`.github/workflows/silbo-buffer-drafts.yml` generates the PNG with Sharp/fonts and sends it directly to Buffer using its documented tus upload and GraphQL API. No public media bucket, X developer key, local always-on computer, new runtime dependency or per-post language model is needed.

- `SILBO_BUFFER_API_KEY`: encrypted GitHub Actions secret.
- `SILBO_BUFFER_KEY_EXPIRES_AT`: repository variable `2027-12-13`; the cloud job fails two weeks before expiry so the key can be rotated.
- Organization/channel IDs are discovered inside the protected runtime. The client requires a single matching organization and the exact connected, unlocked `@SilboSports` X channel or `silbosports.bsky.social` Bluesky channel. Optional explicit IDs must match; it cannot silently choose another brand. `SILBO_BUFFER_PLATFORM` selects exactly one destination per process.
- `SILBO_BUFFER_DRAFTS_ENABLED`: stays off until a real cloud draft passes acceptance. Once enabled, runs daily at 13:23 UTC (08:23 Toronto in winter, 09:23 in summer).
- The workflow accepts only `dry-run` or `draft`. It cannot publish publicly. The publisher also rejects public modes without explicit approval.

Every run checks live data and crawl health before touching Buffer. API operations have a bounded request budget; there is no automatic credit purchase. Limits are one creation per hour, two per rolling day, one per sport per day and 60 X posts per month. Start with a single daily roundup. Buffer's free limit is ten queued posts at once, not ten posts per month.

## Draft acceptance

Dispatch the workflow with `mode=draft` and `initialize_ledger=true` only for the first empty account, after verifying the queue/drafts. It checks the exact account, uploads the image, stores an explicitly unpublished draft, and records the returned ID. Inspect the actual Buffer draft: image, alt text, matching caption, local-date rollover and Silbo destination. No test post needs to go public.

Captions and alt text now use exactly the graphic's visible row set; UK/world clocks show weekday changes when they cross the ET date. The Fan reminder CTA survives character trimming. Threads/Mastodon-ready captions are capped at 500 characters and Bluesky at 300. Date-only sources stay unconfirmed. Toronto-day fingerprints prevent two daily roundups solely because UTC midnight passed.

One workflow owns Buffer drafts, with independent X and Bluesky jobs and platform-specific ledger caches/artifacts. A failure on one destination does not cancel the other. Concurrent workflow runs are serialized. Missing cached state blocks scheduled drafts instead of silently starting over. Ambiguous post-creation responses are quarantined for review, never blindly repeated. Limits apply independently to each channel. **GitHub cache is not a durable public-publishing ledger**: unattended public scheduling still needs remote-state reconciliation or a durable reservation store before activation. Keep this distinction explicit; creating draft automation does not certify unattended live publishing.

Official references: [API access](https://support.buffer.com/articles/using-buffers-api-GtIYIQilz5), [uploads](https://developers.buffer.com/guides/hosting-media.md), [drafts](https://developers.buffer.com/examples/create-draft-post.md), [queue limits](https://support.buffer.com/en-us/articles/how-many-posts-can-i-schedule-in-advance-Kmy2IEecqm).

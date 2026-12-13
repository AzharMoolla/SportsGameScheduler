# Silbo distribution expansion

The owner requested investigation and groundwork for Bluesky, Threads, Mastodon and an installable Discord bot on 13 December 2026. No additional account, provider permission, server installation or public publishing is activated by this document.

| Destination | Fit and integration | Next prerequisite |
| --- | --- | --- |
| X | Verified `@SilboSports`; dedicated Buffer pipeline | Real draft acceptance, then separately accepted public scheduling |
| Bluesky | Owner connected `silbosports.bsky.social` to dedicated Buffer; independent draft job reuses the generated PNG and bounded caption | Secure credential replacement and real draft acceptance |
| Threads | Official API supports text/image/video/carousels; use Buffer's approved integration rather than another custom Meta app | Owner-controlled Threads account and Buffer connection |
| Mastodon | Official status/media API supports publishing; server-specific bot/advertising rules must be checked, and identify an automated account appropriately | Choose an instance that permits this feed, create the account, then connect |
| Discord | HTTP slash-command bot backed by the same public schedule search; local Discord timestamps adapt to the viewer | Owner's Discord application/public key and test guild, then signed endpoint/deployment/install acceptance |

Buffer Free has three channel slots. Start with X and, if desired, Bluesky and Threads; do not assume four destinations fit. A direct Mastodon adapter can be considered later if the fourth channel proves useful, without a paid Buffer upgrade. APIs supporting posting is not a blanket exemption from each platform's spam/community rules. Use useful, low-frequency own-account posts, no automated unsolicited replies, follows, DMs or engagement farming.

The shared system is factual fixture selection → canonical-event links → reviewed imagery/monograms → Sharp PNG → platform-specific caption/alt text → rate/identity/deduplication gates → destination adapter. Public community schedule summaries are distinct from customer-specific Fan reminders. Do not bypass paid entitlements by adding unsolicited personal notification delivery to a social bot.

## Discord foundation

`worker/discord-interactions.ts` is a standalone, undeployed handler for `/next query` and `/schedule query`. `DISCORD_COMMANDS` contains their registration definitions. It uses Discord's signed HTTP interaction protocol and native Ed25519 verification, avoiding an always-on gateway or Message Content intent. It does not read server conversations, store Discord user IDs, send DMs or post unsolicited messages. Initial results are private to the invoking user and disable all mentions.

The adapter reads the existing public-only, bounded `search_public_schedule` RPC with the publishable key. It returns canonical event links and Discord viewer-local timestamps for confirmed starts; date-only sources explicitly retain unknown times. A 1.5-second upstream timeout leaves time to respond within Discord's interaction deadline. Invalid/expired signatures fail before any schedule lookup. No new service-role credential is needed.

Tests verify unsigned rejection, genuine signed PING, tamper rejection and correct exact/date-only fixture formatting. It is groundwork, not a deployed/installable bot yet. Next work: register a dedicated Discord application, configure its public key and verified endpoint, test commands in the owner's guild, add per-guild opt-in channel settings/quotas and durable deduplication before any scheduled roundups. Paid personal alerts would additionally require verified Silbo account linking and existing Fan consent/entitlement checks.

Official references: [Buffer-supported destinations](https://support.buffer.com/articles/using-buffers-api-GtIYIQilz5), [Threads publishing](https://developers.facebook.com/documentation/threads/posts), [Mastodon publishing](https://docs.joinmastodon.org/methods/statuses/), [Bluesky limits](https://github.com/bluesky-social/bsky-docs/blob/main/docs/advanced-guides/rate-limits.md), [Discord interaction security](https://github.com/discord/discord-api-docs/blob/main/developers/interactions/overview.mdx), [Discord responses](https://github.com/discord/discord-api-docs/blob/main/developers/interactions/receiving-and-responding.mdx).

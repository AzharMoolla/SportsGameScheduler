# Silbo X bot setup

**Current route:** owner selected dedicated Free Buffer on 13 December 2026. X is connected and the scoped key is saved in encrypted GitHub Actions storage. Use [Buffer setup and acceptance](BUFFER-SETUP.md). Postiz instructions below are retained as an optional adapter reference; they are no longer the active Silbo setup task. The shared local Postiz/Temporal installation stays intact.

## Prepared

The bot detects confirmed fixtures and meaningful changes, writes factual captions and renders PNG cards with Silbo's existing fonts and colours. It uses no language model per post. It supports event announcements and daily/weekly/monthly roundups, event links with campaign tags, alt text, duplicate protection, posting budgets and uncertain-result quarantine.

Run `npm run bot:preview` for an entirely offline gallery in `.cache/media-bot/preview/index.html`. The gallery contains explicitly illustrative fixtures, never uploads, and needs no account or credentials. Landscape is 1200 × 675; portrait 1080 × 1350; story 1080 × 1920.

Match cards use approved portraits/crests on the two sides. An approved image matching the competition name appears between them, with VS below it; otherwise VS stays in place. Add real trophy/competition artwork only after recording its source, creator, licence, attribution and review in `scripts/media-bot/assets-manifest.json`. Unknown images use styled initials. Provider image URLs alone do not authorize reuse. Keep the manifest's existing attribution requirements when reviewing final drafts.

## Account handoff

Verified 13 December 2026 in the owner's signed-in browser: **[@SilboSports](https://x.com/SilboSports)**. The account is created; profile setup and publishing connection remain. Post-release public data health still passes, and subscriptions are live. The remaining account handoff is the deployed Postiz HTTPS URL and connection of this exact X account inside Postiz. A local Postiz container exists on loopback port 5000; its existence alone does not establish a configured Silbo publishing integration. Keep X login/recovery methods under the owner's control. The runtime needs the following server-side settings; never send credentials through chat or commit them:

| Setting | Value / purpose |
| --- | --- |
| `POSTIZ_BASE_URL` | Deployed Postiz origin, without a trailing slash |
| `POSTIZ_API_KEY` | Postiz API credential, stored in runtime secrets |
| `POSTIZ_X_INTEGRATION_ID` | ID returned for the connected Silbo X channel |
| `SILBO_BOT_PUBLISH_MODE` | Start with `draft` for integration acceptance |
| `SILBO_BOT_APPROVE_PUBLIC_POSTING` | `true` only when moving the tested bot to public publishing |

The Postiz client can list integrations, upload a PNG and create drafts. Test one real draft for correct account, image, alt text, link destination and provider response before scheduling. Confirm the actual X/Postiz account's access and charges during connection; the local budget does not cap a provider invoice.

The enabled six-hour GitHub operations job currently runs dry-run only and stops marketing when data health fails. Adding secrets alone does not activate posting. After data health passes and a real draft is verified, select one publishing runtime with persistent ledger storage, failure notifications and a bounded schedule. Do not run independent publishers against separate ledgers. Inspect ambiguous remote failures before retrying.

## Launch sequence

Use one useful daily roundup and selective confirmed marquee fixtures rather than posting the entire inventory. Link each post to its relevant event or schedule. Pair this with the published calendar/timezone guides and relevant sport/team pages; review referral visits, useful follows and subscription conversion before expanding volume. Do not promise traffic growth or publish uncertain start times as confirmed.

Live checkout is a separate service gate: data reliability, restored-project payment lifecycle/entitlement reconciliation and delivery acceptance must pass first. This kit does not turn checkout or public posting on.

# Growth, provider costs and launch checkpoint — 13 December 2026

The owner authorized Cloudflare review, conditional live checkout activation after launch gates pass, and preparation of the future X/Postiz bot. They also requested low data costs and evaluation of SportsDataverse and Sportradar. No new paid data plan, analytics service, public social post or customer charge was activated.

## Cloudflare changes and evidence

Dashboard authentication completed. Inspected the actual Silbo zone, caching, cache rules, edge certificates, TLS overview, security settings/rules, speed settings and request analytics.

- Changed Browser Cache TTL from four hours to **Respect Existing Headers**, preserving the app/Worker's explicit caching policy. [Cloudflare's documented behavior](https://developers.cloudflare.com/cache/how-to/edge-browser-cache-ttl/).
- Enabled **Crawler Hints** after the owner explicitly accepted the supplemental terms at action time. Navigated away and back: enabled state persisted. This uses change hints/IndexNow, not a promise of Google indexing or rankings. [Documentation](https://developers.cloudflare.com/cache/advanced-configuration/crawler-hints/).
- Enabled **Always Use HTTPS** and raised the minimum TLS version from 1.0 to **1.2**; TLS 1.3 remains enabled. TLS overview currently says Full. This Worker-hosted site has no newly introduced external origin; no speculative origin/certificate changes were made.
- Cache level Standard; no Cache Rules or Cache Response Rules; Development Mode and Always Online off. Bot Fight Mode/Precursor/AI Labyrinth off. No custom security/rate-limit rules shown. Kept platform protection; did not blanket-allow unknown bots.
- Early Hints, HTTP/2, HTTP/2 to origin and HTTP/3 already enabled. Rocket Loader and Speed Brain off; no speculative prefetch traffic or paid optimization was enabled. Fonts are already self-hosted.
- Zone overview initially showed 583 unique visitors / 2.33k requests in 24 hours. A later security window showed about 2.4k requests: 2.17k edge-served, 229 origin-served, zero mitigated. Browser breakdown included 355 ChromeHeadless and 928 Unknown/Others requests. These are request classifications, not a measured human/bot split; QA activity also contributes. Do not equate IP-based unique visitors with customers.

## Actual provider budget audit

Read the live cron schedule, API-Sports budget ledger, reservation function and last-day run aggregates without reading credential-bearing job commands.

- API-Sports runs four times daily, querying yesterday/today/tomorrow for each of seven endpoint families: **12 scheduled requests per endpoint/day, 84 total** before manual runs and early exits. The 12 December ledger showed 12 per endpoint and 88 remaining. The live reservation function caps each endpoint at 80/day and preserves more than 20 remaining requests before another reservation. It is an application quota guard, not an invoice guarantee.
- TheSportsDB current refresh runs six times/day; future-season refresh three times/day. Source enforces at most 20 API calls per invocation, at least 2.1 seconds spacing, 100-second run limit and rate-limit stop. Those two jobs have a combined ceiling of 180 requests/day with the deployed source defaults. Separate roster/TV jobs are additional. Teams are cached seven days, full events one day, next-event deltas six hours, league verification thirty days, future seasons seven days. No cadence was increased to hide freshness failures.
- Other scheduled data jobs: rosters/TV/F1 daily; esports twice daily; feed candidate review weekly. Source/log retention jobs are active. Notifications run every five minutes; they serve an actual paid feature rather than polling a sports provider per visitor.
- Last 24-hour successful sync aggregates included API-Sports 68 runs / 7,050 fetched / 1,195 changed; this includes maintenance activity and is not a per-user cost. TheSportsDB had one running batch at inspection, so the snapshot is not a final daily total.
- Existing public edge caches and private-route no-store policies remain. Media generation/captions are deterministic and need no per-post LLM. Database/Auth backups are encrypted before private R2 upload with bounded retention, as separately accepted.

Actual invoices, shared account usage, egress and third-party billing limits still determine total spend. This audit does not certify a zero-dollar bill or add any plan. Preserve the present refresh budgets while fixing coverage; do not make 23,000 event-specific requests to clear a health report.

## SportsDataverse evaluation

[The organisation](https://github.com/sportsdataverse) provides schedule releases alongside research statistics. Examined the release catalogue/status, data-use statement and actual schedule assets, with no package installation or production import.

| Candidate | Observed sample / cost implications | Decision |
| --- | --- | --- |
| NHL `nhl_schedules`, 2027 season | 1,344 CSV rows; 336,153 bytes, explicit UTC `game_time`, source game ID, teams, scores/status. Latest asset at inspection 13 December 08:26 UTC. Parquet counterpart 26,518 bytes. | Useful candidate for reconciliation and future coverage after upstream reuse review. |
| PWHL `pwhl_schedules`, 2027 season | 180 CSV rows; 39,274 bytes. Dates such as `Wed, Mar 31` and `game_status` values such as `10:00 pm EDT`; the year is not in the date and status doubles as time text. | Useful coverage candidate; needs source-aware year/DST/status parsing and fixtures before import. Never apply the NHL parser blindly. |
| NBA `espn_nba_schedules`, 2027 season | Release metadata: CSV 4,110,368 bytes, Parquet 206,530 bytes, updated 12 December 12:33 UTC. Metadata only; NBA data file was not downloaded. | If approved, prefer a compact or normalized seasonal snapshot, cached by asset update/digest rather than fetched per event/user. |

The [data-use statement](https://github.com/sportsdataverse/sportsdataverse-data/blob/main/DATA-USE.md) licenses the compilation CC BY 4.0 but explicitly leaves upstream terms separate; logos and team names are not covered by that grant. It directs consumers to release files, caching and provenance. Do not label the entire collection cleared for commercial use, redistribute bulk datasets, or use its image packages as proof of image rights. For an accepted adapter, first compare in an isolated report using source IDs/crosswalks, UTC, status and competition; retain conflicting observations without automatic title-only merges or alerts. Release timestamps indicate publication, not guaranteed latest game observation.

## Sportradar evaluation

The owner's [Sport Schedule link](https://developer.sportradar.com/odds/reference/probabilities-sport-schedule) belongs to the Probabilities product. It has structured event/competitor IDs, confirmed-start flag, statuses and timezone metadata, but includes probability markets that Silbo does not need. Its one-second cache TTL is not a reason for Silbo to poll every second.

[Current master terms](https://developer.sportradar.com/sportradar-updates/page/terms-and-conditions) limit the free trial to internal, non-commercial evaluation. [Account guidance](https://developer.sportradar.com/football/docs/football-ig-account-maintenance) describes production customer access and Probabilities trial access via sales. No production quote or permission for Silbo was supplied; no trial account, key, contract or billing was created. For now, defer it. If existing coverage cannot serve demand later, seek a schedule-only media product quote for the missing competitions, with calendar/export/social use included explicitly.

## Analytics and marketing

PostHog is optional. Existing Cloudflare request analytics, Search Console, operational alerts and Stripe outcomes support the initial operational picture; request analytics alone do not prove retention or conversion attribution. If product analysis becomes necessary, begin with a small explicit event set (follow/save, calendar subscription, checkout start/success), excluding emails, private calendar URLs and full-page captures. Review privacy copy before installing a client collector. No new tracker or replay was enabled. [PostHog currently offers a free event allowance and usage limits](https://posthog.com/pricing); a large free tier is not a reason to collect every click.

Added `npm run bot:preview`: offline illustrative matchup cards in three formats plus a landscape roundup and gallery. Existing renderer now supports a reviewed competition mark between the two sides, using the same asset allowlist, cached PNGs, attribution and fallback. Reviewed the landscape output; no portrait/crest was fabricated or downloaded for these examples. Setup and account handoff are recorded in [the bot kit](../../marketing/social-media/x/BOT-SETUP.md). The real X/Postiz upload/draft acceptance remains pending the accounts. The existing operations job remains dry-run and stops promotions on data failures.

## Checks and billing decision

Lint, TypeScript and all **249 unit tests** passed; focused bot tests **14 passed**. Preview gallery regenerated successfully. Fresh live health at 09:10 UTC: **23,054 public rows**, **zero upcoming duplicate groups**, **470 historical candidates**, **29 stale live statuses**, **697 twelve-hour freshness warnings**. Crawl health passed, sitemap **7,480 URLs**. Repeated live crawl checks after the Cloudflare settings changes also passed (then 7,468 URLs; inventory changes with time). Billing endpoint returned `checkoutEnabled:false`; only the live Silbo Stripe account is connected.

Source `aa97117` was pushed to main. [CI 49091802310](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/49091802310) passed lint, 249 unit tests, 94 desktop browser checks (one existing skip) and the strict live-data production build. These script/document changes require no frontend Worker deployment. CI success does not supersede the separate operational health failure above.

**Checkout stays off.** Current data failures, fresh restored-project sandbox lifecycle/entitlement reconciliation, physical-device delivery acceptance and unresolved owner tax/policy posture cannot be silently treated as passed. Existing October payment tests and recent inbox/recovery acceptance remain valid evidence for their recorded scope, but are not new December payment lifecycle acceptance. See the event identity, recovery, SEO and notification release notes for their detailed evidence. The owner's permission to enable checkout after passing checks is retained; do not ask them to repeat that intent.

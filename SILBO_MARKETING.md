# Silbo Sports — Autonomous Marketing & Media Bot Operations Manual

> 12 December operating plan: use `npm run operations:run` and `.github/workflows/silbo-operations.yml`. The six-hour workflow is prepared but gated off; default mode is dry-run. The owner will create Silbo X/Postiz accounts later. Four utility-guide drafts are in `marketing/evergreen-guides/`. Provider billing caps are separate from the local estimated-cost ledger. See [runtime details and limits](docs/releases/2026-12-12-readiness.md).

**Last updated:** 2026-12-11  
**Core Rule:** Antigravity *builds* the marketing automation—it is *not* the runtime dependency. Every script documented below is standalone Node 22 ESM code requiring **zero LLM tokens**, **zero third-party tracking cookies**, and **local estimated-cost limits (provider-side billing caps still required)**, so it continues operating on any VPS, Windows Task Scheduler, or GitHub Actions runner even when Antigravity is closed.

---

## 1. Phase 4 Tool & Skill Evaluation Matrix

Evaluated per `AGENT_PROJECT_PLAYBOOK.md` Section 1.4/1.5 (dependency minimization, hook safety, license/data review, and token restraint):

| Candidate | Verdict | Rationale |
| --- | --- | --- |
| `coreyhaines31/marketingskills` | **Reference only (Not bulk-installed)** | 50+ markdown prompt playbooks. Bulk-installing 50 skills inflates agent prompt discovery tokens every turn and duplicates `AGENT_PROJECT_PLAYBOOK.md`. Relevant schedule-SEO and CRO heuristics were codified deterministically in `scripts/marketing/growth-engine.mjs`. |
| `Infinite-Labs-AI/infinite-skills` | **Skipped (Redundant)** | Generic founder goal/ops markdown prompts superseded by `SILBO_OBJECTIVES.md` and deterministic weekly reporting. |
| `gitroomhq/postiz-app` | **External Shared Infrastructure (Integrated via REST API)** | Self-hosted NestJS/NextJS/Postgres/Redis scheduling server. Never vendor into Silbo's Vite repo; Silbo integrates cleanly with the shared self-hosted instance's `/public/v1/` REST API via `scripts/media-bot/postiz-client.mjs`. |
| `gitroomhq/postiz-agent` | **Skipped (Superseded)** | Thin CLI wrapper over `/public/v1/upload` and `/public/v1/posts`. Our zero-dependency `scripts/media-bot/postiz-client.mjs` talks directly to those endpoints while enforcing Silbo's `SILBO_BOT_APPROVE_PUBLIC_POSTING` gate and `$0` spend cap. |
| `machina-sports/sports-skills` | **Rejected** | Targets live betting/prediction markets (Kalshi/Polymarket) and external sports scraping—redundant with Silbo's Supabase providers and misaligned with `AGENT_PROJECT_PLAYBOOK.md` Section 6 gambling escalation rules. |
| `theclaymethod/unslop` | **Implemented Natively (Zero-dep JS)** | Replaced uninspected external Python scripts with a deterministic Node copy linter (`lintCopyForSlop` in `scripts/marketing/growth-engine.mjs`) enforcing Silbo's anti-slop, hashtag-cap, and truthfulness rules. |
| `f5bot.com` | **Approved ($0 External Alert Service — Owner Signup)** | Zero-cost email keyword monitor for Reddit, Hacker News, and Lobsters. Ideal for high-intent schedule queries under strict manual, non-spam founder participation rules (see Section 4). |

---

## 2. Automated Sports Media Bot (`scripts/media-bot/`)

### Architecture & Safety Guarantees
1. **Database-driven (`cli.mjs`, `detector.mjs`):** Reads `public.event_change_log`, `public.events`, `public.event_competitors`, and `public.spotlight_events` from Supabase (`bgbkqxdsjnbsizwkslsr`) using the publishable key under public-read RLS.
2. **Signal filtering (`detector.mjs`):**
   - Classifies changes into `fixture_confirmed`, `fight_announcement`, `tournament_draw`, `race_schedule`, `time_confirmed`, `rescheduled`, and `schedule_drop`.
   - **Newsworthiness gate:** Deterministic 0–100 score (`minNewsworthinessScore: 65`, sport-scoped Tier-1/Tier-2 leagues + marquee stage multipliers; `TBD vs TBD` scored `0`).
   - **Source confidence gate:** Blocks `< 0.72` confidence and penalizes unconfirmed duplicate `00:00:00Z` timestamp clusters.
   - **Bulk-import protection:** Collapses bursts of `>= 8` `new_event` rows for the same league within 10 minutes into **one** `SCHEDULE DROP` announcement (verified live: 8 NHL inserts -> 1 card).
   - **Semantic deduplication & corrections:** Content-addressable SHA-256 fingerprint suppresses cross-provider duplicates (`NBA` on `apisports` vs `thesportsdb`). Material time shifts (`>= 30 min`), venue moves, or postponements on previously published events emit bounded `CORRECTION` posts (`maxCorrectionsPerEvent: 2`).
   - **Rate & spend circuit breakers:** `maxPostsPerHour: 3`, `maxPostsPerDay: 12`, `maxPostsPerSportPerDay: 4`, `minMinutesBetweenPosts: 15`, `monthlyXPostCap: 350`, and `monthlySpendCapUsd: 0`.
3. **Zero-LLM Graphics & Verified Media Rights (`graphics.mjs`, `media-cache.mjs`, `assets-manifest.json`):**
   - Renders `1200x675` (`landscape`), `1080x1350` (`portrait`), and `1080x1920` (`story`) PNGs via `sharp` + `text-to-svg` + Silbo's local brand fonts in `<450ms`.
   - Only composites portraits/crests explicitly approved in `scripts/media-bot/assets-manifest.json` (with automatic CC creator/license attribution on the card); all other teams/athletes render deterministic vector monogram shields.

### CLI Commands

```bash
# Dry-run local verification (writes PNGs + JSON manifests to .cache/media-bot/out/)
npm run bot:events
npm run bot:roundup:daily
npm run bot:roundup:weekly
npm run bot:roundup:monthly
```

### Shared Postiz Configuration & Autonomous Cron Schedule

Set in server/runner environment (never committed to Git):

```text
POSTIZ_BASE_URL=https://<your-shared-postiz-host>
POSTIZ_API_KEY=pos_<secret>
POSTIZ_X_INTEGRATION_ID=<x-channel-id>
POSTIZ_BLUESKY_INTEGRATION_ID=<bluesky-channel-id>
POSTIZ_THREADS_INTEGRATION_ID=<threads-channel-id>
POSTIZ_INSTAGRAM_INTEGRATION_ID=<instagram-channel-id>

# Stage 1 (Safe staging — creates drafts inside Postiz UI for human review):
SILBO_BOT_PUBLISH_MODE=draft
SILBO_BOT_APPROVE_PUBLIC_POSTING=false

# Stage 2 (After owner explicitly approves autonomous public publishing):
SILBO_BOT_PUBLISH_MODE=now
SILBO_BOT_APPROVE_PUBLIC_POSTING=true
```

Recommended standalone OS `cron` (runs completely without Antigravity):

```cron
# Event-driven announcements & reschedules (every 30 minutes)
*/30 * * * * cd /srv/silbo && node scripts/media-bot/cli.mjs --mode=events --limit=2

# Daily sports slate (12:30 UTC / 7:30 AM ET)
30 12 * * * cd /srv/silbo && node scripts/media-bot/cli.mjs --mode=daily --format=landscape

# Weekly multi-sport calendar poster (Mondays 14:00 UTC / 9:00 AM ET)
0 14 * * 1 cd /srv/silbo && node scripts/media-bot/cli.mjs --mode=weekly --format=portrait

# Monthly major sports calendar (1st of month 15:00 UTC)
0 15 1 * * cd /srv/silbo && node scripts/media-bot/cli.mjs --mode=monthly --format=portrait

# Weekly growth & coverage health report (Mondays 14:15 UTC)
15 14 * * 1 cd /srv/silbo && node scripts/marketing/growth-engine.mjs --task=weekly-report
```

---

## 3. SEO, Copy Anti-Slop & Weekly Growth Engine (`scripts/marketing/growth-engine.mjs`)

- `npm run growth:lint-copy` — Scans `marketing/social-media/**/*.md` for AI clichés (`"It's not X, it's Y"`, `"game-changer"`, `"delve"`), `>4` hashtag walls, unsubstantiated accuracy guarantees, and premature paid-checkout claims.
- `npm run growth:seo` — Audits `dist/sitemap.xml` URL breakdown (`static`, `sports`, `leagues`, `teams`, `events`, `blog`) and flags thin/missing sport hubs.
- `npm run growth:report` — Queries live Supabase fixture counts across all 19 sports, reads bot ledger usage/spend, audits SEO & copy health, and writes `.cache/marketing/weekly-report-YYYY-MM-DD.md` + `.json`.

---

## 4. Audience Discovery (F5Bot), Partnerships & Zero-Cookie Conversion Tracking

### F5Bot Watch Keywords (Owner Setup at https://f5bot.com/)
Configure email alerts to the owner's marketing inbox for:
`sports calendar sync`, `f1 calendar ics`, `premier league calendar sync`, `ufc card local time`, `world cup 2026 schedule calendar`, `stanza calendar alternative`, `sync2cal`, `fixtur.es`, `nhl schedule ics`, `champions league draw calendar`.

- **Strict non-spam rule:** Never auto-reply with bots or send unsolicited DMs. Participate manually as the builder only when a user explicitly asks for a timezone/calendar tool, linking directly to the free no-login schedule page.

### Privacy-First Conversion Funnel (Zero Cookies / Zero Pixels)
Per `AGENT_PROJECT_PLAYBOOK.md` Section 4.3, Silbo loads **no client-side analytics or ad pixels**. Track real utility and revenue conversion weekly using server-side aggregate counts only:
1. **Top-of-funnel:** Cloudflare Edge Worker HTTP 200 entity route requests (`/events/*`, `/leagues/*`, `/teams/*`, `/sports/*`) + Google Search Console impressions on `"<event> what time"` / `"<league> schedule"`.
2. **Activation (Free):** Distinct `user_follows` accounts (`followActivationPct`), `custom_leagues` with `share_enabled = true`, and static `.ics` / Poster usage.
3. **Retention & Paid (`Silbo Fan`):** Active `calendar_feeds` (`last_accessed_at` within 7 days), `alert_preferences` opt-in rate, and active `fan_subscriptions` (`paidFanConversionPct`).

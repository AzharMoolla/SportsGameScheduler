# Silbo Sports — Persistent Project Context

> Current status (12 December 2026): Codex is completing the groundwork on `codex/commercial-readiness`; Antigravity is no longer the operating dependency. See [verified readiness checkpoint](docs/releases/2026-12-12-readiness.md). Production checkout, social posting and the new scheduled workflow are not active. The architecture below is historical context, not proof of deployment.

**Last verified:** 2026-12-11  
**Production URL:** https://silbosports.com  
**Active maintenance branch:** `antigravity/maint-bot-growth`  
**Governing standards:** `AGENTS.md`, `AGENT_PROJECT_PLAYBOOK.md`, `docs/PRE_LAUNCH_GATE.md`, `docs/DATA_INVENTORY.md`, `docs/THIRD_PARTIES.md`

---

## 1. Product Positioning & Non-Negotiables

Silbo Sports ("Channel S") is a fan-first, ad-free multi-sport personal schedule and calendar network (**"Every game, match, race, and card in your calendar"**).

- **Free core utility (no account required):** Browse 19 sport lanes, follow teams/leagues/athletes locally in browser storage, convert every start time to any timezone/city, check regional non-affiliate broadcaster links, download one-time `.ics` / `.csv` / `.pdf` / Notes text schedules, save high-resolution Chrome-finish schedule posters (`/exports`), and build/share community leagues (`/custom-leagues`, `/s/:token`).
- **Account utility (free magic-link sign-in):** Cross-device synchronization of follows, preferences, and custom leagues.
- **Paid tier (`Silbo Fan` — US$5/month or US$25/year, annual-first):** Managed kickoff email & opt-in browser push reminders, schedule-change/reschedule alerts, and auto-updating live subscribed calendar feeds (`Google Calendar`, `Apple Calendar`, `Outlook`) via hashed revocable bearer URLs.
- **Hard prohibitions:** Never reintroduce ads, affiliate tracking links, ticket commissions, cookie/advertising pixels, fake social proof, or unapproved third-party data sharing.

---

## 2. Technical Architecture

| Layer | Implementation | Key Files |
| --- | --- | --- |
| **Frontend SPA** | React 19, Vite 8, TypeScript 6, Tailwind CSS v4, `react-router-dom` 7, `framer-motion` | `src/main.tsx`, `src/app/AppShell.tsx`, `src/pages/*`, `src/styles/tailwind.css`, `src/styles/fan.css` |
| **Edge Hosting & SEO** | Cloudflare Workers + Static Assets (`silbosports`). Canonicalizes `http`/`www` -> `https://silbosports.com`, serves `/api/display-country` coarse ISO country code, and runs `HTMLRewriter` + `SportsEvent` JSON-LD progressive SSR on `/events/:id`, `/leagues/:id`, `/teams/:id`, and `/sports/:key` (auto-`noindex` on perishable/empty pages). | `wrangler.jsonc`, `worker/index.ts`, `scripts/generate-seo-assets.mjs`, `public/_headers` |
| **Database & Auth** | Supabase (`bgbkqxdsjnbsizwkslsr`, `ca-central-1` Canada Central), 41+ RLS-enabled public tables, passwordless magic-link Auth (Google/Apple/Microsoft OAuth UI prepared, awaiting credentials). **Never target deleted legacy Supabase projects.** | `supabase/config.toml`, `supabase/migrations/*`, `src/lib/supabase.ts` |
| **Data Hydration** | Bounded server-side Edge Functions (`TheSportsDB`, `API-Sports`, `OpenF1`, `PandaScore`, manual `Cito` UFC enrichment, dry-run `ics-feed-ingest`). | `supabase/functions/provider-hydrate*`, `scripts/verify-live-data.mjs` |
| **Notifications & Feeds** | Server-enforced `Silbo Fan` gates; Resend domain-restricted outbound transactional alerts; Web Push (`VAPID`); SHA-256 hashed calendar feed tokens. | `supabase/functions/notifications/`, `supabase/functions/calendar-feed/`, `supabase/functions/_shared/ics.ts` |
| **Billing** | Stripe-hosted Checkout & customer portal (`WasFirst` / `Silbo Sports` account). Sandbox lifecycle verified Oct 23, 2026; **public `checkoutEnabled` remains `false`** pending final owner release sign-off. | `src/pages/Pricing.tsx`, `supabase/functions/billing*`, `supabase/functions/stripe-webhook/` |
| **Automated Media Bot & Growth** | Standalone zero-LLM Node 22 ESM pipelines using `sharp` + `text-to-svg` + brand fonts + Postiz REST API (`/public/v1/`). Runs via external cron/Task Scheduler independent of Antigravity. | `scripts/media-bot/*`, `scripts/marketing/growth-engine.mjs` |

---

## 3. Locked Visual Identity ("Channel S")

- **Broadcast Dark (`data-surface="broadcast"`):** Page `#171b18`, Surface `#212622`, Cream Ink `#f4ead8`, Brand Green `#38e57d`, Cyan `#46e8ff`, Export Gold `#ffc24b`, Magenta `#ff4fd8`, Red `#ff5247`, CRT scanlines + authored SVG venue backgrounds (`02`, `04`, `05`, `06`).
- **Program Light (`data-surface="program"`):** Warm paper `#f4ead8`, Ink `#1d1812`, forest-green high-contrast controls, print-friendly tickets.
- **Typography:** `Bungee` (display), `Archivo Black` (headlines), `Space Grotesk` (body), `IBM Plex Mono` (clocks, board labels, channel tags). Local TTFs reside in `public/assets/brand/fonts/`.

---

## 4. Agent Operating Model & Model Allocation

- **Antigravity (Primary maintenance, QA, bot & growth engineering):** Routine bug fixes on isolated branches, Playwright/Vitest/axe regression verification, live data monitoring, zero-LLM sports announcement & roundup bot maintenance, Postiz integration, and deterministic SEO/growth reporting.
  - *Fast/inexpensive model (`flash` / `flash_lite`):* Browser UI sweeps, routine test runs, doc updates, classification.
  - *Balanced coding model:* Bot enhancements, Postiz workflows, routine React/TS fixes.
  - *Strong reasoning model:* Cross-system audits, tricky race-condition debugging, Codex handoff preparation.
- **Codex (Escalation & primary architecture):** Destructive or complex database migrations, multi-provider entity reconciliation, RLS/Auth/billing changes, design-system token overhauls, and production activation decisions. See `CODEX_HANDOFF.md`.

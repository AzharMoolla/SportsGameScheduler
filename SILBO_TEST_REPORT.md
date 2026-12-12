# Silbo Sports — Verification & Test Report

> 12 December checkpoint: new verification and its limitations are recorded in [the current readiness report](docs/releases/2026-12-12-readiness.md). Earlier Antigravity counts below are historical. No new inbox delivery, physical push receipt, off-site restore, live charge or actual Postiz draft submission has been claimed.

**Test Date:** 2026-12-10 to 2026-12-11  
**Branch:** `antigravity/maint-bot-growth`  
**Environment:** Windows 11 · Node.js `v22.19.0` · Vite `8.0.16` · Vitest `4.1.8` · Playwright `1.61.0` · Supabase `bgbkqxdsjnbsizwkslsr` (live read-only verification)

---

## 1. Automated Verification Summary

| Suite / Command | Result | Details |
| --- | --- | --- |
| `npm run lint` (`eslint .`) | **PASS (0 errors)** | Clean across all React/TS source files and new unit test suites (`mediaBot.test.ts`, `growthEngine.test.ts`). |
| `npx tsc -b` | **PASS (0 errors)** | Clean strict TypeScript build across `tsconfig.app.json` and `tsconfig.node.json`. |
| `npm run test` (`vitest run`) | **PASS (37 files / 204 tests)** | Increased from 33 files / 172 tests at baseline to **37 files / 204 passing tests** (+3 race-weekend/watch regression tests, +8 Channel S match notification email-kind tests, +5 TheSportsDB midnight-UTC TBD/ICS tests, +3 AES-256-GCM paid-user backup tests, +9 media-bot/Sharp/Postiz tests, +4 growth-engine tests). |
| `npm run verify:live-data -- --strict` | **PASS (11/11 critical sports)** | 6,250+ upcoming public events verified across 15 active sport lanes (`soccer: 2140`, `basketball: 1205`, `hockey: 984`, `golf: 303`, `handball: 273`, `motorsport: 210`, `esports: 180`, `volleyball: 102`, `american_football: 83`, `rugby: 67`, `cricket: 40`, `baseball: 27`, `snooker: 26`, `combat_sports: 21`, `darts: 9`). 4 optional/seasonal lanes currently have `0` upcoming (`tennis`, `athletics`, `cycling`, `olympic_sports`). |
| `npm run build` | **PASS (`4.68s`)** | Full brand asset generation, 6 SVG venue layouts, `tsc -b`, strict live-data gate, Vite production bundle (`8111 modules`), and `796` static/entity SEO HTML pages + `sitemap.xml` generated. |
| Playwright `smoke.spec.ts` + `alerts.spec.ts` | **PASS (51 passed, 5 platform skips, 0 failed)** | Core routes, 11 primary sport hubs, match-card expansion, light/dark theme switching, desktop venue geometry, mobile venue crops, and alert settings verified on `desktop-chromium` and `mobile-chromium` (Pixel 7). |
| Playwright `fan-plan.spec.ts` + `refresh.spec.ts` | **PASS (28 passed, 0 failed)** | Initially surfaced 2 real bugs (`GlobalSearch` `ArrowDown` skipping option 0 after `Escape`, and `public/sw.js` intercepting `/api/display-country` + 5s cold-load timeout). After Phase 2 fixes (`119460f`), **28/28 pass** across desktop and mobile. |
| Playwright `sign-in.spec.ts` | **PASS (6 passed, 0 failed)** | Provider visibility, Escape focus restoration, and 429 rate-limit diagnostic redaction verified on desktop and mobile. |
| `npm run verify:prod` | **9/15 local env checks** | Static/canonical/OG/headers/WAF checks pass (`ok`). Server-only Supabase Edge secrets (`THESPORTSDB_API_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL`) report unverified locally because local Supabase CLI awaits owner login on the new Supabase account (`AGENTS.md`). Fixed `--output json` array parsing bug in `scripts/verify-production-readiness.mjs`. |

---

## 2. Specialized Browser, Mobile Reflow & Accessibility Audits

### 2.1 Live Production Inspection (`https://silbosports.com`)
- **HTTP & SEO:** `/`, `/robots.txt`, and `/sitemap.xml` all returned `HTTP 200` with zero runtime console errors, complete OpenGraph/Twitter tags, and `Organization` + `WebSite` JSON-LD.
- **Interactive flows verified:** Single-event `.ics` download (no login), `/my-schedule` 4-step `Add to calendar` and 3-step `Download` wizards, interactive timezone switching (`America/Toronto` `10:00 AM EST` -> `Europe/London` `3:00 PM GMT+0`) and `12h`/`24h` clock toggle, `/exports` 25-page EPL Poster Pack generation, and `/pricing` Bank of Canada 5-currency estimator (`Subscriptions open soon` disabled button confirmed).
- **Evidence screenshots:** Captured in `C:/Users/azhar/.gemini/antigravity/brain/23a6a4c0-3cb7-45ec-a3a3-e3d1436f1a27/browser_sandbox/screenshots/` (`step_6_shot_1.png`, `step_16_shot_2.png`, `step_40_shot_1.png`, `step_48_shot_1.png`, `step_53_shot_1.png`).

### 2.2 Independent Mobile `390x844` Reflow Verification
- Tested `/`, `/explore`, `/pricing`, `/sports/soccer`, `/sports/motorsport`, `/my-schedule`, `/exports`, and `/custom-leagues` against built `dist/` (`vite preview`) using Playwright `chromium` (`viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true`).
- **Result:** **8/8 routes measured `winW: 390, docW: 390, bodyW: 390, overflows: false`** (disproving an earlier subagent viewport-state false positive).
- Identified unlabeled `28x28` follow-star buttons inside `SportPage` filter pills -> fixed with explicit `aria-label` in `119460f`.

### 2.3 Full WCAG 2.2 AA `axe-core` Scan (With `color-contrast` Enabled)
- Tested `/`, `/explore`, `/pricing`, `/sports/soccer`, `/my-schedule`, and `/exports` in both `broadcast` (dark) and `program` (light) modes with `['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']` and **without** `smoke.spec.ts`'s `.disableRules(['color-contrast'])` exclusion:
  - **Semantic/ARIA/Keyboard rules:** **0 violations across all 12 route-theme combinations.**
  - **Color contrast (`color-contrast`):** Fixed the active desktop nav link (`2.3:1` in `program` mode -> fixed in `119460f`) and light-mode `/pricing` `.fan-period label.selected` (`src/styles/fan.css`); escalated global muted metadata tokens (`text-ink/45`, `text-paper-ink/40`) contrast tuning to Codex (`CODEX_HANDOFF.md`).

---

## 3. Media Bot & Growth Workflow Live Dry-Run Verification

| Command | Outcome |
| --- | --- |
| `node scripts/media-bot/cli.mjs --mode=events --lookback-hours=72 --limit=3 --dry-run` | Evaluated `393` live `event_change_log` rows -> accepted `11` newsworthy items (`264` low-signal/duplicate items filtered, 8-game NHL hydration burst collapsed into 1 `schedule_drop`), rendered 3 `1200x675` PNG cards in `.cache/media-bot/out/`. |
| `npm run bot:roundup:daily` | Selected 7 balanced multi-sport fixtures (next 24h) -> rendered `roundup-daily-landscape.png` (`1200x675`, `135 KB`). |
| `npm run bot:roundup:weekly` | Selected 8 balanced multi-sport fixtures (Bundesliga, Serie A, NHL, DP World Tour Golf, PDC World Darts, UFC 335) -> rendered `roundup-weekly-portrait.png` (`1080x1350`, `205 KB`, visually verified). |
| `npm run bot:roundup:monthly` | Selected 10 balanced multi-sport fixtures (next 31d) -> rendered `roundup-monthly-portrait.png` (`1080x1350`, `207 KB`). |
| `npm run growth:lint-copy` | Audited 11 `marketing/social-media/` markdown files -> `10/11` clean; flagged duplicate 8-hashtag block in `marketing/social-media/instagram/README.md`. |
| `npm run growth:report` | Generated `.cache/marketing/weekly-report-2026-12-11.md` + `.json` (`6,250` upcoming fixtures, `794` baseline sitemap URLs, `$0.00` API spend). |

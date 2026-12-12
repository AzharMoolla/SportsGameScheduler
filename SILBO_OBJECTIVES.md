# Silbo Sports — Commercial Readiness & Growth Objectives

> 12 December checkpoint: the owner deferred X/Postiz account creation and requested the rest of the groundwork. Code for objectives 1.3–1.6 is prepared; full recovery and deployment are not complete. A gated standalone operations workflow and four utility-guide drafts are now available. Distinguish implementation from activation. See [current verified status](docs/releases/2026-12-12-readiness.md).

**Last updated:** 2026-12-11  
**Primary Objective:** Reach verified commercial readiness for `Silbo Fan` (`US$25/yr` · `US$5/mo`) while operating a self-sustaining, zero-LLM organic schedule-distribution engine that runs independently of Antigravity sessions.

---

## Objective 1 — Close Remaining Pre-Checkout Blockers (Codex + Owner)

- [x] **1.1** Snapshot uncommitted Oct 23 billing/notification worktree safely onto an isolated branch (`c6725aa`).
- [x] **1.2** Fix client-side cross-year race-weekend merging, duplicate `00:00Z` session display, broadcaster fallback bleed (`MLS on Apple TV` / `F1 TV`), `GlobalSearch` keyboard reopen bug, Service Worker `/api/*` bypass, and Worker OG/trace settings (`119460f`).
- [ ] **1.3 (Codex)** Reconcile the 21 duplicate public league groups (`Formula 1`, `NBA`, `NHL`, `MLB`, `NFL`, etc.) into canonical `leagues` rows so follows and calendar feeds cannot split across providers.
- [ ] **1.4 (Codex)** Fix `provider-hydrate` (TheSportsDB) so date-only `00:00:00` responses set `starts_at_tbd = true` (or `starts_at_precision = 'date'`) at ingestion time, protecting live `.ics` feeds and Fan reminder dispatch.
- [ ] **1.5 (Codex)** Self-host `Bungee`, `Archivo Black`, `Space Grotesk`, and `IBM Plex Mono` from `public/assets/brand/fonts/` (removing `fonts.googleapis.com` `@import` in `src/styles/tailwind.css:16`).
- [ ] **1.6 (Codex)** Add 30-day retention cleanup for `public.event_change_log` (`33,028` rows) and automated encrypted export/backup for user-owned tables (`profiles`, `user_follows`, `calendar_feeds`, `alert_preferences`, `custom_leagues`, `fan_subscriptions`).
- [ ] **1.7 (Owner)** Confirm tax collection posture, complete physical-device push receipt check, re-authenticate local Supabase CLI (`npx supabase login`), deploy updated `Legal.tsx` + `worker/index.ts`, and authorize `checkoutEnabled = true`.

---

## Objective 2 — Complete High-Demand Seasonal Sports Coverage (Antigravity + Codex)

- [ ] **2.1 (High priority — before Jan 2027)** Populate `Tennis` (`0` upcoming across 4 leagues) ahead of the January 2027 Australian Open & ATP/WTA Tour opener via verified provider or reviewed `source_targets` ICS feed.
- [ ] **2.2** Establish 2027 schedule-drop watch windows (`competition_instances.schedule_release_expected_at`) for `Athletics` (Diamond League), `Cycling` (UCI World Tour), `MLB` Spring Training, and `FIFA World Cup 2026` lead-up milestones.
- [x] **2.3** Expand static SEO route & `sitemap.xml` generation to all 19 sport hubs (`3f2f487`).

---

## Objective 3 — Operate Zero-LLM Automated Sports Media Bot (Antigravity -> Autonomous Cron)

- [x] **3.1** Ship deterministic event detector, bulk-import collapser, source-confidence gate, semantic deduplicator, correction emitter, and rate/spend circuit breaker (`scripts/media-bot/detector.mjs`).
- [x] **3.2** Ship zero-LLM Sharp + `text-to-svg` graphics pipeline (`1200x675`, `1080x1350`, `1080x1920`) with verified asset cache & vector monogram fallbacks (`scripts/media-bot/graphics.mjs`, `media-cache.mjs`).
- [x] **3.3** Ship shared self-hosted Postiz REST integration with hard `SILBO_BOT_APPROVE_PUBLIC_POSTING` gate and `$0` default API spend cap (`scripts/media-bot/postiz-client.mjs`).
- [ ] **3.4 (Owner approval gate)** Connect self-hosted Postiz channel integration IDs (`POSTIZ_BASE_URL`, `POSTIZ_API_KEY`, `POSTIZ_X_INTEGRATION_ID`, `POSTIZ_BLUESKY_INTEGRATION_ID`), inspect 48 hours of `SILBO_BOT_PUBLISH_MODE=draft` posts in Postiz UI, then approve `SILBO_BOT_APPROVE_PUBLIC_POSTING=true` on OS cron / GitHub Actions.

---

## Objective 4 — Low-Cost Organic Growth & Conversion Measurement (Antigravity)

- [x] **4.1** Ship deterministic anti-slop copy linter, SEO surface auditor, F5Bot discovery pack, partnership research framework, zero-cookie conversion calculator, and weekly Markdown/JSON report generator (`scripts/marketing/growth-engine.mjs`).
- [ ] **4.2** Publish 4 high-intent evergreen schedule utility guides on `/blog` (World Cup calendar sync guide, F1 race-weekend timezone guide, UFC main-card walkout estimator explainer, Community League poster/calendar setup guide).
- [ ] **4.3** Run `npm run growth:report` every Monday via scheduled job to track indexable event pages, bot output/quotas, standby sports, and server-side aggregate conversion rates (`followActivationPct`, `calendarSyncAdoptionPct`, `paidFanConversionPct`).

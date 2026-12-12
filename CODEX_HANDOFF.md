# Silbo Sports — Codex Escalation & Architectural Handoff

**Prepared by:** Antigravity  
**Date:** 2026-12-11  
**Branch containing verified baseline + routine fixes + media bot:** `antigravity/maint-bot-growth`  
**Scope:** Only unresolved architectural, database-integrity, privacy/compliance, design-token, and commercial-activation items that exceed routine isolated maintenance. No repeat discovery is required.

---

## Summary of Branch State Before Codex Work

`main` (`484370e`) had 94 uncommitted modified/untracked files from the Oct 22–23 billing and notification deployment sitting in the working tree. On `antigravity/maint-bot-growth`:
1. `c6725aa` snapshots that exact pre-existing Oct 23 worktree state without alteration.
2. `119460f` applies surgical Phase 2 frontend/worker fixes (cross-season race weekends, duplicate `00:00Z` UI display, `MLS on Apple TV` / `F1 TV` fallback isolation, `GlobalSearch` combobox reopen index, `sw.js` `/api/` bypass, Worker CRT OG image & trace sampling, readiness JSON parsing).
3. `8ea5c15` adds the standalone zero-LLM sports announcement & roundup bot (`scripts/media-bot/`).
4. `3f2f487` adds the deterministic SEO/growth/anti-slop workflows (`scripts/marketing/growth-engine.mjs`) and adds the 9 missing secondary `/sports/:key` hubs to `scripts/generate-seo-assets.mjs`.
5. Follow-up maintenance pass adopts `AGENT_UI_DESIGN_BEST_PRACTICES.md`, fixes light-mode `/pricing` period-toggle contrast + mobile `<16px` input auto-zoom + `tabular-nums` + atomic theme swaps, and upgrades all 8 match notification email templates (`supabase/functions/_shared/email-shell.ts`, `email-template.ts`).

*(Two legacy scratch scripts in the repo root, `.notification-edit.cjs` and `.notification-worker-edit.cjs`, remain untracked on disk so nothing was deleted without owner confirmation.)*

---

## Issue 1 — Database Duplicate Public Leagues Across Providers (Launch Blocker `LB-04`)

### Evidence
Querying `public.leagues` (`is_public = true`, 607 total rows on `bgbkqxdsjnbsizwkslsr`) revealed **21 duplicate `(sport_key, lower(name))` groups**, including flagship leagues:
- **`motorsport` — `Formula 1`:** `73ad74c7-a473-4d0b-921d-7e8771130b63` (`apisports_formula1`) vs `a6d061b4-4500-4040-8988-97d883a7426e` (`thesportsdb`)
- **`basketball` — `NBA`:** `7fd390bc-3565-44df-accc-d0709044f842` (`apisports`) vs `38fc07a2-08ea-4fc9-ab02-f72ee1daf464` (`thesportsdb`)
- **`hockey` — `NHL`:** `dd9ba800-4869-4d79-aa9b-e1adb1f37772` (`apisports`) vs `04bc99e4-9123-4319-b576-c09e6a2b9a20` (`thesportsdb`)
- **`baseball` — `MLB`:** `e7d30a9d-6cdc-4586-8800-eefd14270142` (`thesportsdb`) vs `79831874-7e55-4cc0-89a0-3007df257d8b` (`apisports`)
- **`american_football` — `NFL`:** `b17488a4-3f70-42d3-a39a-89475287af54` (`thesportsdb`) vs `56532587-f612-4f12-9912-126af4ea38a7` (`apisports`)
- **Country-ambiguous collisions in `apisports`:** `basketball::premier league` (3x across Iceland/other domestic leagues), `basketball::nbl` (4x), `basketball::super league` (4x), `esports::esports world cup` (4x in `pandascore`), `handball::superleague` (3x).

### Impact
1. `/sports/motorsport` and other sport hubs render duplicate league pills (`Formula 1` with sessions + `Formula 1` with `"No current schedule"`).
2. A paying `Silbo Fan` user who follows the inactive UUID gets an empty live `.ics` feed and zero reminders.
3. Unqualified domestic leagues named `"Premier League"` or `"Super League"` collide visually unless qualified with `country` (`"Premier League (Iceland)"`).

### Recommended Solution & Constraints
- Introduce a `provider_leagues` mapping table (or `canonical_league_id` self-FK on `public.leagues`) so `apisports` and `thesportsdb` hydrators resolve to **one canonical `league_id`** for `NBA`, `NHL`, `MLB`, `NFL`, and `Formula 1`.
- In a single transaction, repoint `events.league_id`, `competitors.league_id`, `seasons.league_id`, `user_follows.target_id` (`where target_type = 'league'`), and `alert_preferences.target_id` from secondary duplicate rows to the canonical UUID, then set `is_public = false` on retired rows (avoid hard `DELETE` until foreign references are verified).
- Disambiguate country-distinct domestic leagues sharing generic names (`Premier League`, `Division 1`, `Extraliga`, `Superleague`) by appending `country` when `(sport_id, lower(name))` has distinct countries.

---

## Issue 2 — Server-Side Midnight-UTC (`00:00:00Z`) Ingestion Normalization (Launch Blocker `LB-03`)

### Evidence
- **209 of 210** upcoming `motorsport` rows (`provider_key = 'thesportsdb'`, e.g., Formula E `Jeddah ePrix` IDs `babaa1a1-...`, `0c69bbf9-...`, `eecc35cd-...`, `f1f72068-...` on `2026-12-18T00:00:00+00:00`) have `starts_at_tbd = false`.
- Note: Restored project `bgbkqxdsjnbsizwkslsr` does **not** currently expose top-level `starts_at_precision` / `certainty` columns on `public.events` via PostgREST (though `20260612035952_reconcile_calendar_change_log_certainty_taxonomy.sql` defined them before the Oct 7 snapshot restore).

### Impact
- While commit `119460f` fixed `SportPage.tsx` / `raceWeekends.ts` so duplicate `00:00:00Z` weekend clusters render `Dec 18 · Time TBD` instead of shifting to `Dec 17 · 7:00 PM EST`, **server-side `.ics` feeds (`supabase/functions/_shared/ics.ts`) and notification scheduling (`supabase/functions/notifications/`) still read `events.starts_at_tbd = false`** and will emit `7:00 PM EST` previous-day alarms!

### Recommended Solution
- In `supabase/functions/provider-hydrate/index.ts` (TheSportsDB adapter), when raw `strTime` / `strTimestamp` is empty, `"00:00:00"`, or missing an explicit non-zero time while multiple sessions share the same date (or when TheSportsDB provides `dateEvent` without a confirmed `strTime`), persist `starts_at_tbd = true` and `metadata.starts_at_precision = 'date'`.
- Backfill existing future `thesportsdb` rows where `extract(hour from starts_at at time zone 'UTC') = 0 and extract(minute from starts_at at time zone 'UTC') = 0` and multiple league events share that exact timestamp (or `raw` payload lacked time) to `starts_at_tbd = true`.
- Ensure `calendar-feed` emits `VALUE=DATE` all-day VEVENTs (or `[TBD]` summary prefix without false kickoff VALARMs) whenever `starts_at_tbd = true`.

---

## Issue 3 — Unbounded `public.event_change_log` Growth on Supabase Free Tier (`MI-04`)

### Evidence
- `public.event_change_log` currently holds **`33,028` rows** (all `significance = 'notify'`, `source = 'trigger'`).
- `private.capture_followed_schedule_change()` (`supabase/migrations/20261021164128_capture_all_followed_schedule_changes.sql:6-8`) inserts a `new_event` row on **every** public `events` `INSERT`, even when zero users follow that sport/league/team and during bulk seasonal hydrations.
- `DATA_INVENTORY.md` bounds `notification_deliveries` to 30 days and dispatch logs to 14 days, but `event_change_log` has no active retention purge.

### Recommended Solution
1. Add `delete from public.event_change_log where created_at < now() - interval '30 days';` to the existing daily lifecycle cleanup SQL function (`20261008052711_event_completion_and_safe_retention.sql`).
2. Optionally gate `new_event` trigger inserts on whether `exists (select 1 from public.user_follows ...)` **or** retain 7 days of global `new_event` rows for the media bot while purging unfollowed `new_event` rows older than 7 days.

---

## Issue 4 — Self-Host Google Fonts to Close Privacy & Render-Blocking Gap (`LB-05`)

### Evidence
- `src/styles/tailwind.css:16` contains:
  `@import url('https://fonts.googleapis.com/css2?family=Bungee&family=Archivo+Black&family=Space+Grotesk:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;700&display=swap');`
- Every page load triggers cross-origin requests to `https://fonts.googleapis.com` and `https://fonts.gstatic.com` (verified in Playwright `externalOriginsObserved`), which is **not** disclosed in `src/pages/Legal.tsx` (`/privacy`) or `docs/THIRD_PARTIES.md`, and adds a 2-hop render-blocking CSS waterfall.
- `public/assets/brand/fonts/` already contains `Bungee-Regular.ttf`, `ArchivoBlack-Regular.ttf`, `SpaceGrotesk-Bold.ttf`, and `IBMPlexMono-Bold.ttf`.

### Recommended Solution
- Convert those 4 font families to subsetted `.woff2` files under `public/assets/fonts/` (covered by `public/_headers` 1-year `immutable` cache rule!), replace line 16 of `src/styles/tailwind.css` with local `@font-face` declarations (`font-display: swap`), and eliminate external Google Fonts requests entirely (zero privacy-policy churn, faster cold FCP/LCP).

---

## Issue 5 — WCAG 2.2 AA Contrast Token Pass (`MI-05`)

### Evidence
- Re-enabling `axe-core`'s `color-contrast` rule (currently disabled at `tests/e2e/smoke.spec.ts:132`) across 6 core routes in `broadcast` and `program` themes surfaced zero ARIA/structural defects, but flagged:
  1. `text-ink/45` and `text-ink/50` on `10px–11px` uppercase monospace labels (`/explore` card footers, `/sports/*` metadata, footer disclaimer).
  2. `text-paper-ink/40` and `text-paper-ink/55` inside `EventTicket` cream paper rows on `/sports/*`.
  3. `src/styles/fan.css` in `program` (light) mode: `.fan-period label.selected` and `.fan-saving-tag` (`23` contrast nodes on `/pricing`). *(Desktop active `NavLink` contrast was already fixed in `119460f`.)*

### Recommended Solution
- Raise muted metadata utility contrast floors (~`/45` -> `/62` in dark, `/68` in light, and `/40` -> `/65` on `paper-ink`) and adjust `.fan-saving-tag` foreground/background in `src/styles/fan.css` for `[data-surface='program']`, then remove `.disableRules(['color-contrast'])` in `tests/e2e/smoke.spec.ts:132`.

---

## Issue 6 — Commercial Checkout Activation & Paid-User Backup Checklist (`LB-02`)

Before setting `update public.billing_configuration set checkout_enabled = true where id = true;` on `bgbkqxdsjnbsizwkslsr` and deploying `antigravity/maint-bot-growth` to `main`:
1. **Merge, deploy Worker & redeploy `notifications` Edge Function:** Review/remove untracked `.notification-edit.cjs` and `.notification-worker-edit.cjs`, merge `antigravity/maint-bot-growth` into `main`, deploy Cloudflare Worker (`npm run cloudflare:deploy`) so updated `Legal.tsx` (7-day refund terms), `worker/index.ts` (CRT OG cover), `sw.js`, and 19-sport `sitemap.xml` are live, and redeploy `supabase functions deploy notifications` (plus paste updated `supabase/templates/*.html` into Auth templates if desired) so the upgraded Channel S ticket emails are live in production.
2. **Paid-data backup off Supabase Free tier:** Because Supabase Free projects have no automatic point-in-time or daily backups (`DATA_INVENTORY.md:9`), schedule a nightly encrypted dump/export of user-state tables (`profiles`, `user_follows`, `calendar_feeds`, `alert_preferences`, `push_subscriptions`, `custom_leagues`, `fan_billing_*`) to private Cloudflare R2 or encrypted off-site storage before accepting real customer money.
3. **Tennis Q1 2027 hydration (`NF-09`):** Connect or promote an ATP/WTA/Australian Open schedule source (`0` upcoming fixtures currently in `tennis`) before January 2027.
4. **Owner sign-offs:** Tax registration decision (`docs/releases/2026-10-23-billing-acceptance.md`), physical-device push receipt visual check, and Supabase CLI re-login (`npx supabase login`).

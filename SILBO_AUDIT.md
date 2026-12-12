# Silbo Sports — Independent Technical, UX, Data & Commercial Audit

> Current audit (12 December 2026): live Stripe account/prices/webhook/portal verified; five league aliases, time normalization, retention, fonts, contrast, broadcast alert templates and bot safeguards are prepared locally. Both migrations passed independent rollback rehearsals, not production deployment. Existing duplicate events, full recovery, real-device push, tax/release checks and absent tennis fixtures remain open. See [current evidence and release gates](docs/releases/2026-12-12-readiness.md).

**Audit date:** 2026-12-10 to 2026-12-11  
**Audited targets:** Live production (`https://silbosports.com`), Supabase (`bgbkqxdsjnbsizwkslsr`), and local repository (`main` + `antigravity/maint-bot-growth`).  
**Verification Verdict:** Silbo Sports is **architecturally mature and ~90% commercially complete**—its visual craft, Edge SSR/SEO Worker, local-first UX, poster/ICS export studio, RLS posture, and Stripe sandbox billing architecture are genuinely strong. However, independent verification uncovered **specific launch blockers, live data-quality defects, WCAG contrast gaps, and git/deployment drift** that had not yet been resolved.

---

## 1. Executive Classification of All Findings

Every finding is classified into one of the five mandated categories and backed by file references, live database queries, screenshots, or automated tests.

### Category 1 — Launch Blockers (Must resolve before enabling paid public checkout)

| ID | Finding | Evidence & Impact | Owner |
| --- | --- | --- | --- |
| **LB-01** | **Uncommitted production drift on `main`** | `git status` on arrival showed 36 modified and 39+ untracked files from Oct 22–23 (`src/pages/Pricing.tsx`, `supabase/functions/billing*`, `supabase/migrations/20261021*..20261023*`) already deployed to production `https://silbosports.com` without a Git commit, alongside scratch files `.notification-edit.cjs` and `.notification-worker-edit.cjs`. **Mitigated on branch:** snapshotted cleanly in `c6725aa` on `antigravity/maint-bot-growth`; requires final merge to `main`. | Owner / Codex |
| **LB-02** | **Stripe public checkout intentionally disabled (`Subscriptions open soon`)** | Live `/pricing` (`step_16_shot_2.png`) and `GET /functions/v1/billing` return `checkoutEnabled: false`. Per `docs/releases/2026-10-23-billing-acceptance.md`, sandbox lifecycle passed, and **encrypted off-site user-state backup tooling (`scripts/backup-fan-state.mjs`, `npm run backup:fan-state`) is now implemented on `antigravity/maint-bot-growth`**. Live activation awaits only: (a) owner tax/GST-HST decision, (b) deploying staged 7-day refund terms (`src/pages/Legal.tsx:201-205`), (c) physical-device push receipt confirmation, and (d) scheduling nightly `npm run backup:fan-state`. | Owner |
| **LB-03** | **209/210 upcoming motorsport sessions carried unconfirmed `00:00:00Z` timestamps with `starts_at_tbd = false` in DB** | **FIXED IN CODE & MIGRATION ON BRANCH** (`119460f` + `thesportsdb-time.ts` + `20261212080000_fix_midnight_tbd_and_change_log_retention.sql`). Root cause was `provider-hydrate/index.ts:94` returning `tbd: false` whenever `strTimestamp` was present (`"2026-12-18T00:00:00"`), bypassing `strTime === '00:00:00'` detection. Fixed in `provider-hydrate` (preserving real `7:00 PM EST` North American matchups via `strTimeLocal` / `dateEventLocal`), added defense-in-depth in `calendar-feed/handler.ts`, and staged SQL backfill migration (ready for `supabase db push` + `supabase functions deploy provider-hydrate calendar-feed`). | Done on branch (Deploy on release) |
| **LB-04** | **21 duplicate public league groups across providers (`NBA`, `NHL`, `MLB`, `NFL`, `Formula 1`)** | Live DB query of 607 public leagues found duplicate active `is_public = true` rows for `Formula 1` (`apisports_formula1` + `thesportsdb`), `NBA`, `NHL`, `MLB`, and `NFL` (`apisports` + `thesportsdb`), plus 4x `Esports World Cup` and 4x `NBL`. Following the inactive duplicate chip yields empty schedules/alerts for a paying Fan subscriber. | Requires Codex |
| **LB-05** | **Undisclosed third-party browser requests to Google Fonts (`fonts.googleapis.com` / `fonts.gstatic.com`)** | **FIXED ON BRANCH:** Downloaded and verified 12 subsetted SIL OFL-1.1 `.woff2` font files (`Bungee`, `Archivo Black`, `Space Grotesk`, `IBM Plex Mono`) under `src/assets/fonts/` (`src/styles/fonts.css`) and removed the external `@import` from `src/styles/tailwind.css:16`. Verified zero external Google Fonts requests in Playwright (`tests/e2e/refresh.spec.ts`). | Done on branch |

---

### Category 2 — Necessary Fixes (Straightforward defects; fixed on `antigravity/maint-bot-growth` unless noted)

| ID | Finding | Status & Evidence |
| --- | --- | --- |
| **NF-01** | **Cross-season race weekends merged into 370-day cards (`Dec 5, 2026 – Dec 10, 2027`)** | **FIXED (`119460f`)** in `src/lib/raceWeekends.ts` + `src/pages/SportPage.tsx`. `groupRaceWeekends` previously keyed only on `leagueName::weekend`, merging 2026 & 2027 `Abu Dhabi Grand Prix` sessions and failing to split space-separated TheSportsDB session titles (`Jeddah ePrix Qualifying`). Covered by 10 unit tests in `src/lib/__tests__/raceWeekends.test.ts`. |
| **NF-02** | **`MLS on Apple TV` (`"MO"`) shown on non-MLS soccer & `F1 TV` shown on Formula E / NASCAR** | **FIXED (`119460f`)** in `src/lib/watchProviders.ts`, `src/data/watchLinks.ts`, and `src/components/WatchProviderBadges.tsx`. Removed generic `'soccer'` from `apple_mls.sports` and `'motorsport'`/`'f1'` alias bleed from `formula1_tv`, and added explicit `MLS` / `ATV` badge labels. Covered in `src/data/__tests__/watchLinks.test.ts`. |
| **NF-03** | **Sport hub banner rendered `"MATCHES TRACKED"` without a number & counted 48h finished games as `"Upcoming"`** | **FIXED (`119460f`)** in `src/pages/SportPage.tsx` and `src/pages/Explore.tsx` (also fixed `"1 leagues"` singular/plural bug). |
| **NF-04** | **`GlobalSearch` WAI-ARIA combobox skipped option index `0` when reopening after `Escape`** | **FIXED (`119460f`)** in `src/components/GlobalSearch.tsx`. Pressing `ArrowDown` when closed now opens at index `0` instead of jumping to index `1` (which caused `tests/e2e/refresh.spec.ts:7` to navigate to an obscure league instead of `/sports/basketball`). |
| **NF-05** | **Service Worker (`public/sw.js`) intercepted `/api/*` edge endpoints** | **FIXED (`119460f`)** in `public/sw.js` (`url.pathname.startsWith('/api/')` bypass) + aligned `Pricing.tsx` `/api/display-country` timeout to `10000ms`. `tests/e2e/fan-plan.spec.ts` now passes 18/18 across desktop & mobile. |
| **NF-06** | **Desktop active navigation link failed WCAG contrast (`2.3:1`) in `program` (light) theme** | **FIXED (`119460f`)** in `src/app/AppShell.tsx` by placing `bg-primary text-void` directly on the active `<NavLink>` so `tailwind.css`'s light-mode contrast override applies. |
| **NF-07** | **Edge Worker served stale July OG image (`og-cover-2026-07.png`, 165 KB) & lacked trace sampling** | **FIXED (`119460f`)** in `worker/index.ts:35` (`og-cover-2026-07-crt.png`, 251 KB) and `wrangler.jsonc:20-27` (`observability.traces.enabled: true`). |
| **NF-08** | **`verify-production-readiness.mjs` failed to parse `supabase secrets list` output** | **FIXED (`119460f`)** in `scripts/verify-production-readiness.mjs:66-75` by adding `--output json` and array shape handling. (Local CLI still needs owner `npx supabase login` on the new Supabase account.) |
| **NF-09** | **Zero upcoming `Tennis` fixtures ahead of Jan 2027 Australian Open / ATP-WTA season start** | **OPEN (Data/Hydration):** `verify:live-data` shows `tennis: 0 upcoming, 4 leagues` (plus `athletics: 0`, `cycling: 0`, `olympic_sports: 0`). Promote a reviewed ATP/WTA/Grand Slam source or ICS target before January 2027. |

---

### Category 3 — Meaningful Improvements

| ID | Finding | Status & Recommendation |
| --- | --- | --- |
| **MI-01** | **9 active secondary sport hubs omitted from static `sitemap.xml` generation** | **FIXED (`3f2f487`)** in `scripts/generate-seo-assets.mjs` (`baseball`, `cricket`, `rugby`, `volleyball`, `handball`, `cycling`, `snooker`, `darts`, `esports` added to `sportRoutes`), and `?q=` wired in `src/pages/Explore.tsx` (`119460f`) to honor `index.html`'s `SearchAction` JSON-LD. |
| **MI-02** | **Homepage `"THIS WEEK"` ticker badge overlapped scrolling event titles** | **FIXED (`119460f`)** in `src/components/LiveTicker.tsx` (opaque `bg-surface` label container + narrow gradient edge; observed in `step_6_shot_1.png`). |
| **MI-03** | **Missing `aria-label` on icon-only star follow buttons inside `SportPage` filter pills** | **FIXED (`119460f`)** in `src/pages/SportPage.tsx` (`optionFollowButton` and `TeamChip`). |
| **MI-04** | **`event_change_log` unbounded growth (`33,028` rows in 7 weeks)** | **FIXED IN MIGRATION ON BRANCH** (`supabase/migrations/20261212080000_fix_midnight_tbd_and_change_log_retention.sql`): added batched 30-day `public.event_change_log` cleanup (`limit 5000` per daily run) inside `public.cleanup_past_events()`. Ready to apply via `supabase db push`. |
| **MI-05** | **Broad muted-label WCAG 2.2 AA `color-contrast` violations (`text-ink/45`, `text-paper-ink/40`)** | **PARTIALLY FIXED / OPEN (`Requires Codex`):** Light-mode `/pricing` `.fan-period label.selected` contrast was **FIXED** in `src/styles/fan.css` (`[data-paper] .fan-period label.selected`), alongside desktop active nav in `119460f`. Global muted 10px–11px metadata tokens (`text-ink/45`, `text-paper-ink/40`) remain below `4.5:1` and are escalated to Codex. |
| **MI-06** | **Production `sitemap.xml` staleness between deploys** | Static `dist/sitemap.xml` is only regenerated at `npm run build` time; serving `/sitemap.xml` dynamically (cached 1h at Cloudflare Edge) in `worker/index.ts` or running a scheduled SEO rebuild keeps the 600-event sitemap fresh without manual deploys. |
| **MI-07** | **`AGENT_UI_DESIGN_BEST_PRACTICES.md` adoption & shared UI polish** | **FIXED** on `antigravity/maint-bot-growth`: copied `AGENT_UI_DESIGN_BEST_PRACTICES.md` into repo root + linked in `AGENTS.md`; upgraded editable inputs to `>= 16px` on mobile (`text-base sm:text-sm` + `type="search"` / `enterKeyHint`) to prevent iOS Safari focus zoom; added `tabular-nums` to schedule/pricing numbers; added atomic 2-frame transition suppression on light/dark theme toggle; added `overscroll-behavior: contain`, `touch-action: manipulation`, and `@media(hover:hover)` transform scoping. |
| **MI-08** | **Game/match notification email template redesign** | **FIXED** in `supabase/functions/_shared/email-shell.ts` + `email-template.ts` (`docs/previews/emails/*.html`, `supabase/templates/*.html`): upgraded all 8 alert kinds to authentic two-tone perforated Channel S sports tickets, semantic split-flap status pills (`.flap-ok`, `.flap-amber`, `.flap-alert`, `.flap-cyan`), 5-bar signal strip, broadcaster cards, and light/dark/mobile `360px` responsiveness (requires `supabase functions deploy notifications` on release). |

---

### Category 4 — Optional Polish

- **OP-01 (Mobile touch targets & input placeholders):** Several secondary filter pills and header icon buttons measure `28px–36px` tall (below 44px recommendation), and long placeholders truncate on 390px screens (`"Search a team, country, player, drive"` on `/`, `"Search matches, teams, leag"` on `/my-schedule`). *Note: An initial automated browser subagent note claiming 1990px horizontal overflow on `/my-schedule` and `/exports` was independently tested via Playwright `mobile-chromium` (`390x844`, `isMobile: true`) and **disproved**—all 8 core/sport routes measure `docW = 390, bodyW = 390, overflows = false`.*
- **OP-02 (Static timezone text on `/` and `/explore`):** `"America/Toronto local time"` on Home and Explore is static text rather than linking to `/my-schedule`'s interactive `CityPicker`.
- **OP-03 (Instagram launch draft hashtag wall):** `marketing/social-media/instagram/README.md` contains an 8-hashtag block with `#WorldCup2026` duplicated (`growth:lint-copy` flagged; preserved untouched per `AGENTS.md`).
- **OP-04 (Blog depth):** Only 1 published blog post currently exists in Supabase (`blogPublishedCount: 1`); high-intent schedule-release explainers (World Cup 2026 calendar sync, F1 2027 timezone guide, Australian Open draw schedule) will compound organic search traffic.

---

### Category 5 — Escalated to Codex (`Requires Codex`)

See `CODEX_HANDOFF.md` for full SQL/code constraints and implementation blueprints:
1. Canonical cross-provider league deduplication (`NBA`, `NHL`, `MLB`, `NFL`, `Formula 1`, + 16 other groups).
2. Server-side `provider-hydrate` midnight-UTC (`00:00:00Z`) `starts_at_tbd` / `starts_at_precision = 'date'` normalization + `Tennis` feed activation.
3. Bounded 30-day retention purge for `public.event_change_log` (`33,028` rows and growing).
4. Self-hosting Google Fonts from `public/assets/brand/fonts/` (eliminating `fonts.googleapis.com` render-blocking CSS & privacy gap).
5. Global design-token contrast bump (`text-ink/45` -> AA-compliant opacity + `src/styles/fan.css` light-mode `.fan-saving-tag`) so `.disableRules(['color-contrast'])` can be retired.
6. Final `Silbo Fan` commercial checkout activation & Free-tier user-data backup cron.

---

## 2. Competitor Benchmark & `Silbo Fan` Paid Offering Assessment

| Platform | Coverage | Pricing | Calendar Sync & Alerts | Silbo Advantage / Gap |
| --- | --- | --- | --- | --- |
| **Fixtur.es / Fixtured+** | Broad global soccer, F1, NFL, NBA, tennis | Web `.ics` free (donation-supported); App **$2.99/mo or $29.99/yr** | Free anonymous single-team webcal URLs; app adds aggregation & reminders | **Gap:** Fixtur.es gives single-team live webcal URLs for free. **Silbo edge:** Unified multi-sport personal feed + poster exports + custom community leagues + where-to-watch + fight-card segment timing. |
| **FotMob** | Soccer only | **Free** (ad/ecosystem supported) | Free live league/team `.ics` sync & push notifications | **Gap:** Soccer-only fans already get free sync/push on FotMob. **Silbo edge:** Multi-sport households/fans (Soccer + F1 + UFC + NFL + NBA + NHL + Darts + Community Leagues in *one* feed, zero ads). |
| **Sync2Cal** | Sports + TV/Entertainment | Freemium trial; **paid subscription required** to keep calendars syncing | Google/Apple/Outlook sync dashboard | **Silbo edge:** `US$25/yr` (`~US$2.08/mo`) undercuts typical utility SaaS pricing while keeping one-time `.ics`, CSV, PDF, and 2160px Poster PNG exports permanently free without login. |
| **Stanza (Stanzacal)** | Official NFL/NBA/NHL/NCAA team embeds | Free tier capped (~2 calendars); **Stanza+** paid tier | Embedded "Add to Calendar" widgets | **Silbo edge:** Clean ad-free cross-sport board without 2-calendar free lock-in on static exports. |

### Commercial Value Verdict on `Silbo Fan` (`US$5/month` or `US$25/year`)
- **Price point (`US$25/year`) is well-positioned**—impulsive annual pricing (`~$2.08/mo`) for multi-sport fans, while `US$5/mo` serves single-tournament fans (e.g., World Cup month or playoffs).
- **Positioning nuance:** Because FotMob (for soccer) and Fixtur.es (for single-team ICS) offer free single-source feeds, `Silbo Fan`'s strongest conversion wedge is **"One unified, self-healing multi-sport calendar feed + schedule-change/reschedule email & push alerts + custom family/club league reminders — zero ads, zero clutter."**
- **Risk to conversion:** Duplicate leagues (`NBA`/`NHL`/`Formula 1`) and `0` upcoming `Tennis` fixtures directly threaten paid subscriber trust if not resolved before flipping `checkoutEnabled: true`.

---

## 3. Existing Image Export Infrastructure Reuse Assessment

- **Client-side (`src/lib/poster.ts`):** Browser `<canvas>` renderer at `2160px` width supporting Light (warm paper) and Dark (CRT neon) chrome palettes across 4 pagination templates (`story`, `poster`, `compact`, `family`). Ideal for interactive zero-server-cost user downloads, but coupled to browser `HTMLCanvasElement`.
- **Server / Node CLI (`scripts/generate-brand-assets.mjs` -> extended in `scripts/media-bot/graphics.mjs`):** `sharp` (`0.35.1`) + `text-to-svg` (`3.1.5`) + local TTF fonts (`Bungee`, `ArchivoBlack`, `SpaceGrotesk`, `IBMPlexMono`) + traced SVG whistle mark (`public/assets/brand/silbo-whistle-trace.svg`). **Reused directly in Phase 3** to render deterministic `1200x675`, `1080x1350`, and `1080x1920` PNG cards in `<450ms` with **zero headless-browser overhead, zero new npm dependencies, and zero LLM tokens**.

---

## 4. Playbook Section 7 Pre-Launch Gate Summary (2026-12-11)

- **Product truthfulness:** **PASS (Beta) / BLOCKED (Paid Checkout)** until `LB-03` (server midnight-UTC ingestion) and `LB-04` (duplicate leagues) are reconciled.
- **Legal/privacy:** **BLOCKED** by `LB-05` (undisclosed Google Fonts `@import` in `tailwind.css:16`) and pending production deploy of staged refund copy + owner tax decision. No ad trackers or cookies loaded.
- **Security/data:** **PASS (Code/RLS)** — 0 secrets in bundle/Git, hashed calendar tokens, RLS enforced across public tables, Stripe webhook signatures verified. **BLOCKED (Ops)** on paid-user data backup off Supabase Free tier.
- **Accessibility/UX:** **PARTIAL / BLOCKED for strict WCAG 2.2 AA** — keyboard nav, skip link, reduced motion, and 320px/390px reflow PASS; muted text contrast (`MI-05`) needs Codex token adjustment.
- **Design quality & dependency hygiene:** **PASS** — distinctive Channel S broadcast poster craft; zero unapproved or redundant dependencies added.

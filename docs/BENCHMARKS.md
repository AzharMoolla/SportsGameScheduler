# Working efficiently and benchmarking

Owner request (2026-12-15): work as fast, cheaply and reliably as possible, and measure it the
way the Pro Forma sessions do (points per hour, points per million tokens, this run vs last run
vs best).

## Session rules

1. **One batch per fresh session.** A session re-reads its whole context on every reply, so cost
   grows with session length. Check `get_usage` at the start and after each major step. Hand off
   (start a fresh session with a brief) or `/compact` once context passes **40%**; never let a
   session drift towards auto-compact (97%). The 2026-12-14/15 session reached 876K tokens (88%)
   and is the example to avoid.
2. **Plan here, delegate whole tasks.** `implementer` (Sonnet) builds UI, copy, wiring and tests
   from a brief; `checker` (Haiku) runs tests, reads CI and Supabase logs, and searches code,
   reporting only failures. Never delegate migrations, RLS, cron, edge-function or Worker deploys,
   auth, billing or anything touching user data. Read every delegated diff before committing.
3. **Keep output small.** `tail`/`grep` logs; process bulk data with one script that prints only
   the answer; read pages as text, not screenshots; read files by line range.
4. **One full verification per batch, before pushing:** `npx eslint src`, `npx tsc -b`,
   `npx vitest run`, and `npx playwright test --project=desktop-chromium` (CI runs e2e; skipping it
   is how the 2026-12-14 contrast and duplicate-row regressions reached `main`).
5. **Deploy from a clean worktree of `origin/main`**, never from the shared working tree.

## Scoring

- Size every task **before** starting: 1 trivial, 2 small, 3 medium, 5 large, 8 major.
- A task earns its points only when verified: checks green, and confirmed live if user-visible.
  Fixing a regression you introduced earns nothing; record it under regressions.
- At the end of each batch append a row below and report "this run vs last run vs best".
- **Tokens:** `get_usage` reports context tokens, not total billed tokens, so this column is the
  context size at batch end plus the weekly-plan percentage used during the batch. Use it to
  compare Silbo batches with each other, not with Pro Forma's figures.

## Ledger

| Date | Batch | Points | Hours | Context tokens | Plan used | Pts/hour | Pts/M tokens | Regressions | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-15 | Baseline: live-site recovery | 13 | not measured | 876K | not measured | — | 14.8 | 1 (CI red across 3 commits) | Schedule query (5), search (2), watch badges (3), chip spacing (1), backup run + twice-daily (2). Hydration cursor fix deployed but its goal (data health passing) not yet verified, so 0 until it is. One giant session; do not repeat. |
| 2026-12-15/16 | Data pipeline "leave it alone" | 17 | ~4 active (spread over 7 h) | 273K | 83% → 92% | ~4.3 | 62 | 0 | Queue rotation for partial/failing targets (5), hourly cadence + cap 30/day migration (3), stale-league quarantine + media-bot 48 h guard (3), skip settled archive rewrites (3), docs/OPERATIONS.md (2), AGENTS/scratch cleanup (1). Stale upcoming fixtures 454 → 3 of 1,810; manual ops run passed. Not yet scored: two consecutive *scheduled* ops passes and scheduled backups (GitHub cron skipped slots). |
| 2026-12-16 | Programme hand corrections | 6 | ~0.25 | unavailable | unavailable | ~24 | — | 0 | Retrospective estimate, 2 each for snooker, cricket and baseball. Verified 9 live poster and preview assets, CI 49733199726 passed. |
| 2026-12-17 | Programme illustration refresh | 23 | ~0.47 | unavailable | unavailable | ~49 | — | 0 | 20 posters plus social integration and profile headers. CI 49983469363 passed, 176 social layouts, both public banners and all 71 live images verified for cd7b4b7. Includes a session interruption. |
| 2026-12-17 | Soccer follow-through | 2 | ~0.2 | unavailable | unavailable | ~10 | — | 0 | CI 49986815392 passed, 176 social layouts and 71 live images verified for e2caee8. |
| 2026-12-24 | Pipeline resilience and plan limits | 0 until verified | not finished | unavailable | unavailable | — | — | 0 | Corrects the 15/16 December row: the 48 h guard did not cover the daily roundup, and free-plan egress had never been checked (it was over quota). Adds per-source scheduling, record isolation, edge-cached reads, game recovery (PR 14) and publishing rules for small leagues. Score after scheduled operations, social and a measured egress drop. |
| 2026-12-26 | Operations stability follow-up | pending scheduled acceptance and usage measurement | active time unavailable | unavailable | unavailable | — | — | — | Hosted social preview used one 385-row posting-window scan for both destinations. Full operations audit still checked 22,507 public rows and found zero overdue fixtures or upcoming duplicate groups. Backup restored in an isolated database. A 55-minute log sample showed 361 event GETs and 518 preflights from localhost, prompting isolated test server configuration. Request counts describe work performed. Supabase's usage report measures billed egress. |

## Queued batches

2026-12-16 verification update: operations/social review(3) and scoped command/graphic roadmap(2) verified; forgiving search(5) is deployed and automated checks pass, but its final Discord browser typing receipt awaits owner sign-in and remains unscored.5verified points in approximately0.4active hours (~12.5points/hour); previous batch~4.3, best measured~12.5, noting the smaller scope. Context/total billed tokens unavailable through this host tool, so points/M tokens is not reported; account weekly usage1%→3% is shared with concurrent chats and cannot be attributed entirely to this batch. No production regression observed. See releases/2026-12-16-discord-and-operations-review.md for CI, live social receipts and remaining source/timer limitations.

- **Discord bot batch** (owner 2026-12-15; start only once data health is stable). Slash commands such as `/next` only
  find a team when the name is typed exactly. Make team lookup forgiving the way the site's schedule filter was fixed in
  `SportPage.tsx` (commit 477d5e0): normalise accents and case, match each word separately, and offer autocomplete or
  "did you mean" suggestions. The owner also wants the bot expanded: size and scope the feature set with the owner
  before building. Starting points: the Discord command code (signed commands and Fan linking shipped 2026-12-13; see
  `docs/releases/2026-12-14-project-handoff.md`) and the `silbo-discord-setup` workflow.

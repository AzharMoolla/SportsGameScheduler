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

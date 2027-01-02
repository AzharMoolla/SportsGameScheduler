## Current release checkpoint — 13 December 2026

Final X follow-up: owner completed manager sign-in; public Automated by @KingKvmquat label verified. SILBO_X_AUTOMATION_READY=true; live X run49215024991 succeeded and public post2132337449489584175 verified with caption, site link, both graphics and alt text. Daily13:23UTC now includes X and Bluesky. X-pending notes below are historical; preserve the existing durable delivery ledger and do not repost today's roundup.

14 December UTC closeout: public Discord guide/footer/Account installation and management links are live; nine global commands registered. Owner-approved Fan linking and private /status passed in both QA and the independently installed Fruit Bowl server. Programme previews and all ten favicon/app icons verified live. Source9a9849b, Worker a22efd55-93c8-47c2-a165-28aa7018b8d9; final CI49213756480 succeeded (314 units,123 desktop browser passes, one intentional skip); six focused desktop/mobile Discord checks also pass. Final crawl18/18 and data health pass with zero duplicate groups or48-hour errors; warnings remain visible. Runtime audit is clean; tooling advisories remain documented. See docs/releases/2026-12-14-project-handoff.md. Existing subscriptions and automated jobs remain enabled. Server feeds/community administration/dashboard are planned, not delivered. X remains gated pending manager automation label.

This checkpoint supersedes historical pending Google, Windows push and data-cleanup statements below. Owner Google login/account linking and a real Windows server notification/correct-match click are accepted. All live-payment receipts completed. Data health passes: 484 reviewed aliases, zero duplicate groups, zero >7-day stale-live errors and zero 48-hour freshness errors. Twelve-hour and unknown-participant warnings remain visible. Official daily calendars provide 68 tennis tournaments and 92 athletics meetings as date-only entries, not full individual-match coverage. SportsDB v24 prevents exact late-provider duplicates, maintains ordered participant fields and resumes CPU-bounded work without advancing incomplete targets. The real acceptance refresh succeeded with two API calls, eight canonical links, 80 changed rows and zero inserts. Keep existing enabled, budgeted refresh and notification jobs enabled; historical restoration instructions to disable them no longer apply. Public checkout is LIVE following successful final CI49172087812 and production probes; both monthly/yearly buttons and the anonymous sign-in handoff pass. Activated 13 December 2026 at 22:32 UTC under the owner’s existing authorization. See [release evidence](docs/releases/2026-12-13-subscription-launch.md). No additional live payment is needed.

<!-- agent-project-playbook:begin -->
Before public-facing implementation or release work, read and follow
`AGENT_PROJECT_PLAYBOOK.md`. Preserve project-specific instructions and the
user's explicit scope and authorization. Optional tools are selected by need;
this pointer does not enable hooks, tracking, external providers or deployment.
<!-- agent-project-playbook:end -->
<!-- agent-ui-design-best-practices:begin -->
Before creating or modifying user-facing pages, shared UI primitives, styling,
responsive layouts, or HTML emails, consult `AGENT_UI_DESIGN_BEST_PRACTICES.md`
alongside Silbo's Channel S broadcast/programme identity.
<!-- agent-ui-design-best-practices:end -->

## Scheduler context

- React/Vite/TypeScript app with Supabase functions and Cloudflare hosting. Preserve the existing sports poster design.
- Maintain a fan-first, ad-free scheduler. Do not reintroduce ads, affiliate redirects or ticket commissions. The owner has selected Silbo Fan subscriptions; billing, alerts and live feeds are implemented, but public checkout remains disabled while the verified service/recovery gates in `docs/releases/2026-12-12-readiness.md` remain open.
- The previous database and hosting were deleted. New Supabase project: `bgbkqxdsjnbsizwkslsr`; connector and database access verified ACTIVE_HEALTHY in Canada Central; CLI permission still needs the new-account login. Never use the old project as a deployment target or mix a new URL with old credentials.
- Preserve `marketing/` and existing agent configuration. Keep secrets server-side; never print their values.
- Follow the owner's current interface preferences in `docs/DESIGN_PREFERENCES.md` when changing links, motion, navigation or background effects.
- Consult `docs/DATA_INVENTORY.md`, `docs/THIRD_PARTIES.md`, `docs/TOOLING_DECISIONS.md` and `docs/PRE_LAUNCH_GATE.md` for data flows, tool decisions and release blockers.
- Run lint, TypeScript and unit checks for meaningful code changes; use focused browser checks for changed user flows. A build with live-data verification skipped proves compilation only.
- Refresh jobs are enabled and bounded; `docs/OPERATIONS.md` lists every job, its budget, the freshness SLO and the action for each owner alert. Change cadence only through a migration that records the budget maths, and re-check free-plan limits against current official documentation first.

## Working efficiently (owner 2026-12-15)

The repository is public. Keep explicitly private or restricted research payloads outside Git;
closed product-publication gates alone do not prevent public Git export. Before each push, run
`node scripts/atlas/public-export.mjs --staged` against the actual index. Preserve the reviewed
sanitized receipts and private archive hashes. This is a selected-path guard, not a claim that
historical commits were erased or that every source has reuse clearance.

Follow `docs/BENCHMARKS.md`: one batch per fresh session (hand off or `/compact` past 40% context),
plan in the lead session and delegate whole tasks to `.claude/agents/implementer` (Sonnet) and
`.claude/agents/checker` (Haiku), keep tool output small, run lint + tsc + vitest + desktop e2e
once before every push, deploy from a clean worktree of `origin/main`, and score each batch in the
ledger. Data refresh should be sized to actually keep data fresh: the owner prefers a cheap side
project but approves more frequent or smaller, smarter scans when the current budget cannot work.

## Research accounting (owner 2026-12-21)

The current Atlas execution goal is `wiki-v1` in `docs/atlas-wiki-scope.md` and
`docs/data/atlas-wiki-research-plan.json`: reconcile the frozen Wikipedia sport inventory,
then complete sourced, gap-aware sport dossiers and competition/viewing research. The
248 country targets are supporting coverage metadata; do not resume universal country
sport-discovery surveys. Extra local sports are a separate extension backlog. The old
40 follow-ups remain reusable evidence/work definitions, not the new goal denominator.

Before new Atlas research, consult `docs/atlas-research-accounting.md` and the selected
work item in `docs/data/atlas-research-work-register.json`. Reuse its stable deliverable ID.
Link QA, retries, storage and repairs as evidence under that deliverable; do not count them
as additional research completion. Coverage targets, programme outcomes and activity history
are different units and must not be added into one progress total. The worldwide remaining
total is unknown until scoped; version each approved execution denominator rather than
inventing a percentage. Check existing evidence and a meaningful changed trigger before
reopening parked work. Keep output acceptance, question resolution and execution readiness
separate; copying an existing contract or finding an old URL earns no new discovery credit.

# Atlas release tracker

Open [atlas-dashboard.html](atlas-dashboard.html) locally. It is a generated, standalone file with no external scripts, account, analytics or server dependency.

Start in the [work queue](atlas-dashboard.html#work). It orders operations,
scope review, dossier drafting, evidence verification and downstream
release work. The records and past programme totals explain the work
underneath the queue. Use the live counts in the queue for progress toward
the frozen Wikipedia inventory.

## Release inventory · wiki-v1

[Review batches](atlas-dashboard.html#batches) checks for atlas-wiki-iNNN-first-review.json in docs/data for each identity batch in the frozen plan at build time. Invalid receipts stop the build. The next review is the first batch without a receipt in plan order. Expand a reviewed row for its receipt and provisional counts. Unresolved counts include scope holds and required splits. First reviews record coverage and earn no identity or profile credit. The completed WIKI-APP01 entry links to the reviewed route receipt. Search by batch ID, sport, category or provisional status. Expand the heading, archive and cross-batch summaries for the decision counts and links to their required review receipts. The optional atlas-wiki-accepted-research-identities.json adds research-only acceptance and draft evidence counts on rebuild. No research receipt grants production credit. Expand any row for the review instruction and names. The offline queue covers 128 batches across app routes, grouped entries, heading contexts and archive differences. The dossier view uses scripts/atlas/wiki-queue.mjs to list only admitted subjects in their planned WIKI-D packs. Packs needing drafts appear first. Filter by category or draft status and expand a pack for its local Markdown links. Packs without admissions contribute only to the 448-pack planning total. Drafts do not count as verified profiles. Aliases can merge and multi-link entries can split. Exact labels help locate records. They do not establish identity, complete profiles or viewing rights.

The builder reads the reviewed schema 1 files `docs/data/atlas-wiki-baseline.json`, `atlas-wiki-reconciliation.json` and `atlas-wiki-research-plan.json` in that directory. Include all three research-owned inputs and the adjacent `atlas-wiki-app-crosswalk-review.json` receipt when integrating. The adapter checks the reviewed receipt digest and its frozen input hashes. The receipt removes one route batch from the ready queue, leaving 127 first-review batches out of 128. It grants no candidate or profile credit. Only controlled copy, batch IDs, factual names, categories and aggregate counts reach the release view. The queue is read-only. Review adapter and test expectations when scope, approval states or the frozen revision change. Run `node scripts/atlas/build-dashboard.mjs` and `node --test scripts/atlas/dashboard-*.node-test.mjs` to rebuild and check.

## Supporting programme

The objective list comes from [atlas-program.md](atlas-program.md). The committed status and benchmark ledger is [atlas-status.json](atlas-status.json). Run `node scripts/atlas/build-dashboard.mjs` after either file changes. The builder rejects changed objective counts, duplicate IDs, unknown ledger IDs, invalid statuses and verified work without evidence.

In the dashboard, filter or search, choose **Update**, and set `planned`, `in_progress`, `blocked` or `verified`. Verified requires a source URL, release receipt or local evidence path. Browser edits are only a working copy. Use **Export ledger JSON**, replace `docs/atlas-status.json` with that reviewed file, regenerate, inspect the diff and commit. **Import ledger JSON** loads a reviewed ledger into the current browser. This avoids silently treating one person's browser storage as shared project truth.

Benchmark entries in the JSON ledger use `{ "batchId": "Q04", "activeHours": 1.5, "verifiedPoints": 2, "acceptedRecords": 8, "reviewCorrections": 1, "evidence": "docs/..." }`. Enter measured values only. The dashboard shows points per active hour when at least one real timed batch exists. The first research comparison is defined in Q04–Q07 of the roadmap.

The visual structure follows [Microsoft's Power BI dashboard guidance](https://learn.microsoft.com/en-gb/power-BI/create-reports/service-dashboards-design-tips): monitoring KPIs first, detail in a drill-down register. [Awesome Dataviz](https://awesomedataviz.com/) was used as a tool and chart-pattern reference, not installed as an app dependency. The dashboard uses the existing Silbo cream, pine and sunset stripes. Next up lists blocked work first, then active work, then planned objectives in priority order. Select a suggestion to review or update it. The generator validates 133 objectives and 350 estimated points.

## Research scope and history

[Earlier follow-ups](atlas-dashboard.html#research) preserves the 40 historical definitions in `docs/data/atlas-research-work-register.json`. The accepted count and worldwide estimate remain unknown. The register references the existing geographic queue and programme IDs. [History](atlas-dashboard.html#history) covers two recent runs. Only the latest 121 activities have the eight-group breakdown. Choose an objective ID there to filter the register. Only the programme ledger awards points.

Refresh the reviewed public summary in `docs/data/atlas-current-activity-summary-20261220.json` after each accepted checkpoint, then run `node scripts/atlas/build-dashboard.mjs`. The dashboard is a generated file. The activity timestamp comes from that summary. The earlier register timestamp comes from the reviewed work register. Activity IDs must cover the current closed range exactly once. Pending and in-progress work must be separate. Review any new group keys and write display copy in the adapter. The dashboard does not render arbitrary labels, private source bodies or storage records.

The dated 28-question review remains a separate historical snapshot. A source URL group may include policies, failed requests or licences. Document counts measure archived versions. Neither is an event or rights count.

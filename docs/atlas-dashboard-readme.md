# Atlas programme dashboard

Open [atlas-dashboard.html](atlas-dashboard.html) locally. It is a generated, standalone file with no external scripts, account, analytics or server dependency.

The objective list comes from [atlas-program.md](atlas-program.md). The committed status and benchmark ledger is [atlas-status.json](atlas-status.json). Run `node scripts/atlas/build-dashboard.mjs` after either file changes. The builder rejects changed objective counts, duplicate IDs, unknown ledger IDs, invalid statuses and verified work without evidence.

In the dashboard, filter or search, choose **Update**, and set `planned`, `in_progress`, `blocked` or `verified`. Verified requires a source URL, release receipt or local evidence path. Browser edits are only a working copy. Use **Export ledger JSON**, replace `docs/atlas-status.json` with that reviewed file, regenerate, inspect the diff and commit. **Import ledger JSON** loads a reviewed ledger into the current browser. This avoids silently treating one person's browser storage as shared project truth.

Benchmark entries in the JSON ledger use `{ "batchId": "Q04", "activeHours": 1.5, "verifiedPoints": 2, "acceptedRecords": 8, "reviewCorrections": 1, "evidence": "docs/..." }`. Enter measured values only. The dashboard shows points per active hour when at least one real timed batch exists. The first research comparison is defined in Q04–Q07 of the roadmap.

The visual structure follows [Microsoft's Power BI dashboard guidance](https://learn.microsoft.com/en-gb/power-BI/create-reports/service-dashboards-design-tips): monitoring KPIs first, detail in a drill-down register. [Awesome Dataviz](https://awesomedataviz.com/) was used as a tool and chart-pattern reference, not installed as an app dependency. The dashboard uses the existing Silbo cream, pine and sunset stripes. Next up lists blocked work first, then active work, then planned objectives in priority order. Select a suggestion to review or update it. The generator validates 133 objectives and 350 estimated points.

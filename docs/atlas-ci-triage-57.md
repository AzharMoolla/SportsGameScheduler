# CI search triage57

CI attempt2 is genuinely red: 122 passed,1 skipped,1 failed. The keyboard search test remained at the root URL after Enter. Local HEAD matches CI (1e530dd2753ccfab665a4718ec17db29de75e4be); focused serial execution passed all9 tests, including the keyboard case3/3, in26.1 s. This does not clear the CI failure.

The tested modal is GlobalScheduleSearch.tsx, not the older GlobalSearch.tsx. On reopening, retained query/results are visible before a250 msdebounced refetch clears rows. The test can accept those retained rows at line30, then Enter at line31 can encounter the refresh gap; the component navigates only if a selected row exists. This is a specific code-supported candidate, not a reproduced runtime cause. A rapid close/reopen also overlaps animated presence and scheduled focus; no focus defect was proven.

Design should inspect the failed trace or reproduce controlled refetch latency, decide intended result-retention/keyboard behavior, and then align synchronization. Transient row clearing is real UI behavior, so this is not established as test-only flakiness. No source, helper, test or workflow was changed.

Command: npx playwright test tests/e2e/global-search.spec.ts --project=desktop-chromium --workers=1 --repeat-each=3 --reporter=line --output=C:/Users/azhar/AppData/Local/Temp/silbo-atlas-ci57-playwright

Read-only [CI attempt](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/50059810863/attempts/2) log and metadata confirmed the failure independently. JSON records exact evidence pointers, hashes and limits. No HTML regenerated during browser tests, no tracked QA/test/source changes or restoration needed, no API/database write, deploy, job, media, outreach or spend. Interval 2026-12-17T21: 05: 53Z–2026-12-17T21: 07: 26.383Z.

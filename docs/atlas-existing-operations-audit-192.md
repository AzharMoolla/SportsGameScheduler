# Existing operations audit — batch 192

Read-only observation started **2026-12-20 13:47:17 UTC**. Exactly six GitHub API reads through the existing authenticated `gh` profile; endpoints and scalar receipts are in [the JSON receipt](atlas-existing-operations-audit-192.json). No dispatch, rerun, source request, database query, configuration, posting, deployment, activation or spending. Existing jobs remain unchanged. Zero credits; zero baseline change; all new activation flags false.

| Existing workflow | API state | Latest observed run / UTC created → updated | Result and limit |
| --- | --- | --- | --- |
| Operations `451952382` | active | [50622794897](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/50622794897), 20 Dec 12:05:28 → 12:07:25 | success; per-source health remains unverified |
| Social `452773367` | active | [50518721554](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/50518721554), 19 Dec 17:41:04 → 17:42:59 | success; no 20 Dec run observed in latest 100 repository runs; today's public delivery is held |
| Source watch `452870403` | active | [50503329061](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/50503329061), 19 Dec 15:12:03 → 15:12:23 | success; no 20 Dec run observed; individual source findings not inspected |
| Recovery `452049743` | active | [50552077562](https://github.com/AzharMoolla/silbo-recovery/actions/runs/50552077562), 19 Dec 23:10:23 → 23:10:54 | success within 26 hours, approximately 14 h 36 m old by updated_at; archive contents and restoration not tested |

GitHub timestamps describe workflow execution, not fixture or archive event time. The cron declarations are best effort, and an active workflow alone does not prove a timer has fired. The legacy Live Data Monitor is API-active while its local schedule remains commented out; this audit did not enable it or any other job. Current repository variables and live database cron state were outside this bounded check.

The latest operations artifact **17363988915**, `silbo-operations-50622794897`, created **20 Dec 12:07:21 UTC**, was available and not expired. Only allowlisted fields from `operations/data-health.json` were emitted, checked **2026-12-20T12:06:53.747Z**: aggregate `ok=true`, **24,090** public source rows checked, **369** reviewed aliases, **0 upcoming duplicate groups**, **125 unresolved bracket participant findings**, and **1 twelve-hour freshness warning**. The counts object contains no `upcoming-event-not-checked-in-48h`, `stale-live-status`, or `possible-duplicate-fixtures` key. The generator only records populated finding counts; the aggregate result passes, but those warnings remain visible and were not muted.

The aggregate snapshot is not evidence that every source is healthy or complete. World Athletics structured-format recovery, daily ICS jitter resolution and upstream source acceptance remain held without a source-specific receipt. This check neither fetched third-party sources nor probed first-party ICS endpoints. Public fixtures health also does not verify private saved references, notification queue delivery, Auth or backup recovery.

Recent operations failures **50514251390**, **50484422656**, and **50446673747** remain in the observed history. Their causes were not inspected within the six-read budget; later success does not erase them. Today's social delivery and individual-source health remain unverified; no corrective live action was taken.

Local guidance read: `AGENTS.md`, `docs/OPERATIONS.md`, the four existing operations/social/source-watch/legacy-monitor workflow files, and the existing data-health summary generator. A missing local Python launcher prevented that extraction attempt from executing any GitHub request; the sixth read used Node built-ins to inspect the ZIP in memory. No full logs, fixture rows, provider secrets or raw artifact contents were printed or persisted.

# Latest Silbo operations check

Checked December 27, 2026, at 19:47 EST. The [Atlas work queue](atlas-dashboard.html#work) carries the open work.

| Routine | Latest receipt |
| --- | --- |
| Database job scheduler | All 380 recorded executions across active jobs in the preceding 26 hours succeeded. The weekly calendar-candidate job last ran December 21 and was due December 28 at 05:47 UTC. |
| Database HTTP dispatch | All 79 retained responses in the preceding six hours returned HTTP 200, with zero recorded timeouts. |
| Active source refresh | 70 API targets and four published calendar targets. Zero targets with a nonzero failure count and zero more than 12 hours past their due time. |
| Provider worker receipts | All 118 recorded sync results in the preceding 26 hours were successful. The receipts cover API-Sports, OpenF1, PandaScore and TheSportsDB. |
| Fixture audit | The evening active-window audit passed on 2,200 public records with zero duplicate groups and zero quarantined rows. It reported 10 bracket participant placeholders. [Hosted audit](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52178924458) |
| Social | December 27 delivered to both X and Bluesky. The second scheduled run skipped delivery after the ledger confirmed both. [Publishing](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52152700142) · [Retry](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52174307702) |
| Backups | The 20:46 UTC check reported a healthy encrypted archive, 19.08 hours old, and suppressed the routine alert. [Health check](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52169098327) |
| GitHub failures | Two December 27 pull-request CI runs failed. One was a header layout assertion, and one was browser screenshot capture after passing the email presentation assertions. The corrected branches passed their later runs. [Header fix CI](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52115500561) · [Email fix CI](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52129380879) |

## Older fixture backlog

50 older scheduled fixtures were due for their first exact-ID check. Another
11 had an unconfirmed result, 10 of which were due to retry. In the same 26-hour
window, 14 rows still present in the queue recorded an attempt, including 10
now marked resolved. The configured ceiling is four queries per scheduled run,
up to 16 per day across first attempts and retries. Prioritize confirmed
results and keep unsupported outcomes open. Compare the pending and attempted
counts after scheduled runs to distinguish a slow queue from a stall.

The 19:57 EST scheduled API-Sports run produced 21 successful worker receipts
and checked four entries now marked resolved. The first-attempt backlog fell
from 50 to 46. Eleven entries are still unconfirmed and due to retry.

A bounded recovery-only request early December 28 UTC returned four exact-ID
outcomes. Three were confirmed and one was rescheduled on its existing ID.
The first-attempt backlog fell to 42 without a near-term provider scan.

## Backup rollover

The December 28 run uploaded the encrypted daily archive and its weekly
copy from one dump, then verified that the archive was fresh. The recovery
workflow now schedules its first attempt at 00:17 UTC instead of 04:17, with
four opportunities and the same daily dump cap. The earlier first slot
allows more time before the 26-hour freshness warning.
[December 28 backup](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52200737258) ·
[Recovery schedule change](https://github.com/AzharMoolla/silbo-recovery/pull/1)

## Usage

The December 27 Supabase dashboard showed 8.941 GB egress against 5 GB,
2.458 GB log ingestion against 1 GB, and 0.245 GB database size against 0.5 GB.
The cycle ends January 6. Supabase listed January 20 as the restriction date if
the organization remains over quota. Judge the sustained rate from daily
measurements in the next cycle. [Supabase dashboard](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

## Notification dispatch

The 24 hours reviewed on December 28 contained 288 scheduled notification
worker receipts, all with zero materialized reminders, changes, claims or
deliveries. The database held zero channel-enabled preferences and five
historical sent deliveries. The existing five-minute cron now checks for
enabled preferences, unsent deliveries or a missing ordinary receipt for the
UTC day before invoking the worker. It continues to check every five minutes
and keeps one health run on an idle day. Manual diagnostics are separate.

The production predicate passed nine cases, including both alert channels,
queue recovery, UTC rollover, and diagnostic isolation. The 01:55 UTC cron
tick succeeded under the new schedule condition and created zero worker
receipts. This is the first observed idle skip. The reduced worker invocation,
request and RPC counts can be measured over subsequent days. The current
billing totals include usage from before the change.
[Change and hosted CI](https://github.com/AzharMoolla/SportsGameScheduler/pull/32)

The refreshed December 28 usage totals were 8.947 GB egress against 5 GB,
2.459 GB log ingestion against 1 GB and 0.245 GB database size against 0.5 GB.
These differ from the earlier check by 0.006 GB egress and 0.001 GB log
ingestion. The dashboard still shows a January 6 cycle end and January 20
restriction date if over quota. The short interval cannot establish the
long-term rate. [Refreshed usage](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

# Offline audience comparison sidecar

17 December 2026. P12 preparation only. No live selection changes, network request, database access, publisher call or ledger mutation. This pure module is not seven-day acceptance.

`scripts/atlas/audience-sidecar.mjs` computes the existing `scoreNewsworthiness` alongside a separately labelled audience-cohort comparison. It never adds audience values into that score and never reorders a selected list. The baseline call uses the same default event kind derivation as the roundup selector, or an explicitly supplied announcement kind.

Each comparison requires a named study, metric, denominator, market, geographic scope, dated measurement window, review timestamp and expiry. Permission must be explicitly approved with commercial-use approval and evidence. An HTTP(S) source without embedded credentials is required. The competition audience join must also be explicitly approved, with no sport conflict. The current research join proposals are not upgraded by this module.

Only percentage cohorts are supported. A cohort rank is relative to measured entities in that cohort, not a global ranking or prediction for a fixture. Ties retain the same competition rank. A source/metric/population/market/period cannot be duplicated under another cohort ID to bypass contradictory-fact checks. Duplicate entity facts block a cohort even if their values happen to agree.

Provider aliases resolve through the proposed logical competition map. Two NBA provider rows may receive comparisons to the same single NBA audience entity; they do not create two audience measurements or add their fan counts. Event deduplication and canonical saved-event identity remain separate upstream gates. Unknown ICC identity returns null with reasons; no fallback assigns IPL or a generic World Cup.

The normalizer reads the existing review JSON shapes without adding permission, study or date approval. Aggregated survey labels (e.g. NBA plus NCAA) are not converted to an NBA-only measurement. A sport-interest figure is never inherited by a competition or event. The proposed earlier weighted blend is unused; momentum remains unknown.

For GB requests, default geographic scope is national. England-only results require an explicit England-only request and must never silently become a UK-wide score. Expired, future or old reviews are held; default maximum review age is 180 days, independently of measurement dates and explicit validity.

## Verification

`node --test scripts/atlas/audience-sidecar.node-test.mjs` uses an explicitly synthetic approved cohort for positive cases. It checks tied ranks, two-provider alias identity, baseline score preservation, permissions, market/geographic mismatch, expiry, duplicate/conflicting cohort facts, and sport mismatch.

The actual six research cohorts from the two audience review files yield **only null ranks**, as intended: their missing approvals, canonical audience joins, complete study dates or source metadata remain visible reasons. The module does not silently approve them because they have URLs or known numbers.

To prepare a first real dry run, the lead must review and approve an appropriately scoped cohort and competition joins, save a public fixture snapshot with code/config version, then inspect baseline results beside the audience evidence. Seven dated dry runs, regression review and an explicit selection-policy decision still precede activation.

## Daily snapshot audit

The media bot accepts `--audit-snapshot` for a daily portrait run. It stores
the already-fetched public candidates in a timestamped, per-destination
`.cache/media-bot/out/roundup-daily-input-*.json` file
with only the fields used by the selector and cohort join. It records the capture
time, selector configuration, GitHub revision when available, selected IDs and confirmed published IDs
for a newly sent delivery. A preview, draft or previously confirmed delivery has
no newly confirmed published IDs. Collection defaults to off. The workflow
can request it for an individual manual run or for existing scheduled jobs
through a local Toronto expiry date in `SILBO_ROUNDUP_AUDIT_THROUGH`. The audit file uses the existing preview
artifact and its 14-day retention. The switch has no effect on fixture fetches,
selection or delivery. A write failure produces a warning and leaves the
delivery receipt available.

`auditDailyRoundup(snapshot, options)` compares the original published IDs
with the baseline slate calculated from the same input. It returns the eligible
pool's separate audience comparisons and the comparison against the captured
selection. Supply the exact expected source revision to check for code drift.
A synthetic test covers comparison,
date-only filtering and rejection of unrelated IDs or out-of-window fixtures.
The existing selection remains authoritative during the comparison.

The December 26 publication receipt contains the delivered slate and a
440-row health total. Its workflow artifacts did not preserve the original
scoring candidate list, so it cannot satisfy this replay contract. The current
daily candidate fetch also enumerates twelve priority sports. Research into
the long tail must include a verified eligible-event source before a test can
measure whether those events would have been selected. The seven-day acceptance
run remains open.

The first three dates in the Toronto December 27–January 2 audit window now have confirmed public captures for both X and Bluesky. Each capture revision matches its GitHub publishing run. Replaying the selector files from those revisions produced the published seven-item lineup in order on both channels. The audience sidecar found zero rank-eligible measurements for the published items in the Canadian market. Continue the seven-day comparison through January 2. [December 27](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52152700142) · [December 28](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52408054377) · [December 29](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52611074621)

| Toronto date | Public candidates | Eligible | Items published per channel |
| --- | ---: | ---: | ---: |
| December 27 | 261 | 257 | 7 |
| December 28 | 235 | 233 | 7 |
| December 29 | 281 | 280 | 7 |

### Seven-day replay command

Run `node scripts/atlas/roundup-week-audit.mjs CA 2026-12-27 <snapshot-files>`
on the downloaded JSON snapshots from the existing social workflow artifacts.
The command uses seven Toronto calendar days starting with the supplied date.
The market identifies the audience comparison, independently of the calendar.
Pass local snapshot paths as separate arguments. Copies of the same confirmed
snapshot count once. Missing days, preview-only days, conflicting published
captures and changed selection each have their own result state. A successful
baseline replay and a day with comparable audience evidence are counted
separately. The command runs offline and uses existing research permissions
and joins. More common sports and competitions appear in the published slate
only after verified evidence, data coverage and selector policy support them.

### December 27 replay

The first Toronto date had confirmed publications on X and Bluesky. Each
destination replay matched its own seven published fixture IDs. Each snapshot
contained 261 captured candidates and 257 eligible rows. The snapshots were
captured 26 seconds apart and differed in four unselected candidate IDs.
Replay each destination separately so distinct capture times do not register
as a conflict within one destination's week. The seven selected fixtures had
zero approved comparable audience measurements that day. One replayed date
counts toward the seven-day acceptance window.
[December 27 delivery and artifacts](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52152700142)

### December 28 replay

Both destinations captured 235 candidates, with 233 eligible for selection. Each replay returned the same seven newly published IDs in the same order. The capture revision matched the GitHub run for each date. Running the exact selector source from each captured revision independently reproduced the December 27 and 28 results for both destinations. Each destination now has two of seven matching Toronto dates. Zero selected fixtures had an approved audience comparison. The existing capture setting expires after the January 2 Toronto date. [December 28 delivery and artifacts](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52408054377)

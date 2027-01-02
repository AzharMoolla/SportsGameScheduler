# Atlas run benchmark 80 independent QA

Offline review; **0 new points**. Counter arithmetic accepted; clock projection requires the exact corrections below. Producer benchmark and all producer/reviewer receipts remain unchanged.

All 28 receipts (51–79 excluding57, including offline69) and 28 QA receipts exist. Full audit verified214 populated numeric mappings and56 receipt hashes, with zero mismatches. Missing homogeneous counters remain unknown.

|Counter|Sum|Coverage|
|---|---:|---:|
|producerOpens|176|26/28|
|producerQueries|62|27/28|
|qaOpens|63|26/28|
|qaQueries|3|25/28|
|producerExplicitFailedOpenResponses|27|13/28|
|qaExplicitFailedOpenResponses|10|10/28|

Global ledger independently recomputes39 accepted objectives/98 points versus frozen49 38/96: +1/+2 from S07 scoped milestone only. There are zero whole child-question closures, zero benchmark points, and no claim of28 objectives. Frozen96 points is the global baseline, never six-hour throughput. Frozen unique URL groups recompute1630. Snapshot1741 is as-of; mutable index was1753 at QA. Input index hash drift is expected after snapshot; all56 producer/QA hashes match. Unique staging URL groups never equal feeds, providers or operations.

Clock corrections are metadata omissions, not new duration/performance evidence:

|Batch/role|Benchmark pointer|Source file / pointer|Retained value|
|---|---|---|---|
|59 producer|/rows/7/producer/clock/end|docs/atlas-maori-sport-59.json /completedAt|2026-12-17T21:12:43Z|
|59 qa|/rows/7/qa/clock/end|docs/atlas-maori-sport-validation-59.json /completedAt|2026-12-17T21:14:09.004Z|
|60 producer|/rows/8/producer/clock/end|docs/atlas-djibouti-games-60.json /finishedAt|2026-12-17T21:12:06.308Z|
|61 producer|/rows/9/producer/clock/end|docs/atlas-limalama-research-61.json /finishedAt|2026-12-17T21:13:56.070Z|
|62 producer|/rows/10/producer/clock/qualifier|docs/atlas-senegal-watch-62.json /startedAtMeaning|first measured UTC clock; preliminary local instruction reads precede this measurement|
|63 producer|/rows/11/producer/clock/end|docs/atlas-philippine-games-63.json /finishedAt|2026-12-17T21:21:29.495Z|
|64 producer|/rows/12/producer/clock/end|docs/atlas-bahrain-heritage-64.json /finishedAtUtc|2026-12-17T21:20:59.273Z|
|64 producer|/rows/12/producer/clock/qualifier|docs/atlas-bahrain-heritage-64.json /startedAtMeaning|first measured UTC clock after local reads; not total task start|
|65 producer|/rows/13/producer/clock/end|docs/atlas-turkish-wrestling-65.json /completedAtUtc|2026-12-17T21:21:01.316Z|
|74 producer|/rows/22/producer/clock/end|docs/atlas-americas-compilation-74.json /finishedAt|2026-12-17T21:40:56.234Z|

Corrected endpoint coverage: producer16 starts/16 ends,15 paired intervals; QA7 starts/6 ends,6 paired intervals, all out of28. These heterogeneous clocks do not measure complete active effort or provide additive/comparable points/hour denominators. Full active time, billed tokens and cost remain unknown; weekly87→92% is shared account usage without attribution.

Cap provenance stays separate. Producer56 declares4 queries; lead reports proposed2 but cannot establish retained authorization provenance; actual2 complies with both. Producer65 explicitly distinguishes delegated10/4 from proposed8/2; actual2/0 complies. Batch68 proposal8/2 differs from lead-attested delegated8/3; actual7/2 complies. Batch71 proposal5/2 differs from lead-attested delegated8/3; actual7/3 complies. These delegation caps are lead attestations, not independently retrieved tool receipts. Benchmark71 missing producer caps should not imply no delegated cap existed. Batch77 alone has the confirmed +1 overrun:7 operations against6, including2 range reopens over5 destinations.

Batch63 and79 sequencing exceptions remain visible; later reconciliation does not erase discovery order. QA receipt presence means bounded review, not closure or publisher permission. Batch69 is offline; batch75 mixed web/HTTP attempts remain excluded from homogeneous opens; QA55 unrecorded queries are not zero. Frozen49 supports ledger and exact URL comparison only; no controlled speed, cost or parallel-worker advantage is established.

The JSON companion preserves the full numeric pointer audit, all hashes, recalculated totals, exact corrections and cap attestations. No network, services, media, UI, imports or spending; only these two QA files written.

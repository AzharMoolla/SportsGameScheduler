# Openfootball offline JSON fixture pilot — 17 December 2026

The [four-row fixture](data/atlas-openfootball-fixture-01.json) retains unmodified source row values from the community's English Premier League 2026/27 dataset at commit `e6744429ee395bc86f247348c6184bb08d4eb361`. It is a secondary community source, not an official league feed. The repository explicitly dedicates data/schema/scripts under CC0; [permission evidence](atlas-open-calendar-sources-01.md) and the pinned license pointer remain attached. Voluntary attribution: “Data: openfootball/football.json (CC0-1.0)”. No artwork or marks are included.

One GitHub commit-metadata GET established the revision; one pinned source JSON GET supplied four future rows. The entire response was inspected in memory and hashed as UTF-8 decoded text; only four factual rows were saved. Selection: the first four source rows with date lexically after `2026-12-17`, preserving source order. The full-source hash is provenance for that response, not a claim that the reduced fixture hashes to the same value. No additional source requests are needed to run tests.

The [parser](../scripts/atlas/openfootball-parser.mjs) consumes only a local annotated envelope of 1–5 rows. It has no fetcher, CLI side effects, dependencies, database writer, canonical team join or polling job. Every record and batch has `importEligible=false`. Invalid rows retain evidence and enter review; duplicate authored keys invalidate all conflicting records. A score never determines live/finished status. Explicit cancelled/postponed inputs are preserved for review; their tests are synthetic variants, not claims that these fields exist in the real four rows. Missing source status stays `unresolved`.

`authoredKey` is a local, manually retained fixture annotation, explicitly **not an official source UID**. It is never derived from date/time/team labels, never offered to the external identity table, and cannot identify a future source row automatically. A manually annotated reschedule keeps the annotation and changes its payload hash; it produces no update, merge or new-event proposal. Cross-snapshot matching remains unresolved.

Dates and clocks are retained verbatim. The real rows supply clocks without a timezone; no UTC instant is manufactured. `date_only` and `source_local_time_unknown_zone` are distinct, including a real `00:00` clock. Synthetic missing-clock tests do not alter the saved source evidence.

## Existing contracts

The result is deliberately a parser evidence envelope, **not** an `atlas-event-observation.schema.json` observation or an `atlas-source.schema.json` source record. The observation contract requires `source_event_id`, supported status, all reference/chronology fields and a proven timezone/UTC instant for `precision=time`; this source lacks sufficient evidence. Downgrading to date precision would discard the source clock, while inventing a UID or timezone would conceal uncertainty. No adapter is supplied. A later reviewed adapter needs source-document provenance and identity/status resolution, and must preserve the original clock while holding promotion if timezone remains unknown.

Passing these raw results to existing `event-preflight.mjs` returns review, because they have no approved identity or promotion fields. That behavior is asserted. Successful local parsing is neither source accuracy verification nor publication approval. HTML/ICS/PDF objectives remain open; ODbL integration was excluded from this pilot.

## Validation

`node --test scripts/atlas/openfootball-parser.node-test.mjs` passes **9 tests** covering pinned replay; unresolved identifiers; date-only versus unknown-zone clocks; impossible dates/clocks; missing, placeholder and repeated participants; ordered participants; cancellation/postponement; unsupported state; duplicate keys; annotated reschedules; bounded batches and unpinned provenance. Independent review caught malformed raw rows being normalized to an empty object: the parser now retains their exact value and distinct payload fingerprint, with an explicit malformed-row issue. All tests run offline.

The receipt records exact source URL, commit, retrieval timestamp, license pointer and full-response hash. This is a small JSON parsing pilot with explicit held fields, not an enabled connector or completed ingestion objective.

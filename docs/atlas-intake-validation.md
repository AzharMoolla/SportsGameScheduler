# Atlas intake regression receipt

17 December 2026. Local offline validation only. No production reads/writes, migrations, publications or user records involved.

## Current test results

- `node scripts/atlas/run-tests.mjs`: **28/28 passed** (7 event-preflight, 7 globe, 5 observation schema, 3 source reconciliation and 6 refresh planner).
- Tests now use `*.node-test.mjs` so Vitest does not misinterpret Node's test API. The main `npm test` command runs Vitest then this runner.
- Independent synthetic replay confirms stale and future live observations, impossible ISO dates and an unsupported DST fold now return review from main preflight.
- The original seven reported preflight counterexamples also return review; date-rescheduled and reversed-participant cross-source candidates are reviewed without automatic merge.

Tested implementation SHA256:

| File | SHA256 |
| --- | --- |
| event-preflight.mjs | B577DDDAA5482621456DBFCBC0BD015E40615209876EBC239EEC0FED81B173DB |
| globe-payload.mjs | 27C33CCFC75E734B2F1906E51242A4FEB188BB3BAB2599096BE83A42D271775B |
| observation-validate.mjs | 96D94849B281366B5EACE1398EB607C0A0D33D0250831004706E26C24BD284CC |
| refresh-plan.mjs | 127C8427A0640374D8F0E166BD2439E07509B7E10526099162D340AAF93017CA |

These hashes identify the inspected files while other agents continue editing. Later revisions need targeted revalidation.

## Public globe boundary retest

The seven globe tests pass and reject private events from marker/list collections, stale observations, invalid dates, unknown coordinates and inferred live states. Output uses a chosen field list rather than dumping input metadata.

All five historical boundary findings are **fixed** at the current hash, confirmed by direct synthetic replay:

1. Private rows return a null diagnostic canonical ID.
2. JavaScript URLs are rejected; only HTTP(S) source URLs without embedded credentials pass.
3. Arbitrary coordinate evidence is retained for eligibility internally and omitted from public output.
4. Free-text observation timestamps are rejected by strict ISO/calendar validation.
5. Timed local dates are derived from timestamp and zone; contradictory supplied dates are rejected.

These were prototype findings, not observed production leaks. The fixed pure module does not create a live endpoint or authorize publication. A future production query must independently enforce public visibility, canonical identity, rights, privacy and bounded payload projection before invoking this helper. Upstream evidence accuracy, provider licensing and server authorization remain production gates.

## Refresh planner retest

The six planner tests pass. The reviewed source minimum interval is now a hard request floor: daily two-minute jitter applies only to a daily policy cadence whose source minimum is shorter, and never shortens the source minimum itself. This prevents an early daily slot from exceeding an explicitly daily source limit. Remaining day/host/provider/source counters still cap selection; no observation timestamp is advanced by planning.

## Source/observation definition scope

The separate draft-07 schemas and JavaScript validator check typed source/document identity, strict calendar/timestamp syntax, source timestamp bounds, processing chronology, date-only/range/time precision, zone/local/UTC agreement, explicit offset evidence for common DST folds, and permission evidence with schedule-publication scope.

Verified cancellation revisions remain valid when their status evidence is present. `finished` is the normalized completed-event status; observation verification is a separate field. A production-eligible record must pass the approved publication gate. A live state requires its own source observation within 15 minutes, with at most five minutes of future clock tolerance; generic fact freshness cannot substitute for that.

The old guide/source intake schema remains a different version and does not certify the new source/observation contract. No schema alone proves a license, source factual correctness, semantic uniqueness, or production isolation. E03 import acceptance and globe endpoint readiness remain separate from successful definition tests.

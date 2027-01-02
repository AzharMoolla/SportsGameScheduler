# Atlas batch 001 — coverage and research intake

Observed 17 December 2026 at 06:57:55 UTC. Snapshot is read-only production evidence, limited to public events with no custom league and no canonical redirect. Upcoming means scheduled/live starts in the next 30 days; it excludes past-start live events and unknown start dates. It is not a complete data health audit.

## Accepted outputs

- **A01:** [coverage snapshot](data/atlas-coverage-2026-12-17.json) enumerates all 20 sport rows, public league counts, canonical event totals, and near-term events grouped by source, unknown-time flag and 48-hour observation age. Canonical means the stored canonical flag; cross-provider semantic duplicates were not independently re-audited.
- **A06:** the same snapshot finds 1,768 near-term events; 978 link to 348 distinct venues, none of which has both valid latitude and longitude. The other 790 events lack a venue link. No geocoding was performed and no customer data was queried. Coordinates elsewhere in provider metadata remain a possible future source, requiring evidence review.
- **Q01/Q02:** [research record schema](atlas-research-record.schema.json) defines required source evidence, jurisdiction, sport identity, event status, permissions, review state and promotion rules. Sport IDs can remain explicit unresolved candidates. A lead may have no event; that is recorded instead of invented.

All 1,768 near-term rows were observed within 48 hours. This does not prove every source or date is correct. Athletics contributes two date-only near-term meetings; the full indoor feed's 80 meetings extend beyond this window. Leagues are provider catalog entities, not counts of independently reviewed active competitions.

## Ordered execution queue

| Wave | Objectives | Output and completion condition |
| --- | --- | --- |
| 1 — taxonomy and evidence | A02, A03 | Existing More sports labels mapped; Pass 1–3 registry joined with preserved IDs and unresolved duplicates |
| 2 — candidate triage | S01, S02 | 147 schedule leads classified as current/historic/directory/reference/unknown; ranked shortlist with explicit evidence gaps |
| 3 — ten-source review | S03, Q04 | Terms, source authority, actual future event and image/watch leads for ten bounded sources; independent review and measured elapsed time |
| 4 — pilot adapters | C01, C02, C03 | One approved HTML, ICS and PDF trial with saved fixtures, date precision and revision tests |
| Parallel audience desk | P10, P11 | Existing seed observations reconciled to sport/competition IDs and comparable audience cohorts |
| Parallel geography desk | T05, G02 | Place confidence and map eligibility contract; unknown and private places excluded |
| After evidence exists | Q05–Q07, P12 | Agent comparison on held-out sources; social-selection dry run with actual evidence |

For the ten-source pass, select at least one combat source, one women's or para source, one traditional sport, one PDF, and multiple regions/languages. This is a research sample, not an assertion of global representation. Reuse permitted directory lists to reduce calls. Each source's image and watch investigations are separate evidence fields; no usable image or stream is a valid reported outcome.

## Benchmark

Batch wall time is recorded in the status ledger from the start of schema inspection to accepted output generation. It includes tool waits and writing this report; it is not measured human labour or a research-agent comparison. Only A01/A06/Q01/Q02 earn points in this batch. Previous product repairs and roadmap writing do not earn Atlas completion points.

## Next risks exposed

Globe readiness currently depends on confirmed coordinates, not just rendering. Venue names alone may be ambiguous. Date-only meeting shells must retain unknown start times. Popularity seed data needs methodology review before claims or automatic selection. Research-source rights remain unreviewed until S03.

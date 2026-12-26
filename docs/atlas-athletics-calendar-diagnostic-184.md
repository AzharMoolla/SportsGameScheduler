# Athletics calendar diagnostic 184

Read-only diagnostic of application code, 20 December 2026. Zero earned points; no whole-question closure. [Machine receipt](atlas-athletics-calendar-diagnostic-184.json).

The handoff's 16 December failure is historical. At inspected HEAD `5bec37c21f1023d6a64ec53a50196e307c4221c8`, commit `76b28d4cee59156528ebd117b1755e091c1572f4` already supplies the Indoor Tour Flight fallback and two-minute ICS scheduling grace. Reimplementing those changes would duplicate existing work. Current official-source compatibility, deployed versions, scheduled acceptance and event freshness remain unverified.

## Evidence and access boundary

Read AGENTS, project playbook, benchmarks, handoff, source contracts/independent QA75, factual-calendar registry and historical activation migrations before considering acquisition. Prior contract75 holds automated collection/reuse and current payload. No network request was made; no official body, media or restricted corpus was acquired or exported. Existing approved factual-calendar services and budgets were preserved. This diagnostic does not grant new source rights or revoke existing service authorization.

## Worker source contract

`worker/official-calendars.ts:77` accepts legacy `props.pageProps.calendarEvents.parameters/results` or an inline Next Flight script containing `initialData.requestParameters/items`. The current configured indoor source is `/competitions/world-athletics-indoor-tour/calendar-results/index`; it differs from the handoff's landing-page URL. No alternate endpoint was searched or requested.

Both containers require season `2026/27`, group `3677`, 70–150 rows, unique safe-integer native IDs, nonempty names/venues, valid date-only starts and ends, starts from 1 December 2026 through 1 April 2027, nonnegative ranges no longer than seven days. Flight uses `ISOStartDate`, `ISOEndDate`, `venue.displayName`; legacy uses `startDate`, `endDate`, `venue`. Stable UIDs remain `wa-indoor:<native-id>` with official result links. No identity based on approximate date/name matching is proposed.

The ICS renderer preserves `VALUE=DATE`, exclusive end dates and the explicit absence of confirmed sessions/start times. UTC midnight in the shared parser is a date-only storage representation, not evidence of an actual meeting start instant or local timezone. Do not promote these shells to timed heats or matches. Worker acquisition/parsing errors return 503/no-store rather than an empty or guessed calendar; no observation was refreshed here.

The existing fallback is deliberately narrow: exact inline script shape and a complete embedded object are required. No current response was available to establish whether this remains the live shape, whether all pages are represented, or whether count bounds describe completeness. Synthetic tests prove supported structures only. Absent root, truncated or escaped content, wrong group, missing identity, invalid dates and partial/paginated payloads need explicit future acceptance coverage before changing the contract. Do not use script execution or hidden-endpoint discovery to broaden acquisition.

## Daily jitter and four-feed selection

`supabase/functions/ics-feed-ingest/index.ts:36` now considers cadence at least 1440 minutes due two minutes early. The daily boundary is 23h58m; an execution 30 seconds earlier than yesterday is accepted. The code also grants grace to multiday cadences. It has no source-specific minimum interval field; source access floors must remain respected in any future policy.

Selection at line 218 reads at most 50 active targets in ascending priority, filters due targets, then applies the request limit. Historical migration `20261213212856` schedules four daily feeds at 05:31 UTC; the four official targets have priorities 20–23 in the two activation migrations. This avoids the previous limit-before-due starvation and, when all four are due and ahead of candidates, selects all four.

This is conditional fairness, not a reservation: a due higher-priority candidate can displace the fourth official feed; targets beyond the first 50 cannot be considered; equal-priority order is not explicitly stabilized. A tick more than two minutes early can still miss eligibility. An invalid stored check timestamp evaluates as not due. The error path updates the target's check timestamp without refreshing event observations, so failure may defer retry for the cadence. These are code-level residual cases, not claims about current database rows or an observed production incident.

## Verification and next bounded contract

Existing focused suites passed: two files, six tests (`officialCalendars.test.ts`, `icsFeed.test.ts`). Seven additional ephemeral Node assertions used the exact extracted `due` body and synthetic priority rows: grace equality/one-ms boundary, no hourly grace, multiday grace, configured four-feed case, displacement counterexample and invalid timestamp. These checks made no service calls and created no fixture or implementation files. Full release gates and independent QA were not run for this diagnostic.

The smallest useful next task is authorized, bounded current-response verification against the existing configured source, with only minimal structural metadata retained publicly and any restricted body kept private. Establish native identity continuity, season/group, full-page/count meaning, date precision and fail-closed rejection. Inspect deployed Worker/function versions and two consecutive scheduled four-feed receipts before claiming repair accepted. If an actual contract mismatch or selection failure is demonstrated, coordinate one isolated implementation plus independent QA and full release gates with the lead. Candidate scheduling changes must keep caps, deterministic tie ordering, source minimum intervals and a demonstrable bound on service for all four official feeds. No production change, new canonical record, import, publish or deploy is authorized by this document.

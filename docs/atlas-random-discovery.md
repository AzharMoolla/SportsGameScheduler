# Random event discovery — pure data prototype

Research implementation, 17 December 2026. `scripts/atlas/random-discovery.mjs` reads an explicit caller-supplied snapshot and returns one event. It has no endpoint, database connection, account state, UI, marketing effect or follow action.

## Eligibility and bounded input

`discoveryPool(events, options)` accepts at most 10,000 input rows, a finite current timestamp, a 1–720-hour finite window, explicit source availability and optional sport/session-exclusion lists. Oversized input is rejected; it is never cut to the first 500 map markers or silently paginated into a biased sample. The caller must supply the complete intended reviewed snapshot. The prototype cannot prove that an upstream query was complete.

The pool requires a public non-custom event, no private/sensitive venue flag, reviewed canonical ID and sport reference, permitted source reuse, verified identity and confirmed certainty. It applies the existing globe contract to strict source-observation timestamps, public source URLs, scheduled/live status, time precision, future window and recent live-state observation. Unknown coordinates do not exclude an otherwise eligible event: list-only events and map markers participate equally.

Date-only records remain date-only; no kickoff is invented. Live requires an exact-time event plus a fresh live-state observation. A source fetch outage is `source_unavailable`, distinct from a valid source with no eligible rows (`empty`). A source URL in the input is not independently fetched or reverified by this selector.

Duplicate canonical IDs collapse to one event when public output facts agree. Conflicting facts under one canonical ID exclude that ID for review. If any row in a canonical group carries a private, custom or sensitive scope, the entire group is held and its identifier is omitted from diagnostics. Neither exact repeats nor provider aliases can multiply a canonical event's selection chance. The upstream canonical reconciliation remains necessary; this prototype does not discover semantic duplicates with different IDs.

## Two named selection modes

- **true_random:** uniform selection over every eligible canonical event in the full pool. A sport with 90 of 100 eligible events has 90% of the selection probability.
- **sport_balanced_surprise:** uniform draw of an eligible sport reference, then uniform draw among that sport's eligible events. Two sports receive 50% each even if their event counts are 90 and 10. This deliberately changes weighting and is always disclosed in the response.

Region balancing is not implemented. The mode must never be described as region-balanced or as unbiased sampling of all world sports. The intended product may offer both modes with distinct names; Design chat owns those controls.

## Replay, randomness and session state

`pickDiscovery(pool,{seed,mode})` uses a bounded explicit seed, a SHA-256 counter stream and 32-bit rejection sampling. The integer sampler discards values above the largest multiple of the pool size below 2³², avoiding modulo-tail bias. It has a bounded rejection budget.

This is seeded pseudorandom selection, not physical randomness or a security token generator. A caller wanting a new draw supplies a fresh seed; same seed and same reviewed pool reproduce the same result. Pool entries are sorted by canonical ID so input order does not change the selected record.

The optional excluded-ID list is supplied and owned by the caller. The module stores no browsing history, private account data or session identifier. Exclusion changes the eligible pool and therefore the probabilities; after all eligible IDs are excluded it returns empty, rather than silently clearing the exclusions.

Public output is a whitelist with event ID/link, sport reference, title, status, source and timing/precision/place labels. Rejection diagnostics omit private IDs. Coordinates/internal evidence/private notes are not needed to choose an event.

## Invocation

```js
const pool = discoveryPool(reviewedSnapshot, {
  now: Date.now(),
  windowHours: 24,
  sourceAvailable: true,
  excludedIds: previousPublicEventIds,
  sportRefs: []
})
const result = pickDiscovery(pool, {
  seed: 'caller-owned-replay-seed',
  mode: 'sport_balanced_surprise'
})
```

Use the pool produced by `discoveryPool` within the same trusted data boundary. Do not accept an arbitrary client-authored pool as prevalidated. No production endpoint is provided by this example.

## Tests and observed distribution

Run `node --test scripts/atlas/random-discovery.node-test.mjs`. Seven tests cover deterministic replay/input reorder, full 600-row pool inclusion, integer rejection-tail handling, duplicate/private/stale/invalid gates, mixed-visibility duplicate groups, confirmed date-only and observed-live semantics, caller filters/exclusions, source outage, oversize rejection and unknown mode/seed errors.

For seeds 0–9,999 in a synthetic 90-dominant/10-thin pool, the thin sport was selected **986/10,000** times in true_random and **4,994/10,000** times in sport_balanced_surprise. Acceptance tolerances were 850–1,150 and 4,750–5,250 respectively. These fixed-case results detect gross weighting regressions; they do not statistically prove all possible inputs or compare production user outcomes.

## Objective acceptance and remaining work

R01 eligibility, R02 replay/uniform integer draw, R04 caller-owned nonrepeat state and R05 explicit empty/outage behavior are implemented as a tested data prototype. R07 has a deterministic thin/dominant fairness regression. R03's sport-balancing portion is implemented with disclosure; region balancing remains unimplemented. R06's sport/time filters are supported here, while accessibility/language interaction and R08 product funnel measurement remain outside this prototype.

No UI, hosted selector, scheduled fetch, global coverage claim or production rollout is included. Before integration, require a complete reviewed input snapshot, a bounded server contract, canonical fixture tests, source/rights freshness monitoring, and Design chat acceptance.

# Verified geography aggregation — data prototype

G03/G04/G05 data work, 17 December 2026. `scripts/atlas/geography-groups.mjs` aggregates a complete reviewed globe payload with separately reviewed place paths. It has no UI, geocoder, map data, database, network access or coordinate generation.

## Input contract

The first argument is the complete `globePayload` result (markers and listOnly), with `truncated === false` explicitly supplied. Truncated or unknown-completeness input is rejected because it would undercount places. Its strict ISO `generatedAt` must not be future and must be at most 15 minutes old. Callers may lower `maxPayloadAgeMinutes`, never raise it above 15. This prevents a reviewed live payload being replayed hours later merely because its general source observation remains within 48 hours. It does not perform fresh source or live-state validation.

Combined events and place-assignment rows each have a maximum of 10,000. Recheck bounds, public identity, precision, observation freshness and basic upcoming/live time consistency. Do not use this secondary aggregation validator as a replacement for source permissions, canonical reconciliation or fresh live-state gating upstream.

The second argument associates an event canonicalId with up to twenty explicit paths:

```js
{ canonicalId: 'reviewed-event-id', paths: [[
  { kind:'country', id:'reviewed-country-id', label:'Country', parentId:null, verified:true },
  { kind:'region', id:'reviewed-region-id', label:'Region', parentId:'reviewed-country-id', verified:true },
  { kind:'city', id:'reviewed-city-id', label:'City', parentId:'reviewed-region-id', verified:true },
  { kind:'venue', id:'reviewed-venue-id', label:'Venue', parentId:'reviewed-city-id', verified:true }
]] }
```

The example is synthetic. IDs, labels and relationships require external review evidence before being marked verified. Paths must begin with country and may stop at their true precision; they cannot skip unknown parents. A known city without a verified region path remains list-only for this prototype rather than being attached by name. The source-ledger evidence is retained outside this public aggregation input.

Country/region/city names are not identity keys. No prefix, shared spelling, route address or country centroid is used to infer relationships. Each path's parentId must match the preceding node. A place ID with conflicting kind/label/parent facts is excluded from grouping for every affected event until reviewed.

## Counts and multisite events

Every group holds a set of canonical event IDs. An event at two venues in one country contributes one to that country count and one to each venue. Summing venue or country counts may double-count a multisite event, so `countsAreDistinctPerGroupNotAdditive` is always true. Root `uniqueEventCount` counts each accepted event once, independently of grouping.

Exact repeated canonical records collapse. Conflicting public facts under one canonical ID exclude that ID. A record flagged private/sensitive/custom excludes its canonical identity and suppresses that identifier in rejection diagnostics. Unreviewed/private place assignments remain list-only without their labels being exposed.

Every group explicitly has `geometry:'none'`. This is an aggregation surface for drill-down data, not event marker coordinates. A country label never creates a dot at its centroid. Virtual, unknown, route and incomplete-hierarchy events remain list-only unless a separate future contract supports their representation.

## Ordering and readable labels

Items are ordered by local calendar date, then precise instant when both records have exact times, then canonical ID for simultaneous events. Date-only entries appear before timed records on the same date as an explicitly unconfirmed-time category; their ordering does not assert an actual midnight kickoff. No popularity input exists.

Groups have deterministic IDs, kinds, parentId, display label, uniqueEventCount, ordered canonical IDs and readable accessibleLabel. Item labels include title, sport reference and timing or an explicit unconfirmed-time phrase. Design chat owns localized sport display names, navigation, keyboard behavior, grouping presentation and any screen-reader interaction tests.

This ordering is a navigation convention across event-local dates, not a universal chronological timeline across every timezone. Absolute-time timeline views should use a separately specified ordering with date-only records kept outside invented instants.

## Output budgets

Default caps: 500 groups, 100 IDs per group and 500 item/list-only records. Each can be explicitly set between 1 and 1,000. Counts describe the complete bounded input; output slices have `truncated` and per-group `idsTruncated` flags. Clients must not represent a truncated ID list as complete. Rejected input diagnostics remain bounded by the 10,000-row input budget.

## Tests and acceptance

Run `node --test scripts/atlas/geography-groups.node-test.mjs`. Six synthetic tests cover:

- Two venue paths under one country without duplicate country/global counts or invented geometry.
- Stable groups/items under input reordering, duplicate rows and simultaneous start times.
- Unknown/unverified hierarchy and conflicting place facts staying list-only.
- Conflicting event IDs and private rows excluded without private text/ID leakage.
- Truncated/oversized input rejection, explicit output caps and date-only uncertainty.
- Stale/future/malformed/missing payload generation rejection, explicit completeness and caller-tightened freshness.

All pass. This supplies G03's reviewed hierarchical counts/IDs, G04's deterministic simultaneous ordering and G05's readable data labels. It does not provide live geographic coverage, region polygons, map markers, UI accessibility acceptance or a deployed drill-down API.

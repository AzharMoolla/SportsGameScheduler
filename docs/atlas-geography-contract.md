# Atlas geographical precision and public location contract

T05–T07 research contract, 17 December 2026. No geocoder, GPS, database mutation or map UI is introduced. The current `venues` table has id, name, city, region, country, timezone, latitude and longitude; provenance and confidence are not supplied by those values alone. In `ics-feed-ingest`, venue names are upserted on name, so the present ingestion path must not be assumed to resolve globally unique places.

## Represent location at its evidenced precision

| Location kind | Research representation | Globe/list behavior |
| --- | --- | --- |
| Country/territory | Stable named geographic reference, original source label and display convention | Country-level count/region link; no event point at its centroid |
| Subnational region | Parent country reference, region identifier and published name | Region grouping, not a precise event location |
| City/locality | Reviewed city identity plus region/country context | City-level aggregate or explicitly approximate city marker only when centroid provenance and its imprecision are displayed |
| Venue | Reviewed site identity, address/locality and official evidence | Venue marker only with independently supported coordinates at venue precision |
| Subvenue | Field, hall, rink, course or stage within a site | Preserve separate child identity; do not invent separate coordinates if only parent site is located |
| Multiple sites | Event/edition linked to multiple reviewed locations, optionally with subevent membership | Multiple labelled locations or list; no single guessed host-city dot |
| Route/course | Start/finish/checkpoints and route evidence only when published/permitted | Route research remains separate from point-event payload; avoid arbitrary midpoint |
| Virtual/online | Online-only or remote/distributed flag with source | List/virtual category; organizer office and server region are not event venue |
| Undisclosed/unknown | Original source text and reason | List only; no point and no inferred town |

A venue can move or rename. Store aliases with valid periods, official evidence and parent/site relation. An alias is not a global merge key. “National Stadium,” “Sports Centre,” sponsor names and arena abbreviations require locality, organizer and source identity. Two rinks in one complex may be separate subvenues even when their coordinates coincide.

## Coordinate provenance

Every candidate point needs coordinate source URL/document, access date, permitted reuse, asserted precision, entity resolved, reviewer and verification state. Keep the original value/CRS and conversion if used; the public payload uses a reviewed latitude/longitude pair in WGS84 decimal degrees. Require finite numeric values in latitude [-90,90] and longitude [-180,180]; [0,0] is not a missing-value substitute. Bounds alone do not prove location accuracy.

Accept official published venue coordinates or an approved licensed dataset only after identity review. An organizer office address, national headquarters, source server location, country centroid or unreviewed geocoder result cannot become a venue point. Do not infer timezone solely from a broad country: use the actual locality/venue and explicit evidence before converting an event time.

Preserve a source's original town/region text; record normalization separately. If two credible sources disagree, retain both observations with status disputed and exclude the precise marker until resolved. Name-only upserts are a concrete implementation risk for same-name venues. Source-watch checks should also detect off-topic domain content and moved venue pages, not merely HTTP 200.

## Geographic naming and territory convention

Maintain a neutral named geographic ID and separate display label, country/territory code when supported, administrative parent relationship and sporting-jurisdiction relationship. A federation's sporting jurisdiction is not necessarily a sovereign state. Country codes provide routing compatibility, not a political claim or proof of governance.

Where territory naming or parentage is disputed, retain the source's local name and language with provenance; use a reviewed neutral display convention and avoid unsupported sovereignty assertions. Do not silently overwrite regional identities to match one provider. Historical locations may need time-bounded parent references. Geographic IDs and labels need documented dataset licensing before incorporation.

## Public place and privacy gate

Only reviewed public spectator events with permission may disclose precise venue points. Public fixtures are distinct from private custom leagues. Reject private/sensitive venue flags and do not expose participant homes, training locations, restricted cultural sites, youth/private meetings or precise personal movement merely because an organizer page mentions them.

No user GPS or private address is needed for Atlas research. User-selected country/timezone is sufficient for market/date context; local viewing restrictions can link to the official provider's location checker. Never transmit saved private events or customer identity to a public geocoding service. If a public event has a location held back by its organizer, respect that precision rather than reverse-engineering it.

## Worked source check — Silent Ice Center

The parent organization's [official locations page](https://www.silentice.com/locations/) was checked 17 December 2026 and identifies Silent Ice Center at **1515–35 Avenue, Nisku, Alberta**. It separately identifies its head office in Spruce Grove. These are different entities: the office cannot stand in for the arena.

The parent page links `silenticecenter.com`. Search retrieval returned arena descriptions and one postal code, but a direct open in the same research pass returned unrelated clothing-commerce content. This mismatch is an authority/content-integrity warning, not proof of a particular cause. Do not treat the linked hostname or an old search snippet as sufficient current venue evidence. The parent page's postal code also differs from the venue search snippet; leave the postal code unresolved.

Research outcome: a venue identity candidate and official street/locality evidence exist; no coordinate, exact rink, event assignment or public map point is verified. No coordinates were invented or extracted from map embeds. Any forthcoming event at this site still needs organizer/edition evidence and its own public eligibility check.

## Globe payload adversarial review

Read-only checks ran against `scripts/atlas/globe-payload.mjs` using synthetic inputs; findings were sent to the lead for correction rather than modifying that file. After the lead's fixes, an independent rerun on 17 December passed all six maintained Node tests and reran the original failing cases. The table retains the initial observation and current verified state.

| Test | Initial prototype result | Current independent check |
| --- | --- | --- |
| Unknown precision “banana” with a local date | Accepted marker | Fixed: rejected as invalid_precision |
| Date-only 2026-02-30 near March 1 | Normalized by Date.parse and accepted | Fixed: rejected as invalid_date |
| Range starts March 3, ends March 2 | Accepted | Fixed: rejected as invalid_date |
| Fresh live-state observation but start in 1999 | Accepted live marker | Fixed: rejected as unverified_live_state |
| Fresh live-state observation but start tomorrow | Accepted live marker | Fixed: rejected as unverified_live_state |
| Exact time missing timezone | Accepted marker | Fixed: rejected as invalid_time; invalid IANA zone covered by maintained test |
| windowHours NaN / string “24” | Accepted request | Fixed: requests rejected; finite fractional hours remain allowed |
| Private visibility / sensitiveVenue | Rejected | Correct |
| Cancelled status / malformed exact start | Rejected | Correct |
| NaN latitude | List-only | Correct |
| Extra privateNote field | Not emitted | Output whitelist behaved correctly |

Timezone/DST check: two synthetic Toronto starts at 01:30 on 1 November 2026 with offsets -04:00 and -05:00 retain distinct UTC instants (05:30Z and 06:30Z). Both were accepted and sorted correctly. Offset-free local timestamps are rejected by the timestamp pattern. The prototype validates an instant and an IANA display timezone; it does not prove that an input's local-clock text/offset originated from that venue timezone. Keep canonical UTC instants separate from original local source text; the ingestion/review conversion must resolve nonexistent spring-forward times and ambiguous fall-back times before map promotion.

No network request is performed by this pure payload function. An accepted sourceUrl, observedAt or coordinateEvidence value is an upstream assertion, not a fresh verification of the URL or source contents. The Silent Ice domain mismatch above remains unresolved; passing the payload tests cannot clear it. Research confidence fields remain independent of source freshness and live-state observations.

## Acceptance

T05: place-confidence, provenance, coordinate and explicit-unknown fields are defined. T06: multi-site, route, virtual and subvenue handling is defined without false single points. T07: neutral geographic ID/display and disputed-parent conventions are defined. These are contracts; no global venue resolution, political boundary dataset, geocoding implementation or production readiness is claimed.

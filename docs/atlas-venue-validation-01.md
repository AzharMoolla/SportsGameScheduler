# Atlas venue validation follow-up 01

Checked 17 December 2026. Three existing UUIDs retain their exact prior Wikidata coordinate values. **Official identity/address corroboration completed for all three; footprint containment remains unverified for all three.** No production writes, map downloads, images or event-linkage claims.

| Venue | Separate official evidence | Open-map candidate inspected | Result |
|---|---|---|---|
| Little Caesars Arena | [Red Wings arena page](https://www.nhl.com/redwings/arena/) confirms its Detroit street address. | [OSM way 526548805](https://www.openstreetmap.org/way/526548805), identifier previously found on Wikidata | Object page inaccessible; tags and outline unverified. Preserve coarse precision hold. |
| Scotiabank Arena | [NHL member clubs](https://www.nhl.com/info/nhl-affiliates-member-clubs) corroborates Toronto location. | [OSM way 19882585](https://www.openstreetmap.org/way/19882585), discovered through a [third-party venue directory](https://johnmorrisdotca.github.io/kyogijo-stadiums/docs/venues.html) | Object page inaccessible; ID remains a lead, not accepted mapping. Preserve unknown precision. |
| Chase Center | [Warriors official offer rules](https://www.nba.com/warriors/contests-and-promotions/kia-drive-and-score) explicitly locates the arena in San Francisco. | [OSM way 579646390](https://www.openstreetmap.org/way/579646390), previous [third-party map pointer](https://mapcarta.com/W579646390) | Team page resolves the previous official-page rendering blocker; object page remains inaccessible. No footprint validation. |

The JSON records each short official address fact, unchanged full coordinate object, original UUID/QID/revision and unresolved map evidence. Separate official means a team or league source distinct from the arena page; team and venue organizations may share ownership, so it is not an independent survey.

The Little Caesars point remains 42.3412, -83.0549 with source precision **0.012153405702996 degrees**. Scotiabank remains 43.643333333333, -79.379166666667 with precision **null**. Chase remains 37.767833333333336, -122.38738888888889 with precision **0.00002777777777777778 degrees**. No digits or precision metadata were altered. A matching street address does not prove a point is inside the building.

## Policy boundary

[OpenStreetMap copyright guidance](https://www.openstreetmap.org/copyright) identifies structured OSM data as ODbL, requiring contributor attribution and licensing disclosure, with additional obligations for adapted databases. This is separate from Wikidata's structured CC0 records and does not turn OSM outlines into CC0. Attribution for eventual approved use must include **© OpenStreetMap contributors** and a link explaining the ODbL; the exact implementation depends on the use. No OSM geometry was acquired or redistributed in this batch.

The [editing API policy](https://operations.osmfoundation.org/policies/api/) says it is intended for editing rather than read-only projects. This study used public object-page navigation only. All three object pages failed in the web tool; no editing API, Overpass, Nominatim, tile endpoint or alternate download was used to bypass that limitation. Tool failure does not prove deletion, a wrong object or a source policy prohibition; it leaves the primary evidence unavailable.

## Acceptance and remaining gate

Identity follow-ups: 3/3. Chase's official identity blocker: resolved through a rendered team page. Exact footprint checks: **0/3, blocked**. Production-eligible rows: zero. Existing venue-to-event links were not independently inspected. No original coordinate ledger was changed, so its historical Chase limitation remains an accurate account of that earlier pass; this document provides the newer evidence.

Before accepting pins, the lead needs accessible, licensed primary outline evidence or an independent permitted official coordinate source. Point-in-polygon or comparable inspection must then use the actual building outline and record its version and assumptions. Do not use the discovered OSM IDs as accepted mappings, substitute a city center or increase decimal precision. This bounded follow-up provides a completed evidence review with explicit unresolved placement, not a completed coordinate correction.

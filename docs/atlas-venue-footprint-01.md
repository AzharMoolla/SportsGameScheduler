# Atlas venue footprint review 01

Observed 17 December 2026 at 07:52:09 UTC; Overpass database timestamp 07:50:20 UTC. **All three unchanged Wikidata points are inside corresponding named OpenStreetMap building outlines.** This resolves the earlier unavailable-footprint evidence, with source precision and production holds preserved. No event-to-venue linkage was independently checked.

## Permitted bounded retrieval

The [OSMF editing API policy](https://operations.osmfoundation.org/policies/api/) directs read-only work toward Overpass rather than the editing API. [Overpass public-instance guidance](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html) welcomes small queries and distinguishes them from excessive or recurring backend use. One request selected exactly three known way IDs, with a 20-second query timeout and 16 MiB resource declaration. It returned HTTP 200 without a server warning. No retry, alternate server, bulk search, bounding-box scan, geocoder, tiles or maps were requested. This local pilot is not a proposal to make the public instance a production backend.

```overpass
[out:json][timeout:20][maxsize:16777216];
way(id:526548805,19882585,579646390);
out meta geom;
```

The JSON records the actual request URL and returned object versions, timestamps, node IDs, full coordinate arrays and tags. Editor account IDs and names were omitted because they are unnecessary for geometry provenance. No map media was downloaded or displayed.

| Venue | Retrieved object | Version / object modified UTC | Ring nodes | Name / building / QID match | Source point comparison |
|---|---|---|---:|---|---|
| Little Caesars Arena | [way 526548805](https://www.openstreetmap.org/way/526548805) | v7 / 2024-08-20 20:38:47 | 74 | All match; building=yes, Q18154984 | Inside |
| Scotiabank Arena | [way 19882585](https://www.openstreetmap.org/way/19882585) | v54 / 2026-07-19 20:49:52 | 53 | All match; building=yes, Q406972 | Inside |
| Chase Center | [way 579646390](https://www.openstreetmap.org/way/579646390) | v9 / 2026-02-03 00:30:45 | 67 | All match; building=yes, Q15262098 | Inside |

Each way repeats its first node at the end, has a complete finite coordinate array and is tagged leisure=stadium. The street/city tags agree with the official identity evidence from the preceding validation batch. Scotiabank's website and Wikipedia tags still use its former name; those stale alias tags were retained and do not replace the official current name. The older Little Caesars edit timestamp is an explicit freshness limitation, not proof of a recently surveyed outline.

## What the comparison establishes

The script tests the nominal CC0 P625 coordinate against the retrieved OSM way ring using deterministic planar longitude/latitude ray casting. Boundary handling uses an explicit epsilon. Six synthetic checks cover interior, exterior, edge, vertex, concavity and reverse winding. These small local rings do not cross the antimeridian. The method does not handle multipolygon holes or independently validate every topological property; it is a comparison against these three mapped building-way outlines.

No coordinate was replaced, rounded or assigned greater accuracy. Little Caesars retains precision **0.012153405702996 degrees**; Scotiabank retains **null**; Chase retains **0.00002777777777777778 degrees**. A nominal point inside a mapped outline corroborates the building identity and placement, but does not improve its source resolution, establish a surveyed location, identify an accessible entrance or prove that any particular event occurs there. The OSM wikidata tags are useful identity joins, not proof that the coordinate sources are independent.

## License separation

[OSM licensing guidance](https://www.openstreetmap.org/copyright) applies ODbL to the retrieved geometry. Attribution is **© OpenStreetMap contributors**, with the [ODbL 1.0 license](https://opendatacommons.org/licenses/odbl/1-0/) and copyright pointer retained in JSON. Geometry and OSM-derived comparison results remain explicitly marked ODbL; the file is mixed provenance and must not be relabeled wholly CC0. Existing structured Wikidata coordinates retain their separate CC0 provenance. No arena media or text license is inferred from either dataset. Future public use must implement attribution and assess applicable database-sharing obligations.

## Reproduce without network

From the repository root:

```powershell
node scripts/atlas/venue-footprint-check.mjs --self-test
node scripts/atlas/venue-footprint-check.mjs
```

Results: six synthetic containment checks passed; all three UUID joins preserve the exact original coordinate objects; name/QID tags match; all three saved polygon comparisons reproduce inside. `--fetch` performs a fresh single request only when deliberately invoked; ordinary validation uses the saved receipt.

Acceptance: concrete research placement review complete for three cases, replacing the prior primary-geometry blocker. All rows remain production-ineligible pending the lead's review of source precision, alias dedup, refresh/attribution handling and update scope. No source status ledger, original coordinate record, production data or artwork changed.

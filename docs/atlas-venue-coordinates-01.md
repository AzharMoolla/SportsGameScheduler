# Atlas venue coordinate evidence pilot 01

Checked 17 December 2026. Ten existing venue UUIDs preserved from `docs/data/atlas-venue-location-candidates.json`; **zero production writes or independently verified event-to-venue links**. Coordinates are research candidates for arena buildings, never city centroids or visitor entrances. The JSON retains full source values, claim IDs, references, ranks, revision IDs, retrieval timestamps and revision-specific retrieval URLs.

## Rights and method

[Wikidata licensing](https://www.wikidata.org/wiki/Wikidata:Licensing) releases structured item data under CC0. This does not license arena website text, logos, photographs or calendars. [Data access guidance](https://www.wikidata.org/wiki/Wikidata:Data_access) documents bounded entity retrieval; three sequential API operations were used: nine discovered items, one Chase name search, then a final ten-item receipt including revision metadata. No geocoder, paid service, bulk export, image or calendar extraction was used.

[Globe-coordinate documentation](https://www.wikidata.org/wiki/Help:Data_type#Globe_coordinate) defines latitude/longitude with an assumed WGS84 system and a source-resolution precision parameter. Every retrieved claim uses Earth Q2. Precision is retained exactly; null is unknown, not a guessed decimal accuracy. Datum interpretation comes from that datatype, not a surveyed accuracy statement for these buildings.

## Observed matches

Numbers below are shortened for readability; JSON preserves full retrieved values. Country is corroborated by item P17 (Q30 United States; Q16 Canada), alongside the official venue address or location.

| Snapshot venue | Official identity/location evidence | Actual item | Latitude, longitude | P625 precision degrees / caveat |
|---|---|---|---|---|
| Capital One Arena | [601 F Street NW, Washington DC](https://www.capitalonearena.com/plan-your-visit/directions-parking) | [Q223240](https://www.wikidata.org/wiki/Q223240#P625) | 38.89805556, -77.02083333 | null; former MCI/Verizon Center |
| Scotiabank Arena | [40 Bay Street, Toronto, Ontario, Canada](https://www.scotiabankarena.com/plan-your-visit/getting-here) | [Q406972](https://www.wikidata.org/wiki/Q406972#P625) | 43.64333333, -79.37916667 | null; former Air Canada Centre |
| Crypto.com Arena | [1111 S. Figueroa Street, Los Angeles](https://www.cryptoarena.com/plan-your-visit/directions) | [Q186080](https://www.wikidata.org/wiki/Q186080#P625) | 34.04305556, -118.26722222 | null; former Staples Center |
| Ball Arena | [Denver arena, formerly Pepsi Center](https://www.ballarena.com/arena-information/about-ball-arena/) | [Q795470](https://www.wikidata.org/wiki/Q795470#P625) | 39.74861111, -105.00750000 | null; excludes nearby transit station |
| TD Garden | [100 Legends Way, Boston Massachusetts](https://www.tdgarden.com/plan-your-visit/directions-parking) | [Q432105](https://www.wikidata.org/wiki/Q432105#P625) | 42.36638889, -71.06222222 | 0.0002777778; distinct from demolished Boston Garden |
| Delta Center | [301 S Temple, Salt Lake City Utah](https://www.deltacenter.com/) | [Q82294](https://www.wikidata.org/wiki/Q82294#P625) | 40.768333, -111.901111 | 0.0001; former Vivint/EnergySolutions names |
| Little Caesars Arena | [2645 Woodward Avenue, Detroit Michigan](https://www.313presents.com/venue/little-caesars-arena) | [Q18154984](https://www.wikidata.org/wiki/Q18154984#P625) | 42.3412, -83.0549 | **0.012153405703: coarse, hold exact placement** |
| American Airlines Center | [2500 Victory Avenue, Dallas Texas](https://www.americanairlinescenter.com/plan-your-visit/directions) | [Q463345](https://www.wikidata.org/wiki/Q463345#P625) | 32.79055556, -96.81027778 | null; distinct from former Miami AmericanAirlines Arena |
| Chase Center | [1 Warriors Way, San Francisco California](https://www.chasecenter.com/plan-your-visit/transportation/) | [Q15262098](https://www.wikidata.org/wiki/Q15262098#P625) | 37.76783333, -122.38738889 | 0.00002777778; official search snippet only; opened page iframe-only |
| State Farm Arena | [1 State Farm Drive, Atlanta Georgia](https://www.statefarmarena.com/arena-information/quick-facts) | [Q1123297](https://www.wikidata.org/wiki/Q1123297#P625) | 33.75722222, -84.39638889 | null; former Philips Arena, distinct from State Farm Stadium |

Nine official rendered pages support the corresponding physical venue identity; Chase remains a candidate pending readable official confirmation. The snapshot's event counts are copied reference counts only. No listed event's date, organizer or actual location was independently checked here.

Six P625 claims omit precision and seven have no references. Of the three referenced claims, the references are Wikimedia import provenance, not independent coordinate surveys. Little Caesars Arena's unusually coarse resolution is retained and held; decimal digits in its latitude do not override that source limitation. All ten need map/footprint review before public pin acceptance. No entrance or accessibility navigation accuracy is claimed.

State Farm searches surfaced several alternate/redirected QIDs; the API receipt confirms Q1123297. Chase search also returned unrelated buildings and organizations, which were rejected by city/type. Scotiabank's official page presents two differing postal codes; neither was staged. These limitations remain explicit rather than silently resolved.

## Validation and next gate

Offline validation confirmed ten distinct snapshot UUIDs, ten distinct QIDs, all coordinate ranges valid, all Earth globe values, all revision receipts present and zero import-eligible rows. Full precision values and source claim references are in `docs/data/atlas-venue-coordinates-01.json`.

Next bounded work: inspect the arena footprint against a permitted open map source, independently improve the coarse/missing precision evidence, confirm Chase's official rendered address, and check venue aliases against all existing venue rows before any approved update. Preserve UUIDs; do not create replacement venues or assert event linkage from matching names. This batch completes evidence collection for ten candidates, not production coordinate acceptance. No dashboard, source policy ledger, artwork or live data was changed.

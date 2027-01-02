# Initial sport and jurisdiction gap matrix

17 December 2026. [Snapshot](data/atlas-gap-matrix-2026-12-17.json) contains 214 sport × raw league-jurisdiction rows across 89 jurisdiction strings. Four rows have unknown jurisdiction. Of the 214 rows,103 have no scheduled/live event in the next30days at that observation. A zero can reflect seasonality or missing coverage; it is not proof that no real events exist.

The matrix counts 1,765 upcoming public canonical events attached to public leagues at its timestamp. The earlier snapshot counted1,768; these are separate live observations with different start-of-window times and intervening provider refreshes. A subsequent read-only check found no upcoming canonical rows without a public league. Do not subtract the two snapshots to assert a source failure or a duplicate cleanup.

League country is **competition jurisdiction**, not necessarily an event's location. A national league can play abroad; a global tour can visit many places. Current raw strings include provider naming variants and global/unknown labels. No raw string is silently converted into an ISO code or a geographic coordinate.

Women's, mixed, adult, youth and para classifications are currently unknown in this aggregate because no trusted structured eligibility join was established. Do not infer category from a name, photo, athlete or presumed sport demographics. The missing category dimension is itself a measured data-management gap. A04 remains in progress until source/edition category and actual event-place evidence can be joined without fabrication.

Next pass: combine reviewed taxonomy candidates, preserved directory pairs and confirmed competition identities; retain “directory presence only” separately from future fixture support. Then add source-defined category and event-place dimensions. Use canonical event IDs for counts, preserve aliases and detect cross-source overlap before interpreting research as new coverage.

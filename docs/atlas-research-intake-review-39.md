# Offline intake admission review39

**Accepted for the bounded schema2 research-lead projection. No defects found in this admission scope.** The explicit whitelist now has42 snapshots:39 regional, Bhutan and the independently reviewed Guernsey/Fiji33 profiles. It produces853 observations,848 URL groups,827 primary rows and26 supplemental rows. These are projection counts, not provider, event or objective completions.

Independent checks passed:

- All13 focused tests passed, including the actual Fiji publisher/permission case.
- Fresh pure projection equals the saved output; reversed input order produces identical output; schema validation passes.
- All48 raw and48 Git-filtered hash assertions match the receipt:42 snapshots, four implementation/schema files and two identity registries. All six implementation/identity SHA256 assertions and the output SHA256 also match.
- All4,731 projected raw claim pointers resolve to the exact original JSON value.
- Both new profiles retain30 primary rows. No document-level country is inherited; their event-location claim arrays are empty and verified locations remain null. Fiji's30 `publisherJurisdiction` claims remain source claims. Its30 `permissions` claims and Guernsey's30 `rights` claims retain exact pointers and values.
- Across all853 rows, authority remains unverified, permission status unknown, allowed uses empty, verified event location null, and production/import/publication gates false.

There are **14 newly admitted rows with unknown evidence tiers, containing nine distinct unmapped status strings**. These include stale/redirect/reobservation/PDF-text labels and failed/shell/placeholder labels. They remain exact raw claims; no substring guess upgrades them. Unknown therefore does not mean inaccessible, and a producer's readable-sounding label does not independently establish readability or authority.

Static builder inspection found no fetch/network client, database importer or production writer. Its two output writes are the research projection and receipt; its Git subprocess calls only `hash-object`. The whitelist is explicit, with no glob discovery. This review ran focused tests and read-only in-memory probes, and did not execute the writer entrypoint or edit producer data, datasets, schema or implementation.

The projection intentionally handles source leads rather than importing profile fixture observations or coverage matrices. Publisher jurisdiction is not event country, a retained rights statement is not permission clearance, and URL identity is not provider or canonical-event identity. No country completion, connector activation, canonical merge or production acceptance follows. Exact input/output receipt hashes, unknown-row pointers and validation counts are saved in the JSON review.

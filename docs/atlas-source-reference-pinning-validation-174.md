# Independent source reference pinning validation — 174

Result: **pass**. The focused Node suite passed 6/6; 12 fresh independent control groups passed. No code or producer edits were made.

The controls exercised reorder and earlier insertion, duplicate/missing identities (including unrequested duplicate rows), exact whole-byte SHA and pointer identity, whitespace sensitivity, Buffer/Uint8Array equivalence and bounded subviews, copying and later mutation, divergent snapshots, schema/identity failures, malformed UTF-8 and BOM rejection, fixed no-echo errors, the exact 32 MiB limit and oversized rejection, invalid/sparse/duplicate requests, shared buffers, and absence of URL/provider/original-ID/nested-reference/old-position fallback.

Three existing public IDs from the 172 correction receipt resolve against one locally read public source-index Buffer. Its SHA-256 is `2069c225d345fe7c820def4d6d9d343d549f873aa6480158de1f83bc4f870ca4`; the paired pointers are preserved in the JSON receipt. Parsing, independent SHA comparison and pointer-to-ID checks used those same bytes. This is an as-of local snapshot check; later source-index changes require new pinning. No public source rows or private payloads were printed.

Static capability review found the helper imports only Node crypto, performs synchronous in-memory lookup and hashing, and has no fetch, filesystem, database, source-index write or canonical-promotion path. Successful output contains only schemaVersion, sourceIndexSha256 and sourceId/pointer references. The helper does not validate unrelated source-row payload fields or establish publication readiness.

No producer integration, import, deployment, network, UI, media, jobs or spending occurred. Baselines are unchanged. Activation, production/import/publication eligibility remain false; canonical IDs remain unassigned and earned credit is zero. The sanitized QA receipt is eligible for public Git review. Full repository/release gates remain the lead's responsibility.

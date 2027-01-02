# Offline source reference pinning — 174

Batch 172 QA found three old array positions paired with a newer source-index hash. Stable source IDs had survived the index rebuild; positions had shifted. The correction receipt is `docs/data/atlas-judo-source-pointer-correction-172.json`.

`scripts/atlas/pin-source-references.mjs` provides the synchronous, dependency-free `pinSourceReferences(bytes, requestedSourceIds)` function. Supply one Buffer or Uint8Array containing the entire selected source-index snapshot. The helper copies it once, then parses and hashes that same copy. It never reads or rereads a file. The 32 MiB limit applies before copying. Shared memory buffers are rejected.

```js
import {pinSourceReferences} from './scripts/atlas/pin-source-references.mjs'
const pins = pinSourceReferences(snapshotBytes, selectedStableSourceIds)
// pins: {schemaVersion: 1, sourceIndexSha256, references: [{sourceId, pointer}]}
```

The caller must choose stable IDs, retain the chosen snapshot through its own approved archive process, and use this result's hash and pointers together. There is no pointer-input API or fallback to URL, originalSourceIds, nested references, or a previous position. Rebuilding the index requires pinning against the new snapshot; an existing pin continues to describe its original bytes. No source bodies, URLs or research payloads are returned.

The supported identity projection is schemaVersion 1 with a sources array of objects whose sourceId matches the index builder's `atlas-url-` plus 20 lowercase hexadecimal digits. Other row fields are ignored, not validated for publication readiness. Every row's identity must be valid and unique, including unrequested rows. Requests must be a nonempty array of valid unique IDs; duplicates are explicitly rejected. Successful output preserves request order. Missing identities, malformed JSON/UTF-8, unsupported structure and oversized input fail with fixed error codes; error messages never include caller values or JSON parser excerpts. Input must be UTF-8 JSON without a BOM. The SHA-256 covers every supplied byte, including whitespace.

Focused validation: `node --test scripts/atlas/pin-source-references.node-test.mjs` passes six tests using synthetic data only. Coverage includes earlier insertions and reorder shifts, pointer identity checks, exact byte hashes, snapshot/file divergence, subsequent input-buffer mutation, missing/duplicate/invalid IDs, forbidden fallback identities, sanitized parse errors and size bounds. Independent QA remains required before acceptance; the lead owns full repository gates.

This helper addresses provenance consistency only. It does not establish country coverage, country rights, reuse clearance, availability, source freshness or entity identity beyond exact sourceId lookup. No producer integration, source-index mutation, canonical/provider/event creation, database access, network access, jobs, hooks, deployment or spending is included. Activation and publication/import/production eligibility remain false; earned credit is zero.

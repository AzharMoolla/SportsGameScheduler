# Independent intake v2 review

Reviewed 17 December 2026. Recommendation: **fix the negative-collection override before accepting the general intake contract**. The current completed snapshots remain suitable for this offline, held review aid; no present archived supplemental row was incorrectly promoted by this defect.

## Reproducible finding

**INTAKE-V2-01 — explicit positive evidence bypasses a negative collection (medium).** In `scripts/atlas/research-intake.mjs:35–39`, collection-based uncertainty applies only when evidence claims are absent. Consequently, a contradictory producer marker can classify a held, failed or unopened check as readable without a review issue.

In-memory reproduction (no file or network operation):

```js
researchIntake({documents: [{
  file: 'fixture',
  bytes: JSON.stringify({held_checks: [
    {url: 'https://example.test', status: 'readable'}
  ]})
}]}).observations[0]
// evidence.tier === 'readable'; issues === []
```

The same result occurs for `held_or_failed_checks`, `failed_destination_checks`, `failedExploratoryAttempts`, `unopenedPathways`, `unopened_search_only` and `unopened_direct_links`. Every eligibility flag still remains false, permission unknown, authority unverified and verification status producer_claim_only; this is an evidence classification defect, not a production permission bypass. Preserve both the raw positive claim and collection provenance, but apply the collection's conservative tier or mark the conflict unknown with an issue. Add a regression covering positive claims in negative collections. No producer files were edited by this reviewer.

## Verification

- All eight focused Node tests passed; syntax checks passed for producer and test file.
- Independently inspected the actual first record and collection keys of 04a, 05c and 07b: snake-case evidence_status, evidenceMode and inspectionStatus shapes respectively. The existing tests exercise their foreign event claim, unread PDF and Barbados index-ID mismatch cases.
- All 12 explicit completed 04a–07c inputs passed the draft-07 schema check using installed Ajv with format validation disabled; URI shape remains constrained by the producer normalizer and schema pattern. Part 08 is outside the whitelist; no discovery or inclusion was attempted.
- Reversing the complete supplied document order produced a deeply identical report. An additional campaign-parameter/case/whitespace normalization probe reused the index ID ahead of the core ID, retained both original IDs and flagged the conflicting producer ID.
- Every one of the 189 observations retained all three false eligibility flags, producer_claim_only verification, unknown permission with no allowed uses, unverified authority and null verified event location. No readable/inspected supplemental rows exist in these current snapshots.
- Counts independently reproduced: 168 primary lead rows, 21 supplemental checks, 189 observations and 189 URL groups. Three 05b unopened pathways lacking a URL were rejected with explicit issues; no parent or prose URL was invented. The 21 checks decompose into 04a failed 2, 05a failed 4, 06a held/failed 7, 07a held 6 and 07c failed 2.

## Boundaries

This review proves local projection behavior for archived bytes and selected malformed/contradictory fixtures. It does not verify source truth, current access, publisher authority, reuse permission, provider novelty, event coverage or production readiness. No network, database, application, source index, ledger, queue, package or Git mutations occurred, and no combined projection dataset was saved. Only these review Markdown/JSON files were written. Application/browser checks are outside this isolated offline-tool review.

## Resolution addendum — 17 December 2026

INTAKE-V2-01 is resolved in the reviewed producer revision. Independent reruns of the original positive-marker reproduction across all seven negative collections now return conservative collection tiers, preserve the raw readable claim and emit `evidence_collection_conflict`. All nine focused tests and both syntax checks pass. An initial correction recheck found the new issue code absent from the schema enum; the lead added it, and all seven corrected conflict outputs then independently passed schema validation.

The full 12-snapshot archived projection again passes schema validation and reversed-input determinism with unchanged 168 primary / 21 supplemental / 189 total counts and three missing-URL issues. All 189 observation safety constants remain intact. **Final recommendation: accept the local offline intake v2 contract within the documented held-prototype boundaries.** The original defect and its reproduction above are retained as review history; they describe the pre-fix implementation, not the current result. No production eligibility or source-verification acceptance is implied.

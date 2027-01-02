# Independent exact-offer blackout QA105

**HOLD: three current-live edition-window bypasses remain.** Zero points/credit; every production/import/publication/promotion/social gate remains false. Producer105 and historical96/103 receipts were not edited.

All **17/17 exact103 cases** match producer105's full returned objects, including **11/11 preservation controls**. Independently reran **46/46 focused node tests**. Another **25 independent mutations** pass: missing/nonnested identity, private/stale/failed/foreign assertions, content/subject/subnational/legal/service validity, ambiguous multioffer, and same-label distinct provider/service/package/destination. Same URL with a different package survives; renamed exact offer stays blocked. Existing announcement/directory effective filtering and unknown aggregation regressions pass.

A separate wrongful-block search found an ordering defect. On the exact103 renamed-same-offer fixture (query17December), an official blocked announcement with future18–19December event dates, expired15–16December dates, or malformed start date still produces **unavailable/zero destinations**, suppressing the valid clear offer. Without that block the clear offer verifies. The identical notice with blackoutStatus clear instead resolves announcement_future, expired or held respectively. Exact synthetic inputs/outputs and the normal-annotation controls are in JSON findings.

The blackout branch accepts its tuple and continues before the later official-announcement edition-date validation. Exact identity does not make an ineffective or malformed live-edition restriction current. The notice must be held/unknown or scoped to its evidenced live window before becoming an effective block; conflicting evidence need not be resolved in favour of availability. This is an acceptance blocker, not merely a new assertion about real-world rights.

Input/code hashes, read-only a57a4e5 baseline hashes and full outputs are in [the packet](atlas-watch-offer-scope-validation-105.json). Current resolver matches producer105 hash232b6131f91b2457806c7a486aa5df03c8d6668736565351cb76dd22303d3155. No network, full desktop, external rights/login/playback, UI, DB, jobs, media, accounts or spending occurred. Only this validation pair was written; no implementation, producer, index or Git writes. Total token cost unknown.

## Revision2 independent review — 2026-12-20T10:34:50.366Z

**Prior three edition-window findings resolved; effective QA remains HOLD for a newly reproduced malformed legal-window bypass.** Initial findings and hashes remain intact in this packet's revision history.

Matched revision2resolver/test hashes; independently reran48/48node tests,17exact replays/11controls,25prior mutations, three repaired cases with unchanged clear-annotation controls, and seven extra boundaries. Missing local context, start-only/end-only/reversed/empty edition dates cannot block the valid clear offer. Inclusive same-day dates still block. A future-live restriction does not suppress independently scoped replay.

Two additional synthetic cases on the unchanged103renamed-same-offer input remain wrong: blocked row `legalRightsEnd: ''` or `legalRightsStart: 0` is accepted as `verified_blackout`, suppressing the valid clear offer (unavailable/zero). Both are supplied nonnull malformed timestamps. The rights-window branch enters on nonnull presence but uses truthiness to validate each value, allowing falsy invalid values to skip validation. This guard predates105; inherited code remains relevant to105's explicit source/window acceptance contract. Reject/hold invalid supplied legal timestamps before accepting a restriction; conservative uncertainty is acceptable.

Exact inputs/outputs are retained in JSON revisionHistory[0].newFindings. No implementation/producer/index/Git writes, network, UI, DB, media, jobs, accounts or spend actions. Only QA105pair updated; zero credit and all activation gates closed.

Revision2 extended type audit: both legal-bound fields tested with false, NaN, zero, empty string, array, object and null (14 cases). False/NaN/zero/empty string wrongly permit blocking; arrays/objects are already rejected. Null correctly retains unspecified optional-bound semantics. NaN is preserved as an explicit ephemeral override recipe, never serialized as a misleading null. This shares the same truthiness root cause; no separate implementation scope is proposed.

## Revision3 independent acceptance — 2026-12-20T10:41:10.478Z

**PASS for bounded offline105behavior. Both earlier functional HOLD stages are resolved; prior findings/hashes remain preserved. All production/import/publication/promotion/social gates stay closed.**

Independently passed50/50focusednode tests,17exact full-output replays/11controls,25prior mutations, all five recorded functional findings and seven earlier edition controls. Both legal fields were tested with eight malformed types on clear and blocked rows:32combinations, each alone and with a valid alternative (64executions). All malformed notices are held with invalid_rights_window; a valid alternative survives. DirectNaN ran in memory without JSON-null coercion. Ten optional/order/expiry controls preserve null/absence, inclusive start, exclusive end and reversed/equal-window rejection.

QA receipt correction: revision2's extended audit accidentally deleted the empty-string legalRightsEnd field from a referenced finding input; its explicit field/value descriptor and actual output stayed correct. Revision3caught this replay mismatch. The old object remains historical, and a complete derived replay restored from its field/value descriptor is now stored in revisionHistory[1].resolvedFindings. This was a checker receipt defect, separate from the now-fixed resolver. Initial105receipt is unaffected.

Current resolver/test/producer hashes and effective acceptance are pinned in JSON revisionHistory[1]. No further functional bypass was found in this bounded review. External provenance, full adapter/aliases/market coverage and production integration remain held. Zero credit/network/spending; costunknown. Only this QA105pair updated.

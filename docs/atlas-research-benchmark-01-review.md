# Independent source-triage benchmark adjudication 01

17 December 2026. Review of the frozen ten-URL sample and completed lead/delegated outputs. Raw answers were not rewritten. This is an independent adjudication within the same agent team; it is not a human ground-truth study or external audit.

## Integrity and measurement checks

The recorded sample hash matches SHA-256 of compact `JSON.stringify(sample.sample)`: `5c54ac8884f1492d41a610535129400db453e0eafe85a18a688015ab28b11dce`. Both outputs cite it and preserve the same ten unique IDs and exact URLs. All result classification values conform to the frozen enumerations. Publication/import flags remain false.

Both started after the sample froze at 08:11:32.550Z. Lead timestamps 08:11:49Z–08:12:33.107Z yield **44.107 seconds**; delegated timestamps 08:11:45Z–08:12:57Z yield **72 seconds**. Their reported bounds both contain ten primary page openings plus one follow-up, using three web tool calls. Those are recorded tool/page operations, not measured underlying HTTP requests.

The records describe same inherited model runs, but do not pin exact model revision, harness/tool snapshot, latency conditions or complete serialized page bodies. Root had prior Atlas context; the worker was fresh. Different context and source responses limit causal interpretation. Wall time is not active human labour, billed-token use or compute cost.

## Raw agreement and semantic adjudication

| Field | Exact raw agreement | Meaning |
| --- | --- | --- |
| sourceClass | 9/10 | Only Qazkokpar differs; accessible content differed |
| futureDateStatus | 6/10 | Four disagreements include ambiguous rubric semantics and accessibility |
| permissionStatus | 10/10 | All unresolved; this is conservative consistency, not proof ten permissions were established |

The futureDateStatus definition must refer to **sporting-event dates**, separately from document edition, dataset revision, copyright, eligibility birth year and site branding dates.

| Source | Raw difference / evidence | Adjudication without changing raw answers |
| --- | --- | --- |
| P3-SRC-0007 Ghana Scrabble | Both saw a parked/auction page; root future state unresolved, worker no_date_evidence | No sporting-event date was evidenced in readable parked content. “Unresolved authority” and “no event-date evidence” are separate fields, so both uncertainty statements are compatible. Normalize semantic event-date status to no_date_evidence for future rubric design, not a retroactive worker win. |
| P3-SRC-0017 Mauritius pétanque | Root no_date_evidence, worker historic_only; both identify a 2024 administrative directory | Directory publication year is not a historical fixture. For event-date triage, no_date_evidence is the better defined meaning. Worker explicitly noted metadata-only evidence, so this is a classification-rubric mismatch rather than fabricated event evidence. |
| P3-SRC-0034 Korean dataset | Root no_date_evidence, worker historic_only; dates concern registration/modification | Same correction: retain dataset freshness dates in a document-metadata field; no sporting fixture has been established. Broad reuse label remains unverified because both encountered inaccessible policy detail. |
| P3-SRC-0047 Qazkokpar | Root could not access; worker saw a self-described federation demo with demonstration statistics | The worker's evidence supports a self-presented homepage classification, not independently verified federation authority. Root has no page text to classify. A single independent open here also failed; source/tool variability remains unresolved. Do not automatically score this as either model's error. |

The other six event-date answers agree exactly. No reviewed row establishes an explicit future fixture. That is useful triage: prior source labels and filenames are insufficient for calendar integration.

## One independent source check

One additional primary web open was made to [qazkokpar.kz](https://qazkokpar.kz/); retrieval reported inaccessible via the tool. No retries, alternative domain search or media operation followed. This is **one reviewer tool call / one reviewer page operation**, recorded separately from either arm's 11 operations. It cannot disprove the worker's earlier readable response, establish a compromised domain or verify the site's authority.

Raw sourceClass `authority_homepage` should mean the page's claimed role. It must never be converted into verifiedAuthority=true. A demo banner, official-looking title or federation name requires independent identity/context evidence before production source approval.

## Recommendation

Use deterministic source URL identity, immutable input snapshots, duplicate reconciliation and replayable document extraction first. Bound agents to source-role/currentness/permission triage, with an explicit evidence pointer and unknown states. Keep a separate document-date field and event-date field, plus claimedRole versus verifiedAuthority.

Run a subsequent held-out comparison with pinned prompts, exact model/tool versions, retained permitted page evidence, repeated trials and an independent scoring rubric. If comparing human-led work, actually time a human reviewer and include correction/review burden. Report accepted records per source call and correction rate before proposing token savings.

The lead run completed this small pass sooner, but this sample does not establish a method winner, research accuracy ranking, billed-cost advantage or expected production throughput. All ten permissions remain unresolved; inaccessible/parked/demo pages stay held. **Q04's human baseline is not accepted or completed by this smoke test.** No new research objective points are awarded here.

## Acceptance

PASS for sample integrity, ID/URL/bound accounting and transparent limited comparison. PASS for conservative non-promotion. INCOMPLETE for independent source authority, complete permissions, event-currentness ground truth and reproducible model-cost benchmarking.

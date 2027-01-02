# Explainable sport affinity — plan 310

Offline research/data plan, 20 December 2026. **Zero earned points; production, import and publication false.** No rules were freshly verified and no affinity edge is accepted. Existing 133 milestones / 350 programme points remain unchanged; research stays open-ended. Hard stop: 20 December 2026, 23:59:25 UTC, without extension. Design chat owns interface work.

The owner examples are hypotheses: cricket/baseball, rugby/American football and polo/water polo. Separate rugby union/league and relevant formats before comparison. Lexical overlap alone cannot establish affinity. The complete [JSON contract](atlas-sport-affinity-plan-310.json) includes every field, dependency and gate.

## Reconciled contracts

- [AGENTS.md](../AGENTS.md): Public repository and scope precautions.
- [docs/BENCHMARKS.md](BENCHMARKS.md): Size before work; verified points only.
- [docs/atlas-global-expansion-method.md](atlas-global-expansion-method.md): Open-ended queue and conservative reconciliation.
- [docs/atlas-taxonomy-review.md](atlas-taxonomy-review.md): Routes/families/discipline/formats and unresolved aliases.
- [docs/atlas-geography-contract.md](atlas-geography-contract.md): Sporting jurisdiction distinct from geography; no name-based joins.
- [docs/atlas-random-discovery.md](atlas-random-discovery.md): Preserve true_random and disclosed sport_balanced_surprise.
- [docs/atlas-audience-identity-join.md](atlas-audience-identity-join.md): Separate audience cohorts, editorial scores and unknown facts.

## Graph and provenance

Use reviewed canonical sport/discipline/format identities. Route/family/league/event-container labels are not fine identity. Keep unresolved aliases quarantined; conservative dedup requires ruleset/native identity evidence, not name, geography or popularity.

Every trait and edge claim records URL, native pointer, source revision/effective version, licensing and permission evidence, observedAt, confidence rationale, internal version and review status. Required missing evidence blocks acceptance. Separate observation time, source version and local record version. Reachability is not reuse permission; restricted payloads stay outside public Git.

Traits cover skills, scoring, tactics, pace, equipment and environment with operational definitions and applicable ruleset/format. Directed edges contain relation kind, shared traits, material differences, rationale, citations, manual review and version. Evidence supports factual traits; the affinity inference remains explicit editorial reasoning. No automatic reverse or transitive edge.

## Preference and discovery boundaries

Only explicit follows/likes and optional declared preferences supplied to the trial. No covert observation, private event export or auto-follow. No signals yields abstention or separately disclosed unpersonalized discovery; a family follow does not imply every discipline.

Keep affinity score, evidence confidence, audience/popularity, event eligibility and viewing rights separate. Preserve raw-scale contribution traces and evidence coverage. Unknown is null with reason, never zero; no silent renormalization or comparison across incompatible coverage. Abstain or return an unranked candidate when evidence is insufficient. No production score weights selected.

Bound repeated families and preserve opportunities for reviewed lesser represented identities; raw affinity and disclosed slate adjustments separate. Popularity must not always win. Never fill a diversity quota with unsupported affinity.

Guide recommendations can stand alone. eventState=no_confirmed_event scoped to reviewed snapshot/window differs from source_unavailable and not_checked. No invented fixture; watch link null absent current market-specific evidence.

Affinity is a separate route. Do not modify true_random eligible-event pool/probabilities. Existing sport_balanced_surprise remains explicitly sport-weighted and is not unbiased global-sport coverage.

## Nonredundant future research subbatches

All rows are planned and unexecuted. Sizes estimate capacity; no earned or new programme points.

| ID | Objective | Size / effort | Dependencies |
| --- | --- | --- | --- |
| REC310-01 | Canonical identity boundary | 2 / S | None |
| REC310-02 | Claim provenance schema | 3 / M | REC310-01 |
| REC310-03 | Operational trait dictionary | 3 / M | REC310-02 |
| REC310-04 | Cricket/baseball pilot | 3 / M | REC310-01, REC310-02, REC310-03 |
| REC310-05 | Rugby/American football variant pilot | 5 / L | REC310-01, REC310-02, REC310-03 |
| REC310-06 | Polo/water polo lexical-risk pilot | 3 / M | REC310-01, REC310-02, REC310-03 |
| REC310-07 | Evidence-backed long-tail expansion | 3 / M | REC310-02, REC310-03, REC310-04, REC310-05, REC310-06 |
| REC310-08 | Explicit preference and score contract | 3 / M | REC310-04, REC310-05, REC310-06 |
| REC310-09 | Discovery/event/rights boundary fixtures | 2 / S | REC310-08 |
| REC310-10 | Independent offline benchmark | 5 / L | REC310-07, REC310-08, REC310-09 |
| REC310-11 | Feedback and correction lifecycle | 2 / S | REC310-02, REC310-08 |
| REC310-12 | Reviewable data handoff gates | 2 / S | REC310-09, REC310-10, REC310-11 |

### REC310-01 — Canonical identity boundary

Deliverable: Node and alias candidate table for owner examples and variants.

Acceptance: Every candidate has sport/discipline/format scope, parent and native identity evidence or unresolved status; union/league separate; no invented IDs.

Refresh: New native identifier, identity dispute or ruleset split/merge.

### REC310-02 — Claim provenance schema

Deliverable: Reusable claim ledger schema plus synthetic complete, unknown and contradictory examples.

Acceptance: Every trait/edge has URL, native pointer, revision, licensing, observedAt, confidence and version; required missing evidence blocks acceptance; synthetic records never factual.

Refresh: Source, licence or provenance-contract change.

### REC310-03 — Operational trait dictionary

Deliverable: Definitions for skills/scoring/tactics/pace/equipment/environment, scope and exclusions.

Acceptance: Each dimension reproducible and format-scoped; pace operationally defined; unknown explicit; no sport-specific assertion without proof.

Refresh: Ambiguity or new dimension found during pilot review.

### REC310-04 — Cricket/baseball pilot

Deliverable: Bounded rules-source capsule and two directed edge candidates or abstentions.

Acceptance: At most two chosen cricket formats and one defined baseball ruleset; cite every asserted shared trait and difference; review both directions independently.

Refresh: Format rules revision, contradiction or missing source availability.

### REC310-05 — Rugby/American football variant pilot

Deliverable: Separate union and league comparisons with one chosen American football ruleset.

Acceptance: At most four directed candidates; no umbrella rugby edge; variant evidence, differences and editorial inference recorded; unresolved scope abstains.

Refresh: Code-specific revision or identity correction.

### REC310-06 — Polo/water polo lexical-risk pilot

Deliverable: Independent comparison with accepted/rejected/insufficient decisions.

Acceptance: Name overlap cannot support a strong edge; each trait/difference sourced; rejection is a valid outcome; directions separately reviewed.

Refresh: New rules evidence or challenge to name-driven inference.

### REC310-07 — Evidence-backed long-tail expansion

Deliverable: Up to four additional pairs from existing reviewed Atlas capsules.

Acceptance: At least two family search lenses; reuse prior evidence first; no popularity/geography-only selection, repeated owner pair or unreviewed identity merge; no-match allowed.

Refresh: Coverage audit identifies a supported underrepresented comparison.

### REC310-08 — Explicit preference and score contract

Deliverable: Offline score specification and synthetic traces for single/multiple/conflicting/no likes.

Acceptance: Affinity/confidence/audience/eligibility/rights separate; null and coverage explicit; no hidden renormalization; no signals means no fabricated personalization.

Refresh: Preference dimension, missing-data issue or graph version changes.

### REC310-09 — Discovery/event/rights boundary fixtures

Deliverable: Synthetic guide-only, eligible-event, outage, date-only and rights-unknown records.

Acceptance: No-confirmed-event scoped to snapshot/window; no invented kickoff/fixture; regional current rights required; existing random modes unchanged; no UI/runtime.

Refresh: Existing random eligibility, timing or viewing contract changes.

### REC310-10 — Independent offline benchmark

Deliverable: Frozen human-review set and replay protocol with negative controls.

Acceptance: Blind labels and adjudication; precision@3 denominators, abstention, evidence coverage, family/long-tail diversity and confidence consistency; lexical/geography/popularity-only, wrong-variant and transitive controls cannot become strong edges. No achieved performance claim.

Refresh: Scoring revision, claim correction, leakage or new families.

### REC310-11 — Feedback and correction lifecycle

Deliverable: Explicit feedback/rejection/correction/retirement decision table and synthetic receipts.

Acceptance: Rejection stays personal; wrong reason opens review; retired claims suspend dependent edges; immutable versions auditable and corrections reversible; no telemetry/storage added.

Refresh: Explicit wrong-reason feedback, source correction or retirement.

### REC310-12 — Reviewable data handoff gates

Deliverable: Research handoff manifest for Design and future separately authorized integration.

Acceptance: Evidence/licence coverage, benchmark limitations, graph/config versions and reviewer decisions recorded; activation gates false; 0 earned points, unchanged 133/350; no UI implementation.

Refresh: Activation proposal, graph candidate release or unresolved gate change.

## Benchmark, feedback and refresh

Frozen stratified explicit-like profiles: single/multiple/conflicting/none; reviewed/insufficient edges and negative controls; no account data.

Two future independent reviewers label identity, factual support, explanation utility, meaningful differences and discovery fit; blind labels plus adjudication. Taste judgments are not factual preference predictions.

Measure precision@3 with denominators/unknowns; abstention/evidence coverage; canonical-family and long-tail diversity; confidence consistency; directional disagreement; and factual explanation accuracy. Guide usefulness is separate from event/watch availability. Predeclare numeric thresholds using pilot evidence before experiments. No performance result is claimed. Negative controls: lexical-only, geography-only, popularity-only, wrong-variant and unsupported transitive edges. Mandatory zero identity conflations, unsupported strong control matches and invented fixture/rights claims. Freeze versions, inputs and reviewer decisions for replay.

Optional explicit interested/not_for_me/wrong_reason concept for future Design-owned flow; synthetic or voluntarily supplied trial inputs only. Rejection suppresses candidate within explicit personal/trial scope, never factual graph/global sport rank; wrong reason opens evidence review. No new persistence or telemetry.

Maintain immutable corrections/supersessions/retirements with reviewer, reason, effective interval and audit links. Retired claims leave active recommendations and suspend dependent edges pending review. Rejection stays personal, never a factual graph change.

Refresh on source rules/format/identity change, contradiction, licence notice, evidence retirement or wrong-reason review. Event and market-specific rights freshness retain their own existing contracts. These definitions create no jobs. No network, DB, Git/index, UI/media, outreach, models, payments or release action included.

No runtime LLM, embedding service, paid dependency or new model is required by this plan.

A December 28 evidence pass reviewed Baseball–Fastpitch, Cricket–Fastpitch, Rugby Union XV–Sevens and Indoor–Beach Volleyball in both directions. Each uses a different guide prompt and records which rules or expectations do not carry across. The Cricket–Fastpitch comparison now describes batting and fielding roles without assuming unconditional innings alternation. Polo and Water Polo remain a discovery comparison with current rules evidence still open. [Editorial relation records](data/atlas-editorial-affinity.json)

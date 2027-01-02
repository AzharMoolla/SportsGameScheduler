# Offline worked claim ledger — 322

Eight existing candidates across three owner pairs are normalized in [the JSON ledger](atlas-affinity-claim-ledger-322.json): three from 314, two from 317, three from 318. Seven have bounded secondary-description corroboration; **317-T1 remains independently body-unverified** under 319. Original text, evidence, source metadata and QA overlays remain separate with exact pointers and raw-byte source/QA input hashes. No article body is copied.

This is a worked REC310-02 example, not completion of REC310-01–03, a reusable validation engine, an accepted affinity graph or new programme credit. Production, import, publication, affinity acceptance and primary-rules verification remain false. Accepted edges and earned points remain zero; format identity is held. Source confidence supplies no affinity confidence.

| Source claim | Original pointer | Verification |
| --- | --- | --- |
| shared-bat-ball | docs/atlas-baseball-cricket-traits-314.json#/claims/0 | corroborated_secondary_description |
| shared-roles | docs/atlas-baseball-cricket-traits-314.json#/claims/1 | corroborated_secondary_description |
| scoring-difference | docs/atlas-baseball-cricket-traits-314.json#/claims/2 | corroborated_secondary_description |
| 317-T1 | docs/atlas-rugby-football-traits-317.json#/sharedTraitCandidates/0 | independent_body_unverified |
| 317-D1 | docs/atlas-rugby-football-traits-317.json#/materialDifferences/0 | corroborated_secondary_description |
| 318-S1 | docs/atlas-polo-waterpolo-traits-318.json#/claims/0 | corroborated_secondary_description |
| 318-S2 | docs/atlas-polo-waterpolo-traits-318.json#/claims/1 | corroborated_secondary_description |
| 318-D1 | docs/atlas-polo-waterpolo-traits-318.json#/claims/2 | corroborated_secondary_description |

Stable IDs hash the exact source-document SHA-256 plus its original JSON pointer. This deduplicates the same position in the same exact input version only; it makes no semantic equivalence, alias, reverse-edge or transitive-edge decision. Corrections require a new version with explicit supersedes/retracts links and reason. Source observations and QA locator overlays are preserved without mutation; rendered-line drift is not treated as a source-content change.

Only baseball, cricket and american_football IDs have explicit membership in 313. Rugby union stays null, without inheriting generic rugby; both polo IDs stay null. Membership proves no format/ruleset identity. Absent original fields (314 dimension, 317 kind) remain null with collection context. Missing-key, contradiction and rejected-case handling is noted without fabricating extra records; complete/synthetic/contradictory provenance examples are still outstanding.

Native JSON parse/assertions passed: eight unique IDs, two evidence items per claim, seven corroborated and one held, all acceptance/eligibility gates false, source/QA hashes matching, including recorded QA JSON input hashes. Original paraphrases remain under 100 words per pair. No test suite, network, code, dependency, database, Git/index, UI/media, spending, outreach, job or agent action. Only these two documents were written. Writes frozen after verification.

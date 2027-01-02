# Bounded offline pointer-repair QA — 325

The two aggregate-confidence pointer repairs recorded in 324 pass 286/286 native assertions. Current 322 is 87362 UTF-8 bytes, SHA-256 `960e27eb079724aff326f2df27447590f0bfd9e9f207dd08f71f39ff9e305bc2`. Both aggregate confidence values remain null.

Applying the two recorded token inverses at their UTF-16 offsets in descending order reconstructs exactly 87506 bytes, SHA-256 `4b7650e790bd0f009e359758a1a3a1a55a8517c8210224ba173172320d0a673f`, matching 324 before-state and the historical 323 ledger-input pin. Parsed before/after comparison finds only `/records/3/sourceEvidenceConfidencePointer` and `/records/4/sourceEvidenceConfidencePointer` changed to null. Every other parsed value is unchanged, including per-source confidence/evidence, original facts, eight IDs and QA overlays.

Eight unique stable IDs recompute correctly. Seven records retain corroborated_secondary_description; 317-T1 alone retains independent_body_unverified. Each record has two source-evidence items. All production/import/publication/affinity and primary-rule gates remain false; format identity stays held; accepted edges, earned and new programme points remain zero.

323 remains historical: 301 checks, 299 passes, two defects at its original pre-correction input hash. This receipt verifies those two repairs only; it does not rerun original-source audits, claim complete normalization/global QA, complete REC310 dependencies or accept affinity. No DB storage was performed or verified. The lead retains the archive decision.

[JSON receipt](atlas-affinity-repair-validation-325.json), SHA-256 `ebf9de135bcd99b47d2ed87949e579d2fcc9656bdb4e78d5f64de8b50f410238`, records six bounded input hashes and the exact two-path delta. Only these two QA documents were written. No network, database, Git/index, runtime code/test files, UI/media, spend, outreach, jobs or subagents. Writes frozen after verification.

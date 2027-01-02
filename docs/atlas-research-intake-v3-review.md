# Intake builder independent review — round3

Schema remainsv2. Changes requested for typed permission-claim preservation; no eligibility or production leak found. Code/datasets unchanged by reviewer.

11focused tests pass. Independent pure projection of24explicit whitelisted snapshots produces460observations/458URLgroups,434primary and26supplemental rows; actual schema validation and reversed-input replay pass. Saved output SHA, implementation/identity SHA hashes, all24snapshot hashes and all30raw/Git-filtered input hashes match receipt. Later14–16snapshots are intentionally excluded until accepted; no filesystem glob discovery.

Builder statically reads local files, uses read-only Git hash-object subprocesses, validates schema/replay/line endings before writes, and writes only the two owned research projection/receipt files. No network, import or production writer. Reviewer did not execute builder or mutate output. Seven marker aliases are exact mappings; negative held/failed/unopened ceilings remain active. `permission_hold` remains unknown with raw evidence claim retained; all permission allowedUses empty and all promotion flags false.

Finding INTAKE-R3-01: permission.claims selector omits top-level `rights` used by accepted12/13receipts and nested `gates.permission_scope` used by10a. For example EXP12A-001 has an explicit rights statement but projects permission.claims as empty. Original raw snapshot remains recoverable through pointer/hash, so restrictions are not destroyed; however they disappear from the typed permission-claim view. Add these fields with exact provenance pointers and regression coverage for actual snapshot and explicit prohibition; retain unknown status/empty allowedUses.

After that fix, rerun focused tests, pure schema/replay and builder receipt hashes. This review does not approve source permissions, production imports or publication. [Machine receipt](atlas-research-intake-v3-review.json) includes exact reviewed hashes and checks.

## Independent fix recheck

INTAKE-R3-01 resolved: top-level rights and nested gates.permission_scope now retain exact pointers, including actual FMJDAT extraction prohibition.12focused tests pass; actual12rights and actual10prohibition probes remain unknown with empty allowedUses.24snapshot/460row schema and reverse replay pass. All30raw/filtered Git hashes,24snapshot hashes and output/implementation/identity hashes match refreshed receipt. Accepted for bounded offline projection only; original finding history retained above. No additional source, country or production permission granted.

# Run-ledger receipt audit195 — as-of snapshot

Offline bookkeeping audit, not a final six-hour completion report. Run status was read once at **2026-12-20T13:59:13.299Z**:42,373bytes, SHA256 `122608845c7a49c95bcaeff56d84c739bf81b9001352d1817af06c2aaa080239`; its own update time was13:58:29.533Z. Subsequent concurrent changes are outside this snapshot, not integrity failures. Machine-readable details and evidence hashes: [audit195](atlas-run-receipt-audit-195.json).

105 activity units have105 unique batch IDs and zero earned points.101 have an accepted-prefixed status;122/123 are separately restricted/sanitized audit returns, and193/194 remain in independent review. These are activity/status counts, not105 completed objectives. The ledger contains103 producer and95 QA references:198 role references resolve to196 distinct existing paths.182 and189 each serve as their parent's QA and their own QA-activity producer; those two shared paths are not duplicate events or duplicate earned credit.

Four small run-status pointer additions are recommended. Each file already exists and is indexed; this audit changes none of the run records.

| Batch | Missing field | Exact existing path |
| --- | --- | --- |
|128|producer|`docs/atlas-limalama-depth-128.json`|
|129|producer|`docs/atlas-cornhole-watch-129.json`|
|143|qa|`docs/atlas-kabaddi-g20-watch-validation-143.json`|
|144|qa|`docs/atlas-squash-g20-watch-validation-144.json`|

An absent QA field alone is not a failed review:166/180/182/189 are independent QA/audit activities,122/123 have private/sanitized audit scopes, and193/194 are still in review. No missing direct referenced path, top-level packet-ID/filename mismatch, or missing literal public document path was found in the inspected public receipt metadata. This limited scan does not validate source truth or reopen historical private evidence. Existing accepted165QA separately declares278 source/reference pointers checked with zero missing; that is inherited evidence, not a replay by195.

The392-entry index allowlist and392 indexed paths agree, with no duplicates or absent allowlisted files. Previously repaired producer references148/154/178/179 are present.184–194 paths remain intentionally outside checkpoint7 pending the next reviewed checkpoint; this is not an index omission finding. The index has457 original groups plus1,645 later URLs, totaling2,102 URL groups, with73 original groups referenced. These are provenance dependencies, not providers, events or approved fetch targets. Every index source row retains `productionEligible=false`.

The accepted baseline remains39 objectives/98points, with zero objective/point delta, imports, new canonical credit, complete country baselines or verified consumer watch links. The run's declared typed baseline remains42snapshots/853observations/848URLgroups; no typed-source payload was reopened. The programme remains133 planned objectives/350 planned points.171 registered targets are the nine-existing-parent registration100 scope;19 country rows in research are not19 complete countries.

Benchmark reporting is restricted to accepted165's20-case reconciliation:19 G20 markets plus supplemental Nigeria,41 declared producer query entries,95 declared producer open attempts and48 declared QA open requests. Heterogeneous budget fields were not aggregated. No unique-HTTP, hours, billed tokens, cost, efficiency or this-run/last/best claim is made.

Checkpoint7 records CI success for committed `75f24c3b1a2dc69e4cc460d4712fdfb724ec2a36`. Checkpoint5/6/7 status strings still contain `ci_pending` alongside their own `ci:success`; reconcile those labels narrowly. The114 regression description also retains historical pending wording although the current export section records correction and verification. Preserve the incident/history when updating a current summary.188 has bounded offline QA; full release gates remain **PENDING**, and the expected337 unit count is not a passed full-gate/CI receipt for current uncommitted runtime.193/194 remain unaccepted at this snapshot.

Only195 JSON/Markdown outputs were written. No network, private/raw byte archive, source-body, code, Git mutation, UI, database, import, deploy, spend, media, post or job action occurred. Earned credit and new baselines:0. Production/import/publication/promotion/social/playback activation and new polling approval remain false.

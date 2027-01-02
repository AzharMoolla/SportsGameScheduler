# Cross-ledger research source index

The original Phase1–3 source ledger remains immutable. New audience, policy, event, photo and guide evidence is indexed separately by scripts/atlas/build-research-index.mjs, producing [atlas-research-source-index.json](data/atlas-research-source-index.json). The index reuses the original deterministic source ID whenever a URL already exists and attaches file/JSON-pointer provenance rather than another source row.

This rebuild indexes 785 JSON receipts and consolidates 8,516 URL groups. It retains 457 original groups, 88 of which have later references, and adds 8,059 later evidence URLs. The build uses the explicit archive selection and the JSON receipts linked from the upcoming edition queue. Reused URLs keep all file and field references. URLs with credential-shaped parameters are excluded. Source references are distinct from reviewed permissions and recurring feed targets.

Research proposal corrections are explicit overlays in [atlas-research-corrections.json](data/atlas-research-corrections.json). The first corrects a producer's raw-root-URL hash to the shared normalized URL identity; its original receipt is retained. Such errata never rewrite live canonical event/provider IDs or transfer permission between observations.

Every index row remains productionEligible=false. Per-file image permissions do not authorize extracting a federation calendar. A license link is typed as a license reference; it is not a sporting event source. The index deliberately does not transfer rights, merge competition identities or fetch any URL.

Run:

```powershell
node scripts/atlas/build-research-index.mjs
node --test scripts/atlas/research-index.node-test.mjs
```

The tests verify repeated references share one source ID, original IDs survive, media/license links confer no schedule permission, and rebuilding cannot append a second copy. Source policy decisions and event canonical reconciliation remain separate ledgers and gates.

# Cross-ledger research source index

The original Phase1–3 source ledger remains immutable. New audience, policy, event, photo and guide evidence is indexed separately by scripts/atlas/build-research-index.mjs, producing [atlas-research-source-index.json](data/atlas-research-source-index.json). The index reuses the original deterministic source ID whenever a URL already exists and attaches file/JSON-pointer provenance rather than another source row.

At this revision,457 original URL groups plus910 newly referenced URLs produce1367 unique URL groups. The new links include photo file pages, license documents, policy pages, venue evidence, geographic discovery and audience references; **they are not910 new fixture feeds, leagues or approved connectors**. Fifty-three original URL groups receive additional research references. Counts change as the approved input-file list grows.

Research proposal corrections are explicit overlays in [atlas-research-corrections.json](data/atlas-research-corrections.json). The first corrects a producer's raw-root-URL hash to the shared normalized URL identity; its original receipt is retained. Such errata never rewrite live canonical event/provider IDs or transfer permission between observations.

Every index row remains productionEligible=false. Per-file image permissions do not authorize extracting a federation calendar. A license link is typed as a license reference; it is not a sporting event source. The index deliberately does not transfer rights, merge competition identities or fetch any URL.

Run:

```powershell
node scripts/atlas/build-research-index.mjs
node --test scripts/atlas/research-index.node-test.mjs
```

The tests verify repeated references share one source ID, original IDs survive, media/license links confer no schedule permission, and rebuilding cannot append a second copy. Source policy decisions and event canonical reconciliation remain separate ledgers and gates.

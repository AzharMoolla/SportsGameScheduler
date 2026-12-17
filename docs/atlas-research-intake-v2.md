# Offline research lead intake v2

`scripts/atlas/research-intake.mjs` projects heterogeneous research snapshots into the common [v2 schema](atlas-research-intake-v2.schema.json). It performs no network operations, source fetching, database writes, provider reconciliation or publication. This projection is a review aid; none of the archived receipts are independently verified by running it.

The CLI requires explicit paths from its completed-input whitelist (regional Parts04a–09b and the separately reviewed Bhutan08c profile). There is no default scan, glob or automatic discovery of newer files. Review completed future snapshots and their shapes before explicitly extending that list. Admission means suitability for a held provenance projection, not source verification or completed country coverage. The library accepts supplied snapshot bytes so tests and reviewed future adapters can operate without filesystem discovery.

```powershell
node scripts/atlas/research-intake.mjs docs/atlas-global-expansion-04a.json docs/atlas-global-expansion-05c.json docs/atlas-global-expansion-07b.json
node --test scripts/atlas/research-intake.node-test.mjs
```

CLI JSON goes to stdout; it does not persist a projection dataset. Do not redirect a large combined projection to a repository file until lead review. Source identity inputs are the current research index and original reconciled registry, read locally. The library accepts those explicitly and does not read them itself.

Each observation retains the file, RFC 6901 record pointer, original lead ID when a string, exact snapshot byte SHA-256, raw requested URL and raw-snapshot reference. Unmapped original fields remain recoverable from that snapshot reference; they are not discarded from the archived source or copied into production events. Snapshot bytes are mandatory: a parsed object alone cannot establish the original file hash. Different content supplied under the same file name fails rather than silently replacing an observation.

Repository storage uses targeted LF attributes for Atlas JSON snapshots and implementation modules. Normalize owned research artifacts to those repository-canonical line endings before a saved projection; this changes storage bytes only, not JSON string values or source URL identities. The reproduction receipt checks raw versus Git-filtered byte hashes so a Windows checkout cannot silently produce different snapshot IDs from a Linux checkout. Original master-package files and raw source-prefix fingerprints are outside this normalization and remain unchanged. Historical worktree hashes remain observations of their original storage state, not claims about every platform's checkout bytes.

URL normalization imports the existing normalizer. It removes its known campaign parameters and preserves semantic query values, hashes, protocol, www and trailing-slash distinctions under its existing URL parsing behavior. Exact normalized URL matches reuse the current index sourceId, falling back to the original registry ID and then the existing deterministic URL hash convention. Original source IDs remain attached. Producer source-ID claims stay separate and mismatches generate an issue. This handles the real `car07b-11` raw no-slash hash mismatch without rewriting that receipt or asserting a redirect. Different observations of one URL share a URL identity and retain independent provenance; this does not count or verify providers.

`researchTargetAreas` and `sourceJurisdictionLabels` contain only supplied string labels (with corresponding raw claims/pointers). A label such as `BT` is retained as `BT`; it is not interpreted as an ISO code or mapped to M49. Array labels are retained independently. Research target area, publisher jurisdiction and event-location claims remain separate. `verifiedEventLocation` is always null. The projection does not infer native event IDs, event status, clocks, translations, rights, jurisdiction boundaries or provider relationships from labels.

Evidence tiers describe the producer's retained inspection claim:

| Tier | Meaning in this projection |
| --- | --- |
| inspected | Explicit inspection claim without a stronger readability claim |
| readable | Recognized readable/rendered primary or inspected PDF text marker |
| partial | Recognized partial, sparse, title-only, empty listing or limited retained content |
| search_only | Search evidence only, including a subsequent failed/challenged open |
| unopened | Explicit unvisited link/destination |
| failed | Inaccessible, challenge-only, no readable body or output not retained |
| integrityheld | Explicit integrity marker, unrelated destination or held-check collection |
| unknown | Missing, unrecognized or conflicting evidence markers |

Negative collections impose a conservative ceiling even when a row claims readable or inspected. The strongest explicit held/failed/unopened/search-only constraint wins; the raw positive claim remains in provenance and `evidence_collection_conflict` explains the disagreement. A supplemental held check cannot acquire inspected-lead credit by supplying a positive marker. This is a projection rule, not a retrospective judgment about whether a producer saw a page.

The mapping uses explicit known marker values; it does not mine prose for success. A held collection is conservatively classified as integrityheld without deciding whether its individual reason is an access or authority failure. Every evidence record retains `verificationStatus=producer_claim_only`. Unknown markers generate review issues. Missing URLs and unsupported collection shapes are report issues; malformed JSON/unread snapshots fail. Only designated lead/check collections are projected, not arbitrary URL strings, images, event references or nested discovery metadata. Thus report counts are projected observations and URL groups, never complete geography coverage or new-provider totals.

Claimed role and publisher are separate from `authority.status=unverified`. Every observation has its own permission claims and `permission.status=unknown`, with no allowed uses. Even an explicit license claim is retained for review without clearing a connector or transferring rights to another observation at the same URL. Production, import and publication eligibility are false on every observation and report. The intake has no approval option.

Ordering uses deterministic string comparisons. Identical file/pointer/hash inputs produce identical observation IDs, duplicate input files do not append copies, input ordering does not affect the report, and multiple URLs cannot share a registry ID without an error. Hashes represent archived bytes, not proof of truth or webpage freshness. A changed snapshot creates a different observation identity; persistence/merging of multiple snapshot versions is deliberately outside this library.

The report separates `primaryLeadRows` from `supplementalPathways` and labels each observation `primary_lead` or `supplemental_check`. `collectionCounts` lists the file/collection pointer, projected rows and rejected rows. Supplemental attempts, held checks and unopened references do not earn inspected-lead or new-provider credit. Only an explicit `url` is used; a parent evidence URL, `from` pointer or prose destination is never substituted for a missing URL.

Validation on 17 December 2026: nine focused Node tests passed against actual archived 04a, 05c and 07b shapes, including the Barbados ID regression, foreign-event/source-country distinction, unretained output, unknown/conflicting evidence, malformed JSON, missing URL, permission isolation, URL semantics, whitelist rejection, supplemental-count isolation and repeated/reordered intake. The negative-collection regression also validates its outputs against the actual Ajv schema, including the conflict issue enum. `node --check` passed. Independent review found and confirmed correction of that collection-ceiling defect; no extra objective points are claimed for fixing it. An additional in-memory draft-07 schema check using already installed Ajv passed for all 12 whitelisted snapshots: 189 observations / 189 URL groups, consisting of **168 primary lead rows and 21 supplemental checks**. The latter are not additional verified sources. Their exact decomposition is:

| Snapshot suffix | Collection pointer | Projected | Rejected |
| --- | --- | ---: | ---: |
| 04a | /failed_destination_checks | 2 | 0 |
| 05a | /failed_destination_checks | 4 | 0 |
| 05b | /unopenedPathways | 0 | 3 |
| 06a | /held_or_failed_checks | 7 | 0 |
| 07a | /held_checks | 6 | 0 |
| 07c | /failedExploratoryAttempts | 2 | 0 |

Each suffix refers to `docs/atlas-global-expansion-{suffix}.json`. Three `05b /unopenedPathways` records have no `url` and are explicitly reported as missing/invalid rather than assigned an inferred destination. No large projection file was saved. Application/browser checks were not run for this isolated offline tool; no application files were changed.

Lead acceptance: local offline v2 intake is accepted after [independent review and resolution](atlas-research-intake-v2-review.md), with all promotion flags false. This extends research provenance management; it does not approve source authority, production ingestion or a completed country survey. Original snapshots and the separate source-ID correction overlay remain intact.

After separate08–09 and Bhutan source/precision reviews, the explicit whitelist was extended to17 snapshots. The first saved [held projection](data/atlas-research-leads-v2.json) has315 observations across313 URL groups:289 primary rows and26 supplemental checks, with three missing-URL rejections. Its [reproduction receipt](data/atlas-research-leads-v2-receipt.json) records implementation/schema/normalizer and identity-input hashes, output hash, evidence tiers, schema validation and identical replay under reversed input order. Ten focused tests now include actual09 access-marker vocabulary; no substring-based readable inference or source-authority upgrade is introduced. These are projection statistics, not315 verified or new providers.

After independent10–13regional reviews, the whitelist contains24 snapshots. The reproducible local builder `node scripts/atlas/build-research-intake.mjs` validates the schema, reverse-order replay and exact raw/Git-filtered input hashes before saving projection and receipt. Current460observations/458URLgroups comprise434primary+26supplementalrows;102unmapped evidence-marker claims remain unknown rather than guessed readable. No extra points for extending accepted intake. ADESPpolicy hold is explicitly recorded separately in data/atlas-source-policy-overrides.json; authority and alloweduses remain unapproved throughout.

After separate14–17reviews the explicitwhitelist reaches32snapshots,632observations/630URLgroups (606primary+26supplemental). Twelvefocusedtests and independentR3check preserve exacttop-levelrights/nestedpermission_scope claims withoutpermissiongrant. Evidence tiers use exactreviewedmarker values; permission_hold staysunknown. Later18remainsseparatelyindexed. See checkpoint04 and regenerated reproductionreceipt for currentscope.

All40completedregional/Bhutan snapshots through21 are now whitelisted:793observations/791URLgroups (767primary+26supplemental),3missingURLrejections. Laterguide/media/identity/audience packets use their separate typed research artifacts and cross-ledger URLindex; they are not silently projected as primary source leads. Reproductionreceipt reflects the current identity index.

Admission39 independently reviewed the two deeper country profiles:42snapshots now yield853observations/848URLgroups,827primary+26supplemental. Permissions/publisherJurisdiction raw claims retain exact pointers; publisher country never becomes event location. Thirteenfocusedtests, schema/replay,48raw-versus-Gitinputchecks and4,731claimpointerchecks pass. Fifteenunknown rows remain held (14newrows use9unmappedstatusstrings); no prose-based inference. No new objectivepoints.

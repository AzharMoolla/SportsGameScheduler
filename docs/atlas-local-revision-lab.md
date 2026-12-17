# Atlas local revision and authority experiment

17 December 2026. **Twelve synthetic PostgreSQL transaction checks passed; disposable-container cleanup confirmed.** This separate experiment preserves the original eight-check deduplication receipt. It tests candidate invariants, not approved production policies, current ingester behavior or E05 calendar delivery.

Harness: [local-revision-lab.mjs](../scripts/atlas/local-revision-lab.mjs). Evidence: [atlas-local-revision-lab.json](data/atlas-local-revision-lab.json). No dependencies, live database, migrations, provider calls or source credentials. SQL uses synthetic constants only through Docker argument arrays with `shell:false`.

## Isolation and scope

Existing local image ID/digest `sha256:69bacad2d537e24ac7f3e54cf875c3f0c2e8a985a40db3f63d27ab777748cd67` was inspected before launch. Actual server: PostgreSQL 17.12. No pull occurred. Docker inspection confirmed network `none`, no published ports, no host binds or persistent volumes, 256 MiB memory, one CPU, 96 PIDs, 128 MiB tmpfs PGDATA and 8 MiB socket tmpfs. Trust authentication was confined to the network-disabled disposable container's Unix socket.

Run: 08:10:04–08:10:13 UTC, approximately 9.5 seconds including setup, tests and removal. Other containers were untouched. The harness stopped only its unique `atlas-revision-lab-*` container; subsequent inspection explicitly returned no such object/container. It also has a targeted fallback removal and records failure if cleanup cannot be confirmed.

## Candidate policy modeled

Separate tables hold reviewed identities, explicit provider authority, external UID mappings, immutable source-observation payloads, per-provider revision heads, canonical facts and canonical before/after audit entries. Review keys and UUIDs are preassigned, not inferred from labels or dates.

Provider authority is a deliberately synthetic configuration: `official=100`, `community=10`, `peer-official=100`. Those names and ranks are not approved classifications for any real source. Date and cancellation state share one material-fact priority in this experiment. Retrieval time has no authority role and is not an input.

Revisions are monotonic integers **within each provider/UID**, never compared across providers. Unknown revisions or unknown provider priority hold before writes. A canonical row lock serializes source-head and material-fact decisions; unique constraints protect event identity, `(provider, UID)` mapping and `(provider, UID, revision)` observation identity.

A lower-authority provider can add a source observation but cannot overwrite higher-authority canonical facts. Equal-authority different-provider disagreement holds rather than silently selecting a timestamp winner. Same-provider older revisions remain observations without reverting canonical facts. An identical revision/payload replays; changed payload under the same revision errors and rolls back.

Cancellation is explicit. A later scheduled observation cannot silently resume a cancelled event. A newer, explicitly reviewed correction can resume it, subject to authority rules, and creates a before/after audit record. Here the review flag is a trusted synthetic boolean; reviewer identity, authorization and real approval workflows are **not** implemented or proven.

## Twelve observed checks

| Check | Outcome |
|---|---|
| Community revision 1 then official revision 1 | Official date supersedes community; same canonical UUID |
| Six concurrent official revisions `2,5,3,9,4,8` | Six distinct backend PIDs/transaction IDs; final revision 9 and date 11 January 2027 |
| Official revision 6 arrives after 9 | `stale_provider_revision`; no date reversal |
| Community revision 1000 carries older date | `lower_material_authority`; official revision 9 retained |
| Peer provider, equal authority, revision 999 | Conflict held; cross-provider revision numbers not used as tie-break |
| Official revision 10 cancels | Same UUID, cancellation recorded |
| Official revision 11 says scheduled without review | `resume_requires_reviewed_correction`; canonical remains cancelled at revision 10 |
| Official revision 12 carries reviewed correction | Resumes scheduled, revised date, same UUID; before/after correction audit retained |
| Delayed official revision 0 says cancelled | Stale observation cannot undo reviewed correction |
| Missing revision, unknown provider, pending identity, missing identity | Four holds, no event/observation/mapping writes |
| Existing provider UID offered for another reviewed canonical UUID | Collision error; candidate event rolls back; original mapping preserved |
| Identical revision 12 replay then changed payload at revision 12 | Replay accepted without duplicate observation; conflicting payload errors; canonical date retained |

Final receipt: **one canonical event, three mappings, fifteen source observations and seven canonical audit entries**. Official source head is revision 12; community head is 1000 and peer head is 999. Their larger numbers do not supersede official facts. Audit-entry counts can vary in another run because intermediate concurrent revisions may apply before a higher revision arrives; the final revision must converge to 9 in that test and 12 after the correction sequence.

The final canonical UUID is `00000000-0000-4000-8000-000000000001`, scheduled for 13 January 2027 from official revision 12. Every applying change is audited; rejected source facts remain separate from approved canonical facts. Holding a known later resume observation advances the source head without applying its material facts; the experiment uses a new revision for the subsequent reviewed correction. Retrospective approval of the exact same revision is a separate unmodeled workflow.

## Reproduction and limits

```powershell
node scripts/atlas/local-revision-lab.mjs
```

This deliberately creates another isolated local database, runs the synthetic checks and removes its own container. The original `local-dedup-lab.mjs` and eight-check JSON remain separate and unchanged.

Parallel clients are launched together and short sleeps increase overlap opportunity; no synchronized server barrier, sustained load, crash-recovery or deadlock-retry experiment was conducted. The provider authority model does not settle real field-specific precedence, UID recycling across editions, revisions that are opaque or absent, retractions, moderator roles, legal permission, unknown timezones or provider accuracy. Direct table access and RLS are outside this lab.

Acceptance: twelve bounded candidate-policy checks passed and cleanup verified. No production behavior was approved or changed. Any later proposal must select real source revision semantics, reviewed field-level authority and correction authorization, then test the actual proposed ingester/schema in isolation.

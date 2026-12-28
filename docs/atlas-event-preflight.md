# Offline event duplicate and truth preflight

The owner explicitly required no duplicate database entries from Atlas research. `scripts/atlas/event-preflight.mjs` checks a staged batch against a supplied existing canonical snapshot and returns review/update-existing/propose-new decisions. **It has no network client, database writer or production credentials. Every non-review decision still has writePermitted=false.**

This is an adapter trial contract, not a replacement for live reconciliation. Source URL consolidation is separate from event identity. Stable source namespace + external event UID resolves known observations; a reschedule retains the same canonical ID. A changed sport/ruleset/edition/kind/round/ordered participant identity on a known UID is held for review.

For new source IDs, the cross-source review compares sport, ruleset, edition, kind, round and participant sets across dates and ordering. Reversed participants and rescheduled dates enter review; they are never automatically merged. Deterministic proposal fingerprints retain local date and ordered participants. Repeated source UIDs in the same batch also enter review. A proposal with no supplied candidate does not prove global uniqueness; future activation still needs a fresh complete snapshot and transactional recheck.

The guard rejects unapproved source/identity, non-public/private/sensitive venues, missing stable IDs, invalid dates, unknown precision, a supplied kickoff on a date-only event, a timed event without original time/timezone, parent time copied to a bout, and a live state without an observation marker. Unknown participants cannot establish a new cross-source identity. Parent date shells and single-competitor sports require separate source-specific reviewed keys; this generic match prototype deliberately sends them to review.

Hardening after independent review additionally rejects impossible ISO calendar dates, local clock/UTC disagreement, ambiguous DST folds without source offset evidence, stale/future live observations, unsupported statuses and repeated participants. No production writer is enabled by a successful prototype check.

Run `node --test scripts/atlas/event-preflight.node-test.mjs`. Tests cover replay, reschedule/canonical ID preservation, two providers in one batch, source identity conflicts, reversed participants, distinct rounds/doubleheaders, rulesets, invalid dates, private scope and fabricated kickoff/live states. The checks passed locally. They do not claim that a production import is race-safe; concurrent inserts must be tested at the eventual transactional writer.

These controls are prerequisites for E03/E04 and C01–C03. No production-completion credit is claimed until source-specific integration and live saved-event acceptance exist.

## December 28 batch-size check

Cross-provider verification looks up candidates by sport, ruleset, edition, event kind, round and the two or more participant IDs. Exact external mappings still enforce the source’s original participant order. Date and participant order are deliberately absent from the cross-provider lookup so that a reschedule or a reversed listing still reaches review.

On Node 22, a date-only synthetic test with 6,000 existing rows and 400 inputs returned identical decisions for both implementations: 100 matched updates, 100 suspected duplicates and 200 new proposals. After warm-up, five alternating runs measured 332–434 ms before the lookup change and 17–24 ms afterward. The comparison times the same preflight function in both runs and includes building the index. It measures local matching, with database traffic and timed timezone validation outside the sample.

# Atlas intake identity and duplicate prevention

Owner requirement: 17 December 2026. Research does not create public events. The first reconciliation is offline, reproducible and retains every original research ID.

## Completed source reconciliation (A03)

The input registries contain 104 Pass 1 records, 147 Pass 2 records and 240 Pass 3 records: 491 observations. Conservative URL grouping produces **457 source URL groups**, preserving 34 repeated observations as provenance rather than creating 34 more sources. Two additional groups of protocol/www/trailing-slash variants are flagged for review and deliberately not merged. See [reconciled data](data/atlas-sources-reconciled.json).

Reproduce with:

```powershell
node --test scripts/atlas/reconcile-sources.node-test.mjs
node scripts/atlas/reconcile-sources.mjs 'C:/Users/azhar/.codex/handoffs/silbo-2026-12-17/master-package/06_SPORTS_ATLAS'
```

The parser handles commas, quotes, embedded newlines and original phase IDs. Tests preserve season query values and hash-router identities, preserve HTTP/HTTPS distinction, verify stable source IDs on repeated intake, and prevent source groups being marked production eligible. No supplied research Python script was executed.

This is URL identity, not proof of organizer/competition identity. Different schedule URLs may cover the same competition, while one URL can cover multiple sports or editions. Redirects, canonical pages and semantic identity remain review work. Original phase files stay untouched. No raw URLs are discarded.

## Production boundary audit

Read-only index inspection on 17 December confirmed unique provider/external-ID keys on events, event_external_ids and provider_event_sources, a provider/league key on leagues, and target_key on source_targets. Those protect retries for the same provider; they cannot by themselves prevent the same match arriving through two different providers.

Existing helpers in supabase/functions/_shared/provider-reconcile.ts retain external identities. Its generic candidate scorer considers nearby times and normalized names. Atlas promotion must not treat that heuristic alone as permission to merge traditional-sport variants, reversed participants, same-day doubleheaders, TBD brackets, sessions or parent tournaments. The current ICS importer namespaces source UIDs by target; adding another target for the same original calendar requires explicit identity reconciliation.

A read-only next-30-day probe returned zero groups sharing sport, league, exact start, whitespace-normalized title and ordered participant IDs among public, non-custom canonical scheduled/live rows. This is a narrow candidate detector; it does not prove zero semantic duplicates across providers, changed titles or start times.

Further hosted inspection found the prepared private.canonical_league_id(uuid) function absent and both provider NBA/NFL catalog rows public, despite reviewed aliases existing in application code. The corresponding repository migration is not proof of hosted deployment. These are provider catalog identities, not automatically duplicate events; research mappings must use the reviewed alias layer and never count their audience twice. No migration or account/follow update was performed in this research run.

## Required promotion decisions

1. Resolve exact source identity and existing source_target before adding a connector. Reuse an existing target unless a reviewed reason requires another.
2. Resolve sport/ruleset and organizer/competition/edition separately. Names and country labels are review hints, not unique keys.
3. Resolve source event UID against event_external_ids first. A known UID updates the existing canonical event; never regenerate event IDs on each poll.
4. If no exact external mapping exists, stage a candidate comparison using sport/ruleset, canonical competition edition, ordered known participants, event kind/round/session, original date precision and venue evidence. A confirmed identity can map another provider UID onto the existing canonical event.
5. If evidence conflicts or identity is incomplete, quarantine for review. Do not infer uniqueness from a slightly different title or merge because two start times are close. Do not create a midnight match from a date-only tournament.
6. Recheck identity inside the eventual transactional writer so two concurrent imports cannot both insert. A proposed integration must prove repeat import, simultaneous import, reschedule, cancellation and second-provider identity before activation.
7. Preserve existing event IDs, aliases, saves, follows and old URLs. Log the mapping decision and field provenance. Confirmed final results are monotonic.

## Research replay policy

An original source ID is unique only within its pass. Source URL groups have deterministic SHA-256-derived staging IDs. Re-running the reconciliation replaces the generated ledger deterministically; it never appends a second copy. A source observation retains original review/rights status, rather than inheriting clearance from another row sharing its URL.

Event observations need a separate stable identity based on source namespace and actual source event ID; URLs/titles alone are inadequate. Until a production promotion adapter meets the gates above, all Atlas records have production_import_eligible=false. This document and audit do not claim that every existing provider path already implements all these gates.

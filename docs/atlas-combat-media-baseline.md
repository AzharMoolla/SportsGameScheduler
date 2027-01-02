# Combat, images and viewing baseline

Read-only production snapshots at 07:11–07:17 UTC, 17 December 2026. Scope: public events, no private custom leagues, canonical rows only. No records were added or changed.

## Combat coverage (A05)

The four catalog competition rows are Boxing (a broad source bucket), UFC, Oktagon MMA and TKO MMA. This is not four reviewed promotions: Boxing is not a promotion and TKO has no stored events. There are 72 canonical fight-card rows, 17 future rows across the full future window, and eight inside the first snapshot's 30-day window. Six older card rows explicitly identify MMA in metadata; the other 66 lack a structured discipline value.

There are 125 separate bout rows linked to 64 public canonical cards; all 125 have both named corners. Fifteen bouts belong to future cards. The stored bout status is scheduled for all 125, including past-card rows, so that flag cannot be treated as fresh official confirmation. This inventory does not assert 125 independently confirmed current bouts. Future card count and bout count are deliberately separate.

Evidence: [card/provider snapshot](data/atlas-combat-coverage-2026-12-17.json), [bout snapshot](data/atlas-bout-coverage-2026-12-17.json). Real expansion gaps include promotion-specific boxing, striking rulesets, regional promotions, current card confirmation, and bout-level source/time evidence. Existing source IDs and canonical cards must be reconciled before a second feed is added.

## Image and attribution coverage (A07)

[Media/watch snapshot](data/atlas-media-watch-coverage-2026-12-17.json) inventories public league logo URL presence by sport and competitor logo URL presence among competitors attached to public canonical events. A logo URL is a candidate reference, not permission. Hosted league/competitor schemas have no normalized per-asset creator/license/use-scope fields; no blanket licensed-media coverage can be counted from those tables.

The app's explicit cleared-photo registry is src/lib/mediaRights.ts: four attributed athlete portraits (Verstappen, Hamilton, Djokovic, Usyk), with creator, source, license, changes and review dates. src/components/MediaCredits.tsx renders those credits. That registry is separate from original Silbo Programme art and provider logo URLs. The deterministic social renderer only accepts optional marks through an explicit approved asset record; it falls back to typography when absent.

The newly researched niche sport photos remain in atlas-image-research-01/02 JSON ledgers. No image bytes have been downloaded, generated or published in these research batches; final visual/crop acceptance is deferred to Design chat at the owner's request.

## Viewing inventory

The snapshot finds next-30-day event broadcast observations for AU, GB, NZ and US, with source URLs and observation ages. It also inventories hosted active watch rules by country array, event scope and absent validity periods. Stored active rules include historical event rows: this count is not a count of currently available live broadcasts. The frontend's date bounds and destination-vs-rights semantics still matter.

The separate reproducible static-code inventory is [atlas-viewing-contract.md](atlas-viewing-contract.md): 111 destinations, 148 rules and 35 explicit country codes. Hosted and static catalogs are different data paths and must not be added together as unique rights deals. A provider directory is not an exact event stream; missing or expired territorial evidence remains unknown.

Acceptance is an inventory of coverage and missing evidence, not fresh per-asset legal clearance, per-event broadcast verification or permission to publish new material.

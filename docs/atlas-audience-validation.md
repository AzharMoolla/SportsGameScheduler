# Audience evidence and import preflight validation

17 December 2026. Second-pass check of this agent's own research, with source replay. This is not an independent-person audit. Scope: two audience-review pairs, the original popularity seed, and the current local event preflight implementation. No production writes.

## Audience gates

| Gate | Result | Evidence / remaining work |
| --- | --- | --- |
| Original US/Canada values reproduced | PASS, 21 observations | Ipsos 2025 Q3, Ipsos 2026 release findings 2, Research Co. 2024 primary release |
| New observations internally unique and percent range valid | PASS, 16 observations | Three new cohorts; exact observation identity retained |
| Comparable global ranking | BLOCKED | No common worldwide population, metric and period |
| League IDs mapped to production UUIDs | NOT RUN | Labels only; no automatic insert or join |
| Public popularity use / automatic ingestion rights | BLOCKED pending provider review | YouGov expressly restricts commercial dataset/automated extraction |
| Probability interval for Canadian online survey | NOT ESTABLISHED | Source-reported 3.1pp retained only as nominal claim; caveat added to first JSON |
| England denominator resolved | PASS for selected N1 rows | Table's all-question-respondent base supersedes ambiguous prose; England only |
| Least-popular inference | BLOCKED | Missing measurement is not zero audience |

Sources replayed:

- [Ipsos February 2025 primary Q3](https://www.ipsos.com/sites/default/files/ct/news/documents/2025-03/Sports%20Poll%20Topline%203.10.2025.pdf)
- [Ipsos March 2026 release and method](https://www.ipsos.com/en-us/americans-show-increased-concerns-about-sports-betting)
- [Research Co. 2024 primary release](https://researchco.ca/wp-content/uploads/2024/11/Release_ProFootball_CAN_13Nov2024.pdf)
- [Roy Morgan 2024 cohort release](https://www.roymorgan.com/findings/9842-afl-vs-nrl-2023-24)
- [England original ODS N1](https://assets.publishing.service.gov.uk/media/6a7c8f63764399f224d83239/community_and_engagement_2025_26_live_sports_and_gambling_data_tables.ods)
- [YouGov license](https://yougov.com/en-gb/about/terms/public-data-license)

Summaries use original wording, attribution links and selected numerical facts. No long verbatim passages, source graphics, report replicas, respondent rows or screenshots are included. Restricted YouGov numeric leads were omitted from the new ledger. Each cited source supports its attached observation; search snippets were not used to invent question wording or a canonical league identity.

The GWI seed remains provisional: it switches denominators and incorrectly reasons about overlapping club fan sets. No cross-provider averaging was introduced. The F1/Premier League fanbase claims cannot resolve an authoritative league order. The 20/30/30/20 editorial weights in the seed plan are proposed tuning weights, not measured audience; they remain ineligible for “most followed” claims.

## Event preflight initial findings and retest

Read `scripts/atlas/event-preflight.mjs` and its test file. Seven synthetic counterexamples returned `propose_new` while requiring review:

1. Same sport/ruleset/edition/round/ordered participants from a second source, but different local date. A rescheduled observation bypasses the exact date fingerprint.
2. Same event attributes with reversed participant order from another source. Review is necessary; this is neither a safe automatic merge nor proof of a separate event.
3. Time precision with `originalTime: "invented"`, `timezone: "Not/AZone"`, and date-only `startsAt: "2027-01-01"`.
4. Live status with `liveStateObservedAt: "not-a-date"`.
5. Range precision without an end date.
6. Identical participant IDs in both slots.
7. An unrecognized status string.

Every returned action still had `writePermitted: false`, so no production duplicate was introduced by this checker. These are weaknesses in proposed classification, not a production incident. Existing tests actually asserted a new proposal for reversed source order; that expectation needs review.

The root agent fixed these seven cases. A focused replay now sends all seven to review, and the updated main preflight suite passes 6/6. The reversed-order expectation now requests review. This is classification validation only, not production import certification.

Further adversarial checks initially accepted stale/future live-observation timestamps, an impossible ISO date normalized by JavaScript, and an ambiguous daylight-saving fold without explicit offset evidence. The root fixed these too: the latest replay rejects all four and the main preflight suite now passes 7/7. The current receipt is `docs/atlas-intake-validation.md`; these historical findings are no longer open against that tested preflight version.

## Separate source/observation validation

New draft-07 source and event-observation schemas implement the documented field definitions separately from the smaller research-intake schema. The accompanying offline `scripts/atlas/observation-validate.mjs` supplies strict calendar and timestamp formats, source/document referential checks, processing chronology, local/UTC agreement, range boundaries, source-scoped schedule publication rights, and explicit evidence for common daylight-saving fold ambiguities. These cross-field conditions are JavaScript checks; JSON Schema alone does not enforce them.

The observation vocabulary uses `finished` for a completed event, matching main preflight. The contract's prose `final` maps to `finished`; `verified` describes an observation revision, not an event state. A verified cancellation revision is accepted and retains its source evidence.

Five focused tests pass: valid date-only/timed/cancellation; bad date/clock/zone/document; missing rights/evidence/impossible chronology; range and DST-offset evidence; source timestamp/live observation/empty-exclusive-range boundaries. Source scopes and timestamps are typed, while field evidence content is still subject to human review. The daylight-saving ambiguity scan checks alternative instants within three hours at 15-minute steps; historical unusual offsets outside that window require manual review. No production writer, database migration or E03 duplicate-import acceptance is supplied by these definitions.

The older `atlas-research-record.schema.json` is a smaller guide/source intake schema. Its verified/published labels do not enforce this newer observation contract; consumers must validate the new source/observation pair before using publication gates. No claim is made that the old schema was upgraded in place.

## Aggregate ledger consistency

All current Atlas JSON outputs parse. The reconciled registry's 457 URL groups contain 491 observations, matching declared counts and 34 duplicate excess observations. All phase-plus-source IDs are unique. Every source remains ineligible for production import. These checks verify accounting, not semantic uniqueness: redirect and organizer/competition reconciliation remain separate gates.

This receipt describes the implementation at inspection time. Any subsequent root changes require focused reruns; this document does not certify a future revision.

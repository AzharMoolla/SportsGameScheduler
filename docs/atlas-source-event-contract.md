# Staged source and event contract

17 December 2026. E01/E02/E06 contract for offline research and parser trials. Production schema changes are not part of this document. Existing research records remain preserved; adapters must emit this contract before canonical promotion.

## Source identity (E01)

| Required field | Meaning |
| --- | --- |
| source_id / prior_source_ids | Deterministic staging ID plus all original Pass IDs |
| source_url / canonical_url | Original URL and evidenced canonical destination; canonical unknown until checked |
| organizer_ref / competition_refs | Reviewed entity references or explicit unresolved values; never a guessed league UUID |
| source_kind | Official schedule/event, historic archive, directory, rules reference, secondary lead, unknown |
| jurisdiction / language / ruleset_refs | Evidenced scope; a global homepage is not proof of every country's fixtures |
| terms_url / rights_status / permission_evidence / rights_checked_at | Permitted, restricted, unclear or unreviewed; independent allowed field/use/caching/retention scope |
| robots_evidence / access_status | Actual client-relevant crawl policy and response outcome, with date |
| parser_version / format / cadence_policy | Versioned deterministic adapter, source shape and bounded refresh policy |
| last_attempt_at / last_successful_observation_at / next_review_at | Failure attempts do not refresh observed facts |
| source_document_refs | Authorized document identifiers, source URL, response validators, content hash and relevant page/section; not copied full articles |

One source can support multiple events or competitions. A redirect does not by itself prove semantic identity or reuse rights. Source URL equality deduplicates a fetch target; competition and event identities still require independent reconciliation.

## Event observation (E02)

| Required field | Meaning |
| --- | --- |
| observation_id / source_id / source_document_ref / source_event_id | Stable source event identity plus immutable revision evidence |
| canonical_event_id / identity_status | Existing canonical UUID only after approved reconciliation; unresolved remains null |
| sport_ref / ruleset_ref / organizer_ref / competition_ref / edition_ref | Separate typed references; unknowns explicit |
| kind / parent_event_ref / round_or_session_ref | Match, meeting, race, card, bout or session; no guessed children |
| category | Source-defined gender/open/mixed, para class, age, weight and format, each with evidence or unknown |
| original_date_text / original_time_text / precision | Original source strings and date/range/time/unknown |
| local_start_date / local_end_date / timezone / timezone_evidence | End-date inclusivity recorded explicitly; IANA zone only when justified |
| starts_at_utc / ends_at_utc | Null for date-only or unknown-time events; only derive from evidenced local time and zone |
| venue_ref / place_precision / coordinates_evidence | Country/region/city/venue/multi-site/virtual/unknown; no point inferred from a country centroid |
| participants / participant_status | Ordered teams or source-defined n-ary competitors; placeholders stay unconfirmed |
| status / status_evidence | Scheduled, tentative, postponed, cancelled, live or final; source-proven state |
| payload_hash / parser_version / material_revision | Reproducible revision and changed fields |
| publication_gate / rejection_reasons | Staged, review, approved or retired; all Atlas prototype writers currently disabled |

An edition's window is not an event kickoff. A venue coordinate is not proof the event uses that venue. A named athlete is not proof of a bout. When local times fall in a daylight-saving ambiguity or gap, request source clarification instead of silently choosing an offset.

## Observation chronology (E06)

Keep these timestamps distinct:

- **source_published_at**: timestamp stated by the publisher, nullable and never substituted with fetch time.
- **retrieved_at**: when the HTTP response arrived. A cache hit must carry the original response age.
- **observed_at**: when the current fact was actually confirmed from source content or a valid conditional 304 against the known representation.
- **parsed_at**: when the adapter generated structured fields.
- **staged_at**: when the research ledger stored the observation.
- **imported_at**: when the approved transactional writer committed it; null for research.
- **event start/end**: schedule facts, independent of all processing times.

An HTTP failure, parse failure, size-budget rejection or unexplained empty feed only updates last_attempt_at/error. It never moves observed_at forward or turns prior data fresh. A 304 can confirm the cached representation only when it is tied to the exact requested resource/validators and permitted cache policy. A model restating an old page does not refresh any fact.

Preserve previous observations and their source hashes to support reschedule/cancellation review. No delivery message is generated from retrieval alone: material changes enter a deduplicated revision outbox, and notification/social eligibility is decided separately.

## Acceptance examples

1. A 2027 tournament date range has original start/end dates, precision=range, no UTC kickoff and no guessed matches. Its source access date can be today while its publication date is unknown.
2. A match rescheduled from Saturday to Sunday retains source UID and canonical identity, with a new observed revision and old/new values.
3. A calendar request that returns 503 leaves the previous observed timestamp unchanged, records a failed attempt and surfaces age.
4. A PDF with colour-coded provisional dates retains page and visual status evidence; text extraction alone cannot approve those dates.
5. A card lists only event date; every future bout remains without its own kickoff until independently evidenced.

This is a completed data contract, not an implemented production schema, source license or connector. The current catalogue's date-only midnight storage must be interpreted through its precision fields; a future staging adapter must not copy that storage convention into a claimed kickoff.

The contract's draft-07 schemas are atlas-source.schema.json and atlas-event-observation.schema.json. Cross-field chronology, calendar/zone agreement, source-document links and publication scope are checked by scripts/atlas/observation-validate.mjs, with focused fixtures in observation-schema.node-test.mjs. Official “final” is normalized to the existing backend status finished; original source wording stays in status_evidence. A verified cancellation revision remains valid. The earlier atlas-research-record.schema.json describes a coarse research lead, not an equivalent production observation or approval gate.

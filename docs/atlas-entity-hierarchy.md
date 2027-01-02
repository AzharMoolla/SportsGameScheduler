# Atlas entity hierarchy and identity contract

T03 research contract, 17 December 2026. This specifies how to classify research before ingestion. It does not add tables, migrations or new records. Existing physical fields below were inspected in repository migrations; hosted columns must be rechecked before implementation.

## Conceptual layers and relations

| Layer | Definition / identity | Relations and non-merges |
| --- | --- | --- |
| Sport family | Broad navigational grouping such as combat sports, motorsport or esports | Groups sports/disciplines; not a league or one ruleset |
| Sport | Reviewed activity identity with names/aliases and source evidence | May have disciplines and multiple governing bodies; similar names do not establish equivalence |
| Discipline | Distinct competitive form inside a sport/family | Parent link requires evidence; a taxonomy candidate is not automatically a production sport |
| Ruleset | Versioned rules with authority, effective dates, format and jurisdiction | Many competitions may use it; one competition may have multiple rulesets/categories |
| Organizer / promotion | Federation, promoter, association, club or other responsible body | Owns/organizes competitions; not itself a sport, event or season |
| Competition | Recurring league, cup, tour, open or championship identity | Organizer + competition lineage; sponsor rename preserves reviewed identity |
| Edition | Specific season/year/numbered occurrence with category scope | Belongs to a competition; same year alone is not unique |
| Event | Scheduled contest, meeting, race or card with stable source identity | Belongs to an edition if known; event precision independent of edition date window |
| Subevent | Bout, heat, session, stage or match with an evidenced parent | Never create children by copying parent start time or guessing entrants |
| Category | Source-defined eligibility such as women/open/mixed/para, age, weight or classification | Attach at edition/event/ruleset as appropriate; not a new sport solely because participants differ |
| Place | Country/region/city/venue at evidenced precision | Multi-site/virtual/unknown remain explicit; no fake point at country centroid |

Hierarchy is a graph with typed links, not a mandatory single tree. A multi-sport festival can contain several sport editions; a competition can span locations; a bout can change ruleset/category while keeping its source identity. Unknown parents remain unresolved research references.

## Mapping to the existing implementation

| Existing representation | What it supports / limit |
| --- | --- |
| `sports(id,key,name)` and route catalogue | Existing backend families and routes; custom and Olympic Sports are containers, not candidates for mass taxonomy insertion |
| `leagues(id,sport_id,provider_key,provider_league_id,name,country)` | Provider competition identity with unique provider pair; name/country alone cannot reconcile independent providers |
| `seasons(id,league_id,label,provider_season_id,starts_on,ends_on)` | Season/edition where supplied; no assumption every tournament has a calendar-year season |
| `events(id,sport_id,league_id,season_id,venue_id,provider_key,provider_event_id,kind,...)` | Public/private event facts; provider pair identifies source record, not necessarily cross-provider canonical identity |
| `event_competitors` | N-ary participants; home/away convenience fields do not cover all sport formats |
| `event_sessions(parent_event_id,child_event_id,session_key,...)` | Evidenced parent/session relation; unique parent/session key |
| `event_bouts` | Existing card/bout support; actual column/identity reconciliation required before extending |
| `competition_templates / competition_instances` | Existing spotlight lifecycle representation; editorial presentation and lifecycle are not a complete governing-body/competition taxonomy |
| `source_targets` and provider/source provenance | Fetch targets and source observations; a URL is not a sport, league or event identity |
| `venues` | Named place and optional coordinates; verified coordinates and precision still required for globe use |
| `broadcasts(event_id,country,channel,stream_url,kind)` | Existing event/market viewing rows; current rights period and supporting evidence need review before promotion |

Code evidence: `supabase/migrations/0001_core.sql`; `20260618182703_live_spotlight_structure_cache.sql`; `20260620015428_ics_feed_ingestion_targets.sql`; `20260622024757_competition_lifecycle_spotlight.sql`; restored schema `20261007032135_restore_silbo_schema_with_restricted_access.sql`. Later migrations and deployed schema supersede historical definitions. This contract creates no speculative production fields to fit the research.

## Staging identity and duplicate gate

Retain research source IDs (for example P3-SRC-0062) separately from candidate sport IDs (SP-0735) and production UUIDs. A source can evidence many entities; an entity can have many sources. Source normalization finds possible overlap only. It never permits merging by URL, title similarity or close kickoff time alone.

Before promotion, compare existing provider identity and canonical/alias records. Then compare organizer, competition lineage, edition, category, participants, venue and original local date/time at the source's precision. Conflicts or ambiguous variants stay in review. Preserve all source links; do not overwrite a canonical event with a new research UUID. A reschedule updates an existing identity when source continuity is established. No automatic reverse-home/away merge, generic TBD merge or guessed card-bout merge.

Research records use `atlas-research-record.schema.json`; related reviewed entities may be recorded in a separate ledger keyed by stable research references until production mapping is approved. Avoid stuffing whole rulebooks or copied article text into event metadata.

## Timing, category and rights gates

Retain source date text and local precision: date, range, exact time or unknown. An edition's date range does not determine a child's time. Date-only is not midnight and cannot produce a live-state assertion. UTC conversion requires an evidenced time and timezone; a tentative timezone from venue geography is marked inferred and not silently accepted.

Women's, mixed and para identities follow actual organizer categories; never infer from names, roster photos or a sport stereotype. Para classification and age/weight categories are event/ruleset-specific. Youth/private events remain outside public discovery until the applicable policy and access gates pass.

Image permission attaches to an asset and use scope, independently of schedule-data reuse. Watch permission/availability attaches to event or edition, market and valid period. Popularity attaches to entity, market, metric and time period. None of these facts inherits automatically down every child or across all regions.

## Worked identity path and acceptance

Hornussen SP-0735 remains a provisional sport candidate. P3-SRC-0222 points to an official EHV rules reference; the [2026 rulebook](https://ehv.ch/wp-content/uploads/2026/02/Spielreglement_2026.pdf) is effective from 1 March 2026. P3-SRC-0062 is a fixture lead, not a match ID. EHV is an organizer; Schweizermeisterschaft is a competition candidate; a specific year/category would be an edition only after source review. No upcoming event, subevent, canonical UUID, photo permission or local stream is assigned by this example.

T03 acceptance: every proposed record can be labelled at the correct layer, retain unresolved links, map to existing fields only where supported, and pass the duplicate/timing/category/rights gates without introducing a production write. Subsequent implementation needs hosted schema inspection and representative sport-format fixtures, including a multi-site festival, date-only meeting, combat card, reschedule and changed category.

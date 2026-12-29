# Silbo Sports Atlas — research and delivery programme

Owner direction, 17 December 2026. **Sports Atlas** is the broad programme; “World Athletics Indoor Tour calendar” names one existing official date feed. This document is a backlog, not a claim that the research, rights, globe or guides have shipped. Visual and interaction work belongs to the **Silbo Design chat**. This team owns source evidence, data, rights, operations, editorial research and acceptance contracts.

**Current release scope.** Wiki-v1 uses the frozen Wikipedia *List of sports* revision as the denominator for sport identities. Existing Silbo sports and archived labels are reconciled against that same inventory. Order new work through the [Atlas work queue](atlas-dashboard.html#work), starting with production reliability and then near-term fixtures and local viewing, identity exceptions, and sport-profile evidence. The 133 programme milestones track delivery separately. The original Parts 1–3 and 248 country and area surveys supply sources for league, venue and territory research. [Frozen scope](atlas-wiki-scope.md) · [Country and area research](data/atlas-global-expansion-queue.json)

## North star and truth rules

Show a real, timely sporting event anywhere in the world, including sports with small audiences. A person can browse from Earth → region → place → competition → event, or ask for a genuinely random eligible event, then learn the sport and find a verified local way to watch. “Live” means an observed event state, not a calendar date inferred to be in progress. A dot represents a known place at the precision actually supplied; unknown venue stays in a non-map list. A tournament date is never represented as a specific heat, match or bout.

“More sports” should become the broadest *distinct sport/discipline* category by useful verified coverage and care, not by inventing labels or counting leagues as sports. Every added sport deserves a documented visual identity and a route to a quality image or deliberate original art. Sports, people and regions receive equal editorial respect; audience size is never presented as a measure of worth.

The package's Pass 3 has 240 source URL records, 147 calendar/fixture/PDF leads, 301 sport/jurisdiction pairs, 12 staged observations and nine guide drafts. They are **research leads**, not 240 approved connectors or published events. Existing checkout, social automation, source jobs and SEO are already live. The 17 December World Athletics adapter repair is complete; it does not cover this Atlas backlog.

## Scoring and dashboard

Each row below is one **objective batch** with an observable output. Priority: **0** foundation/reliability, **1** first product, **2** expansion, **3** experiment. Size score **1** ≤2 hours; **2** half day; **3** about a day; **5** 2–3 days; **8** 4–6 days. These are planning bands, not measured elapsed time. A row earns its score only when evidence and acceptance are recorded. If a row balloons, split it before work. Prefixes identify workstreams; the IDs are stable.

| Dashboard, 17 Dec | State |
| --- | --- |
| Programme scope | 133 objective batches across 16 workstreams |
| Planned size | 350 points: 42 P0, 66 P1, 23 P2, 2 P3 objectives; these are estimates, not earned points |
| Starting baseline | 0/133 at programme creation; current accepted status lives in atlas-status.json and the generated dashboard |
| Ready research leads | Pass 3 registry, calendar leads, directory pairs and guide drafts |
| First benchmark | A01–A04 plus S01–S03 on a capped sample; measure elapsed time, source calls, accepted records and correction rate |
| Design owner | Silbo Design chat for globe, pages, controls, posters, icons and motion |

## Batch backlog

Notation: `ID [priority/size] outcome`. Within each workstream, lower IDs generally precede higher IDs. A batch may be blocked by rights or source evidence; record that explicitly and move to another batch rather than filling gaps with guesses.

### A. Baseline and coverage accounting

1. A01 [0/2] Snapshot current sport, league, fixture and venue counts by source, precision and freshness.
2. A02 [0/2] Map existing “More sports” labels to canonical sports, disciplines, formats and competition kinds.
3. A03 [0/3] Join Pass 1–3 source IDs and normalized URLs, preserving overlap and redirect uncertainty.
4. A04 [0/3] Produce a gap matrix by sport × country/region × adult/women/para × upcoming-event availability.
5. A05 [1/2] Count combat promotions, cards and confirmed bouts separately; identify the real coverage gap.
6. A06 [1/2] Inventory present and missing venue coordinates without geocoding customer data.
7. A07 [1/2] Inventory existing image, crest, watch-link and attribution coverage by entity.
8. A08 [1/3] Establish baseline click, follow, export and return metrics using privacy-respecting existing signals.

### S. Source discovery and permissions

1. S01 [0/2] Rank Pass 3's 147 schedule leads by currentness, usefulness, format and source authority.
2. S02 [0/2] Separate official schedules, archives, directories, rules references and secondary reports.
3. S03 [0/2] Review the first ten candidate source terms, robots and redistribution/caching limits; record evidence.
4. S04 [0/3] Find federation or organizer directories with many verified competition links; measure actual yield.
5. S05 [1/3] Build a per-source redirect/canonical and edition identity ledger.
6. S06 [1/3] Seek written reuse clarification when terms are unclear; record response and allowed fields.
7. S07 [1/2] Record official corrections/contact paths without adding private contacts to public content.
8. S08 [2/3] Recheck dormant and blocked sources quarterly; do not repeatedly scrape a known dead URL.

### T. Taxonomy and geography

1. T01 [0/3] Reconcile provisional sport labels SP-0729–SP-0745 with existing IDs and prior passes.
2. T02 [0/3] Review the 26 alias rows for language, spelling, parent sport and true ruleset differences.
3. T03 [0/3] Define sport → discipline → ruleset → competition → edition → event → subevent links.
4. T04 [0/2] Keep traditional/local names and translations with review provenance, not forced English replacements.
5. T05 [1/3] Define country, subnational region, city and venue certainty fields, including “unknown”.
6. T06 [1/3] Resolve multi-site, touring, virtual and neutral-site events without false single dots.
7. T07 [1/2] Define country/territory display and disputed-place editorial conventions.
8. T08 [2/2] Review aliases and geography after organizer renames or venue moves.

### C. Calendar connector trials

1. C01 [0/3] Prototype one approved HTML schedule with immutable saved fixture and expected revisions.
2. C02 [0/3] Prototype one approved ICS feed, including UID changes, date-only and cancellation.
3. C03 [0/5] Prototype one rights-cleared PDF calendar with page-level provenance and manual QA.
4. C04 [1/3] Trial Japanese annual federation calendar family; verify formats independently before shared parser.
5. C05 [1/3] Trial one European traditional sport with real future fixtures (e.g. Hornussen or pelote).
6. C06 [1/3] Trial one North American regional sport (e.g. Québec ice canoe) with venue evidence.
7. C07 [1/3] Trial one African/Oceanian source where directory evidence leads to actual fixtures.
8. C08 [1/5] Trial a combat promotion list separately from its official bout card.

### E. Event identity, precision and change management

1. E01 [0/3] Define source record with URL, organizer, terms, parser, cadence, last observation and rights status.
2. E02 [0/3] Define staged event with source ID, edition, original local value, precision and timezone confidence.
3. E03 [0/3] Preserve canonical IDs and old URLs when aliases or duplicate providers are reconciled.
4. E04 [0/3] Reject inferred kickoffs, invented participants, bracket guesses and meeting-to-heat expansion.
5. E05 [0/3] Test postponed, cancelled, rescheduled, result and late-notice revisions against live saved calendars.
6. E06 [0/3] Separate observed-at, published-at, imported-at and event start to avoid fake freshness.
7. E07 [1/3] Stage parent event and match/bout/session containment without copied start times.
8. E08 [1/2] Publish a correction trail with changed facts and source evidence.

### G. Globe data contract (Design chat builds UI)

1. G01 [0/3] Define a public map-event payload: canonical ID, status, start precision, place precision, coordinates, source age and link.
2. G02 [0/3] Exclude private leagues, unconfirmed places, stale events and sensitive/private venues.
3. G03 [1/3] Build deterministic zoom aggregation from country to region/city/venue; return counts and IDs.
4. G04 [1/2] Define simultaneous event clustering and event selection ordering without popularity bias.
5. G05 [1/2] Supply a text/list equivalent and keyboard-readable labels for the Design chat.
6. G06 [1/3] Specify time scrubber semantics: now, next 24 hours, upcoming; never mark scheduled as live.
7. G07 [1/3] Budget payload size, cache time and stale fallback for low-power/mobile clients.
8. G08 [2/2] Measure map coverage and precision loss by region and source.

### R. Random discovery and fairness

1. R01 [0/2] Define eligible pool: fresh, public, confirmed, real upcoming or observed live events.
2. R02 [1/2] Use a seedable unbiased draw for “truly random”; show region and sport after selection.
3. R03 [1/3] Offer a separately named “surprise me” draw balanced across sports/regions; disclose weighting.
4. R04 [1/2] Avoid repeats within a short session without storing sensitive browsing history.
5. R05 [1/2] Define no-event and source-unavailable behavior.
6. R06 [1/2] Preserve user time window, accessibility and language filters without automatic follows.
7. R07 [2/2] Test fairness with thin and dominant sport pools; report selection distribution.
8. R08 [2/2] Measure random pick → guide → event → follow/export path, without invasive tracking.

### M. Photo, marks and original art research

1. M01 [0/3] For each candidate sport, seek one real action photo with photographer, original page, license and context.
2. M02 [0/2] Fallback order: permitted match photo → permitted organizer photo → cleared crest/trophy → original illustration.
3. M03 [0/3] Record separate rights for site crop, social graphic, derivative treatment, duration and attribution.
4. M04 [0/2] Flag NC/ND, uncertain uploader ownership, trademarks and identifiable-person endorsement concerns.
5. M05 [1/3] Find image sets or Commons categories with proven per-file licenses; never infer rights from collection membership.
6. M06 [1/2] Review representation: show the actual sport/ruleset and avoid stereotyped or mislabelled imagery.
7. M07 [1/2] Send sport-specific photo references, visual identity and rights status to Silbo Design chat.
8. M08 [2/3] Audit published crops, alt text, credit placement and license changes on a recurring schedule.

### V. Viewing and regional availability

1. V01 [0/3] Define market list from actual product support and use ISO country codes; record subnational exceptions.
2. V02 [0/3] Separate rights holder, broadcaster, platform, free official stream and replay.
3. V03 [0/3] Capture event/season scope, territory, start/end validity, package caveats and source URL.
4. V04 [0/2] Use “availability unknown” whenever an official guide is absent or expired.
5. V05 [1/3] Review official watch pages for first connector sports in each supported market.
6. V06 [1/3] Verify destination reachability and redirect/geo messaging without bypassing access controls.
7. V07 [1/3] Refresh volatile watch facts before event day; retire expired rights automatically.
8. V08 [2/3] Track broadcaster changes and user correction reports as review tasks, not automatic claims.

### H. Guides and historical context

1. H01 [0/2] Create a source-backed one-minute spectator primer template.
2. H02 [1/3] Research objective, scoring, format and typical duration for first approved sport.
3. H03 [1/3] Research roles/positions, phases, common tactics and terms fans will hear.
4. H04 [1/3] Research origin and development with dated primary or credible secondary sources.
5. H05 [1/3] Document regional rulesets and competition formats without stereotypes.
6. H06 [1/2] Link one real future event, or explicitly say no confirmed upcoming event.
7. H07 [1/3] Review notable teams/athletes using edition/category-specific results, without “greatest” claims.
8. H08 [2/3] Version guides by ruleset and effective date; queue corrections and retired facts.

### P. Publishing and editorial products

1. P01 [1/3] Define “24 hours in sport”: verified major and lesser-followed events in one factual roundup.
2. P02 [1/2] Retire “irrelevant sports” as public copy; use “under the radar” or “small audience, big sport”.
3. P03 [1/3] Build criteria for event significance, global spread, source freshness and equal-respect selection.
4. P04 [1/3] Research a daily lesser-known sport fact with cited guide and a confirmed event.
5. P05 [1/3] Pair a big event with a smaller event on the same day without false equivalence or mockery.
6. P06 [2/3] Create weekly world itinerary, regional weekend and first-time spectator editorial formats.
7. P07 [2/3] Create calendar-change, debut, championship and season-opening posts from material revisions only.
8. P08 [2/3] Define original long-form sport/region/league articles with human factual and image review.
9. P09 [1/3] Rework social caption sport markers: keep familiar emoji only where unambiguous, use the sport's real name or reviewed short label for others, and use a consistent plain-text fallback across X and Bluesky. Test lesser-known sports, mixed roundups, Unicode rendering, character limits, screen-reader wording and alt text; never imply an unrelated sport with a convenient emoji.
10. P10 [1/3] Maintain sourced sport-interest baselines by study and market, with approximate/unknown values and review dates; see atlas-popularity.md.
11. P11 [1/3] Maintain competition audience cohorts within sports, with separate league/tournament/series identities and metric, territory and period definitions.
12. P12 [1/3] Implement versioned editorial priority scoring and a seven-day social dry-run comparison with event importance, repetition caps and selection receipts.
13. P13 [2/3] Extend audience research by sport family and market; identify measured small audiences without interpreting absent data as low popularity.

### O. Automation, budgets and monitoring

1. O01 [0/3] Classify source volatility by event proximity, source update behavior and cost.
2. O02 [0/3] Set conditional HTTP/cache/ETag policy and source-specific low-rate ceilings.
3. O03 [0/3] Prioritize changed/near-term sources without starving long-tail calendars.
4. O04 [0/2] Use deterministic diff and hashes; no model call for every daily refresh.
5. O05 [0/3] Alert on parser failure, empty feed, unexplained count drop and stale near-term events.
6. O06 [1/3] Add a review queue for uncertain date, venue, source-right or watch-right changes.
7. O07 [1/2] Record per-source fetches, changed rows, elapsed time and freshness SLO.
8. O08 [2/3] Revalidate schedules and watch rights at season rollover; expire old facts visibly.

### Q. Research workflow and agent benchmark

1. Q01 [0/2] Define one research record schema and statuses: lead, reviewed, rights-cleared, parsed, verified, published, retired.
2. Q02 [0/2] Require URL, access date, source type, jurisdiction, sport ID, event evidence and permission evidence.
3. Q03 [0/2] Require one reproducible original source pointer per claimed fact; keep uncertainty notes.
4. Q04 [0/2] Run a ten-source human-led baseline and count accepted records/hour and corrections.
5. Q05 [1/3] Trial one bounded simple research agent on the same source class with identical rubric.
6. Q06 [1/2] Compare agent vs baseline on elapsed time, tool calls, accepted facts and review burden.
7. Q07 [1/2] Use agents only for source discovery/classification that saves measured time after review.
8. Q08 [1/2] Cap concurrent fetches, model calls and output size; never delegate production activation.

### D. Design chat handoffs and acceptance

1. D01 [1/2] Give Design chat the event-globe truth contract, map/list accessibility and low-power constraints.
2. D02 [1/2] Give Design chat drill-down, dot click, random/surprise and empty/error interaction briefs.
3. D03 [1/2] Give Design chat sport-by-sport real-photo reference and permission status.
4. D04 [1/2] Give Design chat retro banner/card/icon art direction for new sports, with category parity.
5. D05 [1/2] Give Design chat guide, local watch and source-credit content hierarchy.
6. D06 [1/2] Review prototypes for false live claims, fake coordinates, unreadable attribution and device cost.
7. D07 [2/2] Validate text alternative, keyboard/touch, reduced motion and low hardware behavior with Design chat.
8. D08 [2/2] Track accepted design assets separately from source/image rights and editorial approval.

### L. Language, inclusion and source breadth

1. L01 [1/3] Research local-language aliases from federations and rulebooks; retain original script and transliteration.
2. L02 [1/3] Search source directories in the languages of the chosen sport/region, with recorded query provenance.
3. L03 [1/2] Identify women's, mixed, para/adaptive and age-category schedules without conflating their rules or editions.
4. L04 [1/2] Review Indigenous and traditional sport names and context with authoritative community/organizer sources.
5. L05 [1/3] Verify translations of scoring, positions and competition terms with a knowledgeable reviewer.
6. L06 [1/2] Keep language and region filters explicit; no country inferred from a person's name or browser IP.
7. L07 [2/2] Measure coverage gaps by language and category, not merely by total source URL count.
8. L08 [2/3] Build a corrections pathway for organizers and community members with provenance and moderation.

### X. Scale and new initiatives

1. X01 [2/3] Build “sport passport” from explicit follows/exploration, not covert behavior inference.
2. X02 [2/2] Let people make a world itinerary of upcoming events with calendar export.
3. X03 [2/3] Create country/region pages only when real event and guide depth clears a quality threshold.
4. X04 [2/3] Add “sports at this venue this month” from confirmed venue identities.
5. X05 [2/3] Offer “first time watching” companion notes tied to a real event.
6. X06 [2/3] Offer accessible audio/text pronunciation for local sport names after language review.
7. X07 [3/3] Explore community-submitted source leads with moderation and no automatic event publication.
8. X08 [3/3] Explore organizer-supplied calendar feeds under explicit terms and identity checks.

## Research record before database ingestion

Keep the raw research ledger outside production. Minimum fields: `source_id, sport_candidate, canonical_sport_id?, discipline/ruleset?, organizer, competition/edition, country, region, language, source_url, canonical_url?, source_kind, accessed_at, source_published_at?, schedule_status, permission_status, terms_url?, robots_checked_at?, fetch_cadence?, parser_version?, event_source_id?, original_date_text, date_precision, timezone, venue_text, place_precision, coordinate_provenance?, participant_text?, status, image_candidate_url?, image_creator?, image_license_url?, image_use_scope?, image_credit?, viewing_market?, viewing_platform?, rights_period?, evidence_pointer, reviewer, review_status, uncertainty_notes`. Store citations and short factual extracts, not copied articles or rulebooks. A directory row without an event remains a directory row.

The acceptance unit is **one verified upcoming event**, linked to a canonical sport and source, plus at least an honest “watch unknown” state. A guide and usable photo are parallel enrichments; neither should delay a valid schedule. A venue without confirmed coordinates stays off the globe. Unknown audience size remains unknown; never label a sport low-viewership from intuition.

## Refresh decisions

| Record | Default review | Accelerate when | Stop/retire when |
| --- | --- | --- | --- |
| Official season calendar | Weekly in season; monthly off season | Publication window, observed source change, event within 14 days | Season closed or source removed |
| Fixture within 14 days | Daily if source budget permits | Material revision or event within 48 hours | Final/cancelled after bounded historical retention |
| Event within 48 hours | Several bounded checks if source genuinely updates | Official live/result endpoint available | Final confirmed; never simulate live |
| PDF schedule | Hash/check weekly or on announced revision | Edition update announced | Archived or replaced |
| Venue/coordinate | On source change and periodic audit | Venue relocation or correction | Identity disproved |
| Guide rules/history | At ruleset/season change; annual review | Governing body correction | Source invalid or guide withdrawn |
| Photo/license | Before publication and periodic audit | Takedown/license dispute | Rights uncertain/expired |
| Viewing rights | Season opening and shortly before relevant event | Rights announcement, redirect failure, regional complaint | Contract period ends or source no longer supports claim |

Actual per-source cadence must be adjusted using measured change frequency, rights and provider quotas. Prioritize near-term user value, but reserve a fixed fraction of every scan budget for lesser-followed sources so they are not starved. Use conditional requests and stored hashes. Separate source failure from “no events”; keep prior confirmed data with an age warning rather than refreshing timestamps without observation. Stage revisions, diff material facts, then let notification and social systems consume separate approved outbox events.

## Delivery gates and benchmark

1. **Research gate:** named source, evidence, rights and source type. No connector just because a CSV lists a URL.
2. **Parser gate:** replayable fixture, stable ID, timezone/date-only tests, count-drop alarm, per-source call cap.
3. **Publication gate:** two observations or manual review for volatile facts, canonical reconciliation, accurate precision, no private/youth listing without policy review.
4. **Media gate:** per-file permission, creator and credit, derivative/social scope, Design chat acceptance.
5. **Viewing gate:** market and period evidence. “Where to watch” absent or unknown is acceptable.
6. **Release gate:** representative live UI and data checks, rollback and monitoring. Design chat owns UI implementation.

Benchmark batches by **accepted objectives per active hour**, **verified source records per source call**, **correction rate**, **fresh near-term event yield**, **rights-cleared image yield** and **coverage gain by sport/region**. Report median and worst case, not only best case. Compare a deterministic directory extraction, a human-led ten-source pass and one bounded simple-agent pass on equivalent sources. The agent wins only if review-adjusted accuracy and time improve. No token estimate is reported unless an actual measured meter exists. Add rows to the existing `docs/BENCHMARKS.md` ledger after acceptance, not at planning time.

For that pilot, freeze the source sample, model, prompt, tool access and review rubric before comparing methods. Keep separate familiar examples and unseen holdout sources, score the latter independently, and count fabricated citations, permission mistakes, rejected records and human correction time. A small sample is a workflow smoke test, not statistical proof of agent superiority. This controlled-comparison idea is adapted from the owner's cross-project `PlanGTA_Master_Reels_2026-12-16_v4.md` technical reference, not from a tested Silbo agent result.

Local Docker is available as an optional reproducibility aid for a rights-cleared PDF extraction or parser trial: pin the image and tool versions, use a read-only input mount and bounded CPU/memory/network access, and compare extracted records against manually checked pages. Ordinary HTML/ICS source review and this dashboard need no container. Do not introduce a persistent container service or new paid dependency solely because Docker is available.

## Current reference checks

- [World Athletics watch hub](https://worldathletics.org/watch/live) says streams may be geo-restricted and directs viewers to event-specific watch pages.
- [Wikimedia Commons reuse guidance](https://commons.wikimedia.org/wiki/Commons:Reuse) requires file-level license checks; trademarks and personality rights can still matter. [Creative Commons license terms](https://creativecommons.org/share-your-work/use-remix/cc-licenses/) distinguish commercial and derivative permissions.
- [OSMF Nominatim policy](https://operations.osmfoundation.org/policies/nominatim/) limits its public service and discourages regular bulk geocoding. The globe plan does not assume free unlimited geocoding.

These links are starting policies and must be checked for the particular source, asset and deployment when used.

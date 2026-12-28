# Globe data contract and offline projection

G01 contract, 17 December 2026. The Design chat owns all globe rendering, pages, controls and motion. This data prototype supplies no public endpoint and performs no geocoding or database writes.

`scripts/atlas/globe-payload.mjs` accepts a source-reviewed public canonical event snapshot and projects a bounded set of display facts: canonical ID, sport reference, title, source-proven status, date/time precision, original local date/range, explicit zone for timed events, source observation time/age, safe HTTP(S) source URL, event path, place label/precision and reviewed point coordinates where available. Internal source notes and coordinate-evidence text are not projected.

Private/custom/sensitive venue records are rejected and their IDs are suppressed from diagnostics. Missing coordinates or unreviewed points remain in listOnly with an explicit reason; no centroid is substituted. Source/identity approval fields are upstream assertions that need a real reviewed registry and RLS-protected query at eventual integration. This projection cannot independently establish rights, provenance or source currency from the network.

The request window is a finite number from one hour to 30 days. Each marker/list collection is capped at 500 rows, sorted by event start and canonical ID; counts and truncation are explicit. The window uses UTC instants for timed events and a date-level broad window for date-only entries, whose exact start remains unknown. The optional viewer calendar day uses a supplied timezone.

A scheduled event is never promoted to live by wall-clock arithmetic. A live marker requires an exact-time event, a separate source live-state observation within 15 minutes, at most five minutes clock tolerance, a start that is not in the future, and a bounded seven-day maximum live span in this prototype. Long-duration multi-day competitions need a reviewed source-specific live-span policy instead of relaxing this guard globally.

The prototype validates strict dates/ISO timestamps, supported precision, range ordering, timezone existence, local-date consistency and safe source links. Identical repeated canonical rows collapse to one; conflicting facts hold the entire ID group in either arrival order. A privacy conflict also redacts that group's rejection identifiers. It does not convert an unproven local clock to UTC: upstream observation validation owns that, including DST folds/gaps and offset evidence.

Run `node --test scripts/atlas/globe-payload.node-test.mjs` for private/stale/repeated eligibility, date-only/live distinction, invalid dates/timezones/windows, unknown location, safe links, withheld internal notes and deterministic caps. Fixtures are synthetic and marked as such; the real 17 December venue snapshot has no verified points ready for this map.

The December 27 [venue crosswalk](atlas-wiki-venue-event-crosswalk.json)
checks four Wikidata candidate points against named OpenStreetMap footprints.
Rogers Place, Marchant Crane Centrium and RAC Arena each have a matching
venue source and a point within the named footprint. The Ken Rosewall Arena
comparison preserves a point attributed to the parent Sydney tennis centre.
The footprints are credited to OpenStreetMap contributors. The crosswalk
retains comparison results and source links. A canonical venue join is
required before release.

G01 is accepted as a defined and tested projection contract. G02/G06/G07 remain implementation/integration work: source-reviewed production query, full public response budgets/cache, accessible list data delivery and Design chat rendering still need acceptance. This document does not claim a live event globe has shipped.

## Viewer calendar and first public fixture join

A caller can supply a viewerDay with an ISO calendar date and a named
timezone. The date must be in the configured rolling window. Exact-time
events qualify by the viewer’s date while keeping the venue’s date on their
original fields. Date-only events and ranges match their published calendar
labels. They supply no inferred UTC instant or live state. An invalid zone or
out-of-window date fails closed. Tests cover date rollover, timed
versus untimed results, and the two distinct instants of a daylight-saving
fold. This is an offline date-filtering contract; production query and design
acceptance remain pending.

The [venue comparison](atlas-wiki-venue-event-crosswalk.json) records two
existing NHL fixtures at Rogers Place. Both stored UTC instants agree with
the event dates and local clocks on the official venue page when using
Alberta’s permanent UTC−06 time. Both have a Sportsnet West listing in the
dated season release. Exact present entitlement and playability remain open.
The venue row lacks location fields. The observed fixture joins are staged
without making a map point eligible. The duplicate checks retained both
existing fixture IDs and added no event records.
[Alberta clock](https://www.alberta.ca/albertas-new-time-system-abt) ·
[Regional programme](https://www.sportsnet.ca/nhl/article/sportsnet-announces-2026-27-oilers-schedule/)

The Alberta Major Projects point and the versioned Wikidata point both
fall inside the named Rogers Place building way. Their distinct positions
support building-level precision. The December 28 Canada–Latvia and
Slovakia–United States World Juniors games match existing public event IDs
at Rogers Place and Marchant Crane Centrium. Both stored event rows still
have null venue IDs. An offline check keeps the four exact fixtures in
the list while their map-display gates are open.
[Alberta project map](https://majorprojects.alberta.ca/details/Rogers-Place-Hockey-Arena/756) ·
[Hockey Canada programme](https://cdn.hockeycanada.ca/hockey-canada/Team-Canada/Men/Junior/2027/downloads/2027-wjc-can-media-guide.pdf#page=3)

## December 28 location follow-up

The earlier fixture snapshot predated the arena joins. Production then linked 13 World Juniors fixtures to Rogers Place or Marchant Crane Centrium. A later bounded read confirmed five scheduled public fixtures linked to these venues in the December 28–January 4 window. Both venue rows still lack latitude and longitude. Keep these fixtures in the real upcoming list while the coordinate acceptance gate remains open. The separate Design Workshop globe can test this state with its simulated events. [Arena crosswalk](atlas-wiki-venue-event-crosswalk.json) · [Production migration](https://github.com/AzharMoolla/SportsGameScheduler/pull/45)

## December 28 World Juniors globe rehearsal

The [offline five-fixture snapshot](atlas-world-juniors-globe-preview.json) pairs current public fixture IDs and the IIHF Group A/B cards with two versioned CC0 venue points. Each point was previously checked inside the named building footprint. All five IIHF clocks agree with production at UTC−06:00. The projection produces five scheduled fixture records at two public arena positions and zero observed live events. Database coordinate fields remain empty. Treat the sample as fixed to December 28 at 10:31 UTC. [IIHF fixture schedule](https://www.iihf.com/tournaments/2027/iihf-world-junior-championship-2027/games) · [Alberta Time](https://www.alberta.ca/albertas-new-time-system-abt)

The IIHF already lists additional named group games on December 29–31. A bounded read found no public rows for the active tournament league in that later interval. Its API-Sports job deliberately requests yesterday, today and tomorrow under the provider plan. Verify later arrivals as they enter that window before any separately sourced import. Use an official schedule reference while a canonical Silbo event ID is unavailable.

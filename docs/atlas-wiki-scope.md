# Atlas first-pass scope: Wikipedia sport inventory

The owner's 21 December decision replaces open-ended country-by-country sport discovery
with a fixed sport inventory, reconciled against Silbo's existing work. Country and
regional data remain useful for competitions, venues, terminology and viewing access.
Additional local/odd sports go into a separate extension backlog; they do not continually
expand this first release's denominator. Existing research, subscriptions and jobs remain
in place. This change performs no database import or product publication.

## Frozen baseline and honest units

The baseline is [Wikipedia List of sports, revision 1392518512](https://en.wikipedia.org/w/index.php?oldid=1392518512&title=List_of_sports).
The factual-name extraction records source revision, byte hash, attribution and license;
no article prose, media or raw HTML is committed. The local cached HTML supports replay.

| Unit | Initial count | Meaning |
|---|---:|---|
| Source list occurrences | 2,605 | Includes repeated appearances across classifications. |
| Grouped inventory review candidates | 2,176 | Leading article title, or context-qualified unlinked label; not 2,176 verified distinct sports. |
| Heading contexts | 134 | Review separately for heading-only sports/families, including swimming/rowing/gymnastics. |
| Existing Atlas taxonomy candidates | 745 | Original 717 + 11 + 17 provisional labels; not completed dossiers. |
| Existing app routes | 20 | Preserve route semantics, families and Olympic/custom containers. |
| Exact-label archive relationships | 347 of 745 | Candidate links only; 398 unmatched labels are not proven absent from Wikipedia. |
| Initial viewing countries | 40 | G20 country set plus existing 35-market catalogue; selected regional rights scopes handled separately. |

There are 355 wiki candidate groups with exact archive-label relationships and 1,821
without. One label can map to several contexts. A leading link can represent a family;
multi-link lines may contain separate sports or aliases. All occurrences and inline links
are retained. Ordinary article tables are included; navigation, footnotes and galleries
are excluded. The independent review caught table content being dropped in the draft;
the extraction and regression test were corrected before publication.

The first measurable milestone is **every source occurrence and heading accounted for**:
sport, discipline, format, family, alias, contextual/non-sport entry, historical activity,
or explicitly unresolved. Do not silently omit obscure entries or merge distinct rulesets.
Admitted real-world subjects, including existing Silbo sports, receive stable dossier IDs.
Historical/inactive sports can have profiles without invented current leagues or fixtures.
The accepted distinct-sport denominator is frozen only after that identity review.

## Reconciled execution plan

[Versioned plan](data/atlas-wiki-research-plan.json) defines **128 offline reconciliation
batches** covering candidate identity/evidence reuse, all heading contexts, app routes and
unmatched archive labels. It also groups the candidate inventory into **448 conditional
dossier packs**, normally up to five candidates each. Those packs are scheduling proposals,
blocked until identities and reuse are reviewed. Aliases coalesce before activation;
heading-only admitted subjects add a versioned amendment. Do not report 576 distinct
research goals, 576 completed tasks or a percentage of all world sport from these counts.

The [baseline](data/atlas-wiki-baseline.json) retains source occurrences and candidate IDs.
The [WIKI-APP01 route review](data/atlas-wiki-app-crosswalk-review.json) covers all 20
existing routes: 10 sport routes, eight sport or ruleset groupings, and two containers.
It keeps American and Canadian football distinct, scopes the hockey route to ice hockey,
and excludes fantasy football from the soccer identity. This review creates zero verified
profiles and does not change production routing or canonical IDs.
The provisional [WIKI-I001 review](data/atlas-wiki-i001-first-review.json) and
[WIKI-I002 review](data/atlas-wiki-i002-first-review.json) cover 36 acrobatic arts
candidates across 56 list occurrences. Four records need more review, including a
compound dragon/lion dance entry. Two organizer photo leads have unverified reuse
rights. These records carry no identity, dossier, or batch completion credit.
The provisional [WIKI-I003](data/atlas-wiki-i003-first-review.json) and
[WIKI-I004](data/atlas-wiki-i004-first-review.json) reviews add 27 air-sports candidates
across 47 more list occurrences. They distinguish regulated disciplines, equipment classes,
promoter-owned series, historical editions and record attempts. The
[WIKI-I005](data/atlas-wiki-i005-first-review.json),
[WIKI-I006](data/atlas-wiki-i006-first-review.json),
[WIKI-I007](data/atlas-wiki-i007-first-review.json) and
[WIKI-I008](data/atlas-wiki-i008-first-review.json) reviews add 100 candidates across
114 list occurrences. They distinguish competitive rulesets, cultural events, historical
records and activities requiring more evidence. [WIKI-I009](data/atlas-wiki-i009-first-review.json)
through [WIKI-I011](data/atlas-wiki-i011-first-review.json) cover fishing, rodeo, and regional
animal-event contexts. [WIKI-I012](data/atlas-wiki-i012-first-review.json) through
[WIKI-I016](data/atlas-wiki-i016-first-review.json) cover athletics field, track, road,
trail, race-walk, relay and combined events. [WIKI-I017](data/atlas-wiki-i017-first-review.json)
through [WIKI-I020](data/atlas-wiki-i020-first-review.json) cover baseball, softball,
cricket and their related, historical and adaptive codes. [WIKI-I021](data/atlas-wiki-i021-first-review.json)
through [WIKI-I024](data/atlas-wiki-i024-first-review.json) cover traditional bat-and-ball,
cue sports, croquet, bowls, curling and pin-bowling codes. [WIKI-I025](data/atlas-wiki-i025-first-review.json)
through [WIKI-I028](data/atlas-wiki-i028-first-review.json) cover skittles, dodgeball, golf,
basketball, netball and traditional ball games. [WIKI-I029](data/atlas-wiki-i029-first-review.json)
through [WIKI-I032](data/atlas-wiki-i032-first-review.json) cover folk football, association
football and rugby codes. [WIKI-I033](data/atlas-wiki-i033-first-review.json)
through [WIKI-I036](data/atlas-wiki-i036-first-review.json) cover gridiron,
Australian and Gaelic football, handball, water polo and hockey. [WIKI-I037](data/atlas-wiki-i037-first-review.json)
through [WIKI-I040](data/atlas-wiki-i040-first-review.json) cover lacrosse, polo,
regional and international net games, tennis and volleyball. [WIKI-I041](data/atlas-wiki-i041-first-review.json)
through [WIKI-I044](data/atlas-wiki-i044-first-review.json) cover volleyball variants,
pelota, Wallball, fives, racketlon and other court and ball games. [WIKI-I045](data/atlas-wiki-i045-first-review.json)
through [WIKI-I048](data/atlas-wiki-i048-first-review.json) finish the ball-game inventory
pass, review board sports and begin climbing. [WIKI-I049](data/atlas-wiki-i049-first-review.json)
through [WIKI-I052](data/atlas-wiki-i052-first-review.json) finish the climbing inventory
pass and begin combat sports, including international wrestling and local traditions.
[WIKI-I053](data/atlas-wiki-i053-first-review.json) through
[WIKI-I056](data/atlas-wiki-i056-first-review.json) review boxing, regulated martial arts,
named historical schools and organized recreational codes. [WIKI-I057](data/atlas-wiki-i057-first-review.json)
through [WIKI-I064](data/atlas-wiki-i064-first-review.json) finish combat sports and cover exercising,
flying-disc sports, gymnastics, kite sports and the first motorsport classes.
[WIKI-I065](data/atlas-wiki-i065-first-review.json) through
[WIKI-I072](data/atlas-wiki-i072-first-review.json) cover motorsport, orienteering,
pedal vehicles and skating. [WIKI-I073](data/atlas-wiki-i073-first-review.json) through
[WIKI-I079](data/atlas-wiki-i079-first-review.json) cover sanctioned target sports,
combined events, ice and roller skating, skiing and sliding sports.
[WIKI-I080](data/atlas-wiki-i080-first-review.json) through
[WIKI-I096](data/atlas-wiki-i096-first-review.json) review stacking, strength, tag, walking,
water sports, mixed events, mind sports and physical/digital competitions.
[WIKI-I097](data/atlas-wiki-i097-first-review.json) through
[WIKI-I105](data/atlas-wiki-i105-first-review.json) finish cross-listed categories,
adaptive sports, tabletop games and regional or festival competitions. The 105 first
reviews cover all 2,176 frozen candidate IDs and 2,605 source occurrences. There are
443 scope holds or splits and 71 provisional photo leads awaiting individual rights review. The
[Baseball5 dossier](atlas-dossier-baseball5.md) adds dated event, venue, rules and
historical Japan viewing evidence. The [2026 INDY NXT matrix](atlas-viewing-indy-nxt-2026.json)
records the separate INDYCAR LIVE series column for all 40 markets and names season
broadcasters for seven. It carries no current playback or rights allocation claim. The
tracker retains the open identity-review batches and dossier queue. The
[Chengdu 2025 bundle](atlas-world-games-chengdu-2025-bundle.json) links 11 scoped fixtures
and schedule records to one historical 40-market coverage review. The
[venue comparison](atlas-wiki-venue-event-crosswalk.json) links six event locations with
four coordinate evidence candidates and explicit footprint and course gaps.
[Photo evidence](atlas-wiki-photo-evidence.md) records individual file licenses and credits
for Baseball5, Pesäpallo and Taekkyeon.
The [two-sided reconciliation](data/atlas-wiki-reconciliation.json) links original SP IDs,
current app routes and source-registry labels without canonical database merges. It
includes 224 existing source labels, with 121 exact wiki candidate relationships. The
[heading review](data/atlas-wiki-heading-review.json) classifies all 134 contexts across
six planned batches, including Gymnastics as a heading-only family lead. The
[archive difference review](data/atlas-wiki-archive-difference-review.json) covers all
398 unmatched archive rows across 16 planned batches. It records 115 spelling or alias
leads, 260 related scopes, seven homonym risks, 14 extension leads, one rejected
near-match and one archive quality hold. The
[cross-batch review](data/atlas-wiki-cross-batch-review.json) records 84 scoped candidate
relationships, covering all 56 remaining pairs with identical normalized labels. The [acceptance receipt](data/atlas-wiki-accepted-research-identities.json)
clears 963 scoped sport and discipline identities for research profiling. That includes
131 disciplines with a single archive match and 165 additional governed disciplines
with a reviewed governing or organizer source and no exact archive match. The
same receipt links 67 archive aliases to already admitted scopes for research
lookup, including WPA pool disciplines, Paralympic codes and the four World
Archery disciplines. This reuses the profile identity and keeps archive records intact.
The [standalone sport review](data/atlas-wiki-standalone-sport-review.json) resolved
21 first-pass sport candidates. Thirteen were admitted for research and eight reuse
a supported existing identity where their scope matches. A follow-up added Racewalking,
Blind baseball and Five-pin bowling. Long-track speed skating, short-track speed
skating and wing foiling now have independently sourced competition scopes. The
next pass admitted Cross-country skiing, Freestyle skiing, Grand Prix motorcycle
racing, Superbike racing, Collegiate wrestling, GAA rounders, Wheelchair lacrosse
and Wheelchair pickleball. Cross-country skiing and Wheelchair lacrosse each
combine two frozen entries into one research identity. The
Competitive swimming heading uses the
existing Swimming candidate for a pool racing profile, with its strokes and events recorded
under the same dossier. The second Wikipedia Blind baseball candidate
reuses the WBSC profile, with both source occurrences traceable. 963 identities have a staged
dossier across 390 planned packs. The [Ringo extension dossier](atlas-dossier-ringo.md)
preserves prior research outside the frozen denominator. The [sprint canoe format receipt](atlas-dossier-canoe-sprint.md)
at WIKI-D360 documents a boat class within canoe sprint while its frozen identity remains a format candidate. The [profile queue](../scripts/atlas/wiki-queue.mjs) derives ready draft work
from accepted candidates and links existing drafts by pack. Run
`node scripts/atlas/wiki-queue.mjs WIKI-D222` to see one pack, or use the command
without an ID for all actionable packs. Run `node scripts/atlas/wiki-queue.mjs --scope` for a once-only inventory count that separates admitted subjects, inherited coverage and first review. Use `node scripts/atlas/wiki-queue.mjs --review discipline_candidate` to list first-review-only candidates and their original batches for that decision. The [nested scope review](data/atlas-wiki-nested-scope-review.json)
links 999 frozen candidates to parent research. The 22 athletics format
decisions preserve timed track running, road distances, race walking and
relays as separate competition objects within athletics. A further 14 athletics
decisions retain exact distances, standing jumps and aggregate events in their
reviewed track or field context. The bat-and-ball format review maps governed
competitions to bounded profiles and preserves historic and training variants
under the applicable cricket or baseball parent. The 24 family
decisions connect governing and competition context to existing profiles,
including rodeo disciplines, cricket classifications, women's and collegiate
baseball, and types of cue games. The register also covers track and field,
gymnastics, motorsport, cricket, competitive pool strokes and race formats,
CMAS finswimming formats, ICF sprint craft, single sculls, mountain-bike downhill,
the generic speed-skating family, singles, pairs and free skating, and handcycle classes.
Ten Olympic ski formats now have dated event evidence under their existing
[Alpine skiing](atlas-dossier-alpine-skiing.md) and
[Freestyle skiing](atlas-dossier-freestyle-skiing.md) profiles. Eleven
[WCA competition formats](atlas-wca-euro-2026.md) share the Combination
puzzle heading and a single championship schedule, results and archive receipt.
The historical Paralympic football entry points to distinct Blind Football and
CP Football profiles with edition-specific scope. These entries use their parent
research scope and preserve their specific event or series identity. Production
identity and publication gates stay closed. These links preserve all candidates and source occurrences. Later
evidence remains available through the source/provenance index and the prior 40 follow-up
IDs. Unmatched existing labels first get alias/heading/format review; genuine extras stay
in the extension backlog. Reusing an old fact is useful, but earns no new discovery credit.

The [2026/27 darts edition receipt](atlas-darts-2026-27-edition.json) follows one
PDC championship through 36 timed sessions. It preserves six ordered December
27 matches without individual start times and identifies official carriers in
20 markets. The Canadian announcement is corroborated. Poland's PDCTV
exception, the exact Canadian player URL and playback remain open.

The [diving dossier](atlas-dossier-diving.md) resolves the World Aquatics
springboard and platform scope. Its Super Final example distinguishes
qualifying and final scores and records named coverage in 22 panel markets.
The high-diving calendar, CMAS sport diving and recreational cliff jumping
remain separate.

The [Formula E season receipt](atlas-formula-e-2027-bundle.json) assigns 21 races to
13 venues, preserves the two races at each double-header, and records country-specific
season rights for eight of the 40 initial markets. Twenty-one panel markets have a
race-specific listing across the organizer and broadcaster sources. The organizer
records a shared service hub, explicit markets and separate stream and track times.
The Russia listing is held while service availability conflicts. The six rescheduled
or renumbered races retain their research keys.
Where two organizer timetables disagree on an hour, the receipt keeps the race date
and preserves both source links for the next guide check.

Each admitted sport uses the same 12-facet dossier contract:

1. Identity, aliases, disciplines, formats and para/adaptive relationships.
2. What the sport is, origins, history and cultural context.
3. Rules/regulations, authority, edition, scoring and important format differences.
4. Terminology, positions/roles, equipment and a beginner viewing primer.
5. Organizations, leagues, tours, championships, festivals and competition structure.
6. Reliable calendars/endpoints, date/time precision, access/reuse and source health.
7. Geographic context and key stadiums/arenas/courses/temporary venues where applicable.
8. Trophies, records, notable athletes/teams, with dated significance and current/historical distinction.
9. Viewing options by competition, edition, territory, validity, platform and access conditions.
10. Popularity/audience evidence with dated, market-specific metrics and confidence.
11. One suitable real-play photo reference with creator/license/attribution and reuse status.
12. Related-sport discovery evidence and reusable guide/article/social/emoji material.

Stars, stadiums, trophies or positions are not universal requirements to invent. Record
reasoned not-applicable outcomes. Media work is source/reference collection only; no
generation, downloads or ongoing image transmission. Design/illustration remains with
the Silbo Design chat.

## Coverage, acceptance and maintenance

First-pass competition research identifies governing/organizing sources and the major
active circuits, including reviewed women's/para/regional contexts and already researched
competitions. Each dossier states its selected competition scope and known omissions.
It does not promise every amateur league, stadium or athlete worldwide. New competitions
and editions attach beneath the existing sport without duplicating the sport identity.

Viewing starts with the plan's explicit 40-country set, which preserves Nigeria and all
current catalogue markets as well as the G20 countries. The [G20 reference](https://www.g20.org.za/about-g20/g20-members/)
distinguishes 19 countries from the EU/African Union. Neither union membership nor a
generic provider homepage proves rights. Store shared regional evidence once, with
explicit applicable/excluded territories and validity; local views project that evidence.
For each selected competition, report verified access or explicit unknown/blocked status
for each initial market. Never assume a universal stream or substitute Canada's links.

Keep **bounded review completion**, **verified factual coverage**, **question resolution**
and **publication eligibility** separate. An unknown-after-search field is a documented
gap, not verified information. Record source URL/document pointer, observed date,
validity, confidence, conflict/reuse status and next meaningful refresh trigger per claim.
No generated shells, QA, retries, storage, repairs or negative searches count as new sport
completion. No global all-sport percentage is claimed.

History/introductory material normally gets annual or correction-driven review; rules on
official changes; competitions and trophies by season; event calendars by source SLO and
event proximity; broadcast rights by season/change and before relevant events. Use source
hashes and existing evidence before fresh requests, back off broken sources, and keep
stale/unknown visible. Identity, edition, venue and source IDs support duplicate checks
before any future event or viewing import. Current production jobs are not changed here.

Pilot three dossiers after identity/reuse review: one current app sport, one community
proposal and one niche Atlas candidate. The [Baseball](atlas-dossier-baseball.md) and
[Netball](atlas-dossier-netball.md) pilots each cover the 12 facets with a 40-market
viewing review and a credited real-match image reference. The
[Taekkyeon first-pass dossier](atlas-dossier-taekkyeon.md) reuses the existing subject
and source history. It adds verified historical competition dates and official replay
leads, with territory access and image permissions open.
Record active minutes, accepted subject/facet outputs, requests, reuse, blocked gaps and
QA failures. Batch sizes/points are provisional planning estimates, not elapsed-time or
token/cost promises. Compare equivalent small-agent work only after measuring the pilot.

One bundled-source sample recorded 20 provisional batches (487 candidates and 548 source
occurrences) through WIKI-I028. About 26 minutes elapsed from the preceding WIKI-I008
receipt to WIKI-I028. This receipt-to-receipt timing includes other work and measures first
review throughput only. It carries zero accepted identity or dossier credit. Active minutes,
token cost and parallel-agent performance were not measured in this sample. The later
Baseball and Netball pilot batch took about five minutes of elapsed time, using 46 search
phrases and seven existing local artifacts. This measures dossier drafting under a
different acceptance target, so it supplies no like-for-like token or speed comparison.
The [Milano Cortina Paralympic edition receipt](atlas-milano-cortina-2026-paralympic-bundle.json)
stores one 40-market directory and links one dated medal event per sport. Named
services, audio, highlights and exact-session entitlement are separate fields.

The [Budapest athletics receipt](atlas-world-athletics-budapest-2026-bundle.json)
links twelve finals to one edition, 40 markets and the same official results book.
Nineteen markets have a named historical service with scopes ranging from a
single announced final to all three sessions. The results book gives actual
starts. The original published schedule remains a separate observation. A
site-header date can conflict with both the organizer announcement and the
result book, so check those before advancing an event date. The first-party
report counts 192 million live and delayed broadcast views across the edition
and 61,671 tickets purchased. Neither metric represents unique people.

The [affinity rule-source review](atlas-affinity-primary-rules-20261227.md)
adds current sourced comparisons for MLB/MCC and NFL/rugby union, with holds
for missing current polo rule bodies. The [audience audit](atlas-audience-sidecar.md)
compares the daily slate from a dated fixture capture without changing selection.

The [batch benchmark](atlas-wiki-benchmark.md) keeps initial inventory throughput
and subsequent dossier drafting measurements together.

## Refactor decisions and verification

The [work queue](atlas-dashboard.html#work) is the active order of work.
Review batches, profile packs, and earlier programme objectives are supporting
records. Scope and draft counts are derived from the same frozen sport entries.
Update each entry's research receipt and regenerate the dashboard to advance
the queue. The programme ledger tracks its original objectives separately.

The structural problems were overlapping country/sport/history units, implicit evidence
reuse and a moving worldwide target. One frozen source inventory, explicit relationships,
one dossier contract and a separate extension backlog address those links. Existing 133
programme outcomes, 235 recent activities and prior 40 follow-ups remain historical or
supporting views. They are not added to this release's sport denominator.

Replay with `node scripts/atlas/wiki-inventory.mjs .cache/atlas-wiki/list-of-sports-1392518512.html`.
The parser uses the installed browser only as an offline HTML parser; scripts and all
requests are disabled. Changes to the pinned source or extraction require scope review,
regression checks and a new plan version, not silently regenerated completion credit.

Independent offline QA reproduced all 2,605 occurrences and 2,176 candidate groups,
verified once-only batch membership for those groups, all 134 headings, 398 unmatched
archive IDs and 20 app routes, and checked both plan input hashes. All batch IDs are
unique and earn zero research credit from this refactor. Parser tests cover ordinary
sport tables, nested variants, aliases, contextual plain labels and source/plan coverage.

Integration checks passed: lint, TypeScript, 337 Vitest tests, 181 Atlas checks and
129 desktop browser tests (one intentional skip), including the offline table parser
regression. Design independently checked the tracker at mobile and desktop widths.
The actual staged-index public-export check is required before pushing.

Run `node scripts/atlas/dossier-market-audit.mjs` to check each staged dossier's
40-market accounting before an import or rights handoff. A shared edition
matrix stays attached once to its source and can support multiple dossiers
at that same scope. The audit flags missing, repeated and out-of-panel
country codes, plus layouts it cannot read. A structurally complete panel
may include unknown rights or unverified playback for any territory.

The [2027 United Cup receipt](atlas-united-cup-2027-bundle.json) applies this
boundary to 25 announced ties at two venues. Its 18 group pairings carry the
official daily schedule. Seven bracket slots retain unknown teams until
qualification. The published starting window belongs to the tie. Individual
rubbers have separate clocks and should be promoted only with evidence. The
official broadcasters directory names 39 panel markets, with no explicit 2027
date on the page. Independent dated 2027 coverage exists for Australia,
Germany, Great Britain, Japan and the United States. Nigeria, Ghana, Kenya and
South Africa have an organizer SuperSport lead. Country-specific programme,
offers and playback are checked independently. The cache should revisit each
group schedule near event day and immediately after a confirmed revision.
Settled results need a single final evidence refresh after the tie.

The [2027 World Juniors receipt](atlas-world-juniors-2027-bundle.json)
checks six games against six existing public WCH U20 fixture IDs. The
December 28 Alberta schedule includes Slovakia–United States at 14:30 and
Canada–Latvia at 17:00. Latvia’s exact TV3 Play listing falls on December 29
locally. JOJ Šport lists Slovakia–United States with a separate half-hour
pregame studio. TSN/RDS and NHL Network cover the relevant games in Canada
and the United States. Existing fixture IDs are available for a future
verified watch-link attachment. Local playback checks remain open.
ČT lists both games in Czechia, including the separate 21:00 CET programme
for Slovakia–United States and the midnight-local Canada–Latvia listing.
SVT provides the exact Slovakia–United States listing in Sweden. Finland's
HBO Max edition rights and Sweden's Expressen edition rights corroborate
secondary schedules for other games. Keep those programme leads separate
from the exact broadcaster destinations.

The tracker distinguishes unresolved follow-up research from first reviews that still
need a second pass. Follow-up holds carry the exact original candidate ID and review
receipt, the remaining identity question, and any public sources checked. A later
admission, alias or parent-scope placement replaces the active hold without creating
another candidate. [Follow-up hold ledger](data/atlas-wiki-followup-holds.json)

The December 28 checkpoint covers all 2,176 distinct candidate IDs at both
review stages. The remaining 188 holds have explicit reopening criteria.
The 26 rows that reuse another profile and the 999 rows kept under a parent
retain their original candidate and source occurrences. The 963 standalone
research identities remain the denominator for dossier drafting. Use the
[ordered tracker](atlas-dashboard.html#work) for current draft and review
counts as each dossier is attached.

## Dossier release reviews

An optional release review sits on the same accepted candidate as its dossier.
Use the twelve requirements and record a checked date, a scope-specific finding,
and source links for each. An unknown or blocked area remains open. The tracker
counts a completed review separately from a fully verified profile. If the
dossier text changes, the review returns to the queue for confirmation.
A review establishes evidence at its recorded scope. Import and publication
require their existing approvals and checks.

Run `node scripts/atlas/wiki-queue.mjs --release` from the repository to see
reviewed profiles ordered by fewest remaining requirements, with source links
and findings under each open item. Add a requirement ID such as `viewing` or
`media` to work through a shared gap across profiles. A stale review needs
confirmation against the latest draft before its findings contribute to these
counts. Every item keeps its existing candidate ID and dossier.

### Fast profile review

Run `node scripts/atlas/wiki-queue.mjs --release --shortlist` to list the existing reviewed profiles with one or two unresolved requirements. This is a shortlist for evidence work. A single rights or rulebook gap can still require a publisher decision. Group remaining tasks by federation, competition, broadcaster, or media source and open the shared source once. Reuse its evidence only where the edition, discipline, and territory match.

1. Start with one documented gap and a new evidence trigger, such as a published replay, dated programme, official result or asset licence. Enter it against the same profile and edition IDs.
2. Batch first reviews of profiles from the same competition or governing family. Verify each profile’s sport-specific rules, session, result and media scope. Keep exact competition photos and a general licensed sport reference separately labelled.
3. Record the real blocker for any unresolved item. Keep an announced programme distinct from playback. Keep historical qualified evidence and the next edition’s rights separate. Reopen on the specified event or rights change rather than repeating a general search.

Run `node scripts/atlas/wiki-queue.mjs --first-review` to see unreviewed drafts grouped under their existing dossier batches. Add the batch ID to see only its remaining profiles. A batch with shared official results or regulations can reduce source lookups, while each profile still needs its own evidence.

The work queue reports completed reviews, cleared profiles and remaining requirements separately. The [batch benchmark](atlas-wiki-benchmark.md#profile-release-review-triage) records results and the remaining blockers.

The Hakone pilot confirms the competition scope, rules, Japan viewing
announcements and action photo license. The review keeps live playback,
other viewing markets, source reuse permission and precise location evidence
open. The related claims and their sources are in the same research identity.

## Checking fixture identities before import

Run `node scripts/atlas/edition-identity-audit.mjs` from the repository to
check the edition index and find fixture references that require reuse.
The audit reads the same edition links as the dashboard. It compares explicit
edition keys, known provider fixture IDs and named match locators. A repeated
key can be two references to one game. Check the referenced rows and attach
verified schedule and viewing evidence to the existing fixture.

At the December 29 checkpoint, the audit read 238 index entries. It verified
78 explicit edition keys, including named editions within grouped receipts,
and found zero repetitions among 545 recognized fixture keys from 39 receipts.
The grouped-receipt check found and resolved Winterthur's repeated FIE edition ID.
Added namespaces cover named MLB, Hockey Canada, LFH, CBV, WNBL and WKBL fixture
IDs, official scheduled IBU race URLs, NZC archive IDs and regional USA Curling draw IDs. Other receipts
still need manual namespace review. Programme IDs, unscoped provider numbers and varying venue or date
claims need their own evidence. Every unkeyed fixture needs a provider
namespace and a canonical database match before import.

The work queue shows the current draft, review and identity counts from the
research registry. Open each review for the exact scope, dates and remaining
gaps. [Identity scope](data/atlas-wiki-nested-scope-review.json) · [Work queue](atlas-dashboard.html#work)

For a frozen entry without a linked article, read any footnote attached to the
exact occurrence before searching by name. The frozen Squash-volleyball entry
points to a wall-assisted volleyball warm-up. The adjoining Australian
Squalleyball entry and the Japanese namesake have different source trails.
[Frozen occurrence and references](https://en.wikipedia.org/w/index.php?oldid=1392518512&title=List_of_sports#Net_and_wall_games)

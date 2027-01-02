# Atlas source triage — 17 December 2026

**Research staging only; no database writes, connectors or media publication.** The owner explicitly required duplicate prevention. Every record preserves its original P3 source ID and URL; no source is promoted to production or merged with a competition/event identity by this script.

Run `node scripts/atlas/triage-sources.mjs` to reproduce the JSON from the preserved Pass 3 CSV. Input SHA256, count assertions, original verification status, manual review notes and ranking basis are retained. The optional `--robots` flag makes one bounded robots request per reviewed host; normal regeneration is offline. [Machine-readable output](data/atlas-source-triage.json).

## What is established

240 original records remain distinct: **147 schedule candidates, 34 directories, 20 authority references, 17 reports/announcements, 15 rules references and seven results archives**. The 147 schedule candidates are exactly the original CALENDAR/FIXTURES/PDF/EVENT subset. This reconciles the package count rather than adding a second queue.

Each record has a currentness state. Ten sources were manually inspected; the other 230 remain explicitly unverified. Old-year string matches are only review hints. No source is classified as a currently usable official feed merely because it has a federation name. The deterministic ranking prioritizes observed future dates and reviewed sources, then fixture/calendar formats; it is a research queue, not an approved ingestion order.

## First diverse ten-source inspection

| Original ID | Source and evidence | Outcome |
| --- | --- | --- |
| P3-SRC-0001 | [Uganda Woodball events](https://ugandawoodball.org/events/) | Its “upcoming” cards have October/November 2026 dates that are now past. Training, retreats and junior events are mixed with competition. Good stale-label and event-kind rejection fixture. |
| P3-SRC-0004 | [WAF two-page calendar](https://www.waf-armwrestling.com/wp-content/uploads/2026/01/2026-WAF-CALENDAR-International.pdf) | Historic 2026 championship and para/deaf categories. Colour distinguishes final from provisional dates; plain text alone loses this information. |
| P3-SRC-0025 | [Japanese Kyudo federation](https://www.kyudo.jp/schedule/taikai/) | National calendar under Reiwa 8; adult, university and junior categories coexist. Remaining fiscal-year dates and individual event details need review. |
| P3-SRC-0031 | [Japanese ground golf](https://www.groundgolf.or.jp/tournaments/upcoming-tournaments/) | Multi-year tables include a 2027 Daisen/Akita gathering with unknown dates. Do not extrapolate prior-year dates. |
| P3-SRC-0112 | [Wheelchair Basketball Canada](https://www.wheelchairbasketball.ca/events/event-listing/) | Federation/event and media-resource leads. Navigation includes 2027 Canada Winter Games; future dates and age/category eligibility need event-level inspection. |
| P3-SRC-0131 | [Cestoball Argentina](https://cestoball.ar/eventos/) | National women/men league fixtures and results links; national-team season announcements are not event-date evidence. |
| P3-SRC-0168 | [Surf Lifesaving NZ announcement](https://www.surflifesaving.org.nz/news/2026/april/202627-national-events-lineup) | Future national championships in March/April 2027 are listed with places. [Terms](https://www.surflifesaving.org.nz/privacy-terms) require prior written consent for automated gathering and incorporation into another service. Connector work is blocked pending permission. |
| P3-SRC-0191 | [RISE 2027 schedule](https://rise-rc.com/schedule/scheduleyear/2027/) | Confirmed date/venue candidates, including RISE204 on 24 January at Korakuen Hall. Awards entries must not become fight cards; bouts need separate evidence. |
| P3-SRC-0195 | [ONE official events](https://www.onefc.com/events/) | Card names and venues appear, but dates are absent from extracted listing text. [Watch guide](https://www.onefc.com/how-to-watch/us/one-friday-fights-183/) is event/market-specific. [Terms](https://www.onefc.com/terms-of-use/) require permission for republication beyond personal/non-commercial copying. |
| P3-SRC-0215 | [Senior Broomball Nationals](https://broomballnationals2027.ca/) | Tournament window: 13–17 April 2027, Silent Ice Center, Nisku, Alberta. No individual-game kickoffs established. |

The sample covers Africa, Asia, North America, South America, Oceania, combat, traditional sports, para sport and a PDF. It is a deliberate small workflow sample, not a statistically representative benchmark.

## Crawl, media and viewing limits

All ten robots URLs were attempted with the web tool, which could not retrieve them. Ordinary direct retrieval then obtained nine robots files; ground golf returned 404. The JSON retains statuses, hashes, resolved URLs and directives. A crawl rule is not a copyright license. Cestoball declares a 60-second crawl delay. Wheelchair Basketball Canada and other sites have named-bot restrictions that must be interpreted for the actual future client; no blanket allow is inferred from a wildcard group.

Two explicit restrictive terms pages were reviewed (SLSNZ and ONE). For the other eight, permission remains unresolved; no written redistribution, caching or image grant was established. This means **S03 is incomplete**, not passed merely because robots receipts exist. Do not revisit SLSNZ with automated extraction until permission is resolved.

Each of the ten records carries an image finding and watch finding. Event thumbnails, logos, galleries and media-resource links are reference leads only; **zero images are cleared for site/social/derivative use in this pass**. ONE is the only inspected source with a concrete official event/market watch guide. No universal or Canadian-only viewing default is introduced.

## Acceptance recommendation

- **S01:** triage ranking delivered with explicit unknown currentness and source-authority states; all 147 schedule leads accounted for.
- **S02:** inherited kinds separated across all 240 sources; official/current promotion remains a reviewed fact rather than a naming assumption.
- **S03:** partial. Ten robots checks and two substantive terms reviews completed; eight rights reviews remain. Both known restrictions remain blocked.
- **Q04:** not complete. This is an initial ten-page inspection, not a full independently reviewed source-research benchmark with verified facts and actual active labour timing.

Highest-value next steps are rights clarification before any connector, detail-page review of broomball and RISE, replacing stale woodball labels with actual date comparisons, and retaining original year/provisional evidence in PDF extraction.

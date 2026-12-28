# Future event observations — sample 01

Observed 17 December 2026 from official public source pages. **Ten observations across six sport families: seven new research observations, three reobservations of existing package events. Zero production-eligible records and zero database writes.** [Structured staging records](atlas-event-research-01.json).

The source registry was checked first. Every observation reuses its reconciled staging source ID and original P3 ID. Three events already exist in the package's P3 event CSV, so they are explicitly reobservations rather than additional event records. Source-level URL matching does not prove event-level database uniqueness; canonical identity reconciliation remains a later gate.

| Staged event | Published date/range | Published place | Evidence |
| --- | --- | --- | --- |
| January Grand Sumo Tournament | 10–24 January 2027 | Kokugikan | [Nihon Sumo Kyokai](https://www.sumo.or.jp/EnTicket/year_schedule/-54), first/final-day columns |
| March Grand Sumo Tournament | 14–28 March 2027 | EDION Arena Osaka | [Same official schedule](https://www.sumo.or.jp/EnTicket/year_schedule/-54) |
| May Grand Sumo Tournament | 9–23 May 2027 | Kokugikan | [Same official schedule](https://www.sumo.or.jp/EnTicket/year_schedule/-54) |
| Le Defi des glaces de Rimouski | 23 January 2027; time unconfirmed | Parc national du Bic | [Official circuit event detail](https://canotaglace.com/project/le-defi-des-glaces-de-rimouski/) |
| Carnaval de Quebec ice canoe race | 7 February 2027, 12:30 local text | Port de Quebec, Quais 19/21 | [Official circuit event detail](https://canotaglace.com/project/carnaval-de-quebec/) |
| Senior Broomball Nationals | 13–17 April 2027 | Silent Ice Center, Nisku, Alberta | [Official host](https://broomballnationals2027.ca/); reobservation |
| Canadian Ringette Championships | 28 March–3 April 2027 | Halifax, Nova Scotia; venue unknown | [Ringette Canada](https://www.ringette.ca/events/canadian-ringette-championships/); reobservation; mixed age scope |
| RISE204 | 24 January 2027 | Tokyo, Korakuen Hall | [RISE official 2027 calendar](https://rise-rc.com/schedule/scheduleyear/2027/) |
| Tikitapu Sprint Regatta 2 | 23–24 January 2027 | Lake Tikitapu, Rotorua | [Canoe Racing NZ season dates](https://canoeracing.org.nz/crnz-event-dates-for-2026-2027-season/) |
| NZ & Oceania Canoe Sprint Nationals | 5–7 March 2027 | Lake Karapiro | [Same official season dates](https://canoeracing.org.nz/crnz-event-dates-for-2026-2027-season/); reobservation |

## Precision, category and identity

All dates remain original local date values. Range ends are inclusive in these research records, explicitly labelled; an eventual ICS adapter must convert to exclusive end dates. No midnight is asserted as a kickoff. Carnaval supplies a local start time but no explicit IANA zone/offset, so its timezone remains unresolved and no UTC value is created.

No heats, daily sumo bouts, ringette games or fight-card bouts were synthesized from parent dates. RISE's exact sport/ruleset candidate stays unresolved rather than automatically mapping every striking card to a K-1 label. Ringette's parent championship includes U16, U19 and NRL; publication requires division and youth-policy review. “Senior” broomball context does not supply individual division fixtures.

Staging keys are authored organizer/edition identity hints, not official UIDs. They exclude dates so a reschedule updates evidence rather than inventing a new event identity. Provider/source-event UID is null where none was established.

## Rejected and conflicting outcomes

- [Course Tigidou detail](https://canotaglace.com/project/course-tiguidou-21-fevrier-2026/) conflicts with the circuit page/title: the latter names 31 January 2027, while its body still says 21 February 2026 at 10h. It is held for correction, not counted as a confirmed future race.
- The circuit page retains a “2023” heading while individual 2027 dates are updated. Rimouski and Carnaval detail pages corroborate those particular dates; no broad year replacement was applied.
- CRNZ's school championship date explicitly awaits approval. It is excluded as a provisional youth event rather than silently labelled confirmed.
- Ticket-sale and sumo-ranking-release dates are distinct from tournament first/final dates and were not imported as sporting events.

## Permissions and media

All use scope remains unresolved for future automation/republication. This bounded pass stores short factual research observations and source pointers; it does not activate a connector. No explicitly restricted SLSNZ, ONE, Ground Golf, Kyudo or WBC calendar was collected again.

Photo references remain in the separate media-rights ledgers. The ice-canoe records link to the existing historical photo candidate only; no image is represented as depicting these 2027 races. Viewing availability is unknown for this sample. No photos were downloaded, generated or sent for recurring previews.

Acceptance is a ten-observation staging deliverable with dedupe and uncertainty evidence. Rights clearance, timezone verification, DB identity matching and production import remain unaccepted.

## January Grand Sumo follow-up

The [December 28 research bundle](atlas-hatsu-basho-2027-bundle.json) extends the same January edition with JSA guide 639, 15 days of programme clocks and territory-specific evidence. Date precision at the parent edition remains unchanged. The daily guide distinguishes first bouts, venue doors and ring-entry ceremonies. The Fukushima and London programme windows describe public screenings at those locations.

## Quebec ice canoe follow-up

A [circuit review](atlas-quebec-ice-canoe-2027-bundle.json) extends the existing Rimouski and Carnaval records. Rimouski remains date-only and two circuit detail pages still carry conflicting prior-year dates. The Carnaval race clock remains provisional due to tide and source conflicts. The local audio positions are in-person destinations.

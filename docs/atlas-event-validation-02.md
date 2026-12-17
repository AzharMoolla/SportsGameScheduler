# Independent event research validation 02

17 December 2026. Reviewed `atlas-event-research-02.md/json` against the preserved Phase 2/3 observation CSVs, research batch 01, the Phase 1 sport IDs and five current official source pages. This accepts a bounded research-staging receipt only. No record is accepted for import, public promotion, calendar ingestion or alerts.

## Counts and duplicate treatment

The JSON has seven date ranges and five distinct research sport references: SP-0050 underwater hockey, SP-0363 dragon boat, SP-0270 sport boules, SP-0329 ski orienteering and SP-0328 mountain-bike orienteering. All five ID/label pairs match the preserved Phase 1 taxonomy.

One exact prior observation exists in the original **Phase 2** CSV: Australian Underwater Hockey National Championships, 5–13 January 2027. Its original calendar URL differs from the new detailed evidence URL, but it is correctly recorded as a reobservation, not a new event. The other six research windows do not repeat the inspected Phase 2/3 event rows or batch 01's named events. This establishes local ledger novelty only; canonical database matches remain untested.

The seven rows consistently keep timezone, UTC start, participants and canonical event IDs null, and productionEligible/importEligible/publicationEligible false. No sourceEventUid is fabricated.

## Primary date/precision checks

| Observation | Independent result |
| --- | --- |
| Australian underwater hockey nationals | **Pass as parent/setup range, reobservation.** Official detail gives 5–13 January 2027 at Doone Kennedy Hobart Aquatic Centre. The first day includes setup/training/ceremony; competitive junior matches begin the next day. Do not show the entire range as continuous matches. |
| Veterans & Masters Women's competition | **Pass as planning-caveated weekend.** Official calendar gives 20–21 February 2027, North Adelaide. The page also says expressions of interest and costs/pool booking remain to be settled. Retaining a provisional planning caveat is appropriate despite “confirm” wording. |
| Toronto dragon boat festival | **Hold edition consistency.** Detail header gives 12–13 June 2027 at Centre Island; a body paragraph still calls it the 2026 festival. The producer records the contradiction. No independent correction of the body year is justified. |
| FFSB Tirs Sportifs | **Pass as season-normalized range.** First 2026/2027 block gives 03–04 AVR., St-Maurice de Beynost. The 2027 year is normalized from the explicit season context, not printed beside the card; keep that derivation. |
| FFSB Para Sport-Boules | **Pass as season-normalized range.** Same block gives 26–28 JUIN, Montceau les Mines. Para label is explicit; specific classification and discipline remain unknown. |
| World Ski Orienteering Championships | **Pass as SkiO parent window.** IOF upcoming card gives 9–14 February 2027, Lillehammer, Norway. No exact competition race start is supplied. |
| World MTB Orienteering Championships | **Pass as MTBO parent window.** IOF upcoming card gives 10–16 June 2027, Madona, Latvia. This cannot become road cycling or generic foot-orienteering coverage. |

Sources inspected: [UHA nationals detail](https://underwaterhockeyaustralia.org.au/events/nationals-2027), [UHA calendar](https://underwaterhockeyaustralia.org.au/events), [Toronto organizer detail](https://gwndragonboat.com/festivals/toronto-internationaldragon-boat-race-festival/), [FFSB championships](https://www.ffsb.fr/championnats-de-france.html), [IOF LIVE](https://orienteering.sport/live/).

The IOF LIVE page also lists Junior World Foot Orienteering on 12–17 July and World Foot Orienteering on 10–14 August. Those are different subjects from the retained SkiO/MTBO rows. Their previously noted conflicting start-day scopes were correctly excluded; this validation does not settle parent-versus-race dates for those omitted events.

## Source identity and authority

The new UHA detail page is additional evidence for the existing championship, not a new source-event identity. The IOF LIVE URL is distinct from Eventor discovery URLs; the receipt preserves that distinction. Original research registry IDs are discovery provenance, not official organizer UIDs.

Manual observation of public factual dates does not establish rights to automate polling, redistribute a feed, copy media or republish a whole source page. No terms page was needed to reject such an inference: the producer already leaves sourcePolicyStatus unknown. No permission is newly cleared by this review.

## Suggested enrichment and correction boundaries

No date correction to the seven stored ranges is requested. Retain the Toronto contradiction as a machine-readable hold in any later normalized event schema; a free-text caution must not be lost during conversion. Keep FFSB year derivation tagged as season-derived, not verbatim complete date text.

UHA's page contains additional explicit category/age and session-clock details. Those could support a separate reviewed child/category pass, but they should not be silently inserted into this parent-range receipt or converted to UTC without timezone evidence. Preserve youth/publication-policy review before listing children.

This validation checked the evidence needed for seven retained windows, not every excluded candidate or the producer's complete underlying network operation count. Five distinct primary URLs were inspected, with cached text lookups for the three ambiguities; no connector payload, media, private account, database or outreach was accessed.

## Acceptance

**PASS for honest research staging and local duplicate accounting**, with Toronto held and FFSB season derivation retained. **NOT ACCEPTED for production import or seven newly publishable events.** Any future promotion still requires canonical reconciliation, source policy, category/public scope, date precision and fresh source review.

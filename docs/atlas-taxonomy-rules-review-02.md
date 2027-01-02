# Taxonomy rules review 02 — five consequential non-merges

Checked 17 December 2026. Read-only primary-source research; no aliases, canonical IDs, events or production records changed. This extends, and does not overwrite, the original 26-row [alias review](data/atlas-taxonomy-review.json). Decisions below concern identity and duplicate prevention; they do not grant source-data or image reuse rights.

## Rink hockey → SP-0045 Rink hockey (quad)

**Decision: separate discipline context required; keep candidate, no automatic alias.** World Skate maintains distinct [rink-hockey](https://www.worldskate.org/rink-hockey/about/regulations.html) and [inline-hockey](https://www.worldskate.org/inline-hockey/about/regulations.html) rule catalogues. Its [January 2026 rink clarification](https://www.worldskate.org/rink-hockey/about/regulations.html?download=8268:clarifications-rink-hockey-rulebook) identifies regional implementation dates for new rink rules: after 1 August 2025 in Europe and 1 January 2026 elsewhere.

The live catalogues already list 2027 books. The attempted official 2027 rink-book retrieval was inaccessible in this pass. An old 2023 rule excerpt prohibits inline skates, while secondary 2026 descriptions differ. Therefore do **not** use a blanket “quad skates only” equipment assertion as a current identity test. The meaningful verified distinction is the separately administered discipline/rules catalogue. Require the organizer's exact rink competition and in-force rules before mapping SP-0045; generic roller hockey is insufficient.

## Touch football → SP-0022 Touch rugby

**Decision: conditional same-sport naming candidate in TFA/FIT context; generic label remains unresolved.** [Touch Football Australia](https://touchfootball.com.au/about-touch-football/rules/) currently identifies its eighth-edition rules. Its [linked official book](https://tfa-cms.nrl.digital/media/4424/tfa-8th-edition-rulebook-a5-v6.pdf), preamble, explicitly permits local adaptations and refers alternative League Touch, Beach Touch and junior formats separately.

The [FIT rules hub](https://internationaltouch.org/what-is-touch/the-rules/rules-of-the-game/) acknowledges TFA's rules contribution. This supports a provenance-qualified Touch Football naming relation, not an alias for every sport called touch football. An American-football-derived touch event is not identified as this rugby-derived discipline by the shared words alone. Record organizer/rulebook and local variant first; the stored broad target label still needs canonical naming review.

## Brazilian jiu-jitsu → SP-0167 / SP-0168

**Decision: same parent discipline, distinct gi/no-gi competition formats.** The [IBJJF uniform rules](https://ibjjf.com/uniform) have separate Gi and No-Gi requirements. A generic BJJ label cannot choose one. [IBJJF's 13 November 2026 update](https://ibjjf.com/news/official-ibjjf-rules-update) says its listed changes take effect on 1 January 2027; it includes No-Gi attire changes. Future rules are not automatically current before their effective date.

Do not merge a gi and no-gi division with the same organizer/date/athlete names. Require division, attire/ruleset and edition evidence. This pass does not establish all submission, age or belt restrictions, nor equate IBJJF rules with every BJJ promotion.

## Kabaddi (style unspecified) → SP-0227 / SP-0228 / SP-0230

**Decision: parent label with distinct style candidates; no child selected.** The [International Kabaddi Federation rules hub](https://ikfkabaddi.org/rules.html) links an [official rules compilation](https://ikfkabaddi.org/images/new-IKF_Rules.pdf?v=20261208) with separate sections for standard Kabaddi, Indoor, Beach and Circle Style. Its contents give book pages 2–24, 25–38, 39–52 and 53–66 respectively; PDF page positions differ.

The query parameter is a retrieval/cache identifier, **not** a verified rule effective date. No explicit edition/effective date was established from the opened cover/contents, so date applicability remains unresolved. The hub separately links Asian Games 2026 rules of play. An event's actual sanctioning body and adopted style/rules must select the child candidate. Similar raid terminology or a rectangular venue cannot substitute for that evidence.

## Cricket → SP-0124 / SP-0125 / SP-0126

**Decision: parent sport with distinct Test/ODI/T20 formats; no generic child alias.** The [ICC playing-conditions hub](https://www.icc-cricket.com/about/cricket/rules-and-regulations/playing-conditions?appview=true) lists separate October 2026 men's Test, ODI, T20I and four-day Test documents, separate women's documents, and competition-specific conditions. The [linked men's T20I document](https://images.icc-cricket.com/image/upload/prd/bsxcho7ufe2pjban0wjp.pdf) identifies its October 2026 scope.

Do not infer T20 solely from a one-day fixture date, inherit men's rules into a women's event, or promote every local limited-overs league to an ICC international format. Require edition/competition regulations and innings/overs format. Rain reductions and rescheduling do not alone create a new sport or canonical event. Local, indoor, blind, tape-ball and other forms remain separate review paths.

## Result and acceptance

Five original rules-dependent rows now have primary evidence and explicit guarded decisions. None is an unconditional safe merge. One is a context-qualified naming relation, two are parent/format classifications, one retains a discipline/version gap and one has a style/effective-date gap. Rules-dependent ambiguity is now narrowed and documented, not concealed behind a similarity score.

Before any import, reconcile existing organizer, competition, edition, category and source IDs. Keep the original source label and research IDs. The output JSON records automaticMerge=false throughout; no change to the original taxonomy ledger or live schema is implied.

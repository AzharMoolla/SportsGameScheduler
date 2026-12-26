# Atlas taxonomy reconciliation — batch review

17 December 2026. Read-only local research. No database records, aliases, routes, icons or live fixture classifications changed.

## Evidence and reproduction

Run `node scripts/atlas/taxonomy-review.mjs [archive-root]`. The default archive root is the preserved master package under the owner's Codex handoffs folder. Output is [atlas-taxonomy-review.json](data/atlas-taxonomy-review.json). Inputs are the exact current `src/domain/sports.ts`, `src/pages/OtherSports.tsx`, Phase 1 master taxonomy, Phase 2 additions and Phase 3 additions/alias CSVs. Original source URLs, source IDs, labels and requested decisions are retained.

The script checks 717 Phase 1 labels, 11 Phase 2 additions, 17 Phase 3 additions and all 26 alias rows; it fails if that archive shape changes or any cited target ID is missing. It emits review candidates, never an import or SQL statement.

## A02 — current More sports inventory

The current route catalogue has 20 route entries. Eight secondary sport routes appear through More sports: cricket, rugby, volleyball, handball, cycling, snooker, darts and esports. The page also carries nine proposal/import/community labels: badminton, table tennis, squash, lacrosse, pickleball, netball, field hockey, water polo and softball. Those nine have no corresponding current route-catalogue entry; their display does not establish live supported fixtures.

Route keys and canonical family keys differ for football/american_football, combat/combat_sports, track/athletics and olympic/olympic_sports. These are application navigation aliases, not new sport identities. More sports uses the custom route as a directory container; custom is not a single sport. Olympic Sports is a multi-sport container. Rugby, combat, motorsport and esports are broad families; cricket has formats and cycling has disciplines. Their scope must be resolved from competition evidence before any fine taxonomy join.

All route entries and proposal labels have candidate archive mappings where label or known family evidence supports them. An absent or ambiguous match is explicit. The archive lacks an exact conventional Golf label, illustrating why a research taxonomy cannot silently replace the current product taxonomy. Motorsport's formula-car candidate is an example discipline, not a claim to cover every motor sport. No league name in flagshipLeague is promoted to a sport.

## T01 — provisional additions SP-0729–SP-0745

All 17 Phase 3 additions were compared against the 717 Phase 1 labels and 11 Phase 2 additions using accent-insensitive punctuation/spacing normalization. There are zero exact normalized prior-label matches. **This does not establish 17 unique new sports**: semantic and ruleset overlap requires evidence.

Each addition retains its original type, source and evidence with a specific review decision. Particularly important non-merges: ground golf versus park golf; Taekkyeon versus taekwondo; Jukendo versus kendo; ringball versus netball/korfball/cestoball; kaatsen versus Belgian balle pelote and indoor handball; fierljeppen versus pole vault; ice canoe racing versus generic canoe racing. Nohejbal's relation to futnet remains ruleset review; Oztag remains a code/ruleset candidate. Pallapugno's mirror source still needs primary corroboration. Each remains provisional without a database insert.

## T02 — 26 alias review rows

Five rows support a lexical identity candidate from their stored target labels: MMA → Mixed martial arts, Lacrosse box → Box lacrosse, Laamb, Kok-boru/Kok boru, and Woodchopping/Wood chopping. These do not infer competition rules or publication permission.

Twenty rows need scope or rules evidence before joining. Examples: rink versus inline hockey; quad versus inline speed skating; Bolão pin count; AMF fútbol de salón versus FIFA futsal; touch rugby versus American touch football; BJJ gi/no-gi; standard/circle/beach kabaddi; the multiple kickboxing codes; and wushu's taolu/combat split. The remaining Multisport row is an event-container concept, with no sport-taxonomy member target.

All referenced SP IDs resolve in the preserved Phase 1/2 catalogue. The review records every source label and target rather than choosing one ambiguous target by similarity. Database joins remain disabled for every row.

## Acceptance recommendation

A02 is complete as an inventory and mapping review of the current UI catalogue, not as fine-grained federation taxonomy verification. T01 is complete as reconciliation of the provisional additions with explicit unresolved decisions. T02 is complete as review and classification of all alias rows, with 20 rules-dependent joins deliberately unresolved. If acceptance is interpreted as approving every semantic join for ingestion, T01/T02 should remain in progress until the independent rules-source pass completes.

Further semantic verification belongs in source/rules research before canonical promotion. This output supplies safe review decisions, not a claim that federation sources were freshly accessed or that all 745 labels form distinct sports.

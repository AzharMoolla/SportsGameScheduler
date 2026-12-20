# Offline blackout scope review103

**HOLD. Five concrete counterexamples reproduce on revision2 QA96 bytes; one mixed-country case exposes an ambiguous contract. Eleven preservation controls retain expected behavior.** This is the next data-quality proposal after96, with zero points and zero new programme credit. Production, import, publication, promotion and social gates remain false.

As of **2026-12-20T10:08:55.271Z**, resolver SHA256 is `febf1e6f0d250425e8bd16ef0eb12f48fb49cd2f6911f18747ad214649457112`; existing watch node-test SHA256 is `4b0de8b67440ca82e5851db22e543a86ef55e9defc1641dbc9351dba5173a238`. These match the reviewed local revision2 snapshot, not external rights. Exact complete synthetic rows, queries, fixed clock/options and returned objects are in [the JSON packet](atlas-watch-blackout-scope-103.json), alongside the previous QA96 receipt hashes. The fixed query clock is17December; the review execution timestamp is20December.

|Case|Actual output|Expected scoped behavior|
|---|---|---|
|Equal display name; different provider, service, package and destination|`unavailable`, zero destinations; distinct offer-b observation still says verified|Keep verified offer-b; offer-a blackout cannot suppress it.|
|Renamed display; same references and destination|`verified_destination` exposes blocked offer-a|Apply the same known offer blackout despite label change.|
|Known offer blackout plus unknown alternative|`unavailable`, zero destinations|Retain offer-a unavailable and alternative unknown; no market-wide unavailability claim.|
|Explicit service exclusion plus unknown alternative|`unavailable`, zero destinations|Retain excluded offer and unknown alternative; aggregate uncertainty survives.|
|Missing identity on blackout, same label as distinct known alternative|`unavailable`, zero destinations|Hold unresolved blackout identity; do not use its label to suppress separately identified offer-b.|

The mixed-country case has GB-only and CA-only platforms on one CA+GB blocked row and a separately verified CA row. A CA query suppresses the CA offer because the blackout branch collects **every safe platform display name before service-country filtering**. This proves the row cannot express an offer-specific blackout. It does **not** by itself prove a foreign-market leak: `blackoutStatus: blocked` currently marks the whole row, so a genuinely reviewed row-wide CA+GB blackout could legitimately block both. There is no supported blackout-offer selector. An attempted importer must hold this ambiguity rather than choose the GB-only or row-wide interpretation. The packet uses only the current schema and makes this limitation explicit.

The five concrete failures follow two mechanisms: the blackout branch records names rather than scoped identities, and the final aggregate treats any unavailable observation as overall unavailable after available links have been removed. Observations can still contain `verified_destination` platforms that the final destinations suppress; consumers must not confuse a row observation with the final effective offer decision.

No regression reproduced in eleven controls: exact same-offer blocking; survival of a distinct-label broadcaster; stale, failed-source, private, expired or foreign-country blackout rejection; live/replay separation; and GB-ENG context missing, matching or GB-SCT. The same-offer and GB-ENG matching controls still block. Rights expiry remains exclusive at the exact end. These preservation outcomes constrain a future fix; they do not validate new identities or external coverage. Existing node/browser suites were not rerun while concurrent browser tests were active.

Proposed minimal fix, without implementation:

1. Add an explicit reviewed blackout offer scope using stable provider/service/package references with subject, content, country and subnational context. Preserve exact destination binding separately; use a reviewed alias mapping where needed. Display names and guessed normalized names cannot identify offers. Existing local references remain staging strings, not newly accepted canonical IDs.
2. Preserve the existing source, privacy, freshness, rights window and GB-ENG checks before accepting any blackout. Then evaluate per-offer scope. Missing identity or an unresolved multi-offer scope is held. A known correctly scoped block continues to suppress its exact offer.
3. Compute effective results per offer, carrying unavailable and unknown separately. Prefer surviving verified offers; otherwise retain unknown/partial if alternatives remain unresolved. Market-wide unavailable requires its own reviewed comprehensive scope. If unavailable only describes reviewed offers, label that bound explicitly rather than imply every service in a country is unavailable.

Focused regressions should cover every exact packet input, retaining all eleven controls. Add reviewed identity equivalence/alias controls, same URL with different packages, one package on different reviewed destinations, explicit all-offer versus single-offer scope, unknown blackout scope, multiple unavailable plus unknown, and announcement/directory link behavior after effective blackout filtering. Those additions are proposed tests, not executed evidence. The full agreement/passport/package adapter and real collection/playback acceptance remain held.

Only this Markdown/JSON pair was written. Reproductions ran as an ephemeral stdin module; no persistent test script, code/test edits, UI, Git, DB, network, media, jobs, accounts, dependency changes or spending occurred. No source, canonical, programme or deployment acceptance is claimed. Total token cost is unknown.

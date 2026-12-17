# NOC HTML offline fixture pilot 01

17 December 2026. One approved CC BY source page, three exact body HTML excerpts, eight offline tests. **No live connector, database write, source UID, canonical join or public event was created. Lead review is required before C01 acceptance.**

Source: [World Judo Masters 2026, Kazakhstan NOC](https://olympic.kz/ru/event/world-judo-masters-2026), new expansion reference GE04A-03. The body explicitly displays a title ending in 2026, a December date range and Dushanbe/Tajikistan location. Its footer states that all site materials use Creative Commons Attribution 4.0 International. The retained [fixture receipt](data/atlas-noc-html-fixture-01.json) identifies the creator, source URL, retrieval time, response hash, ETag/Last-Modified where present, attribution and [CC BY 4.0 terms](https://creativecommons.org/licenses/by/4.0/). No unrelated policy restriction was observed in the retained scope.

Attribution: National Olympic Committee of the Republic of Kazakhstan, “World Judo Masters 2026”, olympic.kz, CC BY 4.0; source HTML excerpts retained for offline parsing research. This does not clear third-party media or authorize polling. No media was acquired.

## Capture and provenance

Two identifiable GETs were made, with the lead's explicit one-request corrective exception. The first selector assumed an h1 and hit truncated head metadata before body content. That capture was rejected and its broad fragment discarded. The lead authorized one corrective GET; the second selected only actual leaf elements after the body opening. No further requests occurred. Both response provenance receipts and the correction reason remain in JSON; fixing the selector earns no additional objective credit.

The saved structures are the actual `div.title-primary.dependent-title`, a date/location `p`, and the license `div.copyright`. They are not invented h1 tags, metadata passed off as body content, or a saved full page. Contacts, media references, scripts and unrelated page metadata are excluded. Only decoded UTF-8 response hashes were retained for the full responses. Dynamic page values can change those whole-response hashes independently of the event facts.

`wholeResponseUtf8Sha256` describes the entire decoded HTTP response at that retrieval. `excerptBundleSha256` separately hashes `JSON.stringify(excerpts)`. These are deliberately different scopes: the small retained fixture cannot reproduce the full-response hash without a new request, and tests require no network.

The lead independently corroborated the date/city using [IJF organizer evidence](https://ijf.org/events/masters_2026). This receipt labels that as lead-supplied corroboration; this parser agent did not fetch it or claim an independent second organizer check.

## Parser behavior

[noc-html-parser.mjs](../scripts/atlas/noc-html-parser.mjs) reads the local annotated envelope only. It strictly matches the observed body shapes, Russian genitive month names and a same-month day range. The date line omits year; the parser records **explicit title suffix** as its year basis. It never derives a year from URL, retrieval time or the current date. Reversed/impossible ranges, unreviewed countries, changed body shape, missing title year and altered license evidence enter review.

The real result is 18–20 December 2026, city source text “Душанбе”, event country Tajikistan. Source country remains Kazakhstan. Time, timezone, UTC boundaries, venue, official source event ID and canonical references remain null. Missing publisher lifecycle state remains unresolved, rather than automatically scheduled.

`authoredKey` is a local fixture annotation, not an organizer UID. A synthetic reschedule changes payload/date while preserving that annotation; it proposes no update or merge. A synthetic cancellation annotation is explicitly unverified, never interpreted as real publisher markup, and holds the result. This is an evidence envelope rather than the production event-observation contract.

## Validation and acceptance

```powershell
node --test scripts/atlas/noc-html-parser.node-test.mjs
```

Nine tests pass: real-body replay, strict month/range grammar, date validity/leap year, title-year requirement, synthetic reschedule, synthetic cancellation, markup/metadata/license change holds, unknown-country/malformed-envelope holds and non-string fields entering review without a parser crash. The existing preflight returns review for the real parsed record. Every result has import/publication eligibility false.

The synthetic cases are test-only mutations and not evidence of a real reschedule/cancellation or an existing writer's safety. Scope is one Russian page shape and one event-country translation, not a generic HTML parser. The fixture is bounded textual CC BY evidence; future fetch budgets, version resolution, official identity, timezone and publication remain separate gates. No cron, database, UI, source ledger or artwork changed.

Lead acceptance,17December2026: C01's bounded offline HTML prototype is accepted after source-license/body/date corroboration, expected synthetic revision holds and nine passing tests. This replaces its earlier no-approved-source blocker for this one fixture. It does not approve a production connector or other site shapes; no extra points are earned for correcting the excerpt selector or malformed-field handling during the trial.

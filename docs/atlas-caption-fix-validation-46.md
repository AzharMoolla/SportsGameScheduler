# Caption fix46 — independent offline review

Reviewed 17 December2026; completed12:24:58 UTC. Bounded identity, sanitation, civil-date and internal-budget fixes are accepted offline. Exact caption-summary/poster equivalence remains qualified below. This does not approve release, social activation or P09 completion.

The three producer code/test hashes match receipt46, and frozen research44 retains its original hash. Ten input snapshots are recorded in the companion JSON. No producer files were edited.

## Verification

`node node_modules/vitest/vitest.mjs run tests/unit/captionSportMarkers.test.ts -t "^(?!actual rendered page)"` passed12 tests, skipped the optional graphics test and failed0. No media was generated.

Nine independent synthetic repro groups passed: unknown Novuss identity alongside league in six outputs; source controls across title/league/game/venue/correction/sample/window fields; civil dates surviving a Honolulu timezone request without a fabricated clock; invalid/missing dates remaining TBD; announcement and roundup uncertainty; first-eight caption alt selection and input immutability; joined-emoji truncation and intact destination links; familiar soccer header presentation; and missing-date alt uncertainty. Instagram2000 and alt900 are conservative internal code-point ceilings, not verified platform maxima. Raw X code-point length290 in the synthetic receipt is separate from its passing weighted, shortened-link-aware check.

## Remaining scope limitation CAP46-QA01

The test's ninth-row-is-hidden assumption does not prove renderer equivalence. `roundups.mjs` permits ten monthly selections, `cli.mjs` passes the same whole list to caption and graphics builders, and `graphics.mjs` paginates every row. `captions.mjs` considers only the first eight for the caption summary and summary alt. A monthly ninth/tenth fixture can therefore appear on a poster page while absent from that summary.

Buffer uses each rendered page's separately generated `altText`; those page alts enumerate that page's rows. This review does **not** establish missing Buffer image alt, and the first-eight caption limit predates this review. It records an unsupported exact-equivalence claim and a remaining behavior to reconcile before claiming that all summaries describe every visible fixture. Parent was informed; no code was changed.

No graphics pixels, end-to-end publishing or platform/API acceptance was tested. No network calls, posts, jobs, database writes, spending or artwork occurred. Production, publication and social gates remain false; P09 remains in progress.

## Independent recheck —12:28:42 UTC

CAP46-QA01 is resolved under an explicit preview contract. The corrected summary alt prefixes the selected-event count and considers **all** selected rows before its900-code-point bound. The caption body remains an eight-row preview. Ten short synthetic monthly records independently retain names9/10 in summary alt while excluding name9 from the body; frozen inputs remain unchanged. Long summary alt can still truncate, and page-specific graphics alt remains the separate description of each actual page.

Focused tests again passed12, skipped1 optional graphics test and failed0 (459ms). Ten independent repro groups passed: the prior nine areas replayed with the revised first-eight **body** expectation, plus the ten-record monthly case. Original findings and snapshots remain in the JSON alongside current snapshots. All three current producer hashes and the unchanged44 baseline hash match the updated producer receipt. Graphics, CLI and Buffer behavior was inspected and remains unchanged; no media was rendered, no producer code edited and no release approved.

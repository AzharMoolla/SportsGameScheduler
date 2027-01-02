# Caption delivery bytes

After independent46 review, the three owned caption/marker/test files were converted from CRLF to LF. No source text or logic changed. Explicit `.gitattributes` entries keep future checkouts reproducible. The JSON records both the original reviewed worktree hashes and canonical delivery hashes, with raw/Git-filtered blob equality checks.

The original46 review remains a historical Windows-byte observation. Its raw hash is not silently replaced with the delivery hash. Full application/Atlas tests were rerun after normalization. Release/live acceptance remains pending; no posting, deployment or data import occurred.

## December 29 release check

The caption and alt-text change merged through PR 31. The successful December 28 automated publishing run used a revision descended from that merge and confirmed both destinations. Thirteen focused tests passed on December 29, including unfamiliar and localized sport names, familiar emoji, civil-time precision and output limits. The unfamiliar-sport cases were verified in the renderer. No additional post was needed for this check. [Merged caption change](https://github.com/AzharMoolla/SportsGameScheduler/pull/31) · [Scheduled publishing receipt](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52408054377)

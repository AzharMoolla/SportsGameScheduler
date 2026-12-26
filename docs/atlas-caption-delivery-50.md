# Caption delivery bytes

After independent46 review, the three owned caption/marker/test files were converted from CRLF to LF. No source text or logic changed. Explicit `.gitattributes` entries keep future checkouts reproducible. The JSON records both the original reviewed worktree hashes and canonical delivery hashes, with raw/Git-filtered blob equality checks.

The original46 review remains a historical Windows-byte observation. Its raw hash is not silently replaced with the delivery hash. Full application/Atlas tests were rerun after normalization. Release/live acceptance remains pending; no posting, deployment or data import occurred.

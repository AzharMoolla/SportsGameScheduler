# Atlas storage structural audit228

Ponytail and Untangle Codebase applied to the three offline storage/export/reference modules and their direct callers. This is a bounded decision log, not a whole-repository refactor or database-schema review. Estimated size2; earned0. No code, migration, RLS or database changes.

## Fix: bound the final SQL bytes where the statement is built

- Hidden link: `scripts/atlas/staged-storage.mjs:61–64` returns one statement while the caller must know the connector's approximately2MB request ceiling. Document limits (20 ×256KiB) do not enforce that ceiling, and SQL escaping can expand content.
- Independent native Node reproduction accepted9documents of250,008bytes each and generated2,252,611UTF8 SQL bytes. No statement was dispatched and no database call occurred. The successful six-document66,010-byte pilot is unaffected.
- Smallest complete fix: reject a final escaped SQL statement above a documented conservative byte limit below2MB. Root can split its explicit reviewed manifest and reuse the same helper. No automatic batching framework, loader or new CLI is justified.
- Touch only the generator, its focused tests and the storage usage receipt. Keep existing tests; add meaningful over-budget, under-budget and Unicode/escape byte-count controls. Database schema and public-export policy need no change for this issue.

## Keep the intentional boundaries

Storage preparation and source-reference pinning are already pure supplied-byte functions. Public export additionally checks exact sanitized templates and known archive hashes, so it should not share a general validation wrapper with storage. `CRITICAL_BASES` independently anchors policy contents; removing this duplicate-looking list would weaken the trust boundary. Short SHA256 calls and coincident32MiB limits do not justify cross-domain abstraction. No supported production storage caller beyond tests/root's ignored pilot harness was found, so a generic filesystem loader would add speculative machinery.

The owner authorized optional comment/test cleanup during this audit. No demonstrably redundant comment or useless test was found in this scope. Keep the SQL escaping, hash tamper, path, UTF8, marker, size and replay-shape controls.

Skipped database/schema/RLS and full-suite testing; this audit changed documentation only. Remaining risk: oversized administrative SQL could be rejected until the proposed generator limit is implemented and checked.

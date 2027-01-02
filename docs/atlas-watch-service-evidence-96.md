# Offline watch service evidence fix96

**AMENDED revision2,2026-12-20T09:53:40Z.** QA96/lead found that early future-announcement and directory observations exposed unfiltered platform URLs before the verified-destination gate. Service/country filtering now runs before every platform-emitting early branch. Unknown, excluded, foreign-country and missing-region service links are withheld while the official source URL and existing state semantics remain. Previous uncommitted96 evidence hashes: Markdown `72d011061c7d7b4d57bf94c5aa7bff88274b49c59311858324f0dbab664dc001`; JSON `a528b732138def2fdced6f53c24aa411b734ab7b7bf9b54ab9976853306f6b5a`. Historical94 records were not amended.

The staging resolver now returns **unknown with zero destinations for the exact QA94 CN counterexample**. Worldwide or regional rights and row-wide playback flags cannot establish country service availability. No real service, login or playback was checked. This batch earns **zero points** and adds no programme credit.

Only `scripts/atlas/watch-evidence.mjs`, its existing node test and this Markdown/JSON evidence pair change. Producer94 and QA94 files, including their pre-fix code hashes and counterexample output, remain historical snapshots. No production adapter, UI, DB, source/index/status/programme, accounts, jobs, Git operations, media, network requests or spending are part of96.

## Explicit staging contract

Each `platforms[]` entry may carry two separate assertions; missing fields never migrate from old row flags:

|Assertion|Required evidence|
|---|---|
|`serviceEvidence`|`status: reviewed_available`; exact `destinationUrl`; nonempty local `providerRef`, `serviceRef`, `packageRef`; exact `subject`; `contentKinds`; explicit `territory.includedMarkets`; reviewed/none subnational restrictions; official `sourceType`, safe public `sourceUrl`, fresh `observedAt`. A supplied failed source check or private flag rejects the assertion.|
|`playbackEvidence`|`status: successful_test`; exact destination and matching provider/service/package references; its own subject/content/country/subnational scope; fresh `verifiedAt`. A source announcement and row-wide `playbackVerified` do not substitute for this assertion.|

Both assertions use the existing subject shape (`event`, `edition`, `season` or `competition`, with a matching research reference or canonical ID). References here are local staging identity strings; they create no accepted canonical provider or package. An explicit package reference may name a reviewed no-package-required service; absent/unknown package identity cannot verify a destination. The source assertion covers availability of that exact service/package, separately from the row's rights allocation. Shared country lists and URLs are permitted when explicitly evidenced; no political-region membership or worldwide rights expands a service list.

`territory` uses `includedMarkets`, `excludedMarkets`, optional `includedSubnationalRegions`/`excludedSubnationalRegions`, and `subnationalRestrictions: none|reviewed`. Explicit exclusions win over inclusions. Regional rules require supplied coarse context; GB-ENG is separate from GB and cannot imply all-GB support. Query region context must belong to the selected country. Each assertion optionally carries `validFrom`/`validUntil` as sourced timestamps, with an exclusive end; invalid, reversed, future or elapsed windows cannot verify access. Existing row date-only rights/event validity remains separate and unchanged. Service source freshness uses the configured observation age (default48hours); successful playback is limited to24hours. A timestamp up to five minutes ahead retains the existing clock-skew allowance.

The resolver filters **each destination independently**. A shared Sky-GB/DAZN-DE row returns only the country-evidenced platform. At the service gate, no applicable proof gives unknown; all safely evidenced explicit service exclusions give unavailable. Only destinations with matching successful playback remain verified. Existing directory, future-announcement, expired-rights, unknown-restriction and blackout behavior remains in place. The six original research rows still resolve to announcement_future, directory, unknown, expired, expired, held, with no destinations.

## Verification

- `node --test scripts/atlas/watch-evidence.node-test.mjs scripts/atlas/observation-schema.node-test.mjs scripts/atlas/research-intake.node-test.mjs scripts/atlas/refresh-plan.node-test.mjs`: **41passed,0failed** (17watch tests and24adjacent existing checks).
- `npx vitest run src/data/__tests__/watchLinks.test.ts src/lib/__tests__/broadcastCountry.test.ts`: **22passed,0failed** across2existing files at amendment verification. The earlier20-test result is superseded; this task did not edit these concurrently maintained test files.
- Amendment regressions assert future GB Sky/DE DAZN and directory branches expose only GB-evidenced service links, withhold unknown/excluded providers, and retain official source provenance. Missing GB-ENG service context hides platform URLs for both early paths without changing announcement/directory states.
- Exact QA94 CN input: unknown/0; an explicit synthetic CN service plus scoped successful-test assertion: verified/1; that service alone plus the old global playback flag: unverified/0.
- Regressions cover missing CN/ID/KR/RU/TR evidence; shared regional URLs with country exceptions; Sky-GB/DAZN-DE separation; GB-ENG required context/exclusion; CA/US blackout isolation with a separate broadcaster; separate live/replay proof and expiry; service freshness/window/subject/package failures; and playback country/content/identity/window failures.

These checks are offline synthetic correctness and existing routing checks. No browser, public release, build, full-suite acceptance, external rights freshness, real authentication or successful streaming is claimed. Access-cost/login-required output remains declared row metadata, not a verified login or entitlement result. No fixture supplies real evidence.

## Remaining integration holds

This is a small staging assertion contract, not the full94 shared agreement/passport/package/language adapter. Evidence still requires reviewed collection and provenance; callers must not label source announcements as successful playback tests. Blackout precedence continues to compare platform display names, so normalized provider/agreement blackout identity remains an integration hold. Production integration and all promotion/import/publication/social gates remain closed. Missing static G20 destinations/UI countries and wider-market research remain separate unresolved work.

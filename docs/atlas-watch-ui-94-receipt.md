# Viewer territory UI · design receipt 94

Local design batch on the research branch. No deployment or changes to database, jobs, profile fields, billing, research inputs or paid services. This supersedes the nine-option UI snapshot only in this checkout. Recheck concurrent source hashes before using historical audit results. At validation, watchLinks.ts working-file SHA256 was 6F5A909FD585309921C725F32112E55C05BC90A28B29282FAFDF429E016526C8 (line endings may differ after checkout).

## Design files

- src/components/CityPicker.tsx
- src/components/SportWatchPanel.tsx
- src/components/WatchOptionsPanel.tsx
- src/components/WatchProviderBadges.tsx
- src/components/WatchTerritoryPicker.tsx
- src/data/__tests__/watchLinks.test.ts
- src/data/watchLinks.ts
- src/lib/watchTerritory.ts
- src/pages/EventDetail.tsx
- tests/e2e/watch-region.spec.ts

## Behaviour and integration gates

The browser-only silbo.watch-territory key is independent of profile sync. Reset follows broadcastRegion or regionCode. All 35 existing catalogue countries plus CN, ID, KR, RU and TR are selectable. Eligibility for selection confers no rights. GB-ENG retains the subdivision while matching country listings. Explicit England-only listings cannot establish GB-wide access. The directory uses existing links and can include global navigation. No provisional PDC95 destinations or exclusions added. Legacy catalogue accuracy still needs review.

The existing database read has no exclusion field. The row mapper supports supplied excluded_country_codes for scoped input and tests only. It checks date windows at resolution. No schema change or connection to the offline resolver. Current channel listings identify live, replay, highlights or announcements without claiming playback. Directories and unknown coverage remain distinct.

Before activation of stronger claims, require separately approved data for the exact event or edition, destination, country and subdivision, content kind, platform availability, source freshness, access and validity. Recheck on expiry. Show a confirmed destination only when current evidence survives exclusions for that specific platform. An announcement cannot become a play button. A different platform can survive a blackout. An unknown territory remains unknown. Never infer grants from political groups. Repeat the acceptance matrix with approved shared-country, England exception, per-service blackout, replay expiry and unknown-market fixtures before production integration.

## Verification

ESLint src and TypeScript build passed. Vitest 335 passed, including 19 watchLinks tests. Playwright watch-region and loaded-contrast passed 16/16 on desktop and mobile Chromium. Browser check covers NG, GB-ENG persistence and DE reset with Canadian account region and Toronto time zone. No remote CI or full browser suite claimed for this batch.

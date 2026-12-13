# Open-source tools used by Silbo

Prefer a maintained tool with a suitable licence and a small operational footprint when it solves a concrete problem. A dependency licence does not grant permission for a sports provider's data, team crests or athlete photos.

| Purpose | Existing tool | Package licence | How it helps |
| --- | --- | --- | --- |
| Browser and mobile acceptance | [Playwright](https://github.com/microsoft/playwright) | Apache-2.0 | Repeatable Chromium desktop/mobile interaction, permission-state and layout tests |
| Accessibility checks | [axe-core integration](https://github.com/dequelabs/axe-core-npm) | MPL-2.0 | Automated checks alongside keyboard/manual review |
| Performance diagnosis | [Lighthouse](https://github.com/GoogleChrome/lighthouse) | Apache-2.0 | Throttled lab audits; not a substitute for real-device testing |
| Web Push test tooling | [web-push](https://github.com/web-push-libs/web-push) | MPL-2.0 | Standards-based VAPID/push protocol interoperability checks |
| Graphics and image processing | [sharp](https://github.com/lovell/sharp) | Apache-2.0 | Deterministic schedule cards and image metadata/size checks without per-image AI calls |
| Country flags | [flag-icons](https://github.com/lipis/flag-icons) | MIT | Existing local flag assets rather than remote flag requests |
| Interface | [React](https://github.com/facebook/react) | MIT | Existing application runtime |

Package licences above were checked against installed package metadata on 13 December 2026 (Lighthouse is used as a temporary diagnostic tool; its upstream licence is recorded separately). Preserve each distributed component's copyright/licence notices. No upstream source was modified in this work. The dependency lockfile retains the complete dependency graph; this list describes the selected toolkit, not an exhaustive legal inventory of transitive packages.

Push permissions use browser APIs. Each browser/device registers its own endpoint after an explicit action; account preferences are separate. iOS/iPadOS installation requirements come from WebKit, not a missing SDK. Adding another push service does not remove them. Current server delivery also has its own protocol implementation and acceptance evidence; installing a Node library alone is not a delivery test.

Translation resources live in `src/locales/{en,fr,es,pt}.json`. Plain key-value JSON can be edited with existing translation tools, including i18next-compatible workflows, without adding a hosted service. `npm run translations:check` reports missing keys and blocks unknown/empty strings or changed interpolation placeholders. English fallback is deliberate and reported; untranslated hard-coded UI text is additional extraction work. Device guidance, schedule and event resources have been expanded; the entire product is not yet translated or language-reviewed.

Licensed photographs and their presentation adaptations have separate attribution/licences in the visible Data & image credits and `public/assets/portraits/LICENSE.md`. Original Silbo artwork, package licences and photographic licences must remain distinct.

# Effects, device diagnostics and live acceptance — 13 December 2026

## Shipped behavior

The header has a 44px reduced-effects toggle, saved per device. It honors OS reduced motion, pauses background scroll/glow work, removes the decorative venue layer in reduced mode, and stops CSS animations/transitions. The narrow header retains the brand mark while making room for all controls. Background art no longer continuously drifts or runs animated traces. Reading surfaces remain clear.

Removed both the inset glass frame and the older broadcast texture's thick rounded border, which together caused detached corners and a green perimeter strip. Glass reflections reach the viewport edges. Original lightweight cream/green native SVG cursors change subtly at the edges, retain the exact hotspot, and preserve native text/disabled/resize behavior. Edge pointer updates use one scheduled frame and no idle loop; reduced motion and touch disable the bend. Watch controls have brief hover/press feedback. Small poster artwork windows and the globe have stronger static gloss/texture.

An experimental full-screen displacement map was measured and rejected before deployment: it substantially slowed the software-rendered desktop. No full-screen SVG displacement filter, WebGL loop, new dependency, or tracker ships in this release. A GPU-disabled Chromium scroll sample is a local lab diagnostic, not a guarantee of Vivaldi/phone frame rates.

With the final static-background/reduced-mode changes, a 1.8-second GPU-disabled scroll sample recorded reduced-mode p95 frame intervals around 16.8ms on both desktop and mobile emulation, versus about 49.9ms/33.4ms with full decoration. This small sequential sample is environment-sensitive and is not a field-vitals measurement.

## Push acceptance and limits

The owner confirmed seeing the local device test in Windows. Local display does not prove server delivery. The normal paid worker accepted a disposable private test reminder and early push-only tests for real public matches. The owner reported no visible match banner in the embedded browser. Its saved endpoint uses Chromium's staging service, so that registration now shows an explicit warning instead of ordinary enabled copy. The Vivaldi device was subsequently registered on the production FCM host and a further real-match test was accepted. Visible OS receipt/click still requires separate verification.

Added **Check received alerts**, which reads only this service worker's active Silbo match notifications, exposes safe same-origin event links, and makes clear that it is neither permanent history nor proof of an OS banner. Dismissed notices are not retained. No extra recipient telemetry or acknowledgement endpoint was added. Provider match URLs use `/events/{id}`; custom league alerts use the owner's league administration page. The real Ningbo match destination was independently loaded and displayed the correct title and Toronto start time.

All temporary test follows/preferences and the disposable private league/event were removed after acceptance checks; real public fixtures and their accepted-delivery records were preserved. Vivaldi's UI subsequently could not be activated by desktop automation, so a server banner/click and that browser's deployed receipt diagnostic were not falsely reported as verified.

## Payment checkpoint

Owner-completed live monthly Checkout is verified paid, with a paid USD invoice, active matching Fan entitlement and a working Stripe subscription portal. An authenticated entitlement probe passed for the owner and denied an unrelated account. Renewal remains enabled; the agent did not cancel or refund it. The temporary owner checkout window has been revoked; public checkout remains disabled. Checkout and paid-invoice webhook receipts completed; the subscription-created receipt still awaited a successful retry at this checkpoint. Do not mark all lifecycle events complete merely because access is active.

## Checks and remaining gates

Lint, TypeScript, 258 unit tests and translation validation passed. Focused alert, header, cursor/reduced-effects and watch-country checks passed 26 desktop/mobile cases. A normal strict-live-data build passed. An earlier build read and parallel watch tests failed while fixture data was loading; the strict build and sequential watch reruns passed without skipping live verification. Later CSS-only refinements received focused verification before the final build/deploy.

The 10:35 UTC public audit inspected 23,035 source rows, including 24 reviewed aliases: **zero upcoming duplicate groups**, 470 historical candidates, 29 stale-live statuses and 693 freshness warnings. All crawl checks passed with 7,462 sitemap URLs. Overall data health still fails, so promotion/public checkout is not presented as ready.

Google and Apple handlers/buttons already exist and fail closed on disabled public Auth flags. Google Cloud's existing Silbo Sports project currently has no OAuth client; an exact-callback web client form is prepared, pending credential-creation confirmation. Apple remains disabled pending a verified Apple Developer account, App/Services IDs, signing key, relay email setup and secret-rotation ownership. See [sign-in configuration](../SOCIAL_SIGN_IN_SETUP.md). No provider credentials or private customer URLs are committed.

## Deployment

Source **41c84df** was pushed to `codex/commercial-readiness` and `main`. Worker **e2cb1a7b-a40e-49be-b04d-c9e3d938d4f8** is live on both production domains using `--keep-vars`. The final strict-data build completed with 748 generated SEO routes. Live homepage and new cursor asset returned 200, and homepage references the exact built `index-CGK2bngO.js` bundle. Production browser inspection verified the header toggle, its reduced state, the restored full state and clean edge-to-edge perimeter. The owner-selected reduced setting remains per-device; the review toggle was restored after verification.

Initial CI 49100710780 passed lint, translation validation, units and 101 desktop browser cases, with one existing mobile/tablet-related skip, but failed the older test requiring continuous background runner animation. That assertion was updated to require no idle runner or SVG animation while retaining the existing scroll-lighting, both-theme, navigation, reduced-motion and tablet-control checks. Focused desktop/mobile background checks then passed 19 cases with one intentional mobile skip. No deployed application code changed for this correction. Stripe's event API separately confirmed one pending webhook on the active subscription-created event; its receipt is genuinely awaiting delivery/retry, not merely an outdated local label.

Final source **d4db97b** passed [CI 49101181953](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/49101181953), including the full desktop browser suite, 258 units, lint, translations and strict live-data build. The deployed application bundle remains the same verified build; this follow-up changed test expectations and acceptance documentation only.

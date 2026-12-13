# Effects, device diagnostics and live acceptance — 13 December 2026

## Shipped behavior

The header has a 44px reduced-effects toggle, saved per device. It honors OS reduced motion, pauses background scroll/glow work, removes the decorative venue layer in reduced mode, and stops CSS animations/transitions. The narrow header retains the brand mark while making room for all controls. Background art no longer continuously drifts or runs animated traces. Reading surfaces remain clear.

Removed both the inset glass frame and the older broadcast texture's thick rounded border, which together caused detached corners and a green perimeter strip. Glass reflections reach the viewport edges. Original lightweight cream/green native SVG cursors change subtly at the edges, retain the exact hotspot, and preserve native text/disabled/resize behavior. Edge pointer updates use one scheduled frame and no idle loop; reduced motion and touch disable the bend. Watch controls have brief hover/press feedback. Small poster artwork windows and the globe have stronger static gloss/texture.

An experimental full-screen displacement map was measured and rejected before deployment: it substantially slowed the software-rendered desktop. No full-screen SVG displacement filter, WebGL loop, new dependency, or tracker ships in this release. A GPU-disabled Chromium scroll sample is a local lab diagnostic, not a guarantee of Vivaldi/phone frame rates.

## Push acceptance and limits

The owner confirmed seeing the local device test in Windows. Local display does not prove server delivery. The normal paid worker accepted a disposable private test reminder and early push-only tests for real public matches. The owner reported no visible match banner in the embedded browser. Its saved endpoint uses Chromium's staging service, so that registration now shows an explicit warning instead of ordinary enabled copy. The Vivaldi device was subsequently registered on the production FCM host and a further real-match test was accepted. Visible OS receipt/click still requires separate verification.

Added **Check received alerts**, which reads only this service worker's active Silbo match notifications, exposes safe same-origin event links, and makes clear that it is neither permanent history nor proof of an OS banner. Dismissed notices are not retained. No extra recipient telemetry or acknowledgement endpoint was added. Provider match URLs use `/events/{id}`; custom league alerts use the owner's league administration page. The real Ningbo match destination was independently loaded and displayed the correct title and Toronto start time.

## Payment checkpoint

Owner-completed live monthly Checkout is verified paid, with a paid USD invoice, active matching Fan entitlement and a working Stripe subscription portal. An authenticated entitlement probe passed for the owner and denied an unrelated account. Renewal remains enabled; the agent did not cancel or refund it. The temporary owner checkout window has been revoked; public checkout remains disabled. Checkout and paid-invoice webhook receipts completed; the subscription-created receipt still awaited a successful retry at this checkpoint. Do not mark all lifecycle events complete merely because access is active.

## Checks and remaining gates

Lint, TypeScript, 258 unit tests and translation validation passed. Focused alert, header, cursor/reduced-effects and watch-country checks passed 26 desktop/mobile cases. A normal strict-live-data build passed. An earlier build read and parallel watch tests failed while fixture data was loading; the strict build and sequential watch reruns passed without skipping live verification. Later CSS-only refinements received focused verification before the final build/deploy.

The 10:35 UTC public audit inspected 23,035 source rows, including 24 reviewed aliases: **zero upcoming duplicate groups**, 470 historical candidates, 29 stale-live statuses and 693 freshness warnings. All crawl checks passed with 7,462 sitemap URLs. Overall data health still fails, so promotion/public checkout is not presented as ready.

Google and Apple handlers/buttons already exist and fail closed on disabled public Auth flags. Google Cloud's existing Silbo Sports project currently has no OAuth client; an exact-callback web client form is prepared, pending credential-creation confirmation. Apple remains disabled pending a verified Apple Developer account, App/Services IDs, signing key, relay email setup and secret-rotation ownership. See [sign-in configuration](../SOCIAL_SIGN_IN_SETUP.md). No provider credentials or private customer URLs are committed.

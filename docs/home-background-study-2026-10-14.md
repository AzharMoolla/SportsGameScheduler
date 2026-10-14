# Homepage background study — 14 October 2026

Current status: published and verified at https://silbosports.com on 14 October 2026. Earlier local-study notes below are historical; the production integration and publication sections record the shipped result.

Removed home CRT waveform layers, the ambient square signal and static signal asset references. Removed the now-unused home scroll listener and pixel-step constants. Existing sports linework and tube texture remain while the new art is selected.

Design assets and plan: `C:/Users/azhar/OneDrive/Documents/world cup scheduler/design/home-background/`. Six real-geometry native SVG compositions have dark/light renders, editable motion layers, a venue proof and a comparison gallery at `http://127.0.0.1:5174`. See `DESIGN-PLAN.md` there for construction references, page assignments and production integration plan. Initial ImageGen concepts are reference-only; the revised art uses authored sports geometry.

Validation: lint, TypeScript and 131 unit tests pass. Browser checks pass for absent home waveform DOM and background asset references at desktop/mobile. Native SVG motion, pause, reduced motion and gallery reflow checks pass. New venue backgrounds are review prototypes; pulse removal is local and has not been deployed. Existing production launch blockers in `PRE_LAUNCH_GATE.md` are unchanged.

## Local homepage tests

Owner selected 02, 04, 05 and 06 for homepage testing. Open `http://127.0.0.1:5173/?bg=02` (or `04`, `05`, `06`). These now render as native SVG behind the real homepage in development mode. The preview toolbar switches the composition, pauses motion, toggles light/dark, adjusts line strength, shows artwork alone and exits back to the normal homepage. Version selection lives in the URL; theme uses the app's existing preference.

Assets are prepared by `design/home-background/prepare-home-preview.cjs` in the Documents design workspace. Desktop and mobile use separate uniform-scale placement maps. Embedded SVG styles are removed, IDs are prefixed per composition/crop, and app CSS is scoped. A static grain tile preserves texture. Slow boundary laps and small whole-layer drift run independently; hidden documents pause both, and reduced-motion disables both. No new dependency or data flow.

Validation: lint, TypeScript and 134 current unit tests pass. `verify-home-preview.cjs` checks all four versions in both modes, animated stroke progression, pause/resume, artwork-only visibility, line strength, mobile crops/reflow, reduced motion, invalid query fallback and exiting the test. No page errors. These are local development previews; existing public-release blockers remain unchanged.

Spacing revision: each venue now occupies a distinct perimeter area instead of layering fields over rings/tracks. All four development previews have separate desktop/mobile placement maps. `inspect-venue-spacing.cjs` confirms no overlapping visible venue bounding boxes at 1920 × 1080 or 390 × 844, including apron and outfield geometry. Existing source geometry, theme palettes and motion remain intact. Lint, TypeScript, 134 unit tests and focused preview browser checks pass.

Definition and scroll revision: boxing has four rope levels, spacers, corner posts/pads and access steps in a shallow elevation projection; the square canvas stays proportionate. The octagon has a raised fence rail, individual mesh panels, corner padding and opposed gates. Baseball has clearer basepaths, dirt cutouts, mound/home details, a warning-track edge and subtle clipped mowing stripes. The motor oval includes pit stalls, starting-grid marks, turn annotations and a chequered finish; athletics has lane numbers and 400 m staggered starts. Fence/dirt/pit detailing remains illustrative rather than a construction plan.

Scroll parallax is now enabled by default in local previews. Independent outer SVG groups move at different depths without changing the venue geometry. Travel is bounded to 20 SVG units on desktop and 8 on phones, with a smooth reversing phase for long pages. A passive scroll listener batches two CSS-variable updates through requestAnimationFrame; no frame-by-frame React state or layout reads. Pause freezes scroll and ambient motion. Hidden documents detach the motion listener; reduced-motion resets/disables transforms. The toolbar's “Scroll motion on/off” button allows direct comparison.

`verify-scroll-motion.cjs` passes for all four variants at 1920, 1440 and 390 px: real scroll changes, distinct layer depths, bounded travel, pause, independent scroll toggle, reduced motion and no overlapping visible venue bounds at either travel extreme. Lint, TypeScript, 134 unit tests and the full preview browser checks pass. Local only.

Neon handoff revision: scroll progress now crossfades emphasis through the eight venues. The outgoing venue returns to its original ink while the incoming venue gains Silbo green, a modest stroke boost, full opacity and a soft halo. Smoothstep interpolation conserves the total emphasis; at most two adjacent venues share it during a handoff. The sequence reverses with upward scrolling, holds still at rest, and finishes on the baseball field. Light mode uses darker green ink and a weaker halo. The running track in Fight Night was moved slightly below the header so it can participate visibly without introducing overlaps.

The independent “Neon handoff on/off” switch can disable the lighting while retaining the subtle parallax. Pause freezes both scroll responses; turning handoff off clears the lighting even while paused. Reduced-motion disables the lighting handoff and halos. Size measurement occurs through ResizeObserver; scroll frames only write changed CSS weights and active-layer flags. Only the one/two active venue groups receive glow filters, not the full viewport.

`verify-neon-handoff.cjs` covers all four variants in both themes at desktop/mobile widths: seven scroll milestones, crossfade weights, no more than two energized venues, conserved emphasis, reverse scrolling, pause, independent handoff toggle and reduced motion. The earlier preview and motion/separation checks remain part of this local validation. No deployment.

## Production integration — 14 October 2026

Owner selected Diagonal Program for Home and authorized deployment after verification. Page assignments now ship through a shared `VenueBackground` renderer: Home 02, discovery/general sports 04, combat 05, schedules/tools/account/legal 06. Retired waveform layers are no longer mounted. Local controls only mount in development with an explicit `?bg=` query and are absent from the production JS build. Production ignores that query. Trailing-slash routes retain their intended assignment.

Authored geometry, placement maps and reproducible asset generation now live in `design/venue-backgrounds/`; `npm run brand:venues` is part of the build. SVG sources load as separate chunks for the selected version and are cached across navigation. The main JS bundle dropped from 695.29 KB to 317.01 KB (100.27 KB gzip). Theme changes reuse the same geometry.

Validation before publication: lint, TypeScript, 152 unit tests, 49 passing desktop/mobile browser checks (5 platform-specific skips), strict public live-data verification, complete production/SEO build, and Wrangler dry run. Scope includes page assignment, normalized paths, real SVG loading, no controls on normal pages, fixed framing, proportional mobile/ultrawide artwork, scroll lighting and movement, reduced motion, print suppression, route changes, foreground accessibility smoke checks and keyboard/native navigation. Previous deployment retained for rollback: `364e23b8-bbc7-4f53-8bb9-d4f61c398da9`.

Scoped playbook gate: PASS for this artwork release's brand/product truthfulness, local asset generation, no new dependency/tracking/data flow, decorative accessibility semantics, foreground accessibility smoke, responsive behavior, reduced motion, critical live data and deploy build. NOT APPLICABLE for database/auth/billing/notification/retention changes. The broader account lifecycle, fan-message delivery and recovery evidence in `PRE_LAUNCH_GATE.md` is not resolved by this decorative release; existing beta limitations remain.

Final built-site verification passes at 1920, 1024, 768 and 390 px across seven direct routes, both surfaces, production query handling, unique/trusted SVG IDs, scroll handoff, reduced motion, print and client navigation, with no page errors or missing artwork chunks. Native theme-button clicks exposed an existing 768 px header overlap; the compact navigation now remains active below 1024 px, with matching footer clearance. A regression check passes at both tablet widths. Total focused browser evidence is 50 passing checks and 6 platform-specific skips; final lint and strict production build pass. Screenshots of loaded Home, combat and schedule pages were reviewed in both modes.

## Publication

Deployed to the existing Cloudflare `silbosports` Worker and both custom domains. Version: `c697d299-0b28-4f10-ab13-8e8f01b69711`. Existing variables were retained; previous static assets remain available for 24 hours to support already-open pages. No infrastructure, secrets or database changes.

The same production browser verification passes against https://silbosports.com after deployment: seven direct routes at four widths in both modes, loaded foreground content, correct background assignment, no review controls or production query overrides, no missing artwork chunks/page errors, native theme buttons, scroll handoff, reduced motion, print and client navigation. Live screenshots were saved in the design workspace.

# Silbo venue backgrounds

`npm run brand:venues` recreates the editable SVG assets consumed by the app. The normal production build runs this step automatically. No image API, external download or extra package is required.

`build-atlas.cjs` constructs eight venue symbols and their geometry proof. `prepare-home-preview.cjs` applies the accepted separated desktop/mobile layouts, scopes IDs, removes embedded styles, adds independent scroll planes and emits the four asset pairs in `src/assets/venue-previews/`. Generated intermediate files are ignored.

Runtime: `VenueBackground.tsx` loads the selected pair and caches it across navigation. `venueBackgroundForPath` assigns 02 to Home, 04 to discovery/general sport pages, 05 to combat, and 06 to schedules/tools/account/legal pages. `HomeBackgroundPreview` contains development-only controls.

The current geometry includes soccer and NFL markings, a baseball infield/outfield, an Indianapolis-derived motor oval, a standard eight-lane athletics track, a square boxing canvas with four projected rope levels, a regular octagonal cage with mesh/post details, and a FIBA basketball court. Dirt, fence, apron, pit and hardware details are illustrative, not certified construction plans. Primary references are recorded in the background study document.

Scroll neon emphasis crossfades through the venues without deforming them. Reduced-motion stops animation/lighting; hidden documents pause; print hides the entire decorative layer. Artwork is pointer-inert and hidden from assistive technology.

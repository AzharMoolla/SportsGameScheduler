# Header priority and floating search — 13 December 2026

Account/sign-in now precedes search. Search has a desktop text label; effects, theme and language stay at the outer right. Effects is a compact icon with the same 44px target as the other display controls.

Search opens in a gently animated modal with a pill field and separate rounded fixture results. A dimmed, softly blurred backdrop keeps focus on the search. Reduced effects removes blur and motion. The overlay carries the current sport and light/dark palette, traps keyboard focus, makes the underlying application inert, locks background scrolling and restores the search trigger on dismissal. Arrow keys and Enter still navigate the bounded public fixture results; date-only events retain Time TBD.

Validation: 262 unit tests, lint and strict production build passed. Focused browser coverage checks search navigation, date-only dates, Escape/focus restoration, focus cycling, reduced-effects blur removal and widths 320/768/1024/1440. Light-mode desktop and 320px real-result screenshots inspected. The previous CI SEO test referenced a removed footer Home link; it now uses the visible brand home link.

This interface release does not close the remaining data, OS notification visibility or public checkout readiness gates. Official calendar adapters are a separate workstream; publishing their endpoints alone does not populate the database.

Production Worker: 9d63eaf1-2318-4423-b5cb-a6e9fec57113. Source a6c7e8a is pushed to main and the working branch. Live HTTP 200, real Toronto result navigation, animated dismissal and restored background interactivity pass. All three focused mobile checks pass. Local full desktop run: 107 pass, one intentional mobile-only skip and one headless Chromium GPU/browser crash; all seven search/loaded-contrast checks subsequently pass in a single-worker run. Hosted CI is checked separately.

Hosted CI49161021142 passed for a6c7e8a. Additional open-modal accessibility inspection found result wrapper list semantics; wrappers now use presentation roles so the listbox owns its options correctly. The permanent search browser test now runs axe on the open panel, including loaded results.

Final application deployment: Worker 9ff08e4c-ce97-4001-8231-b6a5b795b4f7 from c672b3c. Lint, 262 unit tests, strict build and six focused desktop/mobile search checks pass. Live open-search axe checks pass in light and broadcast dark after the entrance transition settles. CI49161598544 is the hosted follow-up run for c672b3c; inspect its final status rather than inferring success from the earlier run.

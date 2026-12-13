# Header priority and floating search — 13 December 2026

Account/sign-in now precedes search. Search has a desktop text label; effects, theme and language stay at the outer right. Effects is a compact icon with the same 44px target as the other display controls.

Search opens in a gently animated modal with a pill field and separate rounded fixture results. A dimmed, softly blurred backdrop keeps focus on the search. Reduced effects removes blur and motion. The overlay carries the current sport and light/dark palette, traps keyboard focus, makes the underlying application inert, locks background scrolling and restores the search trigger on dismissal. Arrow keys and Enter still navigate the bounded public fixture results; date-only events retain Time TBD.

Validation: 262 unit tests, lint and strict production build passed. Focused browser coverage checks search navigation, date-only dates, Escape/focus restoration, focus cycling, reduced-effects blur removal and widths 320/768/1024/1440. Light-mode desktop and 320px real-result screenshots inspected. The previous CI SEO test referenced a removed footer Home link; it now uses the visible brand home link.

This interface release does not close the remaining data, OS notification visibility or public checkout readiness gates. Official calendar adapters are a separate workstream; publishing their endpoints alone does not populate the database.

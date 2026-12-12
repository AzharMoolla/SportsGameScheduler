# UI Design Best Practices for Agents

Version 1.0 · November 18, 2026

A portable guide for websites, creative applications and dashboards. It combines the Charles Liu reference review with engineering safeguards and owner feedback. Read the project’s own instructions and latest owner direction first. This guide does not independently authorize a redesign, installation, purchase or deployment.

## How to use this guide

Inspect the real components and user journeys before editing. Separate verified defects, visual judgments and optional experiments. Preserve product identity, functionality, user data and recovery. Apply shared fixes at their source, then inspect every affected caller. Prefer the existing stack over installing a package for a small effect.

Test real interaction states, not only an idle screenshot. Report what was measured, what was visually inspected and what remains unverified. The reference inventory appended below preserves every recorded technique; it is not a list of effects to add everywhere.

## 1. Hierarchy, spacing and restraint

- Give each region one dominant task or subject. Distinguish primary action, secondary action, navigation, status and destructive action.
- Show the actual product or result. Generic symbols and invented dashboards are not feature evidence.
- Use concrete headings and natural labels. Remove redundant explanations and badges that add no information.
- Group related information with space before adding another bordered container. Nested cards need a functional reason.
- Preserve necessary units, status, source credits, permissions and recovery actions. Cleanliness must not hide information.
- Avoid automatically repeating three-icon cards, uppercase eyebrow labels, section numbers, pills and decorative diagrams. They remain valid when the content calls for them.
- Keep real brand assets. Never invent an app emblem, testimonial, metric, rating or client logo to fill space.

## 2. A coherent visual system

Define semantic tokens for background, reading surface, raised surface, border, text, muted text, accent, focus and feedback states. Define a spacing scale, type hierarchy, radius hierarchy, icon weights and motion families. Consolidate conflicting overrides rather than adding another blanket stylesheet.

A promotional page may be expressive while a precision workspace stays quiet. Shared identity does not require the same amount of glass, texture or motion everywhere.

### Rounded corners

For genuinely concentric nested surfaces, begin with:

```text
inner radius = max(0, outer radius − inset distance)
```

Account for borders and actual padding. Do not apply the formula to unrelated adjacent elements. Keep fields, toolbars, dialogs and windows in a related radius family. Inspect the result at phone widths as well as desktop size.

### Borders and materials

Use subtle alpha borders when suitable, checking the final composited result. Keep a coherent light direction and restrained edge highlight. In dark mode, communicate elevation with slightly lighter raised surfaces; black shadows alone may disappear. Avoid pale highlights underneath nearly white text.

Use stable, sufficiently opaque surfaces behind scripts, forms, waveforms, meters and precise readings. A material should explain an inset display, raised control or floating menu. Do not refract the information users need to read accurately.

## 3. Colour and theme switching

Start with a coherent base and give accents a job. Put emphasis on the actual subject, next action or meaningful state. If colours compete, reduce one colour’s chroma, lightness or area. Warm/cool and opposite-wheel pairings are composition experiments, not universal rules.

Preserve semantic meanings across pages and reinforce colour with text, shape or position. OKLCH can help construct tonal ramps, but does not guarantee contrast, gamut or identical appearance on every display. Check gradient midpoints, endpoints and overlaid text. Never invent exact palette values from unreadable screenshots.

### Light/dark transitions

Apply text, surface, border, native-control colour scheme and icon states together. Temporarily suppress incidental colour/background transitions during the swap so light surfaces do not linger under newly light text. Restore normal interaction motion after the new theme has committed and painted.

Scope this to cosmetic UI. Do not pause capture, reset a clock or interrupt processing. Preserve focus, caret, scroll position and work. Distinguish system preference, saved preference and explicit override. Nested demonstrations need complete local theme tokens.

Inspect intermediate frames, not just the settled appearance. Toggle rapidly, with a dialog open and while editing. Do not use an arbitrary long wait merely to make a screenshot pass.

## 4. Typography and numerical information

Choose type for readability, brand and task. Common fonts are not inherently poor. A creator’s dislike of a typeface is a preference, not an accessibility finding.

- Keep body/form text coherent; avoid tiny technical-looking monospace for normal instructions.
- Keep exact units, identifiers and technical notation. Do not change their meaning for style.
- Align icon/text combinations optically and match stroke weight to neighbouring typography.
- Test line length, leading, long content, translation and zoom. Use fluid display sizing and deliberate heading wrapping.
- Offset underlines from descending letters. Editorial links and credits should still look like links.
- Use typographic quotes in prose where appropriate; keep literal syntax in code, commands, data and filenames.
- Use small caps, superscripts and hyphenation selectively. Never apply them blindly to technical labels.
- Clamp optional card titles only if full text remains accessible. Never hide cue scripts, important errors or delivery requirements behind ellipsis.

### Tabular numbers

Use equal-width digits for clocks, prices, counts, file sizes and measured values where width changes distract:

```css
.numeric-readout { font-variant-numeric: tabular-nums; }
```

Verify the font’s glyphs and reserve room for signs, separators, units and the longest expected value. Reserve selected/bold tab width too; any measurement copy must not be announced twice by assistive technology.

Optional presentation counters can animate only changed digits. Running professional timecode and precision readings should remain directly readable and accurate, without rolling or blurred transitions.

### Filenames

Preserve extensions. Shorten the middle or lay out basename and extension separately. Provide full-name access without requiring a mouse. Do not hide the version, channel or distinguishing suffix needed for a safe choice.

## 5. Purposeful, interruptible motion

Motion should explain origin, state, continuity or completion. It must not delay its accompanying action.

| Interaction | Starting point, not a mandatory standard |
|---|---|
| Entrance | Short ease-out, near-final position/scale |
| Menu/dropdown | About 150–250 ms; origin at the trigger |
| Button press | Subtle .97–.985 scale or shallow pressed material |
| Short related list | Around 30 ms stagger when useful |
| Popover | Near-final scale, such as .95, with a relevant origin |
| Exit | Often slightly shorter than entry |
| Confirmed success | One restrained pulse, tick or state change |

### Interruptible animations

A new action must cancel, reverse or retarget current motion from its current visual state. Do not queue whole animations or ignore input until they finish. Escape, outside click, pointer cancellation, navigation and cleanup must leave a correct final state.

Test open → close → open rapidly, pointer reversal, changed selection mid-motion and navigation during entry. No invisible blockers, stale focus, wrong selection or dangling listeners.

### Direct manipulation, springs and rubber bands

Held controls follow the pointer immediately. Carry release velocity only where inertia makes sense. Routine working UI generally needs no spring overshoot.

Rubber-banding can suit a bounded presentation carousel: resistance increases beyond the edge and returns predictably. Keep a keyboard alternative, visible limits and reduced-motion behaviour. Prefer native scrolling to a second simulated elastic scroller.

Never add inertial/elastic drift to actual gain, pan, trim, timing, waveform selection or other precision values. Material effects must not lie about the value. Keyboard and typed input stay equally exact.

### Other motion details

- Prefer transforms for simple visual travel, but measure actual rendering cost.
- Use direction to clarify forward/backward steps without forcing a linear wizard on a freely navigable workspace.
- Preserve identity across related layout changes. Do not pretend unrelated objects are one shared element.
- Use overlap, arcs, anticipation, follow-through, masks and icon crossfades only when they explain something.
- Intrinsic-height animation is progressive enhancement; disclosures must function without it.
- Share tooltip delay/skip-delay behaviour and support focus. Required labels cannot depend on hover.
- Do not blur text during reading/typing or tween a pointer-held control.
- Pause nonessential automatic motion off-screen and in hidden tabs.

### Reduced motion

Reduce or remove travel, blur, stagger, parallax and elastic effects when requested. Preserve immediate focus, selection, error and completion information. Test the actual preference; an animation library may not cover CSS effects.

## 6. Forms and controls

Use persistent labels, clear units, readable fields, visible focus and distinct error/disabled states. Placeholders are examples, not labels. Do not put another box around every surrounding sentence.

Validate helpfully rather than presenting failure before a person can finish. Keep authoritative validation on the server where appropriate. Reserve space for meaningful errors and preserve paste, selection, autocomplete and password managers.

### Numeric editing

A numeric field needs an editing state, not only a valid final value. Allow temporary blank, minus sign and decimal entry when appropriate. Validate/commit deliberately on Enter, blur or the chosen action. Retain an invalid draft with an explanation rather than silently replacing it with another value.

Keep slider/dial manipulation immediate. Coordinate bounds, units, reset, fine adjustment and typed values. Choose integer, decimal or timecode keyboard hints according to the task; some phone keyboards lack a minus sign. Provide a practical negative-value path.

### Buttons, links and symbols

Use buttons for actions, links for navigation and state controls for persistent settings. Avoid raw underlined action-button text, browser-default disclosure styling and unrelated stock symbols inside an otherwise finished interface.

Subtle editorial links and secondary navigation remain useful; do not turn every link into a pill. Use coherent back/breadcrumb controls. Keep recovery and return routes discoverable while simplifying their appearance.

Keep icons coherent in family, stroke, optical alignment and accessible name. Remove an ornamental symbol if it adds no information. A locked state needs its reason and next action more than a large generic lock tile.

Developer tools belong outside normal customer navigation and require real restrictions, not CSS hiding.

## 7. Mobile and responsive behaviour

- Keep editable text at least 16 CSS px on phones where smaller text causes unwanted focus zoom; verify on device.
- Replace native tap highlight only with visible custom pressed feedback; retain focus styling.
- Scope hover-only embellishment to hover-capable devices. Essential actions cannot depend on hover.
- Use appropriate input types, keyboard hints, autocomplete and enter-key hints.
- One-time-code autofill belongs to a real supported verification flow, with paste, error and retry.
- Use touch-action manipulation on suitable buttons without disabling pinch zoom or breaking gestures.
- Handle dynamic viewport height, safe areas and the software keyboard.
- Contain overscroll within sheets/dialogs when needed; preserve normal scrolling and a clear exit.
- Use selective scroll snap for presentation galleries, not all lists or precision timelines.
- Test actual wheel/touch scrolling. Programmatic scrollIntoView can succeed on a page the user cannot scroll.

## 8. Menus, dialogs and disclosure

Contextual menus should relate spatially to their trigger. A serious modal can be centred; not everything needs to spring from a button. Preserve semantics, Escape, outside-click policy, focus containment and focus return.

Long dialogs need a usable scroll area with the phone keyboard open. Do not clip content to hide a scrollbar. Where necessary, style native scrollbars modestly instead of replacing their behaviour.

Disclose advanced controls when relevant while keeping task-critical settings visible. A combobox needs actual filtering, selection and keyboard semantics, not just searchable-dropdown styling.

## 9. Loading, saving and recovery

Reserve realistic layout geometry before content arrives. Distinguish loading, empty, no results, failure and unavailable service. Skeletons must not masquerade as real content.

Show genuine stages/progress when available. Never invent a percentage or slow an operation to perform labour. Design stable cancel/retry states for long work.

Optimistic feedback suits appropriate reversible actions with rollback. Never announce saved, uploaded, verified, purchased, published or recorded before success is confirmed.

Preserve originals, reversible edits and recovery. A completion state should identify the result/file and useful next action before any decorative celebration.

## 10. Personality without interference

Offer sensible starters where a blank surface is confusing, while preserving custom choices. Use restrained linked highlighting between related items such as cue, take and waveform.

Physical cues, texture, character and short reveals can support understanding. Do not turn professional work into an obstacle course of animations or hidden gestures.

Sounds are optional, paired with visible feedback and respectful of mute/accessibility preferences. In audio products, keep them out of capture. Listen to and verify actual assets before describing how they sound.

## 11. Authentication and paid access

Use one clear task heading and primary submit action while preserving recovery, registration and account switching. Password reveal needs an accessible label and stable geometry. A strength visual is not a security guarantee; do not weaken policy based on a visual demo.

Real verification flows need server checks, retry/error handling and truthful success. Do not invent SMS support. Prefer browser password-manager support over a custom animated generator.

Server-owned accounts and entitlements must protect server actions. A local paid flag or CSS hiding is not access control. Preserve appropriate existing-data recovery after expiry. Do not imply browser-local code or files are tamper-proof.

## 12. Product demonstrations and marketing

Use real screenshots, media and reusable controls. Identify prepared examples and prototypes. A demo must not unexpectedly request a microphone, create a project, download a file or take payment.

Use one idea per section/slide, strong early product evidence and authentic brand motifs. Never fabricate ratings or proof. Give repeated feature sections distinct explanatory purposes rather than swapping icons in empty cards.

Verify asset/font/media rights before adoption. A reference naming tools does not authorize purchasing or connecting them.

## 13. Do not copy preferences as universal laws

Pills, borders, italics, cream backgrounds, common fonts, glass, gradients, squircles and three-icon sections are not inherently bad. Review their purpose and accumulation.

The appendices include all background/font/palette references. Do not install every font or use every effect. Keep the few that support the product. Recommender-system speculation and promotional discounts do not become product requirements or permission to add tracking.

## 14. Agent verification checklist

- [ ] Preserve identity, functionality, user data and explicit owner constraints.
- [ ] Inspect shared callers and resolve conflicting overrides deliberately.
- [ ] Test empty, populated, long, loading, error, selected, disabled and completed states.
- [ ] Test real scrolling, phones, keyboard-open forms, safe areas and zoom/reflow.
- [ ] Test keyboard access, visible focus, dismissal and focus return.
- [ ] Check contrast on composited surfaces in both themes, including intermediate switching frames.
- [ ] Check tab width, numerical readings, signs, units, filenames and long labels.
- [ ] Test rapid input, interruption, cancellation, reversal and unmount cleanup.
- [ ] Test reduced motion, touch/no-hover and off-screen automatic motion.
- [ ] Exercise real failure/recovery; no fabricated success or progress.
- [ ] Verify precision values and audio behaviour separately from appearance.
- [ ] Verify optional CSS support and graceful fallback.
- [ ] Verify package/font/asset identity, licence, compatibility and need.
- [ ] Report measured checks, visual judgments and remaining limitations separately.

## 15. Copyable handoff instruction

> Read this guide with the project’s own agent instructions and design standards. Inspect existing components before editing. Preserve product identity, data and real behaviour. Apply relevant shared fixes first, keep precision controls exact and use optional motion/material only where it supports the task. Test desktop/phone interactions and failures. Distinguish verified fixes from visual judgments. This guide does not authorize paid services, a wholesale product rewrite or unrelated deployment.

## 16. Research coverage

The attached reference inventory covers 26 supplied videos plus six newer reels: 32 unique IDs, 344 timestamped frames and about 16.5 minutes. Two old pinned introductions were excluded. This is not a claim to have reviewed all 98 profile posts.

Review used authored captions, complete local automatic transcripts and sampled visual sequences, not continuous-motion playback or independent testing of every demonstration. Visible/caption text corrected ASR errors. Short-transition, device, performance and assistive-technology claims still require implementation-specific verification.

The 190-entry inventory includes recurring concepts, contextual techniques and vocabulary. It is not 190 distinct scientific laws. The main guide adds engineering safeguards and owner feedback. It has no dependency on private media, local machine paths or credentials.

Primary browser references: [text-box-trim](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/text-box-trim), [interpolate-size](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/interpolate-size), [inputmode](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inputmode), [hover capability](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/hover), [reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion).

## Appendix: complete source and technique inventory

The following preserves the full research register, including 190 entries, diagnostic prompts, trends, 22 background options, 48 font candidates, palette examples and named resources. Application areas are examples to adapt, not mandatory features or installation instructions.

### Source register

| Video | Topic | Seconds | Evidence |
|---|---|---:|---|
| [Df2bCxfjESX](https://www.instagram.com/reel/Df2bCxfjESX/) | 20 cleanup actions: repeated treatment | 36.7 | Authored caption, automatic transcript, 13 sampled frames |
| [Df2ibEEx8TL](https://www.instagram.com/p/Df2ibEEx8TL/) | Use a small accent | 17.3 | Authored caption, automatic transcript, 6 sampled frames |
| [Df2jIVJxcTM](https://www.instagram.com/p/Df2jIVJxcTM/) | 10 animation details | 48.4 | Authored caption, automatic transcript, 17 sampled frames |
| [Df2js13x0FL](https://www.instagram.com/reel/Df2js13x0FL/) | Reduce competing colour intensity | 23.3 | Authored caption, automatic transcript, 8 sampled frames |
| [Df4_p_ZEYB9](https://www.instagram.com/reel/Df4_p_ZEYB9/) | 20 design-slop indicators: repeated treatment | 28.8 | Authored caption, automatic transcript, 10 sampled frames |
| [Df5A5Bbxpr8](https://www.instagram.com/reel/Df5A5Bbxpr8/) | Branded product screenshots | 24.9 | Authored caption, automatic transcript, 9 sampled frames |
| [Df5BJdDxpDX](https://www.instagram.com/reel/Df5BJdDxpDX/) | 10 mobile details | 53.5 | Authored caption, automatic transcript, 18 sampled frames |
| [Df5NYeaivmD](https://www.instagram.com/reel/Df5NYeaivmD/) | Instagram recommendation-system discussion | 68.8 | Authored caption, automatic transcript, 23 sampled frames |
| [Dfzq7tSSEER](https://www.instagram.com/p/Dfzq7tSSEER/) | 10 typography details | 48.7 | Authored caption, automatic transcript, 17 sampled frames |
| [DfzqwB3y0vS](https://www.instagram.com/p/DfzqwB3y0vS/) | Warm/cool accent contrast | 17.4 | Authored caption, automatic transcript, 6 sampled frames |
| [DfxOhZmyLXz](https://www.instagram.com/p/DfxOhZmyLXz/) | 10 material and design details | 48.0 | Authored caption, automatic transcript, 16 sampled frames |
| [DfuhpYpxM96](https://www.instagram.com/p/DfuhpYpxM96/) | Font references, part 2 | 19.5 | Authored caption, automatic transcript, 7 sampled frames |
| [DfuhfgpRQxa](https://www.instagram.com/p/DfuhfgpRQxa/) | Opposite-wheel accents | 17.9 | Authored caption, automatic transcript, 6 sampled frames |
| [DfsT4vkRM9H](https://www.instagram.com/p/DfsT4vkRM9H/) | Font references, part 1 | 16.6 | Authored caption, automatic transcript, 6 sampled frames |
| [DfsTwyAxO_N](https://www.instagram.com/p/DfsTwyAxO_N/) | Put the accent on the subject | 17.6 | Authored caption, automatic transcript, 6 sampled frames |
| [DfsUJ5Wx4TO](https://www.instagram.com/p/DfsUJ5Wx4TO/) | Hardware/creative-tool promotion | 47.9 | Authored caption, automatic transcript, 16 sampled frames |
| [Dfm33XyhRN3](https://www.instagram.com/p/Dfm33XyhRN3/) | Password-field case study | 30.6 | Authored caption, automatic transcript, 11 sampled frames |
| [Dfm3jaFBzej](https://www.instagram.com/p/Dfm3jaFBzej/) | Colour supports the message | 19.6 | Authored caption, automatic transcript, 7 sampled frames |
| [Dfh2rl0Byym](https://www.instagram.com/p/Dfh2rl0Byym/) | Confirmation-letter case study | 28.9 | Authored caption, automatic transcript, 10 sampled frames |
| [DffBKUZhy6B](https://www.instagram.com/p/DffBKUZhy6B/) | Assistant/streaming case study | 25.3 | Authored caption, automatic transcript, 9 sampled frames |
| [Dfh24cUh4KF](https://www.instagram.com/p/Dfh24cUh4KF/) | 20 design terms + 5 caption extras | 25.7 | Authored caption, automatic transcript, 9 sampled frames |
| [Dfh2dXSBJII](https://www.instagram.com/p/Dfh2dXSBJII/) | Small third-colour accents | 18.4 | Authored caption, automatic transcript, 7 sampled frames |
| [DffEWqKhKWo](https://www.instagram.com/p/DffEWqKhKWo/) | 22 background references | 26.4 | Authored caption, automatic transcript, 9 sampled frames |
| [DfcssAvBG7L](https://www.instagram.com/p/DfcssAvBG7L/) | Login-screen case study | 27.9 | Authored caption, automatic transcript, 10 sampled frames |
| [DfcnAJFhAa1](https://www.instagram.com/p/DfcnAJFhAa1/) | 20 cleanup actions | 38.6 | Authored caption, automatic transcript, 13 sampled frames |
| [DfaBWoQB1Hk](https://www.instagram.com/p/DfaBWoQB1Hk/) | 20 recurring AI-design trends | 27.2 | Authored caption, automatic transcript, 10 sampled frames |
| [DfXUrcwhPq_](https://www.instagram.com/p/DfXUrcwhPq_/) | Like-button case study | 27.7 | Authored caption, automatic transcript, 10 sampled frames |
| [DfXKRDQRBS_](https://www.instagram.com/p/DfXKRDQRBS_/) | 20 animation techniques | 54.5 | Authored caption, automatic transcript, 19 sampled frames |
| [DfSbrNrR3Gu](https://www.instagram.com/p/DfSbrNrR3Gu/) | Accent palettes: earlier examples | 23.0 | Authored caption, automatic transcript, 8 sampled frames |
| [DfUe1XXx6Jw](https://www.instagram.com/p/DfUe1XXx6Jw/) | OTP case study | 25.7 | Authored caption, automatic transcript, 9 sampled frames |
| [DfSbDWhR2bi](https://www.instagram.com/p/DfSbDWhR2bi/) | 20 design-slop indicators: cutoff row | 29.9 | Authored caption, automatic transcript, 10 sampled frames |
| [DfPruJSxggG](https://www.instagram.com/p/DfPruJSxggG/) | Age-picker case study: cutoff row | 24.9 | Authored caption, automatic transcript, 9 sampled frames |

### Master techniques

This register contains **190 individually addressable entries**. Recurring concepts across case studies are intentionally cross-referenced by source/family; do not interpret the count as 190 distinct scientific laws. Technical rules, contextual techniques and aesthetic options are distinguished in the qualifications.

#### G01 · Hierarchy and removal checklist

Sources: [DfcnAJFhAa1](https://www.instagram.com/reel/DfcnAJFhAa1/), [Df2bCxfjESX](https://www.instagram.com/reel/Df2bCxfjESX/).

Proposed areas: All pages; product demos; working navigation; cue/take/status rows; pricing; shared controls.

These are review prompts, not an instruction to strip meaningful status badges or precise units.

- **G01.01** — Remove badges without useful information.
- **G01.02** — Do not restate an adjacent label.
- **G01.03** — Avoid arbitrary italic emphasis.
- **G01.04** — Reserve monospace for technical readings.
- **G01.05** — Use one coherent token/component system.
- **G01.06** — Show functioning product evidence.
- **G01.07** — Let the key feature dominate its region.
- **G01.08** — Use spacing to express relationships.
- **G01.09** — Replace vague headlines with specific capability descriptions.
- **G01.10** — Make the next action visually distinct.
- **G01.11** — Give accent colours a job.
- **G01.12** — Keep icon families coherent.
- **G01.13** — Remove decoration that has no purpose.
- **G01.14** — Coordinate nested corner geometry.
- **G01.15** — Check actual text/background contrast.
- **G01.16** — Control awkward heading line breaks.
- **G01.17** — Balance icons and text optically.
- **G01.18** — Use fixed-width digits where values change.
- **G01.19** — Design genuine loading states.
- **G01.20** — Animate changes that help explain an action.

#### G02 · Animation mechanics

Sources: [DfXKRDQRBS_](https://www.instagram.com/reel/DfXKRDQRBS_/).

Proposed areas: Menus; command search; product switch; project rows; collapsible inspectors; contextual take actions; optional marketing carousel.

No tween, elastic overshoot or inertia on actual gain, pan, clip timing or waveform selection. Reduced motion bypasses travel/blur. Timing is a starting point, not a standard.

- **G02.01** — Use ease-out for entrances.
- **G02.02** — Keep ordinary dropdown motion around 150–250 ms as a starting point.
- **G02.03** — Keep row stagger short, roughly 30 ms.
- **G02.04** — Provide a small pressed-button scale response.
- **G02.05** — A moving thumb can deform subtly in a playful control.
- **G02.06** — Sequence secondary details as the main object settles.
- **G02.07** — Use curved movement for spatially moving objects when it explains their path.
- **G02.08** — Use a brief success pulse after actual completion.
- **G02.09** — Use ease-in-out for deliberate on-screen travel.
- **G02.10** — Start a small popover near its final size, around .95.
- **G02.11** — Open contextual UI from its trigger.
- **G02.12** — Close contextual UI toward that trigger.
- **G02.13** — Avoid spring overshoot in everyday working UI.
- **G02.14** — Follow the pointer directly while an object is held.
- **G02.15** — Make exits slightly shorter than entrances.
- **G02.16** — Overlap outgoing and incoming visual states when safe.
- **G02.17** — Use a mask for reveals or colour changes.
- **G02.18** — Crossfade related icon states with a restrained blur.
- **G02.19** — Add resistance and return at a draggable presentation boundary.
- **G02.20** — Keep the identity of shared objects across a layout change.

#### G03 · Additional motion safeguards

Sources: [Df2jIVJxcTM](https://www.instagram.com/reel/Df2jIVJxcTM/).

Proposed areas: Workflow steps; recording dialogs; tooltips; appearance switch; marketing slides.

Error text and focus matter more than shaking. Never move audio state ahead of its real operation. Use an immediate fallback when intrinsic-size animation is unsupported.

- **G03.01** — Animate entrances from near-final scale .97 rather than zero.
- **G03.02** — A pressed button can compress to .97 for about 150 ms.
- **G03.03** — Pair an invalid field with an explicit error; optional shake is secondary.
- **G03.04** — Make step transitions follow forward/backward direction.
- **G03.05** — Progressively enhance intrinsic-height disclosure animation.
- **G03.06** — Animate transforms rather than layout positions for simple travel.
- **G03.07** — Suppress incidental transitions during a theme change.
- **G03.08** — Use one initial tooltip delay then a short skip-delay window.
- **G03.09** — Preserve release velocity for a permitted inertial gesture.
- **G03.10** — Increase resistance gradually beyond a carousel end.

#### G04 · Material, colour and geometry

Sources: [DfxOhZmyLXz](https://www.instagram.com/reel/DfxOhZmyLXz/).

Proposed areas: Glass fields; transport groups; modals; nested cards; theme tokens; icons; gallery edges; mobile dialogs; optional shop mockups.

Clamp the radius result at zero and account for borders. OKLCH does not guarantee contrast. Masks must not hide controls. Multiply can damage white artwork; isolate it to reviewed images.

- **G04.01** — Derive a nested radius from outer radius minus padding.
- **G04.02** — Blend subtle borders with alpha colours.
- **G04.03** — Build tonal palette ramps in a perceptual colour space such as OKLCH.
- **G04.04** — Choose gradient interpolation deliberately to avoid a muddy midpoint.
- **G04.05** — Match icon stroke weight to adjacent typography.
- **G04.06** — Use edge masks to suggest horizontally overflowing presentation content.
- **G04.07** — Use restrained crossfade/blur for an icon substitution.
- **G04.08** — Communicate dark-theme depth with raised surface values.
- **G04.09** — Use dynamic viewport units where mobile browser chrome changes height.
- **G04.10** — Consider multiply blending only for suitable white-background product photographs.

#### G05 · Typography details

Sources: [Dfzq7tSSEER](https://www.instagram.com/reel/Dfzq7tSSEER/).

Proposed areas: Studio/Arcade navigation; cue headers; pricing; credits; project/archive/file rows; guide cards.

Keep straight quotes in code and exact filenames. Never clamp cue scripts, error explanations, licensing terms or required delivery settings. Do not alter WAV, PCM, dBFS or other exact technical notation merely for style.

- **G05.01** — Reserve the selected/bold label width so tabs do not shift.
- **G05.02** — Optically centre short labels using font metrics, with a text-box-trim enhancement where supported.
- **G05.03** — Offset link underlines from descending characters.
- **G05.04** — Keep superscripts from changing a line’s height.
- **G05.05** — Scale display headings fluidly with clamp.
- **G05.06** — Consider genuine small caps for prose acronyms.
- **G05.07** — Use typographic quotation marks in editorial text.
- **G05.08** — Shorten long filenames while retaining their extensions.
- **G05.09** — Use language-aware hyphenation selectively in narrow prose.
- **G05.10** — Limit a compact card title to two lines only when full text stays discoverable.

#### G06 · Mobile interaction details

Sources: [Df5BJdDxpDX](https://www.instagram.com/reel/Df5BJdDxpDX/).

Proposed areas: Every form; Num parameter inputs; imports; account dialog; drawer/menu; project cards; future real OTP flow.

Audio quantities need decimals and sometimes a minus sign: numeric-only keyboards are not universally appropriate. Do not introduce mandatory snapping into timeline seeking or long work lists. Do not disable pinch zoom.

- **G06.01** — Keep editable text at least 16 CSS px on phone layouts.
- **G06.02** — Replace the default tap flash only when a visible custom pressed state exists.
- **G06.03** — Choose an input keyboard appropriate to the field.
- **G06.04** — Restrict hover-only decoration to devices that support hover.
- **G06.05** — Use one-time-code autocomplete on an actual verification-code input.
- **G06.06** — Contain overscroll inside sheets and scrolling dialogs.
- **G06.07** — Use email semantics on email input fields.
- **G06.08** — Use touch-action manipulation on suitable buttons.
- **G06.09** — Use an appropriate enter-key hint for a real send/search/next action.
- **G06.10** — Use scroll snap on appropriate horizontal card galleries.

#### G07 · Design vocabulary

Sources: [Dfh24cUh4KF](https://www.instagram.com/reel/Dfh24cUh4KF/).

Proposed areas: Shared design vocabulary and all page reviews.

A concept appearing here does not justify adding it everywhere. Optimistic feedback must not impersonate a confirmed save, payment, backup or recording.

- **G07.01** — Kerning: spacing between a particular pair of letters.
- **G07.02** — Optical centre: perceived alignment rather than just bounding-box alignment.
- **G07.03** — Tabular figures: equal-width numerical glyphs.
- **G07.04** — Layout shift: content unexpectedly changing position.
- **G07.05** — Tracking: spacing across a run of letters.
- **G07.06** — Optimistic update: tentative UI feedback before confirmation, with rollback.
- **G07.07** — X-height: lowercase letter body height affecting readability.
- **G07.08** — Touch target: the actual interactive hit area.
- **G07.09** — Leading: distance between text baselines.
- **G07.10** — Origin-aware transition: a panel follows the control that opened it.
- **G07.11** — OKLCH: perceptual colour coordinates.
- **G07.12** — Widow: a very short stranded final line.
- **G07.13** — Safe area: protected space around device/browser obstructions.
- **G07.14** — Stagger: slight sequencing across related items.
- **G07.15** — Line length: readable measure for text.
- **G07.16** — Affordance: visual evidence that something can be acted on.
- **G07.17** — Combobox: editable filtering with an associated option list.
- **G07.18** — Interruptible animation: a new action retargets current motion.
- **G07.19** — Progressive disclosure: secondary controls appear when needed.
- **G07.20** — Shared-element transition: retain an object’s identity between layouts.
- **G07.21** — Orphan: a detached first line at a new column/page.
- **G07.22** — Tinted neutral: a quiet neutral with intentional hue.
- **G07.23** — Skeleton: loading geometry that reserves real space.
- **G07.24** — Ease-out: motion slows into its destination.
- **G07.25** — Empty state: useful next steps when no content exists.

#### G08 · Age-picker case study

Sources: [DfPruJSxggG](https://www.instagram.com/reel/DfPruJSxggG/).

Proposed areas: Discrete practice/demo selectors; counter transitions; Arcade deck; optional marketing interactions.

This is not permission to add inertia to channel levels. Sample-rate and bit-depth menus are discrete but must remain keyboard accessible and exact. Sound must respect mute and cannot contaminate a take.

- **G08.01** — Use the full intended drag surface as the target.
- **G08.02** — Let the selected value lead the visual hierarchy.
- **G08.03** — Reserve one accent for the selection indicator.
- **G08.04** — Preserve the visual identity of moving values.
- **G08.05** — Snap a discrete choice to a valid step.
- **G08.06** — Use motion blur only when it improves visual continuity.
- **G08.07** — Keep gesture direction consistent with the chosen model.
- **G08.08** — Use tabular digits so width is stable.
- **G08.09** — Animate only digits that changed.
- **G08.10** — Carry momentum in an appropriate bounded selection gesture.
- **G08.11** — Pair an optional sound with visible feedback.
- **G08.12** — Show a hover/focus affordance before dragging.
- **G08.13** — Borrow material cues from a familiar physical object.

#### G09 · Verification-code case study

Sources: [DfUe1XXx6Jw](https://www.instagram.com/reel/DfUe1XXx6Jw/).

Proposed areas: Account verification only if the product actually uses code entry.

Current account verification is not a reason to invent an SMS backend or auto-submit other forms. Never announce verification success before the server confirms it.

- **G09.01** — Remove redundant headings and explanatory repetition.
- **G09.02** — Visually group the code as one task.
- **G09.03** — Use sufficient digit/tile contrast.
- **G09.04** — Show empty, typing, checking, failure and success states.
- **G09.05** — Allow paste and supported code autofill.
- **G09.06** — Submit a complete code only with safe retry/error handling.
- **G09.07** — Use subtle material or iridescence only outside the reading area.
- **G09.08** — Keep verification status tied to the actual server response.

#### G10 · Like-button case study

Sources: [DfXUrcwhPq_](https://www.instagram.com/reel/DfXUrcwhPq_/).

Proposed areas: Future community favourites; project/take preference feedback; optional Arcade delight.

Do not convert Record/Stop, delete, publish, purchase or backup into optimistic success. No double-tap shortcut on audio-control surfaces that already use double-click reset.

- **G10.01** — Make count and action hierarchy clear.
- **G10.02** — Reserve the selected colour for the selected state.
- **G10.03** — Use reversible optimistic feedback for suitable low-risk actions.
- **G10.04** — Keep the action responsive rather than showing a blocking spinner.
- **G10.05** — Transition related icon states coherently.
- **G10.06** — Roll a changed count without shifting the row.
- **G10.07** — Optionally reinforce a visual change with a quiet sound.
- **G10.08** — Offer a double-tap gesture only alongside an explicit accessible action.

#### G11 · Login-screen case study

Sources: [DfcssAvBG7L](https://www.instagram.com/reel/DfcssAvBG7L/).

Proposed areas: Studio account dialog; access gate; future account page refresh.

Do not replace the DubDubDone logo with a fictitious app icon. Keep registration, recovery and account switching discoverable. Existing privacy controls stay intact.

- **G11.01** — Use one task heading and one primary submit action.
- **G11.02** — Make supporting context relevant to the product.
- **G11.03** — Coordinate nested corners.
- **G11.04** — Tint layered shadows to the surrounding material.
- **G11.05** — Use a relevant original brand symbol.
- **G11.06** — Use a short transition between authenticated states.
- **G11.07** — Make the final confirmed state satisfying without delaying entry.

#### G12 · Assistant-screen case study

Sources: [DffBKUZhy6B](https://www.instagram.com/reel/DffBKUZhy6B/).

Proposed areas: Learn guides; new-project starters; future assisted cue preparation; genuine analysis/export progress; linked cue/take views.

Do not fabricate work stages, slow a fast operation to perform labour, add an AI assistant prematurely or allow an assistant to change takes without review.

- **G12.01** — Offer useful starting choices instead of an unexplained empty box.
- **G12.02** — Choose a restrained background that supports reading.
- **G12.03** — Expose genuine processing steps.
- **G12.04** — Give factual claims usable citations.
- **G12.05** — Reserve paragraph geometry before incremental content arrives.
- **G12.06** — Anchor contextual citation panels to their references.
- **G12.07** — Highlight related source and result content together.
- **G12.08** — Require review before an assistant modifies important work.
- **G12.09** — Make generated plans directly editable.
- **G12.10** — Present a relevant next action after a result.
- **G12.11** — Use optimistic presentation only where failure can be rolled back.
- **G12.12** — Use static grain only if it solves visible gradient banding.

#### G13 · Confirmation-letter case study

Sources: [Dfh2rl0Byym](https://www.instagram.com/reel/Dfh2rl0Byym/).

Proposed areas: Shop confirmation concept; share/export completion; Arcade reveal.

No actual coupon, purchase, supporter credit or order can be invented. Export needs filename/format and next action first. No full-screen choreography during recording.

- **G13.01** — Write a specific human confirmation instead of generic celebration.
- **G13.02** — Replace unrelated confetti with product-relevant feedback.
- **G13.03** — Use anticipation to make an optional reveal understandable.
- **G13.04** — Overlap harmless stages for continuity.
- **G13.05** — Preserve follow-through after the main movement.
- **G13.06** — Make an optional physical gesture respond to its affordance.
- **G13.07** — Use consistent lighting/colour temperature.
- **G13.08** — Use a signature/line reveal only when it belongs to the brand.
- **G13.09** — Allow subtle pointer response in a nonessential presentation.

#### G14 · Password-field case study

Sources: [Dfm33XyhRN3](https://www.instagram.com/reel/Dfm33XyhRN3/).

Proposed areas: Account registration, login and security screens.

Do not weaken existing policy based on a visual demonstration. Do not generate or transmit passwords through an external model. Paste and password managers must work. No success animation before account creation succeeds.

- **G14.01** — Avoid an unnecessary confirm-password field.
- **G14.02** — Do not display a wall of errors before typing.
- **G14.03** — Provide constructive progress before delayed negative validation.
- **G14.04** — Keep real minimum-length/common-password policy on the server.
- **G14.05** — Use inline validation without exposing sensitive details.
- **G14.06** — Prefer password-manager support and appropriate autocomplete.
- **G14.07** — Group a suggested secret for readability without altering its value.
- **G14.08** — Treat a strength visual as feedback, not a security guarantee.
- **G14.09** — Use a coherent outline as an optional progress indicator.
- **G14.10** — Keep revealed/masked text stable and aligned.
- **G14.11** — Add an explicit accessible reveal control.
- **G14.12** — Pair optional sound with visual feedback.
- **G14.13** — Use privacy-inspired material without obscuring legibility.
- **G14.14** — A mascot may react to reveal only as optional Arcade personality.

#### G15 · Brand screenshot treatment

Sources: [Df5A5Bbxpr8](https://www.instagram.com/reel/Df5A5Bbxpr8/).

Proposed areas: Studio overview; Arcade bridge; future store/social screenshot sets.

The creator’s psychology labels are design explanations, not measured conversion evidence. Do not copy Duolingo assets, invent ratings or carry mascots into precision work.

- **G15.01** — Use the product’s real colours and typography.
- **G15.02** — Make each slide express one short idea.
- **G15.03** — Reuse an interaction motif that belongs to the actual product.
- **G15.04** — Give the earliest slides the strongest feature evidence.
- **G15.05** — Use only genuine attributable social proof.
- **G15.06** — Let brand character appear in promotional moments.

#### G16 · Palette principles

Sources: [DfSbrNrR3Gu](https://www.instagram.com/reel/DfSbrNrR3Gu/), [Dfh2dXSBJII](https://www.instagram.com/reel/Dfh2dXSBJII/), [Dfm3jaFBzej](https://www.instagram.com/reel/Dfm3jaFBzej/), [DfsTwyAxO_N](https://www.instagram.com/reel/DfsTwyAxO_N/), [DfuhfgpRQxa](https://www.instagram.com/reel/DfuhfgpRQxa/), [DfzqwB3y0vS](https://www.instagram.com/reel/DfzqwB3y0vS/), [Df2ibEEx8TL](https://www.instagram.com/reel/Df2ibEEx8TL/), [Df2js13x0FL](https://www.instagram.com/reel/Df2js13x0FL/).

Proposed areas: Studio/Arcade theme tokens; transport state; primary action; delivery/pricing; merchandise.

No palette is mandatory. Preserve recording red and role/lane identity. Colour is redundant with labels, shapes and state. Marketing may be more expressive than a working inspector.

- **G16.01** — Build a coherent base before adding a small accent.
- **G16.02** — Place an accent on the actual subject or next action.
- **G16.03** — Test a warm/cool contrast when the composition feels flat.
- **G16.04** — Use an opposite-wheel accent as a starting hypothesis.
- **G16.05** — Lower one competing colour’s chroma or lightness.
- **G16.06** — Support the headline’s promise with the visual treatment.
- **G16.07** — Keep a third colour sparse and intentional.
- **G16.08** — Measure text/state contrast after compositing the final glass background.

### Twenty diagnostic style signals

Sources: [cutoff reel](https://www.instagram.com/reel/DfSbDWhR2bi/), [later treatment](https://www.instagram.com/reel/Df4_p_ZEYB9/). These are the creator’s aesthetic criticisms, not proof that a font, border or gradient is inherently bad. For DubDubDone, retain deliberate Mac glass and Arcade hardware; remove unmotivated repetition.

1. Decorative tag/pill proliferation.
2. Random italicised words.
3. Default use of Instrument Serif.
4. Over-tight negative letter spacing.
5. Needlessly elaborate fake application UI.
6. Divider overuse.
7. Too many opacity/tone variants.
8. Bordered boxes within bordered boxes.
9. Diagrams with no explanatory job.
10. Verbose repeated copy.
11. Code-shaped breadcrumbs.
12. Decorative section numbers.
13. Repetitive eyebrow labels.
14. Unmotivated dithering.
15. ASCII pictures as generic decoration.
16. Unmotivated squircle shapes.
17. Monospace used as body copy.
18. All-capital secondary copy.
19. Unmotivated gradient backdrops.
20. Automatic periods on every heading.

### Twenty recurring trend examples

Source: [DfaBWoQB1Hk](https://www.instagram.com/reel/DfaBWoQB1Hk/). Record as recognition prompts, not a required shopping list or a ban. The author explicitly says he likes many of them.

1. Dithered art.
2. ASCII treatment over video.
3. Infinite-canvas presentation.
4. Disco/mirrored logo material.
5. Renaissance references.
6. Impressionist/Monet backgrounds.
7. Dark gradient heroes.
8. Pixel loading indicators.
9. Instrument Serif.
10. One italic word in each headline.
11. Cream backgrounds.
12. All-capital eyebrows.
13. Pulsing status dots.
14. Sparkle symbols.
15. Liquid glass.
16. Three generic icon cards.
17. Decorative flowcharts.
18. Endless marquees.
19. Squircle shapes.
20. Pretext-style text wrapping.

### Twenty-two background treatments

Source: [DffEWqKhKWo](https://www.instagram.com/reel/DffEWqKhKWo/). Candidate placements: restrained graphite on Arcade hardware, fluted glass at a non-reading edge, static grain only to fix visible banding, optional paper in a guide/confirmation. Keep timeline, scripts, meters and form-reading areas quiet. Photograph/painting rights and rendering cost must be reviewed before adoption.

1. Felt texture.
2. Fluted glass.
3. Thermal colour gradients.
4. Water-ripple patterns.
5. Speckled graphite.
6. Single-hue landscapes.
7. Blueprint grids.
8. Halftone.
9. Grain-treated gradients.
10. Grass texture.
11. Dithered imagery.
12. Paper texture.
13. Contour lines.
14. Cloud/sky imagery.
15. Pixel mosaics.
16. Lens distortion.
17. Stippled gradients.
18. Square dot grids.
19. Blurred photography.
20. Iridescent forms.
21. Impressionist paintings.
22. ASCII/pixel art.

### Font reference inventory

Sources: [part 1](https://www.instagram.com/reel/DfsT4vkRM9H/), [part 2](https://www.instagram.com/reel/DfuhpYpxM96/). All 48 named candidates are captured below. Names preserve supplied spelling; foundry identity, licensing and actual webfont metrics are not yet verified. No fonts have been purchased, installed or substituted.

| Intended feel | Named candidates |
|---|---|
| Vintage | Editorial New, ABC Arizona, ABC Marist, Concrette, GT Super, Blazeface |
| Modern serif | Tiempos Fine, Reckless, Signifier, Canela, Luperca, Domaine Display |
| Soft serif | EB Garamond, Exposure, GT Alpina, Mioya, Tiempos Text, Lyon Text |
| Playful | Gautreaux, Hobeaux, Obviously, Absans, GT Maru, 5by7 |
| Swiss-style sans | ABC Diatype, TWK Lausanne, Switzer, Saans, Areal, Strichpunkt Sans |
| Friendly sans | Studio Feixen Sans, PP Mori, Aeonik, Degular, GT Walsheim, Circular |
| Characterful sans | Apfel Grotezk, Aktiv Grotesk, ABC Favorit, Familjen Grotesk, ABC Monument Grotesk, ABC Oracle |
| Technical mono | ABC Diatype Mono, Söhne Mono, GT America Mono, IBM Plex Mono, Commit Mono, Departure Mono |

The author’s 12 “AI-looking” font examples: Inter, Roboto, Arial, Instrument Serif, Fraunces, Playfair Display, Geist, Space Grotesk, Bricolage Grotesque, Instrument Sans, JetBrains Mono, Space Mono. This is taste, not a quality or accessibility verdict. Keep our current native Studio UI type and DubDubDone display face unless a concrete side-by-side test improves them. Do not replace a fast, readable font merely because it is common.

### Palette example inventory

The following are visual reference combinations, not copied production tokens. Hex values are not invented from small frames. Theme ramps must be measured on the actual composited surface.

- [DfSbrNrR3Gu](https://www.instagram.com/reel/DfSbrNrR3Gu/): Dusk blue / midnight navy / sunset orange; Oxblood / apricot / electric cyan; Chalk white / ink black / acid green.
- [Dfh2dXSBJII](https://www.instagram.com/reel/Dfh2dXSBJII/): Brown / pale gold / glowing gold; Lime / black / hot pink; Black / ice white / aurora green.
- [Dfm3jaFBzej](https://www.instagram.com/reel/Dfm3jaFBzej/): Orange / cream / lime; Deep teal / bone / fuchsia; Warm umber / cream / galaxy cyan.
- [DfsTwyAxO_N](https://www.instagram.com/reel/DfsTwyAxO_N/): Black / white / hot pink; Tangerine / black / cobalt; Deep violet / white / electric lime.
- [DfuhfgpRQxa](https://www.instagram.com/reel/DfuhfgpRQxa/): Glacier blue / navy / lemon; Deep teal / cream / orange; Cream / ink / orchid pink.
- [DfzqwB3y0vS](https://www.instagram.com/reel/DfzqwB3y0vS/): Bottle green / bone / vermilion; Sand / terracotta / cobalt; Indigo / celadon / gold.
- [Df2ibEEx8TL](https://www.instagram.com/reel/Df2ibEEx8TL/): Violet / white / electric cyan; Ice blue / navy / cherry red; White / graphite / signal red.
- [Df2js13x0FL](https://www.instagram.com/reel/Df2js13x0FL/): Deepen purple toward night blue behind cyan-lit food; Deepen bright blue toward navy behind orange; Reduce orange to peach behind a blue subject.

### Named tools, resources and non-design posts

- CSS capabilities actually demonstrated: transforms, `interpolate-size`, `text-box-trim`/`text-box-edge`, `clamp`, `font-variant-numeric`, small caps, underline offsets, alpha borders, OKLCH interpolation, masks, dynamic viewport units, blend modes, scroll snap, media queries and form/input attributes. These need browser support checks and fallback behaviour.
- Motion code demonstrations include spring velocity and shared `layoutId`-style identity. No specific package is installed solely because a code sample resembles its API.
- “Pretext text wrapping” is named as a trend; its exact tool identity is not established by that frame alone.
- “Comment accent/fonts/unslop/polish” resources are offered in several posts. No comments or DMs were sent, and no inaccessible downloadable skill is claimed to have been obtained.
- [DfsUJ5Wx4TO](https://www.instagram.com/reel/DfsUJ5Wx4TO/) promotes Mac mini hardware, Amazon, Bambu Lab, Higgsfield, Nano Banana Pro, Seedance 2.5 and Claude workflows. The named resources are recorded; sale prices and discount claims are not verified recommendations and no services were connected.
- [Df5NYeaivmD](https://www.instagram.com/reel/Df5NYeaivmD/) discusses Instagram recommender internals. Those are the creator’s claims, not an independent audit. It produces no requirement to add tracking or retention manipulation to our audio tool.


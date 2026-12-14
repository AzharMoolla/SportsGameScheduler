# Silbo Sports · Programme

The schedule is the main attraction. Use sport posters to help people recognise a competition quickly, then give dates, local times and actions the clearest space on the page.

## Colour

| Role | Program Light | Broadcast Dark |
| --- | --- | --- |
| Neutral page | #F6F1E5 | #151A17 |
| Card | #FBF5E9 | #202720 |
| Body text | #202B23 | #F2E8D6 |
| Home action | #155E38 | #7CE09A |

Use the theme variables in src/theme/themes.ts. Individual sports have their own accents. Test foregrounds against the actual rendered surface, including the hover state. Aim for 4.5 to 1 for ordinary text. The shared green field uses #124B37 and #FFF2D7. Keep the sunset's transparent gaps clear so the background shows through the stripes.

## Page composition

- Centre the desktop content within 1232 px. Give the first screen a headline, one search field, a direct browse route and a small list of real fixtures. Keep their order consistent across themes.
- Set headlines with the existing display family, tight tracking and natural casing. Reserve monospaced or uppercase text for short labels. Use tabular figures for start times. Never let a status break mid-word.
- Use a 4 px spacing unit. Start with 8 px between controls, 16 px between cards and 24 px between sections. Panels use 16–24 px corners. Use a visible focus ring and make primary touch controls at least 44 px high.
- On narrow screens, move banner artwork below the actions, change the poster grid to two columns and give long league names room to wrap. Check the bottom navigation against the last action.
- A signed-out or empty page can carry the striped sunset. On a page with an illustrated heading, let secondary empty states stay quiet.

## Illustration

Use ProgrammeArt and the sport route key for the directory, the world board, search, sport channels and events. Each 3:2 WebP lives in public/assets/programme. Keep the art decorative where a text label already identifies the sport. Resolve aliases through getSport and use the custom illustration for unknown sports.

Compose around an unmistakable sporting gesture. Leave space around the face, hands and equipment. Inspect the thumbnail, a full card and the tighter banner crop. Check grips, strings, limbs, ball trajectory and panel edges. Keep the grain and limited inks consistent across the series. Review the whole set together for variety in athletes, skin tones, hair and gender. Avoid logos, real player likenesses and text baked into artwork.

The globe uses separate rear and front arcs. Paint the opaque sphere over the rear arcs and keep the highlighted point on the front arc. Clip only at the outer green panel. Leave clear space around the heading.

Draw venues like overhead plans in a vintage match programme. Keep the playing lines to scale. Build depth around them with terraces, dugouts, pennants and subtle turf bands. Edit design/venue-backgrounds/build-atlas.cjs and regenerate with `npm run brand:venues`. On paper, start the art at 26% opacity on desktop and 18% on phones. Fade the centre behind copy and check the edges with the CRT overlay enabled.

## Motion and verification

Use 180 ms for control feedback, 3 px of lift and a 450 ms image zoom to 1.05 on hover. Pressed controls scale to 0.975. Avoid moving the text while a fixture is being read. Respect reduced motion and the effects control. Check keyboard navigation, touch, paused ticker, both themes, long names, date-only fixtures and empty schedules. Exercise the existing alternate sport artwork with the art query parameter when changing a banner.


## Navigation

Put Search before the account control. Use 44 px controls with 12 px corners, a subtle translucent background and high-contrast text. Reserve a solid sport colour for the current section. Keep inactive centre links unboxed.

## Event rows, mail and pointer

Use a plus to save an event and a check to show it is saved. A star follows a team, player or league. Use the download arrow for actual file downloads. The time block uses the same sport colour in both modes. Use #FFDC38 for athletics with #111913 text. The link colour is a separate token for reading on pale surfaces. Keep the provider logo independent from the colour of the ticket. Offer 44 px controls for save, visit and expand. At widths below 940 px inside the schedule, move actions onto a second line.

Keep the email header dark with an opaque wordmark and striped sunset. Render titles, status, time, timezone, links and actions as live HTML. Retain the plain-text alternative for alerts. After editing the shared shell regenerate both the account templates and the alert gallery. Check with remote images blocked.

The desktop pointer uses a dark keyline over a paper outline. Clip four vertical sunset stripes to the arrow and reverse their order on links. Keep the tip clear of decorative marks. Keep its hotspot at (3, 2) as it tilts near the edges. Preserve native controls for selection, touch and forced colours.

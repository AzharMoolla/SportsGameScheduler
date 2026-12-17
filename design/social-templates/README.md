# Silbo Programme social templates

Run from the repo root with the locked Node dependencies. No browser, network, generative service or publishing credentials are used. The local proof gallery is [contact-sheet.jpg](contact-sheet.jpg). Every example is a design sample with synthetic dates and generic labels. Keep these out of publishing queues.

```sh
node design/social-templates/examples.mjs
node design/social-templates/verify.mjs
```

## Binding contract

```js
import { renderProgramme } from './design/social-templates/render.mjs'
const pages = await renderProgramme({
  kind: 'matchup', title: event.title, competition: event.leagueName,
  sport: event.sportKey, sides: [home, away], url: canonicalUrl,
  startsAt: confirmedInstant, timeZone: audienceIanaZone,
  venue: confirmedVenue
}, { format: 'landscape', theme: 'broadcast', maxBytes: 950000 })
```

Each page has png (Buffer), svg (standalone string), url, rows, page and pageCount. Use the returned url as the caption link. The printed footer keeps only the domain. Use returned rows per page for alt text and captions. Stop on any validation error and route to review. Never publish proofs. A failed item must not lead to publishing a partial carousel.

| Input | Behaviour |
| --- | --- |
| title, url | Required display string and canonical https://silbosports.com URL. Caller verifies destination and facts. |
| kind | matchup for teams or individuals. announcement for a race, tournament, meeting or fight card. programme for sessions. daily, weekly and monthly for roundups. season and community for schedule releases. time, venue, participant, watch, postponed, cancelled and correction for updates. |
| competition, sport, accent | Optional competition line, sport key and reviewed six-digit hex ink. For announcements and updates pass the competition to avoid repeating a generic category. |
| sides | Two entries for matchup only. Each is {name, mark?} or null for TBD. Never infer a side from a tournament or invent a player. |
| competitionMark, mark | Optional {approved:true, bytes:Buffer, credit:string} from the verified asset cache. Raster PNG, JPEG or WebP. Keep attribution in the caption or rights log as required. Absent marks give type-only sides and a VS disc. The sample whistle is a positioning proof only. |
| startsAt, timeZone | ISO instant with Z or offset and IANA display zone, default UTC. Intl converts the entire timestamp including local calendar rollover and DST. |
| dateOnly, window | YYYY-MM-DD in source calendar, no zone conversion, always shown with Time TBD. Omit startsAt when uncertain. Missing both yields Date and time TBD. For a season or tournament use a verified display range in window. |
| venue, viewing | Omit unknown venues. Only {verified:true, region, provider} can replace the venue with regional viewing details. A watch change requires verified viewing. Keep other regions in the caption. |
| shell, subtitle | Set shell true for a tournament listing with no confirmed fixtures. Use announcement and competition-level dates only. Sides, subtitle and rows are disallowed. Otherwise subtitle is an optional second line for single announcements. |
| rows | Ordered array of {title, sport?, competition?, gameName?, startsAt?, dateOnly?, timeZone?}. Pass all deduplicated rows before the legacy roundupRows slice. Keep period and competition in title for lists. List rows supply their own dates. |
| cta, proof | Short action, defaults to View schedule or View update for cancellations. proof true replaces the action with a sample warning. |

Map fixture_confirmed to matchup only with validated sides, otherwise announcement. Use race_schedule or fight_announcement as programme when published sessions exist. Use season for schedule_drop. Map rescheduled to time, venue or correction according to the verified change. For updates, supply the corrected fact and current event name, and put superseded details in the caption. Cancelled and postponed suppress stale time information.

## Composition and limits

- Landscape 1200×675 uses 52 px margins. Square 1080×1080 and portrait 1080×1350 use 64 px. Story 1080×1920 keeps the top and bottom 256 px clear. Render each target directly. Use contain for previews, never crop landscape into vertical.
- One to eight rows share a page. Dense landscape pages read down the left column first. Nine or more split across balanced numbered pages. Preserve all pages and their order. If a platform cannot accept them together, hold for editorial review.
- Automation can pass `maxRowsPerPage` (1–8, default 8). Its landscape adapter uses 4 so real long fixture names get full-width rows; all selected fixtures remain in the numbered image set.
- The default 950,000 byte budget is a conservative local delivery target. The caller enforces current platform limits. Sharp retries oversized PNGs with an indexed palette. A second overrun rejects the render.
- Archivo Black headlines, Space Grotesk details, IBM Plex Mono labels, Bungee wordmark. Fonts and OFL files live in public/assets/brand/fonts and licenses beneath it. Silbo owns the supplied whistle trace. Colours and dimensions are exported as inks and sizes. Paper and broadcast share the same geometry.
- Text is NFC normalized and measured in font outlines, with a fallback face for missing characters. Headings and names wrap within their allotted slots. A missing glyph or overlong name requires a reviewed short form or translation. Preserve original spelling in alt text. This kit does not shape complex scripts. Dates, scores and identities are never truncated.
- Use the lockfile and matching Node, ICU and Sharp builds for reproducible raster output. The examples exercise date-only and missing times, accented names, marks, both palettes and daylight saving. Verification covers every format and theme, 1–9 and 17 rows, ordering, pixel size, file budget and repeated output.

## Programme illustrations

The bundled sport key selects a decorative poster for announcements, a muted background for matchups and thumbnails for single-column lists. When a thumbnail crowds the copy, the row uses its full width. Unknown sports retain the vector treatments. See [the art register](../PROGRAMME-ART.md).

Short league codes use stacked letters when the row is tall enough. Longer competition names share the date line when space allows. Preserve the full competition name in alt text. Esports games come from the source video game name only.

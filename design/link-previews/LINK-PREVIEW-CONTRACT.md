# Silbo link preview inventory and design brief

Owner requested a complete inventory for Design Workshop. This is a preview contract, not publication of planned routes. Existing reusable social-post graphics live in design/social-templates; OG/link previews are a separate output surface. Current entity metadata has factual text but shares a generic brand image. The owner wants relevant information and the new Programme/whistle/athlete style, without exposing private information.

## Current routes and preview requirements

| Link family | Existing destination | Safe preview information | Required variants / cautions |
|---|---|---|---|
| Brand/home | `/` | Name, short value proposition, approved original athletes/whistle | Default fallback for unknown public contexts; restrained copy |
| All sports discovery | `/explore`, `/other-sports` | Sport mix, search/discovery purpose | Do not imply every competition is complete; search modal results link directly to event routes |
| Sport | `/sports/:sportKey` | Sport name, factual coverage, a few genuinely upcoming fixtures | In season / no confirmed fixtures / published dates only; use canonical sport names |
| Sport filtered by league | `/sports/:sportKey/:leagueKey` | Confirmed competition name if resolved | Avoid duplicating canonical competition previews; unresolved filters use safe fallback |
| Competition/league | `/leagues/:leagueId` | League name, sport, licensed mark if approved, upcoming date range/sample | Season start / weekly fixtures / no published fixtures; historical aliases redirect canonical |
| Team/individual competitor | `/teams/:teamId` | Public professional name, sport, approved logo/portrait, next published fixture | Club, national team, player, driver, fighter; no inferred portrait/crest or uncredited photo |
| Head-to-head fixture | `/events/:eventId` | Both verified sides, competition, confirmed date/time with explicit zone, venue if verified | Team/team, individual/individual, missing/TBD opponent; avoid broken long names |
| Tournament/meeting/race/card | Same `/events/:eventId` | Event/competition name, sport and actual date range/session | Tournament shell is not individual-match coverage. Race practice/qualifying/race, golf rounds, athletics meeting, fight prelim/main card need clear labels |
| Changed/cancelled event | Same canonical event URL | Current authoritative status and current time if confirmed | Postponed/cancelled/time/venue/opponent changes; never keep obsolete start time or advertise cancelled fixture as upcoming |
| Finished event | Same event URL, often noindex | Finished status; result only if actually verified | No invented scores/trophies; original fixture date, not share date |
| User’s own schedule | `/my-schedule` | Generic “Your Silbo schedule” context only | Private/noindex. No follows, user name, saved fixture count or personalized images in public metadata |
| Shared community schedule | `/s/:token` | Only validated share-enabled projection: approved title/teams/date range and safe fixtures | Unlisted/noindex. Sharing can be revoked. No organizer email/private notes; default notes remain excluded. Current server preview is generic; relevant previews need a safe share resolver implementation |
| Community organizer | `/custom-leagues`, `/custom-leagues/:leagueId/admin` | Generic builder/management purpose | Private/noindex. Never expose league content merely because a scraper knows an ID |
| Calendar/export tools | `/exports?mode=sync`, `/exports`, legacy `/calendar` redirect | Generic calendar/export benefit, subscription distinction | Private/noindex. Image/PDF/text exports are files with their own layout, not automatically OG pages |
| Personal calendar feed | Supabase `/functions/v1/calendar-feed/:token.ics`, corresponding `webcal://` | None from private feed contents | Bearer capability: no public preview rendering, screenshot jobs, sitemap entry or token-bearing analytics/logs. Human-facing guidance uses site pages |
| Reminders/settings | `/settings/alerts` | Generic reminder setup | Private/noindex; no email, push endpoint, consent state or event preferences |
| Discord overview/install | `/discord` → Discord-provided app installation URL | Brand, sports search/local time, optional existing Fan link, accurate current capabilities | Install page public/indexable; Discord-owned OAuth preview comes from app metadata. No implication of current DM/server-feed/trophy support |
| Discord account pairing | `/account#discord=<one-time code>` | Generic account connection action only | Private/noindex. Never include identity, email, code or Fan status in OG/image. Fragment never reaches server, so metadata cannot distinguish it from ordinary `/account`; dedicated generic connection route would need routing work if wanted |
| Account, billing return, admin | `/account`, `/pricing?checkout=…`, `/admin` | Generic account/plan context only | No personal billing state, customer ID, receipt, test identity or session data. Stripe checkout/portal are external provider-controlled pages |
| Plans | `/pricing`, legacy `/store` redirect | Free vs Fan, actual current price/currency wording | Do not show stale discounts or unsupported server subscriptions. Query strings do not create a new branded product |
| Guides and editorial | `/about`, `/how-it-works`, `/faq`, `/blog`, `/blog/:slug` | Page/article title, genuine summary, approved artwork; author/date if public | Draft/private articles excluded; reusable editorial cover |
| Legal | `/privacy`, `/terms` | Plain document name + brand | Quiet informational card, no sports-event promises |
| External viewing/source links | Broadcaster/league/official source destinations | External destination identity, verified region caveat in surrounding Silbo UI | These previews are controlled by their owners; do not imply confirmed rights, free streams or affiliate relationship |

## Planned community links (not implemented; exact URLs not committed)

| Intent | Preview content | Privacy / correctness requirement |
|---|---|---|
| Captain/team registration invitation | Competition, registration deadline, eligible format, action to register | Expiring/revocable invitation. No private roster/member names or registration code in artwork |
| Approved team page/roster | Team and competition, next fixture, approved team image | Publish only approved/public fields, especially for youth leagues |
| Standings/table | Competition/season, approved positions/points, “as of” timestamp | Approved results and declared tiebreak rules; mark provisional/disputed status |
| Knockout bracket/playoffs | Competition/round and known qualified sides | TBD seeds remain TBD. No predicted winners presented as fact |
| Result submission/approval | Generic “Submit/approve a result” action | Authenticated capability; no private results or edit permissions exposed through OG |
| Public verified result | Actual sides, approved score/result, event date | Corrections invalidate old preview; never infer results from provider status alone |
| Trophy/season award | Verified champion/award, competition/season, approved trophy art | No trophy awarded until approved results/rules justify it; image is a digital recognition, not a physical prize promise |
| Server owner dashboard | Generic “Manage Silbo for your server” | Authenticated, fresh Discord management permission plus Silbo ownership; no guild/channel IDs, private league content or billing data in previews |

## Design deliverables and implementation contract

- Suggested reusable families: brand/discovery, entity/collection, head-to-head event, single-event/programme, event change/result, community invitation/standings/trophy, generic private action.
- Supply deterministic SVG/Sharp-ready layouts with structured slots and approved asset manifest. No runtime AI calls, paid renderer or invented imagery. Retain logo and established cream/green with sport accents.
- Standard OG master 1200×630 with generous safe margins and readable short text at narrow mobile sizes. Test X, Discord and single-image Bluesky link displays. No guarantee one platform's multi-image grid preserves landscape text; daily Bluesky posts already use one portrait to avoid that crop.
- Slot schema: variant, public title, sport, competition/season, sides, approved marks/credits, status, startsAt+explicit IANA zone or dateOnly/dateRange, verified venue, updatedAt, canonical URL, public-sharing permission. Missing data has intentional fallbacks. URLs/capabilities are not rendered into private-action graphics.
- Dates on public scraper cards must name the zone (UTC is acceptable); client-side Discord timestamps can then display viewer-local time. Never label a public static image as the reader's local time. Date-only sources stay Time TBD.
- Preview copy/image must match the same current record and status. Use versioned/content-hashed image URLs on real fixture updates, cache boundedly, and reject private/unpublished records before rendering. Account cookies/service-role reads must never personalize an anonymous scraper response. Platforms may retain old cached previews despite our changes.
- Need long-name/diacritic, zero/missing mark, unknown opponent/time, cancellation, 1/2/many fixtures and mobile crop proofs. Generic fallback remains available on source/render failure.
- No production capability URLs, account identifiers, private schedules or real user data in design examples. Use labelled synthetic fixtures for proofs; never publish proofs as actual schedules.

## Server dashboard reference

Owner supplied https://rythm.fm/settings . Read-only review saw Overview/Profile/Service Status, grouped settings with free/premium distinctions, Billing navigation, and Advanced export/reset controls. No Rythm settings were changed. For Silbo, reuse the understandable grouping, not music controls or developer/debug clutter.

Current usable controls: linked Discord identity, existing Fan status, disconnect, installation instructions, and Discord's own Server Settings → Integrations command permissions. Next server dashboard should show verified manageable servers, installation/permission health, selected channel, sport/team/league filters, schedule timezone, quiet hours, reminder lead time, preview/test delivery, pause/resume, quotas, recent successes/failures, and separate server-plan billing only when that offering exists. League organizer controls need their own ownership checks. A linked individual Fan must not automatically gain server management privileges. Do not ship inert controls advertising undelivered feeds.

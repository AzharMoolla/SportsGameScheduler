# Atlas viewing availability evidence contract

V01–V04 research contract, 17 December 2026. This inventories existing code and defines staged evidence. It creates no provider subscription, rights deal, broadcast claim or production write.

## Current market inventory

Run `node scripts/atlas/viewing-inventory.mjs` to reproduce [atlas-market-inventory.json](data/atlas-market-inventory.json) from `src/lib/watchProviders.ts` and `src/data/watchLinks.ts`. The parser checks every declared provider/rule line is consumed, instead of silently ignoring a changed source format.

The static catalogue contains **111 provider destinations, 148 catalogue rules and 35 explicit country codes**:

AE, AR, AT, AU, BE, BR, CA, CH, DE, DK, EG, ES, FI, FR, GB, GH, IE, IN, IT, JP, KE, LU, MA, MX, NG, NL, NO, NZ, PL, PT, QA, SA, SE, US, ZA.

These are markets represented in current routing code, not a promise of complete coverage or an approved business rollout. Seventeen providers and 18 rules have empty country lists; the current matcher treats those as globally applicable. A globally useful directory is not proof its live video works everywhere. No postcode/subnational rights representation is present in these static arrays.

Missing user market currently defaults to US. The research contract instead records an unknown market until the user supplies one, or clearly labels a default as a suggestion. Actual preference/UI changes belong to Design/implementation review.

The existing `docs/where-to-watch-rights-truth.md` is dated 10 July 2026. It is a historical evidence lead; its affiliate/ticketing sections conflict with the owner's current no-affiliate/no-ticket-commission direction and must not be used as activation authority. This review does not endorse every historical seed.

## Three separate facts

1. **Rights allocation:** an entity holds broadcast/distribution rights for a named competition/edition, territory and term. It may license a different consumer platform.
2. **Consumer availability:** a specific event/feed is on a platform in that territory, at that time, with access restrictions. National rights do not prove every session is live.
3. **Destination:** a safe official broadcaster, directory or help URL. Reachability only establishes a destination, not either of the preceding facts.

Store rights holder, broadcaster and platform separately when they differ. Distinguish official free stream, paid subscription, pay-per-view, radio/audio, live, delayed replay, condensed replay and highlights. A free trial does not make an event permanently free.

## Staged evidence record

Each research observation requires these fields; optional values remain explicit null/unknown:

| Field | Required interpretation |
| --- | --- |
| observation_id / source_id | Stable local observation and original research source reference; do not replace event identity |
| subject | Reviewed sport/competition/edition/event ID or unresolved candidate reference; scope enum event / edition / season / competition / directory |
| provider identities | Rights holder, broadcaster, platform and consumer destination, with original published names |
| territory | ISO country, optional region/postcode rule, included/excluded territories; geographic matching confidence |
| content | Live/replay/highlights/audio, language/feed, session coverage, accessibility options only when sourced |
| access | Free/subscription/PPV/unknown, login required/optional/unknown, package caveat and blackout state |
| validity | Rights term starts/ends, event applicability, replay availability/expiry, official announced effective dates |
| evidence | Official URL, exact page/section or PDF page, checked-at, published/updated-at when known, short fact statement |
| state | unresearched / candidate / verified / unknown / expired / withdrawn / disputed; reviewer and reason |
| review | Next check, trigger, source volatility, last successful observation, unresolved conditions |

Use separate observations for territories, feeds or windows that differ. A verified observation means the source supports its stated scope; it never guarantees the viewer's individual subscription. Do not collect account credentials, private exact location or stream tokens for research.

## Mapping to current fields

Repository schema already has `watch_links` fields for rule key, provider key, event/league scope, country/sport arrays, link kind, URL, source confidence, priority, start/end bounds, notes and active status. `watch_providers` supplies named destinations, regions, sports and active status. `broadcasts` can associate event, country, channel, URL and tv/stream/radio kind. Historical schema evidence: `20261007032135_restore_silbo_schema_with_restricted_access.sql`, plus `20260619194607_watch_providers_links.sql`; recheck hosted schema before any implementation.

The frontend rejects inactive providers and date-bounded rows outside their window, prefers exact event over league rows, and distinguishes event/league/directory scopes. It does not expose the full contract above: territorial blackouts, subscription package, source review date, legal term versus playback window, language and explicit unknown status need further data/implementation review. Catalogue regex matches currently supply league scope without fresh event evidence. Never backfill those missing facts from a generic sport provider.

## Official worked checks

The official [NBA League Pass Blackout Guide](https://support.watch.nba.com/hc/en-us/articles/115002481154-League-Pass-Blackout-Guide), updated 9 December 2026 and checked 17 December, distinguishes US local/national restrictions from Canadian national restrictions and gives different replay delays. It points Canadian viewers to the [official Canadian broadcast schedule](https://www.nba.com/schedule?cal=0&region=2). This verifies a territory-specific guide route; the retrieved schedule did not expose individual game broadcaster rows, so no game-specific live availability was promoted. Package and device location remain relevant.

The official [Tokyo 2025 event watch guide](https://www.worldathletics.org/competitions/world-athletics-championships/world-athletics-championships-tokyo-2025-7190593/where-to-watch) is tied to that historical edition. Search retrieval showed country selection, geo restrictions and live-versus-highlights caveats; direct retrieval now redirected to a sparse event shell. Store it as a historic/source-format review case, not current live access or an extracted country-rights table. Replays require new evidence.

## Refresh and unknown semantics

| Condition | Action |
| --- | --- |
| Competition rights published for a season | Review official source once; store term and scope; check for superseding notices monthly in season |
| Event watch guide pending | Check weekly, then once within 48 hours of a real event under source limits |
| Event within 48 hours | Recheck confirmed guide and exact destination if budget/terms allow; keep scope and blackout caveats |
| Source explicitly revised / major rights news | Queue prompt source review; preserve prior observation with supersession link |
| End of event | Stop live claims; replay/highlights are separate observations with their own windows |
| Term or replay expiry | Mark expired automatically; a successful HTTP 200 must not renew rights |
| Fetch failed / sparse page / blocked access | Record failed check and stale evidence; do not infer no broadcast or update verification timestamp |
| No market evidence | Return availability unknown and optionally a clearly labelled official directory |
| Country match but subnational restriction unresolved | State that local restrictions need checking; do not claim local live availability |

A blackout is a sourced denial for a scope/window, not a broken link. Unknown is neither free nor unavailable. Empty arrays should be interpreted carefully during ingestion: use explicit global permission evidence for a universal claim, otherwise keep the directory's unknown territorial coverage.

## Acceptance and next gaps

V01 is complete as a reproducible inventory of markets represented by static code, with hosted database coverage excluded. V02 is accepted as a provider/access definition contract. V03/V04 have field/semantics definitions but remain in progress for real market-by-market evidence and integration; they are not completed global data objectives. The first six scoped observations are in atlas-viewing-research-01.md. Next work: inspect hosted watch evidence, create one fully supported event/market observation, test expiry and blackout precedence, and supply the resulting content contract to Design chat.

# Independent viewing and parser QA 01

Reviewed 17 December 2026 by the research agent separately from the author of the viewing/parser artifacts. Scope: `docs/atlas-viewing-research-01.md/json`, `docs/atlas-openfootball-fixture-01.md`, fixture JSON, parser and eight tests. No lead files, production data, UI or ledgers changed. Ten source operations: seven official viewing-page opens, two pinned GitHub policy/readme opens and one pinned raw-fixture GET. No media playback, accounts, geolocation changes or access bypass.

## Viewing findings

| Observation | Rendered primary evidence | QA outcome |
|---|---|---|
| IKF 2027 | [Edition page](https://korfball.sport/events/ikf-world-korfball-championship-2027), dates and “Where to follow” | Supports explicit worldwide live announcement and named platforms. Neither tested playback nor free access, every-session coverage or immutable rights. Existing held playback/cost fields are correct. |
| Fistball platform | [IFA Fistball.TV](https://ifa.fistball.sport/fistball-tv/) | Supports usual service unavailable and replacement being prepared; no named replacement. Does not establish that all fistball streams are unavailable. |
| World ringette 2027 | [Official watch page](https://worldringette.com/wrc/watch-live/) | Explicitly says broadcast details forthcoming. Worldwide cheering language is not territory clearance. Unknown provider/markets remain correct. |
| Canadian ringette | [Schedule/results page](https://www.crc-ccr.ca/schedules-results) | Body explicitly concerns 2025 while navigation/footer refer to 2027. Historical exclusion correct; no prior broadcaster inheritance or verified replay claim. |
| London sumo | [Edition watch guide](https://www.watchgrandsumo.com/where-to-watch) | Royal Albert Hall and October 2025 scope confirmed. Exclusion from 2027 Japanese basho recommendations correct. |
| U20 broomball | [Requested watch path](https://leagues.teamlinkt.com/2027u20nationalbroomballchampionships/WatchItLive) | Redirect to event home reproduced. Rendered menus do not establish a stream destination, current provider or territory. Hold remains correct; search snippets not promoted. |

The supporting [Ringette Canada event URL](https://www.ringette.ca/events/world-ringette-championships/) was inaccessible in this independent pass. Its date-range assertion was **not independently reconfirmed** here. This does not erase the lead's earlier observation or establish that its original check failed. The official watch page independently supports Dieppe and the 2027 edition, but not exact dates in its rendered text. Retain that distinction in acceptance evidence.

No erroneous cross-edition promotion or working-stream claim found. All six `playbackVerified` flags remain false; global publication/import eligibility is false. The machine receipt's eleven HTTPS URL values parse without credentials or malformed protocol. The requested/resolved broomball URLs agree with observed redirect behavior. This is a URL syntax/evidence check, not a security certification or a downstream destination audit.

The receipt states `observedAt=2026-12-17T08:00:00Z`, with publication dates null. Source publication dates cannot be derived from access or footer dates. This QA confirms source state during this pass, not the original exact second. Suggested future improvement: per-source retrieval timestamp and response/resolved-URL receipt rather than a single batch time. No contradiction requiring a timestamp correction was established.

## Pinned community football provenance

Reviewed commit `e6744429ee395bc86f247348c6184bb08d4eb361`. The pinned [README](https://github.com/openfootball/football.json/blob/e6744429ee395bc86f247348c6184bb08d4eb361/README.md) describes generated JSON from upstream Football.TXT and notes that daily regeneration does not imply daily upstream updates. Its public-domain data/schema/scripts statement and pinned [CC0 license](https://github.com/openfootball/football.json/blob/e6744429ee395bc86f247348c6184bb08d4eb361/LICENSE.md) support the recorded permission basis. They do not establish official-league accuracy, team mark rights or freshness of every fixture.

One GET of the fixture's exact pinned source URL returned HTTP 200. SHA256 of full UTF-8 decoded response matched:

```text
bb91f0ab3e8359df163bb9ec98549bfed85e200dd4c32f3bd606b5890d932dd2
```

Filtering source matches with date after `2026-12-17` and retaining the first four in source order reproduced the four saved row objects exactly. The reduced fixture is not expected to share the full-source hash. No contrary timezone guarantee was found in the inspected pinned README or row schema; preserving source clocks without manufacturing UTC is appropriate. Source IDs remain null and authored annotations are explicitly local, so no official UID or canonical identity is falsely claimed. Source-specific semantic accuracy and upstream provenance remain separate future checks.

`node --test scripts/atlas/openfootball-parser.node-test.mjs` passed 8/8 tests. Real rows remain unresolved in status, identities and timezone, with `importEligible=false`. Passing this parser's syntax checks is not contract validation or promotion approval.

## Reproduced parser defect: malformed raw evidence lost

Low impact within this offline held pilot; fix before relying on its review trail. The README says invalid rows retain evidence, but normalization replaces non-object row values with `{}` and then records that normalized object as `sourceRow`. Inputs `null`, `"malformed row"` and `17` all become identical empty source records. Their original input type/value is lost. They correctly remain invalid and ineligible; no promotion bypass was found.

Reproduction from repo root:

```javascript
import fs from 'node:fs';
import {parseOpenfootballFixture} from './scripts/atlas/openfootball-parser.mjs';
const input = JSON.parse(fs.readFileSync('docs/data/atlas-openfootball-fixture-01.json', 'utf8'));
input.samples = [{authoredKey: 'atlas-openfootball-review-001', row: 'malformed row'}];
const result = parseOpenfootballFixture(input).records[0];
console.log(result.sourceRow, result.valid, result.issues);
// {} false ['invalid_date', 'missing_or_unresolved_participants']
```

Suggested correction to lead only: preserve the original raw row separately, validate against a normalized working object, and emit an explicit malformed-row issue. Add one meaningful regression check distinguishing malformed input from an actual empty object. No source data or parser edits made by this reviewer.

Additional nonblocking boundary: parser provenance validation checks repository/license labels and a 40-hex revision shape, not a cryptographic binding between arbitrary envelopes, source URL and content. This is acceptable only under the documented trusted local-envelope scope. The actual saved fixture was independently replayed and hash-verified here; do not extend this to untrusted remote inputs without explicit provenance validation.

Acceptance: viewing classification QA passes for six rendered primary outcomes, with the supporting ringette exact-date check unavailable. Pinned fixture/licensing/unknown-field handling passes; one concrete malformed-evidence preservation defect reported to lead. No streams played, new watch destinations activated or data published.

Lead follow-up: the malformed-evidence defect is corrected. The parser now retains the raw value and fingerprints it before using a normalized object for field validation. A ninth regression test covers null, string, numeric and array inputs and proves distinct fingerprints without promotion. The earlier reproduction above documents the reviewed defect, not current behavior.

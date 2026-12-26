# Audience competition identity and scoring trial preparation

17 December 2026. Offline join proposal using the lead's read-only public candidate snapshot, `docs/data/atlas-audience-league-candidates.json` (observed 07:32:28 UTC). Companion `atlas-audience-identity-join.json` preserves its SHA256, exact matching predicates and **13 candidate catalog rows for eight matched logical competitions**, plus one unresolved ICC tournament. No database query or mutation was performed by this batch.

## Proposed logical entities

| Research entity | Canonical sport family | Exact catalog evidence | Provider aliases in snapshot |
| --- | --- | --- | --- |
| English Premier League | soccer | English Premier League, England | thesportsdb:4328 |
| Formula 1 | motorsport | Formula 1 | thesportsdb:4370, apisports_formula1:f1 |
| NFL | american_football | NFL | thesportsdb:4391, apisports:nfl:1 |
| NBA | basketball | NBA | thesportsdb:4387, apisports:basketball:12 |
| ICC Men's Cricket World Cup | cricket | Unresolved in supplied candidate query | None proposed |
| CFL | american_football | CFL, Canada | thesportsdb:4405 |
| NHL | hockey | NHL | thesportsdb:4380, apisports:hockey:57 |
| MLB | baseball | MLB | thesportsdb:4424, apisports:baseball:1 |
| MLS | soccer | American Major League Soccer | thesportsdb:4346 |

The JSON retains exact UUIDs from the snapshot; none was invented or chosen as a hosted authoritative competition. It also annotates the existing app helper's five reviewed alias pairs from `supabase/functions/_shared/league-identity.ts`: NFL, MLB, NBA, NHL and F1 provider pairs reduce to one client canonical candidate each. Single exact-label candidates retain their own client ID. The distinct `canonicalCompetitionUuid` remains null because no hosted canonical acceptance is inferred from that code helper. Multiple provider rows must not create several audience observations or multiply a fanbase.

The lead's read-only hosted inspection found `private.canonical_league_id(uuid)` absent, with zero related canonical triggers. Migration `20261212210001_canonical_league_identity.sql` is prepared in the repository; its hosted application is not verified. Both provider rows may still be public and carry public events. This distinction matters: app-side alias presentation is not proof of database normalization. No follow, saved event or provider row was changed by this batch.

The lead's exact-start and ordered-normalized-participant probe across the five reviewed alias pairs returned zero next-30-day duplicate candidate groups. That narrow negative result does not establish universal uniqueness, handle every reschedule or justify collapsing unrelated same-name competitions.

Reproduce by reading the snapshot JSON and filtering `rows` with the stored `sportEquals` plus `nameEqualsAny` predicate. Compare the snapshot hash first. There are 35 input rows, nine research identities, 13 matched rows, and no matched UUID assigned to two research identities. The unresolved ICC entry means “not returned by this name-candidate query,” not proof that the complete database lacks a suitable competition.

Historical migrations corroborate the target namespaces: `20260614120000_provider_targets_taxonomy.sql` names the SportsDB targets; `20260620014356_secondary_sports_and_baseball_targets.sql` identifies MLB and distinguishes its Spring Training target. Older `catalog:f1/nba/nhl/cfl` seeds in `20260612035952_reconcile_calendar_change_log_certainty_taxonomy.sql` are not current snapshot evidence and are not silently added to the join.

English Premier League excludes Scottish, basketball and rugby Premier League names. NBA excludes NBA Cup, G League, WNBA and “NBA W.” Formula E is not F1. The ICC seed concerns the men's ODI World Cup; IPL, T20 World Cup and other sports' World Cups are distinct editions/properties. Keep tournament/series/league kind and audience measurement period independent of current fixture season.

## Inputs available for a scoring dry run

Current code is `scripts/media-bot/detector.mjs::scoreNewsworthiness` and `roundups.mjs::selectRoundupEvents`. The selector uses deterministic editorial heuristics: base 35, known competition tiers, title/stage patterns, optional globalImportance, announcement/change type and a bounded 0–100 result. Those numbers are **newsworthiness settings**, not research audience estimates. The daily roundup allows seven items and at most two per sport, removes placeholder participants and motorsport practice, excludes daily date-only fixtures, and orders the chosen fixtures by start time. Existing fetch logic supplies the time window and freshness conditions.

| Input | State for offline trial |
| --- | --- |
| Fixture ID, sport, league UUID/name, scheduled start, precision and status | Available through existing fetch/normalization path |
| Competition candidate aliases | Eight reviewed-label proposals above; final semantic/canonical approval pending |
| Audience figures | Dated research cohorts, with market/study/denominator definitions |
| Worldwide unique fan count | Missing; never synthesize from mixed providers |
| Current event audience | Missing; historical sport/league audience is not a forecast for this fixture |
| Current momentum | Missing approved comparable source |
| Actual stage importance | Current title-pattern proxy available; authoritative round/stage data needs evidence |
| Production audience-data reuse permission | Not cleared universally; provider restrictions remain |
| User's local market | Explicit trial parameter needed; Canada is not a global default |

## Deterministic comparison procedure

1. Save a dated, public-only fixture input and the exact current selector output, code revision and config. Preserve the original daily ledger; no publishing during the trial.
2. Add a separate evidence sidecar to each eligible fixture: research logical competition, approved provider alias candidate, target market, cohort ID, observation date, metric/denominator, and whether reuse/identity gates pass.
3. If identity, rights, population or freshness is unresolved, output `audienceRank: null` with a reason. Keep the original newsworthiness value unchanged. A sport-interest figure must not be copied into league or event audience fields.
4. Rank only within a valid same-study/metric/market cohort. Preserve ties; never compare Australian recalled television reach with Canadian league fandom or US per-telecast averages.
5. Produce a report showing baseline selected events, evidenced cohort rank where available, important omissions, duplicate competition aliases, sport/market balance and reasons. Do not form one synthetic weighted total from unavailable inputs.
6. Review seven consecutive dated reports before any selector change. Compare major-event recall, repetition, stale/unknown-time rejection, evidence coverage and lesser-covered-sport opportunity. Record deliberate editorial diversity adjustments separately from measured audience.

The earlier proposed 20/30/30/20 blend remains an unvalidated design idea. This trial deliberately does not depend on that blend. Once sufficient comparable observations and event metadata exist, propose weights with a held-out comparison and explain the changed selections before enabling them.

No live selection, captions, rendering, provider calls, idempotency keys or delivery state changed in this batch. P11 now has a reproducible research identity layer; canonical database joins, licensing and event-level scoring remain open.

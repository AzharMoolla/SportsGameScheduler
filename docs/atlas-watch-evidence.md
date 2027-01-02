# Watch evidence resolver — staging prototype

17 December 2026. `scripts/atlas/watch-evidence.mjs` is a pure function over reviewed observations. It does not connect to the database, fetch sources, test a stream, detect a user's location, provide an endpoint or change production rows.

## Request and scope

Call `resolveWatchEvidence(rows,query,{now,sourceObservedAt,maxObservationAgeHours})`. Maximum input is 1,000 rows. The caller supplies an explicit ISO market and content kind live/replay/highlights/audio. Optional subnational context is a coarse reviewed region code, not GPS/address. A date-only validity window requires an explicit `asOfLocalDate`; the resolver never invents local midnight UTC from a country.

Subject matching requires exact source research reference or canonical ID at event, edition, season or competition level. A matching parent reference must be explicitly supplied by the caller; names and sport keys do not infer lineage. Official directory rows match only an explicit directory reference, and can never produce verified playback.

Inputs are trusted research objects inside the staging boundary. Free-form user submissions must be reviewed before being assigned sourceType, playbackVerified or territorial permission fields. The function validates structure and freshness but cannot prove the truth of those flags.

## States and evidence gates

The public result has aggregate state, scoped `destinations`, observations and `productionImportEligible:false`. Rendering/integration should use destinations for current recommendations; observation states retain diagnostic evidence and may be overridden by a blackout.

- **unknown:** source stale/invalid/failed, territory unproved, unverified local restriction, wrong content kind or insufficient playback evidence.
- **held:** unsafe source URL, unreviewed authority, invalid window or missing blackout platform scope.
- **directory:** official destination/reference only; no event rights or playback claim.
- **announcement / announcement_future:** official source announces coverage; playback, price and/or detailed regional access remain untested.
- **expired:** historical edition, rights end or date-only validity ended; a replay requires a separate observation.
- **unavailable:** explicit territory/subnational exclusion or reviewed blackout for the matching subject/content/platform. It is not a global “no way to watch” claim.
- **verified_destination:** recent reviewed source and independently supplied recent playback observation for this exact content kind, with explicit country/subnational scope, clear blackout state and safe named platform.

Even verified_destination is not an entitlement guarantee. It records the reviewer-provided evidence and preserves unknown subscription/login information. It does not run playback.

Source observations require strict ISO timestamps with offset, default maximum age 48 hours and up to five minutes of future clock skew. A fresh HTTP check cannot update them here; source-check failure or stale timestamps return unknown. Playback observations have a separate strict timestamp with maximum age 24 hours and must identify the requested content kind. A boolean `playbackVerified:true` alone is insufficient.

Empty territory lists never mean global rights. The one explicit worldwide-announcement state can support an announcement outside enumerated markets, but never bypasses unresolved local restrictions for verified playback. Explicit country/region exclusions take precedence. Regional inclusion lists need matching caller region context.

Timestamp legal windows use inclusive start and exclusive end. Calendar-date windows use inclusive local start/end strings; without the caller's matching local calendar context they remain unknown. Future edition dates remain announcements; a live edition past its end cannot become a replay claim.

Live blackouts override broader availability for the **same named platform** in the query scope. They do not block a different broadcaster: for example, a League Pass restriction must not suppress separately verified national TV coverage. Unknown platform scope is held instead of globally suppressing all destinations. Platform-name identity remains a research canonicalization requirement before integration.

## Safe output

Only HTTP(S) URLs without embedded credentials or sensitive query keys are accepted. Source/platform URLs with token, secret, auth, key, signature, credential, JWT, code or expiry parameters are excluded. The result whitelists observation ID, state/reason, source URL, named platform links and reviewed access fields. Private rows lose their observation ID; arbitrary account, address, precise user-location and token fields are never copied.

This filter is a conservative URL safeguard, not a guarantee that an upstream public-looking path contains no secret. Reviewer-approved public canonical URLs remain required.

## Existing six observations

Tests load the actual `docs/atlas-viewing-research-01.json` with its recorded source-observation timestamp. They produce:

| Research observation | Result in this pass |
| --- | --- |
| Korfball World Championship 2027 | Future official announcement; no verified destination |
| IFA Fistball.TV | Directory/transition reference; territory unknown |
| World Ringette 2027 | Unknown; details forthcoming |
| Canadian Ringette 2025 | Expired historical edition |
| London sumo 2025 | Expired historical edition |
| U20 broomball 2027 | Held for unverified authority/redirect evidence |

All six retain empty current verified-destination lists and productionImportEligible=false. No historical row is transferred to a future edition.

The [January Spain Liga Femenina Endesa case](atlas-lf-endesa-round16-2027-bundle.json) adds eight exact Movistar programme listings. The strict offline resolver keeps them as Spanish announcements and returns unknown territory for a German home-market comparison. The provider’s travel rule concerns users subscribed in Spain. It does not establish a German domestic package. The test also verifies the same dated live listings leave replay coverage open. [Movistar service and travel FAQ](https://www.movistarplus.es/preguntas-frecuentes)

## Validation and acceptance

Run `node --test scripts/atlas/watch-evidence.node-test.mjs`. Five tests verify positive synthetic evidence; exact subject/market and inclusive local-date windows; blacklist/expiry precedence; another broadcaster surviving a platform-specific blackout; stale/malformed source observations; replay/subnational uncertainty; unsafe URLs/private output; and all six actual research outcomes.

This implements a testable portion of V03/V04/V07 semantics. V07's recurring source checks, actual playback tests, hosted expiry maintenance and user-facing display remain unimplemented. V03 market/subject evidence is a data contract; global rights coverage is not complete.

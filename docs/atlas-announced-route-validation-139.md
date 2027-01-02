# Independent announced-route validation139

**PASS for bounded offline reproduction and controls; HOLD external rights and implementation acceptance.** Zero earned points; every activation gate remains false. [Full inputs, expected/actual outputs, controls, hashes and focused-test transcript](atlas-announced-route-validation-139.json).

Frozen at 2026-12-20T11:50:09.327Z, before the140 writer was assigned. Resolver SHA256 `531f855cfe516c2c74c85617e4b9e9f5f6bf8f18c895899baa354432a2576923`; test SHA256 `d96535bbb37151271eb4527744c34326851052b0b289ccf3cbcb2fab300c29ef`. All15 frozen files were unchanged through the exact replay and test run. Producer139 JSON/MD hashes are pinned; no139 producer or implementation edits were made. Later concurrent140 working bytes do not alter this historical acceptance.

All **24/24 exact full-object replays** and their JSON.stringify input hashes match; **26/26 focused node tests** pass. **23 additional independent controls** pass against that same pinned resolver: a future route positive, row/service country inclusions and explicit exclusions, missing GB-ENG and wrong service region, row/service privacy, stale observations and unofficial sources, missing package identity, destination/subject/content mismatch, renamed exact blackout in both orders, and distinct provider/service/package/destination survival. These use a future route positive so withholding assertions discriminate rather than passing simply because current-day routes are always empty.

Confirmed functional route-information loss: a fresh current-date official announcement with a reviewed country/service/package/legal/GB-ENG scope retains sourceUrl but loses its announced route when scoped services are overwritten by playback-verified links. The otherwise comparable future announcement and directory preserve one route. Existing105 effective exact-offer filtering removes early routes using internal offer identity; a renamed blocked offer disappears while a separately scoped package at the same URL survives. Source provenance remains intact for public observations, including blocked routes; private rows are deliberately redacted.

The viewing/94 contracts separate destination, rights and consumer availability. They do **not explicitly require current-day announcement retention or specify its field**. This confirms route-information loss, not a fabricated current-day contract violation, invalid105 acceptance or consumer entitlement. After the freeze, lead selected the narrow140 contract extension using existing observation.platforms for reviewed official announcements without playback. That decision is recorded as relayed scope;140 implementation requires separate QA. Ordinary unknown rows stay withheld, future/directory behavior and effective blackout filtering stay, and verified destinations retain their playback gate.

Every one of24 destinations arrays is empty. Across29 observations,28 explicitly have playbackVerified false; the private held observation intentionally omits it. None are true, and no announcement promotes accessCost/loginRequired. Current restrictions-unknown and expired-edition routes remain explicitly separate historical policy questions. An initial checker assertion requiring a literal false on the redacted row stopped before writes; its correction and final successful evidence are disclosed in JSON.

| Exact synthetic case | Aggregate | Observation state:route count |
| --- | --- | --- |
| current-announcement-no-playback | announcement | announcement:0 |
| future-announcement-no-playback | announcement | announcement_future:1 |
| directory-no-playback | directory | directory:1 |
| current-announcement-stale-playback | announcement | announcement:0 |
| current-announcement-unknown-service | unknown | unknown:0 |
| current-announcement-private-row | unknown | held:0 |
| current-announcement-private-service | unknown | unknown:0 |
| current-announcement-stale-row | unknown | unknown:0 |
| current-announcement-stale-service | unknown | unknown:0 |
| current-announcement-foreign-service | unknown | unknown:0 |
| current-announcement-missing-GB-ENG | unknown | unknown:0 |
| current-announcement-unverified-authority | unknown | held:0 |
| current-announcement-unknown-row-territory | unknown | unknown:0 |
| ordinary-unknown-no-playback | unknown | unknown:0 |
| future-announcement-unknown-service | announcement | announcement_future:0 |
| future-announcement-foreign-service | announcement | announcement_future:0 |
| future-announcement-missing-GB-ENG | unknown | unknown:0 |
| current-announcement-exact-offer-blackout | announcement | announcement:0; unavailable:0 |
| current-announcement-exact-offer-blackout-reversed | announcement | unavailable:0; announcement:0 |
| future-announcement-effective-exact-offer-blackout | announcement | announcement_future:0; unavailable:0 |
| future-announcement-blackout-alternate-survives | announcement | announcement_future:1; unavailable:0 |
| directory-effective-exact-offer-blackout | directory | directory:0; unavailable:0 |
| current-announcement-restrictions-unknown | announcement | announcement:1 |
| current-announcement-expired-edition | unknown | expired:1 |

Reproduce with the stdin script recorded in JSON and `node --test scripts/atlas/watch-evidence.node-test.mjs` only against the pinned pre140 code/test bytes. A changed140 working file is a different revision; do not restore it or report that mismatch as139 failure. Deadline20December15:07:59UTC remains unchanged.

Only this validation pair was written. Zero network, private archive, Git/index, UI, DB, implementation, producer, jobs, media or spending actions; zero imports, canonical IDs, country completions or earned credit. No real viewing rights/login/playback or production integration was verified.

# Official announced-route semantics audit139

Bounded offline audit, size2, zero earned points. No implementation or activation. [Exact synthetic inputs/outputs and byte hashes](atlas-announced-route-audit-139.json). Independent QA pending.

A current-date official announcement with reviewed country, GB-ENG, exact service/package, legal term and clear restrictions loses its announced route when recent playback is absent. Its observation remains announcement / playback_not_recently_verified_for_content with platforms empty. The otherwise identical future announcement retains one scoped platform, as does a directory. In all24 cases destinations remain empty and no observation claims playbackVerified true. Safe source provenance remains available except intentionally private rows, which are redacted before provenance.

The loss occurs after services are screened: result.platforms = links(services) is overwritten with links(verified), followed by the no-playback announcement return. Future/directory return before that overwrite. Current code comments and tests deliberately expose scoped non-playback routes on earlier paths;105 also removes their exact-offer blackouts. This is reproducible functional route-information loss relative to those paths. The94/viewing contracts separate an official destination from availability, but do not expressly mandate current-day announcement platform preservation. Thus the exact data output shape needs a contract decision; this audit does not invent a current-day must-retain clause or label all105 acceptance invalid.

The smaller compatible fix is to retain service-scoped observation.platforms when state is official announcement and no recent playback verifies, while leaving ordinary unknown rows empty. A clearer explicit shape is observation.announcement.platforms, which must be agreed with consumers. Either choice changes only staged data semantics: keep destinations/playback gates, source URL, freshness, privacy, exact subject/content, service/package/country and GB-ENG gates. Apply105 effective exact-offer blackout filtering to every route array using the same internal offer identity. A renamed exact blocked offer must vanish, while a separately scoped package/destination survives. Never preserve raw input platforms or promote announcement access/login claims as verified entitlement. No implementation was made.

The exact-offer blackout controls preserve the source while removing the future route; a distinct alternate package/destination survives. Private, stale, unknown, foreign-service and missing-GB-ENG cases gain no route. Current-day restrictions-unknown still retains a scoped link on the existing early announcement path, further demonstrating that platform presence is not a uniform playback assertion; changing that separate policy is outside this proposal. Expired-edition route policy is likewise left for explicit review.

| Synthetic case | Aggregate state | Observation state:route count |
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

Passed26/26 existing focused node tests and24 synthetic exact cases with seven explicit comparison assertions. Existing tests reproduce authored behavior, not real external rights. JSON records full inputs/outputs, input SHA256 under JSON.stringify and exact file-byte hashes for code/test/94/105/QA105/120/current run. All example.org source and service evidence is synthetic, with no actual provider/private data. Prior sources were not reopened. Zero network, UI, DB, Git/index, implementation, media, jobs or spending actions; only this139 pair was written. All production/import/publication/promotion/social gates remain false. No imports, country-baseline completions, canonical IDs or programme credit.

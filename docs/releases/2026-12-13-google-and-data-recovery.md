# Google activation and reviewed data recovery

13 December 2026. These database and provider settings are live; the application Worker remains the previously accepted effects release.

## Google and billing

Created the production Google Web client, saved it in the correct Supabase project and published the consent audience with basic identity scopes only. The normal sign-in flow reaches personal Google passkey verification. Owner authentication and callback/account-linking acceptance remain pending. See [configuration](../SOCIAL_SIGN_IN_SETUP.md). Apple remains disabled.

All three real live-payment webhook receipts now have genuine completion timestamps: checkout.session.completed, invoice.paid and customer.subscription.created. The normal Stripe retry resolved the previously pending subscription receipt; no timestamps were manufactured. Existing paid owner access and auto-renew remain unchanged. Public checkout remains gated on unresolved service health.

## Push acceptance

A fresh normal reminder reached the registered Vivaldi production push subscription. The Alerts page's active-service-worker-notification diagnostic showed the actual match reminder. Opening its event link displayed the matching fixture and correct 11:15 AM Toronto start time. This proves server delivery, browser notification receipt and the match URL; visible Windows toast/Notification Centre interaction is still unconfirmed. The temporary push-only follow and preferences were removed; the real event, device registration and delivery evidence remain.

## Data changes

Five stale Pro D2 live flags were corrected from independently reviewed public final scores, with source URLs and original status/version/result/provider-check timestamps retained in result-review metadata. No provider freshness timestamps were invented. The completion trigger now uses the existing six-hour retention-cursor convention for delayed historical finals, preventing old matches from resurfacing in the recent-results window. This cursor does not assert an exact final-whistle time.

Reconciled 400 historical final pairs after exact UTC start, ordered team identity, reviewed NFL/NBA/NHL league crosswalk and independently matching complete scores. Both source rows and old URLs remain. External provider mappings now resolve to the canonical event, and the private identity-review ledger preserves complete alias/source snapshots. No affected alias follows/preferences, event deliveries or active calendar feeds were present. A referenced historical pair was excluded for separate acceptance.

The administrative function rejects changed source versions, mismatched scores/identities, unsupported league pairs and subscriber references. Anonymous/authenticated roles cannot execute it. Negative cases, idempotency and recovery snapshots passed in rolled-back SQL tests. The full 400-pair batch passed a rolled-back rehearsal before commit, including row-count and completion/start-time preservation checks. No test events were retained.

Applied migrations: `20261213160050_delayed_result_completion_cursor` and `20261213160543_reviewed_historical_event_identity`. Local migration versions match the hosted migration ledger. SQL regression scripts are in `supabase/tests/`.

At 16:09 UTC the public scan included 22,961 source rows and 424 reviewed aliases: zero upcoming duplicate groups, 71 historical candidate groups, 24 stale-live errors, 713 twelve-hour freshness warnings and two 48-hour freshness errors. These are a new live snapshot, not a static guarantee. Crawl checks passed with 7,056 sitemap URLs. Data health correctly remains failed and promotional drafts remain blocked. A bounded soccer hydration was requested through the existing budgeted dispatcher for the two newly stale Bundesliga fixtures; confirm its actual result before claiming recovery.

Follow-up at 16:15 UTC: the budgeted soccer hydration succeeded with four provider calls, and both Bundesliga fixtures now have genuine provider-check timestamps from this run. The new audit has zero 48-hour freshness errors and 651 twelve-hour warnings; zero upcoming duplicate groups, 71 historical candidates and 24 stale-live errors remain. A repaired historical alias URL returned HTTP 308 to its exact canonical event. No source rows were deleted.

Local lint, 258 unit tests, translation validation and the strict production build passed. SQL acceptance passed against the hosted database inside rolled-back transactions, including a rerunnable test using transaction-local fixture copies after the committed repair. No new paid service, analytics package or provider subscription was introduced.

## Additional reviewed finals

Seven more stale records were corrected after two-source review and a rolled-back rehearsal, reducing abandoned live flags from 24 to 17. Original provider values and check timestamps remain in result-review metadata; no old reminder was queued and historical completion cursors remain outside recent results. This includes correcting the unfinished 1–1 Greensboro score to 1–2 and the unfinished 11–11 Estrellas score to 12–11. Source URLs are retained with each correction; ignored local full-row snapshots support recovery.

| Fixture date | Home / away final | Primary result evidence |
| --- | --- | --- |
| 10 October | Hartford 1–7 Wilkes-Barre/Scranton | [AHL game report](https://theahl.com/stats/game-center/1029112) |
| 17 October | Fayetteville 2–3 Roanoke | [Marksmen report](https://marksmenhockey.com/news/2026/marksmen-fall-to-rail-yard-dawgs-in-overtime/) |
| 17 October | South Carolina 4–3 Greenville | [Stingrays report](https://stingrayshockey.com/news/2026/10/stingrays-weekly-report-october-19) |
| 24 October | Greensboro 1–2 Greenville | [Gargoyles news release](https://www.oursportscentral.com/services/releases/gargoyles-pick-up-first-point-of-season-swamp-rabbits-stun-in-2-1-ot-final/n-6424334) |
| 24 October | Columbus 2–8 Binghamton | [Box score](https://www.binghamtonhockey.net/BB/Boxscores/2627/Oct/BBboxscore102426.shtml) |
| 15 November | Fort Wayne 4–3 Cincinnati | [Komets results report](https://www.oursportscentral.com/affiliations/edmonton-oilers/mlt-50) |
| 24 October | Estrellas 12–11 Gigantes | [Dated results](https://www.baseballrd.com/lidom?date=2026-10-24&phase=regular) |

Further research found date conflicts in Zulia/Margarita reports and a Navojoa doubleheader. Those records were deliberately left unchanged pending game-level identity verification; matching team names alone cannot identify the correct game or final score.

Source checkpoint `ef19399` passed [CI 49132913033](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/49132913033): lint, translation validation, 258 unit tests, 102 desktop browser tests with one intentional skip and the strict live-data production build. Subsequent commits contain evidence/documentation only. Schema/data/settings changes are already live; the unchanged frontend bundle did not require another Worker deployment.

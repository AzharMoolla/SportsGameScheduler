# Silbo Atlas monthly operating cost

Estimate as of December 30, 2026. Amounts are in USD before tax unless stated otherwise. This is a planning estimate for one Silbo production project. Actual supplier invoices and exchange rates may differ.

## Monthly budget

| Scenario | USD/month | What it covers |
| --- | ---: | --- |
| Current configuration | About **$20**, plus domain renewal | TheSportsDB Small Business, on the owner's recorded plan. Supabase is still Free and has exceeded its allowances. Existing free quotas cover the ordinary backup and other named tools. |
| Stable budget for today's workload | About **$45**, plus domain renewal | $20 TheSportsDB plus $25 Supabase Pro for the one active project on default compute. Current measured volumes fit within the Pro allowances. A Small instance would bring this to about $50. Plan spend cap assumed. [Compute credits and prices](https://supabase.com/docs/guides/platform/manage-your-usage/compute) |
| Atlas schedule and viewing expansion | **$50–$100** | The $45 baseline, $5 for Workers Paid if needed, $0–$30 for up to two separately selected feeds, and up to $20 when transactional email outgrows its free tier. Many official schedules and rights links can use the base infrastructure if allowed. |
| Expanded commercial feeds | **$100–$150** as a planning case | A $50 platform baseline and $50–$100 for several separately priced feeds. Confirm feed coverage, display rights and price before committing. |

Domain is billed annually. Cloudflare lists a .com renewal at $11.17/year, or about $0.93/month as a benchmark. The current registrar charge is unverified. Payment processing, purchased sports media or redistribution rights, imagery production, research subscriptions and human review sit outside the table. A premium live feed can materially change the budget. PandaScore advertises stream-synced live data starting at €1,000 per videogame per month. Coverage for every sport or country at near-real-time latency needs specific sources and rights before it can be costed credibly. [Cloudflare Registrar](https://pricing.registrar.cloudflare.com/?q=com) · [PandaScore](https://www.pandascore.co/pricing)

## Measured workload and price inputs

| Meter | Current evidence | Monthly cost implication |
| --- | --- | --- |
| Supabase | December 6–January 6 cycle at 9.608 GB uncached egress, 2.556 GB log ingestion, 0.250 GB database and 10,926 Edge invocations, observed December 30 around 07:24 UTC. The dashboard showed the Free plan and conditional restrictions from January 20. | Pro starts at $25 with 250 GB uncached egress, 20 GB log ingestion, 8 GB disk and 2 million Edge invocations. For scale, 300 GB uncached egress and 25 GB logs would add $7 total at published overage rates with metered overages enabled. [Pricing](https://supabase.com/pricing) · [Spend controls](https://supabase.com/docs/guides/platform/cost-control) |
| TheSportsDB | The owner confirmed the Small Business upgrade. In one rolling day, 27 schedule runs saw 8,940 fetched observations and 115 changed observations. | Published Small Business price is $20/month. Unchanged observations still require upstream reads, so payload size and checking cadence remain relevant. [TheSportsDB pricing](https://www.thesportsdb.com/docs_pricing.php) |
| API-Sports and esports | Seven complete days of the production request ledger used 691 API-Sports calls across seven endpoints. The highest day on a single endpoint was 23 calls. Normal esports ingestion uses schedule data. | API-Sports Free allows 100/day per API. PandaScore publishes free fixtures with 1,000/hour. Paid accounts are a possible source-access decision, rather than a requirement from the observed call count. [API-Sports](https://api-sports.io/) · [PandaScore](https://www.pandascore.co/pricing) |
| Recovery and CI | 48 completed private recovery workflow runs in the December sample. Rounded elapsed run time was about 65 minutes as a proxy for runner usage. Eleven daily/weekly copies at 28.6 MB each use about 0.31 GB before any temporary objects. | GitHub Free includes 2,000 private standard runner minutes per month for the account. Public standard runner jobs are included. R2 Standard includes 10 GB-month at this scale. Other repositories and buckets share their corresponding account budgets. The hourly recovery check adds about 730 scheduled invocations/month. [GitHub](https://docs.github.com/en/billing/concepts/product-billing/github-actions) · [R2](https://developers.cloudflare.com/r2/pricing/) |
| Public app and social delivery | The public app uses Cloudflare Workers and serves ordinary static assets through Cloudflare. The daily roundup uses two Buffer channels. | Workers Paid starts at $5/month if traffic needs it. Buffer Free covers up to three channels and ten queued posts per channel. The published Essentials price for two channels is $12/month if that plan is selected. The bill for the connected account was not used in the data estimate. [Workers](https://developers.cloudflare.com/workers/platform/pricing/) · [Buffer](https://support.buffer.com/en-us/articles/buffer-pricing-and-features-6pJrOPuzIt) |
| Transactional email | Login and eligible alerts share the sending provider's allowance. | Resend Free covers 100/day and 3,000/month. Pro begins at $20/month for 50,000 when delivery outgrows those limits. [Resend](https://resend.com/pricing?product=transactional) |

The current cycle had roughly seven days left at the reading. A 10–14 GB egress and 2.8–3.5 GB log-ingestion finish is a planning range, allowing for uneven traffic and excluding extraordinary bulk jobs. Early post-deploy evidence measured 5,376 sport-activity rows across six upstream requests in 40 minutes, versus 74,322 rows across 82 requests in the earlier 05:00–06:00 UTC hour. Traffic mix differs and most gateway responses omit byte lengths. Require at least seven comparable days of organization-meter readings before revising the monthly usage forecast. Supabase's December 18 documentation describes a log-ingestion billing grace period through the start of 2027. The $7 illustration uses the published future log rate and assumes metered overages are enabled. [Usage meter](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage) · [Log billing status](https://supabase.com/docs/guides/platform/manage-your-usage/logs-ingest) · [Egress rates](https://supabase.com/docs/guides/platform/manage-your-usage/egress)

On December 30, a replay of the same API-Sports candidate read set returned 1,056 linked candidates where the previous query would return 2,140. Serialized candidates fell from 704,580 to 341,423 bytes in that sample. At four full hydrations a day and the same fixture mix, that is about 44 MB less serialized candidate data per 30 days. Unknown IDs still use the full match lookup. This is one query family and an estimate from row serialization. Compare future billing meters before attributing any dollar savings. [API-Sports read change](https://github.com/AzharMoolla/SportsGameScheduler/pull/112)

## Cost model for routine Atlas checkups

The checked-in schedule registry has 72 source records at this review. Four are active date calendars and 68 are listed for review. Production has four active publishing calendar targets and four dry-run targets. The December 30 cost baseline counted 8,516 distinct URL groups, including 457 initial source groups. These include research citations, reference pages and viewing evidence. Enrol approved recurring endpoints from that inventory when they provide a needed refresh. [Schedule registry](data/schedule-sources.json) · [Research source index](data/atlas-research-source-index.json)

An illustrative deployment with 500 distinct authorized source endpoints would use about **35,400–51,600 requests/month** at the cadence below. One endpoint can cover many events, sports, competitions or countries. This scenario describes request load and assumes one request per check before retries and pagination. It does not establish 500 enrolled sources or make a coverage promise. The existing offline planner has similar daily and near-event intervals, URL deduplication, and source and host limits. [Atlas refresh policy](atlas-refresh-policy.md)

| Source role | Count assumed | Polling assumption | Monthly requests |
| --- | ---: | --- | ---: |
| Active high-change schedules | 40 | Hourly when active, budgeted here for all 30 days | 28,800 |
| Other current schedules and programme guides | 180 | Daily baseline, up to every six hours when events are near | 5,400–21,600 |
| Quiet or far-future calendars, slow-changing rights metadata | 280 | Weekly equivalent | About 1,200 |

At an assumed 50–250 KB per full response, this model moves about 1.8–12.9 GB/month from source publishers into the ingestion process before conditional responses. That number describes incoming payloads. Supabase billed egress is measured separately and includes public reads, database and backup traffic. Use a source cursor, supported conditional request and content fingerprint when available. Store normalized deltas and provenance by default. Keep one market-rights record for an actual regional grant, with dated local exceptions. Refresh viewing options ahead of the next event or when a listed right changes. Credentials, provider quotas and reuse rights must be checked before automation.

Event markers can appear from a verified start and venue. A feed-backed live label needs timely source evidence. For an in-play feed, budget the active event window and cache the public result once, then stop polling at confirmed final status. Keep short retry and timeout limits. A global one-minute poll on all 500 endpoints would generate about 21.6 million requests per month and would require source-specific rate and licensing review.

Human checkups scale with exceptions and rights changes. A planning example uses 500 sources with 2–5% requiring review per month at 10–20 minutes each, plus 100 market-rights packages on staggered quarterly checks at 10–20 minutes each. That is roughly **7–20 hours per month** for recurring review at this coverage level. At US$25 per hour that is about US$175–$500 per month in labor. At US$50 it is US$350–$1,000. At this 500-endpoint scenario, platform costs plus recurring human review total about US$225–$600/month at US$25/hour, or US$400–$1,100 at US$50/hour, before domain and tax. The model excludes initial discovery, new dossiers, rights clearance and hands-on incident work. Replace the assumptions after measuring exception and rights-change volume.

## Sensitivity for the wider Atlas

Sports, league schedules and country rights records can reuse a single source. In December the draft inventory contained 998 sport profiles and 256 indexed research batches. Neither count determines the number of approved live endpoints. To budget larger coverage, the table scales the same endpoint mix and assumes 20 rights packages to review quarterly for every 100 endpoints.

| Approved distinct endpoints | Illustrative monthly checks | Human review per month | Base software + review at $25/hour |
| ---: | ---: | ---: | ---: |
| 500 | 35,000–52,000 | 7–20 hours | About $225–$600/month |
| 1,000 | 71,000–103,000 | 14–39 hours | About $400–$1,075/month |
| 2,500 | 177,000–258,000 | 36–97 hours | About $950–$2,525/month |

These totals hold software at the $50–$100 schedule and viewing scenario to show the effect of review time. At 2,500 sources the total depends on actual provider licensing, adopted polling intervals and volume. The existing database and request caps still govern any rollout.

LiveHeats provides a priced example for action sports. Its developer page publishes **US$49/month** for commercial projects with up to two full-time staff. That would put the $45 base plus this one feed at **US$94/month** before domain and tax, or $99 with Workers Paid. Larger commercial projects require a quote. This example is optional and assumes approval for the intended data use. No purchase was made. [LiveHeats developer terms and pricing](https://organiser.liveheats.com/for-developers)

Each source check is budgeted as one outgoing request, with additional allowance needed for pagination and retries. Each rights package is a shared contract or publication scope with country exceptions. A wide catalogue can use the same platform allowances when requests are spread through the month and unchanged responses leave no per-fixture write. The supplier bill then depends mainly on which commercial feeds are required, and the operational review cost depends on how many exceptions the system generates. A continuously refreshed globe that shows confirmed live state for many simultaneous events belongs in a separate feed scenario. Measure response sizes, changed records, exceptions and age of the oldest due check when increasing coverage.

Before adding a paid tier or source, capture a baseline for egress, log ingestion and disk, then measure the next rollout against it. Evaluate the direct incremental supplier price for a new feed separately from its storage, requests and QA. Check the week after the January 6 cycle reset against current daily targets and the January 20 restriction notice.

At the December 30 follow-up the provider-source table occupied about 75 MB including indexes, out of the dashboard’s roughly 250 MB database usage. It holds evidence used for later fixture recovery. Treat that as a reason to measure growth and replay needs before setting a payload retention period. It provides no basis to subtract 75 MB from the current bill or to estimate a month of transfer savings.

## Globe delivery estimate

The offline measurement combines seven source-checked fixture rows from the World Juniors and United Cup rehearsals. It then uses the same response shape with distinct synthetic IDs, clubs, venues and organizer URLs to test larger sizes. Run `node scripts/atlas/benchmark-globe-payload.mjs` to reproduce. The estimate describes the map and list data only, before headers, page assets, basemap tiles and imagery.

| Rows per response | Gzip response | Payload at 100,000 responses/month | Payload at 1 million responses/month | Origin payload at 1 million responses and 98% cache hits |
| ---: | ---: | ---: | ---: | ---: |
| 7 reviewed rows | 1.1 KB | 0.11 GB | 1.07 GB | 0.02 GB |
| 50 synthetic | 5.4 KB | 0.54 GB | 5.39 GB | 0.11 GB |
| 100 synthetic | 10.0 KB | 1.00 GB | 9.96 GB | 0.20 GB |
| 250 synthetic | 23.6 KB | 2.36 GB | 23.61 GB | 0.47 GB |
| 500 synthetic | 46.2 KB | 4.62 GB | 46.23 GB | 0.92 GB |

The 98% cache-hit case is a sensitivity assumption. Cloudflare bills according to invocation and CPU usage. Workers Free includes 100,000 dynamic requests per day. At a million monthly requests, a shared public snapshot could fit Free if combined account peaks and CPU stay within the daily limits. Workers Paid starts at $5 and includes 10 million requests/month and 30 million CPU milliseconds before overages. The origin column assumes one equivalently compressed source response per miss. Measure actual Supabase egress separately because building a snapshot can read more bytes than it delivers. [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)

For a scheduled globe, budget a shared public snapshot and record origin reads, cache hits and transferred bytes during rehearsal. Keep authenticated or country-specific viewing lookups on their existing scoped path. The illustration uses at most 500 rows total, so separately measure a response containing 500 markers plus a full list-only collection before enabling that shape. Live source checks and supplier licensing remain separate costs.

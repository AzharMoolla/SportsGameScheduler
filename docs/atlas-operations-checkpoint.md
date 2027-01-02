# Latest Silbo operations check

Start with [audience and search](#audience-and-search), the [January 1 delivery and search receipts](#january-1-delivery-storage-and-search) and the [monthly operating cost estimate](atlas-monthly-operating-cost.md). The [December 30 incident receipts](#december-30-recovery-incident-and-usage) are retained below. The [Atlas work queue](atlas-dashboard.html#work) carries open research and operational tasks. Earlier dated receipts start with the December 27 audit at 19:47 EST.

## January 1 delivery, storage and search

The [Atlas delivery and usage budget](https://github.com/AzharMoolla/SportsGameScheduler/blob/main/docs/atlas-delivery-budget.md) is the operating plan for public data caching, source enrolment, private R2 files and alerts. The Cloudflare public cache now also covers signed-in visitors’ public schedules, sport coverage and viewing lookups. A controlled three-route sample served 15 of 18 requests at the edge. The private archive round-trip verified six owned artwork files totalling 9,405,312 bytes. [Public cache change](https://github.com/AzharMoolla/SportsGameScheduler/pull/124)

Cloudflare’s second cache holds public activity snapshots in a separate private R2 bucket. At 23:43 UTC both large pages returned R2-HIT after edge expiry, with the same checksums and 1,817 combined fixtures. These samples saved origin reads. Cloudflare cache hits do not reach the Supabase meter, so they will not increase its Cached Egress counter. In two 15-minute windows around release (23:22:30–23:37:30 and 23:38–23:53 UTC), activity-board requests reaching Supabase fell from 10 to 4. All requests to the events route fell from 121 to 71 over the same windows, and the activity logs lacked response sizes. This is a short observation under changing traffic. The organization billing meter still needs a fresh comparison at daily scale. A read-only PostgreSQL check measured 239.9 MB and identified provider observations as the largest relation at 76.7 MB. About 18.5 MB of stored raw payload values are older than 45 days and qualify for a retention review. [Shared R2 cache](https://github.com/AzharMoolla/SportsGameScheduler/pull/126)

The search release includes eight sourced guides, a guide sitemap, and a correction to keep untimed tournament imports from creating timed fixtures. Its January 1 Search Console baseline was 18 impressions and zero clicks in the previous 28-day report. Google accepted the 36-URL guide sitemap and confirmed priority crawl requests for the snooker hub and sports alerts guide. The production crawl check passed all 20 checks. The live league and tournament maker design follow-up is with the Design Workshop. The implementation plan links public alert discovery to the existing private workspace and records Yahoo and Sleeper feasibility for a future roster connection. The current NBA, NFL and NHL team records had no parent-linked player rosters in the January 1 read. The scheduled roster job serves individual sports. A fantasy pilot needs a permitted source for current team membership before it can match rostered players reliably. [Search and league-alert changes](https://github.com/AzharMoolla/SportsGameScheduler/pull/125)

The current Stripe account enabled charges, payouts and checkout. Both USD subscription prices matched the offer. Stripe listed no outstanding webhook delivery failures and Silbo had no incomplete live billing event receipts. The latest database operations, source watch and backup verification runs passed. The Mailflare review found a potential shared inbox for support. Outbound delivery still depends on a separate provider. Silbo retained the existing Resend alert path. [Operations](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/53154845366) · [Source watch](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/53175227207) · [Recovery](https://github.com/AzharMoolla/silbo-recovery/actions/runs/53183369422)

## Audience and search

Cloudflare excludes Silbo QA from its browser analytics starting January 2, 2027 at 05:19 UTC. Production verified that the public blog HTML still includes the beacon. The QA header, enrollment URL and subsequent cookie-marked request each omitted it. The desktop and in-app QA browsers were enrolled. [Cloudflare QA exclusion rule](https://dash.cloudflare.com/81382f9b2e06bc42d9ef6e1ae2c91144/silbosports.com/rules/configuration-rules/b39407cf30ea4897b31673f534370a55)

Open the [QA enrollment link](https://silbosports.com/?silbo-qa=on) once per test browser, profile or device. The host-only cookie lasts 90 days. For an isolated production test runner, send `X-Silbo-Traffic: qa` only to `silbosports.com`, or start its browser context with the enrollment URL. Repository Playwright uses localhost. The scheduled HTTP probes do not run browser JavaScript. Keep **Exclude bots = Yes** in Web Analytics. Normal browsing from an unmarked profile can still count, and a browser with tracking blocked can be absent. Zone requests and unique IPs are useful for infrastructure and crawler volume.

| Checked | Cloudflare browser audience | Google Search Console | Notes |
| --- | --- | --- | --- |
| January 2 pre-filter baseline | 14 visits and 14 page views in 24 hours. 50 visits in seven days. Known bots filtered. | December 3–30 report showed 18 impressions and zero clicks. | Internal QA may be present. This row is historical. |

The local weekly audience and SEO review records browser visits, page views and attributable referrals alongside Google impressions, clicks and guide sitemap/indexing. The first eligible full calendar week is January 3–9. Record each system's actual date range, allowing for reporting lag. Compare completed post-filter weeks and label unavailable data explicitly. Cloudflare counts visits and may count several from one person. [Browser analytics](https://dash.cloudflare.com/81382f9b2e06bc42d9ef6e1ae2c91144/web-analytics/overview/visits?siteTag~in=ab8c97d37f244f10a2eb029fc95ddf77&excludeBots=Yes) · [Search Console](https://search.google.com/search-console?resource_id=sc-domain%3Asilbosports.com)

### How visitors encounter Silbo Fan

The home and account pages show the existing Fan offer. Managed alerts and live calendar sync have feature-specific upgrade paths, and the public alerts guide links to pricing. The sampled snooker hub and Masters guide have no direct Fan call to action in their initial HTML. The Design Workshop received the contextual placement question for users who arrive at a sport or fixture from search.

For audience reviews, track the pricing page separately from aggregate site visits. Use billing receipts for settled conversions and keep them in the private operations review. Retained checkout-attempt rows are a short-lived cache and do not establish total checkout traffic or attribution. [Fan pricing](https://silbosports.com/pricing) · [Alerts guide](https://silbosports.com/blog/sports-game-alerts-email-push-calendar)

## December 30 checkpoint

| Routine | Latest receipt |
| --- | --- |
| Database job scheduler | All eight completed database cron runs from December 31 00:00 through 00:25 UTC succeeded. The 00:00 notifications and 00:13 provider hydration runs succeeded. [Live-data check](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52863449170) |
| Active source refresh | The December 30 05:31 UTC calendar refresh confirmed two updated World Athletics meeting clocks on existing IDs. WTA and Australian summer tennis calendars reported no changes. The evening source watch passed. [Source watch](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52800852782) |
| Provider worker receipts | The December 30 four scheduled reconciliation runs made 16 scoped attempts. Fourteen confirmed a result or reschedule and two remained unconfirmed. |
| Fixture reconciliation | Two obsolete Thailand group fixtures were cancelled after the Asian Handball Federation replaced the draw. The separately played placement game stayed final. Four older baseball rows remain open for exact evidence. [Correction and main CI](https://github.com/AzharMoolla/SportsGameScheduler/pull/123) |
| Darts coverage | The official PDC and venue schedule supplied three missing competition days through January 3. All three were verified in production. [Release](https://github.com/AzharMoolla/SportsGameScheduler/pull/94) |
| Social | December 30 X and Bluesky delivery succeeded after the 20:18 UTC start. The later retry suppressed duplicate delivery. [Publishing receipt](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52832032201) · [Retry receipt](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52856525321) |
| Backups | The December 30 archive completed at 05:55 UTC and passed the 23:37 recheck. The recovery alert state was clear at 00:29 UTC on December 31. GitHub had yet to register the new 00:17 slot at that check. The independent fallback becomes eligible when the previous archive reaches 22 hours. [Archive](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52690382742) · [Recheck](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52863425668) |
| Usage | Latest available dashboard observation was December 30 07:24 UTC, with 9.608 / 5 GB uncached egress and 2.556 / 1 GB log ingestion. The cycle ends January 6. [Organization meter](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage) |

## Older fixture backlog

50 older scheduled fixtures were due for their first exact-ID check. Another
11 had an unconfirmed result, 10 of which were due to retry. In the same 26-hour
window, 14 rows still present in the queue recorded an attempt, including 10
now marked resolved. The configured ceiling is four queries per scheduled run,
up to 16 per day across first attempts and retries. Prioritize confirmed
results and keep unsupported outcomes open. Compare the pending and attempted
counts after scheduled runs to distinguish a slow queue from a stall.

The 19:57 EST scheduled API-Sports run produced 21 successful worker receipts
and checked four entries now marked resolved. The first-attempt backlog fell
from 50 to 46. Eleven entries are still unconfirmed and due to retry.

A bounded recovery-only request early December 28 UTC returned four exact-ID
outcomes. Three were confirmed and one was rescheduled on its existing ID.
The first-attempt backlog fell to 42 without a near-term provider scan.

## Backup rollover

The December 28 run uploaded the encrypted daily archive and its weekly
copy from one dump, then verified that the archive was fresh. The recovery
workflow now schedules its first attempt at 00:17 UTC instead of 04:17, with
four opportunities and the same daily dump cap. The earlier first slot
allows more time before the 26-hour freshness warning.
[December 28 backup](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52200737258) ·
[Recovery schedule change](https://github.com/AzharMoolla/silbo-recovery/pull/1)

## Usage

The December 27 Supabase dashboard showed 8.941 GB egress against 5 GB,
2.458 GB log ingestion against 1 GB, and 0.245 GB database size against 0.5 GB.
The cycle ends January 6. Supabase listed January 20 as the restriction date if
the organization remains over quota. Judge the sustained rate from daily
measurements in the next cycle. [Supabase dashboard](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

## Notification dispatch

The 24 hours reviewed on December 28 contained 288 scheduled notification
worker receipts, all with zero materialized reminders, changes, claims or
deliveries. The database held zero channel-enabled preferences and five
historical sent deliveries. The existing five-minute cron now checks for
enabled preferences, unsent deliveries or a missing ordinary receipt for the
UTC day before invoking the worker. It continues to check every five minutes
and keeps one health run on an idle day. Manual diagnostics are separate.

The production predicate passed nine cases, including both alert channels,
queue recovery, UTC rollover, and diagnostic isolation. The 01:55 UTC cron
tick succeeded under the new schedule condition and created zero worker
receipts. This is the first observed idle skip. The reduced worker invocation,
request and RPC counts can be measured over subsequent days. The current
billing totals include usage from before the change.
[Change and hosted CI](https://github.com/AzharMoolla/SportsGameScheduler/pull/32)

The refreshed December 28 usage totals were 8.947 GB egress against 5 GB,
2.459 GB log ingestion against 1 GB and 0.245 GB database size against 0.5 GB.
These differ from the earlier check by 0.006 GB egress and 0.001 GB log
ingestion. The dashboard still shows a January 6 cycle end and January 20
restriction date if over quota. The short interval cannot establish the
long-term rate. [Refreshed usage](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

The daily chart attributes essentially all measured egress to PostgREST on
both the peak and recent days. It reports 1.526 GB on December 17 and about
88 MB, 112 MB and 111 MB on December 25–27. The December 28 total was still
incomplete. Request counts and billing bytes are separate measures. Postgres
query statistics retained since October 5 identify a repeated public event
performer lookup that can share the event detail request. The total for that
query shape is cumulative and cannot be assigned to one billing cycle.

The first six natural ticks after the notification guard all succeeded and
created zero worker requests. The production check also found zero enabled
preferences and zero pending deliveries.

## Alberta fixture times

The public Edmonton Oilers pages now render 19:00 January 7 against Florida
and 14:30 January 9 against the Islanders in America/Edmonton. Both match the
Rogers Place schedule and use the original stored UTC instants. Alberta uses
UTC−06 year-round from November 1, 2026. The shared conversion compensates
for that change on runtimes with older timezone data.

The [hosted CI](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52207882735)
and strict live-data build passed. Cloudflare version
`905b85fc-e2fd-4fb4-b9f5-0c8db387bb2f` served the exact fixture pages
in an Edmonton Chromium session. The notification function is active at
version 19 with nine deployed source files checked against main. No test
reminders were sent.
[Alberta rules](https://www.alberta.ca/albertas-new-time-system-abt) ·
[Panthers page](https://silbosports.com/events/cdfd0498-ac62-408d-8372-09ce61463a8f) ·
[Islanders page](https://silbosports.com/events/fd8b2c1b-6bea-4841-8b68-37cf8f0f585f) ·
[Time fix](https://github.com/AzharMoolla/SportsGameScheduler/pull/34)

The public World Athletics Indoor Tour feed returned HTTP 200 with 81
unique date-only events and a six-hour cache. This probe used the edge feed
already serving subscribers. The underlying meetings and separate track
sessions have different precision. [Public calendar](https://silbosports.com/calendars/world-athletics-indoor-2027.ics)

## Event details and provider observation age

Cloudflare version `4aa15707-fea6-4a8c-a39b-31c91599e22d` bundles two production
changes. An uncached search-engine event page now reads the public event and
its competitors in one PostgREST request. Two live anonymous comparisons
returned equivalent event and competitor fields. The embedded JSON added
21 bytes in each comparison. Total billing impact still needs daily
measurement. [Request consolidation](https://github.com/AzharMoolla/SportsGameScheduler/pull/35)

The event detail and sport schedule now present Status unconfirmed when
the last API-Sports live observation is over 60 minutes old. The browser
probe reproduced this on Switzerland–Norway. Its official 3–2 overtime
result was already available while the provider's stored live observation
was old. A fresh closing result stays the province of the fixture provider
or a separately sourced results correction. The same deployment still
rendered Edmonton's January 7 start at 19:00 in Edmonton Chromium.
[Status fix](https://github.com/AzharMoolla/SportsGameScheduler/pull/36) ·
[Public game](https://silbosports.com/events/2074d13e-53f7-4b8d-b89c-4b3173078456) ·
[IIHF score](https://www.iihf.com/news-press-releases/swiss-edge-norway-in-ot)

The official IIHF result was subsequently recorded against the same game.
Production verification found one official source receipt and one status
history row. Switzerland's 3–2 overtime score is now stored on the public
fixture. The original provider observation remains available as provenance.
[Result correction](https://github.com/AzharMoolla/SportsGameScheduler/pull/37) ·
[Completed IIHF game report](https://stats.iihf.com/Hydra/781/gameaction_13586.html)

Cloudflare version `254b2c00-9a05-4ede-87d8-93fda65126a7` also combines the
interactive event detail, competitors, broadcasts and bout records. A fresh
session saw one detail request for the World Juniors game and one for a
boxing card. A legacy hockey URL resolved to its existing canonical event
and also used one detail request after the redirect. These probes requested
zero full event alias directories. The directory had 484 rows and 52,754
uncompressed JSON bytes when sampled. Daily billing impact remains open.
[Data read change](https://github.com/AzharMoolla/SportsGameScheduler/pull/38)

Seven December conflicts were corrected in production. Three fixtures use
published replacement clocks, three Portuguese fixtures keep the round
window with the individual kickoff unset, and one cancellation retains its
historical scheduled slot. All seven preserve the original public fixture
IDs and recorded one official source observation. Automatic recovery now
allocates a slot to an overdue retry within the existing four-request cap.
The rolled-back hosted claim selected three first checks and one overdue
retry. [Fixture corrections](https://github.com/AzharMoolla/SportsGameScheduler/pull/39) ·
[Retry allocation](https://github.com/AzharMoolla/SportsGameScheduler/pull/40)

The active TheSportsDB worker now keeps a verified first-session clock
when the same day card returns only a date. It retains the published
12:30 UTC World Darts start on the original December 28 fixture and
records the 19:00 session separately in its source receipt. The nine
deployed function files match the release. The upcoming Darts count was
one immediately after repair. [Day-clock release](https://github.com/AzharMoolla/SportsGameScheduler/pull/42)

## Official results and arena bindings

Two more historical fixture reports were reconciled against the same
provider IDs. The Lebanese basketball report supplied the correct home
order and 78–61 final. The Greek handball federation supplied a replacement
date and left the clock open. Production verified ten distinct corrected
API-Sports records across this checkpoint, plus the separate darts event.
[Historical corrections](https://github.com/AzharMoolla/SportsGameScheduler/pull/43)

The hosted API-Sports reconciliation functions now keep a confirmed
cancellation and hold result-only observations that cannot be placed
within an official unclocked date or round window. An exact provider clock
within the verified scope can update the public schedule. The SQL passed
PostgreSQL 17 checks and hosted CI. [Observation guard](https://github.com/AzharMoolla/SportsGameScheduler/pull/44)

The 2027 World Juniors schedule now links thirteen existing fixtures to
their official buildings. Seven use the existing Edmonton arena and
six use one Red Deer arena record. Production verified the count and
fresh browser sessions showed Rogers Place and Marchant Crane Centrium
on the respective upcoming event pages. The records have no coordinates.
[Arena migration](https://github.com/AzharMoolla/SportsGameScheduler/pull/45) ·
[Atlas source crosswalk](atlas-wiki-venue-event-crosswalk.json)

## December 28 recovery and release checks

The 04:13 UTC schedule worker succeeded with one due provider call. Current
checks use each source's own due time. In the window beginning at 01:52 UTC,
40 recorded database cron executions had succeeded by 04:33. Supabase's
project health advisor returned no notices when checked.

A postponement keeps its existing public event identity and can reopen in
the reconciliation queue until an exact date, final result or cancellation
arrives. A repeated postponement gets another check seven days later. Checks
remain within the existing four-request cap and an age cutoff applies to
older entries. A rolled-back production queue test selected three first
checks and one postponement. The actual 04:30 UTC request did the same
without a broad schedule fetch. It recorded two finals, moved one fixture
to a replacement date and kept the Welsh rugby fixture postponed until
its next check on January 4. The scheduled-game queue held 39 first checks
and two unconfirmed retries afterward. There were 90 due postponements,
including entries newly surfaced by the fix. The WABA organizer confirms
January 4 for Brod na Savi–Partizan. The available providers disagree on
the hour, so the displayed provider time remains uncorroborated.
[Postponement guard](https://github.com/AzharMoolla/SportsGameScheduler/pull/48) ·
[WABA schedule](https://waba-league.com/season/schedule-3/) ·
[Independent Welsh match report](https://pembrokeshire-herald.com/158300/narberth-host-ystrad-rhondda-as-milford-haven-face-whitland/)

The exact watch feed now arrives with the existing event detail response.
The anonymous API returned identical values for the populated US listing
when checked through both read shapes. Three fresh production event pages
made one detail request and zero separate exact watch requests. Common
watch-directory lookups use their existing cache.

One fresh visit exposed older cached HTML referencing a removed module.
The live Worker now keys its HTML cache by release and serves the app's
previous hashed modules for existing tabs. Canada–Latvia loaded its current
app, the current release repeated cached HTML correctly, and the older
entry module returned HTTP 200 as JavaScript. The live Cloudflare version
is `162e267e-fe29-4fa1-b64b-0834aafc4166`.
[Watch read](https://github.com/AzharMoolla/SportsGameScheduler/pull/47) ·
[HTML cache fix](https://github.com/AzharMoolla/SportsGameScheduler/pull/50)

The next World Juniors result was verified against the official tournament
table. Finland beat Germany 5–2 in regulation. Production now shows that
final at the existing Red Deer arena and the existing scheduled time. The
result has one provider identity and one official history row.
[Result correction](https://github.com/AzharMoolla/SportsGameScheduler/pull/51) ·
[IIHF game report](https://stats.iihf.com/Hydra/781/IHM781A08_74_3_0.pdf)

The 05:31 UTC calendar runs on December 25–27 all succeeded. December 25
processed all four published calendars. December 26 and 27 each processed
the three daily feeds. Diamond League had already checked in and was next due
January 1 on its weekly cadence. The Indoor Tour daily runs included
81 date-only entries on December 27 with zero skipped rows. The live
calendar and its scheduler receipts agree on the source precision.

In equal 14-minute Supabase log samples at 03:46 and 04:26 UTC, separate
exact watch reads went from 115 to zero. Event request volume differed
(320 and 66), so this sample cannot measure billing savings.

A private verification run at 04:40 UTC found the dated daily and weekly
archives already present. It reported a healthy archive 3.42 hours old,
skipped dumping and uploading, and suppressed a routine alert. The 04:17
automatic slot had not appeared before this verification.
[Archive health receipt](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52225897770)

## Latest usage and scheduled refresh

The refreshed Supabase dashboard at 04:47 UTC reported 8.985 GB of egress
against 5 GB, 2.466 GB of log ingestion against 1 GB, and 0.246 GB of database
size against 0.5 GB. Compared with the earlier reading, cumulative egress
increased by 0.038 GB and log ingestion by 0.007 GB. The reporting window
ends January 6. Supabase shows January 20 as the restriction date if the
organization remains over quota. The monthly total still includes traffic
from before the changes. [Usage dashboard](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

The 04:47 UTC Formula 1 worker completed successfully, confirming both the
cron dispatch and the worker result. December 28 UTC GitHub checks showed
no new failed jobs at this checkpoint. The backup archive verification was
manual while the 04:17 scheduled start remained pending.

## December 28 backup trigger investigation

The private repository's default branch and backup workflow were active,
repository Actions were enabled, and RECOVERY_ENABLED was true. The API
returned zero scheduled run records for December 28 by 05:42 UTC. The
00:17 slot first entered main at 01:19 UTC. The 04:17 slot had been configured
before it was due, and there was still no runner, job or skip record to inspect.
The current revision completed manually at 04:40 and confirmed both dated
archives without downloading, dumping or uploading them. This isolates the
observed miss to the schedule-to-run step. GitHub documents that schedule
events can arrive late or be dropped. Its API does not expose the individual
scheduler decision for this missing run.

The workflow now uses four individually named cron expressions with its
existing UTC clock times. Run titles expose the originating slot and allow
late starts to be measured from the creation time. A static comparison checks
that the jobs and UTC slots match the previous configuration. The hourly
Cloudflare check continues to use actual archive age before warning.
[Schedule receipt change](https://github.com/AzharMoolla/silbo-recovery/pull/2) ·
[Manual archive receipt](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52225897770) ·
[GitHub scheduled trigger behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)

## December 28 morning production check

By 08:18 UTC, all 46 completed Supabase cron records since 05:30 UTC had succeeded. The 05:31 official calendar worker checked three sources and recorded their published rows as unchanged: Australian summer tennis 6, WTA 64 and World Athletics Indoor Tour 81. The separate 05:47 candidate review was a dry run for four feeds. The backup warning state was healthy with no pending alert.

GitHub showed neither the private backup’s Dec 28 scheduled run nor the public operations workflow expected at 06:13 UTC as of the morning check. The three preceding mornings for public operations appeared around 13:00 UTC. This history identifies a schedule delay pattern. The archive receipts and production worker outcomes are the checks for actual backup and data health.

At 08:41 UTC, the reconciliation queue showed 36 due first checks, 89 due postponements and two due unconfirmed checks. Six rows had a newer attempt and resolved status since 04:30, with the latest attempt at 06:57. The Welsh postponement had been checked once and moved to its future weekly retry. The due queue is moving within the four-request cap.

## December 28 usage follow-up

The Supabase usage page showed 9.009 GB of egress, 2.473 GB of log ingestion and 0.246 GB of database size during the morning follow-up. Relative to 04:47 UTC, the cumulative amounts grew by 0.024 GB of egress and 0.007 GB of log ingestion. These are dashboard increments with hourly reporting lag. They do not isolate the fixture changes or predict the next billing window. The January 6 cycle end and conditional January 20 restriction notice are still visible. [Organization usage](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

The next production count added 11 completed cron records, all successful, through 09:10 UTC. The full morning window observed 57 successes and zero failures.

The live-data verifier now reuses the exact fixture total from each existing one-row sample query. Synthetic runs produced the same report with 49 versus 38 requests. The revised strict check still rejected a three-sport outage and an invalid count. Four bounded production reads confirmed both methods matched on soccer (2,111 fixtures) and baseball (3,861), with one sample each. The change merged at 09:16 UTC. Its first scheduled receipt is pending. [Verifier change and CI](https://github.com/AzharMoolla/SportsGameScheduler/pull/52)

Main CI passed after merge. From December 24 through 27, the earlier of each day’s two automatic social workflow runs began between 18:10 and 19:34 UTC. The primary schedule is 13:23 UTC. The run list does not expose which cron entry fired. Track dispatch time separately from delivery success and keep the durable per-destination deduplication. [Main CI](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52264298139)

## December 28 reconciliation enrollment fix

The database had a 30-day enrollment window and a 45-day retirement cutoff for scheduled and postponed API-Sports fixtures. At the bounded read, 59 scheduled and 44 postponed fixtures fell between those ages with no queue entry. The change admits unqueued fixtures through day 45 and retains four claims per run, recent and live priorities, weekly confirmed-postponement timing and the existing status evidence requirements. Some old records may cross the horizon before the constrained queue can check them.

Local PostgreSQL 17 tested three current claims plus one older postponed retry, later selection of two older scheduled first checks, and exclusion beyond day 45. Hosted checks passed and PR #53 merged. Supabase recorded version `20261228100605` and confirmed the revised predicate, the four-row claim limit and the service role grant. The API-Sports timer runs at 00:57, 06:57, 12:57 and 18:57 UTC. The first post-deployment scheduled pass is due at 12:57 UTC. No older fixture result has been inferred from rollout alone. [Production reconciliation change](https://github.com/AzharMoolla/SportsGameScheduler/pull/53) · [Version alignment](https://github.com/AzharMoolla/SportsGameScheduler/pull/54)

The 09:10–09:55 production cron count had 13 completed rows, all successful. That extends the observed morning total to 70. In the 09:30–10:00 log sample there were 155 edge, 26 Postgres, six function and three function-edge records. The content-length header was present on only 23 edge records. Route counts are evidence of traffic and cannot allocate Supabase’s metered egress.

## December 28 coverage follow-up

The strict production verifier passed all 11 required sport lanes at 10:16 UTC. Of eight optional lanes, cycling and Olympic sports had no upcoming rows. The three existing cycling leagues were active with a 2027 refresh checkpoint on December 22 and no 2027 database rows. Their next checks are due December 29. This points to a source coverage gap. It does not indicate a failed cron activation.

The Atlas now has UCI evidence for 62 separately identified race editions. The public season pages yielded three repeated men's listings, a wrong women's Omloop link and an omitted women's Vuelta edition. The exact event details resolved those cases. The database verifier can check incumbent provider rows against UCI race edition IDs before any release. The general team-fixture matching path cannot bind date-only cycling race editions. Provider refresh choices are unchanged by this research. [UCI season evidence](atlas-uci-road-worldtour-2027-bundle.json)

The same edge log sample showed 87 league-filter GETs and 86 distinct raw searches. This points to varied event queries within the sample. It does not assign the month’s egress to a route or justify lowering current schedule fidelity. [Usage dashboard](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

At 10:38 UTC the usage dashboard showed 9.020 GB egress against 5 GB, 2.477 GB log ingestion against 1 GB, and 0.246 GB database size against 0.5 GB. The earlier 09:04 UTC reading was 9.009 GB egress and 2.473 GB log ingestion. The measured increases were 0.011 GB and 0.004 GB with billing telemetry lag. Supabase reported no cached egress. The dashboard does not measure Cloudflare cache hits. [Organization usage](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

Through 10:35 UTC, 81 database scheduler executions completed successfully since 05:30 UTC. A separate bounded read confirmed six successful API-Sports worker receipts for hockey and basketball. The private repository still showed zero native December 28 backup runs at 10:38 UTC. The last verified archive was healthy and no alert was pending. The next native slot is 11:17 UTC.

The operations and social Actions now expose the originating cron expression in each run title. The scheduler still has the same two UTC slots per workflow. This lets the run list distinguish a late primary from a retry. GitHub CI passed and the change merged at 10:55 UTC. The next scheduled receipts are pending. [Change](https://github.com/AzharMoolla/SportsGameScheduler/pull/55)

The calendar worker version 14 now reads prior identities in batches when a source payload changes. In an 81-event test with one edit, the same one fixture change used 87 total requests instead of 248, and one identity request instead of 162. A concurrent update test caused the source to retry. The live service-only lookup matched all 25 sampled existing ICS IDs. All four deployed files matched the merge, and an unauthenticated request returned HTTP 401. The next ordinary calendar run is December 29 at 05:31 UTC. The observed savings are from the controlled change test. [Calendar worker change](https://github.com/AzharMoolla/SportsGameScheduler/pull/56)

Through the 11:22 UTC database check, 91 Supabase cron executions recorded success since 05:30 UTC and none recorded failure. At 11:25 UTC GitHub still returned zero scheduled recovery runs for December 28, including the expected 11:17 UTC slot. The private workflow API still reported it active. The last scheduled run was December 27 at 20:46 UTC. The December 28 daily and weekly archives had already been uploaded and separately verified. [Private recovery workflow](https://github.com/AzharMoolla/silbo-recovery/actions/workflows/backup.yml)

## December 28 midday production check

The 12:11 UTC Supabase usage refresh showed 9.034 GB of egress against 5 GB, 2.481 GB of log ingestion against 1 GB and 0.246 GB of database size against 0.5 GB. Egress and logs remain over the current-cycle allowances. Deltas since 10:38 UTC were 0.014 GB and 0.004 GB with hourly reporting lag. [Organization usage](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

Through 12:45 UTC all 110 completed Supabase scheduler records since 05:30 UTC succeeded. A separate social-window audit at 12:48 UTC passed on 336 public fixtures. The 11:47 recovery check returned HTTP 200 and the current archive remained verified. GitHub still had no private scheduled backup run on record at 12:48 UTC. [Workflow](https://github.com/AzharMoolla/silbo-recovery/actions/workflows/backup.yml) · [Existing archive verification](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52225897770)

TheSportsDB fixture revision and insert functions now commit the event and derived records atomically. Hosted provider-hydrate version 35 is active. The 12:13 UTC run succeeded with no changed revisions under its previous revision-only deployment. Local rollback tests cover rejected child writes and unchanged curated bouts. Mocked normal-path counts moved from four writes to one for a revised fixture and from two to one for a new two-fixture batch. The 13:13 UTC run is the first natural check after the insert rollout. [Revision change](https://github.com/AzharMoolla/SportsGameScheduler/pull/57) · [Insert change](https://github.com/AzharMoolla/SportsGameScheduler/pull/58)

Production Worker version `75389cb6-4ba1-4016-a03b-73b18e53fa02` pauses activity polling while the tab is hidden. A 15-minute controlled test moved from four activity reads to zero and ordinary polling resumed on visibility. The public homepage serves the new bundle. The previous bundle and a previous lazy-loaded Account chunk still return HTTP 200. The production billing impact is open. [Polling change](https://github.com/AzharMoolla/SportsGameScheduler/pull/59) · [Main CI](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52296040075)

## December 28 reconciliation acceptance

The 12:57 UTC API-Sports run completed four exact-ID reconciliation attempts. All four now have resolved queue outcomes and finished fixture statuses. One was more than 30 days old. In the bounded 30–45-day population, 103 eligible public fixtures were unqueued before the run and zero afterward. One previous postponement aged outside that measured window. The post-run queue contained 92 pending first checks, 132 postponements due for a retry, and two unconfirmed checks due. Reconciliation remains capped at four provider requests per run.

A read-only simulation then found 36 queue entries within three days of the 45-day archive boundary. The previous order would select one of those per four checks, and a deadline-aware order would select all four slots from that group while still allocating three first checks and one retry. PostgreSQL 17 reproduced the previous and proposed orders, kept expired rows archived, and protected active leases. The ordering migration is active in Supabase as version 20261228130520. The hosted definition confirms the four-claim limit and service-only execution. The next ordinary attempt is due at 18:57 UTC. [Ordering change](https://github.com/AzharMoolla/SportsGameScheduler/pull/61)

The same scheduled provider window checked two December 28 and three December 29 World Juniors fixtures. All five retained their existing arena links. December 30–31 are beyond the available source window in this check. [Official tournament schedule](https://www.iihf.com/tournaments/2027/iihf-world-junior-championship-2027/games)

The daily social workflow now prepares one eligible fixture input after its health check so X and Bluesky can use it independently. If the snapshot misses the five-minute window, the publisher uses its ordinary freshness-checked data reads. Two live-data dry runs selected the same seven fixture IDs from 269 candidates without publishing. The controlled request count was 30 before sharing and 15 after. Main CI passed and the first normal scheduled receipt is pending. [Roundup change](https://github.com/AzharMoolla/SportsGameScheduler/pull/60) · [Main CI](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52299630219)

## December 29 early production check

GitHub eventually registered the December 28 private backup's 11:17 UTC slot at 21:28 UTC and the 18:17 UTC slot at 01:51 UTC on December 29. Both completed successfully. The latter created and uploaded a fresh archive, then verified it at 01:53 UTC and cleared recovered warning state. The separate recovery control was normal with no pending warning at 04:52 UTC. The backup schedule is still subject to substantial dispatch delays. [11:17 slot](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52389384951) · [18:17 slot](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52428491814)

All 344 completed database scheduler records between December 28 at 05:30 UTC and December 29 at 04:52 UTC succeeded. The December 29 00:57 UTC batch left four recorded reconciliation attempts, with three fixtures resolved and marked finished. That aggregate includes one future fixture in the current queue. An overnight TheSportsDB run had 13 changed rows under v35 while its fetched field showed zero, confirming the old field measured inserts. v36 is deployed with all nine hosted source files matching the merged source and maintenance authentication enabled. The first scheduled v36 run completed from 05:13:02 to 05:13:08 UTC, recording 40 fetched fixture rows, zero changes and no error. [Provider receipt change](https://github.com/AzharMoolla/SportsGameScheduler/pull/62) · [Main CI](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52451819513)

Both December 28 roundups used the shared daily input and durable state confirmed delivery. The retry slot skipped fixture reads and publication after the ledger found both deliveries. [Social workflow](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52408054377) · [Retries](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52422896294) · [X post](https://twitter.com/SilboSports/status/2137692218110419278) · [Bluesky post](https://bsky.app/profile/did:plc:sa7aknm6c56d2pvrok44bh3v/post/3n5rc5ylu7v2v)

### Current Supabase usage

The December 29 04:56 UTC usage dashboard showed 9.156 GB egress against 5 GB, 2.515 GB log ingestion against 1 GB and 0.248 GB database size against 0.5 GB. Since the December 28 12:11 UTC reading, billed totals increased by 0.122 GB of egress and 0.034 GB of logs. That period crosses multiple rollouts and cannot isolate individual changes. Both cumulative allowances remain exceeded for the cycle ending January 6. [Organization usage](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

At about 07:24 UTC the usage dashboard read 9.162 GB egress, 2.516 GB log ingestion and 0.248 GB database size. The displayed billing increments since the prior reading were 0.006 GB egress and 0.001 GB log ingestion. The service reports up to an hour of reporting lag. The January 20 restriction notice remains conditional on the organization staying over quota. [Current billing window](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage#egress)

### Scheduled verification

The 05:31 UTC official calendar job succeeded. The active Australian summer tennis, WTA and World Athletics Indoor Tour sources recorded unchanged counts of 6, 64 and 81. All three advanced their next check to December 30. Diamond League remained due January 1 and had zero recorded failures. This validates the live unchanged path. The changed-payload cost comparison remains the controlled benchmark. The refreshed sample contained 355 completed database scheduler records and zero failures. A separate query found 149 public future date-only rows from these three calendars, with no repeated provider IDs or exact title-and-time pairs within a source.

Earlier GitHub failures separated into an optional email screenshot capture failure, a header layout assertion, a sitemap completeness gate and a fixture-health gate. The latest 35 main runs sampled all succeeded, and the latest Atlas research head passed full GitHub CI. The merged email test change keeps two preview PNGs available for local checks and retains all assertions across the eight browser cases in CI. All eight cases passed locally in CI mode. A separate local run captured both previews. [CI follow-up](https://github.com/AzharMoolla/SportsGameScheduler/pull/63) · [Atlas CI](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52456325592)

### December 29 follow-up

At 06:29 UTC the rolling 24-hour scheduler sample contained 352 completed runs and zero failures. The 06:13 UTC TheSportsDB run recorded 40 fetched observations, zero changes and success. The recovery control had no active incident or pending warning. GitHub still showed no executions for the December 29 00:17 or 04:17 UTC slots at the check. The most recent verified archive was the one uploaded overnight at 01:53 UTC. [Private backup history](https://github.com/AzharMoolla/silbo-recovery/actions/workflows/backup.yml)

The scheduled 06:57 UTC API-Sports worker checked four fixtures older than 30 days. It confirmed two handball results and moved them to finished. One basketball postponement remains on its recheck schedule. One other basketball fixture remains scheduled with an unconfirmed outcome. This stayed within the four-request cap. The completed 06:57 database schedule row reported success.

The 07:13 UTC TheSportsDB run completed in about three seconds with 20 fetched fixture observations and no changed rows. The 07:13 UTC sample still showed zero failed database schedules over 24 hours.

API-Sports imported three additional IIHF group fixtures. Their IDs, teams and UTC times match the official schedule. The merged arena update and an independent production query confirmed game 14 at Marchant Crane Centrium, game 15 at Rogers Place and game 16 at Marchant Crane Centrium. Three existing event rows were enriched. The migration history records version `20261229070000`. [Venue PR and checks](https://github.com/AzharMoolla/SportsGameScheduler/pull/64)

GitHub registered the December 29 00:17 backup slot at 07:06 UTC. The workflow verified the existing overnight archive and skipped a second dump under its freshness policy. The recovery control still showed no incident or queued warning. The 04:17 slot had no run at the 07:31 check. [Backup run](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52469855137)

The 07:59 UTC database check had 352 completed schedules in the previous 24 hours, all successful. Recovery was healthy with no pending warning. The 04:17 private backup had no run at the 07:58 check.

### Permanent Pacific Time in British Columbia

The stored Canucks–Islanders UTC instant matched the NHL schedule. A live Vancouver browser rendered the old UTC−08 winter time. The site now uses British Columbia's year-round UTC−07 on runtimes with outdated time-zone data. The merged change passed 372 local unit and 127 desktop browser checks, plus hosted CI. Cloudflare version `76f19155-6c7f-40f9-ad69-8249f6704f0f` rendered Vancouver at 19:00 on January 5 and 20:00 on January 9. Los Angeles rendered the January 5 game at 18:00 and Edmonton rendered its January 7 game at 19:00. The existing UTC rows are unchanged. [Fix](https://github.com/AzharMoolla/SportsGameScheduler/pull/65) · [B.C. time rules](https://news.gov.bc.ca/releases/2026CITZ0009-001073) · [Canucks–Islanders](https://silbosports.com/events/a5c554c9-507c-4499-b24d-a35f4976d38b) · [Canucks–Panthers](https://silbosports.com/events/19dd6e86-ca37-4fc1-932f-4f5141653042)

The `notifications` edge bundle is active at version 20. An independent bundle read matched nine source files, with only the civil-time module updated from the previous deployed version. The 08:10 UTC notification schedule succeeded. No notification was sent for testing. The 08:13 UTC TheSportsDB run completed in about three seconds with 20 fetched observations, zero changes and success.

The operations runbook now lists the four actual backup UTC slots, the archive freshness policy and the older-result worker’s three-plus-one split, seven-day retry interval and 45-day age window. At 08:23 UTC GitHub still showed no run registered for the 04:17 slot. [Runbook update](https://github.com/AzharMoolla/SportsGameScheduler/pull/66)

The scheduled 09:13 UTC TheSportsDB run completed in 11 seconds with 265 observations and one changed row. The existing Phoenix Suns–Philadelphia 76ers event matches the NBA's December 30 19:00 Phoenix start, or December 31 02:00 UTC. A separate query counted one public canonical row at that time. The rolling database scheduler sample had 352 completions and zero failures. Recovery showed no incident or pending warning. The 04:17 backup slot still had no GitHub run at 09:08 UTC. [Official fixture](https://www.nba.com/suns/game/0022600474-sixers-vs-suns-phoenix-az-12-30-2026)

The building points for Rogers Place and Marchant Crane Centrium passed the isolated database test, including a same-name control and an idempotent repeat, and were applied to the two existing production venues. A fresh read confirmed both points and migration `20261229090600`. [Venue migration](https://github.com/AzharMoolla/SportsGameScheduler/pull/67)

At 09:20 UTC the refreshed Supabase dashboard reported 9.176 GB uncached egress of 5 GB, 2.518 GB log ingestion of 1 GB, 0.249 GB database size of 0.5 GB, and 45.699 GB log queries of 100 GB. Compared with the 07:24 dashboard read, egress rose 0.014 GB and log ingestion rose 0.002 GB. These are delayed, organization-level cycle totals. The billing cycle ends January 6. Supabase displays a conditional January 20 restriction date if the organization remains over quota.

The mailed December 24 operations failure corresponds to a fixture audit of 22,557 public source rows. Its hard finding was Jalisco–Yaquis de Obregon, which was still marked live. The two American Express golf rounds were quarantined findings. The baseball game now reads finished. The PGA Tour source is on season 2027, with its next normal check due December 29 at 12:13 UTC. The other two verified failure emails point to the December 27 email screenshot and header layout browser tests. Their subsequent fixes passed hosted CI. [Fixture audit failure](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/51522241525) · [Screenshot failure](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52128676916) · [Header failure](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52113647348)

The 03:27 UTC TV-listings job for December 29 processed 1,579 provider listings and refreshed 529 broadcast rows. The deployed version now looks up unique fixture IDs across all eight checked dates in one series of bounded requests. In a simulated eight-date replay, fixture lookups fell from eight to two while retaining 361 broadcast rows and one scoped Canadian watch destination. A simulated upstream rate limit kept the 91 rows from completed dates. A failed startup checkpoint prevented provider requests. The connector independently matched all four deployed files at active version 14, with token verification enabled. This is a replay measurement. The next natural production verification is December 30 at 03:27 UTC. [TV worker change](https://github.com/AzharMoolla/SportsGameScheduler/pull/68)

The 10:13 UTC TheSportsDB run completed in five seconds with 20 observations and zero changed rows. The existing Bellerive fixture remained scheduled during the organizer's innings-break observation. The exact public provider event lookup had a blank status and no score. The warm refresh retrieves upcoming fixtures. Its current data did establish the fixture identity and clock for the offline review. [Globe rehearsal](atlas-globe-data-contract.md#december-29-live-cricket-rehearsal)

The Ninja Stadium building point was applied once to its existing venue after hosted CI and an isolated PostgreSQL test. A fresh production read verified both coordinates, four linked public fixtures, and one migration history entry. [Venue point](https://github.com/AzharMoolla/SportsGameScheduler/pull/69)

A focused December 29 queue read confirmed the 00:57 reconciliation outcomes for handball provider ID 204158, basketball 514854 and hockey 448445. All three stored fixtures had November or early December starts and now read finished. The earlier aggregate's fourth item did not appear in the current time-scoped queue read.

A before-and-after read of public sport coverage returned the same 19 sport results and strict overall outcome. The old implementation issued 38 Supabase requests in 3.60 seconds. The batched implementation made one in 1.96 seconds. Decoded response bodies grew from 3,899 bytes to 5,858 bytes in that pair. The measured gains cover request count and elapsed time. Organization billing is tracked independently. [Coverage verification change](https://github.com/AzharMoolla/SportsGameScheduler/pull/70)

The darts warning corresponds to an active PDC championship with no current future rows in Silbo. The organizer confirms separate December 29–30 and January 1–3 sessions. The active TheSportsDB league target returned zero upcoming rows on December 28 and is due January 4 under its empty-schedule cadence. Direct event queries for the already stored December 27 and 28 competition days returned finished. These two source IDs each cover a full competition day and do not identify either of its individual sessions. [Organizer dates](https://store.pdc.tv/wcfaq) · [December 27 provider card](https://www.thesportsdb.com/event/2659998) · [December 28 provider card](https://www.thesportsdb.com/event/2659999)

After hosted CI and an isolated test, production migration `20261229103200` marked the two existing competition-day rows finished. A read confirmed both status changes and preserved date-only precision on the December 27 entry. The December 28 entry retained its stored time. The upcoming feed still had zero rows on its follow-up read. [Targeted reconciliation](https://github.com/AzharMoolla/SportsGameScheduler/pull/71)

A browser check of the private Discord QA route on December 29 redirected to the login prompt. The published search behavior has public RPC and signed-interaction test evidence. A live Discord autocomplete acceptance check still requires an authenticated test session. [Discord deployment and acceptance state](releases/2026-12-16-discord-and-operations-review.md#final-receipts)

A bounded queue read before the 12:57 run found 81 pending first checks and 132 due postponement checks in the age window. Thirteen pending and ten postponed records had no recorded attempts and were within three days of the archive deadline. Four handball and four basketball fixtures share their respective November 14 UTC date. The upcoming scheduled run retains its existing call cap.

The licensed provider returned `CANC` for the original Bahçeşehir–Monaco fixture and `FT` for three December 28 Primeira Liga fixtures. The EuroCup organizer confirms Bosna Sarajevo replaced Monaco before play. Production migration `20261229110700` reconciled those four exact existing rows. The deployed TheSportsDB hydrator recognizes the cancellation code in active version 37. A fresh bundle read matched all ten files with JWT verification enabled. The natural 11:13 UTC run succeeded with 412 observations and zero changed rows. [Fix](https://github.com/AzharMoolla/SportsGameScheduler/pull/72) · [EuroCup replacement notice](https://www.euroleaguebasketball.com/en/news/bosna-bh-telecom-sarajevo-replaces-as-monaco-in-the-2026-27-bkt-eurocup)

At 11:14 UTC the BBL organizer still showed the Hobart–Stars fixture in progress. The broadcaster’s scorecard was also live and showed an earlier moment in the chase. The provider’s public past-league endpoint returned one row for each of the four sampled leagues. Its BBL record had a blank result, and the other leagues’ single rows could not cover all unresolved fixtures. The guarded automatic fallback in review runs within the existing request budget and accepts a result only for the matching provider fixture and stored date or clock. [Organizer scorecard](https://www.cricket.com.au/matches/CA:40734) · [Bounded check](https://github.com/AzharMoolla/SportsGameScheduler/pull/73)

At 11:22 UTC the older-result fallback was deployed as TheSportsDB hydrator version 38. Production migration `20261229111300` provides a private claim and result receipt. An independent read matched all eleven bundle files, verified that anonymous clients cannot claim records, confirmed the backup reader can read the new table, and returned zero claims outside the two allotted hours. The regular refresh runs first. Recovery takes at most two claims at 01:13 or 13:13 UTC with existing budget and time remaining, for fixtures 36 hours to ten days old. Unconfirmed fixtures become eligible again after 36 hours. The first natural recovery window after deployment is 13:13 UTC. Its two leading preflight IDs were `2633091`, with a provider final, and `2655114`, with no provider terminal status. [Merged result fallback](https://github.com/AzharMoolla/SportsGameScheduler/pull/73)

The private backup archive remained verified and the alert state stayed clear at 11:19 UTC. GitHub still had no registered run for the 04:17 slot. The 11:17 slot had no run on its initial check. The 00:17 slot's 07:06 arrival had already independently verified the day’s archive. Native run registration and archive freshness are separate checks. [Backup workflow](https://github.com/AzharMoolla/silbo-recovery/actions/workflows/backup.yml)

## December 29 late-morning release

| Check | Observed result |
| --- | --- |
| Supabase scheduler | 352 successful and zero failed completed entries in the 24 hours ending at 11:55 UTC. The latest runtime receipt is distinct from hosted GitHub CI. |
| TheSportsDB | Version 40 deploys the verified postpone and cancellation values, bounded older-result checks, and normal near-event polling during sourced tournament windows. All 11 deployed files matched main. The active PDC window ends January 4 at 04:00 UTC. Automatic result recovery first runs naturally at 13:13 UTC. [Result recovery](https://github.com/AzharMoolla/SportsGameScheduler/pull/73) · [Window policy](https://github.com/AzharMoolla/SportsGameScheduler/pull/77) |
| Public teams | One PostgREST request now supplies team schedule metadata. Across nine replayed teams the ordered fixture payload matched, database requests fell from 17 to nine, and decoded response bodies fell from 60,106 to 50,952 bytes. The live Liverpool and Toronto Maple Leafs requests returned HTTP 200 with an initial cache miss and then a hit. Cloudflare version ec36cd9a-aa00-4627-94bc-5807d226b847. [Worker change](https://github.com/AzharMoolla/SportsGameScheduler/pull/75) |
| Reconciled data | Darts provider days 2941342 and 2941343 were restored with verified 12:30 UTC first-session times and source receipts retaining the later sessions. Cricket Australia and a second scorecard confirmed BBL Match 16 finished. Silbo kept the existing event, venue and 08:15 UTC clock. [Production evidence and changes](https://github.com/AzharMoolla/SportsGameScheduler/pull/76) |
| Backup | The verified 01:53 UTC archive was independently rechecked by the delayed 00:17 run at 07:06 UTC. The 04:17 and 11:17 native GitHub runs were still absent at 12:06 UTC. The independent 11:19 UTC incident read was clear. [Archive verification](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52469855137) |
| Alerts and CI | The latest failed GitHub repository jobs in the checked history relate to CI on December 27. The latest failed scheduled operations run was December 24 and stopped on fixture data health. The corrected branches and current main passed their later builds. [Recent main CI](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52515412079) |
| Indoor athletics calendar | Cloudflare version 05e7c0fd-52e7-47b0-ba57-e97b9ee4dbaf serves 81 federation IDs. The Luxembourg and Karlsruhe UIDs retain their original values and now give 15:00 UTC on January 17 and February 7. The other 79 entries retain date precision. The next ordinary Supabase calendar refresh is December 30 at 05:31 UTC, so the database still has the earlier date-only entries. [Calendar change](https://github.com/AzharMoolla/SportsGameScheduler/pull/78) · [Live calendar](https://silbosports.com/calendars/world-athletics-indoor-2027.ics) |

## Current Supabase usage

At 09:20 UTC on December 29 the organization dashboard showed **9.176 / 5 GB uncached egress**, **2.518 / 1 GB log ingestion**, and **0.249 / 0.5 GB database size**. Since the 07:24 check that was an increase of 0.014 GB egress and 0.002 GB log ingestion. The billing cycle ends January 6. The dashboard lists January 20 as the restriction date if the organization remains over the plan limits. These cumulative totals use hourly reporting. [Organization usage](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

The refreshed 12:14 UTC view showed **9.191 / 5 GB uncached egress**, **2.522 / 1 GB log ingestion**, and **0.249 / 0.5 GB database size**. Total log query usage was 45.699 / 100 GB. Since 09:20, reported egress increased by 0.015 GB and ingestion by 0.004 GB. The short observation remains subject to hourly reporting lag. [Organization usage](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

## December 29 12:13 UTC provider check

The first normal TheSportsDB run after the activity-window release succeeded with 502 observations and four changed rows. It checked both restored darts day IDs and retained their exact 12:30 UTC starts. The PDC target advanced its next check to 18:13 UTC under the active competition window. No January championship day IDs were present. The PGA Tour target became due eight seconds after this run began and remained due for the 13:13 UTC rotation.

## December 29 API-Sports write reduction

Version 21 became active at 12:32 UTC. It stages the original provider record once and uses a smaller second request to attach the canonical fixture. The RPC checks the staged timestamp and canonical provider identity before updating and is executable only by the service role. Existing cached replay keeps its raw source. The isolated database case verified that raw JSON and metadata survived, repeat attachment had no effect, and an older observation and mismatched identity were ignored.

All seven deployed files matched main. Hosted CI and 12 focused local tests passed. A sample of six real handball fixtures measured 7,095 bytes in the earlier second request and 1,480 in the replacement. The measurement covers request JSON. [Change and CI](https://github.com/AzharMoolla/SportsGameScheduler/pull/79)

Version 22 became active at 12:52 UTC. It keeps the compact source attachment and skips repeated team updates when the sport, name and kind match. An isolated database test confirmed stable IDs, media preservation through a real rename, and one identity when two concurrent imports observed a new team. A sample of 174 production hockey fixtures contained 347 distinct team observations. All matched the stored fields and were eligible to skip the write. All seven deployed files matched main. [Team write change](https://github.com/AzharMoolla/SportsGameScheduler/pull/80)

GitHub registered the December 29 backup's 04:17 slot at 12:32 UTC, eight hours and 15 minutes late. The job reconfirmed the overnight encrypted archive at 10.66 hours old and suppressed the routine alert under the current freshness policy. [Scheduled verification](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52521346001)

The 12:57 UTC API-Sports workflow returned HTTP 200 and completed at 12:57:46 UTC. All 21 provider operations succeeded, with 1,042 observations, one created event and 12 changed events in the normal import. A bounded read found 1,045 refreshed source rows with canonical association, raw evidence and the source query date present. The table counters recorded zero competitor inserts or updates between 12:54:59 and 12:58:01.

The separate older-fixture pass used four exact provider checks. Hockey ID `441427` was rescheduled to January 30 at 17:00 UTC on its existing event. Handball `199743` moved to finished. Handball `196859` remained unconfirmed and `193511` remains postponed under its retry policy.

Version 23 became active at 13:08 UTC. It writes an API-Sports fixture participant row when it is new or its role or position has changed. The database grant is service-only, and the writer preserves existing record IDs and excludes superseded or unrelated fixtures. An isolated PostgreSQL replay confirmed those cases. In the latest natural-cycle sample all 2,002 matching participant observations already had identical role and position. That sample measures eligible writes, before the release. All seven live files match main and JWT verification is enabled. The next natural run is 18:57 UTC. [Participant write change and CI](https://github.com/AzharMoolla/SportsGameScheduler/pull/81)

## December 29 13:13 UTC provider check

The scheduled TheSportsDB refresh succeeded at 13:13:50 UTC with 1,009 observations and 23 normal changes. It rotated the PGA Tour target and kept the first three American Express rounds date-only. Its provider final-round clock remains 17:30 UTC. The separate first natural older-result fallback attempted two exact snooker IDs. It marked the December 20 Scottish Open final (`2633091`) finished on its existing event and kept the December 21 Championship League day (`2655114`) as date-only and unconfirmed. Both attempts recorded a receipt, so the latter becomes eligible again after 36 hours. The fallback stays capped at two calls per eligible run.

Matchroom’s Group 1 results list 12 completed matches on December 21 and 12 on December 22, including Jackson Page’s 3–2 final win on day two. World Snooker Tour independently corroborates results on both days. At 13:26 UTC the two existing date-only Silbo rows moved to finished under migration `20261229132000`. Their UUIDs and precision stayed intact. Each has a Matchroom source and status-history entry. The earlier unconfirmed TheSportsDB receipt remains an accurate record of what that provider returned. [Merged change](https://github.com/AzharMoolla/SportsGameScheduler/pull/82) · [Matchroom results](https://championshipleaguesnooker.co.uk/invitational/2027-championship-league-snooker-invitational/group-1/)

## December 29 API-Sports checks before archive

API-Sports hydrator version 24 became active at 13:55 UTC. Its seven deployed files match main and JWT verification remains enabled. Migration 20261229134700 installs four intermediary checks at 03:57, 09:57, 15:57 and 21:57 UTC. The dispatcher requires a due fixture within 3 hours and 10 minutes of the 45-day archive cutoff. It claims up to four existing provider identities, respects leases and retry limits, and reserves budget for the remaining normal cycles. The public claim is service-role only. The isolated database verified oldest-first ordering, repeat safety and zero dispatch with an empty queue or exhausted headroom. [Merged change](https://github.com/AzharMoolla/SportsGameScheduler/pull/83) · [Main CI](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52535525159)

The single production verification used dispatch receipt 35289 at 13:56 UTC and returned HTTP 200. Four basketball fixtures kept their existing canonical IDs. API-Sports moved 510166 to March 17 at 19:00 UTC and confirmed 515027 finished with a November 16 clock. Basketball 510168 remains postponed and 520994 remains scheduled with fresh provider evidence. The latter has two attempts; the provider response did not supply a final result. Handball 196638 and basketball 534989 had later cutoffs and remained in the queue for the first scheduled 15:57 UTC run. The first ordinary API-Sports pass after the participant update is 18:57 UTC.

A bounded storage check at 13:34 UTC measured 74,981,376 bytes in the provider source table including indexes. The API-Sports raw column used 38,483,316 bytes across 36,473 observations, with 22,219 observations older than 30 days. These figures describe stored data. They provide a retention sizing baseline and do not measure the billed monthly egress or log volume. Evidence retention and restore requirements remain open before any age-based cleanup.

## December 29 afternoon health and usage

The 14:13 UTC TheSportsDB pass completed at 14:13:18 UTC with 584 observations and one changed event. The rolling 24-hour scheduler check at 14:18 UTC had 352 completed runs and zero failures. The independent backup alert control had no incident or pending reason. Its last alert was the December 21 recovery notice.

At 14:14 UTC the organization usage page showed **9.198 / 5 GB uncached egress**, **2.524 / 1 GB log ingestion**, **0.249 / 0.5 GB database size**, **46.418 / 100 GB log queries** and **10,846 / 500,000 Edge Function invocations**. Since 12:14 UTC the reported cumulative egress increased 0.007 GB and log ingestion increased 0.002 GB. The dashboard updates these totals hourly. The billing cycle ends January 6 and the conditional restriction date is January 20. [Supabase usage](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

At the 14:25 UTC workflow check, GitHub had no registered run for the December 29 11:17 backup or 13:23 social slot. The backup checked at 12:32 UTC still traced to the authenticated encrypted archive verified at 01:53 UTC. The public Bluesky feed independently showed December 28 at 23:28 UTC as its latest entry. The December 28 X publication has its workflow and public post receipts above. GitHub documents that scheduled-workflow dispatch can be delayed or dropped. The absence of a run and the health of the last completed run describe different parts of the system. [Backup verification](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52521346001) · [Social workflow](https://github.com/AzharMoolla/SportsGameScheduler/actions/workflows/silbo-buffer-drafts.yml) · [GitHub schedule behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)

## December 30 recovery incident and usage

The 09:13 UTC regular run completed on hydration dispatcher version 13 and TheSportsDB hydrator version 41. Both function logs and the stored receipt returned success. The worker used three provider calls and fetched 36 observations with zero changes. Four separately verified older records stayed on their original IDs. North Dakota beat SIUE 83–78 in overtime, Rehovot beat Beer Sheva 32–30, UNLV–Montana State was cancelled, and Leipzig–Rostock moved to February 9 at 19:00 CET. [Dispatcher](https://github.com/AzharMoolla/SportsGameScheduler/pull/95) · [Fixture corrections](https://github.com/AzharMoolla/SportsGameScheduler/pull/96)

The hydration check compared scheduler results with completed worker receipts. All seven days of successful replies from allowlisted workers had an explicit success field. Dispatcher version 13 now requires that field and waits for a saved receipt before it reports success. The same ticket check rejected a request without a ticket. [Dispatcher change](https://github.com/AzharMoolla/SportsGameScheduler/pull/95)

A matched-hour log comparison found 56 upstream activity reads and 50,746 returned rows before the cache release at 05:30–06:30 UTC, and seven reads and 6,371 returned rows at 08:00–09:00 UTC. Traffic can differ between periods, and the responses did not report content lengths. Use the billing meter for actual egress. Recovery monitor requests returned HTTP 200 at 06:47, 07:47 and 08:47 UTC. [Activity change](https://github.com/AzharMoolla/SportsGameScheduler/pull/85)

GitHub registered the December 29 11:17 UTC backup at 18:48 UTC and the 18:17 UTC slot at 23:35 UTC. Both runs found the existing daily archive. GitHub had registered neither of the first two December 30 slots when the independent monitor reported a stale archive at 04:47 UTC. The manual workflow completed at 05:55 UTC and stored and verified the new 28.6 MB encrypted archive. The monitor confirmed recovery at 05:55 UTC. The 22:17 UTC native retry is back in service. A separate Cloudflare dispatch is under review with a 22-hour threshold before the 26-hour alert and requires a repository-scoped GitHub App installation. [Manual recovery](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52690382742) · [Native retry](https://github.com/AzharMoolla/silbo-recovery/pull/3) · [Independent dispatch change](https://github.com/AzharMoolla/SportsGameScheduler/pull/84)

GitHub registered the December 29 13:23 UTC social run at 20:50 UTC. It published the roundup to both channels at 20:53 UTC. The later run completed after both deliveries were already confirmed. [Publishing workflow](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52611074621) · [X](https://twitter.com/SilboSports/status/2138015637398057293) · [Bluesky](https://bsky.app/profile/did:plc:sa7aknm6c56d2pvrok44bh3v/post/3n5tjyisven2e)

The rolling database scheduler check around 05:53 UTC had 355 successful runs. The first December 29 intermediary API-Sports check resolved handball 196638 and basketball 534989 as finished under their existing identifiers. On December 30 the 05:31 UTC calendar check updated the existing Luxembourg and Karlsruhe indoor meetings with confirmed 15:00 UTC times. The WTA and Australian summer tennis feeds reported no changes.

Around 06:00 UTC, organization usage reached **9.589 / 5 GB uncached egress** and **2.554 / 1 GB log ingestion**. These increased by 0.391 GB and 0.030 GB respectively since the December 29 14:14 UTC reading. Database size was 0.250 / 0.5 GB, log queries 46.418 / 100 GB and Edge invocations 10,920 / 500,000. The organization meter measures usage across its services. The backup timing incident and the usage overage have separate evidence. [Supabase usage](https://supabase.com/dashboard/org/ottsqmypdidmrzhddkmr/usage)

The 05:00–06:00 UTC gateway sample had 612 entries. The sport activity query accounted for 82 requests and 74,322 returned rows. Its shared query also runs in signed-in sessions, whose authorization bypasses the public Worker cache. The targeted change gives that public query a session-free client and tests that requests keep their pagination and use only the publishable key on direct fallback. The gateway records response sizes too sparsely to attribute billed egress. Compare a like-hour row and request sample after deployment, then check the organization's hourly meters for the longer trend. [Cache change](https://github.com/AzharMoolla/SportsGameScheduler/pull/85)

The 00:17 UTC native backup finally registered at 06:24 UTC and verified the existing archive. At 06:33 UTC the independent Cloudflare fallback was enabled on deployment 4c36ee99-65d7-4e54-96e8-8fe6bfd4faba. The private GitHub App installation was verified to have Actions write and metadata read on the recovery repository alone. A controlled test used the merged dispatch code and real installation credentials with a simulated missing archive and a local checkpoint. GitHub accepted the request and the private workflow confirmed the current archive healthy. This test did not exercise an automatically eligible production cron or create another archive. [Native run](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52694416086) · [App dispatch test](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52695611230)

The public app cache fix also became live on December 30, deployment fe5bcf91-00c9-482a-8a89-d60322aae945. The deployed client bundle contains the anonymous schedule client and production served a repeated small event query from cache on the second request. The production egress trend still needs a comparable usage observation. The hosted checks passed for the backup, cache and global-search test changes. [Public cache fix](https://github.com/AzharMoolla/SportsGameScheduler/pull/85) · [Search CI repair](https://github.com/AzharMoolla/SportsGameScheduler/pull/86)

The following rolling day had 355 successful database cron runs. The 06:57 API-Sports refresh, 06:47 cleanup and 07:13 TheSportsDB refresh each succeeded. The dashboard snapshot around 07:24 UTC showed 9.608 GB uncached egress and 2.556 GB log ingestion. The first 40 fully post-deploy minutes contributed six upstream sport-activity requests and 5,376 returned rows. [Monthly cost estimate and refresh assumptions](atlas-monthly-operating-cost.md)

The first hourly recovery check after activation reached the alert function at 06:47 UTC and returned HTTP 200. The archive was fresh and the GitHub workflow list showed no new dispatch. The first threshold-triggered production run still awaits an eligible archive. In the latest rolling day the fixture queue recorded 11 resolved outcomes and six archived as unconfirmed. At the sample time no fixture qualified for an additional before-archive retry.

The first result migration preflight rolled back after a duplicate check treated two Pensacola–Athens games on different Florida evenings as the same fixture day. The corrected check uses the venue timezone. The production readback confirmed Pensacola 1–5 Athens on the original December 27 ID, Dunajská Streda 29–23 Plzeň on the corrected November 21 date, and the postponed Rotweiss Thun–Herzogenbuchsee fixture scheduled for January 14 at 19:00 UTC under the original ID. The three reconciliation outcomes are resolved and both migration versions are recorded. [Result and schedule changes](https://github.com/AzharMoolla/SportsGameScheduler/pull/87) · [Venue-date correction](https://github.com/AzharMoolla/SportsGameScheduler/pull/89)

API-Sports hydrator version 25 reuses sport and league records within a single refresh invocation. It retains separate provider fixture queries and unchanged release limits. The pre-change 06:40–07:40 sample had 21 league reads returning 1,102 rows. Deno tests covered the newly created league case and the next-date reuse. The deployed function requires JWT and the anonymous probe returned 401. A scheduled worker receipt is still required for production traffic validation. [Catalogue cache change](https://github.com/AzharMoolla/SportsGameScheduler/pull/88)

The November 14 Portland–Long Beach State postponement and November 28 result were two IDs for the same fixture. Both schools identified the replacement date. Migration `20261230075000` linked the former ID to the existing 104–53 final, retained the original source in the identity review and resolved the older queue row. The independent production read confirmed one identity review and one migration ledger record. [Merged change](https://github.com/AzharMoolla/SportsGameScheduler/pull/90) · [Official reschedule](https://portlandpilots.com/news/2026/11/18/womens-basketball-reschedules-matchup-against-long-beach-state.aspx)

UC Irvine confirmed its November 15 game moved to November 16. Eastern Washington then cancelled it as a no-contest because of a power outage. Migration `20261230081000` retains the original ID, records both clocks and closes the queue row. The production read confirmed the no-contest on the original record. Cornell–UNC Greensboro still has a postponement with no makeup time in the checked school schedules. [Merged change](https://github.com/AzharMoolla/SportsGameScheduler/pull/91) · [Eastern Washington notice](https://goeags.com/news/2026/11/16/eastern-washington-womens-basketball-game-against-uc-irvine-canceled-due-to-power-outage.aspx) · [Cornell calendar](https://cornellbigred.com/schedule.aspx?path=mbball&season=2026-27)

Flooding moved the December 4 Hapoel Kiryat Ono–Maccabi Tel Aviv fixture to December 6 and changed the home team. Production migrations `20261230081600` and `20261230081700` kept the original Silbo ID, applied the 33–32 Maccabi result at 18:30 UTC, corrected home and away roles, and resolved the queue entry. An isolated replay confirmed a stale participant update cannot reverse an officially certified result’s roles. Production verification confirmed the roles, result, source and migration records. [Merged change](https://github.com/AzharMoolla/SportsGameScheduler/pull/92) · [Federation postponement notice](https://handballisr.co.il/news.asp?id=36517) · [Federation result schedule](https://handballisr.co.il/team.asp?TId=5&cYear=2027)

The Polish handball federation moved Gdańsk–Jeziorak to January 16 and lists a placeholder time. Migration `20261230082100` updated the original Silbo event at date-only precision and closed the stale queue record. The confirmed day remains available in the official source window for future clock checks. [Merged change](https://github.com/AzharMoolla/SportsGameScheduler/pull/93) · [Federation match card](https://rozgrywki.zprp.pl/index.php?Mecz=207679&Rozgrywki=12016&Sezon=195)

The scheduled 09:35 UTC future-season refresh saved a successful worker receipt
after one provider call, 15 observations and zero changes. The rolling
database scheduler snapshot recorded 355 successes and zero failures. The
09:47 UTC Cloudflare recovery check returned HTTP 200 while the 05:55 UTC
encrypted archive was still fresh. This was the fourth consecutive hourly
success after activation. The new runbook records which receipt to check when
a GitHub slot registers late. [Operations runbook update](https://github.com/AzharMoolla/SportsGameScheduler/pull/98)

Migration `20261230094000` applied two league-confirmed outcomes. The original
Mayagüez–Carolina event now shows Carolina's 6–4 win on December 2 in Puerto
Rico at the announced 19:21 AST. Massy–Draguignan retains its November 13 ID
and shows the league cancellation. Both queue records are resolved and have
official source links. The local SQL check rejected a matching event on the
same venue day and rerunning the migration did not duplicate either update.
[Merged correction](https://github.com/AzharMoolla/SportsGameScheduler/pull/97) · [LBPRC result](https://ligapr.com/noticias/diaz-sella-el-triunfo-de-carolina) · [LNH round programme](https://www.lnh.fr/medias/shares/cp-lnh-les-enjeux-de-la-10e-journee-daikin-starligue-et-proligue_6ab4fe303d510ace.pdf#page=2)

The 09:57 UTC expiring-fixture check recorded success with zero eligible
fixtures. It made no worker request. The 09:56 sample found 642 public events
starting within 48 hours, all checked in the preceding 48 hours.

The December 30 World Athletics source check joined the official indoor
calendar's 81 competition IDs to 81 distinct existing production events.
Seventy-nine are date-only. The two verified meeting starts remain Luxembourg
and Karlsruhe. Liévin already has the corrected February 10 date. The official
calendar target last succeeded at 05:31 UTC with zero failures and has its
next check scheduled for December 31 around 05:31 UTC. No additional
production fixture rows were needed. [Indoor Tour receipt](atlas-world-athletics-indoor-2027-bundle.json)

The 10:47 UTC Cloudflare recovery check reached the alert endpoint at
10:47:44 UTC and returned HTTP 200. It was the fifth consecutive hourly
success after activation. The backup workflow list still showed the healthy
05:55 UTC archive and the controlled check. The first naturally eligible
dispatch continues to depend on archive age.

Migration `20261230104500` reconciled the two original November 17 Cuban
National Series IDs. Pinar del Río won 4–2 in game 273. Sancti Spíritus won
10–6 in game 279, with the November 18 continuation at 10:30 Havana time
recorded separately from the original slot. A SQL replay wrote zero more
rows, and the conflict test left both candidates open. Production readback
confirmed the two resolved queue entries and retained the next day's
separate 4–2 and 5–3 finals. [Merged correction](https://github.com/AzharMoolla/SportsGameScheduler/pull/99) · [Game 273](https://www.baseballdecuba.com/content/files/2026/11/BEIM_Box-Score-Juego-273.pdf) · [Game 279](https://www.baseballdecuba.com/content/files/2026/11/BEIM_Box-Score-Juego-279.pdf)

Las Tunas–Holguín (November 22) was suspended with Holguín leading 3–0
in the third inning. An official ruling or continuation result remains open.
The Romanian hockey federation confirms a November 13 Csíkszereda–Steaua
final, while a public event page lists the same teams on November 17 and the
federation's weekly report has only another pairing at that slot. Evidence
linking the November 17 record to the November 13 game is still missing.
[Cuban round report](https://www.baseballdecuba.com/pinar-del-rio-asegura-su-boleto-a-la-postemporada-en-una-jornada-de-tres-nocauts/) · [Romanian federation results](https://frhg.ro/championships/championship-0) · [Federation weekly schedule](https://frhg.ro/news/one-news-262)

The November head-to-head table records four completed Las Tunas–Holguín games, all won by Las Tunas. The November 22 rain suspension has no recorded final. Silbo holds the exact provider row pending a federation ruling or resumption record. [Head-to-head table](https://www.beisbolencuba.com/series/serie-nacional-beisbol-2026-2027/clasificatoria/tabla-enfrentamientos) · [Regular stage close](https://www.jit.cu/huracanes-y-tigres-ultimos-clasificados-a-postemporada/)

December 30 evening verification found all 12 latest completed hydration requests successful. The four scheduled API-Sports cycles each processed four reconciliation attempts and returned 14 confirmations or reschedules plus two unconfirmed results. Four eligible public rows were still pending with zero attempts. Las Tunas–Holguín and three Colombian LPB rows remain under exact-evidence review. Two obsolete Thailand group fixtures were cancelled after the federation replaced the original draw. A production read verified the separate December 1 placement fixture remained finished. [Thailand correction and main CI](https://github.com/AzharMoolla/SportsGameScheduler/pull/123)

The recovery archive was written at 05:55 UTC. The delayed native retry confirmed that today's immutable set already existed. X and Bluesky delivered the roundup after the delayed 20:18 UTC start. The later slot completed its plan without sending a duplicate. [Archive run](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52690382742) · [Social delivery](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52832032201) · [Social retry](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52856525321)

The later December 30 recovery schedule verified the existing archive at 23:37 UTC. Its dump and upload steps were skipped and the archive verification passed. The concurrent operations run passed strict live-data verification. December 31's 00:00 notifications job and 00:13 provider hydration also succeeded. The recovery alert row showed no pending incident at 00:12 UTC. [Recovery verification](https://github.com/AzharMoolla/silbo-recovery/actions/runs/52863425668) · [Operations verification](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/52863449170)

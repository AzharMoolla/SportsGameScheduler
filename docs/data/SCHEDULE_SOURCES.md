# Master schedule source directory

Generated from `schedule-sources.json`. Edit that registry, then run `node scripts/operations/source-watch.mjs --catalog`.

This is a growing destination register, not a claim of complete coverage of every league/team. Unmapped competitionIds/teamIds remain explicit. Legacy candidate lists are historical research; this is the current operational index.

## Monitoring and promotion

- Daily rotating job: at most 12 destinations per run / 24 HTTP requests per UTC day; one destination per origin per run. Each destination has a 168-hour minimum interval.
- robots.txt is checked first. Disallowed pages, crawl delays requiring review, redirects, authentication and unavailable robots policies stop the page check. No bypass, fan login, JavaScript rendering or recursive crawl.
- Conditional ETag/Last-Modified downloads, 2 MB response limit, 20-second timeouts, failure backoff and Retry-After. Retained state is required; missing state fails closed.
- Reports retain hashes and HTTP metadata, not copied pages. A changed page may reflect navigation/advertising; it is not proof of a fixture change.
- Daily budgets depend on retained runner state. A run killed before its cache upload can lose the latest counters; reconcile interrupted runs before manually retrying. This is a low-volume page monitor, not a durable billing or publishing ledger.
- New destinations are added through reviewed Git changes. robots permission and public calendar subscription do not establish commercial redistribution rights.
- Promote only after rights, timezone/DST, stable IDs, cancellation semantics, sample completeness and canonical duplicate checks pass. Existing approved ingestion jobs retain their own faster cadences.
- One-time season releases and framework calendars are evidence, not necessarily the current match schedule. Review links and season rollover before using them as backups.

## Destination index

Registered destinations: 72. Monitoring candidates: 51.

### soccer

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [English Premier League](https://pl.ecal.com/) | competition | review_required | 168 hours minimum |
| [Arsenal](https://www.arsenal.com/calendar) | team | review_required | 168 hours minimum |
| [Liverpool FC](https://liverpoolfc.ecal.com/) | team | review_required | 168 hours minimum |
| [openfootball / football.db](https://github.com/openfootball) | catalog | review_required | Reference only |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |

### basketball

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [NBA](https://nba.ecal.com/) | competition | review_required | 168 hours minimum |
| [Boston Celtics](https://www.nba.com/celtics/schedule/download) | team | review_required | 168 hours minimum |
| [SportsDataverse](https://www.sportsdataverse.org/) | catalog | review_required | Reference only |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [Basketligaen schedule](https://www.basketligaen.dk/game-schedule) | competition | review_required | 168 hours minimum |
| [Basketligaen official calendar](https://basketligaen.ecal.com/) | competition | review_required | 168 hours minimum |
| [German ProA and ProB official schedule release](https://www.2basketballbundesliga.de/spielplan-2026-27-der-barmer-2-basketball-bundesliga-veroeffentlicht/) | competition | review_required | 168 hours minimum |

### american_football

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [NFL](https://www.patriots.com/schedule/schedule-sync) | competition | review_required | 168 hours minimum |
| [SportsDataverse](https://www.sportsdataverse.org/) | catalog | review_required | Reference only |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |

### hockey

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [NHL](https://nhl.ecal.com/) | competition | review_required | 168 hours minimum |
| [NHL team schedule pages](https://www.nhl.com/devils/team/schedule/download-print-sync) | competition | review_required | 168 hours minimum |
| [SportsDataverse](https://www.sportsdataverse.org/) | catalog | review_required | Reference only |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [Metal Ligaen official season schedule](https://metalligaen.dk/nyheder/metal-ligaen-2026-27-her-er-forste-udgave-af-kampprogrammet/) | competition | review_required | 168 hours minimum |
| [Rodovre Mighty Bulls schedule/calendar](https://mightybulls.dk/kampe/metal-ligaen-2026-27/) | team | review_required | 168 hours minimum |
| [Swiss National League schedule/calendar](https://www.nationalleague.ch/page/modus-spielplan) | competition | review_required | 168 hours minimum |
| [SC Bern official calendar](https://www.scb.ch/national-league/saison/spielplan/) | team | review_required | 168 hours minimum |
| [Alps Hockey League season framework](https://www.alps.hockey/images/downloads/AlpsHL2627_Setting_Schedule.pdf) | competition | review_required | 168 hours minimum |

### tennis

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [WTA tournament calendar](https://www.wtatennis.com/tournaments?status=all&year=2027) | competition | active_date_calendar | 168 hours minimum |
| [Australian summer tennis](https://ausopen.com/articles/news/australian-summer-tennis-calendar-locked-2027) | competition | active_date_calendar | 168 hours minimum |

### golf

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [PGA Tour schedule](https://www.pgatour.com/schedule) | competition | review_required | 168 hours minimum |

### motorsport

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [Formula 1](https://calendar.formula1.com/) | competition | review_required | 168 hours minimum |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [OpenF1 API docs](https://openf1.org/docs/) | competition | review_required | Reference only |

### combat_sports

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [API-Sports MMA](https://api-sports.io/documentation/mma/v1) | catalog | review_required | Reference only |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [SportsDataIO MMA/UFC API](https://sportsdata.io/mma-ufc-api) | catalog | review_required | Reference only |
| [SportsDataIO MMA workflow guide](https://sportsdata.io/developers/workflow-guide/mma) | catalog | review_required | Reference only |
| [Sportradar MMA marketplace](https://marketplace.sportradar.com/products/652fc88991cb7d6acdef2532) | catalog | review_required | Reference only |
| [The Odds API MMA/UFC odds](https://the-odds-api.com/sports/mma-ufc-odds.html) | catalog | review_required | Reference only |

**Gap: no reviewed schedule-page/feed candidate recorded for this sport yet.**

### athletics

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [World Athletics Calendar](https://worldathletics.org/competition/calendar-results) | catalog | review_required | Reference only |
| [OpenTrack](https://opentrack.run/) | catalog | review_required | Reference only |
| [TFRRS](https://www.tfrrs.org/) | catalog | review_required | Reference only |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [Diamond League](https://www.diamondleague.com/calendar/) | competition | active_date_calendar | 168 hours minimum |
| [World Athletics Indoor Tour](https://worldathletics.org/competitions/world-athletics-indoor-tour) | competition | active_date_calendar | 168 hours minimum |

### olympic_sports

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [LA28 official schedule directory](https://la28.org/en/games-plan.html) | competition | review_required | 168 hours minimum |

### baseball

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [MLB](https://mlb.ecal.com/) | competition | review_required | 168 hours minimum |
| [MLB team-by-team schedules](https://www.mlb.com/schedule/team-by-team) | competition | review_required | 168 hours minimum |
| [SportsDataverse](https://www.sportsdataverse.org/) | catalog | review_required | Reference only |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |

### cricket

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [Cricsheet](https://cricsheet.org/) | catalog | review_required | Reference only |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [ICC official ECAL fixture list](https://icc.ecal.com/) | competition | review_required | 168 hours minimum |

### rugby

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [rugby-data-api](https://github.com/punkstar/rugby-data-api) | catalog | review_required | Reference only |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [Six Nations official ECAL calendar](https://sixnationsrugby.ecal.com/) | competition | review_required | 168 hours minimum |
| [Six Nations article confirming ECAL sync across competitions](https://www.sixnationsrugby.com/en/m6n/news/dont-miss-a-moment-add-fixtures-to-your-calendar) | competition | review_required | Reference only |
| [RugbyFixture free iCalendar feeds](https://www.rugbyfixture.com/) | competition | review_required | 168 hours minimum |
| [Six Nations RugbyFixture feed page](https://www.rugbyfixture.com/league/six-nations) | competition | review_required | 168 hours minimum |

### volleyball

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [Volleyball World/VBTV ECAL support](https://support.volleyballworld.com/hc/en-us/articles/25650979049628-What-is-ECAL) | competition | review_required | Reference only |
| [Volleyball World calendar](https://calendar.volleyballworld.com/) | competition | review_required | 168 hours minimum |

### handball

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [EHF calendar](https://www.eurohandball.com/en/calendar/) | competition | review_required | 168 hours minimum |

### cycling

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [UCI road calendar](https://www.uci.org/calendar/road/2ruOnavHX0dMGTCRozdYAU?tab=calendar-upcoming) | competition | review_required | 168 hours minimum |

### snooker

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [snooker.org API](https://api.snooker.org/) | catalog | review_required | Reference only |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [WST calendar download note](https://www.wst.tv/news/2025/october/06/download-our-calendar-to-your-device/) | competition | review_required | Reference only |
| [CalenGoo/Snooker.org iCalendar](https://calengoo.de/snooker/snooker.html) | competition | review_required | 168 hours minimum |

### darts

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [PDC ECAL launch note](https://ecal.com/pdc-launches-ecalendar/) | competition | review_required | Reference only |
| [PDC official calendar](https://www.pdc.tv/calendar/) | competition | review_required | 168 hours minimum |

### badminton

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [BWF World Tour calendar](https://bwfworldtour.bwfbadminton.com/calendar/) | competition | review_required | 168 hours minimum |
| [BWF corporate calendar](https://corporate.bwfbadminton.com/events/calendar/) | competition | review_required | 168 hours minimum |

### table_tennis

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [World Table Tennis events](https://www.worldtabletennis.com/eventslist) | competition | review_required | 168 hours minimum |
| [World Table Tennis calendar](https://www.worldtabletennis.com/events_calendar) | competition | review_required | 168 hours minimum |
| [ITTF tournaments](https://www.ittf.com/tournaments/) | competition | review_required | 168 hours minimum |

### squash

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [PSA Squash Tour tournaments](https://www.psasquashtour.com/tournaments/) | competition | review_required | 168 hours minimum |
| [SquashTV schedule](https://www.squash.tv/schedule/) | competition | review_required | 168 hours minimum |

### netball

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [Netball Super League fixtures/results](https://www.netballsl.com/fixtures-and-results/) | competition | review_required | 168 hours minimum |
| [Netball Australia fixtures](https://netball.com.au/fixture) | competition | review_required | 168 hours minimum |

### field_hockey

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [FIH Pro League schedule](https://www.fih.hockey/events/fih-pro-league/schedule-fixtures-results) | competition | review_required | 168 hours minimum |

### water_polo

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [World Aquatics water polo calendar](https://www.worldaquatics.com/water-polo/calendar) | competition | review_required | 168 hours minimum |

### lacrosse

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [Premier Lacrosse League schedule](https://premierlacrosseleague.com/schedule) | competition | review_required | 168 hours minimum |
| [World Lacrosse events](https://worldlacrosse.sport/events/) | competition | review_required | 168 hours minimum |

### softball

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [AUSL schedule](https://theausl.com/schedule/) | competition | review_required | 168 hours minimum |
| [AU/AUX Softball schedule](https://auprosports.com/aux-softball/schedule/) | competition | review_required | 168 hours minimum |
| [WBSC softball events](https://www.wbsc.org/en/disciplines/softball) | competition | review_required | 168 hours minimum |

### esports

| Destination | Scope | State | Periodic check |
| --- | --- | --- | --- |
| [TheSportsDB](https://www.thesportsdb.com/) | catalog | review_required | Reference only |
| [Riot official esports data](https://riotesportsdata.com/en-us/) | catalog | review_required | Reference only |
| [HLTV Counter-Strike events](https://www.hltv.org/events) | competition | review_required | 168 hours minimum |
| [Liquipedia API](https://liquipedia.net/api) | competition | review_required | Reference only |

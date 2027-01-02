# Sports and competition audience baseline

This research snapshot was updated on 30 December 2026. It establishes audience
baselines for daily social selection and future sport-family, market and
lesser-followed breakdowns. The live publisher still uses its existing selector.

## Query the audience rankings

Run `node scripts/atlas/audience-cohort-ranks.mjs MX` for the Mexico research rankings, or omit the market to see every ranked group. Each result names the metric, scope and original source. The query reads the same ledger as the tracker. Ties keep the same rank. A poll with published places and no percentages retains its original order and empty values. If part of a group lacks figures or published places, the affected labels appear separately. Single observations stay available in the ledger as context.

Only observations with a documented comparison group can appear together. A market filter never borrows a result from another market. Group membership does not make the observation suitable for a current daily post. For lower-audience editorial examples, describe the bottom of the named sample and its metric. [Audience ledger](data/atlas-popularity.json)

## First usable rankings

The seed ledger is `docs/data/atlas-popularity.json`. GWI's August 2025 article gives an 18-market survey view: soccer 49%, basketball about 40%, swimming/badminton 31%, table tennis 29%, gymnastics 25%, athletics 24%, boxing 23%. Volleyball and tennis are described only approximately, with different denominator wording; preserve that uncertainty rather than invent exact scores. These are interest/following/watch indicators from a sampled population, not billions of unique worldwide viewers. This is a partial ranking among collected records, not an exhaustive world top ten.

The same article supplies initial country-specific ordering: Canada hockey 58, American football 33, basketball/soccer 32, baseball 31; US American football 65, basketball/baseball 46. Denominator and panel details need checking against the underlying study before claiming population-wide estimates. Nielsen separately reports global soccer fandom at 51%; keep that as corroboration rather than averaging it into GWI.

For competitions, seed observations include Premier League, F1, NFL, NBA and ICC Men's Cricket World Cup. A reported fanbase estimate, per-telecast audience and total viewing minutes are separate metric families. The World Cup is a tournament and F1 a series; neither is relabelled a domestic league. An all-league global numeric order is not established by this pass.

The December 27 update adds scoped television measurements for the World Baseball
Classic and Netball World Cup finals, a Nokia Arena attendance count for the Floorball
World Championships final, and historical Yle playback starts for the Mölkky finals.
The latter two use their own units. They support edition-level reporting and leave sport
and league rank unknown when comparable evidence is missing. [Evidence ledger](data/atlas-popularity.json)

The December 28 update adds twelve observations and three bounded comparisons.
Use each order only for the named measurement and broadcasts.

The December 30 additions keep Dutch Korfbal League viewing hours and three Austrian Olympic snowboard cross TV measures as standalone historical observations. KNKV recorded 263,363 viewing hours for the 2023–24 season. ORF reported 302,000 average viewers, a 351,000 peak and 36% share for its February 12, 2026 men’s programme. Each uses its own metric and date. No comparative or daily-selection rank follows from these records. [KNKV annual figures](https://magazine.korfbal.nl/jaarverslag_2023-2024/jaarcijfers-2023-2024.html) · [ORF release](https://www.ots.at/presseaussendung/OTS_20260213_OTS0049/olympia-26-im-orf-bis-zu-717000-sahen-medaillen-regen-fuer-oesterreich)

Astro reports 3.8 million live TV viewers and 280,000 digital views for the 2024 Malaysia Open. L’Équipe reports 17 million cumulative reach and a 504,000-viewer daily recap average for the 2026 Dakar. Matchroom reported about seven million Facebook plays for the 2021 Championship League Pool. These are five individual historical observations. [Astro](https://astromedia.com.my/wp-content/uploads/2024/07/Astro-Group-Update-Q1FY2025_updated.pdf#page=36) · [L’Équipe](https://www.lequipe.fr/Medias/Actualites/Succes-d-audience-pour-le-dakar-2026-sur-la-chaine-l-equipe/1635346) · [Matchroom](https://worldnineballtour.com/news/huge-numbers-tune-in-for-predator-championship-league-pool/)

| Cohort | Observed audience order |
| --- | --- |
| Malaysian Kantar DTAM Astro TV viewers, three 2024 badminton editions | All England Open 4.2 million, Malaysia Open 3.8 million and Victor China Open 3.0 million. The broadcaster reports these selected editions with different schedule lengths. [Astro slide 36](https://astromedia.com.my/wp-content/uploads/2024/07/Astro-Group-Update-Q1FY2025_updated.pdf#page=36) |
| Canadian Numeris unduplicated TV reach, 2026 curling editions | Brier 5.205 million, Scotties 5.088 million, men's worlds 4.756 million, women's worlds 4.176 million. The domestic and world editions carried different round-robin schedules. [Curling Canada, p. 17](https://www.curling.ca/wp-content/uploads/2026/10/CC_AnnualReport.ENG_.FINAL3_.pdf#page=17) |
| UK Barb ITV/STV network TV-set peak, two 2026 World Cup matches | England–Norway 16.8 million, England–Croatia 15.3 million. The measure includes live viewing and same-day playback on TV sets. [Ofcom, p. 39](https://www.ofcom.org.uk/siteassets/resources/documents/research-and-data/multi-sector/media-nations/2026/media-nations-2026-uk-report.pdf?v=423157#page=39) |
| UK Barb BBC network TV-set peak, two 2026 World Cup matches | England–Argentina 21.5 million, England–Mexico 7.9 million, with the BBC network's own TV-set coverage. [Ofcom, p. 39](https://www.ofcom.org.uk/siteassets/resources/documents/research-and-data/multi-sector/media-nations/2026/media-nations-2026-uk-report.pdf?v=423157#page=39) |

Bell's preliminary estimates for the Grey Cup and Super Bowl use different
reported windows. World Snooker Tour's Masters and World Championship
figures differ in broadcaster mix and session coverage. All four remain
unranked. [Grey Cup](https://www.bellmedia.ca/the-lede/press/the-113th-grey-cup-captivates-canada-reaching-10-7-million-unique-viewers-across-tsn-ctv-crave-and-rds/) ·
[Super Bowl LX](https://www.bellmedia.ca/the-lede/press/6-8-million-viewers-watch-super-bowl-lx-on-tsn-ctv-rds-crave-reaching-nearly-16-million-canadians/) ·
[Masters final](https://www.wst.tv/news/2026/january/26/increase-in-viewing-figures-for-masters-snooker-with-peak-over-two-million/)

World Juniors audience leads for Canada and Sweden are queued for January 12,
after the 2027 final and initial reporting window. Bell's prior edition report
distinguishes Canadian reach from average audience. SVT reports Swedish reach
for both the final and the full edition. The review queue retains both links
and their use policies. Numeric observations and daily selector joins are
pending reuse and methodology review. [Bell Media](https://www.bellmedia.ca/advertising-sales/opportunities/iihf-world-junior-championship/),
[SVT Sport](https://www.svt.se/sport/ishockey/12-miljoner-sag-sveriges-final-i-jvm?mobilmeny=1)

### Comparable survey cohorts

| Market and question | Reported estimates |
| --- | --- |
| US adults, favorite sport to watch, Gallup Aug 2026 | American football 31%, basketball 11%, baseball 10%, soccer 9%, ice hockey 4%. The top estimate leads. The next three sit within a narrow range. [Gallup table](https://news.gallup.com/poll/714281/football-top-sport-soccer-inching.aspx) |
| US internet adults, reported league game viewing, Kagan Mar 2026 | NFL regular season about half, MLB 34%, NBA 29%, NHL 19%. Order applies to these four leagues from the same wave. [Kagan Consumer Insights](https://www.spglobal.com/market-intelligence/en/news-insights/research/2026/07/us-sports-viewing-casual-to-avid-sports-fans) |
| Canadian adults, favorite to watch or play, Abacus July 2026 | Canada Soccer’s summary names hockey first and soccer second at 12%. The sponsor published only selected shares. [Canada Soccer summary](https://news.canadasoccer.com/national-sports-survey-solidifies-soccer-as-canadas-sport-of-the-future) |

Keep each result tied to its market, fieldwork and question. A favorite-sport share,
league game-viewing share and live final telecast audience remain separate input types.

## How scoring works

- Keep the observed survey percentage as the **interest score, 0–100**, only within its named study, metric, market, population and period. Approximate values stay marked approximate. Unknown is null, never zero.
- Rank competition observations only within a comparable cohort: same audience unit, geography, platform coverage, time basis and reasonably aligned period. Record methodology changes. A cumulative audience can count repeat viewing; a sum of platform followers can count the same person repeatedly.
- Each observation has evidence quality, retrieval date, measurement period, review date and usage state. Source confidence is separate from popularity. Rights-holder claims are attributed and cannot establish a cross-provider league table alone.
- An eventual editorial priority score may combine sport interest (20%), competition interest (30%), confirmed event importance (30%) and current momentum (20%). These are **initial tuning weights**, not measured audience. Publish only when all inputs are available and comparable for the target market; otherwise expose missing components and use a reviewed editorial fallback, without silently renormalizing.
- Eligibility is checked first: real future/live fixture, fresh source, correct time precision, canonical identity and usable content. A large audience score cannot override stale or fabricated event data.
- A final or derby should be ranked at event level. A popular sport does not make every fixture equally significant. Avoid counting the same audience evidence twice through both sport and competition.

The 2026 Para ice hockey gold-medal game averaged 1.2 million US viewers
across NBC, Peacock and CNBC. Venue attendance was 11,500. CBC and
Radio-Canada’s 1.63 million reported streams cover wider Games coverage.
The records remain in different metric families and scopes.
[NBCUniversal measurement via IPC](https://www.paralympic.org/news/milano-cortina-2026-most-watched-record-usa),
[World Para Ice Hockey reporting](https://www.paralympic.org/news/world-para-ice-hockey-digital-channels-record-milano-cortina-2026)

France and Japan provide three additional comparison cohorts. In France, 39%
normally follow soccer, and tennis and rugby tied at 23% in the May survey.
[Étude Ipsos réalisée via l’omnibus Ipsos.Digital](https://www.ipsos.com/sites/default/files/ct/news/documents/2026-05/enquete-football-2026-rapport-complet.pdf#page=3)

In Japan, the May professional-sport preference poll recorded baseball at
47.5%, soccer at 21.7% and sumo at 20.8%. A different government survey put
combined professional baseball television/internet viewing at 47.4%,
high-school baseball at 32.5%, Japan national-team soccer at 27.2% and J.League
J1–J3 combined at 13.2%. NPB and MLB remain together in the first response
category. The two Japanese surveys describe different questions and samples.
[Central Research Services](https://crs.or.jp/data/pdf/sports26.pdf), [Japan Sports Agency Q29](https://www.mext.go.jp/sports/content/260313-spt_kensport01-000048203_2.pdf#page=20)

The UK followership study ranks football, Formula 1, tennis and athletics
first through fourth among its measured categories. The sample was 4,002 UK
adults in August–September 2025. The source ranks people who followed
sport at least sometimes through television, news or social media.
[Followership rankings and methodology](https://www.ey.com/content/dam/ey-unified-site/ey-com/en-uk/newsroom/2025/12/ey-parthenon-uk-sports-engagement-index-december-2025.pdf#page=10)

A German online survey of people aged 16 and over reported around 70%
interest in football and 27% for esports. Esports placed second among
under-30s, and the summary leaves its overall rank open. In a different
study of connected Brazilian women, artistic gymnastics led the reported
2025 categories at 72%, followed by indoor volleyball at 69%. Swimming,
beach volleyball and football shared the rounded figure of 64%.
[German GIK release](https://gik.media/b4p-trends-esports-gaming-2026-neue-spiele-alte-liebe-sportnation-deutschland-in-bewegung/), [IBOPE Repucom report](https://www.iboperepucom.com/media/2026/03/IBOPE-Repucom-Estudo-Women-and-Sports-2026.pdf#page=8)

Roy Morgan's July 2025–June 2026 survey estimated 1.13 million Sydney
Swans supporters at the top of its AFL ladder and 1.405 million Brisbane
Broncos supporters at the top of its NRL ladder. Both estimates apply to
Australians aged 14 and over. Store them as club support and retain the
published television estimates under a separate metric.
[AFL release](https://www.roymorgan.com/findings/10329-afl-supporter-ladder-september-2026), [NRL release](https://www.roymorgan.com/findings/10334-nrl-supporters-june-2026)

Three further sources add distinct audience measures to the research queue.
Review their use before copying detailed observations into a public product.

- **India.** Ormax's historical TV and streaming estimates put cricket,
  association football and kabaddi in that order. The study covered urban
  and rural audiences in late 2023 and early 2024. It gives the social
  research a dated sports-viewing benchmark for India. [Ormax study summary](https://www.ormaxmedia.com/insights/stories/678-million-sports-audiences-in-india-game-on.html)
- **Mexico.** Mitofsky's January 2026 national sample put soccer first. The
  survey combines interest in watching, playing and keeping up with a sport,
  so retain it as its own engagement metric. The same study separately covers
  club support within Mexico's top men's soccer division. [Mitofsky release and methodology link](https://www.mitofsky.mx/post/la-aficion-al-futbol-mexicano-2026)
- **Ghana, Kenya, Nigeria, Rwanda and South Africa.** GeoPoll's October 2026
  mobile sample placed soccer first among the sports measured in each market.
  Within the basketball-fan subsamples, the local league led the NBA in
  Rwanda. The study identifies that subgroup as directional. These are
  observations about an unweighted mobile sample. [GeoPoll report](https://www.geopoll.com/blog/africa-sports-report-2026/)

- **South Korea.** KPSA ranks eight domestic competitions across three questions
  in one weighted sample of 3,001 residents aged 19–59. KBO leads live broadcast
  experience (42.4%), first preference (35.5%) and venue attendance experience
  (18.9%). Men's basketball ranks third on venue attendance and fourth on live
  viewing. The questions measure separate actions in the same survey
  population. Use the named competition and metric when
  drawing comparisons. The three evidence pages share one source review.
  [Methods](https://www.prosports.or.kr/resources/upload/etc/260601_1.pdf#page=48) ·
  [First preference](https://www.prosports.or.kr/resources/upload/etc/260601_1.pdf#page=51) ·
  [Attendance](https://www.prosports.or.kr/resources/upload/etc/260601_1.pdf#page=53) ·
  [Live viewing](https://www.prosports.or.kr/resources/upload/etc/260601_1.pdf#page=55)
- **Italy.** UEFA's 2025 tracker gives 16 named public sport and activity
  categories. Football (59%) leads tennis (45%) and motorsport (30%) in the
  adult general-public column. Keep the football-fan and registered-player
  columns separate. The published page gives fieldwork months and describes
  the sample as representative. Its sample size is open.
  [FIGC ReportCalcio 2026](https://files.figc.it/resources/figc/uploads/pdf/ReportCalcio2026/hd/FIGC-ReportCalcio2026_EN_alta.pdf#page=37)
- **Türkiye.** The August 2026 Sia Insight panel ranks six published following
  categories among 411 adults in three large provinces. Football (63%),
  volleyball (38%) and basketball (26%) lead. Apply this rank only to that
  urban panel. AXA/Kantar separately ranks regular following among adults.
  Its fieldwork dates and sample size are open.
  [Sia panel](https://www.marketingturkiye.com.tr/haberler/reytingi-en-yuksek-sporcular/) ·
  [AXA/Kantar release](https://www.axasigorta.com.tr/basin-bultenleri/axa-turkiye-den-spor-haritasi-futbol-genel-ilginin-zirvesinde-kadinlarda-voleybol-onde)
- **Indonesia.** Nielsen Fan Insights places soccer first by fandom in its
  published comparison. Detailed sampling methodology is open.
  [Nielsen Indonesia](https://www.nielsen.com/id/insights/2026/aanhpi-sports-fans-fifa-world-cup/)
- **Spain.** Preserve the SPSG followership barometer as a lead. Verify the
  denominator and the original ranked table before recording a country
  percentage. [SPSG barometer](https://www.spsgconsulting.com/projects/3%C2%BA-bar%C3%B3metro-de-h%C3%A1bitos-deportivos-espa%C3%B1a)

For the existing Japanese Q29 cohort, the Sports Agency requests source
attribution plus an extraction or translation notice. MEXT's use policy
allows reuse of numerical facts. Keep the 15 observations in the same
cohort. A fixture in one league needs its own compatible observation.
For example, the combined NPB/MLB category cannot supply a standalone league
rank, and J1–J3 cannot supply a J1 rank.
[Survey release](https://www.mext.go.jp/sports/b_menu/toukei/chousa04/sports/1415963_00015.htm),
[MEXT use policy](https://www.mext.go.jp/b_menu/1351168.htm)

Use the country, question, fieldwork, subject and population together when
grouping observations. In particular, GeoPoll's country-level sport-interest
answers and the league answers from basketball fans have different denominators.

The Netherlands monitor places soccer first for media followership (59%,
3,029 respondents) and reports Formula 1 (29%) and road cycling (18%) next.
Its separate attendance figure puts soccer at 52% in a base of 1,001.
The attendance cohort covers visits to elite events in the Netherlands.
[2026 NSO figures 4.2 and 4.3](https://www.kennisbanksportenbewegen.nl/?action=file.download&file=12946&m=1794583778#page=20)

The June 2026 Morning Consult survey for IBM records five additional
market cohorts. Among the screened sports fans, soccer led the selected
categories in the United Arab Emirates, Saudi Arabia, Mexico and Spain.
Cricket led in India. Formula 1 is a named series in these responses.
The survey was online and unweighted, screened for fans of a fixed set
of categories, and overlapped the 2026 men's FIFA World Cup. These
percentages measure stated followership in the sample. Keep unpublished
sports and national audience sizes open.
[Report results](https://newsroom.ibm.com/image/IBM+Sports+Intelligence+Report+August+2026.pdf#page=70)
[Survey method](https://newsroom.ibm.com/image/IBM+Sports+Intelligence+Report+August+2026.pdf#page=3)

## Daily social integration acceptance

Research daily candidates from the existing fixture pool. Reserve the main selection for the strongest evidenced events; keep one deliberate under-the-radar discovery when fresh approved data exists. Cap repeated competitions so a large soccer slate cannot fill every slot. Log selected/rejected candidates, evidence version, ranking components, diversity adjustments and tie-breaks. Preserve the existing post idempotency ledger and platform length/image/freshness gates.

Before enabling automatic selection, compare the new scoring in dry-run against actual daily posts for seven days and review missed major events, repetition and regional bias. “Most followed” copy requires comparable evidence; an internal editorial score alone does not justify that public superlative. No new public post or recurring AI call is triggered by this research file.

## Refresh and ownership

Review survey sources quarterly for new editions; replace estimates only when a new observation is published. Check league reports at season end and major audience releases. Review social follower observations monthly using permitted official/API sources, storing each platform separately. Momentum needs a separately licensed/approved source and a short expiry; no daily search scrape is assumed.

Run `node scripts/atlas/audience-review-queue.mjs` to see due and upcoming
reviews, or pass a UTC date to look ahead. The queue groups references that
share a report and skips completed single-edition measurements during routine
refresh. Its initial intervals are 90 days for surveys and 120 days for series
or league reporting. A planned season release or an unresolved methodology
question can set an explicit review date. Update each source's review receipt
after examining it, retaining earlier observations and their fieldwork.
This is an offline queue for research passes. It performs zero background
requests and grants no publication or selector eligibility.

Future “least popular” views require explicit measured coverage and comparable small-audience data. A missing source or an unfamiliar sport is not evidence of a tiny following. Use “lesser covered in Silbo” or “under the radar” where global audience cannot be established.

## Batches

- P10 [1/3] Build sourced sport-interest baselines by study and market, including unknown/approximate states and refresh dates. This seed pass starts the work; acceptance needs underlying methodology and canonical taxonomy review.
- P11 [1/3] Build competition audience cohorts within sports, distinguish league/tournament/series and retain metric/market/period definitions.
- P12 [1/3] Add versioned editorial priority scoring and seven-day social dry-run comparison with repeat caps, event importance and selection receipts.
- P13 [2/3] Extend audience cohorts by sport family and market; identify genuinely measured small audiences without equating missing data with low popularity.

These four objectives extend the Atlas roadmap; Design chat owns dashboard presentation.

## Sources

- [GWI, 18-market sport-interest overview, 11 Aug 2025](https://www.gwi.com/blog/worlds-most-popular-sports)
- [Nielsen Global Sports Report 2025](https://www.nielsen.com/insights/2025/global-sports-report-2025/)
- [Premier League annual report 2024/25](https://resources.premierleague.pulselive.com/premierleague/document/2025/11/17/40ca290f-0ea5-42ff-a9a8-a130ba584940/2024-25-Premier-League-Annual-Report.pdf)
- [F1 2025 season review](https://corp.formula1.com/formula-1-2025-season-review/)
- [NFL 2025 regular season measurement](https://www.sportsmediawatch.com/2026/01/nfl-regular-season-viewership-cbs-nbc-top-season/)
- [NBA 2024/25 national telecasts](https://www.sportsmediawatch.com/2025/04/nba-regular-season-viewership-down-slightly/)
- [ICC 2023 World Cup viewing minutes](https://www.icc-cricket.com/media-releases/biggest-cricket-world-cup-ever-smashes-broadcast-and-digital-records)

## England live-sport survey

The 2025/26 DCMS survey uses two different measures. In Table N1, 54% of all England online respondents aged 16 and over reported watching live football on TV. The combined football row overlaps the men's and women's rows. Among people who attended a live sporting event and answered the sport question, 63% reported attending football. Overall attendance was 30% on a separate general-population base. The ledger stores weighted shares, 95% confidence intervals, source row numbers and the relevant unweighted base. England stays separate from UK-wide results. Rugby and motorsport groups retain the boundaries used in the survey, and none of these values is a league or match rating. [Official report and table release](https://www.gov.uk/government/statistics/community-and-engagement-survey-202526-live-sport-and-gambling)

## Five African market samples

GeoPoll's October 2026 mobile survey reports interest, competition followership
and viewing habits separately. Football led interest in each of the five samples,
including Nigeria, Ghana, Kenya and South Africa. Track selected local signals as
their own observations, including athletics interest in Kenya and basketball interest
in Nigeria. NBA and local basketball league shares use a basketball-fan subgroup.
Formula 1 followership uses a separate question. The 2,498 participants are the pooled
total for seven polls. The unweighted sample skews male and young, with no published
per-country question base in the public text. The results help prioritise local
editorial research and do not set national population estimates or fixture ranks.
[GeoPoll report and methods](https://www.geopoll.com/blog/africa-sports-report-2026/)

AFD, IOC and World Bank research adds a separate Ipsos Senegal survey on sports
participation, consumption and attendance in nine countries. It distinguishes
telephone and online samples and uses separate questions from the GeoPoll study.
Keep it as a source reference for future research. Its publication is licensed CC
BY-NC-ND 4.0 with additional terms stated in the report.
[AFD report and licence](https://www.afd.fr/sites/default/files/2026-11/unlocking-the-potential-of-sports-in-africa_web_0.pdf)

## Brazil Copa Libertadores television sample

The five 2026 TV Globo programmes use IBOPE/Instar’s same household rating measure and monitoring universe of 27,766,950 households across 15 Brazilian markets. The two Flamengo–Cruzeiro matches lead this selected set at 22.2 and 21.0 household rating points. The study window, official match and programme source remain attached to every value. The sample carries no national cross-sport ranking or production selection approval. [IBOPE 2026-08-12](https://www.ibope.com/pt/noticias-e-recursos/audiencia-de-tv-pnt-top-10-10-08-26-a-16-08-26) · [IBOPE 2026-08-19](https://www.ibope.com/pt/noticias-e-recursos/audiencia-de-tv-pnt-top-10-17-08-26-a-23-08-26) · [IBOPE 2026-09-16](https://www.ibope.com/pt/noticias-e-recursos/audiencia-de-tv-pnt-top-10-14-09-26-a-20-09-26) · [IBOPE 2026-10-14](https://www.ibope.com/pt/noticias-e-recursos/audiencia-de-tv-pnt-top-10-12-10-26-a-18-10-26) · [IBOPE 2026-11-28](https://www.ibope.com/pt/noticias-e-recursos/audiencia-de-tv-pnt-top-10-do-ibope-23-11-26-a-29-11-26)

## Brazil and South Africa survey comparisons

The June 2024 Opinion Box study asked 1,007 people in Brazil who intended to follow the Paris Olympics which sports they planned to follow. Indoor volleyball led the 45 published choices at 64%. Football and pool swimming tied at 60%, with beach volleyball at 49%. Field hockey was 2% in the same question. Preserve all published ties and the event-specific population when using these comparisons in research. No measured audience or overall rank follows from this survey. [Opinion Box: Pesquisa Jogos Olímpicos 2024 - Julho de 2024](https://blog.opinionbox.com/wp-content/uploads/2024/07/OPB_infografico_olimpiadas_2024_final-1_compressed.pdf#page=1)

Brand Finance's South African online-market column lists football at 61%, rugby at 51% and cricket at 32%. Its separate qualified fan panel reports 93%, 85% and 71%. The sample for that panel was 1,049 online respondents who followed at least one of the three sports. Six competition cohorts keep the male and female respondent groups separate within each sport. In another published comparison, 56% of sports fans rated the Springboks a favourite team, 48% the Proteas, 25% Kaizer Chiefs and 21% Orlando Pirates. Keep the favourite-team measure separate from sports followed, the brand index and actual game viewership. [Survey table and methodology](https://www.sasportspress.co.za/business-of-sports/bos-brand-finance-sa-sports-fans-research-2025/) · [Brand Finance team results](https://brandfinance.com/insights/springboks-rugby-a-beacon-of-national-unity-and-untapped-commercial-potential)

## Canadian league and sport baselines

The March 2025 Sports360 survey reports the NHL at 58%, NFL at 37%, MLB at 34%, CFL at 32% and NBA at 29% for following a named property. The study’s published 18–34 subset has a different order after the NHL. October 2025 Angus Reid measured following closely or very closely in a separate panel and found 38% for NHL, 17% for NFL and 16% for CFL. An October 2023 Léger fan identification question puts the NHL at 38% nationally and the CFL at 49% in its combined Manitoba and Saskatchewan group. Each measure, sample and geography stays separate. [Sports360 issuer summary](https://www.linkedin.com/pulse/nhl-leads-whos-next-canadas-top-sports-leagues-kysbc) · [Sports360 fieldwork dates](https://vancouver.citynews.ca/2025/09/05/canada-hockey-sports-survey/) · [Angus Reid chart](https://angusreid.org/wp-content/uploads/2025/11/2025.11.12_CFL.pdf#page=4) · [Léger league table](https://leger360.com/wp-content/uploads/2024/04/Sports-Omni-Report-Nov.-6.pdf#page=12)

Léger's July 2024 study for ACS asked respondents for up to two sports they watch most often. It reports hockey at 39%, football at 17%, soccer and baseball at 12%, and basketball at 9% nationally. The football category does not split the American and Canadian codes. In a July 2026 survey commissioned by Canada Soccer, Abacus reports 12% identifying soccer as a favourite to watch or play and separate self-reported World Cup exposure to the Canadian men's team at 69%. These surveys can inform editorial research. An individual fixture still requires its own audience evidence and a dated decision on production use. [ACS / Léger table](https://acsmetropolisca-wpuploads.s3.ca-central-1.amazonaws.com/wp-content/uploads/2024/09/25120847/Sports-Canadians-Watch-Most-Often-summer-2024.pdf#page=3) · [Canada Soccer / Abacus findings](https://news.canadasoccer.com/national-sports-survey-solidifies-soccer-as-canadas-sport-of-the-future)

## Swiss and Finnish audience baselines

Two Circles’ Swiss survey collected 1,500 responses aligned to age and gender. Among the four published categories, soccer led at 49%, followed by winter sports as a group at 28%, tennis at 25% and ice hockey at 24%. The domestic AXA Women’s Super League and UEFA Women’s Champions League each had 8% reported followership. The two women’s competitions share a reported tie in that sample. The survey asks about a lasting positive connection and supplies no fixture audiences. [Swiss report and methods](https://twocircles.com/eu/articles/olympic-winter-games-in-focus-among-the-swiss-population/) · [German edition with ice hockey share](https://twocircles.com/gb/de/articles/olympische-winterspiele-im-fokus-der-schweizer-bevoelkerung/)

Finland’s 2026 Sponsor Navigator summaries place ice hockey, athletics, skiing, biathlon, soccer and Nordic combined in the first six positions among 62 surveyed sports. More than 3,100 adults took part. Only the published order enters the ledger. The Finland Olympic Committee’s separate team survey figures have a different scope. [Finnish Biathlon Association](https://www.biathlon.fi/2026/03/14/olympiamenestys-ja-kotikisat-siivittavat-ampumahiihdon-suosiota-nyt-on-hyva-hetki-aloittaa-harrastus/) · [Sponsor Navigator reporting](https://www.voice.fi/urheilu/he-ovat-suomalaisten-suosikkiurheilijat-tutkimuksen-mukaan)

## New Zealand and Daytona audience baselines

Sport New Zealand and Gemba reported historic New Zealand sport passion of 38% for rugby union, 30% for cricket, 23% for rugby league, 22% for association football and 17% for netball in their 2022 chart. The one-point difference is descriptive and does not establish a meaningful separation. These shares are research inputs for that market and wave. [Passion chart](https://sportnz.org.nz/media/equlwwbx/sport-nz-gemba-report-women-s-sport-in-nz-2022.pdf#page=7)

IMSA reported 2,930,130 international YouTube live views for the 2025 Rolex 24 and around 3.8 million in 2026. This tracks two years of the same event and platform. Viewer counts, replay starts and the US NBC average are separate measures. [2025 IMSA report](https://www.imsa.com/news/2025/february/07/by-the-numbers-diving-into-a-dynamic-2025-rolex-24-at-daytona-weekend) [2026 IMSA report](https://www.imsa.com/news/2026/february/06/the-numbers-are-in-64th-rolex-24-at-daytona-was-record-setting-in-multiple-ways)

### Japan Sports Agency audience recall

The FY2025 government survey sampled 40,000 adults ages 18–79 across Japan in November 2025. Q29 asked which categories respondents watched in the preceding year and allowed multiple answers in each of two columns. The two ranked research cohorts keep television or internet recall apart from in-person recall. Professional baseball, with NPB and MLB combined, led both at 47.4% and 12.5%. Japan’s national football team had 27.2% for TV or internet. J.League’s combined three tiers had 4.8% in person. Each figure retains the original labelled scope and respondent denominator. No observations feed the live selector. Recheck on the next annual survey release rather than polling the fixed questionnaire. Tables translated and structured by Silbo Sports from Japan Sports Agency, FY2025 Public Opinion Survey on Sports Participation and Related Matters, Q29. [Study index](https://www.mext.go.jp/sports/b_menu/toukei/chousa04/sports/1415963_00015.htm) · [Primary Q29 table](https://www.mext.go.jp/sports/content/20260618-spt_kensport01-000048203_01.pdf#page=10) · [Government reuse terms](https://www.mext.go.jp/b_menu/1351168.htm)

Two further sources are logged for scope and permission research. YouGov EuroTrack measures stated interest and intention, with England representing its own sample. Sport Ireland’s Q7 measures named sports followed through media among people who consume sport media. Q7 sample size and exact fieldwork dates remain open. Source reuse terms and Atlas approval require separate checks for both. [YouGov source](https://yougov.com/en-gb/articles/52468-how-popular-is-womens-football-ahead-of-the-2025-euros-tournament) · [Sport Ireland source](https://www.sportireland.ie/sites/default/files/media/document/2026-11/Sport_Ireland_Longform_Report_Client_Proof_15.10.26.pdf#page=57)

The Collegiate Quad is an event-level audience lead for US women’s gymnastics. ESPN describes previous editions as its three most-watched live regular-season collegiate meets. This is an ordinal claim over ESPN networks, with no like-for-like data published on that page for the current edition or other sports. Review later measurement at the Jan 9 and 10 telecast level before adding any daily-selection score. [ESPN season statement](https://espnpressroom.com/press-release/espn-networks-stick-the-landing-with-2027-ncaa-gymnastics-coverage/)

### December 28 comparison updates

In the Republic of Ireland’s December Teneo/iReach sample of 1,000 adults, the leading published favourite-sport responses were soccer at 21%, Gaelic Games at 19% and rugby at 12%. The 2027 FIFA Women’s World Cup separately led the anticipation question at 21%. The exact questionnaire and field dates remain open. [Survey release reporting](https://sportforbusiness.com/teneo-index-reveals-changing-nature-of-irelands-sporting-passions/) · [Sample and field month](https://businessplus.ie/media-plus/girls-in-green-brazil-most-watched-2027/)

Nine’s Australian National Total TV report lists four average telecast audiences from 2026. In its own coverage, State of Origin II drew 4.336 million, the NRL Grand Final 4.201 million, the Australian Open men’s final 3.471 million, and the Melbourne Cup race 2.220 million. This order describes the four selected broadcasts on Nine. The separately published reach and BVOD metrics stay outside this comparison. [Nine and OzTAM VOZ](https://www.nineforbrands.com.au/nines-end-of-year-ratings-2026/)

Numeris reports 11.6 million average Canadian viewers for 2025 World Series Game 7 and a 4.0 million live-plus-same-day average for the 112th Grey Cup. The World Series article leaves that exact playback window unstated, so the records remain outside a shared comparison cohort. The 113th Grey Cup has its own later observation. [World Series](https://www.numeris.ca/resources/numeris-insights/2025-world-series-tv-and-toronto-radio-scores-big-with-blue-jays-fans) · [112th Grey Cup](https://www.numeris.ca/resources/numeris-insights/the-112th-grey-cup-a-nationwide-viewing-event)

Bell Media reports 1.2 million average viewers and 10.8 million people reached for the previous World Juniors. The broadcaster does not specify the averaging and playback basis. Store these as two historical edition facts outside the daily selector, and separately from any 2027 fixture audience. [Bell Media tournament overview](https://www.bellmedia.ca/advertising-sales/opportunities/iihf-world-junior-championship/)

Astro reports 6.3 million TV viewers for the 2025 Malaysian Sepaktakraw League and a separate 328,000 peak rating for Perak–Kelantan. The slide gives neither the match date nor enough measurement detail to treat both figures as a ranking or apply them to the current season. [Astro results presentation, page 20](https://acm-cms-assets.eco.astro.com.my/acm/media/corporate/fy26/q3fy26-analyst-presentation-final.pdf#page=20)

### Candidate ratings reports with reuse holds

ThinkTV publishes national English sports audience averages split into three adult demographics. The published Top 10 covers September 15, 2025 through May 31, 2026 and excludes the Olympics. OzTAM VOZ publishes Australian free-to-air overnight and seven-day reports with different columns for reach, total average audience and BVOD average audience. Both sources restrict data reuse beyond the licence in their website terms. Keep these as source references and use only separately cleared material for rollout. [ThinkTV table](https://thinktv.ca/wp-content/uploads/2018/12/Power-of-TV_ENG_FWS_2026_November_Prime-change.pdf#page=45) · [ThinkTV terms](https://thinktv.ca/terms/) · [VOZ reports](https://virtualoz.com.au/market-reports/) · [VOZ terms](https://virtualoz.com.au/terms-conditions/)

Spain’s 2024/25 official sport-habits survey has an in-person sport attendance table and separate audiovisual access totals. The in-person breakdown has only a few individually named sports and several pooled categories. The Ministry’s statistics portal permits attributed reproduction of intact text and limits use of other content. The open-data record links older 2020 and 2022 distributions and points to the general notice. Keep the latest release as a reference until the applicable dataset terms expressly cover commercial reuse of its figures. There is no new Spanish audience ranking or event join from this check. [2024/25 release](https://www.educacionfpydeportes.gob.es/mc/deportedata/habitos/resultados/2024.html) · [Table 5.3](https://servicios.mpr.es/VisorPublicaciones/visordocumentosicopo.aspx?IDPUBLICACION=002016425&NIPO=164252295&SUBNIPO=0001#page=162) · [Portal terms](https://www.educacionfpydeportes.gob.es/mc/deportedata/comunes/aviso-legal.html) · [Older open-data catalogue entry](https://datos.gob.es/es/catalogo/e05230301-personas-que-asistieron-en-el-ultimo-ano-a-un-espectaculo-deportivo-segun-categoria-y-tipo-de-acceso-por-tipo-de-deporte-segun-sexo-y-edad)

### Additional Canada and India evidence

Numeris gives 6.4 million average Canadian viewers for Spain–Argentina and 5.4 million for Canada–Morocco at the 2026 World Cup. These are measurements for two matches in the same tournament. The Canadiens' 22 million is cumulative reach over 19 playoff games. Bell separately reported preliminary reach of 20.6 million for its NFL coverage through December 14, with average game audience up 11% from the comparable 2025 period. The windows and measurements stay separate. [World Cup](https://www.numeris.ca/resources/numeris-insights/canadas-world-cup-moment-captured-the-nation) · [Canadiens](https://www.numeris.ca/resources/numeris-insights/canadiens-fever-captivated-canada) · [NFL](https://www.bellmedia.ca/the-lede/press/for-the-first-time-ever-crave-is-the-home-of-an-nfl-wild-card-game/)

Ormax Media estimates 612 million for cricket, 305 million for football and 280 million for kabaddi based on a shared television and streaming threshold across India. Its 12,000-person survey ran November 2023–January 2024. These are estimated people with overlapping sport audiences. Keep them as a historical comparison and review when an updated public dataset is available. [Ormax study](https://ormaxmedia.com/insights/stories/678-million-sports-audiences-in-india-game-on.html)

Ticketmaster and OnePoll's February 25–March 12 survey reports local sports-fan preferences in Mexico, Britain and the U.S., and sport following in Germany. Each market contributed 2,000 sports fans. The Mexico sample reported soccer 81%, boxing 43%, basketball 39% and American football 39%. Germany reported soccer 81%, handball 28% and tennis 26% under its following measure. Preserve the named ties and local question wording. These are sample shares with unknown item bases and survey weights. [Mexico and comparison markets](https://business.ticketmaster.com.mx/state-of-play-sports/) · [Germany](https://business.ticketmaster.de/blog/neue-ticketmaster-studie-zeigt-wie-live-sport-das-reiseverhalten-in-deutschland-verandert/)

SPORT1’s December 27 World Darts afternoon and evening programmes averaged 0.85 million and 1.52 million, respectively, in the same preliminary German AGF report. These are two session audiences from one outlet. For the previous edition, SPORT1 gave two different tournament TV averages, 733,000 in January and 758,000 in December. The reason and consolidation window remain open. [December 27 AGF reporting](https://www.dwdl.de/zahlenzentrale/109094/fulminant_dartswm_schlaegt_bei_juengeren_sogar_den_tatort/) · [January release](https://business.sport1.de/ueber-sport1/news/artikel/sport1-erlebt-die-reichweitenstaerkste-darts-wm-der-geschichte-248) · [December retrospective](https://business.sport1.de/ueber-sport1/news/artikel/darts-wm-auf-live-sport1-269)

### Indonesia’s 2023 SEA Games sport interest

Kurious and Katadata Insight Center asked 464 Indonesian web respondents which SEA Games sports interested them to watch. Soccer (62.7%) and badminton (62.1%) were nearly tied, followed by volleyball (33.6%), swimming (19.0%) and basketball (15.1%). The ledger holds all 12 named options, including the esports and tennis tie (10.6%). Fieldwork ran May 8–14, 2023. Nearly four in five respondents lived in Java, including Jakarta. This cohort measures edition-specific stated interest. Current audience size, current league rankings and daily social eligibility remain open. [Original question, results and methodology](https://cdn1.katadata.co.id/media/files/2023/05/15/2023_05_15-15_38_30_202d10de6ab582ff9a3dea5e1fe57ab2.pdf#page=5)

### South Korean KBO club television comparison

KIA Tigers’ media kit publishes Innocean’s five-year average of nationwide TV viewers per game for all ten KBO clubs. The published values place KIA (700,227), Hanwha (591,131) and Lotte (536,002) highest in that table. The exact years, broadcast game sample, networks and panel are unstated. Four nationwide totals differ from the sum of the two published regional columns. The ledger keeps the printed values and flags the four discrepancies individually. This is historical, same-table evidence for directional research. Any current club ranking, aggregate league reach or daily social use requires stronger evidence. [Club media kit, page 6](https://tigers.co.kr/files/resource/2026/02/27/260227_kiatigers_ad.pdf#page=6)

### Indonesian domestic football club preference

Indikator Politik Indonesia’s national survey reports favored clubs among 1,220 Indonesian respondents eligible to vote. Persib was the leading point estimate at 14.0%, followed by Persija at 9.4%, Persebaya at 6.0% and Arema Malang at 5.0%. Interviews ran October 30–November 5, 2022. Every figure uses all respondents, including people who named no club or do not like football. The ledger keeps 18 named answers and four residual categories. The printed percentages sum to 99.7%. The study measures historical preference. Current audience size and league or club momentum remain open. [Printed survey](https://indikator.co.id/wp-content/uploads/2022/11/Rilis-Indikator-13-November-2022.pdf#page=30) · [Methodology](https://indikator.co.id/wp-content/uploads/2022/11/Rilis-Indikator-13-November-2022.pdf#page=4)

### Chengdu World Games platform sample

The TWG Live evaluation for August 4–20, 2025 measures three distinct quantities across the same app and edition. The Atlas ledger maps 34 individually named disciplines into separate cohorts for unique users, plays and watched hours. Archive consumption is excluded by the evaluator. Regional reach, distribution on other platforms, the number of events and production coverage vary. Keep jointly reported disciplines attached to the original source instead of splitting a shared count between sports.

In the selected unique-user cohort, flag football led with 170,812, Ultimate had 159,344 and Canoe polo had 20,975. Breaking had 1,976 and pétanque had 2,136. These observations can inform a retrospective or discovery guide about the edition. They carry no weight in the live daily publisher. [Measurement window](https://www.theworldgames.org/files/wg2025/The%20World%20Games%202025%20Event%20Evaluation%20Report.pdf#page=41) · [Discipline observations](https://www.theworldgames.org/files/wg2025/The%20World%20Games%202025%20Event%20Evaluation%20Report.pdf#page=42)

### Spain Liga F television audience

Liga F reports 7.5 million cumulative television viewers for 2025/26 and 11.2% growth from the previous season. For the separately identified March 29 Real Madrid–Barcelona match, both its original and season-end releases report an average of 685,335 viewers. They differ on unique reach, reporting 2,098,354 and 2,090,354 for the same simulcast. Both estimates remain attached to that single observation. The measurement universe and reconciliation method are open, so these are historical league and fixture context. The figures stay outside daily rankings. [Season-end release](https://ligaf.es/noticia/liga-f-crece-un-112-de-audiencia-y-alcanza-los-75-millones-de-espectadores-acumulados-en-la-temporada-20252026) · [Original match release](https://ligaf.es/noticia/liga-f-marca-un-record-historico-de-audiencia-con-el-duelo-real-madrid-fc-barcelona) · [Native match](https://ligaf.es/partido/real-madrid-cf-femenino/fc-barcelona-femenino/202622175)

## Paris 2024 French TV daily maxima

Arcom reports the daily maximum French television audience among individuals aged four and over using Médiamétrie data. The ledger holds 18 Olympic and 11 Paralympic observations in separate groups. Swimming led the Olympic observations at 14.9 million on August 2. Para athletics on September 1 and blind football on September 7 both show 5.2 million at the chart's precision. Keep unknown or omitted days open. The chart describes daily maxima with sport labels. It supplies neither a unique audience total nor a basis to rank the sports overall. [Arcom daily chart, p. 16](https://www.arcom.fr/sites/default/files/2025-01/Arcom-Bilan-diffusion-audiovisuelle-numerique-des-jeux-olympiques-paralympiques-paris-2024..pdf#page=16)

The 2026 Pori men's Bandy final has historical Finnish measurements with distinct units. The organizer reports 190,000 average Yle TV2 viewers and a peak of 387,000. Yle Areena lists 104,246 video starts for item 1-76567461. The official match protocol reports 3,000 venue spectators. [Finnish federation report](https://www.finbandy.fi/fi/jaapallo-nakyi-ja-kuului-mm-turnauksen-aikana/) · [Yle item](https://areena.yle.fi/1-76567461) · [Match protocol](https://worldbandy.com/wp-content/uploads/2026/01/Game-Report-32525869-Profixio.pdf)

## Mexico football fandom and league interest

MITOFSKY sampled 1,200 Mexican citizens residing in Mexico on January 9–11, 2026. Among football fans, 79.7% expressed interest in following Mexican leagues, 44.1% Spanish leagues and 33.8% Brazilian leagues. These are country groupings. The separate club choice question puts América (21.1%) ahead of Chivas (16.7%) and Cruz Azul (12.0%). The football-fan subgroup size is unpublished. A broader sport-interest question combines watching, playing and keeping up with the sport, and has its own cohort.

Interest in following Liga MX Femenil games or results was 46.2% nationally and 60.3% among football fans. The prior chart and publisher's summary leave the direction of change unresolved. The cohorts keep their separate denominators and preserve the released point estimates as historical evidence. [Publisher survey](https://www.mitofsky.mx/post/la-aficion-al-futbol-mexicano-2026) · [Published 2026 report](https://drive.google.com/file/d/1wVgYT0BNwqbjoP3YlXj0-IMBa_mtmLYb/view?usp=sharing)

### France Télévisions Paralympic women’s team programmes

Arcom’s selected seven programmes compare goalball, sitting volleyball and wheelchair basketball on France 2 and France 3. The ledger keeps one figure per programme and measure, with three separate comparison groups for mean viewers, peak viewers and television share. Goalball France–South Korea leads the published mean and peak figures at 2.7 million and 3.4 million. France–Canada leads television share at 23.8%. This table was selected by average audience and covers individual programmes. It leaves overall sport following and low-audience ranks outside its scope. [Arcom, page 24](https://www.arcom.fr/sites/default/files/2025-01/Arcom-Rapport-sur-la-place-des-femmes-dans-les-medias-audiovisuels-et-numeriques-durant-les-Jeux-de-Paris-2024.pdf#page=24)

### Post-Games following in France

The INJEP and CRÉDOC post-Games survey recorded 4,504 people aged 15 and over. Para swimming led the printed Paralympic disciplines at 22%, followed by blind football at 18% and Para athletics at 15%. The cohort uses the same question and denominator for all 21 printed labels, including the five sports tied at 2%. The report titles the chart Top 20. The findings describe self-reported Paris 2024 following in France. [Question and chart](https://www.credoc.fr/download/pdf/Sou/Sou2025-5011.pdf#page=41) · [Survey methods](https://www.credoc.fr/download/pdf/Sou/Sou2025-5011.pdf#page=4)

### Rugby League World Cup audience in the UK

The Rugby Football League's 2022 annual report supplies two UK comparisons across four listed World Cup matches. The men's England–Samoa semifinal had a 1,547,310 average and a 2,578,700 peak. The England–France wheelchair final reached 639,830 on average and peaked at 1,303,600, with separate in-person attendance of 4,526. The comparisons describe selected RLWC2021 edition telecasts played in 2022. Keep the average, peak and gate figures distinct. [RFL annual report](https://www.rugby-league.com/uploads/docs/Annual%20Report%202022.pdf#page=27) · [RFL exact final and crowd](https://www.rugby-league.com/article/61257/england-wheelchair-win-the-rugby-league-world-cup)

### Two finals on RTÉ in Ireland

On July 19, 2026 the men’s FIFA World Cup final averaged 1,037,000 RTÉ TV viewers in Ireland and peaked at 1,160,000. The All-Ireland senior hurling final averaged 778,000 and peaked at 862,000. RTÉ’s reported streaming figures were approximately 1.4 million and 350,000, respectively. Keep average, peak and stream views in three separate two-event cohorts. The stream counts do not provide unique viewers or enable addition to the television figures. The day supports a domestic editorial comparison, with no inference about weekly league audiences or global following. [Irish Examiner reporting RTÉ figures](https://www.irishexaminer.com/sport/business-of-sport/arid-41883508.html)

### Serbian women’s basketball box-score attendance

On December 23 the federation recorded 250 spectators for Ras–Kraljevo and 100 for Vojvodina 021–Duga. This is a two-match venue attendance cohort for Round 12. It cannot establish a league audience, a television figure, or a popularity floor. Each federation fixture links its own historical video separately from the attendance field. [Ras–Kraljevo](https://rkscs.rs/utakmica/1zls/70), [Vojvodina 021–Duga](https://rkscs.rs/utakmica/1zls/67)

### MPBL national finals and IHF Zagreb medal matches

The four MPBL domestic finals archives show 385,000–460,000 rounded cumulative
video views in one December 30 channel snapshot. Game 3 has the largest
observed counter. The uploads are different ages, and the counts combine any
live and replay views. Neither unique audience nor location is reported.
[MPBL programme and source records](atlas-easl-and-mpbl-2026-27-bundle.json)

The 2026 beach handball world championship lists 350, 550 and 750 spectators
for three Central Court medal matches. Women’s gold has a blank spectator
field. Three video counters with different crawl dates stay out of comparison.
[IHF venue and platform records](atlas-ihf-beach-handball-2026-2027-bundle.json)

### Czech junior ice hockey match attendance

The competition match sheets recorded 62 spectators for Liberec–Kometa in
Liberec and 89 for the reverse fixture in Brno. The games belong to different
rounds and venues. Both counts describe venue attendance for one game.
[Czech junior fixture and match-sheet records](atlas-czech-extraliga-juniors-2026-27-bundle.json)

### Additional audience sources awaiting reuse clearance

South Korea's government-commissioned KCC-2025-39 report has a dedicated comparison of self-reported viewing frequency for designated events, including the men's FIFA World Cup and World Baseball Classic. Its Paralympics question uses a separate table. The publisher marks the report KOGL Type 4, which limits commercial use and changes. Retain links for research and reopen only with explicit permission for the intended use or an equivalent open dataset. [Publisher notice](https://www.kmcc.go.kr/user.do?boardId=1022&boardSeq=68800&mode=view&page=A02160300) · [Viewing table, page 106](https://www.kmcc.go.kr/download.do?fileSeq=70190#page=123) · [Publisher rights policy](https://www.kmcc.go.kr/user.do?page=A06030000)

Germany's latest annual Media Perspektiven review uses AGF's television panel and selected broadcasts. AGF's terms reserve rights in the underlying data and extracts. The separate ARD TV-Trend study measures perceived broadcaster quality among adults who already watch each sport, so it can inform broadcaster research but cannot supply comparative sport audience ranks. [German annual review](https://www.media-perspektiven.de/publikationsarchiv/2026/detailseite-2026/tendenzen-im-zuschauerverhalten-2025) · [AGF data terms](https://www.agf.de/en/data/working-with-agf-data-and-copyrights) · [ARD survey scope](https://www.ard-media.de/fileadmin/user_upload/1_-_Dateiuploads_2026/Media_Market_Insights/Studien/Downloads/ARD_MEDIA_TV-Trend_2025.pdf#page=8)

Brazilian coverage of Ibope's 2026 Sponsorlink surf survey identifies a possible historical research cohort. The public reporting describes a nationwide online adult sample and counts declared interest. Retrieve the primary questionnaire, earlier-wave scope and terms before adding estimates or comparing years. This survey is about surfing interest, with no WSL event-viewership estimate. [Trade reporting](https://maquinadoesporte.com.br/wsl/ibope-aponta-532-milhoes-de-fas-de-surfe-no-brasil-e-crescimento-de-113-desde-2019/) · [Method details](https://veja.abril.com.br/esporte/base-de-fas-de-surfe-no-brasil-mais-que-dobra-segundo-pesquisa-do-ibope/)

## U.S. named-category fandom and the YouGov market sample

Ipsos’s December 4–6 probability sample gives NFL fandom at 47%, college football at 33%, baseball at 32% and men’s basketball at 29% among 1,012 U.S. adults. The 681-person sports-fan subset uses its own proportions. Pickleball’s 5% is the lowest published value among the 15 named adult options. Respondents could name several categories. The October baseball and women’s basketball labels use a different scope. [Ipsos topline](https://www.ipsos.com/sites/default/files/ct/news/documents/2026-12/Ipsos%20MLB%20Lockout%20Poll%20Topline%2012.11.2026_1.pdf#page=1)

YouGov’s February 2025–January 2026 wave gives association football followership in 36 separate markets. Examples include Indonesia 41%, Great Britain 35%, Mexico 27%, Japan 16%, Canada 14% and the U.S. 12%. The survey excerpt provides one sport per market and omits market sample sizes. Each point remains a market observation. [YouGov chart](https://d3nkl3psvxxpe9.cloudfront.net/documents/WP-2026-04-US-World-Cup-Report-FINAL.pdf#page=6)

Six Ostrava 2026 ball hockey medal games now have official spectator counts. The men’s A final drew 5,689 and the women’s final drew 3,012. Both were at Ostravar Aréna. The men’s B bronze game drew 87 in the smaller Multifunctional Arena. These values belong to the six-game venue attendance cohort. [Official scorecard receipts](atlas-isbhf-ostrava-2026-bundle.json)

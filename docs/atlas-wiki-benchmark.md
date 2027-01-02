# Atlas research batch benchmark

Measured December 27, 2026 on the frozen wiki-v1 inventory. First reviews,
accepted identity scopes and completed dossier evidence are different units.

| Batch sample | Measured throughput | Measurement scope |
| --- | --- | --- |
| WIKI-I009–I028, grouped official sources | 20 batches, 487 candidate IDs and 548 occurrences in 26 minutes | From the prior I008 receipt to I028. This is elapsed time including unrelated checks between receipts. |
| WIKI-I005–I105, whole new candidate pass | 101 batches, 2,113 candidate IDs and 2,502 occurrences | About 89 minutes between the first and last newly saved receipts. Work before the first save is outside the interval. The four earlier receipts brought the frozen total to 2,176 candidates and 2,605 occurrences. |
| Sixty-seven two-dossier batches | 134 scoped drafts, median 3m49s per pair, range 1m45s–6m34s | Self-reported elapsed time per pair. Workers sometimes ran in parallel. Search phrases are a workload proxy and include issued phrases in one failed mixed search. |

## Dossier samples

| Pair | Elapsed | Search phrases |
| --- | --- | --- |
| Baseball, Netball | 5m 17s | 46 |
| Pesäpallo, Wheelchair basketball | 5m 36s | 52 |
| Ski mountaineering, Fierljeppen | 4m 53s | 32 |
| Ringball, Korfball | 3m 28s | 31 |
| Sepak takraw, Tchoukball | 3m 53s | 28 |
| Novuss, Ringo | 4m 22s | 22 |
| Fistball, Goalball | 4m 13s | 23 |
| Crokinole, Cestoball | 3m 49s | 28 |
| Mölkky, Ice stock sport | 3m 55s | 31 |
| Kabaddi, Kho kho | 3m 35s | 31 |
| Boccia, Padel | 5m 08s | 36 |
| Go, Xiangqi | 3m 38s | 22 |
| Roundnet, Footbag | 4m 37s | 45 |
| Table tennis, Badminton | 4m 01s | 45 |
| Squash, Beach volleyball | 4m 59s | 47 |
| Canoe slalom, Inline speed skating | 4m 41s | 36 |
| Olympic weightlifting, Powerlifting | 3m 50s | 35 |
| Rowing, Sprint canoe format | 4m 12s | 38 |
| Pararowing, Paracanoe | 4m 29s | 38 |
| Paraclimbing, Para-alpine skiing | 4m 47s | 57 |
| Para biathlon, Paralympic cross-country skiing | 4m 16s | 34 |
| Para snowboard, Wheelchair curling | 4m 04s | 60 |
| Sledge hockey, Deaf basketball | 3m 54s | 63 |
| Breaking, Para dance sport | 5m 35s | 38 |
| Padbol, Football tennis | 3m 55s | 59 |
| Beach hockey, Quad hockey | 4m 52s | 38 |
| Eight-ball, Nine-ball | 4m 42s | 74 |
| Para-badminton, Para table tennis | 6m 34s | 64 |
| Blackball, Straight pool | 4m 32s | 61 |
| One-cushion carom, Balkline | 3m 43s | 42 |
| Adaptive Standing Tennis, Wheelchair tennis | 5m 49s | 62 |
| Kaisa, Miniature golf | 3m 38s | 49 |
| Ssireum, Capoeira | 3m 38s | 48 |
| Woodball, Stone skipping | 2m 03s | 9 |
| Camel racing, Gungdo | 2m 31s | 32 |
| Gillidanda, Canyoning | 3m 05s | 34 |
| Slingshotting, Strongman | 2m 13s | 8 |
| Real Tennis, Road tennis | 3m 04s | 46 |
| Cricket, Table Cricket | 2m 07s | 7 |
| Rugby union, American football | 4m 16s | 55 |
| Artistic gymnastics, Rhythmic gymnastics | 3m 37s | 59 |
| Water polo, Gaelic football | 1m 45s | 8 |
| Hurling, Box lacrosse | 3m 43s | 48 |
| Horse polo, Arena polo | 3m 25s | 12 |
| Hardcourt Bike Polo, Segway polo | 2m 10s | 12 |
| Mountain running, Snowshoe running | 3m 11s | 37 |
| Field lacrosse, Field hockey | 4m 20s | 41 |
| Cornhole, Horseshoes | 2m 15s | 12 |
| Canicross, Bikejoring | 3m 29s | 20 |
| Disc golf, Ultimate | 3m 58s | 52 |
| Jukskei, Dartball | 1m 51s | 12 |
| Trail running, Fell running | 4m 28s | 32 |
| Jianzi, Wushu | 2m 13s | 14 |
| Soft tennis, Pickleball | 5m 00s | 60 |
| Sumo, Kurash | 2m 11s | 14 |
| Tower running, Skyrunning | 2m 52s | 29 |
| Indoor handball, Wheelchair handball | 4m 41s | 55 |
| Tennikoit, Throwball | 2m 20s | 12 |
| Cross country running, Marathon | 3m 25s | 42 |
| Triathlon, Duathlon | 3m 10s | 46 |
| Eton fives, Rugby fives | 2m 21s | 12 |
| Indoor volleyball, Sitting volleyball | 3m 20s | 32 |
| American handball, Gaelic handball | 2m 17s | 14 |
| Snow volleyball, Beach volleyball 4x4 | 2m 35s | 31 |
| Racewalking, Blind baseball | 3m 49s | 31 |
| Five-pin bowling, Candlepin bowling | 3m 05s | 20 |
| 3x3 basketball, Futsal | 3m 21s | 35 |

Median issued search phrases per pair was 35. Primary sources, local guide
reuse and direct URL checks vary by subject. Search phrases are different
from HTTP calls or model tokens. These samples do not establish a
like-for-like token or cost result between operator methods.

Source reuse can produce more calendar coverage with fewer rights checks.
The [Chengdu edition bundle](atlas-world-games-chengdu-2025-bundle.json) reuses
a reviewed historical broadcast notice for 11 sport sessions in 40 markets.
The same edition announcement is stored once, and no session inherits playback
rights from it. The most important QA result was the August 13 women's fistball
final date from match report W22, which supersedes an August 12 retrospective
date in the working evidence.

The Pararowing and Paracanoe pair reused nine distinct sources and four shared
parent records through the Rowing and Sprint canoe passes. It still required
class-specific results and session coverage checks. The [Milano Cortina receipt](atlas-milano-cortina-2026-paralympic-bundle.json)
reuses one edition directory, including its original territory labels, for six
dated medal events across the same 40 markets.

See the [frozen scope](atlas-wiki-scope.md), [research acceptance receipt](data/atlas-wiki-accepted-research-identities.json)
and [tracker](atlas-dashboard.html) for current counts and open work.

## Four-profile batches

| Pack | Drafts | Elapsed | Elapsed per profile | Search phrases | What could be shared |
| --- | ---: | ---: | ---: | ---: | --- |
| WIKI-D220 board and tow sports | 4 | 3m35s | 54s | 21 | Shared IWWF sources for wakeboarding and wakesurfing. Kept distinct rulebooks and evidence for windsurfing and standup paddleboarding. |
| WIKI-D309 orienteering | 4 | 3m59s | 60s | 43 | Shared IOF rules, event and result indexes. Individual event and market evidence still needed. |
| WIKI-D419 adaptive and snow disciplines | 4 | 5m34s | 84s | 75 | Shared Atlas first review, triathlon venue notes and market plan. Separate governing bodies and viewing sources. Five issued phrases were in a failed search call. |
| Canoe racing, rafting and outrigger | 4 | 4m27s | 67s | 20 | Shared ICF research for canoe marathon and wildwater. World Rafting and IVF required their own results and event sources. |
| WIKI-D368 and D369 multisport | 4 | 4m10s | 63s | 59 | Shared World Triathlon rules and Abu Dhabi location evidence. Adventure racing needed a separate organizer and jury decision. |
| Field and indoor team codes | 4 | 6m04s | 91s | 96 | Shared FIFA source discovery across football codes, with separate finals and rights. Rugby league and indoor cricket needed separate governing and viewing evidence. |
| Obstacle and cycling disciplines | 4 | 4m48s | 72s | 48 | Shared UCI results and rules across three cycling disciplines. Obstacle racing needed separate organizer evidence. |
| Regional precision and court sports | 4 | 4m51s | 73s | 26 | Shared research and market schema. NDBC, ISA, World Bowls and CBI/USBF evidence stayed separate. |
| Adaptive rugby, football and Torball | 4 | 4m55s | 74s | 74 | Rugby league reused verified edition rights across its draws. The other codes used different organizers. |
| Road, freestyle, trials and Para cycling | 4 | 5m42s | 86s | 51 | Shared UCI rule and event discovery. Separate official results and session/market evidence. |
| Strength disciplines | 4 | 3m19s | 50s | 19 | Shared research structure, independent IFBB, IUKL, CrossFit and WAF sources. |
| Cricket codes and Rounders | 4 | 5m21s | 80s | 96 | Two draws shared an Australian federation event and all-games stream announcement. Separate results and playback evidence. |
| Alpine, jumping, combined and Telemark | 4 | 4m47s | 72s | 59 | Shared FIS scoring and calendar discovery. Weather changes and territorial coverage stayed discipline-specific. |
| Acrobatic, aerobic, trampoline and DMT | 4 | 3m22s | 51s | 15 | Shared World Gymnastics discovery plus one edition rights sheet across two distinct events. |
| World Skate competition codes | 4 | 3m33s | 53s | 16 | Reused the ASU26 event, with separate discipline rules and finals. |
| Sliding sports and skibob | 4 | 5m25s | 81s | 73 | Shared Cortina venue and IBSF discovery. FIL and FISB results and rights were separate. |
| Basque pelota and racquetball | 4 | 7m17s | 109s | 85 | Three FIPV profiles shared the edition and archive. IRF evidence remained independent. |
| Performance and gymnastics | 4 | 3m48s | 57s | 20 | Shared research approach, with distinct ICU, IFAGG, IBTF and IRV rules and results. |
| Figure disciplines and curling | 4 | 4m50s | 73s | 60 | Two ISU profiles shared an edition and rights leads with separate events. Curling used its own source. |
| Billiards and pool | 4 | 4m17s | 64s | 15 | Shared WPBSA rules for two codes. Artistic billiards and artistic pool use separate governing scopes. |
| Racquet and net sports | 4 | 4m49s | 72s | 56 | Used ITF/APTA/FIR/BBFI source leads independently. Verified scope conflicts and close alternatives. |
| Wrestling disciplines | 4 | 6m37s | 99s | 79 | Two styles shared the Astana results book. Beach and Canarian evidence remained event-specific. |
| Aquatic disciplines | 4 | 5m32s | 83s | 41 | Three CMAS dossiers reused the common source pattern. Artistic swimming used a separate World Aquatics edition. |
| Regional cue games | 4 | 3m19s | 50s | 18 | Shared research approach. The four codes used separate sources and photo-scope checks. |
| Gateball, Ground golf, Park golf and Croquet | 4 | 3m11s | 48s | 14 | Reused the lawn-game workflow, while organizer and image evidence remained separate. |
| FootGolf, Pitch and putt, Speed golf and Swingolf | 4 | 3m08s | 47s | 16 | Reused the golf-derived scope and verified several distinct governing bodies and formats. |
| Double disc court, Guts, Carrom and Table hockey | 4 | 3m36s | 54s | 21 | Used compact event proof and independent federation or organizer results. |
| Glíma, Gouren, Schwingen and SAMBO | 4 | 6m39s | 100s | 80 | Kept regional and international sports distinct. Verified action photo leads for all four. |
| Underwater orienteering, Underwater photography, Freediving and Swimrun | 4 | 4m49s | 72s | 47 | Used distinct results and withheld a conflicting finish duration. |
| Surfing, Bodyboarding, Skimboarding and Surf kayaking | 4 | 5m20s | 80s | 56 | Reused intake for wave sports and validated each competition and organizer's coverage independently. |
| Judo, Para judo, Taekwondo and Para taekwondo | 4 | 8m36s | 129s | 99 | Shared the taekwondo event and its protocol. Paired codes still needed separate sessions and viewing evidence. |
| Disc dog, Agility, Obedience trial and Rally obedience | 4 | 4m27s | 67s | 17 | Reused the AKC source family across three scopes and checked event and rule version separately. |
| Kiteboarding, Sailing, Land sailing and Hydroplane racing | 4 | 5m38s | 85s | 71 | Shared World Sailing source discovery. Independently checked four results, service scopes and a weather-affected race clock. |
| Boomerang, Kubb, Tejo and Finnish skittles | 4 | 3m17s | 49s | 21 | Shared the regional precision workflow and kept conflicting edition dates and rule versions open. |
| Épée, Foil, Sabre and Wheelchair fencing | 4 | 7m44s | 116s | 66 | Shared Hong Kong rules, individual results and edition rights across three disciplines. Cardiff used separate evidence. |
| Underwater football, Water basketball, Jetsprint and Underwater target sport | 4 | 5m13s | 78s | 67 | A verified recreation session and a cancelled event tested handling of missing event winners. |
| Irish road bowling, Ten-pin bowling, Bocce volo and Boccette | 4 | 3m03s | 46s | 21 | Used official result sources and kept two dated broadcaster listings separate from current replay access. |
| Pinball, Mahjong, Scrabble and Backgammon | 4 | 3m12s | 48s | 26 | Used official scores and separated Scrabble standings from its title playoff. |
| Fencing, Kendo, Karate and Kickboxing | 4 | 5m40s | 85s | 57 | Reused the FIE venue and edition evidence. Resolved a venue conflict and retained exact session and market scopes. |
| Beach korfball, Indoor netball, Kin-Ball and Power hockey | 4 | 5m24s | 81s | 72 | Checked conflicting media dates and match indicators against official results. |
| Chess, Chess960, Contract bridge and Shōgi | 4 | 3m05s | 46s | 19 | Reused federation and exact match workflows. Resolved a bridge bulletin score conflict against federation reporting. |

| Boxing, Savate, Muay Thai and Sanda | 4 | 7m04s | 106s | 70 | Separated exact boxing and Muay Thai destinations from Savate and Sanda viewing leads. |
| Janggi, Makruk, Skat and Diplomacy | 4 | 4m14s | 64s | 21 | Kept a Makruk numerical audience lead out of the comparable panel pending method and terms. |
| Blind football, CP football, Amputee football and Wheelchair Australian rules football | 4 | 6m11s | 93s | 53 | Checked governing bodies, event winners and exact media at the ruleset level. |
| Biathlon, Roller skiing, Speed skiing and Grass skiing | 4 | 5m30s | 83s | 53 | Reused official timing source discovery, with a canceled final and a finals-block clock recorded separately. |
| Sport stacking, Arimaa, Yo-yoing and Long drive | 4 | 3m35s | 54s | 31 | Separated organizer title confirmation from exact final scores, dates and local rights. |
| Ringette, Broomball, Ball hockey and Blind hockey | 4 | 3m54s | 59s | 56 | Tracked replay and result precision separately and linked the Canadian Ringette final to domestic edition rights. |

| Pool, Carom billiards, Rackets and Crossminton | 4 | 3m13s | 48s | 27 | Reused the Blois match already scoped in three-cushion and reconciled the final inning counts against the signed table. |
| Horseball, Polocrosse, Pato and Eventing | 4 | 3m35s | 54s | 42 | Contrasted mounted rulesets and kept 13 eventing market confirmations at their announced delivery modes. |
| Drag racing, Stock car racing, Tractor pulling and Motocross | 4 | 5m29s | 82s | 47 | Separated exact schedules from sessions and retained Motocross listings with their announced territories and live or delayed modes. |
| Stoolball, Oină, Pärk and Elle | 4 | 3m14s | 49s | 21 | Used domestic evidence and held an AI-generated image out of the real-play asset list. |
| Australian football, Canadian football, Camogie and Shinty | 4 | 4m14s | 64s | 42 | Verified completed championship finals with relevant local destinations and retained conflicting clock evidence. |

| Bandy, Rinkball, Motoball and Cycleball | 4 | 4m30s | 68s | 18 | Benchmarked official competition sources separately after a common local-language search workflow. |
| Kart racing, Rallying, Enduro and Sim racing | 4 | 6m44s | 101s | 58 | Separated final stage and series champions and virtual circuit from physical studio. |
| Basketball, Tennis, Golf and Dodgeball | 4 | 5m35s | 84s | 60 | Corroborated event-level and territory-specific broadcaster routes in major and developing sports. |
| Jokgu, Peteca, Biribol and Paleta frontón | 4 | 2m51s | 43s | 28 | Used organizer-level primary event evidence and kept scores and photo clearances open where evidence ran out. |
| Skateboarding, Snowboarding, Roller derby and Modern pentathlon | 4 | 6m24s | 96s | 66 | Cross-checked exact result and media timing across four official federation or league paths. |
| Tamburello, Valencian pilota, Hornussen and Yukigassen | 4 | 3m00s | 45s | 19 | Retained official results, including a previous completed Yukigassen edition and next scheduled edition. |
| Flag football, Arena football, International rules football and Ladies’ Gaelic football | 4 | 5m22s | 81s | 51 | Kept rulesets separate and distinguished the historical hybrid result from a 2026 Australian-rules fixture. |

| Trugo, Teqvoly, Ritinis and Kolf | 4 | 2m52s | 43s | 23 | Kept regional source archives and competition levels separate. |
| Czech handball, Rollball, Hemsball and Speed-ball | 4 | 3m07s | 47s | 22 | Retained exact local episodes and held an award claim when its primary document remained unavailable. |
| Walking football, Minifootball, Freestyle football and Sprint football | 4 | 4m24s | 66s | 52 | Kept shoot-outs, exact kickoff and broadcast timing in separate fields. |
| Paragliding, Drone racing, Gliding and Hang gliding | 4 | 6m54s | 104s | 64 | Reused FAI result and tracking families. Separated task gate opening, measured performances and race footage. |
| Kickball, Ki-o-rahi, Atya patya and Langdi | 4 | 3m47s | 57s | 23 | Bounded school and national results to the correct levels and marked image permission gaps. |
| Hot air ballooning, Slacklining, Indoor skydiving and Mountaineering | 4 | 3m59s | 60s | 35 | Distinguished launch and venue revisions, event phases and award ceremony location. |
| Harrow football, Winchester College football, Circle rules football and Para-athletics | 4 | 4m49s | 72s | 42 | Held school scores where unreported, preserved one historical exact replay and tracked a medal rerun. |

| Jugger, Mallakhamba, Charrería and Showdown | 4 | 2m20s | 35s | 18 | Retained separate competition scopes and coarse programme clocks. |
| Hyrox, Pigeon racing, Sled dog racing and Amateur radio direction finding | 4 | 2m30s | 38s | 19 | Held disputed Hyrox clocks and conflicting pigeon entrant counts. |
| Vovinam, Mixed martial arts, Pencak Silat and Brazilian jiu-jitsu | 4 | 3m02s | 46s | 43 | Preserved the original IBJJF final result and subsequent revised podium. |
| Mounted archery, Ice yachting, Quadrathlon and Nordic walking | 4 | 5m13s | 78s | 48 | Reused governing references and preserved the separate World Archery source hold. |
| Acro dance, Artistic cycling, Color guard and TeamGym | 4 | 2m16s | 34s | 16 | Distinguished event formats and held photo permissions where needed. |
| Hockey5s, Indoor hockey, Inline hockey and Rink bandy | 4 | 3m56s | 59s | 54 | Recorded exact replay catalogue entries and separated near-identical matchups. Three phrases were repeated after a search error. |
| Dressage, Equestrian vaulting, Show jumping and Para-equestrian | 4 | 5m23s | 81s | 47 | Reused Aachen sources and recorded the host programme and broadcaster clocks separately. |

| Rope jumping, Tumbling, Double Dutch and Martial Arts Tricking | 4 | 2m20s | 35s | 15 | Kept shared jump-rope sources scoped by format and held unverified outcomes. |
| AirBadminton, Footbag net, Footvolley and Bossaball | 4 | 2m34s | 39s | 17 | Distinguished organizer and archive scores and historical editions. |
| Cycle speedway, Pedal car racing, Ice cross downhill and Model yacht racing | 4 | 2m39s | 40s | 15 | Anchored dated awards and marked representative photo scope and rights. |
| Lacrosse, Lacrosse sixes, Rugby sevens and Snowboard cross | 4 | 4m37s | 69s | 57 | Reused the exact field lacrosse final instead of adding a second fixture. |
| Endurance riding, Reining, Harness racing and Mounted games | 4 | 5m12s | 78s | 42 | Separated live from delayed TV and programme from actual starts. |
| Drifting, Rallycross, Rally raid and Supercross | 4 | 5m29s | 82s | 55 | Preserved race stage, vehicle start, class result and edition rights separately. |
| Bareback Bronc Riding, Bull riding, Saddle Bronc Riding and Barrel racing | 4 | 3m54s | 59s | 46 | Four separate results share one NFR Round 10 performance. |
| Ballon au poing, Frisian handball, Longue paume and Klootschieten | 4 | 2m50s | 43s | 16 | Preserved the exact local result stage and held image-only rank evidence. |

| Escala i corda, Llargues, Galotxa and Raspall | 4 | 4m33s | 68s | 26 | Used federation, municipal and university records. Held mismatched scoring notation. |
| Legends car racing, Midget car racing, Sprint car racing and Truck racing | 4 | 3m22s | 51s | 53 | Separated exact finals from day archives, other classes and region labels. |
| Supermoto, Sidecar racing, Motorcycle Trial and Canopy piloting | 4 | 3m41s | 55s | 49 | Separated verified clocks, replay listings and restricted timing records. |
| Breakaway roping, Steer roping, Steer wrestling and Chuckwagon racing | 4 | 5m57s | 89s | 45 | One shared NFR reference and three separate competition records, with a timing discrepancy held. |
| Bat and trap, Brännboll, Over-the-line and Pelotica de goma | 4 | 2m56s | 44s | 32 | Held edition-mixed and unsourced historical details and preserved two action-photo gaps. |
| Cutting, Campdrafting, Tent pegging and Cirit | 4 | 3m45s | 56s | 55 | Preserved exact individual results and held conflicting team rankings. |
| Collegiate wrestling, GAA rounders, Wheelchair lacrosse and Wheelchair pickleball | 4 | 2m28s | 37s | 19 | Newly admitted governed scopes, with duplicate wheelchair lacrosse occurrences linked to one profile. |

| Grand Prix motorcycle racing, Superbike racing, Freestyle skiing and Competition aerobatics | 4 | 4m50s | 73s | 66 | Kept restrictive timing sheets as link evidence and used independent Olympic sport sources. |
| Dock jumping, Flyball, Dog scootering and Sheepdog trial | 4 | 3m40s | 55s | 68 | Retained exact licensed viewing leads with programme and playback limitations. |
| Powered paragliding, Wingsuit flying, Skysurfing and Mounted orienteering | 4 | 4m13s | 63s | 28 | Distinguished qualifying stages, historical broadcasts and actual starts. |
| Treibball, Schutzhund, Hound trailing and Lure coursing | 4 | 3m11s | 48s | 47 | Kept umbrella events, competition stages and separate cancellations distinct. |
| New Zealand Indoor Bowls, Five-pins, Sinuca brasileira and Straight rail | 4 | 4m21s | 65s | 33 | Separated sanctioned match results from preliminary or missing source rows. |
| 3000 metres steeplechase, Club throw, Decathlon and Heptathlon | 4 | about 4m30s | 68s | 39 | Three Birmingham profiles reuse the edition viewing evidence, while Tunis Class F51 stays separate. |

| Laser-run, Triathle, Tetrathlon and Paralympic powerlifting | 4 | 3m42s | 56s | 47 | Reused the Funchal parent competition and retained clock discrepancies. |
| Four-wall paddleball, One-wall paddleball, Paddle tennis and Touchtennis | 4 | 3m09s | 47s | 35 | Reused exact editions and kept historical evidence and regulated access separate. |
| Bass fishing, Fly fishing, Ice fishing and Spearfishing | 4 | 3m36s | 54s | 48 | Verified the discipline-specific result units and published video scope. |
| Slamball, Piterbasket, Roller soccer and Socca | 4 | 2m54s | 44s | 34 | Held Piterbasket's missing result and photo permission. |
| Special hockey, Australian handball, Hardball squash and Tambourelli | 4 | 3m29s | 52s | 46 | Two exact replay leads and an explicitly unresolved Australian handball result. |
| Calcio Fiorentino, Field game, Wall game and Jorkyball | 4 | 2m37s | 39s | 21 | Preserved distinct school competition identities and held ambiguous date and score details. |
| Bunnock, Varpa, Jeu provençal and Beep baseball | 4 | 4m50s | 73s | 65 | Four edition-specific results, with two exact video listings. |
| Aikido, Taidō, Shooto and Armored combat | 4 | 4m00s | 60s | 47 | Separated a demonstration from ranked contests and retained source disagreement. |
| Indoor archery and Target archery | 2 | about 3m | about 90s | 11 | Independent NFAA editions and discipline evidence, separate from the held World Archery calendar. |
| Bare-knuckle boxing, Lethwei, Canne de combat and Fast-pitch softball | 4 | 3m21s | 50s | 32 | Separated conflicting dates, future rules and historical final evidence. |
| Iaido, Kyūdō, Paintball and Archery | 4 | 2m42s | 41s | 34 | Reused the independently verified NFAA edition in the Archery overview. |

The median two-profile batch in the initial benchmark took 3m49s, about 115
seconds per profile. The 104 four-profile batches ranged from about 34 to 129 seconds
per profile and from about 4 to 25 query phrases per profile. Scope and
source difficulty vary. These figures capture wall time and issued search
phrases only. Billed tokens and complete retrieval counts were unavailable.
Continue measuring different shared-source packs before setting a single
throughput target.

## Bulk event source benchmark

The [Beijing short-course swimming dossier](atlas-dossier-swimming.md) used one
organizer-linked LENEX file to normalize 45 medal events from 41 ordinary finals
and four split timed finals. The successful local parse and evidence checks took
about one second after the download. Source discovery, transfer time, failed
retrievals, timing reconciliation, markets and photography are separate work.
Keep the local original and its content hash, group related phases under the
edition event number and retain the official podium or flag a derived timed-final
ranking. The 22 named markets come from one public edition rights notice, with a
separate exact Peacock listing. Actual start and playback gates remain open.

## Second-pass scope samples

| Source family | Candidates | Wall time | Issued search phrases | Dispositions |
| --- | ---: | ---: | ---: | --- |
| Acrobatic arts, air sports and dance | 18 | 2m12s | 42 | 9 admitted, 1 reused, 6 retained within parent profiles, 2 unresolved. Thirteen existing exact source links reused. |
| Wrestling | 18 | 3m15s to draft | 61 | 11 admitted, 1 reused, 3 retained within parent profiles, 3 unresolved. Validation followed the measured checkpoint. |
| Bat-and-ball formats | 16 | 7m07s | 39 | 8 admitted, 2 newly nested, 1 existing nesting confirmed, 5 unresolved. |

A follow-up hold records attempted research and remains open. An existing disposition
confirmed in a second review earns no new closure. Simultaneous worker durations
must not be summed as elapsed project time. Token prices and billed token counts were
unavailable. Use wall time, evidence reuse, search phrases, and cases resolved as separate measures.

| Follow-up dossier sample | Profiles | Wall time | Search phrases |
| --- | ---: | ---: | ---: |
| Standard DanceSport, International Latin, Salsa and Acrobatic Rock and Roll | 4 | 2m53s | 37 |
| Pole Sport, Chase Tag and three competitive flying/model profiles | 5 | 3m16s | 46 |
| Aquathlon, scholastic, catch and Alysh wrestling | 4 | 4m04s | 26 |
| Scottish, Cornish, Collar and Elbow, Cumberland and Westmorland wrestling | 4 | 3m52s | 43 |
| Banana Ball, Wiffleball, 16-inch softball and Last Man Stands | 4 | 4m03s | 23 |

Freshness and confidence remain separate from batch throughput. Each draft must
name the source and disclose missing clocks, coverage, photos and territory checks.

Later scope passes reviewed sixteen board, gymnastics and kite entries in 3m18s
with 76 phrases (14 admissions, one nested and one hold, with 11 exact sources
reused). Sixteen court and ball entries took 4m45s with 19 phrases (14 admissions
and two alias matches). A third alias, the separate Unicycle basketball listing,
was verified from its first review without creating a second profile. A focused
second look located substantive organiser, archive and rules evidence for the five
previously held bat-and-ball entries. It cleared their scoped identities while
leaving outstanding edition and rights questions open.

The full court dossier batch took 4m09s for five, 4m for four and 4m47s for the
last five. The four reopened ball-game profiles excluding T10 took 3m06s. This
sample captures profile drafting and structured verification with reused sources.

## Motorsport, tabletop, endurance and competition formats

| Scope sample | Candidates | Wall time | Search phrases | Result |
| --- | ---: | ---: | ---: | --- |
| Motorsport | 16 | 4m52s | 70 | 15 admissions and one reuse. Eleven exact source links reused. |
| Endurance and tabletop | 17 | 3m16s | 68 | 15 admissions, one reuse and one hold. Fourteen exact source links reused. |
| Cue sports, golf and adaptations | 16 | 6m12s | 32 | Six admissions, seven nested and three holds. |
| Governed formats across seven initial batches | 11 | 2m12s | 58 | Eleven admissions. Ten exact source links reused. |
| Specialty disciplines and judged competitions | 15 | 4m52s | 69 | Fourteen admissions and one nested placement. |
| Animal competition scope | 14 | 3m42s | 82 | Twelve admissions and two holds. |
| Traditional sport scope | 12 | 4m55s | 32 | Seven admissions, two nested placements and three holds after evidence review. |
| Final specialty discipline scope | 9 | 3m31s | 31 | Seven admissions, one profile reuse and one regional variant nested. |
| Athletics track and field formats | 15 | 3m54s | 23 | Fourteen nested and one hold. Exact distances and standing variants retain separate evidence. |
| Remaining bat-and-ball format candidates | 16 | 4m39s | 102 | Eight bounded admissions, six nested and two holds. Sixteen exact URLs reused. |

| Dossier sample | Profiles | Wall time | Search phrases | Evidence reuse |
| --- | ---: | ---: | ---: | --- |
| Drag boats, powerboats, autograss and banger racing | 5 | 4m49s | 59 | Prior scope and event evidence reused. |
| Ultra-triathlon, two rowing forms, slot cars and Mini 4WD | 5 | 2m39s | 33 | 17 existing scope URLs. |
| Written quiz, sudoku, gomoku and two tabletop football codes | 5 | 2m55s | 43 | 18 exact scope URLs. |
| Cue-play Goriziana, Crokicurl, Taistelupetankki, Fowling and beach dodgeball | 5 | 4m58s | 24 | Existing rules and edition leads reused. |
| Time attack, Japanese Auto Race, SuperEnduro, motorcycle drag racing and World Supersport | 5 | 5m19s | 42 | Existing sport and promoter sources supplemented with exact event cards. |
| Basque stone lifting, aeronautical pentathlon, speedrunning, programming and debate | 5 | 2m56s | 31 | 19 accepted-scope URLs. |
| Air guitar, competitive eating, drum corps, flair bartending and marching band | 5 | 4m57s | 17 | Prior rule and event sources reused. |
| Court and throw profiles | 5 | 5m21s | 35 | Existing rules and sanctioned-event leads reused. |
| Motorsport specialty profiles | 5 | 4m09s | 29 | Existing scope leads paired with class-specific schedules and results. |
| Animal competition profiles | 5 | 3m14s | 25 | Organizer sources reused for disciplines and divisions. |
| Combat sport profiles | 5 | 3m11s | 19 | Governing and dated programme sources reused. |
| Follow-up combat sport profiles | 2 | 1m47s | 7 | Existing scope sources reused. |
| Follow-up animal competition profiles | 5 | 4m35s | 36 | Prior scope leads supplemented with event and class results. |
| Inline Alpine, motorcycle stunt, BASE race, snowmobile watercross and Virtual Taekwondo | 5 | 3m12s | 25 | Previously scoped sources supplemented with classification and format checks. |
| Vintage base ball and four bounded cricket codes | 5 | 1m19s | 0 | Fifteen exact locators from scope research converted to profiles. |
| Windball, Vitilla and Danish longball | 3 | 2m10s | 6 | Nine prior locators reused alongside exact edition checks. |
| Jallikattu, Tōgyū and Kambala | 3 | 2m12s | 35 | Three first-review URLs and 15 distinct scope and edition locators. |
| Course landaise and Idi probak | 2 | 2m40s | 13 | Two first-review URLs and nine distinct scope and edition locators. |
| Power Slap, Pankration, Shoot Boxing and Unifight | 4 | 3m10s | 30 | Four exact first-review locators reused. |
| Silambam, Chanbara, Gatka and Jōdō | 4 | 4m40s | 35 | Four first-review URLs reused across governance and event checks. |
| Target competition scope | 11 | 6m55s | 27 | Twenty-six distinct scope and edition locators. Eleven admissions. |
| First six target competition drafts | 6 | 2m33s | 0 | Reused the audited scope and event receipt. |
| WCA European Championship finals | 11 | — | — | One public programme payload and one podium page supplied 11 scoped final rows across two first-review batches. |

Each combination contributes one disposition per frozen ID. Scope decisions
and dossier drafts measure different work. A complete 40-market matrix includes
unknowns and cannot serve as a rights or playback count.

## December 28 format samples

| Scope sample | Candidates | Wall time | Search phrases | Result |
| --- | ---: | ---: | ---: | --- |
| Football and rugby variants | 16 | 5m02s | 91 | Ten admissions and six nested. Fifteen exact first-review URLs reused. |
| Folklore, gridiron, Australian football and tennis | 16 | 6m03s | 79 | Six admissions and ten nested. Sixteen exact first-review URLs reused. |
| Athletics subevents | 11 | 3m06s | 19 | Eleven nested. Flat race and hurdles labels keep their own scopes. |
| Bat-and-ball formats | 11 | 5m19s | 114 | Five admissions, five nested and one hold. Eleven first-review URLs reused. |

| Dossier sample | Profiles | Wall time | Search phrases | Evidence reuse |
| --- | ---: | ---: | ---: | --- |
| World Sevens Football, Swamp Football, Three-Sided Football, OmegaBall and Rugby League Nines | 5 | 2m53s | 10 | Eighteen scope URLs reused. |
| League Tag, RFL Touch Rugby League, Beach Rugby, RugbyX and Snow Rugby | 5 | 2m38s | 0 | Verified the earlier edition locators directly. |
| Six community football traditions | 6 | 3m31s | 11 | Reused the first-review and second-pass event links, and distinguished current fixtures from historical results. |

Search phrases count the requests issued. Wall time includes research and
receipt preparation. The samples measure research output and source reuse.

| December 28 follow-up scope sample | Candidates | Wall time | Search phrases | Result |
| --- | ---: | ---: | ---: | --- |
| Orienteering, wheels and skating | 15 | 5m30s | 24 | Six admissions, seven nested, two holds. Eight exact first-review links reused. |
| Court codes, basketball and polo | 16 | 8m15s | 92 | Nine admissions, one profile reuse, three nested and three holds after lead review. |
| First animal-event group | 13 | 4m25s | 81 | Six admissions, four nested and three holds. |

The five bat-and-ball drafts took 1m48s and reused 21 exact links. Six wheels
and skating drafts took 3m with six new search phrases. Nine court and polo
drafts took 4m53s with 33 phrases. The six animal profiles took 3m22s,
with ten phrases and 23 reused scope URLs.

| Final format and family samples | Candidates | Wall time | Search phrases | Applied decisions |
| --- | ---: | ---: | ---: | --- |
| Tabletop formats | 15 | 4m37s | 22 | Three admissions, nine nested or recreational modes, three holds. The separate Poker family entry owns the WSOP dossier. |
| Second animal-event group | 16 | 4m03s | 70 | Twelve admissions, three nested, one hold. The IMBA youth circuit stays in the Bull riding profile. |
| Court and field codes | 16 | 4m47s | 63 | Nine admissions, six nested, one hold. |
| Specialty formats | 12 | 2m53s | 79 | Nine admissions, two nested, one hold. Preserve Ski flying and Freestyle footbag in existing profiles. |
| Winter and mixed formats | 13 | 6m17s | 23 | Nine admissions, three nested, one hold. |
| Organized target events | 11 | 3m04s | 48 | Five admissions and six nested. |
| Opening family group | 20 | 1m38s | 9 | Twenty parent or heading placements. Twenty-six already-recorded sources reused. |

Drafting times were 1m52s for three draughts codes, 2m11s for eleven animal
or rural-competition scopes, 4m45s for nine court and field codes, 1m37s for
nine specialty profiles, 3m53s for nine winter and mixed formats and 2m13s for
five organized target profiles. These timings exclude production activation.

## Family and context review

The frozen family queue closed at 267 distinct candidates across eleven
cohorts. Small samples reused exact first-review receipts and retained named
leads under their supported scope. Cohorts ran in parallel, so their wall
times cannot be added to estimate elapsed operator time.

| Family sample | Candidates | Wall time | Search phrases | Applied result |
| --- | ---: | ---: | ---: | --- |
| School, playground and related codes | 25 | 1m47s | 12 | 23 contextual placements, one dossier admission and one hold. |
| Regional and equipment families | 25 | 5m24s | 48 | 25 contextual placements. |
| Touch, nine-a-side and floor hockey | 25 | 2m14s | 20 | 22 placements and three dossier admissions. |
| Stickball and indoor variants | 25 | 1m57s | 18 | 22 placements and three dossier admissions. |
| Longboarding through Eskrima | 25 | 5m11s | 38 | 25 placements. 24 distinct first-review locators reused. |
| Guns through Formula Regional | 25 | 4m08s | 22 | 19 placements and six scoped admissions. |
| American open-wheel through competitive archery | 27 | 5m37s | 5 | 26 placements and one Monster Jam admission. |
| Final targets, trials and puzzle families | 70 | 12m39s across three cohorts | 8 | 70 placements. The target and military entries carry classification only. |

| Context sample | Candidates | Wall time | Search phrases | Applied result |
| --- | ---: | ---: | ---: | --- |
| Adagio through Pigeon-shooting | 35 | 3m01s | 20 | 33 placements, Okie Noodling admission and one hold. |
| Alligator wrestling through Woggabaliri | 35 | 2m10s | 20 | 34 placements and one historical Roque admission. |
| Yubi lakpi through Newcomb ball | 35 | 3m19s | 42 | 29 placements and six narrow admissions. |
| Capoeira carioca through Water aerobics | 35 | 2m22s | 42 | 27 placements and eight competition-scope admissions. |
| Anaerobic exercise through Ski touring | 35 | 2m04s | 27 | 32 placements, one ice hockey alias and two historical Paralympic admissions. |
| Squash tennis through Danmyé | 35 | 6m41s | 16 | 32 placements and three scoped admissions. |
| Off-season variants through Sled | 35 | 3m47s | 48 | 31 placements, two admissions and two holds. |
| Target through Wheel of Fortune | 23 | 1m37s | 28 | 22 placements and one scoped Zurkhaneh admission. One query was reused for archive photo research. |

Three stickball and indoor drafts took 64 seconds using 14 previously sourced
locator appearances. Five later dossiers took 139 seconds using 15 distinct
prior locators. The Monster Jam draft took 103 seconds and used four search
phrases. Dossier timings refer to staging, with evidence gaps retained.
The six Yubi Lakpi through Hoover-Ball follow-up drafts took 234 seconds and
used 30 search phrases.

## Ambiguous entries

Each first-pass scope hold receives a bounded second review. A retained hold
records its missing evidence and a practical reopening trigger. A named
organizer or results class can support a scoped admission. An activity with
a recognized parent can close as context while retaining its event leads.

| Sample | Candidates | Wall time | Search phrases | Applied result |
| --- | ---: | ---: | ---: | --- |
| Gloving through Single wicket | 35 | 9m16s | 17 | Three admissions, nine context placements and 23 holds. |
| Tip-and-Run cricket through Beach basketball | 35 | 2m05s | 40 | Two admissions, 21 placements and 12 holds. |
| Hotshot through Foot hockey | 35 | 3m48s | 57 | Four admissions, one alias, 20 placements and 10 holds. |
| Hoverboard hockey through Squash-volleyball | 35 | 3m48s | 53 | Four admissions, eight placements and 23 holds. |
| Table squash through Baguazhang | 35 | 4m48s | 59 | Six admissions, 20 placements and nine holds. |
| Krav Maga through Schtick | 35 | 7m52s | 15 | Three admissions, three placements and 29 holds. |
| Seventh scope cohort | 35 | 4m43s | 57 | Seven admissions, 15 placements and 13 holds. |
| Road skating through Dogic | 35 | 2m38s | 57 | Four admissions, 17 placements and 14 holds. |
| Ninth scope cohort | 35 | 2m42s | 43 | Seven admissions, 27 placements and one hold. |
| Three-dimensional chess through Wire loop game | 35 | 4m03s | 67 | Three admissions, two profile reuses, 23 placements and seven holds. |
| Chariot racing through Brockian Ultra-Cricket | 35 | 4m53s | 30 | Four admissions, 12 placements and 19 holds. |
| Final scope cohort | 32 | Unmeasured | Unmeasured | Six admissions, 17 placements and nine holds. |

Three sixth-cohort dossiers took 115 seconds using seven distinct source
URLs already in their receipts and no fresh search. The three fifth-cohort
dossiers took 172 seconds with 12 fresh search phrases and ten earlier
source leads reused. Six ninth- and tenth-cohort drafts took 201 seconds
with 17 fresh search phrases and 15 previously recorded links.

Seven seventh-cohort drafts took 343 seconds with no fresh search phrases.
The researcher revisited or followed 14 known report, calendar, service
and result destinations. Three further competition drafts took about
185 seconds, with 18 search phrases and ten inherited links. After
deduplication the queue contains 961 admitted scopes with 961 drafts.
The shared identity for the two shinty–hurling spellings retains evidence
from both entries.

## Release evidence samples

| Profiles | Measured review | Search phrases | Evidence boundary |
| --- | --- | ---: | --- |
| Association football, Basketball, Ice hockey | 4m53s | 43 | Governing and league rules, named country carriers and edition results are scoped to their sources. |
| Cricket, Baseball, Tennis | About 2m30s | 21 | Scheduled final sessions, league rules and territory-specific audience units. |
| Golf, Indoor handball | About 2m14s including three dossier corrections | 12 | Last-pairing time and historical broadcaster catalogue checks. |
| Darts, Snooker, USAA Air Hockey, Gyeonggi Yut | 4m53s | 8 | Twenty-two exact locators reused and dates, editions and permissions checked separately. |

All four samples retained open viewing markets. An evidence review is a
separate milestone from a fully verified profile.

Four winter dossiers took 2m47s with ten search phrases and 39 direct
source checks. Rally raid, Ski mountaineering, Chess and Competition lead
climbing took about 2m24s with 22 search phrases. The reviews record
conflicting programme clocks separately from official scheduled starts.
The release review now covers 26 drafts with open evidence.

## Targeted reopening and reference images

| Sample | Candidates | Wall time | Search phrases | Applied result |
| --- | ---: | ---: | ---: | --- |
| Bat, board and cue sport holds | 5 | 4m08s | 46 | Single wicket placed within Cricket using historical sources. Four holds have updated reopening evidence. |
| Ball, racewalking and broomball holds | 7 | 6m00s | 24 | Historical Qianball admitted. The racewalking distance and already represented Moscow occurrence attach to existing scopes. Four holds remain. |

The Qianball dossier took a further 96 seconds with two new searches and
three inherited locators. Two-pass reconciliation now accounts for all
2,176 baseline candidates. Four reopened entries changed placement, and
962 admitted scopes have drafts. The references pass sourced five cleared
educational images from six targets. Each remains distinct from an exact
competition photo. [Photo evidence](atlas-wiki-photo-evidence.md)

Four historical and Para sport dossiers took 3m43s with 37 searches and 46 distinct source locators. The reviews distinguish a dated edition broadcast announcement, an exact Australian replay catalogue and Tokyo edition highlights. None verified in-market playback.

Four winter release reviews took 3m23s and 32 searches. Three cue and racquet reviews took 4m34s and 26 searches. The four-market United Cup pass took 3m31s with 24 search phrases and seven source queries. It recorded two regional channel feeds across ten dated days, separate highlights, and no exact tie playback.

Eight mostly contextual holds took 4m46s and 18 searches. Seven now attach to an existing discipline or heading. Four African and Middle Eastern dossiers took 3m15s and 36 searches. The Brazil audience cohort added five comparable programmes in 3m10s and 50 searches.

Four Asia and Oceania release audits took 3m19s and 51 search phrases. The PDC four-market pass took about 3m30s with 47 completed search phrases and added two exact Indonesian programme listings. Brazil, India and Mexico keep their separate platform boundaries.

Reviewing four existing affinity pairs in eight directions took 4m25s, with four searches and nine primary rule locators. The evidence updated one shared-fact statement and recorded distinct guide uses for each direction.

Eight regional scope holds took 4m28s and 23 searches. Seven received precise context placements and one remains held for an exact class. Four Americas championship dossiers took 4m14s with 40 searches, 52 locators and 48 release facets.

A four-market Four Hills viewing pass took 5m38s and 42 searches. It linked 16 Polish programmes, six Japanese fixtures with four additional platform listings, and two markets where exact local coverage remains open.

Five recent and upcoming sport dossiers took 3m38s, 36 searches and 66 locators. An Indoor Tour territory pass took 4m17s and 84 search phrases, with one exact US programme and three geographically unresolved programme listings. The latest 3m35s pass used 34 searches and 33 direct checks. It adds six official meeting IDs, Karlsruhe’s producer service and schedule, and Luxembourg’s local start. [Indoor Tour bundle](atlas-world-athletics-indoor-2027-bundle.json)

Eight further scope holds took 5m18s with 16 searches. Federation competition records admitted Chu shogi at a bounded Japan championship scope. Seven candidates retain explicit holds.

Four companion winter and track dossiers took 2m27s with 18 searches and 48 source locators. The Chu shogi draft took about 90 seconds and two searches after admission.

Four niche competition dossiers took 2m22s with 29 searches and 51 source locators. The pass upgraded the two existing Chengdu canoe polo final clocks without creating extra fixtures.

The five-profile photo metadata follow-up took 3m23s with 35 searches. It recorded two strengthened action leads and three rights holds. No visual verification was counted.

Four mixed discipline audits took 2m23s with 24 searches and 46 source locators. They corrected a recorded start, separated two official Carrom tournaments and reconciled a World Aquatics host change.

The targeted polo and water polo follow-up took 3m33s with 13 searches and eight primary locators. It updated the two directional guide uses and leaves automated recommendations open.

The Australian Open main-draw pass took 4m04s and 73 searches for eight country records. It distinguishes named Japan sessions, dated Australian and European coverage, India and Brazil rights leads, and the expired SuperSport agreement requiring confirmation in Nigeria and South Africa. [Edition viewing evidence](atlas-australian-open-2027-bundle.json)
Four final release audits took 2m27s with 18 searches and 51 source locators. They covered 48 release facets and 160 country slots, verified two exact session or match clocks, and kept territorial playback gaps open.

## Upcoming events and country coverage

Edition research is ordered by first covered sporting date. A grouped receipt can record separate covered windows when its dates have gaps. The tracker then uses the next window to order the work. Published competition times, programme times, and country access are tracked separately.

| Edition | Covered dates | Evidence added | Whole-batch wall time |
| --- | --- | --- | --- |
| [Ostrava Ball Hockey World Championships](atlas-isbhf-ostrava-2026-bundle.json) | 2026-06-20 to 2026-06-28 | All 66 native games match exact locked federation archive cards. Czech Television separately lists four medal programmes. Six scorecards add measured match attendance. | Two result indexes, a grouped replay catalogue and six exact scorecards. |
| [CMAS Age Group Underwater Hockey Worlds, Gebze](atlas-cmas-gebze-underwater-hockey-2026-bundle.json) | 2026-07-18 to 2026-07-25 | 185 printed score observations across seven scored days. Eight medal result and video joins, 15 federation court replays, and a separate earlier 8–0 meeting guard. Opening-day scores, match clocks and authenticated viewing remain open. | Eight federation result documents, two rendered archive pages and eight independent video cards. |
| [Argentina Liga Femenina basketball, Apertura results](atlas-argentina-lfb-apertura-2026-results-bundle.json) | 2026-10-10 to 2026-12-20 | 135 unique official results and scheduled starts across 20 clubs. The final’s played venue was Lanús, despite a generic calendar label. Includes licensed opener photography. | One organizer date-range response, with league and club checks for the final. |
| [ICF stand-up paddling worlds, Sabaudia](atlas-icf-sup-sabaudia-2026-programme-bundle.json) | 2026-10-14 to 2026-10-18 | 436 distinct organizer programme rows and 434 result-sheet links. One inspected sheet confirms the open women's 100 m final at 16:00 CEST and Cecilia Pampinella's winning 28.69 seconds. | One timing-service timetable response and one selected PDF, plus the federation's result recap. |
| [FIPV Cesta Punta Worlds, Colonia](atlas-fipv-colonia-cesta-punta-2026-bundle.json) | 2026-10-16 to 2026-10-20 | Fifteen federation match-sheet IDs including a verified 17:00 UYT men’s final. Five Colonia venue archives. Two medal clocks conflict with the ticket page. Exact archive chapter and playback remain open. | Six official draw queries, three signed match sheets and five archive metadata checks. |
| [IFBA Broomball Worlds results, Whitehorse](atlas-ifba-whitehorse-2026-results-bundle.json) | 2026-11-03 to 2026-11-07 | 111 distinct completed games with organizer match IDs and exact scheduled starts. The two gold finals have separately timed historical coverage for Australia. Current playback remains open. | Two bulk schedule views and 23 targeted game sheets. |
| [Asian Women's Handball Championship, Almaty](atlas-ahf-womens-handball-2026-almaty-bundle.json) | 2026-11-23 to 2026-12-03 | 33 paired federation results. An inspected match report resolves the one conflicting clock. Qazsport matched 14 live listings and three other linear slots in Kazakhstan. Japan has a federation web route announcement. Two match reports give venue attendance. Two obsolete provider fixtures were reconciled separately. | One regional results table, eight IHF date schedules, eight Qazsport schedules and two selected match reports. |
| [FIH Pro League, Valencia window](atlas-fih-pro-league-valencia-2026-bundle.json) | 2026-12-14 to 2026-12-22 | 24 completed fixtures. Netherlands has 12 NOS listings and Spain has ten RTVE live listings and archive cards. The physical pitch link remains open. | Two official fixture tables and grouped broadcaster schedules. |
| [Bosnia men's Liga 14 round 12](atlas-bosnia-liga14-round12-2026-bundle.json) | 2026-12-23 to 2026-12-30 | Seven paired fixtures and federation video cards. Six are archives. Široki–Živinice was listed live after its pregame player named all 40 markets, including Canada and Nigeria. Playback remains open. | One round table, one channel catalogue, one exact current player and club schedule. |
| [Rotterdam Korfbal Challenge](atlas-korfbal-challenge-2026-bundle.json) | 2026-12-27 to 2026-12-30 | Nine organizer clocks and matching Eyecons cards. Two provider timing conflicts. Sign-in required and territories held. | Nine direct programme metadata checks across Dutch and Belgian evidence. |
| [Wellington horse polo Sunday stadium series](atlas-wellington-horse-polo-january-2027-bundle.json) | 2026-12-27 to 2027-01-31 | Six Sunday starts across four editions. Two exact USPA Polo Network paid programme cards, including the January 3 Heritage Cup final. One ticket-year conflict and country playback remain open. | Venue registry and six checkout records, two publisher catalogue reads, programme links and subscriber terms. |
| [New Zealand Super Smash](atlas-nzc-super-smash-2026-27-bundle.json) | 2026-12-27 to 2027-01-30 | Sixty-four official clocks across the women’s and men’s competitions. TVNZ has 22 dated programmes and two conflicts. Indian Sony LIV current catalogues and three Willow scorecards have separate scope. Two women’s TVNZ+ direct pages confirm windows ten minutes before first ball. Six opening archive cards preserve native match IDs. | Initial grouped pass about five minutes. TVNZ follow-up 1m54s, 15 search phrases and 18 public reads. |
| [University Challenge Cup ringette](atlas-university-challenge-ringette-2026-bundle.json) | 2026-12-27 to 2026-12-31 | 72 native slots include 64 named university matches, four mini-game slots and four placement slots. Ringette.Live lists two rink feeds and 20 named main-game archives. One apparent team overlap remains held. | One official calendar export, organizer table and streaming series establish the scoped records. |
| [Ultimate Pool Taom Pro Cup](atlas-ultimate-pool-taom-pro-cup-2026-bundle.json) | 2026-12-27 to 2026-12-30 | All 31 bracket IDs and scheduled slots, plus four sessions each on UK Prime, Australia Foxtel and an Irish TNT Sports guide. Organizer and scorer agree on the Farnworth venue. Canada, the US and Nigeria remain open. | About 5m, four official previews, one live bracket, eight exact UK and AU cards or grids and two Irish channel guides. |
| [Equestrian, Mechelen and Basel](atlas-equestrian-mechelen-basel-2026-27-bundle.json) | 2026-12-28 to 2027-01-10 | Nine competition records across jumping, dressage and driving, with Belgian VRT and Swiss SRF schedules. The Mechelen dressage freestyle stays date-only. | Search and reconciliation ran alongside other batches. |
| [Australia Gilley’s Shield open women’s softball](atlas-gilleys-shield-2026-27-bundle.json) | 2026-12-28 to 2027-01-02 | All 37 public scorer reports and matching Spacequake Sports PPV cards, including the January 2 final. Twenty-one completed scores and two conflicting December 31 clocks. Free Redlands admission. Overseas and paid playback remain open. | About 4m16s using 37 game reports, the grouped media catalogue, two draw pages and six source checks. |
| [Big Bash League](atlas-bbl-2026-27-bundle.json) | 2026-12-28 to 2027-01-04 | Ten matched public fixture IDs. Existing AU, GB, South Asia and Southern Africa evidence now includes six Willow scorecard IDs and two New Zealand channel listings with separate domestic rights. The official Match 16 final now maps to its existing Silbo event. The sampled live feed still lacks commercial ingest clearance. | Initial 3m17s and 27 search phrases, with a follow-up market pass. |
| [Alpine skiing, Bormio and Kranjska Gora](atlas-alpine-bormio-vitranc-2026-27-bundle.json) | 2026-12-28 to 2027-01-03 | Four race IDs and 21 programme listings across Austria, Germany, France, the US, Switzerland and Japan. The six Japanese listings cover live linear, online and replay windows. A separate US Kranjska listing remains held. | Search and reconciliation ran alongside other batches. |
| [PDC World Darts Championship](atlas-darts-2026-27-edition.json) | 2026-12-28 to 2027-01-03 | Final-round coverage includes 37 exact listings from Canada, the US, Australia and 10 African markets. Four Italian DAZN listings require subscription, with direct guest cards returning 404. Spain’s four free-registered listings and the other country findings keep separate access claims. S36 has exact GB and ZA clocks and regional SPORT1 coverage across DE, AT and CH. Two restored Silbo day IDs use the venue’s first-session times and preserve the later session clocks. | Italy 2m49s; final and dossier follow-up 3m31s over 41 search phrases. |
| [Four Hills Tournament](atlas-four-hills-2026-27-bundle.json) | 2026-12-28 to 2027-01-06 | Four Garmisch publisher videos carry dates, exact clocks and a shared 156-country-and-territory availability list. UK TNT, Irish guide coverage and German ARD/ZDF stay separate for their markets. | Shared FIS channel extraction across two competitions. Local UK and German evidence came from dated programme grids. |
| [Spengler Cup](atlas-spengler-cup-2026-bundle.json) | 2026-12-28 to 2026-12-31 | Seven Sporteurope listings and eight Swiss programmes. The official grid names both Dec 29 pairings. Five Polish playoff assignments and one Polish repeat are listed, with a five-minute live clock discrepancy. Sweden has an exact Dec 28 replay card and five scheduled guide entries. | 4m22s, 66 search phrases |
| [World Juniors](atlas-world-juniors-2027-bundle.json) | 2026-12-28 to 2027-01-05 | Nine TSN and eight NHL Network listings. Eight Canadian French RDS playoff windows, including one RDS Info simulcast, are provisionally linked by clock. Czech, Swedish, Finnish and German listings retain their individual scope. Named playoff cards, relegation coverage and playback remain open. | Latest 5m across 39 search phrases and 51 opens, finds or clicks. |
| [Early-January curling](atlas-curling-early-january-2027-bundle.json) | 2026-12-29 | Fort Wayne now records 32 native scheduled fixtures across eight teams and open playoff slots. The host channel is verified at event scope. Existing Miyota cards, BS Asahi 4K, Mayflower and Lohja evidence retain their scope. | Wheelchair dossier pass 2m42s, 27 searches, then one grouped 32-card schedule extraction. |
| [Cyclo-cross, Besançon and Zonhoven](atlas-cyclocross-besancon-zonhoven-2026-27-bundle.json) | 2026-12-29 | Four elite starts with official UCI player IDs. Nigeria and New Zealand are listed for all four feeds. Japan is listed for both women’s feeds and has a separate J SPORTS route. Canada, Great Britain and the US are excluded from all four UCI feeds. Two UK guides agree on four TNT Sports 4 clocks. Direct UK player and Belgian RTBF remain open. | Wall time unavailable. |
| [Hong Kong HKFC junior squash, December 29](atlas-hkfc-junior-squash-open-2026-bundle.json) | 2026-12-29 | Twenty-two official court slots. Two completed federation streams identify seven finals and one round-robin slot on courts 6 and 7. The archives cover each court with no individual replay offsets. | 22 initial slot checks and two official cards. |
| [India Mini and Kids National Archery, Amaravathi](atlas-amaravathi-mini-archery-bundle.json) | 2026-12-29 | Federation and Ianseo edition 31954, 27 phase clocks. Earlier date window superseded, remaining youth rounds and market coverage held. | 152 seconds · 17 searches |
| [Liga Portugal Lisbon fixtures](atlas-liga-portugal-lisbon-jan2027-bundle.json) | 2026-12-29 to 2027-01-02 | Both fixtures already use canonical Silbo IDs. Twenty-one dated or assigned offers across 15 markets. DAZN adds exact catalogue IDs in Spain, Belgium, Italy and Japan, with five working fixture pages and three verified schedule fallbacks. The January U.S. clock and exact Canada and Brazil routes remain open. | Latest 4m09s, 23 search phrases and 89 metadata and page requests. |
| [Australian WNBL year-end and January](atlas-wnbl-january-2027-bundle.json) | 2026-12-30 to 2027-01-31 | 34 native fixtures including Dec 30 Perth–Geelong. Australia has five 9Now and ten exact Foxtel listings. The two exact overseas Game 66 and 67 cards exclude AU and US. Three generic programmes and exact US coverage remain open. | Follow-up 7m10s, with an additional channel-index and native-calendar check. |
| [Fujisan Women’s Ekiden](atlas-fujisan-womens-ekiden-2026-bundle.json) | 2026-12-30 | Seven route legs, an organizer schedule and 23 classified teams. Meijo won in 2:21:55. Japan has exact Fuji TV and TVer historical listings. Replay and overseas coverage remain open. | Organizer schedule and results, prefectural route material and two broadcaster guides. |
| [New Zealand Rodeo Cowboys Association New Year circuit](atlas-nz-rodeo-new-year-2027-bundle.json) | 2026-12-30 to 2027-01-04 | Eight distinct local rodeos, including six upcoming editions. Competition, slack and main-performance clocks stay separate. Waikouaiti’s precise clock and remote coverage remain open. | One association calendar, individual programmes and independent audience, venue or ticket references. |
| [US women’s pro volleyball](atlas-us-womens-pro-volleyball-january-2027-bundle.json) | 2026-12-30 to 2027-04-11 | All 110 LOVB regular-season clocks and US assignments. Seven completed set-score rows and official archive cards. The league gives an international YouTube route and the US has 37 separate replay rules. Ten opening MLV fixtures retain their domestic assignments. MLV’s Disney+ country list remains open. | One structured season schedule, one channel archive and seven guest player metadata checks, plus the initial MLV review. |
| [East Asia Super League and MPBL national finals](atlas-easl-and-mpbl-2026-27-bundle.json) | 2026-12-30 to 2027-02-05 | Fourteen EASL cards include four voided Abra games. Japan has four exact programme listings, and New Zealand has a dated catalogue entry. The MPBL finals contribute four distinct game archives and an audience cohort. | League shelf, two partner catalogues, league statements and four finals archives. |
| [Lebanese men’s basketball, round 10](atlas-lebanese-basketball-round10-2026-27-bundle.json) | 2026-12-30 to 2027-01-03 | Five round fixtures and 44 dated MTV archive cards. Two past finals pair box scores with exact replays. MTV’s linear simulcast excludes the US, Canada and Australia. Antranik–Atlas has an exact MTV YouTube live listing. Its country access and the MTV archive are tracked separately. | One broadcaster catalogue, dated fixture cards and the platform’s territory policy. |
| [Colombian pro baseball, year-end and January](atlas-colombia-lpb-january-2027-bundle.json) | 2026-12-30 to 2027-01-31 | Seventeen federation game IDs and twelve unassigned playoff slots. The January 5 Barranquilla opponent is held after the federation double-books Caimanes. Four dated Colombia TV listings include one clock disagreement. Four older Silbo IDs remain unresolved across the same dates. | One 80-game federation extraction, independent club and ticket corroboration, and four domestic guide rows. |
| [New Year’s Eve road racing](atlas-new-years-eve-road-racing-2026-bundle.json) | 2026-12-31 to 2027-01-01 | Seven cities. Five added editions contribute nine starts. Austria has exact ORF and Streamster slots. Italy has a media-corroborated Rai lead. New York retains separate countdown and midnight race clocks. São Paulo and Madrid keep their earlier clock and market evidence. | Earlier São Paulo follow-up plus a grouped five-city schedule and viewing pass. |
| [A-League Men matchweek 11](atlas-a-league-men-round11-2027-bundle.json) | 2026-12-31 to 2027-01-03 | Six native fixtures. Indonesia MNC Vision adds five live and seven delayed slots across paired SPOTV channels. The US ESPN+, FanCode, AU and NZ rights, and radio evidence retain their own scopes. | Indonesia pass 2m43s, 16 searches and 56 metadata requests. |
| [Ninja A-League Women matchweek 10](atlas-a-league-women-round10-2027-bundle.json) | 2026-12-31 to 2027-01-02 | Five native fixtures and 15 US, UK and Australian listings. New Zealand has season coverage. The official YouTube fallback covers Canada and Nigeria at season level, and two prior-round match archives list both countries. Next-round player IDs remain open. | Two subscription directories and ten product cards, with a 40-market check across two exact YouTube archives. |
| [Australian Baseball League, Round 7](atlas-australian-baseball-round7-2026-27-bundle.json) | 2026-12-31 to 2027-01-03 | Eight fixture IDs paired with eight Baseball+ programmes. Sunday's Sydney fixture and player differ by an hour. DAZN Japan and Taiwan have renewed season coverage. MLB+ offers the season, and Baseball+ is the league's international route with market playback unverified. | One native date range, eight player pages, league and broadcaster terms, historical audience and an action photo lead. |
| [Super RIZIN.6, Nagoya](atlas-super-rizin6-nagoya-2026-bundle.json) | 2026-12-31 | Fourteen active numbered slots and cancelled title bout retained on the same card. Four Japan routes and a dated international card with country entitlement held. | 15 bout status checks |
| [154th Waipu Highland Games, New Zealand](atlas-waipu-highland-games-2026-bundle.json) | 2026-12-31 | Public park coordinates and New Zealand admission route. Five published session clocks and an adult tug of war time conflict. Remote viewing unverified. | One organizer programme covers Highland heavy athletics, tug of war and wife-carrying. |
| [ACL Myrtle Beach Open](atlas-acl-myrtle-beach-open-2027-bundle.json) | 2027-01-01 to 2027-01-03 | Twelve competition blocks and three door times. ACL lists ESPN+, YouTube and Facebook. Exact programmes and overseas entitlements remain open. Three historical ACL video counts have separate scopes. | Official ACL schedule, venue cross-check and channel catalogue. |
| [China Badminton Club Super League finals, Fuzhou](atlas-china-badminton-super-league-finals-2027-bundle.json) | 2027-01-01 to 2027-01-02 | Four exact tie clocks and two named semifinal pairings. Both semifinals have direct Youku live reservation IDs for China. The two medal draw slots retain placeholders. | Venue calendar, ticket seller and draw checks plus the Youku shelf and two exact rooms. |
| [United Cup](atlas-united-cup-2027-bundle.json) | 2027-01-01 to 2027-01-10 | Retains 42 Polish schedule windows across 14 ties and 21 Czech live and 15 replay listings across seven ties. Adds four indexed India day blocks with viewer links held and Sky's New Zealand territorial rights evidence with exact channels held. | The India and New Zealand pass took 2m30s, 24 search phrases and targeted guide and catalogue checks. |
| [Tour de Ski](atlas-tour-de-ski-2027-bundle.json) | 2027-01-01 to 2027-01-10 | Twenty FIS codices and five direct publisher videos at Les Rousses with a shared 156-country-and-territory availability list. One individual clock stays open despite the combined finals stream. National broadcaster programmes stay indexed. | Shared FIS channel extraction. German follow-up about 3m, 46 searches and 18 direct metadata checks. |
| [National Lacrosse League week six](atlas-nll-week-six-2027-bundle.json) | 2027-01-01 | Five native fixtures and five FloLacrosse programmes. Halifax–Calgary aligns across the league, both teams, venue and exact stream at 19:00 ABT. The broader provider guide still shows a later time. | League, team, venue and current Alberta civil time cross-check. |
| [Saudi Pro League January](atlas-saudi-pro-league-january-2027-bundle.json) | 2027-01-01 | 42 fixtures and 14 official schedule revisions. Nigeria adds four live ESPN 218 programmes on DStv. US Fubo confirms four live windows. Brazil has two Canal GOAT listings. Mexico’s FOX One derby card leaves guest access open. | Nigeria and two other market checks ran in 5m30s, 47 searches and 45 public requests. |
| [NCAA women’s hockey opening weekend](atlas-hockey-east-women-january-2027-bundle.json) | 2027-01-01 | Seven US ESPN+ programme IDs and clocks were independently checked against ESPN’s date-specific results. HockeyEast.tv and Dartmouth’s IvyLeague.tv route have separate rights evidence. International airtimes remain open. | Initial 3m41s, plus about 3m25s for programme checks. |
| [South Korea WKBL January opening fixtures](atlas-wkbl-january-2027-bundle.json) | 2027-01-01 to 2027-01-06 | Six native DataLab IDs. Four MBC Sports+ live listings and five repeats, plus two KBS live slots and one delay. January 4 and 6 live programmes and international rights remain open. | Follow-up 4m05s, 25 searches and 52 direct schedule checks. |
| [New Year Ekiden](atlas-new-year-ekiden-2027-bundle.json) | 2027-01-01 | One race for 37 company teams across seven legs. TVer confirms the exact Japan-only 07:30 JST special. Four Radiko cards and the TV listings have separate programme clocks. Exact TBS YouTube coverage and its territories remain open. | Gunma and TBS race guides, four Radiko cards and one fully loaded TVer programme. |
| [PDGA Asia tour and Chiang Mai New Year](atlas-pdga-asia-tour-and-chiang-mai-2027-bundle.json) | 2027-01-02 to 2027-03-22 | Eleven sanctioned IDs cover eight stages, a split Samui stop, Hanoi warm-up and a standalone Chiang Mai Pro/Am. Two exact shotgun starts and one daily tee-window series. Tour post-production is announced; scoring links are separate. Tier conflicts in Shanghai and Okinawa held. | Grouped tour route, eleven verified event locators, host guides and public video observations. |
| [Hakone Ekiden](atlas-hakone-ekiden-2027-bundle.json) | 2027-01-02 to 2027-01-03 | Two official race starts, ten route legs and eight programme windows in Japan, including four TVer cards. Cultural Broadcasting has an overseas audio lead with country access held. A 2026 Kanto TV rating cohort is recorded separately. | Organizer programme, three broadcaster guides, four card checks and the first-party ratings table. |
| [Finnish F-liiga floorball](atlas-fliiga-new-year-2026-27-bundle.json) | 2027-01-02 | Six exact domestic Ruutu listings and six matched international F-liiga TV cards. The provider lists €7.90 per game and €89.90 for the season, with Finland excluded. Guest listings are confirmed. Playback and local checkout remain open. | Follow-up about 3m: two browser navigations, 44 direct GETs and five search phrases. |
| [European Aquatics women’s club water polo](atlas-european-aquatics-women-january-2027-bundle.json) | 2027-01-02 to 2027-01-27 | Twenty organizer matches across two competitions, each linked to an exact Overnght paid listing. The rights grant names Canada and the U.S. Four broadcaster clocks are held against organizer conflicts. Four EuroAquaticsTV player schedules are also recorded. | Follow-up 5m17s, 45 search phrases, 18 HTTP reads and three guest browser navigations. |
| [New Zealand Nationals lawn bowls](atlas-nz-summerset-bowls-2027-bundle.json) | 2027-01-02 to 2027-01-09 | Six official competition IDs, 54 opening section matches and 36 excluded byes. Three timed stage programmes list all 40 initial markets in YouTube metadata. Individual streams remain open. | Six linked competition pages, one eight-round draw sample and three structured player checks. |
| [Australian and New Zealand skiff championships](atlas-australasia-skiff-championships-2027-bundle.json) | 2027-01-02 to 2027-01-16 | Three championships with distinct boat classes. Yeppoon publishes four warning clocks and the invitation race. Auckland's draft lists ten races with six scored-day first starts. Mosman supplies shore viewpoints, SailMedia commitments and one paid screening. Exact player links stay open. | Grouped sailing calendar reads verified against organizer pages and race instructions. |
| [Brisbane International](atlas-brisbane-international-2027-bundle.json) | 2027-01-02 | Canada has 13 dated TSN Premium court listings. France adds 11 women’s programmes and one separately scoped ATP card. Four more French cards cover the Auckland WTA edition. The French final broadcasts align with the WTA singles thresholds in both cities. SuperSport retains 66 ATP programme rows across 10 African markets. | French follow-up reused one sports catalogue, 16 programme cards and the WTA’s grouped season preview. |
| [Swedish SSL floorball](atlas-swedish-ssl-january-2027-bundle.json) | 2027-01-02 | Nine fixture IDs and nine dated Innebandy Play programmes across two divisions. The added Pixbo–Linköping stream is ten minutes before play. The Gothia Cup ceremony and international rights are separate. | Initial 6m47s and 41 searches. |
| [Pokljuka biathlon](atlas-biathlon-pokljuka-2027-bundle.json) | 2027-01-02 | Four races, four international programme cards and 20 dated domestic assignments across five countries. Austria’s women’s sprint programme starts after the race. | Wall time unavailable. |
| [Premiership Women’s Rugby](atlas-premiership-womens-rugby-january-2027-bundle.json) | 2027-01-02 | Eight official fixtures, four exact YouTube cards and three exact BBC Red Button slots. All four YouTube cards list CA, US, AU, NZ and NG. Two exclude GB and IE. | Follow-up 3m09s, 17 searches and 15 primary URLs. |
| [Japan Women’s SV.LEAGUE](atlas-japan-svleague-women-january-2027-bundle.json) | 2027-01-02 | Six J SPORTS cards, six Monomax fixtures for TH, KH, LA, MM and VN and four Japanese ABEMA alternatives. The two exact VBTV cards stay separate from Southeast Asia restrictions and AU and PH season scope. | Follow-up 2m, 24 searches and six exact Monomax page checks. |
| [PWHL](atlas-pwhl-2026-27-bundle.json) | 2027-01-02 | Five fixtures with Canada and US routes. New York–Vancouver retains its exact CBC player and US ION assignment. The league gives 66 US station listings for San Jose–Minnesota and two for Detroit–Hamilton. Exact ION and international event cards remain open. | Follow-up 2m46s, 29 searches and 35 direct metadata checks. |
| [Dominican LIDOM Round Robin](atlas-lidom-round-robin-2027-bundle.json) | 2027-01-02 | Eight native fixture IDs, MLB.TV listings and four exact Licey stream cards for two games. The English and Spanish player metadata includes CA, GB and NG. MLB.TV and US and Puerto Rico stage rights remain separate. | 4m58s through validation, 78 searches. |
| [France Ligue Butagaz Énergie](atlas-france-ligue-butagaz-january-2027-bundle.json) | 2027-01-02 | Six verified HandballTV IDs with exact local and UTC windows. Each opens ten minutes before French first throw. The separate beIN Sports 1 listing remains. Playback and overseas access are open. | Follow-up 3m43s, 8 searches and 9 decisive public requests. |
| [Swedish women’s Elitserien bandy](atlas-bandy-elitserien-dam-january-2027-bundle.json) | 2027-01-02 | Four league IDs and fixture clocks, including a revised Mölndal start. Four listings from the Swedish TV guide, backed by league all-match rights. | Four fixture pages, club cross-checks and two viewing sources. |
| [Türkiye Sultanlar Ligi round 15](atlas-vodafone-sultanlar-ligi-round15-2027-bundle.json) | 2027-01-02 | Seven fixtures and carriage assignments. Three direct federation YouTube cards and two paid VBTV cards with US package labels. Two exact TRT Spor linear guide entries, one TRT/TVF channel conflict held. International VBTV access and playback remain open. | Latest 3m30s, 15 searches and 26 public requests. |
| [Egypt Allianz Super League round 5](atlas-egypt-allianz-basketball-round5-2027-bundle.json) | 2027-01-02 | Eight same-round fixtures separated by start precision. Exact derby timing, official channel lead only, and January stream or international offers held. | 245 seconds · 66 searches |
| [Peru women’s volleyball, second-phase opener](atlas-peru-volley-phase2-jan2027-bundle.json) | 2027-01-02 to 2027-01-03 | Five exact federation starts. Latina’s main-signal guide conflicts with all five reported linear assignments. Digital coverage remains a reported route with individual match links open. | Follow-up 3m12s, 20 searches and 46 direct checks. |
| [SC Tomar–Sporting CP, Campeonato Placard](atlas-tomar-sporting-placard-jan2027-bundle.json) | 2027-01-02 | FPP confirms its rescheduled league fixture at 18:00 WET. FPP TV lists live coverage in Portugal at 17:55 WET. The city corroborates the named arena. Overseas access and replays remain open. | 78 seconds, 31 searches. Dossier extension 4m17s across 47 phrases. |
| [Spain Liga Endesa, round 16](atlas-spain-acb-j16-jan2027-bundle.json) | 2027-01-02 to 2027-01-03 | Nine fixture IDs and nine Spain DAZN catalogue entries. Real Madrid–Tenerife has a third exact Spanish linear listing from 20:51 CET. Brazil and Mexico product pages provide league-level leads, with Argentina and exact match access held. | Follow-up 4m, 16 searches and 50 direct checks including repeated region probes. |
| [Nicaragua APBN baseball](atlas-nicaragua-apbn-jan2027-bundle.json) | 2027-01-02 | 30 organizer-ID fixtures and venues. Nicaragua’s three season carriers identified. January match offers remain open. | 3m07s, 41 queries |
| [Championship League Snooker Invitational](atlas-championship-league-snooker-2027-bundle.json) | 2027-01-02 to 2027-01-09 | Group 2 has 21 named matchups and three playoff slots. Viaplay has 48 localized listings across six markets and Foxtel has five in Australia. One Finnish card’s group label conflicts. | Carrier follow-up took 3m37s across 25 searches and 90 direct requests. |
| [Lundaspelen Basketball](atlas-lundaspelen-basketball-2027-bundle.json) | 2027-01-02 to 2027-01-05 | 1,133 distinct fixture IDs across 22 court labels and 12 A-bracket final starts with participant placeholders. Six corresponding paid BasketTV listings verified. Organizer announces worldwide delivery and at least 1,136 streams. Country entitlements and the three-slot difference remain open. | Four paginated date views and six fixture-to-player checks. Count validated after the grids finished loading. |
| [U.S. cross-country nationals and SuperTour, Cable](atlas-birkie-us-cross-country-2027-bundle.json) | 2027-01-02 to 2027-01-07 | 34 provisional race and heat clocks across four days, one official visitor arrival pin and two venue cameras. January 7 sprint has separate SuperTour scope. Exact race IDs, coverage and results endpoint remain open. | One detailed host schedule, federation scope, participant corroboration and two camera pages. |
| [Dutch Odido NK Shorttrack](atlas-odido-nk-shorttrack-2027-bundle.json) | 2027-01-02 to 2027-01-03 | Nineteen provisional timed blocks and 18 native round links under competition 4835. Two exact Dutch NOS programmes and NPO 3 listings. Flanders has separate carrier evidence. Foreign digital entitlement and heat-level identities remain open. | About 4m, 16 search phrases and 18 native round route checks. |
| [Allatoona dryland sled dog race](atlas-allatoona-dryland-2027-bundle.json) | 2027-01-02 to 2027-01-03 | IFSS accreditation, one official edition and 19 competition class IDs. The 07:00 Saturday clock is the drivers’ meeting. The results index is confirmed. Race waves, spectator access and viewing remain open. | About 3m and 16 search phrases. |
| [Panama national youth baseball](atlas-panama-juvenil-baseball-2027-bundle.json) | 2027-01-02 to 2027-03-02 | Six opening fixtures and eight dated TVMAX programmes. RPC and SERTV announce the separate Coclé–Panamá Oeste opener, with television and radio routes. Two clocks and one venue have source discrepancies. Native fixture IDs and overseas video remain open. | Federation date and seven independent or publisher reports, public channel shelves and archived attendance. |
| [FAI Sailplane Grand Prix and Andes Open, Vitacura](atlas-vitacura-gliding-january-2027-bundle.json) | 2027-01-02 to 2027-01-09 | Two editions share a verified airfield. The FAI lists 13 provisional pilots and three planned YouTube video days. The Andes Open has seven provisional entries. Two separate telemetry routes. Task start clocks and programme assets remain open. | Joined series preview and registration, national timing service and aviation authority. |
| [Gothia Cup Innebandy, Gothenburg](atlas-gothia-innebandy-cup-2027-bundle.json) | 2027-01-03 to 2027-01-06 | 1,396 published match IDs across 33 court labels. The organizer marks 1,351 for paid streaming and excludes 45 mini fixtures. Four of 26 final clocks differ from the preliminary programme. Worldwide sales are announced. Market playback stays open. | Grouped organizer queries across all 113 divisions and 21 arenas, plus three exact match-card checks. |
| [FIL natural-track luge, Laas](atlas-fil-alpine-luge-laas-2027-bundle.json) | 2027-01-03 to 2027-01-06 | Five senior starts and an Italy-facing FIL YouTube assignment for doubles. A venue-level Gafair directions pin and two exact junior race blocks are recorded. Player cards and other territories remain open. | Initial 4m39s, 41 searches. Follow-up 2m39s through guide, venue and junior invitation checks. |
| [Hockey India League](atlas-hockey-india-league-january-2027-bundle.json) | 2027-01-03 | All 38 fixture IDs and clocks. ZEE5 has edition-level promotion. DD Sports and Waves have concurrent football listings at both January 3 hockey starts, so standard-feed hockey remains open. International matches stay held. Four [historical audience measures](data/atlas-popularity.json) support the league profile. | Latest 2m41s, 52 searches, 38 opens, finds or clicks, and three direct GETs. |
| [Ghana Premier League](atlas-ghana-premier-league-january-2027-bundle.json) | 2027-01-03 | Nine league match IDs. Home club, federation and media preview support Medeama–Hearts of Oak at 17:00 GMT. The league’s 15:00 remains recorded as a conflict. Ghana live selection confirmed. Exact card, airtime and other territories are pending. | Follow-up 2m, 22 searches and eight decisive primary URLs. |
| [FIS Alpensia Cross-Country Far East Cup](atlas-fis-alpensia-fec-2027-bundle.json) | 2027-01-03 | Four date-only races with updated formats and identifiers. Korea’s federation confirms the venue and racing dates. No clock or viewing card was verified. | 4m34s, 72 search phrases including event selection. |
| [UAE Women’s League](atlas-uae-womens-league-january-2027-bundle.json) | 2027-01-03 | Five UAEFA fixtures and five exact Smashi cards with verified 15-minute lead-in. MENA rights and country entitlement tracked separately. | 4m07s, 59 search phrases and 10 direct text requests. |
| [Newfoundland and Labrador curling provincials](atlas-newfoundland-curling-provincials-2027-bundle.json) | 2027-01-03 | Two organizer competition IDs, 22 draws and 71 native game IDs. One first-round clock conflict and two men’s playoff times held. No 2027 video verified. | 3m27s, 22 search phrases. |
| [Spain Liga Femenina Endesa round 16](atlas-lf-endesa-round16-2027-bundle.json) | 2027-01-03 | Eight federation IDs and eight exact Movistar Plus programmes. RTVE has an additional Spain listing. Siroko match cards and overseas access are open. | 3m51s through receipt, 40 searches. |
| [Greek women’s WBL1 round 12](atlas-greece-wbl1-round12-2027-bundle.json) | 2027-01-03 to 2027-01-04 | Six official match clocks and six exact YouTube cards with a shared 249-territory list. The Panserraikos programme starts 30 minutes after the listed tip. PAS Giannina’s reschedule is confirmed. | One federation round and six official programme responses. |
| [Czech junior ice hockey Extraliga](atlas-czech-extraliga-juniors-2026-27-bundle.json) | 2027-01-03 to 2027-02-20 | 360 official matches. Three postponed rows recovered from direct details. Round 33 has six schedule conflicts against the mirror. Eight video listings name the service, with exact streams and territory access open. | Two full federation views and native fixture details. |
| [Mexican Pacific League playoffs](atlas-lmp-playoffs-jan2027-bundle.json) | 2027-01-03 | 36 native game slots after the separately recorded opener context. Team, venue and kickoff placeholders stay held. FOX One Mexico and U.S. catalogue entries have no match join. | Scope through January 19 |
| [Ghana University Sports Association Games](atlas-gusa-winneba-2027-bundle.json) | 2027-01-03 | Host university confirms dates in Winneba. Campus-by-sport fixtures and authorized viewing remain open. | Federation or host calendar review. |
| [World Girmitiya Games, Kolkata](atlas-world-girmitiya-games-2027-bundle.json) | 2027-01-03 to 2027-01-05 | 111 schedule rows, including 109 provisional sport clocks, plus the separately timed opening ceremony. Six disciplines and three venue points. India DD Sports is announced. Four football pitch assignments and exact video cards are held. | One organizer HTML fetch extracted and checked 111 rows in about 2 seconds. Additional venue, viewing and identity checks. |
| [Japan SV.LEAGUE early-January fixtures](atlas-japan-svleague-early-january-followups-2027-bundle.json) | 2027-01-03 to 2027-01-04 | Two Nagoya–Matsumoto league IDs with two dated J SPORTS cards, two VBTV cards and January 3 ABEMA coverage. Programme clocks precede first serve by 10 minutes. VBTV excludes Japan. The separate women's doubleheader retains its own records. | Men’s follow-up 3m16s, 18 searches and 29 metadata checks. |
| [Moroccan Cross Fédéral rounds 5 and 6](atlas-frma-cross-federal-january-2027-bundle.json) | 2027-01-03 | Eight federation-published category starts at Circuit Paloma. Ben Ahmed is date-only. Spectator admission and viewing remain open for both rounds. | Visually checked two circular pages against the national calendar. |
| [TGL team golf, January 2027](atlas-tgl-2027-bundle.json) | 2027-01-03 to 2027-01-06 | Two match IDs. Viaplay adds eight exact cards in Denmark, Finland, Norway and Sweden. France and Australia show delayed coverage, with a two-minute French guide conflict held. Canada and Nigeria exact offers remain open. | Initial 4m09s. The follow-up reused two Viaplay programme IDs with eight country-specific card checks. |
| [WTT Vadodara youth and senior table tennis](atlas-wtt-vadodara-2027-bundle.json) | 2027-01-03 to 2027-01-12 | Separate youth 3571 and Feeder 3608 editions share one arena. Five Feeder time bounds and no exact 2027 viewing programmes. | Two series calendar and host records, WTT locator corroboration, and an India and Japan programme check. |
| [South Africa–England Newlands Test](atlas-newlands-test-2027-bundle.json) | 2027-01-03 to 2027-01-07 | One ECB match ID and five conditional days at 10:30 SAST. Seven viewing records across six markets. Ticketpro confirms Day 2 as England despite a conflicting CSA agenda label. Exact NZ, NG, GH and KE viewing remains open. | About 4m across 55 search phrases, five dated ticket checks and market-specific carrier evidence. |
| [NZISA Cricket Tournament, Auckland](atlas-nzisa-auckland-cricket-2027-bundle.json) | 2027-01-03 to 2027-01-04 | One stable iCal UID with edition bounds, eight expected teams and two corroborated park addresses. The 2026 organizer stream establishes a historical route. The 2027 draw and streaming remain open. | One iCal read, venue corroboration and a bounded prior-production review. |
| [Munster preseason hurling league](atlas-munster-hurling-league-2027-bundle.json) | 2027-01-03 to 2027-01-16 | Six organizer fixture IDs and clocks. Five paid StreamSport programme cards and one confirmed venue sellout. The final has a dated TG4 announcement. Cork–Waterford viewing and country checkout remain open. | Provincial calendar, six event pages and the loaded streaming catalogue. |
| [NJPW Wrestle Kingdom 21](atlas-wrestle-kingdom-21-2027-bundle.json) | 2027-01-04 | Revised kickoff, doors and main-card clocks. Japan has ABEMA, cable and delayed TV listings. Verified MyAEW programme 250 and PPV SKU. Twelve Latin American and Southeast Asian local clocks preserve separate country checkout holds. | MyAEW pass 3m58s, 33 searches, 19 direct requests and two page checks. |
| [PDC Qualifying Schools, Milton Keynes and Kalkar](atlas-pdc-q-school-2027-bundle.json) | 2027-01-04 to 2027-01-10 | Two venues and fourteen stage days. Seven UK session clocks. Seven Kalkar rows retain the listed GMT and await independently confirmed local clocks. German broadcaster editorial and Spanish reporting identify a separate DartConnect text scoring route without live match video. Exact scorer cards and UK viewing remain open. | One calendar and fourteen daily page reads in 8.5 seconds, plus a bounded local editorial and provider-directory recheck. |
| [Women’s National Cricket League](atlas-wncl-january-2027-bundle.json) | 2027-01-04 | Eleven Cricket Australia fixtures and FanCode India listings. Australia has confirmed services. Two Queensland–ACT starts are confirmed at 09:30 Brisbane time by the current fixture grid and ACT club’s 10:30 AEDT. The older home release lists an hour later. NZ exact programmes remain open. | Initial 4m23s across 44 searches, with a later clock cross-check. |
| [Pro Wrestling League India](atlas-pro-wrestling-league-india-season-6-2027-bundle.json) | 2027-01-04 | Nineteen dates in New Delhi and a revised 18:30 opening clock. India has Star Sports Khel and JioHotstar rights. Eleven clocks remain disputed. | 3m47s through receipt, 38 searches. |
| [FIS women’s alpine skiing, Flachau](atlas-fis-flachau-women-2027-bundle.json) | 2027-01-04 to 2027-01-05 | Two native races and four runs. Dated Austria, Germany, Czechia, US, Italy and France evidence. Four Canada CBC web cards include two Jan 5 programmes that begin 15 minutes before competition. | Canada pass 3m30s, 29 searches and 30 metadata reads. |
| [Japan basketball Empress’s Cup opening rounds](atlas-japan-empress-cup-basketball-2027-bundle.json) | 2027-01-04 | All sixteen JBA YouTube cards match the published tip-off, court and box score. The 249-country player list and Japan-only Basket LIVE offer are separate. | Follow-up 1m53s, 34 primary links checked. |
| [Japan Haruko high school volleyball](atlas-haruko-high-school-volleyball-2027-bundle.json) | 2027-01-04 to 2027-01-10 | 102 match IDs and 102 Sports Bull catalogue listings. Twenty free Japan-only TVer programmes cover the first 100 matches. The finals have paid FOD and Sports Bull offers and later Fuji TV programmes. Thirteen late-round starts differ from the earlier grid. | Grouped schedule extraction, 65 publisher product-page reads and 20 rendered TVer assignments. |
| [Nigeria Customs Handball Super 4](atlas-nigeria-customs-handball-super4-2027-bundle.json) | 2027-01-04 | Revised federation window and Abuja hall. Eight-club requirement, one reported participant and exact fixtures or watching held. | 102 seconds · 36 searches |
| [Portimonense–Sporting CP, Liga Placard Futsal](atlas-portimonense-sporting-futsal-jan2027-bundle.json) | 2027-01-04 | 20:00 WET kickoff. Portugal SPORT.TV2 lists 19:45 preview and 19:55 live match coverage, with two recorded match repeats and seven separate summaries. | 164 seconds, 47 searches |
| [PBVSI Pra-Livoli regional volleyball qualifiers](atlas-pbvsi-pra-livoli-regional-2027-bundle.json) | 2027-01-04 | Two date-only regional qualifiers in Majene and Jayapura. The regional nomination corroborates Majene. Exact matches and viewing routes remain open. | Reused governing poster and followed the regional nomination. |
| [U.S. aerial nationals and selections, Utah Olympic Park](atlas-us-aerial-nationals-utah-2027-bundle.json) | 2027-01-04 to 2027-01-05 | Two FIS national championship race IDs and the separate selections date. Twelve clock fields held because the linked schedule prints a conflicting year. No exact broadcast found. | FIS event and two result links, invitation and programme review, state venue listing. |
| [New Zealand P-Class dinghy nationals, Tauranga](atlas-nz-p-class-nationals-2027-bundle.json) | 2027-01-04 to 2027-01-09 | One edition, three trophy classifications and seven scheduled first warnings across five race days. The host venue and indicative racing area are linked. One final-day cutoff conflict and remote viewing remain open. | Four official notices and sailing instructions plus host and federation calendars. |
| [Softball Australia U18 and U14 nationals](atlas-softball-australia-january-2027-bundle.json) | 2027-01-04 to 2027-01-16 | Four editions and 136 scorer game IDs. Werribee has 71 exact Spacequake Sports PPV cards. One final clock is held because the scorer and provider slot double-books the same diamond. West Beach video and country playback remain open. | About 4m30s using six draw pages and four scorer schedules, plus two minutes for the two provider catalogues. |
| [Gernika Eusko Label Cesta Punta Winter Series](atlas-gernika-cesta-punta-winter-series-2027-bundle.json) | 2027-01-04 to 2027-02-13 | Two exact January 4 fixture positions and eight player IDs. One match resumes at the start of the second set. Seven future round IDs and confirmed January 7 ETB2 ON coverage. January 4 EITB guide clocks disagree. | About 7m, nine batched searches and 43 public HTTP requests. |
| [German TTBL January and selected Düsseldorf ties](atlas-ttbl-january-2027-bundle.json) | 2027-01-05 to 2027-02-11 | Ten native fixtures, six German Dyn cards and five exact Chinese Youku reservations. One Youku programme clock needs rechecking. Austria and Switzerland have service scope, with fixture playback entitlement open. | Original round 2m50s through validation, 56 searches. Follow-up joined five provider rooms against league and club records. |
| [South Africa Betway Premiership](atlas-south-africa-betway-premiership-january-2027-bundle.json) | 2027-01-05 | 24 publisher fixture IDs, 23 precise starts and one postponement. A focused nine-market pass adds 12 Sundowns–Pirates SuperSport guide rows. Nigeria's channel and local playback remain open. | Nine-market pass 3m59s, 35 searches and 66 metadata requests. |
| [WSSF La Ciaspolada](atlas-wssf-ciaspolada-2027-bundle.json) | 2027-01-05 | Men’s and women’s world races share one 10:30 start. The updated 7.5 km course and later noncompetitive block are separate. Exact streams unverified. | 2m09s, 26 searches. |
| [Spain women’s Primera FS Iberdrola round 14](atlas-spain-womens-primera-fs-iberdrola-round14-2027-bundle.json) | 2027-01-05 | Eight native fixtures and exact provider cards. Seven YouTube cards have shared 249-code metadata, six aligned clocks and one conflict. Spain's RTVE Play lists Poio–Castro. Linear clock and playback remain open. | 5m16s, 29 searches and 20 primary URLs |
| [Taça da Liga Final Four, Leiria](atlas-portugal-allianz-cup-leiria-jan2027-bundle.json) | 2027-01-05 | All three native fixtures at 20:15 WET. Portugal SPORT.TV1 has exact semifinal entries. Sportdigital lists all three live in DE, AT and CH, and records repeats separately. | 15 targeted searches |
| [Arab Chess Championships in Hammamet](atlas-arab-chess-hammamet-2026-bundle.json) | 2027-01-05 | Twelve organizer schedule blocks and six matching Chess-Results IDs. The organizer names two live-board platforms. Exact feeds, territorial access and the competition-room pin remain open. | Reconciled six public tournament pages against the organizer programme. |
| [Five racket codes, ten editions](atlas-racket-codes-january-2027-bundle.json) | 2027-01-05 to 2027-02-07 | Sydney lists 24 timed starts and one following match. Tokyo provides 30 court-order slots. Includes platform, beach and para-standing tournaments, three historical video counters and two editorial affinities. Current match-specific viewing and market rights remain open. | Shared calendar extraction and review across five distinct codes. |
| [Australian underwater hockey nationals, Hobart](atlas-hobart-underwater-hockey-nationals-2027-bundle.json) | 2027-01-05 to 2027-01-13 | Seven native division IDs at one two-court pool. All 22 opening-day live video reservations are on the organizer channel and list the shared 249-country-and-territory set. Draw starts, exact courts and later programmes remain open. | Edition playlist and 22 direct player cards, organizer portal and PDF pack. |
| [Panama PROBEIS winter baseball](atlas-panama-probeis-january-2027-bundle.json) | 2027-01-05 to 2027-01-30 | Thirty official regular-season fixtures at four venues and eight conditional playoff dates. The league calendar settles the second opening venue in Colón. Current broadcast, tickets and game IDs remain open. | About 7m active with six official schedule panels and 55 targeted checks. |
| [Dania Beach Jai Alai Invitational](atlas-dania-jai-alai-invitational-2027-bundle.json) | 2027-01-05 to 2027-01-06 | Three official opening programmes give 27 game slots and 216 starting entries. The host channel announces viewing throughout the edition. Exact individual game clocks, dated stream links and country access remain open. | Three published lineups, two game-page checks, organizer channel and venue source. |
| [Swiss women’s Mobiliar Cup reschedule](atlas-swiss-mobiliar-women-round16-2027-bundle.json) | 2027-01-06 | Amicitia–Zug moves to 19:45 CET. Exact RED+ Swiss Gamepass programme 2304350 starts at the same time. International licences and playback remain open. A separate Estonian fixture retains its confirmed undated postponement. | Two club schedules, the federation locator and a rendered paid-player check. |
| [Australian Road National Championships](atlas-australian-road-nationals-2027-bundle.json) | 2027-01-06 | Six elite starts in Perth and four SBS On Demand programmes. The men’s road stream opens ten minutes after the race. Time trial, para and international streams remain open. | 6m05s, 36 search queries |
| [MIDAR Grand 6 men’s handball](atlas-midar-grand-six-2027-bundle.json) | 2027-01-06 to 2027-01-10 | Six named group fixtures at the Hassan Moustafa Sports Hall and six matching Spanish RTVE Play programmes. Egyptian ON Sport coverage is known at edition scope. Throw-off, final-day programmes and detailed local availability stay open. | One grouped broadcaster grid and six direct metadata checks. |
| [Taipei nine-ball](atlas-nineball-taipei-2027-bundle.json) | 2027-01-06 to 2027-01-14 | Three edition IDs at one venue. Seven Nova Sport 6 windows include two shared Czech and Slovak Open slots. An Elisa venue discrepancy holds Finland’s Masters edition join. | Local guide follow-up 2m25s, 49 searches. |
| [US Long Track Championships](atlas-us-long-track-championships-2027-bundle.json) | 2027-01-06 | Three Utah Oval day starts, eight preliminary slate entries and three exact federation programmes. Canada and individual clocks remain open. | 2m15s, 20 search phrases. |
| [IBU Biathlon World Cup Ruhpolding](atlas-biathlon-ruhpolding-2027-bundle.json) | 2027-01-06 | Six IBU starts. Sweden lists all six, Finland four and Austria one exact live pursuit. German rights and conditional guide timings are separated. | 2m37s, 42 searches. |
| [Chilean masters swimming championships, Temuco](atlas-fchmn-temuco-masters-2027-bundle.json) | 2027-01-06 | Four official session starts and 21 numbered races in the 25 m pool. Heat clocks and Chile viewing remain open. | Reused federation programme and event notice. |
| [CAVB Zone V beach volleyball, Dar es Salaam](atlas-cavb-zone-v-beach-volleyball-2027-bundle.json) | 2027-01-06 to 2027-01-11 | Coco Beach, two FIVB tournament IDs and 12 listed pairs. Current organizer and FIVB records supersede a conflicting aggregator. Exact fixtures and viewing markets remain open. | 4m12s, ten search calls and three direct reads of the federation feed. |
| [School Games U17 Kho Kho, Bengaluru](atlas-bengaluru-sgfi-u17-kho-kho-2027-bundle.json) | 2027-01-06 to 2027-01-09 | SGFI confirms boys’ and girls’ divisions, one venue and three exact programme clocks. The January 5 draw is the trigger for fixtures. The organizer circular requires live coverage. Exact player links and territories remain open. | About 3m40s and 35 targeted publisher and organizer checks. |
| [Uruguay LUB basketball](atlas-uruguay-lub-january-2027-bundle.json) | 2027-01-06 to 2027-01-12 | Twelve FUBB fixture IDs and ten venue IDs. Antel confirms domestic season viewing via VTV and VTVPlus. Exact service assignments and international country availability remain open. | About five minutes and eight batched primary and corroborating checks. |
| [French Alterna VOLSTAR volleyball](atlas-france-alterna-volstar-january-2027-bundle.json) | 2027-01-07 | Seven first-division fixtures with official match IDs. League confirms France’s beIN Sports live slot and the LNVtv season scope. | 6m10s, 67 search queries |
| [FIE Fujairah junior and cadet foil](atlas-fie-junior-january-2027-bundle.json) | 2027-01-07 | Six foil competition IDs in Fujairah. The joint research links the dedicated Winterthur épée edition for its separate competition IDs and relocated former Basel and Udine schedules. | Parallel research, wall time unavailable. |
| [The Snow League January stops](atlas-snow-league-january-2027-bundle.json) | 2027-01-07 | Aspen and Park City supply 24 competition starts and six Peacock/YouTube programme windows. NBC confirms the Park City encore. Conflicting Aspen encore dates and old regional partners are held. | Two official schedules, league listings and NBC release. |
| [Biathlon IBU Cup, Arber and Goms](atlas-biathlon-ibu-cup-arber-goms-2027-bundle.json) | 2027-01-07 to 2027-01-17 | Twelve IBU race IDs and clocks across two stops. Current host and IBU clocks supersede two Goms starts in the season booklet. Arber publishes on-site ticket pricing. Historic video is separate from unverified 2027 watching. | Two rendered IBU calendars and host programmes, season guide, two historical programme cards and venue access checks. |
| [La Grande Odyssée](atlas-grande-odyssee-2027-bundle.json) | 2027-01-07 to 2027-01-19 | Thirteen organizer stage clocks. Stage 1 starts at 13:00 CET, with a separate 10:00 village opening. Six exact French TF1 short-form listings. Live rights, tracking and replay remain open. | Grouped review of 13 organizer stage pages and four new French programme cards. |
| [North American figure-skating nationals](atlas-north-american-figure-skating-nationals-2027-bundle.json) | 2027-01-07 | U.S. and Canadian competition matrices give 32 exact starts. U.S. senior, junior and development competitions stay separate. NBC announces U.S. rights and Skate Canada has a domestic edition page. Seven exact J SPORTS 4 linear cards and seven linked on-demand offers cover the U.S. senior edition in Japan. | Parallel research, wall time unavailable. |
| [FIS para winter World Cups](atlas-fis-para-winter-january-2027-bundle.json) | 2027-01-07 to 2027-01-15 | Three editions and 34 sector-scoped race codes. St. Moritz adds six codices and separate organizer run blocks. ZDF’s German stream clocks differ from Feldberg’s provisional run times. | Original 3m18s and later Para alpine pass 3m47s. |
| [Brazil Superliga Série A Feminina](atlas-brazil-superliga-a-feminina-2027-bundle.json) | 2027-01-07 | Six fixture and transmission IDs, with a Brazilian channel assigned to each match. Exact programmes in five other markets remain open. | 3m54s, 58 search phrases and 9 direct text requests. |
| [Kreischberg Snowboard Big Air](atlas-kreischberg-snowboard-big-air-2027-bundle.json) | 2027-01-07 | Four FIS race IDs. Exact Austrian and German programmes plus Japan’s combined finals stream. Men’s qualification date held. | 1m55s, 25 searches. |
| [India men’s senior national Kabaddi, Mandya](atlas-mandya-kabaddi-73rd-2027-bundle.json) | 2027-01-07 | Two official circulars establish January 7–10. General calendar dates superseded, and local live-feed preparation remains a lead. | 190 seconds · 50 searches |
| [FIE Winterthur youth épée World Cup](atlas-fie-winterthur-epee-2027-bundle.json) | 2027-01-07 | One FIE edition houses the former Basel and Udine competitions and all six event IDs. The organizer map confirms the STRATOS building. The schedule distinguishes pools, brackets and finals. Country viewing remains open. | Organizer plan, venue corroboration and the linked comparison review. |
| [FIE New Delhi youth sabre World Cup](atlas-fie-delhi-youth-sabre-2027-bundle.json) | 2027-01-07 | Six provisional session clocks in the host programme. India rights and exact viewing remain open. | Shared three-profile pass, 3m56s and 30 searches. |
| [Brazil Superliga Feminina rounds 12 and 13](atlas-cbv-superliga-feminina-r12-r13-2027-bundle.json) | 2027-01-07 | Twelve native match numbers, starts and venue labels. CBV assigns all twelve to Brazil SporTV or ge TV. Direct event cards and overseas rights remain open. | Blended governing schedule and broadcaster access evidence. |
| [January snow polo in Kitzbühel and St. Moritz](atlas-snow-polo-january-2027-bundle.json) | 2027-01-07 to 2027-01-24 | Three editions and 21 match clocks across the two main events. St. Moritz names all six teams and 24 players, publishes ticket tiers and announces worldwide PoloLine.TV coverage. Exact player and country playback remain open. The Kitzbühel medium-goal opener is held. | Shared host event grids, organizer match and ticket schedules, two broadcaster catalogues and historical photo rights. |
| [Polish table tennis top flights and European quarterfinal](atlas-poland-table-tennis-january-2027-bundle.json) | 2027-01-07 to 2027-01-13 | Twenty distinct domestic match IDs and clocks plus an exact TVP Sport programme and clock for the Polish-hosted Orlicz–Saarbrücken European quarterfinal. Domestic league programmes and foreign viewing remain open. | About 4m47s, eleven grouped federation, league and broadcaster checks. |
| [Afghanistan Premier League T20 in the UAE](atlas-afghanistan-premier-league-t20-2027-bundle.json) | 2027-01-07 to 2027-01-23 | 22 revised fixtures and 22 matching India FanCode cards. The UAE organizer release supersedes the original dates and Abu Dhabi ground. North America scorecards and secondary rights leads have no verified local live player. | One official grid and 22 individual programme-clock confirmations. |
| [World Indoor Bowls at Potters](atlas-world-indoor-bowls-potters-2027-bundle.json) | 2027-01-08 to 2027-01-24 | All 76 scheduled fixtures at one venue with verified venue clocks and bracket placeholders. BowlsTV advertises free coverage and New Zealand’s federation names YouTube for the Open Pairs. Match programmes remain open. | Initial 3m41s and 39 searches. Full grid extracted from one official PDF. |
| [CAF interclub football](atlas-caf-interclub-january-2027-bundle.json) | 2027-01-08 to 2027-01-10 | All eight Champions League round-four fixtures and one Confederation Cup fixture. Sixteen exact SuperSport rows have five African market routes. beIN rights and local service evidence for North America, parts of MENA, France and Indonesia are separate from unverified January programme leads. | Initial 5m20s, 70 searches. Follow-up joined two grouped fixture schedules and compared rights with market schedules. |
| [New Zealand surf and lifesaving championships](atlas-new-zealand-surf-calendar-january-2027-bundle.json) | 2027-01-08 to 2027-01-16 | Three Waimārama starts, a seven-day Piha programme, 28 Piha divisions, and one native LiveHeats edition card confirmed for scores. Exact video remains open. | Two organizer calendars and two event circulars. Surf boat programme joined to the same day without duplicating the race. |
| [FIS Nordic Combined Continental Cup Eisenerz](atlas-nordic-combined-eisenerz-2027-bundle.json) | 2027-01-08 | Six scored races and two provisional rounds with FIS IDs. Current format changes are distinct from the host’s earlier programme. Video remains open. | 2m29s, 20 search phrases. |
| [Spain women’s Copa Princesa](atlas-copa-princesa-spain-2027-bundle.json) | 2027-01-08 | Nine exact match slots and federation competition ID 172. All nine cards link Siroko TV in Spain. Individual programme IDs and other markets remain open. | 2m56s through receipt, 35 searches. |
| [US Junior Short Track Championships](atlas-us-junior-short-track-2027-bundle.json) | 2027-01-08 | Three federation programme cards and Utah day blocks. The Sunday stream starts 30 minutes after the preliminary racing block. Canada held. | 2m43s through receipt, 20 searches. |
| [ISU European speed skating championships, Heerenveen](atlas-isu-heerenveen-european-speed-skating-2027-bundle.json) | 2027-01-08 | Four indoor blocks and 16 listed distances. Three NOS and eight Czech slots. Conflicting broadcaster clocks remain separate. | 131 seconds · 27 searches |
| [Brazil Novo Basquete Brasil second-leg opener](atlas-nbb-brazil-opening-returno-2027-bundle.json) | 2027-01-08 | Ten native fixtures, 17 first-party domestic assignments and two corroborated Minas–Caxias programme leads. Overseas coverage held. | 203 seconds · 54 searches |
| [Argentina Liga Nacional and All-Star fixtures](atlas-argentina-lnb-january-2027-bundle.json) | 2027-01-08 | Nine league dates and venues with midnight placeholders held. Argentina TyC All-Star and US league directory evidence remain separately scoped. | 260 seconds · 65 searches |
| [Spanish men’s Liga Prime Futsal Clausura](atlas-spain-prime-futsal-clausura-january-2027-bundle.json) | 2027-01-08 | Thirty-two official times and domestic DAZN assignments. Four Teledeporte fixtures and eight first-round native IDs. | 32 schedule and carriage checks |
| [Spanish Cyclocross Championships, Gijón](atlas-gijon-spain-cyclocross-jan2027-bundle.json) | 2027-01-08 | 13 UCI-linked native race blocks. Spain RTVE Play lists the U23 Saturday programme and a broad Sunday block, with individual Sunday races open. | 15 targeted searches |
| [Argentina men's volleyball second tier, Zone A](atlas-feva-lnvm-zone-a-jan2027-bundle.json) | 2027-01-08 | 12 named Zone A match slots from the regional fixture copy. FeVA confirms an edition viewing commitment. Dated provider slots and international entitlement remain open. | 14 targeted searches |
| [Women’s U18 World Championship](atlas-iihf-womens-u18-2027-bundle.json) | 2027-01-08 | Twelve opening fixtures, six Czech and Swedish live listings and three Czech replays. U.S. Fubo lists three NHL Network games. The IIHF.tv U.S. blackout remains in effect. | 4m08s initial pass with follow-up |
| [Liga F Moeve January fixtures and territorial rights](atlas-liga-f-moeve-january-2027-bundle.json) | 2027-01-08 | Ten timed league matches with Spanish assignments, plus eight native Round 16 fixture IDs with nominal dates. The second-half rights announcement names 24 identifiable territories across three award groups and reports 66 total. Exact international programmes remain open. | Three structured round pages and organizer rights confirmation. |
| [Whitby and Burlington ringette tournaments](atlas-ontario-ringette-january-weekend-2027-bundle.json) | 2027-01-08 to 2027-01-10 | Two editions, 13 timed team-calendar games and three facilities with seven ice pads in two Ontario cities. The Burlington draw lists 63 team entries. Whole draws, named broadcast programmes and out-of-market availability remain open. | Organizer calendars and team-level fixture sampling. |
| [Kosovo men's and women's Superliga](atlas-kosovo-superliga-2026-27-bundle.json) | 2027-01-09 to 2027-04-10 | Two draws with 152 unique federation fixture IDs and 76 published scores, including one potentially administrative outcome. Of 76 future clocks, 35 early-morning values are held as likely placeholders. Men’s Artmotion and women’s FBK YouTube coverage are scoped separately. | Two bulk federation results pages joined against 48 official round pages. |
| [Nordic combined, Klingenthal](atlas-nordic-combined-klingenthal-2027-bundle.json) | 2027-01-09 | The revised FIS programme distinguishes women’s races and the provisional round. Austria adds two men’s live jump programmes. Germany has January 9 linear TV segments and a January 10 stream. Canadian and British routes remain open. | Initial 3m31s through validation. Viewing and audience refresh about 6m across 66 search phrases. |
| [Faroe Islands–USA handball friendlies](atlas-faroe-usa-handball-friendlies-2027-bundle.json) | 2027-01-09 to 2027-01-10 | Two federation and venue starts at Við Tjarnir. The arena offers tickets. Local and US broadcast schedules are open. Its OSM building point is held because the official directions use a different pin. | Reused the host federation, venue page and one mapped footprint. |
| [Women’s alpine skiing, Val di Fassa](atlas-alpine-skiing-val-di-fassa-2027-bundle.json) | 2027-01-09 | Downhill and super-G have distinct codices and two training runs. Italy names live services. Austria, Germany, Switzerland and the US have seven dated programmes. | 3m19s through validation, 39 searches. |
| [Liga Femenil BBVA, Clausura](atlas-liga-femenil-bbva-clausura-2027-bundle.json) | 2027-01-09 | Nine opening-round fixtures and stable FotMob IDs, with Mexico and US rights scoped by club. Native match IDs and dated local offers remain open. | 6m14s through validation, 78 searches. |
| [Dakar Rally](atlas-dakar-2027-bundle.json) | 2027-01-09 | Existing Australian, Japanese, Dutch and South African evidence retained. Spain adds 15 DAZN recaps, Italy adds Eurosport and Sky announcements, and Poland adds three dated Eurosport guide examples. Transfer and rest-day shows create no fixtures. | Initial 3m33s, 9 searches and 19 requests. The Spain, Italy and Poland refresh took about three minutes. |
| [Wheelchair rugby January rounds](atlas-dossier-wheelchair-rugby.md#january-calendars) | 2027-01-09 | Confirmed domestic competition dates in Ireland and Great Britain, with US and Asian regional schedule conflicts recorded. The design brief has a licensed action reference. | Search time unavailable. |
| [Swiss men’s L-UPL floorball](atlas-swiss-lupl-men-january-2027-bundle.json) | 2027-01-09 | Four official match IDs and clocks for January 9. Swiss Unihockey confirms the domestic paid season service. Match cards and German or Canadian access remain open. | Two timed methods below. |
| [Race of Champions, Wellington](atlas-wellington-race-of-champions-2027-bundle.json) | 2027-01-09 to 2027-01-10 | Eight teams and 16 drivers. Two exact TVNZ+ and TVNZ 1 broadcasts. Both dates also appear on the US RACER+ schedule, with US airtime and direct cards still open. | About 3m and 36 search phrases. |
| [National Ringette League January](atlas-nrl-ringette-january-2027-bundle.json) | 2027-01-09 | Gatineau and Richmond hubs, eight match or exhibition clocks, and seven live AWSN premiere assets for Gatineau. Separate Canada Pluto evidence and a public screening. Montréal and Richmond programme identities remain open. | Initial offset check and direct XMLTV follow-up. |
| [Rwanda National Volleyball League second-leg opener](atlas-rwanda-volleyball-january-2027-bundle.json) | 2027-01-09 | Four federation match IDs across men and women. Current match records list Gisagara Arena. Indexed venue alternatives and raw clock offsets are held. Match viewing and ticket programmes remain open. | About 3m active, 30 targeted search checks and federation Match Centre reads. |
| [Hockey Australia Indoor Championships, Parkville](atlas-hockey-australia-indoor-championships-2027-bundle.json) | 2027-01-09 to 2027-01-22 | Ten competitions with 254 official match slots and 62 exact LiveHockey cards. The joined listings agree on competition, venue court and programme clock. Australia is identified. Pricing and playback outside Australia remain open. | About 7m36s, 45 source checks and a grouped identity join. |
| [Polish Amputee Football Cup, Świlcza](atlas-poland-amputee-football-cup-2027-bundle.json) | 2027-01-09 to 2027-01-10 | Eleven scheduled matches include two women’s friendlies. Two TVP Sport programme IDs explicitly cover eight match slots in Poland. Organizer YouTube is announced. International viewing and three programme joins remain open. | Four minutes with seven targeted source checks and exact EPG joins. |
| [Six European cyclo-cross national championships](atlas-cyclocross-national-championships-january-2027-bundle.json) | 2027-01-09 to 2027-01-10 | Six UCI edition IDs, 39 documented race-block starts and two Italian clock holds. Two exact French Vélo+ TV cards and one Czech ČT2 asset, plus Belgian, French and Italian broadcaster windows. British race starts, Dutch carrier and international playback remain open. | Six federation and organizer schedules, UCI calendar, national broadcasters and rendered guide checks. Prior-edition timing excluded. |
| [Boulder County roller derby doubleheader](atlas-boulder-roller-derby-january-2027-bundle.json) | 2027-01-09 | Two exact bout clocks with organizer calendar identity and a verified Colorado venue pin and ticket page. A stale third bout and exact video remain open. | About two minutes using six source and validation checks. |
| [ISMF World Cup ski mountaineering, Bormio](atlas-ismf-bormio-2027-bundle.json) | 2027-01-09 | Two competitive session windows and native ISMF and timing IDs. Official sprint live timing is sourced. Italy, Canada, Great Britain, Switzerland and France video offers remain open. | 3m29s through validation, 72 searches. |
| [Paulistão Série A1 opening round](atlas-paulistao-2027-bundle.json) | 2027-01-09 | Eight FPF fixtures and eight exact HBO Max Brazil programme cards. Record names a 30-minute lead-in for Capivariano–Palmeiras. Portugal, the US and Canada remain open. | 5m28s through validation, 84 searches. |
| [January Super XIII and Super League](atlas-rugby-league-january-2027-bundle.json) | 2027-01-09 | 22 French and UK fixtures, 17 usable kickoff clocks, three exact Sky GB listings and two French club stream announcements with geography open. | 5m25s through receipt, 54 search phrases. |
| [FIL World Cup Sigulda](atlas-fil-sigulda-2027-bundle.json) | 2027-01-09 | Nine scored starts plus a separate qualifier. Austria and Germany list dated coverage, Latvia names the stop, and a US season guide points to FIL. | 3m28s, 47 search phrases. |
| [LUNATION competitive gloving in Hanoi](atlas-lunation-gloving-hanoi-2027-bundle.json) | 2027-01-09 | Provisional organizer event window and spectator pricing. Gloving has its own bracket. Exact gloving start and video remain open. | Combined identity and event-source pass. |
| [Netherlands Korfbal League round 8](atlas-netherlands-korfbal-league-round8-2027-bundle.json) | 2027-01-09 to 2027-01-10 | Club schedule confirms five fixtures. Eyecons publishes five exact listings with programme clocks 30 minutes before kickoff. Price and playback are open. | 5 fixture checks and 5 provider cards |
| [FIS women’s ski jumping, Ljubno](atlas-fis-ljubno-women-2027-bundle.json) | 2027-01-09 | Four native event rows. Austrian and German dated live windows, plus separate production and other-country leads. | 173 seconds · 32 searches |
| [FIS snowboard parallel giant slalom, Scuol](atlas-fis-scuol-pgs-2027-bundle.json) | 2027-01-09 | Four native result IDs. Austria live, Germany and Czechia delayed, Swiss broadcaster clocks held. | 153 seconds · 40 searches |
| [NCAA women’s gymnastics Collegiate Quad](atlas-ncaa-womens-gymnastics-collegiate-quad-2027-bundle.json) | 2027-01-09 | Two multi-team sessions from organizer and venue. US ABC and ESPN exact slots, ESPN App plan route, overseas coverage held. | 2 session checks |
| [Japan Nojima T.League in January and February](atlas-japan-tleague-jan2027-bundle.json) | 2027-01-09 to 2027-02-21 | Twelve native fixtures in two date windows. Videoland revises four January Taipei listings and adds four February broadcasts. ELTA has previous January fixture evidence and February rights evidence at league scope. | Initial 238 seconds, 57 searches. Follow-up grouped eight entries from the same Videoland guide. |
| [Khelo India Beach Games, Diu](atlas-khelo-india-beach-games-2027-bundle.json) | 2027-01-09 to 2027-01-14 | Official edition dates and six sport catalogue entries. Sport-specific venues, clocks and local viewing remain open. Mandya standard-mat Kabaddi is a separate edition. | Read the host programme and six sport pages together, then check the schedule, venues and broadcaster separately. |
| [Australian surf lifesaving Iron Series, Newcastle](atlas-iron-series-newcastle-2027-bundle.json) | 2027-01-09 | Two days and 16 timing IDs. Eight Australian regional TV listings independently confirm Day 1. Day 2 retains organizer coverage. Individual races and overseas viewing remain open. | Follow-up 3m01s and 11 primary locators. |
| [European indoor fistball, Stuttgart and Oberentfelden](atlas-fistball-indoor-germany-swiss-2027-bundle.json) | 2027-01-09 | Three January municipal records, four March semifinals and a Saturday session. Platform transition and local viewing holds recorded. | 8 fixture and session checks |
| [Taiwan TPVL January fixtures](atlas-taiwan-tpvl-january-2027-bundle.json) | 2027-01-09 | Sixteen native fixtures, four arenas and domestic FTV/4gTV season evidence. Per-match cards and international options held. | 16 fixture checks |
| [Portuguese Cyclocross Championships, Penafiel](atlas-penafiel-cyclocross-jan2027-bundle.json) | 2027-01-09 | FPC lists championship programme from 11:00 WET and mixed relay from 15:30 WET on January 9. UCI edition 79357. Individual races and local video remain open. | Two FPC records plus UCI |
| [Indonesia Futsal Nation Cup](atlas-indonesia-futsal-nation-cup-2027-bundle.json) | 2027-01-09 | PFL dates the midseason cup January 9–24. Venue, match clocks and 2027 programme assignments remain open. | Federation-first desk check, two editions. |
| [IBL GoPay, opening weekend](atlas-ibl-gopay-2027-bundle.json) | 2027-01-09 | Six official fixture clocks, IDs and venues. IBL TV lists live membership coverage, with exact programmes and territory still open. | 2m08s, 51 queries |
| [South Africa women’s Pro50](atlas-csa-womens-pro50-jan2027-bundle.json) | 2027-01-09 | Three exact one-day fixtures. CSA confirms YouTube competition coverage, while exact programmes stay open. | Shared CSA research, 6m11s, 39 searches. |
| [France Showdown clubs cup](atlas-showdown-coupe-france-troyes-2027-bundle.json) | 2027-01-09 | Organizer registration confirms Centre Sportif de l’Aube and competition dates. Team list, clocks and authorized viewing remain open. | Host and federation cross-check. |
| [World Athletics Indoor Tour](atlas-world-athletics-indoor-2027-bundle.json) | 2027-01-09 to 2027-03-13 | All 81 season IDs matched one-to-one to existing public events. Fana on January 9 and Reno on January 15–16 have provisional starts. Liévin moved to February 10. Boston has an exact US programme. Other service leads and venue dates keep separate verification. | One federation payload plus a bounded production identity comparison and organizer checks. |
| [Spain and Andorra LNHH regular season](atlas-spanish-lnhh-january-2027-bundle.json) | 2027-01-09 to 2027-02-07 | The federation grid has 56 regular-season match numbers. Records 18 upcoming match numbers, six exact clocks and three postponed-fixture joins. FEDHielo TV has season scope in Spain, with exact players and country entitlement open. Andorra rink held. | One rendered schedule across 18 rounds and targeted host and streaming checks. |
| [Australian National Cricket Inclusion Championships](atlas-ncic-ballarat-2027-bundle.json) | 2027-01-10 to 2027-01-15 | 65 official PlayHQ game IDs across seven divisions and nine mapped grounds, each matched to its secondary slot. Three city-forecast slots, exact YouTube players and overseas access remain open. | Seven official grids collected in under six seconds after locating the hub. A separate pass compared clocks and mapped grounds for every slot. |
| [January Grand Sumo Tournament](atlas-hatsu-basho-2027-bundle.json) | 2027-01-10 to 2027-01-24 | Existing JSA guide 639 now links four exact NHK WORLD-JAPAN English live programme IDs and 57 highlights airings. Fukushima and London public screenings stay separate from national channel carriage and household entitlement. | Follow-up 6m23s, 46 search phrases and 16 daily guide files. |
| [Rich Pakistan Open squash](atlas-psa-pakistan-open-2027-bundle.json) | 2027-01-10 to 2027-01-15 | Official Karachi window, ten draw anchors and seven SQUASHTV programme starts. myco’s three-market season guide still shows the superseded window. | Initial pass 3m18s, 33 search phrases. |
| [Spain Liga Guerreras handball, rounds 13–14](atlas-spain-liga-guerreras-jan2027-bundle.json) | 2027-01-10 | La Rioja–Porriño at 11:15 CET after the official TV revision. RTVE Play starts at 11:10. January 17 coverage is selected, with conflicting game clocks held. | Two round checks |
| [WST Masters snooker](atlas-wst-masters-2027-bundle.json) | 2027-01-10 | Eight first-round starts. UK and Ireland live rights plus dated programme evidence for Finland, Belgium and Germany. | 3m07s, 67 queries |
| [South Africa women’s Pro20](atlas-csa-womens-pro20-jan2027-bundle.json) | 2027-01-10 | Three exact T20 starting times. The native fixture ID distinguishes January 31 from the January 30 Pro50 match. | Shared CSA research, 6m11s, 39 searches. |
| [Skibob winter circuit](atlas-skibob-circuit-2027-bundle.json) | 2027-01-10 to 2027-03-21 | Nine editions and 23 published race start blocks. Austria’s national championship moves from January to February, and Lenggries keeps World Cup and FISB-A divisions distinct. Public ceremonies and the reserve day have separate records. Video remains open. | Federation calendars and organizer bulletins. |
| [Australian pickleball, five January editions](atlas-australian-pickleball-january-2027-bundle.json) | 2027-01-10 to 2027-01-31 | Five editions across three levels and a one-point exhibition. Maidstone verifies 14 division blocks and Melbourne has four NPL competition starts. Exhibition and live NPL routes announced. Exact 2027 streams remain open. | Organizer grouped calendar, LADER division updates, two channel shelves and five verified historical archive counters. |
| [Australian wheelchair tennis summer series](atlas-australian-wheelchair-tennis-summer-2027-bundle.json) | 2027-01-11 | Five ITF events across three stops. The AO wheelchair singles finals are date-only. ESPN expressly includes wheelchair coverage in the US, Argentina, Brazil and Mexico. Exact programme cards and access remain open. | Follow-up 3m02s and 27 searches. |
| [World Aquatics Men’s Water Polo World Cup, Istanbul](atlas-world-aquatics-mens-water-polo-istanbul-2027-bundle.json) | 2027-01-11 to 2027-01-24 | Two official divisions, 42 named fixtures and 38 unassigned slots. The federation publishes separate Eurovision Sport and Recast coverage across the 40 Atlas markets. | Two schedule appendices and one shared international viewing notice. |
| [Carvana Pickleball Masters](atlas-ppa-carvana-pickleball-masters-2027-bundle.json) | 2027-01-11 | PPA lists January 17 finals at 11:00 PST from Mission Hills. US PickleballTV and January 17 CBS coverage have edition evidence. Match order, exact CBS clock and non-US offers remain open. | 1m52s across 15 searches for the dossier and verification. |
| [African badminton and para badminton, Algiers and Cairo](atlas-african-badminton-january-2027-bundle.json) | 2027-01-11 to 2027-01-24 | Two Algiers BWF UUIDs, one four-court venue and twelve daypart blocks, with a separate team draw clock. Cairo’s Level 2 para competition is date-only. Current match clocks and country programmes remain open. | BCA calendar and updated prospectus, public BWF guest checks, host and athlete selection confirmation. |
| [FISU opening ice competitions](atlas-fisu-changchun-opening-ice-2027-bundle.json) | 2027-01-12 | Twenty-six official hockey and curling session IDs. The Swedish federation confirms the curling edition destination. Exact ice streams and test-labelled entries are held. | Parallel research, wall time unavailable. |
| [Women’s CEV Champions League](atlas-cev-champions-league-women-january-2027-bundle.json) | 2027-01-12 | Ten official fixtures and provider cards. SportEurope covers Germany, Poland has three fully named Polsat listings, and DAZN Italy covers participating Italian teams. | 4m41s, 79 search queries |
| [Danish Badmintonligaen](atlas-badmintonligaen-january-2027-bundle.json) | 2027-01-12 | Ten ties across two rounds. MATCHi is the league partner, with no January programme located. Native fixture IDs and source approval for production remain open. | 4m11s through validation, 60 searches. |
| [Asia Mixed Team badminton championship, Qingdao](atlas-asia-badminton-mixed-team-2027-bundle.json) | 2027-01-12 to 2027-01-17 | BWF 6029, fifteen national teams in four groups and fourteen provisional session clocks. Domestic ticket tiers and worldwide rights agency documented. Exact fixture clocks and country players remain open. | Updated prospectus, two federation draw records, local ticket guide and continental rights agreement. |
| [Argentina women’s Liga Nacional basketball, Clausura](atlas-argentina-liga-femenina-basket-jan2027-bundle.json) | 2027-01-12 to 2027-03-14 | Extended the same receipt to 40 January fixtures and eight later San José dates. BASKET.TV is league-confirmed in Argentina. DeporTV is weekly and DAZN is a reported international lead. Exact clocks and market-specific cards remain open. | One expanded league announcement, a club calendar and a date-range check. |
| [LAAX Open](atlas-laax-open-2027-bundle.json) | 2027-01-13 | Twelve FIS codices across snowboarding and freeski. Swiss and Austrian public broadcasters publish dated windows. Qualification splits remain technical-plan evidence. | 6m15s, 70 search phrases |
| [IHF Men’s Handball World Championship](atlas-ihf-mens-world-championship-2027-bundle.json) | 2027-01-13 to 2027-01-31 | All 112 IHF fixture IDs reconcile. Forty-eight named preliminary matches have exact clocks. Sixty-four later slots retain dates and bracket seeds. Existing Norway, Croatia, Sweden and Japan assignments stay scoped. Poland’s broadcaster remains open. | Seventeen official day grids replaced match-by-match source discovery. Thirty-eight previously known records reconciled by ID and gained no duplicate fixture rows. |
| [Winter Deaflympics mixed doubles curling](atlas-deaflympics-mixed-doubles-2027-bundle.json) | 2027-01-13 | Nine draws and 32 sheet matchups, including four medal placeholders. Five exact Streamster cards and free Austrian venue admission. | 2m56s, 26 search phrases. |
| [Women’s Premier League cricket](atlas-wpl-2027-bundle.json) | 2027-01-14 to 2027-02-07 | All 22 official fixtures and the revised Mumbai venue. Sky has 20 UK listings. Willow names four matches for Canada and the US. Exact opening coverage also includes Nepal, South Africa and Nigeria. | UK follow-up 2m53s, 17 searches and 36 direct requests. |
| [FIS Telemark World Cup, Carezza](atlas-telemark-carezza-2027-bundle.json) | 2027-01-14 | Four race IDs and four shared runs. The organizer confirms women start first. No exact programme found across eight markets. | 3m19s through validation, 31 searches. |
| [FIS Alpine World Cup, Wengen](atlas-fis-wengen-2027-bundle.json) | 2027-01-14 to 2027-01-17 | Four counted races and five timed starts. The January 14 Super-G replaces Copper Mountain. Four US programme cards and one Japanese viewing window. | Shared Alpine profile research, four athlete programme dates. |
| [ISMF World Cups, Courchevel and Andorra](atlas-ismf-courchevel-andorra-2027-bundle.json) | 2027-01-14 to 2027-01-24 | Ten scheduled competition stages across two editions, two linked Courchevel timing IDs, and a planned Andorra sprint television window with no named provider. | Shared profile pass with two federation calendars and two timing records. |
| [Bardonecchia Para Snowboard](atlas-bardonecchia-para-snowboard-2027-bundle.json) | 2027-01-14 | Ten race IDs across separate World and Europa Cups, with shared provisional blocks. Named countries lack exact programme evidence. | 3m20s through validation, 49 searches. |
| [FIS Zhangjiakou women’s ski jumping](atlas-fis-zhangjiakou-women-2027-bundle.json) | 2027-01-14 | Four World Cup starts and four distinct Continental Cup starts. Austria has two exact listings and Poland has one. Norway names the stop. | 3m02s with 27 new search phrases and earlier calendar scan reused. |
| [Indonesia BRI Super League](atlas-indonesia-bri-super-league-january-2027-bundle.json) | 2027-01-14 | Ten official match routes and venue clocks. The Parepare start is one hour ahead of the league’s WIB display. Nex confirms all-match satellite rights in Indonesia. | One organizer listing and four rights or schedule cross-checks. |
| [Argentina men’s volleyball Superliga January](atlas-argentina-aclav-january-2027-bundle.json) | 2027-01-14 | 30 timed organizer fixture records across two tour venues. ACLAV confirms season rights in Argentina. Exact January watch cards, overseas rights, and the end-of-month broadcaster transition remain open. | 30 fixture IDs |
| [STPC tabletop baseball Worlds, Pittsburgh](atlas-stpc-pittsburgh-worlds-2027-bundle.json) | 2027-01-14 | Two organizer-scoped session starts. Drafts and the annual meeting stay separate. Saturday exact starts and where to watch remain open. | Governing programme and host cross-check. |
| [Nîmes Indoor World Series archery](atlas-nimes-archery-2027-bundle.json) | 2027-01-15 | Nineteen planned starts including eight senior medal matches. Practice and check-in are separate. Archery+ confirms series coverage while edition-specific home viewing remains open. | 3m11s through validation. |
| [European Short Track, Dresden](atlas-european-short-track-dresden-2027-bundle.json) | 2027-01-15 | Two provisional medal blocks. NOS exact Dutch streams both open at 14:00 CET. The broader NOS guide and organizer clocks list 13:30. ZDF schedules German recaps. | Follow-up 2m20s and 24 searches. |
| [UIAA Ice Climbing World Cups](atlas-uiaa-ice-climbing-january-2027-bundle.json) | 2027-01-15 | Three exact Cheongsong listings and two Saas-Fee listings have individual programme clocks. All five share 249 countries and territories in program metadata. The fourteen technical clocks cover both stages. Actual playback remains open. | Cheongsong programme checks about 3m25s. |
| [IBSF Königssee and Winterberg](atlas-ibsf-konigssee-winterberg-2027-bundle.json) | 2027-01-15 | Fourteen starts and seven European classification aliases. Germany and Austria have dated coverage. CBC publishes 13 Canadian Königssee programme windows. | Canadian follow-up 2m02s with 27 search phrases and 21 direct public requests across two researched editions. |
| [Val Saint-Côme FIS Moguls](atlas-fis-val-saint-come-2027-bundle.json) | 2027-01-15 | Four native races, two exact US programme cards, one US date conflict and free venue access. Canadian and GB dated broadcast routes are open. | 4m03s through receipt, 63 search phrases. |
| [Honduras Clausura opening round](atlas-honduras-clausura-2027-bundle.json) | 2027-01-15 | Six published fixtures, five usable clocks and 12 publisher IDs. One kickoff conflict and exact Honduras, US and Canada watch offers remain open. | 4m40s through receipt, 39 searches. |
| [Japan Wheelchair Rugby Championship](atlas-japan-wheelchair-rugby-championship-2027-bundle.json) | 2027-01-15 | 20 match slots and 18 consistent federation IDs in Chiba. Japan J:COM names the live final at 13:00 JST, five minutes before tip-off. Two pool IDs conflict across schedules. Other countries and stream cards remain open. | 18 fixture IDs and 1 Japan offer |
| [FIE Tbilisi men’s foil World Cup](atlas-fie-tbilisi-mens-foil-2027-bundle.json) | 2027-01-15 | FIE event ID 140 moved from Paris to Tbilisi. Individual and team dates plus FencingTV route confirmed. Programme times and territories remain open. | One shared relocation notice and three scoped federation records. |
| [FIE Singapore women’s foil World Cup](atlas-fie-singapore-womens-foil-2027-bundle.json) | 2027-01-15 | FIE edition 171. Two individual sessions and the team tableau have confirmed venue and scheduled 09:00 SGT start. FencingTV exact programme and territories remain open. | Shared foil and Alpine profile pass, 3m44s and 62 search phrases. |
| [EuroHockey Indoor U21 Championship, Women in Gniezno](atlas-eurohockey-u21-gniezno-2027-bundle.json) | 2027-01-15 | 21 native fixture clocks and federation-confirmed paid live service. Exact programmes and country access held. | Shared four-page bulk check. |
| [Grand Prix Austral open-water swimming](atlas-chile-grand-prix-austral-2027-bundle.json) | 2027-01-15 | Two distinct Chile venues and date windows. Budi race dates and two Toltén race dates recorded, with the conflicting Budi 3 km classic date held. Exact clocks and viewing remain open. | Checked organizer ticket catalogue against government itinerary. |
| [Oceania Road Cycling Championships, Adelaide](atlas-oceania-road-championships-adelaide-2027-bundle.json) | 2027-01-15 | Three formats and 12 provisional field starts. Four road race clock conflicts remain open. SBS confirms two Australian live days and separate time trial highlights. Six other markets are held. | Read the organizer’s three stage pages and compared UCI, partner race clocks and SBS programme metadata. |
| [Nordic combined World Cup, Otepää](atlas-nordic-combined-otepaa-world-cup-2027-bundle.json) | 2027-01-15 | Eleven provisional phase clocks and a separate admission link. The new elimination format has one combined ski start block. ZDF lists the edition. Individual programmes and other country coverage are open. | One host phase grid and FIS change notice, plus market checks. |
| [Japan Boccia Championships](atlas-dossier-boccia.md#2027-dates-and-checks) | 2027-01-16 to 2027-01-17 | Toyota has two provisional national session starts and eight competition categories. January 15 is practice. Exact fixtures and local viewing remain open. | One organizer guide and venue confirmation from the 5m Boccia review. |
| [AMC African Nations Cup minifootball, Guinea](atlas-amc-minifootball-guinea-2027-bundle.json) | 2027-01-16 to 2027-01-24 | All 36 group match IDs and 24 teams in six groups. The opener’s 18:00 and 19:30 published clocks conflict. Sixteen knockout slots and two reported medal clocks are pending organizer IDs. Tassili rights agency is documented. Exact venues and country players remain open. | One grouped organizer calendar and draw, exact opener card, rules, host and country cross-checks. |
| [FISU ski orienteering](atlas-fisu-changchun-ski-orienteering-2027-bundle.json) | 2027-01-16 | Four official session IDs and seven medal events. FISU and CMG have Games-level destinations or rights. An individual ski-orienteering viewing listing remains open. | 3m26s, 51 queries |
| [Women’s European rink hockey](atlas-wse-women-rink-hockey-january-2027-bundle.json) | 2027-01-16 | Eleven scoped match IDs in the Champions League and WSE Cup, with three confirmed clocks. A Champions League pairing conflict is held. WSE names its service as a viewing lead. | An organizer schedule and two competition-specific programmes, with four fixture cross-checks. |
| [Japan JVA Women’s V.League](atlas-japan-jva-vleague-women-january-2027-bundle.json) | 2027-01-16 | Three matches at Nirasaki with exact organizer numbers and verified starts. No match-specific broadcast is listed. This is a separate league from SV.League. | 4m26s, 26 search phrases and six direct text requests. |
| [Winter Deaflympics alpine Super-G](atlas-deaflympics-alpine-super-g-2027-bundle.json) | 2027-01-16 | Women’s and men’s medal events share a provisional block. One dated Austrian listing and a conflicting prior-day card are distinguished. | 2m31s, 20 search phrases and three public HTML reads. |
| [Ski Classics La Diagonela](atlas-ski-classics-la-diagonela-2027-bundle.json) | 2027-01-16 | Two elite starts and exact SC Play card. Austrian, Swedish and Norwegian broadcasters list the race. Airtimes remain open. | 1m51s, 32 search phrases and three direct requests. |
| [France men’s Division 1 goalball](atlas-goalball-france-men-bourg-les-valence-2027-bundle.json) | 2027-01-16 | Local host and national federation confirm dates and city. Draft participation counts, clocks and French viewing are held. | Federation or host calendar review. |
| [EuroHockey Indoor U21 Championship II, Women in Hradec Králové](atlas-eurohockey-u21-hradec-kralove-2027-bundle.json) | 2027-01-16 | 7 native fixture clocks and federation-confirmed paid live service. Exact programmes and country access held. | Shared four-page bulk check. |
| [FIS Secret Garden snowboard cross](atlas-fis-secret-garden-snowboard-cross-2027-bundle.json) | 2027-01-16 | Four race IDs in two 12:00 CST finals blocks. Qualification timing is treated separately. Exact country programmes remain open. | Shared three-profile pass, 3m56s and 30 searches. |
| [FIL Altenberg artificial-track luge](atlas-fil-altenberg-luge-2027-bundle.json) | 2027-01-16 | Nine World Cup run starts plus a separate qualifier. ZDF Germany and ORF Austria dated coverage is scoped by programme and delivery type. Exact Canadian and British viewing remains open. | 3m38s and 30 searches. |
| [Horse-powered skijoring, January](atlas-horse-skijoring-january-2027-bundle.json) | 2027-01-16 to 2027-01-31 | Four editions, including separate Bozeman weekends and a reinstated Grand Lake ranch event. Bozeman’s first race and main performance have distinct clocks. Denver publishes a competition window. Exact future remote viewing stays open. | Shared organizer, municipality, venue, broadcaster and historic photo checks. |
| [Bordeaux Haku Michigami badminton and Luta Livre](atlas-bordeaux-haku-michigami-2027-bundle.json) | 2027-01-16 to 2027-02-07 | Two competitions share one facility. The January badminton tie starts at 17:00 local with free admission. The February Luta Livre registration names weigh-in. First bout and online viewing remain open. | Shared venue check and separate organizer sources. |
| [FISU snow and cross-country racing](atlas-fisu-changchun-snow-racing-2027-bundle.json) | 2027-01-17 | Sixteen official sessions for cross-country skiing, cross-country running and ski mountaineering. Four sessions contain para skiing with no additional duplicate session IDs. | Parallel research, wall time unavailable. |
| [Australian Open market follow-up](atlas-australian-open-2027-bundle.json) | 2027-01-17 | Four Australian Stan qualifying blocks and four separate studio programmes added. Sony confirms India live coverage from January 17. Earlier 14-market evidence, the provisional women’s final clock and other held exact sessions are retained. | Latest pass 2m55s, 32 search phrases and 35 page or metadata requests. |
| [SA20 opening week](atlas-sa20-2027-bundle.json) | 2027-01-17 | Eight matches and 16 regional SuperSport programme listings. DStv identifies different channels in South Africa and Nigeria. | 3m23s, 28 search phrases |
| [The Ocean Race](atlas-the-ocean-race-2027-bundle.json) | 2027-01-17 | Seven offshore legs, one exact race start and ten organizer programme entries. One directory covers all 40 markets as leads. Spanish, British, French and New Zealand evidence retains its programme scope. | One cached organizer directory, five external evidence sources. |
| [Winter Deaflympics ice hockey](atlas-deaflympics-ice-hockey-2027-bundle.json) | 2027-01-17 | Eight fixture and programme pairs. Group-stage cards open 25 minutes after listed puck drop. Medal cards open five minutes early. Austria host access is free. | 2m07s, 32 new search phrases. |
| [IISA Ice Swimming World Championship](atlas-ice-swimming-oradea-2027-bundle.json) | 2027-01-18 | Seventy-six date-and-order entries across elite, age-group and para programmes. Placeholder midnights are held. Romania, Canada, GB and US race-stream routes remain open. | 4m25s through validation, 45 queries. |
| [Coretta Scott King Classic](atlas-coretta-scott-king-classic-2027-bundle.json) | 2027-01-18 | Two timed NCAA women's games in Newark with exact U.S. FOX programme slots. FOX One entitlement is supported by the broadcaster policy. Individual stream cards and CA/GB coverage are open. | 162 seconds, 48 searches |
| [South Asian Sepak Takraw, Dhaka](atlas-south-asian-sepak-takraw-dhaka-2027-bundle.json) | 2027-01-18 | Host invitation and Sri Lanka federation confirm the Dhaka venue. Published date windows conflict and no match clocks or viewing are confirmed. | Federation-first desk check, two editions. |
| [WTT Champions Shanghai](atlas-wtt-champions-shanghai-2027-bundle.json) | 2027-01-19 | Official event 3518 and 12 provisional sessions. China and Sweden have circuit evidence, and France has later-round circuit rights. Exact programmes and individual matches remain open. | 3m39s through extraction |
| [UCI Road WorldTour season calendars](atlas-uci-road-worldtour-2027-bundle.json) | 2027-01-19 | 36 men’s and 26 women’s race editions. Three duplicate rows removed, one incorrect women’s locator repaired and one missing round recovered. | Two season hubs, three individual detail checks and official revisions. |
| [Men’s Tour Down Under](atlas-tour-down-under-men-2027-bundle.json) | 2027-01-19 | Six Adelaide-time stage departures and separate estimated finishes. Seven confirms full Australian coverage. Velon provides live data to the broadcast. A reusable live endpoint, exact broadcast programmes and other territories remain open. | One stage index, six venue routes, domestic rights and a producer data check. |
| [Kronplatz women’s World Cup giant slalom](atlas-fis-kronplatz-women-2027-bundle.json) | 2027-01-19 | Two FIS races and four run clocks. January 20 replaces Tremblant. Norway federation lists Viaplay for January 19, with timed U.S. listings and separately labelled German delays and Austrian highlights. | 112 seconds, 43 searches |
| [Bavarian Open figure skating](atlas-bavarian-open-2027-bundle.json) | 2027-01-19 | One ISU edition, 28 preliminarily dated segments at Oberstdorf. Organizer confirms livestream. Segment times, programme cards and markets remain open. | 84 seconds, 25 searches |
| [RFEF Supercopa de España femenina](atlas-rfef-supercopa-femenina-2027-bundle.json) | 2027-01-19 | Three starts in Las Rozas and Huesca. TVE receives the Spain final. Direct programme and semifinal listings remain open. | Matched federation and league schedules. |
| [Tignes snowboard and freeski Big Air](atlas-fis-tignes-big-air-2027-bundle.json) | 2027-01-20 | Eight FIS race IDs across two disciplines. Japan J SPORTS 1 lists both snowboard finals live across midnight JST. Eurosport Germany has dated finals listings. Men’s qualifying dates conflict. | 119 seconds, 26 searches |
| [International Inferno Races, Mürren](atlas-inferno-muerren-2027-bundle.json) | 2027-01-20 to 2027-01-23 | Three contest IDs from nine timing records. The organizer’s revised cross-country start leads Datasport’s time by one hour. Swiss radio reporting is announced. Event airtime, video and final downhill geometry remain open. | One timing metadata read, official programme and race information, and two radio references. |
| [BWF Malaysia Open](atlas-bwf-malaysia-open-2027-bundle.json) | 2027-01-21 | Thirteen competition sessions across 11 days, planned international production, Malaysia’s named services, and the official 3×15 scoring change. | Parallel research, wall time unavailable. |
| [Squash Tournament of Champions](atlas-squash-tournament-of-champions-2027-bundle.json) | 2027-01-21 | All 23 professional session starts. SQUASHTV confirms the edition and myco lists Pakistan, UAE and Bangladesh. Five initial target markets still lack local programme or entitlement evidence. | Two research methods tested below. |
| [ICC U19 Women’s T20 World Cup](atlas-u19-womens-t20-world-cup-2027-bundle.json) | 2027-01-21 | 41 clocks across Bangladesh and Nepal, 39 Sky and five national-board IDs, and country rights spanning eight destinations. Host-country distributors and exact airtimes are open. | 5m08s through receipt, 39 search phrases. |
| [Australian Waterpolo League](atlas-australian-waterpolo-league-january-2027-bundle.json) | 2027-01-21 | Eight native fixtures and venue-local starts across NSW and WA. Live scores available. January video offers held in five markets. | 3m31s, 48 search phrases and 18 direct requests. |
| [Waterville Valley World Cup moguls](atlas-fis-waterville-moguls-2027-bundle.json) | 2027-01-21 | Six official starts. U.S. first-party federation lists Jan 22 viewing. Austrian ORF listing is separate. Conflicting dual-moguls U.S. date stays held. | 177 seconds to receipt |
| [Otepää junior and U23 cross-country](atlas-otepaa-nordic-junior-cross-country-2027-bundle.json) | 2027-01-21 | Ten FIS race records and eight supported clocks. Norwegian VG+ Sport lists the edition. Two mass-start conflicts and race-specific airtimes remain open. | Second parallel receipt |
| [Cairo Junior and Cadet Épée World Cup](atlas-fie-cairo-junior-cadet-epee-2027-bundle.json) | 2027-01-21 | Six FIE event IDs, four individual starts and a shared team block at The Club in the New Administrative Capital, with the organizer’s venue pin. Domestic and foreign viewing and public admission remain open. | Joined six federation events to the Egyptian organizer timetable. |
| [PGA Tour The American Express](atlas-pga-tour-american-express-2027-bundle.json) | 2027-01-21 to 2027-01-24 | Four existing public fixture IDs matched the edition. Organizer daily first-tee guidance stays approximate, with an hour difference from the final round’s provider clock. US event and Canadian, British and Irish tour viewing leads remain separate from dated programme rights. | Four production matches checked against organizer and broadcaster sources. |
| [Madrid Hexagon Cup padel](atlas-dossier-padel.md#current-competition-calendar-and-venue) | 2027-01-21 to 2027-01-24 | Organizer-linked Fever edition 777589 confirms four Madrid session clocks. Abu Dhabi Sports has live Middle East and North Africa edition rights, with UAE and Qatar channel carriage checked separately. Exact local slots and playback remain open. | 4m02s and 61 search phrases. |
| [Women’s Tour Down Under](atlas-tour-down-under-women-2027-bundle.json) | 2027-01-22 | Three stages with official rollout, race start and finish location. Seven confirms live and on-demand Australian access. Eight other markets remain open. | 4m44s, 59 search queries |
| [FIS Engadin Cross-Country World Cup](atlas-fis-cross-country-engadin-2027-bundle.json) | 2027-01-22 | Seven IDs across five timed blocks. Germany has a dated sprint-finals stream. Switzerland and Norway name the stop without exact local clocks. | 3m30s, 32 searches. |
| [IBSF St. Moritz–Celerina](atlas-ibsf-st-moritz-2027-bundle.json) | 2027-01-22 to 2027-01-24 | Seven IBSF competition IDs and 13 CBC programme IDs with full Canadian windows. Separate German provisional coverage and Swiss guide leads. The men's skeleton stream listing starts fifteen minutes after the race clock. | One federation schedule, host programme, CBC date grid with metadata and German and Swiss follow-up. |
| [Copa Brasil de Vôlei Feminino](atlas-copa-brasil-volei-feminino-2027-bundle.json) | 2027-01-22 | Four knockout matches with clubs, exact first serves and Brazilian SporTV 2 coverage. Separate from the league. Native IDs and overseas access held. | 3m51s through receipt, 66 searches. |
| [IBF Para Bowling Worlds, Bangkok](atlas-ibf-para-bowling-worlds-2026-rescheduled-2027-bundle.json) | 2027-01-22 | IBF edition 7145 preserves 2026 title after reschedule. Eight competition days and five result placeholders. Formats reconciled, times and viewing held. | 144 seconds · 27 searches |
| [Sapporo Ski Jumping World Cup](atlas-sapporo-ski-jumping-2027-bundle.json) | 2027-01-22 | Seven native FIS starts, including women’s individual and mixed team sessions. Japan STV lists dated edition coverage and German ARD lists the men’s programme. Women’s and mixed stand-alone listings remain open. | Two-event pass, 27 total searches |
| [FIE Lima youth sabre World Cup](atlas-fie-lima-sabre-2027-bundle.json) | 2027-01-22 | Relocated from Plovdiv. FIE lists junior individual competition January 23 and teams January 24. Venue and market-specific programme held. | One shared relocation notice and three scoped federation records. |
| [Junior Africa Cup field hockey](atlas-africa-junior-hockey-cup-nairobi-2027-bundle.json) | 2027-01-22 | Federation edition and Nairobi stadium confirmed for men and women. Draw, fixture clocks and Kenyan programme remain open. | Federation or host calendar review. |
| [EuroHockey Indoor U21 Championship, Men in Sveti Ivan Zelina](atlas-eurohockey-u21-zelina-2027-bundle.json) | 2027-01-22 | 21 native fixture clocks and federation-confirmed paid live service. Exact programmes and country access held. | Shared four-page bulk check. |
| [EuroHockey Indoor U21 Championship II, Men in Alanya](atlas-eurohockey-u21-alanya-2027-bundle.json) | 2027-01-22 | 12 native fixture clocks and federation-confirmed paid live service. Exact programmes and country access held. | Shared four-page bulk check. |
| [African Cycling Championships in Egypt](atlas-cac-egypt-cycling-2027-bundle.json) | 2027-01-22 | Three distinct UCI edition IDs and 150 programme class listings for para road, para track and track. Race clocks, road venue and coverage remain open. | Parsed three UCI pages and cross-checked edition windows with CAC. |
| [Swedish Speed Skiing Cup and Championships](atlas-dossier-speed-skiing.md#swedish-speed-skiing-at-idre) | 2027-01-22 to 2027-01-24 | Swedish federation dates and the Idre Fjäll slope. The first day is practice, with two events over the weekend. Exact starts and viewing remain open. | Shared 3m35s speed skiing pass, 27 searches. |
| [Brazil Copa Super 8 basketball](atlas-nbb-copa-super-8-2027-bundle.json) | 2027-01-23 to 2027-01-30 | Four seeded quarterfinal pairings and shared host team rules. Brazil has edition-level Xsports evidence. Exact match dates, venues and programmes remain open. | Grouped league qualification and bracket cross-check, with club records for two ties. |
| [January rugby sevens](atlas-svns-january-2027-bundle.json) | 2027-01-23 | Singapore has two venue clocks and six Australian Stan programmes. Nairobi is a separate SVNS 2 edition with 30 fixture clocks and four official match IDs verified so far. | 5m56s through receipt. |
| [FFKDA Krav Maga Coupe de France](atlas-ffk-krav-maga-cup-2027-bundle.json) | 2027-01-23 to 2027-01-24 | Three provisional session clocks and free spectator entry in Roques. The national championship is a separate edition. Two sourced 2026 championship replay view counts remain distinct historical observations. | One official event and one programme, plus two exact replay metadata cards. |
| [Québec ice canoe circuit](atlas-quebec-ice-canoe-2027-bundle.json) | 2027-01-23 | Six rounds checked. Four published dates have usable detail, and two conflict with stale pages. Québec’s provisional race clock depends on tides. Free on-site audio is sourced separately from remote coverage. | One organizer index, six editions and local corroboration. |
| [Jasná women’s Alpine World Cup](atlas-fis-jasna-women-2027-bundle.json) | 2027-01-23 | Four run times across giant slalom and slalom. Slovakia JOJ Šport and Norway Viaplay have dated event coverage. Germany's delayed second slalom run and Czech listings are separate. | Two native races |
| [CAVB Zone V indoor club volleyball, Hoima](atlas-cavb-zone-v-indoor-club-volleyball-hoima-2027-bundle.json) | 2027-01-23 to 2027-01-31 | Organizer and national federation confirm Hoima City Arena. Play is expected January 24–30. Eight reported host club selections and two Rwanda club leads are provisional. Exact draw and market viewing remain open. | About 4m, nine batched web calls and three direct reads. |
| [Czech university ice hockey, Pardubice calendar conflict](atlas-czech-university-hockey-2027-pardubice-conflict-bundle.json) | 2027-01-25 | Two official fixture IDs for the Riders at different venues with starts 30 minutes apart. Both times are held. The Czech Tipsport route is league-wide. | Cross-checked both matches in the league and federation lists. |
| [Africa Beach Kabaddi Championship](atlas-africa-beach-kabaddi-tanzania-2027-bundle.json) | 2027-01-26 | Provisional competition starts January 26 after a January 20 event window opens. City, venue, fixtures and country programmes are held. | Federation or host calendar review. |
| [European Figure Skating Championships, Lausanne](atlas-isu-figure-europeans-lausanne-2027-bundle.json) | 2027-01-27 | Eight medal sessions and gala have sourced starts and nine Japanese J SPORTS cards. All Japanese pre-rolls start 10 minutes before the session. U.S. schedule covers January 29–31. | Nine native watch cards |
| [NDSU–Northern Iowa women’s basketball makeup](atlas-ndsu-northern-iowa-wbb-makeup-2027-bundle.json) | 2027-01-27 | Original fixture gets one new exact clock, one NDSU game centre, audio and stats IDs and a venue point. WDAY Xtra is regional. Midco has a separate web-only country route and an international standard-service lead. Exact Midco player remains open. | Reused the home and visiting schedules and the two provider territory statements. |
| [SPAR Challenge netball](atlas-spar-challenge-netball-2027-bundle.json) | 2027-01-28 | Three women's Tests and three separate men's friendlies with confirmed South Africa clocks. A storefront date error is held. Local broadcasts remain to be announced. | 4m08s through validation, 56 searches. |
| [UIAA Champagny Worlds and Edmonton World Cup](atlas-uiaa-ice-climbing-worlds-edmonton-2027-bundle.json) | 2027-01-28 | Two native event IDs and 20 scheduled competition blocks. Edmonton clocks use Alberta Time at UTC−06:00. Three Edmonton UIAA programmes each open 45 minutes after their competition starts and carry 249 shared territories in player metadata. The men's stream starts after the host's combined block. Champagny's exact programmes and actual playback stay open. | Edmonton integration about 1m15s after discovery. |
| [European Go Grand Prix Finale, Vienna](atlas-egf-grand-prix-finale-vienna-2027-bundle.json) | 2027-01-28 to 2027-01-31 | The 2026 circuit finale has 16 named entrants and eight timed sessions. The organizer reserves 24 pool, eight conditional tiebreak and 12 bracket slots. OGS and IZIS live boards and Twitch commentary are distinct. Pairings and local video availability remain open. | Five minutes, six batched search calls and 19 public HTTP requests. |
| [FIE Doha senior épée Grand Prix](atlas-fie-doha-senior-epee-2027-bundle.json) | 2027-01-29 | Two native senior individual IDs at Aspire Academy. The men and women have different opening days. FencingTV is an edition route. Exact time, programme and market access await confirmation. | Federation records and host cross-check. |
| [ISU Speed Skating World Cup, Kearns](atlas-isu-world-cup-speed-skating-kearns-2027-bundle.json) | 2027-01-29 | Fourteen Division A clocks, routes for seven markets and two exact Dutch live programme pages. Dutch Sunday programme page and competition Division B start remain open. | Initial 4m56s, 36 search phrases. |
| [Winter X Games Aspen](atlas-x-games-aspen-2027-bundle.json) | 2027-01-29 | Fourteen distinct ski and snowboard finals with an official local clock. Two timing issues are held. The organizer names US platforms and international streams for the season. | Organizer schedule and current watch page. |
| [Estação Open Footvolley, Praia Grande](atlas-dossier-footvolley.md#praia-grande-tournament) | 2027-01-29 to 2027-01-31 | Organizer edition UUID and three dated programme days. Brazil Canal GOAT live announcement. Exact clocks, individual player links and the local qualifying count remain open. | 4m40s, 27 searches plus direct rules and schedule checks. |
| [French Torball dates](atlas-dossier-torball.md#2027-french-dates) | 2027-01-30 to 2027-04-24 | Three separate ANICES dates in Nice and Reims. Two organizer windows and exact fixture, venue and viewing holds. | Three club event pages and a scoped rules and viewing audit. |
| [Iceland Glíma spring competitions](atlas-dossier-glima.md#2027-federation-calendar) | 2027-01-30 to 2027-04-17 | Four dated competitions and three location records. The Reykjavík hall hosts the March and April meets. Start clocks and viewing remain open. | Federation calendar and municipal venue corroboration. |
| [Rolex 24 at Daytona](atlas-rolex-24-daytona-2027-bundle.json) | 2027-01-30 | IMSA publishes the January 30 race start and timed support windows. NBC and Peacock have US race schedules, while Ziggo lists exact Dutch coverage. Other country routes remain open. | 4m39s through receipt. |
| [Spanish women’s futsal Supercopa, Poio](atlas-spain-womens-futsal-supercopa-poio-2027-bundle.json) | 2027-01-30 | Four entrants, one venue and three exact schedule slots. Draw and media rights still open for the cup. | 3 schedule checks |
| [Japan SV.LEAGUE All Star Games in Hokkaido](atlas-japan-svleague-all-star-hokkaido-2027-bundle.json) | 2027-01-30 | Two provisional playing starts and four Japan TV windows. J SPORTS confirms live streaming, with exact cards open. Overseas rights remain open. | Joined league, venue and broadcaster schedules. |
| [Broomball in Iowa and Canadian Nationals](atlas-broomball-2027-tournaments-bundle.json) | 2027-01-30 to 2027-04-17 | Three events, two organizer-linked venue points and two current host links to the Canadian federation’s YouTube. Okoboji’s 08:00 block begins on January 30. Exact matches and viewing remain open. | Joined the chamber programme, both national event sites, two provincial associations and named facilities. |
| [ISMF World Cup ski mountaineering, Boí Taüll](atlas-ismf-boi-taull-2027-bundle.json) | 2027-01-30 to 2027-01-31 | Two MSO IDs and two organizer competition blocks, including the revised 08:30 mixed relay. The 2026 clock and TV3/3Cat programmes remain historical. Current video and venue pin await verification. | Matched two timing entries to the dated organizer agenda and venue name. |
| [Yokote Snow Baseball W Cup](atlas-yokote-snow-baseball-2027-bundle.json) | 2027-01-31 | Yokote confirms the third edition at the temporary grounds beside the nearby mapped gym. Outdoor diamond pin, exact clock, spectator access and viewing remain open. The 2026 result and video are archived separately. | Follow-up 2m50s across 39 searches and eight direct requests. |
| [Okinawa Ryukyu Kobudo Championship](atlas-okinawa-ryukyu-kobudo-2027-bundle.json) | 2027-01-31 | The current organizers agree on the date and venue. Doors and opening ceremony have separate published times. Exact competition clocks and remote viewing remain open. | 45s to write and validate after research. |
| [BWF India Open](atlas-india-open-2027-bundle.json) | 2027-02-02 | Official prospectus confirms the revised February 2–7 window and six planned session starts. Malaysian Astro names the event, with Indian TV agreement and international production tracked separately. | 5m13s through validation. |
| [World Para Powerlifting 2027 calendar](atlas-world-para-powerlifting-2027-bundle.json) | 2027-02-02 | Nine edition leads. Nanaimo para scope separated, Astana old dates reconciled, and one Tbilisi record keeps official date conflict open. | 9 edition checks |
| [PacificAus Sports Netball Series, Brisbane](atlas-pacificaus-netball-series-2027-bundle.json) | 2027-02-06 | Updated seven-team schedule with 22 matches. Tonga withdrawal and earlier launch dates reconciled. Old watch guidance held. | 100 seconds · 27 searches |
| [England–South Africa netball tests](atlas-england-south-africa-netball-feb2027-bundle.json) | 2027-02-06 | Three published GB event clocks, centre passes still to confirm. Sky GB edition-wide live coverage. South Africa and other market offerings held. | 225 seconds · 51 searches |
| [Surfers Paradise Iron Series finals](atlas-iron-series-surfers-paradise-2027-bundle.json) | 2027-02-06 | Two organizer dates and 12 category-level native timing references. Australian Channel 10 confirmed live at season scope. Final start and airtime remain open. | Two-event pass, 187 seconds |
| [Polish men’s Liga Centralna handball makeups](atlas-poland-liga-centralna-handball-makeups-2027-bundle.json) | 2027-02-06 to 2027-03-13 | Four federation fixture IDs, two exact starts and two date-only entries. Free official YouTube coverage is confirmed at season scope. Exact programme cards and overseas playback remain open. | Two official round previews and four federation fixture cards. |
| [ILLF Luta Livre Series, February–May](atlas-illf-luta-livre-series-2027-bundle.json) | 2027-02-07 | Four dated venue records in France, Portugal, Monaco and Morocco. Two postponed cities retain no dates. Registration and weigh-in times stay separate. Exact country broadcasts remain open. | Organizer calendar and details |
| [IOF World Ski Orienteering Championships, Lillehammer](atlas-world-ski-orienteering-lillehammer-2027-bundle.json) | 2027-02-09 to 2027-02-14 | One federation edition ID and four paired senior starts at Birkebeineren. World Cup result joins share the races. Junior and youth clocks, event video and exact GPS links remain open. | IOF competition page, current ranking schedule, host and stadium corroboration. |
| [Serie de las Américas, Caracas](atlas-serie-de-las-americas-2027-bundle.json) | 2027-02-09 to 2027-02-15 | Two pools, ten entry slots and two venue pins. Cuba’s reported club is named. The actual final date remains open due to alternate organiser and league reports. Four historical viewing routes stay separate from 2027 rights. | 3m08s, 58 search phrases and 45 direct opens, finds or clicks. |
| [UEC Track Elite European Championships, Berlin](atlas-uec-track-elite-berlin-2027-bundle.json) | 2027-02-10 to 2027-02-14 | UEC 295 and UCI 80865. Ten provisional sessions, women’s pursuit phases and the Velodrom footprint. Six initial markets and Slovakia have cycle-level rights leads. Exact programmes remain open. | Current UEC guide, two host day schedules, EBU catalogue and venue footprint. |
| [Salla Speed Skiing World Cup and Junior Worlds](atlas-dossier-speed-skiing.md#fis-speed-skiing-at-salla) | 2027-02-11 to 2027-02-13 | FIS edition 64576 and six distinct elite and junior codices. Organizer gives six run or round clock slots. Local and international video remain open. | Shared 3m35s speed skiing pass. |
| [FIS Snowboard Cross World Cup, Jahorina](atlas-fis-jahorina-snowboard-cross-2027-bundle.json) | 2027-02-13 to 2027-02-14 | Four native race IDs and two shared finals clocks. Qualification conflicts and exact country viewing remain open. | Common snowboard-cross profile follow-up. |
| [Nigeria Premier Football League resumption](atlas-npfl-2026-27-break-watch-bundle.json) | 2027-02-14 | League confirms return date and supersedes January listings. Ten completed Matchday 19 fixtures and native IDs are retained, with two dated Nigerian AfroSoccer assignments and one MBI YouTube assignment. February fixtures and country offers remain open. | Parsed the official fixture index and checked ten event pages and three league notices. |
| [FIS Telemark World Championships, Ål](atlas-telemark-aal-world-championships-2027-bundle.json) | 2027-02-17 | Four competition days and nine race records. Two discipline days conflict across FIS releases. Worldwide FIS TV and an additional channel in Canada and the United States are announced. Exact programme clocks and playback are open. | Dossier and audience pass about 4m across 19 search phrases, before edition validation. |
| [National Ringette League All-Star Showcase, Hamilton](atlas-nrl-all-star-showcase-hamilton-2027-bundle.json) | 2027-02-19 | Organizer confirms February 19–21 and three games. AWSN lists February 20–21 live programming. Individual game starts, country-specific streaming assets and local admission remain open. | Shared Ringette release and audience pass. |
| [World Para Swimming Gold Coast](atlas-para-swimming-gold-coast-2027-bundle.json) | 2027-02-19 | Six published heat and final session starts and one day-and-session race lead. 2027 viewing and race-specific clocks remain open. The Australian 9Now prior-edition replay is historical. | 3m14s and 30 searches for the profile review before edition validation. |
| [ITTF World Para Future, Veldhoven](atlas-dossier-para-table-tennis.md#veldhoven-2027) | 2027-02-21 to 2027-02-23 | ITTF event 4662 has an official venue and free admission. Individual tables, clocks and country viewing remain open. | Profile follow-up 5m14s, 37 searches. |
| [Tignes Para Alpine World Championships](atlas-dossier-para-alpine-skiing.md#tignes-2027-world-championships) | 2027-03-07 to 2027-03-19 | FIS event 63075 and the host's provisional race dates. Downhill March 11, super-G March 12 and alpine combined March 14. Free-ski and reserve dates remain distinct from race days. Exact race starts and viewing remain open. | Federation event, equipment schedule and host programme. |
| [Oss Goalball European C Championship](atlas-dossier-goalball.md) | 2027-03-10 to 2027-03-14 | Organizer competition days within the sanction interval. TeamNL dates omit the opening day and its 10:00 is unassigned. Ticket timing, exact fixture clocks, Oss rule edition and viewing remain open. EGCA club and GB/FR domestic rules are independently confirmed. | Latest 3m50s, 43 searches. |
| [Uludağ International Snow Volleyball Cup](atlas-dossier-snow-volleyball.md#later-competition-and-upcoming-dates) | 2027-03-18 to 2027-03-21 | TVF confirms this edition’s date window and roster size. Exact matches, broadcaster destinations and the relationship to the 2026 World Tour stay open. | Shared two-dossier release pass, about 5m and 50 search phrases. |
| [Japan junior spring rubber-ball baseball](atlas-japan-rubber-ball-baseball-spring-2027-bundle.json) | 2027-03-19 | Federation edition page, eight named fields and three administrative clocks. Exact fixtures and Japan viewing held. | 8 venue references |
| [IFLLE Copa Pan Americana, Rio](atlas-iflle-pan-americana-2027-bundle.json) | 2027-03-21 | Organizer event 13 at Club Municipal. March 20 draw expected. A displayed midnight is held while the programme is pending. Brazil viewing remains open. | Organizer calendar and details |
| [World Triathlon Para season](atlas-world-triathlon-para-season-2027-bundle.json) | 2027-03-27 | Eighteen dated editions in 13 countries. The federation’s TriathlonLIVE policy applies to Para Series races. Class starts, venue geometry and country-specific programme cards remain open. | One dated federation calendar and two exact event-page checks. |
| [French FFKDA Krav Maga Championship](atlas-dossier-krav-maga.md#refresh-and-reuse) | 2027-05-15 to 2027-05-16 | FFKDA confirms the Suresnes venue and dates. The exact 2026 historical replay does not establish 2027 rights, hours or viewing. | Six-entry 1m40s scope pass, plus 1m50s dossier check. |
| [World Crokinole Championship](atlas-world-crokinole-2027-bundle.json) | 2027-06-05 | Two organizer-confirmed programme starts in Tavistock. Match clocks, tables and live coverage remain open. | Shared four-profile guide pass. |
| [Wheelchair basketball competition calendar](atlas-wheelchair-basketball-2027-competition-calendar-bundle.json) | 2027-06-11 to 2027-09-19 | Four federation editions in Brazil, Germany, Switzerland and Britain. Nigeria’s five domestic leads and proposed two African senior qualifiers have their own evidence states. Two 2026 African finals share one historical watch listing. | Reused official IWBF and IPC records and the exact native historical playlist. |
| [IHF beach handball and EHF 2027](atlas-ihf-beach-handball-2026-2027-bundle.json) | 2027-07-06 to 2027-07-11 | Provisional EHF senior window with 16 confirmed teams per draw. Historical evidence covers 160 IHF fixture IDs across Zagreb and Muscat, with nine walkovers, six exact replay cards and a 40-market rights chart. | Sixteen federation match-day pages, four medal match sheets and broadcaster catalogues. |
| [World Marathon Paddle Championships, Silkeborg](atlas-marathon-paddle-silkeborg-2027-bundle.json) | 2027-08-29 | Masters, para and elite programmes have separate dates. The city permit identifies the middle basin. Final starts, exact pins, admission and viewing remain open. | Reused organizer bulletin and local permit across the edition. |
| [UCI Indoor Cycling World Championships, Rochexpo](atlas-uci-indoor-cycling-worlds-2027-bundle.json) | 2027-09-03 to 2027-09-05 | One edition shared by artistic cycling and cycle-ball, three provisional category days and one venue access point. A corrected 2026 edition supplies five ACT4 routine slots, two cycle-ball final clocks and two exact historical SWR listings. 2027 clocks and rights remain open. | Joined the federation calendars and technical schedules, host venue and native broadcaster catalogue. |
| [Paddle Europe Canoe Polo Championships, Thury-Harcourt](atlas-paddle-europe-canoe-polo-thury-harcourt-2027-bundle.json) | 2027-09-22 | Host confirms September 22–26 and the municipal record identifies the Traspy site. The federation’s broader calendar opens September 20. Four classes, individual fixtures and market programmes have separate precision. | Organizer, municipal record and federation stage checked alongside retrospective viewing research. |
| [Colombian National Games, Córdoba–Sucre](atlas-colombia-juegos-nacionales-2027-bundle.json) | 2027-11 | The organizer lists 53 sport and discipline pages and 11 host cities. Tejo is assigned to Montería. Exact competition days, facilities and viewing are open. | One grouped public sport directory and 11 checked city listings. |
| [AFC Asian Cup](atlas-afc-asian-cup-2027-bundle.json) | 2027-12-23 | AFC-ratified move to December 2027. Twelve published opening fixtures are historical, three Saudi federation clocks remain provisional, and the new final fixture grid is open. No obsolete production rows were found. | 4m51s |

The edition bundles retain previously collected market evidence and coverage gaps. The December 28 pass verified programme listings and rights announcements. Local playback remains open.

## Research method pilot

The [Whitehorse IFBA Broomball Worlds archive](atlas-ifba-whitehorse-2026-results-bundle.json)
uses two organizer schedule views to reconcile 111 native IDs, scores and fixture
numbers. The bulk join yields 88 exact starts. Twenty-three targeted game-sheet
reads recover the remaining 23 starts at the host's posted crawl delay. Both
title games have distinct five-minute pre-roll observations from Broomball
Australia. The federation links one provider event page, with current game
playback and country access unverified.

Two researchers independently examined the same 2027 squash Tournament of Champions. Each had up to five minutes to find the official dates and venue, four supported schedule or broadcast claims, and country evidence for the US, Canada, Great Britain, Egypt and Australia. The pilot uses [Karpathy’s fixed-budget experiment pattern](https://github.com/karpathy/autoresearch) and [pstack’s measurement checklist](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-explain-the-number/SKILL.md).

| Starting method | Measured elapsed | Search phrases | Accepted claims beyond baseline | Exact target-market rights |
| --- | --- | --- | --- | --- |
| Broad search, then the tournament schedule | 36 seconds | 15 | 4 | 0 of 5 |
| Publisher links, then local broadcasters | 305 seconds including the receipt | 34 | 4 | 0 of 5 |

Both arms confirmed the dates and venue. The second arm recovered the original PSA article and found three markets outside the benchmark through the provider’s live schedule. Those markets are recorded in the edition bundle. The evidence comes from one event with different researchers and search depths. It cannot establish a general speed or token-saving advantage.

Swiss Unihockey gave us a second matched comparison, with a four-minute ceiling for each researcher. Both found the same four earliest fixture clocks and the Swiss season viewing route. Neither verified a match stream or German or Canadian access.

| Starting method | Elapsed | Search phrases | Direct checks | Native match IDs |
| --- | --- | --- | --- | --- |
| Official index first | 174 seconds | 9 | 42 | 4 of 4 |
| Broad search first | 170 seconds | 24 | 27 | 1 of 4 |

The broad pass also found stable directory IDs for all four fixtures. Direct-check counts include page and metadata requests and are separate from search phrases. This round supports trying official indexes when fixtures have identifier coverage. Two events cannot establish a general speed or token advantage.

### December 29 broadcaster catalogue reuse

One Czech broadcaster catalogue pass covered 12 distinct guide dates from December 29 to January 10. Its 55 scheduled live, recorded and online airings point to 32 distinct programme IDs across Tour de Ski, Four Hills and World Juniors. The work took about seven minutes from the first extraction through recording the fixture and programme joins, including concurrent operations checks. That count measures researched airings rather than page requests or worldwide reach.

The pass reused the FIS race and Hockey Canada game identifiers already in the edition receipts. It kept the next-day Prague clocks for schedules after midnight, tied same-ID repeats to their existing programme, and preserved separate IDs for full and partial broadcasts or the gold-final replay. The Czech market is supplemental to the 40-market panel. Norway’s six separate Tour de Ski windows came from a local guide and were tracked at that evidence level.

## Profile review from the upcoming editions

Five additional release reviews cover badminton, nine-ball, road bicycle racing, foil and épée. Existing table tennis and floorball reviews now include the January evidence. The current count is 75 release reviews with open gaps. The two focused review batches recorded 3m11s through extraction with 53 search queries and 5m56s with 19 explicit queries. Profile credit is awarded once per candidate. The related edition work remains in the earlier table.

Figure skating and sled dog racing then added two release reviews. Existing bowls, long-track speed skating and short track reviews incorporate their January edition updates. The 77 reviews still have open evidence gaps. Three [guide comparisons](atlas-affinity-shortlist.md) and three [Swiss and Finnish audience cohorts](atlas-popularity.md#swiss-and-finnish-audience-baselines) support discovery research.

The next profile pass checked freestyle snowboarding, volleyball and outdoor field hockey. The tracker now has 78 release reviews with open evidence gaps. Each sport receives one profile credit, with edition batches tracked above.

## Reconciliation from new primary evidence

Dated historical sources resolved ice baseball, the Greenwich Pensioners cricket fixtures, short-ski Skiboarding, the Essen Dice Stacking championship and school Kick-it cricket as scoped competition records. These link to the relevant sport or historical context without adding duplicate sport profiles. Two distinct Norwegian winter disciplines, ski field shooting and pistol skiing, gained named organizers, governing evidence and completed national editions. Both have drafted profiles with publication gaps. The same pass kept Kite ice skating open because the scored federation Kite and Wing equipment classes differ. [Individual records](data/atlas-wiki-nested-scope-review.json) [Remaining holds](data/atlas-wiki-followup-holds.json)

The next increment resolved historical mounted ostrich racing and the fictional Brockian Ultra-Cricket reference as context. It admitted yak racing as a draft sport, reusing the archived identity and adding formal completed Qinghai and Mongolian evidence. The work queue has 178 identity holds and 966 unique drafts. Ringette and Telemark bring the release-review count to 81, all with open evidence. New sources deepen the held records for Georgian swimming, Underwater ice hockey, Ice football, Squash-volleyball and Baseball racing. No aliases were inferred from those labels alone.

A further identity pass admitted French-regulated Naban and sourced Rocball competition into research. The first retains uncertainty in the 2023 edition date and the second keeps Saipan and Haryana rules scoped separately. Evidence for recreational kayak diving and marketed yak skiing strengthens the classification notes without resolving a competitive identity. The [editorial shortlist](atlas-affinity-shortlist.md) now has 16 sourced pairs, including ice hockey with ringette and basketball with netball.

## December 28 throughput checkpoint

The Work queue grew from 17 recorded edition batches at 07:59 UTC to 78 at 09:36 UTC. The 61-batch delta over 97 elapsed minutes includes parallel research, lead verification and publication to the draft tracker. This is a team throughput observation. Edition scope and evidence depth vary. A matched source-discovery trial and guideline changes are measured separately above. No token-use measurement or production coverage rate is inferred.

At 12:05 UTC the same queue reached 169 date-ordered edition batches, up 152 in 246 elapsed minutes. That is about 37 batches per hour across concurrent research and integration. Existing editions gained additional viewing evidence without adding edition rows. The fixed Wikipedia inventory has 984 staged profiles and 138 unresolved scope holds at this checkpoint. Publication reviews are counted separately. [Current work queue](atlas-dashboard.html#work)

## Editorial uses from the December 28 research

- **A beginner guide to skating team sports.** Start with the rink and goalkeeper familiar to an ice-hockey fan, then explain the ring and mandatory blue-line pass. Connect the guide to the January NRL schedule and a separately labelled local watch party. [Rules and edition](atlas-dossier-ringette.md)
- **Discover a winter sport on January 9.** Use the sourced Bormio ski-mountaineering sessions as a calendar entry and show the official timing page when video is unconfirmed. Pair it with the same-day Val di Fassa downhill for context on two distinct events in Italy. [Bormio](atlas-ismf-bormio-2027-bundle.json) [Val di Fassa](atlas-alpine-skiing-val-di-fassa-2027-bundle.json)
- **Why kickoff and coverage start differ.** Use the confirmed Capivariano vs Palmeiras television lead-in and the WNBL clock discrepancy. Keep examples local and label the clock role. [Paulistao](atlas-paulistao-2027-bundle.json) [WNBL](atlas-wnbl-january-2027-bundle.json)
- **Two ways into the same day in sport.** Keep measured audience and a discovery pick independently scoped. A discovery candidate can be selected for its clear guide and reliable event evidence even when its measured audience is unknown. Never claim a least-watched ranking without a comparable dataset. [Audience methodology](atlas-popularity.md) [Social replay](atlas-audience-sidecar.md#daily-snapshot-audit)

### December 28 identity follow-up

Published Zone rules and two dated 2024 events support one scoped laser tag profile. The Paris roller committee's 2010 event and a 2019 Ivry result support one Roller basketball profile for both frozen occurrences. The second occurrence links to the same profile and retains its first-review history. Angleball stays open because independent evidence describes a classroom variant. Four dossiers received twelve-facet reviews using the newly verified edition records and explicit current gaps. The Japan Sports Agency comparison reuses the existing Q29 study identity, expands its TV or internet results and records the in-person column as a separate measure. [Laser tag](atlas-dossier-laser-tag.md) · [Roller basketball](atlas-dossier-roller-basketball.md) · [Audience ledger](atlas-popularity.md)

### December 28 second identity and calendar pass

Local tournament sources supported Foot Table, Pichenotte, Tetherball, Bumper pool, Ristynės, Yak polo and Miniten research profiles. Dated regional competitions established bounded context for wood splitting, Foot hockey, Thèque, Cowboy polo and the unofficial Pyramorphix round. The format and alias evidence is stored as context or an existing profile link. None supplies a second canonical sport or a current programme by name alone. The 62-edition UCI calendar comparison used two structured season pages and exact detail results to remove duplicates and correct individual source links. [Identity evidence](data/atlas-wiki-accepted-research-identities.json) · [Bounded formats and context](data/atlas-wiki-nested-scope-review.json) · [Road cycling comparison](atlas-uci-road-worldtour-2027-bundle.json)

The next checkpoint has 138 date-ordered edition batches and 143 open scope holds. New country evidence includes Taiwan’s two T.League broadcasters, four South Korean WKBL programmes, seven Türkiye volleyball fixtures and five Dutch Korfball platform references with territorial rights still open. Three more profile reviews cover Loofball, Force Back and Japanese rubber-ball baseball. Each has explicit gaps in the same release checklist. [Work queue](atlas-dashboard.html#work)

The following edition increment has 150 recorded batches. A federation-first Spain futsal pass reused one 32-match RFEF schedule plus its round-one calendar. It also found eight women’s round-14 fixtures with broadcaster labels and three separate cup session clocks. One official listing corrected the RIZIN main-card state before its December 31 event. [Men’s league](atlas-spain-prime-futsal-clausura-january-2027-bundle.json) · [Women’s league](atlas-spain-womens-primera-fs-iberdrola-round14-2027-bundle.json) · [Poio cup](atlas-spain-womens-futsal-supercopa-poio-2027-bundle.json) · [RIZIN](atlas-super-rizin6-nagoya-2026-bundle.json)

A duplicate check read the 171 local edition links at the preceding checkpoint. All referenced files were present. No repeated key appeared among 28 explicitly keyed editions or 118 fixture IDs in the recognized namespaces. The other records still require a source-key check before import. The next scope pass recorded historical American Whist and tabletop Risk competitions, a fixed-apparatus trapeze event and a Special Olympics Athletics softball throw final. These four remain contextual records with no canonical sport ID. [Scoped records](data/atlas-wiki-nested-scope-review.json)

Butler University’s campus league supports one scoped Paper football draft. The same pass placed Blow football and High striker in recreational context and Black pool in historical billiards context. The four decisions used 18 searches in 2m01s of worker time. [Campus profile](atlas-dossier-paper-football.md) · [Context evidence](data/atlas-wiki-nested-scope-review.json)

Three new release reviews cover futsal, paper football and crokinole. Sepak takraw’s existing review now includes the Dhaka host and disputed date windows. The review wave used 22 searches in 3m48s of worker time. It added one crokinole edition and checked four historical or contextual visual references for Design. [Profile evidence](data/atlas-wiki-accepted-research-identities.json) · [Crokinole programme](atlas-world-crokinole-2027-bundle.json)

Four further holds resolve to documented contexts. Hot box attaches to Ultimate as a no-end-zone teaching and pickup variant. Totem tennis, ring toss and Touch the Truck remain separately sourced school recreation, family recreation and game-show records. This review used 26 searches in 1m26s and introduced no new canonical sport. [Context evidence](data/atlas-wiki-nested-scope-review.json)

Four EuroHockey match grids supplied 61 unique upcoming IDs and clocks. A shared federation streaming policy covers the four editions and requires a paid event pass. Local rights and exact programme clocks stayed open. The structured fetch and extraction took 1231 ms across four concurrent pages, excluding discovery and independent cross-checks. [Alanya example](atlas-eurohockey-u21-alanya-2027-bundle.json)

### December 29 scope and event pass

The tabletop baseball dossier records separate STPC, WSBG and APBA rules and editions. The St. Louis Fuzzball dossier has six historical title years confirmed by a winning club, plus independent local reporting. Teleboard is recorded as equipment context. GolfCross keeps a separate hold on scored events after publisher galleries revealed dated promotional appearances. [Tabletop baseball](atlas-dossier-tabletop-baseball.md) · [St. Louis Fuzzball](atlas-dossier-fuzzball-st-louis.md) · [Context records](data/atlas-wiki-nested-scope-review.json)

Four existing scope holds were resolved in about 3m30s across 71 search phrases. Three support scoped drafts for 360ball, Vermont Jack jumping and competitive gloving. Tennis polo is recorded as experimental Toccer context. The Hanoi gloving event supplies one new upcoming batch. [360ball](atlas-dossier-360ball.md) · [Jack jumping](atlas-dossier-jack-jumping.md) · [Gloving](atlas-dossier-gloving.md)

Freestyle snowboarding has two organizer attendance measures for specific LAAX halfpipe night finals. Luge has dated Sigulda viewing evidence and four historical Italian Olympic programme audience measures. These two profiles have evidence for all twelve requirements at their reviewed scope. Both remain research records pending production approval. The same pass updates the Chess media trace and the Winterthur and Cairo épée venue evidence. [Freestyle snowboarding](atlas-dossier-freestyle-snowboarding.md) · [Luge](atlas-dossier-luge.md) · [Release review method](atlas-wiki-scope.md#dossier-release-reviews)

The near-term access batch matched twenty Tour de Ski race codices, eighteen Rai programme IDs, five Swedish Viaplay cards and five US listings. One FIS individual start is held against a conflicting host clock. HIL's ZEE5 catalogue is recorded at edition scope. Search and implementation took about 6m05s across 60 search phrases plus native programme retrieval. [Tour de Ski](atlas-tour-de-ski-2027-bundle.json) · [Hockey India League](atlas-hockey-india-league-january-2027-bundle.json)

The next release pass covers all twelve research requirements for Nordic combined, long-track speed skating and Box lacrosse at their reviewed scopes. It closes canoe marathon's adopted rules and Ringette's participation evidence. Their exact video gaps remain in the queue. Separate audience records cover Dutch Olympic programmes, German Nordic combined coverage, FIS social reach, Canadian ringette registration, Box Worlds attendances and streaming minutes. [Research release queue](atlas-dashboard.html#work) · [Audience evidence](data/atlas-popularity.json)

Later programme checks close scoped reviews for Pickleball, Volleyball and Road bicycle racing. Pickleball records a finals session and US services. Volleyball pairs the exact January 3 fixture with its ESPN+ programme. Road bicycle racing keeps separate organiser and SBS programme clocks for the Oceania championships and carries the unresolved starts forward. Field hockey's HIL calendar is verified at match-slot precision. Its current ZEE5 match destinations remain open. [Pickleball](atlas-ppa-carvana-pickleball-masters-2027-bundle.json) · [Volleyball](atlas-us-womens-pro-volleyball-january-2027-bundle.json) · [Road cycling](atlas-oceania-road-championships-adelaide-2027-bundle.json)

Canoe polo and Telemark add two scoped release reviews and two distinct 2027 edition receipts. One public World Games report provides 102 comparable platform observations across 34 disciplines and three separately measured quantities. The 2025 Norwegian World Cup audience and the 2027 Telemark rights announcement describe separate editions. [Audience scope](atlas-popularity.md#chengdu-world-games-platform-sample) · [Canoe polo](atlas-dossier-canoe-polo.md) · [Telemark skiing](atlas-dossier-telemark-skiing.md)

Two scoped identity batches took 3m21s and 3m19s across 118 searches. They admitted one Nashball draft and recorded Canadian 144-square draughts, Pacu Itiak and Atlanta unicycle polo as context. Sholo Guti, GolfCross, Angleball and Samoa Rules retain exact competition evidence gaps. Floorball completed its scoped calendar and viewing facets through exact Swedish and Swiss provider pages. One new editorial comparison traces the different scoring consequences of a Telemark landing in Nordic combined and Telemark Classic. [Nashball](atlas-dossier-nashball.md) · [Floorball](atlas-dossier-floorball.md) · [Sport comparisons](data/atlas-editorial-affinity.json)

Paratriathlon and Japanese rubber-ball baseball now have scoped historical viewing and popularity evidence. A separate para season batch preserves 18 event windows. The outdoor equipment batch added Powerbocking as a draft and kept snow tubing as festival competition context. Grass surfing and kite ice skating still need exact discipline evidence. [Paratriathlon](atlas-dossier-paratriathlon.md) · [Rubber-ball baseball](atlas-dossier-rubber-ball-baseball-japan.md) · [Powerbocking](atlas-dossier-powerbocking.md)

The cue-game pass placed Killer, Chicago and Golf pool under sourced pool or snooker contexts. American snooker retains a standalone hold. The pass used 54 searches in 2m28s. Figure skating completed its scoped release review after 19 searches found exact Japanese linear and on-demand listings. Fistball closes two evidence gaps with exact World Games replay and measured audience. The Chengdu rules supplement remains open. [Scope evidence](data/atlas-wiki-nested-scope-review.json) · [Figure skating](atlas-dossier-figure-skating.md) · [Fistball](atlas-dossier-fistball.md)

Four net and wall scope checks documented Cobar Squalleyball as a draft, Turbo Tennis as two historical exhibitions, and Butts Up as folklore context. Table squash retains a scoped hold. The initial four-subject search took 1m47s across 50 searches. Writing and checking the Cobar dossier and both Turbo Tennis dates took another 2m40s. [Squalleyball](atlas-dossier-squalleyball.md) · [Turbo Tennis receipt](atlas-turbo-tennis-2007-bundle.json)

Bandy and épée complete their scoped research requirements. The 2026 Bandy final adds a Finnish programme and four separate audience and attendance measures. The Olympic historical épée sample separates the 22:15 CEST bout, the US multi-event programme, the exact highlight and the French combined-window ratings. The A-League ESPN+ pass matched six native US programme IDs in about 4m34s and 32 searches. [Bandy](atlas-dossier-bandy.md) · [Épée](atlas-dossier-epee.md) · [A-League](atlas-a-league-men-round11-2027-bundle.json)

The four-entry Baseball context pass used 29 searches and retained 11 sources in about 2m10s. Snow baseball, Fungo golf and Hotbox have sourced Baseball contexts. Bolita de cancha requires Colombian competition evidence. Yokote now has a dated organizer receipt and recheck trigger. [Scope records](data/atlas-wiki-nested-scope-review.json) · [Yokote](atlas-yokote-snow-baseball-2027-bundle.json)

The Mexican MITOFSKY review used 27 searches in 2m53s. Five survey groups preserve each question and denominator, including broad sport interest, club preference and interest in following leagues. [Audience evidence](atlas-popularity.md#mexico-football-fandom-and-league-interest)

Short-track speed skating completed its scoped profile with current Polish national starts, exact Dresden NOS cards and historical Dutch ratings from Beijing 2022 and Milano Cortina 2026. The audience values carry their own published scope. [Profile](atlas-dossier-short-track-speed-skating.md)

The January local viewing pass took 3m54s for five Peru match clocks and 3m16s for four bilingual Dominican programme cards. The Australian WNBL pass used 7m10s to verify 16 specific records, with nine Foxtel pages timing out only on repeat checks. Bowls completed the scoped profile in 3m26s across 15 searches. [Peru fixtures](atlas-peru-volley-phase2-jan2027-bundle.json) · [Dominican fixtures](atlas-lidom-round-robin-2027-bundle.json) · [WNBL](atlas-wnbl-january-2027-bundle.json) · [Bowls](atlas-dossier-bowls.md)

Two four-entry scope passes used about 2m40s and 3m01s, with 47 and 41 search phrases. Georgian Lazuri swimming, Surr, athletics hexathlon, the Padiddling trick and a recreational hiking context now have scoped evidence. Aqsaqtuk, the named Samoa hybrid and Quadrobics retain precise holds. [Scope evidence](data/atlas-wiki-nested-scope-review.json) · [Lazuri historical receipt](atlas-georgian-lazuri-swimming-heritage.json)

Wheelchair tennis, indoor handball and Biathlon now meet their scoped profile evidence requirements. The audience ledger adds one historical exact Australian Open final figure, separate Croatian viewer and share estimates, and a French two-race Oslo group. A sourced indoor-to-beach handball comparison follows the different rules for period scoring. [Wheelchair tennis](atlas-dossier-wheelchair-tennis.md) · [Indoor handball](atlas-dossier-indoor-handball.md) · [Biathlon](atlas-dossier-biathlon.md) · [Editorial connections](data/atlas-editorial-affinity.json)

Four Japanese heritage holds received dated organizer evidence in about 1m40s across 25 searches. The three Budokan exhibition names keep their separate heritage records. Okinawa has a distinct verified competition series and a dated January 31 receipt. [Scoped records](data/atlas-wiki-nested-scope-review.json) · [Okinawa edition](atlas-okinawa-ryukyu-kobudo-2027-bundle.json)

Sitting volleyball now has an initial release review following 3m41s and 37 searches. An independent check retrieved official audience and archive evidence with different scope. The Hangzhou final sheet gives 100 spectators. One archived video part carried 249 territory codes, while the other required sign-in at check time. [Sitting volleyball](atlas-dossier-sitting-volleyball.md)

The team and school format pass took about 2m25s across 45 searches. Angleball enters as a scoped draft. One Goal 4×4, Ring-goal and Crab soccer have separate competition, historical and school context records. Para swimming now has a scoped release review, exact historical Turkey edition evidence and scheduled Gold Coast sessions. [Angleball](atlas-dossier-angleball.md) · [Scope records](data/atlas-wiki-nested-scope-review.json) · [Para swimming](atlas-dossier-para-swimming.md) · [Gold Coast](atlas-para-swimming-gold-coast-2027-bundle.json)

The winter and diving scope check documented three distinct contexts. WISSA’s host calendar confirms an exact historical kite-skate class. Two dated results establish historical underwater ice hockey at Weissensee. Kayak-supported diving is documented as a recreational scuba context. Grass surfing retains its equipment and competition hold. Wheelchair basketball completed its scoped review with two Ottawa IWBF archive assets, a separate CBC archive asset and a primary 2027 club calendar. [WISSA](atlas-ice-wissa-skate-heritage.json) · [Scope evidence](data/atlas-wiki-nested-scope-review.json) · [Wheelchair basketball](atlas-dossier-wheelchair-basketball.md)

Four exact identity checks used 64 searches in about 2m21s. GolfCross’s informal scored form and physical Sholo Guti have bounded context records. The separate Cartagena competition is evidence for Bola de Trapo. The exact Bolita de cancha and Leeds table squash labels retain their holds. Boccia’s first release review adds four comparable Seoul Court 1 observations and preserves the calendar conflict. [Scope cases](data/atlas-wiki-nested-scope-review.json) · [Boccia](atlas-dossier-boccia.md)

The ice-football and Quadrobics pass closed two bounded contexts, using 83 search phrases in about three minutes across four subjects. The Samoa hybrid and exact Aqsaqtuk label remain held. Torball completes its scoped review with French calendar dates, Italy’s current rules and historical Cup programme evidence. Goalball adds the Oss schedule and three separate programme audience metrics. [Identity evidence](data/atlas-wiki-nested-scope-review.json) · [Torball](atlas-dossier-torball.md) · [Goalball](atlas-dossier-goalball.md) · [Related sports](data/atlas-editorial-affinity.json)

A four-entry wrestling scope pass took about 2m50s and 52 searches. Adimurai’s documented modern editions, Gotland’s regional leg-wrestling result, Buno’s Philippine heritage and historic Malla-yuddha terminology now have bounded context. Para table tennis completed a scoped review. Its exact Thailand final and historical Paris programme are separate from the Veldhoven future calendar. One French survey supports a self-reported following cohort with 21 printed sports. [Scope decisions](data/atlas-wiki-nested-scope-review.json) · [Para table tennis](atlas-dossier-para-table-tennis.md) · [Audience](atlas-popularity.md#post-games-following-in-france)

Seven historical, recreational or fictional scope records were reconciled in about 1m40s across 53 searches. Synchronized skating's scoped profile used 35 search phrases in 3m24s. Four exact Canadian CBC streams for Flachau were verified in 3m30s with 29 searches and 30 direct metadata reads. The television and competition clocks remain separate. [Scope decisions](data/atlas-wiki-nested-scope-review.json) · [Synchronized skating](atlas-dossier-synchronized-skating.md) · [Flachau](atlas-fis-flachau-women-2027-bundle.json)

A subsequent six-entry scope pass took 1m40s and 51 searches. French FFKDA Krav Maga reached a distinct sanctioned research draft, with two confirmed historical medal pairs, an official archived replay locator and a date-only current programme. Five related martial traditions received context records. Speed skiing adds two upcoming editions and holds current video. The three sourced sport comparisons support the Learn and Discover design work. [Identity decisions](data/atlas-wiki-nested-scope-review.json) · [FFKDA](atlas-dossier-krav-maga.md) · [Speed skiing](atlas-dossier-speed-skiing.md)

A 2m28s scope pass used 54 searches across six subjects. Biathlon Orienteering received a separate IBOF profile with three historical native event IDs, and three other subjects have bounded context records. The two remaining exact scopes keep their holds. The Sumo profile closes three evidence gaps while retaining a versioned professional rules gap. [Biathlon Orienteering](atlas-dossier-orienteering-shooting.md) · [Sumo](atlas-dossier-sumo.md)

A historical pass used 51 searches in 1m44s to scope six additional frozen labels. The Malaysia STL pass used 36 searches in about four minutes. It verified 20 completed Johor cards, eight round-specific identifiers, a completed final, Malaysia programme evidence and six named season viewing territories. The Selangor draw, venue, exact dates and coverage remain open. [Scope decisions](data/atlas-wiki-nested-scope-review.json) · [Sepak takraw](atlas-dossier-sepak-takraw.md#malaysia-stl-premier-2026)

Six Japanese historical and lineage entries received context decisions after 2m15s and 50 searches. Four are documented by museum or formal demonstration archives. The current Footvolley pass records the Brazilian organizer’s dates, the scoped rules and a replay from a separate completed competition. [Context decisions](data/atlas-wiki-nested-scope-review.json) · [Footvolley](atlas-dossier-footvolley.md)

Another six historical and institutional scope decisions took 1m53s and 58 searches. The pinned Wikipedia footnote resolved Squash-volleyball as a volleyball warm-up, and two independent venue or archival checks narrowed Three-ball and Backyard Wrestling. These provide context records. They still require direct rules or standings to support a separate competition claim. [Scope decisions](data/atlas-wiki-nested-scope-review.json)

### December 29 rules, records and viewing reconciliation

Pétanque’s two upcoming French editions and the NZ Indoor Bowls national programme reuse their existing wiki dossiers. The Pétanque organizer and producer supply January session clocks and a historical final card. NZ Indoor Bowls adds date ranges, a confirmed facility, and its publisher’s 2026 Masters final card. A reviewed nearest-jack comparison connects the two sports at the guide level. No duplicate profile or provider fixture was created. [Pétanque](atlas-dossier-petanque.md) · [NZ Indoor Bowls](atlas-dossier-new-zealand-indoor-bowls.md) · [Related-sport evidence](data/atlas-editorial-affinity.json)

Boccia’s Montréal organizer session cards and Japan’s corrected preliminary draw support the calendar facet. The older result system link has no 2027 fixture binding. The pass took 3m12s and 46 searches. A 3m04s, 69-search native-language and archive pass closed grass surfing as a bounded recreation context and recorded three other exact-name holds. [Boccia](atlas-dossier-boccia.md) · [Scope decisions](data/atlas-wiki-nested-scope-review.json) · [Remaining holds](data/atlas-wiki-followup-holds.json)

### December 29 bounded pass comparison

| Pass | Wall time | Research effort | Accepted evidence |
| --- | --- | --- | --- |
| South Africa Dakar guide | 3m33s | 9 search phrases, 19 direct requests | 14 highlights premieres and eight repeats from the same publisher. |
| Four-market Liga Portugal DAZN crosswalk | 4m09s | 23 search phrases, 89 metadata or page requests | Eight dated catalogue entries. Five exact pages resolved and three retain verified schedule links. |
| Canada Brisbane TSN grid | 3m20s | 14 search phrases, 46 metadata or page requests including the alternate India check | 13 dated court listings from one grid and one held clock conflict. |
| Indoor Tour federation and organizer crosswalk | 3m35s | 34 search phrases, 33 direct requests | Six official meeting IDs, organizer clocks and one German service announcement. |
| Four exact-name identity holds | 3m04s | 69 search phrases and additional direct checks | One sourced parent-context decision and three updated reopening conditions. |

The outputs use different evidence units. A repeat telecast, a season announcement, an exact programme and a completed profile each count in their own ledger. The fast guide passes reused one publisher schedule across multiple dates. Keep the first pass to one competition, source family and missing evidence type. Escalate to another source family only when the first cannot establish the required precision. Token counts were not measured for this group. Use search phrases, direct requests and verified outputs as the observed measures.

## December 30 broadcaster catalogue benchmark

| Pass | Elapsed | Search terms | Direct requests | Exact findings |
| --- | ---: | ---: | ---: | --- |
| Zonhoven base country pass | 2m 28s | 20 | 26 | Four first-party HBO Max assets across Germany and Denmark, and two Danish TV 2 Play schedule rows. |
| Zonhoven catalogue-ID reuse | 2m 16s | 22 | 44 | Six localized HBO Max programme cards across Britain, Italy and Poland, plus two Sky Ireland linear schedule rows with the Republic of Ireland channel assignment. |

The second pass reused continental asset IDs in Italy and Poland. Great Britain had separate TNT asset identifiers and Ireland required joining the Sky region, channel and dated programme receipts. Count country and carrier evidence separately from fixture IDs. Neither pass measured token cost, subscription entitlement or in-country playback. [Stored edition evidence](atlas-cyclocross-besancon-zonhoven-2026-27-bundle.json)

## December 30 regional sport and programme batch

Colombia's national games site yields 53 discipline links and 11 published host cities from the sports directory, the city index and its venue listings. November 2027 is the verified month. Record exact competition days when the organizer releases the programme. Tejo and Afghan Buzkashi each received a profile review. Montería is confirmed at city scope for Tejo, and the federation specifies the second qualifier window. The completed Buzkashi final has a verified news clip and an approximate time period. Full replay and rights remain open. [National games bundle](atlas-colombia-juegos-nacionales-2027-bundle.json) · [Tejo](atlas-dossier-tejo.md) · [Afghan Buzkashi](atlas-dossier-afghan-buzkashi.md)

The 154th Waipu Highland Games pass uses one organizer programme to describe six sessions at one public map point. Five have a schedule clock and the adult tug of war clock remains open because two organizer pages disagree. The council and ticket listing verify the New Zealand date, place and attendance route. The same record supports the tug of war and wife-carrying profiles. [Waipu edition evidence](atlas-waipu-highland-games-2026-bundle.json)

The edition identity check now recognizes 141 edition keys across 112 of 271 indexed research batches. The review brought 21 more edition keys under the duplicate check. Some batches contain multiple editions. The other 159 batches await edition keys or contain text-only evidence. The fixture identity audit checked 968 observations against 1,078 recognized keys and found no repeats within that coverage.

A reported-survey pass adds 45 estimates from three U.S. Ipsos cohorts and 36 separately scoped association football observations from YouGov’s pre-tournament chart. The U.S. October baseball and women’s basketball categories explicitly retain their different scopes. [Audience evidence](atlas-popularity.md#us-named-category-fandom-and-the-yougov-market-sample)

The snow volleyball and beach 4x4 release reviews add the exact 2026 Uludağ TV listing, one verified 2026 Newport court replay, and 2027 date evidence. FIPAV’s wrong-year link was corrected. The historical Roccaraso venue estimate and Newport archive counter describe different scopes. [Snow volleyball](atlas-dossier-snow-volleyball.md) · [Beach 4x4](atlas-dossier-beach-volleyball-4x4.md)

## Profile release review triage

January 2, 2027 checkpoint. The starting queue had 998 drafts, 159 reviewed, 67 fully verified, 92 reviewed with open requirements, and 839 awaiting a release review. Nine profiles had one remaining requirement and 17 had two. The useful shortcut was an existing stable identity and a newly published source that could answer the specific question.

| Batch | Outcomes | What saved time |
| --- | --- | --- |
| Targeted viewing and media | 10 existing reviews cleared. Nine-ball gained dated Taiwan viewing and retained the match-clock and source-reuse question. Sumo retained the Article 9 authority and adoption-date hold. | Agents checked one direct source per promising lead, then joined the programme to the existing edition or fixture. One four-sport viewing search finished in about six minutes. Historical rights stayed attached to their own editions. |
| Running, stadium athletics, board sports and cross-country | 12 first reviews cleared at their recorded source scopes. | Review a federation or programme once, then check each race, sex/class, venue, licence and result independently. The four-profile board/cross-country source check took about eight to nine minutes without integration time. |

At this checkpoint the registry reports 171 reviews, 89 fully verified, 82 reviewed with open requirements, and 827 waiting for a first review. The new `--release --shortlist` view excludes unreviewed and stale dossiers and focuses on existing reviews with one or two remaining requirements. Calibrate editorial readiness and market-by-market availability separately; no rows in this pass acquired production publication eligibility.

The Birmingham results book verified the men’s steeplechase and decathlon closing race starts and corrected the heptathlon medalists’ 800 m heat to 19:53 BST. The IPC final corrected the men’s Para snowboard SB-UL podium. The Davos snowboard schedule now separates the combined programme, the men’s finals phase and the bracket final. [Fast profile review](atlas-wiki-scope.md#fast-profile-review) · [Profile queue](atlas-dashboard.html#work)

### Shared-source review batches

The second checkpoint reached **198 reviews, 101 fully verified, 97 with open requirements, and 800 awaiting a first review** out of 998 drafts. The cumulative change is 39 first reviews and 34 more fully verified profiles. These are evidence reviews. Production publication remains a separate step.

| Shared source | First reviews | Evidence gained and cases held |
| --- | ---: | --- |
| World Skate Games | 7 | Exact World Skate and timing records across inline, roller, skateboard and scooter disciplines. Street skateboard’s start variants, slalom’s actual times and wider territory playback remain open. |
| Athletics and snow events | 8 | Related event sources covered throw, tower, fell and snowshoe racing and freestyle, roller and grass skiing and monoski. Several exact media and viewing requirements remain open. |
| Rugby, basketball and volleyball | 5 | Closely related viewing and rules checks cleared five profiles within their documented edition scopes. |
| Gymnastics and water sports | 7 | Three Nanjing finals share official timing and Portugal’s programme. Rowing’s federation record superseded a provisional time, and canoeing’s results corrected a report-date mix-up. A four-profile water source check took 5m 53s before integration. |

Sailing resolved an existing historical media and audience gap. Tonal and editorial changes to the subscription journey are handled in Silbo Design. [Review the work queue](atlas-dashboard.html#work) · [Review methodology](atlas-wiki-scope.md#fast-profile-review)

Camogie and Shinty brought the checkpoint to **200 first reviews completed**, with **102 fully verified, 98 with open requirements, and 798 awaiting review**. Camogie has measured 2026 Finals Day attendance and exact Irish highlights. Shinty has dated BBC ALBA UK coverage and still needs a measured audience for the selected final.

The billiards follow-up brought the queue to **203 first reviews, 102 fully verified, 101 open, and 795 awaiting review**. The Argentine federation provides the exact Five-pins world final replay and venue. The Dutch federation confirms the Artistic world final score. Three-cushion retains its provisional final clock separately from the official result.

### Single-gap follow-up and shared-source packs

Rechecked all 13 single-gap profiles first. Two cleared within their documented scope. The [Grass skiing replay](atlas-dossier-grass-skiing.md#single-gap-follow-up-january-2-2027) covered the deciding run in a Canada session. The [Street skateboarding calendar](atlas-dossier-street-skateboarding.md#single-gap-follow-up-january-2-2027) now records the governing 14:45 Paraguay slot separately from the broadcast activation and the alternative local programme. Eleven profiles retain their remaining question and a concrete source trigger in the existing review record.

Taipei needs a match draw, with the Masters entrant field depending on the Open’s January 10 result. Sumo still needs the dated rule adoption. Brillion and Ciaspolada each retain a viewing route to check, and World Skate’s 1,000 m final needs a confirmed dated cue because the classification and revised schedule conflict. The remaining audience questions require final-specific or clearly scoped source totals.

| Existing pack | First reviews | Result |
| --- | ---: | --- |
| WIKI-D167 hockey codes | 3 | Exact South Africa and EuroHockey/Canada assets sourced. Beach hockey gains a municipal local window and site with results held. |
| WIKI-D003 judged dance | 3 | Exact France Breaking and Spain Calvià routes audited. Shanghai Standard retains the exact floor clock gap. |
| WIKI-D311 BMX disciplines | 2 | Corrected Brisbane heat from 33.585 to 33.386, verified with Tissot and the organizer. Bound the Japanese Sakai final and delayed coverage. |

Checkpoint **211 reviewed, 110 fully verified at their recorded scopes, 101 with open requirements and 787 awaiting first review** out of 998 profiles with drafts. Thirteen follow-ups used the existing profile IDs, with the eight first reviews counted once. [Work queue](atlas-dashboard.html#work).

### Competition, replay and source reconciliation

The next packs added **20 first reviews** using the same profile IDs, with **231 reviewed, 119 fully verified, 112 reviewed with open requirements, and 767 awaiting their first review**.

- WIKI-D085 reviewed four cricket formats. A timezone-aware Australian scorecard, the exact St. Moritz archive, and a Samoan-language completed report improved three dossiers. The English regional final still needs its scorecard and venue.
- WIKI-D416 and WIKI-D417 reviewed five Para sport profiles. Glasgow’s original and rerun now have distinct native fixture IDs. Poznań’s timing sheet distinguishes its 10:28 plan from 10:27:50 CEST actual start. Aachen’s Longines sheet identifies the winning rider’s scheduled slot, and UCI playback was confirmed for the Huntsville morning session in Canada.
- WIKI-D120, WIKI-D104, WIKI-D112/D113 and WIKI-D004 reviewed eleven golf, cue, bowling and judged-performance profiles. The exact PBA stepladder chapter starts at 1:05:40 in its archive. The Boccette dataset keeps the earlier same-pair group match distinct from the Rai-covered final.

Current audience figures are asset, field or venue aggregates as labeled. Historic viewing tests and publisher listings specify their known scope. No Atlas entries were written to production.

### Aquatics, handball, judged dance and racing

The next shared-source packs added **17 first reviews**. The checkpoint is **248 reviewed, 131 fully verified at their recorded scopes, 117 with open requirements, and 750 awaiting first review** out of 998 profiles with drafts. Zero reviewed dossiers are stale.

| Existing packs | First reviews | Source reuse |
| --- | ---: | --- |
| WIKI-D202, WIKI-D162 and WIKI-D163 | 4 | Federation records, historic rights listings and exact wall and wheelchair finals. A mixed Czech programme retains its missing men’s replay cue. |
| WIKI-D220 | 3 | Dated event bulletins paired with exact session archives. Windsurfing stores the UK route separately from the class archive. |
| WIKI-D003 and WIKI-D303 | 5 | WDSF and WRRC stage records, WorldSBK timing and official FIM schedules. Fees, reconstructed clocks and actual market playback carry distinct scopes. |
| WIKI-D112 | 2 | Exact finals listings and primary score or standings evidence. Candlepin still needs the championship result and actual clock. |
| World Aquatics shared source pass | 3 | Exact timing, rights and archive records for Swimming, Synchronized swimming and WP4. Sweden and Austria’s session expiry is tracked separately from historic listings. |

Two subsequent single-gap profiles cleared independently of the original 13: Cheerleading has its exact national competition rules, and Five-pin bowling has the association’s separate Singles Finals stream. The 11 retained gaps from the original pass still have a source trigger, and tougher cases stay attached to their existing profile and evidence facet. No production write. [Work queue](atlas-dashboard.html#work).

### Climbing, multisport and regional championship source review

This pass added **19 first reviews**. The queue reached **267 reviewed, 137 fully verified at their recorded scopes, 130 reviewed with open requirements, and 731 awaiting first review** out of 998 drafted profiles. Zero stale reviewed dossiers.

| Existing packs | First reviews | Evidence now recorded |
| --- | ---: | --- |
| WIKI-D222/D224 | 3 | World Climbing guides, ORF’s historical Austrian broadcasts and three exact official archives. Keep published venue, TV, revised programme and actual start clocks separate. |
| WIKI-D328/D371 | 7 | UIPM and CISM programme and signed results, Pony Club’s verified Open phase timetable, and two exact ÖTILLÖ streams. Hold the Swimrun timing discrepancy until the native result is readable. |
| WIKI-D093 | 5 | Exact Oină and Palant finales, licensed representative Oină and Schlagball play, future Danish school schedule. Lapta’s unrelated Cyprus photograph was rejected, and the federation’s actual championship gallery is held for permission. |
| WIKI-D207 | 4 | Official Kin-Ball men’s final programme and exact replay, separate June qualifying and July finals data for Longue Paume, exact Juego Internacional scores, and the official Polish Speed-ball venue and format. |

Use original candidate IDs and follow-up triggers. Nadan panthu kali stays in the same pack awaiting an original 2015 source. A later unrelated event does not supply its result. No production writes. [Work queue](atlas-dashboard.html#work).

### Verified Para sport and combat competition records

The next **11 first reviews** bring the tracker to **278 reviewed, 144 fully verified at their recorded scopes, 134 with open requirements, and 720 awaiting first review**. Zero reviewed dossiers are stale.

| Existing packs | First reviews | Evidence now recorded |
| --- | ---: | --- |
| WIKI-D418 | 3 | Official Para biathlon result corrects the local clock to 10:00 CET. Bahrain exact replay played anonymously in Canada. Swiss PR1 finish catalogue reports geographic restriction outside Switzerland. |
| WIKI-D269/D270/D231 | 4 | French and Hong Kong fencing routes, exact Cardiff archive, Tokyo Judo gold-block order, and the signed Tbilisi Para Judo bracket that corrects Basoc’s final opponent. |
| WIKI-D195/D251 | 4 | Mersin Court 1 programme, Olímpia pool and stage report, exact 2014 360ball edition footage, and Astana K44 bout 231 official scores. 360ball final results and the Astana gold replay cue remain open. |

Portfolio throughput is measured by unique first reviews. Three consecutive intervals between pushed commits added 20, 17 and 19 first reviews, in roughly 10, 16 and 11 minutes of elapsed time respectively. Those intervals include concurrent source checks, integration and QA. Per-agent time or token efficiency require separate measurement. A bounded source pass for D195 and Para taekwondo took roughly four minutes for four evidence receipts before integration. Preserve source and asset permission in the existing dossier facets. No production writes. [Work queue](atlas-dashboard.html#work).

### Shared motorsport records and season handoffs

The next **15 first reviews** bring the queue to **293 reviewed, 155 fully verified at their recorded scopes, 138 with open requirements, and 705 awaiting first review** out of 998 drafts. Zero reviewed dossiers are stale.

- WIKI-D300/D301/D302 added eleven motorcycle codes. EnduroGP uses the exact Sunday classification. Wrocław records its reported rain-delayed start and finish separately from the timetable. Ice Speedway, SuperEnduro, Motocross, Speedway and WorldSBK record their different access gates. US Peacock explicitly refused the Supercross replay in a Canada session.
- WIKI-D293/D296 added four automobile codes. NHRA's Top Fuel exact video and broader finals programme are distinct. Les Rangiers separates scratch and Category 2 podiums. Lousada records scheduled and actual timing precision independently. Sardegna's published itinerary and independent minute-level course observations are distinct.
- New-season league sources track NHRA broadcaster changes and dates, FIA Euro Rallycross opening dates and WRC Monte Carlo. No venue or programme was copied to a new database entry. Updated Fencing and Judo sources are repairs of existing reviews and earn zero first-review credit.

The selected final-stage audience numbers remain tagged by edition attendance, national television ratings or asset counters as sourced. Restricted timing logs remain linked for verification. No production writes. [Work queue](atlas-dashboard.html#work).

### Adaptive hockey, orienteering, judged events and lacrosse

This pass added **14 first reviews**, reaching **307 reviewed, 162 fully verified at their recorded scopes, 145 with open requirements and 691 awaiting first review** out of 998 drafts. Zero reviewed dossiers are stale.

- WIKI-D168/D170/D171 recovered the exact Floor Hockey gold score and scheduled window, the official Blind Hockey 9–1 scoreboard with a Canada playback check, and the Special Hockey schedule page and named fixture. Confirmed 2027 tournament programmes retain conflicting or date-only limits as published.
- WIKI-D307 recovered three primary schedules, including the USCA discipline-specific 15:00 EDT listing. The US and Finnish locations use their published scopes, with paddling and car courses left open where sources give only the host or start headquarters.
- WIKI-D282 recovered exact British Disability Gymnastics apparatus scores and individual medal routine archives, the official IBTF finals day programme and stream metrics, the distinct IFAGG Trophy event and current rules, and the members-only WJF Advanced Overall archive.
- WIKI-D176/D177/D431 share the Tokyo women's field specimen across two profile records using native game 106. Sixes adds the exact ESPN archive and region-specific historical carriers. The Intercrosse result is separate and its precise day, archive and photo rights remain open.

SuperEnduro and Grasstrack each cleared one existing photo requirement with licensed historical action, separate from exact Gliwice and Aduard permissions. The renewed Canadian Artistic Swimming publishing sources establish historic Toronto coverage, with the exact current Women's Duet Free replay still open. This improvement does not count as a first review or a gap closure. No production writes. [Work queue](atlas-dashboard.html#work).

### Cricket, WBSC and fives source review

This pass added **19 first reviews**, reaching **326 reviewed, 166 fully verified at their recorded scopes, 160 with open requirements and 672 awaiting first review** out of 998 drafted profiles. Zero stale dossier checks.

- WIKI-D086/D087/D088/D090 added eight cricket-format reviews. Confirmed Canadian playback for the authorized Hundred, Last Man Stands and Table Cricket assets. Record the Karachi Tape Ball scorecard and ball-by-ball discrepancy separately. Keep Table Cricket's reported one-run and two-run margins unresolved pending the match sheet.
- WIKI-D074/D078/D080/D081 added seven bat-and-ball reviews. Exact WBSC set times and stage identities were verified, Canada played both adaptive baseball replays, and the Forest Park Game 47 result is separate from Game 46 in timing and field. The Kickball competition is in Sacramento.
- WIKI-D201 added four school or association formats. The 2026 Gaelic senior championship date is March 14, not the following day’s adult grades. Rugby Fives confirms the exact final court and day. Eton’s five source videos have individual coverage and view counts. Downball keeps its future Melbourne competition separate from East Doncaster’s school results.

One existing Sidecar audience gap cleared with the official Main archive’s separate platform counter. Review facts stay attached to existing stable profiles. Current archive status, geographic access, aggregate audience and permissions remain distinct in the evidence. No production writes. [Work queue](atlas-dashboard.html#work).

### Small-sided and adaptive football, traditional bat games, and Gaelic and rugby league finals

Added **15 first reviews**, reaching **341 reviewed, 169 verified at their recorded scopes, 172 with open requirements and 657 awaiting first review** of 998 drafts. Zero stale reviews.

- WIKI-D140/D141/D143/D144/D156 group adaptive and small-sided football around organizers, rights and exact match archives. Records distinguish France-only highlights, a Canadian automated-access challenge, a Slovak licensing removal, and a Mexican DAZN replay listing with unverified entitlement.
- WIKI-D082 reviewed four traditional bat games together. Finland now has three distinct finals archive listings and the exact January 6 Talvisuper offer. Umeå separates official schedule, result publication, and short clips. Welsh archive and corporate Elle gaps remain attached to their historical records.
- WIKI-D148/D149/D159 used governing-body schedules and player cards for four new reviews. A free-account NRL full final is distinct from the open YouTube asset. RTÉ published the measured Gaelic football final audience and ladies’ exact highlights played from Canada.

Five existing dossiers were refreshed without adding a first review: CP football, Rugby League, Wheelchair Rugby League, Hurling, and Camogie. Two confirmed IRL fixtures and the 2027 GAA and LGFA dates have event precision and country viewing tracked independently. No production writes. [Work queue](atlas-dashboard.html#work).

### Cue sport, rugby and net sport profiles

Added **13 first reviews**, reaching **354 reviewed, 170 verified at their recorded scopes, 184 with open requirements and 644 awaiting first review** among 998 drafts. Zero stale dossier checks.

- WIKI-D096/D098/D105/D107 reviewed six cue formats. English billiards and Bank pool now have exact final records with scheduled starts and result IDs. Blackball retains distinct fixtures for the same opponents. The Straight Pool score discrepancy stays open. Danish pin and Artistic Pool identify mixed-session counters, not standalone final audiences.
- Four rugby format reviews used organizers and exact result links. RugbyX now has a standalone final and exact score. Snow, beach and underwater programme archives retain distinct scopes and exact match cues still need confirmation, even where the competition and session match.
- Three volleyball-related reviews record the organizer’s nine-man standings, claimant-owned throwball channel and public-domain wallyball gameplay. Seven existing rugby and volleyball profiles gained local viewing or schedule evidence separately, including explicit geo denial, paid memberships, and a provider’s local archive offer.

Upcoming club and league editions are tracked separately from completed examples. No production writes. [Work queue](atlas-dashboard.html#work).

### National racket, hand-struck wall and UWW/FIAS formats

Added **14 first reviews**, reaching **368 reviewed, 173 verified at their recorded scopes, 195 with open requirements and 630 awaiting first review** among 998 drafts. Zero stale dossier checks.

- Six UWW and FIAS profiles align combat competition identities, weight classes, bout numbers and provider rights. Pankration separates technical and classification scores, and Kazakhstan’s official freestyle archive view count belongs to the exact asset. Baku finals sessions, which cover multiple bouts, retain separate playback and audience scope.
- Five FIPV and hand-struck profiles use exact federation schedules and evidence. Two frontón sessions preserve distinct venue/day keys, Tucson’s national final has both game scores and a publisher-provided cue, and Frisian kaatsen gets a sourced local time envelope. Ballon au poing’s repeat score cannot establish which edition a clip represents.
- Three racket and net reviews confirmed Canadian playback of the Roundnet men’s pairs final, corrected the Racketlon exact draw date and covered the Swiss touchtennis draw with its separate divisions. Current upcoming providers and individual country access remain open where the organizer lists only fixtures.

Updated the existing Adaptive Standing Tennis and Para-badminton evidence without counting new reviews. No production writes. [Work queue](atlas-dashboard.html#work).

### Racing, winter sport, endurance and gymnastics sources

Added **23 first reviews**, reaching **391 reviewed, 180 verified at their recorded scopes, 211 with open requirements and 607 awaiting first review** among 998 drafts. Zero stale dossier checks.

- Six motorsport analyses preserve actual, scheduled and broadcast clocks separately. NASCAR’s actual opening green was 15:17 EST. Knoxville’s title result crossed midnight into August 16. Exact replay, full session and subscription offers remain distinct.
- Six winter and ice-adjacent profiles recorded their next competitions where announced, with attached local fixture IDs or edition windows. Finnish skittles now has the exact club final upload, with a blocked Canadian check and unresolved player-name conflict.
- Six endurance reviews linked the exact Abu Dhabi TriathlonLive catalogues and dated Edmonton 2027 formats separately. Aquathlon gained a representative credited U.S. Marine Corps action photo. Lensahn’s Double and Triple championship stay separate from each other and from the 2026 offer.
- Five FIG and Parkour reviews confirmed future ABC/ESPN coverage for the exact U.S. Collegiate Quad, Germany’s Cottbus schedule and Puurs World Cup’s organizer promotion. Spain’s historic Aero archive expired. Its Rhythmic Group A archive explicitly rejected Canadian access. The relevant Parkour challenge was account verification, with no geographic conclusion.

No production writes. [Work queue](atlas-dashboard.html#work).

### Competition fitness, Asian national sports, paddling and powerboat racing

Added **23 first reviews**, reaching **414 reviewed, 185 verified at their recorded scopes, 229 with open requirements and 584 awaiting first review** among 998 drafts. Zero stale dossier checks.

- Five obstacle, competitive fitness and rope sport profiles separate HYROX chip times from catalogue clocks and share IJRU schedules correctly across two sports. Double Dutch’s 461 was a preliminary record, and the separate 438 won the final. Exact Canada CBC publisher listing applies to the men's single-speed evening programme.
- Six Asian-led profiles add a published Jianzi final slot and country-specific sources for forthcoming local competitions. The Woodball official result book supplies the 145, 146 and 148-stroke podium. Wushu's exact federation results supply the Taijiquan podium and scheduled afternoon session.
- Six water-motorsport reviews recovered a precise but unlabelled-as-final drag boat elimination pass, exact Class 1 elapsed positions versus points, and the separate Aquabike Moto 3 result. Sharjah’s exact provider player loaded metadata; Abu Dhabi’s local catalogue did not establish playable entitlement.
- Six paddling, wing and sailing reviews identify the exact Whakaata Māori Va’a final catalogue, separate NBC final winner clip, and official Pau rafting U23 crew and session recordings. Add upcoming dates where controlling bodies published them, and keep exact race viewing unresolved while appointment times or rights are unconfirmed.

No production writes. [Work queue](atlas-dashboard.html#work).

### Gridiron, Australian football, unicycling and cue-sport follow-ups

Added **18 first reviews**, reaching **432 reviewed, 190 verified at their recorded scopes, 242 with open requirements and 566 awaiting first review** among 998 drafts. Zero stale dossier checks.

- Six field football profiles distinguish exact match audiences, country broadcasters, archive access and announced in-person attendance. Super Bowl and Grey Cup reach, average and peaks stay separate. An AFL rights exception and the case of an unlocated wheelchair final are documented rather than extrapolated.
- Six trials, team unicycling and downhill profiles recover exact IUF finals and score files, official replays, representative licensed images, and the updated UCI 2027 race calendar. Street and obstacle Trials retain separate days and videos.
- Six cue-sport profiles record native schedule and result IDs where available, including the Bali final Table 1, Blois’s planned 18:00 CEST final and the Russian Pyramid scoreboard’s 13:04 local recording. Parent Pool/Nine-ball and Carom/Three-cushion both explicitly reuse their same sampled real fixture. Upcoming Taipei, UMB, Belgian and Derby City fixtures remain independently scoped.

No production writes. [Work queue](atlas-dashboard.html#work).

### Target games and regional team sport schedules

Added **12 first reviews**, reaching **444 reviewed, 192 verified at their recorded scopes, 252 with open requirements and 554 awaiting first review** among 998 drafts. Zero stale dossier checks.

- Six target-game reviews reconciled the governing scorecards with reported totals in Brazil and Croatia. Raffa’s phase-specific card resolves 26–15 over a mislabelled semifinals field. The FIB Volo bracket and French federation independently resolve 22–19 over a conflicting opponent score. Golf Croquet’s four-game final score is recorded.
- Six regional team reviews locate the exact federation Oztag replay, use the native dated Indoor Netball Court 1 programme, and retain the FIT and polocrosse final’s respective market referrals and archive counters. League Tag’s date and venue are confirmed through the host’s fixture preview, with exact kickoff still open.
- Upcoming January and February appointments stay separate from earlier events. For example, the Moby Dick promoter named six February 10-ball live tables, without implying rights for the separate U.S. Open.

No production writes. [Work queue](atlas-dashboard.html#work).

### Heritage games, judged skating and flying-disc sources

Added **18 first reviews**, reaching **462 reviewed, 193 verified at their recorded scopes, 269 with open requirements and 536 awaiting first review** among 998 drafts. Zero stale dossier checks.

- Six separate British and Scottish traditional fixtures were enriched with dated local coverage. Cornwall’s two contests retain separate winners and dates. Alnwick’s castle ceremony, kickoff, first score clip and postgame retrieval are different records. A licensed ceremony, credited news still or short eyewitness clip does not establish an unrestricted full replay.
- Six dodgeball, apparatus and skating profiles distinguish scheduled and played fixtures. The exact Canadian Singapore Classic Slalom player advanced normally. World Skate’s Paraguay Vert finals were rained out; women’s awards reverted to semifinal scores. Historical assets or currently stale Ontario court links stay off the 2027 watch route pending provider updates.
- Six flying-disc profiles used precise organizer match and programme citations. Guts match 19 now has the exact court, scheduled start and both game scores. Ultimate’s two official upload variants retain independent counters and access. The Bangkok Guts venue remains open because the event bulletin gives conflicting facilities.

No production writes. [Work queue](atlas-dashboard.html#work).

### Regional pelota, skating appointments and wall-court records

Added **19 first reviews**, reaching **481 reviewed, 194 verified at their recorded scopes, 287 with open requirements and 517 awaiting first review** among 998 drafts. Zero stale dossier checks.

- Six wall and street pilota profiles confirm À Punt’s exact historical Alfafar event, Raspall’s confirmed venue and programme, women’s Galotxa division 1195, and Montserrat’s same-day Llargues municipal archive. The two Frontó examples concern different competitions, and the two games in Palla Eh and the two women’s pilota titles retain their exact scopes.
- Six ice and board-sport profiles distinguish three January ice dance offerings, and Australia’s SBS exact Lausanne dates from the later U.S. feed listing. Chilean Street Luge provides a new event with no local watch URL yet. Canadian playback of the Asunción highlight was observed, while Kassel’s repeat check hit verification. The snowskate demonstration is not a competitive qualifier.
- Seven wall-court profiles refer to six distinct events because both Paddle ball and Four wall paddleball sample the same Pro Singles NPA final. Their profile IDs remain separate and link to the same fixture. For squash and racquetball, exact archive counters and match-versus-broadcast start times are separate. SDA’s combined final and men’s recap both played in the Canadian test.

No production writes. [Work queue](atlas-dashboard.html#work).

### Strength sports, Japanese-governed competitions and basketball variants

Added **24 first reviews**, reaching **505 reviewed, 202 verified at their recorded scopes, 303 with open requirements and 493 awaiting first review** among 998 drafts. Zero stale dossier checks.

- Six strength-sport reviews resolved official weights and scorecards, the kettlebell team-scoring pack, the exact Swiss stone-throwing results, and the first-party CrossFit and IWF session leads. A class schedule or channel does not certify an exact overall ceremony or its audience. Swiss SRF’s arena figure and historical broadcast remain separately scoped.
- Twelve regional and world competition records tied official programmes, medal rounds, and available archive paths to exact titles. Sanda’s championship outcome is a round-robin result, not a knockout final. Jūkendo’s January/February calendar lead concerns separate Tankendo and cannot fill a fixture. A Chanbara event clip played in Canada, with exact selected finalists still unbound.
- Six basketball variants distinguish exact replays from edited recaps and independent formats. The Deaf basketball broadcast starts before its scheduled tip-off, the Pop-A-Shot recap differs from the televised programme window, and the Gdańsk Piterbasket archive supplies no winner. SlamBall’s historical broadcaster list is separate from any current rights renewal.

No production writes. [Work queue](atlas-dashboard.html#work).

### Equestrian, winter, rodeo and regional football and baseball sources

Added **30 first reviews**, reaching **535 reviewed, 208 verified at their recorded scopes, 327 with open requirements and 463 awaiting first review** among 998 drafts. Zero stale dossier checks.

- Six equestrian and carriage profiles reuse the shared FEI rights and programme family, with exact discipline splits and verified class-level dates. Devon’s whole-show historical coverage does not establish an exact replay of its carriage drive-off. Rights-controlled Aachen photography remains a sourcing lead.
- Six winter profiles distinguish television audience and archive counts from participant totals. 2027 Angel Fire, Camden and Norwegian events are in calendar review, with carriage and exact round clocks still held where unconfirmed.
- Six related rodeo and camel profiles use a shared Las Vegas NFR performance ID for distinct competitions, and exact Cowboy+ assets for the Fort Worth and Las Vegas rounds. The Camel Polo source confirms an exhibition and BSF participation without assuming opponents or a match winner.
- Six football records resolve the exact Jorkyball chapter and scheduled start, and add future named local sources for Catania, Finland and Bali with playback still open.
- Six bat-and-ball variants confirm upcoming appointments and the exact Wiffleball title-clinching video. Corkball and Fuzzball retain the club archive, named-year constraints and image rights as concrete follow-ups.

No production writes. [Work queue](atlas-dashboard.html#work).

### Flying, cue and table games, traditional competitions and horse sport

Added **30 first reviews**, reaching **565 reviewed, 215 verified at their recorded scopes, 350 with open requirements and 433 awaiting first review** among 998 drafts. Zero stale dossier checks.

- Six FAI profiles recovered official Guangzhou and Mason City finals archives. Task tracking in paragliding and hang gliding remains identified as tracking, with separate published scores, local rights and future competitions.
- Six cue and table sports established exact historical date and match results in multiple formats. Canadian Goriziana playback, historically scoped Rai rights, Finnish Kaisa’s impending local cup and bar billiards and skittles calendars remain individually scoped.
- Six net-and-ball profiles bind the Czech Futnet final, the IFPA Nantes Footbag final and the exact TEQ TV men's singles. Youth team results retain only team-level labels when required.
- Six traditional fixtures distinguish locality, ritual, scores and television; Calcio Fiorentino’s exact full player and Georgia 1TV’s historical report both advanced in Canada. The later Lelo Burti memorial is a separate record and football was cancelled.
- Six horse sport profiles use two observed official OFF clocks, the 18:10 CEST scheduled U21 horseball final and separate pony and horseball championship provider context. The Pato venue transfer and exact result are confirmed by the federation and its distinct archive.

No production writes. [Work queue](atlas-dashboard.html#work).

## First-review checkpoint 21

30 further first reviews. Corpus: 595 of 998 reviewed, 215 verified at recorded scope, 380 with evidence to recover and 403 awaiting first review.

- Six outdoor and six local-competition dossiers identify the original schedules and geography. The Swiss EHV Hornussen replay played in Canada. The Showa-Shinzan Yukigassen community clip also played in Canada, with completeness and rights open.
- Six racing profiles distinguish a timing stamp from a race start and exact Canadian UCI highlights from full-replay access. The venue postponement supersedes the original Shakopee dates.
- Twelve animal competition profiles resolve the Lysekil venue move, Longville Week 8 date, Calaveras exact finals asset, Tielt amended result and the Towcester actual race clock. Keep broadcaster catalogues, participation and license data scoped to their source.

No production writes. [Work queue](atlas-dashboard.html#work).

## First-review checkpoint 22

30 further first reviews. Corpus: 625 of 998 reviewed, 215 verified at recorded scope, 410 with evidence to recover and 373 awaiting first review.

- Twelve tournament reviews distinguish a Kurash round-robin bout, a post-midnight Hind Kesari withdrawal and separate regional wrestling schedules. The Canarian federation’s 2027 fixture ID and RTVC domestic package are recorded separately from exact TV listings.
- Six shared race and calendar reviews capture the organizer’s Zagreb and Bali schedules, exact upcoming NFAA windows with IANA timezones and the officially sourced Mountain events.
- Six motorsport research cases use race IDs, exact results and publisher-scope availability. A physical National Banger offer and edited Monster Jam episode remain separate from digital full replay rights.
- Six table, boules and ice event profiles have new calendar and viewing evidence, including the Novuss team ICS, FFB separate calendar feeds, and FFPJP exact final archive. Follow-ups retain exact match timing, licensed images and local playback where still open.

No production writes. [Work queue](atlas-dashboard.html#work).

## First-review checkpoint 23

28 further first reviews. Corpus: 653 of 998 reviewed, 215 verified at recorded scope, 438 with evidence to recover and 345 awaiting first review. The newer aquatic evidence on existing reviews is merged by candidate ID.

- Four first-review CMAS profiles and eight existing aquatic profiles add date corrections, exact disciplines, official standings and explicitly scoped video access. Canada-locale playback advanced on the Va’a and Qingdao assets. The Cornish Pilot Gig audience gap remains open despite a known session-asset count.
- Six golf variant profiles document Q1 appointments and distinguish participation and audience.
- Six broadcast and combat event profiles use named historic providers and separate future rights. The exact Shoot Boxing U-NEXT item was checked after its documented archive expiry.
- Six bat-and-ball profiles distinguish GAA’s historical TG4 broadcast, BUCS first-inning footage and winter Stoolball events.
- Six gymnastics and field-sport profiles distinguish local Knoxville winter fixtures, IRV’s Bielefeld clock and historic Prague worldwide ticket terms from current exact playback.

No production writes. [Work queue](atlas-dashboard.html#work).

## First-review checkpoint 24

36 further first reviews and four additional single-gap profiles closed. Corpus: 689 of 998 reviewed, 219 verified at recorded scope, 470 with evidence to recover, 309 awaiting first review. No stale dossier reviews.

- Six Caribbean and diaspora bat-and-ball profiles record original Banana Bowl and Pelotica broadcasts, Caribbean event and New York venue distinctions, plus future league fixtures.
- Six kite and other tournament profiles add exact timings, Next round dates and known publisher offers at their checked scope.
- Six aquatic and paddle-adjacent profiles capture Bydgoszcz’s reconciled date, playable Vlist coverage and the organizer’s no-stream notice for 2026 Logrolling.
- Six court sport profiles capture exact Cestoball, beach korfball and Tchoukball results, and the withdrawal of prior Powerchair Hockey qualifier hosting dates.
- Six heritage tournament profiles map domestic historic options and precise 2027 hosting announcements when corroborated.
- Six timing and venue profiles add IFPA exact replay playback, STIHL’s current official dates and separate rink archives for Wheelchair Lacrosse.
- Four single gaps closed with scoped discovery links for Hardball Squash and Calcio Fiorentino, and verified representative photo licenses for Beach Rugby and SlamBall. Exact-event photo rights remain their own work.

No production writes. [Work queue](atlas-dashboard.html#work).

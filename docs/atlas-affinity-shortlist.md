# Sports to explore from a fan's favourites

The [editorial comparison set](data/atlas-editorial-affinity.json) records
53 sport pairs. Each pair has a shared trait, a meaningful difference and
references to the existing sport research. The three owner examples are
covered. The polo comparison uses the Argentine outdoor rules and standard
water polo. The American football comparison uses the NFL rules and rugby union.

The offline shortlist counts how many distinct favourites support each
candidate. It excludes sports the viewer already chose. Ties use the research
ID for consistent ordering.

With baseball as a favourite, cricket appears as a candidate through the
shared batting and fielding roles. With both baseball and cricket selected,
fast-pitch softball has two separate reasons to appear. The viewer could see
what carries across from each favourite and what changes when watching the
new sport.

```sh
node scripts/atlas/affinity-shortlist.mjs WIKI-6499a6369ed23b93 WIKI-19cf6ecd6aedee8a
```

These are candidates for an editorial preview. Research IDs still need an
approved mapping to production identities. Fan preference, recommendation
quality, current fixtures and territorial watch availability each need
separate evidence. The comparison stays scoped to the cited rulesets and
programmes. Design owns the eventual controls and wording.

## Additional guide comparisons

- **Ice hockey and floorball.** Explain a goalie, substitution and the team’s stick play. Floorball’s indoor shoes and perforated ball change what a viewer should look for. The ice-hockey equipment example uses the NHL 2025–26 rulebook. [IFF sport guide](https://inside.floorball.sport/our-sport/this-is-floorball/) · [NHL puck rule 13.1](https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf#page=36)
- **Racquetball and squash.** Start with the shared front-wall return. Explain the squash tin and boundary line, and why a ceiling ball can be part of an IRF racquetball rally. [IRF court guide](https://www.internationalracquetball.com/about-racquetball/) · [World Squash rule 6.2](https://worldsquashofficiating.com/rules-of-squash/)
- **Foil and épée.** Start with the point and scoring lights. For foil, explain the defined target and priority. For épée, show how whole-body target and the double-hit rule change the scoring. [FIE technical rules, December 2026, t.76–t.83 and t.89–t.94](https://static.fie.org/uploads/42/213753-Technical%20rules%20December%202026%20ang.pdf)

- **Ice hockey and ringette.** Use familiar rink positions and goal play to introduce the rubber ring and the required pass across the blue line. [Ringette Canada](https://nocp.ringette.ca/the-rules-of-the-game/rule-fundamentals-ringette-101/) [NHL rulebook](https://media.nhl.com/site/asset/public/ext/2025-26/2025-26Rules.pdf)
- **Basketball and netball.** Carry over passing and scoring through a ring. Explain who can attempt a netball goal and how the marked circle changes the play. [World Netball](https://netball.sport/game/netball-explained/) [FIBA](https://about.fiba.basketball/en/our-sport/basketball)

### Regional and discipline comparisons

The shortlist now includes ice hockey with box lacrosse, basketball with roller basketball, bandy with Rinkball, and snowshoe running with cross-country skiing. Each pair names the shared viewing cues and a difference in equipment, surface or playing rules. [Comparison records](data/atlas-editorial-affinity.json)

Standard netball and indoor korfball share passing to an elevated target. Their different scoring roles give a useful first-watch cue. Indoor volleyball and Nigerian school Loofball share a net-return rhythm while using different contacts. The site prototype can surface those comparisons without changing a viewer’s choices or ranking the sports by popularity. [Comparison records](data/atlas-editorial-affinity.json)

### January first-watch comparisons

- **Marathon and cross-country running to Hakone Ekiden.** Road racing gives marathon followers a way to read the time gaps. Cross-country followers can use the team table to distinguish a fast leg from a strong overall classification. Follow one team’s sash through an exchange and use the cumulative clock to see what the handoff means. [World Athletics marathon guide](https://worldathletics.org/disciplines/middle-long-distance/marathon) · [World Athletics senior cross-country team results](https://worldathletics.org/competitions/world-athletics-cross-country-championships/46th-world-athletics-cross-country-championsh-7206650/results/men/senior-race/final/team) · [Hakone competition instructions](https://www.hakone-ekiden.jp/_assets/2026/103hakone_competition%20implementation%20guidelines.pdf#page=1)
- **Outdoor T20 cricket to WICF indoor cricket.** Call a tight run and watch both batters make their ground. Indoors a dismissal costs five runs while the same pair continues. The January 14 WPL opener anchors the outdoor example. Its published 2026 playing conditions are a historical rule reference. [WPL match](https://www.wplt20.com/matches/10514d40-cdf3-41f5-8953-0e5872418d14/royal-challengers-bengaluru-women-vs-mumbai-indians-women) · [Indoor rules](https://indoorcricket.au/official-rules/)
- **Curling to indoor bowls.** Watch how line and weight get a stone or bowl close to a target. In bowls the jack can move. At Potters, count how many bowls are closer to it than the nearest opposing bowl. [Curling rulebook](https://worldcurling.org/wp-content/uploads/2026/10/Rules-of-Curling-2026.pdf#page=19) · [World Bowls rulebook](https://www.worldbowls.com/wp-content/uploads/2023/05/Laws_of_the_Sport_Fourth_Edition.pdf#page=20) · [Potters programme](https://www.pottersresorts.com/world-bowls/schedule/)
- **Outdoor field hockey to quad rink hockey.** Watch a pass across the defence and where the receiver shoots. FIH outdoor rules require an attacker to play the ball in the circle to score. A legal open-play rink shot can score from outside the area. January’s Indian league and WSE women’s round are viewing anchors with their own local conditions. [FIH rule 8.1](https://www.fih.hockey/static-assets/pdf/02_2026-11-10_fih_rules_of_hockey_2027_clean.pdf#page=29) · [World Skate rules](https://www.worldskate.org/rink-hockey/about/regulations.html)

# Sports to explore from a fan's favourites

The [editorial comparison set](data/atlas-editorial-affinity.json) records
22 sport pairs. Each pair has a shared trait, a meaningful difference and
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

# Atlas audience review — 17 December 2026

Research only. No database, publisher, account or service settings changed. Companion data: `docs/data/atlas-audience-review.json`. Canonical keys were checked against `src/domain/sports.ts`; competition UUID joins remain unverified.

The existing seed is useful as a discovery lead, but GWI's public article switches between consumers, sports fans and people interested in sport. Its fieldwork, weighting and exact question for each figure are not exposed there. It also contradicts itself about soccer versus badminton participation and incorrectly treats two club fan percentages as mutually exclusive. Retain the original evidence, but **do not automatically score the seed as a harmonized global ranking**. Sport popularity cannot safely be inherited by every league or match. [GWI article](https://www.gwi.com/blog/worlds-most-popular-sports)

A better US cohort is Ipsos' February 2025 probability-based adult survey: 1,026 respondents; fieldwork 14–16 February; full-sample error ±3.2 points at 95% confidence. Its separate sports-fan denominator is 698. The companion ledger records selected all-adult fandom percentages from question 3, rather than mixing those with the fan subset or actual viewing. Results describe the surveyed population and period. [Ipsos methodology and Q3, PDF pp. 1, 8](https://www.ipsos.com/sites/default/files/ct/news/documents/2025-03/Sports%20Poll%20Topline%203.10.2025.pdf)

Ipsos' March 2026 adult study provides a newer, distinct recalled-viewing cohort: 1,020 adults, 20–22 March, ±3.2 points. Respondents reported whether they watched an entire game in the preceding year. Selected values: NFL 55%, college football 37%, MLB 36%, NBA 29%, men's college basketball 28%. These are neither average telecast audiences nor fandom. Men’s basketball is a combined NBA/NCAA category in the 2025 fandom question, so that earlier value must not be assigned to NBA alone. [Ipsos April 2026 release and study description](https://www.ipsos.com/en-us/americans-show-increased-concerns-about-sports-betting)

For Canada, a coherent historical league cohort is Research Co.'s November 2024 online survey of 1,000 adults, weighted for age, gender and region: NHL 60%, NFL 39%, NBA 38%, CFL/MLB 33%, MLS 26%. This creates a defensible within-American-football pair (NFL/CFL) for that Canadian study. It is an older benchmark awaiting a newer matched wave, not a 2026 popularity estimate. [Research Co. release, pp. 1–2](https://researchco.ca/wp-content/uploads/2024/11/Release_ProFootball_CAN_13Nov2024.pdf)

F1's 827-million claim is confirmed as a rights-holder estimate, not a census. Its claim to be the largest global league conflicts with differently defined Premier League following estimates; the public evidence does not support resolving those into one numeric table. F1 social-account totals also count follows rather than unique fans. [F1 season review](https://corp.formula1.com/formula-1-2025-season-review/)

## Identity and duplicate controls

Soccer, basketball, American football, hockey, baseball, tennis, athletics, motorsport, cricket, cycling, golf, rugby, volleyball, handball, darts, snooker and esports have existing canonical family keys. Boxing and MMA may link to `combat_sports` as a parent, but their observations retain their own discipline labels. Swimming, gymnastics, badminton and table tennis lack independent canonical family keys in the current catalog; do not create them or silently relabel them Olympic Sports. An Olympic umbrella does not mean a swimming audience measures every Olympic sport.

Audience observation identity is source + wave/fieldwork + question + denominator + market + entity label + metric. A later source discussing the same observation adds a citation, not another count. Do not average providers, add overlapping fanbases, combine viewer-minutes with viewers, or turn absent figures into zero. Rankings use ties and uncertainty; adjacent rounded percentages are not proof of a real difference.

## Usage and refresh

Store factual observations, original links and original summaries. No report graphics, respondent records, photographs or article text were republished. Public availability does not establish bulk API/export/republication rights; provider terms remain a production-enablement check. This pass made no claim of an ingestion license.

Review US/Canadian studies quarterly for newer waves. Treat the 2024 Canada cohort as historical now. Review league reports after each season; keep the original wave immutable. Proposed refresh dates in the data are review reminders, not running jobs. Newer survey evidence supplements rather than overwrites earlier history.

## Acceptance recommendation

P10 has a reproducible, methodology-backed US cohort, reviewed taxonomy mapping, and explicit defects in the global seed. Global harmonization and missing sports remain open. P11 has a sourced Canadian league cohort and a newer US viewing cohort, with a same-sport NFL/CFL comparison; production competition UUID matches remain open. Recommend crediting only the bounded baseline-research deliverable, or leaving both in progress if acceptance requires global or database-matched coverage. P12 has **not** been implemented; no live social selection changed. P13 has not established any globally least-popular sport.

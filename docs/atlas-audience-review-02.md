# Audience review 02 — market expansion and method audit

17 December 2026. Research only; no production imports or source counters updated. Markets were selected from existing `src/data/watchLinks.ts` rules: Canada, GB and Australia. England is explicitly subnational; its findings are not relabelled UK-wide.

## Canadian update

A newer league cohort exists: Sports360 surveyed 3,240 Canadian adults online in spring 2025 in English/French, weighted for age, gender and region. The primary provider exposes the method and product scope, but the public numeric release was located through Canadian Press reporting. Selected reported league following is NHL 58%, NFL 37%, MLB 34%, CFL 32%, NBA 29%; keep these as a candidate cohort pending the primary tables/question and redistribution scope. This differs from Research Co.'s 2024 wording and sample, so its NBA figure does not establish a nine-point real decline.

Sources: [primary method](https://www.thestrategiccounsel.com/experience/segment-intelligence-reports/), [Canadian Press numerical summary](https://vancouver.citynews.ca/2025/09/05/canada-hockey-sports-survey/).

A 2026 Research Co. survey is newer but single-sport: 1,001 adults, 29 June–1 July, online and census-weighted. Soccer engagement is split into intensity responses, so do not sum or equate its “true fan” response with another provider's “follow” measure. No all-league 2026 replacement was verified. [Official source](https://researchco.ca/wp-content/uploads/2026/07/Release_Soccer_CAN_09Jul2026.pdf)

## Australia

Roy Morgan's primary 2024 survey compares AFL and NRL on the same recalled occasional/regular TV viewing basis among Australians 14+: AFL 40% (9.102 million), NRL 32% (7.315 million). January–December sample: 64,823. This is a survey audience reach estimate, not average live ratings. Do not replace it with the incompatible average audience from OzTAM broadcasts or infer that 40% of people watched a single final. The AFL measure includes women's and pre-season products; label that scope explicitly. [Primary report](https://www.roymorgan.com/findings/9842-afl-vs-nrl-2023-24)

Australian rules football lacks a canonical family in the present Silbo catalog. NRL links to the rugby family with rugby-league discipline; it must not be assigned union's audience. These observations enrich research without creating duplicate sport records.

## England

The 2025/26 Community and Engagement Survey is an official push-to-web study of people 16+ in England. The report's prose describes sport percentages as if conditional on TV sports viewers, while the Figure 1 caption says all people. I checked the original ODS **N1 table**: the individual TV sport rows and the any-sport row share unweighted base **29,638**, confirming all respondent base for this question. The selected rows are football combined 54%, men's football 49%, women's football 28%, tennis 28%, rugby 25%, athletics 18%, cricket 17%, snooker 15%, golf 12%. Combined and sex-specific football rows overlap and must not be added. Scope is past-12-month recalled live TV viewing, not fandom. The TV question is marked Note 3 and is online-only.

[Report](https://www.gov.uk/government/statistics/community-and-engagement-survey-202526-live-sport-and-gambling/community-and-engagement-survey-202526-live-sport-and-gambling-report), [data-table landing page](https://www.gov.uk/government/statistics/community-and-engagement-survey-202526-live-sport-and-gambling), [original ODS](https://assets.publishing.service.gov.uk/media/6a7c8f63764399f224d83239/community_and_engagement_2025_26_live_sports_and_gambling_data_tables.ods), [methodology collection](https://www.gov.uk/government/statistics/community-and-engagement-survey-202526-supplementary-documents).

The ODS was retrieved and inspected in memory as ZIP/XML; no full spreadsheet was retained. The release declares Open Government Licence v3.0, subject to identified third-party exceptions.

## Independent check of review 01

The 21 earlier observations match their cited source tables or release. Their different questions and denominators remain separate.

**Correction:** the first review's Canadian `reportedMarginOfError: 3.1` is the provider's stated figure. Online non-probability sampling does not justify treating that as a design-based probability-sample confidence interval. Keep it as an attributed nominal claim only; recruitment/probability documentation was not exposed. The same caveat applies to the 2026 Research Co. release. Ipsos explicitly describes probability-based KnowledgePanel, where its stated sampling error incorporates a design effect.

## Rights finding

YouGov's public-data policy materially affects the proposed pipeline: public data is offered under CC BY-NC, with commercial dataset integration requiring consent and separate restrictions on automated extraction. The numeric YouGov UK/Australia leads are **not** added to this commercial research data file. The attempted official download was inaccessible; no retry or bypass was made. Keep the provider as a permission-request candidate, not a free background source. [Policy reviewed](https://yougov.com/en-gb/about/terms/public-data-license)

Existing source rights still require per-provider production review. The government England release is a clearer starting point than a blanket assumption that all survey websites can be ingested. No global rank or least-popular claim is supported by this pass.

# First ten source-policy decisions — 17 December 2026

S03 acceptance output: ten individually documented decisions, **five restricted, five unclear, zero permission-cleared for production**. Completion here means identifying the permitted/uncertain scope, not granting a license. [Decision ledger](data/atlas-source-permissions-01.json). No outreach, new calendar/photo download, account action or database write occurred in this batch.

These are project ingestion and publication gates based on the source's stated policy. They do not claim that bare event facts are copyrighted or decide statutory exceptions. Schedule fact extraction, copied page text, photographs, marks, automated access and outbound links are different uses; none inherits permission from another.

| Source ID | Official evidence inspected | Decision for proposed Silbo use |
| --- | --- | --- |
| P3-SRC-0001 | [UWbF privacy policy](https://ugandawoodball.org/privacy-policy/) | **Unclear.** Policy concerns personal information/cookies. It supplies no reuse or automated ingestion grant. Footer copyright reserve is not a dataset license. |
| P3-SRC-0004 | [WAF homepage](https://www.waf-armwrestling.com/) and candidate privacy-policy lookup | **Unclear.** Tool could not retrieve homepage/policy candidate; targeted official-domain terms search found no applicable policy. Original public calendar availability is not permission. Keep policy lookup unresolved. |
| P3-SRC-0025 | [Kyudo federation privacy/copyright/link policy](https://www.kyudo.jp/info/personalinfo.html) | **Restricted.** Republication outside private-use scope requires permission. Federation asks to be contacted about links and may reject/revoke them. No event/media connector cleared. |
| P3-SRC-0031 | [Japan Ground Golf site policy](https://www.groundgolf.or.jp/site-policy/) | **Restricted.** Commercial use rejected; non-commercial reuse has conditions; modification/redistribution and image hotlinks restricted. Home-page linking conditions include non-commercial use and notification. Hold commercial integration pending clarification. |
| P3-SRC-0112 | [WBC policy disclaimer](https://www.wheelchairbasketball.ca/policy-disclaimer/), [privacy](https://www.wheelchairbasketball.ca/privacy/), [media resources](https://www.wheelchairbasketball.ca/news/media-resources/) | **Restricted.** Proprietary material and marks require written consent for reproduction. Photo requests are expressly routed to communications; no blanket editorial photo license. Schedule-facts/automated access scope remains unresolved. |
| P3-SRC-0131 | [Cestoball homepage](https://cestoball.ar/) navigation/footer and targeted policy search | **Unclear.** No applicable terms found; later tool retrieval failed. Do not infer permission from absent footer text or robots. |
| P3-SRC-0168 | [SLSNZ privacy terms](https://www.surflifesaving.org.nz/privacy-terms) | **Restricted.** Personal reference only; service incorporation and automated extraction require prior written consent. A home-page link without implied sponsorship is expressly permitted. No further automated source extraction. |
| P3-SRC-0191 | [RISE privacy policy](https://rise-rc.com/privacy/) | **Unclear.** Personal-information handling policy does not grant content, image or automation rights. Footer reserves rights; no positive commercial reuse permission found. |
| P3-SRC-0195 | [ONE terms of use](https://www.onefc.com/terms-of-use/) | **Restricted.** Personal non-commercial copying allowance does not cover the proposed service. Republication requires written permission; no general mark-use permission. Hold connector/media use pending scope resolution. |
| P3-SRC-0215 | [Broomball Nationals homepage](https://broomballnationals2027.ca/) navigation/footer and targeted policy search | **Unclear.** No applicable reuse terms found. No photo, crest, automated collection or schedule republication permission established. |

## Robots evidence and request limits

The earlier triage pass made one bounded robots request per reviewed host after the web viewer could not retrieve them. Nine returned 200, Ground Golf 404. Those timestamped hashes/directives are reused from [source triage](data/atlas-source-triage.json), rather than requesting again. Each decision record links its source ID to that evidence.

- Uganda Woodball and Broomball have empty wildcard disallow directives; this does not grant redistribution rights.
- Cestoball declares a 60-second crawl delay and path restrictions. Any future permitted fetcher must honor the actual agent group's rules.
- WBC has named-bot restrictions. WAF and SLSNZ also name multiple bots; a wildcard is not a license to disguise an agent.
- Kyudo, RISE and ONE include administrative-path exclusions. They do not establish allowed commercial content reuse.
- Ground Golf's 404 means no robots directives were established; its explicit site policy still governs the project decision.

## Next actions

Retain source/policy pointers and internal decision metadata for restricted or unclear sources. Do not attempt another extraction, media mirror or recurring source job until the proposed scope is resolved. When outreach is separately authorized, ask for a limited factual-calendar use grant, bounded refresh cadence, attribution/cache/retention conditions and a distinct photo/crest license. Alternatively find an independent authorized feed.

A public directory link can remain a source-discovery lead even when media reuse is unavailable. Where the policy itself requests link notification or limits commercial links, record that separately rather than assuming all links are pre-cleared. No source is labelled “allowed” merely because privacy terms were silent.

The ten-source policy review is complete as a decision record. Permission acquisition, connector activation, image clearance, factual revalidation and independent source-benchmark scoring remain separate objectives.

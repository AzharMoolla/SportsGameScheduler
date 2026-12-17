# Atlas expansion 07 — independent bounded QA

17 December 2026. Discovery-only acceptance with **one source-ID correction and a freshness addendum**. Reviewed all three Markdown/JSON receipts; six selected page checks, two search queries, four separately yielded web calls. No coverage, authority, language, permission or event-date promotions. [Machine receipt and all 40 URL checks](atlas-global-validation-07.json).

Offline shared-normalizer reconciliation: **40 rows, 40 distinct normalized URLs, 39 new exact URLs, one existing JOA URL**, no duplicate rows within 07. Compared original 457 groups, current 819 refs and all nine 04/05/06 expansion files. Thirty-nine source hashes agree; one fails. Endpoint novelty does not count providers.

| Part / checked row | Independent result |
|---|---|
| 07a GE07A-01 [PSB](https://www.sports.gov.pk/Detail/MWYxOGQ3YTItZjFiYi00YzY2LWIyMTAtNTU4NzY2NWU4OWQw) | Government directory and smaller/adaptive sports corroborated; disputed/provisional statuses visible. Directory does not verify child organizations or schedules. Four unopened sport links confirmed as links only. |
| 07a GE07A-06 [Lebanon](https://www.lebolymp.org/) | Arabic 2019/2021/Tokyo2020 reporting remains historical despite 2026 footer. Shanghai reference does not imply Lebanese event hosting. |
| 07b car07b-07 [TTOC](https://ttoc.org/ttoc/about-trinidad-tobago-olympic-committee) | Now inaccessible. Access variance does not prove producer error. Search-only teamtto.org affiliates result is a different unverified alias and cannot authenticate the exact checked page. |
| 07b car07b-14 [Grenada](https://gocgrenada.com/news-events/) | Current list includes Nov3/4 and Dec5 publication dates; stale localhost/2025 holiday template persists. Append new observation rather than overwrite producer history. No workshop fixture date/venue verified. |
| 07c EXP07C-003 [Ladies First](https://www.bmt.go.tz/programs/ladies-first) | Exact URL now inaccessible. Search returns a different /pages/ endpoint, retained search-only. No alias/redirect, September timestamp or next edition verified. |
| 07c EXP07C-001 [Tanzania para](https://tanzaniaparalympic.or.tz/) | Coming-soon placeholder corroborated; self-description does not independently authenticate this domain. No calendar. |

Required correction: **car07b-11** raw `http://www.netballbarbados.com` normalizes to `http://www.netballbarbados.com/`. Its normalized source ID is `atlas-url-0fde7197837e2be10cb3`, not stored `atlas-url-98912a1eae49d428f0fe`. Retain raw provenance and derive ID through the shared function before indexing. Do not merge HTTP/HTTPS or claim a verified redirect.

Recommended consolidation hardening: 07c JSON explicitly sets production false but lacks separate import/publication boolean keys; its narrative holds publication. Materialize both false in consolidation. No true eligibility or coverage flags found. Unopened, partial, PDF-contents-only, search-only and failure tiers are appropriately separated. Future competition arrays remain empty; Jamaican youth programme remains held outside fixtures. No current source authority was established for all40 rows by this six-page sample. No producer files or index/ledger changed.

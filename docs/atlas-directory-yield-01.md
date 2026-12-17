# Atlas S04 directory yield pilot 01

Checked 17 December 2026. Local research only; production eligibility remains false. This measures manual navigation yield, not permission to extract a directory or proof of active fixtures.

The original Phase3 paired CSV has **301 sport/directory observations across 11 directory URLs**. It is evidence of listed sport presence, not 301 feeds. The selected two already exist in the reconciled source registry. No registry or database entries were added.

| Directory | Existing original / reconciled ID | Original paired rows | Current rendered navigation |
|---|---|---:|---|
| [Guam GNOC members](https://www.guamnoc.org/sports-noc-members) | P3-SRC-0177 / atlas-url-df01a1c31d939dc49f36 | 25 | 27 member entries linking to 27 internal profiles |
| [Zambia NOC affiliates](https://www.nocz.org/affiliates) | P3-SRC-0018 / atlas-url-6dc4431b666941908494 | 30 | 30 label rows; 29 distinct labels; 27 linked rows using 25 distinct rendered destinations; 3 unlinked |

Guam's larger member count does not prove two additional sports: its categories include university sport. Zambia repeats Volleyball. Its second Volleyball destination is also used for Squash and Martial Arts: [shared Facebook destination](https://web.facebook.com/profile.php?id=100063477953953). Those labels cannot become three independent official sources without resolving the mismatch. Row counts and target counts must remain separate.

## Ten member-link sample

Selected five per directory to mix niche and familiar activities and different target types. The JSON retains every actual target URL and source-ID join. Guam sample: archery, cycling, dragon boat, kayak/canoe and triathlon. All five resolve to readable GNOC contact profiles; none exposed a competition or calendar destination in rendered navigation. A contact email domain was not promoted to a verified website.

Zambia sample: athletics, badminton, equestrian, wrestling, baseball/softball. Athletics and badminton lead to inaccessible Facebook pages; wrestling and baseball/softball targets were also inaccessible through the research tool. Inaccessibility does not establish that the organizations or sites are inactive. [ZANEF](https://zanef.com/) was readable and exposed an [official event calendar](https://zanef.com/event-calendar/).

The calendar rendered December 2026, with two distinct past listings appearing on multiple day cells. No future fixture was verified. The calendar's own rolling summary and month display differ in their period, so neither proves complete current coverage. No Google detail links, exports, member records, downloads or previous/next month traversal were used.

## Yield and cost

| Metric | Observed |
|---|---:|
| Core tool URL operations: 2 directory opens + 10 member clicks | 12 |
| Readable pages in that core: 2 directories + 6 targets | 8 |
| Inaccessible sampled targets | 4 |
| Distinct calendar candidates from 10 member links | 1 (10%) |
| Extra calendar validation click | 1 |
| Verified future fixtures | 0 |
| Whole study tool operations including policy checks, failed alternatives and repeats | 36: 32 URL operations + 4 search queries |

These are research-tool requests, not actual HTTP requests or a measured tokens/hour benchmark. A 10-click result was truncated and repeated, so the whole-study count includes that overhead. Ontario and Spain directory alternatives were inaccessible; Philippines was inspected but not selected. This purposive sample is too small for a general yield forecast.

## Policy and duplicate controls

Both selected directory policies remain **unclear**. GNOC reserves rights in its footer; neither bounded site search located applicable site reuse terms. Zambia medical-privacy news is unrelated to reuse permission. The [Guam robots URL](https://guamnoc.org/robots.txt) and [Zambia robots URL](https://www.nocz.org/robots.txt) were inaccessible through the tool; their contents are unknown. A readable page, link or absent policy is not an ingestion or image reuse license. ZANEF reuse permission is unreviewed. No known restricted calendar paths from the separate policy ledger were visited.

All ten normalized sample URLs are distinct. Offline exact URL comparison found no existing target URL match in the 457-URL reconciled registry; the two directory parent IDs match existing rows. This does **not** resolve organization/domain aliases or establish ten new sources: semantic review remains necessary before registration. No event or sport was created. No extracted full directory list is included here.

Reproduce input counts in PowerShell:

```powershell
$pairs = Import-Csv 'C:/Users/azhar/.codex/handoffs/silbo-2026-12-17/master-package/06_SPORTS_ATLAS/phase_3/data/SILBO_V03_DIRECTORY_SPORT_PAIRS.csv'
$pairs.Count
$pairs | Group-Object directory_url | Select-Object Count, Name
```

The JSON's sample URLs can be compared against `sources[].normalized_url` in `docs/data/atlas-sources-reconciled.json`, trimming trailing slash only. This preserves source identity uncertainty instead of creating speculative canonical matches.

Acceptance: bounded two-directory/ten-link navigation and dedup study complete. S04 global directory expansion and permissions clearance remain incomplete. Prioritize calendars with visible current dated entries in a later policy-reviewed pass; keep contact-only directories at lower refresh frequency. Images remain reference-only and display is deferred under the owner's instruction.

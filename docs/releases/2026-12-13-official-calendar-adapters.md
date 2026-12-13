# Official date calendar adapters — 13 December 2026

Two bounded adapters expose attributed factual date ranges as ICS:

- /calendars/diamond-league.ics: 15 meetings from https://www.diamondleague.com/calendar/
- /calendars/australian-tennis-2027.ics: six tournaments from https://ausopen.com/articles/news/australian-summer-tennis-calendar-locked-2027

Both live endpoints returned HTTP 200 with 15/6 all-day events respectively. Australian Open dates include opening week; these are tournament ranges, not individual match or session start times. Source URLs remain on each event, and no source imagery or article text is republished.

Strict season/count/identity parsing fails closed with HTTP 503 if the official pages change shape or cannot be fetched. Each endpoint makes at most one upstream request per six-hour cache miss, with a timeout and size guard; no paid provider is added. Generated events have stable UIDs, all-day dates and exclusive end dates. The endpoints are excluded from indexing. Focused unit tests cover date ranges, folding/escaping, stable identity and malformed source rejection.

Database activation is not complete: source target setup, reviewed all-day ICS ingestion fixes, dry-run acceptance and daily refresh scheduling still need verification. These endpoints alone do not fill the site's tennis/athletics inventory. No claim of full ATP/WTA or match-level coverage.

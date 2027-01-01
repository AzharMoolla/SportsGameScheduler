# Silbo search, league schedules and alerts

January 1, 2027.

## Search priorities

| Priority | Search need | Best page and answer | Acceptance |
| --- | --- | --- | --- |
| 1 | Create a league schedule and tell my team when it plays | Existing Community Schedules with public setup and alert guides | An organizer can enter or import games, check timezone, share the calendar and configure owner alerts. Private pages remain noindex. |
| 2 | Post a tournament schedule from CSV | Tournament import guide, linked from public help and the league guide | Show an example header, match and venue labels, timezone and how to revise a fixture. Describe the current schedule builder accurately. |
| 3 | Get a sports reminder and keep pro and local games together | Public sports alerts guide and calendar guide | Verify paid eligibility, consent, supported browsers and timed-fixture behavior. Guests can download the calendar from a share link. |
| 4 | What time is a niche competition, and where do I watch in my market? | Cleared event guide, relevant sport hub and current fixture | Name edition/date, local and UTC clocks where helpful, timing precision, organizer link and local rights evidence. Publish one guide per coherent question. |
| 5 | How do the rules and competitive format work? | Evergreen sport guide tied to the relevant governing rulebook | Facts and links are present in initial HTML and the hydrated page. Include next schedules after they clear verification. |

DubDubDone’s [search release](https://github.com/AzharMoolla/DubDubDone/commit/651a1b68f9b21a82b3897f3cb4bf553e37d619d7) made an existing resource library discoverable through specific titles, source-backed initial HTML, reciprocal links and sitemap coverage. Silbo applies that pattern to existing sport hubs, public help and articles. Search samples include sports reminder specialists and dedicated bracket generators. Silbo’s first cluster answers how organizers and fans can put local fixtures and followed pro schedules in the same calendar. [Fixture Calendar reminders](https://www.fixturecalendar.com/reminders) · [SchedFlow scheduling tools](https://schedflow.ai/)

Record launch indexability and ability to fetch content before looking for changes in Search Console. Over 28 days, monitor impressions, clicks, indexing and search terms for the eight canonical articles and the two sport hubs. For AI discovery, use a stable set of factual questions and inspect cited URLs. Track actual referral visits when attribution is available. A crawler HTTP pass demonstrates fetchability. Google’s guidance gives priority to useful original content; `llms.txt` is a descriptive public directory. [Google Search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) · [OpenAI crawler guidance](https://developers.openai.com/api/docs/bots)

## Search Console baseline

The January 1 review showed 18 impressions and zero clicks over December 3–30, 2026, with average position 43.3. Three months showed 33 impressions and four clicks. Most visible niche queries were variants of snooker schedules and fixtures. The indexing report updated December 27 listed nine indexed pages, 7,947 discovered but unindexed pages and 1,280 crawled but unindexed pages. Google's last main sitemap read on December 31 succeeded and discovered 9,998 URLs. URL Inspection reported the canonical snooker hub as unknown to Google at baseline.

The site publishes a focused sport-guide sitemap alongside the full schedule sitemap. The smaller file covers publicly supported sport hubs, public help and published articles. Report indexing for that set separately from the large rotating fixture inventory.

## League and tournament maker

1. Confirm the complete organizer path for a season and a CSV tournament, including malformed dates, reschedules, timezone, duplicate imports and privacy. Bring the existing controls and named help pages into the same journey.
2. Design a preview-first round-robin or elimination scheduler that reuses the existing fixture table and manual edit workflow. Start with a competition format, approved participant list, courts, session grid and rest constraints. Preview unpublishable conflicts and stable fixture identity before sign-off. Keep standings and registration as independently scoped work.
3. Extend the owner-managed model to a future invited member flow once roles and consent are defined. Each guest decides whether to accept an invitation and opt into alerts. A public share link alone never gives managed notifications or admin access. Revoking a member’s access must stop pending notices.
4. When a user follows both their own league and a covered competition, use the existing alert settings and one delivery receipt per user, fixture revision, channel and alert intent. Test postponed events, quiet hours, multi-device push and multiple followed players in one game against the normal private access checks.

## Fantasy roster feasibility

Yahoo documents a consented OAuth API for football, baseball, basketball and hockey rosters and player resources. Check current terms, app approval and read permissions before an integration. Sleeper exposes roster/player IDs, but its public API explicitly limits free use to non-commercial purposes. Obtain commercial permission before any use inside Silbo. [Yahoo developer portal](https://sports.yahoo.com/developer/) · [Sleeper API](https://docs.sleeper.com/)

Test the idea with manually selected players or a user-provided roster and existing approved player/fixture data. Match using verified provider player IDs and current team membership. Hold unmatched names, stale team assignments and unconfirmed starts. A team-game alert can say which followed players are rostered for that team; a player-taking-part alert needs a separate verified lineup source. Aggregate several players in the same game into one reminder. A future connection needs opt-in scope, protected tokens, disconnect/delete and cache limits.

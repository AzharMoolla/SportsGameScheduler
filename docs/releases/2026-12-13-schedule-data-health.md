# Schedule accuracy and data-health checkpoint — 13 December 2026

Local implementation; no production release or database modification at this checkpoint.

## Confirmed causes of the owner's missing schedule

The owner has 14 explicit saved event references, of which 13 currently resolve to public events. Keep the unavailable reference: do not silently delete a selection or invent its title/date. Some saved events have finished; some October records still carry `live`. Two golf entries described only as Wednesday were actually in January 2027, with an unconfirmed UTC-midnight placeholder being shown as 7pm on the previous local day.

The old default visibility control hid events more than two hours after their start, including ongoing events. Community events were also removed after three hours before page filters could see them. These were independent causes, not proof that a saved event failed to persist.

## Implemented changes

- My Schedule defaults to All saved with the upcoming-only filter off. Today, Weekend and Next 7 Days use the selected time zone's calendar day, with date-only entries kept on their source date. Full dates include the year. Empty results explain filtering and offer Show all saved events. Ongoing events survive the former two-hour cutoff. Unavailable saved event references appear in Included picks.
- Community history remains available to the same filters. No saved selections were removed by this work.
- Known TheSportsDB date-only session placeholders render as Time TBD in schedules and exports; explicit `starts_at_precision: exact` remains exact, including real midnight starts. The detail read uses the same rule. This is conservative presentation of uncertainty, not independent confirmation of the provider's schedule. Backend feed and alert normalization/backfill remain a coordinated release task.
- Football and other standard event cards have a fixed action column on desktop, wrapping rows on smaller screens, and fixed save-button widths. Final scores live under event details, so varying result text no longer moves the buttons. Fubo badge text contrast was corrected after a live-fixture accessibility check exposed it.
- New visitor broadcast-region suggestions use a small reviewed time-zone map before locale region; locale scripts such as Hant are not treated as country codes. Persisted preferences win. This is a suggestion, not GPS location. Region remains manually selectable and distinct from the display time zone. Existing US choices on Toronto accounts are not silently overwritten.

## Deterministic monitoring

Run `npm run operations:run -- --health-only` to audit public fixtures using the existing publishable key and RLS. It reads a bounded 30-day archive/180-day future window plus undated/live records, paginated at 500 with a 30,000-record cap and request timeouts. It projects time precision instead of downloading full provider metadata. No fan identity, private tables, model calls or additional provider API calls are used.

Reports: `.cache/operations/data-health.json`, `.cache/operations/data-health.md`, and `.cache/operations/latest.json`. The ordinary operations command runs the audit first and exits nonzero before promotional generation on data errors. The six-hour GitHub workflow retains reports on failure; its existing activation flag is still off. This is prepared and locally exercised, not active unattended monitoring.

Checks: invalid/missing confirmed timestamps; date-only values stored as exact; live flags older than seven days; finished events in the future; per-fixture freshness for the next 30 days; duplicate candidates grouped by reviewed canonical league, normalized title and absolute start. Twelve-hour freshness is a warning; 48 hours is an error. These thresholds are an operating policy, not a customer SLA. Duplicate candidates block promotion pending review and are never automatically merged.

Baseline at **2026-12-13 05:33:57 UTC**, 23,069 public fixtures:

| Finding | Count | Treatment |
| --- | ---: | --- |
| Date-only stored as exact | 193 | Error; conservative UI rendering prepared, backend correction outstanding |
| Live flags older than seven days | 29 | Error; bounded discovery prepared, provider reconciliation outstanding |
| Possible duplicate groups | 494 | Review required; not 494 proven duplicates |
| Upcoming events not checked in 12 hours | 1,376 | Warning; none exceeded 48 hours in this window |

The wider audit window differs from the earlier next-fixture duplicate review. Do not compare these totals as a change in incident count. No findings were erased or baselined away to obtain a pass.

Production cron invocations and provider run records were read. All latest cron launches succeeded; TheSportsDB runs report `stopped: budget`. Targets are rotating, with some 24-hour-plus delta cursors; increasing the call budget without an allowance review is not authorized. A successful cron launch or one freshly checked fixture cannot establish full freshness. Public inventory currently has zero upcoming tennis/athletics/cycling/Olympic fixtures; seasonal explanations require source checks and visible coverage disclosure, not fabricated fixtures.

## Release boundary and remaining acceptance

The concrete first release is the tested frontend/Worker build containing schedule visibility, date precision, action alignment and region suggestions, alongside the prior readiness changes documented on 12 December. This does not apply either staged database migration, grant QA entitlements, enable checkout or post on social accounts. Deployment requires owner confirmation under project playbook section 1.4.

Then resolve event identities with a reviewed redirect/alias mapping, preserving follows, historical calendar UIDs and queued alert deduplication. Rehearse schema/provider/feed/notification changes together and validate the saved owner examples. Restore coverage must include Auth and a real isolated restore, not just a successful encrypted export.

Email testing is still pending. The owner's signed-in account is free and cannot access managed alerts; existing Fan gates must not be bypassed by inserting a fictitious Stripe subscription. Prepare a separately scoped owner-only QA entitlement or isolated paid test environment before queue tests. Real acceptance must check reminder/change/cancellation/TBD behavior, inbox rendering, timing, deduplication, opt-out, entitlement revocation and visible device push. No new email, charge or public social post was sent in this checkpoint.

Local preview: `http://127.0.0.1:5173/sports/football` (dev server must remain running). It uses live public data and intentionally still exposes unresolved duplicate fixtures.

## Verification

- Lint, TypeScript and 224 unit tests pass.
- 22 focused desktop/mobile schedule, export, community, calendar-gate and navigation checks pass. Eight loaded soccer/motorsport contrast checks pass after the Fubo contrast correction.
- Normal production build, including strict live inventory checks, passes; 744 SEO routes generated. Inventory success is not a data-accuracy pass: the new audit correctly exits 1 on the findings above.
- Wrangler deploy dry-run passes against the final build. No Worker upload, function deployment, migration, billing change or workflow activation was performed.
- The football action layout was inspected in the in-app browser against live public fixtures; action columns align even with final scores of different lengths. Synthetic range tests cover January versus December, date-only previous-day shifts, ongoing games past two hours, orphaned saved IDs and DST boundaries. These are not independent verification of provider schedules or physical location.

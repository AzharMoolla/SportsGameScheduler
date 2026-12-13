# Live release and notification acceptance — 13 December 2026

The owner authorized deployment, six-hour monitoring, continued data repairs and alert testing. This checkpoint supersedes the local-only status in the earlier 13 December report. All times below are UTC unless labelled Toronto.

## Released and verified

- Frontend/Worker `6d2436e` deployed to both Silbo domains as version `0d9dfcb3-e647-46fc-a98f-993e367fe3d8`. The signed-in owner browser confirmed All saved, full January dates, Time TBD, the unavailable saved reference, and a December 13 date-only fixture in Today.
- Fast-forwarded GitHub main to `6d2436e`. CI run [49072893039](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/49072893039) succeeded. The six-hour operations flag is true. Its first real run [49072902588](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/49072902588) failed on the known fixture findings and retained its JSON/Markdown artifacts. Promotion correctly stopped. This is active monitoring, not a healthy-data certification.
- Rolled-back rehearsal, captured original rows under ignored `.cache/rollbacks/`, then applied `legacy_session_time_precision`: 193 legacy unconfirmed session/tour midnight values now carry date precision and TBD. Source dates, event IDs and explicit exact starts were preserved. This is acknowledgement of uncertainty, not independent verification of provider kickoffs.
- Notifications v16, calendar-feed v14, provider-hydrate v20 and provider-hydrate-apisports v15 are active. Original function source bundles are retained locally under ignored `.cache/rollbacks/` for recovery. Existing JWT/custom-auth modes were preserved. No API keys were printed or changed.
- Channel-code chips were removed from notification HTML and generated auth templates at the owner's request. The later delivered time-confirmation, watch-update and cancellation emails have no CH·S chip. Historical received messages are immutable. Auth template files are regenerated locally; this does not claim the live Supabase Auth template settings were replaced.

## Real inbox and calendar evidence

Private owner-only QA league; public sharing remained off. A separate private operational access table allows administrative QA grants for at most two hours, with no client privileges and no fictitious Stripe subscription. Grant/other-user isolation/revocation/expiry checks passed in a rolled-back transaction before migration. The test grant expires at 07:45 UTC and must be explicitly revoked during cleanup.

Eight email kinds reached the owner's Gmail inbox and were read through the logged-in browser: reminder, new event, time change, venue change, participant update, time confirmed, watch-info update and cancellation. The watch-info case used an explicitly synthetic private change-log fixture; it is not evidence that a provider's public broadcast rights were independently confirmed.

The reminder was scheduled for 05:50:00 and recorded sent at 05:50:03.845; Gmail showed 12:50 AM Toronto for a 1:50 AM EST test start. Date, timezone, competition and venue were visible. The owner reviewed the actual Gmail design. Yellow highlighting came from Gmail's search keyword; removing that keyword removed the highlight without changing email HTML.

Clicked View event, Add to calendar and Manage or stop alerts. Destinations opened successfully. Google Calendar prefilled Dec 14, 6–8 PM Toronto, matching the original email snapshot; its draft was left unsaved. The underlying event was subsequently edited, so that old snapshot is intentionally not a live subscription. The private editor initially showed an older cached copy: this exposed the additional concurrency fix below.

A separate revocable QA feed returned HTTP 200, three events, UTC 23:30 for the timed fixture, and `DTSTART;VALUE=DATE:20270107` for unconfirmed January golf. Cancellation preserved the event UID, advanced SEQUENCE from 4 to 5 and removed VALARM. This verifies the feed response, not Google/Apple/Outlook's later polling.

Owner email opt-out was saved through the UI. A subsequent qualifying private venue change materialized zero deliveries. Another dispatch returned zero claimed/sent, so completed alerts were not replayed. Eight email deliveries remained the inbox total at that checkpoint.

Device push registration succeeded. The push service accepted one encrypted QA reminder and the worker marked it sent. **Visible OS receipt remains unconfirmed**: the owner was not watching the browser and did not notice it. This was direct Silbo push, not Google Calendar. Do not claim supported-device physical acceptance passed.

## Further fixes prepared during acceptance

- Community editor now always loads the account copy before editing, including when a device cache exists. Concurrent saves compare the server revision, queued local writes use the revision returned by their predecessor, and stale writes report a conflict instead of unconditionally overwriting newer account data. A server trigger advances the revision on every update. Its transaction rehearsal rejected a second stale save and confirmed rollback; the migration is applied. Live browser acceptance passed after frontend deployment: a newer account edit was preserved, the stale browser save reported a conflict, and reloading showed the newer value.
- API-Sports previously recorded freshness only when scores/status changed. It now records actual observations for unchanged matched games without increasing calendar revisions. Cached replay carries its original source observation time rather than pretending it fetched live data. A bounded cache replay completed with zero creates/updates and no external provider calls. Final guard additions also prevent an older cache from lowering a newer check time or replacing newer results; the final guarded bundle is deployed as API-Sports function v16.
- Verification: 226 unit tests, lint, TypeScript and normal strict-inventory production build pass; six Deno ingestion/normalization tests pass. Twenty focused desktop/mobile email/workflow checks pass. The final frontend build passes Wrangler dry-run. Frontend a98d27e was deployed as Worker version 819cdfff-be20-4ee9-8076-1c1c56e36a41. With explicit owner approval, today’s QA league and its two events were deleted, its alert preferences removed, its entitlement revoked, and its feed deactivated (now HTTP 404). Fourteen real follows and the older private league remain.

## Still open

After precision correction, the audit has 29 stale live records (all API-Sports: 17 baseball, 7 hockey, 5 rugby) and 494 duplicate candidates: 70 NFL, 189 basketball, 222 hockey cross-provider groups, 12 esports placeholder groups and one soccer group. The esports examples include separate provider IDs with generic TBD names: do not automatically merge them. Historical API-Sports reads are outside the existing near-term free access window; do not buy another plan or invent final statuses to silence this audit.

The two older staged migrations (league identities and midnight/retention cleanup) are not applied. The new precision migration is narrower in its time window and separate from destructive change-log pruning. Do not blindly run all pending migrations. Event identity work must preserve saved references, old feed UIDs and notification deduplication.

Complete recovery including Auth and an isolated restore, tax/release decisions, final paid lifecycle verification and physical push receipt remain launch gates. Checkout stays disabled.

Owner decisions: launch without SMS; Fan currently promises email, opt-in push and live calendar sync. SMS would need a separately reviewed provider/cost/consent design and can be reconsidered as a capped add-on. X should be a separate Silbo identity; the owner is handling signup. support@silbosports.com and privacy@silbosports.com had verified forwarding in the prior setup; no new forwarding test was sent in this checkpoint. Build on the existing deterministic bot only after data reliability; no X account credentials, Postiz deployment or public posts were introduced here.

## Shared controls and motion

Native semantic checkboxes now use the Silbo palette and a 140–180 ms checkmark transition, with keyboard focus, disabled, indeterminate and forced-colour states retained. Shared dialogs and popovers enter gently over 180 ms; reduced-motion disables both effects. Alert card radii use a 20 px outer curve, 12 px inset and 8 px inner curve; the page heading uses a restrained 1.618–2.618 rem responsive scale. Local visual review checked keyboard selection and focus, panel bounds and reduced-motion cancellation.

Validation: 226 unit tests, TypeScript, lint and strict-inventory production build pass. Focused desktop/mobile checks: 31 passed, one tablet-only case skipped on mobile. The previous remote CI run timed out while testing seven routes inside one 30-second test; these routes now have separate tests with the same assertions and timeout. Remote CI 49077126567 passed the full desktop suite and strict-inventory build. Shared-control release be0a528 is live as Worker 4525106b-d90d-445d-bf44-7c8d5441ffca; live checks confirmed the green custom checkmark and reduced-motion cancellation. Latest public health scan: 23,068 fixtures, 867 twelve-hour freshness warnings, 29 stale-live errors and 494 duplicate candidates. Precision errors remain zero. These findings still block automatic promotion; build inventory checks passing do not clear the health audit.

## Open-tab deployment recovery and homepage readability

The owner reproduced an import failure after deployment: `/assets/Explore-CfChi5CP.js` returned SPA HTML with status 200. The Worker now returns an uncached 404 for missing JS/CSS instead of caching HTML at a script URL. HTML revalidates; valid fingerprinted assets retain immutable caching. Builds preserve the two previous local output generations, verified through four real Vite builds with byte comparisons and pruning. A clean build environment has no previous output to retain; older failures still use the new route recovery screen, which offers an explicit reload without clearing local state or automatically discarding an unsaved form. Tabs running code from before this fix need one refresh. No forced reload loop or private-state reset was added.

The homepage introduction is shorter, its three steps use matching cards, and the four common answers are native keyboard-accessible accordions on desktop and mobile. Full guides remain linked and available. Both widths were visually reviewed without horizontal overflow.

Validation: 229 unit tests pass, including asset response/cache checks and actual build retention. The recovery and homepage keyboard tests pass on desktop/mobile; the combined motion/recovery suite passed 23 checks with one tablet-only skip on mobile. Fresh production deployment and remote CI are tracked in the follow-up checkpoint.

A further read-only review found no same-title/start/sport counterpart or cached finished status for any of the 29 stale live records. They require an authoritative historical source; stored partial scores are not evidence of a final result. No statuses were invented to clear monitoring.

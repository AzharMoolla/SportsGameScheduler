# Backend and automation untangle decisions

Scope: today's Buffer publishing, schedule-source monitoring, refresh-priority and undeployed Discord additions. Shared site/design files are excluded because the owner's Design Workshop is changing them concurrently. Owner selected both optional comment and test cleanup. Preserve billing/notification/data behavior and existing approved budgets.

## Destination configuration belongs to the publisher

- Hidden link: CLI and Buffer client both resolve platform/environment channel IDs; changing supported destinations requires synchronized edits.
- Hidden link: direct CLI Buffer runs inherit the legacy Postiz ledger unless an environment override happens to be set. Workflow isolation does not protect manual commands.
- Fix: Buffer owns target construction and a deterministic platform-specific default ledger name; CLI delegates target construction while preserving explicit workflow state overrides and legacy Postiz state.

## Every HTTP response shares one cost/backoff policy

- Hidden link: 429/503 Retry-After handling exists only for destination responses, even though robots responses consume the same host budget and can request a pause too.
- Hidden link: daily/run/byte/time limits are copied through crawler execution, catalog text and summaries. They must change together.
- Fix: common request boundary applies host backoff; one exported policy feeds execution and generated reporting. Keep robots-before-page, manual redirects, fail-closed missing state, per-host fairness and bounded bodies as intentional safeguards.
- Special case retained: state written by the first release lacks a daily counter; conservatively count two requests per same-day observation when upgrading it. Do not reset its budget and recrawl.

## Registry and retained state must be explicit valid inputs

- Hidden assumption: malformed cadence values can evade a numeric comparison and corrupt next-check calculations.
- Special case: an empty robots user-agent token can accidentally match every crawler and override the wildcard group.
- Fix: reject invalid cadence/counter inputs before HTTP, ignore empty agent tokens, and exercise the relevant network behavior in regression tests.

## Keep useful domain boundaries

- Source-watch pure logic already receives registry/state/fetcher/time explicitly. Its short CLI owns file IO and artifacts; no speculative framework or dependency needed.
- Refresh-priority is a pure shared ordering function, preserving actual provider reads, the existing 80-change bound and partial cursor behavior. Keep it separate from ingestion persistence.
- Discord's signed-request/ephemeral-response adapter is standalone and undeployed; do not wire it into the site or create an app without the planned installation work.
- Ambiguous publishing responses remain quarantined. GitHub cache remains insufficient for unattended public publishing; this review must not erase that limitation or activate posting.
- Graphics remain delivery-test assets until the Design Workshop returns the user-requested reusable template kit.

## Validation and optional cleanup

Inspect comments and tests only within this scope. Remove comments that merely restate code; keep documented external limits, security constraints and reasons for quarantining ambiguous writes. Preserve behavioral tests for wrong-account refusal, partial/ambiguous writes, local dates, CTA retention, robots, cost budgets and fixture priority. Reviewer findings and final checks are recorded at closeout.

## Review findings resolved

- Roundup display deduplication no longer uses the ten-day correction/reschedule identity; exact start identity preserves consecutive rematches while collapsing cross-provider copies. The detector's correction identity remains intact.
- Required key expiry/output configuration is validated before account discovery, rather than allowing missing expiry or making wasted reads before noticing missing output.
- Event captions/targets are constructed once for both quota gates and the actual write.
- Weekly/monthly label years now use the same ET zone as their displayed dates across New Year.
- Robots groups now honor longest matching agent specificity; a broader allow group cannot override a precise deny group. Empty agent tokens do not become universal matches.
- Discord caps request wire bytes while streaming, before decoding or signature verification; oversized declared lengths and multibyte bodies cannot bypass a character count.
- Removed stale voice-lock/redundant implementation comments and an unused test request accumulator. Existing behavioral tests remain useful; none deleted merely to reduce count. Private-host tests now exercise HTTPS loopback/localhost directly.
- Intentional operational limit: GitHub cache upload follows each completed run. A killed runner can lose the latest daily counter checkpoint. Document this rather than add a new durable database/billing system for a 24-request public-page watcher; manually reconcile interrupted runs before retrying. Public posting remains off and requires stronger delivery reconciliation separately.

Both independent read-only reviewers cleared the second scoped pass. They found no remaining worthwhile structural/functional issues after these corrections and documented limits. Local full suite: 295 passing tests; lint, application TypeScript, standalone Discord TypeScript and provider Deno checks pass. A final focused timezone assertion covers ET New Year rollover. No shared design/UI changes or new dependencies.

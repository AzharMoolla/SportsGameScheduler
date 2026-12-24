# Unresolved games and recovery-alert reliability

The 21 December operations and social failures had one hard blocker: a 13 December
API-Sports baseball game remained live after its provider's yesterday/today/tomorrow
refresh window closed. Refresh crons were running; there was no older-game repair path.
The old backup alert claim also allowed hourly reminders and separate failed/stale emails.

API-Sports hydration now claims up to four old public, non-custom, canonical events
from a private recovery queue. It requests exact game IDs under the existing budget.
Only one matching, explicitly terminal provider observation can update the existing
event/result. IDs are preserved; no replacement events or inferred finals are created.
Raw confirmed evidence is updated alongside the result. Transport errors retry after
six hours, repeated unknowns daily, and plan/access rejection weekly. Leases expire
after three minutes; ordinary provider updates can resolve queue entries independently.
The existing eight-batch ceiling bounds recovery plus normal calls at 56 requests per
endpoint/day, below the provider's [100-request free allowance](https://api-sports.io/sports/baseball).

If no result can be confirmed, source freshness is not advanced. Public metadata marks
the result unconfirmed and records a retry deadline; the existing status label reflects
that immediately. Health keeps it visible as quarantine. Unmanaged stale flags and
retries overdue by more than 48 hours remain errors; current-feed outage/duplicate
checks remain intact. This is explicit uncertainty, not completion credit or hidden data.

The recovery gateway now examines every R2 listing page. Backup email claims group
failed/stale reports into one incident, allow at most one reminder per 24 hours, reuse
both message and idempotency key on transport retry, and send one recovery notice.
The private recovery workflow gains four daily retry opportunities (04:17/10:17/16:17/
22:17 UTC) while preflight still caps dumps at one immutable daily set. About 60 extra
metadata-only jobs/month are expected; no new service or billing setting is enabled.
Every run verifies freshness and clears recovered warnings, even if upload was skipped.
[GitHub schedules can be delayed or dropped](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule);
these are retry opportunities, not exact-time execution guarantees.

Local validation: lint, TypeScript, 326 unit tests and 123 desktop browser tests/one
intentional skip passed before release. Deno checks both changed functions. A local
Postgres Docker fixture verifies private queue grants, exact identities, lease exclusion,
null/replayed leases, retry delays, retained source timestamps and daily incident grouping.
An additional transient-provider regression was checked after the full browser gate.

Rollout requires the two migrations, API-Sports/recovery-alert functions, recovery gateway,
frontend status propagation and private backup workflow together. Production receipts
will be attached to the release PR after deployment; local checks alone do not establish
successful provider backfill, scheduled recovery, fresh backup or a restore rehearsal.

# 26 December stability follow-up

The December 24 release was live at the start of this review. The previous baseball blocker
had a confirmed final, all hydration crons had succeeded over the prior day, and the 69
TheSportsDB targets had no due check more than 12 hours late. Both social destinations had
confirmed December 25 delivery in the ledger. Published calendar sources checked their
individual due dates. Four manual trial calendars had no weekly cron and remain manual.

## Changes and production checks

- [PR 17](https://github.com/AzharMoolla/SportsGameScheduler/pull/17) reuses a single,
  posting-window health report per social slot. The [hosted dry run](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/51920000153)
  read 385 public fixtures once and rendered seven eligible fixtures for both destinations.
  A previous full scan read 22,196 rows. Confirmed Toronto-date deliveries skip Supabase
  reads on the retry slot. The full operations audit retains its historical window.
- The live API-Sports backlog was 81 pending records. The updated queue gives live events,
  first attempts and recent games priority. An older scheduled listing stops using quota
  after repeated unknown results or after 45 days. A production run used four lookups,
  confirmed two results and kept two unconfirmed with retry state.
- The verified Australian NBL provider ID is 4434. The existing EuroCup target retains ID
  4547 and its data. The deployed worker v30 refreshed NBL with three provider calls,
  resulting in 90 public records, 63 upcoming. See [NBL](https://www.thesportsdb.com/season/4434/2026-2027)
  and [EuroCup](https://www.thesportsdb.com/league/4547-EuroCup-Basketball).
- The first post-release operations check passed on 22,509 public source rows with zero
  upcoming duplicate groups. Four stale listings remained: three next-season PGA rounds
  and one impossible NFL pairing. The follow-up adds a separate due time for next-season
  endpoints with faster checks when fixtures approach. A migration holds the NFL source
  placeholder while preserving its ID. The worker can restore that same record if it gets
  distinct, identified opponents from the provider. Existing venues skip redundant writes.
- The deployed worker v31 processed the 109-item PGA season payload and advanced its next
  check by 24 hours. The payload omitted the first three American Express rounds. The
  [PGA Tour schedule](https://internationalmedia.pgatour.com/uploads/other_resources/2027-international-delivery-schedule-12102026.pdf#page=4)
  confirms their dates. The release kept the three original IDs, replaced the old tentative
  times with date-only entries, and saved official source and timing history. The next full
  audit passed on 22,507 rows with zero overdue fixtures and zero upcoming duplicate groups.
- The official calendar importer compares normalized event contents. A new `DTSTAMP` or
  event order does not trigger per-event reads and venue writes. A matching calendar updates
  only observed events still scheduled or underway. Removed entries remain available for
  investigation and their last observation ages normally. Published preview requests leave
  the production fingerprint and refresh cursor untouched.
- Fixture polls resolve known team IDs without rewriting their roster rows. The scheduled
  roster check applies new named team details and preserves known badges and countries when
  the provider omits those fields. These operations use one database request per 200 teams,
  and source-alias lookups only cover fixture IDs missing from the primary event table.
- The latest encrypted [backup run](https://github.com/AzharMoolla/silbo-recovery/actions/runs/51883663895)
  uploaded and checked the daily archive. The first local restore found missing search
  extensions in its bootstrap. Private repo commit `65b37f6` added them, and a second
  restore matched Auth contents, application counts, identity digests and authorized export
  access in a network-isolated Docker container. No backup warning was open at review start.
- Private repo commit `86d5953` checks the archive age before sending an alert for a
  failed attempt. The [hosted run](https://github.com/AzharMoolla/silbo-recovery/actions/runs/51923339189)
  verified the existing immutable archive and suppressed its routine health message. Commit
  `aa69b83` streams a restore into the isolated database and matched the same archive
  without extracting plaintext to the host.

The final [hosted operations run](https://github.com/AzharMoolla/SportsGameScheduler/actions/runs/51923950820)
passed all seven checks and strict live-data verification. The ICS pilot wrote the
expected semantic fingerprint for six Australian tennis entries. The second live call
hit the existing daily cap. Replaying the public feed offline matched the stored
fingerprint after changing stamps and order, and the target kept its regular due time.

Supabase logged 9,107 edge requests for the day ending 26 December at 08:00 UTC.
Request and scanned-row counts can track changes to operational load. Monthly egress needs
the [Supabase usage report](https://supabase.com/docs/guides/platform/manage-your-usage/egress).
The observed count does not establish billing savings.

The follow-up passed lint, TypeScript, Deno, 340 unit checks and 125 desktop checks with
one intentional skip. Both initial migrations and the next-season change also passed a
rolled-back production validation before application. Hosted migration versions are
recorded in the repository filenames.

# Loaded contrast implementation — batch 287

Source is ready for coordinated validation. No tests have run; the lead must freeze all repository writes before browser execution.

The four loaded-fixture cases now install a local fixed clock (13 December 2026, 17:00 UTC) and public REST responses before navigation. Soccer receives Arsenal/Chelsea with nested home/away participants; motorsport receives a Monaco race session. Both fixtures start the following day. Sport-filtered league and upcoming-event reads receive the corresponding rows; recent reads are empty. Other public REST reads are empty, following the installed suite pattern.

The implementation follows the actual `useSportSchedule` sequence: league read, separate upcoming/recent reads, then nested `event_competitors`. Upcoming matching uses the fixed ISO boundary; recent queries cannot receive the future row. Fixtures include the nested league/sport and participant fields consumed by the schedule adapter. Race title grouping follows `raceWeekends.ts`.

Original loaded visibility preconditions, font readiness, full-page Axe assertions, both themes, and independent badge checks remain intact. No production source, dependencies, timeouts, retries or skips changed. The decision receipt is untouched.

Limits: mocked public reads do not verify live availability or RLS. Optional public data and motorsport participants are empty. The exact upcoming boundary should be maintained alongside future query changes. Artwork can leave automated contrast results incomplete; this is not AA certification. No points earned before verification.

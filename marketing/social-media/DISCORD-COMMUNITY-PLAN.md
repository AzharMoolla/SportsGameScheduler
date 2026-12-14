# Silbo community league direction

Owner wants an installable sports utility that helps communities run their own competitions. Current league builder supports teams/players, manually entered or CSV fixtures and explicitly enabled share links. Current bot offers /leagues as a bridge to that builder. It does not yet run registrations, results, standings, brackets or trophies.

## Build order

1. Complete real guild acceptance of free search, secure account linking, existing Fan entitlement and private saved schedules. Add opt-in reminders with durable delivery receipts, rate limits, permission loss handling and cancellation checks before enabling DM/channel delivery.
2. Link one league to a server/channel with both verified Silbo organizer and Discord Manage Server authorization. Server admins must not silently gain private-league access. Organizer controls stay private; publish only explicitly shared information.
3. Expiring captain registration links, moderated team approvals, roster limits, duplicate prevention and closed-registration behavior. Joining a team does not confer organizer access. Avoid unnecessary birth dates, addresses or real names.
4. Round-robin generation with approved dates, timezone, venues, rest constraints and blackout dates. Preview conflicts and changes before publishing. One canonical website schedule/calendar feed, with Discord as another interface. Never invent availability or kickoff time.
5. /result proposals with opponent confirmation or organizer approval, audit history and correction path. Sport-specific scoring/tiebreaks, forfeits, draws, postponements and points deductions before standings or playoff qualification become authoritative.
6. Knockouts, seeding and trophy history from approved results and published rules. Disputed results never silently crown a champion. Optional season/competition trophy cards reuse the approved design kit.

## Growth and packaging hypotheses

Captains share registration links; players visit schedules and save fixtures. Useful upcoming-game posts link to canonical matches. Organizers share weekly standings/completion cards. Pilot with a small invited group; measure retained servers, repeat commands, completed registrations and schedules. Do not promise traction.

Free search stays useful. Existing individual Fan covers personal benefits across website/Discord. A separate proposed server/organizer plan could cover multiple league feeds, scheduled announcements and larger competitions with its own entitlement scope. One individual subscription must not unlock unlimited server broadcasts. No new price/charge before complete feature set, cost review and owner approval. Recheck Canada's native Premium Apps eligibility and supported-offering parity before server monetization.

Slash commands/buttons, opt-in channels and viewer-local timestamps. No unsolicited DMs, mass mentions, conversation scraping or administrator permission. Bound messages, database reads, queue size and jobs; handle removal, blocked DMs, disabled sharing and expiry. Preserve exports/ownership recovery if Discord is unavailable. Evaluate permissively licensed scheduling libraries against actual competition rules before adding dependencies.

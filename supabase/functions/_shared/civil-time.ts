// Alberta stopped changing its clocks on November 1, 2026.
// https://www.alberta.ca/albertas-new-time-system-abt
const albertaTransition = Date.parse('2026-11-01T08:00:00Z')
const albertaZones = new Set(['America/Edmonton', 'Canada/Mountain'])
const runtimeHasAlbertaTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Edmonton',
  timeZoneName: 'shortOffset',
}).formatToParts(albertaTransition + 3600_000).some(part =>
  part.type === 'timeZoneName' && part.value === 'GMT-6'
)

export function effectiveTimeZone(timeZone: string, instant: Date | number): string {
  return !runtimeHasAlbertaTime && albertaZones.has(timeZone) && Number(instant) >= albertaTransition
    ? 'Etc/GMT+6'
    : timeZone
}

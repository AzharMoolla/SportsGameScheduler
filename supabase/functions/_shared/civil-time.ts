const fixedOffsets = [
  // https://www.alberta.ca/albertas-new-time-system-abt
  { names: ['America/Edmonton', 'Canada/Mountain'], from: '2026-11-01T08:00:00Z', hoursBehindUtc: 6 },
  // https://news.gov.bc.ca/releases/2026CITZ0009-001073
  { names: ['America/Vancouver', 'Canada/Pacific'], from: '2026-11-01T09:00:00Z', hoursBehindUtc: 7 },
].map(({ names, from, hoursBehindUtc }) => {
  const transition = Date.parse(from)
  const runtimeSupportsChange = new Intl.DateTimeFormat('en-US', {
    timeZone: names[0],
    timeZoneName: 'shortOffset',
  }).formatToParts(transition + 3600_000).some(part =>
    part.type === 'timeZoneName' && part.value === `GMT-${hoursBehindUtc}`
  )
  return { names, transition, fixed: `Etc/GMT+${hoursBehindUtc}`, runtimeSupportsChange }
})

export function effectiveTimeZone(timeZone: string, instant: Date | number): string {
  const rule = fixedOffsets.find(candidate => candidate.names.includes(timeZone))
  return rule && !rule.runtimeSupportsChange && Number(instant) >= rule.transition ? rule.fixed : timeZone
}

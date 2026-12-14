// The same factual schema is used by the browser, static build and edge renderer.
// No estimated end times, invented ticket offers or fallback organizer identities.
export type SportsEventFacts = {
  id: string; title: string; startsAt: string; startsAtTbd?: boolean | null
  status?: string | null; leagueId?: string | null; leagueName?: string | null
  venue?: string | null; venueCity?: string | null; venueCountry?: string | null
  competitors?: Array<{ name: string; kind?: string | null }>
}
export function sportsEventSchema(event: SportsEventFacts, origin = 'https://silbosports.com') {
  const start = new Date(event.startsAt)
  if (!Number.isFinite(start.getTime()) || event.status === 'finished') return null
  const names = event.title.split(/\s+(?:vs\.?|versus|v\.?)\s+/i).map(name => name.trim())
  const placeholder = /^(?:tbd|tbc|unknown|[1-4][A-L](?:\/[A-L])*|[WL]\d{1,3})$/i
  const inferred = names.length === 2 && names.every(name => name && !placeholder.test(name))
    ? names.map(name => ({ name, kind: 'team' })) : []
  const competitors = event.competitors?.filter(item => item.name.trim() && !placeholder.test(item.name.trim())) ?? []
  const performers = (competitors.length ? competitors : inferred).map(item => ({
    '@type': item.kind === 'person' ? 'Person' : 'PerformingGroup', name: item.name,
  }))
  if (!(event.venueCity || event.venueCountry) || !performers.length) return null
  const description = [event.title, event.leagueName ? `in ${event.leagueName}` : '', event.venue ? `at ${event.venue}` : ''].filter(Boolean).join(' ')
  return {
    '@context': 'https://schema.org', '@type': 'SportsEvent',
    name: event.title, description: `${description}. See the start time in your local timezone, find where to watch, and add it to your calendar with Silbo Sports.`,
    image: [`${origin}/previews/programme-1/events/${event.id}.png`],
    startDate: event.startsAtTbd ? start.toISOString().slice(0, 10) : start.toISOString(),
    eventStatus: `https://schema.org/${event.status === 'cancelled' ? 'EventCancelled' : event.status === 'postponed' ? 'EventPostponed' : 'EventScheduled'}`,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place', name: event.venue || event.venueCity || event.venueCountry,
      ...(event.venueCity || event.venueCountry ? { address: { '@type': 'PostalAddress', ...(event.venueCity ? { addressLocality: event.venueCity } : {}), ...(event.venueCountry ? { addressCountry: event.venueCountry } : {}) } } : {}),
    },
    performer: performers,
    competitor: performers.map(item => ({ ...item, '@type': item['@type'] === 'Person' ? 'Person' : 'SportsTeam' })),
    ...(event.leagueName ? { organizer: { '@type': 'Organization', name: event.leagueName, ...(event.leagueId ? { url: `${origin}/leagues/${event.leagueId}` } : {}) } } : {}),
    url: `${origin}/events/${event.id}`,
  }
}

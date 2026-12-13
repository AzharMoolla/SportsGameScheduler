import { sportsEventSchema } from '../../supabase/functions/_shared/sports-event'
export type StructuredEventInput = {
  id: string; title: string; startsAt: Date; startsAtTbd?: boolean | null
  status?: string | null; sportKey?: string | null; leagueId?: string | null
  leagueName?: string | null; venue?: string | null; venueCity?: string | null
  venueCountry?: string | null; competitors?: Array<{name:string;kind?:string|null}>
}
export function eventDescription(event: StructuredEventInput) {
  const parts=[event.title,event.leagueName?`in ${event.leagueName}`:null,event.venue?`at ${event.venue}`:null].filter(Boolean)
  return `${parts.join(' ')}. See the start time in your local timezone, find where to watch, and add it to your calendar with Silbo Sports.`
}
export function eventStructuredData(event: StructuredEventInput) {
  if(!Number.isFinite(event.startsAt.getTime()))return null
  return sportsEventSchema({...event,startsAt:event.startsAt.toISOString()})
}

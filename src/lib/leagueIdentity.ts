import { canonicalFollow as canonicalLeagueFollow } from '../../supabase/functions/_shared/league-identity'
import { canonicalEventId } from './eventIdentity'
export { canonicalLeagueId, expandLeagueIds, LEAGUE_ALIASES } from '../../supabase/functions/_shared/league-identity'
export function canonicalFollow<T extends { targetType: string; targetId: string }>(follow: T): T {
  return follow.targetType === 'event' ? { ...follow, targetId: canonicalEventId(follow.targetId) } : canonicalLeagueFollow(follow)
}

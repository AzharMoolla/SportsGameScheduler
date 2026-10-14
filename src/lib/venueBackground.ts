export type VenueBackgroundId = '02' | '04' | '05' | '06'

/** Page roles select artwork independently of surface mode or a development preview query. */
export function venueBackgroundForPath(pathname: string, sportKey?: string): VenueBackgroundId {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/') return '02'
  if (/^\/sports\/(combat|combat_sports|ufc|boxing|mma)(\/|$)/.test(path) || sportKey === 'combat') return '05'
  if (path === '/my-schedule' || path === '/calendar' || path === '/exports' || path.startsWith('/settings/') || path === '/account' || path === '/admin' || path === '/privacy' || path === '/terms') return '06'
  return '04'
}

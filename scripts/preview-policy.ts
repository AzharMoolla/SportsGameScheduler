export const previewRoot = '/previews/programme-1'
export const sportPosters: Record<string, [string, string, number]> = {
  soccer: ['Soccer', '#83cdaf', .52],
  basketball: ['Basketball', '#ffa94d', .45],
  football: ['American Football', '#ff8a5b', .66],
  hockey: ['Hockey', '#70e2ff', .43],
  tennis: ['Tennis', '#d8ff49', .38],
  golf: ['Golf', '#8affc1', .48],
  motorsport: ['Motorsport', '#ff805b', .45],
  combat: ['Combat Sports', '#ff96cf', .54],
  track: ['Track & Field', '#ffdc38', .72],
  olympic: ['Olympic Sports', '#a0baff', .47],
  baseball: ['Baseball', '#ff805b', .27],
  cricket: ['Cricket', '#ffcf78', .51],
  rugby: ['Rugby', '#ff9276', .57],
  volleyball: ['Volleyball', '#94d8fa', .33],
  handball: ['Handball', '#ffd074', .49],
  cycling: ['Cycling', '#ffdc38', .58],
  snooker: ['Snooker', '#83cdaf', .41],
  darts: ['Darts', '#ff987a', .46],
  esports: ['Esports', '#d4adff', .49],
}
export const specialPosters = {
  home: 'Silbo Sports. Every sport, one schedule.',
  schedule: 'My Schedule. Your teams and events in one calendar.',
  community: 'Community leagues. Share your team schedule with Silbo Sports.',
  explore: 'Explore sports schedules on Silbo Sports.',
}
export function previewFor(path: string) {
  const entity = /^\/(events|teams|leagues)\/([\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})$/i.exec(path)
  if (entity) return { image: previewRoot + path + '.png', alt: '' }
  const key = /^\/sports\/([a-z]+)$/.exec(path)?.[1]
  if (key && Object.hasOwn(sportPosters, key)) {
    return { image: previewRoot + '/' + key + '.jpg', alt: sportPosters[key][0] + ' schedule in your local time. Silbo Sports.' }
  }
  const page = /^\/(custom-leagues|s)(?:\/|$)/.test(path) ? 'community'
    : /^\/(my-schedule|calendar|exports)(?:\/|$)/.test(path) ? 'schedule'
    : ['/explore', '/other-sports'].includes(path) ? 'explore' : 'home'
  return { image: previewRoot + '/' + page + '.jpg', alt: specialPosters[page] }
}

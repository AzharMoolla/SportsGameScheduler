const sportAliases = new Map(Object.entries({
  american_football:'football', combat_sports:'combat', athletics:'track', olympic_sports:'olympic',
  nba:'basketball', wnba:'basketball', nhl:'hockey', cfl:'football', mlb:'baseball', f1:'motorsport', ufc:'combat'
}))
export const sportKey = sport => sportAliases.get(sport) ?? sport
const labels = new Map(Object.entries({ football:'American football', track:'Track & field', combat:'Combat sports', olympic:'Olympic sports' }))
export function sportLabel(sport) {
  const key=sportKey(sport)
  if(typeof key!=='string' || !/^[a-z]+(?:[-_][a-z]+)*$/.test(key) || ['custom','other','unknown','multi'].includes(key)) return ''
  return labels.get(key) ?? key[0].toUpperCase()+key.slice(1).replace(/[-_]/g,' ')
}
// Only use supplied short names or explicitly reviewed abbreviations.
const shortLeagues = new Map([
  ['IESF World Championship','IESF'], ['National Basketball Association','NBA'],
  ['National Hockey League','NHL'], ['National Football League','NFL'],
  ['Major League Baseball','MLB'], ['English Premier League','EPL'],
])
export function leagueCode(name) {
  const value=clean(name)
  return shortLeagues.get(value) ?? (/^[A-Z][A-Z0-9]{1,3}$/.test(value) ? value : '')
}
const clean = value => String(value ?? '').normalize('NFC').trim().replace(/\s+/g,' ')

export function eventLabels(event, compact=false) {
  const game=event.sportKey==='esports' ? clean(event.gameName) : ''
  const league=clean(event.leagueName)
  const name=compact ? leagueCode(league)||league : league
  return [...new Set([game,name].filter(Boolean))].join(' · ')
}

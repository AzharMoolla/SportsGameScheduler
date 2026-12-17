// Text remains authoritative; emoji is decoration, never an inferred discipline.
const SPORTS = {
  soccer: ['Soccer','⚽'], basketball: ['Basketball','🏀'], american_football: ['American football','🏈'],
  hockey: ['Hockey','🏒'], baseball: ['Baseball','⚾'], tennis: ['Tennis','🎾'], golf: ['Golf','⛳'],
  motorsport: ['Motorsport','🏁'], combat_sports: ['Combat sports',''], athletics: ['Athletics',''],
  olympic_sports: ['Olympic sports',''], cricket: ['Cricket','🏏'], rugby: ['Rugby','🏉'],
  volleyball: ['Volleyball','🏐'], handball: ['Handball','🤾'], cycling: ['Cycling','🚴'],
  snooker: ['Snooker',''], darts: ['Darts','🎯'], esports: ['Esports','🎮'], boxing: ['Boxing','🥊'],
}
export function cleanSourceText(value) {
  if(typeof value!=='string')return ''
  // Remove line injection and directional controls while preserving local script,
  // accents, case and ordinary joiners. Labels are plain text, never markup.
  return value.normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/g,' ').trim()
}
export function cleanSportLabel(value) {
  return [...cleanSourceText(value)].slice(0,80).join('')
}
export function sportMarker(event={}) {
  const known=SPORTS[event.sportKey]
  const supplied=cleanSportLabel(event.sportName)||cleanSportLabel(event.sportLabel)
  const key=cleanSportLabel(event.sportKey).replace(/[_-]+/g,' ').trim()
  const label=supplied||known?.[0]||key||'Sport'
  // A supplied narrower/different label must not inherit a broad family's icon.
  const emoji=known&&(!supplied||supplied.localeCompare(known[0],undefined,{sensitivity:'accent'})===0)?known[1]:''
  return {label,emoji,text:emoji||label}
}

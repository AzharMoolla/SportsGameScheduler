import { useSyncExternalStore } from 'react'

// Viewer preference only. Never serialize subdivisions into the two-letter profile field.
export const watchCountries = 'AE AR AT AU BE BR CA CH CN DE DK EG ES FI FR GB GH ID IE IN IT JP KE KR LU MA MX NG NL NO NZ PL PT QA RU SA SE TR US ZA'.split(' ')
const storageKey = 'silbo.watch-territory'
const changed = 'silbo:watch-territory'
let memory: string | undefined
function read() {
  let value = memory
  try { value ??= localStorage.getItem(storageKey) ?? '' } catch { /* session only */ }
  return value && (watchCountries.includes(value) || value === 'GB-ENG') ? value : ''
}
function subscribe(update: () => void) {
  window.addEventListener(changed, update)
  window.addEventListener('storage', update)
  return () => {
    window.removeEventListener(changed, update)
    window.removeEventListener('storage', update)
  }
}
export function chooseTerritory(value: string) {
  try {
    if (value) localStorage.setItem(storageKey, value)
    else localStorage.removeItem(storageKey)
    memory = undefined
  } catch { memory = value }
  window.dispatchEvent(new Event(changed))
}
export function useWatchTerritory(defaultRegion?: string | null) {
  const override = useSyncExternalStore(subscribe, read, () => '')
  const territory = override || defaultRegion?.toUpperCase() || ''
  return { override, territory, country: territory === 'GB-ENG' ? 'GB' : territory }
}

// Explicit country sets can share a destination. Without a subdivision, a partial
// exclusion cannot establish UK-wide availability. Empty lists prove no rights.
export function coversViewer(territory: string, included: string[], excluded: string[] = []) {
  const country = territory.split('-')[0]
  return /^[A-Z]{2}$/.test(country) && (included.includes(country) || included.includes(territory))
    && !excluded.some(code => code === territory || code === country || (territory === country && code.startsWith(country + '-')))
}

export function listingLabel(kind: string) {
  switch (kind?.toLowerCase()) {
    case 'announcement': return 'Broadcast announced · playback unconfirmed'
    case 'live': return 'Live broadcast listed'
    case 'replay': return 'Replay listed'
    case 'highlights': return 'Highlights listed'
    default: return 'Channel listing'
  }
}

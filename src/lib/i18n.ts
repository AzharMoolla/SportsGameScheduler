import en from '../locales/en.json'
import fr from '../locales/fr.json'
import es from '../locales/es.json'
import pt from '../locales/pt.json'

export type LocaleCode = 'en' | 'fr' | 'es' | 'pt'

type Messages = Record<string, string>

const english: Messages = en

export const localeOptions: Array<{ code: LocaleCode; label: string; shortLabel: string }> = [
  { code: 'en', label: 'English', shortLabel: 'EN' },
  { code: 'fr', label: 'Français', shortLabel: 'FR' },
  { code: 'es', label: 'Español', shortLabel: 'ES' },
  { code: 'pt', label: 'Português', shortLabel: 'PT' },
]

export const regionOptions = [
  { code: 'US', label: 'United States' },
  { code: 'CA', label: 'Canada' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'IE', label: 'Ireland' },
  { code: 'FR', label: 'France' },
  { code: 'ES', label: 'Spain' },
  { code: 'PT', label: 'Portugal' },
  { code: 'BR', label: 'Brazil' },
  { code: 'MX', label: 'Mexico' },
]

const messages: Record<LocaleCode, Messages> = { en, fr, es, pt }

export function normalizeLocale(locale?: string | null): LocaleCode {
  const base = locale?.split('-')[0]?.toLowerCase()
  return base === 'fr' || base === 'es' || base === 'pt' ? base : 'en'
}

export function t(key: string, params?: Record<string, string | number>, locale?: string | null) {
  const table = messages[normalizeLocale(locale)]
  let value = table[key] ?? english[key] ?? key
  if (params) {
    for (const [name, replacement] of Object.entries(params)) {
      value = value.replaceAll(`{${name}}`, String(replacement))
    }
  }
  return value
}

export function associationFootballLabel(locale?: string | null, regionCode?: string | null) {
  const localeCode = normalizeLocale(locale)
  if (localeCode === 'es') return 'Futbol'
  if (localeCode === 'pt') return 'Futebol'
  if (localeCode === 'fr') return 'Football'
  // "Soccer" is really only used in the US & Canada — everywhere else the sport is "Football".
  const region = (regionCode ?? '').toUpperCase()
  return region === 'US' || region === 'CA' ? 'Soccer' : 'Football'
}

// Display label for a sport tile/row: soccer becomes region-aware Football/Soccer; all others
// keep their fixed label. Centralised so every picker (onboarding, switcher, explore) agrees.
export function displaySportLabel(
  canonicalSportKey: string,
  fallbackLabel: string,
  locale?: string | null,
  regionCode?: string | null,
) {
  return canonicalSportKey === 'soccer' ? associationFootballLabel(locale, regionCode) : fallbackLabel
}

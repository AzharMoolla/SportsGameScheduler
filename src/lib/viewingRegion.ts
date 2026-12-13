// A suggestion from the browser's time zone, never precise geolocation.
// Persisted choices always take precedence in getPreferences().
const zones: Record<string, string[]> = {
  CA: ['America/Toronto', 'America/Vancouver', 'America/Edmonton', 'America/Winnipeg', 'America/Halifax', 'America/Regina', 'America/St_Johns', 'America/Moncton', 'America/Thunder_Bay', 'America/Montreal', 'America/Whitehorse'],
  US: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Phoenix', 'America/Anchorage', 'Pacific/Honolulu', 'America/Detroit'],
  GB: ['Europe/London'], IE: ['Europe/Dublin'], FR: ['Europe/Paris'],
  ES: ['Europe/Madrid', 'Atlantic/Canary'], PT: ['Europe/Lisbon', 'Atlantic/Azores', 'Atlantic/Madeira'],
  BR: ['America/Sao_Paulo', 'America/Manaus', 'America/Recife'], MX: ['America/Mexico_City', 'America/Cancun', 'America/Tijuana'],
}

export function suggestViewingRegion(timeZone: string, locale: string): string {
  const byZone = Object.entries(zones).find(([, values]) => values.includes(timeZone))?.[0]
  if (byZone) return byZone
  try {
    const region = new Intl.Locale(locale).region
    if (region && region in zones) return region
  } catch { /* An invalid locale cannot establish a viewing region. */ }
  return 'US'
}

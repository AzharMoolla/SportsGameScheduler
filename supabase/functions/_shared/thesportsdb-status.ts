type FixtureStatus = 'scheduled' | 'live' | 'finished' | 'cancelled' | 'postponed'

export function normalizeTheSportsDbStatus(
  raw: string | null | undefined,
  postponed: string | null | undefined,
): FixtureStatus {
  const status = (raw?.trim() || postponed?.trim() || '').toLowerCase()
  if (/finish|full time|\bft\b|\baet\b|ended|final/.test(status)) return 'finished'
  if (status === 'canc' || /cancel|abandon/.test(status)) return 'cancelled'
  if (status === 'pst' || /postpon/.test(status)) return 'postponed'
  if (/live|in play|1st|2nd|half|quarter|\bq[1-4]\b|\bht\b|\bin[1-9]\b|\bs[1-5]\b/.test(status)) return 'live'
  if (/^(yes|postponed)$/i.test((postponed ?? '').trim())) return 'postponed'
  return 'scheduled'
}

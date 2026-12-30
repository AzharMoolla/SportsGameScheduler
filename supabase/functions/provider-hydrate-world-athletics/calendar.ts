type RecordValue = Record<string, unknown>

function asRecord(value: unknown): RecordValue {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as RecordValue : {}
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function date(value: unknown): string {
  const input = text(value)
  if (!input || !/^\d{4}-\d{2}-\d{2}$/.test(input)) throw new Error('World Athletics calendar has an invalid date')
  const parsed = new Date(`${input}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== input) {
    throw new Error('World Athletics calendar has an invalid date')
  }
  return input
}

function labels(value: unknown, field: string): string[] {
  return Array.isArray(value)
    ? [...new Set(value.map(item => text(asRecord(item)[field])).filter((label): label is string => label !== null))].sort()
    : []
}

function url(value: unknown): string | null {
  const candidate = text(value)
  if (!candidate || !URL.canParse(candidate)) return null
  const parsed = new URL(candidate)
  return ['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password ? parsed.href : null
}

function findCalendar(value: unknown): RecordValue | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findCalendar(item)
      if (found) return found
    }
  } else if (value && typeof value === 'object') {
    const props = asRecord(value)
    if ('initialData' in props && 'serverToday' in props && 'lookups' in props) return props
    for (const item of Object.values(props)) {
      const found = findCalendar(item)
      if (found) return found
    }
  }
  return null
}

function calendarProps(html: string): RecordValue {
  // A streamed Next.js record may be split between several push calls.
  const frames = [...html.matchAll(/self\.__next_f\.push\((\[[\s\S]*?\])\)\s*<\/script>/g)]
    .map(match => JSON.parse(match[1]) as unknown)
    .filter((frame): frame is [1, string] => Array.isArray(frame) && frame[0] === 1 && typeof frame[1] === 'string')
    .map(frame => frame[1]).join('')
  for (const record of frames.split('\n')) {
    if (!record.includes('"initialData"') || !record.includes('"serverToday"')) continue
    const match = record.match(/^[\da-f]+:([\[{].*)$/)
    if (!match) continue
    const calendar = findCalendar(JSON.parse(match[1]))
    if (calendar) return calendar
  }
  throw new Error('World Athletics calendar data is missing')
}

function normalizeDocument(input: unknown) {
  const row = asRecord(input)
  const externalId = String(row.Id ?? '')
  const title = text(row.Name)
  const startDate = date(row.ISOStartDate)
  const endDate = date(row.ISOEndDate ?? row.ISOStartDate)
  if (!/^\d+$/.test(externalId) || !title || endDate < startDate) {
    throw new Error('World Athletics calendar has an invalid competition')
  }
  const venue = asRecord(row.Venue)
  return {
    externalId,
    title,
    startDate,
    endDate,
    venue: text(venue.DisplayName) ?? text(venue.Name),
    countryCode: text(venue.CountryCode),
    area: text(row.AreaCode),
    disciplines: labels(row.Disciplines, 'Code'),
    disciplineCategories: labels(row.CompetitionDisciplineCategories, 'Label'),
    competitionGroups: labels(row.CompetitionGroups, 'Name'),
    rankingCategory: text(asRecord(row.RankingCategory).Label),
    permit: text(asRecord(row.PermitLevel).Label),
    hasResults: row.HasResults === true,
    websiteUrl: url(row.WebsiteUrl),
    resultsUrl: url(row.ResultsUrl),
  }
}

export function parseWorldAthleticsCalendar(html: string) {
  const page = calendarProps(html)
  const data = asRecord(page.initialData)
  const { count, documents } = data
  if (page.initialError || typeof count !== 'number' || !Number.isSafeInteger(count) ||
    !Array.isArray(documents) || count < documents.length || (count > 0 && !documents.length)) {
    throw new Error('World Athletics calendar returned an incomplete catalogue')
  }
  const competitions = documents.map(normalizeDocument)
  if (new Set(competitions.map(row => row.externalId)).size !== competitions.length) {
    throw new Error('World Athletics calendar returned duplicate competition IDs')
  }
  return { totalAdvertised: count, competitions }
}

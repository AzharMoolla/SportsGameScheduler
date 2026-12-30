type CalendarEvent = {
  uid: string; title: string; start: string; end: string; location: string; url: string
  meetingClock?: { utc: string; source: string }
}

// Match the federation meet ID and date before using a more precise organizer clock.
const verifiedIndoorMeetingClocks = new Map([
  [7244492, {
    date: '2027-01-17', utc: '20270117T150000Z',
    source: 'https://www.coque.lu/de/evenements/cmcm-luxembourg-indoor-meeting-2027',
  }],
  [7242037, {
    date: '2027-02-07', utc: '20270207T150000Z',
    source: 'https://meeting-karlsruhe.de/news/jetzt-tickets-fuer-das-init-indoor-meeting-karlsruhe-2027-sichern/',
  }],
])
const months = ['january','february','march','april','may','june','july','august','september','october','november','december']
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#(?:160|xA0);|&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim()
function date(year: number, month: string, day: number) {
  const index = months.findIndex(name => name.startsWith(month.toLowerCase()))
  if (index < 0 || day < 1 || day > 31) throw new Error('Unrecognized calendar date')
  const value = new Date(Date.UTC(year, index, day))
  if (value.getUTCMonth() !== index) throw new Error('Invalid calendar date')
  return value.toISOString().slice(0,10)
}
const nextDay = (value: string) => new Date(Date.parse(value) + 86400_000).toISOString().slice(0,10)

export function parseDiamondCalendar(html: string): CalendarEvent[] {
  const year = Number(html.match(/Calendar (20\d{2})/)?.[1])
  if (year < 2026 || year > 2035 || !year) throw new Error('Unrecognized Diamond League season')
  const events: CalendarEvent[] = []
  for (const match of html.matchAll(/<a\b[^>]*href="(https?:\/\/([a-z]+)\.diamondleague\.com\/?)[^"]*"[^>]*>([\s\S]*?)<\/a>/g)) {
    const body = match[3]
    const day = body.match(/>(\d{1,2})(?:[–-](\d{1,2}))?\s+(May|June|July|August|September|October)<\/span>/i)
    const city = body.match(/>\s*([^<>]+\([A-Z]{3}\))\s*<\/span>/)?.[1]?.trim()
    if (!day || !city) continue
    const start = date(year,day[3],Number(day[1]))
    const end = nextDay(date(year,day[3],Number(day[2] ?? day[1])))
    if (events.some(event => event.uid.endsWith(`:${match[2]}`))) continue
    events.push({ uid: `diamond-league:${year}:${match[2]}`, title: `Diamond League · ${city}`, start,end,location:city,url:match[1].replace(/^http:/,'https:') })
  }
  if (events.length !== 15) throw new Error('Diamond League calendar changed shape; review before importing')
  return events
}

export function parseAustralianSummer(html: string): CalendarEvent[] {
  if (!/<title>[^<]*2027/i.test(html)) throw new Error('Unrecognized Australian tennis season')
  const expected = ['United Cup','Brisbane International','Canberra International','Adelaide International','Hobart International','Australian Open']
  const events: CalendarEvent[] = []
  for (const match of html.matchAll(/<h6[^>]*>([^<]+)<\/h6>\s*<p[^>]*>([\s\S]*?)<\/p>/g)) {
    const title = text(match[1])
    if (!expected.includes(title)) continue
    const parts = match[2].split(/<br\s*\/?>/i).map(text)
    const dates = [...parts[0].matchAll(/(\d{1,2})(?:st|nd|rd|th)?\s+(January|February)/g)]
    if (dates.length !== 2 || !parts[1]) throw new Error('Australian tennis date range needs review')
    const start = date(2027,dates[0][2],Number(dates[0][1]))
    const end = nextDay(date(2027,dates[1][2],Number(dates[1][1])))
    events.push({uid:`australian-summer:2027:${title.toLowerCase().replace(/[^a-z]+/g,'-')}`,title:`${title} · tournament dates`,start,end,location:parts[1],url:'https://ausopen.com/articles/news/australian-summer-tennis-calendar-locked-2027'})
  }
  if (events.length !== expected.length || new Set(events.map(event => event.uid)).size !== expected.length) throw new Error('Australian tennis calendar changed shape; review before importing')
  return events
}


function exactDate(value: unknown): string {
  if (typeof value !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(value) || new Date(value).toISOString().slice(0,10) !== value) throw new Error('Unrecognized date-only source value')
  return value
}
export function parseWtaCalendar(html: string): CalendarEvent[] {
  const events: CalendarEvent[] = []
  const seen = new Set<string>()
  // The Australian adapter already owns these tournament ranges, including qualifying/opening week.
  const australianIds = /\/tournaments\/(?:united-cup|australian-open|800\/brisbane\/2027|2096\/canberra-125\/2027|1050\/hobart\/2027|2014\/adelaide\/2027)$/
  function visit(value: unknown) {
    if (!value || typeof value !== 'object') return
    const row = value as Record<string, unknown>
    const parent = row.superEvent as Record<string, unknown> | undefined
    if (row['@type'] === 'SportsEvent' && parent?.['@id'] === 'https://www.wtatennis.com/id/season/2027') {
      const url = String(row['@id'])
      if (!/^https:\/\/www\.wtatennis\.com\/tournaments\//.test(url) || typeof row.name !== 'string') throw new Error('WTA identity needs review')
      const start = exactDate(row.startDate), end = exactDate(row.endDate)
      if (!start.startsWith('2027-') || end < start || Date.parse(end)-Date.parse(start)>32*86400_000) throw new Error('WTA date range needs review')
      if (!seen.has(url) && !australianIds.test(url)) events.push({uid:'wta:2027:'+url.split('/tournaments/')[1],title:text(row.name)+' · tournament dates',start,end:nextDay(end),location:'See official tournament page',url})
      seen.add(url)
    }
    for (const item of Object.values(row)) if (item && typeof item === 'object') visit(item)
  }
  for (const match of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) visit(JSON.parse(match[1]))
  if (seen.size<50 || seen.size>100 || events.length<40) throw new Error('WTA calendar changed shape; existing schedule retained')
  return events
}
export function parseIndoorCalendar(html: string): CalendarEvent[] {
  const raw = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1]
  let calendar: {parameters?: {season?: string; competitionGroupId?: number}; results?: unknown[]} | undefined
  let current = false
  if (raw) calendar = JSON.parse(raw).props?.pageProps?.calendarEvents
  else {
    // The current World Athletics site embeds the calendar in a Next flight script.
    for (const script of html.matchAll(/<script>self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g)) {
      const flight = JSON.parse(script[1]) as [number, string]
      if (typeof flight[1] !== 'string') continue
      const marker = '"initialData":'
      const start = flight[1].indexOf(marker)
      if (start < 0) continue
      const source = flight[1].slice(start + marker.length)
      let depth = 0, quoted = false, escaped = false, end = 0
      for (; end < source.length; end++) {
        const char = source[end]
        if (quoted) { if (escaped) escaped = false; else if (char === '\\') escaped = true; else if (char === '"') quoted = false }
        else if (char === '"') quoted = true
        else if (char === '{') depth++
        else if (char === '}' && --depth === 0) { end++; break }
      }
      if (depth !== 0) throw new Error('Indoor calendar payload truncated')
      const data = JSON.parse(source.slice(0,end))
      if (data.requestParameters?.competitionGroupId === 3677) {
        calendar = {parameters:data.requestParameters,results:data.items}
        current = true
        break
      }
    }
  }
  if (calendar?.parameters?.season !== '2026/27' || calendar.parameters.competitionGroupId !== 3677 || !Array.isArray(calendar.results) || calendar.results.length<70 || calendar.results.length>150) throw new Error('Indoor calendar season/shape needs review')
  const events: CalendarEvent[] = calendar.results.map((row: any) => {
    const start=exactDate(current ? row.ISOStartDate : row.startDate),end=exactDate(current ? row.ISOEndDate : row.endDate)
    const venue = current ? row.venue?.displayName : row.venue
    if (typeof row.name !== 'string' || typeof venue !== 'string') throw new Error('Indoor event identity/dates need review')
    const name = text(row.name), location = text(venue)
    if (!Number.isSafeInteger(row.id) || !name || !location || start<'2026-12-01' || start>'2027-04-01' || end<start || Date.parse(end)-Date.parse(start)>7*86400_000) throw new Error('Indoor event identity/dates need review')
    const verified = verifiedIndoorMeetingClocks.get(row.id)
    const meetingClock = verified?.date === start && end === start ? verified : undefined
    return {
      uid: 'wa-indoor:' + row.id,
      title: name + (meetingClock ? '' : ' · meeting dates'),
      start, end: nextDay(end), location,
      url: 'https://worldathletics.org/competition/calendar-results/results/' + row.id,
      meetingClock,
    }
  })
  if (new Set(events.map(event=>event.uid)).size !== events.length) throw new Error('Indoor source contains duplicate identities')
  return events
}

const escapeIcs = (value: string) => value.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,')
function fold(line: string) {
  const encoder = new TextEncoder(); const lines: string[] = []; let current = ''
  for (const char of line) { if (encoder.encode(current + char).length > 73) { lines.push(current); current = ' ' }; current += char }
  lines.push(current); return lines.join('\r\n')
}
export function officialCalendarIcs(events: CalendarEvent[], title: string, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Silbo Sports//Official calendar facts//EN','CALSCALE:GREGORIAN',`X-WR-CALNAME:${title}`,
    ...events.flatMap(event => [
      'BEGIN:VEVENT', `UID:${event.uid}@silbosports.com`, `DTSTAMP:${stamp}`,
      ...(event.meetingClock
        ? [`DTSTART:${event.meetingClock.utc}`]
        : [`DTSTART;VALUE=DATE:${event.start.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${event.end.replaceAll('-', '')}`]),
      `SUMMARY:${escapeIcs(event.title)}`, `LOCATION:${escapeIcs(event.location)}`, `URL:${event.url}`,
      event.meetingClock
        ? `DESCRIPTION:${escapeIcs('Published meeting start. Individual discipline times and the meeting end are unconfirmed. Organizer: ' + event.meetingClock.source)}`
        : 'DESCRIPTION:Published event dates only. Individual sessions and start times are not yet confirmed. Check the official source.',
      'STATUS:CONFIRMED', 'END:VEVENT',
    ]), 'END:VCALENDAR', ''].map(fold).join('\r\n')
}

export async function officialCalendarResponse(pathname: string, request: Request, ctx?: {waitUntil: (promise: Promise<unknown>) => void}): Promise<Response | null> {
  const configs = {
    '/calendars/wta-2027.ics': {url:'https://www.wtatennis.com/tournaments?status=all&year=2027',title:'WTA tournament dates 2027',parse:parseWtaCalendar},
    '/calendars/world-athletics-indoor-2027.ics': {url:'https://worldathletics.org/competitions/world-athletics-indoor-tour/calendar-results/index',title:'World Athletics Indoor Tour dates 2026/27',parse:parseIndoorCalendar},
    '/calendars/diamond-league.ics': {url:'https://www.diamondleague.com/calendar/',title:'Diamond League dates',parse:parseDiamondCalendar},
    '/calendars/australian-tennis-2027.ics': {url:'https://ausopen.com/articles/news/australian-summer-tennis-calendar-locked-2027',title:'Australian summer tennis dates 2027',parse:parseAustralianSummer},
  }
  const config = configs[pathname as keyof typeof configs]
  if (!config) return null
  const cache = typeof caches === 'undefined' ? undefined : (caches as CacheStorage & {default?: Cache}).default
  const adapterVersion = pathname === '/calendars/world-athletics-indoor-2027.ics' ? 2 : 1
  const key = new Request(`https://silbosports.com${pathname}?adapter=${adapterVersion}`)
  const hit = await cache?.match(key)
  if (hit) return new Response(request.method === 'HEAD' ? null : hit.body,hit)
  try {
    const source = await fetch(config.url,{headers:{'User-Agent':'SilboSportsCalendar/1.0 (+https://silbosports.com/about)'},signal:AbortSignal.timeout(15000)})
    if (!source.ok) throw new Error('Official calendar unavailable')
    const html = await source.text()
    if (html.length > 4_000_000) throw new Error('Official calendar exceeded its size budget')
    const events = config.parse(html)
    const response = new Response(officialCalendarIcs(events,config.title),{headers:{'Content-Type':'text/calendar; charset=utf-8','Cache-Control':'public, max-age=21600','X-Robots-Tag':'noindex','X-Silbo-Source':config.url}})
    if (cache && ctx) ctx.waitUntil(cache.put(key,response.clone()).catch(() => {}))
    return new Response(request.method === 'HEAD' ? null : response.body,response)
  } catch {
    return new Response('Official calendar could not be verified. Existing schedule retained.',{status:503,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}})
  }
}

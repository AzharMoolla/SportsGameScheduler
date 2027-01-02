import { expect, test } from 'vitest'
import { officialCalendarIcs, parseAustralianSummer, parseDiamondCalendar, parseWtaCalendar, parseIndoorCalendar } from '../../../worker/official-calendars'
import { parseIcsFeed } from '../../../supabase/functions/_shared/ics-feed'

test('official calendar date ranges remain all-day with stable source identities and exclusive ends', () => {
  const names = ['United Cup','Brisbane International','Canberra International','Adelaide International','Hobart International','Australian Open']
  const html = '<title>Australian Summer of Tennis 2027</title>' + names.map(name => `<h6>${name}</h6><p><em>Friday 1st January – Sunday 10th January</em><br><em>Melbourne &amp; Sydney</em></p>`).join('')
  const events = parseAustralianSummer(html)
  const first = officialCalendarIcs(events, 'Tennis dates', new Date('2026-12-13T12:00:00Z'))
  const second = officialCalendarIcs(events, 'Tennis dates', new Date('2026-12-14T12:00:00Z'))
  const parsed = parseIcsFeed(first).events
  expect(parsed).toHaveLength(6)
  expect(parsed[0]).toMatchObject({ allDay: true, startsAt: '2027-01-01T00:00:00.000Z', endsAt: '2027-01-11T00:00:00.000Z' })
  expect(parseIcsFeed(second).events.map(event => event.uid)).toEqual(parsed.map(event => event.uid))
  expect(first.split('\r\n').every(line => new TextEncoder().encode(line).length <= 75)).toBe(true)
  expect(() => parseAustralianSummer('<title>2027</title><h6>United Cup</h6><p>January 1</p>')).toThrow()
})
test('a malformed or partial athletics source fails closed rather than publishing an empty calendar', () => {
  expect(() => parseDiamondCalendar('<title>Calendar 2027</title>')).toThrow()
  const html = '<title>Calendar 2027</title>' + Array.from({length:15}, (_,i) => `<a href="http://${String.fromCharCode(97+i)}.diamondleague.com/"><span>25-26 August</span><span>Zurich (SUI)</span></a>`).join('')
  const parsed = parseIcsFeed(officialCalendarIcs(parseDiamondCalendar(html),'Diamond dates')).events
  expect(parsed).toHaveLength(15)
  expect(parsed[0]).toMatchObject({allDay:true, startsAt:'2027-08-25T00:00:00.000Z',endsAt:'2027-08-27T00:00:00.000Z'})
  expect(parsed[0].url).toMatch(/^https:/)
})


test('WTA structured dates exclude Australian duplicates and reject invalid seasons or dates', () => {
  const items=Array.from({length:60},(_,i)=>({'@type':'SportsEvent','@id':'https://www.wtatennis.com/tournaments/'+i+'/event/2027',name:'Tournament '+i,startDate:'2027-02-01',endDate:'2027-02-07',superEvent:{'@id':'https://www.wtatennis.com/id/season/2027'}}))
  const duplicate={...items[0],'@id':'https://www.wtatennis.com/tournaments/australian-open'}
  const html=(data:unknown)=>'<script type="application/ld+json">'+JSON.stringify(data)+'</script>'
  const parsed=parseWtaCalendar(html([...items,duplicate,items[0]]))
  expect(parsed).toHaveLength(60)
  expect(parsed[0].end).toBe('2027-02-08')
  expect(() => parseWtaCalendar(html([{...items[0],startDate:'2027-02-30'},...items.slice(1)]))).toThrow()
  expect(() => parseWtaCalendar('<script type="application/ld+json">[]</script>')).toThrow()
})
test('World Athletics indoor structured calendar preserves IDs and date ranges without session times', () => {
  const results=Array.from({length:75},(_,i)=>({id:7000000+i,name:'Meeting '+i,venue:'Arena',startDate:'2027-01-09',endDate:'2027-01-10'}))
  const html=(season:string,rows=results)=>'<script id="__NEXT_DATA__">'+JSON.stringify({props:{pageProps:{calendarEvents:{parameters:{season,competitionGroupId:3677},results:rows}}}})+'</script>'
  expect(parseIndoorCalendar(html('2026/27'))).toHaveLength(75)
  const event=parseIcsFeed(officialCalendarIcs(parseIndoorCalendar(html('2026/27')),'Indoor')).events[0]
  expect(event).toMatchObject({allDay:true,startsAt:'2027-01-09T00:00:00.000Z',endsAt:'2027-01-11T00:00:00.000Z'})
  expect(() => parseIndoorCalendar(html('2025/26'))).toThrow()
  expect(() => parseIndoorCalendar(html('2026/27',[...results.slice(1),results[1]]))).toThrow()
  const flight=(season:string, rows=results) => '<script>self.__next_f.push('+JSON.stringify([1,'0:{"initialData":'+JSON.stringify({requestParameters:{season,competitionGroupId:3677},items:rows.map(row=>({...row,ISOStartDate:row.startDate,ISOEndDate:row.endDate,venue:{displayName:row.venue}}))})+'}'])+')</script>'
  expect(parseIndoorCalendar(flight('2026/27'))).toHaveLength(75)
  expect(() => parseIndoorCalendar(flight('2025/26'))).toThrow()
  expect(() => parseIndoorCalendar(flight('2026/27',results.slice(0,5)))).toThrow()
})

test.each(['legacy', 'Flight'] as const)('World Athletics %s rejects identities empty after normalization and nonstring identities', format => {
  const rows = Array.from({length:70}, (_,i) => ({id:7000000+i,name:'Meeting '+i,venue:'Arena',startDate:'2027-01-09',endDate:'2027-01-10'}))
  const html = (name: unknown, venue: unknown) => {
    const results = [{...rows[0], name, venue}, ...rows.slice(1)]
    return format === 'legacy'
      ? '<script id="__NEXT_DATA__">'+JSON.stringify({props:{pageProps:{calendarEvents:{parameters:{season:'2026/27',competitionGroupId:3677},results}}}})+'</script>'
      : '<script>self.__next_f.push('+JSON.stringify([1,'0:{"initialData":'+JSON.stringify({requestParameters:{season:'2026/27',competitionGroupId:3677},items:results.map(row=>({...row,ISOStartDate:row.startDate,ISOEndDate:row.endDate,venue:{displayName:row.venue}}))})+'}'])+')</script>'
  }
  for (const empty of [' \t\r\n\u00a0 ', '&nbsp;&#160;&#xA0;', '<em> </em>']) {
    expect(() => parseIndoorCalendar(html(empty, empty))).toThrow('Indoor event identity/dates need review')
    expect(() => parseIndoorCalendar(html(empty, 'Arena'))).toThrow('Indoor event identity/dates need review')
    expect(() => parseIndoorCalendar(html('Meeting', empty))).toThrow('Indoor event identity/dates need review')
  }
  for (const nonstring of [true, 42, {}, ['Meeting']]) {
    expect(() => parseIndoorCalendar(html(nonstring, 'Arena'))).toThrow('Indoor event identity/dates need review')
    expect(() => parseIndoorCalendar(html('Meeting', nonstring))).toThrow('Indoor event identity/dates need review')
  }
  const events = parseIndoorCalendar(html(' \t<em>Élite 東京</em>\r\n Meet &amp; Tour ', '\u00a0 Zürich\tArena\n '))
  expect(events).toHaveLength(70)
  expect(events[0]).toMatchObject({uid:'wa-indoor:7000000',title:'Élite 東京 Meet & Tour · meeting dates',location:'Zürich Arena',start:'2027-01-09',end:'2027-01-11'})
  const first = parseIcsFeed(officialCalendarIcs(events, 'Indoor', new Date('2026-12-20T00:00:00Z'))).events[0]
  const second = parseIcsFeed(officialCalendarIcs(events, 'Indoor', new Date('2026-12-21T00:00:00Z'))).events[0]
  expect(first).toMatchObject({allDay:true,startsAt:'2027-01-09T00:00:00.000Z',endsAt:'2027-01-11T00:00:00.000Z'})
  expect(second.uid).toBe(first.uid)
})

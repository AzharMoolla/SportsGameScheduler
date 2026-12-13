import { expect, test } from 'vitest'
import { officialCalendarIcs, parseAustralianSummer, parseDiamondCalendar } from '../../../worker/official-calendars'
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

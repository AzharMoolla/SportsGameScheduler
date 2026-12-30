import assert from 'node:assert/strict'
import { test } from 'vitest'
import { parseWorldAthleticsCalendar } from './calendar.ts'

const meet = {
  Id: '7248884',
  Name: 'Indoor Open',
  ISOStartDate: '2026-12-30',
  ISOEndDate: '2026-12-31',
  AreaCode: 'NAM',
  Venue: { DisplayName: 'Training Centre, New York (USA)', CountryCode: 'USA' },
  Disciplines: [{ Code: '60' }, { Code: '60' }],
  Contacts: [{ Email: 'omit@example.com' }],
  HasResults: false,
  WebsiteUrl: 'https://example.com/indoor-open',
  ResultsUrl: 'javascript:invalid',
}

function page(documents: unknown[] | null, count = 3000, initialError = false) {
  const props = { initialData: { count, documents }, initialError, serverToday: '2026-12-30', lookups: {} }
  const record = '27:' + JSON.stringify(['$', 'section', null, { children: [['$', '$L42', null, props]] }])
  const offset = record.indexOf('"Disciplines"')
  return [record.slice(0, offset), record.slice(offset) + '\n']
    .map(chunk => `<script>self.__next_f.push(${JSON.stringify([1, chunk])})</script>`).join('')
}

test('reads streamed calendar rows and retains only competition data', () => {
  const result = parseWorldAthleticsCalendar(page([meet]))
  assert.equal(result.totalAdvertised, 3000)
  assert.deepEqual(result.competitions.map(row => [row.externalId, row.startDate, row.countryCode, row.disciplines]),
    [['7248884', '2026-12-30', 'USA', ['60']]])
  assert.equal(result.competitions[0].resultsUrl, null)
  assert.ok(!JSON.stringify(result).includes('omit@example.com'))
})

test('distinguishes an empty filter result from source failures', () => {
  assert.deepEqual(parseWorldAthleticsCalendar(page([], 0)), { totalAdvertised: 0, competitions: [] })
  assert.throws(() => parseWorldAthleticsCalendar('<html></html>'), /data is missing/)
  assert.throws(() => parseWorldAthleticsCalendar(page([], 4)), /incomplete catalogue/)
  assert.throws(() => parseWorldAthleticsCalendar(page(null, 0)), /incomplete catalogue/)
  assert.throws(() => parseWorldAthleticsCalendar(page([meet], 1, true)), /incomplete catalogue/)
})

test('rejects duplicate identities and dates that would be rolled over', () => {
  assert.throws(() => parseWorldAthleticsCalendar(page([meet, meet])), /duplicate competition IDs/)
  assert.throws(() => parseWorldAthleticsCalendar(page([{ ...meet, ISOEndDate: '2027-02-29' }])), /invalid date/)
  assert.throws(() => parseWorldAthleticsCalendar(page([{ ...meet, ISOEndDate: '2026-12-29' }])), /invalid competition/)
})

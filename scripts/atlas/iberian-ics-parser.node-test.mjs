import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseIcs, parseCalendarDate, unfoldLines, decodeText, compareSnapshots } from './iberian-ics-parser.mjs';

const fixture = JSON.parse(readFileSync(new URL('../../docs/data/atlas-iberian-ics-fixture-11.json', import.meta.url), 'utf8'));
const sourceUrl = fixture.provenance.requestedUrl;
// Explicitly synthetic VCALENDAR/VEVENT envelope around real selected field lines.
const realInput = ['BEGIN:VCALENDAR', ...fixture.events.flatMap(e => ['BEGIN:VEVENT', ...e.sourceLines, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
const parse = input => parseIcs(input, { sourceUrl });
// All examples below using this helper are synthetic regression inputs.
const synthetic = (fields = 'UID:synthetic-1\r\nDTSTART;VALUE=DATE:20261219\r\nDTEND;VALUE=DATE:20261221') => `BEGIN:VEVENT\r\n${fields}\r\nEND:VEVENT`;

test('real licensed filtered excerpt preserves source UIDs, date precision and held scope', () => {
  const result = parse(realInput);
  assert.equal(result.events.length, 3);
  assert.deepEqual(result.events.map(e => e.nativeUid), fixture.events.map(e => e.sourceLines.find(l => l.startsWith('UID:')).slice(4)));
  for (const event of result.events) {
    assert.equal(event.canonicalId, null);
    assert.equal(event.dates.DTSTART.precision, 'day');
    assert.equal(event.dates.DTSTART.instant, null);
    assert.equal(event.dateOnlyEndExclusive, true);
    assert.equal(event.importEligible, false);
    assert.equal(event.publicationEligible, false);
    assert.ok(event.holds.includes('manual_source_namespace_and_identity_review'));
    assert.ok(event.properties.every(p => !['DESCRIPTION', 'GEO', 'CONTACT', 'ATTACH', 'ORGANIZER', 'ATTENDEE'].includes(p.name)));
  }
});

test('synthetic folding and escaped punctuation/newlines decode once', () => {
  assert.deepEqual(unfoldLines('SUMMARY:Ab\r\n c\r\n\td'), ['SUMMARY:Abcd']);
  assert.equal(decodeText('Town\\, Park\\; Gate\\nLine\\\\end'), 'Town, Park; Gate\nLine\\end');
  const event = parse(synthetic('UID:synthetic-escape\r\nDTSTART;VALUE=DATE:20261219\r\nSUMMARY:Race\\,\r\n  Final')).events[0];
  assert.equal(event.summary, 'Race, Final');
});

test('synthetic date-only DTEND remains exclusive, with no invented end clock', () => {
  const event = parse(synthetic()).events[0];
  assert.equal(event.dates.DTEND.date, '2026-12-21');
  assert.equal(event.dateOnlyEndExclusive, true);
  assert.equal(event.dates.DTEND.instant, null);
});

test('synthetic UTC is precise; TZID/floating clocks remain unresolved', () => {
  assert.equal(parseCalendarDate('20261219T123000Z').instant, '2026-12-19T12:30:00Z');
  const zoned = parseCalendarDate('20261219T123000', { TZID: 'Europe/Lisbon' });
  assert.equal(zoned.instant, null);
  assert.equal(zoned.timezone, 'Europe/Lisbon');
  assert.equal(zoned.unresolvedTimezone, true);
  assert.equal(parseCalendarDate('20261219T123000').instant, null);
  assert.equal(parseCalendarDate('20261219T123000Z', { TZID: 'Europe/Lisbon' }).reason, 'conflicting_utc_and_tzid');
});

test('synthetic invalid dates/windows, repeated fields and incomplete events are held', () => {
  for (const date of ['20260230', '20261301', '20261219T250000Z', '20261219T126000Z', 'garbage']) assert.equal(parseCalendarDate(date).valid, false);
  assert.equal(parseCalendarDate('20240229').valid, true);
  const event = parse(synthetic('UID:x\r\nUID:y\r\nDTSTART;VALUE=DATE:20261221\r\nDTEND;VALUE=DATE:20261219')).events[0];
  assert.ok(event.holds.includes('nonpositive_event_window'));
  assert.ok(event.holds.includes('repeated_uid'));
  assert.ok(parse('BEGIN:VEVENT\r\nUID:incomplete').issues.includes('incomplete_vevent'));
});

test('synthetic duplicate native UID conflicting dates never merge automatically', () => {
  const result = parse(synthetic() + '\r\n' + synthetic('UID:synthetic-1\r\nDTSTART;VALUE=DATE:20261222'));
  assert.equal(result.events.length, 2);
  assert.ok(result.events.every(e => e.holds.includes('duplicate_uid_conflict')));
  assert.ok(result.events.every(e => e.canonicalId === null));
});

test('synthetic same UID reschedule and cancellation require review', () => {
  const before = parse(synthetic());
  const after = parse(synthetic('UID:synthetic-1\r\nDTSTART;VALUE=DATE:20261222'));
  assert.equal(compareSnapshots(before, after)[0].reason, 'same_uid_reschedule_candidate_requires_review');
  const cancelled = parse(synthetic('UID:synthetic-1\r\nDTSTART;VALUE=DATE:20261219\r\nSTATUS:CANCELLED'));
  assert.equal(compareSnapshots(before, cancelled)[0].reason, 'source_cancellation_candidate_requires_review');
});

test('synthetic changed UID and source URI alias cannot create canonical events', () => {
  const before = parse(synthetic());
  const after = parse(synthetic('UID:new-opaque-id\r\nDTSTART;VALUE=DATE:20261219'));
  const actions = compareSnapshots(before, after);
  assert.ok(actions.every(a => a.action === 'hold'));
  assert.ok(actions.some(a => a.reason === 'unmatched_or_changed_uid_never_auto_create_canonical'));
  assert.ok(actions.some(a => a.reason === 'missing_uid_is_not_cancellation'));
  const alias = parseIcs(synthetic(), { sourceUrl: 'https://other.example/same-feed.ics' });
  assert.equal(compareSnapshots(before, alias)[0].reason, 'source_uri_alias_namespace_requires_manual_review');
});

test('identical duplicate-UID snapshots and invalid shapes stop before identity lookup', () => {
  const duplicated = parse(synthetic() + '\r\n' + synthetic());
  const result = compareSnapshots(duplicated, duplicated);
  assert.ok(result.length > 0);
  assert.ok(result.some(a => a.reason === 'snapshot_duplicate_uid'));
  assert.ok(result.every(a => a.action === 'hold'));
  assert.ok(compareSnapshots(null, duplicated).some(a => a.reason === 'invalid_snapshot_shape'));
  const malformed = { sourceUrl, events: [null] };
  assert.ok(compareSnapshots(malformed, malformed).every(a => a.reason === 'invalid_event_shape'));
  const invalidDate = parse(synthetic('UID:bad\r\nDTSTART;VALUE=DATE:20260230'));
  assert.ok(compareSnapshots(invalidDate, invalidDate).every(a => a.reason === 'held_event_shape'));
});

test('unsafe sequences retain exact raw digits without rounded or infinite numeric output', () => {
  for (const raw of ['9007199254740993', '9'.repeat(400)]) {
    const event = parse(synthetic(`UID:unsafe\r\nDTSTART;VALUE=DATE:20261219\r\nSEQUENCE:${raw}`)).events[0];
    assert.equal(event.sequence, null);
    assert.ok(event.holds.includes('unsafe_sequence'));
    assert.equal(event.properties.find(p => p.name === 'SEQUENCE').raw, raw);
    assert.equal(event.importEligible, false);
  }
  for (const raw of ['0', '9007199254740991']) {
    assert.equal(parse(synthetic(`UID:safe\r\nDTSTART;VALUE=DATE:20261219\r\nSEQUENCE:${raw}`)).events[0].sequence, Number(raw));
  }
  const invalid = parse(synthetic('UID:negative\r\nDTSTART;VALUE=DATE:20261219\r\nSEQUENCE:-1')).events[0];
  assert.equal(invalid.sequence, null);
  assert.ok(invalid.holds.includes('invalid_sequence'));
});

test('nested unsupported components cannot promote their properties to event fields', () => {
  const event = parse(synthetic('UID:nested\r\nDTSTART;VALUE=DATE:20261219\r\nBEGIN:VALARM\r\nSUMMARY:Alarm only\r\nLOCATION:Alarm location\r\nBEGIN:UNKNOWN\r\nUID:Nested UID\r\nEND:UNKNOWN\r\nEND:VALARM')).events[0];
  assert.equal(event.summary, null);
  assert.equal(event.location, null);
  assert.equal(event.nativeUid, 'nested');
  assert.ok(event.holds.includes('unsupported_component'));
  assert.equal(event.publicationEligible, false);
  const outer = parse(synthetic('UID:outer\r\nDTSTART;VALUE=DATE:20261219\r\nSUMMARY:Outer\r\nBEGIN:VALARM\r\nSUMMARY:Alarm\r\nEND:VALARM')).events[0];
  assert.equal(outer.summary, 'Outer');
  assert.ok(compareSnapshots({ sourceUrl, events: [event] }, { sourceUrl, events: [event] }).every(a => a.action === 'hold'));
});

test('each unsupported recurrence property explicitly holds event without expanding it', () => {
  for (const line of ['RRULE:FREQ=DAILY;COUNT=3', 'RECURRENCE-ID;VALUE=DATE:20261219', 'RDATE;VALUE=DATE:20261222', 'EXDATE;VALUE=DATE:20261220']) {
    const result = parse(synthetic(`UID:recurrence\r\nDTSTART;VALUE=DATE:20261219\r\n${line}`));
    assert.equal(result.events.length, 1);
    assert.ok(result.events[0].holds.includes('unsupported_recurrence'));
    assert.equal(result.events[0].importEligible, false);
    assert.equal(result.events[0].publicationEligible, false);
    assert.ok(compareSnapshots(result, result).every(a => a.action === 'hold' && a.reason === 'held_event_shape'));
  }
});

test('explicit DATE and DATE-TIME declarations must match their own grammar', () => {
  assert.equal(parseCalendarDate('20261219', { VALUE: 'DATE-TIME' }).valid, false);
  assert.equal(parseCalendarDate('20261219T123000Z', { VALUE: 'DATE' }).valid, false);
  assert.equal(parseCalendarDate('20261219', { VALUE: 'TEXT' }).valid, false);
  assert.equal(parseCalendarDate('20261219T123000Z', { VALUE: 'DATE-TIME' }).valid, true);
  assert.equal(parseCalendarDate('20261219', { VALUE: 'DATE' }).valid, true);
  const result = parse(synthetic('UID:contradictory\r\nDTSTART;VALUE=DATE-TIME:20261219'));
  assert.ok(result.events[0].holds.includes('invalid_dtstart'));
  assert.equal(result.events[0].importEligible, false);
  assert.equal(result.events[0].publicationEligible, false);
  assert.ok(compareSnapshots(result, result).every(a => a.reason === 'held_event_shape'));
});

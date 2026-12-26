// Offline research prototype only. No network, persistence, or canonical IDs.
const ALLOWED = new Set(['UID', 'DTSTART', 'DTEND', 'DTSTAMP', 'SEQUENCE', 'STATUS', 'SUMMARY', 'LOCATION', 'URL']);
const RECURRENCE = new Set(['RRULE', 'RECURRENCE-ID', 'RDATE', 'EXDATE']);

export function unfoldLines(input) {
  return String(input).replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
}

export function decodeText(input) {
  return input.replace(/\\([nN,;\\])/g, (_, char) => /[nN]/.test(char) ? '\n' : char);
}

function property(line) {
  const colon = line.indexOf(':');
  if (colon < 0) return null;
  const [name, ...params] = line.slice(0, colon).split(';');
  return { name: name.toUpperCase(), params: Object.fromEntries(params.map(p => {
    const at = p.indexOf('=');
    return [p.slice(0, at).toUpperCase(), p.slice(at + 1).replace(/^"|"$/g, '')];
  })), raw: line.slice(colon + 1) };
}

export function parseCalendarDate(raw, params = {}) {
  const declaredValue = params.VALUE?.toUpperCase();
  if (declaredValue && !['DATE', 'DATE-TIME'].includes(declaredValue)) return { raw, valid: false, reason: 'unsupported_date_value_type' };
  const dateOnly = declaredValue ? declaredValue === 'DATE' : /^\d{8}$/.test(raw);
  const match = dateOnly ? /^(\d{4})(\d{2})(\d{2})$/.exec(raw) : /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(raw);
  if (!match) return { raw, valid: false, reason: 'invalid_date_syntax' };
  const [, year, month, day, hour = '00', minute = '00', second = '00', z] = match;
  const parts = [year, month, day, hour, minute, second].map(Number);
  const [y, m, d, h, min, s] = parts;
  const test = new Date(0); test.setUTCFullYear(y, m - 1, d); test.setUTCHours(h, min, s, 0);
  if (m < 1 || m > 12 || d < 1 || d > 31 || h > 23 || min > 59 || s > 59 || test.getUTCFullYear() !== y || test.getUTCMonth() !== m - 1 || test.getUTCDate() !== d) {
    return { raw, valid: false, reason: 'invalid_calendar_date' };
  }
  const local = `${year}-${month}-${day}${dateOnly ? '' : `T${hour}:${minute}:${second}`}`;
  if (dateOnly) return { raw, valid: true, precision: 'day', date: local, timezone: null, instant: null };
  if (z && !params.TZID) return { raw, valid: true, precision: 'second', timezone: 'UTC', instant: `${local}Z` };
  return { raw, valid: true, precision: 'second', local, timezone: params.TZID ?? null, instant: null, unresolvedTimezone: true, reason: z ? 'conflicting_utc_and_tzid' : 'timezone_not_resolved' };
}

export function parseIcs(input, { sourceUrl } = {}) {
  if (!sourceUrl) throw new Error('sourceUrl is required for source namespace provenance');
  const events = [], issues = []; let current = null;
  for (const line of unfoldLines(input)) {
    if (line === 'BEGIN:VEVENT' && !current) { current = { properties: [], holds: [], nested: [] }; continue; }
    if (!current) continue;
    if (line.startsWith('BEGIN:')) {
      current.holds.push('unsupported_component');
      if (line === 'BEGIN:VEVENT') current.holds.push('invalid_nested_vevent');
      current.nested.push(line.slice(6)); continue;
    }
    if (line.startsWith('END:')) {
      if (current.nested.length) {
        if (current.nested.pop() !== line.slice(4)) current.holds.push('invalid_component_shape');
      } else if (line === 'END:VEVENT') {
        events.push(parseEvent(current.properties, sourceUrl, current.holds)); current = null;
      } else current.holds.push('invalid_component_shape');
      continue;
    }
    if (current.nested.length) continue;
    const p = property(line);
    if (p && RECURRENCE.has(p.name)) current.holds.push('unsupported_recurrence');
    if (p && ALLOWED.has(p.name)) current.properties.push(p);
  }
  if (current) issues.push('incomplete_vevent');
  const byUid = new Map();
  for (const event of events) {
    if (!event.nativeUid) continue;
    const previous = byUid.get(event.nativeUid);
    if (previous) {
      const conflict = JSON.stringify(previous.properties) !== JSON.stringify(event.properties);
      event.holds.push(conflict ? 'duplicate_uid_conflict' : 'duplicate_uid');
      previous.holds.push(conflict ? 'duplicate_uid_conflict' : 'duplicate_uid');
    } else byUid.set(event.nativeUid, event);
  }
  return { sourceUrl, events, issues, productionEligible: false, importEligible: false, publicationEligible: false };
}

function parseEvent(properties, sourceUrl, shapeHolds = []) {
  const values = name => properties.filter(p => p.name === name);
  const first = name => values(name)[0];
  const holds = ['manual_source_namespace_and_identity_review', 'factual_dates_and_classification_not_primary_verified', ...new Set(shapeHolds)];
  for (const name of ALLOWED) if (values(name).length > 1) holds.push(`repeated_${name.toLowerCase()}`);
  const nativeUid = first('UID')?.raw ?? null;
  if (!nativeUid) holds.push('missing_uid');
  const dates = {};
  for (const name of ['DTSTART', 'DTEND', 'DTSTAMP']) {
    const p = first(name); if (p) dates[name] = parseCalendarDate(p.raw, p.params);
    if (dates[name] && !dates[name].valid) holds.push(`invalid_${name.toLowerCase()}`);
    if (dates[name]?.unresolvedTimezone) holds.push(`unresolved_${name.toLowerCase()}_timezone`);
  }
  if (!dates.DTSTART) holds.push('missing_dtstart');
  if (dates.DTSTART?.valid && dates.DTEND?.valid) {
    if (dates.DTSTART.precision !== dates.DTEND.precision) holds.push('mixed_date_precision');
    const start = dates.DTSTART.instant ?? dates.DTSTART.date;
    const end = dates.DTEND.instant ?? dates.DTEND.date;
    if (start && end && end <= start) holds.push('nonpositive_event_window');
  }
  const seq = first('SEQUENCE')?.raw;
  if (seq !== undefined && !/^\d+$/.test(seq)) holds.push('invalid_sequence');
  const safeSequence = seq !== undefined && /^\d+$/.test(seq) && Number.isSafeInteger(Number(seq));
  if (seq !== undefined && /^\d+$/.test(seq) && !safeSequence) holds.push('unsafe_sequence');
  return { sourceUrl, nativeUid, identityKind: 'source_native_opaque_uid_not_canonical', canonicalId: null,
    summary: first('SUMMARY') ? decodeText(first('SUMMARY').raw) : null,
    location: first('LOCATION') ? decodeText(first('LOCATION').raw) : null,
    url: first('URL')?.raw ?? null, sequence: safeSequence ? Number(seq) : null,
    status: first('STATUS')?.raw ?? null, dates, dateOnlyEndExclusive: dates.DTEND?.precision === 'day',
    properties, holds, productionEligible: false, importEligible: false, publicationEligible: false };
}

export function compareSnapshots(before, after) {
  if (!before || !after || typeof before.sourceUrl !== 'string' || !before.sourceUrl || typeof after.sourceUrl !== 'string' || !after.sourceUrl || !Array.isArray(before.events) || !Array.isArray(after.events)) return [{ action: 'hold', reason: 'invalid_snapshot_shape' }];
  const preflight = [];
  for (const [snapshot, label] of [[before, 'before'], [after, 'after']]) {
    const seen = new Set();
    if (snapshot.issues?.length) preflight.push({ action: 'hold', snapshot: label, reason: 'invalid_snapshot_shape', issues: snapshot.issues });
    for (const event of snapshot.events) {
      if (!event || typeof event.nativeUid !== 'string' || !event.nativeUid || !Array.isArray(event.holds) || !event.dates || event.sourceUrl !== snapshot.sourceUrl) {
        preflight.push({ action: 'hold', snapshot: label, reason: 'invalid_event_shape' }); continue;
      }
      if (seen.has(event.nativeUid)) preflight.push({ action: 'hold', snapshot: label, nativeUid: event.nativeUid, reason: 'snapshot_duplicate_uid' });
      seen.add(event.nativeUid);
      const shapeHolds = event.holds.filter(h => !['manual_source_namespace_and_identity_review', 'factual_dates_and_classification_not_primary_verified'].includes(h));
      if (shapeHolds.length) preflight.push({ action: 'hold', snapshot: label, nativeUid: event.nativeUid, reason: 'held_event_shape', holds: shapeHolds });
    }
  }
  if (preflight.length) return preflight;
  if (before.sourceUrl !== after.sourceUrl) return [{ action: 'hold', reason: 'source_uri_alias_namespace_requires_manual_review' }];
  const result = [], old = new Map(before.events.map(e => [e.nativeUid, e]));
  const next = new Set(after.events.map(e => e.nativeUid));
  for (const event of after.events) {
    const previous = old.get(event.nativeUid);
    if (!previous || !event.nativeUid) result.push({ action: 'hold', nativeUid: event.nativeUid, reason: 'unmatched_or_changed_uid_never_auto_create_canonical' });
    else if (event.status === 'CANCELLED') result.push({ action: 'hold', nativeUid: event.nativeUid, reason: 'source_cancellation_candidate_requires_review' });
    else if (JSON.stringify(previous.dates) !== JSON.stringify(event.dates)) result.push({ action: 'hold', nativeUid: event.nativeUid, reason: 'same_uid_reschedule_candidate_requires_review' });
  }
  for (const event of before.events) if (!next.has(event.nativeUid)) result.push({ action: 'hold', nativeUid: event.nativeUid, reason: 'missing_uid_is_not_cancellation' });
  return result;
}

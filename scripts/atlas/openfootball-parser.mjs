import {createHash} from 'node:crypto'

export const PARSER_VERSION = 'openfootball-offline-1'
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
const validClock = value => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value)
const participant = value => typeof value === 'string' && value.trim().length > 0 && !/^(?:tbd|tbc|unknown|\?)$/i.test(value.trim())

// This reader never discovers identity: keys are annotations supplied by a human.
// Reusing an annotation on a later payload does not authorize a reschedule update.
export function parseOpenfootballFixture(fixture) {
  if (!fixture || !Array.isArray(fixture.samples) || fixture.samples.length < 1 || fixture.samples.length > 5) throw Error('Expected 1–5 annotated fixture samples')
  const provenance = fixture.provenance
  if (!provenance || provenance.license !== 'CC0-1.0' || !/^[a-f0-9]{40}$/.test(provenance.commit || '') || provenance.repository !== 'https://github.com/openfootball/football.json') throw Error('Expected pinned openfootball CC0 provenance')
  const keys = new Map()
  for (const sample of fixture.samples) keys.set(sample?.authoredKey, (keys.get(sample?.authoredKey) || 0) + 1)
  const records = fixture.samples.map(sample => {
    const issues = []
    const authoredKey = sample?.authoredKey
    if (typeof authoredKey !== 'string' || !/^atlas-openfootball-[a-z0-9-]+$/.test(authoredKey)) issues.push('invalid_authored_key')
    if (keys.get(authoredKey) > 1) issues.push('duplicate_authored_key')
    const rawRow = sample?.row ?? null
    const rowIsObject = rawRow !== null && typeof rawRow === 'object' && !Array.isArray(rawRow)
    const row = rowIsObject ? rawRow : {}
    if (!rowIsObject) issues.push('malformed_source_row')
    if (!validDate(row.date)) issues.push('invalid_date')
    const time = row.time === undefined || row.time === null ? null : row.time
    if (time !== null && !validClock(time)) issues.push('invalid_time')
    if (!participant(row.team1) || !participant(row.team2)) issues.push('missing_or_unresolved_participants')
    if (participant(row.team1) && participant(row.team2) && row.team1.trim() === row.team2.trim()) issues.push('repeated_participant_label')
    // Status is retained only when explicitly present. A score does not prove a
    // live/finished state. The real pilot rows contain no explicit status field.
    const status = row.status === undefined ? 'unresolved' : row.status
    if (!['unresolved', 'scheduled', 'tentative', 'postponed', 'cancelled'].includes(status)) issues.push('unsupported_status')
    return {
      authoredKey: authoredKey ?? null,
      keyKind: 'authored_fixture_annotation_not_official_uid',
      officialSourceEventId: null,
      canonicalEventId: null,
      identityStatus: 'unresolved',
      parserVersion: PARSER_VERSION,
      payloadHash: hash(rawRow),
      sourceRevision: provenance.commit,
      sourceRow: structuredClone(rawRow),
      originalDate: row.date ?? null,
      originalTime: time,
      temporalKind: time === null ? 'date_only' : 'source_local_time_unknown_zone',
      timezone: null,
      startsAtUtc: null,
      participants: [row.team1, row.team2].map(label => ({sourceLabel: label ?? null, canonicalRef: null})),
      status,
      statusEvidence: row.status === undefined ? null : 'explicit input status field; provenance review required',
      scoreInterpretation: 'not_used_to_infer_status',
      revisionDisposition: 'manual_review_only_no_update_or_merge',
      valid: issues.length === 0,
      issues,
      importEligible: false,
      publicationGate: 'review',
    }
  })
  return {parserVersion: PARSER_VERSION, importEligible: false, records}
}

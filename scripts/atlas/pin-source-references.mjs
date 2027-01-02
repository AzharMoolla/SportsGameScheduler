import {createHash} from 'node:crypto'

export const MAX_SOURCE_INDEX_BYTES = 32 * 1024 * 1024
const sourceIdPattern = /^atlas-url-[a-f0-9]{20}$/
const validId = value => typeof value === 'string' && value.length === 30 && sourceIdPattern.test(value)
const fail = code => {
  const error = new Error(`Source reference pinning failed: ${code}`)
  error.code = code
  throw error
}

// No file access: hash and lookup always consume the same caller-supplied bytes.
export function pinSourceReferences(input, requestedSourceIds) {
  if (!(input instanceof Uint8Array) || input.buffer instanceof SharedArrayBuffer) fail('INVALID_BUFFER')
  if (input.byteLength > MAX_SOURCE_INDEX_BYTES) fail('INPUT_TOO_LARGE')
  const snapshot = Buffer.from(input)
  if (!Array.isArray(requestedSourceIds) || requestedSourceIds.length === 0) fail('INVALID_REQUEST')
  const requested = [...requestedSourceIds]
  if (!requested.every(validId)) fail('INVALID_REQUEST_ID')
  if (new Set(requested).size !== requested.length) fail('DUPLICATE_REQUEST_ID')

  let index
  try {
    index = JSON.parse(new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(snapshot))
  } catch {
    fail('INVALID_JSON')
  }
  if (!index || Array.isArray(index) || index.schemaVersion !== 1 || !Array.isArray(index.sources)) fail('INVALID_INDEX_SCHEMA')
  const positions = new Map()
  for (const [position, source] of index.sources.entries()) {
    if (!source || typeof source !== 'object' || Array.isArray(source) || !validId(source.sourceId)) fail('INVALID_INDEX_ID')
    if (positions.has(source.sourceId)) fail('DUPLICATE_INDEX_ID')
    positions.set(source.sourceId, position)
  }
  if (requested.some(sourceId => !positions.has(sourceId))) fail('SOURCE_ID_NOT_FOUND')
  return {
    schemaVersion: 1,
    sourceIndexSha256: createHash('sha256').update(snapshot).digest('hex'),
    references: requested.map(sourceId => ({sourceId, pointer: `/sources/${positions.get(sourceId)}`})),
  }
}

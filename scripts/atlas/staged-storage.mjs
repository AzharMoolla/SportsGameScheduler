import {createHash} from 'node:crypto'

export const MAX_STAGED_DOCUMENT_BYTES = 256 * 1024
export const MAX_STAGED_DOCUMENTS = 20
// Leave headroom below the administrative connector's approximate 2 MB query ceiling.
export const MAX_STAGED_SQL_BYTES = 1_800_000
const fail = code => { throw new Error(`Staged storage rejected: ${code}`) }
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const safeText = value => typeof value === 'string' && !value.includes('\0') && value.isWellFormed()
const safePath = value => safeText(value) && /^docs\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.json$/.test(value)
const validSha = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const literal = text => "E'" + text.replace(/\\/g, '\\\\').replace(/'/g, "''") + "'"

function validateJsonStrings(value) {
  if (typeof value === 'string' && !safeText(value)) fail('UNSUPPORTED_JSON_STRING')
  if (Array.isArray(value)) value.forEach(validateJsonStrings)
  else if (object(value)) for (const [key, child] of Object.entries(value)) {
    if (!safeText(key)) fail('UNSUPPORTED_JSON_KEY')
    validateJsonStrings(child)
  }
}

function document(ref, buffers) {
  if (!object(ref) || !safePath(ref.path) || !validSha(ref.sha256)) fail('INVALID_REFERENCE')
  const input = buffers.get(ref.path)
  if (!(input instanceof Uint8Array) || input.buffer instanceof SharedArrayBuffer) fail('MISSING_OR_UNSAFE_BYTES')
  if (input.byteLength < 2 || input.byteLength > MAX_STAGED_DOCUMENT_BYTES) fail('DOCUMENT_SIZE')
  const bytes = Buffer.from(input)
  if (createHash('sha256').update(bytes).digest('hex') !== ref.sha256) fail('HASH_MISMATCH')
  let content, data
  try {
    content = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true}).decode(bytes)
    data = JSON.parse(content)
  } catch { fail('INVALID_UTF8_OR_JSON') }
  if (!object(data)) fail('JSON_OBJECT_REQUIRED')
  validateJsonStrings(data)
  if (data.privateResearchOnly === true || data.publicGitPublicationEligible === false || data.productionEligible === true) fail('EXPORT_OR_PRODUCTION_HOLD')
  return content
}

// Explicit reviewed selection only. No I/O, discovery, networking or automatic QA acceptance.
// The caller is responsible for independent review and source-policy permission.
export function prepareStagedDocuments(entries, buffers) {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > MAX_STAGED_DOCUMENTS || !(buffers instanceof Map)) fail('INVALID_SELECTION')
  const paths = new Set()
  return entries.map(entry => {
    if (!object(entry) || !safeText(entry.batchLabel) || entry.batchLabel.trim().length < 1 || entry.batchLabel.length > 80) fail('INVALID_BATCH_LABEL')
    const content = document(entry, buffers)
    if (paths.has(entry.path)) fail('DUPLICATE_DOCUMENT_PATH')
    paths.add(entry.path)
    if (!Array.isArray(entry.qaReferences) || entry.qaReferences.length < 1 || entry.qaReferences.length > 8) fail('INVALID_QA_REFERENCES')
    const qaPaths = new Set()
    const qaReferences = entry.qaReferences.map(ref => {
      document(ref, buffers)
      if (ref.path === entry.path || qaPaths.has(ref.path)) fail('DUPLICATE_OR_SELF_QA')
      qaPaths.add(ref.path)
      return {path:ref.path, sha256:ref.sha256}
    })
    return {sourcePath:entry.path, sourceSha256:entry.sha256, batchLabel:entry.batchLabel, content, qaReferences, storageStatus:'research_only', productionEligible:false}
  })
}

export function generateStagedStorageSql(entries, buffers) {
  const rows = prepareStagedDocuments(entries, buffers)
  const values = rows.map(row => '(' + [row.sourcePath,row.sourceSha256,row.batchLabel,row.content,JSON.stringify(row.qaReferences)].map(literal).join(', ') + "::jsonb, 'research_only', false)").join(',\n')
  const sql = 'insert into private.atlas_research_documents\n(source_path, source_sha256, batch_label, content, qa_references, storage_status, production_eligible)\nvalues\n' + values + '\non conflict (source_path, source_sha256) do nothing\nreturning source_path, source_sha256;\n'
  if (Buffer.byteLength(sql, 'utf8') > MAX_STAGED_SQL_BYTES) fail('SQL_SIZE')
  return sql
}

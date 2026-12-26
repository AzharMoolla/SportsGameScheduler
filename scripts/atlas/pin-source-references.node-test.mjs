import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync, readFileSync, writeFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {MAX_SOURCE_INDEX_BYTES, pinSourceReferences} from './pin-source-references.mjs'

const a = 'atlas-url-' + 'a'.repeat(20)
const b = 'atlas-url-' + 'b'.repeat(20)
const c = 'atlas-url-' + 'c'.repeat(20)
const bytes = sources => Buffer.from(JSON.stringify({schemaVersion: 1, sources}))
const row = sourceId => ({sourceId, url: 'https://example.invalid/research', references: []})
const errorCode = (callback, code) => assert.throws(callback, error => error.code === code && error.message === `Source reference pinning failed: ${code}`)

test('insertions and reorders repin by stable ID, never by a former position', () => {
  const old = pinSourceReferences(bytes([row(a), row(b)]), [b, a])
  const inserted = pinSourceReferences(bytes([row(c), row(a), row(b)]), [b, a])
  assert.deepEqual(inserted.references, [{sourceId: b, pointer: '/sources/2'}, {sourceId: a, pointer: '/sources/1'}])
  const currentBytes = bytes([row(b), row(c), row(a)])
  const current = pinSourceReferences(currentBytes, [b, a])
  assert.deepEqual(old.references, [{sourceId: b, pointer: '/sources/1'}, {sourceId: a, pointer: '/sources/0'}])
  assert.deepEqual(current.references, [{sourceId: b, pointer: '/sources/0'}, {sourceId: a, pointer: '/sources/2'}])
  const currentIndex = JSON.parse(currentBytes)
  for (const ref of current.references) assert.equal(currentIndex.sources[Number(ref.pointer.split('/')[2])].sourceId, ref.sourceId)
  assert.notEqual(current.sourceIndexSha256, old.sourceIndexSha256)
})

test('exact same bytes give same pointers and whole-byte SHA including whitespace', () => {
  const input = Buffer.from(' {"schemaVersion":1,"sources":[' + JSON.stringify(row(a)) + ']}\n')
  const original = Buffer.from(input)
  const result = pinSourceReferences(input, [a])
  assert.deepEqual(result, pinSourceReferences(new Uint8Array(input), [a]))
  assert.equal(result.sourceIndexSha256, createHash('sha256').update(input).digest('hex'))
  assert.notEqual(result.sourceIndexSha256, pinSourceReferences(bytes([row(a)]), [a]).sourceIndexSha256)
  assert.deepEqual(input, original)
  assert.deepEqual(Object.keys(result).sort(), ['references', 'schemaVersion', 'sourceIndexSha256'])
  assert.equal(JSON.stringify(result).includes('example.invalid'), false)
})

test('caller snapshot stays pinned when its file or original buffer changes later', () => {
  const dir = mkdtempSync(join(tmpdir(), 'silbo-source-pins-'))
  try {
    const file = join(dir, 'synthetic-index.json')
    writeFileSync(file, bytes([row(a), row(b)]))
    const snapshot = readFileSync(file)
    writeFileSync(file, bytes([row(b), row(a)]))
    const result = pinSourceReferences(snapshot, [a])
    assert.equal(result.references[0].pointer, '/sources/0')
    assert.equal(pinSourceReferences(readFileSync(file), [a]).references[0].pointer, '/sources/1')
    const pinnedHash = result.sourceIndexSha256
    snapshot.fill(0)
    assert.equal(result.sourceIndexSha256, pinnedHash)
    assert.equal(result.references[0].sourceId, a)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test('missing IDs never fall back to URLs, references, original IDs or near matches', () => {
  const input = bytes([{...row(b), originalSourceIds: [a], references: [{sourceId: a}], note: a}])
  errorCode(() => pinSourceReferences(input, [a]), 'SOURCE_ID_NOT_FOUND')
  errorCode(() => pinSourceReferences(bytes([row(a)]), [c]), 'SOURCE_ID_NOT_FOUND')
  for (const id of [a.toUpperCase(), a + ' ', a + '\n', ' ' + a, a.slice(0, -1), 'https://example.invalid', null, 1]) {
    errorCode(() => pinSourceReferences(bytes([row(a)]), [id]), 'INVALID_REQUEST_ID')
  }
})

test('duplicate requests reject explicitly; duplicate and malformed index identities fail closed', () => {
  errorCode(() => pinSourceReferences(bytes([row(a)]), [a, a]), 'DUPLICATE_REQUEST_ID')
  errorCode(() => pinSourceReferences(bytes([row(a), row(a)]), [a]), 'DUPLICATE_INDEX_ID')
  // Invalid or duplicate unrequested entries invalidate the whole snapshot too.
  errorCode(() => pinSourceReferences(bytes([row(a), row(b), row(b)]), [a]), 'DUPLICATE_INDEX_ID')
  for (const invalid of [null, [], {}, row(''), row(a + '\n'), row('atlas-url-' + 'g'.repeat(20)), row(1)]) {
    errorCode(() => pinSourceReferences(bytes([row(a), invalid]), [a]), 'INVALID_INDEX_ID')
  }
})

test('malformed input and UTF-8 errors expose fixed codes without payloads', () => {
  const secret = 'PRIVATE_SYNTHETIC_BODY_DO_NOT_ECHO'
  for (const input of [Buffer.from('{"' + secret), Buffer.from([0xff])]) errorCode(() => pinSourceReferences(input, [a]), 'INVALID_JSON')
  for (const value of [null, [], {}, {schemaVersion: 2, sources: []}, {schemaVersion: 1, sources: {}}]) {
    errorCode(() => pinSourceReferences(Buffer.from(JSON.stringify(value)), [a]), 'INVALID_INDEX_SCHEMA')
  }
  for (const request of [null, {}, [], secret]) errorCode(() => pinSourceReferences(bytes([row(a)]), request), 'INVALID_REQUEST')
  for (const input of [null, {}, 'private body', new ArrayBuffer(1), new Uint8Array(new SharedArrayBuffer(1))]) {
    errorCode(() => pinSourceReferences(input, [a]), 'INVALID_BUFFER')
  }
  errorCode(() => pinSourceReferences(Buffer.alloc(MAX_SOURCE_INDEX_BYTES + 1), [a]), 'INPUT_TOO_LARGE')
})

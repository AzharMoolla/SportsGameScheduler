import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {prepareStagedDocuments,generateStagedStorageSql,MAX_STAGED_DOCUMENT_BYTES,MAX_STAGED_SQL_BYTES} from './staged-storage.mjs'

const hash = bytes => createHash('sha256').update(bytes).digest('hex')
function fixture(content = JSON.stringify({name:"Côte d'Ivoire",path:'a\\b',productionEligible:false})) {
  const bytes = Buffer.from(content)
  const qa = Buffer.from('{"status":"manual-review-required"}')
  return {entries:[{path:'docs/sport-1.json',sha256:hash(bytes),batchLabel:'208',qaReferences:[{path:'docs/qa-1.json',sha256:hash(qa)}]}],buffers:new Map([['docs/sport-1.json',bytes],['docs/qa-1.json',qa]])}
}
const prep = f => prepareStagedDocuments(f.entries,f.buffers)
test('exact UTF8 content and manual QA status preserved without promotion', () => {
  const f=fixture(); const [row]=prep(f)
  assert.equal(row.content,f.buffers.get('docs/sport-1.json').toString())
  assert.equal(row.productionEligible,false)
  assert.equal(row.storageStatus,'research_only')
  assert.deepEqual(row.qaReferences,f.entries[0].qaReferences)
})
test('SQL uses escape literals and stable conflict key without overwrites', () => {
  const f=fixture();const sql=generateStagedStorageSql(f.entries,f.buffers)
  assert.match(sql,/Côte d''Ivoire/);assert.ok(sql.includes('a'+'\\'.repeat(4)+'b'))
  assert.match(sql,/on conflict \(source_path, source_sha256\) do nothing/)
  assert.match(sql,/returning source_path, source_sha256;/)
  assert.doesNotMatch(sql,/do update|public\.events|public\.watch_links/)
})
test('tampered content and QA hashes rejected',()=>{
  for(const name of ['docs/sport-1.json','docs/qa-1.json']) { const f=fixture();f.buffers.set(name,Buffer.from('{}'));assert.throws(()=>prep(f),/HASH_MISMATCH/) }
})
test('traversal, absolute, backslash and SQL path attacks rejected',()=>{
  for(const path of ['docs/../secret.json','/docs/a.json','docs//a.json','docs/a\\b.json',"docs/a');drop.json",'docs/a.json\0']) {const f=fixture();f.entries[0].path=path;assert.throws(()=>prep(f),/INVALID_REFERENCE/)}
})
test('all selected root hold markers rejected on source and QA',()=>{
  for(const marker of [{privateResearchOnly:true},{publicGitPublicationEligible:false},{productionEligible:true}]) {
    assert.throws(()=>prep(fixture(JSON.stringify(marker))),/EXPORT_OR_PRODUCTION_HOLD/)
    const f=fixture();const b=Buffer.from(JSON.stringify(marker));f.buffers.set('docs/qa-1.json',b);f.entries[0].qaReferences[0].sha256=hash(b);assert.throws(()=>prep(f),/EXPORT_OR_PRODUCTION_HOLD/)
  }
})
test('malformed UTF8 and nonobject JSON rejected',()=>{
  for(const b of [Buffer.from([0xc0,0xaf]),Buffer.from('[]'),Buffer.from('null'),Buffer.from('{ ')]) {const f=fixture();f.buffers.set('docs/sport-1.json',b);f.entries[0].sha256=hash(b);assert.throws(()=>prep(f),/INVALID_UTF8_OR_JSON|JSON_OBJECT_REQUIRED/)}
})
test('NUL and unpaired surrogates rejected including nested keys',()=>{
  for(const text of ['{"v":"\\u0000"}','{"v":"\\ud800"}','{"\\u0000":1}','{"v":[{"x":"\\udfff"}]}']) assert.throws(()=>prep(fixture(text)),/UNSUPPORTED_JSON/)
  const f=fixture();f.entries[0].batchLabel='x\0';assert.throws(()=>prep(f),/INVALID_BATCH_LABEL/)
})
test('document, selection and QA budgets enforced',()=>{
  assert.throws(()=>prep(fixture(JSON.stringify({x:'a'.repeat(MAX_STAGED_DOCUMENT_BYTES)}))),/DOCUMENT_SIZE/)
  const f=fixture();assert.throws(()=>prepareStagedDocuments([],f.buffers),/INVALID_SELECTION/)
  assert.throws(()=>prepareStagedDocuments(Array(21).fill(f.entries[0]),f.buffers),/INVALID_SELECTION/)
  for(const refs of [[],Array(9).fill(f.entries[0].qaReferences[0])]) {f.entries[0].qaReferences=refs;assert.throws(()=>prep(f),/INVALID_QA_REFERENCES/)}
})
test('duplicate selected path, duplicate QA and selfQA rejected',()=>{
  const f=fixture();assert.throws(()=>prepareStagedDocuments([...f.entries,...f.entries],f.buffers),/DUPLICATE_DOCUMENT_PATH/)
  f.entries[0].qaReferences.push(f.entries[0].qaReferences[0]);assert.throws(()=>prep(f),/DUPLICATE_OR_SELF_QA/)
  f.entries[0].qaReferences=[{path:f.entries[0].path,sha256:f.entries[0].sha256}];assert.throws(()=>prep(f),/DUPLICATE_OR_SELF_QA/)
})
test('missing and shared mutable buffers rejected',()=>{
  const f=fixture();f.buffers.delete('docs/qa-1.json');assert.throws(()=>prep(f),/MISSING_OR_UNSAFE_BYTES/)
  f.buffers.set('docs/qa-1.json',new Uint8Array(new SharedArrayBuffer(2)));assert.throws(()=>prep(f),/MISSING_OR_UNSAFE_BYTES/)
})

function selection(count, value) {
  const f=fixture(JSON.stringify({value}));const original=f.entries[0]
  f.entries=Array.from({length:count},(_,i)=>({...original,path:`docs/sport-${i}.json`}))
  const bytes=f.buffers.get(original.path)
  for(const entry of f.entries) f.buffers.set(entry.path,bytes)
  return f
}
test('valid multi-document selection must fit one connector query',()=>{
  const small=selection(7,'a'.repeat(250000))
  assert.equal(prep(small).length,7)
  assert.ok(Buffer.byteLength(generateStagedStorageSql(small.entries,small.buffers),'utf8')<=MAX_STAGED_SQL_BYTES)
  const large=selection(9,'a'.repeat(250000))
  assert.equal(prep(large).length,9)
  assert.throws(()=>generateStagedStorageSql(large.entries,large.buffers),/SQL_SIZE/)
})
test('query ceiling counts Unicode UTF8 bytes rather than characters',()=>{
  const f=selection(8,'界'.repeat(75000))
  const rows=prep(f)
  assert.ok(rows.reduce((sum,row)=>sum+row.content.length,0)<MAX_STAGED_SQL_BYTES)
  assert.ok(rows.every(row=>Buffer.byteLength(row.content,'utf8')<=MAX_STAGED_DOCUMENT_BYTES))
  assert.throws(()=>generateStagedStorageSql(f.entries,f.buffers),/SQL_SIZE/)
})
test('SQL escaping expansion counts toward the final query ceiling',()=>{
  const f=selection(5,"'".repeat(200000))
  const rows=prep(f)
  assert.ok(rows.reduce((sum,row)=>sum+Buffer.byteLength(row.content,'utf8'),0)<MAX_STAGED_SQL_BYTES)
  assert.throws(()=>generateStagedStorageSql(f.entries,f.buffers),/SQL_SIZE/)
})

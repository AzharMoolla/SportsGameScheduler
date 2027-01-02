import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseCsv,normalizeUrl,reconcile} from './reconcile-sources.mjs'
test('CSV retains embedded commas, quotes and multiline evidence',()=>{
  assert.deepEqual(parseCsv('id,evidence\r\n1,"a,b\n""quoted"""\r\n'),[{id:'1',evidence:'a,b\n"quoted"'}])
  assert.throws(()=>parseCsv('id,evidence\n1,"unfinished'))
})
test('URL identity retains season, path, protocol and router distinction',()=>{
  assert.equal(normalizeUrl('https://a.example/events?year=2027&utm_source=x'),'https://a.example/events?year=2027')
  assert.notEqual(normalizeUrl('https://a.example/events?year=2026'),normalizeUrl('https://a.example/events?year=2027'))
  assert.notEqual(normalizeUrl('https://a.example/#/sport/a'),normalizeUrl('https://a.example/#/sport/b'))
  assert.notEqual(normalizeUrl('http://a.example/events'),normalizeUrl('https://a.example/events'))
})
test('Repeated intake preserves provenance without repeating source records',()=>{
  const records=[{url:'https://a.example/events',original_source_id:'one'},{url:'https://a.example/events?utm_source=x',original_source_id:'two'}]
  const first=reconcile(records),repeat=reconcile(records)
  assert.equal(first.length,1);assert.equal(first[0].observations.length,2)
  assert.equal(first[0].staging_source_id,repeat[0].staging_source_id)
  assert.equal(first[0].production_import_eligible,false)
})

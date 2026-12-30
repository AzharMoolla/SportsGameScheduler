import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join,dirname} from 'node:path'
import {researchIndex,loadResearchDocuments,withEditionReceipts} from './build-research-index.mjs'
import {readEditionIndex} from './edition-index.mjs'
const core={uniqueUrlCount:1,sources:[{normalized_url:'https://example.org/events',staging_source_id:'original-id',observations:[{original_source_id:'P3-001'}]}]}
test('repeated research references share source identity and preserve original provenance',()=>{
  const result=researchIndex(core,[{file:'one',data:{source:'https://example.org/events'}},{file:'two',data:{url:'https://example.org/events?utm_source=x'}}])
  assert.equal(result.sources.length,1);assert.equal(result.sources[0].sourceId,'original-id');assert.equal(result.sources[0].references.length,2);assert.deepEqual(result.sources[0].originalSourceIds,['P3-001'])
})
test('media and license links never confer schedule import permission',()=>{
  const result=researchIndex(core,[{file:'photos',data:{filePageUrl:'https://example.org/photo',licenseUrl:'https://example.org/license'}}])
  assert.equal(result.counts.newResearchUrls,2);assert(result.sources.every(s=>s.productionEligible===false))
  assert.equal(result.sources.find(s=>s.url.endsWith('/license')).references[0].role,'license_reference')
})
test('duplicate documents do not multiply sources or provenance references',()=>{
  const doc={file:'one',data:{source:'https://example.org/new'}}
  const result=researchIndex(core,[doc,doc,doc])
  assert.equal(result.sources.length,2)
  assert.equal(result.counts.newResearchUrls,1)
  assert.deepEqual(result.sources.find(source=>source.newToOriginalRegistry).references,[{file:'one',pointer:'/source',role:'research_reference'}])
})

test('leave credential-shaped URLs out of the public source index', () => {
  const data = [
    'https://example.test/calendar?event=17',
    'https://example.test/calendar?token=example',
    'https://reader:example@example.test/calendar',
  ]
  const report = researchIndex(core, [{ file: 'edition', data }])
  assert.equal(report.counts.newResearchUrls, 1)
  assert.ok(report.sources.some(row => row.url.endsWith('?event=17')))
})

function withDocuments(run) {
  const tempRoot=resolve(tmpdir())
  const root=mkdtempSync(join(tempRoot,'atlas-index-'))
  try {mkdirSync(join(root,'docs'));writeFileSync(join(root,'docs/valid.json'),'{}');run(root)}
  finally {assert.equal(dirname(resolve(root)),tempRoot);rmSync(root,{recursive:true,force:true})}
}
test('selected missing input fails instead of silently reducing evidence',()=>withDocuments(root=>{
  assert.throws(()=>loadResearchDocuments(root,['docs/valid.json','docs/missing.json']),/ENOENT/)
}))
test('invalid selected JSON fails before a report can be produced',()=>withDocuments(root=>{
  writeFileSync(join(root,'docs/broken.json'),'{')
  assert.throws(()=>loadResearchDocuments(root,['docs/valid.json','docs/broken.json']),SyntaxError)
}))
test('manifest rejects empty, duplicate, traversal, absolute and non-JSON selections',()=>withDocuments(root=>{
  for(const selection of [null,{},[],['docs/valid.json','docs/valid.json'],['docs/../secret.json'],['/docs/valid.json'],['docs\\valid.json'],['docs/a.json\n'],['docs/a.md'],[42]]) assert.throws(()=>loadResearchDocuments(root,selection),/Invalid research index input manifest/)
}))
test('selected documents retain their path and parsed data',()=>withDocuments(root=>{
  assert.deepEqual(loadResearchDocuments(root,['docs/valid.json']),[{file:'docs/valid.json',data:{}}])
}))
test('explicit real selection loads every reviewed input and retains held output',()=>{
  const root=resolve(import.meta.dirname,'../..')
  const files=JSON.parse(readFileSync(resolve(import.meta.dirname,'research-index-inputs.json'),'utf8'))
  const editions=readEditionIndex()
  const selection=withEditionReceipts(files,editions)
  assert(selection.length>files.length)
  for (const edition of editions.filter(row=>row.receipt)) assert(selection.includes('docs/'+edition.file))
  const docs=loadResearchDocuments(root,selection)
  const report=researchIndex(JSON.parse(readFileSync(resolve(root,'docs/data/atlas-sources-reconciled.json'),'utf8')),docs)
  report.indexedFiles=docs.map(doc=>doc.file)
  assert.deepEqual(report.indexedFiles,selection)
  assert(report.sources.every(source=>source.productionEligible===false))
  assert.equal(new Set(report.sources.map(source=>source.sourceId)).size,report.sources.length)
})

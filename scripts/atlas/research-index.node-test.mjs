import {test} from 'node:test'
import assert from 'node:assert/strict'
import {researchIndex} from './build-research-index.mjs'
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
test('rebuilding the same source index cannot append another source',()=>{
  const docs=[{file:'one',data:{source:'https://example.org/new'}}]
  assert.deepEqual(researchIndex(core,docs),researchIndex(core,docs))
})

import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {normalizeUrl} from './reconcile-sources.mjs'

export function researchIndex(core,documents){
  const rows=new Map(core.sources.map(source=>[source.normalized_url,{sourceId:source.staging_source_id,url:source.normalized_url,originalSourceIds:source.observations.map(o=>o.original_source_id),newToOriginalRegistry:false,references:[],productionEligible:false}]))
  for(const {file,data} of documents){
    function visit(value,pointer){
      if(typeof value==='string'&&/^https?:\/\/\S+$/.test(value)){
        const url=normalizeUrl(value)
        if(!rows.has(url))rows.set(url,{sourceId:'atlas-url-'+createHash('sha256').update(url).digest('hex').slice(0,20),url,originalSourceIds:[],newToOriginalRegistry:true,references:[],productionEligible:false})
        const role=/license|licence/i.test(pointer)?'license_reference':/filePageUrl/.test(pointer)?'media_file_reference':/terms|policy/i.test(pointer)?'policy_reference':'research_reference'
        rows.get(url).references.push({file,pointer,role})
      }else if(Array.isArray(value))value.forEach((item,index)=>visit(item,pointer+'/'+index))
      else if(value&&typeof value==='object')for(const [key,item]of Object.entries(value))visit(item,pointer+'/'+key)
    }
    visit(data,'')
  }
  const sources=[...rows.values()].sort((a,b)=>a.url.localeCompare(b.url))
  for(const source of sources)source.references=[...new Map(source.references.map(ref=>[JSON.stringify(ref),ref])).values()]
  if(new Set(sources.map(source=>source.sourceId)).size!==sources.length)throw Error('Staging source hash collision')
  return {schemaVersion:1,scope:'URL/provenance dependency index only; not entity deduplication, permission clearance or approved fetch targets',counts:{originalUrlGroups:core.uniqueUrlCount,totalUrlGroups:sources.length,newResearchUrls:sources.filter(s=>s.newToOriginalRegistry).length,referencedExistingUrls:sources.filter(s=>!s.newToOriginalRegistry&&s.references.length).length},sources}
}
if(process.argv[1]&&resolve(process.argv[1])===import.meta.filename){
  const root=resolve(import.meta.dirname,'../..')
  const files=[
      "docs/atlas-korfball-research.json",
      "docs/atlas-image-research-01.json",
      "docs/atlas-image-research-02.json",
      "docs/atlas-event-research-01.json",
      "docs/atlas-event-research-02.json",
      "docs/atlas-source-currentness-03.json",
      "docs/atlas-audience-identity-join.json",
      "docs/data/atlas-popularity.json",
      "docs/data/atlas-audience-review.json",
      "docs/data/atlas-audience-review-02.json",
      "docs/data/atlas-source-permissions-01.json",
      "docs/data/atlas-directory-yield-01.json",
      "docs/data/atlas-venue-coordinates-01.json",
      "docs/data/atlas-venue-validation-01.json",
      "docs/data/atlas-venue-footprint-01.json",
      "docs/atlas-open-calendar-sources-01.json",
      "docs/atlas-open-calendar-sources-02.json",
      "docs/data/atlas-openfootball-fixture-01.json",
      "docs/atlas-taxonomy-rules-review-02.json",
      "docs/atlas-guide-research-02.json",
      "docs/atlas-viewing-research-01.json",
      "docs/atlas-source-currentness-04.json",
      "docs/atlas-global-expansion-04a.json",
      "docs/atlas-global-expansion-04b.json",
      "docs/atlas-global-expansion-04c.json",
      "docs/atlas-global-expansion-05a.json",
      "docs/atlas-global-expansion-05b.json",
      "docs/atlas-global-expansion-05c.json",
      "docs/atlas-global-validation-04.json",
      "docs/atlas-korea-directory-permission-01.json",
      "docs/data/atlas-noc-html-fixture-01.json",
      "docs/atlas-global-expansion-06a.json",
      "docs/atlas-global-expansion-06b.json",
      "docs/atlas-global-expansion-06c.json",
      "docs/atlas-global-expansion-07a.json",
      "docs/atlas-global-expansion-07b.json",
      "docs/atlas-global-expansion-07c.json",
      "docs/atlas-global-validation-07.json",
      "docs/data/atlas-research-corrections.json",
      "docs/atlas-global-expansion-08a.json",
      "docs/atlas-global-expansion-08b.json",
      "docs/atlas-global-expansion-09a.json",
      "docs/atlas-global-expansion-09b.json",
      "docs/atlas-country-bhutan-08c.json",
      "docs/atlas-country-bhutan-validation-08c.json",
      "docs/atlas-global-validation-08-09.json",
      "docs/atlas-global-expansion-10a.json",
      "docs/atlas-global-expansion-10b.json",
      "docs/atlas-global-expansion-11c.json",
      "docs/atlas-global-validation-10-11.json",
      "docs/atlas-native-format-source-11.json",
      "docs/atlas-global-expansion-12a.json",
      "docs/atlas-global-expansion-12b.json",
      "docs/atlas-global-validation-12.json",
      "docs/atlas-licensed-calendar-yield-12.json",
      "docs/atlas-licensed-calendar-yield-13.json",
      "docs/atlas-licensed-calendar-validation-13.json",
      "docs/atlas-global-expansion-13a.json",
      "docs/atlas-global-expansion-13b.json",
      "docs/atlas-global-validation-13.json",
      "docs/data/atlas-source-policy-overrides.json",
      "docs/atlas-global-expansion-14a.json",
      "docs/atlas-global-expansion-14b.json",
      "docs/atlas-global-validation-14.json",
      "docs/atlas-global-expansion-15a.json",
      "docs/atlas-global-expansion-15b.json",
      "docs/atlas-global-validation-15.json",
      "docs/atlas-global-expansion-16a.json",
      "docs/atlas-global-expansion-16b.json",
      "docs/atlas-global-validation-16.json",
      "docs/atlas-global-expansion-17a.json",
      "docs/atlas-global-expansion-17b.json",
      "docs/atlas-global-validation-17.json",
      "docs/atlas-global-expansion-18a.json",
      "docs/atlas-global-expansion-18b.json",
      "docs/atlas-global-validation-18.json",
      "docs/atlas-global-expansion-19a.json",
      "docs/atlas-global-expansion-19b.json",
      "docs/atlas-global-validation-19.json",
      "docs/atlas-global-expansion-20a.json",
      "docs/atlas-global-expansion-20b.json",
      "docs/atlas-global-validation-20.json",
      "docs/atlas-global-expansion-21a.json",
      "docs/atlas-global-expansion-21b.json",
      "docs/atlas-global-validation-21a.json",
      "docs/atlas-global-validation-21b.json",
      "docs/atlas-korfball-notables-22.json",
      "docs/atlas-korfball-notables-validation-22.json",
      "docs/atlas-source-event-identity-22.json",
      "docs/atlas-source-event-identity-validation-22.json",
      "docs/atlas-korfball-variants-23.json",
      "docs/atlas-korfball-variants-validation-23.json",
      "docs/atlas-new-sport-identity-24.json",
      "docs/atlas-new-sport-identity-validation-24.json",
      "docs/data/atlas-guide-revisions-25.json",
      "docs/atlas-guide-versioning-validation-25.json",
      "docs/atlas-media-references-26.json",
      "docs/atlas-media-references-validation-26.json",
      "docs/atlas-viewing-research-27.json",
      "docs/atlas-viewing-validation-27.json",
      "docs/atlas-audience-research-28.json",
      "docs/atlas-audience-validation-28.json",
      "docs/atlas-guide-novuss-29.json",
      "docs/atlas-guide-novuss-validation-29.json",
      "docs/atlas-guide-ringo-29.json",
      "docs/atlas-guide-ringo-validation-29.json",
      "docs/atlas-shax-identity-31.json",
      "docs/atlas-shax-identity-validation-31.json",
      "docs/atlas-open-pdf-source-32.json",
      "docs/atlas-country-guernsey-33.json",
      "docs/atlas-country-guernsey-validation-33.json",
      "docs/atlas-country-fiji-33.json",
      "docs/atlas-country-fiji-validation-33.json",
      "docs/atlas-event-research-34.json",
      "docs/atlas-event-validation-34.json",
      "docs/atlas-next-research-batches-36.json",
      "docs/atlas-research-refresh-37.json",
      "docs/atlas-research-refresh-validation-37.json",
      "docs/atlas-takraw-research-38.json",
      "docs/atlas-takraw-validation-38.json",
      "docs/atlas-abula-research-40.json",
      "docs/atlas-abula-validation-40.json",
      "docs/atlas-khuru-research-41.json",
      "docs/atlas-khuru-validation-41.json",
      "docs/atlas-moringue-research-42.json",
      "docs/atlas-moringue-validation-42.json",
      "docs/atlas-research-child-status-43.json",
      "docs/atlas-research-child-status-validation-43.json",
      "docs/atlas-traditional-game-compilation-45.json",
      "docs/atlas-traditional-game-compilation-validation-45.json",
      "docs/atlas-ringo-photo-reference-47.json",
      "docs/atlas-ringo-photo-reference-validation-47.json"
  ]
  const docs=files.filter(file=>existsSync(resolve(root,file))).map(file=>({file,data:JSON.parse(readFileSync(resolve(root,file),'utf8'))}))
  const report=researchIndex(JSON.parse(readFileSync(resolve(root,'docs/data/atlas-sources-reconciled.json'),'utf8')),docs)
  report.indexedFiles=docs.map(doc=>doc.file)
  writeFileSync(resolve(root,'docs/data/atlas-research-source-index.json'),JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report.counts))
}

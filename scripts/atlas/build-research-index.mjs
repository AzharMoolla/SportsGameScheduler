import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {normalizeUrl} from './reconcile-sources.mjs'
import {readEditionIndex} from './edition-index.mjs'

function hasCredentialParameters(url) {
  return Boolean(url.username || url.password || [...url.searchParams.keys()].some(key =>
    /^(?:token|secret|key|api[-_]?key|auth(?:orization)?|access_token|password|credential|x-amz-.+)$/i.test(key)))
}

export function researchIndex(core,documents){
  if(core.sources.some(source=>hasCredentialParameters(new URL(source.normalized_url))))throw Error('A core source URL contains a credential parameter')
  const rows=new Map(core.sources.map(source=>[source.normalized_url,{sourceId:source.staging_source_id,url:source.normalized_url,originalSourceIds:source.observations.map(o=>o.original_source_id),newToOriginalRegistry:false,references:[],productionEligible:false}]))
  for(const {file,data} of documents){
    function visit(value,pointer){
      if(typeof value==='string'&&/^https?:\/\/\S+$/.test(value)){
        const url=normalizeUrl(value)
        if(hasCredentialParameters(new URL(url)))return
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
export function loadResearchDocuments(root, files) {
  if (!Array.isArray(files) || files.length === 0 || new Set(files).size !== files.length || files.some(file => typeof file !== 'string' || !/^docs\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+[.]json$/.test(file))) throw Error('Invalid research index input manifest')
  return files.map(file => ({file, data:JSON.parse(readFileSync(resolve(root,file),'utf8'))}))
}

export function withEditionReceipts(files, editions) {
  const seen = new Set(files)
  const editionFiles = new Set(editions.filter(row => row.receipt).map(row => 'docs/' + row.file))
  return [...files, ...[...editionFiles].filter(file => !seen.has(file))]
}

if(process.argv[1]&&resolve(process.argv[1])===import.meta.filename){
  const root=resolve(import.meta.dirname,'../..')
  const files=JSON.parse(readFileSync(resolve(import.meta.dirname,'research-index-inputs.json'),'utf8'))
  const docs=loadResearchDocuments(root,withEditionReceipts(files,readEditionIndex()))
  const report=researchIndex(JSON.parse(readFileSync(resolve(root,'docs/data/atlas-sources-reconciled.json'),'utf8')),docs)
  report.indexedFiles=docs.map(doc=>doc.file)
  writeFileSync(resolve(root,'docs/data/atlas-research-source-index.json'),JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report.counts))
}

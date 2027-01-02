import {readFileSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'

const root=resolve(import.meta.dirname,'../..')
const revision='1392518512'
const sourceUrl=`https://en.wikipedia.org/w/index.php?oldid=${revision}&title=List_of_sports`
const hash=text=>createHash('sha256').update(text).digest('hex')
export const normalizeLabel=text=>text.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim()

// Executed in an offline DOM with scripts and every network request disabled.
export function extractWikiEntries() {
  const article=document.querySelector('.mw-parser-output')
  if(!article)throw Error('Missing article body')
  const path=[], occurrences=[], categories=[], headings=[]
  let stopped=false
  for(const node of article.querySelectorAll('h2,h3,h4,h5,h6,li')) {
    if(/^H[2-6]$/.test(node.tagName)) {
      const text=node.textContent.replace(/\[edit\]/g,'').trim()
      if(['See also','References','External links','Notes'].includes(text)){stopped=true;continue}
      if(stopped)continue
      const depth=Number(node.tagName[1])-2
      path.length=depth;path[depth]=text
      if(depth===0)categories.push(text)
      headings.push({label:text,sectionPath:[...path],state:'context_requires_scope_review'})
      continue
    }
    if(stopped||!path[0]||node.closest('.navbox,.vertical-navbox,.sidebar,.reflist,.hatnote,.gallery,figure,nav'))continue
    const own=node.cloneNode(true)
    own.querySelectorAll('ul,ol,sup,style,script,.mw-editsection').forEach(n=>n.remove())
    const label=own.textContent.replace(/\s+/g,' ').trim()
    if(!label)continue
    const links=[...own.querySelectorAll('a')].filter(a=>
      a.getAttribute('title')&&!a.getAttribute('title').startsWith('File:')&&
      (/^(?:\.\/|\/wiki\/|https:\/\/en\.wikipedia\.org\/wiki\/)/.test(a.getAttribute('href')||'')||a.classList.contains('new'))
    ).map(a=>({label:a.textContent.trim(),articleTitle:a.getAttribute('title').replace(/ \(page does not exist\)$/,''),
      url:new URL(a.getAttribute('href'),'https://en.wikipedia.org/wiki/List_of_sports').href,
      redlink:a.classList.contains('new')}))
    const listParents=[]
    let parent=node.parentElement?.closest('li')
    while(parent){const copy=parent.cloneNode(true);copy.querySelectorAll('ul,ol,sup,style,script').forEach(n=>n.remove());listParents.unshift(copy.textContent.replace(/\s+/g,' ').trim());parent=parent.parentElement?.closest('li')}
    occurrences.push({sectionPath:[...path],listParents,label,links})
  }
  return {categories,headings,occurrences}
}

export function groupOccurrences(occurrences) {
  const groups=new Map()
  for(const [i,row] of occurrences.entries()) {
    const primary=row.links[0]
    const identity=primary?'article:'+primary.articleTitle:'unlinked:'+normalizeLabel([...row.sectionPath,...(row.listParents||[]),row.label].join(' / '))
    if(!groups.has(identity))groups.set(identity,{id:'WIKI-'+hash(identity).slice(0,16),label:primary?.label||row.label,
      articleTitle:primary?.articleTitle||null,articleUrl:primary?.url||null,
      occurrences:[],identityState:'candidate_requires_scope_review',canonicalSportId:null,
      publicationEligible:false,importEligible:false})
    groups.get(identity).occurrences.push({occurrenceId:`WIKI-OCC-${String(i+1).padStart(4,'0')}`,...row})
  }
  return [...groups.values()]
}

function csv(text) {
  const rows=[];let row=[],field='',quoted=false
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++}else if(c==='"')quoted=false;else field+=c}
    else if(c==='"')quoted=true
    else if(c===','){row.push(field);field=''}
    else if(c==='\n'){row.push(field.replace(/\r$/,''));if(row.some(Boolean))rows.push(row);row=[];field=''}
    else field+=c
  }
  if(quoted)throw Error('Unclosed CSV quote')
  if(field||row.length){row.push(field.replace(/\r$/,''));rows.push(row)}
  const header=rows.shift()
  return rows.map(r=>Object.fromEntries(header.map((k,i)=>[k,r[i]||''])))
}

export function matchLabels(records, candidates) {
  const index=new Map()
  for(const item of candidates)for(const label of [item.label,item.articleTitle,...item.occurrences.flatMap(o=>[o.label,...o.links.flatMap(l=>[l.label,l.articleTitle])])].filter(Boolean)) {
    const key=normalizeLabel(label)
    if(!index.has(key))index.set(key,new Set())
    index.get(key).add(item.id)
  }
  return records.map(row=>({...row,wikiCandidateIds:[...(index.get(normalizeLabel(row.label))||[])],
    matchState:index.has(normalizeLabel(row.label))?'exact_label_candidate_not_identity_acceptance':'no_exact_label_match_not_proven_missing'}))
}

async function main() {
  const htmlPath=process.argv[2]
  if(!htmlPath)throw Error('Usage: node scripts/atlas/wiki-inventory.mjs cached-pinned-html [atlas-archive-root]')
  const html=readFileSync(resolve(htmlPath),'utf8')
  if(html.match(/"wgRevisionId":(\d+)/)?.[1]!==revision||!html.includes('List of sports'))throw Error('Wrong pinned inventory revision')
  const {chromium}=await import('@playwright/test')
  const browser=await chromium.launch()
  let extracted
  try {
    const page=await browser.newPage({javaScriptEnabled:false})
    await page.route('**/*',request=>request.abort())
    await page.setContent(html,{waitUntil:'domcontentloaded'})
    extracted=await page.evaluate(extractWikiEntries)
  }finally{await browser.close()}
  if(extracted.categories.length!==30||extracted.occurrences.length<1000)throw Error('Unexpected source structure; inspect before replacing baseline')
  const candidates=groupOccurrences(extracted.occurrences)
  const archive=resolve(process.argv[3]||'C:/Users/azhar/.codex/handoffs/silbo-2026-12-17/master-package/06_SPORTS_ATLAS')
  const inputs=[]
  const read=(file,base=root)=>{const bytes=readFileSync(resolve(base,file));inputs.push({file,sha256:hash(bytes)});return bytes.toString('utf8').replace(/^\uFEFF/,'')}
  const p1=[...read('phase_1/SILBO_ATLAS_PART_00_MASTER_TAXONOMY.md',archive).matchAll(/^\| (SP-\d+) \| ([^|]+) \| CANDIDATE \|/gm)].map(m=>({id:m[1],label:m[2].trim(),phase:1}))
  const later=[2,3].flatMap(n=>csv(read(`phase_${n}/data/SILBO_V0${n}_TAXONOMY_ADDITIONS.csv`,archive)).map(r=>({id:r.id,label:r.label,phase:n})))
  if(p1.length!==717||later.length!==28)throw Error('Unexpected existing taxonomy shape')
  const taxonomy=JSON.parse(read('docs/data/atlas-taxonomy-review.json'))
  const domain=read('src/domain/sports.ts')
  const routeBlock=domain.slice(domain.indexOf('export const sports:'),domain.indexOf('export const sportRoutes'))
  const routes=[...routeBlock.matchAll(/\{\s*key: '([^']+)',\s*canonicalSportKey: '([^']+)',\s*label: '([^']+)'/g)].map(m=>({id:m[1],canonicalKey:m[2],label:m[3]}))
  if(routes.length!==20||routes.some(r=>!taxonomy.routes.some(t=>t.routeKey===r.id&&t.canonicalKey===r.canonicalKey)))throw Error('Route taxonomy changed; refresh reviewed crosswalk')
  const archiveMatches=matchLabels([...p1,...later],candidates)
  const appMatches=matchLabels(routes,candidates).map(r=>{
    const reviewed=taxonomy.routes.find(t=>t.routeKey===r.id)
    const aliases=reviewed.archiveCandidates.map(c=>archiveMatches.find(a=>a.id===c.id)).filter(Boolean)
    return {...r,layer:reviewed.layer,relatedArchiveIds:aliases.map(a=>a.id),
      relatedWikiCandidateIds:[...new Set(aliases.flatMap(a=>a.wikiCandidateIds))],
      semanticIdentityAccepted:false}
  })
  const sourceRegistry=JSON.parse(read('docs/data/atlas-sources-reconciled.json'))
  const observedLabels=[...new Set(sourceRegistry.sources.flatMap(s=>s.observations.map(o=>o.sport)).filter(Boolean))]
  const evidenceMatches=matchLabels(observedLabels.map(label=>({label,sourceIds:sourceRegistry.sources.filter(s=>s.observations.some(o=>o.sport===label)).map(s=>s.staging_source_id)})),candidates)
  for(const item of candidates) {
    item.existingArchiveIds=archiveMatches.filter(a=>a.wikiCandidateIds.includes(item.id)).map(a=>a.id)
    item.relatedAppRoutes=appMatches.filter(a=>[...a.wikiCandidateIds,...a.relatedWikiCandidateIds].includes(item.id)).map(a=>a.id)
    item.existingSourceIds=[...new Set(evidenceMatches.filter(a=>a.wikiCandidateIds.includes(item.id)).flatMap(a=>a.sourceIds))]
    item.multiLinkOccurrenceReview=item.occurrences.some(o=>o.links.length>1)
  }
  const baseline={schemaVersion:1,scopeVersion:'wiki-v1',generatedAt:new Date().toISOString(),
    publicGitPublicationEligible:true,productionEligible:false,importEligible:false,publicationEligible:false,
    source:{url:sourceUrl,revision,htmlSha256:hash(html),htmlBytes:Buffer.byteLength(html),
      attribution:'Wikipedia contributors, List of sports, revision '+revision,
      license:'CC BY-SA 4.0; factual names and classification paths only; no article prose or media copied',
      rawHtmlInGit:false},
    extraction:{method:'Offline DOM: list items before See also/References; remove nested lists, footnotes and non-body navigation. Retain every occurrence and inline link. Group by leading article title, otherwise conservative label.',
      limitation:'A leading link can represent a family, qualifier or alias; multi-link lines can represent multiple sports. Groups are review candidates, never a verified count of distinct sports. Headings retained as context, not automatically admitted sports. Heading-only gaps require review.',
      categoryCount:extracted.categories.length,headingContexts:extracted.headings.length,listOccurrences:extracted.occurrences.length,reviewCandidates:candidates.length,
      repeatedOccurrences:extracted.occurrences.length-candidates.length,identityReviewAccepted:0,distinctEligibleSportCount:null,
      categories:extracted.categories},
    headings:extracted.headings,candidates}
  const linked=new Set(archiveMatches.flatMap(r=>r.wikiCandidateIds))
  const reconciliation={schemaVersion:1,scopeVersion:'wiki-v1',generatedAt:baseline.generatedAt,
    publicGitPublicationEligible:true,productionEligible:false,importEligible:false,publicationEligible:false,
    method:'Conservative exact case/whitespace-normalized labels only, plus existing app/archive candidate relationships. No fuzzy merge, canonical identity adoption, research acceptance or new fixture import.',
    counts:{appRoutes:appMatches.length,archiveCandidates:archiveMatches.length,
      archiveWithExactWikiCandidate:archiveMatches.filter(a=>a.wikiCandidateIds.length).length,
      archiveWithoutExactWikiCandidate:archiveMatches.filter(a=>!a.wikiCandidateIds.length).length,
      wikiCandidatesWithExactArchiveLabel:linked.size,wikiCandidatesWithoutExactArchiveLabel:candidates.length-linked.size,
      sourceRegistryLabels:evidenceMatches.length,sourceRegistryLabelsWithExactWikiCandidate:evidenceMatches.filter(a=>a.wikiCandidateIds.length).length},
    limitations:['Unmatched means no exact label match; it does not prove absence on either side.',
      '745 original taxonomy candidates are not 745 completed research profiles.',
      'Source registry links are reuse leads, not verified facts or viewing rights.',
      'Later research packets remain attached through the existing source index and follow-up IDs; their sport identities need dossier-level reconciliation.'],
    inputs,appRoutes:appMatches,archiveCandidates:archiveMatches,sourceEvidenceLabels:evidenceMatches,
    existingResearchIndex:'docs/data/atlas-research-source-index.json',existingFollowupRegister:'docs/data/atlas-research-work-register.json'}
  writeFileSync(resolve(root,'docs/data/atlas-wiki-baseline.json'),JSON.stringify(baseline,null,2)+'\n')
  writeFileSync(resolve(root,'docs/data/atlas-wiki-reconciliation.json'),JSON.stringify(reconciliation,null,2)+'\n')
  console.log(JSON.stringify({extraction:baseline.extraction,...reconciliation.counts}))
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await main()

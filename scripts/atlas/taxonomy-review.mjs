import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const root=resolve(import.meta.dirname,'../..')
const archive=process.argv[2] || 'C:/Users/azhar/.codex/handoffs/silbo-2026-12-17/master-package/06_SPORTS_ATLAS'
const read=p=>readFileSync(resolve(archive,p),'utf8').replace(/^\uFEFF/,'')
function csv(text) {
  const rows=[];let row=[],field='',quoted=false
  for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++}else if(c==='"')quoted=false;else field+=c}else if(c==='"')quoted=true;else if(c===','){row.push(field);field=''}else if(c==='\n'){row.push(field.replace(/\r$/,''));if(row.some(Boolean))rows.push(row);row=[];field=''}else field+=c}
  if(field||row.length){row.push(field.replace(/\r$/,''));rows.push(row)}
  const header=rows.shift();return rows.map(r=>Object.fromEntries(header.map((k,i)=>[k,r[i]||''])))
}
const norm=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const p1=[...read('phase_1/SILBO_ATLAS_PART_00_MASTER_TAXONOMY.md').matchAll(/^\| (SP-\d+) \| ([^|]+) \| CANDIDATE \|/gm)].map(m=>({id:m[1],label:m[2].trim(),pass:1}))
const p2=csv(read('phase_2/data/SILBO_V02_TAXONOMY_ADDITIONS.csv'))
const p3=csv(read('phase_3/data/SILBO_V03_TAXONOMY_ADDITIONS.csv'))
const aliases=csv(read('phase_3/data/SILBO_V03_TAXONOMY_ALIAS_REVIEW.csv'))
if(p1.length!==717||p2.length!==11||p3.length!==17||aliases.length!==26)throw Error('Unexpected archive shape')
const catalogue=[...p1,...p2.map(r=>({id:r.id,label:r.label,pass:2}))]
const domain=readFileSync(resolve(root,'src/domain/sports.ts'),'utf8')
const routeBlock=domain.slice(domain.indexOf('export const sports:'),domain.indexOf('export const sportRoutes'))
const routes=[...routeBlock.matchAll(/\{\s*key: '([^']+)',\s*canonicalSportKey: '([^']+)',\s*label: '([^']+)'/g)].map(m=>({routeKey:m[1],canonicalKey:m[2],label:m[3],layer:m[2]==='custom'?'directory_container':m[2]==='olympic_sports'?'multi_sport_container':['combat_sports','esports','motorsport','rugby'].includes(m[2])?'sport_family':'sport_or_discipline',taxonomyJoin:'family-level only; competition ruleset requires separate evidence'}))
const aliasesForRoute={soccer:['Association football'],football:['American football'],hockey:['Ice hockey'],track:['Track and field','Athletics'],combat:['Mixed martial arts','Boxing'],rugby:['Rugby union','Rugby league','Rugby sevens'],cricket:['Test cricket','One Day International cricket','Twenty20 cricket'],custom:[],olympic:[]}
for(const route of routes){const labels=aliasesForRoute[route.routeKey]||[route.label];route.archiveCandidates=catalogue.filter(p=>labels.some(label=>norm(p.label)===norm(label)||norm(p.label).startsWith(norm(label)+' ')));route.mappingStatus=['custom','olympic'].includes(route.routeKey)?'container_no_single_sport_id':route.archiveCandidates.length?'candidate_ids_retained_no_canonical_merge':'family_or_label_match_unresolved'}
const familyCandidates={cricket:['SP-0124','SP-0125','SP-0126','SP-0128','SP-0129','SP-0130','SP-0131'],cycling:['SP-0420','SP-0421','SP-0423','SP-0431','SP-0436'],motorsport:['SP-0540']}
for(const route of routes)if(familyCandidates[route.routeKey]){route.archiveCandidates=catalogue.filter(p=>familyCandidates[route.routeKey].includes(p.id));route.mappingStatus='family_has_multiple_formats_or_disciplines_no_single_join'}
const community=readFileSync(resolve(root,'src/pages/OtherSports.tsx'),'utf8')
const communityLabels=[...community.matchAll(/\{ name: '([^']+)', note: '([^']+)', lane: '([^']+)', sport: '([^']+)' \}/g)].map(m=>({label:m[1],context:m[2],lane:m[3],proposedKey:m[4],canonicalStatus:routes.some(r=>r.canonicalKey===m[4])?'present_in_route_catalog':'not_in_current_route_catalog',productionMeaning:'research/import proposal, not live fixture coverage'}))
for(const label of communityLabels)label.archiveCandidates=catalogue.filter(p=>norm(p.label)===norm(label.label)||norm(p.label).startsWith(norm(label.label)+' '))
const notes={
 'Woodball':'Separate sport candidate; beach variant unresolved; do not map to golf.',
 'Ringball':'Separate candidate; do not merge with netball, korfball or cestoball.',
 'Jukskei':'Separate candidate; Action Jukskei remains variant review.',
 'Jukendo':'Martial discipline candidate; do not merge with kendo.',
 'Ground golf':'Separate candidate from park golf SP-0724 and conventional golf.',
 'Taekkyeon':'Martial discipline candidate; do not merge with taekwondo.',
 'Hornussen':'Separate traditional sport candidate.',
 'Fierljeppen':'Separate traditional sport candidate; do not merge with athletics pole vault.',
 'Kaatsen (Frisian handball)':'Retain ruleset candidate; not indoor team handball.',
 'Balle pelote':'Retain separate candidate from kaatsen pending rule comparison.',
 'Longue paume':'Retain separate candidate from jeu de paume.',
 'Pallapugno':'Separate candidate; cited calendar mirror still needs governing-body corroboration.',
 'Tamburello':'Regional variant unspecified; do not promote exact ruleset.',
 'Nohejbal (Czech foot tennis)':'Potential futnet relationship; verify organizer rules before alias join.',
 'Ice canoe racing (canot à glace)':'Canoe-family discipline candidate with ice-specific format; not generic canoe racing.',
 'Road tennis (Barbados)':'Separate candidate; primary calendar/rules evidence required.',
 'Oztag':'Tag-rugby code/ruleset candidate; not generic rugby or all touch football.'
}
const additions=p3.map(r=>({...r,exactEarlierMatches:catalogue.filter(p=>norm(p.label)===norm(r.label)),reviewDecision:'retain_provisional_no_database_insert',typeReview:notes[r.label],currentBackendParentCandidate:['Jukendo','Taekkyeon'].includes(r.label)?'combat_sports':['Oztag'].includes(r.label)?'rugby':null,backendParentIsNotCanonicalIdentity:true}))
const lexical=new Set(['MMA','Lacrosse box','Laamb','Kok-boru','Woodchopping'])
const aliasReviews=aliases.map(r=>{const ids=[...r.candidate_existing_id.matchAll(/SP-\d+/g)].map(m=>m[0]);const targets=ids.map(id=>({id,record:catalogue.find(x=>x.id===id)||null}));return {...r,targets,reviewDecision:r.source_label==='Multisport'?'event_container_not_taxonomy_member':lexical.has(r.source_label)?'lexical_alias_candidate_identity_reviewed_no_rules_inferred':'ruleset_or_scope_evidence_required',automaticDatabaseJoin:false,reason:lexical.has(r.source_label)?'Existing target label supports spelling/acronym relation only; does not imply event scope or rules.':r.decision_required}})
if(additions.some(r=>!r.typeReview)||aliasReviews.some(r=>r.targets.some(t=>!t.record)))throw Error('Unreviewed label or missing referenced ID')
const report={schemaVersion:1,reviewedAt:new Date().toISOString(),scope:'Local archive and current route catalogue reconciliation; no production mutations or fresh federation rules verification',inputCounts:{phase1:p1.length,phase2:p2.length,phase3:p3.length,aliasRows:aliases.length},routes,communityLabels,additions,aliasReviews,counts:{routes:routes.length,communityLabels:communityLabels.length,exactEarlierAdditionMatches:additions.filter(r=>r.exactEarlierMatches.length).length,lexicalAliasCandidates:aliasReviews.filter(r=>r.reviewDecision.startsWith('lexical')).length,unresolvedAliasRules:aliasReviews.filter(r=>r.reviewDecision==='ruleset_or_scope_evidence_required').length}}
writeFileSync(resolve(root,'docs/data/atlas-taxonomy-review.json'),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report.counts))

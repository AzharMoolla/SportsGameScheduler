import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const root=resolve(import.meta.dirname,'../..')
const read=p=>readFileSync(resolve(root,p),'utf8')
const strings=s=>[...s.matchAll(/'([^']*)'/g)].map(m=>m[1])
const providers=[...read('src/lib/watchProviders.ts').matchAll(/\{ key: '([^']+)', name: '([^']+)', regions: \[([^\]]*)\], sports: \[([^\]]*)\], url: '([^']+)' \}/g)].map(m=>({key:m[1],name:m[2],markets:strings(m[3]),sports:strings(m[4]),url:m[5],scope:'destination_directory_not_verified_event_rights'}))
const rules=[...read('src/data/watchLinks.ts').matchAll(/\{ ruleKey: '([^']+)', providerKey: '([^']+)', label: '([^']+)', countryCodes: \[([^\]]*)\], sportKeys: \[([^\]]*)\]/g)].map(m=>({key:m[1],providerKey:m[2],label:m[3],markets:strings(m[4]),sports:strings(m[5]),scope:'catalog_rule_not_new_rights_verification'}))
const providerDeclarationCount=[...read('src/lib/watchProviders.ts').matchAll(/^\s*\{ key:/gm)].length
const ruleDeclarationCount=[...read('src/data/watchLinks.ts').matchAll(/^\s*\{ ruleKey:/gm)].length
if(providers.length!==providerDeclarationCount||rules.length!==ruleDeclarationCount)throw Error('Watch source shape changed; parser requires review')
const markets=[...new Set([...providers.flatMap(p=>p.markets),...rules.flatMap(r=>r.markets)])].sort()
const names=new Intl.DisplayNames(['en'],{type:'region'})
const report={schemaVersion:1,reviewedAt:new Date().toISOString(),sources:['src/lib/watchProviders.ts','src/data/watchLinks.ts'],scope:'Current static code catalogue, not hosted watch_links or comprehensive rights coverage',counts:{providers:providers.length,catalogRules:rules.length,markets:markets.length,globalOrUnscopedProviders:providers.filter(p=>!p.markets.length).length,globalOrUnscopedRules:rules.filter(r=>!r.markets.length).length},markets:markets.map(code=>({code,name:names.of(code),providerDestinations:providers.filter(p=>p.markets.includes(code)).length,catalogRules:rules.filter(r=>r.markets.includes(code)).length,eventRightsVerifiedByThisInventory:false})),providers,rules,unknownMarketBehavior:'Frontend defaults missing market to US; recommendation is explicit user market plus unknown when evidence absent',emptyMarketArrayMeaning:'Current code treats as global applicability; it does not prove universal stream availability',productionWrites:0}
writeFileSync(resolve(root,'docs/data/atlas-market-inventory.json'),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report.counts))

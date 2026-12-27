// Offline deterministic planning only: no fetches, clock writes or scheduler.
const minute=60000,day=1440*minute
const intervals={high:60,medium:1440,low:10080,archive:43200}
const integer=n=>Number.isSafeInteger(n)&&n>=0
const date=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value
const timestamp=value=>value===null||value===undefined?null:(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/.test(value)&&date(value.slice(0,10))&&Number.isFinite(Date.parse(value))?Date.parse(value):NaN)
const normalize=value=>{try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return null;u.hash='';return u.href}catch{return null}}
export function planRefresh(sources,{now=Date.now(),runLimit=4,dayRemaining=0,hostRemaining={},providerRemaining={},longtailFraction=0.25}={}){
 if(!Number.isFinite(now)||!integer(runLimit)||runLimit>100||!integer(dayRemaining)||!Number.isFinite(longtailFraction)||longtailFraction<0||longtailFraction>0.5)throw Error('Invalid refresh budgets')
 const limit=Math.min(runLimit,dayRemaining),skipped=[],groups=new Map(),candidates=[]
 for(const source of [...sources].sort((a,b)=>String(a.sourceId).localeCompare(String(b.sourceId)))){
  const skip=reason=>skipped.push({sourceId:source.sourceId||null,reason})
  const url=normalize(source.normalizedUrl)
  if(!source.sourceId||!url){skip('invalid_source_identity_or_url');continue}
  if(source.permission!=='permitted'||source.access!=='allowed'){skip('rights_or_access_not_allowed');continue}
  const owner=groups.get(url)
  if(owner){
   owner.aliases.push(source.sourceId)
   skipped.push({sourceId:source.sourceId,reason:'duplicate_fetch_url',ownerSourceId:owner.source.sourceId})
  }else groups.set(url,{source,aliases:[source.sourceId]})
 }
 // Pick the same source owner before evaluating cadence and quotas on every run.
 // An alias cannot bypass that owner's recent observation, backoff or budget.
 for(const [url,{source,aliases}] of groups){
  const skip=reason=>skipped.push({sourceId:source.sourceId,reason})
  if(!integer(source.sourceRemaining)||source.sourceRemaining===0){skip('source_budget_exhausted_or_unknown');continue}
  const observed=timestamp(source.lastObservedAt),attempted=timestamp(source.lastAttemptAt),retry=timestamp(source.retryAfter),near=timestamp(source.nearEventAt)
  if([observed,attempted,retry,near].some(Number.isNaN)||[observed,attempted].some(t=>t!==null&&t>now+5*minute)){skip('invalid_source_timestamps');continue}
  if(!integer(source.failures??0)||!Number.isFinite(source.minimumIntervalMinutes)||source.minimumIntervalMinutes<1||!Object.hasOwn(intervals,source.volatility)){skip('unreviewed_refresh_policy');continue}
  const failures=source.failures??0,backoff=failures?Math.min(day,15*minute*2**Math.min(failures-1,10)):0
  if((retry!==null&&retry>now)||(attempted!==null&&attempted+backoff>now)){skip('backoff');continue}
  const hoursToEvent=near===null?Infinity:(near-now)/3600000
  let cadence=Math.max(source.minimumIntervalMinutes,intervals[source.volatility])
  if(hoursToEvent>=0&&hoursToEvent<=48)cadence=Math.max(source.minimumIntervalMinutes,Math.min(cadence,360))
  else if(hoursToEvent>=0&&hoursToEvent<=14*24)cadence=Math.max(source.minimumIntervalMinutes,Math.min(cadence,1440))
  if(source.changed===true)cadence=Math.max(source.minimumIntervalMinutes,Math.min(cadence,60))
  const grace=cadence===1440&&source.minimumIntervalMinutes<1440?2*minute:0
  if(observed!==null&&now-observed<cadence*minute-grace){skip('not_due');continue}
  // A successful source should not be reselected within its minimum cadence;
  // a failure uses its backoff above, without inventing a fresh observation.
  if(attempted!==null&&now-attempted<source.minimumIntervalMinutes*minute){skip('attempt_interval');continue}
  const host=new URL(url).host,provider=source.providerId
  if(!provider||!integer(hostRemaining[host])||!integer(providerRemaining[provider])){skip('host_or_provider_budget_unknown');continue}
  const overdue=observed===null?100:Math.min(100,Math.max(0,(now-observed)/(cadence*minute)))
  const score=(source.changed===true?1000:0)+(hoursToEvent>=0&&hoursToEvent<=48?500:hoursToEvent>=0&&hoursToEvent<=14*24?200:0)+overdue-Math.min(50,failures*5)
  candidates.push({sourceId:source.sourceId,normalizedUrl:url,host,providerId:provider,score,longtail:source.longtail===true,cadenceMinutes:cadence,sourceRemaining:source.sourceRemaining,aliases,validators:source.validators||{},lastObservedAt:source.lastObservedAt??null})
 }
 const sort=(a,b)=>b.score-a.score||a.normalizedUrl.localeCompare(b.normalizedUrl)||a.sourceId.localeCompare(b.sourceId)
 const hosts={...hostRemaining},providers={...providerRemaining},selected=[],usedSources=new Set()
 const select=source=>{
  if(selected.length>=limit||hosts[source.host]<1||providers[source.providerId]<1||usedSources.has(source.sourceId))return false
  const headers={}
  if(typeof source.validators.etag==='string'&&source.validators.etag&&!/[\r\n]/.test(source.validators.etag))headers['If-None-Match']=source.validators.etag
  if(typeof source.validators.lastModified==='string'&&Number.isFinite(Date.parse(source.validators.lastModified))&&!/[\r\n]/.test(source.validators.lastModified))headers['If-Modified-Since']=source.validators.lastModified
  selected.push({sourceId:source.sourceId,aliases:source.aliases,normalizedUrl:source.normalizedUrl,providerId:source.providerId,longtail:source.longtail,cadenceMinutes:source.cadenceMinutes,headers,lastObservedAt:source.lastObservedAt,sourceRemainingAfter:source.sourceRemaining-1,reason:'due_within_reviewed_policy'})
  hosts[source.host]--;providers[source.providerId]--;usedSources.add(source.sourceId);return true
 }
 const reserve=limit&&longtailFraction>0?Math.max(1,Math.floor(limit*longtailFraction)):0
 let reserved=0
 for(const source of candidates.filter(c=>c.longtail).sort(sort))if(reserved<reserve&&select(source))reserved++
 for(const source of candidates.sort(sort))select(source)
 for(const source of candidates)if(!usedSources.has(source.sourceId))skipped.push({sourceId:source.sourceId,reason:'run_host_or_provider_budget_or_duplicate_source'})
 return {plannedAt:new Date(now).toISOString(),selected,skipped,remaining:{day:dayRemaining-selected.length,hosts,providers},longtailReserved:reserve,longtailSelected:selected.filter(s=>s.longtail).length,writePermitted:false,networkRequestsMade:0,modelCalls:0}
}

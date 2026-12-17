# Atlas research validation — events and media

17 December 2026. This is a separate validation pass over the source-triage agent's own deliverables, **not an independent external review**. No new source or media was fetched, no images were generated or downloaded, and no production data or policy state was changed.

## Results

- Ten event observations have ten unique authored staging keys and join to six existing reconciled sources. They cover six **research sport families**, not ten distinct sports. The RISE striking-card family has no final canonical sport/ruleset ID.
- Exactly three observations match the original P3 event CSV by source URL and local date/range: broomball nationals, Canadian Ringette Championships and NZ/Oceania Canoe Sprint Nationals. These are explicitly labelled reobservations. The remaining seven are new **research observations**, not seven DB-ready events.
- All ten have production eligibility false; no individual bout, game or heat was created from a parent window. Authored staging identity keys are not provider UIDs and do not constitute full database duplicate reconciliation.
- Course Tigidou remains in the rejected/held list because its 2027 listing/title conflicts with a 2026 detail-body date. It is absent from the ten future records. The provisional CRNZ school event is excluded. Ringette's mixed youth/NRL scope is retained as a review condition.
- All 13 photo records have unique IDs and unique normalized per-file Commons URLs. None repeats a file across samples. They contain nine CC BY-SA, three CC BY and one explicit creator public-domain release. No NC/ND license was accepted.
- Ten permission decisions remain five restricted and five unclear; none is marked production activated. None of the ten event observations uses one of the five explicitly restricted source IDs in that policy ledger.

## Media truth checks

The license details were compared against the per-file evidence recorded during the preceding research passes; this audit does not claim a fresh upstream license or deletion check. Recheck the live file revision before publication.

| Condition | Retained handling |
| --- | --- |
| Hornussen hitting summary mentions public domain but explicit licensing section offers CC BY-SA/GFDL | Record selects CC BY-SA 3.0 and flags the ambiguity; never treated as unconditional public domain. |
| Boccia action source's photographer and attribution party differ | Credit both Sport the library / Jeff Crow and Australian Paralympic Committee; VRT permission pointer retained. |
| Fistball file's personality warning | Retained; copyright license does not establish endorsement permission. |
| Cestoball2 creator public-domain release | Explicit release recorded, license URL null; not mislabelled CC0 or generalized to all Cestoball files. |
| Flickr transfers | Original photographers dbgg1979 and Alberto Cabello remain credited, not Commons transfer uploaders. |
| Independent Ground Golf photo | Creator's Commons license does not change JGGA site's restrictive permission state. |
| Kabaddi and pelota variants | Exact rulesets remain unresolved; no forced canonical category assigned. |
| Training and historical photos | Context retained; never represented as current event images. |

Owner instruction: **image display and artwork creation are deferred to a later Design batch**. No ongoing photo previews, generated artwork or automatic publication. Alt text is a source-based draft pending visible-image and actual-crop review. Two first-sample images are low-resolution and one preview failed; these are candidates, not approved banners.

## Reproduce locally

Run this PowerShell block from the repository root. It reads only the existing ledgers and preserved original CSV, and prints summary assertions. It does not require network access or new packages.

```powershell
@'
const fs=require('fs');
const base='C:/Users/azhar/.codex/handoffs/silbo-2026-12-17/master-package/06_SPORTS_ATLAS/phase_3/data/';
function csv(t){const rows=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(c==='"'){if(q&&t[i+1]==='"'){f+='"';i++}else q=!q}else if(c===','&&!q){r.push(f);f=''}else if(c==='\n'&&!q){r.push(f.replace(/\r$/,''));rows.push(r);r=[];f=''}else f+=c}if(f||r.length){r.push(f);rows.push(r)}const h=rows.shift();return rows.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]??''])))}
const events=require('./docs/atlas-event-research-01.json'),sources=require('./docs/data/atlas-sources-reconciled.json'),policies=require('./docs/data/atlas-source-permissions-01.json');
const originals=csv(fs.readFileSync(base+'SILBO_V03_EVENT_OBSERVATIONS.csv','utf8'));
const photos=[...require('./docs/atlas-image-research-01.json').entries,...require('./docs/atlas-image-research-02.json').entries];
const assert=(x,msg)=>{if(!x)throw Error(msg)};
assert(events.observations.length===10,'event count');assert(new Set(events.observations.map(e=>e.stagingEventKey)).size===10,'event keys');
let reobserved=0;
for(const e of events.observations){const s=sources.sources.find(s=>s.staging_source_id===e.stagingSourceId);assert(s&&s.observations.some(o=>o.original_source_id===e.originalSourceId),'source join '+e.stagingEventKey);assert(!e.productionEligible&&!e.individualFixtureTimesCreated,'production state');assert(e.startDate>='2026-12-17'&&e.endDate>=e.startDate,'date');const matches=originals.filter(o=>o.source_url===e.sourceEventUrl&&o.local_start_date===e.startDate&&(!o.local_end_date||o.local_end_date===e.endDate));assert(Boolean(matches.length)===Boolean(e.priorObservation),'prior match '+e.stagingEventKey);if(matches.length)reobserved++;assert(!policies.records.some(p=>p.source_id===e.originalSourceId&&p.decision==='restricted'),'restricted source collected');}
assert(reobserved===3,'reobservation count');
assert(events.nonAcceptedOutcomes.some(o=>o.status==='conflicting_editions_hold'),'conflict missing');
const normalize=u=>decodeURIComponent(u).replaceAll(' ','_').replace(/\/$/,'');
assert(photos.length===13,'photo count');assert(new Set(photos.map(p=>p.id)).size===13,'photo IDs');assert(new Set(photos.map(p=>normalize(p.filePageUrl))).size===13,'duplicate file URL');
for(const p of photos){assert(p.creator&&p.license&&p.creditSuggestion,'missing attribution');assert(!p.downloaded&&!p.published,'media state');assert(!/\bNC\b|\bND\b/.test(p.license),'restricted license');assert(p.license.startsWith('CC BY')?Boolean(p.licenseUrl):p.license==='Public-domain release by copyright holder','license URI/state');}
assert(policies.records.length===10&&policies.records.filter(p=>p.decision==='restricted').length===5&&policies.records.every(p=>p.production_activation===false),'policy states');
console.log(JSON.stringify({eventRows:10,uniqueEventKeys:10,existingP3Reobservations:reobserved,newResearchObservations:10-reobserved,uniqueSourceRecords:new Set(events.observations.map(e=>e.stagingSourceId)).size,sportFamilyKeys:new Set(events.observations.map(e=>e.sportCandidateId||'RISE-striking-unresolved')).size,productionEligible:events.observations.filter(e=>e.productionEligible).length,photoRows:13,uniquePhotoIDs:13,uniquePhotoFilePages:13,shareAlike:photos.filter(p=>p.license.startsWith('CC BY-SA')).length,attributionOnly:photos.filter(p=>p.license.startsWith('CC BY ')).length,creatorPublicDomain:photos.filter(p=>p.license==='Public-domain release by copyright holder').length,restrictedPolicyDecisions:5,unclearPolicyDecisions:5},null,2));
'@ | node
```

Observed output:

```json
{
  "eventRows": 10,
  "uniqueEventKeys": 10,
  "existingP3Reobservations": 3,
  "newResearchObservations": 7,
  "uniqueSourceRecords": 6,
  "sportFamilyKeys": 6,
  "productionEligible": 0,
  "photoRows": 13,
  "uniquePhotoIDs": 13,
  "uniquePhotoFilePages": 13,
  "shareAlike": 9,
  "attributionOnly": 3,
  "creatorPublicDomain": 1,
  "restrictedPolicyDecisions": 5,
  "unclearPolicyDecisions": 5
}
```

The checked source-policy ledger is `docs/data/atlas-source-permissions-01.json`; the existing source joins are `docs/data/atlas-sources-reconciled.json`. No join permits a photo license to upgrade source ingestion permissions. A separate future production match against canonical database events remains mandatory.

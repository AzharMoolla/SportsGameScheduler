import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseNocHtmlFixture} from './noc-html-parser.mjs';
import {preflight} from './event-preflight.mjs';
const saved=JSON.parse(fs.readFileSync(new URL('../../docs/data/atlas-noc-html-fixture-01.json',import.meta.url),'utf8'));
const trial=(date,heading)=>{const f=structuredClone(saved);if(date!==undefined)f.excerpts.dateLocationHtml=date;if(heading!==undefined)f.excerpts.headingHtml=heading;return parseNocHtmlFixture(f);};
test('real licensed body excerpts parse date range without invented identity or UTC',()=>{const r=parseNocHtmlFixture(saved);assert.equal(r.valid,true);assert.equal(r.startDate,'2026-12-18');assert.equal(r.endDateInclusive,'2026-12-20');assert.equal(r.sourceCountry,'Kazakhstan');assert.equal(r.eventCountry,'Tajikistan');assert.equal(r.eventCitySource,'Душанбе');for(const k of ['officialSourceEventId','canonicalEventId','timezone','startsAtUtc','endsAtUtc','eventVenue'])assert.equal(r[k],null);assert.equal(r.status,'unresolved');assert.equal(r.importEligible,false);assert.equal(preflight([r])[0].action,'review');});
test('strict Russian month/range grammar holds abbreviated or unrelated text',()=>{for(const s of ['<p>18-20 дек (Душанбе, Таджикистан)</p>','<p>December 18–20 (Dushanbe, Tajikistan)</p>','<p>18 декабря (Душанбе, Таджикистан)</p>','<p>18-20 декабря 2027 (Душанбе, Таджикистан)</p>'])assert.ok(trial(s).issues.includes('unsupported_russian_date_range'));assert.equal(trial('<p>18–20 декабря (Душанбе, Таджикистан)</p>').valid,true);});
test('date bounds and reversed ranges hold, leap year explicit title works',()=>{for(const s of ['<p>30-31 февраля (Душанбе, Таджикистан)</p>','<p>20-18 декабря (Душанбе, Таджикистан)</p>'])assert.equal(trial(s).valid,false);assert.equal(trial('<p>28-29 февраля (Душанбе, Таджикистан)</p>','<div class="title-primary dependent-title">Synthetic Masters 2028</div>').endDateInclusive,'2028-02-29');});
test('year never inferred from URL or retrieval date',()=>{const r=trial(undefined,'<div class="title-primary dependent-title">World Judo Masters</div>');assert.equal(r.valid,false);assert.equal(r.startDate,null);assert.ok(r.issues.includes('edition_year_not_explicit_in_title'));});
test('synthetic reschedule retains authored key but creates no update or canonical UID',()=>{const a=parseNocHtmlFixture(saved),b=trial('<p>21-23 декабря (Душанбе, Таджикистан)</p>');assert.equal(b.valid,true);assert.equal(a.authoredKey,b.authoredKey);assert.notEqual(a.payloadHash,b.payloadHash);assert.equal(b.officialSourceEventId,null);assert.equal(b.revisionDisposition,'review_only_no_write_merge_or_update');assert.equal(b.importEligible,false);});
test('synthetic cancellation annotation cannot become publisher status',()=>{const f=structuredClone(saved);f.syntheticLifecycle='cancelled';const r=parseNocHtmlFixture(f);assert.equal(r.status,'unresolved');assert.equal(r.valid,false);assert.ok(r.issues.includes('synthetic_lifecycle_not_publisher_evidence'));});
test('changed body markup, truncated metadata and license changes fail closed preserving excerpts',()=>{const metadata='<meta name="description" content="18-20 декабря (Душанбе,...">';for(const s of ['<section>18-20 декабря (Душанбе, Таджикистан)</section>',metadata]){const r=trial(s);assert.equal(r.valid,false);assert.equal(r.originalExcerpts.dateLocationHtml,s);}const f=structuredClone(saved);f.excerpts.licenseHtml='All rights reserved';assert.equal(parseNocHtmlFixture(f).valid,false);});
test('unknown country and malformed fixture keep promotion held',()=>{const r=trial('<p>18-20 декабря (City, Unreviewed Country)</p>');assert.equal(r.eventCountry,null);assert.equal(r.valid,false);const missing=parseNocHtmlFixture(null);assert.equal(missing.valid,false);assert.equal(missing.publicationEligible,false);});

test('non-string extracted fields and provenance enter review rather than crashing',()=>{
 for(const [section,key,value]of [['excerpts','headingHtml',17],['excerpts','dateLocationHtml',{}],['provenance','wholeResponseUtf8Sha256',42]]){
  const fixture=structuredClone(saved);fixture[section][key]=value;
  const result=parseNocHtmlFixture(fixture);
  assert.equal(result.valid,false);assert.equal(result.importEligible,false);
 }
});

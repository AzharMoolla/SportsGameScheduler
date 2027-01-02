import {createHash} from 'node:crypto';
const months={января:1,февраля:2,марта:3,апреля:4,мая:5,июня:6,июля:7,августа:8,сентября:9,октября:10,ноября:11,декабря:12};
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const realDate=(y,m,d)=>{const s=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;return new Date(s).toISOString().slice(0,10)===s?s:null;};
export function parseNocHtmlFixture(fixture){
 const issues=[],excerpts=fixture?.excerpts??{};
 const heading=typeof excerpts.headingHtml==='string'?excerpts.headingHtml.match(/^<div class="title-primary dependent-title">([^<>]+)<\/div>$/)?.[1]??null:null;
 const dateText=typeof excerpts.dateLocationHtml==='string'?excerpts.dateLocationHtml.match(/^<p>([^<>]+)<\/p>$/)?.[1]??null:null;
 const license=excerpts.licenseHtml=== '<div class="copyright">Все материалы сайта доступны по лицензии: Creative Commons Attribution 4.0 International.</div>';
 if(!heading)issues.push('heading_shape_changed');if(!dateText)issues.push('date_shape_changed');if(!license||fixture?.provenance?.license!=='CC-BY-4.0')issues.push('license_evidence_changed');
 const year=heading?.match(/\b(20\d{2})$/)?.[1]??null;
 if(!year)issues.push('edition_year_not_explicit_in_title');
 const date=dateText?.match(/^(\d{1,2})[-–](\d{1,2}) (января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря) \(([^(),]+), ([^(),]+)\)$/);
 let start=null,end=null;
 if(!date)issues.push('unsupported_russian_date_range');
 else if(year){try{start=realDate(year,months[date[3]],Number(date[1]));end=realDate(year,months[date[3]],Number(date[2]));}catch{start=null;end=null;}if(!start||!end||start>end)issues.push('invalid_or_reversed_date_range');}
 if(!/^atlas-noc-html-[a-z0-9-]+$/.test(fixture?.authoredKey??''))issues.push('invalid_authored_annotation');
 if(typeof fixture?.provenance?.wholeResponseUtf8Sha256!=='string'||!/^[a-f0-9]{64}$/.test(fixture.provenance.wholeResponseUtf8Sha256))issues.push('missing_whole_response_provenance');
 const countries={'Таджикистан':'Tajikistan','Казахстан':'Kazakhstan'};
 if(date&&!countries[date[5]])issues.push('event_country_translation_unreviewed');
 if(fixture?.syntheticLifecycle!==undefined)issues.push('synthetic_lifecycle_not_publisher_evidence');
 return {parserVersion:'noc-html-offline-1',authoredKey:fixture?.authoredKey??null,keyKind:'authored_fixture_annotation_not_official_uid',officialSourceEventId:null,canonicalEventId:null,canonicalCompetitionId:null,identityStatus:'unresolved',sourceUrl:fixture?.provenance?.resolvedUrl??null,sourceCountry:fixture?.provenance?.sourceCountry??null,eventCountrySource:date?.[5]??null,eventCountry:date?countries[date[5]]??null:null,eventCitySource:date?.[4]??null,eventVenue:null,sourceTitle:heading,originalDateText:dateText,originalExcerpts:structuredClone(excerpts),editionYearBasis:year?'explicit title suffix; date line omits year':null,startDate:issues.includes('invalid_or_reversed_date_range')?null:start,endDateInclusive:issues.includes('invalid_or_reversed_date_range')?null:end,temporalKind:'date_range_only',originalTime:null,timezone:null,startsAtUtc:null,endsAtUtc:null,status:'unresolved',statusEvidence:null,payloadHash:sha(excerpts),revisionDisposition:'review_only_no_write_merge_or_update',valid:issues.length===0,issues,publicationGate:'review',importEligible:false,publicationEligible:false};
}

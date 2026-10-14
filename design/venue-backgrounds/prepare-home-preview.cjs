const fs=require('node:fs');const path=require('node:path');
const target=path.resolve(__dirname,'../../src/assets/venue-previews');
const sourceDir=path.join(__dirname,'generated');
fs.mkdirSync(target,{recursive:true});
const layouts=JSON.parse(fs.readFileSync(path.join(sourceDir,'layouts.json'),'utf8'));
const selected=['02','04','05','06'];
// Venue silhouettes occupy separate areas; their full bounds include fence/deck/apron details.
const desktop={
 '02':{athletics:[90,52,1.8,-8],soccer:[-35,255,3.25,-12],boxing:[75,555,22,10],baseball:[185,1070,.65,0],football:[1855,110,3.5,90],basketball:[1580,635,8.5,-8],octagon:[1815,930,4.8,22.5],racing:[1260,835,.4,0]},
 '04':{athletics:[375,30,2.2,-5],soccer:[-400,220,6,-6],boxing:[60,710,22,-7],baseball:[290,1130,.5,0],football:[1930,80,4.7,90],basketball:[1260,35,9,10],octagon:[1810,925,7,22.5],racing:[1100,850,.52,-10]},
 '05':{athletics:[70,90,1.4,0],octagon:[160,345,7.2,22.5],soccer:[-40,610,2.8,-8],baseball:[210,1080,.65,0],boxing:[1640,135,35,12],football:[1850,500,3.1,90],basketball:[1300,550,9,-14],racing:[1190,965,.49,-8]},
 '06':{athletics:[90,52,1.5,-8],soccer:[-15,270,2.8,-12],boxing:[75,575,19,10],baseball:[175,1050,.55,0],football:[1835,140,3,90],basketball:[1610,630,7.5,-8],octagon:[1810,930,4,22.5],racing:[1320,835,.34,0]},
};
const mobile={athletics:[70,65,1.25,0],soccer:[-45,240,2.05,-10],boxing:[15,520,17,8],baseball:[150,1240,.7,0],basketball:[540,45,5.7,16],football:[755,255,2.6,90],octagon:[680,760,3.5,22.5],racing:[445,960,.35,-12]};
for(const layout of layouts.filter(l=>selected.includes(l.id.slice(0,2)))){
 const id=layout.id.slice(0,2);let original=fs.readFileSync(path.join(sourceDir,layout.id+'-dark-lines.svg'),'utf8').replace(/<style>[\s\S]*?<\/style>/,'').replace('role="img"','aria-hidden="true" focusable="false"').replace(/ aria-label="[^"]*"/,'');
 for(const variant of ['desktop','mobile']){
  let svg=original;
  if(variant==='mobile'){
   svg=svg.replace('viewBox="0 0 1920 1080"','viewBox="0 0 720 1280"');
   svg=svg.replace('width="1920" height="1080" fill="url(#quiet)"','width="720" height="1280" fill="url(#quiet)"').replace(/<g fill="none" stroke="var\(--cream\)"[\s\S]*?<\/g><\/svg>$/,'</svg>');
  }
  for(const [sport,x,y,s,r] of layout.items){
   let [nx,ny,ns,nr]=variant==='desktop'?desktop[id][sport]:mobile[sport];
   if(variant==='mobile'){
    ns*=id==='04'?1.2:id==='06'?.86:1;
    if(id==='05'&&sport==='boxing')[nx,ny,ns,nr]=[510,570,20,-12];
    if(id==='05'&&sport==='octagon')[nx,ny,ns,nr]=[95,760,4.8,22.5];
    if(id==='05'&&sport==='football')[nx,ny,ns,nr]=[745,200,2.1,90];
    if(id==='05'&&sport==='basketball')[nx,ny,ns,nr]=[555,45,4.8,16];
   }
   svg=svg.replace(`transform="translate(${x} ${y}) rotate(${r}) scale(${s})"`,`transform="translate(${nx} ${ny}) rotate(${nr}) scale(${ns})"`);
  }
  const depths={soccer:.6,football:.35,baseball:.5,boxing:.8,octagon:.75,athletics:.3,basketball:.65,racing:.25};
  svg=svg.replace(/(<g class="venue venue-([a-z]+)"[^>]*><use[^>]*\/><\/g>)/g,(_,group,sport)=>`<g class="venue-scroll-plane" data-sport="${sport}" style="--venue-lit:var(--venue-lit-${sport},0);--venue-depth:${depths[sport]};--venue-sway:${['soccer','boxing','athletics','baseball'].includes(sport)?-1:1}">${group}</g>`);
  svg=svg.replace('viewBox=', 'preserveAspectRatio="xMidYMid slice" viewBox=');
  const prefix=`venue-${id}-${variant}-`;
  svg=svg.replace(/id="([^"]+)"/g,(_,name)=>`id="${prefix}${name}"`).replace(/href="#([^"]+)"/g,(_,name)=>`href="#${prefix}${name}"`).replace(/url\(#([^)]+)\)/g,(_,name)=>`url(#${prefix}${name})`).replace(/var\(--(green|cyan|pink|amber|cream)\)/g,'var(--venue-$1)');
  svg=svg.replace(/style="color:var\(--venue-([a-z]+)\);([^"]+)" opacity="([^"]+)"/g,(_,ink,rest,opacity)=>`style="--venue-base-ink:var(--venue-${ink});--venue-base-opacity:${opacity};${rest}" opacity="${opacity}"`);
  fs.writeFileSync(path.join(target,`${id}-${variant}.svg`),svg);
 }
}
console.log('Prepared scoped desktop/mobile SVG assets for 02, 04, 05 and 06.');

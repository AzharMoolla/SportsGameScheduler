const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname, 'generated');
fs.mkdirSync(dir, { recursive: true });
const fmt = n => Number(n.toFixed(4));
const P = (d, attrs='') => `<path vector-effect="non-scaling-stroke" d="${d}" ${attrs}/>`;
const R = (x,y,w,h,attrs='') => `<rect vector-effect="non-scaling-stroke" x="${x}" y="${y}" width="${w}" height="${h}" ${attrs}/>`;
const C = (x,y,r,attrs='') => `<circle vector-effect="non-scaling-stroke" cx="${x}" cy="${y}" r="${r}" ${attrs}/>`;
const loop = d => P(d,'class="runner" pathLength="100"');
const symbols = {};
// IFAB: 105 x 68 m example inside the international range; all markings in metres.
const dy = Math.sqrt(9.15**2-5.5**2);
symbols.soccer = R(0,0,105,68)+P('M52.5 0V68')+C(52.5,34,9.15)+C(52.5,34,.28,'fill="currentColor"')+
 [0,1].map(end=>`<g transform="${end?'translate(105 68) rotate(180)':''}">`+
 P('M0 13.84H16.5V54.16H0M0 24.84H5.5V43.16H0')+
 R(-2,30.34,2,7.32,'class="detail"')+C(11,34,.22,'fill="currentColor"')+
 P(`M16.5 ${fmt(34-dy)}A9.15 9.15 0 0 1 16.5 ${fmt(34+dy)}`)+
 P('M0 1A1 1 0 0 0 1 0M0 67A1 1 0 0 1 1 68')+'</g>').join('')+loop('M0 0H105V68H0Z');
// Net mesh, touchline technical areas and the two bench canopies.
for (const end of [0, 1]) {
  let net = ''
  for (let i = 1; i < 8; i++) net += P('M-2 ' + fmt(30.34 + i * .915) + 'h2')
  for (const x of [-1.4, -.7]) net += P('M' + x + ' 30.34v7.32')
  symbols.soccer += '<g class="detail" transform="' + (end ? 'translate(105 68) rotate(180)' : 'translate(0 0)') + '">' + net + '</g>'
}
for (const x of [29, 62]) {
  symbols.soccer += R(x,-5,14,4,'class="detail" stroke-dasharray="3 3"') + R(x+1,-6,12,1.6,'class="feature-detail"')
}
// NFL: yards. 120 x 53 1/3 includes two 10-yard end zones; pro hashes are 70 ft 9 in from sideline.
let nfl = R(0,0,120,160/3)+R(10,0,100,160/3,'class="detail"');
for(let x=15;x<110;x+=5) nfl += P(`M${x} 0V${160/3}`);
for(let x=11;x<110;x++) if(x%5) nfl += P(`M${x} 0v.6667M${x} ${160/3}v-.6667M${x} 23.5833v.6667M${x} 29.75v-.6667`,'class="detail"');
for(let x=20;x<=100;x+=10) {const n=Math.min(x-10,110-x);nfl+=`<g fill="currentColor" stroke="none" opacity=".68" font-family="monospace" font-size="3" text-anchor="middle"><text x="${x}" y="13">${n}</text><text transform="translate(${x} ${160/3-12}) rotate(180)">${n}</text></g>`;}
// End-zone goal structures and pylons, mirrored at the opposite goal line.
for (const x of [0,120]) {
  const sign=x===0?-1:1
  nfl+=P('M'+x+' 23.5833v6.1667M'+x+' 26.6667h'+(sign*2),'class="feature-line"')
  nfl+=C(x+sign*2,26.6667,.34,'fill="currentColor"')
  for (const y of [0,160/3]) for(const offset of [0,10]) nfl+=R(x-sign*offset-.24,y-.24,.48,.48,'fill="var(--amber)" stroke="none"')
}
symbols.football=nfl+loop(`M10 0H110V${160/3}H10Z`);
// MLB: feet. Fixed infield; illustrative fence is explicitly not a claimed MLB stadium survey.
const b=90/Math.sqrt(2);
const fence='M-233.35 -233.35C-208 -295 -104 -384 0 -400C104 -384 211 -299 236.88 -236.88';
const sector=fence+'L0 0Z';
const dirt='M0 17C-19 17 -28 0 -23 -19L-79 -62C-88 -80 -78 -104 -56 -119C-36 -139 36 -139 56 -119C78 -104 88 -80 79 -62L23 -19C28 0 19 17 0 17Z';
let baseball=P(sector,'fill="currentColor" fill-opacity=".025" stroke="none"')+
 P(dirt,'fill="currentColor" fill-opacity=".09" class="feature-detail"')+
 P(`M0 0L${fmt(b)} ${fmt(-b)}L0 ${fmt(-2*b)}L${fmt(-b)} ${fmt(-b)}Z`,'class="feature-line"')+
 P('M-233.35 -233.35L0 0L236.88 -236.88','class="feature-line"')+
 P(fence,'class="feature-detail"')+`<g transform="scale(.96)">${P(fence,'class="feature-detail"')}</g>`+
 C(0,-59,9)+R(-1,-60.5,2,.5)+P('M-.7083 -.7083H.7083V0L0 .7083L-.7083 0Z','fill="currentColor"')+
 R(-6,-7,4,6)+R(2,-7,4,6)+R(-1.5,-10,3,8.5,'class="detail"')+
 C(0,0,13,'class="feature-detail"');
for(const [x,y] of [[b,-b],[0,-2*b],[-b,-b]]) baseball+=C(fmt(x),fmt(y),10,'class="feature-detail"')+R(fmt(x-.75),fmt(y-.75),1.5,1.5,'fill="currentColor" stroke-width="1.6" transform="rotate(45 '+fmt(x)+' '+fmt(y)+')"');
// Light mowing stripes are clipped to an illustrative outfield, not additional field markings.
baseball+=`<clipPath id="baseball-grass-clip">${P(sector)}</clipPath><g clip-path="url(#baseball-grass-clip)" opacity=".12">`;
for(let y=-360;y<-155;y+=25)baseball+=P(`M-235 ${y}H237`,'stroke-width=".6"');
baseball+='</g>';
// Parallel running lane on the first-base side and dugout outlines.
baseball+=P('M33.94 -29.70L65.76 -61.52','class="feature-detail"')
for(const sign of [-1,1]) baseball+='<g transform="scale('+sign+' 1) rotate(-45)">'+R(35,23,44,11,'class="feature-detail"')+R(38,30,38,2,'class="detail"')+'</g>'
symbols.baseball=baseball+loop(`M0 0L${fmt(b)} ${fmt(-b)}L0 ${fmt(-2*b)}L${fmt(-b)} ${fmt(-b)}Z`);
// Square canvas footprint stays proportionate; a shallow elevation projection separates four ropes.
let boxing=R(-.65,-.65,7.4,7.4,'class="feature-detail"')+R(0,0,6.1,6.1,'fill="currentColor" fill-opacity=".025" class="detail"');
for(const h of [.4,.7,1,1.3])boxing+=R(0,fmt(-h*.35),6.1,6.1,`class="${h===1.3?'feature-line':'feature-detail'}"`);
for(const [x,y,i] of [[0,0,0],[6.1,0,1],[6.1,6.1,2],[0,6.1,3]]){
 boxing+=P(`M${x} ${fmt(y-.5)}V${y}`,'class="feature-line"')+R(x-.09,fmt(y-.5),.18,.55,`fill="${i===0?'var(--pink)':i===2?'var(--cyan)':'var(--cream)'}" stroke="none"`)+P(`M${x} ${y}l${x===0?'-.65':'.65'} ${y===0?'-.65':'.65'}`,'class="detail"');
}
for(const x of [6.1/3,6.1*2/3])boxing+=P(`M${fmt(x)} -.455v.315M${fmt(x)} 5.645v.315`,'class="feature-line"');
boxing+=R(6.16,2.6,.47,1.1,'class="feature-detail"');
for(let i=1;i<4;i++)boxing+=P(`M6.16 ${fmt(2.6+i*.275)}h.47`,'class="feature-detail"');
for(const y of [6.1/3,6.1*2/3]) {
  for(const x of [0,6.1]) boxing+=R(x-.045,y-.35,.09,.35,'class="detail" fill="currentColor"')
}
symbols.boxing=boxing+loop('M0 -.455H6.1V5.645H0Z');
// UFC standard footprint: regular eight-sided cage, 30 ft across flats; 38 ft outer deck.
const oct = a => {const t=a*Math.tan(Math.PI/8);return [[-t,-a],[t,-a],[a,-t],[a,t],[t,a],[-t,a],[-a,t],[-a,-t]];};
const poly = pts => 'M'+pts.map(p=>p.map(fmt).join(' ')).join('L')+'Z';
let cage=P(poly(oct(19)),'class="detail"')+P(poly(oct(15)),'fill="currentColor" fill-opacity=".025" class="feature-detail"')+
 `<g transform="translate(0 -.72)">${P(poly(oct(15)),'class="feature-line"')}</g>`;
const cageCorners=oct(15);
for(let i=0;i<8;i++){
 const a=cageCorners[i],z=cageCorners[(i+1)%8];
 cage+=P(`M${fmt(a[0])} ${fmt(a[1])}v-.72`,'class="feature-line"');
 for(let j=0;j<8;j++){
  const t=j/8,u=(j+1)/8,x=a[0]+(z[0]-a[0])*t,y=a[1]+(z[1]-a[1])*t,x2=a[0]+(z[0]-a[0])*u,y2=a[1]+(z[1]-a[1])*u;
  cage+=P(`M${fmt(x)} ${fmt(y)}L${fmt(x2)} ${fmt(y2-.72)}M${fmt(x2)} ${fmt(y2)}L${fmt(x)} ${fmt(y-.72)}`,'opacity=".5" stroke-width=".55"');
 }
 cage+=R(fmt(a[0]-.25),fmt(a[1]-.92),.5,1.18,'rx=".1" fill="currentColor" stroke="none"');
}
cage+=P('M-1.5 -15.72H1.5M-1.5 14.28H1.5','stroke="var(--amber)" stroke-width="2.8"')+P('M-1.5 -15.72v.72M1.5 -15.72v.72M-1.5 14.28v.72M1.5 14.28v.72','class="feature-detail"');
for (const [x,y] of cageCorners) cage+=C(fmt(x),fmt(y-.72),.28,'class="feature-line" fill="currentColor"')
symbols.octagon=cage+loop(poly(oct(15)));
// Indianapolis oval centreline model in thousandths of a mile. Actual straight/turn lengths.
const radius=250/(Math.PI/2),tw=625+2*radius,th=125+2*radius;
let race=R(0,0,fmt(tw),fmt(th),`rx="${fmt(radius)}" fill="currentColor" fill-opacity=".045" class="feature-line"`)+R(9.47,9.47,fmt(tw-18.94),fmt(th-18.94),`rx="${fmt(radius-9.47)}" class="feature-detail"`);
race+=P(`M${fmt(radius-22)} ${fmt(th-23)}H${fmt(tw-radius+22)}M${fmt(radius-22)} ${fmt(th-23)}l-32 13M${fmt(tw-radius+22)} ${fmt(th-23)}l32 13`,'class="detail"');
for(let i=0;i<15;i++)race+=R(fmt(radius+30+i*22),fmt(th-32),15,9,'class="feature-detail"');
race+=P(`M${fmt(tw/2)} ${fmt(th-12)}v24`,'stroke="var(--cream)" stroke-width="2"');
for(let row=0;row<4;row++)for(let col=0;col<4;col++)if((row+col)%2===0)race+=R(fmt(tw/2+col*2.4),fmt(th-9.47+row*2.37),2.4,2.37,'fill="var(--cream)" stroke="none"');
for(let i=0;i<8;i++)race+=P(`M${fmt(tw/2+30+i*16)} ${fmt(th-8)}h8v4M${fmt(tw/2+38+i*16)} ${fmt(th-4)}h8v3`,'class="feature-detail"');
[[tw-radius-30,th-radius+40,'1'],[tw-radius-30,radius-40,'2'],[radius+30,radius-40,'3'],[radius+30,th-radius+40,'4']].forEach(([x,y,n])=>{race+=`<text x="${fmt(x)}" y="${fmt(y)}" font-family="monospace" font-size="21" fill="currentColor" stroke="none" opacity=".7">T${n}</text>`;});
// Parallel outer safety fence and banked-turn curb stripes.
race+=R(-8,-8,fmt(tw+16),fmt(th+16),'rx="'+fmt(radius+8)+'" class="detail"')
for (const x of [radius,tw-radius]) for (const y of [radius,th-radius]) {
  const directionX=x===radius?-1:1, directionY=y===radius?-1:1
  race+='<g transform="translate('+fmt(x)+' '+fmt(y)+') scale('+directionX+' '+directionY+')">'+P('M149.7 0A149.7 149.7 0 0 1 0 149.7','stroke-dasharray="4 4" class="feature-line"')+'</g>'
}
symbols.racing=race+`<rect vector-effect="non-scaling-stroke" class="runner" pathLength="100" width="${fmt(tw)}" height="${fmt(th)}" rx="${fmt(radius)}"/>`;
// World Athletics 400 m standard curb: 84.39 m straights / 36.50 m bends. Lane width 1.22 m.
let athletics='';for(let lane=0;lane<=8;lane++){const r=36.5+lane*1.22;athletics+=R(-r,-r,fmt(84.39+2*r),fmt(2*r),`rx="${r}" class="${lane?'detail':''}"`);}
athletics+=P('M66 -36.5V-46.26','stroke="var(--cream)"');
for(let lane=1;lane<=8;lane++){
 athletics+=`<text x="62" y="${-36.5-(lane-.5)*1.22+.42}" fill="currentColor" stroke="none" font-family="monospace" font-size="1.1" text-anchor="middle">${lane}</text>`;
 const r=36.5+(lane-1)*1.22,advance=lane===1?0:2*Math.PI*((lane-1)*1.22-.1);
 if(advance<=18.39)athletics+=P(`M${fmt(66+advance)} ${-r}v-1.22`,'class="feature-line"');
 else {const theta=(advance-18.39)/(r+.2);athletics+=P(`M${fmt(84.39+r*Math.sin(theta))} ${fmt(-r*Math.cos(theta))}L${fmt(84.39+(r+1.22)*Math.sin(theta))} ${fmt(-(r+1.22)*Math.cos(theta))}`,'class="feature-line"');}
}
// Sprint straight and run-out alongside the oval. The finish is at x=66.
for(let lane=0;lane<=8;lane++) {
  const y=fmt(-36.5-lane*1.22)
  athletics+=P('M-37 '+y+'H0M84.39 '+y+'H87','class="detail"')
}
athletics+=P('M-34 -36.5v-9.76','class="feature-line"')
athletics+=R(2,26,54,1.22,'class="detail"')+R(57,25.2,9,2.82,'class="feature-detail"')
symbols.athletics=athletics+`<rect vector-effect="non-scaling-stroke" class="runner" pathLength="100" x="-40.16" y="-40.16" width="164.71" height="80.32" rx="40.16"/>`;
// FIBA 28 x 15 m; hoop centres 1.575 m from endline, 6.75 m 3pt radius, 0.90 m sidelines.
const tx=1.575+Math.sqrt(6.75**2-6.6**2);
symbols.basketball=R(0,0,28,15)+P('M14 0V15')+C(14,7.5,1.8)+[0,1].map(end=>`<g transform="${end?'translate(28 15) rotate(180)':''}">`+
 P('M0 5.05H5.8V9.95H0')+P('M5.8 5.7A1.8 1.8 0 0 1 5.8 9.3')+P('M5.8 5.7A1.8 1.8 0 0 0 5.8 9.3','stroke-dasharray=".2 .2" class="detail"')+
 P(`M0 .9H${fmt(tx)}A6.75 6.75 0 0 1 ${fmt(tx)} 14.1H0`)+P('M1.575 6.25A1.25 1.25 0 0 1 1.575 8.75')+P('M1.2 6.6v1.8')+C(1.575,7.5,.225)+'</g>').join('')+loop('M0 0H28V15H0Z');
// Key lane marks, basket supports and scorer tables.
for(const end of [0,1]) {
  let marks=P('M.375 6.25h1.2M.375 8.75h1.2M1.2 7.5h.15','class="feature-detail"')
  for(const x of [1.75,2.6,3,3.85,4.7]) marks+=P('M'+x+' 5.05v-.15M'+x+' 9.95v.15','class="feature-line"')
  marks+=P('M8.325 15v.15M8.325 0v-.15','class="feature-line"')
  symbols.basketball+='<g transform="'+(end?'translate(28 15) rotate(180)':'translate(0 0)')+'">'+marks+'</g>'
}
symbols.basketball+=R(12,-1.3,4,.7,'class="detail"')
// Layouts: x,y, uniform scale, rotation, ink, opacity. Geometry is never stretched or morphed.
const layouts=[
 {id:'01-venue-atlas',name:'Venue Atlas',role:'Homepage',desc:'The full sports family, framed by exact pitch and field plans. Recommended foundation.',items:[['soccer',65,610,4.7,-90,'green',.82],['football',1640,685,4.6,-90,'cyan',.67],['baseball',325,1010,1.65,-18,'amber',.65],['racing',1190,970,.8,-20,'cyan',.55],['octagon',1670,790,5.7,22.5,'pink',.76],['boxing',120,715,23,-12,'pink',.6],['athletics',300,85,3.8,-18,'green',.45],['basketball',1560,86,9,18,'amber',.55]]},
 {id:'02-diagonal-program',name:'Diagonal Program',role:'Explore',desc:'Rotated complete venue drawings at mixed scales; corners carry the composition.',items:[['soccer',45,245,4.4,-22,'green',.85],['football',1560,100,3.9,66,'amber',.75],['baseball',1700,800,1.55,-14,'cyan',.7],['racing',-470,715,.91,-12,'pink',.6],['boxing',65,650,25,18,'amber',.65],['octagon',1610,550,5.1,0,'pink',.8],['athletics',280,35,4.4,10,'cyan',.48],['basketball',900,1040,13,-15,'green',.4]]},
 {id:'03-trackside',name:'Trackside',role:'Racing / discovery',desc:'A real four-turn motor oval anchors a layered sporting perimeter.',items:[['racing',-470,122,1.05,30,'cyan',.82],['athletics',1490,900,6.4,-25,'amber',.65],['football',1840,120,4.5,90,'green',.62],['soccer',55,970,3.6,-90,'green',.6],['baseball',390,960,1.15,12,'pink',.65],['octagon',1690,480,5.5,22.5,'pink',.7],['boxing',1010,12,20,18,'amber',.4],['basketball',1570,72,10,-12,'cyan',.55]]},
 {id:'04-touchline-closeups',name:'Touchline Closeups',role:'Sport pages',desc:'Large true-to-scale markings juxtaposed with small complete venues.',items:[['soccer',-560,145,9,-8,'green',.78],['football',1990,100,7,90,'cyan',.65],['baseball',1730,950,1.5,0,'amber',.65],['racing',200,1000,.8,-8,'pink',.52],['boxing',182,670,21,0,'amber',.6],['octagon',1590,260,6.1,22.5,'pink',.8],['athletics',1010,30,5,0,'cyan',.38],['basketball',340,45,11,20,'amber',.45]]},
 {id:'05-fight-night',name:'Fight Night',role:'Combat pages',desc:'A regular octagon and square ring lead; pitch, diamond and track stay secondary.',items:[['octagon',180,315,12,22.5,'pink',.8],['boxing',1650,240,44,-15,'cyan',.85],['baseball',1670,960,1.3,-16,'amber',.65],['football',-70,860,4.3,-24,'green',.52],['soccer',490,980,3.8,-90,'green',.58],['racing',1200,45,.6,15,'amber',.46],['athletics',1590,770,5.8,-20,'cyan',.46],['basketball',320,28,9,12,'amber',.4]]},
 {id:'06-quiet-scorebook',name:'Quiet Scorebook',role:'My Schedule / tools',desc:'A softer all-sport arrangement with generous space and low-noise pigment.',items:[['soccer',60,270,3.8,-90,'green',.56],['football',1880,240,3.7,90,'cyan',.48],['baseball',305,990,1.4,-10,'amber',.43],['racing',1370,960,.73,-25,'cyan',.43],['octagon',1700,650,5.8,22.5,'pink',.42],['boxing',80,640,21,10,'pink',.42],['athletics',370,75,3.8,-12,'green',.33],['basketball',1560,75,9,16,'amber',.38]]}
];
const palette={dark:{bg:'#171f1b',green:'#54bd91',cyan:'#70bfc9',pink:'#cc829f',amber:'#c5aa6b',cream:'#cfc9ad',grain:'#c3c8b8'},light:{bg:'#f2ede1',green:'#377d61',cyan:'#327a87',pink:'#965374',amber:'#9c702a',cream:'#655b48',grain:'#615a43'}};

// Programme illustrations. Surrounds are decorative and sit outside the regulation lines.
const terraceInk = 'class="feature-detail" fill="currentColor" fill-opacity=".065"'
function terraces(x,y,width,height,radius,depth,step) {
  let drawing = ''
  for(let row=0;row<=3;row++) {
    const offset=depth*(1+row/3)
    drawing+=R(fmt(x-offset),fmt(y-offset),fmt(width+2*offset),fmt(height+2*offset),
      'rx="'+fmt(radius+offset)+'" '+(row===0?'class="feature-line"':'class="detail"'))
  }
  for(const side of [0,1]) {
    let bank=''
    for(let i=radius;i<width-radius-.1;i+=step) {
      const length=Math.min(step,width-radius-i)
      if(length < step*.4) break
      bank+=R(fmt(i+step*.07),fmt(-depth*2),fmt(length-step*.14),fmt(depth),
        'rx="'+fmt(depth*.12)+'" '+terraceInk)
    }
    drawing+='<g transform="translate('+fmt(x+side*width)+' '+fmt(y+side*height)+') rotate('+(180*side)+')">'+bank+'</g>'
  }
  return drawing
}
function apron(sport, drawing) {
  symbols[sport]='<g class="programme-apron" opacity=".73">'+drawing+'</g>'+symbols[sport]
}
function pennant(x,y,scale) {
  return '<g transform="translate('+x+' '+y+') scale('+scale+')">'+
    P('M0 0v-7','class="feature-line"')+P('M0 -7l5 1.5L0 -4Z','fill="var(--amber)" stroke="none"')+'</g>'
}
let pitch=terraces(0,0,105,68,0,7,13.125)
for(let x=0;x<105;x+=21) pitch+=R(x,0,10.5,68,'fill="currentColor" fill-opacity=".055" stroke="none"')
for(const x of [-6,111]) pitch+=pennant(x,-5,1.1)
apron('soccer',pitch)
apron('football',terraces(0,0,120,160/3,0,6,12)+[0,110].map(x=>R(x,0,10,160/3,'fill="currentColor" fill-opacity=".12" stroke="none"')).join(''))
apron('basketball',terraces(0,0,28,15,0,1.8,4)+[0,22.2].map(x=>R(x,5.05,5.8,4.9,'fill="currentColor" fill-opacity=".13" stroke="none"')).join(''))
apron('athletics',terraces(-46.26,-46.26,176.91,92.52,46.26,5.8,12.0557))
apron('racing',terraces(0,0,tw,th,radius,32,78.125))
let seats=''
for(const factor of [1.025,1.06,1.095,1.13]) seats+='<g transform="scale('+factor+')">'+P(fence,'class="feature-detail"')+'</g>'
for(const sign of [-1,1]) {
  seats+='<g transform="scale('+sign+' 1) rotate(-45)">'
  for(let i=0;i<5;i++) seats+=R(i*60,41,54,28,'rx="5" '+terraceInk)
  seats+='</g>'
}
apron('baseball',seats+pennant(-233,-233,6)+pennant(237,-237,6))
apron('boxing',terraces(-.65,-.65,7.4,7.4,0,.65,1.48))
apron('octagon',[21,22,23,24].map(n=>P(poly(oct(n)),'class="feature-detail"')).join(''))

const defs=Object.entries(symbols).map(([id,body])=>`<g id="${id}">${body}</g>`).join('');
function art(layout,mode,{transparent=false,proof=false}={}){
 const p=palette[mode];
 const styles=`:root{${Object.entries(p).map(([k,v])=>`--${k}:${v}`).join(';')}}svg{width:100%;height:100%;background:${transparent?'transparent':'var(--bg)'}}.venue{fill:none;stroke:currentColor;stroke-width:1.25;stroke-linecap:round;stroke-linejoin:round}.venue path,.venue rect,.venue circle{vector-effect:non-scaling-stroke}.detail{opacity:.48;stroke-width:.75}.feature-detail{opacity:.75;stroke-width:.95}.feature-line{opacity:.95;stroke-width:1.6}.runner{stroke-width:2;stroke-dasharray:3 97;stroke-dashoffset:0;opacity:.72;animation:lap var(--duration,32s) linear infinite;animation-delay:var(--delay,0s)}@keyframes lap{to{stroke-dashoffset:-100}}@media(prefers-reduced-motion:reduce){.runner{display:none}}.paused .runner{animation-play-state:paused}`;
 const bg=transparent?'':`<rect width="1920" height="1080" fill="var(--bg)"/><rect width="1920" height="1080" fill="url(#atmosphere)"/><rect width="1920" height="1080" filter="url(#grain)" opacity="${mode==='dark'?'.13':'.1'}"/><rect width="1920" height="1080" fill="url(#scanlines)" opacity=".22"/>`;
 const placements=layout.items.map(([id,x,y,s,r,color,opacity],i)=>`<g class="venue venue-${id}" data-sport="${id}" style="color:var(--${color});--duration:${29+i*4}s;--delay:-${i*7}s" opacity="${opacity}" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><use href="#${id}"/></g>`).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080" role="img" aria-label="${layout.name}: proportionate sports venue linework"><style>${styles}</style><defs>${defs}<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".64" numOctaves="3" stitchTiles="stitch" seed="27"/><feColorMatrix type="saturate" values="0"/></filter><pattern id="scanlines" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0H4" stroke="var(--grain)" stroke-opacity=".12"/></pattern><radialGradient id="atmosphere" cx=".08" cy=".16" r="1"><stop stop-color="var(--green)" stop-opacity=".09"/><stop offset=".65" stop-color="var(--cyan)" stop-opacity=".025"/><stop offset="1" stop-color="var(--pink)" stop-opacity=".065"/></radialGradient><linearGradient id="quiet"><stop stop-color="white"/><stop offset=".12" stop-color="white"/><stop offset=".29" stop-color="white" stop-opacity=".12"/><stop offset=".38" stop-color="white" stop-opacity=".025"/><stop offset=".62" stop-color="white" stop-opacity=".025"/><stop offset=".71" stop-color="white" stop-opacity=".12"/><stop offset=".88" stop-color="white"/><stop offset="1" stop-color="white"/></linearGradient><mask id="quiet-zone"><rect width="1920" height="1080" fill="url(#quiet)"/></mask></defs>${bg}<g mask="url(#quiet-zone)">${placements}</g><g fill="none" stroke="var(--cream)" stroke-width=".8" opacity=".3"><path d="M24 52V24H52M1868 24H1896V52M24 1028V1056H52M1868 1056H1896V1028"/></g></svg>`;
}
for(const layout of layouts)for(const mode of ['dark','light']){
 fs.writeFileSync(path.join(dir,`${layout.id}-${mode}.svg`),art(layout,mode));
 fs.writeFileSync(path.join(dir,`${layout.id}-${mode}-lines.svg`),art(layout,mode,{transparent:true}));
}
fs.writeFileSync(path.join(dir,'layouts.json'),JSON.stringify(layouts,null,2));
// Proof sheet: full venue drawings, no cropping or quiet mask, to inspect actual geometry.
const proof=[['soccer','SOCCER · 105 × 68 m',95,185,4.7],['football','NFL · 120 × 53⅓ yd',745,185,4.05],['baseball','BASEBALL · 90 ft basepaths',1550,535,.84],['racing','MOTOR OVAL · 4 turns / 2 long straights',70,670,.6],['boxing','BOXING · 6.10 m inside ropes',765,690,35],['octagon','MMA · regular octagon / 30 ft across',1350,815,6],['basketball','BASKETBALL · 28 × 15 m',92,1130,15],['athletics','ATHLETICS · 8 lanes / 400 m',995,1235,4.15]];
fs.writeFileSync(path.join(dir,'geometry-proof.svg'),`<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1500" viewBox="0 0 1920 1500"><style>svg{background:#171f1b;color:#8bbfaa;--pink:#cc829f;--cyan:#70bfc9;--amber:#c5aa6b;--cream:#cfc9ad}.venue{fill:none;stroke:currentColor;stroke-width:1.2}.venue path,.venue rect,.venue circle{vector-effect:non-scaling-stroke}.detail{opacity:.5}.feature-detail{opacity:.75;stroke-width:.95}.feature-line{opacity:.95;stroke-width:1.6}.runner{display:none}text{font-family:monospace}</style><defs>${defs}</defs><text x="65" y="55" fill="#f2ede1" font-size="25">SILBO / VENUE GEOMETRY PROOF</text><text x="65" y="85" fill="#8ba095" font-size="14">Fixed geometry. Uniform scale only. Outfield fence, apron and pit-lane details are illustrative.</text>${proof.map(([id,label,x,y,s])=>`<text x="${id==='baseball'?1280:x}" y="${id==='soccer'?109:id==='baseball'?105:id==='octagon'?630:id==='athletics'?970:id==='boxing'?616:id==='basketball'?1045:y-66}" fill="#cfc9ad" font-size="16">${label}</text><g class="venue" transform="translate(${x} ${y}) scale(${s})"><use href="#${id}"/></g>`).join('')}</svg>`);
console.log('Built 6 layouts in dark/light, separate animated line layers and geometry proof.');

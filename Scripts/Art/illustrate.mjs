// Local art build only. Run from the repository root with Playwright WebKit.
// Draw on ivory paper, reuse the four original portraits' wool accessories.
import {webkit} from 'playwright';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const browser=await webkit.launch();
try{
const page=await browser.newPage();
await page.addScriptTag({path:'Scripts/Art/gala.js'});
const art=await page.evaluate(async urls=>{
const pics=await Promise.all(urls.map(async url=>{const i=new Image();i.src=url;await i.decode();return i}));
let seed=72463;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
const c=canvas.getContext('2d',{willReadFrequently:true});c.scale(2,2);c.lineJoin=c.lineCap='round';
const cream=['#fffdf2','#f5e9d4','#bf9976'],white=['#fffcf4','#efe6d6','#a69782'],skin=['#ffe2ba','#e9b181','#a05b42'],red=['#ed7750','#b52f24','#621f1e'],green=['#7c9657','#34583a','#142e25'],blue=['#778984','#394c4f','#19252b'],gold=['#ffe399','#daa04a','#81431d'],wood=['#c9753d','#944023','#57251d'],ink='#351e18';
function color(v,x=128,y=124,r=96){
 if(!v||typeof v==='string')return v;
 const k=c.createRadialGradient(x-r*.24,y-r*.32,0,x,y,r);
 v.forEach((s,i)=>k.addColorStop(i/(v.length-1),s));return k;
}
function fill(p,v,b='#5a382390',w=1.2){
 if(v){c.fillStyle=v;c.fill(p)}
 if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke(p)}
}
function oval(x,y,a,b,v,s='#69432177',w=1,angle=0){
 const p=new Path2D();p.ellipse(x,y,a,b,angle,0,Math.PI*2);fill(p,color(v,x,y,Math.max(a,b)*1.1),s,w);
}
function path(d,v,b,w,x,y,r){fill(new Path2D(d),v?color(v,x,y,r):null,b,w)}
function line(d,v,w){path(d,null,v,w)}
function two(fn){for(let s of [1,-1]){c.save();if(s<0){c.translate(256,0);c.scale(-1,1)}fn();c.restore()}}
function fragment(id,d,dy=0,scale=1){
 c.save();c.translate(128*(1-scale),dy);c.scale(scale,scale);c.clip(new Path2D(d));c.drawImage(pics[id],0,0);c.restore()
}
function wool(id,y=0){
 const d=['M74 145 Q97 174 138 162 L172 151 L184 145 Q195 164 188 181 L179 190 L186 221 L175 231 L134 236 L133 204 Q50 193 74 145Z',
 'M81 159 Q129 212 175 159 Q196 195 170 201 L175 230 L139 239 L134 209 Q62 200 81 159Z',
 'M72 144 Q126 173 179 147 Q197 168 177 183 L184 224 L145 239 L140 200 Q55 193 72 144Z'];
 fragment(id,id===1?'M84 166 Q129 213 171 163 Q184 191 168 201 L175 230 L139 239 L134 209 Q72 200 84 166Z':d[id],y)
}
function cap(id,y=0){
 const d=['M55 91 Q55 40 97 26 Q119 21 153 52 L158 75 Q111 76 76 105 L64 91 Q70 115 54 118 Q26 115 42 92Z',null,
 'M67 115 Q63 97 80 70 Q88 47 114 42 Q91 16 129 14 Q165 17 144 43 Q179 57 187 104 L182 115 Q130 70 67 115Z',
 'M77 97 Q68 88 78 69 Q86 46 113 40 Q89 14 128 10 Q155 8 143 42 Q188 54 178 101 Q134 78 77 97Z'];
 fragment(id,id===3?'M80 95 L78 82 Q97 37 114 41 Q91 14 128 10 Q155 8 143 42 Q171 53 177 80 L178 101 Q134 78 80 95Z':d[id],y)
}
function fluff(x,y,rx,ry,v,sz=5){
 for(let i=0;i<480;i++){let a=rnd()*6.283,r=.71+.34*rnd(),u=x+rx*r*Math.cos(a),t=y+ry*r*Math.sin(a);
 c.save();c.globalAlpha=.32+rnd()*.44;oval(u,t,.45+rnd()*.8,sz*rnd()+1,v[Math.floor(rnd()*v.length)],null,0,a-1.35);c.restore()}
}
function eye(x,y,r=7,shade='#935128'){
 oval(x,y,r*1.03,r*1.21,ink);oval(x,y+.7,r*.89,r*1.04,[shade,'#321d15','#170f0e'],null);
 oval(x+.4,y-.7,r*.65,r*.8,'#1b1310',null);oval(x-r*.28,y-r*.42,r*.23,r*.23,'#fffce6',null);
 oval(x+r*.33,y+r*.38,r*.11,r*.1,'#fff3c4bd',null);
}
function blush(x,y,r){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#d75439a8');g.addColorStop(1,'#df532b00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function smile(y,w=19){line('M'+(128-w)+' '+y+' q'+w+' 16 '+2*w+' 0',ink,2.2)}
function star(x,y,r,v=gold){
 const p=new Path2D();for(let i=0;i<10;i++){let a=i*Math.PI/5-Math.PI/2;let h=r*(i%2?.46:1);p.lineTo(x+Math.cos(a)*h,y+Math.sin(a)*h)}p.closePath();fill(p,color(v,x,y,r),'#85512899',1)
}
function holly(x,y,angle=0){
 c.save();c.translate(x,y);c.rotate(angle);
 two(()=>{path('M0 0 Q-14 -10 -24 -5 Q-20 -12 -33 -21 Q-14 -17 -14 -24 Q-13 -13 -5 -15 Z',green,ink,.6,-14,-10,18);line('M0 0 L-26 -17','#b2af6399',1)});
 for(let [a,b] of [[-5,-3],[5,-4],[0,5]])oval(a,b,5,5,red);c.restore()
}
function coat(v){
 path('M42 208 C54 144 187 134 213 209 Q133 267 42 208Z',v,undefined,1,115,186,100);
 two(()=>{line('M73 222 Q75 193 88 185','#38251d59',2);line('M76 224 Q79 195 91 184','#ffe4ad44',1)});
}
function spectacles(y){
 two(()=>{oval(102,y,17,15,'#fff6d621','#684428',2);oval(102,y,15.8,14,'#fff6d605','#e2b563',1);line('M85 '+y+' l-15 -7','#8c6733',2)});line('M119 '+y+' q9 -5 18 0','#715026',2)
}
function human(id){
 const santa=id===4,mrs=id===5,elf=id===6,angel=id===7;
 if(angel){two(()=>{path('M91 217 Q33 213 27 149 Q44 160 65 165 Q31 149 39 125 Q83 146 91 217Z',white,undefined,1,71,164,52);
 for(let i=0;i<4;i++)line('M'+(37+4*i)+' 164 Q44 '+(189-i*3)+' 83 209','#bd935972',1.5)})}
 coat(angel?cream:elf?green:red);
 if(mrs)oval(128,49,38,30,white);
 oval(128,119,70,angel?90:67,santa||mrs?white:angel?gold:wood);
 if(!elf)for(let i=0;i<26;i++){const a=i/26*6.283;const x=128+60*Math.cos(a),y=120+(angel?73:54)*Math.sin(a);
 oval(x,y,11+rnd()*6,15,angel?gold:white);line('M'+(x+5)+' '+(y-7)+' q-17 7 -3 16','#93684865',1)}
 if(elf)two(()=>{path('M82 125 Q54 116 33 93 Q37 152 86 149Z',skin,undefined,1,61,121,37);path('M66 130 L45 110 Q53 132 69 141Z','#ab523a');oval(57,143,5,6,gold)});
 oval(128,126,57,57,skin);
 if(angel||mrs)two(()=>{path('M132 69 Q105 116 65 117 Q59 50 132 69Z',angel?gold:white,undefined,1,97,89,40);
 for(let i=0;i<4;i++)line('M126 '+(72-i*3)+' Q106 '+(94-i*5)+' 71 '+(113-i*6),'#825a384d',1.4)});
 two(()=>{blush(91,143,18);eye(104,123,santa||mrs?5:7);line('M91 112 Q100 104 112 110',santa||mrs?'#f7ecda':'#784529',santa?6:2.2)});
 smile(151,17);
 if(santa){
  path('M68 135 C65 186 72 214 128 235 Q185 217 190 135 Q155 172 128 152 Q96 166 68 135Z',white);
  for(let i=0;i<36;i++){const x=77+rnd()*100;line('M'+x+' 166 q'+(rnd()*18-9)+' 21 '+((128-x)*.48)+' '+(25+rnd()*30),'#a0784a46',1)}
  oval(128,164,13,7,'#6d3123');
  two(()=>path('M129 143 Q108 130 84 158 Q106 172 129 148Z',white,undefined,.8,108,146,28));
  c.save();c.translate(128,0);c.scale(-1.24,1.03);c.translate(-128,-4);cap(0);c.restore()
 }else if(mrs){spectacles(129);holly(159,74,.45);wool(2,18)}
 else if(elf){path('M55 94 Q109 13 189 23 Q214 26 204 81 Q174 39 182 95Z',green,undefined,1,137,63,85);
 path('M57 107 Q118 81 190 103 L188 84 Q122 55 55 89Z',red,undefined,1,129,86,68);oval(205,80,12,13,gold);holly(82,94,-.39);wool(1,5)}
 else{oval(128,43,61,15,null,'#b48133',5);oval(128,42,61,15,null,'#ffe299',2.5);star(128,196,22);star(79,76,12)}
 oval(128,140,santa?13:6,santa?10:4,['#f6b487','#dd835c','#b9563e'],'#7e472233')
}
function cookie(){
 coat(['#e9ac60','#be773d','#864522']);oval(128,123,73,73,['#edb064','#b86c35','#7e3b20']);
 for(let i=0;i<620;i++){let x=60+136*rnd(),y=60+134*rnd();if(Math.hypot(x-128,y-123)<69)oval(x,y,rnd()*1.2,rnd(),i%2?'#622e1c55':'#ffe3a850',null)}
 oval(128,123,64,64,null,'#fff6d8',5);two(()=>{eye(102,116,8);oval(83,139,10,9,red);line('M91 98 Q101 91 110 96','#fff6d8',4)});
 line('M106 145 Q128 169 150 145','#fff6d8',6);holly(151,67,.41);
 two(()=>path('M128 193 Q66 150 85 209 Q102 214 128 193Z',green,undefined,1,104,190,27));oval(128,193,12,11,red);oval(128,221,8,8,red)
}
function snow(){
 coat(white);oval(128,134,69,64,white);fluff(128,134,67,61,white,3);two(()=>{eye(100,126,7);blush(85,149,18)});
 for(let i=-3;i<=3;i++)oval(128+i*8,171-i*i*1.2,2.6,2.6,ink);
 path('M126 136 Q108 145 127 154 L171 138Z',['#ffb23e','#ea6b21','#ab4116'],undefined,1,134,140,29);line('M134 138 l-1 7 M143 139 l-2 5','#9b461c',1.4);
 path('M81 88 L85 34 Q125 24 169 36 L176 89Z',blue,undefined,1,129,60,56);
 path('M80 66 Q130 58 173 70 L176 90 L79 87Z',red,undefined,1,128,76,52);
 oval(128,89,86,12,blue);holly(163,79,.18);wool(1,2)
}
function soldier(){
 coat(red);two(()=>{oval(67,193,31,10,gold);for(let i=0;i<8;i++)line('M'+(47+i*5)+' 198 l-1 12','#d3a354',2.6);oval(70,128,19,38,white)});
 path('M79 85 L179 85 L176 177 L128 202 L81 173Z',skin);
 two(()=>{for(let i=0;i<4;i++)oval(66,111+i*15,16,10,white);eye(104,120,6,'#526a67');blush(95,138,14);line('M90 105 L113 110',ink,5)});
 path('M101 157 L154 157 L153 185 L128 206 L101 185Z',blue);
 path('M107 154 H149 V174 H107Z',white);for(let i=0;i<6;i++)line('M'+(111+i*7)+' 156 v16','#593827',1);
 two(()=>path('M130 146 Q110 154 80 138 Q89 163 128 156Z',blue));
 path('M128 116 L117 145 L137 145Z',wood);
 path('M76 96 L63 45 Q128 15 193 45 L179 96Z',red,undefined,1,124,69,65);
 line('M67 47 Q126 22 189 47 M76 90 H179','#e6b65e',7);
 star(128,62,23);oval(128,62,7,7,red);two(()=>line('M79 51 L83 83 M88 47 L92 83','#e6b65e',3))
}
function pine(){
 path('M111 173 H145 V231 H111Z',wood);
 for(let i=3;i>=0;i--){
 const y=52+26*i,w=36+17*i;
 path('M128 '+y+' q'+(-w*.5)+' 56 '+(-w)+' 68 q'+w+' 30 '+2*w+' 0 Q161 '+(y+51)+' 128 '+y+'Z',green,undefined,1,128,y+48,w);
 for(let j=0;j<320;j++){const s=rnd()>.5?1:-1,t=rnd(),x=128+s*w*t*rnd(),yy=y+t*62+10;line('M'+x+' '+yy+' l'+s*(3+rnd()*8)+' 9',j%2?'#0b2d2177':'#b9bf7055',1.3)}
 line('M'+(129-w)+' '+(y+68)+' q'+(w*.83)+' 28 '+(w*2-1)+' 0','#f5ead0',4);
 for(let j=0;j<5;j++){const x=128+w*(j-2)*.36;oval(x,y+62-2*(j-2)**2,6.5,7,j%2?gold:red)}
 }
 star(128,46,27);star(128,46,14,cream)
}
// Fine ink lines, local shadows, stitched trims and dry-brush fur.
// Draw to a proof folder first. The four reference portraits stay untouched.
function detail(id){
 const stroke=(d,colour='#5d392775',w=.7)=>line(d,colour,w);
 const glint=(x,y)=>{oval(x,y,2.25,1.6,'#fff9dbb8',null);oval(x+3,y+1,.75,.75,'#ffefc399',null)};
 function seam(x,y,xx,yy,bow,count){
   for(let j=0;j<count;j++){
     const f=(j+.5)/count,a=x+(xx-x)*f,b=y+(yy-y)*f+bow*4*f*(1-f);
     stroke('M'+a+' '+b+'l2.4 2.2 2.1 -2.5','#341f1599',1.5);
     stroke('M'+a+' '+(b-.8)+'l2.4 2.2 2.1 -2.5','#ffedbdcc',1);
   }
 }
 if(id<=7){
   two(()=>{
     const r=id<6?5:7;
     stroke('M'+(103-r)+' 121q'+r+' -10 '+(2*r+2)+' -1','#643622ac',1.4);
     stroke('M97 130q6 4 13 0','#9c492666',.75);
     for(let k=0;k<8;k++)oval(89+rnd()*16,134+rnd()*9,.4+rnd()*.48,.65,'#9e472b70',null);
     if(id===5||id===7){
       for(let j=0;j<18;j++)stroke('M'+(126-rnd()*9)+' '+(70-j*.1)+' Q'+(105-j*1.4)+' '+(85-j*.6)+' 70 '+(114-j*1.7),j%2?'#fff5ceaa':'#8e582951',.65);
     }
   });
   if(id===4){
     for(let j=0;j<235;j++){
       const x=78+rnd()*100,y=166+rnd()*25;
       if(Math.abs(x-128)<14&&y<176)continue;
       stroke('M'+x+' '+y+'q'+(rnd()*23-11)+' 18 '+((128-x)*.65)+' '+Math.min(225-y,16+rnd()*30),j%4?'#fff9e988':'#8c5a3f55',.35+rnd());
     }
     two(()=>{for(let j=0;j<18;j++)stroke('M123 '+(144+j*.36)+'q-22 '+(j*.95-6)+' -36 14',j%3?'#fff7debb':'#925e344d',.7)});
     glint(124,136);
   }
   if(id===5){two(()=>{stroke('M89 129q1 -11 13 -12','#fff4dcca',1.6);stroke('M88 132q1 6 7 9','#f5ca85',1.1)})}
   if(id===6){
     seam(66,98,180,94,-13,22);
     stroke('M87 69 Q156 5 188 33','#c1c58399',1.6);
     stroke('M102 65 Q152 28 181 33','#152b2272',1.25);
     stroke('M195 81 Q207 86 216 78 M205 82v8',ink,1);glint(202,74);
   }
   if(id===7){two(()=>{for(let i=0;i<12;i++)stroke('M'+(43+i)+' '+(144+i*3)+'q5 18 19 22','#fff9e8d0',1.3)});glint(124,189)}
 }
 if(id===8){
   two(()=>{glint(80,136);stroke('M124 193 Q93 185 91 195','#b2bf73bb',1.3)});
   glint(125,190);glint(126,218);
   stroke('M108 149 Q128 171 149 149','#62321688',1.15);
   for(let j=0;j<66;j++){let a=j*.0952;oval(128+57*Math.cos(a),123+57*Math.sin(a),1,1,'#fff3c7c9',null)}
 }
 if(id===9){
   seam(86,71,167,75,-4,17);
   stroke('M90 38L88 62M95 36L94 61','#eee2b38e',1.25);
   stroke('M55 89Q124 72 203 89','#f4dab58c',1.3);
   for(let j=0;j<90;j++)oval(89+rnd()*75,33+rnd()*25,.55,.55,'#ffefd960',null);
 }
 if(id===10){
   two(()=>{seam(48,191,79,190,-4,7);
     for(let j=0;j<4;j++){stroke('M53 '+(110+j*15)+'q8 -10 22 -2','#fff7dfcf',1.55)}
     for(let j=0;j<3;j++){const y=209+j*8;stroke('M91 '+y+'q10 4 25 1','#ffd073',2);oval(91,y,2.7,2.7,gold)}
   });glint(125,60);
 }
 if(id===11){
   for(let i=3;i>=0;i--){let w=36+17*i,y=52+26*i;
     for(let j=0;j<5;j++)glint(126+w*(j-2)*.36,y+60-2*(j-2)**2);
     two(()=>{for(let j=0;j<65;j++){
       const x=rnd()*w*.87,yy=y+38+x/w*18+rnd()*7;
       stroke('M'+(128-x)+' '+yy+'l-'+(2+5*rnd())+' '+(4+rnd()*6),j%2?'#a3aa6c99':'#122c23ba',.82)
     }});
   }
   glint(124,43);
 }
 if(id>=12){
   two(()=>{
     const x=id===12?108:99,y=id===12?132:124;
     stroke('M'+(x-10)+' '+(y-3)+'q10 -14 20 0','#35271fab',1.2);
     stroke('M'+(x-8)+' '+(y+6)+'q8 7 16 0','#fff2caa8',.9);
     if(id>13)for(let k=0;k<10;k++)stroke('M108 '+(151+k*.8)+'q-19 '+(-4+k*1.5)+' -40 '+(k*1.8-10),'#4b302477',.48);
   });
 }
}
function brush(id){
 const pixels=c.getImageData(0,0,512,512).data;
 for(let j=0;j<24500;j++){
   const x=30+196*rnd(),y=20+214*rnd(),k=4*(Math.floor(2*y)*512+Math.floor(2*x));
   const r=pixels[k],g=pixels[k+1],b=pixels[k+2];
   if((r>246&&g>241&&b>227)||r+g+b<115)continue;
   const face=id<8&&Math.hypot(x-128,y-128)<56&&r-g>24;
   const animal=id>=12&&y>72&&y<174&&Math.abs(x-128)<71;
   const eyes=animal&&Math.abs(y-(id===12?132:124))<10&&Math.abs(Math.abs(x-128)-(id===12?20:29))<10;
   if(face||eyes||(animal&&y>139&&Math.abs(x-128)<15))continue;
   const hair=animal||((id===4||id===5||id===7)&&r-g<29);
   const a=hair?Math.atan2(y-90,1.45*(x-128))+(rnd()-.5)*.6:(id===10?1.58:.94)+(rnd()-.5)*.42;
   const len=(hair?2.4:.7)+rnd()*(hair?6:2.4);
   c.strokeStyle=j%3===0?(hair?'#4227153d':'#311c1224'):(hair?'#fff1c94d':'#ffeece30');
   c.lineWidth=.22+rnd()*.52;c.beginPath();c.moveTo(x,y);
   c.quadraticCurveTo(x+Math.cos(a-.18)*len*.55,y+Math.sin(a-.18)*len*.55,x+Math.cos(a)*len,y+Math.sin(a)*len);c.stroke();
 }
 const wash=c.getImageData(0,0,512,512);
 for(let j=0;j<wash.data.length;j+=4){
   const x=(j/4)%512,y=Math.floor(j/2048),p=wash.data;
   if(p[j]>246&&p[j+1]>242&&p[j+2]>228)continue;
   const depth=Math.max(-.32,Math.min(.22,(294-x*.6-y*.58)/780));
   const edge=Math.max(0,(Math.hypot(x-256,y-250)-129)/100);
   for(let t=0;t<3;t++)p[j+t]=p[j+t]*(1+depth*.5-edge*.115)+(depth>0?depth*45:depth*19);
 }
 c.putImageData(wash,0,0);
}
function finish(id){
 if(id>=12){
   if(id===12)cap(2,-5);
   if(id===13)cap(3,-4);
   if(id===14)holly(174,89,.83);
   if(id===15)holly(91,88,-.6);
   c.save();c.translate(128,172);c.scale(1.13,.91);c.translate(-128,-172);
   wool([1,2,1,0][id-12],id===15?12:4);c.restore();
   return;
 }
 if(id<8){
   two(()=>{
     for(let i=0;i<45;i++){
       const t=rnd(),a=69+t*31,b=137+t*18;
       line('M'+a+' '+b+'q6 9 15 13','#9e52321a',.52);
     }
     line('M97 124q6 -13 14 -2','#382521af',1.65);
     line('M97 128q6 7 14 -1','#ffdfb7ad',1);
     if(id===4||id===5)line('M88 141 q6 4 11 2 M94 145q4 2 8 2','#94412c69',.78);
     if(id!==6)for(let i=0;i<140;i++){
       const y=102+rnd()*59,x=59+Math.abs(y-128)*.27+rnd()*11;
       line('M'+x+' '+y+'q-10 8 0 14',i%3?'#fffbdf77':'#72432860',.6);
     }
   });
   if(id===4){
     spectacles(126);
     for(let i=0;i<118;i++){
       const x=83+rnd()*90,y=171+rnd()*17;
       line('M'+x+' '+y+'q-6 11 3 16t-2 14',i%3?'#fffce697':'#6137244f',.88);
     }
   }
   if(id===6){
     for(let i=0;i<31;i++){const x=73+108*rnd();line('M'+x+' '+(94+Math.abs(x-128)*.14)+'q-4 7 1 10','#61361fc9',1.03)}
     line('M120 153q9 5 17 -1','#fbd190',.94);
   }
   if(id===7)two(()=>{for(let j=0;j<11;j++)line('M'+(43+j*1.8)+' '+(152+j*2)+'q-1 24 22 37','#fff6d899',1.8)});
 }
 if(id===8){
   for(let i=0;i<160;i++){const a=rnd()*6.28;oval(128+69*Math.cos(a),123+69*Math.sin(a),rnd()*1.32,rnd()*1.35,'#81421e7a',null)}
   two(()=>{line('M68 204q-7 5 6 11q8 6 11 -3q8 8 15 6','#fff2cc',3);line('M91 188q11 -5 24 2','#f7cd8096',1.3)});
 }
 if(id===9){
   for(let i=0;i<600;i++){const a=rnd()*6.28,r=55+rnd()*9;if(Math.sin(a)<-.52)continue;
     oval(128+r*Math.cos(a),132+r*Math.sin(a),rnd()*1.15,rnd()*1.15,i%3?'#fff3d9b9':'#96826d87',null)}
   line('M125 144l33 -4','#ffdc909d',1.7);
 }
 if(id===10){
   for(let i=0;i<75;i++){const x=88+rnd()*80;line('M'+x+' 47q-3 13 0 34',i%2?'#ffbd7f43':'#20121440',.54)}
   two(()=>{line('M81 55q-4 12 4 25','#ffdb9c',1.7);line('M83 158q3 9 11 12','#a8543a7b',1.5)});
 }
 if(id===11){
   for(let i=0;i<125;i++){
     const y=76+rnd()*116,x=128+(rnd()*2-1)*(y-52)*.53;
     const g=c.createRadialGradient(x,y,0,x,y,5);g.addColorStop(0,'#ffbd20bc');g.addColorStop(1,'#ffdf6600');
     c.fillStyle=g;c.fillRect(x-5,y-5,10,10);oval(x,y,.81,.94,'#fffae2',null);
   }
 }
}
const out=[];
for(let index=4;index<32;index++){
 const i=index%16;
 seed=7813+index*101;
 c.fillStyle='#fbf7ee';c.fillRect(0,0,256,256);
 if(index>=16)gala(c,i,rnd);
 else{
   if(i<8)human(i);else if(i===8)cookie();else if(i===9)snow();else if(i===10)soldier();else if(i===11)pine();else gala(c,i,rnd,true);
   if(i<12){brush(i);detail(i)}
   finish(i);
 }
 // Soft, irregular pigment boundaries and short directional pencil marks.
 const source=c.getImageData(0,0,512,512),a=source.data,b=new Uint8ClampedArray(a);
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
 const k=(y*512+x)*4,phi=Math.atan2(y-245,x-256),d=(rnd()+rnd()+rnd()-1.5)*3.8;
 const l=Math.max(0,Math.min(a.length-4,k+4*(Math.round(Math.cos(phi)*d*.63)+512*Math.round(Math.sin(phi)*d*.63))));
 const t=(rnd()+rnd()-1)*14+Math.sin(x*.36+y*.78)*2+Math.sin(x*.12-y*.052)*2+Math.sin(y*.02)*1.4;
 for(let j=0;j<3;j++)a[k+j]=(.39*b[k+j]+.61*b[l+j])+t*(b[k+2]>228?.22:1.13);
 }
 c.putImageData(source,0,0);
 const dst=document.createElement('canvas');dst.width=dst.height=256;
 dst.getContext('2d').drawImage(canvas,0,0,256,256);out.push(dst.toDataURL('image/jpeg',.95));
}
const board=document.createElement('canvas');board.width=board.height=800;
const proofs=[];
for(const [n,url] of [...urls,...out].entries()){const im=new Image();im.src=url;await im.decode();board.getContext('2d').drawImage(im,(n%4)*200,Math.floor((n%16)/4)*200,200,200);if(n%16===15)proofs.push(board.toDataURL('image/jpeg',.95))}
return [...out,...proofs]
},[0,1,2,3].map(i=>'data:image/jpeg;base64,'+readFileSync('Web/art/'+i+'.jpg').toString('base64')));
mkdirSync('Build/proof-1.6',{recursive:true});
art.forEach((value,i)=>writeFileSync('Build/proof-1.6/'+(i>=28?'proof-'+(i-28):i<12?i+4:'gala-'+(i-12))+'.jpg',Buffer.from(value.split(',')[1],'base64')));
}finally{await browser.close()}

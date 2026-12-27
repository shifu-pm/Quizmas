// Offline portrait studio. Work in 256 pen units; double resolution for fine fur.
function gala(c,id,rand,winter=false){
 const pick=a=>a[Math.floor(rand()*a.length)],R=(a,b)=>a+rand()*(b-a);
 const ivory=['#fffff2','#e9dcc4','#a88c70'],snow=['#fffdf4','#e3e2dc','#90898a'],charcoal=['#616269','#252633','#0b0e1a'],
  cinnamon=['#f5bd76','#c5632e','#702b16'],chestnut=['#bd8150','#71422a','#351c17'],stone=['#aba79f','#686766','#30313a'],
  pale=['#fff3dc','#cdc0a9','#776b63'],honey=['#fdd598','#d59048','#764327'],metal=['#fff2b5','#e5ad50','#835021'],
  emerald=['#70aba0','#19645b','#092934'],claret=['#d46460','#902839','#42162e'],night=['#516083','#202d4b','#0e1121'],
  plum=['#bd7797','#79395d','#391836'],ice=['#c6e4f5','#75a9c9','#365572'];
 const fur=[cinnamon,chestnut,pale,chestnut,pale,stone,charcoal,honey,cinnamon,stone,honey,snow,charcoal,pale,stone,cinnamon][id];
 const fabric=[emerald,claret,night,emerald,plum,night,plum,emerald,night,claret,night,plum,night,emerald,claret,plum][id];
 const silk=[metal,metal,claret,night,ivory,emerald,metal,night,claret,night,emerald,claret,claret,metal,night,metal][id];
 const pen='#4229229c';
 function tone(v,x,y,r){
   if(typeof v==='string')return v;
   const g=c.createRadialGradient(x-.29*r,y-.48*r,0,x,y,r);
   v.forEach((k,i)=>g.addColorStop(i/(v.length-1),k));return g;
 }
 function draw(p,v,x,y,r,outline=pen,w=.84){
   if(v){c.fillStyle=tone(v,x,y,r);c.fill(p)}
   if(outline){c.lineWidth=w;c.strokeStyle=outline;c.stroke(p)}
 }
 function oval(x,y,rx,ry,v,outline=pen,w=.8,a=0){
   const p=new Path2D();p.ellipse(x,y,rx,ry,a,0,Math.PI*2);draw(p,v,x,y,Math.max(rx,ry),outline,w);
 }
 const path=(s,v,x=128,y=128,r=68,b=pen,w=.8)=>draw(new Path2D(s),v,x,y,r,b,w);
 const line=(s,col,w)=>path(s,null,0,0,0,col,w);
 const both=fn=>{for(const s of [1,-1]){c.save();if(s<0){c.translate(256,0);c.scale(-1,1)}fn(s);c.restore()}};
 function sparkle(x,y,r){
   c.save();c.translate(x,y);c.scale(r,r);path('M0 -1 Q.06 -.1 .75 0 Q.06 .1 0 1 Q-.06 .1 -.75 0 Q-.06 -.1 0 -1',metal,0,0,1,null);c.restore();
 }
 const bird=id===2||id===12,wide=[3,8,9,10,11,13].includes(id),long=id===1||id===4;
 const W=long?52:wide?70:63,H=id===1?68:bird?63:58,Y=id===4?130:id===1?123:121;
 if(!winter){
   const g=c.createRadialGradient(105,102,12,128,128,161);g.addColorStop(0,'#fffaf0');g.addColorStop(.69,'#f0e6d2');g.addColorStop(1,'#cdbba2');
   c.fillStyle=g;c.fillRect(0,0,256,256);
   for(let n=0;n<90;n++){const a=R(0,6.28),r=R(88,119);oval(128+r*Math.cos(a),128+r*Math.sin(a),R(.35,1.4),R(.4,1.5),pick(['#b17b397e','#fffbec','#cfa45b87']),null)}
   for(let i=0;i<4;i++)sparkle(i%2?217:37,69+(i>>1)*77+rand()*12,5+rand()*6);
 }
 // Draped silk, satin lapels and narrow gold piping.
 path('M35 201 Q43 166 96 158 L159 158 Q209 165 221 201 Q129 270 35 201Z',winter?fur:fabric,119,187,99);
 if(!winter){
   path('M85 159 L128 234 L171 159Z',ivory,132,180,56);
   both(()=>{
     path('M86 161 L62 179 L82 184 L70 191 Q101 220 126 234 L91 160Z',charcoal,91,190,46);
     line('M86 162 L63 179 L83 184 L71 191 Q102 220 126 234','#f8cf7b',1);
     line('M82 168 L96 190 M68 193 L85 209','#fff4c43b',2);
     for(let i=0;i<20;i++)line('M'+R(56,70)+' '+R(191,203)+'l-4 7','#ffefb32d',.5);
   });
   for(let y of [212,222])oval(128,y,2.4,2.4,metal);
 }else{
   for(let j=0;j<4600;j++){
     const x=R(38,218),dx=(x-128)/90,y=R(179,229);
     if(y>232-dx*dx*31||y<165+dx*dx*41)continue;
     line('M'+x+' '+y+'q'+dx*4+' 4 '+(dx*6+R(-1.5,1.5))+' '+R(3,12),pick(['#fff3d954','#39241c54','#fff7df44']),R(.25,1.1));
   }
 }
 c.save();c.translate(128,129);c.rotate([-.08,.05,.085,-.05,.06,-.065,.045,-.065,.03,.08,-.04,.085,-.04,.052,-.06,.055][id]);c.translate(-128,-129);
 function fringe(x,y,w,h,colors,amount,len){
   for(let i=0;i<amount;i++){
     const a=R(0,6.28),v=R(.85,1.01),u=x+w*Math.cos(a)*v,t=y+h*Math.sin(a)*v;
     const b=a+Math.cos(a)*.39+R(-.26,.26),l=len*R(.16,1.13);
     c.beginPath();c.moveTo(u,t);c.lineTo(u+l*Math.cos(b),t+l*Math.sin(b));c.strokeStyle=pick(colors);c.lineWidth=R(.25,.98);c.globalAlpha=R(.34,.86);c.stroke();
   }c.globalAlpha=1;
 }
 if(id===10){
   for(let k=0;k<3;k++)fringe(128,125,81-k*4,82-k*3,[...chestnut,'#bd6c29','#66321a'],1100,17);
   oval(128,125,76,80,chestnut);fringe(128,125,73,78,chestnut,2100,12);
 }
 if(id===1)both(()=>{
   const d='M94 85 Q94 68 60 54 Q41 44 51 18 M64 55 Q51 34 70 15 M78 62 Q68 46 82 35 M91 74 Q105 59 98 40 M51 37 Q41 32 40 22';
   line(d,'#543525',6);line(d,'#b2824f',3.7);line(d,'#ffdc92',.9);
   path('M92 106 Q50 104 42 65 Q77 62 97 89Z',fur,72,83,30);
   path('M83 95 Q62 92 51 73 Q76 76 83 95Z','#dcaa89');
 });
 else if(id===4)both(s=>{
   oval(95,66,17,55,fur,pen,1,s>0?-.31:-.16);oval(95,62,10,40,['#ffe2c8','#e3aa97','#895855'],null,1,s>0?-.31:-.16);
 });
 else if([3,8,9,10,11].includes(id))both(()=>{
   const x=id===10?83:74,y=id===10?80:74;
   const e=id===11?charcoal:fur;
   oval(x,y,23,24,e);fringe(x,y,22,22,e,280,3.4);oval(x,y+2,15,15,id===11?charcoal:['#da966e','#734338','#3f251d']);
   line('M'+(x-12)+' '+y+'q12 -19 24 -2','#ffe5c781',2.6);
 });
 else if(!bird&&id!==13)both(()=>{
   const tuft=id===7||id===15;
   path('M65 119 Q47 78 62 33 Q95 42 111 81Z',fur,76,72,48);
   path('M69 98 Q58 71 66 46 Q85 57 97 81Z',['#e8b197','#ac6d5f','#522d28'],74,73,32);
   for(let n=0;n<95;n++){
     const x=R(65,87),y=72+R(0,20);
     line('M'+x+' '+y+'q-3 -6 '+R(-10,-3)+' '+R(-24,-7),pick(['#fff0c885','#5c392c6b','#f8bf8a80']),R(.25,1));
     if(tuft)line('M'+R(60,69)+' '+R(39,53)+'q-6 -8 '+R(-13,-4)+' '+R(-25,-11),id===7?'#15141b9f':'#9d482589',.62);
   }
 });
 const fx=id===0?'M128 60 Q75 59 52 136 Q85 141 112 176 Q128 188 145 176 Q172 141 204 136 Q182 59 128 60Z':null;
 if(fx)path(fx,fur,121,125,78);
 else{oval(128,Y,W,H,fur);fringe(128,Y,W-1,H-1,fur,1250,bird?3.8:6)}
 const ex=128-(long?23:id===2?28:id===12?23:29),ey=Y+(bird?2:id===9?0:-2);
 both(()=>{
   if(id===0||id===8||id===14||id===6){
     path(id===0?'M129 155 Q107 118 52 136 Q88 148 110 176 Q120 184 129 182Z':
        id===6?'M129 99 Q119 146 91 144 Q99 181 129 180Z':'M129 149 Q114 96 86 101 Q61 111 70 145 Q85 179 129 179Z',ivory,101,137,46,null);
   }
   if(id===14||id===6)path('M128 77 Q125 115 112 143 L129 147Z',snow,124,116,44,null);
   if(id===12)path('M129 117 C80 50 30 177 129 181Z',snow,101,143,50,null);
   if(id===2){
     oval(100,123,32,38,ivory,'#503d3585',2.6,-.29);
     for(let i=0;i<40;i++){const a=i*.155;line('M'+(100+31*Math.cos(a))+' '+(123+36*Math.sin(a))+'l'+(Math.cos(a)*5)+' '+(Math.sin(a)*6),'#4932227c',1.2)}
   }
   if([5,8,9,11].includes(id)){
     if(id===5)path('M129 65 Q113 61 82 90 L95 164 L129 174Z',ivory,113,114,52,null);
     if(id===9)path('M66 115 Q87 80 126 121 L119 171 Q77 165 66 115Z',ivory,104,127,47,null);
     if(id===11)oval(98,121,17,25,charcoal,null,1,.65);
     else path(id===5?'M72 94 Q82 77 88 75 Q95 96 118 120 L105 141 Q91 129 72 94Z':
       'M64 128 Q93 92 120 122 Q98 158 76 141Z',id===8?chestnut:charcoal,103,125,38,null);
   }
   if([0,1,3,7,8,14,15].includes(id))line('M'+(ex-9)+' '+(ey-13)+'q7 -6 17 -2','#ffdfb7bf',3.6);
   if(id===7){
     for(let j=0;j<3;j++)path('M'+(75+j*14)+' 81 l9 26 l3 -30Z',chestnut,89,89,28,null);
     for(let j=0;j<3;j++)line('M68 '+(121+j*9)+'l16 6','#632f21',3);
   }
   if(id===1||id===13)for(let k=0;k<21;k++)oval(R(86,116),R(Y-39,Y-16),R(.54,1.5),R(.8,1.8),id===1?'#fcdfaf87':'#574d4945',null);
 });
 if(!bird){
   const a=id===3||id===1?22:18;
   if(id===1||id===3)oval(128,151,24,27,id===3?honey:pale,null);
   both(()=>oval(115,Y+32,a,15,id===3?['#ffdc9e','#ba8658','#835741']:ivory,null));
 }
 // Fine pigment dragged outward along the muzzle and cheeks, in two lengths.
 const px=c.getImageData(0,0,512,512).data,m=c.getTransform();
 for(let j=0;j<19200;j++){
   const x=R(49,207),y=R(61,182),dx=x-128,dy=y-Y;
   if(Math.hypot(dx/(fx?70:W),dy/H)>.99)continue;
   if(fx&&Math.abs(dx)>71-Math.abs(y-134)*.88)continue;
   const k=(Math.floor(m.b*x+m.d*y+m.f)*512+Math.floor(m.a*x+m.c*y+m.e))*4;
   const a=Math.atan2(y-94,dx*1.3)+R(-.29,.29),l=R(1.6,bird?4.6:7.4);
   const lift=R(-45,50)-dx*.16;
   c.strokeStyle='rgb('+(px[k]+lift)+','+(px[k+1]+lift*.91)+','+(px[k+2]+lift*.76)+')';
   c.lineWidth=R(.25,.93);c.globalAlpha=R(.29,.76);
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a-.21)*l*.65,y+Math.sin(a-.21)*l*.65,x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();
 }c.globalAlpha=1;
 both(s=>{
   const r=id===2?12:id===13?8.4:long?6.1:7;
   oval(ex,ey,r*1.45,r*1.27,'#341e1d4f',null);
   line('M'+(ex-r*1.36)+' '+(ey-3)+'q'+(r*1.12)+' '+(-r*1.75)+' '+(r*2.45)+' -1','#2d201d',1.9);
   oval(ex,ey,r,r*1.12,[id===14?'#bbebff':id===6?'#a5db9d':'#ffce72',id===14?'#4a89a0':'#945129','#281b18'],'#211616',1.54);
   oval(ex,ey-1,r*.67,r*.86,'#110f16',null);oval(ex-s*r*.32,ey-r*.41,r*.25,r*.22,'#fffcec',null);
   oval(ex+s*r*.4,ey+.42*r,r*.11,r*.11,'#ffe6bcbd',null);
   line('M'+(ex-r)+' '+(ey+4)+'q'+r+' '+(r*1.56)+' '+(2*r)+' 0','#fce2b581',.93);
 });
 if(bird)path(id===2?'M121 134 Q128 126 135 134 L128 154Z':'M108 143 Q128 130 148 143 L128 160Z',id===2?charcoal:metal,127,142,17);
 else{
   const n=id===4?6:id===3?15:id===15?8:11,ny=id===1?156:Y+22;
   both(()=>{
     line('M128 '+ny+'v10q-5 9 -15 5','#41201c',1.25);
     if(![1,3,11].includes(id))for(let j=0;j<7;j++){
       const x=R(103,116),y=R(149,158);
       oval(x,y,.87,.73,'#75412b84',null);
       line('M'+x+' '+y+'q-28 '+R(-14,8)+' '+R(-56,-34)+' '+R(-8,19),j%2?'#402e2ba8':'#fff2d6df',.57);
     }
   });
   c.save();c.translate(128,ny);c.scale(n/11,n/11);
   path('M-11 -3 C-11 -9 11 -9 11 -3 Q10 4 0 7 Q-10 4 -11 -3Z',id===4||id===6?['#ffbaac','#b3675d','#703635']:['#85716a','#362827','#100e12'],0,-1,10);
   oval(-3,-4,3.4,1.4,'#fce5d28c',null);c.restore();
 }
 function jewel(x,y,r){
   oval(x,y,r,r,metal,'#5d372c');oval(x,y,r*.62,r*.62,silk,null);oval(x-r*.25,y-r*.25,r*.21,r*.21,'#fffbea',null);
 }
 if(!winter){
   if([0,3,9,12].includes(id)){
     c.save();c.translate(id===0?112:134,78);c.rotate([0,9].includes(id)?-.21:.14);
     oval(0,0,52,9,charcoal);path('M-36 0 L-42 -53 Q0 -64 42 -53 L36 0 Q0 8 -36 0Z',night,1,-33,53);
     oval(0,-53,42,6,['#798cae','#303447','#151524'],'#151324');
     path('M-38 -17 Q0 -10 38 -17 L36 -2 Q0 5 -36 -2Z',silk,0,-12,37);
     line('M-36 -3 Q0 5 36 -3 M-29 -46 L-26 -22','#f4d697',1.2);jewel(23,-10,5.5);c.restore();
   }else if([4,6,8,13,15].includes(id)){
     c.save();c.translate(128,id===4?91:82);
     path('M-38 0 L-44 -30 L-23 -15 L-17 -40 L0 -20 L17 -40 L23 -15 L44 -30 L38 0 Q0 -11 -38 0Z',metal,0,-17,48);
     line('M-38 -5 Q0 -16 38 -5','#ffeda8',2);
     for(const x of [-17,17])jewel(x,-38,4);jewel(0,-17,7);sparkle(5,-23,8);c.restore();
   }else if([5,7,14].includes(id)){
     c.save();c.translate(147,74);c.rotate(.26);
     path('M-30 0 L0 -64 L30 0 Q0 7 -30 0Z',fabric,0,-25,47);
     for(let i=0;i<4;i++){const x=25-i*5;line('M'+(-x)+' '+(-7-i*11)+'l'+2*x+' -5','#ffc369',3)}
     oval(0,-60,6,6,metal);sparkle(1,-60,9);c.restore();
   }
   if(id===2||id===10||id===1){
     both(()=>{oval(ex,ey+1,19,18,'#ffe9b910','#543723',2.6);oval(ex,ey+1,19,18,null,'#fbc872',1.35);
       line('M'+(ex-15)+' '+ey+'q2 -12 13 -13','#fff5cb',1.2);line('M'+(ex-19)+' '+ey+'l-11 -6','#c79243',1.9)});
     line('M'+(ex+19)+' '+ey+'Q128 '+(ey-7)+' '+(237-ex)+' '+ey,'#f4c674',2.4);
   }
 }
 c.restore();
 if(!winter){
   if([4,6,8,13].includes(id)){
     for(let i=0;i<=16;i++){const a=Math.PI*i/16;oval(128+44*Math.cos(a),169+35*Math.sin(a),4.3,4.5,ivory)}
     jewel(128,206,9);sparkle(124,201,7);
   }else{
     both(()=>{
       path('M128 193 Q80 161 86 188 Q83 207 91 212 Q113 208 128 199Z',silk,107,193,26);
       line('M90 184 Q107 184 122 195 M91 207 L118 197','#fff6c076',1.4);
       line('M99 191 Q111 199 122 197','#280d2961',2.3);
     });
     oval(128,196,11,11,silk);jewel(128,196,4.2);
   }
   sparkle(182,205,7);
 }
}

// Offline matte painting. The light show and its reflections are separate.
import {webkit} from 'playwright';
import {writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('Build/Art',{recursive:true});
const browser=await webkit.launch();
try{
 const page=await browser.newPage();
 await page.addScriptTag({path:'Web/fireworks.js'});
 for(const portrait of [false,true]){
  const jpg=await page.evaluate(portrait=>{
    const W=portrait?500:1600,H=portrait?1000:900,Y=portrait?823:716,F=2;
    const canvas=document.createElement('canvas'),w=canvas.width=W*F,h=canvas.height=H*F;
    const c=canvas.getContext('2d',{willReadFrequently:true});c.scale(F,F);
    let seed=902148;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const R=(a,b)=>a+random()*(b-a),pick=a=>a[Math.floor(random()*a.length)];
    const table=Float32Array.from({length:65536},random);
    const smooth=a=>a*a*(3-2*a),clamp=a=>Math.max(0,Math.min(1,a));
    const mix=(a,b,t)=>a+(b-a)*t;
    function noise(x,y){
      const u=Math.floor(x),v=Math.floor(y),i=u+317*v,a=smooth(x-u),b=smooth(y-v);
      return mix(mix(table[i&65535],table[(i+1)&65535],a),mix(table[(i+317)&65535],table[(i+318)&65535],a),b);
    }
    function fb(x,y,n){
      let f=0,s=.55;
      for(let k=0;k<n;k++){f+=s*(noise(x,y)-.5);const a=x*1.82-y*.94;y=y*1.82+x*.94;x=a;s*=.53}
      return f;
    }
    function glow(x,y,r,k,a=1){
      c.save();c.globalAlpha*=a;
      const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,k);g.addColorStop(1,k+'00');
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
    }
    function dot(x,y,r,k){c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
    function line(x,y,u,v,k,s){c.beginPath();c.strokeStyle=k;c.lineWidth=s;c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
    function poly(k,...pts){c.fillStyle=k;c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.fill()}
    // Aurora-blue sky with a diagonal band of dust and wisps of winter mist.
    const field=c.createImageData(w,h),d=field.data;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=i/F,y=j/F,u=x/W,v=y/Y,p=4*(j*w+i);
      const n=fb(x/238,y/152,6),m=fb(x/160+n*.9,y/48+n*.83,5);
      const band=Math.exp(-Math.pow((u+.69*v-1.05+n*.39)*4.8,2));
      const mist=Math.pow(clamp(v+n*.14),3.6)*(.82+m*.66),tint=Math.max(0,band*(n+.21)*(.8+m)+.08*n);
      const edge=1-.44*Math.abs(u-.5),l=.35+v*.62+n*.42;
      d[p]=3+11*l+mist*150+30*tint;
      d[p+1]=8+33*l*edge+mist*86+53*tint;
      d[p+2]=19+57*l*edge+mist*75+68*tint;
      d[p+3]=255;
    }
    c.putImageData(field,0,0);
    for(let i=0;i<W*4;i++){
      const x=random()*W,y=random()*Y*.75;
      const b=Math.exp(-Math.pow((x/W+.69*y/Y-1.05)*7,2));
      if(random()>.25+b*.63)continue;
      const r=.16+.92*random()**7;
      c.globalAlpha=R(.17,.75);dot(x,y,r,pick(['#d6ebff','#fff1d6','#adbede']));
      if(r>.72){glow(x,y,r*6,'#afd9ff',.32);if(i%4===0){line(x-3,y,x+3,y,'#fff9d8',.44);line(x,y-4,x,y+4,'#fff9d8',.44)}}
    }
    c.globalAlpha=1;
    // Draw depth slices of a ridged height field, back to front. Local slope
    // determines which facets catch the blue light and where snow sticks.
    const sky=c.getImageData(0,0,w,h),pixels=sky.data;
    const lerp=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t));
    for(let layer=0;layer<3;layer++){
      const small=portrait?.57:1,scale=small*[1,1.2,.8][layer],mid=Y-[126,72,29][layer]*small-(portrait?34:8);
      const shadow=[[51,60,95],[24,39,69],[11,26,48]][layer],snow=[[168,172,197],[141,166,196],[67,92,129]][layer];
      const ramp=Array.from({length:256},(_,i)=>lerp(shadow,snow,i/255));
      const prev=new Float32Array(w).fill(9999),row=new Float32Array(w);
      const key=18+layer*13;
      for(let b=-50;b<=252;b++){
        const z=b*.7;
        for(let i=0;i<w;i++){
          const x=i/F,u=x/W,side=Math.abs(u-.5)*2,xx=x/scale;
          const ridge=portrait?(.45+side*.6):(.23+side*.9);
          const valley=1-Math.exp(-Math.pow((u-.46)*6,2));
          const t=xx+z*.36+28*fb(xx/90,z/110,3);
          const detail=fb(t/100+key,z/150+key,7);
          const peaks=Math.abs(noise(t/180+key,z/200)-.5)*2;
          const roll=Math.abs(z+16*fb(xx/90,z/95,3));
          row[i]=mid+scale*(roll*1.32-(.4+.6*ridge)*(peaks*104+detail*168-25)-side*48-valley*16+36*(1-valley));
        }
        for(let i=1;i<w;i++){
          const y=row[i],slope=(y-row[i-1])*F,depth=(y-prev[i])/.7;
          if(b!==-50&&depth>0){
            const glint=clamp(.35+.42*slope+.09*depth),low=clamp((Y-y)/(scale*130));
            const cover=clamp((low-.52)*2+.33+fb(i/48,y/22,3)*1.5-Math.abs(slope)*.13);
            const level=clamp((.1+.79*cover)*glint*low+.16*cover+R(-.04,.04));
            const col=ramp[Math.floor(255*level)];
            for(let j=Math.floor(prev[i]*F);j<=Math.min(Y*F,Math.floor(y*F));j++){
              const off=4*(j*w+i);pixels[off]=col[0];pixels[off+1]=col[1];pixels[off+2]=col[2];
            }
          }
        }
        prev.set(row);
      }
    }
    c.putImageData(sky,0,0);
    const {line:edgeY,mask}=shoreline(portrait),unit=portrait?.69:1;
    const shore=x=>edgeY[Math.round(Math.max(0,Math.min(W,x)))];
    const town=x=>Y-unit*(36+5*Math.cos(x/W*12)+9*noise(x/74,3));
    // Cold aerial perspective at the foot of the peaks. Keep the foreground
    // tree line dark and the upper ridges clear of the lower valley haze.
    const mist=c.createLinearGradient(0,Y-264*unit,0,Y-64*unit);
    mist.addColorStop(0,'#7089bb00');mist.addColorStop(.56,'#7089bb39');mist.addColorStop(1,'#9aaad97b');
    c.fillStyle=mist;c.fillRect(0,Y-264*unit,W,264*unit);
    // Scattered firs with irregular branch fans, rimmed with snow.
    function fir(x,y,size,ink,light){
      const lean=R(-.065,.065)*size;
      line(x,y,x+lean,y-size,ink,Math.max(.45,size*.013));
      const n=Math.min(170,Math.ceil(size*1.35));
      for(let j=0;j<n;j++){
        const f=j/n,u=x+lean*(1-f),v=y-size*(1-f);
        const a=(j%2?1:-1)*size*(.01+.143*f)*R(.45,1.4),b=size*(.018+f*.057)*R(.35,1.4);
        poly(ink,u,v-size*.027,u+a,v+b,u+a*.3,v+b*.85,u,v+size*.042);
        if(size>55){
          for(let k=0;k<8;k++){
            const q=random(),X=u+a*q,Y=v+q*b;
            line(X,Y,X+a*.14,Y-size*R(.008,.036),ink,size*.005);
          }
          if(random()<.52)line(u,v-size*.018,u+a*.83,v+b-1,light,size*.0026);
        }
      }
    }
    const xLeft=portrait?.15:.125,xRight=portrait?.85:.885;
    for(let layer=0;layer<3;layer++){
      const ink=['#243954','#122940','#091829'][layer];
      for(let x=0;x<W;x+=.6){
        const a=x/W,edge=Math.abs(a-.48)*2;
        const y=town(x)-unit*(20+Math.pow(edge,1.55)*((portrait?70:96)-layer*22)+44*fb(x/157,16+layer,5)+24-layer*14);
        line(x,y,x,Y+60,ink,1.4);
        if(random()<.34)fir(x,y+4,(R(6,18)+layer*3)*unit,ink);
      }
      if(layer===1)for(let j=0;j<W*.038;j++){
        const x=R(0,W),a=x/W,edge=Math.abs(a-.48)*2;
        const y=town(x)-unit*(22+edge**2*68+24*fb(x/142,17,5)+R(-10,7));
        dot(x,y,R(.36,.9),'#ffc084');glow(x,y,4,'#ff9b42',.21);
      }
    }
    for(const x of [W*xLeft,W*xRight]){
      glow(x,town(x)-18,portrait?78:192,'#fe9341',.09);
      glow(x,town(x)-15,portrait?49:104,'#ffbb67',.135);
    }
    function house(x,y,s){
      const width=s*R(.69,1.56),pitch=s*R(.27,.72),wall=pick(['#503638','#6f5150','#302940','#272842','#876152']);
      c.fillStyle='#132437';c.fillRect(x,y-1,width,Math.max(2,town(x)+4-y));
      c.fillStyle=wall;c.fillRect(x,y-s,width,s+3);
      poly('#162643',x-3,y-s,x+width*.4,y-s-pitch,x+width+4,y-s);
      poly('#869bbe',x-3,y-s,x+width*.4,y-s-pitch,x+width*.4+3,y-s-pitch+1,x+1,y-s);
      line(x+width*.4,y-s-pitch,x+width+3,y-s,'#9fa8bf',1.3);
      c.fillStyle='#151830';c.fillRect(x+width*.72,y-s-pitch*.8,width*.09,pitch*.8);
      for(let i=2;i<width-2;i+=s*.25)for(let j=3;j<s-1;j+=s*.32){
        const X=x+i,V=y-s+j,on=random()<.60;
        c.fillStyle=on?pick(['#ffac57','#ffe49a','#ffdc8c','#ff9545']):'#201d30';c.fillRect(X,V,s*.104,s*.16);
        if(on)glow(X,V,s*.33,'#ff9832',.26);
      }
    }
    for(let layer=0;layer<3;layer++)for(let x=-9;x<W;){
      const a=x/W,near=Math.exp(-((Math.min(Math.abs(a-xLeft),Math.abs(a-xRight))/.126)**2));
      const s=R(6,12)*(portrait?.67:1)*(1+near*1.6)*(1+layer*.12);
      const y=town(x)-(2-layer)*(1+near*13)*unit+R(-1.5,1);
      if(random()<near*.8+.075)house(x,y,s);
      else if(random()<.43)fir(x,y+2,s*R(1,2),layer===2?'#09182a':'#15243a','#617ca4');
      x+=R(.63,1.36)*s;
    }
    // One landmark instead of a repeating skyline.
    c.save();c.translate(xLeft*W,town(xLeft*W));const k=portrait?.53:.9;c.scale(k,k);
    const face=c.createLinearGradient(-14,0,14,0);
    face.addColorStop(0,'#88584a');face.addColorStop(.51,'#ffe297');face.addColorStop(1,'#967055');
    c.fillStyle=face;c.fillRect(-13,-112,26,108);
    poly('#15203b',-18,-108,-9,-122,-4,-162,0,-190,5,-156,10,-120,18,-108);
    poly('#647c9d',-16,-110,-9,-122,0,-190,-4,-132,-3,-110);
    line(0,-182,0,-201,'#edbc75',1);dot(0,-193,1.9,'#ffea95');
    for(const v of [-110,-86,-56,-24]){line(-15,v,15,v,'#443036',3);line(-14,v-2,14,v-2,'#ffdfad',.9)}
    for(const u of [-7,0,7]){line(u,-103,u,-91,'#452c2d',4);line(u+1,-102,u+1,-92,'#ffb43f',1.5)}
    dot(0,-71,10,'#3d2d35');dot(0,-71,8.1,'#fff1bd');
    line(0,-71,-2,-77,'#301c28',1.2);line(0,-71,0,-75,'#301c28',1.1);
    c.fillStyle='#a66337';c.fillRect(-41,-15,80,15);
    for(let X=-34;X<=35;X+=10)line(X,-13,X,-4,'#ffda77',3.6);
    poly('#1b263c',-47,-12,-22,-47,21,-47,44,-10);
    line(-22,-47,22,-47,'#b4bfd0',3);glow(0,-70,49,'#ffb340',.27);c.restore();
    // Rounded snow drifts, a winding path and a low rock shelf. The snow
    // widens on each near promontory and narrows towards the distant cove.
    const pathY=x=>mix(town(x),shore(x),.4+.07*Math.sin(x/34));
    const rockY=x=>shore(x)-unit*(4+(shore(x)-town(x))*.14+3*noise(x/8,12));
    for(let i=0;i<w;i++){
      const x=i/F,bank=shore(x),a=town(x)-unit*(3+4*fb(x/22,4,4)),rock=rockY(x),path=pathY(x);
      line(x,a,x,bank+2,'#091726',1);
      const snow=c.createLinearGradient(0,a,0,rock);
      snow.addColorStop(0,'#243452');snow.addColorStop(.34,'#516785');snow.addColorStop(.81,'#8398b2');snow.addColorStop(1,'#546683');
      line(x,a,x,rock,snow,1);
      line(x,path-1.8*unit,x,path+1.8*unit,'#263550c9',1);
      line(x,path+1.8*unit,x,path+2.9*unit,'#bfccda9f',1);
      line(x,rock-1.6,x,rock,'#bbccdb99',1);
    }
    for(let x=0;x<W;x+=.6){
      const t=town(x)-4*unit;
      line(x,t-1,x,t+1.5,'#0a182ca6',1.6);
    }
    for(let i=0;i<W*2;i++){
      const x=R(0,W),y=R(town(x)+1,rockY(x)-1);
      line(x,y,x+R(.6,9),y+R(-.4,.4),pick(['#b4d1ff39','#0a1a3c2c']),R(.4,1.3));
    }
    for(let i=0;i<W*.25;i++){
      const x=random()*W,depth=shore(x)-town(x);
      if(depth<20||noise(x/28,34)<.46)continue;
      const y=town(x)+depth*R(.06,.31);
      fir(x,y,R(8,Math.min(53,depth*.82)),'#091a2d','#8298ad');
      line(x,y,x+depth*.11,y+.7,'#12223caf',2);
    }
    for(let i=0;i<W*.96;i++){
      const x=random()*W,y=R(rockY(x),shore(x)-1),s=R(1.7,7.3)*unit;
      poly(pick(['#263443','#162438','#0f1c2c','#37465c']),x-s,y,x-s*.4,y-s*.64,x+s*.45,y-s*.51,x+s,y+.3,x,y+s*.29);
      if(y<rockY(x)+3)line(x-s*.51,y-s*.58,x+s*.57,y-s*.43,'#9aafc8',s*.22);
    }
    const lamps=[];
    for(let x=9;x<W;x+=R(39,62)*unit){
      const v=pathY(x),s=unit*(.65+(shore(x)-town(x))/125);
      const y=v-16*s;
      line(x,v,x,y,'#0a1724',1.65*s);
      c.save();c.translate(x,v);c.scale(1,.23);glow(0,0,26*s,'#ffd191',.71);c.restore();
      glow(x,y,19*s,'#ff9941',.48);glow(x,y,6*s,'#ffcb55',.92);dot(x,y,1.86*s,'#ffefbc');
      lamps.push([x,s]);
    }
    // Reflect the bank at its own depth in every column. Keep the first
    // metres dark, then broaden highlights into broken horizontal ripples.
    const scene=c.getImageData(0,0,w,h),p=scene.data;
    const original=p.slice();
    for(let i=0;i<w;i++)for(let j=Math.ceil(shore(i/F)*F);j<h;j++){
      const bank=shore(i/F),depth=(j/F-bank),f=depth/(H-bank),o=(j*w+i)*4;
      const a=noise(i/49,j/3.4),b=noise(i/15,j/1.9);
      const x=Math.max(0,Math.min(w-1,Math.round(i+(a-.5)*(4+f*75)+(b-.5)*(2+22*f))));
      const y=Math.round((shore(x/F)-2)*F-depth*F*(.54+1.26*b*b+.62*a));
      const src=4*(y*w+x);
      const dark=(.44-f*.3)*clamp(depth/12),light=(.33+.34*a+.32*b)*(.55+.45*clamp(depth/6));
      for(let v=0;v<3;v++)p[o+v]=original[src+v]*dark+[5,19,34][v]*light;
    }
    c.putImageData(scene,0,0);
    c.save();c.clip(mask);
    for(const [x,s] of lamps){
      const l=R(60,160)*s;
      for(let j=0;j<125;j++){
        const f=random(),X=x+R(-1,1)*(1.6+f*8)*s,y=shore(x)+4+l*f;
        c.globalAlpha=clamp((1-f*.86)*R(.18,.85)*s*clamp(f*7));
        line(X,y,X+R(.5,7),y,pick(['#ffaf52','#ffe3a8','#f59338']),R(.3,1.32));
      }
    }
    c.restore();
    // Dark framing at the edges, never behind the controls.
    for(const side of [-1,1])for(let i=0;i<12;i++){
      const f=random(),x=(side<0?0:W)-side*f*(portrait?53:155);
      const s=(portrait?122:280)*(1-f)*R(.53,1.7);
      fir(x,H+32,s+51,'#040e1e','#50678344');
    }
    const vignette=c.createRadialGradient(W*.5,Y,0,W*.5,Y,W*.39);
    vignette.addColorStop(0,'#08163194');vignette.addColorStop(.62,'#08163148');vignette.addColorStop(1,'#08163100');
    c.fillStyle=vignette;c.fillRect(0,0,W,H);
    const image=c.getImageData(0,0,w,h),data=image.data;
    for(let i=0;i<data.length;i+=4){const grain=(random()+random()+random()-1.5)*5.5;for(let j=0;j<3;j++)data[i+j]+=grain}
    c.putImageData(image,0,0);
    return canvas.toDataURL('image/jpeg',.9).split(',')[1];
  },portrait);
  writeFileSync('Build/Art/'+(portrait?'silvester-hoch':'silvester')+'.jpg',Buffer.from(jpg,'base64'));
 }
}finally{await browser.close()}

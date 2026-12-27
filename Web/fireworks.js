'use strict';
// Shared by the offline painting and the live light pass. Coordinates refer
// to the two original plate sizes, not to individual device pixels.
function shoreline(portrait){
  const w=portrait?500:1600,h=portrait?1000:900,Y=portrait?823:716;
  const line=new Float32Array(w+1),mask=new Path2D();
  mask.moveTo(0,h);
  for(let x=0;x<=w;x++){
    const u=x/w,head=(a,s)=>Math.exp(-(((u-a)/s)**2));
    line[x]=Y+(portrait?.76:1)*(-8+38*head(.117,.125)+51*head(.93,.115)+17*head(.285,.06)
      +12*head(.727,.048)-9*head(.50,.18)+3*Math.sin(u*31)+1.8*Math.sin(u*68)+.65*Math.sin(u*145));
    mask.lineTo(x,line[x]);
  }
  mask.lineTo(w,h);mask.closePath();
  return {line,mask};
}
// One deterministic score for every display. Sample it by time rather than
// integrating frames: rejoining, changing size or dropping frames never restarts it.
const lakeShow=(()=>{
  const shores=new Map();
  const inks=[
    ['#ffae52','#ffe599','#fffbe4'],['#ff7256','#ffc29b','#fff4db'],
    ['#8fbfff','#d7edff','#ffffef'],['#ffab6a','#ffd880','#fff8dc']
  ];
  const clamp=v=>Math.min(1,Math.max(0,v));
  const cache=new Map();
  function halo(c,x,y,r,color,alpha){
    if(alpha<.002||r<=0)return;
    if(!cache.has(color)){
      const img=document.createElement('canvas');img.width=img.height=128;
      const g=img.getContext('2d'),k=g.createRadialGradient(64,64,0,64,64,64);
      k.addColorStop(0,color);k.addColorStop(.22,color+'99');k.addColorStop(.57,color+'31');k.addColorStop(1,color+'00');
      g.fillStyle=k;g.fillRect(0,0,128,128);cache.set(color,img);
    }
    c.globalAlpha=clamp(alpha);c.drawImage(cache.get(color),x-r,y-r,2*r,2*r);
  }
  // Seconds, horizontal anchor, altitude, radius, pigment, shape.
  const score=[
    [0,.153,215,184,0,0],[.52,.839,164,115,1,1],[1.68,.899,288,75,0,2],
    [3.6,.779,216,171,3,0],[4.55,.092,284,84,2,1],[5.08,.204,181,117,0,1],
    [7.47,.885,232,164,0,2],[8.57,.143,156,93,1,1],[9.1,.217,277,63,3,1],
    [10.9,.169,212,196,3,0],[12.17,.824,216,144,2,1],[12.54,.904,159,77,0,1],
    [14.9,.86,182,143,0,0],[15.68,.096,257,98,0,2],[16.28,.199,176,146,1,1],
    [18.57,.816,246,154,1,1],[19.12,.907,151,99,3,0],[20.2,.157,240,154,0,2],
    [22.03,.865,208,149,2,1],[22.53,.755,165,70,0,1]
  ];
  let seed=3101;
  function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
  const events=score.map(([at,u,y,r,palette,type],id)=>{
    const n=Math.round(40+r*.48),rays=[];
    for(let i=0;i<n;i++){
      const angle=i*2.399963+rand()*.13,reach=Math.sqrt(1-((i+.5)/n)**2)*(.78+.28*rand());
      const speed=type===2?(i%3?.86:.55)*(.93+.15*rand()):reach;
      rays.push({dx:speed*Math.cos(angle),dy:speed*Math.sin(angle),life:(type===0?3.45:2.48)*(.62+.48*rand()),
        weight:.44+.93*rand(),flicker:rand()*7,drag:1.28+rand()*.72,fall:.78+.44*rand(),ink:inks[palette][i%4===1?2:1]});
    }
    return {at,u,y,r,colors:inks[palette],type,rays,id};
  });
  const gleams=Array.from({length:240},()=>[rand(),rand()**1.75,rand()*6.28,rand()]);
  function water(c,x,shore,height,r,age,color,strength){
    if(strength<.01)return;
    const bank=shore.line[Math.round(x)];
    c.save();c.clip(shore.mask);
    c.save();c.translate(x,bank);c.scale(1,(height-bank)/r);
    halo(c,0,0,r,color,.29*strength);c.restore();
    c.fillStyle=color;
    for(const [u,v,q,s] of gleams){
      const shimmer=Math.sin(4.3*age+q+v*17);
      const a=(.58+.42*shimmer)**3*(1-v*.84)*strength;
      if(a<.03)continue;
      c.globalAlpha=clamp(a*.98);
      const X=x+(u-.5)*r*(.47+v*.24)+shimmer*4;
      const y=shore.line[Math.round(X)];
      if(y!=null)c.fillRect(X,y+2+(height-y)*v,1+s*(2+v*10),.55+v*.72);
    }
    c.restore();
  }
  function launch(c,x,y,bank,r,t,colors,side){
    const f=clamp(1+t/1.27),trail=bank-y-22;
    function point(q){
      return [x+side*r*.24*(1-q)*(1-q),y+trail*(1-q)**1.55];
    }
    const [X,V]=point(f);
    c.fillStyle=colors[1];
    for(let i=0;i<46;i++){
      const a=i/46,[u,v]=point(Math.max(0,f-a*.27));
      c.globalAlpha=(1-a)**2*(.62+.33*Math.sin(i*19+t*23));
      c.fillRect(u+Math.sin(i*37)*a*3,v,1.32,2.4);
    }
    halo(c,X,V,9,colors[0],.66);halo(c,X,V,3.5,colors[2],.98);
  }
  function flower(c,e,x,y,r,t,phone){
    const {type,colors,rays}=e;
    const willow=type===0,size=phone?.79:1;
    const flash=Math.exp(-t*5),body=clamp(t*4)*Math.exp(-t*.92);
    halo(c,x,y,r*(.7+Math.min(1,t)),colors[0],flash*.34+body*.43);
    halo(c,x,y,r*.26,colors[1],flash*.74);
    halo(c,x,y,r*.11,colors[2],flash);
    const gravity=willow?.083:.061;
    c.lineCap='round';
    for(let j=0;j<rays.length;j++){
      const p=rays[j],f=t/p.life;if(f>=1)continue;
      const fade=clamp((1-f)*2.25),burn=.53+.47*Math.sin(p.flicker+t*(8+p.flicker));
      const power=fade*(.56+.44*burn)*(.76+.52*p.weight);
      const length=Math.min(t,(willow?.65:.36)+p.weight*.22);
      const breadth=r*(1-Math.exp(-t*p.drag)),wind=t*t*(e.id%2===0?2.7:1.65);
      const tipX=x+p.dx*breadth+wind,tipY=y+p.dy*breadth+p.fall*r*gravity*t*t;
      c.strokeStyle=colors[0];c.lineWidth=size*(.42+.62*p.weight);
      c.globalAlpha=clamp(power*(willow?.59:.47));
      c.beginPath();c.moveTo(tipX,tipY);
      for(let k=1;k<=7;k++){
        const T=t-length*k/7,l=r*(1-Math.exp(-T*p.drag));
        c.lineTo(x+p.dx*l+wind*(T/t)**2,y+p.dy*l+p.fall*r*gravity*T*T);
      }
      c.stroke();
      // Irregular burning fragments detach and fall behind the brighter heads.
      c.fillStyle=p.ink;
      const dots=willow?11:6;
      for(let k=0;k<dots;k++){
        const q=(k+.1+.32*Math.sin(p.flicker*43+k*9))/dots,T=Math.max(0,t-length*q);
        const l=r*(1-Math.exp(-T*p.drag)),s=size*p.weight*(1.36-.78*q);
        const glint=.5+.5*Math.cos(q*34+p.flicker*5+t*15);
        c.globalAlpha=clamp(fade*(1-q)*(.2+glint)*.96);
        c.fillRect(x+p.dx*l+wind*(T/t)**2+q*Math.sin(j*7+k*4)*2,y+p.dy*l+p.fall*r*gravity*T*T+q*q*5,s,s);
      }
      halo(c,tipX,tipY,(3.3+4*burn)*size,colors[0],power*.77);
      c.globalAlpha=clamp(power*1.32);c.fillStyle=colors[2];
      const z=(.64+burn)*p.weight*size;c.fillRect(tipX-z*.5,tipY-z*.5,z,z);
    }
  }
  return function draw(c,portrait,seconds,still=false,calm=false){
    const W=portrait?500:1600,H=portrait?1000:900,bank=portrait?823:716;
    if(!shores.has(portrait))shores.set(portrait,shoreline(portrait));
    const shore=shores.get(portrait);
    const stamp=still?1.42:((seconds%24)+24)%24;
    c.save();c.scale(c.canvas.width/W,c.canvas.height/H);c.globalCompositeOperation='lighter';
    for(const u of [portrait?.15:.125,portrait?.85:.885,.34,.71]){
      const pulse=.46+.19*Math.sin(stamp*1.57+u*27);
      halo(c,W*u,bank-46,portrait?27:55,'#ffac59',.26*pulse);
      water(c,W*u,shore,H,portrait?46:94,stamp,'#ffbc67',pulse*(calm?.3:.52));
    }
    if(!calm)for(const e of events){
      const t=(stamp-e.at+25.27)%24-1.27;
      if(t>3.95)continue;
      const x=W*e.u,y=portrait?e.y*.57+23:e.y,r=e.r*(portrait?.56:1);
      if(t<0){
        if(!still)launch(c,x,y,portrait?H*.32:Math.min(bank-218,y+225),r,t,e.colors,e.u<.5?1:-1);
        continue;
      }
      water(c,x,shore,H,r*1.32,t,e.colors[0],clamp((t-.055)*5)*Math.exp(-.76*t));
      flower(c,e,x,y,r,Math.max(.002,t),portrait);
    }
    c.restore();
  };
})();

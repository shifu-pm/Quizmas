import assert from 'node:assert/strict';
// In-memory, synthetic material only. No real content, addresses or team data.
export async function layoutChecks(host,display){
  let checks=0;
  for(const [p,width,height] of [[host,940,555],[host,1280,720],[display,1280,720],[display,1920,1080]]){
    await p.setViewportSize({width,height});
    const issues=await p.evaluate(async()=>{
      const saved=state,failures=[];
      await document.fonts.ready;
      const shapes=[[0,0],[400,840],[640,640],[1240,560]];
      const teams=Array.from({length:4},(_,id)=>({id,name:'W'.repeat(20),avatar:id+8,online:true,ready:false}));
      const bounds=()=>[...document.querySelectorAll('.option,.ask h1,.questionimg,.playerName')].flatMap(el=>{
        const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height];
      });
      try{
        for(const [j,[w,h]] of shapes.entries()){
          const q={format:w?'bild':'auswahl',thema:'Test',frage:'Dies ist eine neutrale Zeile für die Layoutprüfung. '.repeat(3),
            optionen:['A','B','C','D'].map(v=>v+' '+('Beispieltext '.repeat(3)))};
          if(w)q.bild='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><rect width="100%" height="100%" fill="#eee"/></svg>');
          state={phase:'question',turn:'fixture',q,teams,total:25,index:0,duration:45000,end:Date.now()+9000};
          render();
          const pic=document.querySelector('.questionimg');
          if(pic){await pic.decode();fitBoard();if(Math.abs(pic.width/pic.height-w/h)>.04)failures.push([j,'shape'])}
          if(!document.querySelector('#timer.last'))failures.push([j,'clock']);
          if(document.documentElement.scrollHeight>innerHeight+1||document.documentElement.scrollWidth>innerWidth+1)failures.push([j,'overflow']);
          const before=bounds();
          state={...state,phase:'reveal',revealedAt:Date.now()-4000,q:{...q,loesung:q.optionen[0]},
            teams:teams.map(t=>({...t,ready:true,tip:q.optionen[0],award:100}))};
          render();
          const after=bounds();
          if(before.some((v,k)=>Math.abs(v-after[k])>.1))failures.push([j,'shift']);
        }
      }finally{state=saved;render()}
      return failures;
    });
    if(issues.length)console.log('Layout',width,height,issues);
    assert.deepEqual(issues,[]);checks+=4;
  }
  console.log(checks,'Text- und Bildlayouts OK');
}
export async function smallChecks(p){
  const sizes=[[320,568],[375,667],[390,844],[667,375],[844,390],[1180,820]];
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    const issues=await p.evaluate(async()=>{
      const saved=state,prior=mine,errors=[];
      const player={id:0,avatar:4,name:'W'.repeat(20),online:true,mine:true,ready:false};
      await document.fonts.ready;
      try{
        for(const [n,format] of ['auswahl','reihenfolge','schaetzung'].entries()){
          const q={format,optionen:['A','B','C','D'],einheit:'Einheiten'};
          state={phase:'question',turn:'test',q,teams:[player],total:100,index:90,duration:60000,end:Date.now()+59000};
          mine=player;choice=null;estimate='';render();
          if(n===2){
            const f=document.querySelector('#estimate');
            f.value='-12345678901234,5';f.dispatchEvent(new Event('input',{bubbles:true}));
            if(!valid())errors.push([n,'input']);
          }else{
            if(n===1)for(const item of [0,1,2,3])document.querySelectorAll('.option')[item].click();
            if(document.querySelector('.answertext,.ask'))errors.push([n,'remote']);
          }
          if(document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1)
            errors.push([n,'overflow',document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]);
          if(n===2){
            document.body.classList.add('typing');document.body.style.setProperty('--available','260px');
            document.body.style.setProperty('--top','0px');
            if(document.querySelector('[data-a=answer]').getBoundingClientRect().bottom>261)errors.push([n,'keyboard']);
            document.body.classList.remove('typing');
          }
        }
        state={phase:'reveal',turn:'result',teams:[player],total:100,index:90,enabled:true,revealedAt:Date.now()-4800,q:{format:'auswahl'}};
        mine={...player,ready:true,award:150,streak:10,extra:50};render();
        if(!document.querySelector('.award.settled')||document.querySelector('.earned')||
           document.documentElement.scrollHeight>innerHeight+1)errors.push([3,'receipt']);
      }finally{state=saved;mine=prior;choice=null;estimate='';render()}
      return errors;
    });
    if(issues.length)console.log('Remote',width,height,issues);
    assert.deepEqual(issues,[]);
  }
  await p.setViewportSize({width:375,height:812});
  console.log('6 Gerätelayouts, vier Zustände OK');
}

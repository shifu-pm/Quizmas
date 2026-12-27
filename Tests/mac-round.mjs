import {webkit} from 'playwright';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {readlinkSync,mkdtempSync,readFileSync} from 'node:fs';
import {layoutChecks,smallChecks} from './layout.mjs';
const qs=JSON.parse(readFileSync('Quizzes/Demo/Fragenkatalog.json','utf8'));
const half=Math.floor(qs.length/2)-1, finale=qs.findIndex(q=>q.format==='schaetzung')-1, last=qs.length-1;
const base='http://127.0.0.1:2489';
const dir=mkdtempSync(process.cwd()+'/Build/qa-');
const app=readlinkSync('Build/Testing')+'/Contents';
assert.equal(execFileSync('plutil',['-extract','CFBundleIdentifier','raw',app+'/Info.plist'],{encoding:'utf8'}).trim(),'local.quizmas.isolatedtest');
const srv=spawn(app+'/MacOS/Quizmas',[],{env:{...process.env,QUIZMAS_TEST:dir,QUIZMAS_BROWSER:'1'}});
process.on('exit',()=>{if(srv.exitCode===null&&!srv.killed)srv.kill()});
const [boot]=await once(srv.stdout,'data');
if(!String(boot).startsWith('READY ')){srv.kill();throw Error('native startup failed')}
const ticket=String(boot).trim().split(' ')[1];
const samples=[];
function record(){
  const values=execFileSync('/bin/ps',['-p',String(srv.pid),'-o','rss=,%cpu='],{encoding:'utf8'}).trim().split(/\s+/).map(v=>Number(v.replace(',','.')));
  if(values.length===2&&values.every(Number.isFinite))samples.push(values);
}
const browser=await webkit.launch(),errors=[],overflow=[];
async function page(url,width,height){
  const p=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
  if(url!==base&&url!==base+'/')await p.addInitScript(t=>{window.quizmasTicket=t;window.macUI=true},ticket);
  p.setDefaultTimeout(8000);p.on('pageerror',()=>errors.push('script'));p.on('console',m=>{if(m.type()==='error')errors.push('console')});
  await p.goto(url);return p;
}
const wait=(p,phase,i)=>p.waitForFunction(({phase,i})=>window.render_game_to_text&&document.body.dataset.phase===phase&&(i==null||state.index===i),{phase,i},{polling:30});
const click=(p,action)=>p.locator('[data-a="'+action+'"]').first().click();
const next=p=>p.evaluate(()=>document.querySelector('[data-a=next]').click());
const shot=async()=>{};
async function measure(p,l){
  const dim=await p.evaluate(async()=>{await document.fonts.ready;const img=document.querySelector('.questionimg');if(img)await img.decode();return [document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]});
  if(dim.some(v=>v>1))overflow.push([l,...dim]);
}
async function rects(page){
  return page.evaluate(async()=>{
    await document.fonts.ready;
    const image=document.querySelector('.questionimg');
    if(image)await image.decode();
    await Promise.all(document.querySelector('.board').getAnimations().filter(a=>a.animationName==='arrive').map(a=>a.finished));
    const players=document.querySelector('.choices .sort')?[]:[...document.querySelectorAll('.choices .playerName,.choices .player .avatar')].map(el=>{
      const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height];
    });
    return [...players,...[...document.querySelectorAll('.choices .option')].map(el=>{
      const r=el.getBoundingClientRect(),txt=el.querySelector('.answertext'),t=txt.getBoundingClientRect();
      return [r.x,r.y,r.width,r.height,parseFloat(getComputedStyle(el).fontSize),t.x,t.width,...(el.closest('.sort')?[]:[t.y,t.height])];
    })];
  });
}
const delta=(x,y)=>Math.max(0,...x.flat(2).map((v,i)=>Math.abs(v-y.flat(2)[i])));
const shifts=[];
async function checkMotion(p,tall){
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.waitForFunction(()=>paintFrame&&!reduced.matches);
  const review=await p.evaluate(async tall=>{
    const shot=()=>{
      const sample=document.createElement('canvas');sample.width=180;sample.height=120;
      const c=sample.getContext('2d');c.drawImage(lights,0,0,180,120);
      return c.getImageData(0,0,180,120).data;
    };
    const a=shot(),time=lastLights;
    for(let i=0;i<90&&lastLights-time<450;i++)await new Promise(requestAnimationFrame);
    const b=shot(),edge=180*4*101;
    return [(lights.height>lights.width)===tall,b.some((v,i)=>i<edge&&a[i]!==v),b.some((v,i)=>i>edge&&a[i]!==v)];
  },tall);
  assert.deepEqual(review,[true,true,true]);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(()=>reduced.matches&&!paintFrame);
  assert.ok(await p.evaluate(()=>{
    const stamp=lights.toDataURL();
    illuminate(performance.now()+1300);
    if(stamp!==lights.toDataURL())return false;
    const save=state.effects.landscape;
    state.effects.landscape=false;applyAtmosphere();
    const still=!paintFrame&&stamp===lights.toDataURL();
    state.effects.landscape=save;applyAtmosphere();return still;
  }));
}
async function scenery(id,pages){
  srv.stdin.write(id+'\n');
  await Promise.all(pages.map(async p=>{
    await p.waitForFunction(id=>state?.scenery===id&&document.documentElement.dataset.scenery===id,id);
    assert.ok(await p.evaluate(async id=>{
      const img=new Image();
      img.src=getComputedStyle(document.querySelector('.scene')).backgroundImage.split('"')[1];
      await img.decode();
      const prefix=id==='midnight'?'/art/gala-':'/art/';
      for(const avatar of document.querySelectorAll('img.avatar')){
        if(avatar.getAttribute('src')!==prefix+avatar.dataset.avatar+'.jpg')return false;
        await avatar.decode();
      }
      const portrait=matchMedia('(max-aspect-ratio:4/5)').matches;
      return id==='midnight'?(!design.snow&&img.src.endsWith(portrait?'silvester-hoch.jpg':'silvester.jpg')):
        (design.snow&&img.src.endsWith('nacht.jpg'));
    },id));
  }));
}
async function pick(p,q,n,i){
  if(i===0&&q.format==='auswahl'){
    await p.locator('.option').nth(n).tap();await p.tap('[data-a=answer]');return;
  }
  await p.evaluate(({q,n})=>{
    const press=i=>document.querySelector('[data-index="'+i+'"]').click();
    if(q.format==='schaetzung'){
      const el=document.querySelector('#estimate');el.value=String(q.loesung+n*10).replace('.',',');el.dispatchEvent(new Event('input',{bubbles:true}));
    }else if(q.format==='reihenfolge'){
      for(const val of q.loesung)press(q.optionen.indexOf(val));
    }else press(q.optionen.indexOf(q.loesung));
    document.querySelector('[data-a=answer]').click();
  },{q,n});
}
try{
  const [h,b]=await Promise.all([page(base+'/host',1280,720),page(base+'/leinwand',1920,1080)]);
  await wait(h,'start');
  await wait(b,'start');
  assert.ok(await h.evaluate(()=>state.scenery==='christmas'));
  await scenery('midnight',[h,b]);
  assert.equal(await h.locator('.greeting .title').textContent(),'Silvester');
  await checkMotion(h,false);
  await layoutChecks(h,b);
  await h.evaluate(()=>{
    window.sent=[];
    Object.defineProperty(window,'webkit',{value:{messageHandlers:{quizmas:{postMessage:m=>sent.push(m)}}},configurable:true});
    state.library.items.push({name:'Familienquiz',id:'synthetic',total:25,estimates:4,status:'paused',progress:48,detail:'Frage 13 von 25 · noch ca. 16 Min.'},
      {name:'Quizabend',id:'extra',total:10,estimates:2,status:'done',detail:'10 Fragen · zuletzt 24.12.26'});
    libraryHome();
  });
  const snapshot=name=>h.screenshot({path:'Build/'+name+'.png'});
  for(const scene of ['christmas','midnight']){
    await scenery(scene,[h,b]);
    for (const [width,height] of [[940,555],[1280,680],[1360,850],[1920,1080]]) {
      await h.setViewportSize({width,height});await measure(h,'home'+height);
      await h.mouse.move(5,5);
      const measurements=await h.evaluate(async()=>{
        await document.fonts.ready;
        const title=document.querySelector('.greeting'),anchor=document.querySelector('#quizSelect');
        const {items,selected}=state.library;
        const variants=[selected,'synthetic','extra','synthetic',selected];
        const samples=[];
        for(const id of variants){
          state.library.selected=id;
          libraryHome();
          await new Promise(r=>requestAnimationFrame(r));
          const rects=['.greeting','.script','.title','#quizSelect','.more','.startaction .primary'].flatMap(s=>{
            const {x,y,width,height}=document.querySelector(s).getBoundingClientRect();
            return [x,y,width,height];
          });
          samples.push({rects,stable:title===document.querySelector('.greeting')&&anchor===document.querySelector('#quizSelect'),
            fits:document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1,
            actions:[...document.querySelectorAll('.startaction [data-a]')].map(x=>x.dataset.a)});
        }
        return samples;
      });
      assert.ok(measurements.every(v=>v.stable&&v.fits&&delta(v.rects,measurements[0].rects)===0));
      assert.ok(measurements[1].actions.includes('restartQuiz')&&measurements[2].actions.includes('resume'));
      if(width===1360&&process.env.QUIZMAS_PREVIEW){await h.evaluate(()=>document.activeElement.blur());await snapshot(scene)}
      assert.equal(await h.locator('#head button').count(),0);
      for(const [a,command] of [['addMenu','menu'],['toggleQuizzes','picker']]){
        await click(h,a);
        const m=await h.evaluate(()=>sent.at(-1));
        assert.equal(m.action,command);
        assert.ok(m.x>0&&m.y>0&&m.x+m.w<width&&m.y+m.h<height);
        assert.ok(await h.evaluate(()=>libChoice()===state.library.items[0]));
      }
      await h.evaluate(()=>pickerClosed());
      await h.keyboard.press('ArrowDown');
      assert.equal(await h.evaluate(()=>sent.at(-1).action),'picker');
      await h.evaluate(()=>pickerClosed());
    }
  }
  await h.evaluate(()=>{state.library.items.length=1;libraryHome();feedback('Test',true)});
  await click(h,'undo');assert.equal(await h.evaluate(()=>sent.at(-1)),'undo');
  console.log('2 Szenen, 4 Fenstergrößen, 3 Status, Positionsabweichung 0 px; Menüanker, Tastatur und Rückgängig OK');
  await h.setViewportSize({width:1280,height:720});
  const toggleBonus=()=>h.locator('.switch').click();
  await toggleBonus();await h.waitForFunction(()=>!state.enabled);
  await toggleBonus();await h.waitForFunction(()=>state.enabled);
  await click(h,'lobby');await wait(h,'lobby');
  const addr=base;
  assert.equal(await h.locator('.slot.empty').count(),4);
  assert.equal(await h.locator('#join').count(),0);
  await h.evaluate(()=>{state.lan=true;lobby()});
  await h.locator('.qr').evaluate(img=>img.decode());
  await click(h,'toggleJoin');assert.equal(await h.locator('#join').count(),1);
  await h.setViewportSize({width:940,height:555});await measure(h,'Mac optional');
  await click(h,'portraits');await h.locator('[data-portrait="6"]').click();
  await h.fill('#teamname','Test');await h.click('.smallgo');
  await h.waitForFunction(()=>mine?.avatar===6);
  await click(h,'portraits');await h.locator('[data-portrait="9"]').click();await click(h,'saveProfile');
  await h.waitForFunction(()=>mine?.avatar===9&&!dialog.open);
  await click(h,'kick');await h.waitForFunction(()=>!mine);
  await h.setViewportSize({width:1280,height:720});
  await h.evaluate(()=>hostControl('reset'));
  await wait(h,'start');await click(h,'lobby');await wait(h,'lobby');
  // A separate browser context, paired via test-process stdin only. Never print codes.
  const remote=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
  remote.on('pageerror',()=>errors.push('remote'));
  remote.setDefaultTimeout(13000);
  const allowed=new Set('ping comparison paired phase turn paused unlock nextTap primary label number total count ready connected now scenery end duration left retry ended'.split(' '));
  remote.on('websocket',ws=>ws.on('framereceived',({payload})=>{
    if(Object.keys(JSON.parse(String(payload))).some(k=>!allowed.has(k)))errors.push('remote fields');
  }));
  const invite=once(srv.stdout,'data');srv.stdin.write('pair\n');
  const code=String((await invite)[0]).trim().split(' ')[1];
  await remote.goto(base+'/remote#'+code);
  await remote.waitForFunction(()=>/^\d{4}$/.test(document.querySelector('#value').textContent)&&!location.hash);
  assert.ok(await remote.locator('#primary').isHidden());
  srv.stdin.write('approve\n');
  const remotePhase=phase=>remote.waitForFunction(p=>state?.phase===p,phase);
  await remotePhase('lobby');
  assert.ok(await remote.locator('#primary').isDisabled());
  const tapRemote=async id=>{await remote.locator('#'+id+':enabled').tap()};
  console.log('Kopplung und leere Lobby OK');
  await measure(h,'lobby');await shot(h,'lobby');
  const phones=await Promise.all([375,390,360,375].map(w=>page(addr+'/',w,812)));
  const names=['Waldwichtel','Zimtstern','Schneehasen','Die Weihnachtsengel'];
  const positions=()=>h.evaluate(()=>[...document.querySelectorAll('.slot,.lobbybottom,.invite')].flatMap(n=>{
    const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height]
  }));
  const initial=await positions();
  const small=phones[0];
  await wait(small,'lobby');await smallChecks(small);
  await small.setViewportSize({width:320,height:568});
  await small.locator('.pickPortrait img').evaluate(img=>img.decode());
  await measure(small,'small');
  await small.emulateMedia({reducedMotion:'no-preference'});
  await small.waitForFunction(()=>!document.body.classList.contains('still'));
  await small.evaluate(()=>{
    state.effects.reduce=true;applyAtmosphere();
    if(!document.body.classList.contains('still'))throw Error('motion');
    state.effects.reduce=false;applyAtmosphere();
  });
  await small.emulateMedia({reducedMotion:'reduce'});
  await small.waitForFunction(()=>document.body.classList.contains('still'));
  await small.setViewportSize({width:375,height:812});
  await checkMotion(small,true);
  console.log('2 Formate: Feuerwerk, Wasser, Standbild OK');
  await phones[2].fill('#teamname',names[2]);
  await scenery('christmas',[h,b,...phones]);
  await scenery('midnight',[h,b,...phones]);
  assert.equal(await phones[2].inputValue('#teamname'),names[2]);
  await click(phones[1],'portraits');
  for(const [j,p] of phones.entries()){
    await measure(p,'join'+j);
    if(j!==1)await click(p,'portraits');
    if(j===1)await p.waitForSelector('[data-portrait="12"]:disabled');
    if(j===2)assert.ok(await p.evaluate(()=>document.querySelector('#teamname').value===nameDraft&&nameDraft.length>0));
    assert.equal(await p.locator('.portraitChoice').count(),16);
    assert.equal(await p.locator('.portraitChoice:disabled').count(),j);
    assert.ok(await p.evaluate(async()=>{
      await Promise.all([...document.querySelectorAll('.portraitChoice img')].map(i=>i.decode()));
      return dialog.scrollWidth<=dialog.clientWidth+1&&dialog.scrollHeight<=dialog.clientHeight+1;
    }));
    await p.tap('[data-portrait="'+(12+j)+'"]');
    await p.fill('#teamname',names[j]);await p.tap('.smallgo');await p.locator('.joined').waitFor();
    await h.waitForFunction(k=>state.teams.length===k,j+1);
    if(j===0)await h.evaluate(()=>window.firstSeat=document.querySelector('.slot'));
    else assert.ok(await h.evaluate(()=>firstSeat===document.querySelector('.slot')));
    assert.equal(delta(initial,await positions()),0);
    assert.ok(await p.evaluate(j=>mine.avatar===j+12&&Object.keys(state.effects).sort().join()==='landscape,reduce,snow',j));
  }
  await click(phones[3],'portraits');await phones[3].tap('[data-portrait="5"]');
  await phones[3].fill('#profileName','Test 4');
  for(const scene of ['christmas','midnight']){
    await scenery(scene,[h,b,...phones]);
    assert.ok(await phones[3].evaluate(()=>{
      const input=document.querySelector('#profileName'),choices=[...dialog.querySelectorAll('.portraitChoice')];
      return dialog.open&&input===document.activeElement&&input.value==='Test 4'&&editingPortrait===5&&
        choices.length===16&&choices.every((b,n)=>b.getAttribute('aria-label')===design.names[n]&&
          b.querySelector('img').title===design.names[n]&&b.getAttribute('aria-pressed')===String(n===5))&&
        dialog.querySelector('.portraitHint').textContent===design.names[5];
    }));
  }
  console.log('32 Figuren, Profilentwurf, Fokus und Auswahl OK');
  await click(phones[0],'portraits');await phones[0].tap('[data-portrait="6"]');
  await click(phones[0],'saveProfile');
  await phones[3].waitForSelector('[data-portrait="6"]:disabled');
  assert.ok(await phones[3].evaluate(()=>document.querySelector('#profileName').value==='Test 4'));
  await phones[0].waitForFunction(()=>!dialog.open);
  await click(phones[0],'portraits');await phones[0].tap('[data-portrait="12"]');
  await click(phones[0],'saveProfile');await phones[0].waitForFunction(()=>!dialog.open);
  await phones[3].tap('[data-portrait="5"]');await click(phones[3],'saveProfile');
  await phones[3].waitForFunction(()=>!dialog.open&&mine.avatar===5&&mine.name==='Test 4');
  await click(phones[0],'portraits');assert.ok(await phones[0].locator('[data-portrait="5"]').isDisabled());
  assert.ok(await phones[0].locator('[data-portrait="15"]').isEnabled());await click(phones[0],'cancel');
  const all=[h,b,...phones];
  const check=(phase,i)=>Promise.all(all.map(p=>wait(p,phase,i)));
  assert.equal(await h.locator('#join').count(),0);
  assert.equal(await h.evaluate(()=>new Set([...document.querySelectorAll('.slot img')].map(x=>x.src)).size),4);
  await shot(h,'ready');
  const fifth=await page(addr,375,812);await wait(fifth,'lobby');assert.equal(await fifth.locator('#join').count(),0);
  assert.equal(await fifth.locator('.wait').textContent(),'Alle Plätze sind belegt');await fifth.close();
  await phones[3].reload();await phones[3].locator('.joined').waitFor();
  assert.equal(await phones[3].evaluate(()=>mine.avatar),5);
  await h.waitForFunction(()=>state.teams.every(t=>t.online));
  console.log('16 Figuren, 4 feste Plätze, Profilwechsel, Wiederverbindung OK');
  await remote.waitForFunction(()=>state.count===4&&state.connected===4);
  await tapRemote('primary');
  await check('rules',-1);
  await remotePhase('rules');
  assert.ok(await remote.locator('#primary').isDisabled());
  await phones[2].setViewportSize({width:1180,height:820});await measure(phones[2],'tablet rules');
  assert.equal(await b.locator('.rules li').count(),4);
  await phones[0].tap('[data-a=try]:nth-child(2)');
  assert.equal(await phones[0].locator('.chosen').textContent(),'2');
  await phones[1].reload();await wait(phones[1],'rules',-1);
  assert.equal(await phones[1].locator('.chosen').count(),0);
  assert.equal(await h.evaluate(()=>!state.q&&!state.end&&state.teams.every(t=>!t.ready)),true);
  await h.waitForFunction(()=>Date.now()-presentation>350);
  await tapRemote('primary');
  await check('question',0);
  await remotePhase('question');
  assert.ok(await remote.locator('#primary').isDisabled());
  for(const [width,height] of [[320,568],[390,844],[812,375],[375,812]]){
    await remote.setViewportSize({width,height});await measure(remote,'remote '+width);
  }
  if(process.env.QUIZMAS_PREVIEW)await remote.screenshot({path:'Build/remote.png'});
  await tapRemote('pause');await h.waitForFunction(()=>state.paused);
  await remote.reload();await remote.waitForFunction(()=>state?.paused);
  await tapRemote('pause');
  await h.waitForFunction(()=>!state.paused);
  await tapRemote('repeat');await tapRemote('cancel');
  const oldTurn=await h.evaluate(()=>state.turn);
  await tapRemote('repeat');await tapRemote('confirm');
  await h.waitForFunction(t=>state.turn!==t,oldTurn);
  console.log('Fernbedienung: Start, Pause, Wiederverbindung und Wiederholen OK');
  assert.ok(await h.evaluate(()=>!paintFrame));
  await phones[1].emulateMedia({reducedMotion:'no-preference'});
  await phones[1].waitForFunction(()=>!reduced.matches&&quiet&&!paintFrame);
  await h.evaluate(()=>hostControl('pause'));await h.waitForFunction(()=>state.paused);
  await h.evaluate(()=>hostControl('pause'));await h.waitForFunction(()=>!state.paused);
  const turn=await h.evaluate(()=>state.turn);
  await h.evaluate(()=>action('repeat'));await click(h,'do-repeat');
  await Promise.all(all.map(p=>p.waitForFunction(t=>state.turn!==t&&state.phase==='question',turn)));
  assert.equal(await phones[0].locator('.chosen').count(),0);
  assert.ok(await phones[0].locator('[data-a=answer]').isDisabled());
  for(const [i,q] of qs.entries()){
    if(i%5===0)record();
    await check('question',i);
    if(i===finale+1){
      assert.ok(await phones[0].evaluate(()=>{
        const ok=[['12.345.678,5',12345678.5],['−0,25',-.25],[',75',.75],['-3.5',-3.5],['1,2,3',null],['',null],['-',null]].every(([v,n])=>{
          estimate=v;return parseEstimate()===n;
        });estimate='';return ok;
      }));
      await phones[0].fill('#estimate','3,5');await click(phones[0],'sign');
      assert.equal(await phones[0].evaluate(()=>parseEstimate()),-3.5);
    }
    await Promise.all([measure(h,'Mac Q'+i),measure(b,'Beamer Q'+i),measure(phones[0],'iPhone Q'+i),measure(phones[2],'tablet Q'+i)]);
    assert.equal(await h.locator('#estimate,.option:enabled,[data-a=answer]').count(),0);
    assert.equal(await h.locator('#roster .player').count(),4);
    const before=await Promise.all([rects(h),rects(b)]);
    if(i===0){
      await h.keyboard.press('2');await h.keyboard.press('Enter');
      await Promise.all(phones.slice(0,3).map((p,n)=>pick(p,q,n,i)));
      await h.waitForFunction(()=>state.teams.filter(t=>t.ready).length===3);
      await remote.waitForFunction(()=>state.ready===3&&state.count===4);
      await phones[0].waitForSelector('.receipt img[src="/art/gala-12.jpg"]');
      const beforeSwitch=await h.evaluate(()=>[state.turn,state.end]);
      await scenery('christmas',all);
      await remote.waitForFunction(()=>document.documentElement.dataset.scenery==='christmas');
      await scenery('midnight',all);
      assert.deepEqual(await h.evaluate(()=>[state.turn,state.end]),beforeSwitch);
      assert.ok(await phones[0].evaluate(()=>mine.ready));
      await phones[0].evaluate(()=>{window.priorSocket=ws;ws.close()});
      await h.waitForFunction(()=>state.teams.some(t=>!t.online));
      await phones[0].waitForFunction(()=>priorSocket!==ws&&ws.readyState===1&&!document.body.classList.contains('lost')&&mine.ready);
      await phones[0].waitForSelector('.sent');
      await h.waitForFunction(()=>state.teams.every(t=>t.online));
      assert.equal(await h.evaluate(()=>!mine&&state.phase==='question'&&!('loesung' in state.q)&&state.teams.every(t=>!('tip' in t))),true);
      await pick(phones[3],q,3,i);
    }else await Promise.all(phones.map((p,n)=>pick(p,q,n,i)));
    await check('reveal',i);
    if(i===0||i===last){
      await remotePhase('reveal');
      assert.ok(await remote.locator('#primary').isDisabled());
    }
    if(!i)assert.ok(await phones[1].evaluate(()=>quiet&&!paintFrame));
    await Promise.all([measure(h,'Mac R'+i),measure(b,'Beamer R'+i),measure(phones[0],'iPhone R'+i),measure(phones[2],'tablet R'+i)]);
    if(q.format!=='schaetzung'){
      const dim=await Promise.all([rects(h),rects(b)]);
      assert.equal(await b.locator('.correct,.onAnswer img,.ranks,#roster b').count(),0);
      assert.equal(await phones[0].locator('.award').count(),0);
      assert.equal(await phones[1].locator('.earned,.pointTotal').count(),0);
      assert.ok(await h.locator('[data-a=next]').isDisabled());
      if(!i){
        await h.keyboard.press('Space');
        await b.locator('.solved').waitFor();
        assert.equal(await b.locator('.onAnswer img').count(),0);
        await b.locator('.withTips').waitFor();
        assert.equal(await b.locator('.onAnswer img').count(),4);
        assert.equal(await phones[0].locator('.award').count(),0);
      }else if(process.argv.includes('--fast')){
        await Promise.all(all.map(p=>p.evaluate(()=>{state.revealedAt-=3300;stageRegular()})));
      }
      await Promise.all([b.locator('.scored').waitFor(),h.locator('[data-a=next]:enabled').waitFor(),...phones.map(p=>p.locator('.award').waitFor())]);
      assert.equal(await b.locator('.regular b').count(),4);
      if(i===0){
        await phones[1].waitForFunction(()=>document.querySelector('.earned')&&Number(document.querySelector('.earnedValue')?.textContent)===mine.award);
        assert.equal(await phones[0].locator('.earned').count(),0);
        await phones[1].emulateMedia({reducedMotion:'reduce'});
      }
      await Promise.all(all.map((page,j)=>page.evaluate(({j,i})=>{
        const stars=document.querySelectorAll('.streakStars .lit').length;
        const n=mine?.streak??0;
        if(state.teams.some(t=>!t.mine&&('streak' in t||'extra' in t)))throw Error('Private data');
        if(stars!==Math.min(n,6)||((j<2||!mine?.award)&&stars))throw Error('Wrong star count');
        if(j>=2&&i>0&&(!n||n<i||n>i+1))throw Error('Wrong series');
        if(n>1&&!document.querySelector('.streakAward strong')?.textContent.startsWith(n+' '))throw Error('Wrong label');
        if(n>=3&&!document.querySelector('.streakAward small')?.textContent.includes(String(mine.extra)))throw Error('Wrong bonus');
      },{j,i})));
      if(i===3){
        await phones[1].reload();await phones[1].locator('.streakStars').waitFor();
        await shot(phones[1],'streak');
      }
      if(i===7)await shot(phones[0],'max');
      assert.equal(await b.locator('.onAnswer img,.ranks img').count(),4);
      await Promise.all([measure(h,'Host result '+i),measure(b,'Beamer result '+i)]);
      const end=await Promise.all([rects(h),rects(b)]);
      for(const j of [0,1])if(Math.max(delta(before[j],dim[j]),delta(before[j],end[j]))>.05)shifts.push([i+1,j,delta(before[j],dim[j]),delta(before[j],end[j])]);
    }
    if(q.format==='schaetzung'){
      assert.deepEqual(await h.evaluate(()=>state.teams.map(t=>t.award)),[150,100,50,0]);
      assert.equal(await b.locator('.truth,.closest,.gain:not(:empty)').count(),0);
      assert.equal(await phones[0].locator('.award').count(),0);
      assert.ok(await h.locator('[data-a=next]').isDisabled());
      if(process.argv.includes('--fast'))await Promise.all(all.map(p=>p.evaluate(()=>{clearTimeout(estimateTimer);state.revealedAt-=12000;stageEstimate()})));
      await Promise.all([b.locator('.scored').waitFor(),h.locator('.scored').waitFor(),...phones.map(p=>p.locator('.award').waitFor())]);
      assert.equal(await b.locator('.prediction .gain:not(:empty)').count(),4);
      assert.equal(await phones[0].locator('.streakStars').count(),0);
      assert.equal(await b.locator('.distance').count(),0);
      assert.equal(await h.locator('.closest').count(),1);
      assert.ok(await h.locator('[data-a=next]').isEnabled());
      await Promise.all([measure(h,'Mac scoring '+i),measure(b,'Beamer scoring '+i),measure(phones[0],'iPhone scoring '+i)]);
    }
    if(q.format==='reihenfolge')assert.equal(await b.locator('.ranks>span').count(),4);
    if(i===0){
      await h.waitForFunction(()=>Date.now()-presentation>360);await h.keyboard.press('Space');
    }else if([1,half,finale,last].includes(i)){
      await remote.waitForFunction(i=>state.phase==='reveal'&&state.number===i+1,i);
      await tapRemote('primary');
    }else await next(h);
    if(i===half||i===finale){
      const phase=i===half?'half':'finale';await check(phase,i);
      await Promise.all(all.map((p,k)=>measure(p,phase+k)));
      if(i===half)assert.equal(await b.locator('.standings>div').count(),4);
      else assert.ok((await b.locator('.hint').textContent()).includes('150 · 100 · 50 · 0'));
      await remotePhase(phase);await tapRemote('primary');
    }
    if((i+1)%10===0)console.log(i+1,'Fragen mit vier mobilen Browsern OK');
  }
  await check('podium',last);
  await remotePhase('podium');assert.ok(await remote.locator('#primary').isDisabled());
  const clocks=await Promise.all(all.map(p=>p.evaluate(()=>state.podiumAt)));
  assert.ok(clocks[0]>0&&clocks.every(t=>t===clocks[0]));
  assert.equal(await h.locator('[data-a=reset]:visible').count(),0);
  if(process.argv.includes('--fast')){
    await Promise.all(all.map(p=>p.evaluate(()=>{state.podiumAt-=30000;stagePodium()})));
  }
  await Promise.all(all.map(p=>p.locator('.complete').waitFor({timeout:23000})));
  await scenery('christmas',all);
  assert.equal(await b.locator('.honourTitle h1 span:last-child').textContent(),'Merry Quizmas!');
  await scenery('midnight',all);
  assert.equal(await b.locator('.honourTitle h1 span:last-child').textContent(),'Frohes neues Jahr!');
  assert.ok(await b.evaluate(clock=>state.podiumAt===clock&&!!document.querySelector('.complete'),clocks[0]-(process.argv.includes('--fast')?30000:0)));
  console.log('Szenenwechsel auf 6 Ansichten, Eingabe, Uhr und Podium OK');
  for(const [i,p] of all.entries()){
    assert.equal(await p.locator('.place').count(),4);
    await measure(p,'Podium '+i);
  }
  await shot(h,'podium');await shot(phones[0],'mobile');
  console.log('Layout',overflow,'Browserfehler:',errors.length);
  console.log('Card shifts:',JSON.stringify(shifts));assert.deepEqual(shifts,[]);
  await click(h,'againTeams');await check('start',-1);
  assert.ok(await h.evaluate(()=>libChoice().status==='done'&&libChoice().detail.includes('zuletzt')));
  await click(h,'lobby');await check('lobby',-1);
  for(const [i,p] of phones.entries())assert.ok(await p.evaluate(i=>mine.id===i&&mine.avatar===(i===3?5:i+12)&&!mine.ready&&state.teams.length===4,i));
  console.log('Transfer OK');
  await remotePhase('lobby');
  await tapRemote('more');await tapRemote('cancel');
  await tapRemote('more');await tapRemote('confirm');
  await wait(h,'start');await remotePhase('start');
  assert.ok(await h.evaluate(()=>libChoice().status==='paused'));
  srv.stdin.write('disconnect\n');
  await remote.waitForFunction(()=>!state);
  await remote.reload();await remote.waitForFunction(()=>document.body.dataset.phase==='waiting'&&!state);
  assert.equal(errors.length,0);
  console.log('Fernbedienung: 4 Plätze,',qs.length,'Fragen, Halbzeit, Finale, Podium, Speichern und Datenfilter OK');
  record();
  if(samples.length)console.log('Isolierter Server: Stichproben, max. RSS MiB, max. CPU %',samples.length,Math.ceil(Math.max(...samples.map(x=>x[0]))/1024),Math.max(...samples.map(x=>x[1])));
  assert.equal(errors.length,0);assert.deepEqual(overflow,[]);
}catch(e){console.log('FAIL',e.name,e.stack.match(/mac-round.mjs:\d+/g),e.message.includes('Timeout')?'timeout':'assertion');process.exitCode=1}finally{await browser.close();srv.kill('SIGTERM')}

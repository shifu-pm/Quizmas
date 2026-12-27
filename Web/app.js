'use strict';
const $=s=>document.querySelector(s);
const role=location.pathname==='/host'?'host':location.pathname==='/leinwand'?'screen':'team';
const host=role==='host', screenMode=role==='screen', teamPad=role==='team';
document.body.className=role+(host&&window.macUI?' mac':'');
document.title='Quizmas · '+({host:'Spielleitung',screen:'Leinwand',team:'Team'}[role]);
const native=(action)=>window.webkit?.messageHandlers?.quizmas?.postMessage(action);
const key=(()=>{
  const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
  try{
    const id=localStorage.getItem('quizmas-device')||hex();
    localStorage.setItem('quizmas-device',id);return id;
  }catch{return hex();}
})();
const paths={
  edit:'M4 16 16 4a3 3 0 0 1 4 4L8 20l-5 1 1-5ZM14 6l4 4',
  manage:'M5 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0m8 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0m8 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  silhouette:'M17 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 22c0-10 18-10 18 0',
  star:'M12 2v20M3.34 7l17.32 10M3.34 17l17.32-10M9 4l3 3 3-3M9 20l3-3 3 3M4 10.6l4.1-1.1L7 5.4M17 18.6l-1.1-4.1 4.1-1.1M4 13.4l4.1 1.1L7 18.6M17 5.4l-1.1 4.1 4.1 1.1',
  next:'M3 12h18m-7-7 7 7-7 7',
  down:'M5 9l7 7 7-7',
  stack:'M12 2 2 7l10 5 10-5-10-5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  refresh:'M21 11a9 9 0 0 0-16-5L3 9m0-6v6h6M3 13a9 9 0 0 0 16 5l2-3m0 6v-6h-6',
  beamer:'M3 4h18v13H3zM7 21h10M12 17v4',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6M3 15v6h6',
  check:'M4 12l5 5L20 6',
  clock:'M12 22a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM10 1h4m-2 0v3m0 4v5l3 2',
  phone:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm2 9 2 2 4-4m-4 10h2',
  medal:'M7 12 3 3h6l3 6 3-6h6l-4 9M12 22a6 6 0 1 0 0-12 6 6 0 1 0 0 12Zm-2-6 1.5 1.5 3-3',
  streak:'M2 19h5v3H2zM10 14h5v8h-5zM18 9h4v13h-4zM3 12l5-5 3 2 7-7m-5 0h5v5',
  close:'M5 5l14 14M19 5 5 19',
  again:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  pause:'M8 5v14M16 5v14',
  play:'M6 4l13 8-13 8z',
  plus:'M4 12h16M12 4v16',
  info:'M12 21a9 9 0 1 1 0-18 9 9 0 1 1 0 18M12 11v5M12 7.7v.3',
  home:'M3 11l9-8 9 8M5 9v12h5v-7h4v7h5V9',
  crown:'M3 6l5 5 4-7 4 7 5-5-2 11H5L3 6zm3 14h12',
  people:'M10 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 8a8 6 0 0 1 16 0M16 5a4 4 0 0 1 0 7m3 2q3 1 3 6',
  back:'M21 12H3m7-7-7 7 7 7',
  signal:'M2 8a16 16 0 0 1 20 0M5.5 12a11 11 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 20v.1'
};
const icon=n=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}"/></svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:8});
const avatar=t=>`<img class="avatar" data-avatar="${portraitId(t)}" src="${design.avatars[portraitId(t)]}" alt="" title="${esc(t.name)}">`;
const main=$('#main'),head=$('#head'),foot=$('#foot'),notice=$('#notice'),dialog=$('#dialog');
let ws, state, mine, delay=450, diff=0, choice=null, estimate='', nameDraft='', waiting=false, timer, popup, lastView='', presentation=0;
const systemMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const reduced={get matches(){return systemMotion.matches||state?.effects?.reduce===true}};
const button=(action,title,ico,cl='light',other='')=>`<button type="button" class="${cl}" data-a="${action}" ${other}>${ico?icon(ico):''}${title}</button>`;
const round=(action,title,ico)=>button(action,'',ico,'square',`title="${title}" aria-label="${title}"`);
const primary=(a,label,attrs='')=>button(a,label+icon('next'),null,'primary',attrs);
const burst=`<svg class="burst" viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M24 0l2.4 18.5L38 10l-8.5 11.6L48 24l-18.5 2.4L38 38l-11.6-8.5L24 48l-2.4-18.5L10 38l8.5-11.6L0 24l18.5-2.4L10 10l11.6 8.5Z"/></svg>`;
const ornament=`<div class="orn" aria-hidden="true"><i></i>${burst}<i></i></div>`;
const greeting=()=>`<h1 class="greeting"><span class="script"><i></i><span class="salute">${design.greeting}</span><i></i></span><span class="title">${design.title}</span></h1>`;
function message(s,sticky=false){
  clearTimeout(timer);notice.textContent=s;notice.hidden=!s;
  if(!sticky)timer=setTimeout(()=>notice.hidden=true,4200);
}
function feedback(text,undo=false){
  message(text,undo);
  if(undo){
    notice.insertAdjacentHTML('beforeend',button('undo','Rückgängig',null,'undo'));
    timer=setTimeout(()=>notice.hidden=true,8000);
  }
}
function connect(){
  const sock=ws=new WebSocket('ws://'+location.hostname+':'+$('meta[name=spielport]').content+'/spiel');
  sock.onopen=()=>sock.send(JSON.stringify({action:'hello',role,key,ticket:window.quizmasTicket}));
  sock.onmessage=e=>{
    if(sock!==ws)return;
    const m=JSON.parse(e.data);
    if(m.ping){sock.send('{"pong":true}');return;}
    if(m.scenery&&!m.phase){
      if(state){state.scenery=m.scenery;applyAtmosphere()}
      return;
    }
    if(m.error){
      waiting=false;
      if(!mine?.ready&&state?.phase==='question'&&$('[data-a=answer]'))$('[data-a=answer]').disabled=!valid();
      if(profilePending&&dialog.open){profilePending=false;syncPortraits(m.error)}
      else message(m.error);
      return;
    }
    if(m.refreshed){message('Quizliste aktualisiert');return;}
    const returning=document.body.classList.contains('lost');
    if(delay!==450||returning)message('');
    document.body.classList.remove('lost');
    delay=450;
    diff=m.now-Date.now();
    const transition=m.turn!==state?.turn;
    const oldPaused=state?.paused;
    if(transition){
      if(dialog.open)dialog.close();
      choice=null;estimate='';nameDraft='';waiting=false;
      presentation=Date.now();
    }
    const oldState=state,oldMine=mine;
    state=m;mine=m.teams.find(t=>t.mine);
    updateProfiles(oldMine);
    applyAtmosphere();
    if(m.library&& !transition && oldState.enabled===m.enabled)return;
    if(mine?.ready)waiting=false;
    if(!transition && m.phase==='question' && oldPaused===m.paused && oldState?.teams.find(t=>t.mine)?.ready===mine?.ready && lastView){
      if(returning&&$('[data-a=answer]'))$('[data-a=answer]').disabled=!valid();
      updateRoster();updateTimer();return;
    }
    if(!transition && ['rules','reveal','half','finale','podium'].includes(m.phase))return;
    const restorePicker=m.library&&document.activeElement.id==='quizSelect';
    render(transition);
    if(host&&transition&&m.library&&oldState&&!['start','podium'].includes(oldState.phase)&&oldState.teams.length)feedback('Runde gespeichert');
    if(host&&!oldState)native('ready');
    if(!m.library&&notice.querySelector('.undo'))message('');
    if(restorePicker)$('#quizSelect')?.focus({preventScroll:true});
  };
  sock.onclose=()=>{
    if(sock!==ws)return;
    if(profilePending){profilePending=false;syncPortraits('Verbindung unterbrochen.')}
    waiting=false;
    document.body.classList.add('lost');
    message('Verbinde erneut …',true);
    setTimeout(connect,delay);delay=Math.min(3000,delay*1.6);
  };
}
function act(action,other={}) {
  if(!state||ws.readyState!==1){message('Verbindung wird hergestellt …');return;}
  ws.send(JSON.stringify({action,turn:state.turn,...other}));
}
function info(){
  const control=window.macUI
    ?`<label class="switch"><input type="checkbox" id="bonus" ${state.enabled?'checked':''}><span class="knob" aria-hidden="true"></span>Serienbonus</label>`
    :`<button type="button" class="switch" data-a="bonus" role="switch" aria-checked="${state.enabled}"><span class="knob"></span>Serienbonus</button>`;
  return `<div class="switchrow">${control}${round('info','Serienbonus erklären','info')}</div>`;
}
document.addEventListener('change',e=>{
  if(host&&e.target.id==='bonus'&&e.target.checked!==state.enabled)act('bonus');
});
const label=()=>state.test?'Testspiel':'Familienquiz';
const count=()=>`<span class="meta">${label()} <b></b> ${state.total} Fragen</span>`;
const hostActions=()=>button('project','Beamer öffnen','beamer','light beam')+round('full','Vollbild umschalten','expand');
const status=()=>mine?`<span class="myname">${avatar(mine)}<span>${esc(mine.name)}</span></span>`:`<span class="role">${icon('star')}${host?'Spielleitung':'<span data-scene-name>'+design.title+'</span>'}</span>`;
function header(playing){
  if(teamPad&&state.phase==='lobby'){head.innerHTML='';return}
  if(host&&window.macUI){head.innerHTML=mine&&playing?status():'';return;}
  if(screenMode){
    head.innerHTML=`<span></span>${round('full','Vollbild umschalten','expand')}`;
    return;
  }
  head.innerHTML=status()+`<div class="tools">${host&&playing?round('reset','Spiel beenden','home')+round('project','Beamer öffnen','beamer')+round('full','Vollbild umschalten','expand'):host?hostActions():round('full','Vollbild umschalten','expand')}</div>`;
}
function joinForm(){
  return `<form id="join">${portraitButton()}<label for="teamname">Name oder Teamname</label>
  <div class="inline"><input autocomplete="off" id="teamname" maxlength="20" required placeholder="Teamname" value="${esc(nameDraft)}"><button class="smallgo" aria-label="Team anmelden">${icon('next')}</button></div></form>`;
}
function arrival(){
  if(host&&state.library)return libraryHome();
  if(role==='team' && state.phase==='lobby' && !mine && state.teams.length<state.maxTeams){
    if($('.enter #join')){
      const old=draftPortrait;
      if(old!==suggestPortrait())$('.pickPortrait').outerHTML=portraitButton();
      return;
    }
    main.innerHTML=`<section class="arrival enter">${greeting()}${joinForm()}</section>`;
    return;
  }
  main.innerHTML=`<section class="arrival">${greeting()}
    ${count()}
    ${host?`<div class="startaction">${primary('lobby','Lobby öffnen')}${info()}</div>`:`<div class="wait"><span></span>${state.phase==='lobby'?'Alle Plätze sind belegt':'Die Lobby öffnet gleich'}</div>`}
  </section>`;
}
const libStatus={new:'Neu',paused:'Pausiert',done:'Gespielt'};
const libChoice=()=>state.library.items.find(x=>x.id===state.library.selected);
function libraryHome(){
  const {issues,carry}=state.library,current=libChoice();
  const paused=current?.status==='paused',resume=paused&&!carry;
  const {seconds,estimateSeconds}=state.library.settings;
  const detail=q=>q.total+' Fragen · ca. '+Math.max(2,Math.round(((q.total-q.estimates)*seconds+q.estimates*estimateSeconds+25*q.total)/60))+' Min.';
  const subtitle=current?esc(current.detail||detail(current))+'<span class="state '+current.status+'">'+libStatus[current.status]+'</span>':'Über die drei Punkte ein Quiz hinzufügen';
  const other=resume?button('restartQuiz','Neue Runde starten',null,'link'):
    !carry&&current?.status==='done'?button('resume','Letzten Endstand ansehen',null,'link'):'';
  const action=resume?primary('resume','Fortsetzen'):primary('lobby',carry?'Mit Teams zur Lobby':'Lobby öffnen',current?'':'disabled');
  // Keep the title and AppKit anchor alive across selections and library updates.
  if(!main.querySelector('.libraryHome')){
    main.innerHTML=`<section class="arrival libraryHome">${greeting()}
      <div class="picker">
        <button id="quizSelect" type="button" data-a="toggleQuizzes" aria-expanded="false" aria-haspopup="dialog">
          ${icon('stack')}<span><strong></strong><small></small></span>${icon('down')}
        </button>
        ${button('addMenu','','manage','square more','title="Fragesatz hinzufügen" aria-label="Fragesatz hinzufügen" aria-haspopup="menu"')}
      </div>
      <div class="startaction"></div></section>`;
  }
  const select=$('#quizSelect');
  select.disabled=!current;
  select.setAttribute('aria-label','Quiz auswählen: '+(current?.name||'Kein Quiz'));
  select.querySelector('strong').textContent=current?.name||'Noch kein Quiz';
  select.querySelector('small').innerHTML=subtitle;
  select.style.setProperty('--completed',Math.min(100,Math.max(0,current?.progress||0))+'%');
  select.title=current?.name||'';
  const extra=(!resume?other:'')+
    (issues.length?button('issues',issues.length+(issues.length===1?' Hinweis zum Import':' Hinweise zum Import'),'info','link importInfo'):'')+
    (carry?button('clearTeams',carry+(carry===1?' Team dabei':' Teams dabei'),'close','link carrying','title="Ohne bisherige Teams weiterspielen" aria-label="Ohne bisherige Teams weiterspielen"'):'');
  $('.libraryHome .startaction').innerHTML=`${action}
    <div class="homeOption">${resume?other:current?info():''}</div>
    <div class="homeExtra">${extra}</div>`;
}
// AppKit receives the anchor in WebKit points, not physical screen pixels.
function openNative(button){
  const {x,y,width:w,height:h}=button.getBoundingClientRect();
  const picker=button.id==='quizSelect';
  if(picker){
    button.dataset.keyboard=String(button.matches(':focus-visible'));
    button.setAttribute('aria-expanded','true');
  }
  native({action:picker?'picker':'menu',x,y,w,h});
}
function pickerClosed(){
  const button=$('#quizSelect');
  button?.setAttribute('aria-expanded','false');
  if(button?.dataset.keyboard==='true')button.focus({preventScroll:true});
}
function choosePack(id){
  if(host&&state.library?.items.some(item=>item.id===id))act('selectQuiz',{id});
}
function hostControl(command){
  if(!host||dialog.open||!state||['start','podium'].includes(state.phase))return;
  if(command==='reset'||(command==='pause'&&state.phase==='question'))action(command);
}
let joinOpen=false,previousIDs=new Set();
function lobby(){
  if(role==='team'){
    if(!mine)return arrival();
    if($('.joined')&&$('.joined h1').textContent===mine.name&&$('.joined img').getAttribute('src')===design.avatars[portraitId(mine)])return;
    main.innerHTML=`<section class="ceremony joined">${avatar(mine)}<div class="meta">Ihr seid dabei</div><h1>${esc(mine.name)}</h1>
      <div class="wait"><span></span>Warten auf den Start</div>
      <div class="profileActions">${button('portraits','Bearbeiten','edit','light')}${button('leave','Team verlassen',null,'link')}</div></section>`;
    return;
  }
  const teams=state.teams;
  if(mine||teams.length===state.maxTeams)joinOpen=false;
  const roster=Array.from({length:state.maxTeams},(_,i)=>{
    const t=teams.find(team=>team.id===i);
    if(!t)return `<div class="slot empty" aria-label="Freier Platz"><span>${icon('silhouette')}</span></div>`;
    return `<div class="slot ${previousIDs.has(t.id)?'':'justJoined'}" data-seat="${t.id}"><span class="presence ${t.online?'online':''}">${avatar(t)}</span><strong title="${esc(t.name)}"><span>${esc(t.name)}</span>${t.mine?'<small>Dieser Mac</small>':t.bot?'<small>Testgegner</small>':!t.online?'<small>Offline</small>':''}</strong>
      ${host&&t.mine?round('portraits','Team bearbeiten','edit'):''}
      ${host?button('kick','', 'close','square',`data-id="${t.id}" aria-label="Team entfernen" title="Team entfernen"`):''}</div>`;
  }).join('');
  previousIDs=new Set(teams.map(t=>t.id));
  const startable=teams.some(t=>!t.bot) && teams.every(t=>t.online);
  const startLabel=teams.length===1&&!teams[0].bot?'Solo starten':'Quiz starten';
  const shell=document.createElement('template');
  shell.innerHTML=`<section class="lobby">
    <h1>Die Teams</h1>
    <div class="invite"><div class="scan">
      ${state.lan?`<img class="qr" src="/qr.png" alt="QR-Code zum Beitreten"><div class="addr">${esc(state.address.replace('http://',''))}</div><div class="hint">Im selben WLAN beitreten</div>`:`<p>Kein WLAN gefunden.<br>Mit WLAN verbinden und das Quiz neu starten.</p>`}
    </div><div class="roster">${roster}${host?'<div class="joinSpace">'+(!mine&&teams.length<state.maxTeams?
      (joinOpen?'<div class="macJoin">'+joinForm()+round('toggleJoin','Einklappen','close')+'</div>':button('toggleJoin','Selbst mitspielen','plus','link')):'')+'</div>':''}
      ${host&&teams.length===1&&mine&&state.test?button('bot','Testgegner hinzufügen','plus','link'):''}</div></div>
    ${host?`<div class="lobbybottom">${window.macUI?'':button('reset','Zurück','back','link')}${info()}${primary('start',startLabel,startable?'':'disabled')}</div>`:count()}
    </section>`;
  const next=shell.content,old=main.querySelector('.lobby');
  if(!old){main.replaceChildren(next);return}
  // Preserve the QR image, active form, existing portraits and keyboard focus.
  const replace=(a,b)=>{if(a&&b&&!a.isEqualNode(b))a.replaceWith(b)};
  const slots=next.querySelectorAll('.slot');
  old.querySelectorAll('.slot').forEach((slot,i)=>{
    const target=slots[i];
    if(slot.dataset.seat===target.dataset.seat&&slot.dataset.seat!=null){
      const presence=slot.querySelector('.presence');
      presence.className=target.querySelector('.presence').className;
      if(slot.querySelector('strong').isEqualNode(target.querySelector('strong'))&&
         slot.querySelector('img').isEqualNode(target.querySelector('img')))return;
    }
    replace(slot,target);
  });
  for(const s of ['.scan','.joinSpace','.lobbybottom']){
    const a=old.querySelector(s),b=next.querySelector(s);
    if(s==='.joinSpace'&&a?.querySelector('#join')&&b?.querySelector('#join')){
      replace(a.querySelector('.pickPortrait'),b.querySelector('.pickPortrait'));continue;
    }
    replace(a,b);
  }
}
function updateRoster(scored=false){
  const node=$('#roster');if(!node)return;
  node.innerHTML=state.teams.map(t=>{
    const status=scored?
      (t.ready?'<b class="'+(t.award?'hit':'miss')+'">'+(t.award?'+'+t.award:'0')+'</b>':'<small>Kein Tipp</small>'):
      t.ready?icon('check'):!t.online?'<small>offline</small>':'<i></i>';
    return `<span class="player ${t.ready?'done':''}">${avatar(t)}<span class="playerName" title="${esc(t.name)}">${esc(t.name)}</span><span class="playerStatus">${status}</span></span>`;
  }).join('');
}
function streakAward(){
  const {streak,award,extra}=mine;
  const stars=Array.from({length:6},(_,i)=>{
    const tone=i>=streak?'':i===streak-1?'lit newest':'lit';
    return `<svg class="${tone}" viewBox="0 0 32 32"><path d="M16 2 20.3 11.1 30.2 12.3 22.9 19.2 24.8 29 16 24.1 7.2 29 9.1 19.2 1.8 12.3 11.7 11.1Z"/></svg>`;
  }).join('');
  return `<div class="award won streakAward">
    <div class="streakStars" aria-hidden="true">${stars}</div>
    <strong>${streak===1?'Richtig!':streak+' richtig in Folge'}</strong>
    ${points(award)}
    ${extra?`<small>davon ${extra} Bonuspunkte</small>`:''}
  </div>`;
}
function myAward(){
  if(!mine)return '';
  if(teamPad&&state.enabled&&mine.streak>0&&state.q.format!=='schaetzung')return streakAward();
  if(state.teams.length===1&&state.q.format==='schaetzung'&&mine.ready){
    const delta=Math.abs(mine.tip-state.q.loesung);
    return `<div class="award soloEstimate">${delta===0?'Volltreffer!':`<small>Abweichung</small>${fmt(delta)} ${esc(state.q.einheit)}`}</div>`;
  }
  return `<div class="award ${mine.award?'won':''}">${mine.award?points(mine.award):mine.ready?'0 Punkte':'Keine Abgabe'}${mine.extra?`<small>inkl. ${mine.extra} Serienbonus</small>`:''}</div>`;
}
// A key identifies its original option, even after sorting the cards for the reveal.
const answerNumber=(q,option)=>q.optionen.indexOf(option)+1;
const orderKeys=(q,items)=>items.map(item=>answerNumber(q,item)).join(' · ');
function answerArea(shown=state.phase==='reveal'){
  const q=state.q, can=mine&&!mine.ready&&state.phase==='question';
  const sort=q.format==='reihenfolge';
  if(q.format==='schaetzung'){
    if(shown)return estimateReveal();
    if(!mine)return `<div class="unit">${esc(q.einheit)}</div>`;
    if(mine.ready)return `<div class="estimateSaved">${fmt(mine.tip)} ${esc(q.einheit)}</div>`;
    const field=`<input type="text" inputmode="decimal" enterkeyhint="done" id="estimate" autocomplete="off" maxlength="18" aria-label="Schätzwert" placeholder="Euer Tipp" value="${esc(estimate)}">`;
    return `<div class="estimate">${teamPad?'<div class="numericInput">'+button('sign','±',null,'light','aria-label="Vorzeichen wechseln"')+field+'</div>':field}<strong>${esc(q.einheit)}</strong></div>`;
  }
  const value=state.phase==='reveal'?null:mine?.ready?mine.tip:choice;
  const opts=shown&&sort?q.loesung:q.optionen;
  const html=opts.map(a=>{
    const yes=shown&&(sort||a===q.loesung),pick=sort?(value||[]).indexOf(a):value===a?0:-1;
    const number=answerNumber(q,a);
    const position=sort&&!shown&&pick>=0?`<span class="position">Platz ${pick+1}</span>`:'';
    const group=shown&&!sort&&state.teams.some(t=>t.tip===a)?'<span class="onAnswer" aria-hidden="true"></span>':'';
    // Keep the same space for the result before anyone has answered.
    const end=teamPad?position:sort&&!mine?'':`<span class="answerEnd">${position}${group}${yes&&!sort?icon('check'):''}</span>`;
    return `<button type="button" class="option ${yes?'correct':shown?'wrong':pick>=0?'chosen':''}" data-a="select" data-index="${number-1}" ${can?'aria-keyshortcuts="'+number+'"':'disabled'} aria-pressed="${pick>=0}">
      <span class="letter">${number}</span>${teamPad?'':`<span class="answertext">${esc(a)}</span>`}
      ${end}</button>`;
  }).join('');
  return `<div class="answers ${sort?'sort':''} ${shown&&sort?'ordered':''}">${html}</div>`;
}
// Reveal in steps, always relative to the same instant on all devices.
const regularBeats={answer:1000,tips:1750,points:2650,next:3000};
let regularTimer;
function stageRegular(){
  clearTimeout(regularTimer);
  const {q,turn,teams}=state,sort=q.format==='reihenfolge';
  const elapsed=state.revealedAt==null?Date.now()-presentation:Math.max(0,Date.now()+diff-state.revealedAt);
  const board=$('.regular'),next=$('#foot [data-a="next"]');
  if(next)next.disabled=elapsed<regularBeats.next;
  if(board&&elapsed>=regularBeats.answer&&!board.classList.contains('solved')){
    board.classList.add('solved');
    if(sort)board.querySelector('.category').textContent='Lösung: '+orderKeys(q,q.loesung);
    board.querySelector('#answers').innerHTML=answerArea(true);
  }
  if(board&&elapsed>=regularBeats.tips&&!board.classList.contains('withTips')){
    board.classList.add('withTips');
    if(sort){
      const list=teams.map(t=>`<span>${avatar(t)}<span>${t.ready?orderKeys(q,t.tip):'Kein Tipp'}</span><b></b></span>`).join('');
      $('#roster').outerHTML=`<div class="keyline">Eure Tipps<div class="ranks">${list}</div></div>`;
    }else{
      board.querySelectorAll('.onAnswer').forEach(group=>{
        const answer=q.optionen[Number(group.closest('.option').dataset.index)];
        group.innerHTML=teams.filter(t=>t.tip===answer).map(avatar).join('');
        group.removeAttribute('aria-hidden');
      });
    }
  }
  if(elapsed>=regularBeats.points){
    if(board&&!board.classList.contains('scored')){
      board.classList.add('scored');
      if(sort)board.querySelectorAll('.ranks b').forEach((el,i)=>{
        const t=teams[i];
        el.className=t.award?'hit':'miss';
        el.textContent=t.award?'+'+t.award:'0';
      });
      else updateRoster(true);
    }
    const personal=$('.pendingRegular');
    personalResult(personal,elapsed-regularBeats.points);
  }
  const at=Object.values(regularBeats).find(ms=>ms>elapsed);
  if(at!=null)regularTimer=setTimeout(()=>{
    if(state.turn===turn)stageRegular();
  },Math.ceil(at-elapsed));
}
// The server starts the reveal once. Reconnecting clients join the current beat.
const tipSlot=1500;
const tipAt=i=>300+i*tipSlot;
function estimateBeats(){
  const sweep=state.teams.length*tipSlot;
  const truth=sweep+3000;
  return {sweep,truth,points:truth+1000};
}
let estimateTimer,estimateFrame;
function estimateElapsed(){
  return state.revealedAt==null?estimateBeats().points:Math.max(0,Date.now()+diff-state.revealedAt);
}
function estimateTeams(){
  return [...state.teams].sort((a,b)=>Number(b.ready)-Number(a.ready)||(a.tip-b.tip));
}
// Each column is one anchor. Interpolate only between neighbouring tips:
// an outlier cannot move the other portraits or flatten their part of the scale.
function estimateRange(teams,target){
  const tips=teams.filter(t=>t.ready).map(t=>t.tip);
  const center=i=>(i+.5)/teams.length;
  const low=Math.min(target,tips[0]??target);
  const firstStep=tips.find(v=>v>low)??target;
  const span=Math.min(firstStep,target)-low || Math.abs(target)*.5 || 1;
  let start=low-span*.5;
  if(low>=0&&target>0)start=Math.max(0,start);
  const path=[{x:0,value:start}];
  let stop=.5,extension=0;
  if(tips.length){
    const last=tips.length-1;
    const right=tips.findIndex(v=>v>=target);
    if(target<tips[0]||target>tips[last]){
      // Reserve the outer half-column for misses. Use the nearest distinct
      // interval as the reference; never enter a column without a guess.
      const above=target>tips[last];
      const edge=above?tips[last]:tips[0];
      const neighbour=above?[...tips].reverse().find(v=>v<edge):tips.find(v=>v>edge);
      const step=neighbour==null?Math.abs(edge)*.5||1:Math.abs(edge-neighbour);
      const fraction=Math.min(1,Math.abs(target-edge)/step);
      const anchor=center(above?last:0);
      // A small visible end cap keeps the bar visible for very low answers.
      const limit=above?tips.length/teams.length:.012;
      stop=anchor+(limit-anchor)*fraction;
      if(above)extension=fraction;
    }else if(tips[right]===target){
      stop=center((right+tips.lastIndexOf(target))/2);
    }else{
      const left=right-1;
      stop=center(left+(target-tips[left])/(tips[right]-tips[left]));
    }
    for(let i=0;i<=last&&tips[i]<target;i++){
      if(tips[i]!==tips[i+1])path.push({x:center(i),value:tips[i]});
    }
  }
  path.push({x:stop,value:target});
  // Drive the number from the tip positions, not from a second clock.
  const valueAt=x=>{
    const i=path.findIndex(p=>p.x>x);
    if(i<0)return target;
    const a=path[i-1],b=path[i];
    return a.value+(b.value-a.value)*(x-a.x)/(b.x-a.x);
  };
  const digits=Math.min(8,Math.max(0,Math.ceil(Math.log10(20/(target-start))),
    (String(target).split('.')[1]||'').length));
  const positionAt=t=>{
    if(t>=1)return stop;
    // Give a large overshoot its own final beat instead of flashing through
    // the whole difference in the last few frames.
    if(extension){
      const anchor=center(tips.length-1),crossing=1-.36*extension;
      if(t<crossing)return anchor*t/crossing;
      return stop-(stop-anchor)*((1-t)/(1-crossing))**2;
    }
    return stop*(t+.91*t*t*(1-t));
  };
  return {stop,positionAt,valueAt,digits};
}
function estimateReveal(){
  const teams=estimateTeams(),count=teams.filter(t=>t.ready).length;
  const hint=count>1?'Eure Tipps':count?'Euer Tipp':'Keine Tipps';
  return `<div class="estimateShow" style="--count:${teams.length}">
    <div class="estimateAnswer"><span class="tease">${hint}</span>
      <div class="readout" aria-hidden="true"><span class="reading"></span><small>${esc(state.q.einheit)}</small></div>
    </div>
    <div class="gauge" aria-hidden="true" ${count?'':'hidden'}><div class="goldFill"></div></div>
    <div class="predictions">${teams.map(t=>`<div class="prediction" data-team="${t.id}">
      <div class="portrait">${avatar(t)}${icon('crown')}</div>
      <strong title="${esc(t.name)}">${esc(t.name)}</strong>
      <div class="tipValue${!t.ready?' missed':''}" aria-hidden="true">${t.ready?`${fmt(t.tip)} <small>${esc(state.q.einheit)}</small>`:'Kein Tipp'}</div>
      <div class="gain"></div></div>`).join('')}</div>
  </div>`;
}
const rollingNumber=new Intl.NumberFormat('de-DE',{maximumFractionDigits:8});
function paintEstimate(show,elapsed,range,beats){
  const t=Math.min(1,Math.max(0,(elapsed-beats.sweep)/(beats.truth-beats.sweep)));
  const done=t===1;
  if(!done&&(reduced.matches||elapsed<beats.sweep))return;
  // One monotonically increasing curve for both the number and the bar.
  const position=range.positionAt(t);
  const value=done?state.q.loesung:range.valueAt(position);
  const factor=10**range.digits;
  const displayed=done?value:Math.floor(value*factor)/factor;
  show.classList.add('sweeping');
  const fill=show.querySelector('.goldFill');
  fill.style.width=(position*100)+'%';
  const reading=show.querySelector('.reading');
  const label=rollingNumber.format(displayed);
  if(reading.textContent!==label)reading.textContent=label;
  if(done&&!show.classList.contains('landed')){
    show.classList.add('landed');
    const result=show.querySelector('.readout');
    result.classList.add('truth');
    result.removeAttribute('aria-hidden');
    result.setAttribute('aria-label','Lösung: '+label+' '+state.q.einheit);
    show.querySelector('.tease').remove();
  }
}
function stageEstimate(){
  const show=$('.estimateShow'),pad=$('.padresult'),q=state.q;
  const beats=estimateBeats(),elapsed=estimateElapsed(),turn=state.turn;
  let at=Object.values(beats).find(ms=>ms>elapsed);
  const next=$('#foot [data-a="next"]');
  if(next)next.disabled=elapsed<beats.points;
  cancelAnimationFrame(estimateFrame);
  if(show){
    const teams=estimateTeams(),range=estimateRange(teams,q.loesung);
    show.querySelectorAll('.tipValue').forEach((tip,i)=>{
      const when=tipAt(i);
      if(elapsed>=when)tip.removeAttribute('aria-hidden');
      else at=Math.min(at,when);
    });
    if(!show.classList.contains('landed')){
      paintEstimate(show,elapsed,range,beats);
      if(elapsed>=beats.sweep&&elapsed<beats.truth&&!reduced.matches){
        const started=performance.now()-elapsed;
        const tick=now=>{
          if(state.turn!==turn)return;
          const ms=Math.max(elapsed,now-started);
          paintEstimate(show,ms,range,beats);
          if(ms<beats.truth)estimateFrame=requestAnimationFrame(tick);
        };
        estimateFrame=requestAnimationFrame(tick);
      }
    }
    if(elapsed>=beats.points&&!show.classList.contains('scored')){
      show.classList.add('scored');
      teams.forEach(t=>{
        if(!t.ready)return;
        const card=show.querySelector(`[data-team="${t.id}"]`);
        card.classList.toggle('closest',t.award===150||t.tip===q.loesung);
        if(teams.length>1)card.querySelector('.gain').textContent=t.award?'+'+t.award+' Punkte':'0 Punkte';
      });
    }
  }
  if(pad&&elapsed>=beats.points){
    const pending=pad.querySelector('.pendingEstimate');
    personalResult(pending,elapsed-beats.points);
  }
  if(at!=null)estimateTimer=setTimeout(()=>{
    if(state.turn===turn)stageEstimate();
  },Math.ceil(at-elapsed));
}
function rules(){
  if(teamPad){
    if(!mine){
      main.innerHTML='<section class="ceremony"><p>Das Spiel läuft bereits.</p></section>';
      return;
    }
    // Local buttons only: no question, no submission and no use of the live choice.
    main.innerHTML=`<section class="board keypad practice" aria-labelledby="tryTitle">
      <h1 id="tryTitle">Tasten ausprobieren</h1>
      <div class="answers">${[1,2,3,4].map(n=>button('try','<span class="letter">'+n+'</span>',null,'option','aria-pressed="false" aria-keyshortcuts="'+n+'"')).join('')}</div>
      <p>Noch wird nichts abgegeben.</p></section>`;
    return;
  }
  const rows=[
    ['clock','Beraten','Ihr habt '+state.seconds+' Sekunden pro Frage.'],
    ['phone','Antworten','Nummer wählen und „Antwort abgeben“ drücken.'],
    ['medal','Punkte sammeln','Jede richtige Antwort bringt 100 Punkte.']
  ];
  if(state.enabled)rows.push(['streak','Serienbonus','Ab 3 richtigen Antworten in Folge gibt’s Extrapunkte.']);
  main.innerHTML=`<section class="ceremony rules">${ornament}<h1>So wird gespielt</h1>
    <ul>${rows.map(([symbol,title,copy],i)=>`<li style="--i:${i}">${icon(symbol)}<strong>${title}</strong><span>${copy}</span></li>`).join('')}</ul>
    </section>`;
}
function progressLabel(){
  const q=state.q;
  if(q.format==='schaetzung')return 'Schätzfinale';
  if(q.format==='wahr_falsch')return 'Wahr oder falsch';
  if(q.format==='reihenfolge')return q.firstOrder?'Alle vier der Reihe nach wählen':'Reihenfolge';
  return q.thema;
}
function question(){
  const {q}=state,r=state.phase==='reveal',sort=q.format==='reihenfolge',num=q.format==='schaetzung';
  const no=String(state.index+1).padStart(2,'0');
  const confirm=mine&&!r?(mine.ready?`<div class="sent" role="status">${teamPad?'<span class="receipt">'+avatar(mine)+icon('check')+'</span>':icon('check')}${num?'Tipp':'Antwort'} abgegeben</div>`:
    `<div class="confirm">${sort?button('clear','Neu ordnen','again','link'):''}${primary('answer',num?'Tipp abgeben':'Antwort abgeben',valid()?'':'disabled')}</div>`):'';
  if(teamPad){
    if(!mine){
      main.innerHTML='<section class="ceremony"><p>Das Spiel läuft bereits.</p></section>';
      return;
    }
    if(r){
      const pending=`<div class="${num?'pendingEstimate':'pendingRegular'}">Auflösung läuft …</div>`;
      main.innerHTML=`<section class="ceremony padresult ${num?'':'basicResult'}" role="status"><div class="meta">Frage ${no}</div>${!num&&state.enabled?`<div class="personalResult">${pending}</div>`:pending}</section>`;
      if(num)stageEstimate();else stageRegular();
      return;
    }
    main.innerHTML=`<section class="board keypad ${num?'numeric':''}" aria-label="Antwort für Frage ${no}">
      <div class="qhead"><span>Frage ${no} <em>/ ${state.total}</em></span><span id="timer"></span></div>
      <div class="rail"><i id="rail"></i></div>
      <div id="answers">${answerArea()}</div>
      ${confirm}
    </section>
    ${state.paused?'<div class="overlay"><h1>Pause</h1></div>':''}`;
    updateTimer();
    return;
  }
  const info=!r?progressLabel():'Auflösung';
  const estimateTitle=num&&r?`<div class="estimateTitle">Schätzfinale <span>·</span> Frage ${no} / ${state.total}</div>`:'';
  const kept=main.querySelector('.questionimg');
  const reuse=kept&&kept.getAttribute('src')===q.bild;
  const showImg=reuse?'<span id="imageSlot"></span>':q.bild?`<img class="questionimg" alt="Bild zur Frage" src="${q.bild}">`:'';
  const regular=r&&!num;
  const compact=!num&&q.optionen.some(a=>a.length>32);
  main.innerHTML=`<section class="board ${q.bild?'visual':''} ${num?'numeric':'choices'} ${r?'revealed':''} ${regular?'regular':''} ${compact?'compactAnswers':''}" style="--seats:${state.teams.length}">
    ${estimateTitle||`<div class="qhead"><span>Frage ${no} <em>/ ${state.total}</em></span><span class="category">${esc(info)}</span>
    ${r?`<span class="correctmark">${icon('check')}</span>`:'<span id="timer"></span>'}</div>
    <div class="rail"><i id="rail"></i></div>`}
    <div class="ask"><h1 class="${q.frage.length>100?'long':''}">${esc(q.frage)}</h1>${showImg}</div>
    <div id="answers">${answerArea(r&&num)}</div>
    ${!r?confirm:regular&&mine?'<div class="pendingRegular"></div>':''}
    ${r&&num?'':'<div id="roster"></div>'}
  </section>
  ${state.paused?`<div class="overlay"><div>${icon('pause')}<h1>Pause</h1>${host?button('pause','Weiterspielen','play','primary'):''}</div></div>`:''}`;
  if(reuse)$('#imageSlot').replaceWith(kept);
  updateRoster();updateTimer();prepareBoard();
  if(r&&num)stageEstimate();
  if(regular)stageRegular();
}
function valid(){
  if(!state?.q||!mine||mine.ready)return false;
  if(state.q.format==='schaetzung')return parseEstimate()!==null;
  return state.q.format==='reihenfolge'?choice?.length===4:choice!=null;
}
function parseEstimate(){
  const raw=estimate.trim().replace(/\s/g,'').replace(/^−/,'-').replace(/^[+-]?(?=[,.])/,s=>s+'0');
  if(!/^[+-]?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(raw)&&!/^[+-]?\d+\.\d+$/.test(raw))return null;
  const german=/^[+-]?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(raw);
  const v=Number((german?raw.replace(/\./g,''):raw).replace(',','.'));
  return Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER?v:null;
}
function updateTimer(){
  if(!state||state.phase!=='question')return;
  const time=Math.max(0,state.paused?state.left:state.end-Date.now()-diff);
  const span=$('#timer');
  if(!span)return;
  span.textContent=Math.ceil(time/1000)+' s';
  span.classList.toggle('last',time<10001);
  $('#rail').classList.toggle('last',time<10001);
  $('#rail').style.width=Math.min(100,time/state.duration*100)+'%';
}
setInterval(updateTimer,120);
function controls(){
  foot.innerHTML='';
  if(!host)return;
  const p=state.phase;
  const nextLabel=p==='half'?'Weiter geht’s':p==='finale'?'Finale starten':state.index+1===state.total?'Siegerehrung':state.index+1===state.half?'Halbzeit':state.index+1===state.finalAt?'Zum Finale':'Nächste Frage';
  const rep=button('repeat','Wiederholen','again','link');
  if(p==='rules')foot.innerHTML=button('next','Erste Frage starten <kbd>Leertaste</kbd>'+icon('next'),null,'advance');
  if(p==='question')foot.innerHTML=rep+(window.macUI?'':button('pause',state.paused?'Fortsetzen':'Pause',state.paused?'play':'pause','link'));
  if(['reveal','half','finale'].includes(p))foot.innerHTML=rep+button('next',nextLabel+' <kbd>Leertaste</kbd>'+icon('next'),null,'advance');
  if(p==='podium'){
    foot.innerHTML=state.libraryGame?button('againTeams','Weiteres Quiz mit diesen Teams','again','advance')+button('reset','Zum Start','home','link'):button('reset','Neues Spiel','again','advance');
    for(const b of foot.children)b.disabled=true;
  }
}
// A fixed set of slots, revealed from the lowest occupied rank upwards.
function podiumPlan(teams){
  const sorted=[...teams].sort((a,b)=>b.points-a.points);
  const ranked=sorted.map(t=>({...t,rank:sorted.findIndex(x=>x.points===t.points)+1}));
  const starts=new Map();
  let at=2000;
  for(const {rank} of [...ranked].reverse()){
    if(rank>2&&!starts.has(rank)){starts.set(rank,at);at+=3000;}
  }
  const pause=at;
  // Give silver the decisive reveal. Never spotlight an empty winner's slot.
  at+=1000;
  if(ranked.some(t=>t.rank===2)){starts.set(2,at);at+=5000;}
  starts.set(1,at);
  return {ranked,starts,pause,win:at,end:at+5000};
}
function podium(){
  const plan=podiumPlan(state.teams);
  const {ranked,starts}=plan;
  const order=ranked.every(t=>t.rank===1)?[0,1,2,3]:ranked.length===4?[1,2,0,3]:[1,0,2];
  const slots=ranked.map((t,i)=>`<div class="place place${t.rank}" style="--pos:${order[i]}" data-at="${starts.get(t.rank)}" aria-hidden="true">
    <div class="medallion">${t.rank===1?icon('crown'):''}${avatar(t)}</div>
    <strong>${esc(t.name)}</strong><span class="total">${fmt(t.points)} Punkte</span>
    <div class="stepFrame"><div class="block">${t.rank}</div></div></div>`).join('');
  main.innerHTML=`<section class="ceremony honours">
    <div class="honourTitle">${ornament}<h1><span>Siegerehrung</span><span aria-hidden="true">${design.closing}</span></h1></div>
    <div class="podium seats${ranked.length}" aria-live="polite">${slots}</div></section>`;
  stagePodium(plan);
}
let podiumTimer;
function stagePodium(plan=podiumPlan(state.teams)){
  clearTimeout(podiumTimer);
  const {turn,podiumAt,teams}=state;
  const {pause,win,end}=plan;
  // Old saved podiums have no start time. Open those directly on the final result.
  const ms=podiumAt==null?end+5000:Math.max(0,Date.now()+diff-podiumAt)+(teams.length===1?end:0);
  const root=$('.honours');
  let next=Infinity;
  function cue(el,cls,at){
    if(ms<at){next=Math.min(next,at);return false;}
    if(el.classList.contains(cls))return false;
    el.style.setProperty('--'+cls,-Math.min(30000,ms-at)+'ms');
    el.classList.add(cls);
    return true;
  }
  cue(root,'opening',0);
  if(plan.starts.has(2))cue(root,'suspense',pause);
  for(const slot of root.querySelectorAll('.place')){
    if(cue(slot,'raised',Number(slot.dataset.at)))slot.removeAttribute('aria-hidden');
  }
  if(cue(root,'victory',win)&&!reduced.matches){
    const delay=teams.length===1?end+300:win+2850;
    if(ms<delay+300)confetti(Math.max(0,delay-ms));
  }
  if(cue(root,'complete',end)){
    const titles=root.querySelectorAll('h1 span');
    titles[0].setAttribute('aria-hidden','true');
    titles[1].removeAttribute('aria-hidden');
    if(host)for(const b of foot.children)b.disabled=false;
  }
  if(Number.isFinite(next))podiumTimer=setTimeout(()=>{
    if(state.turn===turn)stagePodium(plan);
  },Math.ceil(next-ms));
}
function ceremony(){
  const {phase:p,teams}=state;
  if(p==='finale'){
    const points=teams.length===1?'Solo: Abweichung statt Punkten':
      teams.length===4?'Platz 1 bis 4: '+state.estimateAwards.join(' · ')+' Punkte':
      'Nächster Tipp: '+state.estimateAwards[0]+' Punkte'+(teams.length===3?' · Zweiter: '+state.estimateAwards[1]+' Punkte':'');
    main.innerHTML=`<section class="ceremony"><div class="meta">Das Finale</div><h1>Schätzrunde</h1>${ornament}
      <p>${state.total-state.finalAt} Fragen · Je ${state.estimateSeconds} Sekunden</p>
      <p class="hint">${points}</p></section>`;
    return;
  }
  if(p==='half'){
    const sorted=[...teams].sort((a,b)=>b.points-a.points);
    const rank=t=>sorted.findIndex(o=>o.points===t.points)+1;
    main.innerHTML=`<section class="ceremony half"><div class="meta">Halbzeit</div><h1>Zwischenstand</h1>
    <div class="standings">${sorted.map((t,i)=>`<div style="--i:${i}"><span>${rank(t)}.</span>${avatar(t)}<strong>${esc(t.name)}</strong><b>${fmt(t.points)} P.</b></div>`).join('')}</div></section>`;
    return;
  }
  podium();
}
function render(transition=false){
  if(!state)return;
  clearTimeout(regularTimer);
  clearTimeout(podiumTimer);
  pieces=[];
  clearTimeout(estimateTimer);
  cancelAnimationFrame(estimateFrame);
  const active=!['start','lobby'].includes(state.phase);
  const was=document.activeElement?.id;
  const pos=document.activeElement?.selectionStart;
  document.body.dataset.phase=state.phase;
  document.body.classList.toggle('four',state.teams.length===4);
  document.body.classList.toggle('playing',active);
  header(active);controls();
  if(state.phase==='start'){joinOpen=false;previousIDs.clear();arrival();}
  else if(state.phase==='lobby')lobby();
  else if(state.phase==='rules')rules();
  else if(['question','reveal'].includes(state.phase))question();
  else ceremony();
  if(transition&&state.phase==='question'){
    const panel=$('.choices');
    panel?.classList.add('entering');
    if(panel)setTimeout(()=>panel.classList.remove('entering'),460);
  }
  if(!transition&&['estimate','teamname'].includes(was)){
    const input=document.getElementById(was);
    if(input){input.focus();input.setSelectionRange(pos,pos);}
  }
  if(transition)window.scrollTo(0,0);
  if(teamPad){viewport();numericPreview()}
  lastView=state.turn;
}
function modal(action){
  if(action==='issues'){
    dialog.innerHTML=`<h2 id="dialogtitle">Hinweise zum Import</h2>
      ${state.library.issues.map(x=>'<p><strong>'+esc(x.filename)+'</strong><br>'+esc(x.reason)+'</p>').join('')}
      <div class="tools">${button('cancel','Schließen',null,'primary')}</div>`;
    dialog.showModal();return;
  }
  const data={
    info:['Serienbonus','Für jede richtige Antwort gibt es 100 Punkte. Der Bonus gilt pro Frage und beginnt nach einem Fehler von vorn.','<div class="bonuses"><span>3 richtig<b>+20</b></span><span>4 richtig<b>+30</b></span><span>5 richtig<b>+40</b></span><span>Ab 6<b>+50</b></span></div><p>Im Schätzfinale zählt nur der Abstand.</p>'],
    repeat:['Frage wiederholen?','Die bisherigen Tipps und Punkte dieser Frage werden zurückgenommen. Alle Teams antworten neu.',''],
    restartQuiz:['Neue Runde starten?','Der bisherige Spielstand wird archiviert. Die neue Runde beginnt mit null Punkten.','','Neu starten'],
    reset:state.libraryGame?['Zurück zum Start?','Die Runde wird gespeichert. Du kannst sie über die Quiz-Auswahl fortsetzen.','','Speichern & zurück']:['Zurück zum Start?','Die laufende Runde wird beendet. Alle Teams und Punkte werden zurückgesetzt.','']
  }[action];
  dialog.innerHTML=`<h2 id="dialogtitle">${data[0]}</h2><p>${data[1]}</p>${data[2]}<div class="tools">${button('cancel',action==='info'?'Verstanden':'Abbrechen',null,'light')}${action!=='info'?button('do-'+action,data[3]||(action==='repeat'?'Wiederholen':'Zum Start'),null,'primary'):''}</div>`;
  dialog.showModal();
}
function action(a,b){
  if(state?.phase==='lobby'&&profileAction(a,b))return;
  if((host||screenMode)&&['project','full','settings'].includes(a)&&window.webkit?.messageHandlers?.quizmas){
    native(a);return;
  }
  if(host&&state.library){
    if(a==='addMenu'||a==='toggleQuizzes'){openNative(b);return;}
    if(a==='undo'){message('');native('undo');return;}
    if(a==='refresh'){act(a);return;}
    if(a==='issues'||a==='restartQuiz'||(a==='lobby'&&libChoice()?.status==='paused'))return modal(a==='issues'?a:'restartQuiz');
    if(a==='do-restartQuiz'){dialog.close();act('lobby',{id:state.library.selected,confirmed:true});return;}
    if(a==='lobby'||a==='resume'){act(a,{id:state.library.selected});return;}
  }
  if(a==='toggleJoin'&&host&&state.phase==='lobby'){
    joinOpen=!joinOpen;lobby();$('#teamname')?.focus();return;
  }
  if(a==='project'){
    if(popup&&!popup.closed){popup.focus();return;}
    popup=window.open('/leinwand','quizmas-beamer','popup,width=1200,height=675,resizable=yes');
    if(!popup)message('Bitte für diese Seite Pop-up-Fenster erlauben.');
    else message('Beamerfenster auf den zweiten Bildschirm ziehen und dort Vollbild wählen.');
    return;
  }
  if(a==='full'){
    const root=document.documentElement;
    try {
      const change=document.fullscreenElement||document.webkitFullscreenElement?
        (document.exitFullscreen||document.webkitExitFullscreen).call(document):
        (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
      change?.catch(()=>message('Vollbild im Browsermenü einschalten.'));
    }catch{message('Vollbild im Browsermenü einschalten.');}
    return;
  }
  if(a==='cancel'){dialog.close();return;}
  if(a==='sign'&&teamPad&&state.phase==='question'&&!state.paused&&!mine?.ready){
    const field=$('#estimate');if(!field)return;
    const changed=field.value.startsWith('-')?field.value.slice(1):'-'+field.value.replace(/^\+/,'');
    if(changed.length<=field.maxLength){field.value=changed;field.dispatchEvent(new Event('input',{bubbles:true}))}
    field.focus();return;
  }
  if(a.startsWith('do-')){dialog.close();act(a.slice(3));return;}
  if(a==='reset'&&['lobby','podium'].includes(state.phase)&&(!state.teams.length||state.phase==='podium')){act(a);return;}
  if(['info','repeat','reset'].includes(a))return modal(a);
  if(a==='try'){
    if(state.phase==='rules')for(const el of main.querySelectorAll('[data-a=try]')){
      el.classList.toggle('chosen',el===b);
      el.setAttribute('aria-pressed',String(el===b));
    }
    return;
  }
  if(a==='select'||a==='clear'){
    const q=state.q;
    if(!mine||state.phase!=='question'||state.paused||waiting||mine.ready)return;
    if(a==='clear')choice=[];
    else {
      const opt=q.optionen[Number(b.dataset.index)];
      if(q.format==='reihenfolge'){
        const values=choice||[];
        choice=values.includes(opt)?values.filter(s=>s!==opt):[...values,opt];
      }else choice=opt;
    }
    $('#answers').innerHTML=answerArea();
    $('[data-a=answer]').disabled=!valid();
    if(a==='select')document.querySelector('[data-index="'+b.dataset.index+'"]')?.focus({preventScroll:true});
    return;
  }
  if(a==='answer'){
    if(state.phase!=='question'||state.paused||waiting||!valid())return;
    if(ws.readyState!==1){message('Verbinde erneut …');return}
    waiting=true;
    $('[data-a=answer]').disabled=true;
    act(a,{value:state.q.format==='schaetzung'?parseEstimate():choice});return;
  }
  if(a==='kick')act(a,{id:Number(b.dataset.id)});
  else act(a);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');
  if(!b||b.disabled)return;
  action(b.dataset.a,b);
});
document.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='join' && nameDraft.trim())act('join',{name:nameDraft.trim(),avatar:suggestPortrait()});
});
document.addEventListener('input',e=>{
  if(e.target.id==='profileName')syncPortraits();
  if(e.target.id==='teamname')nameDraft=e.target.value;
  if(e.target.id==='estimate'){
    estimate=e.target.value;
    numericPreview();
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='profileName'&&!e.isComposing){e.preventDefault();profileAction('saveProfile');return}
  if(dialog.open||!state||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
  if(state.library&&e.target.id==='quizSelect'&&['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();if(!e.repeat)openNative(e.target);return;
  }
  if(e.target.matches('input,textarea,select')||e.target.isContentEditable){
    if(e.key==='Enter'&&e.target.id==='estimate'&&!e.repeat)action('answer');
    return;
  }
  if(state.phase==='rules'&&teamPad&&mine&&/^[1-4]$/.test(e.key)){
    e.preventDefault();
    if(!e.repeat)action('try',main.querySelectorAll('[data-a=try]')[Number(e.key)-1]);
    return;
  }
  if(state.phase==='question'&&mine&&!mine.ready&&!state.paused&&!waiting&&!e.shiftKey){
    if(state.q.format==='schaetzung'&&/^[0-9,-]$/.test(e.key)){
      const field=$('#estimate');
      if(field){
        e.preventDefault();
        field.focus({preventScroll:true});
        field.value=(field.value+e.key).slice(0,field.maxLength);
        field.dispatchEvent(new Event('input',{bubbles:true}));
      }
      return;
    }
    if(/^[1-4]$/.test(e.key)){
      const option=document.querySelector('.option[data-index="'+(Number(e.key)-1)+'"]:enabled');
      if(option){
        e.preventDefault();
        if(!e.repeat)action('select',option);
      }
      return;
    }
    if(e.key==='Enter'&&(e.target===document.body||e.target.matches('[data-a="answer"],[data-a="select"][aria-pressed="true"]'))){
      e.preventDefault();
      if(!e.repeat)action('answer');
      return;
    }
  }
  if(host && e.code==='Space' && ['rules','reveal','half','finale'].includes(state.phase)){
    e.preventDefault();if(!e.repeat && Date.now()-presentation>350&&!$('#foot [data-a="next"]')?.disabled)act('next');
  }
  if(e.key==='f' && screenMode)action('full');
});
window.render_game_to_text=()=>JSON.stringify({role,phase:state?.phase,question:state?.index+1,teams:state?.teams.map(t=>[t.name,t.ready]),paused:state?.paused});
let fade;
function wake(){
  document.body.classList.remove('idle');
  clearTimeout(fade);
  if(screenMode)fade=setTimeout(()=>document.body.classList.add('idle'),3000);
}
document.addEventListener('mousemove',wake);
document.addEventListener('touchstart',wake,{passive:true});
wake();
const canvas=$('#snow'),ctx=canvas.getContext('2d');
const lights=$('#lights'),lamp=lights.getContext('2d');
lights.width=1344;lights.height=756;
let lastLights=0,night=0,quiet=false,paintFrame=0,lightKey='';
function applyAtmosphere(){
  const effects=state?.effects||{};
  if(state)applyScenery(state.scenery);
  const signature=[state?.scenery,portraitScene.matches,state?.phase,state?.index,state?.total,effects.snow,effects.landscape,reduced.matches,document.hidden].join(':');
  if(signature===lightKey)return;
  lightKey=signature;
  cancelAnimationFrame(paintFrame);paintFrame=0;
  ctx.clearRect(0,0,w,h);
  document.body.classList.toggle('still',reduced.matches);
  quiet=['question','reveal'].includes(state?.phase);
  night=effects.landscape===false?0:Math.min(1,Math.max(0,(state?.index+1)/(state?.total||1)))||0;
  $('.scene').style.setProperty('--night',night);
  const show=design.fireworks,tall=show&&portraitScene.matches;
  const width=show?(tall?800:1600):1344,height=show?(tall?1600:900):756;
  if(lights.width!==width||lights.height!==height){lights.width=width;lights.height=height}
  lamp.clearRect(0,0,width,height);
  if(show||effects.landscape!==false)illuminate(performance.now());
  scheduleScene();
}
function scheduleScene(){
  if(quiet||document.hidden||reduced.matches||paintFrame||!state)return;
  if((design.snow&&state.effects?.snow!==false)||state.effects?.landscape!==false||pieces.length)paintFrame=requestAnimationFrame(paint);
}
portraitScene.addEventListener('change',applyAtmosphere);
systemMotion.addEventListener('change',applyAtmosphere);
document.addEventListener('visibilitychange',()=>{
  applyAtmosphere();
  if(document.hidden)return;
  updateTimer();
  if(state?.phase==='reveal'){
    if(state.q.format==='schaetzung'){clearTimeout(estimateTimer);stageEstimate()}
    else stageRegular();
  }
});
function illuminate(time){
  if(design.fireworks){
    lamp.clearRect(0,0,lights.width,lights.height);
    const still=reduced.matches||state?.effects?.landscape===false||quiet;
    const calm=!['start','lobby'].includes(state?.phase);
    lakeShow(lamp,portraitScene.matches,(Date.now()+diff)/1000,still,calm);
    return;
  }
  if(!design.lights)return;
  const seconds=reduced.matches||quiet?0:time/1000;
  lamp.clearRect(0,0,1344,756);
  for(const [type,list] of Object.entries(design.lights)){
    const house=type==='village',star=type==='star';
    list.forEach(([x,y],i)=>{
      const wave=(Math.sin(seconds*((house?.27:.43)+i%7*.086)+i*3.72)+1)/2;
      const size=house?16:star?9:i===0?24:8;
      lamp.globalAlpha=(quiet?.18:1)*(house?.18+night*.25+wave*.11:star?.08+wave**4*.55:.08+wave**3*.38);
      const glow=lamp.createRadialGradient(x,y,0,x,y,size);
      glow.addColorStop(0,house?'#ffb94d':'#fff2bb');glow.addColorStop(.23,'#ffd37799');glow.addColorStop(1,'#ffba5100');
      lamp.fillStyle=glow;lamp.fillRect(x-size,y-size,size*2,size*2);
      if(star){lamp.fillStyle='#fffbd7';lamp.fillRect(x-.65,y-3,1.3,6);lamp.fillRect(x-3,y-.65,6,1.3)}
    });
  }
  lamp.globalAlpha=1;
}
let flakes=[],pieces=[],w,h,prev=0;
function resize(){
  w=canvas.width=innerWidth;h=canvas.height=innerHeight;
  flakes=Array.from({length:Math.ceil(w*h/12600)},(_,i)=>{
    const layer=i%3;
    return {x:Math.random()*w,y:Math.random()*h,r:.4+layer*.53+Math.random()*.57,s:5+layer*6+Math.random()*6,layer};
  });
}
resize();window.addEventListener('resize',resize);
function confetti(delay){
  const at=performance.now()+delay;
  pieces=Array.from({length:200},(_,i)=>({x:Math.random()*w,y:-20-Math.random()*h*.65,v:120+Math.random()*190,spin:Math.random()*8,at,color:['#fbe5a5','#bc5361','#d2b06e','#95cbaa','#fffbdf'][i%5]}));
  scheduleScene();
}
function paint(now){
  paintFrame=0;
  if(quiet||reduced.matches||document.hidden)return;
  const fire=design.fireworks&&['start','lobby'].includes(state.phase);
  const interval=fire?32:(!design.snow||state.effects?.snow===false)&&!pieces.length?110:32;
  if(now-prev<interval){scheduleScene();return}
  const dt=Math.min(.08,(now-prev)/1000);prev=now;
  ctx.clearRect(0,0,w,h);
  if(reduced.matches)return;
  if(state&&!quiet&&state.effects?.landscape!==false&&(fire||now-lastLights>100)){illuminate(now);lastLights=now}
  if(design.snow&&state?.effects?.snow!==false&&['start','lobby','rules','podium','finale','half'].includes(state?.phase)){
    for(const f of flakes){
      ctx.fillStyle=['#fff9e448','#fff9e46c','#fff9e48c'][f.layer];
      f.y+=dt*f.s;f.x+=Math.sin(now/2400+f.y/92)*dt*(2+f.layer*2);
      if(f.y>h){f.x=Math.random()*w;f.y=-4;}
      ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();
    }
  }
  if(state?.phase==='podium'){
    pieces=pieces.filter(p=>p.y<=h+10);
    for(const p of pieces){
      if(p.at>now||p.y>h+10)continue;
      p.y+=p.v*dt;p.x+=Math.sin(now/500+p.spin)*dt*60;
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.spin+now/420);ctx.fillStyle=p.color;
      ctx.fillRect(-4,-6,Math.cos(now/193+p.spin)*9,12);ctx.restore();
    }
  }
  scheduleScene();
}
connect();

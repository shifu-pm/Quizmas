'use strict';
const el=s=>document.querySelector(s);
const dialog=el('dialog'),primary=el('#primary'),pause=el('#pause'),repeat=el('#repeat');
let scan=location.hash.slice(1),session='',socket,state,offset=0,pending=false,locked=0;
let retryTimer,watchdog,closed=false,confirming='',feedbackUntil=0;
if(scan)history.replaceState(null,'',location.pathname);
try{
  if(scan)sessionStorage.removeItem('quizmas.remote');
  else session=sessionStorage.getItem('quizmas.remote')||'';
}catch{}
function text(selector,value){
  const node=el(selector);
  if(node.textContent!==String(value))node.textContent=value;
}
function dial(value,unit,word=false,fraction=1){
  text('#value',value);text('#unit',unit);
  el('#value').classList.toggle('word',word);
  el('#ring').style.strokeDashoffset=100*(1-Math.min(1,Math.max(0,fraction)));
}
function notice(status,value,summary){
  state=null;pending=false;dialog.close();
  document.body.dataset.connected='false';document.body.dataset.phase='waiting';
  primary.hidden=pause.hidden=repeat.hidden=el('#more').hidden=true;
  text('#connection',status);text('#progress','Fernbedienung');dial(value,'',true);text('#summary',summary);
}
function paint(){
  if(!state)return;
  const s=state,now=Date.now()+offset,wait=Math.max(0,s.unlock-now);
  const busy=pending||Date.now()<locked||now<s.nextTap||wait>0;
  const active=s.phase==='question',reveal=s.phase==='reveal';
  document.body.dataset.phase=s.phase;document.body.dataset.connected='true';
  text('#connection','Verbunden');
  text('#progress',active||reveal?'Frage '+s.number+' von '+s.total:'Fernbedienung');
  let info='';
  if(active){
    const ms=Math.max(0,s.paused?s.left:s.end-now);
    dial(Math.ceil(ms/1000),s.paused?'Pause':'Sekunden',false,ms/s.duration);
    info=s.ready+' von '+s.count+' abgegeben';
  }else if(s.phase==='lobby'){
    dial(s.connected,s.connected===1?'Team online':'Teams online');
    info=s.connected<s.count?(s.count-s.connected)+' offline':s.count?'Bereit für den Start':'Warte auf Teams';
  }else{
    const title={start:'Quizmas',rules:'Regeln',half:'Halbzeit',finale:'Finale',podium:'Podium',reveal:'Auflösung'}[s.phase];
    dial(title,'',true);
    info=wait?'Noch '+Math.ceil(wait/1000)+' s':s.phase==='start'?'Fragesatz am Mac wählen':s.phase==='podium'?'Quiz beendet':s.phase==='rules'?s.total+' Fragen':'Bereit zum Weitergehen';
  }
  text('#summary',Date.now()<feedbackUntil?'Bitte noch einmal tippen':info);
  primary.hidden=false;primary.disabled=busy||!s.primary;
  text('#primary span',wait?'Bitte warten':s.label);
  pause.hidden=!active;pause.disabled=busy;
  text('#pause span',s.paused?'Fortsetzen':'Pause');
  el('#pause path').setAttribute('d',s.paused?'M6 4l13 8-13 8Z':'M8 5v14M16 5v14');
  repeat.hidden=!['question','reveal','half','finale'].includes(s.phase);repeat.disabled=busy;
  el('#more').hidden=['start','podium'].includes(s.phase);el('#more').disabled=busy;
}
function connect(){
  clearTimeout(retryTimer);clearTimeout(watchdog);
  if(closed)return;
  const old=socket;socket=null;old?.close();
  if(!scan&&!session){notice('Nicht verbunden','Quizmas','Am Mac „Quizmas → Fernbedienung verbinden“ öffnen und den QR-Code scannen.');return}
  notice('Verbinde …','Quizmas','Verbindung zum Mac wird aufgebaut.');
  const ws=socket=new WebSocket('ws://'+location.hostname+':'+el('meta[name=spielport]').content);
  function monitor(){
    clearTimeout(watchdog);
    watchdog=setTimeout(()=>{if(socket===ws)connect()},15500);
  }
  monitor();
  ws.onopen=()=>{
    if(ws!==socket)return;
    ws.send(JSON.stringify({action:'hello',role:'remote',...(session?{session}:{scan})}));
  };
  ws.onmessage=event=>{
    if(ws!==socket)return;
    monitor();
    const m=JSON.parse(event.data);
    if(m.ping){ws.send('{"pong":true}');return}
    if(m.ended){
      closed=true;clearTimeout(watchdog);ws.close();
      try{sessionStorage.removeItem('quizmas.remote')}catch{}
      notice('Nicht verbunden','Quizmas','Verbindung beendet. Am Mac einen neuen QR-Code öffnen und scannen.');return;
    }
    if(m.comparison){
      scan='';notice('Bestätigung ausstehend',m.comparison,'Vergleiche die Zahl und bestätige am Mac mit „Verbinden“.');return;
    }
    if(m.paired){
      session=m.paired;scan='';
      try{sessionStorage.setItem('quizmas.remote',session)}catch{}
      return;
    }
    if(m.scenery)applyScenery(m.scenery);
    if(!m.phase)return;
    if(state?.turn!==m.turn||state?.paused!==m.paused)dialog.close();
    offset=m.now-Date.now();state=m;pending=false;feedbackUntil=m.retry?Date.now()+1300:0;paint();
  };
  ws.onclose=()=>{
    if(socket!==ws||closed)return;
    clearTimeout(watchdog);
    notice('Getrennt','Quizmas','Verbindung wird wiederhergestellt …');
    retryTimer=setTimeout(connect,1100);
  };
}
function send(action,confirmed=false){
  if(!state||pending||Date.now()<locked||socket?.readyState!==1||!action)return;
  pending=true;locked=Date.now()+750;paint();
  socket.send(JSON.stringify({action,turn:state.turn,paused:state.paused,confirmed}));
  setTimeout(()=>{if(pending)connect()},4500);
}
function ask(action){
  confirming=action;
  const again=action==='repeat',end=state.phase==='podium';
  text('#title',again?'Frage wiederholen?':'Zurück zum Start?');
  text('#detail',again?'Tipps und Punkte dieser Frage werden zurückgenommen. Alle antworten neu.':end?'Die Siegerehrung wird geschlossen.':'Die Runde wird gespeichert. Am Mac kannst du sie später fortsetzen.');
  text('#confirm',again?'Wiederholen':end?'Zum Start':'Speichern & zurück');
  dialog.showModal();el('#cancel').focus();
}
primary.onclick=()=>state.primary==='reset'?ask('reset'):send(state.primary);
pause.onclick=()=>send('pause');
repeat.onclick=()=>ask('repeat');
el('#more').onclick=()=>ask('reset');
el('#cancel').onclick=()=>dialog.close();
el('#confirm').onclick=()=>{dialog.close();send(confirming,true)};
setInterval(paint,150);
function wake(){
  if(closed||document.hidden||(!session&&!scan))return;
  if(session)connect();
  else if(!socket||socket.readyState>1)connect();
}
document.addEventListener('visibilitychange',wake);
window.addEventListener('pageshow',e=>{if(e.persisted)wake()});
window.addEventListener('online',wake);
connect();

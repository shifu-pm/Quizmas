// Private to JavaScriptCore, never served to a browser.
let round=null, carried=[];
function invoke(command, payload) {
  try {
    const p=JSON.parse(payload);
    let result=null;
    switch(command) {
      case 'check': {
        validate(p);
        result=p.map(q=>[q.thema,q.format,q.frage,q.optionen??[],q.loesung,q.einheit??null]);
        break;
      }
      case 'begin': {
        const g=new Game(p.questions,false,p.saved);
        if(p.saved)g.change(g.s.phase);
        else {
          Object.assign(g.s,p.settings);
          g.act({host:true,key:'host'},{action:'lobby',turn:g.s.turn});
          for(const team of carried) {
            g.add(team.key,team.name,false,team.avatar);
            g.s.teams[g.s.teams.length-1].id=team.id;
          }
        }
        round=g;carried=[];break;
      }
      case 'clear': carried=[];break;
      case 'home':
        carried=p.carry?round.s.teams.map(({key,name,id,avatar})=>({key,name,id,avatar})):[];
        result=carried.length;round=null;break;
      case 'save': result={...round.s,savedAt:Date.now()};break;
      case 'pause':
        if(!round.expire()&&round.s.phase==='question'&&!round.s.paused)
          round.act({host:true,key:'host'},{action:'pause',turn:round.s.turn});
        break;
      case 'expire': result=round.expire();break;
      case 'act':
        if(p.message.action==='start'&&round.s.teams.some(t=>!p.online.includes(t.key)))
          throw Error('Ein Team ist nicht verbunden. Bitte neu verbinden oder entfernen.');
        if(p.message.action==='reset')throw Error('Aktion nicht möglich.');
        round.act({key:p.key,host:p.key==='host'},p.message);break;
      case 'view':
        result=round.view(p.key,k=>p.online.includes(k));
        if(p.key==='host')result.libraryGame=true;
        break;
    }
    return JSON.stringify({result});
  } catch(e) {
    const message=command==='check'&&!e.message.startsWith('Bitte Frage')?'Katalogformat prüfen.':e.message;
    return JSON.stringify({error:message});
  }
}

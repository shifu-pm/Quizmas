import {randomUUID} from 'node:crypto';

function check(ok, message = 'Dieser Schritt ist gerade nicht möglich.') {
  if (!ok) throw new Error(message);
}
export const bonus = count => count < 3 ? 0 : Math.min(50, (count - 1) * 10);
const number = x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= Number.MAX_SAFE_INTEGER;
const text = x => typeof x === 'string' && x.trim().length > 0;
const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const seats=[0,1,2,3];
const portraits=Array.from({length:16},(_,i)=>i);
const estimateAwards=[[],[],[150,0],[150,75,0],[150,100,50,0]];
export function validate(qs) {
  check(Array.isArray(qs) && qs.length > 1,'Der Katalog muss mehrere Fragen enthalten.');
  let estimates = false;
  const ids = new Set();
  qs.forEach((q,i) => {
    const msg = 'Bitte Frage '+(i+1)+' prüfen: ';
    check(text(q?.frage) && text(q.thema) && q.id != null && !ids.has(String(q.id)), msg+'Titel, Thema oder ID.');
    ids.add(String(q.id));
    check(['auswahl','flagge','bild','wahr_falsch','reihenfolge','schaetzung'].includes(q.format), msg+'unbekanntes Format.');
    const est = q.format === 'schaetzung';
    check(!estimates || est, msg+'Schätzfragen müssen am Ende stehen.');
    estimates ||= est;
    check(!['flagge','bild'].includes(q.format) || text(q.bild), msg+'Bild fehlt.');
    if (est) check(number(q.loesung) && text(q.einheit), msg+'Zahl oder Einheit fehlt.');
    else {
      const o = q.optionen, n = q.format === 'wahr_falsch' ? 2 : 4;
      check(Array.isArray(o) && o.length === n && o.every(text) && new Set(o).size === n, msg+'Antwortmöglichkeiten prüfen.');
      if(q.format === 'reihenfolge') check(Array.isArray(q.loesung) && equal([...o].sort(),[...q.loesung].sort()),msg+'Sortierung prüfen.');
      else check(o.includes(q.loesung),msg+'Lösung nicht in Antwortliste.');
    }
  });
  return qs;
}

export class Game {
  constructor(catalog, isTest=true, saved=null) {
    this.qs=validate(catalog);
    this.test=isTest;
    this.finalAt=catalog.findIndex(q=>q.format==='schaetzung');
    this.firstOrder=catalog.findIndex(q=>q.format==='reihenfolge');
    this.half=Math.floor(catalog.length/2);
    this.reset(true);
    if(saved) {
      this.s=saved;
      // Older rounds used the seat as portrait. Keep that artwork on resume.
      const used=new Set();
      for(const t of this.s.teams){
        const wanted=t.avatar??t.id;
        t.avatar=portraits.includes(wanted)&&!used.has(wanted)?wanted:portraits.find(n=>!used.has(n));
        used.add(t.avatar);
      }
      if(this.s.phase==='question' && !this.s.paused) {
        this.s.left=Math.max(1000,this.s.end-(saved.savedAt || Date.now()));
        this.s.paused=true;
      }
    }
  }
  reset(enabled) {
    this.s={phase:'start',teams:[],index:-1,enabled,turn:randomUUID(),paused:false};
  }
  get q() { return this.qs[this.s.index]; }
  change(phase) {
    this.s.phase=phase;
    this.s.turn=randomUUID();
  }
  profile(raw,wanted,except=null) {
    const s=this.s;
    check(s.phase==='lobby','Die Lobby ist nicht mehr offen.');
    const name=typeof raw==='string'?raw.replace(/\s+/g,' ').trim():'';
    check(name.length>=1 && name.length<=20,'Bitte 1 bis 20 Zeichen verwenden.');
    const others=s.teams.filter(t=>t!==except);
    check(!others.some(t=>t.name.toLowerCase()===name.toLowerCase()),'Der Name ist schon vergeben.');
    const free=portraits.filter(n=>!others.some(t=>t.avatar===n));
    const avatar=wanted===undefined?(except?.avatar??free[Math.floor(Math.random()*free.length)]):wanted;
    check(free.includes(avatar),'Diese Figur ist nicht mehr frei. Bitte eine andere wählen.');
    return {name,avatar};
  }
  add(key,raw,bot=false,avatar) {
    const s=this.s;
    check(s.teams.length<seats.length,'Alle Plätze sind belegt.');
    check(!s.teams.some(t=>t.key===key),'Ihr seid schon dabei.');
    const id=seats.find(i=>!s.teams.some(t=>t.id===i));
    s.teams.push({key,id,...this.profile(raw,avatar),bot,points:0,count:0});
  }
  ask(index,now) {
    const s=this.s;
    s.index=index;
    this.change('question');
    s.paused=false;
    s.before=s.teams.map(t=>({points:t.points,count:t.count}));
    s.duration=1000*(this.q.format==='schaetzung'?(s.estimateSeconds??60):(s.seconds??45));
    s.end=now+s.duration;
    for(const t of s.teams) {
      t.tip=null; t.award=0; t.extra=0;
      if(t.bot) {
        const q=this.q;
        t.tip=q.format==='schaetzung'?Math.round(q.loesung*1.17+1):
          q.format==='reihenfolge'?q.optionen:q.optionen[(index*3+1)%q.optionen.length];
      }
    }
  }
  reveal(now=Date.now()) {
    const {s,q}=this;
    check(s.phase==='question');
    const est=q.format==='schaetzung';
    const distance=t=>Math.abs(t.tip-q.loesung);
    for (const t of s.teams) {
      if(est) {
        // A solo estimate has a distance, but no other team to rank it against.
        if(t.tip!=null && s.teams.length>1) {
          const rank=s.teams.filter(o=>o.tip!=null && distance(o)<distance(t)-Number.EPSILON*Math.max(1,Math.abs(q.loesung))).length;
          t.award=estimateAwards[s.teams.length][rank];
        }
        t.count=0;
      } else if(equal(t.tip,q.loesung)) {
        t.count++;
        t.extra=s.enabled ? bonus(t.count) : 0;
        t.award=100+t.extra;
      } else t.count=0;
      t.points+=t.award;
    }
    this.change('reveal');
    s.revealedAt=now;
    s.paused=false;
  }
  expire(now=Date.now()) {
    if(this.s.phase==='question' && !this.s.paused && now>=this.s.end) {this.reveal(now);return true;}
    return false;
  }
  act(who,m,now=Date.now()) {
    const {s,q}=this, {key,host}=who;
    check(m.turn===s.turn,'Diese Runde ist bereits vorbei.');
    const t=s.teams.find(x=>x.key===key);
    if (m.action==='join') {check(key);return this.add(key,m.name,false,m.avatar);}
    if (m.action==='profile') {check(t);Object.assign(t,this.profile(m.name,m.avatar,t));return;}
    if (m.action==='answer') {
      check(s.phase==='question' && !s.paused && now<s.end && t && t.tip==null,'Abgabe nicht mehr möglich.');
      const a=m.value;
      if(q.format==='schaetzung') check(number(a),'Bitte eine gültige Zahl eingeben.');
      else if(q.format==='reihenfolge') check(Array.isArray(a) && equal([...a].sort(),[...q.optionen].sort()),'Bitte alle vier Antworten ordnen.');
      else check(q.optionen.includes(a),'Ungültige Auswahl.');
      t.tip=a;
      if(s.teams.every(x=>x.tip!=null)) this.reveal(now);
      return;
    }
    if(m.action==='leave') {check(t && s.phase==='lobby');s.teams=s.teams.filter(x=>x!==t);return;}
    check(host,'Nur am Hauptgerät möglich.');
    switch (m.action) {
      case 'bonus': check(['start','lobby'].includes(s.phase));s.enabled=!s.enabled;break;
      case 'lobby': check(s.phase==='start');this.change('lobby');break;
      case 'bot': check(this.test && s.teams.length===1 && t); this.add('bot','Wintergäste',true);break;
      case 'kick': check(s.phase==='lobby');s.teams=s.teams.filter(x=>x.id!==m.id);break;
      case 'start': check(s.phase==='lobby' && s.teams.some(t=>!t.bot),'Melde mindestens ein Team an.');this.change('rules');break;
      case 'pause':
        check(s.phase==='question');
        if(!s.paused) s.left=Math.max(0,s.end-now);
        else s.end=now+s.left;
        s.paused=!s.paused; break;
      case 'repeat':
        check(['reveal','question','half','finale'].includes(s.phase));
        s.teams.forEach((x,i)=>Object.assign(x,s.before[i]));
        this.ask(s.index,now);break;
      case 'next':
        if(s.phase==='rules'){this.ask(0,now);break;}
        check(['reveal','half','finale'].includes(s.phase));
        if(s.index+1===this.qs.length) {
          this.change('podium');
          s.podiumAt=now;
        }
        else if(s.phase==='reveal' && s.index+1===this.half) this.change('half');
        else if(s.phase!=='finale' && s.index+1===this.finalAt) this.change('finale');
        else this.ask(s.index+1,now);
        break;
      case 'reset':this.reset(s.enabled);break;
      default: throw Error('Unbekannte Aktion.');
    }
  }
  view(key,connected=()=>true,now=Date.now()) {
    const {s,q}=this;
    const reveal=s.phase==='reveal';
    const scores=['half','podium'].includes(s.phase);
    const out={phase:s.phase,turn:s.turn,enabled:s.enabled,index:s.index,total:this.qs.length,
      seconds:s.seconds??45,estimateSeconds:s.estimateSeconds??60,
      finalAt:this.finalAt,half:this.half,test:this.test,now,maxTeams:seats.length,
      ...(s.phase==='finale'?{estimateAwards:estimateAwards[s.teams.length]}:{}),
      teams:s.teams.map(t=>({id:t.id,avatar:t.avatar,name:t.name,bot:t.bot,mine:t.key===key,online:t.bot||connected(t.key),
        ready:t.tip!=null,...(scores?{points:t.points}:{}),
        ...(reveal?{tip:t.tip,award:t.award}:t.key===key?{tip:t.tip}:{}),
        ...(reveal&&t.key===key&&s.enabled&&q.format!=='schaetzung'&&t.count>0
          ?{streak:t.count,extra:t.extra}:{})}))};
    if(s.phase==='question'||reveal) {
      if(reveal)out.revealedAt=s.revealedAt;
      out.q={thema:q.thema,format:q.format,frage:q.frage,optionen:q.optionen,einheit:q.einheit,
        bild:q.bild?'/motiv/'+s.index:null,...(reveal?{loesung:q.loesung}:{})};
      if(!reveal && s.index===this.firstOrder)out.q.firstOrder=true;
      out.paused=s.paused;out.end=s.end;out.duration=s.duration;out.left=s.left;
    }
    if(s.phase==='podium')out.podiumAt=s.podiumAt;
    return out;
  }
}

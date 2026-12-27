import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,bonus,validate} from '../Engine/spiel.mjs';
import {readFileSync} from 'node:fs';

const qs=JSON.parse(readFileSync(new URL('./Fixture/Fragenkatalog.json',import.meta.url),'utf8'));
const host={host:true,key:'host'}, team={key:'b'}, third={key:'c'};
for(const n of [1,2,3,4])test('Komplette Probe mit '+n+' Team(s), variablen Längen und erneutem Laden',()=>{
  for(const length of [2,3,10,25,50,101,500]){
    let list=Array.from({length},(_,i)=>({...qs[i===length-1?qs.length-1:i%4],id:String(i)}));
    const players=Array.from({length:n},(_,i)=>({key:'t'+i}));
    let g=new Game(list,false),halves=0,asked=0;
    send(g,'lobby');
    players.forEach((p,i)=>send(g,'join',p,{name:'T'+i,avatar:15-i}));
    send(g,'start');
    while(g.s.phase!=='podium'){
      if(g.s.phase==='half')halves++;
      if(g.s.phase!=='question'){send(g,'next');continue}
      const i=g.s.index;
      assert.equal(i,asked++);
      if(i===0){send(g,'pause');g=new Game(list,false,structuredClone(g.s));send(g,'pause')}
      players.forEach((p,j)=>{
        const value=list[i].loesung;
        guess(g,value,p);
        if(j===0&&n>1)assert.throws(()=>guess(g,value,p));
      });
      assert.equal(g.s.phase,'reveal');
      const score=g.s.teams[0].points;
      if(i===0){
        send(g,'repeat');
        for(const p of players)guess(g,list[i].loesung,p);
        assert.equal(g.s.teams[0].points,score);
      }
    }
    assert.equal(halves,1);assert.equal(asked,length);
    assert.equal(new Set(g.s.teams.map(t=>t.points)).size,1);
    assert.deepEqual(g.s.teams.map(t=>t.avatar),players.map((p,i)=>15-i));
  }
});
function send(g,cmd,who=host,v={},time=1000){g.act(who,{action:cmd,turn:g.s.turn,...v},time);}
function setup(list=qs,enabled=true,n=2){
  const g=new Game(list);
  if(!enabled)send(g,'bonus');
  send(g,'lobby');
  [host,team,third].slice(0,n).forEach(w=>send(g,'join',w,{name:w.key}));
  send(g,'start');send(g,'next');return g;
}
function guess(g,value,who=host){send(g,'answer',who,{value});}
test('Avatare: gleichzeitige Vergabe, Profilwechsel, Freigabe und Sperre ab Start',()=>{
  const g=new Game(qs);send(g,'lobby');
  send(g,'join',team,{name:'A',avatar:15});
  for(const avatar of [15,-1,16,1.1,'1',null])assert.throws(()=>send(g,'join',third,{name:'B',avatar}));
  send(g,'join',third,{name:'B',avatar:8});
  assert.throws(()=>send(g,'profile',third,{name:'C',avatar:15}));
  assert.throws(()=>send(g,'profile',third,{name:'a',avatar:9}));
  assert.equal(g.s.teams[1].name,'B');
  send(g,'profile',team,{name:'C',avatar:10});
  const save=new Game(qs,true,structuredClone(g.s));
  assert.deepEqual(save.view(team.key).teams.map(t=>t.avatar),[10,8]);
  send(g,'leave',team);send(g,'join',host,{name:'D',avatar:10});
  assert.equal(g.s.teams[0].id,1);assert.equal(g.s.teams[1].id,0);
  send(g,'start');assert.throws(()=>send(g,'profile',third,{name:'E',avatar:15}));
  const legacy=structuredClone(g.s);legacy.teams.forEach(t=>delete t.avatar);
  assert.deepEqual(new Game(qs,true,legacy).view(null).teams.map(t=>t.avatar),[1,0]);
});
test('Regeln: keine Frage, Uhr oder Abgabe, Start nur durch die Spielleitung',()=>{
  for(const enabled of [true,false]){
    const g=new Game(qs);
    if(!enabled)send(g,'bonus');
    send(g,'lobby');send(g,'join',team,{name:'Handy'});send(g,'start');
    const saved=new Game(qs,true,structuredClone(g.s));
    for(const key of [host.key,team.key,null]){
      const v=saved.view(key);
      assert.equal(v.phase,'rules');assert.equal(v.index,-1);assert.equal(v.enabled,enabled);
      assert.ok(!('q' in v)&&!('end' in v)&&!('duration' in v));
      assert.ok(v.teams.every(t=>!t.ready&&!('points' in t)));
    }
    assert.equal(saved.expire(300000),false);
    assert.throws(()=>send(saved,'next',team));
    assert.throws(()=>send(saved,'repeat'));
    assert.throws(()=>guess(saved,1,team));
    const turn=saved.s.turn;
    send(saved,'next',host,{},300000);
    assert.equal(saved.s.phase,'question');assert.equal(saved.s.index,0);
    assert.equal(saved.s.end,345000);assert.equal(saved.s.teams[0].tip,null);
    assert.throws(()=>saved.act(host,{action:'next',turn},300001));
  }
});
test('Reguläre Auflösung: gleicher Start bei Abgabe, Wiederverbindung und Zeitablauf',()=>{
  const g=setup();
  guess(g,g.q.loesung);
  assert.equal(g.view(null).revealedAt,undefined);
  assert.equal(g.view(null).teams[0].tip,undefined);
  send(g,'answer',team,{value:g.q.loesung},4200);
  for(const key of [host.key,team.key,null])assert.equal(g.view(key,()=>true,5400).revealedAt,4200);
  const resumed=new Game(g.qs,true,structuredClone(g.s));
  assert.equal(resumed.view(null).revealedAt,4200);
  send(g,'repeat',host,{},8000);
  assert.equal(g.view(null).revealedAt,undefined);
  assert.equal(g.view(null).q.loesung,undefined);
  assert.ok(g.expire(53000));
  assert.equal(g.view(null).revealedAt,53000);
  assert.ok(g.view(null).teams.every(t=>!t.ready&&t.award===0));
});
test('Schätzanimation: gemeinsamer Start für alle Ansichten, Wiederholung und Zeitablauf',()=>{
  const g=setup([qs[8],qs[9]]);
  guess(g,0);
  assert.equal(g.view(host.key).revealedAt,undefined);
  assert.equal(g.view(team.key).teams[0].tip,undefined);
  assert.equal(g.view(null).q.loesung,undefined);
  send(g,'answer',team,{value:-1},2700);
  for(const key of [host.key,team.key,null])assert.equal(g.view(key,()=>true,3500).revealedAt,2700);
  const resumed=new Game(g.qs,true,structuredClone(g.s));
  assert.equal(resumed.view(null).revealedAt,2700);
  send(g,'repeat',host,{},8500);
  assert.equal(g.view(null).revealedAt,undefined);
  assert.ok(g.expire(68500));
  assert.equal(g.view(null).revealedAt,68500);
  assert.ok(g.view(null).teams.every(t=>!t.ready && t.award===0));
});
test('Vier Handys, Mac nur als Host: vier Plätze, private Tipps, Wiederholung, Ränge und Gleichstand',()=>{
  const g=new Game([qs[0],qs[1],qs[8],qs[9]],false);
  const phones=['p0','p1','p2','p3'].map(key=>({key}));
  send(g,'lobby');
  assert.equal(g.view(host.key).maxTeams,4);
  phones.forEach(p=>send(g,'join',p,{name:p.key}));
  assert.throws(()=>send(g,'join',host,{name:'Mac'}),/belegt/);
  send(g,'leave',phones[1]);send(g,'join',phones[1],{name:'Retour'});
  assert.deepEqual(g.view(null).teams.map(t=>t.id),[0,2,3,1]);
  send(g,'start');send(g,'next');assert.throws(()=>guess(g,g.q.loesung));
  for(const p of phones.slice(0,3))guess(g,g.q.loesung,p);
  const v=g.view(host.key);
  assert.equal(v.phase,'question');
  assert.ok(!('loesung' in v.q)&&v.teams.every(t=>!t.mine&&!('tip' in t)&&!('points' in t)));
  guess(g,g.q.loesung,phones[3]);
  assert.equal(g.s.phase,'reveal');
  send(g,'next');for(const p of phones)guess(g,g.q.loesung,p);
  send(g,'next');assert.deepEqual(g.view(null).teams.map(t=>t.points),[200,200,200,200]);
  send(g,'next');assert.deepEqual(g.view(null).estimateAwards,[150,100,50,0]);
  send(g,'next');
  const awards=()=>phones.map(p=>g.view(p.key).teams.find(t=>t.mine).award);
  const submit=ds=>ds.forEach((d,i)=>guess(g,g.q.loesung+d,phones[i]));
  submit([4,-1,2,-3]);assert.deepEqual(awards(),[0,150,100,50]);
  send(g,'repeat');submit([3,-1,1,5]);assert.deepEqual(awards(),[50,150,150,0]);
  send(g,'next');submit([0,1,2]);g.expire(g.s.end);assert.deepEqual(awards(),[150,100,50,0]);
  send(g,'next');assert.equal(g.s.phase,'podium');
  assert.deepEqual(g.view(null).teams.map(t=>t.points),[400,400,200,450]);
});
test('Ein Smartphone genügt, der Mac moderiert ohne mitzuspielen',()=>{
  for(const demo of [false,true]){
    const g=new Game([qs[0],qs[1],qs[8],qs[9]],demo);
    send(g,'lobby');
    assert.throws(()=>send(g,'start'));
    send(g,'join',team,{name:'Handy'});
    assert.throws(()=>send(g,'start',team));
    send(g,'start');send(g,'next');
    assert.equal(g.view(host.key).teams.some(t=>t.mine),false);
    assert.throws(()=>guess(g,g.q.loesung));
    assert.ok(!('loesung' in g.view(host.key).q));
    guess(g,g.q.loesung,team);
    assert.equal(g.s.phase,'reveal');
    assert.equal(g.s.teams[0].award,100);
    send(g,'repeat');guess(g,g.q.loesung,team);
    send(g,'next');guess(g,g.q.loesung,team);
    send(g,'next');assert.equal(g.s.phase,'half');
    assert.deepEqual(g.view(null).teams.map(t=>t.points),[200]);
    send(g,'next');assert.equal(g.s.phase,'finale');
    send(g,'next');guess(g,4,team);
    assert.equal(g.s.teams[0].award,0);
    send(g,'next');assert.ok(g.expire(g.s.end));
    assert.equal(g.s.teams[0].tip,null);
    send(g,'next');assert.equal(g.s.phase,'podium');
    assert.deepEqual(g.view(null).teams.map(t=>t.points),[200]);
  }
});
test('Kein Start mit Testgegner allein, nach Entfernen des Mac-Teams bleibt das Handy spielbar',()=>{
  const g=new Game(qs);
  send(g,'lobby');send(g,'join',host,{name:'Mac'});send(g,'bot');
  send(g,'kick',host,{id:0});assert.throws(()=>send(g,'start'));
  send(g,'kick',host,{id:1});
  send(g,'join',host,{name:'Mac'});send(g,'join',team,{name:'Handy'});
  send(g,'kick',host,{id:0});send(g,'start');send(g,'next');
  assert.equal(g.view(team.key).teams[0].mine,true);
  guess(g,g.q.loesung,team);assert.equal(g.s.phase,'reveal');
});
test('Bonus ab 3, Deckel, Aus, nach Fehler wieder ab 1',()=>{
  assert.deepEqual([1,2,3,4,5,6,7,99].map(bonus),[0,0,20,30,40,50,50,50]);
  for(const enabled of [false,true]){
    const g=setup(qs,enabled);
    for(let i=0;i<8;i++){
      guess(g,i===6?g.q.optionen[0]:g.q.loesung);
      guess(g,g.q.loesung,team);
      assert.equal(g.s.teams[0].award,i===6?0:100+(enabled&&i<6?bonus(i+1):0));
      assert.equal(g.s.teams[1].award,100+(enabled?bonus(i+1):0));
      send(g,'next'); if(g.s.phase==='half')send(g,'next');
    }
    assert.equal(g.s.phase,'finale');
  }
});
test('Persönliche Serie: nur eigene Auflösung, Bonusgrenze, Wiederholen und Zeitablauf',()=>{
  const g=setup();
  const own=(key=team.key)=>g.view(key).teams.find(t=>t.mine);
  const hidden=key=>g.view(key).teams.every(t=>!('streak' in t)&&!('extra' in t));
  for(let n=1;n<=7;n++){
    guess(g,g.q.loesung,team);
    assert.ok(hidden(team.key));
    guess(g,g.q.loesung);
    assert.ok(hidden(null)&&hidden('spectator'));
    for(const key of [team.key,host.key]){
      assert.equal(own(key).streak,n);
      assert.equal(own(key).extra,bonus(n));
      assert.ok(g.view(key).teams.filter(t=>!t.mine).every(t=>!('streak' in t)&&!('extra' in t)));
    }
    if(n===4){
      const saved=new Game(qs,true,structuredClone(g.s));
      assert.equal(saved.view(team.key).teams.find(t=>t.mine).streak,4);
      send(g,'repeat');assert.ok(hidden(team.key));
      guess(g,g.q.loesung);guess(g,g.q.loesung,team);
      assert.equal(own().streak,4);
    }
    send(g,'next');
    if(g.s.phase==='half'){assert.ok(hidden(team.key));send(g,'next');}
  }
  guess(g,g.q.loesung);
  g.expire(g.s.end);
  assert.equal(own(host.key).streak,8);
  assert.ok(hidden(team.key));
  send(g,'next');send(g,'next');
  guess(g,g.q.loesung);guess(g,g.q.loesung,team);
  assert.ok(hidden(host.key)&&hidden(team.key));
});
test('Keine Serienanzeige nach einem Fehler oder bei abgeschaltetem Bonus',()=>{
  for(const enabled of [true,false]){
    const g=setup(qs,enabled);
    for(let i=0;i<4;i++){
      guess(g,i===2?g.q.optionen.find(a=>a!==g.q.loesung):g.q.loesung);
      guess(g,g.q.loesung,team);
      const mine=g.view(host.key).teams[0];
      assert.equal(mine.streak,enabled?[1,2,undefined,1][i]:undefined);
      if(!enabled)assert.ok(g.view(team.key).teams.every(t=>!('streak' in t)&&!('extra' in t)));
      send(g,'next');
    }
  }
});
test('Testfrage 5: ursprüngliche Tastennummern, nur die vollständige Reihenfolge zählt',()=>{
  const g=setup([qs[4],qs[5]]);
  const keys=seq=>seq.map(n=>g.q.optionen[n-1]);
  const swapped=keys([1,3,4,2]), correct=keys([3,1,4,2]);
  assert.deepEqual(correct,g.q.loesung);
  guess(g,swapped);guess(g,swapped,team);
  assert.deepEqual(g.view(null).teams.map(t=>t.award),[0,0]);
  send(g,'repeat');
  guess(g,correct);guess(g,swapped,team);
  const result=g.view(null);
  assert.deepEqual(result.teams.map(t=>t.award),[100,0]);
  assert.deepEqual(result.teams.map(t=>t.tip.map(x=>result.q.optionen.indexOf(x)+1)),[[3,1,4,2],[1,3,4,2]]);
});
test('Keine fremden Tipps, Punkte, Schlüssel oder Lösungen vor ihrer Zeit',()=>{
  const g=setup();
  guess(g,g.q.loesung,team);
  const v=g.view('host');
  assert.ok(!('loesung' in v.q));assert.ok(!('tip' in v.teams[1]));
  assert.ok(v.teams.every(t=>!('points' in t)&&!('key' in t)));
  assert.equal(g.view(null).teams[1].ready,true);
  assert.throws(()=>send(g,'next',team));assert.throws(()=>guess(g,g.q.loesung,team));
  guess(g,g.q.loesung);
  assert.equal(g.view(null).teams[1].tip,g.q.loesung);
  assert.equal(g.view(null).teams[1].points,undefined);
});
test('Pause, Uhr, Neuverbindung und Wiederholung werten nur einmal',()=>{
  const g=setup();assert.equal(g.s.duration,45000);
  guess(g,g.q.loesung);send(g,'pause',host,{},3000);
  assert.equal(g.expire(80000),false);assert.equal(g.s.left,43000);
  const persisted=new Game(qs,true,structuredClone(g.s));
  assert.equal(persisted.view('host').teams[0].ready,true);
  send(g,'pause',host,{},90000);assert.equal(g.expire(132999),false);assert.equal(g.expire(133000),true);
  assert.deepEqual(g.s.teams.map(t=>t.points),[100,0]);send(g,'repeat');
  assert.deepEqual(g.s.teams.map(t=>[t.points,t.count,t.tip]),[[0,0,null],[0,0,null]]);
  guess(g,g.q.loesung);guess(g,g.q.loesung,team);
  assert.deepEqual(g.s.teams.map(t=>t.points),[100,100]);
});
test('3 Teams, Schätzfinale, gleiche Abstände, null und negative Tipps',()=>{
  const list=[qs[0],qs[8],qs[9]];
  const g=setup(list,true,3);g.expire(50000);send(g,'next');send(g,'next');send(g,'next');
  assert.equal(g.q.format,'schaetzung');assert.equal(g.s.duration,60000);
  guess(g,0);guess(g,-9,team);guess(g,720,third);
  assert.deepEqual(g.s.teams.map(t=>t.award),[75,0,150]);
  send(g,'next');guess(g,40074);guess(g,40076,team);guess(g,8,third);
  assert.deepEqual(g.s.teams.map(t=>t.award),[150,150,0]);send(g,'next');
  assert.deepEqual(g.view(null).teams.map(t=>t.points),[225,150,150]);
});
test('Siegerehrung: gemeinsamer Beginn, Neuladen und gespeicherte Runden',()=>{
  const g=setup(qs);
  while(g.s.index<qs.length-1){
    assert.equal(g.view(null).podiumAt,undefined);
    if(g.s.phase==='question')g.expire(g.s.end);
    send(g,'next');
  }
  g.expire(g.s.end);
  assert.equal(g.view(null).podiumAt,undefined);
  send(g,'next',host,{},90000);
  const restored=new Game(qs,true,structuredClone(g.s));
  for(const game of [g,restored])for(const key of [null,host.key,team.key]){
    assert.equal(game.view(key,()=>true,96000).podiumAt,90000);
    assert.equal(game.view(key).phase,'podium');
  }
  send(g,'reset');
  assert.equal(g.view(null).podiumAt,undefined);
});
test('50 Fragen: eine Halbzeit nach 25, Finale nach 42, keine doppelten Punkte',()=>{
  const list=Array.from({length:50},(_,i)=>({...qs[i<42?i%8:8],id:String(i+1)}));
  const g=setup(list,false);let rounds=0,halves=0,finales=0;
  while(g.s.phase!=='podium'&&rounds<51){
    if(g.s.phase==='question'){rounds++;guess(g,g.q.loesung);guess(g,g.q.format==='schaetzung'?1:g.q.loesung,team);}
    if(g.s.phase==='half'){halves++;assert.equal(rounds,25);assert.equal(g.view(null).teams[0].points,2500);}
    if(g.s.phase==='finale'){finales++;assert.equal(rounds,42);}
    send(g,'next');
  }
  assert.deepEqual([rounds,halves,finales],[50,1,1]);assert.deepEqual(g.view(null).teams.map(t=>t.points),[5400,4200]);
  assert.throws(()=>validate([{...qs[0],format:'offen'},qs[1]]));
});

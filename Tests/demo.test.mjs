import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {validate} from '../Engine/spiel.mjs';

const base=new URL('../Quizzes/Demo/',import.meta.url);
const qs=JSON.parse(readFileSync(new URL('Fragenkatalog.json',base),'utf8'));
test('Demo: count, ordering, six formats and media coverage',()=>{
  validate(qs);
  assert.equal(qs.length,20);
  assert.equal(new Set(qs.map(q=>q.format)).size,6);
  assert.equal(qs.findIndex(q=>q.format==='schaetzung'),16);
  assert.deepEqual(qs.map(q=>q.id),qs.map((_,i)=>String(i+1).padStart(2,'0')));
  const files=qs.filter(q=>q.bild).map(q=>q.bild);
  assert.equal(files.length,2);
  assert.deepEqual(files,readdirSync(new URL('bilder/',base)).filter(f=>!f.startsWith('.')).sort().map(f=>'bilder/'+f));
  for(const q of qs) {
    assert.ok(q.frage.trim().split(/\s+/).length<=25,'length: '+q.id);
    if(q.bild)assert.equal(q.bild,'bilder/'+q.id+'.svg');
    if(q.format==='reihenfolge')assert.ok(q.optionen.some((v,i)=>v!==q.loesung[i]));
  }
});
test('Demo: independent numeric checks by ID',()=>{
  let pages=0;
  for(let n=1;n<=350;n++)pages+=String(n).length;
  const answers=[2**15/10,37*36/2,pages,((2*24+3)*60+5)*60];
  for(const [i,value] of answers.entries())assert.ok(qs[16+i].loesung===value,'estimate: '+qs[16+i].id);
});
test('Demo: option distribution, no hidden metadata',()=>{
  const positions=new Set();
  for(const q of qs){
    if(q.format==='auswahl')positions.add(q.optionen.indexOf(q.loesung));
    assert.ok(Object.keys(q).every(k=>['id','format','frage','thema','bild','optionen','einheit','loesung'].includes(k)),q.id);
  }
  assert.equal(positions.size,4);
});

// Inspect the Git index (not unrelated local files). Only counts and rule IDs are printed.
import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {dirname,join} from 'node:path';
const git=(...args)=>execFileSync('git',args,{maxBuffer:32*1024*1024});
const paths=git('ls-files','-z').toString().split('\0').filter(Boolean);
const issues=new Map();
function reject(k){issues.set(k,(issues.get(k)||0)+1)}
const allowed=/^(?:\.github\/|Assets\/|Documentation\/|Engine\/|Quizzes\/Demo\/|Scripts\/|Sources\/|Tests\/|Web\/|(?:README(?:\.de)?|THIRD_PARTY_NOTICES|SECURITY|CHANGELOG|CONTRIBUTING)\.md$|LICENSE$|Info\.plist$|\.gitignore$|package\.json$)/;
const demo=/^Quizzes\/Demo\/(?:Fragenkatalog\.json|Quizinfo\.json|bilder\/(?:03|12)\.svg)$/;
const binary=/^(?:Web\/art\/(?:(?:gala-)?(?:[0-9]|1[0-5])\.jpg|(?:nacht|silvester(?:-hoch)?)\.jpg|(?:sans|serif|script)\.woff2)|Documentation\/Screenshots\/(?:(?:christmas|midnight|remote)\.png|cover\.jpg|stage\.gif|Quizmas-Preview\.mp4))$/;
const indexed=new Set(paths);
if(!['LICENSE','Scripts/build.sh','Quizzes/Demo/Fragenkatalog.json','README.md','README.de.md'].every(p=>indexed.has(p)))reject('required');
if(git('ls-files','-s').toString().split('\n').some(l=>l&&!/^100(?:644|755) /.test(l)))reject('non-regular');
for(const path of paths){
  if(!allowed.test(path)||/\.(zip|dmg|app|p12|key|cer|p8|pem|log|quizmas|sqlite|env|mobileprovision)$/i.test(path)||/(?:^|\/)(?:Build|Archiv|node_modules|Spielstände|Quizze|\.DS_Store)(?:\/|$)/i.test(path))reject('path');
  if(path.startsWith('Quizzes/')&&!demo.test(path))reject('demo');
  if(path.endsWith('.json')&&!demo.test(path)&&path!=='Tests/Fixture/Fragenkatalog.json'&&path!=='package.json'&&!path.endsWith('/Contents.json'))reject('json');
  const b=git('show',':'+path);
  if(b.length>5*1024*1024)reject('size');
  if(binary.test(path)){
    if(/GPSLatitude|xmpmeta|\/Users\/|ExifTool|GPSLongitude|xpacket/i.test(b.toString('latin1')))reject('metadata');
    continue;
  }
  if(b.includes(0))reject('binary');
  const s=b.toString();
  if(/\/Users\/[^/\s]+\/|\/private\/var\/folders\/|\.\.\/Quiz\/|\.qa\/node_modules|Quizmas-Mac\/|192\.168\.\d+\.\d+|\b10\.\d+\.\d+\.\d+\b/.test(s))reject('local-reference');
  if(/-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|\bgh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{30,}/.test(s))reject('credential-pattern');
  if(path.endsWith('.md'))for(const m of s.matchAll(/\]\(([^)]+)\)/g)){
    const ref=m[1].split('#')[0];
    if(!ref||/^[a-z]+:/i.test(ref))continue;
    const target=join(dirname(path),ref);
    if(!existsSync(target)||!indexed.has(target))reject('doc-link');
  }
}
console.log('Indexed files:',paths.length,'Findings:',Object.fromEntries(issues));
if(issues.size)process.exitCode=1;

// Refreshes data.js from php.net. Stops without writing if anything looks wrong.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const DAY=864e5;
const iso=s=>{const d=String(s).slice(0,10);if(!/^\d{4}-\d\d-\d\d$/.test(d)||Number.isNaN(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)throw Error('Bad date: '+s);return d};
export function read(text){const m=/^\/\/ checked (\d{4}-\d\d-\d\d)\n/.exec(text),j=/=(\[[\s\S]*\]);/.exec(text);if(!m||!j)throw Error('data.js is not in the expected shape');return{checked:m[1],rows:JSON.parse(j[1])}}
export const write=(rows,day)=>`// checked ${day}\n// branch, released, end of life. Generated from php.net/releases/branches.php by update.mjs\nglobalThis.PHP_VERSIONS=[\n${rows.map(r=>JSON.stringify(r)).join(',\n')}\n];\n`;
export function merge(old,list,today){
 if(!Array.isArray(list))throw Error('php.net did not return a list');
 const rows=[],notes=[],seen=new Set();
 for(const b of list){const v=String(b&&b.branch);if(!/^\d+\.\d+$/.test(v))throw Error('Unknown branch name: '+v);
  if(+v.split('.')[0]<4)continue;
  if(seen.has(v))throw Error('Branch listed twice: '+v);seen.add(v);
  if(!b.initial_release||!b.security_support_end){if(old.some(o=>o[0]===v))throw Error(v+' lost its dates');notes.push(v+' has no dates yet, skipped');continue}
  const a=iso(b.initial_release),e=iso(b.security_support_end);if(e<=a)throw Error(v+' ends before it starts');
  if(a>today){if(old.some(o=>o[0]===v))throw Error(v+' is no longer released');notes.push(v+' is not released yet, skipped');continue}
  rows.push([v,a,e])}
 rows.sort((p,q)=>{const[a,b]=p[0].split('.'),[c,d]=q[0].split('.');return a-c||b-d});
 for(const o of old){const n=rows.find(r=>r[0]===o[0]);if(!n)throw Error(o[0]+' is missing from php.net');
  if(n[1]!==o[1])throw Error(`${o[0]} changed release date from ${o[1]} to ${n[1]}`);
  if(n[2]!==o[2]){if(o[2]<today&&n[2]>today)throw Error(`${o[0]} was dead and is now supported until ${n[2]}`);
   if(Math.abs(Date.parse(n[2])-Date.parse(o[2]))>800*DAY)throw Error(`${o[0]} end of life jumped from ${o[2]} to ${n[2]}`);notes.push(`${o[0]} end of life ${o[2]} -> ${n[2]}`)}}
 const fresh=rows.filter(r=>!old.some(o=>o[0]===r[0]));if(fresh.length>2)throw Error('Too many new branches: '+fresh.map(r=>r[0]));
 fresh.forEach(r=>notes.push(`${r[0]} is new: ${r[1]} to ${r[2]}`));
 if(rows.length!==old.length+fresh.length)throw Error('Totals do not reconcile');
 return{rows,notes}}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const file=new URL('data.js',import.meta.url),old=read(readFileSync(file,'utf8')),today=new Date().toISOString().slice(0,10);
 const r=await fetch('https://www.php.net/releases/branches.php',{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('php.net answered '+r.status);
 const{rows,notes}=merge(old.rows,await r.json(),today),changed=JSON.stringify(rows)!==JSON.stringify(old.rows);
 notes.forEach(n=>console.log(n));
 // a commit every few weeks keeps GitHub from switching off the schedule after 60 quiet days
 if(changed||Date.parse(today)-Date.parse(old.checked)>=28*DAY)writeFileSync(file,write(rows,today));
 console.log(`${rows.length} branches, ${rows.filter(r=>r[2]<today).length} past end of life, ${changed?'changed':'unchanged'}`)}

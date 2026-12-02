// node build.mjs <folder>: the site, with the dates written into the page for anyone reading without JavaScript
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {read} from './update.mjs';
export const SITE='https://longtermunsupported.com';
const here=f=>new URL(f,import.meta.url);
export const link=v=>'https://www.php.net/releases/'+(v==='4.0'||v==='5.0'?'#'+v+'.0':v.replace('.','_')+'_0.php');
export const table=rows=>rows.map(([v,a,b])=>`<tr><th scope="row"><a href="${link(v)}">PHP ${v}</a></th><td><time datetime="${a}">${a}</time></td><td><time datetime="${b}">${b}</time></td><td>${Math.round((Date.parse(b)-Date.parse(a))/864e5).toLocaleString('en')} days</td></tr>`).join('\n');
const days=r=>Math.round((Date.parse(r[2])-Date.parse(r[1]))/864e5);
export const facts=rows=>{const l=[...rows].sort((a,b)=>days(a)-days(b)),s=l[0],m=l.at(-1),n=r=>days(r).toLocaleString('en');return `<p>PHP ${s[0]} has the shortest life, at ${n(s)} days. PHP ${m[0]} has the longest, at ${n(m)} days. Neither made it to the temple. Before 5.3, php.net counts a version's last release as its end. Times are midnight UTC at the start of the day.</p>`};
export const page=(html,rows)=>html.replaceAll('__BASE__',SITE).replace('<!-- facts -->',()=>facts(rows)).replace('<!-- rows -->',()=>table(rows));
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const dir=process.argv[2];if(!dir)throw Error('Usage: node build.mjs <folder>');mkdirSync(dir,{recursive:true});
 const{rows}=read(readFileSync(here('data.js'),'utf8'));writeFileSync(dir+'/index.html',page(readFileSync(here('index.html'),'utf8'),rows));
 for(const f of['game.js','data.js','share.png','favicon.svg'])copyFileSync(here(f),dir+'/'+f);
 console.log(rows.length+' versions written to '+dir)}

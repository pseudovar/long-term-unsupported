// node build.mjs <folder>: the site, with the dates written into the page for anyone reading without JavaScript
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {read} from './update.mjs';
export const SITE='https://longtermunsupported.com';
const here=f=>new URL(f,import.meta.url);
export const link=v=>'https://www.php.net/releases/'+(v==='4.0'||v==='5.0'?'#'+v+'.0':v.replace('.','_')+'_0.php');
export const table=rows=>rows.map(([v,a,b])=>`<tr><th scope="row"><a href="${link(v)}">PHP ${v}</a></th><td><time datetime="${a}">${a}</time></td><td><time datetime="${b}">${b}</time></td><td>${Math.round((Date.parse(b)-Date.parse(a))/864e5).toLocaleString('en')} days</td></tr>`).join('\n');
const days=r=>Math.round((Date.parse(r[2])-Date.parse(r[1]))/864e5);
export const facts=rows=>{const l=[...rows].sort((a,b)=>days(a)-days(b)),s=l[0],m=l.at(-1),n=r=>days(r).toLocaleString('en');return `<p>PHP ${s[0]} has the shortest life, at ${n(s)} days. PHP ${m[0]} has the longest, at ${n(m)} days. Neither made it to the temple. Before 5.3, php.net counts a version's last release as its end. A version gets fixes through its last day, so it falls at midnight UTC as that day ends.</p>`};
const long=d=>new Date(d).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'});
const list=v=>v.length<2?v.join(''):v.slice(0,-1).join(', ')+' and '+v.at(-1);
// which versions still get fixes on the day the page is built; the site rebuilds every Monday
export const status=(rows,today)=>{const live=rows.filter(r=>today<=r[2]),dead=rows.filter(r=>today>r[2]);
 if(!live.length)return `<p>As of ${long(today)}, no PHP version gets security fixes. Something has gone very wrong.</p>`;
 const n=live[0],d=Math.round((Date.parse(n[2])-Date.parse(today))/864e5)+1,c=live.length;
 return `<p>As of ${long(today)}, ${c===1?'one PHP version still gets':c+' PHP versions still get'} security fixes: ${list(live.map(r=>r[0]))}. The next to reach end of life is PHP ${n[0]}, whose security fixes run until ${long(n[2])}: ${d===1?'today is its last day':d.toLocaleString('en')+' days left'}.${dead.length?` PHP ${dead.at(-1)[0]} and every version before it are past end of life.`:''} This page is rebuilt every Monday from php.net's dates.</p>`};
const left=(today,eol)=>{const d=Math.round((Date.parse(eol)-Date.parse(today))/864e5)+1;return d===1?'1 day':d.toLocaleString('en')+' days'};
// three numbers for the top of the page; the page script keeps them right between Monday rebuilds
export const tiles=(rows,today)=>{const live=rows.filter(r=>today<=r[2]),n=live[0];
 return `<ul class="tiles"><li><b id="t-live">${live.length}</b> <span>PHP versions still get security fixes</span></li>`+
 (n?`<li><b id="t-next">${left(today,n[2])}</b> <span id="t-next-s" data-v="${n[0]}">left of security fixes for PHP ${n[0]}, until ${long(n[2])}</span></li>`:'')+
 `<li><b id="t-dead">${rows.length-live.length}</b> <span>versions already past end of life</span></li></ul>`};
// the supported versions as bars from release to end of life, with today marked
export const timeline=(rows,today)=>{const live=rows.filter(r=>today<=r[2]);if(!live.length)return '';
 const y0=+live[0][1].slice(0,4),y1=+live.at(-1)[2].slice(0,4)+1,t0=Date.UTC(y0,0,1),span=Date.UTC(y1,0,1)-t0,at=d=>(Date.parse(d)-t0)/span*100,pc=d=>at(d).toFixed(2)+'%';
 const years=[];for(let y=y0;y<y1;y++)years.push(`<span style="left:${pc(y+'-01-01')}">${y}</span>`);
 return `<figure class="timeline" data-t0="${y0}-01-01" data-t1="${y1}-01-01" data-today="${today}"><div class="tl-rows">`+live.map(([v,a,b],i)=>
  `<div class="tl-row" style="--i:${i}" data-v="${v}" data-a="${a}" data-b="${b}"><span class="tl-label">PHP ${v}, until ${long(b)}</span><span class="tl-track"><span class="tl-bar" style="left:${pc(a)};width:${(at(b)-at(a)).toFixed(2)}%"><span class="tl-used" style="width:${Math.max(0,Math.min(100,(Date.parse(today)-Date.parse(a))/(Date.parse(b)+864e5-Date.parse(a))*100)).toFixed(1)}%"></span></span></span></div>`).join('')+
  `<span class="tl-today" style="left:${pc(today)}" aria-hidden="true">Today</span></div><div class="tl-years" aria-hidden="true">${years.join('')}</div><figcaption>Each bar runs from release to the last day of security fixes. The filled part is already used. <i></i>Today.</figcaption></figure>`};
export const page=(html,rows,today)=>html.replaceAll('__BASE__',SITE).replace('<!-- facts -->',()=>facts(rows)).replace('<!-- status -->',()=>status(rows,today)).replace('<!-- rows -->',()=>table(rows)).replace('<!-- tiles -->',()=>tiles(rows,today)).replace('<!-- timeline -->',()=>timeline(rows,today));
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const dir=process.argv[2];if(!dir)throw Error('Usage: node build.mjs <folder>');mkdirSync(dir,{recursive:true});
 const{rows}=read(readFileSync(here('data.js'),'utf8'));writeFileSync(dir+'/index.html',page(readFileSync(here('index.html'),'utf8'),rows,new Date().toISOString().slice(0,10)));
 for(const f of['game.js','data.js','share.png','favicon.svg'])copyFileSync(here(f),dir+'/'+f);
 console.log(rows.length+' versions written to '+dir)}

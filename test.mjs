// node --test
import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';
import {merge,read,write} from './update.mjs';import {page,link,SITE,status,tiles,timeline} from './build.mjs';
const A=createRequire(import.meta.url)('./game.js'),{rows}=read(readFileSync(new URL('data.js',import.meta.url),'utf8')),today='2026-12-01';
const feed=(f=x=>x)=>f(rows.map(([branch,a,b])=>({branch,initial_release:a+'T00:00:00+00:00',security_support_end:b+'T00:00:00+00:00'})));
const at=rows.reduce((m,r)=>r[1]>m?r[1]:m,today),stops=(f,d=at)=>assert.throws(()=>merge(rows,feed(f),d));
test('same data reconciles',()=>assert.deepEqual(merge(rows,feed(),at).rows,rows));
test('data.js round trips',()=>assert.deepEqual(read(write(rows,today)),{checked:today,rows}));
test('a new branch is added in version order',()=>{const r=merge(rows,feed(l=>[{branch:'10.0',initial_release:at,security_support_end:'2099-12-31'},...l]),at).rows;assert.equal(r.at(-1)[0],'10.0')});
test('PHP 3 and unreleased branches are left out',()=>assert.deepEqual(merge(rows,feed(l=>[...l,{branch:'3.0'},{branch:'99.0',initial_release:'2098-01-01',security_support_end:'2099-01-01'}]),at).rows,rows));
test('an extension is accepted',()=>{const l=feed();l.find(b=>b.branch===rows.at(-1)[0]).security_support_end=rows.at(-1)[2].replace(/^\d+/,y=>+y+1);assert.equal(merge(rows,l,at).notes.length,1)});
test('surprises stop the update',()=>{stops(()=>null);stops(()=>[]);stops(l=>l.slice(1));stops(l=>[...l,l[0]]);stops(l=>(l[0].initial_release='2000-01-01',l));stops(l=>(l[0].security_support_end='2099-01-01',l));stops(l=>(l[0].security_support_end='soon',l));stops(l=>(l[0].security_support_end='2001-02-30',l));stops(l=>(l[0].branch='<b>',l))});
test('history ends with the living in place',()=>{const now=Math.max(Date.now(),Date.parse(at)),s=A.Sim(null,now);let t=0;while(!s.done()&&t<2000){s.step(A.STEP);t+=A.STEP;s.events=[]}assert.ok(s.done());assert.equal(s.dead,A.VERS.filter(o=>o.eol<=now).length)});

test('the page carries every version, and no placeholders',()=>{const h=page(readFileSync(new URL('index.html',import.meta.url),'utf8'),rows,today);assert.equal(h.match(/<tr><th scope="row"><a href="https:\/\/www\.php\.net\/releases\//g).length,rows.length);assert.ok(!h.includes('<!-- status -->'));for(const r of rows)assert.ok(h.includes('href="'+link(r[0])+'"')&&h.includes('>'+r[1]+'<')&&h.includes('>'+r[2]+'<'));assert.ok(h.includes('PHP 4.1 has the shortest life, at 92 days')&&!h.includes('<!-- facts -->'));assert.ok(!h.includes('__BASE__')&&!h.includes('<!-- rows -->'));assert.ok(h.includes('rel="canonical" href="'+SITE+'/"'))});
test('the supported list counts down to the next end of life',()=>{
 assert.equal(status(rows,'2026-12-01'),'<p>As of 1 December 2026, 5 PHP versions still get security fixes: 8.2, 8.3, 8.4, 8.5 and 8.6. The next to reach end of life is PHP 8.2, whose security fixes run until 31 December 2026: 31 days left. PHP 8.1 and every version before it are past end of life. This page is rebuilt every Monday from php.net\'s dates.</p>');
 assert.ok(status(rows,'2026-12-30').includes('until 31 December 2026: 2 days left.'));
 assert.ok(status(rows,'2026-12-31').startsWith('<p>As of 31 December 2026, 5 PHP versions')&&status(rows,'2026-12-31').includes('until 31 December 2026: today is its last day.'));
 assert.ok(status(rows,'2027-01-01').startsWith('<p>As of 1 January 2027, 4 PHP versions')&&status(rows,'2027-01-01').includes('PHP 8.2 and every version before it'));
 assert.ok(status(rows,'2031-01-01').includes('no PHP version'))});
test('the top numbers and the timeline follow the date',()=>{
 assert.ok(tiles(rows,'2026-12-01').includes('<b id="t-live">5</b>')&&tiles(rows,'2026-12-01').includes('>31 days<')&&tiles(rows,'2026-12-31').includes('>1 day<')&&tiles(rows,'2026-12-31').includes('<b id="t-live">5</b>'));
 assert.ok(tiles(rows,'2027-01-01').includes('<b id="t-live">4</b>')&&tiles(rows,'2027-01-01').includes('for PHP 8.3, until 31 December 2027'));
 assert.equal(timeline(rows,'2026-12-31').match(/class="tl-row"/g).length,5);assert.equal(timeline(rows,'2027-01-01').match(/class="tl-row"/g).length,4);
 assert.equal(timeline(rows,'2026-12-01').match(/class="tl-row"/g).length,5);assert.equal(timeline(rows,'2030-12-31').match(/class="tl-row"/g).length,1);assert.equal(timeline(rows,'2031-01-01'),'');
 const h=page(readFileSync(new URL('index.html',import.meta.url),'utf8'),rows,today);assert.ok(!h.includes('<!-- tiles -->')&&!h.includes('<!-- timeline -->'))});
test('a version falls at midnight UTC as its last day ends',()=>{const o=A.VERS.find(v=>v.v==='8.2');
 assert.equal(o.eol,Date.UTC(2027,0,1));assert.ok(o.eol>Date.UTC(2026,11,31,23,59,59))});

// node --test
import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';
import {merge,read,write} from './update.mjs';import {page,link,SITE} from './build.mjs';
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

test('the page carries every version, and no placeholders',()=>{const h=page(readFileSync(new URL('index.html',import.meta.url),'utf8'),rows);assert.equal(h.match(/<tr><th scope="row">/g).length,rows.length);for(const r of rows)assert.ok(h.includes('href="'+link(r[0])+'"')&&h.includes('>'+r[1]+'<')&&h.includes('>'+r[2]+'<'));assert.ok(h.includes('PHP 4.1 has the shortest life, at 92 days')&&!h.includes('<!-- facts -->'));assert.ok(!h.includes('__BASE__')&&!h.includes('<!-- rows -->'));assert.ok(h.includes('rel="canonical" href="'+SITE+'/"'))});

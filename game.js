/* Long Term Unsupported: simulation first, drawing second. No libraries. Node can require() the simulation. */
(function(root){
const W=400,H=240,LAVA=224,G=370,PACE=.85,STRIDE=12,SPEED=24,STEP=1/60,DAY=864e5;
const LEDGES=[
 {y:70,x0:0,x1:310,d:1},
 {y:110,x0:90,x1:400,d:-1,wall:388},
 {y:150,x0:52,x1:322,d:1,wall:60},
 {y:190,x0:70,x1:400,d:-1,wall:388}];
const TEMPLE={x1:46,y:190,top:140};
// dates come from data.js
if(typeof module!=='undefined'&&module.exports&&!globalThis.PHP_VERSIONS)require('./data.js');
const PAL=['#ff6b6b','#ffa94d','#ffd43b','#69db7c','#38d9a9','#4dabf7','#b197fc','#f783ac','#a9e34b','#66d9e8'];
const VERS=PHP_VERSIONS.map(([v,a,b],i)=>{return{v,a,b,born:Date.parse(a),eol:Date.parse(b)+DAY,c:PAL[i%10]}});
// gently uneven ground, so feet follow slopes
const ground=(l,x)=>l.y+Math.round(Math.sin(x*.045+l.y)*1.4+Math.sin(x*.11+l.y*2)*.6);
// age decides the spot
const place=(o,now)=>{const p=(now-o.born)/(o.eol-o.born)*4,i=Math.max(0,Math.min(3,p|0)),l=LEDGES[i],k=p-i,a=i===0?16:l.d>0?70:380,b=l.d>0?l.x1-4:l.x0+4;return{l:i,x:a+(b-a)*k}};
const YEAR=12; // seconds a year takes in history mode
// history: walk the rest of the course in the rest of the life. LAND is where a fall usually ends, TURN where it usually turns
const LAND=[14,328,72,340],TURN=[0,363,72,363],FALL=.6;
const left=(s,w)=>((w.goal?s.hist.now:w.o.eol)-s.hist.date)/DAY/365.25*YEAR;
function pace(s,w){const l=LEDGES[w.l],end=w.goal?w.goal.l:3,edge=i=>LEDGES[i].d>0?LEDGES[i].x1:LEDGES[i].x0;let t=left(s,w),d=0;
 const on=(x,i,away)=>w.goal&&i===w.goal.l?Math.abs(x-w.goal.x):away?Math.abs(x-away)+Math.abs(away-edge(i)):Math.abs(x-edge(i));
 const back=w.l&&w.d!==l.d;d+=on(w.x,w.l,back?l.wall-w.d*(w.shy||9):0);if(back)t-=.22;
 for(let i=w.l+1;i<=end;i++){d+=on(LAND[i],i,TURN[i]);t-=FALL+(i===2?.1:.35)}
 if(!w.goal)t-=FALL-.1+(w.chute?2.4:0);return Math.max(3,Math.min(150,d/Math.max(.05,t)))}
// hist: every version once, on its release date; the living walk to their spot and stay
function Sim(rnd,hist){
 rnd=rnd||Math.random;const s={walkers:[],ghosts:[],events:[],i:0,next:.2,dead:0,door:0,t:0};
 s.hist=hist?{now:hist,date:VERS[0].born-DAY*60}:null;s.born=hist?VERS.filter(o=>o.born<=hist).sort((a,b)=>a.born-b.born):VERS;s.rnd=rnd;s.emit=(type,w,extra)=>s.events.push(Object.assign({type,w,x:w.x,y:w.y},extra));
 s.spawn=()=>{const o=s.born[s.i%s.born.length];s.i++;
  if(o.v==='7.0')s.ghosts.push({x:-14,y:62,t:0});
  const w={o,x:14,y:ground(LEDGES[0],14),vx:0,vy:0,d:1,st:'walk',l:0,tm:0,step:rnd()*8,sq:0,sv:0,dare:rnd()<.3,spin:0};if(s.hist&&o.eol>s.hist.now)w.goal=place(o,s.hist.now);s.door=.5;s.walkers.push(w);s.emit('birth',w)};
 s.step=dt=>{s.t+=dt;s.door=Math.max(0,s.door-dt);if(s.hist){const h=s.hist;h.date=Math.min(h.now,h.date+dt*DAY*365.25/YEAR);while(s.i<s.born.length&&s.born[s.i].born<=h.date)s.spawn()}else if((s.next-=dt)<=0){s.next=2.4;s.spawn()}
  for(const g of s.ghosts){g.t+=dt;g.x+=20*dt;g.y=62+g.t*7+Math.sin(g.t*2.2)*13}
  s.ghosts=s.ghosts.filter(g=>g.x<W+20);
  for(const w of s.walkers)move(s,w,dt);
  s.walkers=s.walkers.filter(w=>w.st!=='gone')};
 s.done=()=>!!s.hist&&s.hist.date>=s.hist.now&&s.i>=s.born.length&&s.walkers.every(w=>w.goal&&w.st==='stand'&&!w.look);
 return s}
function move(s,w,dt){
 w.sv+=(-w.sq*260-w.sv*17)*dt;w.sq+=w.sv*dt;w.tm=Math.max(0,w.tm-dt); // body is a damped spring
 if(w.st==='held'||w.st==='stand')return;
 if(w.st==='away'){if(w.tm<=0){w.l=2;w.x=190;w.d=1;w.y=ground(LEDGES[2],190);w.vx=0;w.st='walk';s.emit('appear',w)}return}
 if(w.st==='enter'){w.x-=17*dt;w.step+=17*dt*8/STRIDE;w.y=w.x>46?190:187;if(w.x<24){w.st='gone';s.emit('enter',w)}return}
 if(w.st==='sink'){w.y+=9*dt;w.x+=Math.sin(s.t*9)*4*dt;if(w.tm<=0)w.st='gone';return}
 if(w.st==='splat'){if(w.tm<=0){w.st='walk';w.sv=-5}return}
 w.lump=Math.max(0,(w.lump||0)-dt);
 if(w.st==='bonk'){const l=LEDGES[w.l];w.x=Math.max(l.x0+14,Math.min(l.x1-14,w.x+w.vx*dt));w.vx*=1-Math.min(1,dt*(w.hop>0?1:7));
  if(w.hop>0||w.hv>0){w.hv-=G*dt;w.hop+=w.hv*dt;if(w.hop<=0){w.hop=w.hv=0;w.sv=w.heavy?9:4;s.emit('land',w,{v:w.heavy?260:60})}}
  w.y=ground(l,w.x);if(w.tm<=0){w.st='turn';w.tm=.22;w.vx=0}return}
 if(w.st==='turn'){if(w.tm<=0){w.d*=-1;w.st='walk'}return}
 if(w.st==='teeter'){if(w.tm<=0){w.st='walk';w.dare=false}return}
 if(w.st==='walk'){
  const l=LEDGES[w.l];if(w.goal&&w.goal.l===w.l){const left=w.goal.x-w.x;if(Math.abs(left)<.6){w.x=w.goal.x;w.y=ground(l,w.x);w.d=l.d;w.vx=0;w.st='stand';return}const d=Math.sign(left);if(d!==w.d){w.st='turn';w.tm=.22;w.vx=0;return}
   w.run=w.mad=false;const near=Math.min(1,Math.abs(left)/8+.25);w.vx+=(pace(s,w)*near*d-w.vx)*Math.min(1,dt*9);w.x+=Math.sign(w.vx)*Math.min(Math.abs(w.vx*dt),Math.abs(left));w.step+=Math.abs(w.vx)*dt*8/STRIDE;w.y+=Math.max(-60*dt,Math.min(60*dt,ground(l,w.x)-w.y));return}
  const gap=w.d>0?l.wall-w.x:w.x-l.wall;if(w.mad&&l.wall&&w.d!==(w.l===2?1:-1)&&gap>10&&gap<75&&!w.run){w.run=true;s.emit('charge',w)}if(w.jump&&w.l===0&&w.x>150){w.jump=0;w.st='away';w.tm=1;s.emit('vanish',w);return}if(w.saint&&w.l===3&&w.x<74){w.st='enter';return}if(w.jit&&w.l===0&&w.x>60){w.jit=0;w.fast=1.6;s.emit('jit',w)}if(w.shy&&l.wall&&w.d!==(w.l===2?1:-1)&&gap<w.shy){w.shy=0;w.st='turn';w.tm=s.hist?.22:.3+s.rnd()*.4;w.vx=0;return}w.fast=Math.max(0,(w.fast||0)-dt);const sp=(s.hist?pace(s,w):SPEED)*(w.run?2.5:w.fast>0?2.6:1);w.vx+=(sp*w.d-w.vx)*Math.min(1,dt*9);w.x+=w.vx*dt;w.step+=Math.abs(w.vx)*dt*8/STRIDE;
  const hit=w.d>0?(w.l===1||w.l===3)&&w.x>=l.wall-9:(w.l===2&&w.x<=l.wall+9)||w.x<=6;
  if(hit){w.x=w.d>0?l.wall-9:Math.max(6,w.l===2?l.wall+9:6);if(w.l===0){w.st='turn';w.tm=.22;w.vx=0;return}w.heavy=!!w.run;w.run=w.mad=false;w.st='bonk';w.tm=w.heavy?1.9:.75;w.vx=-w.d*(w.heavy?48:18);w.hv=w.heavy?98:46;w.hop=.01;w.sv=w.heavy?11:6;if(w.heavy)w.lump=7;s.emit('bonk',w,{l:w.l,heavy:w.heavy,d:w.d});return}
  const edge=w.d>0?l.x1-w.x:w.x-l.x0;
  if(w.dare&&(!s.hist||left(s,w)>5)&&edge<3&&edge>0){w.st='teeter';w.tm=.7+Math.abs(Math.sin(w.x+s.t))*.5;w.vx=0;s.emit('teeter',w);return}
  if(w.x>l.x1||w.x<l.x0){w.st='fall';w.vy=-25;if(s.hist)w.vx=w.d*Math.max(20,Math.min(34,Math.abs(w.vx)));return}
  const gy=ground(l,w.x);w.y+=Math.max(-60*dt,Math.min(60*dt,gy-w.y));return}
 // falling: momentum, gravity and a swept landing test
 const py=w.y;w.vy=Math.min(330,w.vy+G*dt);if(w.chute&&w.l===3&&w.x<72&&w.vy>14){if(!w.open)s.emit('chute',w);w.open=1;w.vy=11;w.vx*=.8;w.spin=0}w.vx*=1-dt*.25;w.x+=w.vx*dt;w.y+=w.vy*dt;w.spin+=w.vx*dt*.04;
 if(w.x<6||w.x>W-6){w.x=Math.max(6,Math.min(W-6,w.x));w.vx*=-.5}
 if(w.x<TEMPLE.x1+5&&w.y>TEMPLE.top&&w.y<TEMPLE.y+6){w.x=TEMPLE.x1+5;w.vx=80+Math.abs(w.vx)*.3;w.vy=-130;s.emit('refuse',w);return}
 if(w.vy>0)for(let i=0;i<LEDGES.length;i++){const l=LEDGES[i];if(w.x<l.x0||w.x>l.x1)continue;const gy=ground(l,w.x);
  if(py<=gy+1&&w.y>=gy){w.y=gy;w.l=i;w.open=0;w.run=false;w.hop=0;const k=s.rnd();w.mad=k<.04;w.shy=k<.15?0:13+s.rnd()*24;if(s.hist&&left(s,w)<10){w.mad=false;w.shy=w.shy||25}if(Math.abs(w.vx)>14)w.d=Math.sign(w.vx);w.sq=0;w.sv=w.vy*.045;s.emit('land',w,{v:w.vy});
   if(w.vy>250){w.st='splat';w.tm=.6;w.vx=0}else w.st='walk';w.spin=0;w.vy=0;return}}
 if(w.y>=LAVA){w.st='sink';w.y=LAVA+2;w.tm=1.3;w.spin=0;s.dead++;let rec=0;if(s.hist){const h=s.hist,n=Math.round((w.o.eol-DAY-w.o.born)/DAY);if(h.date>w.o.eol-45*DAY&&!(h.best>=n)){rec=h.best=n;h.bestV=w.o.v;w.crown=1}}s.emit('death',w,{rec})}}
const API={place,YEAR,Sim,LEDGES,VERS,STEP,W,H,LAVA,TEMPLE,ground};
if(typeof module!=='undefined'&&module.exports){module.exports=API;return}

// ---------- drawing ----------
const cv=document.getElementById('game'),out=cv.getContext('2d'),log=document.getElementById('log');
const buf=document.createElement('canvas');buf.width=W;buf.height=H;let g=buf.getContext('2d');
const R=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
const FONT={A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'65555',O:'25552',P:'65644',Q:'25563',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247',0:'75557',1:'26227',2:'71747',3:'71717',4:'55711',5:'74717',6:'74757',7:'71122',8:'75757',9:'75717','.':'00002',':':'02020','-':'00700','!':'22202'};
function text(s,x,y,c,k=1){s=String(s).toUpperCase();for(const ch of s){const f=FONT[ch];if(f)for(let r=0;r<5;r++)for(let b=0;b<3;b++)if(f[r]&(4>>b))R(c,x+b*k,y+r*k,k,k);x+=4*k}}
const mid=(s,x,y,c,k=1)=>text(s,x-(String(s).length*4-1)*k/2,y,c,k);
const bg=document.createElement('canvas');bg.width=W;bg.height=H;
(()=>{const keep=g;g=bg.getContext('2d');let q=7;const r=()=>(q=q*16807%2147483647)/2147483647;
 ['#161a42','#1b1e4b','#212558','#292e69','#32387a','#3b4189','#444a94'].forEach((c,i)=>R(c,0,i*33,W,33));
 for(let y=33;y<231;y+=33)for(let x=0;x<W;x+=2)if((x>>1)%2)R(['#161a42','#1b1e4b','#212558','#292e69','#32387a','#3b4189'][y/33-1],x,y,1,1); // dithered bands
 for(let i=0;i<55;i++)R(r()>.8?'#fff':'#9aa2dc',r()*W|0,r()*60|0,1,1);
 for(let x=0;x<W;x++){const h=24+Math.sin(x*.03)*12+Math.sin(x*.083)*6;R('#262b63',x,LAVA-h,1,h)} // far hills
 const slab=(x0,x1,f)=>{for(let x=x0;x<x1;x++){const y=f(x),e=Math.min(x-x0,x1-1-x),th=Math.round(9+Math.sin(x*.21)*2+Math.sin(x*.07)*2-(e<4?4-e:0));
  R('#24170e',x,y+th,1,2);for(let k=0;k<th;k++){const n=r();R(n<.16?'#4e3420':n>.86?'#86603d':'#6b4a2f',x,y+k,1,1)}
  R('#9be878',x,y,1,1);R('#4caf50',x,y+1,1,2+(r()>.6?1:0));if(r()>.86)R('#7bd35f',x,y-1-(r()*2|0),1,2);if(r()>.985)R('#ffd8ec',x,y-3,1,1);
  if(r()>.95)R('#3c281a',x,y+th+1,1,1+(r()*5|0))}};
 for(const l of LEDGES){slab(l.x0,l.x1,x=>ground(l,x));if(l.wall){const left=l.wall===60,x=left?52:388,w=left?8:12,top=l.y-26;R('#4a4f69',x,top,w,28);R('#9197b5',x,top,w,1);R('#71779a',x,top,1,28);for(let k=5,n=0;k<28;k+=5,n++){R('#34384e',x,top+k,w,1);R('#34384e',x+(n%2?3:6),top+k-4,1,4)}}}
 slab(0,46,()=>190);R('#8a826e',2,187,42,3);R('#b3a98f',4,185,38,2);
 for(const c of [6,13,30,37]){R('#e6dcc0',c,163,4,22);R('#fff6dc',c,163,1,22);R('#a89d82',c+3,163,1,22);R('#c9c0a8',c-1,161,6,2)}
 R('#c9c0a8',3,156,40,5);R('#8a826e',3,160,40,1);for(let i=0;i<10;i++)R('#e6dcc0',4+i*2,155-i,38-i*4,1);mid('LTS',23,149,'#8a5a12');
 g=keep})();
const loop=Sim();let shake={},sim=loop,parts=[],notes=[],cheer=0,mode='play',lapse=0,acc=0,last=0,T=0,held=null,refuse=0;
const DEP=['Function ereg() is deprecated','Function create_function() is deprecated','The mysql extension is deprecated and will be removed in the future','Creation of dynamic property User::$name is deprecated','The backtick (`) operator is deprecated, use shell_exec() instead','Using "let" as a class name is deprecated since 8.6','The (real) cast is deprecated, use (float) instead'];
let sayUntil=0;const say=(s,h)=>{if(h){sayUntil=T+h;log.textContent=s}else if(T>=sayUntil)log.textContent=s};const pick=a=>a[Math.random()*a.length|0];
const dust=(x,y,n,c,v)=>{for(let i=0;i<n;i++)parts.push({x,y,vx:(Math.random()-.5)*v*2,vy:-Math.random()*v*.8,l:.3+Math.random()*.4,c})};
function handle(e){const o=e.w.o;
 if(e.type==='land')dust(e.x,e.y,e.v>250?12:5,'#b39a78',30+e.v*.08);
 if(e.type==='charge')notes.push({x:e.x,y:e.y-31,s:'!!',l:.6});
 if(e.type==='bonk'){const hx=e.x+e.d*11,hy=e.y-9;shake[e.l]=e.heavy?.45:.16;dust(hx,hy,e.heavy?14:4,'#9197b5',e.heavy?75:30);dust(hx,hy,e.heavy?6:0,'#fff3bf',90);notes.push({x:e.x,y:e.y-28,s:e.heavy?'BONK!':pick(['BONK','OOF','OW']),l:.9});
  if(e.heavy)say(pick(['Warning: PHP '+o.v+' encountered an unexpected wall','Fatal error: Maximum function nesting level reached by head of PHP '+o.v,'Parse error: unexpected T_WALL in PHP '+o.v]))}
 if(e.type==='birth'&&mode==='play')born(e.w);if(e.type==='vanish'){dust(e.x,e.y-8,16,'#cfd3ff',60);fx.raptor=.01;found('goto',e)}if(e.type==='appear')dust(e.x,e.y-8,16,'#cfd3ff',60);
 if(e.type==='jit'){notes.push({x:e.x,y:e.y-31,s:'JIT!',l:.9});found('jit',e)}if(e.type==='chute')found('nullsafe',e);if(e.type==='enter'){fx.door=45;found('temple',e)}
 if(e.type==='refuse'){if(e.w.thrown)found('refuse',e);refuse=.5;dust(e.x,e.y-8,10,'#ffd43b',70);say('Fatal error: Class "LTS" not found for PHP '+o.v)}
 if(e.type==='teeter')notes.push({x:e.x,y:e.y-29,s:pick(['!','ERM','NOPE']),l:.8});
 if(e.type==='death'){dust(e.x,LAVA,18,o.c,75);dust(e.x,LAVA,14,'#ffd43b',95);notes.push({x:e.x,y:LAVA-32,s:'EOL',l:1.2});
  if(e.rec){cheer=4;for(let i=0;i<60;i++)parts.push({x:e.x,y:LAVA-2,vx:(Math.random()-.5)*130,vy:-60-Math.random()*130,l:.8+Math.random()*1.1,c:pick(['#ffd43b','#fff3bf','#ffb703','#fff'])});say('Notice: new record. PHP '+o.v+' lasted '+e.rec.toLocaleString('en')+' days, and still reached end of life',4);return}
  const now=Date.now();say(o.eol<now?'Fatal error: PHP '+o.v+' reached end of life after '+Math.round((o.eol-DAY-o.born)/DAY).toLocaleString('en')+' days':'Warning: PHP '+o.v+' is still supported. Give it until '+o.b+'.')}
 if(e.type==='birth'&&sim.hist)say('Notice: PHP '+o.v+' released '+o.a);else if(e.type==='birth'&&Math.random()<.3)say('Deprecated: '+pick(DEP))}
// a small elephant of our own: ears and trunk carry the acting
function body(w,t){if(w.st==='away')return;const o=w.o,x=Math.round(w.x),d=w.d,st=w.st,K='#15172f',f=Math.floor(w.step)&7,q=Math.max(-.25,Math.min(.35,w.sq));
 const air=st==='fall'||st==='held',bonk=st==='bonk',flat=st==='splat'||(bonk&&w.heavy&&!(w.hop>0)&&w.tm>.9),walk=st==='walk',sink=st==='sink';
 const bob=walk?[0,-1,-1,0,0,-1,-1,0][f]:0,bh=flat?4:Math.round(7*(1-q)),ex=flat?2:Math.round(q*4),leg=flat?1:3,y=Math.round(w.y-(w.hop||0)),top=y-leg-bh+bob;
 const P=(c,a,yy,ww,h)=>R(c,d>0?x+a:x-a-ww,yy,ww,h); // a is measured towards the trunk
 const B=(a,yy,ww,h)=>{P(K,a-1,yy,ww+2,h);P(K,a,yy-1,ww,h+2)},dark='rgba(10,10,40,.22)',lite='rgba(255,255,255,.35)';
 if(sink){g.save();g.beginPath();g.rect(0,0,W,LAVA+1);g.clip()}
 // legs: far pair first, diagonal gait, lifted on the forward swing
 if(!flat)[[-6,4,1],[1,0,1],[-4,0,0],[3,4,0]].forEach(([a,ph,far],i)=>{const k=(w.step+ph)%8,s=walk?d*(Math.round(w.x+d*(k<4?k/4-.5:.5-(k-4)/4)*STRIDE/2)-x):air||sink?Math.round(Math.sin(t*22+i*1.7)*2):0,up=walk&&k>.6&&k<3.4?1:0;
  P(K,a+s-1,y-leg+bob,4,leg-bob-up);P(o.c,a+s,y-leg+bob,2,leg-bob-up-1);if(far)P(dark,a+s,y-leg+bob,2,leg-bob-up-1);else P('#fff3dc',a+s+1,y-2-up,1,1)});
 const tail=Math.round(Math.sin(t*(air?20:5)+w.step));P(K,-8-ex,top+2,2,2);P(K,-9-ex,top+3+tail,1,2);
 B(-6-ex,top,10+ex,bh);P(o.c,-6-ex,top,10+ex,bh);P(lite,-5-ex,top,8+ex,1);P(dark,-6-ex,top+bh-2,10+ex,2);
 // head dips to look over an edge
 const hy=top-2+(st==='teeter'?3:flat?2:0)+(walk&&(f===2||f===6)?1:0),hh=flat?4:7;
 B(2,hy,6,hh);P(o.c,2,hy,6,hh);P(lite,3,hy,4,1);
 // trunk: up in a panic, curled while walking, peering down at an edge
 const tr=(air||sink||(bonk&&!flat))?[[7,2],[9,1],[10,-1],[10+Math.round(Math.sin(t*18)),-3]]:st==='teeter'?[[7,3],[8,5],[8,7],[8,8]]:flat?[[7,2],[9,3],[10,3]]:[[7,3],[7,4],[7,6],[7+(walk&&f>3?1:0),7]];
 tr.forEach(([a,b])=>P(K,a-1,hy+b-1,4,4));tr.forEach(([a,b])=>P(o.c,a,hy+b,2,2));P('#fff6dc',6,hy+(flat?3:5),2,1);
 // eye
 const blink=((t*1.1+o.born%7+w.step*.01)%3)<.1;
 if(flat||blink||bonk)P(K,5,hy+3,2,1);else{P('#fff',4,hy+2,3,3);P(K,5,hy+(st==='teeter'||(air&&w.vy>0)?3:2),2,2)}
 // ear: flaps hard in the air, for all the good it does
 const ph=air||sink?Math.sin(t*28+w.step):walk?Math.sin(w.step*.8)*.35:-.4,eh=flat?3:5,ey=hy+1+(ph>0?-Math.round(ph*3):0),ew=4+(air&&ph>0?1:0);
 B(0,ey,ew-1,eh);P(o.c,0,ey,ew-1,eh);P('rgba(255,190,215,.6)',1,ey+1,ew-2,eh-2);
 if(w.lump>0){const h=Math.min(3,Math.ceil(w.lump));P(K,2,hy-h-1,5,h+1);P('#ff8fab',3,hy-h,3,h)}
 const tw=o.v.length*4+3,sy=Math.min(hy,top)-11-(w.elvis?8:0);if(w.elvis)hair(P,hy);R(K,x-tw/2,sy,tw,9);R(o.c,x-tw/2+1,sy+1,tw-2,7);text(o.v,x-tw/2+2,sy+2,K);
 if(bonk&&!(w.hop>0))for(let i=0;i<(w.heavy?4:2);i++){const a=t*8+i*6.283/(w.heavy?4:2),X=x+d*5+Math.cos(a)*8,Y=hy-3+Math.sin(a)*3;const c=Math.sin(a)>0?'#ffe066':'#b58a2a';R(c,X-1,Y,3,1);R(c,X,Y-1,1,3)}
 if(w.crown){P('#ffd43b',1,hy-3,8,3);P('#ffd43b',1,hy-5,2,2);P('#ffd43b',4,hy-6,2,3);P('#ffd43b',7,hy-5,2,2);P('#c92a2a',4,hy-2,2,1)}
 if(sink)g.restore()}
function ghost(p,t){g.save();g.globalAlpha=.5+.15*Math.sin(t*3);const x=Math.round(p.x),y=Math.round(p.y),c='#dfe6ff',s=Math.round(Math.sin(t*3));
 R(c,x-8,y-12,13,9);R(c,x+3,y-14,7,8);R(c,x+9,y-9,2,3);R(c,x+10,y-7+s,2,4);for(let i=0;i<4;i++)R(c,x-8+i*4,y-3,2,1+((i+(t*5|0))%3));
 R('#b4c0f0',x,y-13+s,4,6);R('#2a3070',x+6,y-12,2,2);mid('6.0',x,y-23,'#fff');g.restore()}
// the moment a version really reaches end of life, it walks off the last ledge
const last4=Sim();last4.next=Infinity;let seen=Date.now(),acc4=0;
function watch(dt){const now=Date.now();if(mode==='real')for(const o of VERS)if(o.eol>seen&&o.eol<=now){const p=place(o,o.eol);last4.walkers.push({o,x:p.x,y:ground(LEDGES[3],p.x),vx:0,vy:0,d:-1,st:'walk',l:3,tm:0,step:0,sq:0,sv:0,spin:0})}
 seen=now;if(mode!=='real'){last4.walkers=[];return}if(!last4.walkers.length)return;acc4+=dt;while(acc4>=STEP){last4.step(STEP);acc4-=STEP}for(const e of last4.events){handle(e);if(e.type==='death')say(log.textContent,8)}last4.events=[]}
function spots(now){return VERS.filter(o=>o.born<=now&&o.eol>now).map(o=>{const p=place(o,now),l=LEDGES[p.l];return{o,x:p.x,y:ground(l,p.x),vx:0,vy:0,d:l.d,st:'stand',step:0,sq:Math.sin(T*3+p.l)*.05,sv:0}})}
// the moon is the mode switch: a quarter is endless, a half is history (it fills as the years pass), full is now
const MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const which=()=>mode==='real'?'real':sim.hist?'history':'endless';
function phase(){if(which()==='endless')return .25;if(which()==='real')return 1;const h=sim.hist,a=VERS[0].born;return .5+.45*Math.max(0,Math.min(1,(h.date-a)/(h.now-a)))}
function moon(){const f=phase();for(let y=-7;y<=7;y++){const w=Math.sqrt(52-y*y)|0,a=Math.round((w+.5)*(1-2*f));R('#30376f',352-w,24+y,w*2+1,1);for(let x=-w;x<=w;x++)if(x>=a)R((x>=-4&&x<-1&&y>=-3&&y<0)||(x>=2&&x<4&&y>=3&&y<5)?'#d8d0aa':'#f3edcf',352+x,24+y,1,1)}}
function draw(){const t=T;if(mode==='shed')shed();else scene(t);if(wipe>0){const k=wipe>.25?(.5-wipe)/.25:wipe/.25;for(let x=0;x<W;x+=20)R('#15172f',x,0,Math.ceil(20*k),H)}const k=cv.width/W;out.imageSmoothingEnabled=false;out.drawImage(buf,0,0,W*k,H*k)}
function scene(t){g.drawImage(bg,0,0);moon();
 // release shed, shutter lifts for each arrival
 const op=Math.min(1,sim.door*4);R('#3a2a1c',0,42,26,29);R('#7d593a',0,44,23,26);R('#9c7350',0,40,28,3);R('#15172f',4,50,17,20);R('#8b93b8',4,50,17,Math.round(18*(1-op)));for(let k=2;k<18*(1-op);k+=3)R('#69709a',4,50+k,17,1);text('PHP',7,44,'#ffe8a3');shedSign();
 if(refuse>0){R('#ffd43b',47,142,1,46);R('#fff',48,146,1,38)}R('#3a2c1c',19,166,9,19);R('#ffb703',21,169,5,16);R('#fff3bf',22,172,3,13);
 for(const bx of [3,41]){const a=(t*9+bx|0)%2;R('#ff4d2e',bx,152-a,3,4+a);R('#ffd43b',bx+1,153,1,3)}
 for(const i of [1,2,3])if(shake[i]>0){const l=LEDGES[i],left=i===2,X=left?52:388,ww=left?8:12,off=Math.round(Math.sin(t*75)*shake[i]*6);R('#34384e',X,l.y-26,ww,26);g.drawImage(bg,X,l.y-26,ww,26,X+off,l.y-26,ww,26)}
 back();if(mode==='real'){const now=Date.now(),a=spots(now).sort((p,q)=>p.o.eol-q.o.eol);a.forEach(w=>body(w,t));last4.walkers.forEach(w=>body(w,t));
  const n=a[0];if(n){const s=Math.max(0,(n.o.eol-now)/1000|0),z=v=>String(v).padStart(2,'0');R('#15172f',92,12,216,22);mid('PHP '+n.o.v+' HAS '+(s/86400|0)+'D '+z((s/3600|0)%24)+':'+z((s/60|0)%60)+':'+z(s%60)+' LEFT',200,16,'#ffd43b');mid('COME BACK TO WATCH IT FALL',200,25,'#cfd3ff')}}
 else{if(sim.hist){const d=new Date(sim.hist.date);const h=sim.hist,on=cheer>0,lit=on&&(t*4|0)%2;R(on?'#ffd43b':'#15172f',140,9,120,28);if(on&&!lit)R('#15172f',142,11,116,24);
  mid(on?'NEW RECORD':MON[d.getUTCMonth()]+' '+d.getUTCFullYear(),200,13,lit?'#15172f':'#ffd43b',2);if(h.best)mid(on?'PHP '+h.bestV+' LASTED '+h.best+' DAYS':'RECORD '+h.bestV+' - '+h.best+' DAYS',200,27,lit?'#15172f':'#cfd3ff')}sim.walkers.forEach(w=>body(w,t));sim.ghosts.forEach(p=>ghost(p,t))}
 for(let x=0;x<W;x++){const y=LAVA+Math.round(Math.sin(t*2.4+x*.07)*1.5+Math.sin(t*3.7+x*.19)*.8);R('#ffe066',x,y,1,1);R('#ff922b',x,y+1,1,2);R('#f03e1e',x,y+3,1,H-y);if((x*7+(t*4|0)*3)%53<3)R('#ff922b',x,y+7,1,1)}
 for(let i=0;i<5;i++){const k=(t*.5+i*.37)%1,x=(i*83+Math.floor(t*.5+i*.37)*47)%W;if(k>.6)R('#ffe066',x,LAVA+9-k*10,2,2)}
 front();for(const p of parts)R(p.c,p.x,p.y,p.l>.35?2:1,p.l>.35?2:1);for(const n of notes)mid(n.s,n.x,n.y,'#fff');
 text('DEAD '+(mode==='real'?VERS.length-alive():sim.dead),336,6,'#ff9c9c');if(lapse>0&&mode==='play')mid('TIMELAPSE',200,sim.hist?1:6,'#ffd43b',sim.hist?1:2);}
function tick(dt){T+=dt;watch(dt);eggTick(dt);plus=Math.max(0,plus-dt);sure=Math.max(0,sure-dt);cheer=Math.max(0,cheer-dt);if(wipe>0){const b=wipe;wipe-=dt;if(b>.25&&wipe<=.25&&wipeTo){const f=wipeTo;wipeTo=null;f()}if(wipe<0)wipe=0}refuse=Math.max(0,refuse-dt);for(const i in shake)shake[i]=Math.max(0,shake[i]-dt);lapse=Math.max(0,lapse-dt);
 if(mode==='play'){acc+=dt*(lapse>0?7:1);while(acc>=STEP){sim.step(STEP);acc-=STEP}sim.events.forEach(handle);sim.events=[];if(!held&&sim.done())setMode('real',true)}
 if(held){const w=held.w;w.vx=(held.x-w.x)*16;w.vy=(held.y-w.y)*16;w.x+=w.vx*dt;w.y+=w.vy*dt}
 for(const p of parts){p.l-=dt;if(p.fly){const k=1-Math.max(0,p.l)/1.1;p.x=p.x0+(12-p.x0)*k*k;p.y=p.y0+(36-p.y0)*k*k-Math.sin(k*3.14)*26;continue}p.vy+=190*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}parts=parts.filter(p=>p.l>0);for(const n of notes){n.l-=dt;n.y-=11*dt}notes=notes.filter(n=>n.l>0)}
let paused=false,raf=0;function frame(ms){if(paused)return;const dt=Math.min(.05,(ms-last)/1000||0);last=ms;tick(dt*PACE);draw();raf=requestAnimationFrame(frame)}
const at=e=>{const b=cv.getBoundingClientRect();return{x:(e.clientX-b.left)/b.width*W,y:(e.clientY-b.top)/b.height*H}};
let slop=0;
const find=p=>mode==='play'?[...sim.walkers].reverse().find(w=>w.st!=='sink'&&w.st!=='away'&&w.st!=='enter'&&Math.abs(w.x-p.x)<11+slop&&p.y<w.y+4+slop&&p.y>w.y-24-slop):null;
const atShed=p=>{const k=slop;slop=0;const r=p.x<28&&p.y>31&&p.y<72&&(p.y<50||!find(p));slop=k;return r};
function patch(w){w.vy=-120;w.vx=SPEED*w.d*.6;w.st='fall';dust(w.x,w.y-8,8,'#fff3bf',55);notes.push({x:w.x,y:w.y-28,s:'PATCHED',l:1});w.pn=(w.pn||0)+1;if(w.pn===5){say('Have you considered upgrading?',4);found('patch',w)}else say('Notice: PHP '+w.o.v+' patched. End of life is still '+w.o.b+'.')}
const startLapse=()=>{if(mode==='real')setMode('endless');lapse=20;found('lapse');say('Notice: skipping ahead, as PHP does')};
function setMode(m,arrived){sayUntil=0;cheer=0;held=null;lapse=0;notes=[];parts=[];if(m==='real'){mode='real';found('real');say(arrived?'Notice: you are up to date. These are the only ones left.':'Notice: these are the versions alive right now, standing where their age puts them',arrived?4:0);return}
 mode='play';if(m==='history'){sim=Sim(null,Date.now());say('Notice: PHP history, from the start. Nobody comes back.',3)}else{sim=loop;say('Deprecated: everything, eventually',1)}}
const turnMoon=()=>setMode({endless:'history',history:'real',real:'endless'}[which()]);
const toggleReal=()=>setMode(mode==='real'?'endless':'real');
cv.addEventListener('touchstart',e=>{if(held)e.preventDefault()},{passive:false});
cv.addEventListener('pointerdown',e=>{if(held||!e.isPrimary)return;cv.classList.add('mouse');chosen=null;if(paused){halted();return}slop=e.pointerType==='touch'?6:0;if(!slop)cv.focus({preventScroll:true});const p=at(e);if(wipe>0)return;if(mode==='shed'){e.preventDefault();shedDown(p);return}if(atShed(p)){enterShed();return}const w=find(p),gh=mode==='play'&&sim.ghosts.find(g=>Math.abs(p.x-g.x)<14&&Math.abs(p.y-(g.y-9))<15);if(gh&&!w){gone404(gh);return}if(!w&&(mode==='real'||lapse>0)&&p.x<26&&p.y>12&&p.y<31){days();return}if(!w&&mode==='play'){const q=TODO;if(p.x>q.x-3&&p.x<q.x+q.s.length*4+3&&p.y>q.y-3&&p.y<q.y+9){say('TODO: found it. Still to do.');found('todo');return}}if(w){held={w,x:p.x,y:p.y+9,p0:p,t:T,was:w.st};w.hop=0;w.run=false;cv.setPointerCapture(e.pointerId);e.preventDefault();return}
 if(p.x>328-slop&&p.y<13)startLapse();else if(Math.hypot(p.x-352,p.y-24)<16+slop)turnMoon()});
cv.addEventListener('mousedown',e=>{if(mode==='shed')e.preventDefault()});
cv.addEventListener('pointermove',e=>{if(held&&held.key)return;const p=at(e);if(mode==='shed'){const i=shedHit(p);cv.style.cursor=i>=0||(p.x>330&&(p.y<22||p.y>210))?'pointer':'default';if(i>=0&&i!==sel){sel=i;describe()}return}cv.style.cursor=(p.x>328&&p.y<13)||Math.hypot(p.x-352,p.y-24)<16||atShed(p)?'pointer':held?'grabbing':find(p)?'grab':'default';if(held){held.x=p.x;held.y=p.y+9;if(Math.hypot(p.x-held.p0.x,p.y-held.p0.y)>4)held.w.st='held'}});
const drop=()=>{if(!held)return;const w=held.w;w.look=0;if(w.st==='held'){w.st='fall';w.thrown=1;w.chute=0;w.vx=Math.max(-260,Math.min(260,w.vx));w.vy=Math.max(-300,Math.min(300,w.vy))}else patch(w);held=null};
cv.addEventListener('pointerup',drop);cv.addEventListener('pointercancel',drop);
// ---------- hidden things, and the collection that remembers them ----------
Object.assign(FONT,{'?':'71202','<':'12421','>':'42124','=':'07070','/':'11244'});
const ver=v=>VERS.find(o=>o.v===v);
function add(v,l,x,d,o){const w=Object.assign({o:ver(v),x,y:ground(LEDGES[l],x),vx:SPEED*d,vy:0,d,st:'walk',l,tm:0,step:0,sq:0,sv:0,spin:0},o);sim.walkers.push(w);return w}
let fx={ship:0,raptor:0,door:0,stare:0,sign:0,signNext:8},rareUntil=0;

const rare=(p,s)=>T>rareUntil&&Math.random()<p&&(rareUntil=T+s,true);
function born(w){const v=w.o.v;
 if(v==='5.3'){if(rare(1/8,12))w.jump=1;else if(rare(1/10,40))w.elvis=1}
 if(v==='7.0'&&rare(1/3,30))fx.shipAt=T+26; // after the PHP 6 ghost has gone
 if(v==='8.0'){if(rare(1/8,8))w.jit=1;else if(rare(1/6,28))w.chute=1}
 if(Math.random()<1e-4)w.saint=1}
const play=()=>{mode='play';lapse=0;sim=loop},live=()=>{if(mode==='real')setMode('endless')};
const stare=()=>{live();fx.stare=2;for(const w of sim.walkers)if(w.st==='walk'){w.st='stand';w.look=1}say("Parse error: syntax error, unexpected '::' (T_PAAMAYIM_NEKUDOTAYIM)",3);found('nekudo')};
const die=s=>{live();for(const w of sim.walkers)if(w.st==='walk'||w.st==='stand'){w.st='splat';w.look=0;w.tm=2.2;w.vx=0}fx.stare=0;say((s==='exit'?'die':'exit')+'() is also available. It is the same thing.',3);found('die')};
const logo=()=>{say('Removed in 5.5. Even the Easter eggs are end of life.',4);found('guid')};
const gone404=p=>{notes.push({x:p.x,y:p.y-28,s:'404',l:1.6});say('404 Not Found: PHP 6',3);found('null',p)};
const WARN='Warning: Cannot modify header information - headers already sent by (output started at index.html:1)';
const ob=()=>{say(WARN,5);found('source')};
const alive=()=>VERS.filter(o=>o.eol>Date.now()).length;
const info=()=>{const a=alive();console.log('%cX-Powered-By: '+VERS.length+' elephants, '+(VERS.length-a)+' deceased','font:14px monospace');found('console');return 'Long Term Unsupported'};
const days=()=>{const s=fx.sign>0;say(s?'Days since last deprecation: 1':'Days since last deprecation: 0',3)};
const EGGS=[
 ['elvis','Elvis operator','A 5.3 with a quiff. The ?: operator arrived in 5.3.',()=>{play();add('5.3',0,30,1,{elvis:1})},0,'ELVIS'],
 ['goto','goto','5.3 added goto. Here comes the raptor.',()=>{play();add('5.3',0,120,1,{jump:1})},0,'GOTO'],
 ['spaceship','Spaceship operator','<=> crossed the sky for 7.0.',()=>{play();fx.ship=.01},0,'SPACESHIP'],
 ['jit','JIT','Two seconds of speed, then the same pace as everyone else.',()=>{play();add('8.0',0,40,1,{jit:1})},0,'JIT'],
 ['nullsafe','Nullsafe parachute','8.0 fell more slowly, into the same lava.',()=>{play();add('8.0',3,105,-1,{chute:1})},0,'NULLSAFE'],
 ['days','Days since last deprecation','It reached 1.',()=>{mode='real';lapse=0;fx.signNext=1},0,'DAYS SINCE'],
 ['todo','Graffiti','It will be dealt with before launch.',()=>{play();say('TODO: found it. Still to do.',3)},0,'TODO'],
 ['nekudo','Paamayim Nekudotayim','You typed ::, and they all looked at you.',()=>{play();stare()},0,'NEKUDOTAYIM'],
 ['die','die()','They got up for the next request.',()=>{play();die('die')},0,'DIE'],
 ['guid','The lost logo','The hidden logo code PHP 5.5 removed.',logo,0,'LOST LOGO'],
 ['null','PHP 6','Not found.',()=>{play();sim.ghosts.push({x:90,y:62,t:0});gone404(sim.ghosts[sim.ghosts.length-1])},0,'PHP 6'],
 ['patch','Over-patching','Five patches on one elephant.',()=>{play();const w=add('7.2',0,60,1,{pn:4});patch(w)},0,'PATCHED'],
 ['tab','Your actual job','You left for 30 seconds.',()=>{timeout(true);setTimeout(()=>timeout(false),5000);say('Look at the tab title.',5)},0,'TIMED OUT'],
 ['console','X-Powered-By','You called phpinfo() in the console.',()=>{info();say('X-Powered-By: '+VERS.length+' elephants, '+(VERS.length-alive())+' deceased',4)},0,'POWERED BY'],
 ['source','Headers already sent','You read the source, then used ob_start().',ob,0,'HEADERS SENT'],
 ['real','Real time','You saw a full moon.',()=>{mode='real';lapse=0},0,'REAL TIME'],
 ['lapse','Timelapse','You clicked the dead.',()=>{play();startLapse()},0,'TIMELAPSE'],
 ['refuse','Class "LTS" not found','You threw one at the temple.',()=>{play();add('8.4',3,105,-1,{st:'fall',x:66,y:160,vx:-70,vy:-40})},0,'LTS REFUSED'],
 ['temple','The one that got in','Nobody will believe you.',()=>{play();add('8.3',3,110,-1,{saint:1})},0,'LTS GRANTED']];
const list=()=>EGGS;
const KEY='long-term-unsupported.found';let got={};
try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');if(o&&typeof o==='object'&&!Array.isArray(o))for(const e of EGGS)if(typeof o[e[0]]==='number')got[e[0]]=o[e[0]]}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(got));return true}catch(e){return false}};
let kept=true;
// the collection lives in the shed: a trophy room, with 4.0 as caretaker
let home='play',sel=0,wipe=0,wipeTo=null,sure=0,plus=0;
const CX=i=>14+(i%5)*76,CY=i=>26+(i/5|0)*44;
function count(){const L=list();return[L.filter(e=>got[e[0]]).length,L.length]}
function found(id,at){if(got[id])return;got[id]=Date.now();kept=store();plus=2.5;share();if(at&&mode==='play')parts.push({x:at.x,y:at.y-10,l:1.1,c:'#ffd43b',fly:1,x0:at.x,y0:at.y-10})}
const cells=()=>list().length+1; // the last cell is the terminal
const describe=()=>{const e=list()[sel];say(!e?'Terminal: press it to type something':got[e[0]]?e[1]+'. '+e[2]+' Press to see it again.':'NULL. Not found yet.',.1)};
const swap=to=>{if(wipe>0)return;wipe=.5;wipeTo=to};
function enterShed(){swap(()=>{home=mode;mode='shed';held=null;lapse=0;sel=0;sure=0;log.setAttribute('aria-live','polite');const[n,m]=count();say(n===m?'All '+m+' found. Nothing left to find, and nothing left to support.':n+' of '+m+' found. The rest are still undefined.'+(kept?'':' This browser will not save them.'),.1)})}
function leaveShed(then){swap(()=>{mode=home==='real'?'real':'play';form.hidden=true;log.removeAttribute('aria-live');if(then)then();else say('Deprecated: everything, eventually',1)})}
function press(){const e=list()[sel];if(!e){form.hidden=false;syncForm();input.focus({preventScroll:false});say('Type something PHP would understand.',.1);return}if(got[e[0]])leaveShed(e[3]);else describe()}
const form=document.createElement('form'),input=document.createElement('input');form.hidden=true;form.style.cssText='display:flex;gap:8px;align-items:center;padding:0 4px;font:16px ui-monospace,Menlo,monospace';input.style.cssText='flex:1;min-width:0;font:inherit;color:#e6e8fa;background:#10122a;border:2px solid #6c74c4;padding:8px;min-height:44px;box-sizing:border-box';
const syncForm=()=>{form.style.display=form.hidden?'none':'flex'};new MutationObserver(syncForm).observe(form,{attributes:true,attributeFilter:['hidden']});syncForm();
input.setAttribute('aria-label','PHP prompt');input.autocapitalize='none';input.autocomplete='off';input.spellcheck=false;input.maxLength=80;form.append('php >',input);log.after(form);
form.onsubmit=ev=>{ev.preventDefault();const s=input.value.trim();input.value='';if(!s)return;leaveShed(()=>{if(!command(s))say('Parse error: syntax error, unexpected end of life',3)})};
function shedHit(p){for(let i=0;i<cells();i++)if(p.x>=CX(i)&&p.x<CX(i)+68&&p.y>=CY(i)&&p.y<CY(i)+40)return i;return-1}
function shedDown(p){if(p.x>346&&p.y<22){leaveShed();return}if(p.x>330&&p.y>210){if(!count()[0])return;if(sure>0){got={};kept=store();sure=0;say('unset($found). Everything is NULL again.',.1)}else{sure=3;say('Press again to forget everything.',.1)}return}const i=shedHit(p);if(i<0)return;sel=i;describe();press()}
function shedKey(k){const n=cells();if(k==='Escape'){leaveShed();return true}if(k==='Enter'||k===' '){press();return true}const m={ArrowRight:1,ArrowLeft:-1,ArrowDown:5,ArrowUp:-5}[k];if(!m)return false;sel=Math.max(0,Math.min(n-1,sel+m));describe();return true}
// 24 by 20 pictures
const PIC={
 elvis:(x,y)=>HAIR.forEach((r,j)=>[...r].forEach((q,i)=>{const c={k:'#0b0c1c',b:'#8a4b22',h:'#ffc078'}[q];if(c)R(c,x+5+i,y+6+j,1,1)})),
 goto:(x,y)=>{const c='#2b8a3e';R(c,x+7,y+7,8,4);R(c,x+2,y+8,6,2);R(c,x+14,y+3,2,6);R(c,x+15,y+2,6,3);R('#ffd43b',x+17,y+3,1,1);R(c,x+9,y+11,2,6);R(c,x+13,y+11,2,6)},
 spaceship:(x,y)=>text('<=>',x+1,y+5,'#cfd3ff',2),
 jit:(x,y)=>{R('#ffd43b',x+11,y+2,5,6);R('#ffd43b',x+8,y+8,8,3);R('#ffd43b',x+8,y+11,4,6)},
 nullsafe:(x,y)=>{R('#fff3bf',x+6,y+2,12,2);R('#fff3bf',x+3,y+4,18,5);R('#cfd3ff',x+3,y+9,1,5);R('#cfd3ff',x+20,y+9,1,5);R('#69db7c',x+8,y+13,8,5)},
 days:(x,y)=>{R('#f8f0d0',x+2,y+2,20,15);text('DAYS',x+5,y+4,'#15172f');text('1',x+10,y+10,'#2b8a3e')},
 todo:(x,y)=>{R('#6b4a2f',x+1,y+5,22,12);R('#4caf50',x+1,y+4,22,2);text('TODO',x+4,y+9,'#b58d63')},
 nekudo:(x,y)=>text('::',x+5,y+5,'#ff8fab',2),
 die:(x,y)=>{text('X X',x+3,y+6,'#ff6b6b');R('#15172f',0,0,0,0);R('#ff6b6b',x+3,y+13,18,3);text('X',x+19,y+6,'#ff6b6b')},
 guid:(x,y)=>{R('#e6e8fa',x+2,y+3,20,14);R('#8a93c8',x+3,y+4,18,12);text('X',x+10,y+7,'#c92a2a')},
 null:(x,y)=>{g.save();g.beginPath();g.rect(x-2,y-1,28,23);g.clip();ghost({x:x+12,y:y+18},T);g.restore()},
 patch:(x,y)=>{R('#e8b48a',x+2,y+7,20,7);R('#c98f62',x+8,y+7,8,7);for(let i=0;i<4;i++)R('#e8b48a',x+9+(i%2)*4,y+8+(i>>1)*3,1,1)},
 tab:(x,y)=>{R('#4a4f69',x+1,y+6,22,11);R('#f1f3ff',x+1,y+3,12,5);R('#f1f3ff',x+2,y+8,20,8);R('#15172f',x+4,y+11,12,1)},
 console:(x,y)=>{R('#0b0c1c',x+1,y+2,22,15);text('> .',x+3,y+6,'#69db7c')},
 source:(x,y)=>{R('#fff',x+4,y+1,16,17);for(let i=0;i<5;i++)R(i===1?'#c92a2a':'#8a93c8',x+6,y+4+i*3,i%2?12:8,1)},
 real:(x,y)=>{for(let r=-7;r<=7;r++){const w=Math.sqrt(49-r*r)|0;R('#f3edcf',x+12-w,y+10+r,w*2+1,1)}R('#d8d0aa',x+8,y+7,3,3)},
 lapse:(x,y)=>{R('#ffd43b',x+3,y+5,3,10);R('#ffd43b',x+6,y+7,3,6);R('#ffd43b',x+9,y+9,2,2);R('#ffd43b',x+12,y+5,3,10);R('#ffd43b',x+15,y+7,3,6);R('#ffd43b',x+18,y+9,2,2)},
 refuse:(x,y)=>{R('#e6dcc0',x+3,y+4,18,13);R('#3a2c1c',x+8,y+6,8,11);text('X',x+10,y+9,'#ff6b6b')},
 temple:(x,y)=>{for(let i=0;i<5;i++)R('#e6dcc0',x+4+i*2,y+6-i,16-i*4,1);R('#c9c0a8',x+3,y+7,18,2);for(const c of[4,9,13,18])R('#fff6dc',x+c,y+9,2,7);R('#ffd43b',x+11,y+10,2,6);R('#8a826e',x+2,y+16,20,2)}};
function shed(){const t=T;R('#2a1c12',0,0,W,H);for(let x=0;x<W;x+=25){R('#3a281a',x,0,24,210);R('#422e1e',x+2,0,1,210)}for(let k=0;k<3;k++)R('#24170e',0,66+k*44,W,2);R('#553a24',0,210,W,30);R('#6b4a2f',0,210,W,2);
 R('#1c120b',0,0,W,21);const[n,m]=count();text('FOUND '+n+' OF '+m,10,6,n===m?'#69db7c':'#ffe8a3',2);R('#8a5a12',346,3,48,15);R('#15172f',347,4,46,13);mid('OUT',370,6,'#ffd43b',2);
 const L=list();for(let i=0;i<=L.length;i++){const x=CX(i),y=CY(i),e=L[i],ok=e&&got[e[0]],fx=x+20;R(sel===i?'#ffd43b':ok?'#b8893f':'#4d3520',fx-2,y,32,27);R(ok||!e?'#1b1e4b':'#20140c',fx,y+2,28,23);
  if(!e){R('#0b0c1c',fx+2,y+4,24,18);text('PHP>',fx+4,y+8,'#69db7c');if((t*2|0)%2)R('#69db7c',fx+20,y+8,3,5)}else if(ok)PIC[e[0]](fx+2,y+3);else mid('?',fx+14,y+10,'#5c4128',2);
  const lab=!e?'TYPE':ok?e[5]:'NULL';mid(lab,x+34,y+30,ok||!e?'#ffe8a3':'#8a6a48')}
 const px=60+((t*9)%360>180?360-(t*9)%360:(t*9)%360),d=(t*9)%360>180?-1:1;body({o:ver('4.0'),x:px,y:230,d,st:'walk',vx:9*d,step:t*9*8/STRIDE,sq:0,sv:0,spin:0},t);
 R('#1c120b',330,216,64,14);mid(sure>0?'SURE?':'FORGET',362,220,sure>0?'#ff8f8f':'#8a6a48')}
function shedSign(){const[n,m]=count();text(n+' OF '+m,2,33,plus>0&&(T*6|0)%2?'#fff':'#ffd43b')}
const GUID='PHPE9568F36-D428-11D2-A769-00AA001ACF42';
function command(s){const k=s.toLowerCase().replace(/[;\s]/g,'').replace(/\(\)$/,'');if(k==='::')stare();else if(k==='die'||k==='exit')die(k);else if(k==='ob_start')ob();else if(k==='phpinfo'){info();say('X-Powered-By: '+VERS.length+' elephants, '+(VERS.length-alive())+' deceased',4)}else if(s.toUpperCase().replace(/^[?=]+/,'')===GUID)logo();else return false;return true}
// typed words work anywhere on the page; single-letter shortcuts wait to see whether a word is coming
let typed='',lastKey=0,short=0;
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.target===cv){cv.classList.remove('mouse');if(steer(e.key)){e.preventDefault();return}}if(e.target===cv&&!paused&&mode==='shed'&&shedKey(e.key)){e.preventDefault();return}if(e.key.length>1||paused&&e.key.toLowerCase()!=='s'||mode==='shed'&&e.key.toLowerCase()!=='s'||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
 const now=performance.now(),k=e.key.toLowerCase(),word=now-lastKey<600;lastKey=now;clearTimeout(short);typed=(word?typed:'').concat(k).slice(-10);
 for(const c of ['::','die','exit','ob_start'])if(typed.endsWith(c)){typed='';command(c);return}
 if(!word&&e.target===cv)short=setTimeout(()=>{if(k==='s')setPaused(!paused);if(paused||mode==='shed')return;if(k==='t')startLapse();if(k==='c')enterShed();if(k==='r')toggleReal();if(k==='m')turnMoon();if(k==='p')fix()},600)});
const title=document.title;let away=0,late=false;
function timeout(on){document.title=on?'Maximum execution time of 30 seconds exceeded':title}
document.addEventListener('visibilitychange',()=>{clearTimeout(away);if(document.hidden)away=setTimeout(()=>{late=true;timeout(true)},30000);else{timeout(false);if(late)found('tab');late=false}});
// the page around the game shows which secrets are found, and can open the collection
function share(){if(root.LTS)document.dispatchEvent(new CustomEvent('lts:secrets',{detail:root.LTS.secrets()}))}
root.LTS={secrets:()=>EGGS.map(e=>({id:e[0],name:e[1],found:!!got[e[0]]})),collection(){if(paused)setPaused(false);if(mode!=='shed')enterShed();cv.focus({preventScroll:true})}};share();
root.phpinfo=info;console.log('%cX-Powered-By: '+VERS.length+' elephants, '+(VERS.length-alive())+' deceased','font:14px monospace');console.log('phpinfo() is still available. Type it here.');
// things drawn for the jokes
const TODO={x:112,y:150,s:'// TODO: REMOVE BEFORE LAUNCH (2009)',c:'#b58d63',l:2};
Object.assign(FONT,{'(':'12221',')':'42224'});
// letters follow the ground, start below the grass and stop where the dirt does
function graffiti(){const t=TODO;[...t.s].forEach((ch,k)=>{const f=FONT[ch];if(!f)return;for(let r=0;r<5;r++)for(let b=0;b<3;b++){if(!(f[r]&(4>>b)))continue;const x=t.x+k*4+b,th=Math.round(9+Math.sin(x*.21)*2+Math.sin(x*.07)*2);if(r+4<th)R(t.c,x,ground(LEDGES[t.l],x)+r+4,1,1)}})}
const HAIR=['...kkkkkkkk..','.kkhhhbhbbbk.','.kbbbhbbbhbbk','kbbbhhbbbbbbk','kbbbhbbbbhbk.','kbbbbbbbbbk..','kbbbhbbbkk...'];
function hair(P,hy){const c={k:'#0b0c1c',b:'#8a4b22',h:'#ffc078'};HAIR.forEach((r,j)=>[...r].forEach((q,i)=>{if(c[q])P(c[q],i-2,hy+j-HAIR.length+1,1,1)}))}
function back(){const t=T;
 graffiti();
 if(fx.ship>0){const x=fx.ship*26-16,y=24+Math.sin(t*2)*2;text('<=>',x,y,'#cfd3ff');if((t*6|0)%2)R('#ffd43b',x-3,y+2,2,1)}
 if(fx.raptor>0){const x=92+fx.raptor*32,y=109,c='#17193a',b=Math.sin(t*14)>0?1:0;R(c,x,y-12-b,11,5);R(c,x-9,y-11-b,9,2);R(c,x+9,y-17-b,3,7);R(c,x+10,y-19-b,8,3);R(c,x+11,y-16-b,5,1);R('#ffd43b',x+13,y-18-b,1,1);R(c,x+11,y-9-b,2,1);R(c,x+2+b*2,y-8,2,8);R(c,x+7-b*2,y-8,2,8)}
 if(mode==='real'||lapse>0){R('#7d593a',5,27,1,14);R('#7d593a',20,27,1,14);R('#15172f',2,12,22,17);R('#f8f0d0',3,13,20,15);text('DAYS',6,15,'#15172f');text(fx.sign>0?1:0,11,22,fx.sign>0?'#2b8a3e':'#c92a2a')}
 const s=sim.walkers.find(w=>w.st==='enter');if(s&&mode==='play')for(let i=0;i<3;i++){R('#34384e',48+i*8,190,7,4);R('#9197b5',48+i*8,190,7,1)}
 if(fx.door>0)R('#2a1f16',21,169,5,16)}
function front(){if(mode!=='play')return;if(pickable(chosen)){const x=Math.round(chosen.x),y=Math.round(chosen.y-(chosen.hop||0))-35+Math.round(Math.sin(T*6));R('#15172f',x-5,y-1,11,3);R('#ffd43b',x-4,y,9,1);R('#15172f',x-3,y+2,7,2);R('#ffd43b',x-2,y+1,5,1);R('#ffd43b',x-1,y+2,3,1);R('#ffd43b',x,y+3,1,1)}for(const w of sim.walkers){
  if(w.look&&w.st==='stand'){const x=Math.round(w.x+w.d*5),y=Math.round(w.y);R(w.o.c,x-3,y-11,6,5);R('#fff',x-3,y-11,3,3);R('#fff',x+1,y-11,3,3);R('#15172f',x-2,y-10,1,2);R('#15172f',x+2,y-10,1,2)}
  if(w.open&&w.st==='fall'){const x=Math.round(w.x),y=Math.round(w.y-37),K='#15172f';R(K,x-12,y,25,9);R('#fff3bf',x-11,y+1,23,7);R(K,x-8,y-2,17,2);R('#fff3bf',x-7,y-1,15,2);mid('?->',x+1,y+2,K);R('#cfd3ff',x-11,y+9,1,8);R('#cfd3ff',x+11,y+9,1,8)}}}
function eggTick(dt){if(mode==='play')for(const w of sim.walkers)if(w.elvis&&w.x>60)found('elvis',w);
 if(fx.shipAt&&T>fx.shipAt&&mode==='play'){fx.shipAt=0;fx.ship=.01}
 if(fx.ship>0&&mode==='play'){if(fx.ship<1&&fx.ship+dt>=1)found('spaceship');fx.ship+=dt;if(fx.ship>17)fx.ship=0}
 if(fx.raptor>0){fx.raptor+=dt;if(fx.raptor>9)fx.raptor=0}
 fx.door=Math.max(0,fx.door-dt);
 if(fx.stare>0&&(fx.stare-=dt)<=0)for(const w of sim.walkers)if(w.look){w.look=0;if(w.st==='stand')w.st='walk'}
 if(mode==='real'||lapse>0){if(fx.sign>0){if((fx.sign-=dt)<=0){say('Deprecated: '+pick(DEP),3);fx.signNext=40+Math.random()*50}}else if((fx.signNext-=dt)<=0){fx.sign=1.2;say('Days since last deprecation: 1',1.2);found('days')}}else fx.sign=0}
for(let i=0;i<60*64;i++)sim.step(STEP);sim.events=[];sim.dead=0;say('Deprecated: everything, eventually');if(location.search.toUpperCase()==='?='+GUID)logo();
const graves=document.getElementById('graves');if(graves){const link=(t,u,d)=>{const a=document.createElement('a');a.textContent=t;a.href=u;if(d)a.title=d;graves.append(a,' ')};
 const bury=()=>{graves.textContent='Here lie ';for(const o of VERS)if(o.eol<=Date.now()){const bare=o.v==='4.0'||o.v==='5.0';link(o.v,'https://www.php.net/releases/'+(bare?'#'+o.v+'.0':o.v.replace('.','_')+'_0.php'),o.a+' to '+o.b)}};
 bury();let n=alive();setInterval(()=>{if(alive()!==n){n=alive();bury()}},1000)}
// playing without a pointer: choose, patch, carry and throw
let chosen=null;const said=document.getElementById('said'),tell=s=>{if(said)said.textContent=s};
const pickable=w=>!!w&&sim.walkers.includes(w)&&!['sink','away','enter','gone'].includes(w.st);
function choose(d){if(mode==='shed'){sel=(sel+d+cells())%cells();describe();return}
 const L=mode==='real'?spots(Date.now()):sim.walkers.filter(pickable);if(!L.length){tell('Nobody here.');return}
 let i=L.findIndex(w=>mode==='real'?chosen&&w.o===chosen.o:w===chosen);i=i<0?(d>0?0:L.length-1):(i+d+L.length)%L.length;chosen=L[i];
 const o=chosen.o;if(mode==='real')say('PHP '+o.v+' is alive until '+o.b+'.',2);tell('PHP '+o.v+', end of life '+o.b)}
function target(){if(mode!=='play')return null;if(!pickable(chosen))chosen=sim.walkers.find(w=>w.st==='walk')||null;return chosen}
function fix(){const w=held?null:target();if(w){patch(w);tell(log.textContent)}}
function lift(){if(held){const v=held.w.o.v;drop();tell('PHP '+v+' dropped');return}const w=target();if(!w)return;w.hop=0;w.run=false;w.st='held';held={w,x:w.x,y:w.y-14,key:1};tell('Holding PHP '+w.o.v)}
function hurl(){const w=held?null:target();if(!w)return;w.st='fall';w.hop=0;w.run=false;w.look=0;w.thrown=1;w.chute=0;w.vx=w.d*170;w.vy=-150;tell('PHP '+w.o.v+' thrown')}
const halted=()=>{log.textContent='Warning: pause(): Unable to prevent the inevitable';tell(log.textContent)};
// true when the key was used here
function steer(k){if(paused)return k==='Enter'||k===' '?(halted(),true):false;if(mode==='shed'||wipe>0)return false;
 const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];
 if(held&&held.key){if(m){held.x=Math.max(8,Math.min(W-8,held.x+m[0]*12));held.y=Math.max(20,Math.min(LAVA,held.y+m[1]*12));return true}if(k==='Escape'){lift();return true}}
 if(m&&m[0]&&!held){choose(m[0]);return true}if((k==='Enter'||k===' ')&&mode==='play'){lift();return true}return false}
cv.addEventListener('blur',()=>{if(held&&held.key)drop()});
const pb=document.getElementById('pause');
function setPaused(on,quiet){if(on===paused)return;if(on&&held)drop();paused=on;if(pb)pb.textContent=on?'Resume':'Pause';if(on){cancelAnimationFrame(raf);if(!quiet)halted();return}
 seen=Date.now();last=performance.now();sayUntil=0;say('Notice: resumed. Nothing was extended.',2);tell('Resumed');raf=requestAnimationFrame(frame)}
if(pb)pb.onclick=()=>setPaused(!paused);
const keys=document.getElementById('keys');if(keys)for(const[t,f]of[['Next',()=>choose(1)],['Patch',()=>mode==='shed'?press():fix()],['Throw',hurl],['Moon',()=>{if(mode!=='shed'){turnMoon();tell('Moon: '+which())}}],['Timelapse',()=>{if(mode!=='shed')startLapse()}],['Collection',()=>mode==='shed'?leaveShed():enterShed()]]){const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>{if(paused)halted();else if(!(wipe>0))f()};keys.append(b)}
if(matchMedia('(prefers-reduced-motion: reduce)').matches){draw();setPaused(true,true);if(pb)pb.textContent='Start the parade'}else raf=requestAnimationFrame(frame);
})(this);

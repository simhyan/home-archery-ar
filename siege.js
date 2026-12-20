// 적막기(임진왜란): 앞쪽 120도에서 다가오는 왜군을 막는다. 맵 0은 성안, 맵 1은 성벽(성문이 깨질 때까지)
// 방장 폰(혼자면 이 폰)이 적을 움직이고, 다른 폰은 0.1초마다 받은 자리를 부드럽게 따라 그린다.
// 적의 자리는 (각도 a, 거리 r)로 적는다. a=0이 시작할 때 본 앞쪽, 오른쪽이 +.
import * as THREE from 'three';
import {FOES,makeFoe,warm,loadArt,artReady,light,GLOW} from './foes.js';
import {makeFx,makeHand,makeStage,makePano} from './stage.js';
import {makeRampart,HIGH,GATE_R} from './rampart.js';
import {createSound} from './sound.js';
import {makePunch,makeVibe} from './impact.js';
import {makeArrow,COLORS} from './models.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), num=v=>Number.isFinite(v)?v:0;

// ---------- 조절할 값들 ----------
export const WAVES=50, LIFE=5;
// 무기: 한 번에 드는 수, 쏘는 간격(초), 다시 채우는 시간(초), 힘(머리는 두 배), 방패를 깎는 횟수, 날아가는 빠르기(m/s)
export const ARMS=[{name:'돌팔매',short:'돌팔매',mag:15,gap:.22,re:.8,dmg:1,brk:1,v:42},{name:'활',short:'활',mag:8,gap:.8,re:1.5,dmg:3,brk:2,v:60},{name:'승자총통',short:'승자총통',mag:1,gap:.3,re:2.2,dmg:3,brk:3,v:90},{name:'비격진천뢰',short:'진천뢰',mag:1,gap:.6,re:0,dmg:8,brk:9,v:15}];
const BOMBS=3, BLAST=3.2, CONE=.14;              // 한 판에 쓰는 비격진천뢰, 터지는 반지름(m), 승자총통이 퍼지는 각도(라디안)
const EDGE=60*Math.PI/180, FIRST=.5, FAR=13;      // 나오는 각도 한쪽(라디안), 첫 스테이지의 각도, 나오는 거리(m)
const PACE=1.6, WAIT=10, CROWD=15;               // 다가오는 빠르기 배율, 쓰러진 뒤 코인을 기다리는 시간(초), 한꺼번에 나와 있는 적
// 스테이지 50개. d는 어려운 정도(1~20)로, 앞에서 빨리 오르고 뒤로 갈수록 천천히 오른다
const hard=n=>1+19*Math.pow((Math.min(n,WAVES)-1)/(WAVES-1),.7), bossAt=n=>n%5===0;
// 적의 종류는 foes.js의 순서(0 칼잡이, 1 자객, 2 조총병, 3 방패병, 4 큰칼잡이, 5 왜장, 6 기마병, 7 사다리병). 스테이지마다 많이 나오는 적이 돌아가며 바뀐다
const THEME=[[5,1,1,1,1,0,1,2],[2,4,1,0,0,0,4,1],[3,0,5,2,0,0,0,1],[2,1,1,4,2,0,0,1],[3,2,2,2,1,0,2,2],[1,0,1,1,3,0,1,4],[1,6,0,0,0,0,3,0],[2,1,2,1,3,0,1,1]], OPEN=[0,2,2.6,4,5,0,3.6,1.8];
export function stage(n){let a=n*7919+17;const R=()=>(a=a*16807%2147483647)/2147483647,d=hard(n),w=THEME[(n-1)%THEME.length].map((v,k)=>d>=OPEN[k]?v:0),sum=w.reduce((x,y)=>x+y),b=bossAt(n),l=[];
  for(let i=Math.round((6+d*.65)*(b?.7:1));i>0;i--){let q=R()*sum,k=0;while((q-=w[k])>0&&k<7)k++;l.push(k)}
  if(b){l.splice(Math.ceil(l.length*.3),0,5);if(n===WAVES)l.splice(Math.ceil(l.length*.75),0,5)}return l}
export const BOSSES=['붉은 왜장','푸른 왜장','검은 왜장','초록 왜장','황금 왜장'], bossNo=n=>Math.min(4,Math.floor((n-1)/10));
const bossHp=n=>Math.round((15+hard(n)*1.2)*(n===WAVES?.85:1));
const speed=n=>1+Math.min(hard(n),16)*.02, rest=(n,p)=>Math.max(1,2.2-hard(n)*.075)*(bossAt(n)?1.3:1)/(p>1?1.5:1);   // 스테이지마다 빨라지는 정도, 적이 나오는 간격(초)
// 왜장의 원거리 기술: k 0 불화살(빠르고 한 발에 깨짐), 1 불덩이(느리고 여러 발), n 개수
const CAST=1.15, BOLT=[{v:5,hp:1,r:.5,pts:10},{v:2.8,hp:3,r:.62,pts:25}];   // 힘을 모으는 시간, 빠르기(m/s), 깨지는 데 필요한 힘, 크기(m), 점수
const SKILL=[[[0,1]],[[0,2],[1,1]],[[0,2],[1,1],[0,2]],[[0,3],[1,1]],[[0,3],[1,2],[0,2]]];

// 성벽 맵: 성문 힘, 무리를 막을 때 고치는 양, 나오는 거리, 성문 앞에 모이는 폭(라디안)
export const GATE=50;const FIX=n=>n<=9?GATE:4,FAR2=21,LANE=.17;
export const fullOf=m=>m?GATE:LIFE;
const stopOf=(m,k)=>m?FOES[k].bow?14:GATE_R+1.45+(FOES[k].big?.25:0)+(FOES[k].beast?.55:0):FOES[k].stop;
const lane=(m,r)=>m?Math.min(EDGE,LANE+Math.max(0,r-GATE_R-1.6)*.1):EDGE;   // 성문에 가까울수록 가운데로 모인다
// 성벽 맵에 나오는 무리. 10번째 다음부터는 새로 지어낸다. 3, 6, 9, 10번째와 그 뒤 세 무리마다 왜장(체력은 WBOSS, 나머지는 foes.js 값)
const WALLS=['0000','00707','00025','0371030','064106','0170265','302732','4610163','34025361','1406273164'],WBOSS={3:8,6:12,9:15};
function horde(n){if(n<=WALLS.length)return[...WALLS[n-1]].map(Number);const q=[...Array(Math.min(30,Math.round(10+(n-10)*1.6)))].map(()=>[0,1,1,2,3,4,6,7,4][Math.floor(Math.random()*9)]);if(n%3===0)q.splice(q.length>>1,0,5);return q}

// ---------- 전투 계산(화면과 무관) ----------
export const newWar=(n,m=0,from=1)=>({n,m,wave:m?0:from-1,gap:2.6,life:fullOf(m),list:[],bolts:[],queue:[],late:[],next:0,id:1,ev:[],ps:[...Array(4)].map(()=>({s:0,k:0,h:0})),over:null,lastA:0,down:0,coins:0});
const skill=(W,e)=>{const l=SKILL[bossNo(W.wave)];return l[e.q%l.length]};
const windOf=(k,m)=>m&&k===5?2:FOES[k].bow?1.5:FOES[k].big?1.2:.9;     // 무기를 치켜들고 있는 시간
function spawn(W){const k=W.queue.shift(),T=FOES[k],m=W.n>1&&(W.m?k===5:T.big)?1.6:1,side=W.wave<=1?FIRST:EDGE;
  let a=0;for(let i=0;i<8;i++){a=k===5?(Math.random()-.5)*.8:W.m?(Math.random()-.5)*(W.wave<=1?1:1.9):(Math.random()+Math.random()-1)*side;if(Math.abs(a-W.lastA)>.3)break} // 가운데 쪽에서 더 자주 나온다
  W.lastA=a;
  const hp=Math.round((k===5?W.m?WBOSS[W.wave]||T.hp:bossHp(W.wave):T.hp)*m),e={id:W.id++,k,a,r:(W.m?FAR2:FAR)+Math.random()*2,hp,max:hp,sh:T.sh,s:0,t:0,c:1.2,q:0,z:Math.random()*6};W.list.push(e);W.ev.push({t:'spawn',id:e.id,k,a})}
export function stepWar(W,dt){if(W.over)return;
  if(W.down>0){W.down-=dt;if(W.down<=0){W.down=0;W.over={win:false}}return}   // 쓰러져 있는 동안은 모두 멈춘다
  if(W.gap>0){W.gap-=dt;if(W.gap<=0){W.wave++;W.queue=W.m?horde(W.wave):stage(W.wave);if(W.n>1)W.queue=W.queue.flatMap((k,i)=>k!==5&&(W.m?i%2===0:i%3!==2)?[k,k]:[k]);W.next=0;W.ev.push({t:'wave',n:W.wave})}return}
  W.next-=dt;if(W.queue.length&&W.next<=0&&W.list.length<(W.m?18:CROWD)){spawn(W);W.next=(W.m?Math.max(.55,2-W.wave*.1)/(W.n>1?1.5:1):rest(W.wave,W.n))*(.75+Math.random()*.5)}
  for(const e of W.list){const T=FOES[e.k];e.t+=dt;if(!W.m&&e.k===5&&!e.s&&(e.c-=dt)<=0&&e.r>T.stop+1.2){e.s=3;e.t=0;W.ev.push({t:'cast',id:e.id,k:skill(W,e)[0]})}
    if(e.s===3){if(e.t>=CAST){const[k,n]=skill(W,e);e.q++;e.c=Math.max(2.4,3.6-hard(W.wave)*.06);e.s=2;e.t=0;for(let i=0;i<n;i++)W.bolts.push({id:W.id++,by:e.id,k,a:clamp(e.a+(i-(n-1)/2)*.27,-EDGE,EDGE),r:e.r-.6,hp:BOLT[k].hp,at:i*.22})}}
    else if(e.s===0){const stop=stopOf(W.m,e.k);if(e.r>stop){e.a*=1-.05*dt;if(W.m){const l=T.bow?EDGE:lane(1,e.r);e.a+=(clamp(e.a,-l,l)-e.a)*Math.min(1,dt*3)}e.r=Math.max(stop,e.r-T.v*(W.m?1.35*(1.1+Math.min(W.wave,20)*.025):PACE*speed(W.wave))*(T.jump?e.t%1<.5?2:0:1)*dt);if(e.k===1)e.a=clamp(e.a+Math.cos(e.t*2.6+e.z)*1.7/Math.max(3,e.r)*dt,-EDGE,EDGE)}else{e.s=1;e.t=0}}
    else if(e.s===1){if(e.t>=windOf(e.k,W.m)){e.s=2;e.t=0;e.b=0;if(T.bow)W.ev.push({t:'arrow',id:e.id});W.late.push({at:T.bow?1.2:.12,d:W.m&&e.k===5?4:W.m&&T.bow?2:T.dmg,a:e.a,id:T.bow?0:e.id})}}
    else if(!W.m&&e.r>T.stop+.3){if(e.t>=.75){e.s=0;e.t=0}}   // 멀리서 기술을 쓴 뒤에는 다시 걷는다
    else if(e.t>=(T.bow?2.6:1.6)){e.s=1;e.t=0}}
  for(const b of W.bolts){if(b.at>0){b.at-=dt;continue}b.r-=BOLT[b.k].v*(1+hard(W.wave)*.012)*dt;if(b.r<.8){b.hp=0;W.late.push({at:0,a:b.a,id:0})}}W.bolts=W.bolts.filter(b=>b.hp>0);
  // 가까이에서 서로 겹치지 않게
  for(const p of W.list)for(const q of W.list)if(p.id<q.id&&Math.abs(p.r-q.r)<1.2){const w=.6/Math.max(1.5,Math.min(p.r,q.r)),d=q.a-p.a;if(Math.abs(d)<w){const g=(d<0?-1:1)*(w-Math.abs(d))*dt*1.5;p.a=clamp(p.a-g,-EDGE,EDGE);q.a=clamp(q.a+g,-EDGE,EDGE)}}
  for(const x of W.late){x.at-=dt;if(x.at<=0&&!W.over&&(!x.id||W.list.some(e=>e.id===x.id))){W.life=Math.max(0,W.life-(W.m?x.d*(W.n>1?.75:1):1));W.ev.push({t:'hurt',a:x.a});if(!W.life){W.down=W.m?2.4:WAIT;W.ev.push({t:'down'});break}}}
  if(W.down){W.late=[];W.bolts=[];return}
  W.late=W.late.filter(x=>x.at>0);
  if(!W.over&&!W.queue.length&&!W.list.length&&!W.late.length&&!W.bolts.length){if(!W.m&&W.wave>=WAVES)W.over={win:true};else{W.gap=W.m?3:2;W.life=Math.min(fullOf(W.m),W.life+(W.m?FIX(W.wave):1));W.ev.push({t:'clear',n:W.wave})}}}
// 코인: 생명을 다 채우고, 가까이 온 적은 뒤로 물러난다
export function coinWar(W){if(W.over||!W.down||W.m)return;W.down=0;W.coins++;W.life=LIFE;W.late=[];for(const e of W.list){e.s=0;e.t=0;e.r=Math.min(FAR,Math.max(e.r,FOES[e.k].stop)+7)}W.ev.push({t:'coin'})}
export function hitWar(W,i,id,head,w=0){const A=ARMS[w]||ARMS[0],n=A.dmg*(head?2:1);const e=W.list.find(x=>x.id===id),p=W.ps[i],b=W.bolts.find(x=>x.id===id);if(!p||W.over||W.down)return;
  if(b){b.hp-=A.dmg;if(b.hp<=0){W.bolts=W.bolts.filter(x=>x!==b);p.s+=BOLT[b.k].pts}W.ev.push({t:'bolt',id,i,x:b.hp<=0,n:BOLT[b.k].pts});return}
  if(!e)return;
  if(w===3)e.sh=0;
  if(e.sh>0&&!head){e.sh=Math.max(0,e.sh-A.brk);W.ev.push({t:'block',id,i,b:e.sh<=0});return}
  e.hp-=n;if(head)p.h++;
  if(e.hp<=0){const n=Math.round(FOES[e.k].pts*(head?1.5:1));p.s+=n;p.k++;W.list=W.list.filter(x=>x!==e);W.bolts=W.bolts.filter(b=>b.by!==id);W.ev.push({t:'die',id,i,n,head})}
  else{if(W.m&&e.k===5&&e.s===1&&(e.b=(e.b||0)+n)>=(W.n>1?6:4)){e.b=0;e.s=4;e.t=0;W.ev.push({t:'stun',id})}   // 성벽 왜장: 치켜든 동안 맞히면 공격이 끊긴다
    if(e.s===1&&!FOES[e.k].big)e.t=Math.max(0,e.t-.5);W.ev.push({t:'hit',id,i,head})}}
const snap=W=>({w:W.wave,l:Math.ceil(W.life),c:+W.down.toFixed(1),e:W.list.map(e=>[e.id,e.k,+e.a.toFixed(3),+e.r.toFixed(2),e.hp,e.sh,e.s,+e.t.toFixed(2),e.max]),b:W.bolts.filter(b=>b.at<=0).map(b=>[b.id,b.k,+b.a.toFixed(3),+b.r.toFixed(2),b.hp]),p:W.ps.map(p=>[p.s,p.k,p.h]),v:W.ev.splice(0)});

// ---------- 보이는 부분 ----------
// 앞쪽 120도를 보여주는 바닥 표시
function makeGuide(){const guide=new THREE.Group(),flat=(geo,c,o,y=0)=>{const m=new THREE.Mesh(geo.rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:2,depthWrite:false}));m.position.y=y;guide.add(m)},ring=(a,b)=>new THREE.RingGeometry(a,b,60,1,Math.PI/2-EDGE,EDGE*2);
  flat(ring(1.2,6),'#8a7be6',.3);flat(ring(1.2,1.28),'#ffffff',.95);flat(ring(5.9,6),'#ffffff',.95);
  const s=new THREE.Shape();s.moveTo(0,4.6);s.lineTo(.6,3.7);s.lineTo(.22,3.7);s.lineTo(.22,2.4);s.lineTo(-.22,2.4);s.lineTo(-.22,3.7);s.lineTo(-.6,3.7);flat(new THREE.ShapeGeometry(s),'#1c1450',1,.01);
  guide.visible=false;return guide}

// 왜장이 날리는 불화살과 불덩이. 밝은 방에서도 보이게 어두운 테두리를 두른다
const BV='varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  BF='varying vec2 u;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=u;float d=length(p),a=atan(p.y,p.x),q=n(vec2(a*2.5+9.,d*4.-t*6.))*.6+n(p*6.-vec2(0.,t*7.))*.4,e=.9-d-q*.42*smoothstep(.15,.9,d+p.y*.25);if(e<-.06)discard;vec3 k=mix(vec3(.5,.03,.01),vec3(1.,.36,.04),smoothstep(0.,.28,e));k=mix(k,vec3(1.,.8,.25),smoothstep(.22,.5,e+q*.1));k=mix(k,vec3(1.,.98,.85),smoothstep(.5,.85,e));gl_FragColor=vec4(k,smoothstep(-.06,.05,e));}',
  boltGeo=new THREE.PlaneGeometry(1,1);
const makeBolt=k=>{const m=new THREE.Mesh(boltGeo,new THREE.ShaderMaterial({uniforms:{t:{value:0}},vertexShader:BV,fragmentShader:BF,transparent:true,depthWrite:false,side:2}));m.renderOrder=6;m.scale.setScalar(k?1.6:1);return m};

export function createSiege({scene,confetti,getAc,buzz,send,popText,el}){
  const root=new THREE.Group(),gun=makeHand(),guide=makeGuide(),foes=new Map(),bolts=new Map(),dying=[],shots=[],arrows=[],fx=makeFx(scene),snd=createSound(getAc),punch=makePunch(el.shake),vib=makeVibe(buzz);let rec=0;let stages=[],stage=null,pano=null,M=0,risk=false,base=0,far=FAR,wall=null,stageM=-1,prime=[],primeT=0;scene.add(root,guide);root.visible=false;
  // 날아가는 것들: 돌, 화살, 쇠구슬, 비격진천뢰
  const solid=c=>new THREE.MeshStandardMaterial({color:c,roughness:.8,flatShading:true}),stoneG=new THREE.IcosahedronGeometry(1,0),ballG=new THREE.SphereGeometry(1,20,14),stoneM=solid('#a3afb8'),ironM=new THREE.MeshStandardMaterial({color:'#3a4048',roughness:.5}),hotM=new THREE.MeshBasicMaterial({color:'#ff7a2e'});
  const thing=k=>{if(k===1){const a=makeArrow(0);a.scale.setScalar(1.3);return a}const m=new THREE.Mesh(k===0?stoneG:ballG,k===0?stoneM:ironM);m.scale.setScalar(k===0?.085:k===2?.045:k===3?.19:.07);return m};
  let arm=0,am=ARMS.map(a=>a.mag),re=ARMS.map(()=>0),bombs=BOMBS,lastP0=null;const bossV=w=>M?Math.max(0,Math.floor(w/3)-1)%5:bossNo(w);
  let W=null,st=null,round=-1,on=false,hostMe=true,meI=0,tSend=0,cool=0,pings=[],hurtT=0,hurtA=0,heading=0,half=.45,sent=false,time=0,told=0,lastH=0,lastP=0,beat=0,eye0=V();
  const ctx=el.radar.getContext('2d'), pos=(a,r)=>V(Math.sin(a)*r,0,-Math.cos(a)*r);
  const turn=a=>a-heading;                       // 지금 보는 쪽에서 얼마나 돌아야 하나(오른쪽 +)
  const headY=f=>f.m.head.y, drop=(a,x)=>a.splice(a.indexOf(x),1), from=(f,o)=>({pan:clamp(Math.sin(turn(f.a))*1.1,-1,1),r:f.r,...o});
  const world=(f,y,out=0)=>root.localToWorld(f.m.o.position.clone().multiplyScalar(1-out/Math.max(1,f.r)).setY(y+base));   // out: 나를 향해 조금 앞
  const gone=f=>{root.remove(f.m.o);f.m.dispose()};
  const lose=b=>{root.remove(b.m);b.m.material.dispose()};
  const clear=()=>{prime.forEach(m=>{root.remove(m.o);m.dispose()});prime=[];foes.forEach(gone);foes.clear();bolts.forEach(lose);bolts.clear();dying.forEach(gone);arrows.forEach(a=>root.remove(a.o));shots.forEach(s=>scene.remove(s.o));fx.clear();dying.length=shots.length=arrows.length=0;pings=[];hurtT=0;rec=0;punch.clear();el.pts.textContent='';el.boss.textContent='';bars.clear();el.down.hidden=true};
  function setStage(){if(!artReady()||stageM===M)return;if(stage)root.remove(stage.g);stage=stages[M]??=makeStage(M);root.add(stage.g);stageM=M;if(M&&!wall)wall=makeRampart();if(wall){if(M)root.add(wall.g);else root.remove(wall.g)}}
  function begin(rd,host,n,mi,map=0,from=1){clear();M=map?1:0;base=M?-HIGH:0;far=M?FAR2:FAR;el.shake.classList.toggle('gate',!!M);setStage();wall?.reset();risk=false;round=rd;hostMe=host;meI=mi;on=true;sent=false;told=0;W=host?newWar(n,M,from):null;st={w:0,l:fullOf(M),e:[],p:[...Array(4)].map(()=>[0,0,0])};am=ARMS.map(a=>a.mag);re=ARMS.map(()=>0);bombs=BOMBS;cool=0;vib.reload();snd.start();snd.play('stinger');prime=artReady()?FOES.map((_,k)=>{const m=makeFoe(k);m.o.scale.setScalar(.0005);m.o.position.set(0,1.2,-2);root.add(m.o);return m}):[];primeT=1.5}
  const spark=(p,i,head)=>{const t=i===meI?'#ffffff':COLORS[i%4];fx.add(p,0,head?.75:.55,.16,{tint:t,grow:1.5});fx.add(p,1,head?1:.7,.32,{tint:t,o:.9,delay:.03});if(head)fx.add(p,2,1.15,.42,{grow:1.6})};
  function popPts(n,head){const d=document.createElement('i');d.textContent=(head?'머리! ':'')+'+'+n;if(head)d.className='hd';el.pts.append(d);setTimeout(()=>d.remove(),800);while(el.pts.children.length>3)el.pts.firstChild.remove()}
  const CRY={4:'brute',5:'roar'},DIE={4:'brutedie',5:'roar'};
  function event(v){const f=foes.get(v.id);
    if(v.t==='wave'){const end=!M&&v.n===WAVES;popText(end?'마지막 스테이지':M?v.n===1?'성문을 지키세요':`${v.n}번째 무리`:`스테이지 ${v.n}`);snd.play(end?'boss':'wave',{gain:.9});snd.dip(.45,end?3:1.6)}
    if(v.t==='down'){if(M){popText('성문 붕괴');wall?.open();snd.play('broke');snd.play('broke',{rate:.6,at:.12});snd.play('thud',{rate:.6,at:.5});for(let i=0;i<6;i++)fx.add(root.localToWorld(V((i-2.5)*.7,base+.4,-GATE_R+.6)),i%2?5:4,2.4,1.5,{delay:.35+i*.05,o:.7,tint:'#ffffff'})}snd.play('defeat',{gain:.55});snd.dip(.25,3);punch.hit(4);vib.go(5,[200,80,200])}
    if(v.t==='coin'){popText('부활!');snd.play('clear');snd.play('stinger');vib.go(2,[40,30,40])}
    if(v.t==='clear'){popText('막았습니다');snd.play('clear');snd.dip(.5,1.4)}
    if(v.t==='hurt'&&M){wall?.hit(1);punch.hit(1);vib.go(1,[35]);if(Math.abs(turn(0))>half){hurtT=.5;hurtA=0}snd.play('thud',{gain:.9,rate:.8,pan:clamp(v.a*2,-1,1)});snd.play('block',{gain:.45,rate:.6});const p=root.localToWorld(V(clamp(Math.sin(v.a)*GATE_R,-1.7,1.7),base+.75,-GATE_R+.35));fx.add(p,5,1.3,.6,{o:.8,tint:'#ffffff'});fx.add(p,7,.8,.3)}
    else if(v.t==='hurt'){hurtT=1;hurtA=v.a;snd.play('hurt');snd.play('thump');punch.hit(3);vib.go(3,[120,40,120]);el.shake.classList.remove('shake');void el.shake.offsetWidth;el.shake.classList.add('shake')}
    if(v.t==='spawn'){if(v.k===5){popText(BOSSES[bossV(st.w)]+' 등장');snd.play('boss',{gain:.8});snd.dip(.45,2)}const d=turn(v.a),off=Math.abs(d)>half*.9;pings.push({a:v.a,t:0,off});if(off){snd.play('warn',{pan:clamp(d,-1,1)});vib.go(1,[25,40,25])}if(f){const T=FOES[f.k];for(let i=0;i<2;i++)fx.add(world(f,.5+i*.7),4+i,2.1,1.1,{o:.5,grow:1.5,tint:'#ffffff'});if(CRY[f.k])snd.play(f.k===5?'laugh':CRY[f.k],from(f,{r:f.r*.5}))}}
    if(v.t==='bolt'){const b=bolts.get(v.id);if(b){const p=root.localToWorld(b.m.position.clone());spark(p,v.i,v.x);if(v.x){fx.add(p,0,1.5,.3,{tint:'#ffffff',grow:1.8});fx.add(p,7,1.3,.45,{grow:1.8});if(b.k)fx.add(p,4,1.6,.8,{o:.6,tint:'#ffffff'});snd.play(b.k?'broke':'block',{r:b.r});bolts.delete(v.id);lose(b);if(v.i===meI){popPts(v.n);vib.go(2,[35])}}}return}
    if(!f)return;const T=FOES[f.k],c=world(f,v.head?headY(f):headY(f)*.62,.25);
    if(v.t==='cast'){snd.play('roar',from(f,{r:f.r*.4,rate:v.k?.9:1.2}));snd.play('draw',from(f,{r:1.5,rate:.6}));const d=turn(f.a);if(Math.abs(d)>half*.9){pings.push({a:f.a,t:0,off:true});snd.play('warn',{pan:clamp(d,-1,1)})}if(!(told&1<<v.k)){told|=1<<v.k;popText(v.k?'불덩이를 맞혀 부수세요':'불화살을 맞혀 없애세요')}}
    if(v.t==='stun'){popText('공격을 끊었습니다');snd.play('broke',from(f,{rate:1.2}));fx.add(c,7,1.6,.4,{grow:1.6});f.hurt=1;punch.hit(3);vib.go(3,[60,30,60]);return}
    if(v.t==='arrow'){const o=thing(4);root.add(o);arrows.push({o,from:f.m.o.position.clone().setY(headY(f)*.8+base),t:0});snd.play('broke',from(f,{rate:1.6,gain:.8}));fx.add(world(f,headY(f)*.8,.5),6,1,.2);fx.add(world(f,headY(f)*.85,.4),4,1.2,.9,{v:V(0,.5,0)});snd.play('fly',from(f,{r:1.5,at:.6}))}
    if(v.t==='hit'){f.hurt=1;f.crit=v.head;if(v.i!==meI)spark(c,v.i,v.head);if(CRY[f.k]&&Math.random()<.3)snd.play(CRY[f.k],from(f,{gain:.5,rate:1.15,gap:1.2}))}
    if(v.t==='block'){f.hurt=.4;snd.play('block',from(f));fx.add(c,7,1,.35,{grow:1.5});fx.add(c,7,.8,.3,{grow:1.6});if(v.b){snd.play('broke',from(f));fx.add(c,5,1.6,.8,{o:.8});confetti.burst(c,['#6b4a2c','#b08a4a','#3d2a1a'],18,.9)}}
    if(v.t==='die'){foes.delete(v.id);f.t=0;f.side=Math.random()<.5?-1:1;dying.push(f);spark(c,v.i,true);fx.add(world(f,.35),5,T.h*1.5,1,{delay:.35,o:.55,tint:'#ffffff'});fx.add(world(f,.7),4,T.h*1.3,1.1,{delay:.95,o:.4,tint:'#ffffff',v:V(0,.5,0)});
      for(let i=0;i<(T.big?7:3);i++)fx.add(world(f,.3+Math.random()*T.h*.5),7,T.h*(.4+Math.random()*.4),.7,{delay:.85+Math.random()*.5,v:V((Math.random()-.5)*.6,.9,0)});
      snd.play(DIE[f.k]||'die',from(f,{rate:f.k===5?.8:1}));snd.play(T.big?'thud':'fall',from(f,{at:.28}));snd.play('ash',from(f,{at:.75,gain:.7}));if(f.k===5){snd.play('broke',from(f,{at:.1}));snd.dip(.3,1.6)}if(v.i===meI){popPts(v.n,v.head);snd.play('thump',from(f,{gain:T.big?1:.7,r:f.r*.4,gap:.05}));punch.hit(f.k===5?4:T.big?3:2,f.k===5?.35:0);vib.go(f.k===5?4:2,f.k===5?[90,40,90,40,160]:v.head?[30,20,55]:[50])}}}
  // 무기를 치켜드는 순간과 휘두르는 순간의 소리와 칼자국
  function act(f){const T=FOES[f.k];if(f.s===4)return;if(f.s===1){if(M&&f.k===5&&!(told&4)){told|=4;popText('왜장을 맞혀 공격을 끊으세요')}if(T.bow)snd.play('draw',from(f,{r:f.r*.4}));else if(CRY[f.k])snd.play(CRY[f.k],from(f,{gain:.9}));else snd.play('yell',from(f,{gain:.8,rate:f.k===3?.88:1}))}
    if(f.s===2&&f.k===5&&f.tr>stopOf(M,5)+.3){snd.play('heavy',from(f,{r:f.r*.4}));snd.play('slash',from(f,{r:f.r*.4,rate:.8}));return}
    if(f.s===2&&!T.bow){snd.play(T.big?'heavy':f.k<2?'slash':'swing',from(f));{const p=world(f,headY(f)*.72,.75);fx.add(p,3,T.h*1.25,.26,{grow:1.25,roll:(f.id%2?1:-1)*(.5+Math.random()*.5),tint:f.k===1?'#d9b8ff':'#fff2dc'})}}}
  function apply(s){st=s;const ids=new Set();
    for(const[id,k,a,r,hp,sh,sN,t,max]of s.e){ids.add(id);let f=foes.get(id);
      if(!f){if(!FOES[k]||!artReady())continue;f={id,k,a,r,s:sN,t,m:makeFoe(k,k===5?bossV(s.w):0),walk:Math.random()*3,hurt:0,foot:0};f.m.o.position.copy(pos(a,r)).setY(base);foes.set(id,f);root.add(f.m.o)}
      f.ta=a;f.tr=r;const ch=f.s!==sN;if(ch||Math.abs(f.t-t)>.35)f.t=t;f.s=sN;if(ch)act(f);f.m.life(clamp(hp/max,0,1));if(FOES[k].img2)f.m.shield=sh>0}
    for(const[id,k,a,r]of s.b||[]){let b=bolts.get(id);if(!b){if(!BOLT[k])continue;b={k,a,r,r0:Math.max(r,3),tr:r,t:0,m:makeBolt(k)};bolts.set(id,b);root.add(b.m);if(k)snd.play('fly',{pan:clamp(Math.sin(turn(a)),-1,1),r:3,rate:.6})}b.tr=r}
    for(const v of s.v||[])event(v);
    {const on=new Set((s.b||[]).map(b=>b[0]));bolts.forEach((b,id)=>{if(!on.has(id)){lose(b);bolts.delete(id)}})}
    foes.forEach((f,id)=>{if(!ids.has(id)){gone(f);foes.delete(id)}})}
  // 조준선에 닿은 가장 가까운 적. 멀수록 조금 너그럽게 본다
  function aimAt(head,dir){const o=root.worldToLocal(head.clone()),d=dir.clone().applyQuaternion(root.quaternion.clone().invert());let best=null,bt=40;
    bolts.forEach((b,id)=>{const t=b.m.position.clone().sub(o).dot(d);if(t>0&&t<bt&&o.clone().addScaledVector(d,t).distanceTo(b.m.position)<BOLT[b.k].r+.02*t){bt=t;best={b,id,t}}});
    foes.forEach(f=>{const T=FOES[f.k],p=f.m.o.position,ease=.011*Math.hypot(p.x-o.x,p.z-o.z),hd=f.m.head,ca=Math.cos(f.a),sa=Math.sin(f.a),hc=V(p.x+hd.x*ca,hd.y+base,p.z+hd.x*sa),t1=hc.clone().sub(o).dot(d);
      if(t1>0&&t1<bt&&o.clone().addScaledVector(d,t1).distanceTo(hc)<T.h*T.hr+ease){bt=t1;best={f,head:true,t:t1};return}
      const flat=d.x*d.x+d.z*d.z||1e-9,t2=((p.x-o.x)*d.x+(p.z-o.z)*d.z)/flat,q=o.clone().addScaledVector(d,t2);
      if(t2>0&&t2<bt&&Math.hypot(q.x-p.x,q.z-p.z)<T.h*T.wide+ease&&q.y-base>-.05&&q.y-base<(T.beast?Math.max(hd.y,T.h*.9+f.m.rig.position.y):hd.y)){bt=t2;best={f,head:false,t:t2}}});return best}
  // 맞은 적이 뒤로 밀린다. 보이는 것만 밀고 실제 거리는 그대로 둔다
  const PUSH=[.16,.36,.75,1.5],CHIP=[['#a3afb8','#e4eaee','#7f8b95'],['#8a5a34','#e8e3d6','#c99562'],['#ffd65c','#ff8a2e','#5d6873'],['#ff8a2e','#ffd65c','#3a4048','#8a5a34']];
  const shove=(f,w,head=false)=>{f.push=Math.min(1.8,(f.push||0)+PUSH[w]*(FOES[f.k].big?.35:FOES[f.k].beast?.6:1)*(head?1.35:1))};
  const tell=(id,head,w)=>{if(hostMe)hitWar(W,meI,id,head,w);else send({t:'sh',id,h:head,w})};
  const mark=head=>{el.mark.className='';void el.mark.offsetWidth;el.mark.className=head?'on head':'on'};
  // 던진 것이 닿은 순간. 그사이 쓰러진 적이면 아무 일도 없다
  function land(h,w,end){if(!on)return;if(h?.b){if(!bolts.has(h.id))return;spark(end,meI,false);snd.play(w===1?'puk':'tok',{gap:.03});punch.hit(1);vib.arm(Math.min(1,w));mark(false);tell(h.id,false,w);return}
    if(!h){fx.add(end,5,.7,.4,{o:.9});return}const id=h.f.id;if(!foes.has(id))return;
    if(h.head||!FOES[h.f.k].img2||!(st.e.find(e=>e[0]===id)?.[5]>0)){spark(end,meI,h.head);snd.play(w===0?'tok':'puk',{gain:w===2?.7:1,gap:.03});snd.play('hit',{gain:.45,gap:.03});if(h.head)snd.play('crit',{gain:.75});confetti.burst(end,CHIP[w],w===1?8:6,.95)}
    shove(h.f,w,h.head);punch.hit(h.head?2:w===0?1:2);if(w<2){if(h.head)vib.go(2,[30,20,55]);else vib.arm(w)}mark(h.head);tell(id,h.head,w)}
  // a에서 b까지 날아간다. up: 포물선 높이
  function launch(k,a,b,T,up,done){const o=thing(k);scene.add(o);shots.push({o,k,a,b,t:0,T,up,done})}
  function boom(p){if(!on)return;fx.add(p,2,3.4,.35,{grow:1.7});for(let i=0;i<7;i++)fx.add(p.clone().add(V((Math.random()-.5)*2.6,Math.random()*1.6,(Math.random()-.5)*2.6)),i%2?4:5,2.4,1.1,{delay:i*.03,v:V(0,.7,0)});fx.add(p,7,3,.5,{grow:2});
    snd.play('boom',{gain:1.25});snd.play('thud',{rate:.5,gain:.8});snd.dip(.3,.7);punch.hit(4,.75);vib.arm(3);confetti.burst(p,CHIP[3],44,1.5);el.shake.classList.remove('shake');void el.shake.offsetWidth;el.shake.classList.add('shake');
    const q=root.worldToLocal(p.clone());let n=0;foes.forEach((f,id)=>{if(Math.hypot(f.m.o.position.x-q.x,f.m.o.position.z-q.z)<BLAST){n++;shove(f,3);tell(id,false,3)}});if(n)mark(false)}
  // pr: 누르고 있는 손가락. 비격진천뢰는 한 번 누를 때 하나만 던진다
  function fire(head,quat,pr){if(!on||st?.c||sent||cool>0)return false;const w=arm,A=ARMS[w];if(w===3){if(!bombs||pr&&pr===lastP0)return false}else if(re[w]>0||!am[w])return false;lastP0=pr;cool=A.gap;
    const d=V(0,0,-1).applyQuaternion(quat),h=aimAt(head,d),a=gun.tip.clone().applyQuaternion(quat).add(head);let reach=M?34:26;{const y=root.worldToLocal(head.clone()).y-base;if(d.y<-.02)reach=Math.min(reach,y/-d.y)}const end=head.clone().addScaledVector(d,h?h.t-.2:reach);rec=[.8,.9,2.5,1.3][w];if(w!==2)vib.go(0,[15]);
    if(w===3){bombs--;gun.shot(.45);snd.play('swing0');const o=root.worldToLocal((h?.f?root.localToWorld(h.f.m.o.position.clone()):end).clone()),r=Math.hypot(o.x,o.z)||1,k=clamp(r,M?GATE_R+1.2:2.5,far+1)/r,b=root.localToWorld(V(o.x*k,base+.2,o.z*k));
      launch(3,a,b,clamp(a.distanceTo(b)/A.v,.45,1),1.6,()=>{snd.play('tok',{rate:.6});snd.play('fuse',{gain:.6});const m=new THREE.Mesh(ballG,ironM);m.scale.setScalar(.19);m.position.copy(b);scene.add(m);shots.push({o:m,k:5,a:b,b,t:0,T:.7,up:0,done:()=>boom(b.clone().add(V(0,.4,0)))})});if(!bombs)setTimeout(()=>{if(arm===3)arm=0},450);return true}
    am[w]--;if(!am[w])reload();gun.shot(w===1?.28:w===2?.18:.13);
    if(w===2){snd.play('gun',{gain:1.15});snd.dip(.45,.35);punch.hit(3,.4);vib.arm(2);fx.add(a.clone().addScaledVector(d,.8),6,.7,.16);for(let i=0;i<4;i++)fx.add(a.clone().addScaledVector(d,1+i*.35),4,.5+i*.14,.5,{v:d.clone().multiplyScalar(1.4),o:.55});
      const eye=root.worldToLocal(head.clone()),dl=d.clone().applyQuaternion(root.quaternion.clone().invert()),hit=[];foes.forEach(f=>{const c=f.m.o.position.clone().setY(base+clamp(eye.y+dl.y*f.r-base,.2,headY(f))),v=c.clone().sub(eye),n=v.length();if(n<18&&v.normalize().dot(dl)>Math.cos(CONE+.25/Math.max(1,n)))hit.push({f,head:false,t:n})});
      bolts.forEach((b,id)=>{if(b.m.position.clone().sub(eye).normalize().dot(dl)>Math.cos(CONE+.06))hit.push({b,id,t:0})});hit.sort((x,y)=>x.t-y.t).splice(7);
      for(const x of hit){const e=x.b?root.localToWorld(x.b.m.position.clone()):world(x.f,headY(x.f)*.62,.25);launch(2,a,e,a.distanceTo(e)/A.v,0,()=>land(x,2,e))}
      for(let i=hit.length;i<7;i++){const e=end.clone().add(V((Math.random()-.5)*2,(Math.random()-.5)*1.4,(Math.random()-.5)*2));launch(2,a,e,a.distanceTo(e)/A.v,0,null)}return true}
    snd.play(w?'loose':'swing',{gain:w?1:.7});launch(w,a,end,a.distanceTo(end)/A.v,w?.12:.35,h||w===0?()=>land(h,w,end):()=>land(null,w,end));return true}
  function reload(){if(arm===3||re[arm]>0||am[arm]===ARMS[arm].mag)return;re[arm]=ARMS[arm].re;snd.play('draw',{gain:.7})}
  // 시작할 때 선 자리와 앞쪽
  function setBase(head,f,floor){root.position.set(head.x,floor,head.z);root.rotation.set(0,Math.atan2(-f.x,-f.z),0);root.updateMatrixWorld(true)}
  function update(dt,{head,quat,halfW,halfH,playing,kick,practice,px,map=0}){time+=dt;warm(el.renderer);
    const g=V(0,0,-1).applyQuaternion(quat).applyQuaternion(root.quaternion.clone().invert());heading=Math.atan2(g.x,-g.z);half=Math.atan(halfW);const pitch=Math.asin(clamp(g.y,-1,1));
    if(practice&&!pano){pano=makePano();scene.add(pano)}if(pano){pano.visible=!!practice;pano.position.copy(head)}const ng=on?M:map;if(pano&&pano.n!==ng){pano.n=ng;pano.set(ng?1:0)}light.haze=practice?.14:0;
    if(on)setStage();stage?.update(dt,px);if(M&&wall){if(st)wall.life=st.l/GATE;wall.update(dt)}
    if(prime.length&&(primeT-=dt)<=0){prime.forEach(m=>{root.remove(m.o);m.dispose()});prime=[]}
    root.visible=on;cool-=dt;re.forEach((v,i)=>{if(v>0&&(re[i]=Math.max(0,v-dt))===0){am[i]=ARMS[i].mag;if(i===arm){el.ammo.classList.remove('rdy');void el.ammo.offsetWidth;el.ammo.classList.add('rdy')}}});
    if(on&&W&&!sent&&artReady()){stepWar(W,dt);tSend-=dt;if(tSend<=0||W.ev.length||W.over){tSend=.1;const s=snap(W);apply(s);send({t:'sg',r:round,s})}
      if(W.over){sent=true;send({t:'over',win:W.over.win,wave:W.wave,life:W.life,coins:W.coins,p:st.p})}}
    const frozen=st?.c>0,eyeY=root.worldToLocal(head.clone()).y;
    const real=dt;dt*=punch.tick(dt,el.renderer);rec*=Math.exp(-real*[14,12,7,9][arm]);   // 맞는 순간 적의 움직임만 잠깐 멈춘다
    const back=f=>{if(!f.push)return;f.push*=Math.exp(-dt*6.5);if(f.push<.01)f.push=0;const o=f.m.o;o.position.copy(pos(f.a,f.r+f.push)).setY(base+Math.max(0,f.push-.55)*.55);o.rotation.x=-Math.min(.42,f.push*.3)};
    const k=1-Math.exp(-dt*12);foes.forEach(f=>{const r0=f.r,T=FOES[f.k];f.a+=(f.ta-f.a)*k;f.r+=(f.tr-f.r)*k;f.t+=frozen?0:dt;f.walk+=Math.abs(f.r-r0);f.hurt=Math.max(0,f.hurt-dt*4.5);
      const o=f.m.o;o.position.copy(pos(f.a,f.r)).setY(base);o.rotation.set(0,-f.a,0,'YXZ');back(f);f.m.tick(dt,f.r);f.m.pose(f.walk,f.s===3?1:f.s===4?0:f.s,f.t,f.s===3?CAST:windOf(f.k,M),f.hurt,f.crit);f.m.tag.scale.setScalar((f.r<3.5?f.r/3.5:Math.max(1,f.r/5.5))*(T.big?1.4:1));
      f.m.tag.visible=!(f.k===5&&bars.size===1);   // 왜장이 하나면 위쪽 큰 막대만 보여 얼굴을 가리지 않는다
      f.m.tag.children[2].visible=!(M&&f.r<GATE_R+2.6);   // 성문에 붙은 적은 이름이 겹치지 않게 힘 막대만 보인다
      // 이름표가 위쪽 점수 상자에 가리지 않게 내려 잡는다
      f.m.tag.position.y=Math.max(T.h*.45,Math.min(T.h*(T.jump?1.5:1.1),eyeY-base+f.r*Math.tan(clamp(pitch+Math.atan(halfH*(bars.size?tagK:.6)),-1.2,1.2))-.2*f.m.tag.scale.x));
      const st=Math.floor(f.walk/T.step*2+.25);if(st!==f.foot&&!f.s){f.foot=st;if(f.r<9&&!T.jump)snd.play(T.big?'thud':'step',from(f,{gain:T.big?.75:.8,gap:T.big?.2:.07,rate:f.k===6?.75:1}))}});
    bolts.forEach(b=>{b.t+=dt;if(!frozen)b.r+=(b.tr-b.r)*Math.min(1,dt*14);const q=clamp(b.r/b.r0,0,1);b.m.position.copy(pos(b.a,b.r)).setY(eyeY-.12+(1.5-eyeY+.12)*q);b.m.quaternion.copy(root.quaternion).invert().multiply(quat);if(!b.k)b.m.rotateZ(Math.sin(b.t*9)*.18);b.m.material.uniforms.t.value=b.t+b.a});
    for(const f of[...dying]){f.t+=dt;back(f);f.m.tick(dt,f.r);if(f.m.die(f.t,f.side)){gone(f);drop(dying,f)}}
    fx.update(dt,quat);dt=real;
    for(const s of[...shots]){s.t+=dt;const e=Math.min(1,s.t/Math.max(.03,s.T)),p=s.a.clone().lerp(s.b,e);p.y+=Math.sin(e*Math.PI)*s.up;
      if(s.k===1){const n=s.a.clone().lerp(s.b,Math.min(1,e+.03));n.y+=Math.sin(Math.min(1,e+.03)*Math.PI)*s.up;if(n.distanceToSquared(p)>1e-8)s.o.quaternion.setFromUnitVectors(V(0,0,-1),n.sub(p).normalize())}else if(s.k===5){s.o.material=s.t*(3+s.t*9)%1<.5?ironM:hotM;s.o.scale.setScalar(.19*(1+.25*s.t/s.T))}else s.o.rotation.set(s.t*14,s.t*9,0);
      s.o.position.copy(p);if(e>=1){scene.remove(s.o);drop(shots,s);s.done?.()}}
    const me0=root.worldToLocal(head.clone()).add(V(0,-.15,0)),gate=V(0,base+.8,-GATE_R);
    for(const a of[...arrows]){const eye=M?gate.clone().setX(clamp(a.from.x*.2,-1.5,1.5)):me0;a.t+=dt/1.2;const p=a.from.clone().lerp(eye,a.t);a.o.position.copy(p);if(a.t>=.97){root.remove(a.o);drop(arrows,a)}}
    gun.layout(halfW,halfH);gun.update(dt,{want:arm,kick:rec+punch.amp*.35,re:re[arm]>0?1-re[arm]/ARMS[arm].re:0,empty:arm===3&&!bombs,dx:clamp(heading-lastH,-.2,.2)/Math.max(dt,.008)*.02,dy:-clamp(pitch-lastP,-.2,.2)/Math.max(dt,.008)*.02,time});lastH=heading;lastP=pitch;
    if(M&&st&&st.l>0){if(st.l>GATE*.4)risk=false;else if(!risk&&st.w){risk=true;popText('성문이 위험합니다');snd.play('warn')}}
    const low=st&&st.l<=(M?GATE*.4:2)&&st.l>0;if(on&&!sent){let boss=false;foes.forEach(f=>boss||=f.k===5);snd.mix(1,foes.size?1:0,boss?1:low?.75:0);if(low&&(beat-=dt)<=0){beat=1.05;snd.play('heart',{gain:.8})}}
    hurtT=Math.max(0,hurtT-dt*1.6);pings=pings.filter(p=>(p.t+=dt)<2.4);if(playing&&on)hud()}

  // ---------- 화면 글자와 미니맵 ----------
  const put=(e,t)=>{if(e.textContent!==t)e.textContent=t};
  let tock=0;
  function hud(){const c=st.c>0&&!sent&&!M?Math.ceil(st.c):0;el.down.hidden=!c;if(c){put(el.downN,String(c));el.giveUp.hidden=!hostMe;if(c!==tock)snd.play('tick')}tock=c;
    put(el.wave,st.w?M?`${st.w}번째 무리`:`스테이지 ${st.w}/${WAVES}`:'곧 시작합니다');el.life.parentNode.style.setProperty('--l',st.l/fullOf(M));el.life.parentNode.classList.toggle('low',st.l<=(M?GATE*.4:2));put(el.lifeN,String(st.l));
    {const r=re[arm],A=ARMS[arm],n=arm===3?bombs:am[arm];put(el.ammo,r>0?'채우는 중':String(n));el.ammo.classList.toggle('re',r>0);el.ammo.style.setProperty('--a',r>0?1-r/A.re:n/(arm===3?BOMBS:A.mag));[...el.arms.children].forEach((b,i)=>{const v=String(i===arm);if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v)});const b=el.arms.children[3];put(b.lastElementChild,'진천뢰 '+bombs);b.disabled=!bombs}
    bosses();
    const ns=el.names();el.score.classList.toggle('many',ns.length>1);put(el.score,ns.map((n,i)=>(ns.length>1?n+' ':'')+(st.p[i]?.[0]||0)+'점').join('\n'));
    let L=0,R=0,nl=99,nr=99;foes.forEach(f=>{const d=turn(f.a);if(d<-half){L++;nl=Math.min(nl,f.r)}if(d>half){R++;nr=Math.min(nr,f.r)}});
    for(const[e,n,r]of[[el.left,L,nl],[el.right,R,nr]]){e.hidden=!n;put(e.lastElementChild,n>1?String(n):'');e.classList.toggle('near',r<(M?11:5))}
    const d=turn(hurtA);el.hurt.style.opacity=hurtT*.8;el.hurt.style.background=`radial-gradient(circle at ${Math.abs(d)<half?50:d<0?85:15}% 50%,#b3121200 30%,#a30d0dcc 78%,#5a0505)`;
    radar()}
  // 왜장이 있는 동안 위쪽에 큰 체력 막대를 보여준다. 값은 읽기만 한다
  const bars=new Map();let tagK=.5;   // tagK: 적 이름표가 막대 아래로 내려가는 높이
  function bosses(){const list=st.e.filter(e=>e[1]===5);for(const[id,b]of bars)if(!list.some(e=>e[0]===id)){b.remove();bars.delete(id)}
    for(const e of list){let b=bars.get(e[0]);if(!b){b=document.createElement('div');const n=document.createElement('p'),o=document.createElement('div'),i=document.createElement('div');n.textContent=BOSSES[bossV(st.w)];o.className='o';i.className='n';i.append(document.createElement('i'),document.createElement('i'));o.append(i);b.append(n,o);el.boss.append(b);bars.set(e[0],b);tagK=clamp(1-2*(el.boss.offsetTop+el.boss.offsetHeight+36)/innerHeight,.1,.6)}b.style.setProperty('--h',clamp(e[4]/(e[8]||1),0,1))}}
  function radar(){const w=440,h=248,cx=w/2,cy=h-22,R=204,g=ctx,now=performance.now()/1000,p=(a,r)=>[cx+Math.sin(a)*R*r,cy-Math.cos(a)*R*r];g.clearRect(0,0,w,h);
    const disc=r=>{g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,r,-Math.PI/2-EDGE,-Math.PI/2+EDGE);g.closePath()};
    disc(R);g.fillStyle='#ffffffe6';g.fill();g.lineWidth=7;g.strokeStyle='#1c1450';g.stroke();g.lineWidth=2.5;g.strokeStyle='#cfc8f4';for(const q of[.33,.66]){g.beginPath();g.arc(cx,cy,R*q,-Math.PI/2-EDGE,-Math.PI/2+EDGE);g.stroke()}
    g.save();disc(R-2);g.clip();g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,R,heading-half-Math.PI/2,heading+half-Math.PI/2);g.closePath();g.fillStyle='#8a7be659';g.fill();g.restore(); // 지금 보이는 쪽
    if(M){g.beginPath();g.arc(cx,cy,R*GATE_R/(far+2),-Math.PI/2-.34,-Math.PI/2+.34);g.lineWidth=10;g.strokeStyle='#1c1450';g.stroke()}
    for(const q of pings){const[x,y]=p(q.a,.94),t=q.t%.8/.8;g.beginPath();g.arc(x,y,8+t*34,0,7);g.lineWidth=6*(1-t)+1;g.strokeStyle=q.off?`rgba(232,52,92,${1-t})`:`rgba(28,20,80,${.5*(1-t)})`;g.stroke()}
    foes.forEach(f=>{const[x,y]=p(f.a,clamp(f.r/(far+2),.08,.97)),off=Math.abs(turn(f.a))>half,blink=off&&now*4%1<.4,r=(FOES[f.k].big?15:f.k===1?8:10)*(off?1.25:1);g.beginPath();if(FOES[f.k].bow){g.moveTo(x,y-r*1.2);g.lineTo(x+r*1.1,y+r*.8);g.lineTo(x-r*1.1,y+r*.8);g.closePath()}else if(f.k===5){g.moveTo(x,y-r*1.3);g.lineTo(x+r*1.3,y);g.lineTo(x,y+r*1.3);g.lineTo(x-r*1.3,y);g.closePath()}else g.arc(x,y,r,0,7);g.fillStyle=blink?'#ffffff':f.k===5?'#ffd65c':f.r<(M?10:4)?'#ff8a2e':'#e8345c';g.fill();g.lineWidth=3;g.strokeStyle='#1c1450';g.stroke()});
    bolts.forEach(b=>{const[x,y]=p(b.a,clamp(b.r/(FAR+2),.06,.97));g.beginPath();g.arc(x,y,b.k?9:6,0,7);g.fillStyle=now*5%1<.5?'#fff':'#ff8a1e';g.fill()});
    g.beginPath();g.arc(cx,cy,11,0,7);g.fillStyle='#1c1450';g.fill()}
  return{gun:gun.g,guide,root,foes,bolts,begin,fire,reload,update,setBase,warm:()=>warm(el.renderer),snd,load:t=>{snd.load();return loadArt(t).then(x=>{wall??=makeRampart();return x})},ready:artReady,over(win){snd.stop(2.5);snd.play(win?'victory':'defeat',{at:.3})},
    stop(){on=false;W=null;clear();root.visible=false;if(pano)pano.visible=false;snd.stop();punch.clear()},
    coin(){if(W)coinWar(W);else if(on)send({t:'coin',r:round})},giveUp(){if(W?.down)W.down=.01},onCoin(m){if(W&&m.r===round)coinWar(W)},
    onShot(i,m){if(W)hitWar(W,i,num(m.id),!!m.h,clamp(Math.floor(num(m.w)),0,3))},
    onSnap(m){if(!hostMe&&on&&m.r===round&&Array.isArray(m.s?.e)&&Array.isArray(m.s.p))apply(m.s)},
    get round(){return round},get on(){return on},get war(){return W},get st(){return st},get ammo(){return arm===3?bombs:am[arm]},get arm(){return arm},set arm(i){if(i===arm||!ARMS[i]||on&&i===3&&!bombs)return;arm=i;cool=Math.max(cool,.2)},get heading(){return heading},get half(){return half}}}

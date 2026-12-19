// 적 막기: 앞쪽 180도에서 다가오는 적을 막는다.
// 방장 폰(혼자면 이 폰)이 적을 움직이고, 다른 폰은 0.1초마다 받은 자리를 부드럽게 따라 그린다.
// 적의 자리는 (각도 a, 거리 r)로 적는다. a=0이 시작할 때 본 앞쪽, 오른쪽이 +.
import * as THREE from 'three';
import {FOES,makeFoe,makeVillage,warm} from './foes.js';
import {makeArrow,COLORS} from './models.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), num=v=>Number.isFinite(v)?v:0;

// ---------- 조절할 값들 ----------
export const WAVES=10, LIFE=10, MAG=15;
const EDGE=1.5, FIRST=.55, FAR=13;               // 나오는 각도 한쪽(라디안), 첫 무리의 각도, 나오는 거리(m)
const GAP=.2, RELOAD=1.1;                        // 발사 간격, 장전 시간(초)
// 무리마다 나오는 적. 숫자는 foes.js의 순서(0 칼잡이, 1 날쌘돌이, 2 활잡이, 3 방패병, 4 산적, 5 두목, 6 멧돼지, 7 두꺼비)
const WAVE=['0000','007007','0602061','0037130','06500','0171206101','3027302','46101046','3402736124','51406273101'];

// ---------- 전투 계산(화면과 무관) ----------
export const newWar=n=>({n,wave:0,gap:2.6,life:LIFE,list:[],queue:[],late:[],next:0,id:1,ev:[],ps:[...Array(4)].map(()=>({s:0,k:0,h:0})),over:null,lastA:0});
const windOf=k=>FOES[k].bow?1.5:FOES[k].big?1.2:.9;     // 무기를 치켜들고 있는 시간
function spawn(W){const k=W.queue.shift(),T=FOES[k],m=W.n>1&&T.big?1.6:1,side=W.wave<=1?FIRST:EDGE;
  let a=0;for(let i=0;i<8;i++){a=k===5?(Math.random()-.5)*.8:(Math.random()*2-1)*side;if(Math.abs(a-W.lastA)>.45)break}W.lastA=a;
  const hp=Math.round(T.hp*m),e={id:W.id++,k,a,r:FAR+Math.random()*2,hp,max:hp,sh:T.sh,s:0,t:0,z:Math.random()*6};W.list.push(e);W.ev.push({t:'spawn',id:e.id,k,a})}
export function stepWar(W,dt){if(W.over)return;
  if(W.gap>0){W.gap-=dt;if(W.gap<=0){W.wave++;W.queue=[...WAVE[W.wave-1]].map(Number);if(W.n>1)W.queue=W.queue.flatMap((k,i)=>k!==5&&i%3!==2?[k,k]:[k]);W.next=0;W.ev.push({t:'wave',n:W.wave})}return}
  W.next-=dt;if(W.queue.length&&W.next<=0&&W.list.length<12){spawn(W);W.next=Math.max(1.1,3.4-W.wave*.18)/(W.n>1?1.7:1)*(.8+Math.random()*.4)}
  for(const e of W.list){const T=FOES[e.k];e.t+=dt;
    if(e.s===0){if(e.r>T.stop){e.r=Math.max(T.stop,e.r-T.v*(1+W.wave*.02)*(T.jump?e.t%1<.5?2:0:1)*dt);if(e.k===1)e.a=clamp(e.a+Math.cos(e.t*2.6+e.z)*1.7/Math.max(3,e.r)*dt,-EDGE,EDGE)}else{e.s=1;e.t=0}}
    else if(e.s===1){if(e.t>=windOf(e.k)){e.s=2;e.t=0;if(T.bow)W.ev.push({t:'arrow',id:e.id});W.late.push({at:T.bow?1.2:.12,d:T.dmg,a:e.a,id:T.bow?0:e.id})}}
    else if(e.t>=(T.bow?2.2:1)){e.s=1;e.t=0}}
  // 가까이에서 서로 겹치지 않게
  for(const p of W.list)for(const q of W.list)if(p.id<q.id&&Math.abs(p.r-q.r)<1.2){const w=.8/Math.max(1.5,Math.min(p.r,q.r)),d=q.a-p.a;if(Math.abs(d)<w){const g=(d<0?-1:1)*(w-Math.abs(d))*dt*1.5;p.a=clamp(p.a-g,-EDGE,EDGE);q.a=clamp(q.a+g,-EDGE,EDGE)}}
  for(const x of W.late){x.at-=dt;if(x.at<=0&&!W.over&&(!x.id||W.list.some(e=>e.id===x.id))){W.life=Math.max(0,W.life-x.d);W.ev.push({t:'hurt',a:x.a});if(!W.life)W.over={win:false}}}
  W.late=W.late.filter(x=>x.at>0);
  if(!W.over&&!W.queue.length&&!W.list.length&&!W.late.length){if(W.wave>=WAVES)W.over={win:true};else{W.gap=3;W.life=Math.min(LIFE,W.life+3);W.ev.push({t:'clear',n:W.wave})}}}
export function hitWar(W,i,id,head){const e=W.list.find(x=>x.id===id),p=W.ps[i];if(!e||!p||W.over)return;
  if(e.sh>0&&!head){e.sh--;W.ev.push({t:'block',id,i,b:e.sh<=0});return}
  e.hp-=head?2:1;if(head)p.h++;
  if(e.hp<=0){const n=Math.round(FOES[e.k].pts*(head?1.5:1));p.s+=n;p.k++;W.list=W.list.filter(x=>x!==e);W.ev.push({t:'die',id,i,n,head})}
  else{if(e.s===1&&!FOES[e.k].big)e.t=Math.max(0,e.t-.5);W.ev.push({t:'hit',id,i,head})}}
const snap=W=>({w:W.wave,l:W.life,e:W.list.map(e=>[e.id,e.k,+e.a.toFixed(3),+e.r.toFixed(2),e.hp,e.sh,e.s,+e.t.toFixed(2),e.max]),p:W.ps.map(p=>[p.s,p.k,p.h]),v:W.ev.splice(0)});

// ---------- 보이는 부분 ----------
function makeBlaster(){const g=new THREE.Group(),add=(geo,c,x,y,z,o)=>{const q=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:c,roughness:.35,...o}));q.position.set(x,y,z);g.add(q);return q};
  const tube=(a,b,l)=>new THREE.CylinderGeometry(a,b,l,24).rotateX(Math.PI/2);
  add(new THREE.CapsuleGeometry(.034,.17,8,20).rotateX(Math.PI/2),'#f7f3ee',0,0,-.4);add(tube(.028,.024,.16),'#ff8a3d',0,.002,-.56);add(tube(.034,.03,.03),'#f7f3ee',0,.002,-.645);
  const tip=add(tube(.017,.017,.012),'#7ff3ff',0,.002,-.662,{emissive:'#4fe3ff',emissiveIntensity:1});
  for(let i=0;i<3;i++)add(new THREE.TorusGeometry(.037,.005,8,24),'#2c6fdb',0,0,-.36-i*.04);const grip=add(new THREE.CapsuleGeometry(.018,.07,6,14),'#2c6fdb',0,-.06,-.32);grip.rotation.x=.35;
  const cell=add(new THREE.CylinderGeometry(.016,.016,.06,18),'#7ff3ff',0,.045,-.38,{emissive:'#4fe3ff',emissiveIntensity:.7});add(new THREE.SphereGeometry(.018,16,12),'#ff8a3d',0,.078,-.38);
  g.scale.setScalar(.56);g.position.set(.058,-.098,-.15);g.rotation.set(.09,.1,0);
  return{g,pose(kick,ammo,re){g.position.z=-.15+kick*.04;g.rotation.x=.09+kick*.1-Math.sin(re*Math.PI)*.6;cell.scale.y=.15+.85*ammo;tip.material.emissiveIntensity=1+kick*4}}}
// 앞쪽 180도를 보여주는 바닥 표시
function makeGuide(){const guide=new THREE.Group(),flat=(geo,c,o,y=0)=>{const m=new THREE.Mesh(geo.rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:2,depthWrite:false}));m.position.y=y;guide.add(m)},ring=(a,b)=>new THREE.RingGeometry(a,b,60,1,0,Math.PI);
  flat(ring(1.2,6),'#ffd92e',.16);flat(ring(1.2,1.28),'#ffd92e',.95);flat(ring(5.9,6),'#ffd92e',.95);
  const s=new THREE.Shape();s.moveTo(0,4.6);s.lineTo(.6,3.7);s.lineTo(.22,3.7);s.lineTo(.22,2.4);s.lineTo(-.22,2.4);s.lineTo(-.22,3.7);s.lineTo(-.6,3.7);flat(new THREE.ShapeGeometry(s),'#e8382f',1,.01);
  guide.visible=false;return guide}

export function createSiege({scene,confetti,sound,buzz,send,popText,el}){
  const root=new THREE.Group(),gun=makeBlaster(),guide=makeGuide(),foes=new Map(),dying=[],shots=[],arrows=[];let village=null;scene.add(root,guide);root.visible=false;
  const trGeo=new THREE.CylinderGeometry(.012,.012,1,6).rotateX(Math.PI/2).translate(0,0,-.5),trMat=new THREE.MeshBasicMaterial({color:'#7ff3ff',transparent:true,opacity:.9});
  let W=null,st=null,round=-1,on=false,hostMe=true,meI=0,tSend=0,ammo=MAG,re=0,cool=0,pings=[],hurtT=0,hurtA=0,heading=0,half=.45,sent=false;
  const ctx=el.radar.getContext('2d'), pos=(a,r)=>V(Math.sin(a)*r,0,-Math.cos(a)*r);
  const turn=a=>a-heading;                       // 지금 보는 쪽에서 얼마나 돌아야 하나(오른쪽 +)
  const headY=f=>FOES[f.k].h*FOES[f.k].eye+f.m.rig.position.y, drop=(a,x)=>a.splice(a.indexOf(x),1);
  const clear=()=>{foes.forEach(f=>root.remove(f.m.o));foes.clear();for(const d of[...dying,...arrows])root.remove(d.o);shots.forEach(s=>scene.remove(s.o));dying.length=shots.length=arrows.length=0;pings=[];hurtT=0;el.pts.textContent=''};
  function begin(rd,host,n,mi){clear();round=rd;hostMe=host;meI=mi;on=true;sent=false;W=host?newWar(n):null;st={w:0,l:LIFE,e:[],p:[...Array(4)].map(()=>[0,0,0])};ammo=MAG;re=cool=0;if(!village)root.add(village=makeVillage())}
  const spark=(p,i)=>confetti.burst(p,[i===meI?'#7ff3ff':COLORS[i%4],'#ffffff'],7,.7);
  function popPts(n,head){const d=document.createElement('i');d.textContent=(head?'머리! ':'')+'+'+n;el.pts.append(d);setTimeout(()=>d.remove(),800);while(el.pts.children.length>3)el.pts.firstChild.remove()}
  function event(v){const f=foes.get(v.id);
    if(v.t==='wave'){popText(v.n===WAVES?'마지막 무리!':`${v.n}번째 무리`);sound('horn')}
    if(v.t==='clear'){popText('막았습니다!');sound('win')}
    if(v.t==='spawn'){const off=Math.abs(turn(v.a))>half*.9;pings.push({a:v.a,t:0,off});if(off){sound('warn',clamp(turn(v.a),-1,1));buzz([25,40,25])}}
    if(v.t==='hurt'){hurtT=1;hurtA=v.a;sound('hurt');buzz([120,40,120])}
    if(!f)return;const c=root.localToWorld(f.m.o.position.clone().setY(v.head?headY(f):headY(f)*.55));
    if(v.t==='arrow'){const o=makeArrow(0);o.scale.setScalar(1.5);root.add(o);arrows.push({o,from:f.m.o.position.clone().setY(headY(f)*.8),t:0})}
    if(v.t==='hit'){f.hurt=1;if(v.i!==meI)spark(c,v.i)}
    if(v.t==='block'){f.hurt=.4;sound('clang');if(v.b)confetti.burst(c,['#b3262a','#c3ccd4'],16,.9)}
    if(v.t==='die'){foes.delete(v.id);f.t=0;f.side=Math.random()<.5?-1:1;f.o=f.m.o;dying.push(f);confetti.burst(c,['#ffffff','#ffd92e',COLORS[v.i%4]],FOES[f.k].big?60:20,FOES[f.k].big?1.6:1);sound(f.k===5?'cheer':'down');if(v.i===meI){popPts(v.n,v.head);buzz(v.head?[30,20,40]:30)}}}
  function apply(s){st=s;const ids=new Set();
    for(const[id,k,a,r,hp,sh,sN,t,max]of s.e){ids.add(id);let f=foes.get(id);
      if(!f){if(!FOES[k])continue;f={id,k,a,r,s:sN,t,m:makeFoe(k),walk:Math.random()*3,hurt:0,born:0};f.m.o.position.copy(pos(a,r));foes.set(id,f);root.add(f.m.o)}
      f.ta=a;f.tr=r;if(f.s!==sN||Math.abs(f.t-t)>.35)f.t=t;f.s=sN;f.m.life(clamp(hp/max,0,1));if(f.m.shield)f.m.shield.visible=sh>0}
    for(const v of s.v||[])event(v);
    foes.forEach((f,id)=>{if(!ids.has(id)){root.remove(f.m.o);foes.delete(id)}})}
  // 조준선에 닿은 가장 가까운 적. 멀수록 조금 너그럽게 본다
  function aimAt(head,dir){const o=root.worldToLocal(head.clone()),d=dir.clone().applyQuaternion(root.quaternion.clone().invert());let best=null,bt=40;
    foes.forEach(f=>{const p=f.m.o.position,h=FOES[f.k].h,ease=.011*Math.hypot(p.x-o.x,p.z-o.z),hc=V(p.x,headY(f)+.02,p.z),t1=hc.clone().sub(o).dot(d);
      if(t1>0&&t1<bt&&o.clone().addScaledVector(d,t1).distanceTo(hc)<h*.27+ease){bt=t1;best={f,head:true,t:t1};return}
      const flat=d.x*d.x+d.z*d.z||1e-9,t2=((p.x-o.x)*d.x+(p.z-o.z)*d.z)/flat,q=o.clone().addScaledVector(d,t2);
      if(t2>0&&t2<bt&&Math.hypot(q.x-p.x,q.z-p.z)<h*FOES[f.k].wide+ease&&q.y>-.05&&q.y<(FOES[f.k].beast?h+f.m.rig.position.y:headY(f))){bt=t2;best={f,head:false,t:t2}}});return best}
  function tracer(a,b){const o=new THREE.Mesh(trGeo,trMat);o.position.copy(a);o.lookAt(b);o.rotateY(Math.PI);o.scale.z=a.distanceTo(b);scene.add(o);shots.push({o,t:.07})}
  function fire(head,quat){if(!on||sent||cool>0||re>0||!ammo)return false;cool=GAP;ammo--;if(!ammo)reload();
    const d=V(0,0,-1).applyQuaternion(quat),h=aimAt(head,d),end=head.clone().addScaledVector(d,h?h.t:30);
    tracer(V(.022,-.065,-.52).applyQuaternion(quat).add(head),end);sound('zap');buzz(12);
    if(h){spark(end,meI);sound(h.head?'tok3':'tok2');el.mark.className='';void el.mark.offsetWidth;el.mark.className=h.head?'on head':'on';if(hostMe)hitWar(W,meI,h.f.id,h.head);else send({t:'sh',id:h.f.id,h:h.head})}return true}
  function reload(){if(re>0||ammo===MAG)return;re=RELOAD;sound('reload')}
  // 시작할 때 선 자리와 앞쪽
  function setBase(head,f,floor){root.position.set(head.x,floor,head.z);root.rotation.set(0,Math.atan2(-f.x,-f.z),0);root.updateMatrixWorld(true)}
  function update(dt,{head,quat,halfW,playing,kick}){
    const g=V(0,0,-1).applyQuaternion(quat).applyQuaternion(root.quaternion.clone().invert());heading=Math.atan2(g.x,-g.z);half=Math.atan(halfW);
    root.visible=on;cool-=dt;if(re>0&&(re-=dt)<=0){ammo=MAG;re=0}
    if(on&&W&&!sent){stepWar(W,dt);tSend-=dt;if(tSend<=0||W.ev.length||W.over){tSend=.1;const s=snap(W);apply(s);send({t:'sg',r:round,s})}
      if(W.over){sent=true;send({t:'over',win:W.over.win,wave:W.wave,life:W.life,p:st.p})}}
    const k=1-Math.exp(-dt*12);foes.forEach(f=>{const r0=f.r;f.born+=dt;f.a+=(f.ta-f.a)*k;f.r+=(f.tr-f.r)*k;f.t+=dt;f.walk+=Math.abs(f.r-r0);f.hurt=Math.max(0,f.hurt-dt*5);
      const o=f.m.o;o.position.copy(pos(f.a,f.r));o.rotation.y=-f.a;o.scale.setScalar(Math.min(1,.2+f.born*2.5));f.m.pose(f.walk,f.s,f.t,windOf(f.k),f.hurt);f.m.tag.scale.setScalar((f.r<3.5?f.r/3.5:Math.max(1,f.r/5.5))*(FOES[f.k].big?1.5:1))});
    for(const f of[...dying]){f.t+=dt;const q=Math.min(1,f.t/.35),z=clamp((1.1-f.t)/.35,0,1);f.m.rig.rotation.set(-1.45*q*q,0,.4*q*f.side);f.m.rig.position.z=-.5*q;f.m.tag.visible=false;f.o.scale.setScalar(Math.max(.001,z));if(f.t>1.1){root.remove(f.o);drop(dying,f)}}
    for(const s of[...shots])if((s.t-=dt)<=0){scene.remove(s.o);drop(shots,s)}
    const eye=root.worldToLocal(head.clone()).add(V(0,-.15,0));
    for(const a of[...arrows]){a.t+=dt/1.2;const p=a.from.clone().lerp(eye,a.t);p.y+=Math.sin(a.t*Math.PI)*.5;a.o.quaternion.setFromUnitVectors(V(0,0,-1),eye.clone().sub(a.from).add(V(0,Math.cos(a.t*Math.PI)*1.5,0)).normalize());a.o.position.copy(p);if(a.t>=.97){root.remove(a.o);drop(arrows,a)}}
    gun.pose(kick,re>0?1-re/RELOAD:ammo/MAG,re/RELOAD);hurtT=Math.max(0,hurtT-dt*1.6);pings=pings.filter(p=>(p.t+=dt)<2.4);if(playing&&on)hud()}

  // ---------- 화면 글자와 미니맵 ----------
  const put=(e,t)=>{if(e.textContent!==t)e.textContent=t};
  function hud(){put(el.wave,st.w?`${st.w}/${WAVES}번째 무리`:'곧 시작합니다');el.life.style.width=st.l/LIFE*100+'%';el.life.parentNode.classList.toggle('low',st.l<=3);put(el.lifeN,String(st.l));
    put(el.ammo,re>0?'장전':String(ammo));el.ammo.style.setProperty('--a',re>0?1-re/RELOAD:ammo/MAG);
    const ns=el.names();put(el.score,ns.map((n,i)=>(ns.length>1?n+' ':'')+(st.p[i]?.[0]||0)+'점').join('\n'));
    let L=0,R=0,nl=99,nr=99;foes.forEach(f=>{const d=turn(f.a);if(d<-half){L++;nl=Math.min(nl,f.r)}if(d>half){R++;nr=Math.min(nr,f.r)}});
    for(const[e,n,r]of[[el.left,L,nl],[el.right,R,nr]]){e.hidden=!n;put(e.lastElementChild,n>1?String(n):'');e.classList.toggle('near',r<5)}
    const d=turn(hurtA);el.hurt.style.opacity=hurtT*.8;el.hurt.style.background=`radial-gradient(circle at ${Math.abs(d)<half?50:d<0?0:100}% 50%,#e8382f,#e8382f00 75%)`;
    radar()}
  function radar(){const w=440,h=248,cx=w/2,cy=h-22,R=204,g=ctx,now=performance.now()/1000,p=(a,r)=>[cx+Math.sin(a)*R*r,cy-Math.cos(a)*R*r];g.clearRect(0,0,w,h);
    const disc=r=>{g.beginPath();g.arc(cx,cy,r,Math.PI,0);g.closePath()};
    disc(R);g.fillStyle='#101a20e0';g.fill();g.lineWidth=5;g.strokeStyle='#fff';g.stroke();g.lineWidth=2;g.strokeStyle='#ffffff40';for(const q of[.33,.66]){g.beginPath();g.arc(cx,cy,R*q,Math.PI,0);g.stroke()}
    g.save();disc(R-2);g.clip();g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,R,heading-half-Math.PI/2,heading+half-Math.PI/2);g.closePath();g.fillStyle='#ffd92e66';g.fill();g.restore(); // 지금 보이는 쪽
    for(const q of pings){const[x,y]=p(q.a,.94),t=q.t%.8/.8;g.beginPath();g.arc(x,y,8+t*34,0,7);g.lineWidth=6*(1-t)+1;g.strokeStyle=q.off?`rgba(255,80,70,${1-t})`:`rgba(255,255,255,${.7*(1-t)})`;g.stroke()}
    foes.forEach(f=>{const[x,y]=p(f.a,clamp(f.r/(FAR+2),.08,.97)),off=Math.abs(turn(f.a))>half,blink=off&&now*4%1<.4,r=(FOES[f.k].big?15:f.k===1?8:10)*(off?1.25:1);g.beginPath();if(FOES[f.k].bow){g.moveTo(x,y-r*1.2);g.lineTo(x+r*1.1,y+r*.8);g.lineTo(x-r*1.1,y+r*.8);g.closePath()}else g.arc(x,y,r,0,7);g.fillStyle=blink?'#ffffff':f.r<4?'#ffd92e':'#ff4a40';g.fill();g.lineWidth=3;g.strokeStyle='#101a20';g.stroke()});
    g.beginPath();g.arc(cx,cy,11,0,7);g.fillStyle='#41b7e6';g.fill();g.lineWidth=4;g.strokeStyle='#fff';g.stroke()}
  return{gun:gun.g,guide,root,foes,begin,fire,reload,update,setBase,warm,
    stop(){on=false;W=null;clear();root.visible=false},
    onShot(i,m){if(W)hitWar(W,i,num(m.id),!!m.h)},
    onSnap(m){if(!hostMe&&on&&m.r===round&&Array.isArray(m.s?.e)&&Array.isArray(m.s.p))apply(m.s)},
    get round(){return round},get on(){return on},get war(){return W},get st(){return st},get ammo(){return ammo},get heading(){return heading},get half(){return half}}}

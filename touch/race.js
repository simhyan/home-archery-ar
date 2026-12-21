// 말 경주: 네 마리가 굽이진 트랙을 두 바퀴 돈다. 박차·고삐·방향으로 몬다.
// 폰마다 자기 말을 움직여 0.1초마다 알리고, 방장 폰이 컴퓨터 말과 시계, 순위를 맡는다.
import * as THREE from 'three';
import {LEN,LAPS,HALF,RADIUS,PARTS,at,bend,curve} from './race-path.js';
import {loadHorses,horsesReady,makeHorse} from './horse.js';
import {loadTrack,trackReady,makeTrack,makeItems} from './track.js';
import {createRaceSound} from './race-sound.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), num=v=>Number.isFinite(v)?v:0, mix=(a,b,k)=>a+(b-a)*k;

// ---------- 조절할 값들 ----------
export const N=4, GOAL=LEN*LAPS, LANE=[-4.5,-1.5,1.5,4.5];
const TOP=20.5, FAST=27, BOOST=2.8, BRAKE=15, COAST=7; // 박차를 누를 때 최고 빠르기(m/s), 부스터 빠르기와 시간(초), 고삐 세기(m/s²), 다 놓았을 때 빠르기
const GRIP=11.5, TURN=1.15, HELP=.5, COUNT=4;         // 옆으로 버티는 힘(빠를수록 크게 돈다), 가장 빨리 도는 정도(rad/s), 손을 놓았을 때 길을 따라 도는 정도, 출발 전 초
const EYE=[-.36,2.52,-.35];                           // 기수 눈: 말 가운데에서 앞으로(m), 높이, 12m 앞에서 바라보는 높이
const SKILL=[[.84,.6,.72],[.93,.8,.86],[.995,1,.97]];  // 컴퓨터 실력: 최고 빠르기, 부스터와 편자를 챙기는 정도, 굽은 길에서 버티는 정도
const JUMP=.8, OVER=.15, MISS=[.34,.16,.05], FENCES=PARTS.filter(p=>!p.k&&p.len>36&&p.len<60).map(p=>p.s+p.len*.55); // 점프 시간(초), 넘는 데 필요한 높이를 앞뒤로 뺀 비율, 컴퓨터가 실수하는 정도, 울타리 자리(m)
export const AI_NAMES=['번개','바람','별빛','천둥'], SILK=['#b3202a','#1f4fa8','#d9a521','#2c7a4b'];

// ---------- 달리기 계산(화면과 무관) ----------
export const newHorse=i=>({i,s:-.6,x:LANE[i],v:0,a:0,w:0,st:0,gas:0,brk:0,en:0,boost:0,slow:0,spurs:0,tap:9,fin:0,air:-1,y:0,jumps:0,tx:LANE[i],got:new Set(),think:Math.random(),k:Math.random()});
// 편자(힘을 채움)와 진흙(느려짐)의 자리. 판마다 모든 폰에서 같다
export function course(seed){let a=(seed*2654435761)>>>0;const rnd=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
  const l=[];for(let s=55;s<LEN-20;s+=20+rnd()*9){const x=(rnd()*2-1)*(HALF-1.6);if(rnd()<.26)l.push({k:1,s,x});else{const n=rnd()<.3?2:1;for(let j=0;j<n;j++)l.push({k:0,s:s+j*4,x})}}
  return[...l.filter(i=>FENCES.every(f=>Math.abs(f-i.s)>10)),...FENCES.map(s=>({k:2,s,x:0}))]}
const turnMax=v=>Math.min(TURN,GRIP/Math.max(v,4));
// 점프: 뜬 동안 울타리를 지나면 넘는다
export function jump(h){if(h.air>=0||h.fin)return false;h.air=0;h.jumps++;return true}
const fly=(h,dt)=>{if(h.air<0)return false;h.air+=dt/JUMP;if(h.air>=1){h.air=-1;h.y=0;return true}h.y=1.35*Math.sin(Math.PI*h.air);return false};
export const ahead=(h,items)=>{let d=1e9;for(const i of items)if(i.k===2)d=Math.min(d,((i.s-h.s)%LEN+LEN)%LEN);return d};  // 다음 울타리까지 거리
export function fire(h){if(h.en<100||h.boost>0||h.fin)return false;h.en=0;h.boost=BOOST;h.slow=0;return true}
export function stepHorse(h,dt,all,items,on=()=>{}){h.tap+=dt;h.boost=Math.max(0,h.boost-dt);h.slow=Math.max(0,h.slow-dt);
  let want=h.gas?TOP*(h.top||1):COAST;if(h.boost>0)want=FAST;if(h.slow>0)want*=.62;if(h.fin)want=Math.max(6,13-(h.s-GOAL)*.12);
  // 방향: 몸을 돌려야 옆으로 간다. 빠를수록 크게 돌고, 손을 놓으면 길을 따라 반쯤만 돌아 준다
  const k=curve(h.s),wm=turnMax(h.v),st=h.fin?0:h.st,ease=clamp(-k*h.v-h.a*2.2,-wm,wm)*(h.fin?1:HELP*(1-Math.abs(st))),goW=h.air>=0?0:clamp(st*wm+ease,-wm,wm);
  h.w+=(goW-h.w)*Math.min(1,dt*(h.fin?9:5.5));const ds=h.v*Math.cos(h.a)/Math.max(.4,1+k*h.x);h.a=clamp(h.a+(h.w+k*ds)*dt,-.9,.9);if(h.fin)h.a-=h.a*Math.min(1,dt*3);
  h.side=h.v*Math.sin(h.a);h.x+=h.side*dt;if(want>COAST)want*=1-.1*Math.abs(h.w)/wm;
  const lim=HALF-.6;h.rub=Math.max(0,(h.rub||0)-dt);if(Math.abs(h.x)>lim){const e=Math.sign(h.x);h.x=e*lim;if(h.a*e>0){if(h.rub<=0&&h.a*e>.1){h.v*=1-Math.min(.3,h.a*e*.7);on('rail')}h.rub=.4;h.a*=1-Math.min(1,dt*9);h.v-=h.v*.55*dt}}
  for(const o of all){if(o===h)continue;const d=o.s-h.s,e=o.x-h.x;
    if(Math.abs(d)<2.5&&Math.abs(e)<1.15){h.x=clamp(h.x-(e<0?-1:1)*(1.15-Math.abs(e))*Math.min(1,dt*6),-HALF+.6,HALF-.6);if(d>.8&&h.boost<=0)want=Math.min(want,o.v);if((h.hit=(h.hit||0)-dt)<=0){h.hit=.7;on('bump')}}
    if(d>2&&d<9&&Math.abs(e)<1.3&&!h.fin)h.en=Math.min(100,h.en+dt*7)}                                  // 앞말 바로 뒤에 붙으면 바람을 덜 맞아 힘이 찬다
  if(h.brk&&h.boost<=0&&!h.fin)h.v=Math.max(3.5,h.v-BRAKE*dt);else h.v+=(want-h.v)*Math.min(1,dt*(want>h.v?(h.boost>0?2.2:.95):h.gas||h.fin?1.1:.45));
  if(h.gas&&!h.fin&&h.boost<=0)h.en=Math.min(100,h.en+dt*2);const s0=h.s;h.s+=ds*dt;
  if(h.s>0&&!h.fin)items.forEach((it,i)=>{if(it.k!==2)return;const F=it.s+LEN*Math.floor((h.s-it.s)/LEN);if(F<=s0||F<0)return;
    if(h.air>OVER&&h.air<1-OVER){const fine=Math.abs(h.air-.5)<.14;h.en=Math.min(100,h.en+(fine?14:6));on(fine?'fine':'over',i)}else{h.v*=.6;h.boost=0;h.slow=.9;on('knock',i)}});
  if(fly(h,dt))on('land');
  if(h.s>0&&!h.fin){const lap=Math.floor(h.s/LEN),p=h.s-lap*LEN;items.forEach((it,i)=>{if(it.k===2)return;const id=lap*1000+i;if(Math.abs(p-it.s)<1.6&&Math.abs(h.x-it.x)<(it.k?1.25:1.1)&&!h.got.has(id)){h.got.add(id);if(it.k){if(h.boost<=0){h.slow=.9;on('mud')}}else{h.en=Math.min(100,h.en+20);on('shoe')}}})}
  if(!h.fin&&h.s>=GOAL){h.fin=1;on('goal',(h.s-GOAL)/Math.max(1,h.s-s0)*dt)}}
// 컴퓨터 말
export function drive(h,dt,items,level,lead){const[fastest,wit,grip]=SKILL[level]||SKILL[1];h.think-=dt;h.top=fastest*(1+clamp((lead-h.s)*.0012,-.06,.07))*(1+(h.k-.5)*.03);
  // 굽은 길이 다가오면 미리 줄이고, 가고 싶은 자리로 몸을 돌린다
  let slow=false;for(let d=0;d<42;d+=3){const c=Math.abs(curve(h.s+d));if(c&&h.v>Math.sqrt(GRIP*grip*.94/c+2*BRAKE*.6*d))slow=true}h.brk=slow?1:0;h.gas=slow?0:1;
  {const ad=clamp((h.tx-h.x)*.1,-.4,.4),wm=turnMax(h.v);h.st=clamp(((ad-h.a)*3.2-curve(h.s+h.v*.16)*h.v)/wm,-1,1)}
  if(h.think<=0){h.think=.35+h.k*.25;const p=((h.s%LEN)+LEN)%LEN;const c=curve(h.s+22)||curve(h.s+8);let best=c?-Math.sign(c)*(HALF-2.4-h.i*1.1):clamp(h.tx,-5,5);
    const near=items.filter(i=>{const d=(i.s-p+LEN)%LEN;return d>3&&d<26});const shoe=near.find(i=>!i.k&&Math.abs(i.x-h.x)<4.5);if(shoe&&(h.s*.37+h.i*.29)%1<wit*.8)best=shoe.x+(h.i%2?.4:-.4);
    const mud=near.find(i=>i.k===1&&Math.abs(i.x-best)<1.5);if(mud&&level)best=mud.x+(mud.x>0?-2.4:2.4);h.tx=best}
  if(!h.fin&&h.air<0){const d=ahead(h,items);if(d>45)h.plan=0;else{h.plan||=Math.random()<MISS[level]?(Math.random()<.5?1.02:.04):.5+(Math.random()-.5)*.3;if(d<h.v*JUMP*h.plan&&d>.2)jump(h)}}
  if(h.en>=100&&!h.fin&&h.slow<=0&&![0,12,24,36].some(d=>bend(h.s+d))&&(h.s*.21+h.k)%1<.6*wit)fire(h)}

// ---------- 보이는 부분 ----------
export function createRace({imp,scene,camera,lights,getAc,buzz,send,popText,el}){
  const root=new THREE.Group(),snd=createRaceSound(getAc);root.visible=false;scene.add(root);
  let track=null,own=null,fp=0,gate=null,horses=[],view=[],items=[],marks=[],things=null,round=-1,on=false,hostMe=true,meI=0,nH=1,level=1,T=-COUNT,tick=0,sent=false,goalT=[0,0,0,0],firstGoal=0,lastN=9,lastPl=0,mini=false,time=0,camP=V(),camL=V(),camOK=false,snort=3,cheer=0,fov=62,full=false,fresh=false,beat=0,was=false,inp={st:0,gas:0,brk:0},look=0;
  const auto=new Set(); // 경주 도중 화면을 나간 사람의 말. 컴퓨터가 이어 달린다
  const ctx=el.map.getContext('2d'),ready=()=>horsesReady()&&trackReady(),me=()=>horses[meI];
  const place=(o,s,x,y=0)=>{const p=at(s,x);o.position.set(p.x,y,p.z);o.rotation.y=p.yaw;return p};
  function build(){if(track||!ready())return;track=makeTrack();root.add(track.group);if(track.light)root.add(track.light);things=makeItems();gate=things.gate();root.add(gate);place(gate,0,0);view=[...Array(N)].map((_,i)=>{const h=makeHorse({coat:i,silk:SILK[i],rider:true});root.add(h.group);return h})}
  // 1인칭에서 보이는 내 말: 기수 없이 목과 귀, 갈기만
  function mount(){if(own)root.remove(own.group),own.dispose();own=makeHorse({coat:meI,silk:SILK[meI],rider:false});own.group.visible=false;root.add(own.group)}
  function begin(rd,host,n,mi,lv){build();round=rd;hostMe=host;nH=n;meI=mi;level=lv;on=true;sent=false;fresh=true;auto.clear();T=-COUNT;tick=0;goalT=[0,0,0,0];firstGoal=0;lastN=9;lastPl=0;camOK=false;full=false;cheer=0;inp.st=inp.gas=inp.brk=0;look=0;horses=[...Array(N)].map((_,i)=>newHorse(i));mount();fp=0;
    marks.forEach(m=>root.remove(m.o));items=course(rd+7);marks=items.map(it=>{const o=it.k===2?things.fence():it.k?things.mud():things.shoe();place(o,it.s,it.x);root.add(o);return{o,it}});gate.visible=true;gate.userData.open?.(0);snd.start();snd.play('neigh',{at:.5,gain:.7})}
  const human=i=>i<nH&&!el.off(i)&&!auto.has(i),order=()=>[...horses].sort((a,b)=>a.fin&&b.fin?goalT[a.i]-goalT[b.i]:a.fin?-1:b.fin?1:b.s-a.s);
  const near=h=>{const d=h.s-me().s;return{gain:1/(1+Math.abs(d)*.22+Math.abs(h.x-me().x)*.12),pan:clamp((h.x-me().x)*.16,-.9,.9)}};
  function goal(i,t){if(goalT[i])return;goalT[i]=t;horses[i].fin=1;firstGoal||=T;if(i===meI){const pl=order().findIndex(h=>h.i===i)+1;popText(`${pl}등!`);snd.play('cheer',{gain:.9});buzz([60,50,60])}}
  function mine(k,v){if(k==='shoe'){snd.play('shoe',{gain:.8});buzz(20)}if(k==='rail'){snd.play('bump');imp.play('crash',{gain:.6});imp.hit(3,{p:[60,20,60]})}if(k==='mud'){snd.play('mud');imp.play('clod');imp.hit(2,{p:[30,30,60]});popText('진흙!')}if(k==='fine'){popText('멋진 점프!');snd.play('shoe',{gain:.5,rate:1.25});buzz(25)}if(k==='knock'){marks[v].tip=1;snd.play('bump');snd.play('mud',{gain:.6,at:.04});popText('걸렸다!');imp.play('crash',{gain:1.1});imp.play('thump');imp.hit(3,{p:[70,30,110]})}if(k==='land'){for(const t of[0,.06,.13])snd.play('hoof',{gain:1,rate:.82,at:t});imp.play('thump',{gain:.8});imp.hit(2,{p:[40]})}if(k==='bump'){snd.play('bump',{gain:.7});imp.play('puk',{gain:.8});imp.hit(2,{p:[45]})}if(k==='goal'){const t=T-v;goal(meI,t);if(!hostMe)send({t:'rh',r:round,h:pack(me()),f:t})}}
  const pack=h=>[+h.s.toFixed(2),+h.x.toFixed(2),+h.v.toFixed(2),+h.boost.toFixed(1),h.spurs,h.jumps,+h.a.toFixed(2)];
  const take=(h,a)=>{if(!Array.isArray(a))return;h.ns=num(a[0]);h.nx=num(a[1]);h.v=clamp(num(a[2]),0,40);h.boost=clamp(num(a[3]),0,BOOST);h.far=num(a[4]);h.farJ=num(a[5]);h.na=num(a[6]);if(Math.abs(h.ns-h.s)>12)h.s=h.ns};
  const follow=(h,dt)=>{h.s+=h.v*dt;if(h.ns!=null){h.ns+=h.v*dt;const k=1-Math.exp(-dt*6);h.s+=(h.ns-h.s)*k;const x=h.x;h.x+=(h.nx-h.x)*k;h.side=(h.x-x)/Math.max(dt,.001);const a=h.a;h.a+=((h.na||0)-h.a)*k;h.w=(h.a-a)/Math.max(dt,.001)-curve(h.s)*h.v}h.tap+=dt;if(h.far!==h.spurs){h.spurs=h.far;h.tap=0}if(h.farJ!=null&&h.farJ!==h.jumps){h.jumps=h.farJ;h.air=0}fly(h,dt)};
  function step(dt){const t0=T;T+=dt;
    if(T<0){const n=Math.ceil(-T);if(n<lastN&&n<=3){lastN=n;popText(String(n));snd.play('ready');buzz(15)}return}
    if(t0<0){popText('출발!');snd.play('gate');snd.play('go',{at:.1});snd.play('cheer',{at:.3,gain:.5});imp.play('crash',{gain:.5});imp.hit(2,{p:[80]})}
    const lead=Math.max(...horses.filter(h=>human(h.i)).map(h=>h.s));
    for(const h of horses){const i=h.i;if(i===meI){h.st+=(inp.st-h.st)*Math.min(1,dt*9);if(inp.gas&&!h.gas&&!h.fin){h.spurs++;h.tap=0;snd.play('spur',{gain:.8});buzz(15)}h.gas=inp.gas;h.brk=inp.brk;stepHorse(h,dt,horses,items,mine)}else if(human(i)||!hostMe)follow(h,dt);else{drive(h,dt,items,level,lead);stepHorse(h,dt,horses,items,(k,v)=>{if(k==='goal')goal(i,T-v);if(k==='knock'){marks[v].tip=1;snd.play('bump',{...near(h),gain:near(h).gain*.8})}})}}
    const m=me(),pl=order().findIndex(h=>h===m)+1;if(pl<lastPl&&!m.fin&&T>4){snd.play('full',{gain:.35,rate:1.2,gap:2})}lastPl=pl;
    if(!full&&m.en>=100&&!m.fin){full=true;snd.play('full',{gain:.8});buzz([30,30,30])}if(m.en<100)full=false;
    if(!m.fin&&m.s>GOAL-LEN)snd.last(1);if(m.fin)snd.last(0);
    const p=((m.s%LEN)+LEN)%LEN;if((p>LEN-70||p<50)&&T>8&&(cheer-=dt)<=0){cheer=6;snd.play('cheer',{gain:.55})}
    if((snort-=dt)<0){snort=3.5+Math.random()*4;snd.play('snort',{gain:.5})}}
  // 모두 들어왔거나, 첫 사람이 들어오고 25초가 지나면 끝
  function judge(){if(!hostMe||sent||T<0)return;const hs=horses.filter(h=>human(h.i)),first=Math.min(...hs.filter(h=>goalT[h.i]).map(h=>goalT[h.i]),1e9),last=Math.max(...hs.map(h=>goalT[h.i]||1e9));
    if(last<1e9&&T>last+2.6||T>first+25){sent=true;send({t:'fin',r:order().map(h=>[h.i,+(goalT[h.i]||0).toFixed(2)])})}}
  function update(dt,o){time+=dt;build();root.visible=on||o.preview;if(!track||!root.visible)return;mini=o.mini;track.setMini(mini);
    if(track.light)track.light.visible=!mini;lights.forEach(l=>l.visible=mini);
    if(on){step(dt);tick-=dt;if(T>=0&&tick<=0&&o.net){tick=.1;if(hostMe)send({t:'rs',r:round,c:+T.toFixed(2),h:horses.map(pack),g:goalT.map(t=>+t.toFixed(2))});else send({t:'rh',r:round,h:pack(me()),f:goalT[meI]})}judge()}
    const big=mini?4:1;
    view.forEach((w,i)=>{const h=horses[i];if(!h){place(w.group,-.6,LANE[i]);w.group.rotation.x=0;w.group.scale.setScalar(big);w.update(dt,{speed:0,boost:0,lean:0,spur:0});return}
      place(w.group,h.s,h.x,h.y*(mini?big*.8:1));w.group.rotation.order='YXZ';w.group.rotation.x=h.air>=0?.3*Math.cos(Math.PI*h.air)*Math.sin(Math.PI*h.air)*2:0;w.group.scale.setScalar(big);const L=clamp((h.w||0)*h.v/GRIP,-1,1);h.lean=mix(h.lean||0,L,Math.min(1,dt*5));w.group.rotation.y-=h.a+(h.w||0)*.1;w.group.rotation.z=-h.lean*.1;
      const eye=i===meI&&fp>.5;w.group.visible=!eye;if(i===meI){own.group.visible=eye;if(eye){own.group.position.copy(w.group.position);own.group.rotation.copy(w.group.rotation);own.update(dt,{speed:h.v,boost:h.boost>0?1:0,lean:h.lean,spur:Math.max(0,1-h.tap/.28),air:h.air})}}
      w.update(dt,{speed:h.v,boost:h.boost>0?1:0,lean:h.lean,spur:Math.max(0,1-h.tap/.28),air:h.air,onStep:()=>{const n=near(h);snd.play('hoof',{gain:(i===meI?.75:.5)*n.gain*Math.min(1,.35+h.v/22),pan:n.pan,rate:.95+i*.04});if(h.v>9&&h.air<0&&!eye&&(i===meI||n.gain>.2)){const p=at(h.s-.4,h.x);track.dust?.(V(p.x,.1,p.z),clamp(h.v/24,0,1))}}});
      if(h.boost>0){const p=at(h.s+(eye?9:-.8),h.x+(eye?(Math.random()<.5?-1:1)*(1.6+Math.random()*2.5):0));track.boostTrail?.(V(p.x,eye?1.8:1,p.z),p.yaw)}});
    marks.forEach((mk,i)=>{const{o:q,it}=mk;if(it.k===2){mk.tip=Math.max(0,(mk.tip||0)-dt*.7);q.rotation.order='YXZ';q.rotation.x=-.5*Math.sin(Math.PI*Math.min(1,mk.tip*1.2))*(mk.tip>0?1:0);q.scale.set(1,mini?1.6:1,mini?1.6:1);return}const m=me(),lap=Math.max(0,Math.floor((m.s+LEN*.25)/LEN)),shown=it.k||!m.got.has(lap*1000+i)&&!m.got.has(Math.floor(Math.max(0,m.s)/LEN)*1000+i);q.visible=shown&&lap*LEN+it.s<GOAL;q.scale.setScalar(mini?2.4:1)});
    gate.userData.open?.(clamp(T*4,0,1));gate.visible=T<7||mini&&T<5;
    if(!mini)chase(dt);track.update(dt,time,camera);if(on)hud(dt);snd.blow(on&&T>0?clamp((me().v-8)/17,0,1)*(me().boost>0?1:.55):0)}
  // 기수의 눈으로 보는 카메라. 출발 전에는 뒤쪽 위에서 내려와 말에 오르고, 들어온 뒤에는 밖으로 나와 말을 보여 준다
  function chase(dt){const h=me();let p,l,k=1-Math.exp(-dt*9),f=62;
    if(!h){p=V(-13,2.2,RADIUS+10);l=V(0,1.5,RADIUS)}
    else if(T<-1.6){const u=clamp((T+COUNT)/(COUNT-1.6),0,1),e=u*u*(3-2*u),a=at(-11+e*5,h.x*.9-3*(1-e)),b=at(9-e*3,h.x*.85);p=V(a.x,7.5-e*4.4,a.z);l=V(b.x,1.6-e*1.2,b.z);f=62}
    else if(h.fin){const u=clamp((h.s-GOAL)/22,0,1),a=at(h.s-5.5+u*13,h.x+Math.sqrt(u)*4.8),b=at(h.s+3*(1-u),h.x);p=V(a.x,3-u*1.2,a.z);l=V(b.x,1.4,b.z);k=1-Math.exp(-dt*4)}
    else{const fast=h.boost>0?1:0,pace=clamp(h.v/20,0,1),a=at(h.s+EYE[0],h.x),c=at(h.s+14,h.x*.6);look=mix(look,clamp(h.w||0,-1,1)*.16,Math.min(1,dt*4));const yw=a.yaw-h.a-look,b={x:mix(a.x-Math.sin(yw)*12.4,c.x,.1),z:mix(a.z-Math.cos(yw)*12.4,c.z,.1)};beat+=dt*(7+h.v*.62);
      const bob=h.air<0?Math.sin(beat)*.045*pace:0,dip=h.air>=0?Math.cos(Math.PI*h.air)*Math.sin(Math.PI*h.air)*2.4:0;
      const sh=(h.lean||0)*.3;p=V(a.x+Math.cos(yw)*sh,EYE[1]+h.y+bob,a.z-Math.sin(yw)*sh);b.x+=Math.cos(yw)*sh;b.z-=Math.sin(yw)*sh;l=V(b.x,EYE[2]+h.y*.75+dip+Math.sin(beat+.9)*.1*pace,b.z);f=70+fast*16+pace*6;k=T<0?1-Math.exp(-dt*7):1}
    const inside=!!h&&T>=-1&&!h.fin;fp=inside?Math.min(1,fp+dt*2.2):0;if(h&&h.fin&&was){camP.copy(p);camL.copy(l)}was=inside;
    if(!camOK){camP.copy(p);camL.copy(l);camOK=true}
    if(T>1&&h&&h.fin){const j=h.v*dt;camP.add(V(-Math.sin(at(h.s).yaw)*j,0,-Math.cos(at(h.s).yaw)*j));camL.add(V(-Math.sin(at(h.s).yaw)*j,0,-Math.cos(at(h.s).yaw)*j))}   // 말과 함께 움직인 만큼 먼저 옮겨 뒤처지지 않게
    camP.lerp(p,k);camL.lerp(l,k);fov=mix(fov,f,1-Math.exp(-dt*3.5));const q=h&&h.boost>0?.018:0;
    camera.position.copy(camP).add(V(0,Math.sin(time*15)*q,0));camera.lookAt(camL);if(h&&T>0&&!h.fin)camera.rotateZ(-(h.lean||0)*.09);camera.fov=fov+(camera.aspect>1?-18:0);camera.updateProjectionMatrix()}

  // ---------- 화면 글자 ----------
  const put=(e,t)=>{if(e.textContent!==t)e.textContent=t}, clock=t=>`${Math.floor(t/60)}:${(t%60).toFixed(1).padStart(4,'0')}`;
  function hud(dt){const h=me(),l=order(),pl=l.indexOf(h)+1;put(el.place,String(pl));put(el.lap,h.fin?'도착':`${clamp(Math.floor(Math.max(0,h.s)/LEN)+1,1,LAPS)}/${LAPS}바퀴`);put(el.time,clock(h.fin?goalT[meI]:Math.max(0,T)));put(el.speed,String(Math.round(h.v*3.6)));
    el.en.style.width=(h.boost>0?h.boost/BOOST*100:h.en)+'%';el.en.parentNode.classList.toggle('full',h.en>=100);el.en.parentNode.classList.toggle('run',h.boost>0);el.boost.disabled=h.en<100||!!h.fin;el.boost.classList.toggle('on',h.en>=100);el.jump.disabled=T<0||!!h.fin;{const u=ahead(h,items)/Math.max(1,h.v*JUMP);el.jump.classList.toggle('on',T>0&&!h.fin&&h.air<0&&u>OVER&&u<1-OVER)}
    el.knob.style.transform=`translateX(${(h.st*100).toFixed(1)}%)`;el.gas.classList.toggle('dn',!!inp.gas);el.brk.classList.toggle('dn',!!inp.brk);
    {let d=0,c=0;for(;d<60&&!c;d+=3){c=curve(h.s+d);if(Math.abs(c)<1/30)c=0}el.turn.toggleAttribute('hidden',!c||!!h.fin||T<0);if(c){el.turn.classList.toggle('r',c<0);el.turn.classList.toggle('hot',h.v>Math.sqrt(GRIP*1.05/Math.abs(c)+2*BRAKE*.7*d))}}el.root.classList.toggle('fast',h.boost>0);
    map()}
  // 경주장 전체 지도: 울타리(흰 줄), 편자(금빛 점), 말 네 마리
  const BOX=(()=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let s=0;s<LEN;s+=3){const p=at(s);a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.z);d=Math.max(d,p.z)}return{x:(a+b)/2,z:(c+d)/2,w:b-a,h:d-c}})();
  function map(){const w=el.map.width,hh=el.map.height,k=Math.min((w-44)/BOX.w,(hh-44)/BOX.h),g=ctx,pt=(s,x=0)=>{const p=at(s,x);return[w/2+(p.x-BOX.x)*k,hh/2+(p.z-BOX.z)*k]},dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=c;g.fill()};
    g.clearRect(0,0,w,hh);g.lineJoin='round';for(const[c,lw]of[['#0a0705c0',30],['#f4e6c4',19],['#3f6b3a',13]]){g.beginPath();for(let s=0;s<LEN;s+=4){const[x,y]=pt(s);s?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.strokeStyle=c;g.lineWidth=lw;g.stroke()}
    const bar=(s,c,lw)=>{const a=pt(s,-12),b=pt(s,12);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=c;g.lineWidth=lw;g.stroke()};
    for(const{o,it}of marks)if(it.k===2)bar(it.s,'#fff',5);else if(!it.k&&o.visible)dot(...pt(it.s,it.x),4,'#ffd34d');bar(0,'#111',11);bar(0,'#fff',5);
    for(const h of[...horses].sort((p,q)=>(p.i===meI)-(q.i===meI))){const[x,y]=pt(h.s,h.x);if(h.i===meI){dot(x,y,17,'#fff');dot(x,y,12,SILK[h.i])}else{dot(x,y,12,'#120d0b');dot(x,y,9,SILK[h.i])}}}
  return{root,snd,begin,update,load:p=>Promise.all([snd.load(),(()=>{let a=0,b=0;return Promise.all([loadHorses(v=>p((a=v)*.5+b*.5)),loadTrack(v=>p(a*.5+(b=v)*.5))])})()]).then(()=>{build();p(1)}),ready,clock,
    stop(){on=false;horses=[];marks.forEach(m=>root.remove(m.o));marks=[];root.visible=false;lights.forEach(l=>l.visible=true);snd.stop();round=-1;camOK=false},
    over(win){snd.stop(2);snd.play(win?'win':'lose',{at:.2})},hush(){on=false;snd.blow(0)},
    gas(v){inp.gas=v?1:0},brake(v){if(v&&!inp.brk&&on&&T>0&&!me()?.fin)snd.play('snort',{gain:.7,rate:.85});inp.brk=v?1:0},steer(v){inp.st=clamp(num(v),-1,1)},
    jump(){const h=me();if(on&&h&&T>=0&&jump(h)){snd.play('snort',{gain:.6});snd.play('boost',{gain:.22,rate:1.7});buzz(18)}},
    boost(){const h=me();if(on&&h&&T>=0&&fire(h)){snd.play('boost');snd.play('neigh2',{at:.15,gain:.6});popText('부스터!');imp.play('thump',{gain:1.1});imp.hit(3,{light:.12,p:[40,30,120]})}},
    onHorse(i,m){if(hostMe&&on&&m.r===round&&horses[i]&&i!==meI){if(m.q){auto.add(i);horses[i].ns=null;return}auto.delete(i);take(horses[i],m.h);if(num(m.f)>0)goal(i,num(m.f))}},
    onState(m){if(hostMe||!on||m.r!==round||!Array.isArray(m.h))return;const d=num(m.c)-T;if(fresh&&num(m.c)>2&&T<num(m.c)-2){const a=m.h[meI]||[],h=me();h.s=num(a[0]);h.x=h.tx=num(a[1]);h.v=num(a[2]);h.a=num(a[6]);if((m.g||[])[meI]>0)goal(meI,num(m.g[meI]));camOK=false}fresh=false; // 도중에 다시 들어왔으면 컴퓨터가 달리던 자리에서 이어받는다
      T+=Math.abs(d)>.5?d:d*.15;m.h.forEach((a,i)=>{if(i!==meI&&horses[i])take(horses[i],a)});(m.g||[]).forEach((t,i)=>{if(i!==meI&&t>0)goal(i,num(t))})},
    leave(){if(!on||sent)return;if(hostMe){sent=true;send({t:'fin',r:order().map(h=>[h.i,+(goalT[h.i]||0).toFixed(2)])})}else send({t:'rh',r:round,q:1})},
    get round(){return round},get on(){return on},get T(){return T},set T(v){T=v},get horses(){return horses},get me(){return me()},get track(){return track},get items(){return items},ahead:()=>me()?ahead(me(),items):1e9,get order(){return order().map(h=>h.i)},goalT:()=>goalT}}

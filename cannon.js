// 대포 싸움: 차례 없이 모두 동시에 움직이고 쏜다. 2분 동안 점수를 겨루고, 쓰러지면 3초 뒤 다시 내려온다.
// 방장 폰이 모든 것을 계산하고, 다른 폰은 누른 것만 보내고 받은 대로 그린다.
import * as THREE from 'three';
import {W,N,PIVOT,BARREL,TEAM,loadCannon,cannonReady,makeTank,makeTerrain,makeScene,makeShell,makeCrate,makeFx} from './cannon-art.js';
import {createCannonSound} from './cannon-sound.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),num=v=>Number.isFinite(v)?v:0,mix=(a,b,k)=>a+(b-a)*k,PI=Math.PI,r2=v=>+v.toFixed(2);

// ---------- 조절할 값들 ----------
export const TIME=120, TANKS=4;
const COUNT=3, HP=100, GRAV=13, VMIN=7, VMAX=26, RELOAD=2, CHARGE=1.25, SPEED=3.4, BACK=3, SAFE=2;      // 출발 전 초, 체력, 중력, 포탄 빠르기(m/s), 장전(초), 힘이 다 차는 시간, 움직임, 다시 나오는 시간, 나온 뒤 보호 시간
const SHOT=[{r:2.2,d:34},{r:3.8,d:58},{r:1.8,d:24}];                                                    // 포탄: 터지는 반지름, 가운데 피해 (보통, 큰 포탄, 세 갈래)
const KO=30, LIMIT=[-.12,PI+.12];                                                                      // 쓰러뜨린 점수, 포신 각도
const BRAIN=[{e:.3,w:3.4,t:1.6},{e:.15,w:1.8,t:1},{e:.045,w:.5,t:.55}];                                 // 컴퓨터: 겨냥 오차, 쏘기 전 쉬는 시간, 겨누는 시간
export const CPU_NAMES=['거북','호랑이','용','곰'];

// ---------- 계산(화면과 무관) ----------
const ix=x=>clamp((x+W/2)/W*(N-1),0,N-1);
export const ground=(h,x)=>{const u=ix(x),i=Math.min(N-2,Math.floor(u));return h[i]+(h[i+1]-h[i])*(u-i)};
export function land(seed){let a=(seed*2654435761)>>>0;const R=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
  const w=[[.11,2.1],[.23,1.2],[.47,.55],[.9,.2]].map(([f,g])=>[f*(.8+R()*.4),g*(.7+R()*.6),R()*7]),h=new Float32Array(N);
  for(let i=0;i<N;i++){const x=-W/2+i*W/(N-1);let y=6.4;for(const[f,g,p]of w)y+=Math.sin(x*f+p)*g;h[i]=clamp(y,2.2,12)}return h}
// 구덩이: 둥글게 파이고, 위에 떠 있던 흙은 내려앉는다
export function crater(h,x,y,r){const a=Math.max(0,Math.floor(ix(x-r))),b=Math.min(N-1,Math.ceil(ix(x+r)));for(let i=a;i<=b;i++){const d=-W/2+i*W/(N-1)-x,q=r*r-d*d;if(q<=0)continue;const s=Math.sqrt(q),lo=y-s,hi=y+s;if(h[i]>lo)h[i]=Math.max(.6,h[i]>hi?h[i]-2*s:lo)}return[a,b]}
const muzzle=(t,a)=>[t.x+Math.cos(a)*BARREL,t.y+PIVOT+Math.sin(a)*BARREL],speed=p=>VMIN+(VMAX-VMIN)*p;
// 쏘면 어디에 떨어지는지: 컴퓨터의 겨냥과 미리 보는 점선에 쓴다
export function trace(h,wind,x,y,vx,vy,tick,max=7,dt=.05){for(let t=0;t<max;t+=dt){vx+=wind*dt;vy-=GRAV*dt;x+=vx*dt;y+=vy*dt;if(tick&&tick(x,y,t)===false)break;if(Math.abs(x)>W/2+5||y<-2)return[x,-9];if(Math.abs(x)<=W/2&&y<=ground(h,x))return[x,y]}return[x,y]}
export const newTank=(i,x,h)=>({i,x,y:ground(h,x),vy:0,ang:x<0?PI*.28:PI*.72,hp:HP,score:0,ko:0,cd:0,mv:0,sp:0,n:0,dead:0,safe:SAFE,hurt:0,ai:{w:1+Math.random()*1.5,mv:0,t:0}});
export function newWar(seed){const h=land(seed),sp=[-18,-6.5,6.5,18];return{h,tanks:sp.map((x,i)=>newTank(i,x,h)),shells:[],crates:[],wind:0,windT:0,crateT:7,id:1,ev:[]}}
const alive=t=>t.dead<=0;
export function shoot(w,t,ang,pow){if(!alive(t)||t.cd>0)return false;t.ang=clamp(ang,...LIMIT);t.cd=RELOAD;t.safe=0;const k=t.sp===1?1:t.sp===2?2:0,n=k===2?3:1;if(t.sp&&--t.n<=0)t.sp=0;
  for(let j=0;j<n;j++){const a=t.ang+(j-(n-1)/2)*.11,v=speed(clamp(pow,0,1)),[x,y]=muzzle(t,a);const s={id:w.id++,o:t.i,k,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0};w.shells.push(s);w.ev.push(['s',s.id,s.o,k,r2(x),r2(y),r2(s.vx),r2(s.vy)])}return true}
function boom(w,s,x,y){x=r2(x);y=r2(y); // 다른 폰에 보내는 값과 똑같이 파이도록
  const{r,d}=SHOT[s.k],own=w.tanks[s.o];crater(w.h,x,y,r);w.ev.push(['b',s.id,s.k,r2(x),r2(y)]);
  for(const t of w.tanks){if(!alive(t)||t.safe>0)continue;const q=Math.hypot(t.x-x,t.y+.9-y)-.9;if(q>r)continue;const dmg=Math.round(d*(1-.65*Math.max(0,q)/r)*(t===own?.5:1)),real=Math.min(t.hp,dmg);t.hp-=dmg;if(t!==own){own.score+=real}w.ev.push(['h',t.i,real,s.o]);
    if(t.hp<=0){t.hp=0;t.dead=BACK;t.sp=0;t.mv=0;if(t!==own){own.score+=KO;own.ko++}w.ev.push(['k',t.i,s.o])}}
  for(const c of w.crates)if(!c.gone&&Math.hypot(c.x-x,c.y+.6-y)<r+.5)take(w,c,own)}
function take(w,c,t){if(c.gone||!alive(t))return;c.gone=true;if(c.k===2)t.hp=Math.min(HP,t.hp+45);else{t.sp=c.k+1;t.n=c.k?2:1}w.ev.push(['c',c.id,t.i,c.k])}
export function roll(h,t,dt){const top=ground(h,t.x);if(alive(t)&&t.mv&&t.y<=top+.05){const nx=clamp(t.x+t.mv*SPEED*dt,-W/2+1.3,W/2-1.3),up=(ground(h,nx+t.mv*.5)-ground(h,nx-t.mv*.1))/.6;t.x=mix(t.x,nx,clamp(1.25-up*.55,0,1.15))}
  const g=ground(h,t.x);if(t.y>g+.02){t.vy-=GRAV*dt*(t.drop?.12:1);if(t.drop)t.vy=Math.max(t.vy,-5);t.y+=t.vy*dt;if(t.y<=g){t.y=g;t.vy=0;if(t.drop){t.drop=false;return true}}}else{t.y=g;t.vy=0}return false}
export function stepWar(w,dt,auto,level=1){w.windT-=dt;if(w.windT<=0){w.windT=11+Math.random()*5;w.wind=r2((Math.random()*2-1)*3.4);w.ev.push(['w',w.wind])}
  for(const t of w.tanks){t.cd=Math.max(0,t.cd-dt);if(!alive(t)){t.dead-=dt;if(t.dead<=0){t.dead=0;const o=w.tanks.filter(q=>q!==t);let best=0,bd=-1;for(let i=0;i<12;i++){const x=(Math.random()*2-1)*(W/2-3),d=Math.min(...o.map(q=>Math.abs(q.x-x)));if(d>bd){bd=d;best=x}}Object.assign(t,{x:best,y:ground(w.h,best)+13,vy:0,hp:HP,drop:true,safe:SAFE+2.6,cd:.5,mv:0,ang:best<0?PI*.28:PI*.72});w.ev.push(['r',t.i,r2(best),r2(t.y)])}continue}
    t.safe=Math.max(0,t.safe-dt);if(auto(t.i))think(w,t,dt,level);roll(w.h,t,dt)}
  for(const s of w.shells){for(let n=0;n<2&&!s.gone;n++){const d=dt/2;s.t+=d;s.vx+=w.wind*d;s.vy-=GRAV*d;s.x+=s.vx*d;s.y+=s.vy*d;
      const hit=w.tanks.find(t=>alive(t)&&(t.i!==s.o||s.t>.35)&&Math.hypot(t.x-s.x,t.y+.95-s.y)<1.15)||w.crates.find(c=>!c.gone&&Math.hypot(c.x-s.x,c.y+.6-s.y)<.95);
      if(hit||Math.abs(s.x)<=W/2&&s.y<=ground(w.h,s.x)){s.gone=true;boom(w,s,s.x,s.y)}else if(Math.abs(s.x)>W/2+6||s.y<-3){s.gone=true;w.ev.push(['x',s.id])}}}
  w.shells=w.shells.filter(s=>!s.gone);
  w.crateT-=dt;if(w.crateT<=0){w.crateT=8+Math.random()*4;if(w.crates.length<3){const x=(Math.random()*2-1)*(W/2-4),k=Math.floor(Math.random()*3);w.crates.push({id:w.id++,k,x,y:22});w.ev.push(['d'])}}
  for(const c of w.crates){const g=ground(w.h,c.x);c.y=Math.max(g,c.y-dt*(c.y>g+.1&&c.fell?9:2.6));if(c.y<=g+.01)c.fell=true;const t=w.tanks.find(t=>alive(t)&&Math.abs(t.x-c.x)<1.7&&Math.abs(t.y-c.y)<1.6);if(t)take(w,c,t)}
  w.crates=w.crates.filter(c=>!c.gone)}
// 컴퓨터: 상대를 골라 떨어질 곳을 계산해 겨누고, 실력만큼 빗나간다
function think(w,t,dt,level){const b=BRAIN[level]||BRAIN[1],a=t.ai;if(t.drop)return;a.t-=dt;
  if(a.t<=0){a.t=.8+Math.random()*1.6;const c=w.crates.find(c=>Math.abs(c.x-t.x)<9&&c.y<ground(w.h,c.x)+4);a.mv=c&&level?Math.sign(c.x-t.x):Math.random()<.55?0:Math.random()<.5?-1:1;if(Math.abs(t.x)>W/2-4)a.mv=-Math.sign(t.x)}
  if(a.aim){t.mv=0;a.u+=dt/b.t;const k=Math.min(1,a.u);t.ang=mix(a.from,a.aim.a,k*k*(3-2*k));if(a.u>=1.15&&t.cd<=0){shoot(w,t,t.ang,a.aim.p);a.aim=null;a.w=b.w*(.6+Math.random()*.8)}return}
  t.mv=a.mv;if(t.cd>.3)return;a.w-=dt;if(a.w>0)return;
  const foes=w.tanks.filter(q=>q!==t&&alive(q)&&!(q.safe>0));if(!foes.length)return;const f=foes[Math.floor(Math.random()*foes.length)];let best=null;
  for(let i=0;i<11;i++){const e=.42+i*.092,ang=f.x>t.x?e:PI-e,[x,y]=muzzle(t,ang);let lo=0,hi=1;for(let j=0;j<8;j++){const p=(lo+hi)/2,v=speed(p),q=trace(w.h,w.wind,x,y,Math.cos(ang)*v,Math.sin(ang)*v,null,6,.06),d=(q[0]-f.x)*Math.sign(f.x-t.x);if(!best||Math.abs(d)<best.d-.15)best={a:ang,p,d:Math.abs(d)};d>0?hi=p:lo=p}}
  const g=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.3;a.aim={a:clamp(best.a+g()*b.e,...LIMIT),p:clamp(best.p+g()*b.e,0,1)};a.from=t.ang;a.u=0}

// ---------- 보이는 부분 ----------
export function createCannon({scene,camera,lights,getAc,buzz,send,popText,el}){
  const root=new THREE.Group(),snd=createCannonSound(getAc);root.visible=false;scene.add(root);
  let stage=null,terra=null,fx=null,tv=[],shells=new Map(),boxes=new Map(),tags=[],nums=[],dots=null,w=null,round=-1,on=false,hostMe=true,meI=0,nH=1,level=1,T=-COUNT,tick=0,sent=false,mini=false,time=0,lastN=9,view={x:0,y:8,w:22},held=false,pow=0,armed=true,mvMe=0,sendT=0,lastIn='',follow=0,seedT=-1,asked=false,rolling=0;
  const auto=new Set(),ctx=el.map.getContext('2d'),ready=()=>cannonReady(),me=()=>w?.tanks[meI],human=i=>i<nH&&!el.off(i)&&!auto.has(i);
  const label=(wd,hg)=>{const c=document.createElement('canvas');c.width=wd;c.height=hg;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false}));s.renderOrder=20;return{s,g:c.getContext('2d'),t,c,key:''}};
  function build(){if(stage||!ready())return;stage=makeScene();root.add(stage.group);if(stage.light)root.add(stage.light);fx=makeFx();root.add(fx.group);tv=[...Array(TANKS)].map((_,i)=>{const t=makeTank(i);root.add(t.group);return t});
    tags=tv.map(()=>{const l=label(320,112);l.s.scale.set(3.6,1.26,1);root.add(l.s);return l});nums=[...Array(8)].map(()=>{const l=label(160,96);l.s.visible=false;l.life=0;root.add(l.s);return l});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*18),3));dots=new THREE.Points(g,new THREE.PointsMaterial({color:'#fff7d8',size:7,sizeAttenuation:false,transparent:true,opacity:.9,depthTest:false}));dots.frustumCulled=false;dots.renderOrder=19;dots.visible=false;root.add(dots)}
  function ground3(seed){if(terra)root.remove(terra.group),terra.dispose();terra=makeTerrain(seed);root.add(terra.group);terra.set(w.h);seedT=seed}
  function clear(){for(const s of shells.values())root.remove(s.o);shells.clear();for(const b of boxes.values())root.remove(b.group);boxes.clear();fx?.clear();nums.forEach(n=>{n.life=0;n.s.visible=false})}
  function begin(rd,host,n,mi,lv){build();round=rd;hostMe=host;nH=n;meI=mi;level=lv;on=true;sent=false;asked=false;auto.clear();T=-COUNT;tick=0;lastN=9;held=false;pow=0;armed=true;mvMe=0;follow=0;clear();w=newWar(rd+11);ground3(rd+11);view={x:me().x,y:me().y+4,w:40};snd.start();snd.play('back',{at:.2,gain:.6})}
  const near=x=>({gain:1/(1+Math.abs(x-view.x)*.035),pan:clamp((x-view.x)/22,-.9,.9)});
  function pop(x,y,t,c,size=1){const n=nums.reduce((a,b)=>b.life<a.life?b:a);n.g.clearRect(0,0,160,96);n.g.font='900 62px sans-serif';n.g.textAlign='center';n.g.textBaseline='middle';n.g.lineWidth=12;n.g.lineJoin='round';n.g.strokeStyle='#1a0e08';n.g.strokeText(t,80,50,150);n.g.fillStyle=c;n.g.fillText(t,80,50,150);n.t.needsUpdate=true;n.life=1.1;n.s.scale.set(2.5*size,1.5*size,1);n.s.position.set(x,y,1.5);n.s.visible=true}
  // 방장이 알린 일들을 그린다(방장 폰도 똑같이 거친다)
  function happen(e){const k=e[0];
    if(k==='s'){const[,id,o,kd,x,y,vx,vy]=e;if(shells.has(id))return;const obj=makeShell(kd);root.add(obj);shells.set(id,{o:obj,own:o,k:kd,x,y,vx,vy,t:0});const a=Math.atan2(vy,vx);fx.muzzle(x,y,a);snd.play('fire',{...near(x),gap:.05,rate:kd===1?.8:1});tv[o]?.fire();if(o===meI){buzz(30);follow=1.2}}
    else if(k==='b'){const[,id,kd,x,y]=e,s=shells.get(id);if(s){root.remove(s.o);shells.delete(id)}if(!hostMe)crater(w.h,x,y,SHOT[kd].r);const r=SHOT[kd].r;terra.set(w.h,Math.max(0,Math.floor(ix(x-r))-2),Math.min(N-1,Math.ceil(ix(x+r))+2));fx.boom(x,y,r);const q=near(x);snd.play(kd===1?'big':'boom',{...q,gap:.04});if(Math.abs(x-view.x)<14)shake=Math.max(shake,kd===1?.5:.25);if(s?.own===meI)follow=.9}
    else if(k==='h'){const[,i,d,o]=e,t=w.tanks[i];t.hurt=1;pop(t.x+(Math.random()-.5),t.y+3,String(d),i===meI?'#ff7a62':o===meI?'#ffe066':'#fff',o===meI||i===meI?1.15:.85);snd.play('hit',{...near(t.x),gap:.05});if(i===meI)buzz([50,30,50])}
    else if(k==='k'){const[,i,o]=e,t=w.tanks[i];snd.play('ko',near(t.x));fx.boom(t.x,t.y+.8,2.6);if(i===meI){popText('3초 뒤에 돌아옵니다');buzz([80,50,160]);held=false}else if(o===meI)popText(`${el.name(i)} 격파! +${KO}`);if(!hostMe){t.dead=BACK;t.hp=0}}
    else if(k==='r'){const[,i,x,y]=e,t=w.tanks[i];if(!hostMe)Object.assign(t,{x,y,vy:0,dead:0,hp:HP,drop:true});snd.play('back',{...near(x),gain:i===meI?.8:near(x).gain*.4});if(i===meI)view.y=y}
    else if(k==='c'){const[,id,i,kd]=e,b=boxes.get(id);if(b){fx.spark(b.group.position.x,b.group.position.y+.7);root.remove(b.group);boxes.delete(id)}const t=w.tanks[i];snd.play(kd===2?'heal':'crate',{...near(t.x),gain:i===meI?1:.4});if(i===meI)popText(['큰 포탄!','세 갈래 포탄!','수리 완료'][kd])}
    else if(k==='w'){if(!hostMe)w.wind=num(e[1]);snd.play('gust',{gain:.5})}
    else if(k==='d')snd.play('chute',{gain:.5});
    else if(k==='x'){const s=shells.get(e[1]);if(s){root.remove(s.o);shells.delete(e[1])}}}
  let shake=0;
  const pack=()=>w.tanks.map(t=>[r2(t.x),r2(t.ang),t.hp,t.score,r2(t.cd),t.sp,r2(t.dead),t.mv,t.safe>0?1:0,r2(t.y),t.ko]);
  function out(net,force){const ev=w.ev.splice(0);for(const e of ev)happen(e);if(net&&(ev.length||force)){send({t:'cs',r:round,c:r2(T),e:ev,p:pack(),b:w.crates.map(c=>[c.id,c.k,r2(c.x),r2(c.y)])})}}
  function step(dt,net){const t0=T;T+=dt;const m=me();
    if(T<0){const n=Math.ceil(-T);if(n<lastN){lastN=n;popText(String(n));snd.play('tick')}return}
    if(t0<0){popText('쏘세요!');snd.play('go')}
    const left=TIME-T;if(left<=10&&Math.ceil(left)!==lastN&&left>0){lastN=Math.ceil(left);snd.play('tick')}
    // 내 조작: 누르고 있으면 힘이 차고, 놓으면 쏜다
    const can=m.dead<=0&&!m.drop;if(held&&can&&m.cd<=0){if(pow===0)snd.charge(true);pow=Math.min(1,pow+dt/CHARGE)}else if(!held||!can){if(pow)snd.charge(false);pow=0}
    m.mv=can&&!sent?mvMe:0;
    if(hostMe){if(!sent)stepWar(w,dt,i=>!human(i),level);tick-=dt;const force=tick<=0;if(force)tick=.09;out(net,force);if(T>=TIME&&!sent){sent=true;held=false;send({t:'fin',r:[...w.tanks].sort((a,b)=>b.score-a.score||b.ko-a.ko).map(t=>[t.i,t.score,t.ko])})}}
    else{for(const t of w.tanks){t.cd=Math.max(0,t.cd-dt);t.dead=Math.max(t.dead>0?.01:0,t.dead-dt);roll(w.h,t,dt);if(t.gx!=null&&t.dead<=0){t.x+=clamp(t.gx-t.x,-1,1)*Math.min(1,dt*(t.i===meI?3:8));if(t.i!==meI)t.ang+=(t.ga-t.ang)*Math.min(1,dt*12)}}
      for(const b of boxes.values())if(b.gy!=null)b.group.position.y+=(b.gy-b.group.position.y)*Math.min(1,dt*6);
      sendT-=dt;const k=m.mv+':'+r2(m.ang);if(k!==lastIn&&sendT<=0){sendT=.08;lastIn=k;send({t:'ci',r:round,v:m.mv,a:r2(m.ang)})}}}
  function update(dt,o){time+=dt;build();root.visible=on||o.preview;if(!stage||!root.visible)return;mini=o.mini;stage.setMini(mini);if(stage.light)stage.light.visible=true;lights.forEach(l=>l.visible=false);
    if(!w){w=newWar(12);ground3(12)}
    if(on)step(dt,o.net);shake=Math.max(0,shake-dt*1.6);
    tv.forEach((v,i)=>{const t=w.tanks[i],vx=(t.x-(t.px??t.x))/Math.max(dt,.001);t.px=t.x;t.hurt=Math.max(0,t.hurt-dt*2.5);const tilt=Math.atan2(ground(w.h,t.x+.8)-ground(w.h,t.x-.8),1.6);v.group.position.set(t.x,t.y,0);v.group.visible=t.dead<=0||t.dead>BACK-1.6;t.tl=mix(t.tl??tilt,t.y>ground(w.h,t.x)+.3?0:tilt,Math.min(1,dt*10));
      v.update(dt,{angle:t.ang,vx,tilt:t.tl,hurt:t.hurt,dead:t.dead>0,charge:i===meI?pow:t.ai.aim?.4:0});if(t.dead>0&&v.group.visible)fx.smolder?.(t.x,t.y+.8);if(t.safe>0)v.group.visible=v.group.visible&&(time*8%1>.35||t.drop);if(Math.abs(vx)>1&&t.dead<=0){if((rolling+=dt)>.16){rolling=0;snd.play('roll',{...near(t.x),gain:near(t.x).gain*(i===meI?.7:.3)})}if(Math.random()<dt*9)fx.dust(t.x-Math.sign(vx)*1.1,t.y+.1)}tag(i,t)});
    for(const[id,s]of shells){s.t+=dt;s.vx+=w.wind*dt;s.vy-=GRAV*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.o.position.set(s.x,s.y,0);s.o.rotation.z=Math.atan2(s.vy,s.vx);fx.trail(s.x,s.y,dt);if(s.vy<-6&&!s.fell){s.fell=true;snd.play('fall',{...near(s.x),gain:near(s.x).gain*.6,gap:.4})}if(s.t>9){root.remove(s.o);shells.delete(id)}}
    if(hostMe&&on)for(const c of w.crates)box(c.id,c.k,c.x,c.y,true);for(const b of boxes.values()){b.chute(b.group.position.y>ground(w.h,b.group.position.x)+.15);b.update(dt,time)}
    nums.forEach(n=>{if(n.life<=0)return;n.life-=dt;n.s.position.y+=dt*1.7;n.s.material.opacity=clamp(n.life*2.5,0,1);n.s.visible=n.life>0});
    guide();if(!mini)chase(dt);stage.update(dt,time,camera);fx.update(dt,time,camera);if(on)hud()}
  function box(id,k,x,y,set){let b=boxes.get(id);if(!b){b=makeCrate(k);b.group.position.set(x,y,0);root.add(b.group);boxes.set(id,b)}if(set)b.group.position.set(x,y,0);else b.gy=y}
  function tag(i,t){const l=tags[i],show=on&&t.dead<=0;l.s.visible=show;if(!show)return;l.s.position.set(t.x,t.y+3.35,1.2);const k=mini?1.5:1;l.s.scale.set(3.6*k,1.26*k,1);const key=el.name(i)+t.hp+t.sp;if(l.key===key)return;l.key=key;const g=l.g;g.clearRect(0,0,320,112);g.textAlign='center';g.textBaseline='middle';g.font='800 40px sans-serif';g.lineWidth=9;g.lineJoin='round';g.strokeStyle='#150c08';const nm=el.name(i)+(t.sp===1?' 큰 포탄':t.sp===2?' 세 갈래':'');g.strokeText(nm,160,32,310);g.fillStyle=i===meI?'#ffe9a8':'#fff';g.fillText(nm,160,32,310);
    g.fillStyle='#150c08';g.fillRect(50,66,220,30);g.fillStyle='#3d2a20';g.fillRect(55,71,210,20);g.fillStyle=t.hp>50?'#6fd05a':t.hp>25?'#f2b63a':'#ef5136';g.fillRect(55,71,210*t.hp/HP,20);l.t.needsUpdate=true}
  // 힘을 모으는 동안 날아갈 길의 앞부분만 점으로 보여 준다
  function guide(){const m=me();dots.visible=on&&pow>0&&m.dead<=0;if(!dots.visible)return;const p=dots.geometry.attributes.position,[x,y]=muzzle(m,m.ang),v=speed(pow);let n=0;trace(w.h,w.wind,x,y,Math.cos(m.ang)*v,Math.sin(m.ang)*v,(a,b)=>{if(n>=18)return false;p.setXYZ(n++,a,b,.3)},1.1,.055);dots.geometry.setDrawRange(0,n);p.needsUpdate=true}
  // 내 대포를 따라가고, 내 포탄이 날면 둘이 함께 보이게 넓힌다
  function chase(dt){const m=me(),port=camera.aspect<1,base=port?15:29;let x=m.x+Math.cos(m.ang)*(port?3.2:4),y=m.y+(port?3.4:3.6),wd=base;follow=Math.max(0,follow-dt);
    const s=[...shells.values()].find(s=>s.own===meI);if(!on||T<-1.2){x=0;y=8;wd=port?34:46}else if(s){follow=.9;const sx=clamp(s.x,-W/2,W/2);x=(m.x+sx)/2;wd=clamp(Math.abs(m.x-sx)+9,base,port?38:48);y=mix(y,Math.max(y,s.y-4),.35);hold={x,y,w:wd}}else if(follow>0&&hold){x=hold.x;y=hold.y;wd=hold.w}else hold=null;
    const half=wd/2;x=clamp(x,Math.min(0,-W/2+half-3),Math.max(0,W/2-half+3));const k=1-Math.exp(-dt*(s?4:3));view.x=mix(view.x,x,k);view.y=mix(view.y,y,k);view.w=mix(view.w,wd,k);
    const fov=34,d=view.w/2/(Math.tan(fov*PI/360)*camera.aspect),q=shake*.35;camera.fov=fov;const up=port?d*.02:0;camera.position.set(view.x+(Math.random()-.5)*q,view.y+d*.16+(Math.random()-.5)*q,d);camera.lookAt(view.x,view.y-up,0);camera.updateProjectionMatrix()}
  let hold=null;

  // ---------- 화면 글자 ----------
  const put=(e,t)=>{if(e.textContent!==t)e.textContent=t};
  function hud(){const m=me(),left=Math.ceil(clamp(TIME-Math.max(0,T),0,TIME));put(el.time,`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`);el.time.classList.toggle('low',left<=10);put(el.score,String(m.score));put(el.wind,Math.abs(w.wind)<.3?'바람 없음':`${w.wind>0?'':'◀ '}바람 ${Math.abs(w.wind).toFixed(1)}${w.wind>0?' ▶':''}`);
    const b=el.fire,wait=m.dead>0?1:m.cd/RELOAD;b.style.setProperty('--p',pow.toFixed(3));b.style.setProperty('--c',(1-wait).toFixed(3));b.classList.toggle('wait',wait>0);if(wait<=0&&!armed){armed=true;snd.play('ready',{gain:.6})}if(wait>0)armed=false;put(el.fireT,m.dead>0?'수리 중':wait>0?'장전':m.sp===1?'큰 포탄':m.sp===2?'세 갈래':'발사');map()}
  const INK=['#ff8d84','#8fbcff','#ffd35c','#8fe0a4'];
  function map(){const g=ctx,cw=el.map.width,ch=el.map.height,X=x=>(x+W/2)/W*cw,Y=y=>ch-8-y*(ch-14)/24;g.clearRect(0,0,cw,ch);g.beginPath();g.moveTo(0,ch);for(let i=0;i<N;i+=4)g.lineTo(i/(N-1)*cw,Y(w.h[i]));g.lineTo(cw,ch);g.closePath();g.fillStyle='#4a7a3c';g.fill();g.strokeStyle='#f2e3b8';g.lineWidth=3;g.stroke();
    g.strokeStyle='#ffffffb0';g.lineWidth=2;if(!mini)g.strokeRect(X(view.x-view.w/2),2,view.w/W*cw,ch-4);
    for(const b of boxes.values()){const p=b.group.position;g.fillStyle='#ffd34d';g.fillRect(X(p.x)-6,Y(p.y)-12,12,12)}
    for(const t of w.tanks){if(t.dead>0)continue;const x=X(t.x),y=Y(t.y+.8);g.beginPath();g.arc(x,y,t.i===meI?11:8,0,7);g.fillStyle=TEAM[t.i];g.fill();g.lineWidth=t.i===meI?4:2;g.strokeStyle=t.i===meI?'#fff':'#150c08';g.stroke()}
    for(const s of shells.values()){g.beginPath();g.arc(X(s.x),Y(s.y),4,0,7);g.fillStyle='#fff';g.fill()}
    const r=el.rank.getContext('2d'),l=[...w.tanks].sort((a,b)=>b.score-a.score),key=l.map(t=>t.i+':'+t.score).join();if(el.rank._k!==key){el.rank._k=key;r.clearRect(0,0,el.rank.width,el.rank.height);r.textBaseline='middle';r.lineWidth=6;r.lineJoin='round';r.strokeStyle='#150c08';l.forEach((t,i)=>{const y=20+i*36;r.font=`${t.i===meI?900:700} 27px sans-serif`;for(const[s,x,a]of[[`${i+1} ${el.name(t.i)}`,4,'left'],[String(t.score),236,'right']]){r.textAlign=a;r.strokeText(s,x,y,160);r.fillStyle=t.i===meI?'#fff':INK[t.i];r.fillText(s,x,y,160)}})}}
  return{root,snd,begin,update,ready,load:p=>Promise.all([snd.load(),loadCannon(v=>p(Math.min(.99,v)))]).then(()=>{build();p(1)}),
    stop(){on=false;held=false;snd.charge(false);clear();root.visible=false;lights.forEach(l=>l.visible=true);snd.stop();round=-1;w=null},
    over(win){snd.stop(2);snd.play(win?'win':'lose',{at:.2})},hush(){on=false;held=false;pow=0;snd.charge(false)},
    hold(v){if(v){held=true;return}if(held&&on&&pow>0&&T>=0){const m=me(),p=pow;if(hostMe)shoot(w,m,m.ang,p);else{send({t:'cf',r:round,a:r2(m.ang),p:+p.toFixed(3)});m.cd=RELOAD}}held=false;pow=0;snd.charge(false)},
    aim(dx,dy){const m=me();if(!on||!m||m.dead>0)return;m.ang=clamp(m.ang-dx-dy*Math.sign(Math.cos(m.ang)||1),...LIMIT)},
    move(v){mvMe=v},
    onInput(i,m){const t=w?.tanks[i];if(!hostMe||!on||!t||i===meI||m.r!==round)return;if(m.t==='cg'){out(false);send({t:'ct',r:round,h:Array.from(w.h,v=>Math.round(v*100))});auto.delete(i);return}if(m.q){auto.add(i);return}auto.delete(i);t.ai.aim=null;if(t.dead>0)return;if(m.t==='ci'){t.mv=Math.sign(num(m.v));t.ang=clamp(num(m.a),...LIMIT)}else if(m.t==='cf'){t.cd=Math.max(0,t.cd-.25);shoot(w,t,num(m.a),clamp(num(m.p),0,1))}},
    onState(m){if(hostMe||!on||m.r!==round)return;if(m.t==='ct'){if(Array.isArray(m.h)&&m.h.length===N){m.h.forEach((v,i)=>w.h[i]=num(v)/100);terra.set(w.h)}return}
      const d=num(m.c)-T;if(d>1.5&&!asked){asked=true;send({t:'cg',r:round})}T+=Math.abs(d)>.5?d:d*.2;
      if(Array.isArray(m.p))m.p.forEach((a,i)=>{const t=w.tanks[i];if(!t||!Array.isArray(a))return;const was=t.dead>0;t.gx=num(a[0]);t.ga=num(a[1]);t.hp=num(a[2]);t.score=num(a[3]);t.cd=i===meI?Math.max(num(a[4])-.1,t.cd>RELOAD-.5?t.cd:0):num(a[4]);t.sp=num(a[5]);t.dead=num(a[6]);t.safe=a[8]?1:0;t.ko=num(a[10]);if(i!==meI)t.mv=Math.sign(num(a[7]));if(Math.abs(t.gx-t.x)>3||was&&t.dead<=0){t.x=t.gx;t.y=num(a[9])}});
      if(Array.isArray(m.b)){const ids=new Set();for(const[id,k,x,y]of m.b){ids.add(id);box(id,clamp(num(k),0,2),num(x),num(y))}}
      if(Array.isArray(m.e))for(const e of m.e)if(Array.isArray(e))happen(e)},
    leave(){if(!on||sent)return;if(hostMe){sent=true;send({t:'fin',r:[...w.tanks].sort((a,b)=>b.score-a.score).map(t=>[t.i,t.score,t.ko])})}else send({t:'ci',r:round,q:1})},
    get round(){return round},get on(){return on},get T(){return T},set T(v){T=v},get war(){return w},get me(){return me()},get pow(){return pow},get view(){return view}}}

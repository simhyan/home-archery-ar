// 대포 싸움: 차례 없이 모두 동시에 움직이고 쏜다. 쏜 뒤에는 장전을 기다린다. 부서지면 끝이고, 마지막까지 남으면 이긴다.
// 시작할 때 룰렛이 탱크 열두 대 가운데 네 대와 맵을 뽑는다.
// 방장 폰이 모든 것을 계산하고, 다른 폰은 누른 것만 보내고 받은 대로 그린다.
import * as THREE from 'three';
import {W,N,PIVOT,BARREL,TEAM,MAPS,loadCannon,cannonReady,makeTank,makeTerrain,makeScene,makeShell,makeCrate,makeFx} from './cannon-art.js';
import {createCannonSound} from './cannon-sound.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),num=v=>Number.isFinite(v)?v:0,mix=(a,b,k)=>a+(b-a)*k,PI=Math.PI,r2=v=>+v.toFixed(2);

// ---------- 조절할 값들 ----------
export const TANKS=4;
const COUNT=3, SPIN=4.4, HP=120, GRAV=13, VMIN=7, VMAX=26, SPEED=3.4, LIMIT_T=150, FUEL=5, REFUEL=1.5, WRECK=1.6, RELOAD=3.4, WIND=12;      // 출발 전 초, 룰렛 도는 시간, 체력, 중력, 포탄 빠르기(m/s), 움직임, 한 판 시간(초), 쉬지 않고 갈 수 있는 거리(m)와 다시 차는 빠르기, 부서진 대포가 보이는 시간, 장전 시간, 바람이 바뀌는 간격
const SHOT=[{r:2.2,d:30},{r:3.8,d:48},{r:1.8,d:20}];                                                    // 포탄: 터지는 반지름, 가운데 피해 (보통, 큰 포탄, 세 갈래)
const LIMIT=[-.12,PI+.12];                                                                      // 포신 각도
const BRAIN=[{e:.34,t:1.2,w:2.2},{e:.19,t:1,w:1.3},{e:.11,t:.8,w:.7}];                                  // 컴퓨터: 겨냥 오차, 겨누는 시간, 쏘기 전에 망설이는 시간
// 탱크 성격: 체력, 빠르기, 장전 시간, 피해의 배율
const TRAIT={tough:{n:'튼튼함',hp:1.3,sp:.8,cd:1,d:1},power:{n:'센 포탄',hp:1,sp:1,cd:1.2,d:1.3},quick:{n:'빠른 장전',hp:1,sp:1,cd:.75,d:.85},swift:{n:'날쌤',hp:.95,sp:1.6,cd:.95,d:1}};
export const KINDS=[['거북','tough'],['호랑이','power'],['용','quick'],['곰','tough'],['무쇠','power'],['까마귀','swift'],['꿀벌','quick'],['로켓','swift'],['문어','quick'],['잠수함','tough'],['꽃게','power'],['풍뎅이','swift']].map(([n,t])=>({...TRAIT[t],tn:TRAIT[t].n,n}));
export const CPU_NAMES=KINDS.map(k=>k.n);

// ---------- 계산(화면과 무관) ----------
const ix=x=>clamp((x+W/2)/W*(N-1),0,N-1);
export const ground=(h,x)=>{const u=ix(x),i=Math.min(N-2,Math.floor(u));return h[i]+(h[i+1]-h[i])*(u-i)};
const dice=seed=>{let a=(seed*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
export const mapOf=seed=>Math.floor(dice(seed+5)()*MAPS.length);
// 맵마다 땅 모양이 다르다: 언덕, 뾰족한 두 봉우리, 층진 바위, 넓은 골짜기, 분화구
export function land(seed,map=mapOf(seed)){const R=dice(seed),gs=(x,c,s)=>Math.exp(-(((x-c)/s)**2));
  const w=[[.11,2.1],[.23,1.2],[.47,.55],[.9,.2]].map(([f,g])=>[f*(.8+R()*.4),g*(.7+R()*.6),R()*7]),h=new Float32Array(N),p=[-9-R()*5,9+R()*5],q=(R()-.5)*8,u=3.6+R()*1.4;
  for(let i=0;i<N;i++){const x=-W/2+i*W/(N-1);let n=0;for(const[f,g,o]of w)n+=Math.sin(x*f+o)*g;let y=4.4+n;
    if(map===1)y=2.5+n*.28+u*gs(x,p[0],4.2)+(8.4-u)*gs(x,p[1],4.6);
    else if(map===2){const s=(4.2+n)/1.9,k=Math.floor(s),e=clamp((s-k-.5)/.32+.5,0,1);y=1.2+(k+e*e*(3-2*e))*1.9+n*.06}
    else if(map===3)y=2.1+n*.3+5.2*Math.min(1,Math.abs(x-q)/19)**1.5;
    else if(map===4)y=2.6+n*.35+5.6*gs(x,q,8.5)-4.1*gs(x,q,2.9);
    h[i]=clamp(y,1.6,7.8)}return h}
// 구덩이: 둥글게 파이고, 위에 떠 있던 흙은 내려앉는다
export function crater(h,x,y,r){const a=Math.max(0,Math.floor(ix(x-r))),b=Math.min(N-1,Math.ceil(ix(x+r)));for(let i=a;i<=b;i++){const d=-W/2+i*W/(N-1)-x,q=r*r-d*d;if(q<=0)continue;const s=Math.sqrt(q),lo=y-s,hi=y+s;if(h[i]>lo)h[i]=Math.max(.6,h[i]>hi?h[i]-2*s:lo)}return[a,b]}
const muzzle=(t,a)=>[t.x+Math.cos(a)*BARREL,t.y+PIVOT+Math.sin(a)*BARREL],speed=p=>VMIN+(VMAX-VMIN)*p;
// 쏘면 어디에 떨어지는지: 컴퓨터의 겨냥과 미리 보는 점선에 쓴다
export function trace(h,wind,x,y,vx,vy,tick,max=7,dt=.05){for(let t=0;t<max;t+=dt){vx+=wind*dt;vy-=GRAV*dt;x+=vx*dt;y+=vy*dt;if(tick&&tick(x,y,t)===false)break;if(Math.abs(x)>W/2+5||y<-2)return[x,-9];if(Math.abs(x)<=W/2&&y<=ground(h,x))return[x,y]}return[x,y]}
export const newTank=(i,x,h,kind=0)=>{const K=KINDS[kind],max=Math.round(HP*K.hp);return{i,kind,x,y:ground(h,x),vy:0,ang:x<0?PI*.28:PI*.72,hp:max,max,score:0,ko:0,fuel:FUEL,mv:0,sp:0,n:0,cd:.4,dead:0,hurt:0,ai:{}}}; // dead: 부서진 뒤 지난 시간, cd: 남은 장전 시간
// 자리와 탱크를 무작위로 정한다. 같은 seed면 모든 폰에서 똑같다
export function newWar(seed){const map=mapOf(seed),h=land(seed,map),R=dice(seed+77),mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},gap=6.5,free=W-6-gap*(TANKS-1),u=[...Array(TANKS)].map(()=>R()*free).sort((a,b)=>a-b),sp=mix(u.map((v,i)=>-W/2+3+v+i*gap)),skin=mix(KINDS.map((_,i)=>i)).slice(0,TANKS);
  return{h,map,skin,tanks:sp.map((x,i)=>newTank(i,x,h,skin[i])),shells:[],crates:[],wind:r2((R()*2-1)*2.4),wt:WIND,ct:7,time:0,end:0,id:1,ev:[],out:[],done:false}}
const alive=t=>t.dead<=0;
// 순위: 남은 대포(체력 순), 그다음 늦게 부서진 순서
const order=w=>[...w.tanks.filter(alive).sort((a,b)=>b.hp-a.hp||b.score-a.score),...[...w.out].reverse().map(i=>w.tanks[i])].map(t=>[t.i,t.score,t.ko]);
const reload=t=>RELOAD*KINDS[t.kind].cd;
export function shoot(w,t,ang,pow){if(!alive(t)||t.cd>0||w.done)return false;t.ang=clamp(ang,...LIMIT);t.cd=reload(t);const k=t.sp===1?1:t.sp===2?2:0,n=k===2?3:1;if(t.sp&&--t.n<=0)t.sp=0;
  for(let j=0;j<n;j++){const a=t.ang+(j-(n-1)/2)*.11,v=speed(clamp(pow,0,1)),[x,y]=muzzle(t,a);const s={id:w.id++,o:t.i,k,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0};w.shells.push(s);w.ev.push(['s',s.id,s.o,k,r2(x),r2(y),r2(s.vx),r2(s.vy)])}return true}
function boom(w,s,x,y){x=r2(x);y=r2(y); // 다른 폰에 보내는 값과 똑같이 파이도록
  const{r,d}=SHOT[s.k],own=w.tanks[s.o];crater(w.h,x,y,r);w.ev.push(['b',s.id,s.k,r2(x),r2(y)]);
  for(const t of[...w.tanks.filter(q=>q!==own),own]){if(!alive(t))continue;const q=Math.hypot(t.x-x,t.y+.9-y)-.9;if(q>r)continue;const dmg=Math.round(d*KINDS[own.kind].d*(1-.65*Math.max(0,q)/r)*(t===own?.5:1)),real=Math.min(t.hp,dmg);t.hp-=dmg;if(t!==own){own.score+=real}w.ev.push(['h',t.i,real,s.o]);
    if(t.hp<=0){t.hp=0;t.dead=.001;t.sp=0;t.mv=0;w.out.push(t.i);if(t!==own)own.ko++;w.ev.push(['k',t.i,s.o])}}
  for(const c of w.crates)if(!c.gone&&Math.hypot(c.x-x,c.y+.6-y)<r+.5)take(w,c,own)}
function take(w,c,t){if(c.gone||!alive(t))return;c.gone=true;if(c.k===2)t.hp=Math.min(t.max,t.hp+45);else{t.sp=c.k+1;t.n=c.k?2:1}w.ev.push(['c',c.id,t.i,c.k])}
export function roll(h,t,dt){const top=ground(h,t.x);if(alive(t)&&t.mv&&t.fuel>0&&t.y<=top+.05){const nx=clamp(t.x+t.mv*SPEED*KINDS[t.kind].sp*dt,-W/2+1.3,W/2-1.3),up=(ground(h,nx+t.mv*.5)-ground(h,nx-t.mv*.1))/.6,x=mix(t.x,nx,clamp(1.25-up*.55,0,1.15));t.fuel=Math.max(0,t.fuel-Math.max(Math.abs(x-t.x),SPEED*dt*.4));t.x=x}else if(!t.mv)t.fuel=Math.min(FUEL,t.fuel+REFUEL*dt);
  const g=ground(h,t.x);if(t.y>g+.02){t.vy-=GRAV*dt;t.y+=t.vy*dt;if(t.y<=g){t.y=g;t.vy=0}}else{t.y=g;t.vy=0}}
export function stepWar(w,dt,auto,level=1){if(w.done)return;
  for(const t of w.tanks){if(!alive(t)){t.dead+=dt;continue}t.cd=Math.max(0,t.cd-dt);if(auto(t.i))think(w,t,dt,level);roll(w.h,t,dt)}
  for(const s of w.shells){for(let n=0;n<2&&!s.gone;n++){const d=dt/2;s.t+=d;s.vx+=w.wind*d;s.vy-=GRAV*d;s.x+=s.vx*d;s.y+=s.vy*d;
      const hit=w.tanks.find(t=>alive(t)&&(t.i!==s.o||s.t>.35)&&Math.hypot(t.x-s.x,t.y+.95-s.y)<1.15)||w.crates.find(c=>!c.gone&&Math.hypot(c.x-s.x,c.y+.6-s.y)<.95);
      if(hit||Math.abs(s.x)<=W/2&&s.y<=ground(w.h,s.x)){s.gone=true;boom(w,s,s.x,s.y)}else if(Math.abs(s.x)>W/2+6||s.y<-3){s.gone=true;w.ev.push(['x',s.id])}}}
  w.shells=w.shells.filter(s=>!s.gone);
  for(const c of w.crates){const g=ground(w.h,c.x);c.y=Math.max(g,c.y-dt*(c.y>g+.1&&c.fell?9:2.6));if(c.y<=g+.01)c.fell=true;const t=w.tanks.find(t=>alive(t)&&Math.abs(t.x-c.x)<1.7&&Math.abs(t.y-c.y)<1.6);if(t)take(w,c,t)}
  w.crates=w.crates.filter(c=>!c.gone);
  w.time+=dt;if((w.wt-=dt)<=0){w.wt=WIND;w.wind=r2((Math.random()*2-1)*3.4);w.ev.push(['w',w.wind])}
  if((w.ct-=dt)<=0){w.ct=7+Math.random()*6;if(w.crates.length<3){w.crates.push({id:w.id++,k:Math.floor(Math.random()*3),x:(Math.random()*2-1)*(W/2-4),y:22});w.ev.push(['d'])}}
  const a=w.tanks.filter(alive);if(a.length<2||a.every(t=>auto(t.i))||w.time>=LIMIT_T){if((w.end+=dt)>1.2)w.done=true}} // 사람이 모두 부서지면 컴퓨터끼리는 더 하지 않는다
// 컴퓨터: 상대를 골라 떨어질 곳을 계산해 겨누고, 실력만큼 빗나간다
// 모두가 한 사람만 노리지 않게, 이미 겨누는 컴퓨터가 많은 상대와 방금 쏜 상대는 덜 고른다
function pick(w,t,level){const foes=w.tanks.filter(q=>q!==t&&alive(q)),s=foes.map(f=>{const n=w.tanks.filter(q=>q!==t&&alive(q)&&q.ai.f===f.i).length;return Math.pow(.3,n)*(t.ai.was===f.i?.5:1)*(1+(1-f.hp/f.max)*level*.5)*(1+6/(6+Math.abs(f.x-t.x)))});let r=Math.random()*s.reduce((a,b)=>a+b,0);for(let i=0;i<foes.length;i++)if((r-=s[i])<=0)return foes[i];return foes.at(-1)}
function think(w,t,dt,level){const b=BRAIN[level]||BRAIN[1],a=t.ai;
  if(a.w==null){a.aim=null;a.f=null;a.w=b.w*(.4+Math.random());const c=w.crates.find(c=>Math.abs(c.x-t.x)<FUEL+1&&c.y<ground(w.h,c.x)+4),go=c&&level?Math.sign(c.x-t.x):Math.random()<.3?0:Math.abs(t.x)>W/2-5?-Math.sign(t.x):Math.random()<.5?-1:1;a.mv=go;a.mt=!go?0:c&&level?Math.min(1.8,Math.abs(c.x-t.x)/SPEED+.2):.4+Math.random()*1.1}
  t.mv=0;if(a.mt>0){a.mt-=dt;t.mv=a.mv;return}if(t.cd>b.t)return;a.w-=dt;if(a.w>0)return;
  if(a.aim){a.u+=dt/b.t;const k=Math.min(1,a.u);t.ang=mix(a.from,a.aim.a,k*k*(3-2*k));if(a.u>=1.1&&t.cd<=0){shoot(w,t,t.ang,a.aim.p);a.aim=null;a.was=a.f;a.f=null;a.w=null}return}
  const f=pick(w,t,level);if(!f)return;a.f=f.i;let best=null;
  for(let i=0;i<11;i++){const e=.42+i*.092,ang=f.x>t.x?e:PI-e,[x,y]=muzzle(t,ang);let lo=0,hi=1;for(let j=0;j<8;j++){const p=(lo+hi)/2,v=speed(p),q=trace(w.h,w.wind,x,y,Math.cos(ang)*v,Math.sin(ang)*v,null,6,.06),d=(q[0]-f.x)*Math.sign(f.x-t.x);if(!best||Math.abs(d)<best.d-.15)best={a:ang,p,d:Math.abs(d)};d>0?hi=p:lo=p}}
  const g=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.3;a.aim={a:clamp(best.a+g()*b.e,...LIMIT),p:clamp(best.p+g()*b.e,0,1)};a.from=t.ang;a.u=0}

// ---------- 보이는 부분 ----------
export function createCannon({imp,scene,camera,renderer,lights,getAc,buzz,send,popText,el}){
  const root=new THREE.Group(),snd=createCannonSound(getAc);root.visible=false;scene.add(root);
  let stage=null,terra=null,fx=null,tv=[],shells=new Map(),boxes=new Map(),tags=[],nums=[],dots=null,w=null,round=-1,on=false,hostMe=true,meI=0,nH=1,level=1,T=-COUNT,tick=0,sent=false,shotN=0,sheet='',reelT=-9,stops=0,mini=false,time=0,lastN=9,view={x:0},pow=.55,fired=-1,mvMe=0,sendT=0,lastIn='',seedT=-1,asked=false,rolling=0;
  const auto=new Set(),ctx=el.map.getContext('2d'),big=()=>camera.aspect<1?1.7:1.2,ready=()=>cannonReady(),me=()=>w?.tanks[meI],human=i=>i<nH&&!el.off(i)&&!auto.has(i);
  const label=(wd,hg)=>{const c=document.createElement('canvas');c.width=wd;c.height=hg;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false}));s.renderOrder=20;return{s,g:c.getContext('2d'),t,c,key:''}};
  function build(){if(stage||!ready())return;stage=makeScene();root.add(stage.group);if(stage.light)root.add(stage.light);fx=makeFx();root.add(fx.group);tags=[...Array(TANKS)].map(()=>{const l=label(320,112);l.s.scale.set(3.6,1.26,1);root.add(l.s);return l});nums=[...Array(8)].map(()=>{const l=label(160,96);l.s.visible=false;l.life=0;root.add(l.s);return l});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3*18),3));dots=new THREE.Points(g,new THREE.PointsMaterial({color:'#fff7d8',size:7,sizeAttenuation:false,transparent:true,opacity:.9,depthTest:false}));dots.frustumCulled=false;dots.renderOrder=19;dots.visible=false;root.add(dots);const back=new THREE.Points(g,new THREE.PointsMaterial({color:'#120c08',size:11,sizeAttenuation:false,transparent:true,opacity:.75,depthTest:false}));back.frustumCulled=false;back.renderOrder=18;dots.add(back);dots.back=back.material}
  // 탱크 열두 대의 작은 그림을 한 번 그려 두고 룰렛에 쓴다
  function thumbs(){if(sheet)return;const S=192,n=KINDS.length,c=document.createElement('canvas'),g=c.getContext('2d'),sc=new THREE.Scene(),cm=new THREE.OrthographicCamera(-2.25,2.25,2.25,-2.25,.1,40),pr=renderer.getPixelRatio(),vp=renderer.getViewport(new THREE.Vector4()),cl=renderer.autoClear,H=renderer.domElement.height;c.width=S;c.height=S*n;cm.position.set(1.2,2.4,9);cm.lookAt(.05,1.3,0);
    renderer.setViewport(0,0,S/pr,S/pr);renderer.autoClear=true;for(let i=0;i<n;i++){const t=makeTank(i);sc.add(t.group);t.update(.05,{angle:.3});renderer.render(sc,cm);g.drawImage(renderer.domElement,0,H-S,S,S,0,i*S,S,S);t.dispose()}renderer.setViewport(vp);renderer.autoClear=cl;sheet=c.toDataURL('image/webp',.9)}
  function seat(){tv.forEach(t=>t.dispose());tv=w.skin.map(k=>{const t=makeTank(k);root.add(t.group);return t})}
  // 룰렛: 탱크 그림이 돌다가 하나씩 멈춘다. 내 것이 마지막에 멈춘다
  function reels(){thumbs();const e=el.spin;e.hidden=false;e.replaceChildren(...w.skin.map((k,i)=>{const d=document.createElement('div'),b=document.createElement('b'),r=document.createElement('i'),n=document.createElement('span'),s=document.createElement('small');d.className=i===meI?'me':'';b.textContent=human(i)?el.name(i):'컴퓨터';r.style.backgroundImage=`url(${sheet})`;n.textContent='\u00a0';s.textContent='\u00a0';d.append(b,r,n,s);return d}));stops=0;reelT=-9}
  function spin(){const t=T+COUNT+SPIN,e=el.spin,ord=w.skin.map((_,i)=>i).sort((a,b)=>(a===meI)-(b===meI)||a-b);if(T>=-COUNT+.1){if(!e.hidden){e.hidden=true;popText(MAPS[w.map].n)}return}
    ord.forEach((i,j)=>{const at=1.3+j*.6+(i===meI?.4:0),u=clamp(t/at,0,1),n=KINDS.length,p=w.skin[i]-(1-u)**2.6*(n*(3+j)),d=e.children[i],r=d.children[1];r.style.backgroundPositionY=`${(-((p%n)+n)%n)*r.clientHeight}px`;
      if(i===meI&&Math.floor(p)!==reelT&&u<1){reelT=Math.floor(p);snd.play('tick',{gain:.5,gap:.05})}
      if(u>=1&&!(stops&1<<i)){stops|=1<<i;d.classList.add('on');d.children[2].textContent=KINDS[w.skin[i]].n;d.children[3].textContent=KINDS[w.skin[i]].tn;snd.play(i===meI?'go':'crate',{gain:i===meI?1:.5});imp.hit(i===meI?2:1,{p:i===meI?[60]:null})}})}
  function ground3(seed){if(terra)root.remove(terra.group),terra.dispose();terra=makeTerrain(seed,w.map);root.add(terra.group);terra.set(w.h);seedT=seed}
  function clear(){for(const s of shells.values())root.remove(s.o);shells.clear();for(const b of boxes.values())root.remove(b.group);boxes.clear();fx?.clear();nums.forEach(n=>{n.life=0;n.s.visible=false})}
  function begin(rd,host,n,mi,lv,seed){build();round=rd;hostMe=host;nH=n;meI=mi;level=lv;on=true;sent=false;asked=false;auto.clear();T=-COUNT-SPIN;tick=0;lastN=9;mvMe=0;shotN=0;clear();w=newWar(seed);seat();ground3(seed);reels();snd.start();snd.play('back',{at:.2,gain:.6})}
  const near=x=>({gain:1/(1+Math.abs(x-view.x)*.035),pan:clamp((x-view.x)/22,-.9,.9)});
  function pop(x,y,t,c,size=1){const n=nums.reduce((a,b)=>b.life<a.life?b:a);n.g.clearRect(0,0,160,96);n.g.font='900 62px sans-serif';n.g.textAlign='center';n.g.textBaseline='middle';n.g.lineWidth=12;n.g.lineJoin='round';n.g.strokeStyle='#1a0e08';n.g.strokeText(t,80,50,150);n.g.fillStyle=c;n.g.fillText(t,80,50,150);n.t.needsUpdate=true;n.life=1.1;n.s.scale.set(2.5*size,1.5*size,1);n.s.position.set(x,y,1.5);n.s.visible=true}
  // 방장이 알린 일들을 그린다(방장 폰도 똑같이 거친다)
  function happen(e){const k=e[0];
    if(k==='s'){const[,id,o,kd,x,y,vx,vy]=e;if(shells.has(id))return;const obj=makeShell(kd);root.add(obj);shells.set(id,{o:obj,own:o,k:kd,x,y,vx,vy,t:0});const a=Math.atan2(vy,vx);fx.muzzle(x,y,a);snd.play('fire',{...near(x),gap:.05,rate:kd===1?.8:1});tv[o]?.fire();imp.play('gun',{gain:kd===1?1:.8,rate:kd===1?.85:1.05,pan:near(x).pan,gap:.05});imp.hit(o===meI?2:1,{p:o===meI?[70]:null})}
    else if(k==='b'){const[,id,kd,x,y]=e,s=shells.get(id);if(s){root.remove(s.o);shells.delete(id)}if(!hostMe)crater(w.h,x,y,SHOT[kd].r);const r=SHOT[kd].r;terra.set(w.h,Math.max(0,Math.floor(ix(x-r))-2),Math.min(N-1,Math.ceil(ix(x+r))+2));fx.boom(x,y,r);const q=near(x);snd.play(kd===1?'big':'boom',{...q,gap:.04});imp.play('boom',{gain:kd===1?1.2:.85,rate:kd===1?.85:1.1,pan:q.pan,gap:.05});shake=Math.max(shake,kd===1?.5:.25);imp.hit(kd===1?4:3,{light:kd===1?.3:.14,p:kd===1?[140,40,80]:[70]})}
    else if(k==='h'){const[,i,d,o]=e,t=w.tanks[i];t.hurt=1;pop(t.x+(Math.random()-.5),t.y+3,String(d),i===meI?'#ff7a62':o===meI?'#ffe066':'#fff',o===meI||i===meI?1.15:.85);snd.play('hit',{...near(t.x),gap:.05});imp.play('clang',{gain:.7,rate:.8,pan:near(t.x).pan});if(i===meI)imp.hit(4,{p:[90,30,90]})}
    else if(k==='k'){const[,i,o]=e,t=w.tanks[i];snd.play('ko',near(t.x));fx.boom(t.x,t.y+.8,2.6);imp.play('boom',{gain:1.1,rate:.7,at:.08});imp.hit(4,{light:.35,p:i===meI?[80,50,160]:[110,40,60]});if(i===meI)popText('대포가 부서졌습니다');else if(o===meI)popText(`${el.name(i)} 격파!`);if(!hostMe&&!t.dead){t.dead=.001;t.hp=0}}
    else if(k==='c'){const[,id,i,kd]=e,b=boxes.get(id);if(b){fx.spark(b.group.position.x,b.group.position.y+.7);root.remove(b.group);boxes.delete(id)}const t=w.tanks[i];snd.play(kd===2?'heal':'crate',{...near(t.x),gain:i===meI?1:.4});if(i===meI)popText(['큰 포탄!','세 갈래 포탄!','수리 완료'][kd])}
    else if(k==='w'){if(!hostMe)w.wind=num(e[1]);snd.play('gust',{gain:.4})}
    else if(k==='d')snd.play('chute',{gain:.5});
    else if(k==='x'){const s=shells.get(e[1]);if(s){root.remove(s.o);shells.delete(e[1])}}}
  let shake=0;
  const pack=()=>w.tanks.map(t=>[r2(t.x),r2(t.ang),t.hp,t.score,r2(t.fuel),t.sp,t.dead>0?1:0,t.mv,r2(t.y),t.ko,r2(t.cd)]);
  function out(net,force){const ev=w.ev.splice(0);for(const e of ev)happen(e);if(net&&(ev.length||force)){send({t:'cs',r:round,c:r2(T),e:ev,u:[r2(w.time),w.wind],p:pack(),b:w.crates.map(c=>[c.id,c.k,r2(c.x),r2(c.y)])})}}
  const myGo=()=>on&&!sent&&T>=0&&me().dead<=0; // 내가 움직이고 쏠 수 있는 때
  function step(dt,net){const was=T;T+=dt;const m=me();spin();
    if(T<0){const n=Math.ceil(-T);if(n<=COUNT&&n<lastN){lastN=n;popText(String(n));snd.play('tick')}return}
    if(was<0){popText('시작');snd.play('go')}
    m.mv=myGo()?mvMe:0;
    if(hostMe){if(!sent)stepWar(w,dt,i=>!human(i),level);tick-=dt;const force=tick<=0;if(force)tick=.09;out(net,force);if(w.done&&!sent){sent=true;send({t:'fin',r:order(w)})}}
    else{w.time+=dt;for(const t of w.tanks){if(t.dead>0)t.dead+=dt;t.cd=Math.max(0,t.cd-dt);roll(w.h,t,dt);if(t.gx!=null&&t.dead<=0){t.x+=clamp(t.gx-t.x,-1,1)*Math.min(1,dt*(t.i===meI?3:8));if(t.i!==meI)t.ang+=(t.ga-t.ang)*Math.min(1,dt*12)}}
      for(const b of boxes.values())if(b.gy!=null)b.group.position.y+=(b.gy-b.group.position.y)*Math.min(1,dt*6);
      sendT-=dt;const k=m.mv+':'+r2(m.ang);if(k!==lastIn&&sendT<=0){sendT=.08;lastIn=k;send({t:'ci',r:round,v:m.mv,a:r2(m.ang)})}}}
  function update(dt,o){time+=dt;build();root.visible=on||o.preview;if(!stage||!root.visible)return;mini=o.mini;stage.setMini(mini);if(stage.light)stage.light.visible=true;lights.forEach(l=>l.visible=false);
    if(!w){w=newWar(12);seat();ground3(12)}
    if(on)step(dt,o.net);shake=Math.max(0,shake-dt*1.6);
    w.tanks.forEach((t,i)=>{const v=tv[i],vx=(t.x-(t.px??t.x))/Math.max(dt,.001);t.px=t.x;t.hurt=Math.max(0,t.hurt-dt*2.5);const tilt=Math.atan2(ground(w.h,t.x+.8)-ground(w.h,t.x-.8),1.6);v.group.position.set(t.x,t.y,0);v.group.visible=t.dead<WRECK&&(!on||T>-COUNT);t.tl=mix(t.tl??tilt,t.y>ground(w.h,t.x)+.3?0:tilt,Math.min(1,dt*10));
      v.update(dt,{angle:t.ang,vx,tilt:t.tl,hurt:t.hurt,dead:t.dead>0,charge:t.i!==meI&&t.ai.aim?.4:0});v.group.scale.setScalar(big());if(t.dead>0&&v.group.visible)fx.smolder?.(t.x,t.y+.8);if(Math.abs(vx)>1&&t.dead<=0){if((rolling+=dt)>.16){rolling=0;snd.play('roll',{...near(t.x),gain:near(t.x).gain*(i===meI?.7:.3)})}if(Math.random()<dt*9)fx.dust(t.x-Math.sign(vx)*1.1,t.y+.1)}tag(i,t)});
    for(const[id,s]of shells){s.t+=dt;s.vx+=w.wind*dt;s.vy-=GRAV*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.o.position.set(s.x,s.y,0);s.o.rotation.z=Math.atan2(s.vy,s.vx);fx.trail(s.x,s.y,dt);if(s.vy<-6&&!s.fell){s.fell=true;snd.play('fall',{...near(s.x),gain:near(s.x).gain*.6,gap:.4})}if(s.t>9){root.remove(s.o);shells.delete(id)}}
    if(hostMe&&on)for(const c of w.crates)box(c.id,c.k,c.x,c.y,true);for(const b of boxes.values()){b.chute(b.group.position.y>ground(w.h,b.group.position.x)+.15);b.update(dt,time)}
    nums.forEach(n=>{if(n.life<=0)return;n.life-=dt;n.s.position.y+=dt*1.7;n.s.material.opacity=clamp(n.life*2.5,0,1);n.s.visible=n.life>0});
    guide();fix();stage.update(dt,time,camera);fx.update(dt,time,camera);if(on)hud()}
  function box(id,k,x,y,set){let b=boxes.get(id);if(!b){b=makeCrate(k);b.group.position.set(x,y,0);root.add(b.group);boxes.set(id,b)}if(set)b.group.position.set(x,y,0);else b.gy=y}
  function tag(i,t){const l=tags[i],show=on&&t.dead<=0&&T>-COUNT;l.s.visible=show;if(!show)return;l.s.position.set(t.x,t.y+3.35,1.2);const k=camera.aspect<1?2.3:1.35;l.s.position.y=t.y+2.1*big()+.63*k;l.s.position.x=clamp(t.x,-W/2+1.3*k,W/2-1.3*k);l.s.scale.set(3.6*k,1.26*k,1);const now=i===meI;l.s.renderOrder=now?21:20;const key=el.name(i)+t.hp+t.sp;if(l.key===key)return;l.key=key;const g=l.g;g.clearRect(0,0,320,112);g.textAlign='center';g.textBaseline='middle';g.font='800 40px sans-serif';g.lineWidth=9;g.lineJoin='round';g.strokeStyle='#150c08';const nm=el.name(i)+(t.sp===1?' 큰 포탄':t.sp===2?' 세 갈래':'');if(now){const q=Math.min(310,g.measureText(nm).width+34);g.fillStyle='#ffd34d';g.beginPath();g.roundRect(160-q/2,6,q,52,12);g.fill();g.lineWidth=4;g.stroke()}else g.strokeText(nm,160,32,310);g.fillStyle=now?'#231407':i===meI?'#ffe9a8':'#fff';g.fillText(nm,160,now?34:32,290);
   
    g.fillStyle='#150c08';g.fillRect(50,66,220,30);g.fillStyle='#3d2a20';g.fillRect(55,71,210,20);const q=t.hp/t.max;g.fillStyle=!now?'#e0533a':q>.5?'#6fd05a':q>.25?'#f2b63a':'#ef5136';g.fillRect(55,71,210*q,20);l.t.needsUpdate=true}
  // 맞춰 둔 방향과 힘으로 날아갈 길의 앞부분을 점으로 보여 준다
  function guide(){const m=me();dots.visible=on&&!sent&&m.dead<=0&&T>-COUNT;if(dots.visible){dots.material.opacity=m.cd<=0?.95:.4;dots.back.opacity=m.cd<=0?.7:.25}if(!dots.visible)return;const p=dots.geometry.attributes.position,[x,y]=muzzle(m,m.ang),v=speed(pow);let n=0;trace(w.h,w.wind,x,y,Math.cos(m.ang)*v,Math.sin(m.ang)*v,(a,b)=>{if(n>=18)return false;p.setXYZ(n++,a,b,.3)},1.1,.055);dots.geometry.setDrawRange(0,n);p.needsUpdate=true}
  // 맵 전체가 늘 같은 자리에 보이게 카메라를 붙박아 둔다
  function fix(){const a=camera.aspect,fov=34,wd=W+.6,h=wd/a,d=h/2/Math.tan(fov*PI/360),y=h*(a<1?.05:.5-.3),q=shake*(a<1?.3:.18);camera.fov=fov;camera.position.set((Math.random()-.5)*q,y+d*.05+(Math.random()-.5)*q,d);camera.lookAt(0,y,0);camera.updateProjectionMatrix()}

  // ---------- 화면 글자 ----------
  const put=(e,t)=>{if(e.textContent!==t)e.textContent=t};
  function hud(){const m=me(),go=myGo(),left=Math.max(0,LIMIT_T-w.time),rd=go&&m.cd<=0;el.move.parentElement.parentElement.style.visibility=T>-COUNT?'':'hidden';put(el.turn,T<-COUNT?'':`${w.tanks.filter(alive).length}대 남음`);put(el.time,T<0?'':String(Math.ceil(left)));el.time.classList.toggle('low',left<=15);put(el.wind,T<-COUNT?'':Math.abs(w.wind)<.3?'바람 없음':`${w.wind>0?'':'◀ '}바람 ${Math.abs(w.wind).toFixed(1)}${w.wind>0?' ▶':''}`);
    const b=el.fire;b.style.setProperty('--p',pow.toFixed(3));el.move.style.setProperty('--f',go?(m.fuel/FUEL).toFixed(3):0);el.move.classList.toggle('off',!go||m.fuel<=0);const A=Math.round(m.ang*180/PI);el.ang.value=180-A;put(el.angT,A<=90?`오른쪽 ${A}도`:`왼쪽 ${180-A}도`);el.pow.value=Math.round(pow*100);el.pow.style.setProperty('--v',pow);put(el.powT,String(Math.round(pow*100)));b.style.setProperty('--c',go?(1-m.cd/reload(m)).toFixed(3):0);if(rd&&b.classList.contains('wait')&&T>.5)snd.play('ready',{gain:.6});b.classList.toggle('wait',!rd);put(el.fireT,m.dead>0?'끝':!go?'대기':m.cd>0?'장전':m.sp===1?'큰 포탄':m.sp===2?'세 갈래':'발사');map()}
  function map(){const g=ctx,cw=el.map.width,ch=el.map.height,X=x=>(x+W/2)/W*cw,Y=y=>ch-8-y*(ch-18)/14;g.clearRect(0,0,cw,ch);g.beginPath();g.moveTo(0,ch);for(let i=0;i<N;i+=4)g.lineTo(i/(N-1)*cw,Y(w.h[i]));g.lineTo(cw,ch);g.closePath();g.fillStyle='#4a7a3c';g.fill();g.strokeStyle='#f2e3b8';g.lineWidth=3;g.stroke();
    for(const b of boxes.values()){const p=b.group.position;g.fillStyle='#ffd34d';g.fillRect(X(p.x)-6,Y(p.y)-12,12,12)}
    for(const t of w.tanks){if(t.dead>0)continue;const x=X(t.x),y=Y(t.y+.8);g.beginPath();g.arc(x,y,t.i===meI?11:8,0,7);g.fillStyle=t.i===meI?'#ffd34d':'#e0533a';g.fill();g.lineWidth=t.i===meI?4:2;g.strokeStyle=t.i===meI?'#fff':'#150c08';g.stroke()}
    for(const s of shells.values()){g.beginPath();g.arc(X(s.x),Y(s.y),4,0,7);g.fillStyle='#fff';g.fill()}}
  return{root,snd,begin,update,ready,load:p=>Promise.all([snd.load(),loadCannon(v=>p(Math.min(.99,v)))]).then(()=>{build();p(1)}),
    stop(){on=false;el.spin.hidden=true;clear();root.visible=false;lights.forEach(l=>l.visible=true);snd.stop();round=-1;w=null},
    over(win){snd.stop(2);snd.play(win?'win':'lose',{at:.2})},hush(){on=false},
    fire(){const m=me();if(!w||!m||!myGo()||m.cd>0)return false;fired=round;if(hostMe)shoot(w,m,m.ang,pow);else{send({t:'cf',r:round,a:r2(m.ang),n:++shotN,p:+pow.toFixed(3)});m.cd=reload(m);m.held=performance.now()}return true},
    get ang(){return me()?.ang??0},set ang(v){const m=me();if(on&&m&&m.dead<=0)m.ang=clamp(v,...LIMIT)},set pow(v){pow=clamp(v,.05,1)},get fired(){return fired},
    move(v){mvMe=v},
    onInput(i,m){const t=w?.tanks[i];if(!hostMe||!on||!t||i===meI||m.r!==round)return;if(m.t==='cg'){out(false);send({t:'ct',r:round,h:Array.from(w.h,v=>Math.round(v*100))});auto.delete(i);return}if(m.q){auto.add(i);return}auto.delete(i);t.ai={};if(t.dead>0)return;if(m.t==='ci'){t.mv=Math.sign(num(m.v));t.ang=clamp(num(m.a),...LIMIT)}else if(m.t==='cf'){if(t.cd<.45&&T>=0){t.cd=0;shoot(w,t,num(m.a),clamp(num(m.p),0,1))}}},
    onState(m){if(hostMe||!on||m.r!==round)return;if(m.t==='ct'){if(Array.isArray(m.h)&&m.h.length===N){m.h.forEach((v,i)=>w.h[i]=num(v)/100);terra.set(w.h)}return}
      const d=num(m.c)-T;if(d>1.5&&!asked){asked=true;send({t:'cg',r:round})}T+=Math.abs(d)>.5?d:d*.2;
      if(Array.isArray(m.u)){w.time=num(m.u[0]);w.wind=num(m.u[1])}
      if(Array.isArray(m.p))m.p.forEach((a,i)=>{const t=w.tanks[i];if(!t||!Array.isArray(a))return;const was=t.dead>0;t.gx=num(a[0]);t.ga=num(a[1]);t.hp=num(a[2]);t.score=num(a[3]);t.fuel=num(a[4]);t.sp=num(a[5]);t.dead=a[6]?t.dead||.001:0;t.ko=num(a[9]);if(i!==meI||!(performance.now()-t.held<900))t.cd=num(a[10]);if(i!==meI)t.mv=Math.sign(num(a[7]));if(Math.abs(t.gx-t.x)>3||was&&t.dead<=0){t.x=t.gx;t.y=num(a[8])}});
      if(Array.isArray(m.b)){const ids=new Set();for(const[id,k,x,y]of m.b){ids.add(id);box(id,clamp(num(k),0,2),num(x),num(y))}}
      if(Array.isArray(m.e))for(const e of m.e)if(Array.isArray(e))happen(e)},
    leave(){if(!on||sent)return;if(hostMe){sent=true;send({t:'fin',r:order(w)})}else send({t:'ci',r:round,q:1})},
    skin:i=>w?.skin[i]??i,get round(){return round},get on(){return on},get T(){return T},set T(v){T=v},get war(){return w},get me(){return me()},get pow(){return pow},get view(){return view}}}

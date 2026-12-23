// 임진왜란 0.1.0: 성문 앞 벌판에서 왜군 대군과 싸우는 장수. 규칙과 조작, 카메라
import * as THREE from 'three';
import {A,loadArmy,Troop,skinned,Anim,boneMat} from './army.js';
import {makeField,H,R,SUN,tex} from './field.js';
import {makePost} from './post.js';
import {makeFx,Trail,Cape} from './fx.js';
import {createSound} from './sound.js';
import * as Q from './gq.js';
const $=s=>document.querySelector(s),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rnd=(a=1,b=0)=>b+Math.random()*(a-b),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const ang=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a},turn=(a,b,k)=>a+clamp(ang(b-a),-k,k),damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
Q.limitTo('1080');

// ---------- 조절할 값 ----------
export const SET={hp:1000,ki:100,pips:5,run:6.6,foes:{480:90,720:130,1080:170},ally:{480:20,720:28,1080:36},goal:[250,0,0],grunt:19,gun:14,cap:62,boss:92};
const LV=()=>Q.quality();
// 가볍게 베기: 동작, 시작 칸, 맞는 칸, 넘어갈 칸, 빠르기, 닿는 거리, 폭(라디안), 힘, 미는 힘, 나아가는 빠르기
const CB=[{c:'a1',f:2,h:[5,8],e:12,sp:1.15,r:3.5,arc:2.3,d:10,push:3.5,go:3.4,ti:.25},{c:'a2',f:3,h:[5,9],e:14,sp:1.15,r:3.5,arc:2.6,d:10,push:3.5,go:3.2,ti:-.2,dir:-1},{c:'a3',f:9,h:[16,21],e:27,sp:1.3,r:3.7,arc:2.4,d:13,push:4.5,go:3.6,ti:1.1},
  {c:'heavy',f:6,h:[10,16],e:21,sp:1.15,r:3.9,arc:3.4,d:14,push:5,go:3,ti:-.1},{c:'heavy',f:28,h:[32,37],e:42,sp:1.2,r:4,arc:3.8,d:16,push:6,go:3.6,ti:.1,dir:-1},{c:'heavy',f:49,h:[51,57],e:63,sp:1.15,r:4.3,arc:6.3,d:20,push:8,up:5,go:3,ti:.05,big:1}];
// 강하게 치기: 앞에 가볍게 벤 횟수에 따라 달라진다. 0은 투지를 쓰는 돌진 베기
const ST=[{c:'dash',f:4,h:[7,12],e:19,sp:.95,r:4.4,arc:3,d:30,push:10,up:4.5,go:17,ti:0,big:1,dash:1},{c:'a2',f:2,h:[5,9],e:19,sp:.9,r:4.2,arc:2.8,d:24,push:3,up:9,go:3,ti:1.2,big:1},{c:'heavy',f:28,h:[32,37],e:46,sp:1,r:4.9,arc:4.6,d:28,push:11,up:5,go:5,ti:0,big:1},{c:'heavy',f:49,h:[51,57],e:64,sp:1,r:5.6,arc:6.3,d:30,push:10,up:7,go:2,ti:0,big:1},{c:'heavy',f:64,h:[76,79],e:92,sp:1.25,r:6.6,arc:6.3,d:42,push:9,up:10,go:4,slam:1,big:1}];
const K={spear:{hp:18,r:2.9,v:4.3,idle:'sidle',run:'srun',walk:'swalk',atk:'thrust',hit:[5,.5],sp:1.15},sword:{hp:18,r:2.1,v:4.6,idle:'idle',run:'run',walk:'walk',atk:'atk',hit:[12,.4],sp:1.1},gun:{hp:14,r:19,v:3.8,idle:'gidle',run:'srun',walk:'swalk',atk:'gshoot'},ally:{hp:60,r:2.8,v:4.6,idle:'sidle',run:'srun',walk:'swalk',atk:'thrust',hit:[5,.5],sp:1.15},captain:{hp:950,r:2.7,v:4.6,idle:'idle',run:'run',walk:'walk',big:1,s:1.12},boss:{hp:2800,r:3.6,v:4.4,idle:'idle',run:'run',walk:'walk',big:1,s:1.32}};
// 적장의 공격: red는 막을 수 없는 공격(붉은 빛), 나머지는 막거나 튕겨낼 수 있다(흰 빛)
const OA=[{c:'a1',f:0,h:6,e:13,w:.55,r:3.3,arc:2,d:1},{c:'a2',f:0,h:7,e:16,w:.35,r:3.3,arc:2.2,d:1},{c:'atk',f:4,h:12,e:26,w:.6,r:3.4,arc:1.5,d:1.3},{c:'heavy',f:64,h:77,e:98,w:.75,r:5,arc:6.3,d:1.7,red:1,slam:1}];

let r,scene,cam,sun,post,fx,field,snd,ac,trail,oTrail,cape,hi;const TR={},G={t:0,on:false,phase:-1,ko:0,foes:[],ally:[],items:[],slow:1,stop:0,shake:0,fov:0,rad:0,flash:0,gray:0,dark:0,hurt:0,time:0,best:0,combo:0,comboT:0};window.G=G;
const hero=G.h={x:0,z:-22,y:0,ry:0,vx:0,vz:0,hp:SET.hp,ki:0,pips:3,st:'move',t:0,buf:null,n:0,inv:0,flash:0,scale:1.06};
const inp={x:0,y:0,run:0,guard:false},look={yaw:0,pitch:.17,dist:5.4,idle:9,sx:0};
const getAc=()=>{try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{}return ac};
const say=(k,o)=>snd?.play(k,o),at=(u,o={})=>{const dx=u.x-cam.position.x,dz=u.z-cam.position.z,d=Math.hypot(dx,dz);return{r:Math.max(0,d-4),pan:clamp(ang(Math.atan2(dx,dz)-look.yaw)*-.7,-1,1),...o}};

export async function init(prog){
  r=new THREE.WebGLRenderer({canvas:$('#c'),antialias:false,powerPreference:'high-performance',stencil:false});r.outputColorSpace=THREE.LinearSRGBColorSpace;r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.info.autoReset=false;
  hi=Q.LEVELS.findIndex(l=>l.k===LV())>=2;scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(56,1,.15,900);
  sun=new THREE.DirectionalLight('#ffcf94',5.2);sun.castShadow=true;const S=sun.shadow;S.mapSize.set(hi?2048:1536,hi?2048:1536);const sc=S.camera;sc.left=-24;sc.right=24;sc.top=22;sc.bottom=-22;sc.near=1;sc.far=130;S.bias=-.0007;S.normalBias=.035;S.radius=2;scene.add(sun,sun.target,new THREE.HemisphereLight('#a9bccb','#7b5a38',1.15));
  // 쇠와 금이 비출 하늘
  {const e=new THREE.Scene(),m=new THREE.Mesh(new THREE.SphereGeometry(10,24,16),new THREE.ShaderMaterial({side:1,uniforms:{S:{value:SUN}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform vec3 S;void main(){vec3 n=normalize(d);float s=max(0.,dot(n,S));vec3 c=mix(vec3(.42,.30,.19),mix(vec3(.95,.72,.48),vec3(.30,.38,.46),smoothstep(0.,.6,n.y)),smoothstep(-.12,.06,n.y));gl_FragColor=vec4(c+vec3(1.,.7,.4)*(pow(s,8.)*2.+pow(s,120.)*30.),1.);}'}));e.add(m);const p=new THREE.PMREMGenerator(r);scene.environment=p.fromScene(e,.02).texture;scene.environmentIntensity=.55}
  prog?.(.1);await loadArmy();prog?.(.3);field=await makeField(scene,hi);prog?.(.6);
  const mats={};for(const k of['spear','captain','boss','ally','hero']){const[t,n]=await Promise.all([tex('t_'+k,0),tex('n_'+k,0,0)]);const m=skinned(new THREE.MeshStandardMaterial({map:t,normalMap:n,normalScale:new THREE.Vector2(.9,.9),side:2,roughness:k==='ally'?.85:.52,metalness:0}));
      const ob=m.onBeforeCompile;m.onBeforeCompile=(s,q)=>{ob(s,q);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`float strip=step(vMapUv.y,.2),sid=floor(vMapUv.x*16.);float mt=strip*(step(sid,1.5)+step(9.5,sid)*step(sid,10.5));float lum=dot(diffuseColor.rgb,vec3(.33));float roughnessFactor=mix(roughness+.2*(lum-.1),.30,mt);`).replace('#include <metalnessmap_fragment>','float metalnessFactor=mt*.85;');if(k==='hero')s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{float rm=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight=outgoingLight*1.18+vec3(1.,.82,.5)*rm*.55;}\n#include <opaque_fragment>')};mats[k]=m}
  for(const[k,mx,m]of[['spear',150,'spear'],['sword',110,'spear'],['gun',40,'spear'],['ally',60,'ally'],['captain',8,'captain'],['boss',2,'boss']]){TR[k]=[new Troop(k+'0',mats[m],Math.min(mx,80)),new Troop(k+'1',mats[m],mx),new Troop(k+'1',mats[m],mx)];TR[k][2].m.castShadow=false;scene.add(...TR[k].map(t=>t.m))}
  TR.hero=[new Troop('hero0',mats.hero,1)];scene.add(TR.hero[0].m);
  fx=makeFx(scene,field.fires);trail=new Trail(scene,'#6fb4ff',110);oTrail=new Trail(scene,'#ff5a2a',50,.8);
  const cc=document.createElement('canvas');cc.width=128;cc.height=192;{const g=cc.getContext('2d');g.fillStyle='#1b2440';g.fillRect(0,0,128,192);for(let i=0;i<900;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'120,130,170'},${rnd(.09)})`;g.fillRect(rnd(128),rnd(192),rnd(2,1),rnd(26,4))}g.strokeStyle='#a87b34';g.lineWidth=5;g.strokeRect(5,-9,118,194);g.strokeStyle='#5d3f1c';g.lineWidth=1.5;g.strokeRect(12,-9,104,187)}const ct=new THREE.CanvasTexture(cc);ct.colorSpace=THREE.SRGBColorSpace;cape=new Cape(scene,ct);
  hero.an=new Anim('idle');post=makePost(r,hi);snd=createSound(getAc);size();addEventListener('resize',size);Q.onQuality(size);reset(true);prog?.(.8);
  sync(0);await r.compileAsync(scene,cam);draw();prog?.(1);last=performance.now();requestAnimationFrame(loop)}
function size(){const w=innerWidth,h=innerHeight,p=Math.min(devicePixelRatio||1,Q.capPR(w,h));r.setPixelRatio(p);r.setSize(w,h,false);post.size(Math.round(w*p),Math.round(h*p));cam.aspect=w/h;cam.updateProjectionMatrix()}

// ---------- 병사 ----------
let uid=0;function unit(k,x,z,team){const T=K[k],b=rnd(1.12,.84),w=rnd(.06,-.06);return{id:++uid,k,T,team,x,z,y:H(x,z),h:0,vy:0,ry:team?0:Math.PI,vx:0,vz:0,kx:0,kz:0,an:new Anim(T.idle),st:'go',t:rnd(1),hp:T.hp,max:T.hp,s:(T.s||1)*(T.big?1:rnd(1.04,.95)),c:[b+w,b,b-w],flash:0,spin:0,tilt:0,cd:rnd(3,.5),ring:rnd(8,3.2),side:rnd()<.5?-1:1,tg:null,think:rnd(.5),gd:100,stun:0,off:rnd(9)}}
const foe=(k,x,z)=>{const u=unit(k,x,z,0);G.foes.push(u);return u},pick=()=>{const q=rnd();return q<.55?'spear':q<.93?'sword':'gun'};
function reset(first){G.ult=null;document.body.classList.remove('cut');G.foes.length=G.ally.length=G.items.length=0;Object.assign(hero,{x:0,z:-20,ry:0,h:0,vy:0,hp:SET.hp,ki:first?0:20,pips:3,st:'move',n:0,inv:0,buf:null,atk:null,kx:0,kz:0});hero.y=H(0,-20);cape.fresh=true;hero.an.play('idle',0);look.yaw=0;look.pitch=.17;
  const n=SET.foes[LV()]||170,m=SET.ally[LV()]||36;for(let i=0;i<n*.85;i++){const row=Math.floor(i/17),x=(i%17-8)*2.5+rnd(1.3,-1.3),z=(first?-4:2)+row*3.6+rnd(1.6,-1.6);foe(pick(),x,z)}for(let i=0;i<m;i++)G.ally.push(unit('ally',(i%12-5.5)*2.7+rnd(1,-1),-15+Math.floor(i/12)*-3.2+rnd(1,-1),1));
  Object.assign(G,{ko:0,phase:-1,time:0,slow:1,stop:0,combo:0,best:0,end:0,gray:0,dark:0,flash:0,taken:0})}
// 가까운 이웃 찾기: 바닥을 2.2m 칸으로 나눈다
const grid=new Map(),cell=(x,z)=>(Math.floor(x/2.2)+500)*1000+Math.floor(z/2.2)+500;
function regrid(){grid.clear();for(const l of[G.foes,G.ally])for(const u of l)if(u.st!=='dead'&&u.h<.5){const k=cell(u.x,u.z);let a=grid.get(k);a?a.push(u):grid.set(k,[u])}}
function near(u,f){const i=Math.floor(u.x/2.2)+500,j=Math.floor(u.z/2.2)+500;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const c=grid.get((i+a)*1000+j+b);if(c)for(const o of c)if(o!==u)f(o)}}
const D2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
function closest(u,l,m){let b=null,d=m*m;for(const o of l)if(o.st!=='dead'&&o.st!=='air'){const q=D2(u,o);if(q<d){d=q;b=o}}return b}

// 맞았을 때. dir: 밀리는 방향, up: 떠오르는 빠르기
function hurt(u,d,dx,dz,push,up,by){if(u.st==='dead')return false;const big=u.T.big;let dm=d*rnd(1.12,.9);if(big&&u.stun>0)dm*=1.7;u.hp-=dm;u.flash=big?.8:.38;
  if(by===hero){G.combo++;G.comboT=2.6;G.best=Math.max(G.best,G.combo);hero.ki=Math.min(SET.ki,hero.ki+(G.ult?0:big?1.5:.62));if(G.combo%14===0)hero.pips=Math.min(SET.pips,hero.pips+1)}
  if(big){if(u.stun<=0){u.gd-=d*(up?1.15:.6);if(u.gd<=0){u.gd=0;u.stun=3.4;u.st='stun';u.t=0;u.an.play('knock',.05,.9,0,true);say('broke',at(u,{gain:1}));fx.flash(u.x,u.y+1.5,u.z,3.4,[4,3,1.6],.2);G.shake=Math.max(G.shake,.5)}}
    if(u.hp<=0){u.hp=0;fall(u,dx,dz,6,6,by);bigKill(u)}return true}
  if(u.hp<=0||up>6){fall(u,dx,dz,push,Math.max(up||0,u.hp<=0?rnd(4.5,2.2):0),by);return true}
  u.st='hit';u.t=0;u.an.play(rnd()<.5?'hit':'hit2',.03,1,0,true);u.kx=dx*push;u.kz=dz*push;free(u);return true}
function free(u){u.tok=false}
function fall(u,dx,dz,push,up,by){free(u);const dead=u.hp<=0;u.st='air';u.t=0;u.vy=up;u.h=Math.max(u.h,.02);u.kx=dx*push+rnd(1,-1);u.kz=dz*push+rnd(1,-1);u.spin=up>5?rnd(5,2.2)*(rnd()<.5?-1:1):0;u.dead=dead;u.ry=Math.atan2(-dx,-dz)+rnd(.7,-.7);u.an.play(up<3.4&&dead&&rnd()<.6?'die':'knock',.05,up<3.4?1.25:.8,0,true);
  if(dead){if(by===hero){G.ko++;if(G.ko%100===0)note(`${G.ko}명 격파`);say('die',at(u,{gain:.42,gap:.05}));if(G.ko%45===0)drop(u.x,u.z)}}}
const drop=(x,z)=>G.items.push({x,z,t:0});
function bigKill(u){say('brutedie',{gain:1});G.slowT=u.k==='boss'?2.4:1.1;G.shake=1;G.flash=.35;fx.ring(u.x,u.z,9);fx.spark(u.x,u.y+1.4,u.z,50,0,0,1,12);drop(u.x+1.5,u.z);note(u.k==='boss'?'왜장을 쓰러뜨렸다':`${u.name} 격파`);if(u.k==='boss'){G.end=.01;for(const f of G.foes)if(f!==u&&f.st!=='dead')f.flee=true}}

// 한 번의 휘두름이 닿는 적을 모두 친다
function sweep(o,set,x,z,ry,by,list){let n=0;for(const u of list){if(u.st==='dead'||set.has(u)||(u.dead&&u.h<=0))continue;const dx=u.x-x,dz=u.z-z,d=Math.hypot(dx,dz);if(d>o.r+(u.T.big?.35:0)||u.h>4)continue;if(o.arc<6&&d>.7&&Math.abs(ang(Math.atan2(dx,dz)-ry))>o.arc/2)continue;set.add(u);
    const a=d>.3?[dx/d,dz/d]:[Math.sin(ry),Math.cos(ry)],k=o.dash?[Math.sin(ry)*.7+a[0]*.5,Math.cos(ry)*.7+a[1]*.5]:a;if(u.dead){u.vy=Math.max(u.vy,3);u.kx+=k[0]*3;u.kz+=k[1]*3;n++;continue}
    if(hurt(u,o.d,k[0],k[1],o.push,o.up||0,by)){n++;const y=u.y+u.h+1.15;if(n<9){fx.spark(u.x-a[0]*.3,y,u.z-a[1]*.3,u.T.big?14:hi?7:4,k[0]*.5,k[1]*.5);if(n<5)fx.flash(u.x-a[0]*.3,y,u.z-a[1]*.3,o.big?1.0:.75,[2.6,2.1,1.5]);if(o.big&&n<5)fx.dust(u.x,u.y,u.z,2,1)}}}
  return n}
function strike(o,set){const n=sweep(o,set,hero.x,hero.z,hero.ry,hero,G.foes);if(n){G.stop=Math.max(G.stop,o.big?.085:.045+Math.min(.03,n*.006));G.shake=Math.max(G.shake,o.big?.55:.22);say(o.big?'crit':'hit',{gain:o.big?.95:.75,gap:.06});if(o.big){say('heavy',{gain:.7});G.rad=Math.max(G.rad,.05)}buzz(o.big?35:12)}return n}
const buzz=t=>{try{navigator.vibrate?.(t)}catch{}};

// ---------- 장수 ----------
function begin(o,kind){const h=hero;let a=h.ry;if(inp.x||inp.y)a=Math.atan2(inp.x,inp.y)+0;if(inp.x||inp.y)a=heading();let b=null,bd=(o.dash?11:5.5);for(const u of G.foes){if(u.st==='dead'||u.dead)continue;const d=Math.sqrt(D2(u,h));if(d>bd+(u.T.big?2:0))continue;const q=Math.abs(ang(Math.atan2(u.x-h.x,u.z-h.z)-a));if(q<1.1){const w=d+q*2.4-(u.T.big?2.5:0);if(!b||w<b.w)b={w,u}}}
  h.ry=b?Math.atan2(b.u.x-h.x,b.u.z-h.z):a;h.near=b?Math.sqrt(D2(b.u,h)):9;h.st='atk';h.atk=o;h.set=new Set();h.fired=false;h.an.play(o.c,.07,o.sp,o.f/30,true);say('swing',{gain:.5});h.t=0}
const heading=()=>look.yaw+Math.atan2(-inp.x,inp.y);
function press(k){if(!G.on||G.ult||hero.st==='dead')return;const h=hero;
  if(k==='ult'){if(h.ki>=SET.ki&&h.st!=='hurt')ultimate();return}
  if(k==='roll'){if(h.st==='roll'&&h.t<.45)return;if(h.st==='hurt'&&h.t<.25)return;h.st='roll';h.t=0;h.inv=.42;h.ry=inp.x||inp.y?heading():h.ry;h.an.play('roll',.05,1.75,.1,true);h.n=0;h.buf=null;trail.cut();say('swing',{gain:.4,rate:.8});fx.dust(h.x,h.y,h.z,4,.8);
    for(const u of G.foes)if(u.T.big&&u.st==='wind'&&D2(u,h)<30&&u.oa&&u.wt-u.t<.28){G.slowT=.8;G.rad=.12;hero.pips=Math.min(SET.pips,hero.pips+1);note('완벽 회피');break}return}
  if(k==='guard'){if(h.st==='move'||h.st==='atk'&&h.an.t*30>h.atk.h[1]){h.st='guard';h.t=0;h.n=0;h.an.play('block',.06,1.6,0,true)}return}
  if(h.st==='move')fire(k);else if(h.st==='atk'||h.st==='guard'||h.st==='roll'&&h.t>.2)h.buf=k}
function fire(k){const h=hero;h.buf=null;if(k==='atk'){const i=h.n%CB.length;begin(CB[i]);h.n=i+1}else if(k==='str'){if(h.n===0){if(h.pips<1){const o={...ST[2],d:20,big:0,up:0};begin(o)}else{h.pips--;begin(ST[0]);h.inv=.3;say('slash',{gain:.9});G.rad=.14}}else begin(ST[Math.min(4,h.n>=4?4:h.n)]);h.n=0}}
function heroHit(d,x,z,o={}){const h=hero;if(!G.on||h.inv>0||G.ult||h.st==='dead')return false;const a=Math.atan2(x-h.x,z-h.z);
  if((h.st==='guard'||inp.guard&&h.st==='move')&&!o.red&&Math.abs(ang(a-h.ry))<1.7){fx.spark(h.x+Math.sin(a)*.7,h.y+1.3,h.z+Math.cos(a)*.7,18,0,0,1,9);fx.flash(h.x+Math.sin(a)*.7,h.y+1.3,h.z+Math.cos(a)*.7,1.6);
    if(h.t<.26&&h.st==='guard'){say('crit',{gain:.9,rate:1.25});say('block',{gain:1});G.stop=.1;G.slowT=.35;h.pips=Math.min(SET.pips,h.pips+1);h.ki=Math.min(SET.ki,h.ki+6);if(o.by){o.by.gd-=o.by.k==='boss'?38:55;o.by.st='hit';o.by.t=-.35;o.by.an.play('hit',.03,.7,0,true);if(o.by.gd<=0)hurt(o.by,1,0,0,0,0,hero)}fx.ring(h.x,h.z,4,'#bfe0ff',.45);G.shake=.45;buzz(30);return 'parry'}
    say('block',{gain:.8});h.kx=-Math.sin(a)*4;h.kz=-Math.cos(a)*4;h.hp=Math.max(1,h.hp-d*.12);return 'block'}
  h.hp-=d;G.taken+=d;{const q=G.src??={},n=G.phase+(o.by?'대장':d===SET.gun?'총':'졸병');q[n]=Math.round((q[n]||0)+d)}G.hurt=Math.min(1,G.hurt+.25+d/160);h.flash=-.6;say('hit',{gain:.6,rate:.8});buzz(40);h.ki=Math.min(SET.ki,h.ki+2);
  if(h.hp<=0){h.hp=0;h.st='dead';h.t=0;h.an.play('die',.08,1,0,true);G.slowT=1.6;trail.cut();setTimeout(()=>finish(false),2600);return true}
  if(d>=60||h.st!=='atk'&&d>=30){h.st='hurt';h.t=0;h.n=0;h.buf=null;h.an.play(d>=60?'hit':'hit2',.04,.9,0,true);h.kx=-Math.sin(a)*(d>=60?7:3);h.kz=-Math.cos(a)*(d>=60?7:3);h.inv=.55;G.shake=Math.max(G.shake,.5)}else h.inv=.18;return true}
// 비기 "일휘소탕": 얼굴을 비춘 뒤 사방을 쓸고, 뛰어올라 땅을 내리친다
function ultimate(){const h=hero;h.ki=0;G.ult={t:0,k:0,set:new Set(),yaw:h.ry};h.st='ult';h.an.play('charge',.12,.75,0,true);trail.cut();say('draw',{gain:1});say('yell0',{gain:.8,rate:.8});snd.dip(.35,1);$('#ultT').className='go';document.body.classList.add('cut')}
function tickUlt(dt){const u=G.ult,h=hero;u.t+=dt;const T=u.t;h.inv=.4;
  if(u.k===0){G.gray=damp(G.gray,1,14,dt);if(Math.random()<.8)fx.aura(h.x,h.y,h.z);if(T>1.0){u.k=1;h.an.play('heavy',.08,1.05,8/30,true);G.flash=.7;G.rad=.2;say('slash',{gain:1});$('#ultT').className='';document.body.classList.remove('cut')}}
  else if(u.k<9){G.gray=damp(G.gray,0,9,dt);const f=h.an.t*30,W=[[11,0,1],[15,-.18,1],[33,.16,-1],[36,-.1,-1],[52,.08,1],[55,-.05,1]];const w=W[u.k-1];if(f>66||!w){if(u.k<8){u.k=8}if(f>=77&&u.k===8){u.k=9;const o={r:15,arc:7,d:95,push:15,up:12,big:1};fx.slam(h.x,h.z,1.9);for(let i=0;i<8;i++){const a=i*.785;setTimeout(()=>fx.slam(h.x+Math.sin(a)*6.5,h.z+Math.cos(a)*6.5,.8),90+i*16)}sweep(o,new Set(),h.x,h.z,0,hero,G.foes);G.flash=.9;G.shake=1.5;G.stop=.13;G.rad=.3;say('crit',{gain:1,rate:.7});say('thud',{gain:1});say('heavy',{gain:1,rate:.6});buzz([60,30,120])}}
    else if(f>=w[0]){u.k++;const y=h.y+1.15;fx.arc(h.x,y,h.z,h.ry+(u.k%2?0:2.4),8.5,.92,w[1],'#a8d4ff',.42,w[2]);fx.arc(h.x,y-.1,h.z,h.ry+2,6.2,.9,w[1]*1.6,'#ffd9a0',.36,-w[2]);sweep({r:8.6,arc:7,d:34,push:6,up:5.5,big:1},new Set(),h.x,h.z,0,hero,G.foes);G.shake=.7;G.stop=.05;G.rad=.12;say('slash',{gain:.8});say('hit',{gain:.9})}}
  else if(h.an.t*30>94||T>5){G.ult=null;h.st='move';h.inv=.8;h.an.play('idle',.2)}}
function tickHero(dt){const h=hero;h.t+=dt;h.inv-=dt;h.flash=damp(h.flash,0,9,dt);let sp=0,want=null;const mv=Math.hypot(inp.x,inp.y);
  if(G.ult)tickUlt(dt);
  else if(h.st==='move'){if(h.buf)fire(h.buf);else if(inp.guard){h.st='guard';h.t=.3;h.an.play('block',.1,1.4,.1)}else if(mv>.12&&G.on){want=heading();sp=SET.run*Math.min(1,mv*1.15);h.ry=turn(h.ry,want,11*dt);h.an.play(sp>3?'hrun':'walk',.13,sp>3?1.02:1.1);h.stepT=(h.stepT||0)-dt;if(h.stepT<0){h.stepT=.29;say('step',{gain:.3});fx.dust(h.x,h.y-.05,h.z,1,.55,.6)}}else h.an.play('idle',.18);if(h.t>1.1)h.n=0}
  else if(h.st==='atk'){const o=h.atk,f=h.an.t*30;if(f<o.h[1])sp=o.dash?(f>o.h[0]-2?o.go:2):(h.near>1.5?o.go:0);if(o.dash&&f>=o.h[0]-1&&f<o.h[1])fx.dust(h.x,h.y,h.z,2,.9);
    if(f>=o.h[0]&&!h.fired){h.fired=true;const y=h.y+1.1;if(o.big&&!o.slam)fx.arc(h.x,y,h.z,h.ry,o.r*1.08,Math.min(.95,o.arc/6.28+.12),o.ti||0,'#8cc4ff',.32,o.dir||1);if(o.slam){fx.slam(h.x+Math.sin(h.ry)*1.6,h.z+Math.cos(h.ry)*1.6,1.15);say('thud',{gain:1});G.shake=1;G.rad=.16}else say('slash',{gain:o.big?.7:.25})}
    if(f>=o.h[0]&&f<=o.h[1]+1)strike(o,h.set);if(f>=o.e){if(h.buf)fire(h.buf);else if(f>=o.e+9||mv>.2||h.an.done){h.st='move';h.t=0;if(h.n>=CB.length)h.n=0}}}
  else if(h.st==='roll'){sp=10.5*Math.max(.15,1-h.t*1.25);if(h.t>.62){h.st='move';h.t=0;if(h.buf)fire(h.buf)}}
  else if(h.st==='guard'){if(h.buf&&h.t>.12){h.st='move';fire(h.buf)}else if(!inp.guard&&h.t>.32){h.st='move';h.t=0}else if(h.an.t>.42)h.an.t=.42;if(mv>.2)h.ry=turn(h.ry,heading(),6*dt)}
  else if(h.st==='hurt'){if(h.t>.42){h.st='move';h.t=0}}
  const k=Math.exp(-6*dt);h.kx*=k;h.kz*=k;h.vx=damp(h.vx,Math.sin(h.ry)*sp,16,dt);h.vz=damp(h.vz,Math.cos(h.ry)*sp,16,dt);h.x+=(h.vx+h.kx)*dt;h.z+=(h.vz+h.kz)*dt;bound(h);
  if(!(h.atk?.dash&&h.st==='atk')&&h.st!=='roll')near(h,o=>{if(o.h>.4)return;const dx=h.x-o.x,dz=h.z-o.z,d=Math.hypot(dx,dz)||.01,m=o.T.big?1:.72;if(d<m){const q=(m-d);if(o.T.big){h.x+=dx/d*q*.7;h.z+=dz/d*q*.7}else{o.x-=dx/d*q*.7;o.z-=dz/d*q*.7;h.x+=dx/d*q*.3;h.z+=dz/d*q*.3}}});
  h.y=damp(h.y,H(h.x,h.z),18,dt);
  for(const i of G.items){i.t+=dt;if(D2(i,h)<2.2&&h.st!=='dead'){i.gone=1;h.hp=Math.min(SET.hp,h.hp+260);fx.heal(h.x,h.y+.3,h.z);say('draw',{gain:.6,rate:1.5});note('기운 회복')}}G.items=G.items.filter(i=>!i.gone&&i.t<40)}
function bound(u){u.x=clamp(u.x,-R.x,R.x);u.z=clamp(u.z,R.n,R.s+(u===hero?0:22))}

// ---------- 병사 두뇌 ----------
let tokens=0,guns=0;
function tickUnit(u,dt){const T=u.T;u.t+=dt;u.flash=damp(u.flash,0,17,dt);u.cd-=dt;const k=Math.exp(-(u.h>0?.7:7)*dt);u.kx*=k;u.kz*=k;u.x+=u.kx*dt;u.z+=u.kz*dt;const fl=H(u.x,u.z);
  if(u.h>0||u.vy>0){u.vy-=19*dt;u.h+=u.vy*dt;u.tilt+=u.spin*dt;if(u.h<=0){u.h=0;if(u.vy<-7&&!u.bn){u.vy*=-.28;u.h=.02;u.bn=1;u.spin*=.4}else u.vy=0;fx.dust(u.x,fl,u.z,2,.9,1.2);if(D2(u,hero)<120)say('thud',at(u,{gain:.3,gap:.07}))}}else if(u.tilt)u.tilt=damp(u.tilt,Math.round(u.tilt/6.283)*6.283,14,dt);
  u.y=fl;bound(u);
  if(u.st==='air'){if(u.h<=0&&u.vy<=0){if(u.dead){if(u.t>1.1){u.st='dead';u.t=0;u.bn=0}}else if(u.t>1.3){u.st='up';u.t=0;u.bn=0;u.tilt=0;u.an.play('up',.12,1.5,0,true)}}return}
  if(u.st==='dead')return;if(u.st==='up'){if(u.t>.95){u.st='go';u.t=0}return}
  if(u.st==='hit'){if(u.t>(T.big?.3:.42)){u.st='go';u.cd=Math.max(u.cd,rnd(.9,.3))}return}
  if(T.big&&!u.team)return officer(u,dt);
  // 노릴 상대 정하기
  if((u.think-=dt)<0){u.think=rnd(.7,.35);const dh=u.team?1e9:D2(u,hero),o=closest(u,u.team?G.foes:G.ally,u.team?16:9);u.tg=u.team?o:(dh<(u.tok?60:o?70:900)||!o?hero:o);if(u.flee)u.tg=null}
  let tx,tz,want=0,run=false,face=null;const t=u.tg;
  if(u.flee){tx=u.x*1.05;tz=90;want=1;run=true;if(u.z>74){u.st='dead';u.t=9;u.dead=1;u.gone=1}}
  else if(!t||t.st==='dead'||t.dead){if(u.team){tx=hero.x+(u.off<4.5?-1:1)*(5+u.off%4.5*2.4);tz=hero.z+(u.off*7%6)-1;want=Math.hypot(tx-u.x,tz-u.z)>2.5?1:0;run=want&&Math.hypot(tx-u.x,tz-u.z)>6}else{u.think=0}}
  else{const dx=t.x-u.x,dz=t.z-u.z,d=Math.hypot(dx,dz)||.01;face=Math.atan2(dx,dz);const hr=t===hero;
    if(u.st==='wind'){if(u.k!=='gun')u.ry=turn(u.ry,face,3*dt);u.flash=hr?-.55*Math.min(1,u.t/.4):u.flash;if(u.t>u.wt){u.st='swing';u.t=0;u.fired=0;u.an.play(T.atk,.06,T.sp||1,0,true);if(rnd()<.3)say('yell',at(u,{gain:.25,gap:.3}))}return}
    if(u.st==='swing'){const f=u.an.t*30;if(!u.fired&&(u.k==='gun'||f>=T.hit[0])){u.fired=1;if(u.k==='gun'){const a=V(u.x+Math.sin(u.ry)*1.2,u.y+1.45,u.z+Math.cos(u.ry)*1.2),miss=hr&&(Math.hypot(hero.vx,hero.vz)>4&&rnd()<.6)||rnd()<.3;const b=V(t.x+(miss?rnd(2,-2):0),t.y+1.2,t.z+(miss?rnd(2,-2):0));fx.shot(a,b);say('shot',at(u,{gain:.55,gap:.05}));if(!miss)hr?heroHit(SET.gun,u.x,u.z):hurt(t,20,Math.sin(u.ry),Math.cos(u.ry),2,0,u)}
        else if(d<T.r+.5&&Math.abs(ang(face-u.ry))<.7){if(hr){heroHit(SET.grunt*rnd(1.2,.8),u.x,u.z)}else{fx.spark(t.x,t.y+1.2,t.z,3,0,0,1,5);if(t.T.big)hurt(t,3,0,0,0,0,u);else hurt(t,u.team?9:11,Math.sin(u.ry),Math.cos(u.ry),2.5,0,u);say('hit',at(t,{gain:.22,gap:.09}))}}}
      if(u.an.done||f>(u.k==='gun'?18:27)){u.st='go';u.t=0;u.cd=u.k==='gun'?rnd(5.5,3):rnd(hr?3.6:2.2,hr?1.4:.7);free(u);if(u.k==='gun')u.an.play('greload',.15,1)}return}
    if(u.k==='gun'){if(d>18||d<6){want=d>18?1:-1;run=d>18}else if(u.cd<0&&(hr?guns<2:true)){u.st='wind';u.t=0;u.wt=1.15;u.tok=hr;if(hr)guns++;u.ry=face;u.an.play('gaim',.15,1);return}}
    else{let go=T.r-.45;if(hr&&!u.tok){if(u.cd<0&&d<9&&tokens<(G.phase?5:8)&&G.on){u.tok=true;tokens++}else go=u.ring}
      if(d>go+.35){want=1;run=d-go>2.2}else if(d<go-1.1)want=-1;else if(hr&&!u.tok||u.cd>0){if((u.off+G.t*.23)%1<.35)want=2}else{u.st='wind';u.t=0;u.wt=hr?rnd(.6,.42):.2;return}}
    tx=t.x;tz=t.z}
  let vx=0,vz=0;if(want){const a=want===2?face+Math.PI/2*u.side:Math.atan2(tx-u.x,tz-u.z)+(want<0?Math.PI:0),s=run?T.v:want===2?1:1.7;vx=Math.sin(a)*s;vz=Math.cos(a)*s;if(want>0&&want!==2)face=face??a;if(want===1&&run)face=a}
  if(u.team&&G.on){const cx=cam.position.x,cz=cam.position.z,ax=hero.x-cx,az=hero.z-cz,L=ax*ax+az*az||1,q=clamp(((u.x-cx)*ax+(u.z-cz)*az)/L,-.3,1.15),dx=u.x-cx-ax*q,dz=u.z-cz-az*q,d=Math.hypot(dx,dz)||.1;if(d<3.1){vx+=dx/d*(3.1-d)*3.4;vz+=dz/d*(3.1-d)*3.4}}
  near(u,o=>{const dx=u.x-o.x,dz=u.z-o.z,d=Math.hypot(dx,dz)||.02,m=.95;if(d<m){vx+=dx/d*(m-d)*7;vz+=dz/d*(m-d)*7}});
  u.vx=damp(u.vx,vx,7,dt);u.vz=damp(u.vz,vz,7,dt);u.x+=u.vx*dt;u.z+=u.vz*dt;if(face!=null)u.ry=turn(u.ry,face,(run?7:4.5)*dt);
  const s=Math.hypot(u.vx,u.vz);if(u.an.n==='greload'&&!u.an.done&&s<.8)return;if(s>2.6)u.an.play(T.run,.18,s/4.2*(.93+u.off*.016),u.off*.3);else if(s>.45)u.an.play(T.walk,.2,s/1.35,u.off*.3);else u.an.play(T.idle,.22,.9+u.side*.1)}
function officer(u,dt){const T=u.T,h=hero,dx=h.x-u.x,dz=h.z-u.z,d=Math.hypot(dx,dz)||.01,face=Math.atan2(dx,dz);u.stun-=dt;
  if(u.st==='stun'){if(u.stun<=0){u.st='up';u.t=.2;u.gd=100;u.an.play('up',.15,1.6,0,true)}else if(Math.random()<dt*8)fx.spark(u.x,u.y+1.2,u.z,2,0,0,0,3);return}
  if(u.st==='wind'){if(u.t<u.wt*.7)u.ry=turn(u.ry,face,5*dt);u.flash=(u.oa.red?-1:1)*(.35+.65*Math.sin(Math.min(1,u.t/u.wt)*Math.PI*.5))*(.8+.2*Math.sin(u.t*40));if(u.t>u.wt){u.st='swing';u.t=0;u.fired=0;u.an.play(u.oa.c,.05,1.05,u.oa.f/30,true);say('brute',at(u,{gain:.6}));u.set=new Set()}return}
  if(u.st==='swing'){const o=u.oa,f=u.an.t*30;if(f<o.h&&d>2.2){u.x+=Math.sin(u.ry)*5.5*dt;u.z+=Math.cos(u.ry)*5.5*dt}if(f>=o.h&&!u.fired){u.fired=1;say(o.slam?'thud':'swing',at(u,{gain:1}));fx.arc(u.x,u.y+1.2*u.s,u.z,u.ry,o.r*u.s,o.slam?.95:.5,0,'#ff6a3a',.3);if(o.slam){fx.slam(u.x,u.z,1);G.shake=Math.max(G.shake,.6)}
        if(d<o.r*u.s&&(o.arc>6||Math.abs(ang(face-u.ry))<o.arc/2+.2)){const q=heroHit((u.k==='boss'?SET.boss:SET.cap)*o.d,u.x,u.z,{red:o.red,by:u});if(q==='parry')return}sweep({r:o.r*u.s,arc:o.arc,d:30,push:7,up:4},u.set,u.x,u.z,u.ry,u,G.ally)}
      if(f>=o.e||u.an.done){if(u.st==='swing'){if(u.chain>0){u.chain--;wind(u)}else{u.st='go';u.t=0;u.cd=u.k==='boss'?rnd(2.1,1):rnd(3.2,1.6)}}}return}
  let vx=0,vz=0;const go=T.r*.85;if(d>go&&G.on){const s=d>6?T.v:2.2;vx=Math.sin(face)*s;vz=Math.cos(face)*s}else if(u.cd<0&&G.on&&h.st!=='dead'&&!G.foes.some(o=>o!==u&&o.T.big&&(o.st==='wind'||o.st==='swing'))){u.chain=u.k==='boss'?Math.floor(rnd(3)):Math.floor(rnd(2));wind(u);return}else{vx=Math.sin(face+1.57*u.side)*1.1;vz=Math.cos(face+1.57*u.side)*1.1}
  if(G.on&&d>7&&d<15&&u.cd<-1.5&&rnd()<dt*.8){u.chain=0;u.oa=OA[2];u.st='wind';u.t=0;u.wt=.35;return}
  u.vx=damp(u.vx,vx,6,dt);u.vz=damp(u.vz,vz,6,dt);u.x+=u.vx*dt;u.z+=u.vz*dt;u.ry=turn(u.ry,face,5*dt);const s=Math.hypot(u.vx,u.vz);u.an.play(s>2.7?T.run:s>.4?T.walk:T.idle,.2,s>2.7?s/4.4:s>.4?s/1.4:1)}
function wind(u){const q=rnd();u.oa=q<.33?OA[0]:q<.62?OA[1]:q<.82?OA[2]:OA[3];u.st='wind';u.t=0;u.wt=u.oa.w*(u.k==='boss'?.9:1.05);u.an.play(u.oa.c,.2,.0001,u.oa.f/30,true)}

// ---------- 판의 흐름 ----------
const note=t=>{const e=$('#note');e.textContent=t;e.className='';void e.offsetWidth;e.className='go'},title=(a,b)=>{const e=$('#title');e.innerHTML=`<b>${a}</b><i>${b}</i>`;e.className='';void e.offsetWidth;e.className='go'};
const talk=(who,name,t)=>{const e=$('#talk');e.querySelector('img').src=`a/p_${who}.webp?v=${VER}`;e.querySelector('b').textContent=name;e.querySelector('span').textContent=t;e.className='';void e.offsetWidth;e.className='go'};
function phase(n){G.phase=n;if(n===0){title('성문을 지켜라','왜군 선봉대를 물리치세요');setTimeout(()=>G.on&&G.phase===0&&talk('hero','조선 장수','물러서지 마라! 성문은 우리가 지킨다!'),2700)}
  if(n===1){G.caps=[['창대장',-9],['칼대장',9]].map(([m,x])=>{const u=foe('captain',hero.x*.5+x,Math.min(R.s,hero.z+24));u.name=m;return u});title('적의 대장들','빛나는 공격은 막아서 튕겨내세요');say('roar',{gain:.8})}
  if(n===2){const u=G.boss=foe('boss',0,Math.min(R.s,hero.z+26));u.name='왜장';title('왜장 등장','붉은 공격은 굴러서 피하세요');setTimeout(()=>G.on&&G.phase===2&&!G.end&&talk('boss','왜장','저 장수의 목은 내가 직접 베겠다!'),2700);say('laugh',{gain:1});say('roar',{gain:.8,at:1.5})}}
function spawn(dt){if((G.sp=(G.sp||0)-dt)>0||G.end)return;G.sp=.35;const alive=G.foes.reduce((n,u)=>n+(!u.dead&&u.st!=='dead'),0),n=SET.foes[LV()]||170;if(alive<n){for(let i=0;i<5;i++){const e=rnd()<.75,x=e?rnd(34,-34):(rnd()<.5?-1:1)*rnd(42,36),z=e?rnd(74,60):rnd(50,25);const f=1-Math.min(1,Math.hypot(x-hero.x,z-hero.z)/22);if(f<=0)foe(pick(),x,z)}}
  const al=G.ally.filter(u=>!u.dead).length;if(al<(SET.ally[LV()]||36))G.ally.push(unit('ally',rnd(5,-5),R.n+.5,1))}
const rest=()=>{hero.hp=Math.min(SET.hp,hero.hp+SET.hp*.35);fx.heal(hero.x,hero.y+.3,hero.z)};
function flow(dt){if(!G.on)return;if(!G.end)G.time+=dt;G.comboT-=dt;if(G.comboT<0)G.combo=0;
  if(G.phase===0&&G.ko>=SET.goal[0]){rest();phase(1)}else if(G.phase===1&&G.caps.every(u=>u.hp<=0)){rest();phase(2)}
  if(G.end){G.end+=dt;if(G.end>4.2&&!G.fin){G.fin=1;finish(true)}}
  const near=G.foes.some(u=>!u.dead&&D2(u,hero)<64);snd.mix(.55,near?.9:.35,G.phase===2||hero.hp<SET.hp*.3?.9:0)}
function finish(win){if(!G.on)return;G.on=false;const m=Math.floor(G.time/60),s=Math.floor(G.time%60);$('#endT').textContent=win?'승리':'쓰러졌습니다';$('#endS').innerHTML=`<p><span>격파</span><b>${G.ko}명</b></p><p><span>최고 연속</span><b>${G.best}</b></p><p><span>걸린 시간</span><b>${m}분 ${s}초</b></p>`;document.body.dataset.s='end';snd.mix(.6,0,0)}
export function start(){getAc();snd.start();reset();G.fin=0;G.on=true;document.body.dataset.s='play';phase(0);say('draw',{gain:.8})}
G.start=start;G.press=press;G.inp=inp;G.look=look;G.phase_=phase;

// ---------- 그리기 ----------
const M=new THREE.Matrix4(),M2=new THREE.Matrix4(),qt=new THREE.Quaternion(),eu=new THREE.Euler(0,0,0,'YXZ'),va=V(),vb=V(),sc3=V(),fw=V();
function place(u){eu.set(u.tilt||0,u.ry,0);qt.setFromEuler(eu);sc3.setScalar(u.s||u.scale);let y=u.y+(u.h||0);if(u.tilt)y+=.75*Math.abs(Math.sin(u.tilt/2));return M.compose(va.set(u.x,y,u.z),qt,sc3)}
function sync(dt){cam.getWorldDirection(fw);const cp=cam.position;for(const k in TR)for(const t of TR[k])t.begin();const L0=hi?17:12,far=hi?95:75;
  for(const l of[G.foes,G.ally])for(const u of l){if(dt)u.an.tick(dt);const dx=u.x-cp.x,dz=u.z-cp.z,d=Math.hypot(dx,dz);if(d>far&&!u.T.big||dx*fw.x+dz*fw.z<-7||G.on&&d<(G.ult?.k===0?5.5:2.6)&&!u.T.big)continue;const y=u.y;if(u.st==='dead')u.y-=Math.max(0,u.t-3.2)*.35;place(u);u.y=y;TR[u.k][d<L0||u.T.big?0:d<30?1:2].put(M,u.an.row,u.an.old,u.an.mx,u.flash*(u.flash<0?1:.9),u.c)}
  const h=hero,pr=h.an.row,pn=h.an.n;if(dt)h.an.tick(dt);place(h);TR.hero[0].put(M,h.an.row,h.an.old,h.an.mx,h.flash,[1,1,1]);
  // 칼 궤적: 앞 순간과 지금 사이를 잘게 나눠 매끈한 호를 만든다
  if(dt){const cut=h.st==='atk'?h.an.t*30>=h.atk.h[0]-2&&h.an.t*30<=h.atk.h[1]+3:G.ult&&G.ult.k>0;if(cut){const row=h.an.row,ok=pn===h.an.n&&row>pr,L=G.ult?2.0:1.45;for(let i=0;i<2;i++){h.an.row=i||!ok?row:pr;boneMat(M2,20,h.an);S4[i*2].set(-.815,1.41,.35).applyMatrix4(M2);S4[i*2+1].set(-.815,1.46,L).applyMatrix4(M2)}h.an.row=row;trail.sweep(S4[0],S4[1],S4[2],S4[3],M,ok?8:1,[va,vb])}trail.tick(dt,h.atk?.big||G.ult?.26:.19)}
  boneMat(M2,3,h.an);M2.premultiply(M);const ax=va.set(0,1.2,-.02).applyMatrix4(M2).clone();if(dt||cape.fresh)cape.tick(Math.max(dt,.001),(s,o)=>o.set(s*.40,1.475-Math.abs(s)*.03,-.165+Math.abs(s)*.05).applyMatrix4(M2),ax,h.y,G.t);
  const b=G.foes.find(u=>u.T.big&&u.st==='swing');if(dt){if(b&&b.oa.h-4<b.an.t*30&&b.an.t*30<b.oa.h+4){place(b);boneMat(M2,20,b.an);M2.premultiply(M);const g=b.k==='boss';oTrail.add(va.set(-.815,1.41,g?1.0:.35).applyMatrix4(M2),vb.set(-.815,1.5,g?2.0:1.0).applyMatrix4(M2))}oTrail.tick(dt,.2)}
  for(const k in TR)for(const t of TR[k])t.end()}
const S4=[V(),V(),V(),V()];const cp=V(),ct=V(),cs=V();let first=true;
function camera(dt,real){const h=hero;look.idle+=real;let yaw=look.yaw,pit=look.pitch,dist=look.dist,hy=1.55,off=.55,fov=57;
  if(document.body.dataset.s==='home'||document.body.dataset.s==='load'){const a=G.t*.05+2.75;ct.set(1.5,H(0,-6)+2.2,-7);cp.set(Math.sin(a)*13+1,H(0,-18)+4.3,-10+Math.cos(a)*15);fov=50;if(first){cs.copy(ct);cam.position.copy(cp);first=false}cam.position.copy(cp);cam.lookAt(ct)}
  else{if(G.ult&&G.ult.k===0){const k=Math.min(1,G.ult.t/1);yaw=h.ry+Math.PI-1.0+k*.45;pit=-.06;dist=1.95-k*.3;hy=1.62;off=.12;fov=42;ct.set(h.x,h.y+hy,h.z)}
    else{if(G.ult){dist=8.2;pit=.30;fov=64}else{const mv=Math.hypot(inp.x,inp.y),big=G.foes.find(u=>u.T.big&&!u.dead&&D2(u,h)<240);if(big&&look.idle>.9){look.yaw=turn(look.yaw,Math.atan2(big.x-h.x,big.z-h.z),Math.min(2.2,Math.abs(ang(Math.atan2(big.x-h.x,big.z-h.z)-look.yaw))*1.6)*real);dist=6.2}else if(mv>.3&&look.idle>.8&&h.st==='move'){const q=ang(h.ry-look.yaw);if(Math.abs(q)<2.3)look.yaw+=q*real*1.05}yaw=look.yaw;const v=Math.hypot(h.vx,h.vz);fov+=clamp(v-5,0,8)*1.5}
      va.set(h.x+Math.cos(yaw)*-off,h.y+hy,h.z+Math.sin(yaw)*off);ct.x=damp(ct.x,va.x,11,real);ct.y=damp(ct.y,va.y,8,real);ct.z=damp(ct.z,va.z,11,real);if(first){ct.copy(va)}}
    look.d=damp(look.d??dist,dist,G.ult&&G.ult.k===0?30:5,real);look.p=damp(look.p??pit,pit,G.ult?14:16,real);const d=look.d;cp.set(ct.x-Math.sin(yaw)*Math.cos(look.p)*d,ct.y+Math.sin(look.p)*d,ct.z-Math.cos(yaw)*Math.cos(look.p)*d);cp.z=Math.max(cp.z,-37.2);cp.y=Math.max(cp.y,H(cp.x,cp.z)+.45);cam.position.copy(cp);
    const s=G.shake*G.shake*.16,t=G.t*46;cam.position.x+=Math.sin(t)*s;cam.position.y+=Math.sin(t*1.3+2)*s;cam.lookAt(va.set(ct.x+Math.sin(yaw)*3,ct.y+.12-Math.sin(look.p)*1.2,ct.z+Math.cos(yaw)*3));const side=h.vx*Math.cos(yaw)-h.vz*Math.sin(yaw);look.roll=damp(look.roll||0,-side*.0042,5,real);cam.rotateZ(look.roll+Math.sin(t*.9)*s*.12);first=false}
  G.fov=damp(G.fov||fov,fov,7,real);cam.fov=cam.aspect<1?Math.min(85,G.fov*1.3):G.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const px=48/(sun.shadow.mapSize.x),fx_=Math.sin(yaw)*13,fz=Math.cos(yaw)*13;let sx=ct.x+(document.body.dataset.s==='home'?0:fx_),sz=ct.z+(document.body.dataset.s==='home'?8:fz);sx=Math.round(sx/px/4)*px*4;sz=Math.round(sz/px/4)*px*4;sun.target.position.set(sx,H(ct.x,ct.z),sz);sun.position.copy(sun.target.position).addScaledVector(SUN,62);sun.target.updateMatrixWorld()}
function draw(){const u=post.u;u.rad.value=G.rad*.62;u.gray.value=G.gray;u.flash.value=G.flash;u.hurt.value=clamp(G.hurt*.5+(G.on&&hero.hp<SET.hp*.25?.22+.1*Math.sin(G.t*5):0),0,.9);u.dark.value=G.dark;r.info.reset();post.render(scene,cam,SUN,G.t)}

// ---------- 화면 글과 바 ----------
const tags=[];let hudT=0;function hud(dt){const h=hero;G.ghost=Math.max(h.hp,damp(G.ghost??h.hp,h.hp,2.2,dt));const w=(s,v)=>$(s).style.transform=`scaleX(${clamp(v,0,1)})`;w('#hp i',h.hp/SET.hp);w('#hp u',G.ghost/SET.hp);w('#ki i',h.ki/SET.ki);$('#ki').classList.toggle('full',h.ki>=SET.ki);$('#bU').classList.toggle('full',h.ki>=SET.ki);$('#bU').style.setProperty('--k',h.ki/SET.ki);$('#hp').classList.toggle('low',h.hp<SET.hp*.3);
  const p=$('#pips').children;for(let i=0;i<p.length;i++)p[i].classList.toggle('on',i<h.pips);
  let v=0,n='';if(G.phase===0){n='왜군 선봉대';v=1-G.ko/SET.goal[0]}else if(G.phase===1){n='왜군 대장들';v=G.caps.reduce((a,u)=>a+Math.max(0,u.hp/u.max),0)/2}else if(G.phase===2){n='왜장';v=G.boss.hp/G.boss.max}G.bv=damp(G.bv??1,v,9,dt);G.bg=Math.max(G.bv,damp(G.bg??1,G.bv,1.6,dt));w('#boss i',G.bv);w('#boss u',G.bg);if($('#boss b').textContent!==n){$('#boss b').textContent=n;G.bv=G.bg=1}
  w('#gd i',G.phase===2?G.boss.gd/100:0);$('#gd').style.visibility=G.phase===2?'visible':'hidden';
  if($('#ko b').textContent!==''+G.ko){$('#ko b').textContent=G.ko;const e=$('#ko');e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit')}
  const c=$('#combo');c.style.opacity=G.combo>4?1:0;if(G.combo>4)c.firstElementChild.textContent=G.combo;
  // 머리 위 에너지 바: 대장들과 가까운 아군, 막 때린 적
  let k=0;const show=(u,cl)=>{va.set(u.x,u.y+u.h+2.15*u.s,u.z).project(cam);if(va.z>1||Math.abs(va.x)>1.1||Math.abs(va.y)>1.1)return;let e=tags[k];if(!e){e=document.createElement('div');e.innerHTML='<b></b><s><i></i></s>';$('#tags').append(e);tags.push(e)}k++;const nm=u.name||'';if(e._n!==nm){e._n=nm;e.firstChild.textContent=nm}e.className=cl;e.style.display='block';e.style.transform=`translate(${(va.x*.5+.5)*innerWidth}px,${(-va.y*.5+.5)*innerHeight}px) translate(-50%,-100%)`;e.lastChild.firstChild.style.transform=`scaleX(${clamp(u.hp/u.max,0,1)})`};
  if(G.on){for(const u of G.foes)if(!u.dead&&u.st!=='dead'){if(u.T.big)show(u,'big');else if(u.hp<u.max&&k<14&&D2(u,h)<150)show(u,'foe')}let m=0;for(const u of G.ally)if(!u.dead&&m<5&&D2(u,h)<130&&D2(u,h)>6){m++;show(u,'ally')}}for(;k<tags.length;k++)tags[k].style.display='none';
  if((hudT-=dt)<0){hudT=.15;const e=$('#map'),g=e.getContext('2d'),W=e.width,s=W/104,X=x=>W/2+(x)*-s,Y=z=>W/2+(z-14)*-s;g.clearRect(0,0,W,W);g.save();g.beginPath();g.arc(W/2,W/2,W/2-2,0,7);g.fillStyle='#15120fc4';g.fill();g.clip();g.fillStyle='#5a4a35';g.beginPath();g.ellipse(W/2,W/2,W*.40,W*.47,0,0,7);g.fill();g.fillStyle='#c9b48a';g.fillRect(0,Y(-36),W,5);g.fillStyle='#ffe9b0';g.fillRect(X(3),Y(-36)-2,6*s,9);g.fillStyle='#d8402e';for(const u of G.foes)if(!u.dead)g.fillRect(X(u.x)-1.5,Y(u.z)-1.5,3,3);g.fillStyle='#58a8f0';for(const u of G.ally)if(!u.dead)g.fillRect(X(u.x)-1.5,Y(u.z)-1.5,3,3);for(const u of G.foes)if(u.T.big&&!u.dead){g.fillStyle='#ffcf4a';g.beginPath();g.arc(X(u.x),Y(u.z),6,0,7);g.fill()}g.fillStyle='#7dff9a';for(const i of G.items){g.beginPath();g.arc(X(i.x),Y(i.z),4,0,7);g.fill()}
    g.translate(X(h.x),Y(h.z));g.rotate(-look.yaw+0);g.fillStyle='#fff';g.beginPath();g.moveTo(0,-9);g.lineTo(6,7);g.lineTo(0,3);g.lineTo(-6,7);g.fill();g.restore();g.strokeStyle='#b08a46';g.lineWidth=3;g.beginPath();g.arc(W/2,W/2,W/2-2,0,7);g.stroke()}}

// ---------- 돌리기 ----------
let last=0,avg=16,slowN=0;function step(real){const d=document.body.dataset.s;G.t+=real;G.slowT=Math.max(0,(G.slowT||0)-real);let k=G.slowT>0?.28:1;if(G.stop>0){G.stop-=real;k=.02}const uk=G.ult?(G.ult.k===0?.04:.55):1,dh=real*(G.ult?(G.stop>0?.02:1):k),dw=real*k*uk;
  regrid();tokens=guns=0;for(const u of G.foes)if(u.tok)u.k==='gun'?guns++:tokens++;tickHero(dh);for(const u of G.foes)tickUnit(u,dw);for(const u of G.ally)tickUnit(u,dw);
  for(const l of[G.foes,G.ally])for(let i=l.length-1;i>=0;i--)if(l[i].st==='dead'&&l[i].t>5.5)l.splice(i,1);spawn(dw);flow(dw);
  for(const i of G.items)if(Math.random()<real*3)fx.heal(i.x,H(i.x,i.z)+.2,i.z);
  G.shake=Math.max(0,G.shake-real*2.4);G.rad=damp(G.rad,hero.st==='atk'&&hero.atk?.dash?.1:0,6,real);G.flash=Math.max(0,G.flash-real*3.4);G.hurt=damp(G.hurt,0,2.4,real);if(!G.ult)G.gray=damp(G.gray,hero.st==='dead'?.85:0,4,real);
  sync2(dw,dh);camera(0,real);fx.tick(dw*.4+real*.6*(G.stop>0?.2:1)*(G.ult?.5:1),cam.position,hero);field.update(G.t,hero,cam.position);hud(real);return d}
function sync2(dw,dh){const h=hero.an,t=h.tick;h.tick=()=>t.call(h,dh);sync(dw||1e-5);delete h.tick}
function loop(n){requestAnimationFrame(loop);const real=Math.max(0,Math.min(.05,(n-last)/1000));last=n;if(G.pause||document.hidden)return;step(real);draw();auto(n)}
// 느리면 그리는 크기를 스스로 줄인다
let at0=0,acN=0;function auto(n){acN++;if(!at0)at0=n;if(n-at0<2500)return;const ms=(n-at0)/acN;at0=n;acN=0;G.ms=ms;if(window.NOAUTO)return;if(ms>27&&++slowN>=2){slowN=0;G.q=Math.max(.6,(G.q||1)*.86);apply()}else if(ms<=27)slowN=0}
function apply(){const p=Math.min(devicePixelRatio||1,Q.capPR())*(G.q||1);r.setPixelRatio(p);r.setSize(innerWidth,innerHeight,false);post.size(Math.round(innerWidth*p),Math.round(innerHeight*p))}
G.step=(n,dt=1/30)=>{for(let i=0;i<n;i++)step(dt);draw()};G.sim=(n,dt=1/30)=>{for(let i=0;i<n;i++)step(dt)};G.draw=()=>draw();G.dbg=()=>({post,sun,field,TR,scene});G.info=()=>({...r.info.render,ms:G.ms,q:G.q});G.r=()=>r;G.cam=()=>cam;

// ---------- 조작 ----------
const KEY={KeyJ:'atk',KeyK:'str',KeyL:'guard',Space:'roll',KeyI:'ult'},down={};
addEventListener('keydown',e=>{if(e.repeat)return;down[e.code]=1;if(KEY[e.code]){e.preventDefault();if(KEY[e.code]==='guard')inp.guard=true;press(KEY[e.code])}wasd()});addEventListener('keyup',e=>{delete down[e.code];if(KEY[e.code]==='guard')inp.guard=false;wasd()});addEventListener('blur',()=>{for(const k in down)delete down[k];inp.guard=false;wasd()});
function wasd(){const x=(down.KeyD||down.ArrowRight?1:0)-(down.KeyA||down.ArrowLeft?1:0),y=(down.KeyW||down.ArrowUp?1:0)-(down.KeyS||down.ArrowDown?1:0),l=Math.hypot(x,y)||1;inp.x=x/l;inp.y=y/l}
export function controls(){const c=$('#c');let stick=null,view=null;const nub=$('#nub'),base=$('#stick');
  const dn=e=>{if(document.body.dataset.s!=='play')return;if(e.pointerType==='mouse'){press(e.button===2?'str':'atk');return}if(e.clientX<innerWidth*.45&&!stick){stick={id:e.pointerId,x:e.clientX,y:e.clientY};base.style.left=e.clientX+'px';base.style.top=e.clientY+'px';base.classList.add('on')}else if(!view)view={id:e.pointerId,x:e.clientX,y:e.clientY};try{c.setPointerCapture(e.pointerId)}catch{}};
  const mv=e=>{if(stick?.id===e.pointerId){let x=e.clientX-stick.x,y=e.clientY-stick.y;const l=Math.hypot(x,y),m=52;if(l>m){x*=m/l;y*=m/l}nub.style.transform=`translate(${x}px,${y}px)`;inp.x=Math.abs(l)<8?0:x/m;inp.y=Math.abs(l)<8?0:-y/m}else if(view?.id===e.pointerId){turnView(e.clientX-view.x,e.clientY-view.y,.0062);view.x=e.clientX;view.y=e.clientY}else if(e.pointerType==='mouse'&&(document.pointerLockElement===c))turnView(e.movementX,e.movementY,.0026)};
  const up=e=>{if(stick?.id===e.pointerId){stick=null;inp.x=inp.y=0;nub.style.transform='';base.classList.remove('on');base.style.left=base.style.top=''}if(view?.id===e.pointerId)view=null};
  c.addEventListener('pointerdown',dn);c.addEventListener('pointermove',mv);c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('contextmenu',e=>e.preventDefault());c.addEventListener('click',()=>{if(matchMedia('(pointer:fine)').matches&&document.body.dataset.s==='play'&&!window.NOLOCK)c.requestPointerLock?.()});
  for(const[id,k]of[['#bA','atk'],['#bS','str'],['#bG','guard'],['#bR','roll'],['#bU','ult']]){const b=$(id);let v=null;b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('on');v={x:e.clientX,y:e.clientY};try{b.setPointerCapture(e.pointerId)}catch{}if(k==='guard')inp.guard=true;press(k)});b.addEventListener('pointermove',e=>{if(v&&(k==='atk'||k==='str')){const d=Math.hypot(e.clientX-v.x,e.clientY-v.y);if(d>2){turnView(e.clientX-v.x,0,.004);v={x:e.clientX,y:e.clientY}}}});const u=()=>{v=null;b.classList.remove('on');if(k==='guard')inp.guard=false};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u)}}
function turnView(x,y,k){look.yaw-=x*k;look.pitch=clamp(look.pitch+y*k*.7,-.12,.85);look.idle=0}

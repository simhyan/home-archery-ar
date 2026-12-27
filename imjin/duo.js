// 둘이 함께 하기: 방장 쪽이 적과 아군을 모두 움직이고, 친구에게는 그 자리만 보낸다.
// 친구가 때린 것은 방장에게 돌아가 셈하고, 친구가 맞은 것은 친구 쪽에서 셈한다(막기와 구르기가 늦지 않게).
import * as THREE from 'three';
import {createNet} from './net.js';
import {Troop,Anim,A,boneMat,skinned} from './army.js';
import {mateHero,HEROES} from './heroes.js';
import {bodyMat,skinMat} from './mats.js';
import {GR} from './shade.js';
const KS=['spear','sword','gun','bow','cav','acav','ally','captain','boss'],SW=['x','z','y','h','vx','vz','ry','ride','st','hp'],B=20,PHT=['','적의 대장들','왜장 등장'];
export async function makeDuo(X,F){const{scene,G,hero,fx,say,at,TR,SET}=X,M=new THREE.Matrix4(),M2=new THREE.Matrix4(),CN=Object.keys(A.clips),CI=Object.fromEntries(CN.map((n,i)=>[n,i])),V=(x,y,z)=>new THREE.Vector3(x,y,z),ang=X.ang;
  const mate={x:2,z:-20,y:0,h:0,vx:0,vz:0,ry:0,ride:false,st:'move',hp:SET.hp,max:SET.hp,s:1.06,scale:1.06,mode:'gun',an:new Anim('idle'),gi:0,name:'친구',ko:0,seen:0,T:{},team:1,flash:0,sh:0};
  const D={mate,on:false,mst:null,guest:false,sw:false,st:{up:0,down:0,snaps:0,late:0}};let own=0,was=false,hits=[],tS=0,tP=0,tM=0,ids=new Map(),lp=-1,rv=0;
  // 친구 모습: 내 장수와 허리 굽힘을 따로 하려고 병사처럼 따로 그린다
  TR.mate=[];let look1=-1,horse=null;
  // 친구가 고른 장수와 말을 그때 만든다(혼자 할 때는 아무것도 받지 않는다)
  D.dress=async i=>{i=i===1||i===2?i:0;if(look1!==i){look1=i;mate.scale=mate.s=1.06*HEROES[i].size[0];mate.wd=HEROES[i].size[1];const l=await mateHero(i,{Troop,A,skinned,bodyMat,skinMat});for(const t of TR.mate)scene.remove(t.m);for(const t of l)if(t!==l[1]){const m=t.m.material;m.envMap=scene.environment;m.envMapIntensity=(G.Z.env||.55)*(i&&t!==l[0]?2:2.3)}scene.add(...l.map(t=>t.m));TR.mate=l;mate.hr=i}if(!horse&&!window.NOHORSE){horse=X.mount.twin();horse.o.group.visible=false}};
  const guns=[0,1,2,3].map(i=>{const g=X.gp.get(i).clone();g.visible=false;g.matrixAutoUpdate=false;scene.add(g);return g});
  const BACK=X.BACK,say2=t=>D.onText?.(t);
  const size=m=>m instanceof ArrayBuffer?m.byteLength:ArrayBuffer.isView(m)?m.byteLength:JSON.stringify(m).length;
  const tx=m=>{D.st.up+=size(m);D.guest?net.send(m):net.all(m)};
  const net=D.net=createNet({pre:'homeimjin-duo-v1-',onOpen:c=>D.onOpen?.(c),onLeave:id=>{if(id!==D.pid)return;D.on=false;if(horse)horse.o.group.visible=false;if(rv>0){rv=0;G.on&&F.finish(false)}say2(D.moving?'친구가 새 전장으로 오는 중':'친구가 나갔습니다')},onFail:t=>{D.on=false;if(horse)horse.o.group.visible=false;if(rv>0){rv=0;G.on&&F.finish(false)}say2(t)},hello:()=>({g:'imjin',v:2,hr:G.hn}),quiet:()=>G.on?15000:60000,onWait:w=>{D.re=!w;say2(w?'다시 연결하는 중':G.on?'다시 연결했습니다':'다시 연결했습니다. 방장을 기다리세요')},
    onMsg:(id,m)=>{D.st.down+=size(m);if(m instanceof ArrayBuffer||ArrayBuffer.isView(m))return D.guest&&snap(ArrayBuffer.isView(m)?m.buffer.slice(m.byteOffset,m.byteOffset+m.byteLength):m);
      if(m.t==='join'){if(D.on&&D.pid!==id){net.to(id,{t:'full'});return}D.pid=id;D.on=true;D.moving=false;mate.st='move';mate.hp=SET.hp;mate.first=0;net.to(id,{t:'wel',st:D.stage,hr:G.hn});D.dress(m.hr|0).catch(console.error);D.onJoin?.();if(G.on)net.to(id,{t:'go'});return}
      if(!D.guest&&id!==D.pid)return;on[m.t]?.(m)}});
  D.open=async(c='')=>{D.guest=false;D.moving=!!c;await net.open(c)};D.join=async c=>{D.guest=true;if(await net.join(c))D.on=true};
  const num=(v,a,b)=>Number.isFinite(+v)?Math.min(b,Math.max(a,+v)):0;
  const on={full:()=>{D.on=false;net.close();say2('방이 꽉 찼습니다')},
    // 싸우다 끊겨 다시 이어진 것이면 하던 싸움을 처음부터 다시 열지 않는다
    go:()=>{const k=D.re&&G.on&&!G.end;D.re=false;if(D.guest&&!D.leaving&&!k)D.onGo?.()},
    // 방장의 전장과 장수를 듣는다. 전장이 다르면 그 전장으로 옮긴 뒤 저절로 다시 들어온다
    wel:m=>{if(!D.guest)return;const s=num(m.st,0,20)|0;if(s!==D.stage){D.leaving=1;D.onStage?.(s,net.code);return}D.dress(m.hr|0).catch(console.error)},
    mv:m=>{if(D.guest){D.leaving=1;D.onStage?.(num(m.st,0,20)|0,net.code)}},
    u:m=>{X.ult.ghost(num(m.i,0,4)|0,mate,num(m.y,-99,99))},
    wv:m=>{if(D.guest)F.waves.push({x:num(m.x,-99,99),z:num(m.z,-99,199),r:1.2,max:num(m.r,0,40),d:num(m.d,0,400),u:null,hit:0})},
    gh:m=>{if(!D.guest&&G.phase===0)G.goal?.hit?.(num(m.i,0,5)|0,num(m.d,0,900),!!m.h)},
    p:m=>{const a=m.a;if(!Array.isArray(a))return;const o=mate;o.nx=num(a[0],-99,99);o.nz=num(a[1],-99,99);o.h=num(a[2],0,9);o.nry=num(a[3],-99,99);const n=CN[a[4]|0]||'idle',f=num(a[5],0,60);const lp=A.clips[n][2];if(n!==o.an.n)o.an.play(n,.1,num(a[6],-4,4),f,true);else{o.an.sp=num(a[6],-4,4);if(!lp&&Math.abs(o.an.t-f)>.25)o.an.play(n,.06,o.an.sp,f,true)}if(o.st!=='dead'&&m.s==='dead')F.note('친구가 쓰러졌습니다');o.st=String(m.s||'move');o.mode=m.g?'gun':'sword';o.gi=num(m.g-1,0,3)|0;o.hp=num(m.hp,0,9999);o.fire=m.f;if(o.fire)o.aim=V(num(m.f[0],-99,99),num(m.f[1],-9,60),num(m.f[2],-99,199));o.seen=performance.now();if(Array.isArray(m.h)&&m.h.length===5)D.mh=m.h.map(v=>num(v,-99,199));o.ride=!!m.r;if(o.first!==1){o.first=1;o.x=o.nx;o.z=o.nz}},
    // 친구가 때림
    h:m=>{if(D.guest||!Array.isArray(m.l))return;for(const a of m.l.slice(0,400)){const u=ids.get(a[0]);if(!u||u.st==='dead')continue;const was=u.dead;F.hurt(u,num(a[1],0,400),num(a[2],-1,1),num(a[3],-1,1),num(a[4],0,30),num(a[5],0,20),mate,!!a[6]);if(u.dead&&!was){mate.ko++;F.count(u)}}},
    // 친구가 튕겨냄
    y:m=>{const u=ids.get(m.i);if(!u||D.guest||!u.T.big)return;u.gd-=u.k==='boss'?38:55;u.st='hit';u.t=-.35;u.an.play('hit',.03,.7,0,true);if(u.gd<=0)F.hurt(u,1,0,0,0,0,mate)},
    d:m=>{if(!D.guest||!G.on)return;const by=m.i?ids.get(m.i):null,q=F.heroHit(num(m.d,0,400),num(m.x,-99,99),num(m.z,-99,199),{red:m.r,shot:m.s,by});if(q==='parry'&&m.i)tx({t:'y',i:m.i})},
    a:m=>{if(!D.guest)return;const u=ids.get(m.i);if(u)X.war.arrow(u,hero,true)},
    m:m=>{if(!D.guest)return;if(G.boss&&m.gd!=null)G.boss.gd=num(m.gd,-99,100);Object.assign(G,{ko:m.ko,time:m.tm,left:m.lf,morale:m.mo});if(m.e&&!G.end)G.end=.01;D.want=m;if(Array.isArray(m.g))G.goal?.recv?.(m.g);meta()},
    e:m=>{if(D.guest&&G.on)F.finish(!!m.w,m.m)}};
  // 단계가 바뀌면 친구 화면에도 알린다. 대장이 아직 도착하지 않았으면 기다린다
  function meta(){const m=D.want;if(!m||m.ph===lp&&G.phase===lp)return;const c=(m.c||[]).map(i=>ids.get(i)).filter(Boolean),b=ids.get(m.b);if(m.ph===1&&c.length<2||m.ph===2&&!b)return;if(m.ph===1){G.caps=c;c.forEach((u,i)=>u.name=['창대장','칼대장'][i])}if(m.ph===2){G.boss=b;b.name='왜장'}if(m.ph>0&&G.phase!==m.ph)F.rest();lp=G.phase=m.ph;if(m.ph>0){F.title(PHT[m.ph],m.ph===1?(hero.ride||hero.mode==='gun'?'빛나는 공격은 피하세요':'빛나는 공격은 막아서 튕겨내세요'):'붉은 공격은 굴러서 피하세요');say('roar',{gain:.8})}else F.phase(0)}
  // 적과 아군의 자리(한 명에 20바이트)
  function pack(){const l=[...G.foes,...G.ally],b=new ArrayBuffer(8+l.length*B),v=new DataView(b);v.setUint32(0,++D.st.snaps);v.setUint16(4,l.length);let p=8;for(const u of l){v.setUint16(p,u.id);v.setUint8(p+2,KS.indexOf(u.k));v.setUint8(p+3,CI[u.an.n]);v.setInt16(p+4,u.x*200);v.setInt16(p+6,u.z*200);v.setInt8(p+8,Math.round(ang(u.ry)*40));v.setUint8(p+9,Math.min(255,u.h*30));v.setUint8(p+10,(u.dead?1:0)|(u.flag?2:0)|(u.team?4:0)|(u.st==='dead'?8:0)|(u.st==='stun'?16:0)|(u.rage?32:0)|(u.st==='def'?64:0));v.setUint8(p+11,u.lv||0);v.setUint8(p+12,Math.max(0,Math.min(255,Math.ceil(u.hp/u.max*255))));v.setInt8(p+13,Math.round(ang(u.tilt)*40));v.setInt8(p+14,Math.round(ang(u.rz||0)*40));v.setInt8(p+15,Math.max(-127,Math.min(127,u.an.sp*40)));v.setUint8(p+16,Math.min(255,u.an.t*30));v.setInt8(p+17,Math.max(-127,Math.min(127,u.flash*100)));v.setUint8(p+18,Math.min(255,u.st==='dead'?u.t*20:0));p+=B}return b}
  function snap(b){if(!G.on||b.byteLength<8)return;const v=new DataView(b),n=v.getUint16(4),now=performance.now();if(b.byteLength<8+n*B)return;D.gap=D.last?D.gap*.9+(now-D.last)*.1:80;if(D.last&&now-D.last>250)D.st.late++;D.last=now;D.st.snaps++;const see=new Set();let p=8;
    for(let i=0;i<n;i++,p+=B){const id=v.getUint16(p);see.add(id);let u=ids.get(id);const f=v.getUint8(p+10),k=KS[v.getUint8(p+2)],x=v.getInt16(p+4)/200,z=v.getInt16(p+6)/200;if(!k)continue;
      if(!u||u.k!==k){u=F.unit(k,x,z,f&4?1:0);u.id=id;F.dress(u,v.getUint8(p+11));u.ln=0;ids.set(id,u);u.ry=u.nry=v.getInt8(p+8)/40}
      u.sx=u.x;u.sz=u.z;u.nx=x;u.nz=z;if(Math.hypot(x-u.x,z-u.z)>5){u.sx=u.x=x;u.sz=u.z=z}u.k01=0;u.nry=v.getInt8(p+8)/40;u.nh=v.getUint8(p+9)/30;if(f&1&&!u.dead&&u.lk&&now-u.lt<1500){G.grow.kill(u.lk,u.T.big);if(++own%16===0)F.drop(x,z)}u.dead=!!(f&1);u.flag=!!(f&2);u.st=f&8?'dead':f&16?'stun':f&64?'def':u.nh>.02?'air':'go';u.rage=!!(f&32);u.hp=v.getUint8(p+12)/255*u.max;if(u.dead)u.hp=0;u.ntl=v.getInt8(p+13)/40;u.nrz=v.getInt8(p+14)/40;const sp=v.getInt8(p+15)/40,t=v.getUint8(p+16)/30,c=CN[v.getUint8(p+3)],lp=A.clips[c]?.[2];if(!A.clips[c])continue;if(c!==u.an.n)u.an.play(c,.12,sp,lp?u.off*.3:t,true);else{u.an.sp=sp;if(!lp&&Math.abs(u.an.t-t)>.3)u.an.play(c,.06,sp,t,true)}const q=v.getInt8(p+17)/100;if(Math.abs(q)>Math.abs(u.flash)||q<0)u.flash=q;u.t=v.getUint8(p+18)/20}
    G.foes.length=G.ally.length=0;for(const[id,u]of ids){if(!see.has(id)){ids.delete(id);continue}(u.team?G.ally:G.foes).push(u)}meta()}
  D.reset=()=>{lp=-1;own=0;D.want=null;hits=[];D.last=0;D.gap=80;mate.ko=0;mate.hp=SET.hp;mate.st='move';mate.first=0;rv=0;if(D.guest){ids.clear();G.foes.length=G.ally.length=0;hero.x=2.6}else{hero.x=-1.6}D.mh=null;was=false;mate.x=D.guest?-1.2:2.2;mate.z=-20};
  // 친구 화면: 받은 자리로 매끄럽게 옮긴다
  D.puppets=dt=>{const k=1000/Math.max(40,Math.min(220,(D.gap||80)*1.1));for(const l of[G.foes,G.ally])for(const u of l){u.k01=Math.min(1.25,(u.k01??1)+dt*k);if(u.nx===undefined)continue;const ox=u.x,oz=u.z;u.x=u.sx+(u.nx-u.sx)*u.k01;u.z=u.sz+(u.nz-u.sz)*u.k01;u.vx=(u.x-ox)/Math.max(.001,dt);u.vz=(u.z-oz)/Math.max(.001,dt);u.y=X.H(u.x,u.z);const e=1-Math.exp(-14*dt);u.ry+=ang(u.nry-u.ry)*e;u.h+=(u.nh-u.h)*(1-Math.exp(-20*dt));if(u.h<.01)u.h=0;u.tilt=(u.tilt||0)+ang(u.ntl-(u.tilt||0))*e;u.rz=(u.rz||0)+ang(u.nrz-(u.rz||0))*e;u.flash*=Math.exp(-14*dt);if(u.jv||u.j){u.jv+=(-(u.j||0)*95-u.jv*11)*dt;u.j=Math.max(-.2,Math.min(.5,(u.j||0)+u.jv*dt))}if(u.cav)u.ph=((u.ph??Math.random()*15)+dt*Math.hypot(u.vx,u.vz)*2.35)%16}};
  // 친구가 때린 것: 보이는 반응은 바로, 셈은 방장이
  D.hit=(u,d,dx,dz,push,up,by,shot)=>{if(u.st==='dead'||u.dead||by!==hero)return false;u.lk=G.grow.src(shot);u.lt=performance.now();hits.push([u.id,+(d*G.grow.mul[G.grow.src(shot)]*(G.awake>0&&!shot?1.6:1)).toFixed(1),+dx.toFixed(2),+dz.toFixed(2),+push.toFixed(1),+(up||0).toFixed(1),shot?1:0]);u.flash=u.T.big?.8:.38;u.jx=dx;u.jz=dz;u.jv=shot?4.2:6;G.combo++;G.comboT=2.6;G.best=Math.max(G.best,G.combo);hero.ki=Math.min(SET.ki,hero.ki+G.grow.ki*(G.ult||G.dragon||G.awake>0?0:shot?.34:.62));if(G.combo%14===0)hero.pips=Math.min(SET.pips,hero.pips+1);return true};
  // 방장: 적이 노릴 사람을 고른다. 친구를 노리면 그동안만 장수 자리에 친구를 넣는다
  const keep={};D.tick=(u,dt,run)=>{if((u.pt=(u.pt??Math.random())-dt)<0&&u.st==='go'){u.pt=.8+Math.random();const a=(u.x-hero.x)**2+(u.z-hero.z)**2+(hero.st==='dead'?1e6:0),b=(u.x-mate.x)**2+(u.z-mate.z)**2+(mate.st==='dead'||!D.on?1e6:0);const w=u.pm?b<a*1.35:b<a*.74;if(w!==!!u.pm){u.pm=w;u.tok=false}}
    if(!u.pm)return run(u,dt);for(const k of SW){keep[k]=hero[k];hero[k]=mate[k]}D.sw=true;try{run(u,dt)}finally{D.sw=false;for(const k of SW)hero[k]=keep[k]}};
  D.fwd=(d,x,z,o)=>{if(mate.st==='dead')return false;tx({t:'d',d:Math.round(d),x:+x.toFixed(1),z:+z.toFixed(1),r:o.red?1:0,s:o.shot?1:0,i:o.by?.id||0});return true};
  const ar=X.war.arrow;X.war.arrow=(u,t,hr)=>D.sw&&hr?tx({t:'a',i:u.id}):ar(u,t,hr);
  // 쓰러져도 친구가 버티면 여덟 숨 뒤 일어난다
  D.fell=()=>{if(!D.on||mate.st==='dead')return false;rv=8;F.note('친구가 버티면 다시 일어납니다');return true};
  D.wave=(x,z,r,d)=>tx({t:'wv',x:+x.toFixed(1),z:+z.toFixed(1),r,d:Math.round(d)});D.goalHit=(i,d,h)=>tx({t:'gh',i,d:+d.toFixed(1),h:h?1:0});D.move=st=>{if(D.on&&!D.guest)tx({t:'mv',st})};
  D.over=(w,m)=>{if(!D.guest&&D.on)tx({t:'e',w:w?1:0,m})};
  D.go=()=>{if(!D.guest)tx({t:'go'})};
  D.loop=real=>{if(!D.on)return;const now=performance.now();if(rv>0&&(rv-=real)<=0){hero.st='move';hero.hp=SET.hp*.5;hero.inv=2;hero.t=0;hero.an.play('idle',.3,1,0,true);fx.heal(hero.x,hero.y+.3,hero.z)}
    if(rv>0&&mate.st==='dead'&&!D.guest&&G.on){rv=0;F.finish(false)}
    const o=mate;if(o.nx!==undefined){const e=1-Math.exp(-14*real),ox=o.x,oz=o.z;o.x+=(o.nx-o.x)*e;o.z+=(o.nz-o.z)*e;o.vx=(o.x-ox)/Math.max(real,.001);o.vz=(o.z-oz)/Math.max(real,.001);o.ry+=ang(o.nry-o.ry)*e}o.y=X.H(o.x,o.z);o.an.tick(real);if(horse&&D.mh)horse.put(D.mh,real);const un=!!G.ult;if(un!==was){was=un;if(un)tx({t:'u',i:G.ult.id||0,y:+(G.ult.yaw??hero.ry).toFixed(2)})}
    if(o.fire&&(o.sh-=real)<0){o.sh=.09;const a=V(o.x+Math.sin(o.ry)*1.3,o.y+o.h+1.42,o.z+Math.cos(o.ry)*1.3);fx.shot(a,o.aim);say('shot',at(o,{gain:.35,gap:.05}))}
    if(!G.on)return;if(now-tP>50){tP=now;const S0=X.mount.S,h=hero,g=h.gun,f=h.mode==='gun'&&g.last<.15&&!(g.rl>0);tx({t:'p',a:[+h.x.toFixed(2),+h.z.toFixed(2),+h.h.toFixed(2),+ang(h.ry).toFixed(2),CI[h.an.n],+h.an.t.toFixed(2),+h.an.sp.toFixed(2)],s:h.st,r:h.ride?1:0,h:[+S0.x.toFixed(2),+S0.z.toFixed(2),+ang(S0.ry).toFixed(2),+S0.sp.toFixed(1),+S0.h.toFixed(2)],g:h.mode==='gun'?1+Math.min(3,g.i):0,hp:Math.round(h.hp),f:f?[+g.target.x.toFixed(1),+g.target.y.toFixed(1),+g.target.z.toFixed(1)]:0});if(hits.length){tx({t:'h',l:hits});hits=[]}}
    if(!D.guest){if(now-tS>80){tS=now;ids.clear();for(const u of G.foes)ids.set(u.id,u);tx(pack())}if(now-tM>200){tM=now;tx({t:'m',ph:G.phase,ko:G.ko,tm:+G.time.toFixed(1),lf:+G.left.toFixed(1),mo:+G.morale.toFixed(2),e:G.end?1:0,c:G.phase>0?G.caps.map(u=>u.id):0,b:G.boss?.id||0,g:G.goal?G.goal.state():0,gd:G.boss?Math.round(G.boss.gd):null})}}};
  D.draw=()=>{if(!D.on||!TR.mate.length){for(const g of guns)g.visible=false;return}const o=mate;let row=o.an.row,old=o.an.old,mx=o.an.mx;if(o.ride&&horse&&D.mh){const q=horse,hn=o.an.n;o.x=q.x+Math.sin(q.ry)*-.17*q.o.scale;o.z=q.z+Math.cos(q.ry)*-.17*q.o.scale;o.y=q.y??X.H(o.x,o.z);o.h=X.mount.SEAT+q.h;o.ry=q.ry;const c=/^rd/.test(hn)?null:A.clips[/^(gn|dual)/.test(hn)?'rdg':/^jump|fall/.test(hn)?null:'rd'];if(c){row=old=c[0]+(o.an.t*30)%(c[1]-1);mx=0}}X.place(o);M.copy(X.M());if(o.ride&&horse){GR.crowd(horse,1.6);GR.body(horse,1.7,1.9,0)}else{GR.crowd(o);GR.body(o,1.5,1,GR.feet(o,M,o.an,0,0))}const gm=o.mode==='gun';for(const i of[0,1,gm?3:2,4])TR.mate[i]?.put(M,row,old,mx,0,[1,1,1]);guns.forEach((g,i)=>{g.visible=i===o.gi;if(!g.visible)return;const hand=gm&&/^(gn|rdg)/.test(o.an.n),an0=mx===0&&row!==o.an.row?{row,old,mx}:o.an;boneMat(M2,hand?20:3,an0).premultiply(M);g.matrix.copy(M2);if(!hand)g.matrix.multiply(BACK);g.matrixWorldNeedsUpdate=true})};
  return D}

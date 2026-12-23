// 우리동네: 움직임, 운전, 경찰, 일거리
import {THREE,scene,camera,renderer,render,refit,adapt,quality,setQ,bufH,sunDir,time,hurtFx,refreshStatic,sunAt,staticDirty,loadEnv,loadSky,bakeStreet,kickFx,view,setTouch,TOUCH,PI,clamp,lerp} from './gfx.js';
import {buildTown,cullTown,setProp,inView,solids,places,props,parkedAt,scootAt,mapRects,near,segHit,sees,sigMat,S,RW,nodeX,SEGS,STREETS_X,STREETS_Z,sr,loadProps,glassy,fronts} from './town.js';
import {loadCars,loadPeople,CARS,carMesh,carLod,carPaint,carBurn,carDent,carPart,carWheel,carFix,setCity,redL,blueL,body,animate,sit,FIT,PF} from './models.js';
import {room,roomStep,RH,FY,indoor,buyText} from './inside.js';
import {carry,held,swim,T_LIFT,T_THROW,REL} from './grab.js';
import {twoStep,ride} from './bikes.js';
import {boatPose,boatSeat} from './boat.js';
import {planIsle,buildIsle,isleStep,isleMap,SPOTS,BEDS,BERTHS,BAR} from './isle.js';
import {buildHawaii,hawaiiStep,boardPose,surfPose,hula,lei,erupt,LAVA,BEAT} from './hawaii.js';
import {IX,SEA,WALKS,inland,seaH,isSea,isle,dry,shoreAt,water,wave,lavaD,VOL,FALL,STAGE,SURF,BLKS,lay,bc,townH,inTown,I0,I1,J0,J1,X0,X1,Z0,Z1,EX0,EX1,EZ0,EZ1} from './geo.js';
import {FW,TSPOTS,ZONES,cabAt,cabLow,newStep,ballStep,BALL} from './newtown.js';
import {turn,arm} from './limb.js';
import {cabin,seat,cabShow} from './cabin.js';
import {au,loadSounds,initAudio,play,hit,thump,duck,ding,crashSnd,engineSnd,hulaSong} from './snd.js';
import {debris,stepBits,land,shards,stepShards,mark} from './smash.js';
import {createNet} from './net.js';
import {mountBar,inviteSheet} from './gq.js';
import {route,pathLen,showGuide,hideGuide} from './guide.js';
const $=s=>document.querySelector(s),hyp=Math.hypot,col=h=>new THREE.Color(h);
const wrap=a=>{a=(a+PI)%(2*PI);if(a<0)a+=2*PI;return a-PI};
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const R=Math.random, pick=(a,r=R)=>a[Math.floor(r()*a.length)];
if(TOUCH)document.documentElement.classList.add('tch');
/* ---------- 불러오기 ---------- */
{let n=0;const all=22,tick=()=>{n++;$('#lbar b').style.width=Math.min(100,n/all*100)+'%'};
 const fonts=Promise.race([Promise.all(['"Black Han Sans"','"Do Hyeon"','"Jua"'].map(f=>document.fonts.load('40px '+f,'가나다라치킨'))),new Promise(r=>setTimeout(r,4000))]).catch(()=>{});
 loadSounds();const texOk=new Promise(r=>{THREE.DefaultLoadingManager.onLoad=r;setTimeout(r,12000)});
 await Promise.all([loadEnv().then(tick),loadSky().then(tick),loadProps().then(tick),loadCars(tick),loadPeople(tick),fonts]);planIsle();buildTown();buildIsle();buildHawaii();tick();await texOk}
let sigT=0;const sig={x:'r',z:'g'};
function signals(dt){sigT=(sigT+dt)%24;const s=sigT;sig.z=s<9?'g':s<10.6?'y':'r';sig.x=s>=12&&s<21?'g':s>=21&&s<22.6?'y':'r';for(const ax of'xz')for(const[c,on]of[['g',[.1,3.2,1.1]],['y',[3.4,2,.2]],['r',[4,.28,.16]]])sigMat[ax+c].color.setRGB(...(sig[ax]==c?on:[.012,.014,.014]))}

/* ---------- 작은 지도 ---------- */
const mapImg=document.createElement('canvas');mapImg.width=1000;mapImg.height=840;
{const g=mapImg.getContext('2d');g.fillStyle='#6d94ac';g.fillRect(0,0,1000,840);g.scale(2,2);g.translate(330,250);g.fillStyle='#b9b4a8';g.fillRect(EX0,EZ0,EX1-EX0,EZ1-EZ0);g.fillStyle='#50545a';g.fillRect(X0-7,Z0-7,X1-X0+14,Z1-Z0+14);for(const[i,j,t]of BLKS){g.fillStyle={park:'#86ab63',lake:'#86ab63',field:'#7da85c',school:'#d4bd92',fair:'#dba6b4',market:'#c9b48a',hanok:'#c9b08a',site:'#cba97a'}[t]||'#b9b4a8';g.fillRect(bc(i)-30,bc(j)-30,60,60);if(t=='lake'){g.fillStyle='#5a9ab0';g.beginPath();g.ellipse(bc(i),bc(j)-3,20,14.5,0,0,7);g.fill()}if(t=='fair'){g.strokeStyle='#d23a6a';g.lineWidth=2;g.beginPath();g.arc(bc(i)-5,bc(j)-10,13,0,7);g.stroke()}}g.fillStyle='#e9e5da';for(const[x,z,w,d]of mapRects)g.fillRect(x-w/2,z-d/2,w,d)}

const isleImg=isleMap();

/* ---------- 알갱이 효과 ---------- */
const PN=500,pt={i:0,p:new Float32Array(PN*3),c:new Float32Array(PN*4),s:new Float32Array(PN),o:Array.from({length:PN},()=>({l:0}))};
{const g=new THREE.BufferGeometry();g.setAttribute('position',pt.ap=new THREE.BufferAttribute(pt.p,3));g.setAttribute('c',pt.ac=new THREE.BufferAttribute(pt.c,4));g.setAttribute('s',pt.as=new THREE.BufferAttribute(pt.s,1));
 const m=new THREE.Points(g,pt.mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:600}},vertexShader:'attribute vec4 c;attribute float s;varying vec4 v;uniform float h;void main(){v=vec4(pow(c.rgb,vec3(2.2))*(1.15+2.6*smoothstep(.25,.7,c.r-c.b)),c.a);vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=s*h/max(.1,-m.z);}',fragmentShader:'float rstep(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}varying vec4 v;void main(){float d=length(gl_PointCoord-.5);if(d>.5||v.a<.01)discard;gl_FragColor=vec4(v.rgb,v.a*rstep(.5,.15,d));}'}));m.frustumCulled=false;scene.add(m)}
function puff(x,y,z,vx,vy,vz,life,s0,s1,k,a,grav=0){const i=pt.i=(pt.i+1)%PN;pt.o[i]={x,y,z,vx,vy,vz,l:life,L:life,s0,s1,k,a,grav}}
function particles(dt){for(let i=0;i<PN;i++){const o=pt.o[i];if(o.l<=0){pt.c[i*4+3]=0;continue}o.l-=dt;o.vy-=o.grav*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;const t=1-o.l/o.L;pt.p[i*3]=o.x;pt.p[i*3+1]=o.y;pt.p[i*3+2]=o.z;pt.c.set(o.k,i*4);pt.c[i*4+3]=o.a*Math.max(0,1-t);pt.s[i]=lerp(o.s0,o.s1,t)}pt.ap.needsUpdate=pt.ac.needsUpdate=pt.as.needsUpdate=true}
/* 타이어 자국 */
const SN=500,sk={i:0,p:new Float32Array(SN*12)};{const g=new THREE.BufferGeometry();g.setAttribute('position',sk.a=new THREE.BufferAttribute(sk.p,3));const ix=[];for(let i=0;i<SN;i++)ix.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);g.setIndex(ix);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x15161a,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));m.frustumCulled=false;scene.add(m)}
function skid(c,k,x,z,y){const l=c.sk[k];if(l){const dx=x-l[0],dz=z-l[1],L=hyp(dx,dz);if(L<.35)return;if(L<3){const nx=-dz/L*.11,nz=dx/L*.11,i=sk.i=(sk.i+1)%SN;sk.p.set([l[0]+nx,y,l[1]+nz,l[0]-nx,y,l[1]-nz,x+nx,y,z+nz,x-nx,y,z-nz],i*12);sk.a.needsUpdate=true}}c.sk[k]=[x,z]}

/* ---------- 둘이 하기 ---------- */
const N=createNet({onOpen:c=>{roomNo=c},onJoin:()=>netJoin(),onMsg:m=>netMsg(m),onLeave:()=>netLeave()});let roomNo='';
/* F: 친구. 혼자일 때는 없음 */
const F={on:false,x:0,z:0,y:0,h:0,v:0,mx:0,mz:0,car:null,ride:null,gone:0,hp:100,mv:0,mt:0,bust:0,b:null,tx:0,tz:0,th:0};
const who=()=>F.on?[P,F]:[P],foe=(x,z)=>F.on&&(P.gone||!F.gone&&hyp(F.x-x,F.z-z)<hyp(P.x-x,P.z-z))?F:P,nearP=(x,z)=>F.on?Math.min(hyp(P.x-x,P.z-z),hyp(F.x-x,F.z-z)):hyp(P.x-x,P.z-z);
const host=()=>!N.on||N.host,auth=c=>!N.on||(N.host?c.own!=2:c.own==2),meCar=()=>P.car||P.ride;
const ev=(k,...a)=>{if(N.on)N.send({t:'e',k,a})};
/* 들리는 크기와 방향 */
const ear=(x,z,far=80)=>{const dx=x-camera.position.x,dz=z-camera.position.z,d=hyp(dx,dz);return[clamp(1-d/far,0,1)**1.5,d<1?0:(-Math.cos(cam.yaw)*dx+Math.sin(cam.yaw)*dz)/d*.7]};
/* 땅 높이. 바다 위는 물 높이. 북쪽 먼 곳(z>300)은 가게 안이다 */
const atSea=(x,z)=>isSea(x)&&z<300,gh=(x,z)=>atSea(x,z)?seaH(x,z):onBlock(x,z)?townH(x,z):0,wetAt=(x,z)=>z<300&&!inTown(x,z)&&!dry(x,z);
land.y=(x,z)=>atSea(x,z)?Math.max(SEA+.12,seaH(x,z)+.02):onBlock(x,z)?townH(x,z):.02;
land.fn=(b,s)=>{const[v,p]=ear(b.x,b.z,45);play('part'+(1+(R()*2|0)),v*Math.min(.9,s*.12),.85+R()*.35,p);if(s>3)for(let i=0;i<4;i++)puff(b.x,b.y,b.z,R()*4-2,R()*3,R()*4-2,.3,.06,.02,[1,.75,.3],1,9)};

/* ---------- 자동차 ---------- */
const TY={sedan:{max:38,acc:8.5},mini:{max:32,acc:7.5},suv:{max:35,acc:8},van:{max:30,acc:6.5},truck:{max:29,acc:6},taxi:{max:38,acc:8.5},sports:{max:52,acc:13.5},police:{max:43,acc:11,pol:1},bike:{},moto:{},boat:{},surf:{}};
for(const k in TY)Object.assign(TY[k],CARS[{sports:'sedan',police:'suv'}[k]||k]);
const CARCOL=['#e9e9e7','#e9e9e7','#16181b','#83898e','#454b51','#1b3660','#7c1a1a','#b9b09c','#2f4a3a'];
const BASE={surf:['#1fa3a8','#e2574c','#f0b429','#2a6fa8','#e0559a'],taxi:['#d9762a','#b9bec2','#e6e6e2'],police:['#eef0f1'],truck:['#e6e8e6'],van:['#e8e8e4','#a9c4a8','#8f979c'],sports:['#b5121b'],bike:['#1f6fb5','#e9e7e0','#c9372c','#2f8f6b','#1c1e21'],boat:['#c62f2f','#1f5fa8','#138a8f','#e0a526','#22313f'],moto:['#b5121b','#1b1d20','#1d4f9e','#d98a1a','#e6e6e2']};
const cars=[],byId=new Map;let idN=0;
function addCar(type,x,z,h,color){const t=TY[type];color=color||pick(BASE[type]||CARCOL);const vis=carMesh(type,color);
 const c={type,t,vis,g:vis.g,tilt:vis.tilt,body:vis.body,wheels:vis.wheels,x,z,h,vx:0,vz:0,spin:0,steer:0,thr:0,brk:0,hand:0,hp:100,fire:0,dead:false,ai:null,mode:'park',driver:false,sk:[],roll:0,pit:0,wr:0,stuck:0,rev:0,blk:0,ign:0,color,age:0,id:++idN,own:0,log:[],cd:0};cars.push(c);byId.set(c.id,c);if(N.on&&N.host)ev('nc',packCar(c));return c}
function rmCar(c){if(c.rb){scene.remove(c.rb.g);c.rb=null}carFix(c);scene.remove(c.g);byId.delete(c.id);const i=cars.indexOf(c);if(i>=0)cars.splice(i,1)}
const spd=c=>hyp(c.vx,c.vz),onBlock=(x,z)=>{const f=v=>{const m=((v+148)%S+S)%S;return m>RW&&m<S-RW};return(f(x)&&f(z))||x<X0-7||x>155||z<Z0-7||z>155};
/* 부딪침 한 번: 찌그러뜨리고, 조각을 떼고, 소리와 흔들림을 낸다. (wx,wz) 닿은 자리, (nx,nz) 차가 밀리는 방향 */
let stop=0,kick=0,slow=0;const isMe=c=>c==P.car||c==P.ride;
function feel(imp,nx=0,nz=0){const a=clamp(imp/24,0,1);if(imp>6)stop=Math.max(stop,.025+a*.085);if(imp>15&&!N.on)slow=.35+a*.35;kick=Math.max(kick,a*.55);shake=Math.max(shake,.12+a*.9);cam.px+=nx*imp*.028;cam.pz+=nz*imp*.028;cam.py+=a*.16;if(imp>4&&navigator.userActivation?.hasBeenActive!==false)try{navigator.vibrate?.(imp>14?[70,30,110]:20+imp*4)}catch(e){}}
function crash(c,wx,wz,nx,nz,imp){const s=Math.sin(c.h),k=Math.cos(c.h),e=c.vis.R.e,dx=wx-c.x,dz=wz-c.z,lx=clamp(dx*k-dz*s,-e.w/2,e.w/2),lz=clamp(dx*s+dz*k,e.zr,e.zf),px=nx*k-nz*s,pz=nx*s+nz*k;const L=[lx,c.type=='truck'?.8:.66,lz,px,pz,imp].map(v=>Math.round(v*100)/100);if(imp>=4){c.log.push(L);if(c.log.length>9)c.log.shift()}wreck(c,L,false,wx,wz,nx,nz)}
function wreck(c,[lx,ly,lz,px,pz,imp],quiet,wx,wz,nx,nz){const e=c.vis.R.e;if(!quiet&&hyp(c.x-camera.position.x,c.z-camera.position.z)>95)return;
 const[v,pan]=quiet?[0,0]:ear(wx,wz,95);if(imp<4){crashSnd(imp,v,pan,false);return}
 carDent(c,lx,ly,lz,px,pz,imp);
 const front=lz>e.zf-.7,back=lz<e.zr+.7,off=[],drop=n=>{const p=carPart(c,n);if(p&&!quiet)off.push(p)};
 if(front&&imp>10)drop('앞');if(front&&imp>15)drop('덮개');if(back&&imp>10)drop('뒤');if(!front&&!back&&imp>11)drop(lx>0?'왼문':'오른문');
 if(imp>19){const i=(lz>0?0:2)+(lx>0?0:1),w=(c.log.length+i)%2==0&&carWheel(c,i);if(w&&!quiet)off.push({...w,wheel:1})}
 if(quiet)return;
 const glass=imp>8&&!c.t.two;crashSnd(imp,v,pan,glass);
 const s=Math.sin(c.h),k=Math.cos(c.h),y=c.g.position.y;
 for(const p of off){const[a,b,q]=p.c;p.m.rotation.y=c.h;debris(p.m,c.x+a*k+q*s,y+b,c.z-a*s+q*k,c.vx*.5-nx*2+R()*4-2+k*Math.sign(a)*2,2.5+R()*3.5,c.vz*.5-nz*2+R()*4-2-s*Math.sign(a)*2,{r:p.wheel?.2:.1,own:!p.wheel,spin:p.wheel?1.6:1})}
 const a=clamp(imp/18,.15,1);
 for(let i=0;i<14*a+3;i++)puff(wx,y+.35+R()*.6,wz,-nx*3+R()*9-4.5,R()*5,-nz*3+R()*9-4.5,.25+R()*.35,.07,.02,[1,.8,.4],1,10);
 for(let i=0;i<5*a;i++)puff(wx+R()-.5,y+.4,wz+R()-.5,-nx+R()*2-1,.6+R(),-nz+R()*2-1,.8,.5,2.4,[.6,.58,.55],.32);
 if(glass)shards(wx,y+1,wz,20+34*a|0,c.vx*.4,c.vz*.4);else if(imp>5)shards(wx,y+.6,wz,7,c.vx*.4,c.vz*.4,.7)}
function hurtCar(c,imp,wx,wz,nx,nz){if(c.t.surf)return;if(imp<3||c.cd>0&&imp<(c.cl||0)+3)return;c.cd=.16;c.cl=imp;if(c.t.two&&imp>6.5)tumble(c,imp,nx,nz);if(N.on)ev('cr',c.id,[wx,wz,nx,nz,imp].map(v=>Math.round(v*100)/100));crash(c,wx,wz,nx,nz,imp);if(isMe(c))feel(imp,nx,nz);
 if(c.dead||imp<5)return;c.hp-=(imp-4)*(c.own?1.5:c.run?1.9:2.6);if(c.type=='bike')c.hp=Math.max(c.hp,8);if(isMe(c))hurt((imp-11)*1.3);if(c.hp<=0&&!c.fire)c.fire=6}
function wallHit(x,z,nx,nz,im){const g=fronts.find(f=>f.nx*nx+f.nz*nz>.9&&Math.abs((x-f.x)*f.nz-(z-f.z)*f.nx)<f.w/2&&Math.abs((x-f.x)*nx+(z-f.z)*nz)<.9);if(g){const d=(x-g.x)*nx+(z-g.z)*nz;x-=d*nx;z-=d*nz}wallFx(x,z,nx,nz,im,g);ev('wa',...[x,z,nx,nz,im].map(v=>Math.round(v*100)/100),g?1:0)}
function wallFx(x,z,nx,nz,im,g){const[v,p]=ear(x,z);mark(x,g?1.15:.75,z,nx,nz,g?2.6:1+im*.06,g);if(g){shards(x+nx*.4,1.3,z+nz*.4,60,nx*2,nz*2,1.5);play('glass1',v*1.1,.85,p);play('glass2',v*.8,.8,p,.12)}
 else{for(let i=0;i<9;i++)puff(x,.5+R(),z,nx*2+R()*2-1,R()*2,nz*2+R()*2-1,1.1,.5,2.2,[.72,.69,.64],.4);for(let i=0;i<12;i++)puff(x,.6+R()*.5,z,nx*3+R()*4-2,R()*4,nz*3+R()*4-2,.8,.09,.06,[.45,.43,.4],1,12)}}
/* 길가 물건: 가벼운 것은 날아가고 가로등은 넘어진다 */
function knockProp(p,vx,vz,quiet){if(p.down)return;const v=hyp(vx,vz)||1,[a,n]=quiet?[0,0]:ear(p.x,p.z);p.down=.01;p.dx=vx/v;p.dz=vz/v;const k=p.kind;if(k=='hydrant')p.t=12;
 if(k=='lamp'){play('crash2',a*.6,1.3,n);play('glass2',a*.6,1.1,n,.35);p.sp=1.6+v*.12;if(!quiet)for(let i=0;i<12;i++)puff(p.x,.3,p.z,R()*6-3,R()*4,R()*6-3,.4,.07,.02,[1,.8,.4],1,10);return}
 const w={bin:.75,boll:.6,sign:.8,bag:.7,scoot:.55,ubox:.4,hydrant:.45}[k]??.6;
 p.f={x:p.x,y:.15,z:p.z,vx:vx*w+R()*2-1,vy:1.5+v*.2*(1.2-w),vz:vz*w+R()*2-1,w:(2+v*.45)*(R()*.5+.75),n:0,a:new THREE.Vector3(p.dz+R()*.5-.25,R()*.4,-p.dx+R()*.5-.25).normalize(),q:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.ry)};
 if(k=='sign')play('wood',a*.9,1,n);else if(k=='bag')play('body',a*.6,1.3,n);else{play('bump'+(1+(R()*3|0)),a*.8,1.25,n);play('part'+(1+(R()*2|0)),a*.6,1,n,.12)}if(k=='scoot'&&!quiet)shards(p.x,.7,p.z,14,vx*.4,vz*.4)}
const pq=new THREE.Quaternion,pm=new THREE.Matrix4,pv=new THREE.Vector3,p1=new THREE.Vector3(1,1,1);
function propStep(p,dt){if(p.t>0){p.t-=dt;if(nearP(p.x,p.z)<90)for(let k=0;k<2;k++)puff(p.x,.2,p.z,R()*1.6-.8,9+R()*2,R()*1.6-.8,1.4,.35,.9,[.82,.92,1],.55,11)}
 if(p.f){const f=p.f;if(f.n>6)return;f.vy-=15*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;f.q.premultiply(pq.setFromAxisAngle(f.a,f.w*dt));const g=onBlock(f.x,f.z)?.3:.15;
  if(f.y<g&&f.vy<0){f.y=g;const s=-f.vy;f.vy=s>1.3?s*.35:0;f.vx*=.6;f.vz*=.6;f.w*=.5;if(s>1.5&&f.n<3){const[v,n]=ear(f.x,f.z,45);play(p.kind=='sign'?'wood':p.kind=='bag'?'body':'part'+(1+(R()*2|0)),v*Math.min(.8,s*.12),1.1,n)}f.n++;if(!f.vy&&hyp(f.vx,f.vz)<.5)f.n=9}
  for(const q of near(f.x,f.z))if(f.x>q.x0&&f.x<q.x1&&f.z>q.z0&&f.z<q.z1){f.vx*=-.4;f.vz*=-.4;f.x+=f.vx*dt*3;f.z+=f.vz*dt*3;break}
  setProp(p.m,p.i,pm.compose(pv.set(f.x,f.y,f.z),f.q,p1))}
 else if(p.down<1){p.an=(p.an||.05)+(p.sp=(p.sp||1)+(p.an||.05)*5*dt)*dt;let a=p.an;if(a>=1.5){a=p.an=1.5;if(p.sp>1.2){const[v,n]=ear(p.x+p.dx*5,p.z+p.dz*5);play('part1',v,.8,n);play('bump2',v,.7,n);shards(p.x+p.dx*5.8,.2,p.z+p.dz*5.8,16);p.sp*=-.22}else p.down=1}
  setProp(p.m,p.i,pm.compose(pv.set(p.x+p.dx*.4,.2,p.z+p.dz*.4),pq.setFromAxisAngle(new THREE.Vector3(p.dz,0,-p.dx),a).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.ry)),p1))}}
let scrape=0;props.forEach((p,n)=>p.n=n);
function carStep(c,dt){c.cd-=dt;if(!auth(c))return netCar(c,dt);if(c.t.boat)return boatStep(c,dt);const t=c.t,sh=Math.sin(c.h),ch=Math.cos(c.h),off=c.vis.off,lame=(off[0]?1:0)+(off[1]?1:0)+(off[2]?1:0)+(off[3]?1:0),pull=((off[0]?1:0)+(off[2]?.6:0)-(off[1]?1:0)-(off[3]?.6:0))*.16;let vf=c.vx*sh+c.vz*ch,vl=-c.vx*ch+c.vz*sh;const v=Math.abs(vf),mv=spd(c);
 if(!c.driver&&mv<.05&&!c.spin){c.vx=c.vz=0;return sync(c,dt,0)}
 let thr=c.thr;if(c.fire||c.dead)thr=0;const pw=(c.hp<35?.65:1)*(lame?.72:1);
 if(c.driver){if(thr>0)vf+=(vf<-.5?20:t.acc*pw*Math.max(0,1-vf/t.max))*thr*dt;else if(thr<0)vf+=(vf>.5?20:5.5*Math.max(0,1+vf/10))*thr*dt;else vf-=Math.sign(vf)*Math.min(v,1.6*dt)}else vf-=Math.sign(vf)*Math.min(v,7*dt);
 if(c.brk)vf-=Math.sign(vf)*Math.min(Math.abs(vf),22*c.brk*dt);if(c.hand)vf-=Math.sign(vf)*Math.min(Math.abs(vf),5*dt);if(onBlock(c.x,c.z)&&v>14)vf-=Math.sign(vf)*5*dt;
 const grip=c.hand?1.5:8.5-clamp(Math.abs(vl)-5,0,5);vl*=Math.exp(-grip*dt);
 const ms=lerp(.62,.12,clamp(v/34,0,1));let yaw=vf/(t.wb*2)*Math.tan((c.steer+(v>2?pull:0))*ms);const lim=15/Math.max(v,3);yaw=clamp(yaw,-lim,lim)*(c.hand?1.65:1);
 c.spin*=Math.exp(-4*dt);if(Math.abs(c.spin)<.02)c.spin=0;c.h+=(yaw+c.spin)*dt;
 c.vx=sh*vf-ch*vl;c.vz=ch*vf+sh*vl;c.x+=c.vx*dt;c.z+=c.vz*dt;
 const s2=Math.sin(c.h),c2=Math.cos(c.h),y=onBlock(c.x,c.z)?townH(c.x,c.z):.02;
 const slip=Math.abs(vl)>3.2||(c.hand&&v>5)||(c.brk&&v>9);c.slip=slip;const dist=nearP(c.x,c.z);if(lame&&v>3&&R()<.5){for(let i=0;i<4;i++)if(off[i]){const a=(i%2?-1:1)*(t.w/2-.1),o=(i<2?1:-1)*t.wb;puff(c.x+s2*o+c2*a,.08,c.z+c2*o-s2*a,-c.vx*.2+R()*2-1,1+R()*2,-c.vz*.2+R()*2-1,.3,.06,.02,[1,.75,.3],1,9)}if(c==P.car)scrape=Math.max(scrape,.25)}if(slip&&dist<90){for(const[k,sx]of[[0,1],[1,-1]]){const a=sx*(t.w/2-.15),wx=c.x-s2*t.wb+c2*a,wz=c.z-c2*t.wb-s2*a;skid(c,k,wx,wz,y+.012);if(R()<.25)puff(wx,.2,wz,0,.6,0,.7,.5,1.8,[.8,.8,.8],.28)}}else c.sk.length=0;
 /* 선착장으로는 못 들어간다 */{const m=160.2-t.L/2;if(c.x>m&&Math.abs(c.z)<5){c.x=m;if(c.vx>0){const q=c.vx;c.vx*=-.25;if(q>3)hurtCar(c,q*.6,c.x+t.L/2,c.z,-1,0)}}}
 /* 벽 */
 for(const o of t.two?[.58,0,-.58]:[t.L/2-.9,0,-t.L/2+.9]){const r=t.w/2+.04,px=c.x+s2*o,pz=c.z+c2*o;for(const s of near(px,pz)){const qx=clamp(px,s.x0,s.x1),qz=clamp(pz,s.z0,s.z1);let nx=px-qx,nz=pz-qz,d=hyp(nx,nz);if(d>=r)continue;if(d<1e-4){const a=[px-s.x0,s.x1-px,pz-s.z0,s.z1-pz],m=a.indexOf(Math.min(...a));nx=[-1,1,0,0][m];nz=[0,0,-1,1][m];d=-a[m]}else{nx/=d;nz/=d}
   c.x+=nx*(r-d);c.z+=nz*(r-d);const vn=c.vx*nx+c.vz*nz;if(vn<0){c.vx-=nx*vn*1.22;c.vz-=nz*vn*1.22;c.spin+=clamp((c2*o*nx-s2*o*nz)*-vn*.12,-2.5,2.5);const im=-vn,wx=px-nx*r,wz=pz-nz*r;if(im>7&&c.cd<=0)wallHit(wx,wz,nx,nz,im);hurtCar(c,im,wx,wz,nx,nz);const al=Math.abs(-c.vx*nz+c.vz*nx);if(al>4&&dist<60){puff(wx,.6+R()*.3,wz,c.vx*.3+nx*2+R()-.5,R()*2.5,c.vz*.3+nz*2+R()-.5,.3,.06,.02,[1,.75,.35],1,8);if(c==P.car)scrape=Math.max(scrape,clamp(al/18,.15,.8))}}break}}
 for(const p of props){if(p.down)continue;const dx=p.x-c.x,dz=p.z-c.z;if(Math.abs(dx)>4||Math.abs(dz)>4)continue;const a=dx*s2+dz*c2,b=-dx*c2+dz*s2;if(Math.abs(a)<t.L/2+.2&&Math.abs(b)<t.w/2+.2&&mv>1.5){const big=p.kind=='lamp'||p.kind=='ubox'||p.kind=='hydrant',q=big?.8:.94;knockProp(p,c.vx,c.vz);ev('pr',p.n,Math.round(c.vx*10)/10,Math.round(c.vz*10)/10);if(big)hurtCar(c,mv*(p.kind=='lamp'?.5:.36),p.x,p.z,-c.vx/mv,-c.vz/mv);else if(c==P.car)feel(Math.min(5.5,mv*.22));c.vx*=q;c.vz*=q}}
 sync(c,dt,vf)}
function sync(c,dt,vf){if(c.t.boat)return syncBoat(c,dt,vf);const g=c.g;g.position.set(c.x,damp(g.position.y,onBlock(c.x,c.z)?.16:0,14,dt),c.z);g.rotation.y=c.h;const far=hyp(c.x-camera.position.x,c.z-camera.position.z);g.visible=c==meCar()||far<240&&inView(c.x,1,c.z,5);g.matrixWorldAutoUpdate=g.visible;if(!g.visible)return;
 const a=(vf-(c.lv||0))/Math.max(dt,.001);c.lv=vf;c.pit=damp(c.pit,clamp(-a*.004,-.05,.05),7,dt);if(!c.t.two)c.roll=damp(c.roll,clamp(c.steer*vf*.004,-.07,.07),7,dt);if(c.t.two)twoStep(c,dt,vf,far);else{c.tilt.rotation.x=c.pit;c.tilt.rotation.z=c.roll}carLod(c,far,c==meCar());if(far>90)return;c.wr+=vf/.35*dt;c.wheels.forEach((w,i)=>{w.rotation.x=c.wr;w.rotation.y=i<2?c.steer*.5:0});
 if(far<110&&c.hp<45&&!c.dead&&R()<dt*(c.fire?40:9)){const s=Math.sin(c.h),k=Math.cos(c.h),f=c.t.L/2-.7;puff(c.x+s*f,1,c.z+k*f,R()-.5,1.8,R()-.5,1.3,.4,1.7,c.fire?[.12,.11,.1]:[.55,.55,.55],.6);if(c.fire)puff(c.x+s*f+R()-.5,.9,c.z+k*f+R()-.5,0,1.8,0,.45,.9,.2,[1,.5,.1],.95)}}
/* ---------- 보트 ---------- */
const open=c=>c.t.two||c.t.boat;let edgeT=-9;
function boatStep(c,dt){const t=c.t;if(t.surf)return surfStep(c,dt);let s=Math.sin(c.h),k=Math.cos(c.h),vf=c.vx*s+c.vz*k,vl=-c.vx*k+c.vz*s;if(!c.driver&&spd(c)<.05&&!c.spin){c.vx=c.vz=0;return syncBoat(c,dt,0)}
 const thr=c.driver&&!c.fire&&!c.dead?c.thr:0;if(thr>0)vf+=(vf<0?7:t.acc*(c.hp<35?.65:1)*Math.max(0,1-vf/t.max))*thr*dt;else if(thr<0)vf+=(vf>.5?9:4*Math.max(0,1+vf/5))*thr*dt;vf*=Math.exp(-(thr?.03:c.driver?.28:.7)*dt);vl*=Math.exp(-(c.hand?.7:2.1)*dt);
 const yaw=c.driver?c.steer*clamp(vf/5,-1,1)*(1.15-.45*clamp(vf/t.max,0,1))*(c.hand?1.35:1):0;c.spin*=Math.exp(-3*dt);if(Math.abs(c.spin)<.02)c.spin=0;c.h+=(yaw+c.spin)*dt;c.vx=s*vf-k*vl;c.vz=k*vf+s*vl;c.x+=c.vx*dt;c.z+=c.vz*dt;s=Math.sin(c.h);k=Math.cos(c.h);
 /* 물가, 다리, 방갈로, 바다 끝 */
 for(const o of[2.35,0,-2.35]){const px=c.x+s*o,pz=c.z+k*o,[d,q]=water(px,pz),r=1.08;if(d>=r)continue;let nx=water(px+.2,pz)[0]-water(px-.2,pz)[0],nz=water(px,pz+.2)[0]-water(px,pz-.2)[0];const l=hyp(nx,nz)||1;nx/=l;nz/=l;c.x+=nx*(r-d);c.z+=nz*(r-d);const vn=c.vx*nx+c.vz*nz;if(vn>=0)continue;const e=q?1:1.2;c.vx-=nx*vn*e;c.vz-=nz*vn*e;c.spin+=clamp((k*o*nx-s*o*nz)*-vn*.05,-1,1);
  if(q==2){if(c==P.car&&T-edgeT>4){edgeT=T;say('여기서부터는 너무 먼 바다입니다')}}else if(q==1){if(c==P.car&&vn<-3){feel(Math.min(6,-vn*.4),nx*.3,nz*.3);hit(.5,900,.5)}}else if(vn<-2.5)hurtCar(c,-vn*.8,px-nx*r,pz-nz*r,nx,nz)}
 syncBoat(c,dt,c.vx*s+c.vz*k)}
function syncBoat(c,dt,vf){if(c.t.surf)return syncBoard(c,dt,vf);const g=c.g,far=hyp(c.x-camera.position.x,c.z-camera.position.z);g.visible=c==meCar()||far<420&&inView(c.x,SEA+1,c.z,far<200?18:5);g.matrixWorldAutoUpdate=g.visible;if(!g.visible)return;boatPose(c,dt,vf,far);const s=Math.sin(c.h),k=Math.cos(c.h),y=SEA+.15;
 if(far<130&&vf>5&&R()<dt*(TOUCH?60:140)){const q=clamp(vf/20,0,1);for(const e of[1,-1]){const o=1.2-q*2.2,w=1.0;puff(c.x+s*o+k*w*e,y,c.z+k*o-s*w*e,c.vx*.45+k*e*(1.5+3*q)+R()-.5,1+R()*2.6*q,c.vz*.45-s*e*(1.5+3*q)+R()-.5,.4+R()*.4,.09,.5,[.9,.97,1],.4,7)}puff(c.x-s*3.5,y,c.z-k*3.5,c.vx*.25+R()*2-1,1.2+R()*3*q,c.vz*.25+R()*2-1,.6,.16,.8,[.9,.97,1],.4,6)}
 if(c.hp<45&&!c.dead&&R()<dt*(c.fire?40:9)){const x=c.x-s*3.1,z=c.z-k*3.1;puff(x,SEA+1.1,z,R()-.5,1.8,R()-.5,1.3,.4,1.7,c.fire?[.12,.11,.1]:[.55,.55,.55],.6);if(c.fire)puff(x,SEA+1,z,0,1.8,0,.45,.9,.2,[1,.5,.1],.95)}}
/* ---------- 서핑 ----------
   파도 앞면의 기울기가 보드를 밀어 준다. 앞면을 타고 옆으로 달리면 오래 탄다 */
function surfStep(c,dt){let s=Math.sin(c.h),k=Math.cos(c.h),vf=c.vx*s+c.vz*k,vl=-c.vx*k+c.vz*s;const w=wave(c.x,c.z,time.value),air=(c.jy||0)>0,me=c==P.car;if(!c.driver&&!w&&spd(c)<.05){c.vx=c.vz=0;return syncBoard(c,dt,0)}
 if(!c.driver){/* 빈 보드는 파도에 조금 밀리다 선다 */vf*=Math.exp(-1.5*dt);vl*=Math.exp(-1.5*dt)}
 else if(!air){const al=w?w[1]*s+w[2]*k:0,cs=-(s*SURF.c+k*SURF.s);
  /* 파도 앞면에서 해변 쪽을 보고 있으면 파도에 올라탄다. 비스듬히 돌수록 옆으로 빨리 달린다 */
  if(w&&w[0]>.5&&w[4]>-5.5&&w[4]<2.2&&cs>.28&&c.thr>=0&&(c.on||vf>1.2)){c.on=1;vf=damp(vf,clamp((SURF.v+(w[4]+1.7)*1.5)/Math.max(cs,.45),2,15),4.5,dt);vl*=Math.exp(-5*dt)}
  else{c.on=0;vf-=9.8*al*(al>0?.3:.9)*dt;if(c.thr>0)vf+=9*Math.max(0,1-vf/7.5)*dt;else if(c.thr<0)vf-=Math.sign(vf)*Math.min(Math.abs(vf),7*dt);vf*=Math.exp(-(vf>8?1.2:.45)*dt);vf=clamp(vf,-2,15);vl*=Math.exp(-3.4*dt)}
  c.h+=c.steer*(1.1+clamp(Math.abs(vf)/9,0,1)*.75)*dt}
 /* 뛰어오르기: 파도 위에서 스페이스. 공중에서 돌면 돈을 더 준다 */
 if(c.driver&&c.hand&&!air&&!c.hk&&vf>4){c.jv=3.6+(w?w[0]*1.1:0);c.jy=.01;c.tw=0;hit(.25,1800,.25)}c.hk=c.hand;
 if((c.jy||0)>0){c.jv-=9.5*dt;c.jy+=c.jv*dt;const q=c.steer*8.6*dt;c.sp=(c.sp||0)+q;c.tw=(c.tw||0)+Math.abs(q);if(c.jy<=0){c.jy=0;hit(.45,1500,.35);const n=Math.floor((c.tw+.9)/(PI*2));if(n&&me&&c.rd>0){c.tr=(c.tr||0)+n;say(n>1?`${n}바퀴 돌기!`:'한 바퀴 돌기!',1.2);ding([784,988])}for(let i=0;i<14;i++)puff(c.x+R()*2-1,SEA+(c.wh||0)+.1,c.z+R()*2-1,R()*4-2,1.5+R()*2.5,R()*4-2,.6,.12,.6,[.93,.98,1],.5,8)}}
 if(!((c.jy||0)>0))c.sp=damp(wrap(c.sp||0),0,9,dt);
 s=Math.sin(c.h);k=Math.cos(c.h);c.vx=s*vf-k*vl;c.vz=k*vf+s*vl;c.x+=c.vx*dt;c.z+=c.vz*dt;
 {const[d,q]=water(c.x,c.z),r=.9;if(d<r){let nx=water(c.x+.2,c.z)[0]-water(c.x-.2,c.z)[0],nz=water(c.x,c.z+.2)[0]-water(c.x,c.z-.2)[0];const l=hyp(nx,nz)||1;nx/=l;nz/=l;c.x+=nx*(r-d);c.z+=nz*(r-d);const vn=c.vx*nx+c.vz*nz;if(vn<0){c.vx-=nx*vn;c.vz-=nz*vn}if(q==2&&me&&T-edgeT>4){edgeT=T;say('여기서부터는 너무 먼 바다입니다')}}}
 /* 탄 시간 세기 */
 if(me){const on=w&&-(c.vx*SURF.c+c.vz*SURF.s)>1&&(c.on||w[0]>.55&&spd(c)>4.2);if(on||c.jy>0&&c.rd>0){c.rd=(c.rd||0)+dt;c.of=0;if(c.rd>1&&T-(c.rs||0)>.2){c.rs=T;say(`파도 타는 중 ${c.rd.toFixed(1)}초`,.6)}}else if(c.rd>0){c.of=(c.of||0)+dt;if(c.of>.7)rideEnd(c)}}
 syncBoard(c,dt,c.vx*s+c.vz*k)}
let surfBest=0;try{surfBest=+localStorage.dn_surf||0}catch(e){}
function rideEnd(c){const t=c.rd||0,n=c.tr||0;c.rd=c.tr=c.of=0;if(t<2)return;const v=Math.round(t)*1000+n*3000,b=t>surfBest+.05;money+=v;if(b){surfBest=t;try{localStorage.dn_surf=t.toFixed(1)}catch(e){}}save();P.surfed=(P.surfed||0)+t;say(`${t.toFixed(1)}초 동안 파도를 탔습니다${n?`, ${n}바퀴 돌기`:''}. ${won(v)}${b?' (새 기록)':''}`,4);ding(b?[659,784,988,1319]:[659,784])}
function syncBoard(c,dt,vf){const g=c.g,far=hyp(c.x-camera.position.x,c.z-camera.position.z);g.visible=c==meCar()||far<170&&inView(c.x,SEA+1,c.z,4);g.matrixWorldAutoUpdate=g.visible;if(!g.visible)return;boardPose(c,dt,vf);c.body.rotation.y=c.sp||0;
 if(vf>3.5&&!(c.jy>0)&&R()<dt*(TOUCH?45:95)){const s=Math.sin(c.h),k=Math.cos(c.h),q=clamp(vf/11,0,1),e=c.steer>0?-1:1,y=SEA+(c.wh||0)+.1;puff(c.x-s*1.1,y,c.z-k*1.1,-c.vx*.12+k*e*(1+3*q*Math.abs(c.steer))+R()-.5,.8+R()*2.4*q,-c.vz*.12-s*e*(1+3*q*Math.abs(c.steer))+R()-.5,.55+R()*.3,.1,.7,[.93,.98,1],.45,6)}}
const bv=new THREE.Vector3;
function surfCrew(b,c,back,dt){bv.set(0,.07,back?-.75:.02);c.tilt.localToWorld(bv);b.g.position.copy(bv);b.g.rotation.order='YXZ';b.g.rotation.set(c.pit*.35,c.h+(c.sp||0),c.roll*.7);b.i.position.set(0,0,0);b.blob.visible=false;b.skip=0;animate(b,0,dt);surfPose(b,c,spd(c),back)}
function crew(c,dt){for(const[b,back]of[[c==P.car&&P.b,0],[c==F.car&&F.b,0],[c==P.ride&&P.b,1],[F.on&&c==F.ride&&F.b,1]]){if(!b)continue;b.g.visible=c.g.visible;if(!c.g.visible)continue;c.g.updateMatrixWorld(true);if(c.t.surf){surfCrew(b,c,back,dt);continue}const[x,y,z]=boatSeat(back);bv.set(x,y,z);c.tilt.localToWorld(bv);b.g.position.copy(bv);b.g.rotation.order='YXZ';b.g.rotation.set(c.pit,c.h,c.roll);b.i.rotation.set(0,0,0);b.i.position.set(0,0,0);b.blob.visible=false;b.skip=0;animate(b,0,dt);sit(b,!back);if(!back){b.mvd=1;b.g.updateMatrixWorld(true);const a=-c.steer*.5,q=Math.cos(a)*.17,w=Math.sin(a)*.17;turn(b,'Spine2',.12,0,0);arm(b,'L',q,1.06+w,.5,.8,-.6,-.2);arm(b,'R',-q,1.06-w,.5,-.8,-.6,-.2)}}}
/* 버려진 보트는 아무도 없을 때 제자리로 돌아간다 */
function newBoat(i){const[x,z,h,k]=BERTHS[i],c=addCar(k||'boat',x,z,h,k&&BASE.surf[i%5]);c.home=i;return c}
function boatHome(c,dt){if(c.home==null||c.own||c.driver)return;if(c.mode=='park')return;c.age+=dt;if(c.age<(c.t.surf?25:40)||nearP(c.x,c.z)<(c.t.surf?14:75))return;const[x,z]=BERTHS[c.home];if(hyp(c.x-x,c.z-z)<4&&!c.dead){c.mode='park';return}if(nearP(x,z)<(c.t.surf?5:40))return;const i=c.home;rmCar(c);newBoat(i)}
function explode(c){c.dead=true;c.fire=0;c.driver=false;c.mode='wreck';c.age=0;if(host())ev('ex',c.id);
 {const s=Math.sin(c.h),k=Math.cos(c.h);for(const n of['앞','덮개','왼문','오른문','뒤']){const p=carPart(c,n);if(!p)continue;const[a,b,q]=p.c;debris(p.m,c.x+a*k+q*s,b+.2,c.z-a*s+q*k,(a*k+q*s)*4+R()*4-2,7+R()*6,(q*k-a*s)*4+R()*4-2,{own:1,spin:1.8})}for(const i of[0,3]){const w=carWheel(c,i);if(w)debris(w.m,c.x+w.c[0]*k+w.c[2]*s,.5,c.z-w.c[0]*s+w.c[2]*k,R()*10-5,6+R()*5,R()*10-5,{r:.2})}}
 for(const q of[[0,1],[0,-1],[1,0],[-1,0]])carDent(c,q[0]*.8,.9,q[1]*1.8,-q[0],-q[1],17);carBurn(c);const Y=c.t.boat?SEA+.7:1;shards(c.x,Y,c.z,70,0,0,1.2);c.vx*=.2;c.vz*=.2;for(let i=0;i<46;i++){const a=R()*6.28,v=R()*9;puff(c.x,Y,c.z,Math.cos(a)*v,R()*9,Math.sin(a)*v,.5+R()*.9,2,.4+R()*3,i%3?[1,.5+R()*.3,.12]:[.14,.13,.12],.95,3)}{const[v,p]=ear(c.x,c.z,170);play('boom',v*1.5,.95+R()*.1,p);thump(v*1.3,70,.7);duck(.2,1.5);const d=hyp(P.x-c.x,P.z-c.z);if(d<45)feel(24*(1-d/50))}
 for(const q of cars)if(q!=c&&auth(q)){const dx=q.x-c.x,dz=q.z-c.z,d=hyp(dx,dz);if(d<8){q.vx+=dx/d*(9-d);q.vz+=dz/d*(9-d);q.spin+=R()*3-1.5;q.hp-=(9-d)*7}}
 if(host())for(const p of peds){const d=hyp(p.x-c.x,p.z-c.z);if(d<8)knock(p,(p.x-c.x)/d*8,(p.z-c.z)/d*8,false)}
 const d=hyp(P.x-c.x,P.z-c.z);if(meCar()==c)hurt(200);else if(d<8)hurt((9-d)*11)}
const en=c=>c.t.two?.58:c.t.L/2-.9;
function carPairs(){for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){const a=cars[i],b=cars[j],ex=b.x-a.x,ez=b.z-a.z;if(ex*ex+ez*ez>36)continue;const as=Math.sin(a.h),ac=Math.cos(a.h),bs=Math.sin(b.h),bc=Math.cos(b.h);let m=0,bd;
  for(const o of[-1,0,1])for(const q of[-1,0,1]){const oa=o*en(a),ob=q*en(b),dx=ex+bs*ob-as*oa,dz=ez+bc*ob-ac*oa,d=hyp(dx,dz),r=(a.t.w+b.t.w)/2-d;if(r>m&&d>1e-3){m=r;bd=[dx/d,dz/d,oa,ob]}}
  if(!m)continue;const A=auth(a),Bb=auth(b);if(!A&&!Bb)continue;const[nx,nz,oa,ob]=bd,ma=mass(a),mb=mass(b),k=mb/(ma+mb);if(A){const q=Bb?k:.8;a.x-=nx*m*q;a.z-=nz*m*q}if(Bb){const q=A?1-k:.8;b.x+=nx*m*q;b.z+=nz*m*q}const rv=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;if(rv<0){const J=-rv*1.25;const wx=a.x+as*oa+nx*a.t.w*.5,wz=a.z+ac*oa+nz*a.t.w*.5;if(A){a.vx-=nx*J*k;a.vz-=nz*J*k}if(Bb){b.vx+=nx*J*(1-k);b.vz+=nz*J*(1-k)}a.spin+=clamp(-(nx*ac-nz*as)*oa*J*.09,-2.5,2.5);b.spin+=clamp((nx*bc-nz*bs)*ob*J*.09,-2.5,2.5);
   if(A)hurtCar(a,-rv*.8,wx,wz,-nx,-nz);if(Bb)hurtCar(b,-rv*.8,wx,wz,nx,nz);if(-rv>4){if(a.own)b.rammed=1;if(b.own)a.rammed=1}if(host()&&-rv>4&&(a.own||b.own)){const me=a.own?a:b,o=a.own?b:a;if(o.run||o.own);else if(o.type=='police'&&o.driver&&spd(me)>6)crime(1,'경찰차를 들이받았습니다');else if(o.driver&&-rv>9)crime(.5,'교통사고를 냈습니다')}}}}

/* ---------- 두 바퀴: 탄 사람과 넘어짐 ---------- */
const mass=c=>c.t.boat?.7:c.type=='truck'?1.6:c.type=='moto'?.3:c.type=='bike'?.14:1;
const rfit=c=>c.rf??=PF[c.id*7%PF.length];
function riders(c,dt){const npc=c.driver&&!c.own&&c!=F.car&&c!=P.car&&!c.dead;if(c.rb&&(!npc||c.rb.fit!=rfit(c))){scene.remove(c.rb.g);c.rb=null}
 const see=c.g.visible;if(npc&&see&&!c.rb){c.rb=body(rfit(c));c.rb.fit=c.rf}
 for(const[b,back]of[[c.rb,0],[c==P.car&&P.b,0],[c==F.car&&F.b,0],[c==P.ride&&P.b,1],[F.on&&c==F.ride&&F.b,1]]){if(!b)continue;b.g.visible=see;if(!see)continue;const far=hyp(c.x-camera.position.x,c.z-camera.position.z);if(far>70&&(b.fz=(b.fz||0)+1)%3)continue;b.skip=0;animate(b,0,dt);ride(b,c,back)}}
/* 세게 부딪치면 탄 사람은 날아가고 차체는 넘어진다 */
function tumble(c,imp,nx,nz){c.lay=c.lay||(c.id%2?1:-1);ev('la',c.id);if(c==P.car){leave(c);toss(c,imp,nx,nz)}else if(c.driver&&!c.own&&host()){c.driver=false;c.mode='left';c.age=0;c.ai=null;const p=addPed(c.x,c.z,rfit(c));p.y=.7;knock(p,c.vx*.6+nx*2,c.vz*.6+nz*2,false)}}
function toss(c,imp,nx,nz){P.b.g.visible=true;P.x=c.x;P.z=c.z;P.y=.7;P.fall=1.5;P.fx=c.vx*.55+nx*imp*.28;P.fz=c.vz*.55+nz*imp*.28;P.vy=clamp(imp*.3,1.8,4.5);const v=hyp(P.fx,P.fz);if(v>.5)P.h=Math.atan2(-P.fx,-P.fz);hurt(imp*1.1);play('body',1)}
function fallStep(dt){P.fall-=dt;P.vy-=14*dt;P.y=Math.max(0,P.y+P.vy*dt);const g=P.y<=0;if(g){P.vy=0;P.fx*=Math.exp(-4.5*dt);P.fz*=Math.exp(-4.5*dt)}P.mx=P.fx;P.mz=P.fz;P.v=0;P.x+=P.fx*dt;P.z+=P.fz*dt;slide(P,.35);P.dn=damp(P.dn||0,P.fall>.5?1:0,P.fall>.5?11:7,dt);footing(P,dt);const b=P.b;b.g.position.set(P.x,P.y+P.gy,P.z);b.g.rotation.set(0,P.h,0);b.blob.visible=true;b.i.rotation.x=-PI/2*P.dn;b.i.position.y=.13*P.dn;animate(b,0,dt,0,false,P.dn)}

/* 발밑 높이. 떠 있을 때는 몸 높이가 그대로이고, 물에 들어가면 가슴까지 잠긴다 */
function footing(q,dt){const w=!q.in&&wetAt(q.x,q.z),wv=w&&q.x>300?wave(q.x,q.z,time.value):0;if(w!=!!q.wet){q.wet=w;if(w&&q.gy+q.y>-3.6)splashFx(q.x,q.z)}let g=w?SEA-1.17+(wv?wv[0]*.92:0)+.05*Math.sin(T*2):gh(q.x,q.z);const o=q.gy??g;if(q.y>.05&&!w){q.y=Math.max(0,q.y+o-g);q.gy=g}else q.gy=damp(o,g,w?6:15,dt)}

/* ---------- 사람 ---------- */
const peds=[],byPed=new Map;
function addPed(x,z,fit,cop){const b=body(fit);if(!cop&&R()<.14)b.idle=pick(['talk','phone_text']);const p={b,x,z,y:0,h:0,vx:0,vz:0,vy:0,st:'walk',t:0,v:1.2+R()*.5,cop:cop||null,hp:3,tg:null,stk:0,cr:null,id:++idN,fit};peds.push(p);byPed.set(p.id,p);if(N.on&&N.host)ev('np',[p.id,fit,x,z]);return p}
function rmPed(p){scene.remove(p.b.g);byPed.delete(p.id);const i=peds.indexOf(p);if(i>=0)peds.splice(i,1)}
const corner=(i,j,a,b)=>({x:(i-1.5)*S+a*27.6,z:(j-1.5)*S+b*27.6,i,j,a,b});
/* 바닷가 산책로를 도는 사람들 */
const SH=[[1,-1],[1,1],[-1,1],[-1,-1]],shx=(s,o)=>s>0?158+o:X0-10-o,shz=(s,o)=>s>0?158+o:Z0-10-o,shore=(i,d)=>{const j=((i+d)%4+4)%4,o=(R()-.5)*3.4;return{x:shx(SH[j][0],o),z:shz(SH[j][1],o),sea:j,d}};
function shoreCount(){let n=0;for(const p of peds)if(p.tg?.sea!=null)n++;return n}
function newShore(far){for(let k=0;k<60;k++){const d=R()<.5?1:-1,o=(R()-.5)*3.4,ax=Math.floor(R()*4),s=ax%2?1:-1,x=ax<2?shx(s,o):lerp(X0-5,153,R()),z=ax<2?lerp(Z0-5,153,R()):shz(s,o);if(far&&nearP(x,z)<45||nearT(x,z)>190)continue;const p=addPed(x,z,pick(PF)),same=[0,1,2,3].filter(j=>SH[j][ax<2?0:1]==s),j=pick(same);p.tg=shore(j-d,d);p.tg.sea=j;return p}}
/* 섬 사람들: 해변과 길을 거닐거나 의자에 눕는다 */
const IF=PF.filter(f=>!f.startsWith('Business')),stepTo=(x,z,k=1)=>{const L=(k==2?TSPOTS:SPOTS).map(s=>[hyp(s[0]-x,s[1]-z),s]).sort((a,b)=>a[0]-b[0]).slice(1,7),s=pick(L)[1];return{x:s[0]+R()*2-1,z:s[1]+R()*2-1,isl:k}};
/* 놀이공원, 시장, 한옥마을, 호수, 축구장의 손님: 가까이 있을 때만 */
function newVis(){const Z=ZONES.filter(z=>!z[2]&&nearT(z[0],z[1])<95);if(!Z.length)return;const z=Z.sort((a,b)=>nearT(a[0],a[1])-nearT(b[0],b[1]))[R()<.8?0:Z.length-1];if(peds.filter(p=>p.zn==z).length>=(TOUCH?5:8))return;const s=pick(TSPOTS.filter(s=>Math.abs(s[0]-z[0])<30&&Math.abs(s[1]-z[1])<30));if(nearP(...s)<14)return;const p=addPed(s[0]+R()-.5,s[1]+R()-.5,pick(PF));p.isl=2;p.zn=z;p.tg=stepTo(p.x,p.z,2);p.v=.9+R()*.5}
/* 마지막으로 바깥에 있던 자리에서 잰 거리 (가게 안에 있을 때도 마을이 비지 않게) */
const nearT=(x,z)=>Math.min(...who().map(q=>hyp((q.ox??q.x)-x,(q.oz??q.z)-z)));
function newIsle(){const lie=peds.filter(p=>p.st=='lie');if(lie.length<(TOUCH?5:9)){const b=pick(BEDS);if(lie.some(p=>p.bed==b)||nearP(...b)<18)return;const p=addPed(b[0],b[1],pick(IF));p.st='lie';p.bed=b;p.h=b[2];p.isl=1;return}const s=pick(SPOTS);if(nearP(...s)<22)return;const p=addPed(s[0]+R()*2-1,s[1]+R()*2-1,pick(IF));p.isl=1;p.tg=stepTo(p.x,p.z);p.v=.9+R()*.4}
function lieStep(p,dt){const b=p.b,s=Math.sin(p.h),k=Math.cos(p.h);if(!b.g.visible)return;b.skip=0;b.mvd=1;p.gy=gh(p.x,p.z);b.g.position.set(p.x+s*.92,p.gy+.36,p.z+k*.92);b.g.rotation.set(0,p.h,0);b.i.rotation.set(-PI/2,0,0);b.i.position.set(0,.12,0);b.blob.visible=false;animate(b,0,dt,0,false,1);b.g.updateMatrixWorld(true);const q=.02*Math.sin(T*1.6+p.id);turn(b,'Spine1',.3+q,0,0);turn(b,'Spine2',.5+q,0,0);turn(b,'Neck',.55,0,0);turn(b,'Head',.6,.3*Math.sin(T*.21+p.id),0);const e=b.rest.pel;arm(b,'L',.3,e+.02,.12,1,.2,-.2);if(p.id%2)arm(b,'R',-.3,e+.02,.12,-1,.2,-.2);else arm(b,'R',-.05,e+.2,.27,-1,.3,0)}
function newPed(far){if(shoreCount()<(TOUCH?5:8)){const p=newShore(far);if(p)return p}for(let k=0;k<50;k++){const b=pick(BLKS),c=corner(b[0],b[1],R()<.5?1:-1,R()<.5?1:-1),n=R()<.5?{...c,...corner(c.i,c.j,-c.a,c.b)}:corner(c.i,c.j,c.a,-c.b),t=R(),x=lerp(c.x,n.x,t),z=lerp(c.z,n.z,t);if(far&&nearP(x,z)<55||nearT(x,z)>190)continue;const p=addPed(x,z,pick(PF));p.tg=n;return p}}
function slide(p,r){for(const s of near(p.x,p.z)){const qx=clamp(p.x,s.x0,s.x1),qz=clamp(p.z,s.z0,s.z1),dx=p.x-qx,dz=p.z-qz,d=hyp(dx,dz);if(d>=r)continue;if(d<1e-4){const a=[p.x-s.x0,s.x1-p.x,p.z-s.z0,s.z1-p.z],m=a.indexOf(Math.min(...a));if(m==0)p.x=s.x0-r;else if(m==1)p.x=s.x1+r;else if(m==2)p.z=s.z0-r;else p.z=s.z1+r}else{p.x=qx+dx/d*r;p.z=qz+dz/d*r}}}
function downPose(p,dt){const b=p.b;if(p.tum&&p.y>0)p.tr=(p.tr||0)+p.tum*dt*3;else{p.tr=damp(wrap(p.tr||0),0,9,dt);p.tum=0}b.i.rotation.x=-PI/2*p.dn;b.i.rotation.z=p.tr;b.i.position.y=.13*p.dn}
function knock(p,vx,vz,mine=true){if(p.st=='lie'||p.st=='down'||p.st=='held'||p.st=='swim')return;p.st='down';p.t=3+R()*2;p.vx=vx;p.vz=vz;{const q=hyp(vx,vz),[v,n]=ear(p.x,p.z,60);p.vy=clamp(q*.36,1.6,7);p.tum=q>7?(R()<.5?1:-1)*(1.5+q*.25):0;play(q>7?'body':'punch'+(1+(R()*2|0)),v*clamp(.5+q*.06,0,1.3),.92+R()*.16,n);thump(v*.6,110,.16);ev('kn',p.id,Math.round(q))}p.h=Math.atan2(-vx,-vz);if(mine){crime(p.quit?0:p.cop?copN(1.5):.7,p.cop?'경찰을 때렸습니다':'사람을 다치게 했습니다');if(!p.cop&&R()<.5){const q=[p.x+R()-.5,p.z+R()-.5,1000*(1+Math.floor(R()*6))];addDrop(...q);ev('dr',...q)}scare(p.x,p.z,18)}}
function scare(x,z,r){for(const p of peds)if(!p.cop&&p.st=='walk'&&hyp(p.x-x,p.z-z)<r){p.st='flee';p.t=4+R()*4}}
const addDrop=(x,z,v)=>drop.push({x,z,v,t:20,m:coin(x,z)});const coinG=new THREE.BoxGeometry(.34,.04,.18),coinM=new THREE.MeshLambertMaterial({color:0x57a36b,emissive:0x1c4a2a});const drop=[];
function coin(x,z){const m=new THREE.Mesh(coinG,coinM);m.position.set(x,.5,z);scene.add(m);return m}
function pedStep(p,dt){if(!host())return netPed(p,dt);const P=foe(p.x,p.z),b=p.b,d0=hyp(p.x-P.x,p.z-P.z),far=hyp(p.x-camera.position.x,p.z-camera.position.z);const vis=far<105&&inView(p.x,1,p.z,2.4)||p.st=='held'&&far<60;b.g.visible=vis;b.g.matrixWorldAutoUpdate=vis;if(vis){const s=far<30;for(const k of b.sk)k.castShadow=s}let v=0;if(p.st=='held')return heldStep(p,dt);if(p.st=='swim')return swimStep(p,dt);if(p.st=='lie')return lieStep(p,dt);const X0=p.x,Z0=p.z;
 if(p.st=='down'){p.vy-=14*dt;const sea=p.fly&&wetAt(p.x,p.z);p.y=sea?p.y+p.vy*dt:Math.max(0,p.y+p.vy*dt);if(sea&&p.y+(p.gy||0)<-1.9)return splash(p);if(p.y<=0&&!sea&&p.fly){p.fly=0;const[v,n]=ear(p.x,p.z,60);play('body',v,1,n);thump(v*.7,90,.2)}if(p.y<=0){p.vx*=Math.exp(-6*dt);p.vz*=Math.exp(-6*dt)}p.x+=p.vx*dt;p.z+=p.vz*dt;if(!p.fly||p.y<.95&&!sea)slide(p,.35);p.t-=dt;p.dn=damp(p.dn||0,p.t<.6?0:1,p.t<.6?6:10,dt);downPose(p,dt);if(b.g.visible)animate(b,0,dt,0,false,p.dn);if(p.t<=0){p.st=p.cop?'cop':'flee';p.t=p.quit?14:6}}
 else if(p.stg>0){p.stg-=dt;const k=Math.exp(-7*(.75-p.stg)),w=Math.sin(Math.min(1,(.75-p.stg)*5)*PI/2)*clamp(p.stg*4,0,1);p.x+=p.px*k*dt;p.z+=p.pz*k*dt;slide(p,.35);b.i.rotation.x=-.12*w;b.i.rotation.z=.1*w*p.sd;if(b.g.visible)animate(b,hyp(p.px,p.pz)*k*.5,dt,[p.hk||7,clamp(1-p.stg/.75,0,1)]);if(p.stg<=0&&!p.cop){p.st='flee';p.t=5}}
 else{let tx,tz,run=0;
  if(p.st=='cop'){const c=p.cop,go=stars>0&&!P.car&&!P.ride&&!P.gone;if(go&&d0<60){tx=P.x;tz=P.z;run=5.8;if(esc>0)run=d0<9?0:2.4;if(d0<1.5)run=0}else if(cars.includes(c)&&!c.driver&&!c.dead){tx=c.x;tz=c.z;run=5;if(hyp(c.x-p.x,c.z-p.z)<2.6){c.driver=true;c.mode=stars?'chase':'traffic';c.out=null;rmPed(p);return}}else{p.st='walk';p.tg=corner(clamp(Math.round(p.x/S+1.5),I0,I1-1),clamp(Math.round(p.z/S+1.5),J0,J1-1),1,1);p.gone=1;return}}
  else if(p.st=='flee'){p.t-=dt;const q=d0||1;tx=p.x+(p.x-P.x)/q*5;tz=p.z+(p.z-P.z)/q*5;run=5;if(p.t<=0&&d0>12){p.st='walk';const i=clamp(Math.round(p.x/S+1.5),I0,I1-1),j=clamp(Math.round(p.z/S+1.5),J0,J1-1);p.tg=corner(i,j,p.x>(i-1.5)*S?1:-1,p.z>(j-1.5)*S?1:-1);p.stk=0}}
  else if(p.st=='stand'){tx=p.x;tz=p.z}else if(p.isl){if(!p.tg?.isl||hyp(p.tg.x-p.x,p.tg.z-p.z)<1||p.stk>1.5){p.tg=stepTo(p.x,p.z,p.isl);p.stk=0}tx=p.tg.x;tz=p.tg.z;run=p.v}
  else{const g=p.tg;tx=g.x;tz=g.z;run=p.v;if(g.sea!=null){if(hyp(tx-p.x,tz-p.z)<1)p.tg=shore(g.sea,g.d)}else if(hyp(tx-p.x,tz-p.z)<.8){let n;if(p.cr){p.cr=null}if(R()<.35){const ax=R()<.5,ni=g.i+(ax?g.a:0),nj=g.j+(ax?0:g.b);if(ni>=I0&&ni<I1&&nj>=J0&&nj<J1){n=ax?corner(ni,nj,-g.a,g.b):corner(ni,nj,g.a,-g.b);p.cr=ax?'x':'z';p.wait=1}}p.tg=n||(R()<.5?corner(g.i,g.j,-g.a,g.b):corner(g.i,g.j,g.a,-g.b))}
   if(p.cr&&p.wait){if(sig[p.cr]=='g'&&sigT%12<5)p.wait=0;else run=0}}
  const dx=tx-p.x,dz=tz-p.z,d=hyp(dx,dz);if(run&&d>.1){p.h+=wrap(Math.atan2(dx,dz)-p.h)*Math.min(1,dt*9);const ox=p.x,oz=p.z;p.x+=Math.sin(p.h)*run*dt;p.z+=Math.cos(p.h)*run*dt;slide(p,.32);v=run;if(hyp(p.x-ox,p.z-oz)<run*dt*.3)p.stk+=dt;else p.stk=Math.max(0,p.stk-dt)}
  if(p.stk>2&&!p.cop){if(d0>50){rmPed(p);if(!p.gone)newPed(true);return}p.st='flee';p.t=.8;p.stk=1}
  if(p.gone&&d0>60){rmPed(p);return}
  b.i.rotation.x=damp(b.i.rotation.x,0,10,dt);b.i.rotation.z=damp(b.i.rotation.z,0,10,dt);b.i.position.y=damp(b.i.position.y,0,10,dt);b.skip=far>60?3:far>32?1:0;b.blob.visible=true;if(b.g.visible)animate(b,v,dt)}
 if(!p.fly&&wetAt(p.x,p.z)){p.x=X0;p.z=Z0;if(p.st=='flee')p.t-=dt*2}{const g=gh(p.x,p.z),o=p.gy??g;if(p.fly){p.y+=o-g;p.gy=g}else p.gy=damp(o,g,15,dt)}b.g.position.set(p.x,p.y+p.gy,p.z);b.g.rotation.y=p.h;if(p.fly)p.b.blob.visible=false;
 if(p.st!='down')for(const c of cars){const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>9)continue;const s=Math.sin(c.h),k=Math.cos(c.h),a=dx*s+dz*k,l=-dx*k+dz*s,ha=c.t.L/2+.25,hl=c.t.w/2+.25;if(Math.abs(a)<ha&&Math.abs(l)<hl){const q=spd(c);if(q>3.5){if(c.own)tired(p,2);knock(p,c.vx*.85,c.vz*.85,!!c.own);if(q>7&&auth(c)){crash(c,p.x,p.z,-c.vx/q,-c.vz/q,Math.min(7.5,2.5+q*.14));if(isMe(c))feel(Math.min(9,q*.4))}}else{const sl=Math.sign(l)||1,o=(hl-Math.abs(l))*sl;p.x-=k*o;p.z+=s*o}if(p.st=='down')break}}}

/* ---------- 나 ---------- */
const P={x:0,z:0,y:0,vy:0,h:0,v:0,car:null,hp:100,mv:0,mt:0,q:0,me:-9,lm:0,lun:0,b:body(FIT.me),cool:0,gone:0,mx:0,mz:0,ride:null,rev:0,ko:0,in:null};
let money=+(localStorage.dn_money||0),prog=+(localStorage.dn_prog||0),shake=0;const save=()=>{try{localStorage.dn_money=money;localStorage.dn_prog=prog}catch(e){}};
function hurt(d){if(d<=0||P.gone)return;P.hp-=d;P.heal=6;if(P.hp<=0){P.hp=0;const h=isle(P.x);down(F.on?'쓰러졌습니다':h?'호텔로':'병원으로',h?places.호텔:places.병원,.1,1)}}
function down(txt,pl,rate,ko){P.gone=ko&&F.on?14:3.2;P.ko=ko&&F.on?1:0;P.rev=0;$('#big').classList.toggle('lo',!!P.ko);if(P.ride){P.ride=null;P.b.g.visible=true;slide(P,.35)}P.dest=pl;$('#big').textContent=txt;$('#big').style.opacity=1;const c=Math.min(money,Math.round(money*rate/100)*100);money-=c;save();if(mis&&!F.on)endMis(false);if(P.car)P.car.thr=0;P.fee=c}
function respawn(){if(P.car)leave(P.car);P.fw=null;P.in=null;P.b.g.visible=true;P.dn=0;P.b.i.rotation.x=P.b.i.position.y=0;P.x=P.dest.x;P.z=P.dest.z;P.y=0;P.hp=100;P.h=0;cam.yaw=0;bust=0;P.ko=0;if(!F.on){stars=0;heat=0}if(!F.on)for(const p of[...peds])if(p.cop)rmPed(p);if(!F.on)for(const c of[...cars])if(c.type=='police'&&c.mode!='park')rmCar(c);$('#big').style.opacity=0;say(P.fee?`${P.fee.toLocaleString()}원을 냈습니다`:'이번에는 공짜로 나왔습니다')}
const wl=d=>({x:-Math.cos(d),z:Math.sin(d)});
/* 차에서 손 떼기 */
function leave(c){P.car=null;c.thr=c.steer=c.hand=0;c.driver=false;c.mode='left';c.age=0;if(N.on&&!N.host){ev('out',c.id,...[c.x,c.z,c.h,c.vx,c.vz,c.hp].map(v=>Math.round(v*100)/100));c.n=null}c.own=0}
/* 관람차: 맨 아래 온 칸에 타고 한 바퀴 돌면 내린다 */
const onCab=q=>q.y>.1&&Math.abs(q.z-FW.z)<.6&&hyp(q.x-FW.x,0)<FW.r+1;
const atWheel=()=>!meCar()&&!P.in&&!P.fw&&hyp(P.x-FW.pl.x,P.z-FW.pl.z-1.3)<2.9;
function wheelOn(){if(stars){say('경찰이 쫓아와서 탈 수 없습니다');return}if(money<3000){say('돈이 모자랍니다. 관람차 3,000원');return}money-=3000;save();P.fw={k:cabLow(),t:0};P.mv=0;P.h=0;cam.yaw=PI;cam.pitch=.12;fade();ding([523,659,784]);say('관람차에 탔습니다. 한 바퀴 돌며 마을을 구경하세요',5)}
function wheelOff(){P.fw=null;P.b.g.visible=true;P.x=FW.out.x;P.z=FW.out.z+1;P.gy=.17;P.y=0;P.v=0;P.h=0;fade();say('관람차에서 내렸습니다')}
function wheelStep(dt){const w=P.fw,p=cabAt(w.k,T);w.t+=dt;P.x=p[0];P.z=p[2]-.15;P.gy=.17;P.y=Math.max(0,p[1]-2.01);P.v=P.mx=P.mz=0;P.wet=false;P.h=damp(P.h,P.h+wrap(cam.yaw-P.h),4,dt);P.b.g.position.set(P.x,P.gy+P.y,P.z);P.b.g.visible=false;if(w.t>FW.T*.97)wheelOff()}
function act(){if(P.gone||P.fall>0||P.hd)return;if(P.in)return actIn();if(P.fw)return wheelOff();const c0=meCar();if(c0){const c=c0;if(spd(c)>5&&!c.dead){say('속도를 줄이고 내리세요');return}if(c.t.boat){const s=Math.sin(c.h),k=Math.cos(c.h),[x,z,m]=[0,3,-3].map(o=>shoreAt(c.x+s*o,c.z+k*o)).sort((a,b)=>a[2]-b[2])[0];if(m<4){P.x=x;P.z=z;P.gy=gh(x,z)}else if(c.t.surf){P.x=c.x+1.2;P.z=c.z;P.gy=SEA-1.1}else if(c.dead){P.x=c.x+2.5;P.z=c.z}else{say('뭍이나 선착장에 가까이 대고 내리세요');return}P.b.g.rotation.set(0,c.h,0);P.b.i.rotation.set(0,0,0);P.wet=wetAt(P.x,P.z);if(c.t.surf&&P.car)rideEnd(c)}else for(const s of P.ride?[1,-1]:[-1,1]){const w=wl(c.h),q={x:c.x+w.x*s*1.6,z:c.z+w.z*s*1.6},o={...q};slide(q,.35);if(hyp(q.x-o.x,q.z-o.z)<.3||s==(P.ride?-1:1)){P.x=q.x;P.z=q.z;break}}P.h=c.h;P.y=0;if(P.car)leave(c);P.ride=null;P.b.g.visible=true;if(open(c))hit(.12,1500,.08);else play('door',.7);return}
 if(atBar())return drink();if(atWheel())return wheelOn();if(onStage()&&!nearCar()){P.dance=!P.dance;if(P.dance){P.h=0;say('훌라를 춥니다. 움직이면 멈춥니다');ding([523,659,784]);if(!P.b.lei)lei(P.b,1)}return}
 const dr=nearDoor();if(dr)return goIn(dr);const c=nearCar();if(!c)return;if(c==F.car){P.ride=c;P.b.g.visible=false;cam.free=0;if(!open(c))play('door',.8);say(`친구 ${nm(c)} 뒤에 탔습니다`.replace(/(차|보트|서핑보드) 뒤에/,'$1에'));return}
 if(host())take(c,P,1);else{c.own=2;ev('in',c.id)}
 P.car=c;c.driver=true;c.lay=0;c.thr=c.brk=c.steer=0;c.ai=null;P.b.g.visible=false;cam.free=0;if(!open(c))play('door',.8);if(c.type!='bike'&&!c.t.surf)play('start',.5,c.t.two?1.35:c.t.boat?.8:1.05,0,.25);if(c.t.surf&&!c.seen){c.seen=1;say('바다로 나가 파도가 오면 해변 쪽으로 돌아 타세요. 점프하고 돌면 돈을 더 받습니다',6)}else if(c.t.boat&&!c.t.surf&&!c.seen){c.seen=1;say(isle(c.x)?'서쪽으로 가면 동네입니다':'동쪽으로 쭉 가면 하와이입니다',4)}}
/* 해변 가게 */
const atBar=()=>!meCar()&&hyp(P.x-(BAR[0]-3.4),P.z-BAR[1])<2.6;let drT=-9;
function drink(){if(T-drT<1)return;drT=T;if(money<4000){say('돈이 모자랍니다. 과일 주스 4,000원');return}money-=4000;save();P.hp=Math.min(100,P.hp+45);say('시원한 과일 주스를 마셨습니다. 기운이 납니다');ding([659,784,988])}
const onStage=()=>!meCar()&&P.x>STAGE[0]&&P.x<STAGE[1]&&P.z>STAGE[2]&&P.z<STAGE[3];
const nm=c=>c.t.surf?'서핑보드':c.t.boat?'보트':c.type=='bike'?'자전거':c.type=='moto'?'오토바이':'차';
/* ---------- 가게 드나들기 ---------- */
/* 문은 가게 앞 유리 그림의 오른쪽에 있다 */
const DS=.3,doorOf=f=>f.kd==8?{x:f.x,z:f.z}:({x:f.x+f.nz*f.w*DS,z:f.z-f.nx*f.w*DS});
function nearDoor(){if(meCar()||P.in)return null;for(const f of fronts){if(Math.abs(P.x-f.x)>9||Math.abs(P.z-f.z)>9)continue;const d=doorOf(f),dx=P.x-d.x,dz=P.z-d.z,n=dx*f.nx+dz*f.nz,l=dx*f.nz-dz*f.nx;if(n>0&&n<1.7&&Math.abs(l)<1.2)return f}return null}
const fadeEl=$('#fade');function fade(){fadeEl.style.transition='none';fadeEl.style.opacity=1;fadeEl.offsetWidth;fadeEl.style.transition='opacity .45s';fadeEl.style.opacity=0}
function goIn(f){if(stars&&police.seen){say('경찰이 보고 있어서 들어갈 수 없습니다');return}const r=room(f.kd);P.in={r,f};P.x=r.door.x;P.z=r.door.z;P.y=0;P.v=0;P.mv=0;P.h=cam.yaw=0;cam.pitch=.14;cam.cd=1.2;fade();play('door',.7);say(r.K.rest?'하와이 호텔입니다. 계산대에서 방을 잡고 쉴 수 있습니다':`${r.K.n}에 들어왔습니다. 계산대에서 ${buyText(r.K)}`,4)}
function goOut(){const f=P.in.f,d=doorOf(f);P.in=null;P.x=d.x+f.nx*1.1;P.z=d.z+f.nz*1.1;P.v=0;P.h=cam.yaw=Math.atan2(f.nx,f.nz);cam.cd=1.2;fade();play('door',.7)}
/* 안에서 할 수 있는 일: 1 나가기, 2 사기 */
const inAct=()=>{const r=P.in.r;return hyp(P.x-r.door.x,P.z-r.door.z)<1.6?1:hyp(P.x-r.buy.x,P.z-r.buy.z)<1.7?2:0},inHint=()=>{const a=inAct(),k=TOUCH?'':'F  ';return a==1?k+'나가기':a==2?k+buyText(P.in.r.K)+' 사기':''};
let buyT=-9;
function actIn(){const a=inAct(),K=P.in.r.K;if(a==1)return goOut();if(a!=2||T-buyT<1.2)return;buyT=T;if(money<K.price){say(`돈이 모자랍니다. ${buyText(K)}`);return}
 if(K.cut){money-=K.price;save();if(stars){if(host())heat=stars=Math.max(0,stars-1);else ev('cut');say('머리 모양을 바꿨습니다. 별이 하나 줄었습니다')}else say('머리를 손질했습니다');ding([659,784]);return}
 if(P.hp>=100&&!K.rest){say('지금은 기운이 넘칩니다');return}money-=K.price;save();P.hp=Math.min(100,P.hp+K.heal);if(K.rest){fade();if(!P.b.lei)lei(P.b,0)}say(K.rest?'푹 쉬었습니다. 호텔에서 꽃목걸이를 걸어 주었습니다':`${K.item} 샀습니다. 기운이 납니다`,4);ding([659,784,988])}
/* 방장 쪽에서 차 주인을 바꾼다 */
function take(c,q,own){const had=c.driver,was=c.mode;if(had){const w=wl(c.h),p=addPed(c.x-w.x*1.7,c.z-w.z*1.7,c.type=='police'?FIT.cop:c.t.two?rfit(c):pick(PF),c.type=='police'?c:null);knock(p,-w.x*3,-w.z*3,false);p.t=2.2;if(c.type=='police')c.out=p}c.own=own;c.driver=true;c.lay=0;c.mode='me';c.ai=null;
 if(c.type=='police')crime(2,'경찰차를 훔쳤습니다');else if(had)crime(1,c.t.two?`남의 ${nm(c)}를 빼앗았습니다`:'남의 차를 빼앗았습니다');else if(was=='park'&&peds.some(p=>p.cop&&hyp(p.x-q.x,p.z-q.z)<25))crime(1,'경찰이 보고 있었습니다')}
function nearCar(){let b=null,m=3.4;for(const c of cars){if(c.dead||c.fire||c.run)continue;const s=Math.sin(c.h),k=Math.cos(c.h),dx=P.x-c.x,dz=P.z-c.z,a=clamp(dx*s+dz*k,-c.t.L/2,c.t.L/2),d=hyp(dx-s*a,dz-k*a)-(c.t.boat?1.7:0);if(d<m&&spd(c)<9){m=d;b=c}}return b}
/* 싸움: 잽, 훅, 앞차기, 돌려차기로 이어지고 달리거나 뛰면서 누르면 날아차기 */
const MV=[0,{d:.32,h:.3,r:1.9,f:4},{d:.4,h:.36,r:1.95,f:4.6},{d:.68,h:.4,r:2.35,f:9},{d:.92,h:.42,r:2.6,f:10.5},{d:.62,h:.12,r:1.9,f:12}];
const front=(x,z,m,w)=>{const dx=x-P.x,dz=z-P.z,d=hyp(dx,dz);return d<m&&(d<.5||Math.abs(wrap(Math.atan2(dx,dz)-P.h))<w)?d:0};
function punch(){if(P.fw||P.car||P.ride||P.gone||P.fall>0||P.wet)return;if(P.hd){if(P.hd==2)grab();return}if(P.mv){if(P.mt>MV[P.mv].d*.22)P.q=1;return}move(P.y>.15||inp.run&&P.v>4.6?5:T-P.me<.6?P.lm%4+1:1)}
function move(m){P.mv=m;P.mt=0;P.q=0;P.did=[];P.lm=m==5?0:m;let b,k=m==5?5:3.3;for(const p of peds){if(p.st=='down'||p.st=='stand'||p.st=='lie')continue;const d=front(p.x,p.z,k,d2(p)<1.7?2.4:1.2);if(d&&d<k){k=d;b=p}}if(b)P.h=Math.atan2(b.x-P.x,b.z-P.z);const t=MV[m].d*MV[m].h;P.lun=m==5?8:b?clamp((k-(m<3?.8:1))/t,0,7):m==3?2.2:1;if(m==5&&P.y<=.15){P.vy=3.7;P.y=.02}hit(m>2?.24:.16,m>2?950:1800,m>2?.17:.1)}
const d2=p=>hyp(p.x-P.x,p.z-P.z);
function moveStep(dt){const v=MV[P.mv],u0=P.mt/v.d;P.mt+=dt;const u=P.mt/v.d;if(P.mv==5?u>.12&&u<.85:u0<v.h&&u>=v.h)strike(P.mv);P.lun*=Math.exp(-(P.mv==5?1.4:u>v.h?14:0)*dt);if(u>=1){P.me=T;P.mv=0;if(P.q&&!P.gone)move(P.y>.15?5:P.lm%4+1)}}
function strike(m){const v=MV[m],H=host(),ok=k=>!P.did.includes(k)&&P.did.push(k);let n=0,best=0,bd=9;for(const p of peds){if(p.st=='down'||p.st=='stand'||p.st=='lie'||P.did.includes(p))continue;const d=m==4?(d2(p)<v.r?d2(p)+.01:0):front(p.x,p.z,v.r,1.25);if(!d)continue;if(m<4){if(d<bd){bd=d;best=p}}else if(ok(p)){smackAt(p,m,v);n++}}if(best&&ok(best)){smackAt(best,m,v);n++}
 if(n||m<3&&P.did.length)return;
 const ux=Math.sin(P.h),uz=Math.cos(P.h),fx=P.x+ux*1.15,fz=P.z+uz*1.15,r2=v=>Math.round(v*100)/100;
 for(const c of cars){const dx=fx-c.x,dz=fz-c.z;if(dx*dx+dz*dz>12)continue;const s=Math.sin(c.h),k=Math.cos(c.h),a=dx*s+dz*k,l=-dx*k+dz*s;if(Math.abs(a)<c.t.L/2+.35&&Math.abs(l)<c.t.w/2+.35&&ok(c)){const i=m<3?2:m==3?7:9.5;feel(m<3?3:i,-ux*.2,-uz*.2);if(m<3)play('bump'+m,.6,1.5);else if(H)kickCar(c,fx,fz,ux,uz,i);else ev('kc',c.id,r2(fx),r2(fz),r2(ux),r2(uz),i);return}}
 if(m<3)return;
 for(const p of props){if(p.down||p.kind=='lamp'||p.kind=='ubox'||p.kind=='hydrant'||!front(p.x,p.z,2.1,1.1)||!ok(p))continue;const f=m==3?7:9;knockProp(p,ux*f,uz*f);ev('pr',p.n,r2(ux*f),r2(uz*f));feel(6.5,-ux*.2,-uz*.2);return}
 const g=fronts.find(f=>f.nx*ux+f.nz*uz<-.5&&Math.abs((fx-f.x)*f.nz-(fz-f.z)*f.nx)<f.w/2&&Math.abs((fx-f.x)*f.nx+(fz-f.z)*f.nz)<.75);if(g&&ok(g)){wallHit(fx,fz,g.nx,g.nz,9);feel(9,-ux*.3,-uz*.3);crime(.5,'가게 유리를 깼습니다')}}
function kickCar(c,x,z,ux,uz,i){hurtCar(c,i,x,z,ux,uz);c.vx+=ux*i*.16;c.vz+=uz*i*.16;if(c.driver&&!c.own){c.honk=1.2;crime(.5,'차를 발로 찼습니다')}}
function smackAt(p,m,v){const d=d2(p)||1,ux=(p.x-P.x)/d,uz=(p.z-P.z)/d,r2=v=>Math.round(v*100)/100;feel([0,6.6,8.5,11,16,17][m],-ux*.3,-uz*.3);if(host())smack(p,ux*v.f,uz*v.f,m);else{ev('pu',p.id,r2(ux*v.f),r2(uz*v.f),m);play(m>2?'body':'punch'+m,1);thump(m>2?.9:.6,110,.16)}const y=m==1||m==2?1.5:1.15;for(let i=0;i<(m>2?9:5);i++)puff(p.x-ux*.35,y,p.z-uz*.35,R()*3-1.5,R()*2,R()*3-1.5,.25,m>2?.2:.12,.34,[.95,.92,.86],.5)}
/* 가벼운 주먹은 비틀거리게 하고, 차기나 여러 번 맞으면 나가떨어진다 */
function smack(p,vx,vz,m){if(p.st=='down'||p.st=='held'||p.st=='swim')return;p.dz=T-(p.dt||-9)<3?(p.dz||0)+1:1;p.dt=T;if(tired(p,m>2?2:1))vx*=1.1;if(m>2||p.dz>3){p.dz=0;p.stg=0;b0(p);knock(p,vx,vz);return}p.stg=.75;p.hk=m==1?7:8;p.px=vx*.5;p.pz=vz*.5;p.sd=m==1?1:-1;p.h=Math.atan2(-vx,-vz);const[v,n]=ear(p.x,p.z,60);play('punch'+m,v,.95+R()*.12,n);thump(v*.5,120,.14);ev('kn',p.id,Math.round(hyp(vx,vz)));crime(p.quit?0:p.cop?copN(.5):.12,p.cop?'경찰을 때렸습니다':'사람을 때렸습니다');scare(p.x,p.z,12)}
const b0=p=>{p.b.i.rotation.z=0};
/* ---------- 붙잡아 들어 메고 던지기 ----------
   hd: 1 잡아서 들기, 2 메고 걷기, 3 던지기. 방장이 사람을 움직이고, 두 화면이 저마다 자세를 그린다 */
P.hd=0;P.ht=0;P.hp_=null;
const canGrab=()=>{if(P.wet||meCar()||P.gone||P.fall>0||P.mv||P.in||P.hd||P.y>.1)return null;let b=null,m=2;for(const p of peds){if(p.st=='down'||p.st=='held'||p.st=='swim'||p.st=='stand'||p.st=='lie')continue;const d=front(p.x,p.z,2,1.15);if(d&&d<m){m=d;b=p}}return b};
function grab(){if(P.fw)return;if(P.hd==2){P.hd=3;P.ht=0;hit(.2,900,.2);return}const p=canGrab();if(!p)return;P.hd=1;P.ht=0;P.hold=p;P.h=Math.atan2(p.x-P.x,p.z-P.z);hit(.2,1400,.12);if(host())take2(p,P);else ev('gb',p.id)}
function take2(p,q){if(p.st=='held'||p.st=='down'||p.st=='swim')return;p.st='held';p.by=q;p.stg=0;p.b.i.rotation.set(0,0,0);p.dn=0;const c=p.cop;crime(p.quit?0:c?copN(1):.4,c?'경찰을 붙잡았습니다':'사람을 붙잡았습니다');scare(p.x,p.z,12)}
/* 놓기. 던지면 앞으로 날아간다 */
function release(p,q,x,z,h,vx,vz,vy){p.by=null;p.x=x;p.z=z;p.gy=q.gy||0;p.y=1.25;p.st='down';p.t=3+R();p.vx=vx;p.vz=vz;p.vy=vy;p.fly=1;p.dn=1;p.tr=0;p.tum=(R()<.5?1:-1)*1.6;p.h=h+PI;p.b.b.Pelvis.position.x=p.b.px;p.b.b.Pelvis.position.z=p.b.pz;p.b.i.position.set(0,0,0);tired(p,4);const[v,n]=ear(x,z,60);play('punch2',v*.7,.7,n)}
function letGo(vf,vy){const p=P.hold;P.hold=null;if(!p||!peds.includes(p))return;const s=Math.sin(P.h),c=Math.cos(P.h),a=[P.x+s*.75,P.z+c*.75,P.h,s*vf+P.mx*.5,c*vf+P.mz*.5,vy];if(host())release(p,P,...a);else{ev('th',p.id,...a.map(v=>Math.round(v*100)/100));/* 방장 대답이 올 때까지 손님 화면에서 먼저 날린다 */p.lf={vx:a[3],vz:a[4],vy:a[5],t:0};p.x=a[0];p.z=a[1];p.y=1.25;p.h=a[2]+PI;p.dn=1;p.b.i.position.set(0,0,0);p.b.b.Pelvis.position.x=p.b.px;p.b.b.Pelvis.position.z=p.b.pz}}
function holdStep(dt){if(!P.hd)return;P.ht+=dt;if(P.hold&&!peds.includes(P.hold))P.hold=null;if(P.gone||P.fall>0||P.wet||meCar()||!P.hold&&P.hd<3){if(P.hold)letGo(1,1);P.hd=0;return}
 if(P.hd==1&&P.ht>=T_LIFT){P.hd=2;P.ht=0}else if(P.hd==3){if(P.hold&&P.ht>=T_THROW*REL){letGo(7.6,3.9);feel(5,0,0)}if(P.ht>=T_THROW)P.hd=0}}
const holder=p=>p.by||(P.hold==p?P:F);
function heldStep(p,dt){const q=holder(p),me=q==P,ph=me?P.hd:F.hd,t=me?P.ht:F.ht;if(!q||host()&&(me?!P.hd:q.gone||!F.on||F.hd==0&&(p.lost=(p.lost||0)+dt)>1.2)){p.lost=0;release(p,q,p.x,p.z,p.h,0,0,.5);return}if(ph)p.lost=0;p.x=q.x;p.z=q.z;p.y=0;p.h=q.h+PI;if(!p.b.g.visible)return;p.b.skip=0;animate(p.b,0,dt);held(p.b,q,q.h,ph||2,t||0,T+p.id)}
/* 물에 빠짐 → 헤엄 → 난간을 넘어 올라옴 */
function splash(p){p.st='swim';p.fly=0;p.t=7+R()*4;p.y=-3.15;p.dn=0;p.tr=0;p.b.i.rotation.set(0,0,0);p.b.i.position.set(0,0,0);p.h=Math.atan2(p.vx,p.vz);splashFx(p.x,p.z);ev('sp',Math.round(p.x*10)/10,Math.round(p.z*10)/10)}
function splashFx(x,z){const[v,n]=ear(x,z,70);hit(v*1.5,2600,.7);thump(v,70,.35);for(let i=0;i<46;i++){const a=R()*6.28,q=R()*2.6;puff(x+Math.cos(a)*.3,-2,z+Math.sin(a)*.3,Math.cos(a)*q,3+R()*5.5,Math.sin(a)*q,.8+R()*.7,.16,.5,[.86,.95,.97],.8,11)}for(let i=0;i<16;i++){const a=i/16*6.28;puff(x+Math.cos(a)*.5,-2.1,z+Math.sin(a)*.5,Math.cos(a)*2.2,.3,Math.sin(a)*2.2,1.5,.5,1.8,[.85,.95,.95],.45)}}
function swimStep(p,dt){const b=p.b;p.t-=dt;if(p.x>161.5&&(p.x>200||Math.abs(p.z)<9)){const[sx,sz]=shoreAt(p.x,p.z),a=Math.atan2(sx-p.x,sz-p.z);if(p.t<4){p.h+=wrap(a-p.h)*Math.min(1,dt*3);p.x+=Math.sin(a)*dt*1.4;p.z+=Math.cos(a)*dt*1.4;if(dry(p.x,p.z)||p.t<=0){p.x=sx;p.z=sz;p.gy=gh(sx,sz);p.y=0;p.st='down';p.t=1.1;p.vx=p.vz=p.vy=0;p.dn=1;p.isl=isle(sx)?1:0;p.tg=p.isl?stepTo(sx,sz):shore(0,1);b.blob.visible=true;return}}p.y=SEA-.95+Math.sin(T*2+p.id)*.06}else swimTown(p,dt);swimPose(p,dt)}
function swimTown(p,dt){const b=p.b;const W=[['x',-1,EX0-1],['x',1,162.2],['z',-1,EZ0-1],['z',1,162.2]].sort((a,b)=>b[1]*(p[b[0]]-b[2])-a[1]*(p[a[0]]-a[2]))[0],ax=W[0],s=W[1],k=p.t<3?-1:.35,o=ax=='x'?'z':'x';p[ax]+=s*k*dt*.8;if(s*(p[ax]-W[2])<0)p[ax]=W[2];if(p.t<3)p.h+=wrap(Math.atan2(ax=='x'?-s:0,ax=='z'?-s:0)-p.h)*Math.min(1,dt*3);p.y=-3.15+Math.sin(T*2+p.id)*.06;if(R()<dt*5)puff(p.x+R()-.5,-2.1,p.z+R()-.5,0,.5,0,.8,.3,.8,[.85,.95,.95],.4);
 if(p.t<=0){p[ax]=W[2]-s*2.6;p[o]=clamp(p[o],o=='x'?EX0+3:EZ0+3,158);p.y=0;p.st='down';p.t=1.1;p.vx=p.vz=p.vy=0;p.dn=1;p.tg=shore(0,1);b.blob.visible=true;for(let i=0;i<14;i++)puff(p.x+R()-.5,1,p.z+R()-.5,R()*2-1,R()*2,R()*2-1,.7,.08,.05,[.8,.93,1],.7,9)}}
function swimPose(p,dt){const b=p.b;b.g.position.set(p.x,p.y,p.z);b.g.rotation.set(0,p.h,0);if(b.g.visible){b.skip=0;animate(b,0,dt);if(p.st=='swim')swim(b,T+p.id)}}
const inp={x:0,y:0,run:0,jump:0,gas:0,brake:0,hand:0,horn:0},keys={};
function readInput(){const k=c=>keys[c]?1:0;inp.x=clamp(k('KeyD')+k('ArrowRight')-k('KeyA')-k('ArrowLeft')+tc.x,-1,1);inp.y=clamp(k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown')+tc.y,-1,1);inp.run=k('ShiftLeft')||k('ShiftRight')||(tc.a1&&!P.car);inp.jump=k('Space')||(tc.a3&&!P.car);inp.hand=k('Space')||(P.car&&tc.a3);inp.gas=k('KeyW')||k('ArrowUp')||(P.car&&tc.a1);inp.brake=k('KeyS')||k('ArrowDown')||(P.car&&tc.a2);inp.horn=k('KeyH')}
/* 뛸 때 몸 기울기: 도는 쪽으로 눕고, 속도를 올리면 앞으로 숙인다 */
function sway(q,v,dt){const y=wrap(q.h-(q.lh2??q.h))/Math.max(dt,.004);q.lh2=q.h;q.sw=damp(q.sw||0,-clamp(y*v*.012,-.24,.24),7,dt);if(q.mv||q.y>.1)return;q.b.i.rotation.z=q.sw}
function meStep(dt){if(P.gone||P.car||P.ride||P.fall>0)P.mv=0;holdStep(dt);if(P.mv)moveStep(dt);P.heal=(P.heal||0)-dt;if(P.heal<0&&P.hp<100&&!P.gone)P.hp=Math.min(100,P.hp+3*dt);
 if(P.gone){if(P.ko){const near=F.on&&!F.gone&&!F.car&&!F.ride&&hyp(F.x-P.x,F.z-P.z)<2.6;P.rev=near?P.rev+dt:0;if(P.rev>2.2){P.gone=0;P.ko=0;P.hp=55;$('#big').style.opacity=0;say('친구가 일으켜 주었습니다');return}}P.gone-=dt;if(P.gone<=0){P.gone=0;respawn()}if(!P.car)(P.y=Math.max(0,P.y-5*dt),P.b.g.position.set(P.x,P.y+(P.gy||0),P.z),P.b.g.rotation.set(0,P.h,0),P.dn=damp(P.dn||0,P.hp<=0?1:0,6,dt),P.b.i.rotation.x=-PI/2*P.dn,P.b.i.position.y=.13*P.dn,animate(P.b,0,dt,0,false,P.dn));if(P.car){P.car.thr=0;P.car.brk=1;P.x=P.car.x;P.z=P.car.z}return}
 if(P.fall>0)return fallStep(dt);if(P.fw)return wheelStep(dt);
 if(P.ride&&P.ride.t.two&&F.car!=P.ride){const c=P.ride;P.ride=null;P.b.g.visible=true;slide(P,.35);if(c.lay)toss(c,5,0,0)}
 if(P.ride){const c=P.ride;P.x=c.x;P.z=c.z;P.mx=c.vx;P.mz=c.vz;P.b.g.visible=false;if(c.dead||!cars.includes(c)){P.ride=null;P.b.g.visible=true;slide(P,.35)}return}
 if(P.b.i.rotation.x){P.dn=damp(P.dn||0,0,8,dt);if(P.dn<.02)P.dn=0;P.b.i.rotation.x=-PI/2*P.dn;P.b.i.position.y=.13*P.dn}
 if(P.car){const c=P.car,v=spd(c);c.thr=inp.gas?1:inp.brake?-1:0;c.brk=0;c.hand=inp.hand;const st=-inp.x;c.steer=damp(c.steer,st,st?6:10,dt);P.x=c.x;P.z=c.z;P.mx=c.vx;P.mz=c.vz;if(c.fire&&!c.warn){c.warn=1;say(nm(c)+'에 불이 났습니다! 빨리 내리세요')}if(c.dead)act();return}
 const f=cam.yaw,fx=Math.sin(f),fz=Math.cos(f);let dx=fx*inp.y-fz*inp.x,dz=fz*inp.y+fx*inp.x;const m=P.mv||P.hd==1||P.hd==3?0:Math.min(1,hyp(dx,dz)),w=m*(P.wet?inp.run?3:2:P.hd?inp.run?3.4:2.2:inp.run?7:m<.6?2.6:3.6);P.v=damp(P.v,w,10,dt);if(m>.05)P.h+=wrap(Math.atan2(dx,dz)-P.h)*Math.min(1,dt*12);const mv=P.v<.05?0:P.v;const gv=mv+(P.mv?P.lun:0);P.mx=Math.sin(P.h)*gv;P.mz=Math.cos(P.h)*gv;P.x+=P.mx*dt;P.z+=P.mz*dt;
 if(inp.jump&&P.y<=0&&!P.hd&&!P.wet){P.vy=5;P.y=.01}P.vy-=14*dt;P.y=Math.max(0,P.y+P.vy*dt);if(P.y<=0)P.vy=0;slide(P,.35);
 for(const c of cars){const ox=P.x-c.x,oz=P.z-c.z;if(ox*ox+oz*oz>(c.t.boat?18:10)||c.t.boat&&!P.wet)continue;const s=Math.sin(c.h),k=Math.cos(c.h),a=ox*s+oz*k,l=-ox*k+oz*s,ha=c.t.L/2+.3,hl=c.t.w/2+.3;if(Math.abs(a)<ha&&Math.abs(l)<hl){const q=spd(c);if(q>4&&P.cool<=0){hurt(q*2.4);P.cool=1;play('body',1.1);feel(Math.min(14,q*1.2),c.vx/q*.5,c.vz/q*.5)}if(hl-Math.abs(l)<ha-Math.abs(a)){const o=(hl-Math.abs(l))*(Math.sign(l)||1);P.x-=k*o;P.z+=s*o}else{const o=(ha-Math.abs(a))*(Math.sign(a)||1);P.x+=s*o;P.z+=k*o}}}P.cool-=dt;
 footing(P,dt);islandMe(dt,m);P.b.g.position.set(P.x,P.y+P.gy,P.z);P.b.g.rotation.set(0,P.h,0);P.b.blob.visible=!P.wet;animate(P.b,P.wet?0:mv,dt,P.mv&&[P.mv,P.mt/MV[P.mv].d],P.y>.1);if(P.wet){P.b.i.rotation.z=0;swim(P.b,T*(1+mv*.25));if(mv>.5&&R()<dt*9)puff(P.x+R()-.5,SEA+.05,P.z+R()-.5,0,.6,0,.8,.3,.9,[.88,.96,.97],.4);return}if(P.dance)hula(P.b,T*BEAT);else if(P.hd)carry(P.b,P.hd,P.ht,mv);else sway(P,mv,dt);
 const st=Math.floor(P.b.ph*2);if(mv>1&&st!=P.st&&P.y<=0){P.st=st;hit(.05,900,.06)}}

/* 섬에서 일어나는 일: 첫 환영, 용암, 춤 그만두기 */
let lavaT=-9,helloT=0;function islandMe(dt,m){if(P.dance&&(m>.1||P.mv||P.hd||!onStage()||P.gone))P.dance=false;if(!isle(P.x)||P.z>300)return;if(!helloT&&!P.wet&&P.x<440){helloT=1;say('알로하! 하와이에 오신 것을 환영합니다. 화산, 폭포, 파도타기, 훌라 공연장을 찾아보세요',7);ding([523,659,784,1047])}
 const r=hyp(P.x-VOL.x,P.z-VOL.z);if(r<104&&P.y<.2&&!P.gone){const pit=r<9.6&&P.gy<LAVA+.3;if((pit||r>9&&lavaD(P.x,P.z)<.1)&&T-lavaT>.7){lavaT=T;hurt(pit?45:16);say('용암입니다! 뜨거워요');P.vy=5.2;P.y=.02;feel(6,0,0);hit(.6,2600,.5);for(let i=0;i<16;i++)puff(P.x+R()-.5,P.gy+.2,P.z+R()-.5,R()*3-1.5,2+R()*3,R()*3-1.5,.8,.12,.04,[1,.5,.1],1,8);for(let i=0;i<6;i++)puff(P.x,P.gy+.3,P.z,R()-.5,1.5,R()-.5,1.4,.5,1.8,[.7,.7,.7],.5)}}}
/* ---------- 다른 차 운전 ---------- */
const dirs=[[1,0],[-1,0],[0,1],[0,-1]],inG=(i,j)=>i>=I0&&j>=J0&&i<=I1&&j<=J1,rN=()=>[I0+Math.floor(R()*(I1-I0+1)),J0+Math.floor(R()*(J1-J0+1))];
function nextNode(f,t){const o=dirs.map(([a,b])=>[t[0]+a,t[1]+b]).filter(([a,b])=>inG(a,b)&&!(a==f[0]&&b==f[1]));return pick(o)}
function newTraffic(far){for(let k=0;k<40;k++){const a=rN(),d=pick(dirs),b=[a[0]+d[0],a[1]+d[1]];if(!inG(...b))continue;const al=16+R()*36,x=nodeX(a[0])+d[0]*al-d[1]*2.6,z=nodeX(a[1])+d[1]*al+d[0]*2.6;if(far&&nearP(x,z)<75||nearT(x,z)>215)continue;if(cars.some(c=>hyp(c.x-x,c.z-z)<9))continue;const c=addCar(pick(['sedan','sedan','mini','suv','suv','truck','van','taxi','taxi','moto','bike']),x,z,Math.atan2(d[0],d[1]));c.driver=true;c.mode='traffic';c.ai={f:a,t:b,n:nextNode(a,b)};c.cr=c.type=='bike'?4+R()*1.5:8.5+R()*3.5;return c}}
function steerTo(c,tx,tz){return clamp(wrap(Math.atan2(tx-c.x,tz-c.z)-c.h)*2.1,-1,1)}
function drive(c,want,dt){const v=c.vx*Math.sin(c.h)+c.vz*Math.cos(c.h);if(c.rev>0){c.rev-=dt;c.thr=-1;c.brk=0;c.steer=-c.steer0;return}const e=want-v;c.thr=e>0?clamp(e*.5,0,1):0;c.brk=e<-.6||want<.2?clamp(-e*.16+.1,0,1):0;if(want>1.5&&Math.abs(v)<.5)c.stuck+=dt;else c.stuck=Math.max(0,c.stuck-dt*2);if(c.stuck>2){c.stuck=0;c.rev=1.1+R()*.6;c.steer0=c.steer||.5;c.jam=(c.jam||0)+1}}
function traffic(c,dt){if(!c.ai){const g=(v,a,b)=>clamp(Math.round(v/S)+2,a,b);const s=Math.sin(c.h),k=Math.cos(c.h),d=Math.abs(s)>Math.abs(k)?[Math.sign(s),0]:[0,Math.sign(k)];let f=[g(c.x-d[0]*25,I0,I1),g(c.z-d[1]*25,J0,J1)],t=[f[0]+d[0],f[1]+d[1]];if(!inG(...t))[f,t]=[t,f];if(!inG(...f))return;c.ai={f,t,n:nextNode(f,t)};c.cr=10}
 const a=c.ai,A=[nodeX(a.f[0]),nodeX(a.f[1])],d=[a.t[0]-a.f[0],a.t[1]-a.f[1]],al=(c.x-A[0])*d[0]+(c.z-A[1])*d[1],rem=S-al,v=spd(c);let want=c.cr;const nd=[a.n[0]-a.t[0],a.n[1]-a.t[1]],turn=nd[0]!=d[0]||nd[1]!=d[1];if(turn&&rem<24)want=Math.min(want,5.5);
 if(al>2&&al<14&&c.ai.tn)want=Math.min(want,6);
 const sg=c.run?'g':sig[d[0]?'x':'z'];if(rem>12&&rem<40&&(sg=='r'||(sg=='y'&&rem>18)))want=Math.min(want,Math.sqrt(Math.max(0,rem-14.5)*7));
 if(rem<9){c.ai={f:a.t,t:a.n,n:nextNode(a.t,a.n),tn:turn};return traffic2(c,want,dt)}
 const la=Math.max(al+6+v*.55,c.ai.tn?10:0);c.steer=damp(c.steer,steerTo(c,A[0]+d[0]*la-d[1]*2.6,A[1]+d[1]*la+d[0]*2.6),9,dt);traffic2(c,want,dt)}
function traffic2(c,want,dt){const s=Math.sin(c.h),k=Math.cos(c.h),v=spd(c),rg=7+v*1.3;let me=false,bl=false;if(c.ign>0)c.ign-=dt;else if(!c.run){const chk=(x,z,w,m)=>{const dx=x-c.x,dz=z-c.z,a=dx*s+dz*k;if(a>0&&a<rg&&Math.abs(-dx*k+dz*s)<w){const q=Math.max(0,(a-m)*1.1);if(q<want){want=q;bl=true;return true}}return false};
  for(const o of cars)if(o!=c&&chk(o.x,o.z,1.75,c.t.L/2+o.t.L/2+1.1)&&o.own)me=true;for(const p of peds)if(p.st!='down'||c.blk<3)chk(p.x,p.z,1.7,4);for(const q of who())if(!q.car&&!q.ride&&chk(q.x,q.z,1.7,4.2))me=true}
 if(bl&&want<1){c.blk+=dt;if(me&&c.blk>2.2&&c.blk<2.9)c.honk=.5;if(c.blk>9){c.blk=0;c.ign=2.5}}else c.blk=Math.max(0,c.blk-dt*3);drive(c,want,dt)}
function chase(c,dt){if(c.hp<42&&c.rammed&&stars){c.mode='left';c.driver=false;c.age=0;c.thr=0;return calm()}const P=foe(c.x,c.z);const d=hyp(c.x-P.x,c.z-P.z),vis=d<75&&sees(c,P),v=spd(c);let tx,tz,want;
 if(vis){const l=clamp(d/30,0,.8);tx=P.x+P.mx*l;tz=P.z+P.mz*l;const pv=hyp(P.mx,P.mz);if(P.car||P.ride){want=d>16?c.t.max*.75:pv+(stars>=3?9:3.5);if(pv<2&&d<9)want=0}else want=clamp((d-6)*1.7,0,24);if(esc>0)want=Math.min(want,clamp((d-18)*.9,0,14));c.nav=null;
  if(!P.car&&!P.ride&&(d<15||esc>0&&d<24)&&v<3.5&&!c.out&&stars){const w=wl(c.h),p=addPed(c.x-w.x*1.7,c.z-w.z*1.7,pick([FIT.cop,FIT.cop,FIT.cop2]),c);p.st='cop';p.h=c.h;c.out=p;c.driver=false;c.thr=0;c.steer=0;return}}
 else{const near1=()=>[clamp(Math.round(c.x/S)+2,I0,I1),clamp(Math.round(c.z/S)+2,J0,J1)];if(!c.nav)c.nav=near1();let nx=nodeX(c.nav[0]),nz=nodeX(c.nav[1]);if(hyp(c.x-nx,c.z-nz)<9){let b,m=1e9;for(const[a,e]of dirs){const q=[c.nav[0]+a,c.nav[1]+e];if(!inG(...q))continue;const w=hyp(nodeX(q[0])-P.x,nodeX(q[1])-P.z)+(c.pn&&q[0]==c.pn[0]&&q[1]==c.pn[1]?40:0)+R()*6;if(w<m){m=w;b=q}}c.pn=c.nav;c.nav=b;nx=nodeX(b[0]);nz=nodeX(b[1])}tx=nx;tz=nz;want=Math.min(22,5+hyp(c.x-nx,c.z-nz)*.45)}
 const an=Math.abs(wrap(Math.atan2(tx-c.x,tz-c.z)-c.h));if(an>.5)want=Math.min(want,lerp(13,6,clamp(an-.5,0,1)));c.steer=damp(c.steer,steerTo(c,tx,tz),10,dt);c.hand=0;drive(c,want,dt)}

/* ---------- 경찰 ---------- */
/* esc: 도망갈 시간. 쫓기기 시작하면 10초 동안은 경찰이 거리를 두고 잡지 않는다 */
const ESC=10;let esc=0,chased=false,stars=0,heat=0,unseen=0,bust=0,polT=0,lastCrime='';
function crime(n,why){if(!host()){ev('cm',n);return}if(P.gone&&!F.on)return;/* 섬에는 경찰이 없다 */if(isle((why=='친구가 사고를 냈습니다'?F:P).x))return;const b=stars;heat=Math.min(5,heat+n);stars=Math.max(stars,Math.min(5,Math.floor(heat+.01)));unseen=0;if(stars>b){say(why);ev('sa',why);ding([440,330])}}
/* 맞은 경찰: 주먹 하나, 발차기 둘로 세어 4가 되면 포기하고 달아난다. 한 명이 포기하면 별이 하나 줄고, 한동안 새 경찰이 오지 않는다 */
const TIRE=4,copN=n=>stars?0:n;
function tired(p,n){if(!p.cop)return false;p.hits=(p.hits||0)+n;if(p.hits<TIRE)return false;const c=p.cop;p.cop=null;p.quit=1;p.gone=1;p.t=14;if(p.st=='cop')p.st='flee';if(cars.includes(c)&&c.out==p){c.out=null;c.mode='left';c.age=0}calm();return true}
function calm(){heat=stars=Math.max(0,stars-1);police.rest=12;const t=stars?'경찰 한 명이 포기했습니다':'경찰이 모두 포기했습니다';if(!stars){for(const q of peds)if(q.cop)q.cop.leave=1}say(t);ev('sa',t);ding(stars?[523,659]:[523,659,784])}
let farT=0;function police(dt){const pc=cars.filter(c=>c.type=='police'&&(c.mode=='chase'||c.out));
 if(!stars){chased=false;esc=0}else if(!chased){chased=true;esc=ESC}else esc=Math.max(0,esc-dt);
 if(stars){let seen=false;for(const c of pc){const q=foe(c.x,c.z),d=hyp(c.x-q.x,c.z-q.z);if(!c.dead&&(d<22||(d<60&&sees(c,q)))){seen=true;break}}if(!seen)for(const p of peds)if(p.cop&&nearP(p.x,p.z)<30){seen=true;break}
  polT-=dt;if(police.rest>0)police.rest-=dt;else if(pc.length<[0,1,2,3,4,6][stars]&&polT<0){polT=1.6;for(let k=0;k<30;k++){const[i,j]=rN(),x=nodeX(i),z=nodeX(j),d=nearP(x,z);if(d<70||d>190||cars.some(c=>hyp(c.x-x,c.z-z)<8))continue;const c=addCar('police',x,z,Math.atan2(P.x-x,P.z-z));c.driver=true;c.mode='chase';break}}
  police.seen=seen;unseen=seen?0:unseen+dt;if(unseen>7+stars*2.5){stars=0;heat=0;say('경찰을 따돌렸습니다');ev('sa','경찰을 따돌렸습니다');ding([523,659,784])}
  /* 체포 */
  for(const q of who()){let g=false;const c0=q.car||q.ride;if(q.gone||esc>0);else if(!c0){for(const p of peds)if(p.cop&&p.st=='cop'&&!(p.stg>0)&&hyp(p.x-q.x,p.z-q.z)<1.7)g=true}else if(spd(c0)<2)for(const c of pc)if(!c.dead&&hyp(c.x-q.x,c.z-q.z)<8.5)g=true;const b=clamp((q==P?bust:F.bust)+(g?dt/(c0?4.5:3.5):-dt*1.5),0,1);if(q==P){bust=b;if(b>=1&&!P.gone){bust=0;esc=ESC+3.2;down('체포',places.경찰서,.1);P.hp=Math.max(P.hp,1)}}else{F.bust=b;if(b>=1){F.bust=0;esc=ESC+3.2;ev('bust')}}}
 }else{heat=Math.max(0,heat-dt*.04);bust=F.bust=0;for(const c of pc)if(!c.out){c.mode='traffic';c.ai=null;c.leave=1}}
 for(const c of[...cars]){if(c.t.boat){boatHome(c,dt);continue}if(c.own)continue;const d=nearP(c.x,c.z);if(c.leave&&c.mode=='traffic'&&d>70){if(stars){c.mode='chase';c.leave=0}else{rmCar(c);continue}}if(c.leave&&stars&&c.mode=='traffic'){c.mode='chase';c.leave=0}
  if(c.mode=='chase'&&c.jam>5&&d>45){rmCar(c);continue}
  if(c.out&&!peds.includes(c.out))c.out=null;if((c.mode=='wreck'||(c.mode=='left'&&c!=mis?.keep)||(c.mode=='chase'&&!c.driver&&!c.out))){c.age+=dt;if(c.age>40&&d>75){rmCar(c);continue}}
  if(c.mode=='traffic'&&c.jam>4&&d>60&&!c.run)rmCar(c)}
 const n=cars.filter(c=>c.mode=='traffic'&&!c.leave).length;for(const q of who())if(q.z<300){q.ox=q.x;q.oz=q.z}if(T-farT>.7){farT=T;for(const p of[...peds])if(!p.cop&&p.st=='walk'&&p!=mis?.ped&&nearT(p.x,p.z)>(p.isl==2?112:215)&&p.isl!=1)rmPed(p);for(const c of[...cars])if(c.mode=='traffic'&&!c.run&&!c.own&&!c.leave&&nearT(c.x,c.z)>240)rmCar(c);newVis();newVis()}if(n<(TOUCH?13:17))newTraffic(true);if(peds.filter(p=>!p.cop&&!p.isl).length<(TOUCH?26:36))newPed(true);
 /* 섬 사람은 누가 섬 가까이 있을 때만 */if(who().some(q=>q.x>IX-200)){if(peds.filter(p=>p.isl).length<(TOUCH?13:24))newIsle()}else for(const p of[...peds])if(p.isl&&nearP(p.x,p.z)>150)rmPed(p)}

/* ---------- 일거리 ---------- */
const mk=new THREE.Group();{const M=(o)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,...o});
 const ring=new THREE.Mesh(new THREE.PlaneGeometry(2.5,2.5),M({uniforms:{t:time},vertexShader:'varying vec2 u;void main(){u=uv*2.5-1.25;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'float rstep(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}varying vec2 u;uniform float t;void main(){float r=length(u);float a=smoothstep(.86,.92,r)*rstep(1.02,.97,r);float p=fract(t*.6);a+=.5*(1.-p)*rstep(.05,0.,abs(r-p*.9));a+=.12*step(r,.9);gl_FragColor=vec4(vec3(1.7,1.15,.12),a);}',polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}));ring.rotation.x=-PI/2;ring.position.y=.06;ring.renderOrder=3;
 const wall=new THREE.Mesh(new THREE.CylinderGeometry(.95,.95,1,40,1,true),M({vertexShader:'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float y;void main(){gl_FragColor=vec4(1.6,1.05,.12,pow(max(1.-y,0.),2.4)*.34);}'}));wall.scale.y=2.2;wall.position.y=1.15;
 const pin=new THREE.Mesh(new THREE.OctahedronGeometry(.42),new THREE.MeshBasicMaterial({color:new THREE.Color(1.9,1.2,.1)}));pin.scale.y=1.5;pin.position.y=3.1;mk.add(ring,wall,pin);mk.pin=pin;mk.rg=ring;mk.wl=wall}mk.visible=false;scene.add(mk);
const mks=[mk];for(let i=0;i<7;i++){const m=mk.clone();[m.rg,m.wl,m.pin]=m.children;m.visible=false;scene.add(m);mks.push(m)}
let mis=null,targets=[],offer=null;
const veh=q=>q.car||q.ride,atq=(q,p,r=4.2)=>!q.gone&&hyp(q.x-p.x,q.z-p.z)<r,still=q=>!veh(q)||spd(veh(q))<2.5,some=(p,r)=>who().some(q=>atq(q,p,r)&&still(q)),every=(p,r=7)=>who().every(q=>atq(q,p,r)&&still(q)),at=(p,r=4.2)=>atq(P,p,r);
function goal(t){mis.goal=t;say(t);ev('sa',t)}
const won=v=>`${v.toLocaleString()}원`;
/* 흩어진 곳을 모두 들르기: 둘이면 나눠서 */
function*visit(L,name){const n=L.length;targets=[...L];while(targets.length){yield()=>targets.some(p=>some(p));targets=targets.filter(p=>!some(p));ding([659,784]);ev('di',659,784);mis.goal=`${name} (${n-targets.length}/${n})`;if(mis.first){mis.first();mis.first=null}}}
const spots=(a,n)=>a.map(k=>places[k]).filter(Boolean).slice(0,n);
const taxi=(from,to,pay,sec)=>function*(){mis.need=1;const A=places[from],B=places[to];goal(`차를 타고 ${from} 앞 손님에게 가세요`);const p=addPed(A.x+1.5,A.z-3.5,pick(PF));p.st='stand';p.h=0;mis.ped=p;targets=[A];let c;yield()=>{const q=who().find(q=>q.car&&!q.car.t.two&&!q.car.t.boat&&atq(q,A,5)&&spd(q.car)<2);return c=q?.car};rmPed(p);mis.ped=null;play('door',.8);mis.keep=c;mis.need=2;mis.time=sec;targets=[B];goal(`손님을 ${to}까지 태워다 주세요`);if(c.own!=2)c.hp=Math.max(c.hp,70);yield()=>{if(c.hp<30||c.dead)return'fail';return hyp(c.x-B.x,c.z-B.z)<5.5&&spd(c)<2.5&&c.own};return pay};
const MIS=[
 {n:'치킨 배달',at:'치킨',*run(){const L=spots(['101동','꽃집','초등학교','105동','병원','경찰서','102동','차고'],F.on?8:4);mis.time=F.on?200:170;goal(F.on?`둘이 나눠서 치킨 ${L.length}마리를 배달하세요`:`치킨 ${L.length}마리를 배달하세요`);yield*visit(L,'치킨 배달');return 30000}},
 {n:'시장 심부름',at:'시장',*run(){const L=spots(['놀이공원','한옥마을','호수공원','공사장','축구장'],F.on?5:3);mis.time=F.on?210:190;goal(`시장 음식 ${L.length}개를 새 동네에 가져다주세요`);yield*visit(L,'시장 심부름');return 40000}},
 {n:'도망가는 차 세우기',at:'경찰서',*run(){mis.time=F.on?150:170;let b=[2,2],far=0;for(let i=I0;i<=I1;i++)for(let j=J0;j<=J1;j++){const d=nearP(nodeX(i),nodeX(j));if(d>far&&d<170){far=d;b=[i,j]}}const t=b[0]<I1?[b[0]+1,b[1]]:[b[0]-1,b[1]],d=t[0]-b[0],c=mis.keep=addCar('van',nodeX(b[0])+d*14,nodeX(b[1])+d*2.6,d>0?PI/2:-PI/2,'#f0f0ec');c.driver=true;c.mode='traffic';c.run=1;c.hp=F.on?130:100;c.ai={f:b,t,n:nextNode(b,t)};c.cr=F.on?15:13;targets=[c];mis.need=1;goal(F.on?'둘이 앞뒤로 막고 흰 승합차를 들이받아 세우세요':'흰 승합차를 들이받아 세우세요');yield()=>{c.jam=0;return c.hp<=0||c.dead};c.run=0;targets=[];return 50000}},
 {n:'급한 손님',at:'공원',*run(){mis.need=1;goal('차를 타고 공원 앞 손님에게 가세요');const p=addPed(places.공원.x+1.5,places.공원.z-3.5,PF[5]);p.st='stand';p.h=0;mis.ped=p;targets=[places.공원];let c;yield()=>{const q=who().find(q=>q.car&&!q.car.t.two&&atq(q,places.공원,5)&&spd(q.car)<2);return c=q?.car};rmPed(p);mis.ped=null;play('door',.8);mis.keep=c;mis.need=2;mis.time=80;const to={x:places.병원.x,z:places.병원.z+19.5};targets=[to];goal('병원까지 빨리 가세요. 차가 많이 부서지면 안 됩니다');if(c.own!=2)c.hp=Math.max(c.hp,70);yield()=>{if(c.hp<30||c.dead)return'fail';return hyp(c.x-to.x,c.z-to.z)<5.5&&spd(c)<2.5&&c.own};return 60000}},
 {n:'마을 한 바퀴 경주',at:'축구장',*run(){goal('차나 오토바이를 타세요');targets=[];yield()=>who().some(q=>veh(q)&&!veh(q).t.boat);const L=[[-1,3],[1,3],[3,4],[4,2],[3,0],[1,-1],[-1,0],[-2,1],[-2,3]];mis.time=150;for(let i=0;i<L.length;i++){const p={x:nodeX(L[i][0]),z:nodeX(L[i][1])};targets=[p];mis.goal=`마을 한 바퀴 경주 (${i+1}/${L.length})`;yield()=>who().some(q=>veh(q)&&atq(q,p,9));ding([659,880]);ev('di',659,880)}return 70000}},
 {n:'사장님 차 되찾기',at:'카페',*run(){const x=places['103동'],c=addCar('sports',x.x-9,x.z+9,PI/2,'#b5121b');c.mode='mission';mis.keep=c;targets=[c];goal('103동 옆에 있는 빨간 차를 되찾으세요');yield()=>c.dead?'fail':c.own;heat=3;stars=3;say('신고가 들어왔습니다!');ev('sa','신고가 들어왔습니다!');targets=F.on?[c]:[];mis.goal='경찰을 따돌리세요';yield()=>c.dead?'fail':stars==0;mis.need=2;targets=[places.차고];goal(F.on?'빨간 차를 차고로 가져가고, 둘 다 모이세요':'차고로 가져가세요');yield()=>c.dead?'fail':hyp(c.x-places.차고.x,c.z-places.차고.z)<6&&spd(c)<3&&every(places.차고,12);return 100000}},
 {n:'한옥마을 손님',at:'놀이공원',run:taxi('놀이공원','한옥마을',50000,75)},
 {n:'돈 가방 모으기',at:'약국',*run(){const L=spots(['103동','초등학교','공원','편의점','106동','국밥','병원'],F.on?7:4);mis.time=F.on?210:220;mis.first=()=>crime(2,'경찰이 알아챘습니다');goal(F.on?`둘이 흩어져서 돈 가방 ${L.length}개를 모으세요`:`돈 가방 ${L.length}개를 모으세요`);yield*visit(L,'돈 가방');targets=[places.차고];goal(F.on?'둘 다 차고로 돌아오세요':'차고로 돌아가세요');yield()=>every(places.차고,9);heat=0;stars=0;return 120000}},
 {n:'하와이 배달',at:'국밥',*run(){goal('동쪽 선착장으로 가서 보트를 타세요');targets=[{x:185,z:0,dock:1}];yield()=>who().some(q=>veh(q)?.t.boat);goal('하와이 해변 가게에 음식을 가져다주세요');targets=[{x:BAR[0]-3.6,z:BAR[1]}];yield()=>some(targets[0],3.4);targets=[places.국밥];goal('돈을 받았습니다. 보트를 타고 동네로 돌아오세요');yield()=>every(places.국밥,7);return 90000}},
 {n:'하와이 구경',at:'호텔',isl:1,*run(){const L=[{x:483,z:48.4},{x:FALL.px-FALL.pr-3.4,z:FALL.pz+4},{x:635,z:-27}];goal('하와이 명소 세 곳을 둘러보세요. 훌라 공연장, 무지개 폭포, 화산 꼭대기');yield*visit(L,'하와이 구경');targets=[places.호텔];goal('호텔로 돌아가면 선물이 있습니다');yield()=>some(places.호텔,4);for(const q of[P])if(!q.b.lei)lei(q.b,0);return 80000}}];
/* 섬에 있을 때는 섬 일거리, 마을에서는 차례대로 */
const SQ=MIS.map((m,i)=>i).filter(i=>!MIS[i].isl),TOUR=MIS.findIndex(m=>m.isl),oi=()=>{const q=host()?P:F;return isle(q.x)&&q.z<300?TOUR:SQ[prog%SQ.length]};
function startMis(i){mis={i,d:MIS[i],time:null,goal:''};ding([523,659]);ev('di',523,659);mis.g=MIS[i].run();mis.w=mis.g.next().value}
const endSay=(ok,n,v)=>{if(ok){money+=v;save();ding([523,659,784,1047]);say(`${n} 성공! ${won(v)}을 받았습니다`,5)}else if(!P.gone||F.on)say(`${n} 실패. 화살표를 따라가면 다시 할 수 있습니다`,4)};
function endMis(ok,v=0){const m=mis;mis=null;targets=[];if(m.ped)rmPed(m.ped);if(m.keep){m.keep.run=0;if(m.keep.mode=='mission')m.keep.mode='left'}if(ok&&m.i==SQ[prog%SQ.length])prog++;ev('en',ok?1:0,m.i,v);endSay(ok,m.d.n,v);save();wait=3}
let wait=0,garT=0;
function missions(dt){wait-=dt;if(host()){if(mis){if(mis.time!=null){mis.time-=dt;if(mis.time<=0)endMis(false)}if(mis&&F.on&&P.gone&&F.gone)endMis(false);if(mis){const r=mis.w();if(r=='fail')endMis(false);else if(r){const n=mis.g.next();if(n.done)endMis(true,n.value);else mis.w=n.value}}offer=null}
     else{const i=oi();offer=places[MIS[i].at]||places.치킨;if(wait<0&&some(offer,3.2)&&!stars)startMis(i)}}
 const L=mis?targets:offer?[offer]:[];mks.forEach((m,i)=>{const q=L[i];m.visible=!!q;if(!q)return;m.position.set(q.x,.02+(atSea(q.x,q.z)?gh(q.x,q.z):0),q.z);const r=mis?3.4:2.3;m.rg.scale.set(r,r,1);m.wl.scale.set(r,2.2,r);m.pin.rotation.y+=dt*2;m.pin.position.y=3.1+Math.sin(T*2.5)*.18});
 garT-=dt;if(P.car&&!P.car.run&&P.car!=mis?.keep&&garT<0&&at(places.차고,4)&&spd(P.car)<2&&!(mis&&targets.some(t=>hyp(t.x-places.차고.x,t.z-places.차고.z)<2))){garT=12;const c=P.car;if(police.seen&&stars)say('경찰이 보고 있어서 문을 안 열어 줍니다');else if(c.hp>95&&!stars&&!c.log.length)say('고칠 데가 없습니다');else if(money<10000)say('수리비 10,000원이 모자랍니다');else{money-=10000;save();const k=c.type=='police'?c.color:pick(CARCOL.concat('#e0a526','#2a7f86'));fixCar(c,k);ev('fx',c.id,k);if(host())stars=heat=0;say('차를 고치고 새로 칠했습니다');ding([392,523,659])}}
 for(let i=drop.length-1;i>=0;i--){const q=drop[i];q.t-=dt;q.m.position.set(q.x,gh(q.x,q.z)+.45+Math.sin(q.t*4)*.08,q.z);q.m.rotation.y+=dt*3;if(!veh(P)&&at(q,1.1)){money+=q.v;save();say(`${won(q.v)}을 주웠습니다`);ding([988,1319]);q.t=0}if(q.t<=0){scene.remove(q.m);drop.splice(i,1)}}}
function fixCar(c,k){carFix(c);c.log=[];c.hp=100;c.fire=0;c.warn=0;carPaint(c,k)}

/* ---------- 길 안내: 지금 갈 곳을 고르고 화살표로 이끈다 ---------- */
/* 바다를 건너는 길: 선착장에서 선착장으로 */
function seaRoute(ax,az,bx,bz,h){const A=atSea(ax,az),B=atSea(bx,bz);if(!A&&!B)return route(ax,az,bx,bz,h);const foot=!meCar()&&!P.wet,p=[];
 if(!A)p.push(...route(ax,az,157,0,h),[163,0],[178,0]);else{p.push([ax,az]);if(isle(ax)&&foot&&!isle(bx)){if(ax>410)p.push([410,0]);if(ax>388)p.push([385,0])}}
 if(isle(ax)&&isle(bx));else if(isle(bx)){if(ax<372){p.push([Math.max(ax,204),A&&ax>204?az:-6]);p.push([370,-6])}p.push([386,0],[410,0])}
 else if(!B){if(ax>206)p.push([204,6]);if(ax>180)p.push([178,0]);if(ax>164)p.push([163,0]);const r=route(157,0,bx,bz);p.push(...r);return p}
 p.push([bx,bz]);return p}
const way={t:0,to:null,path:null,L:0,tag:'',told:null};
function freeCar(){let b=null,m=1e9;for(const c of cars){if(c.dead||c.fire||c.run||c.own||c.driver||open(c)||c.mode=='mission'||c.hp<30)continue;const d=hyp(c.x-P.x,c.z-P.z)+(c.type=='police'?60:0);if(d<m){m=d;b=c}}return b}
function guide(dt){way.t-=dt;const V=meCar();if(way.t<=0){way.t=.12;let L=mis?targets:offer&&!stars?[offer]:[];way.tag='';if(mis&&!V&&L.length){const k=mis.need==2?mis.keep&&!mis.keep.own?mis.keep:null:mis.need==1?freeCar():null;if(k){L=[k];way.tag='차 타기'}else if(mis.need!=1&&mis.keep&&!mis.keep.own&&L.some(t=>hyp(t.x-mis.keep.x,t.z-mis.keep.z)<1))way.tag='차 타기'}
  let to=null,best=1e9,path;const h=V&&V==P.car?V.h:null;for(const t of P.gone||P.ride||P.in?[]:L){const p=seaRoute(P.x,P.z,t.x,t.z,h),l=pathLen(p)*(t==way.to||way.to&&hyp(t.x-way.to.x,t.z-way.to.z)<1?.82:1);if(l<best){best=l;to=t;path=p}}way.to=to;way.path=path;way.L=to?pathLen(path):0;
  if(to&&mis&&!V&&way.L>90&&way.told!=mis.d){way.told=mis.d;if(!way.tag)setTimeout(()=>{if(mis&&!meCar())say('멀면 길가의 차를 타고 가세요',4)},3500)}}
 if(!way.to||!way.path)hideGuide();else{way.path[0]=[P.x,P.z];way.path[way.path.length-1]=[way.to.x,way.to.z];showGuide(way.path,P.x,(V?V.g.position.y:P.y+(P.gy||0)),P.z,!!V,dt,land.y,cam.yaw)}}
const we=$('#way'),wi=$('#way i'),wt=$('#way b'),wv=new THREE.Vector3;
function wayHud(){const t=way.to,d=t?hyp(t.x-P.x,t.z-P.z):0,V=meCar();tog(we,!t);if(!t)return;wv.set(t.x,(way.tag?2.1:3.7)+(atSea(t.x,t.z)?gh(t.x,t.z):0),t.z).applyMatrix4(camera.matrixWorldInverse);const back=wv.z>-.5;wv.applyMatrix4(camera.projectionMatrix);let x=back?-wv.x:wv.x,y=back?-Math.abs(wv.y)-1:wv.y;const X=clamp(1-(TOUCH?420:340)/view.w,.35,.8),Y0=-.2,Y1=.6,out=back||Math.abs(x)>X||y<-.9||y>.9;
 if(out){const a=Math.atan2(y-.15,x),k=Math.min(X/Math.max(1e-3,Math.abs(Math.cos(a))),(Math.sin(a)>0?Y1-.15:.15-Y0)/Math.max(1e-3,Math.abs(Math.sin(a))));x=Math.cos(a)*k;y=.15+Math.sin(a)*k;wi.style.transform=`rotate(${-a-PI/2}rad)`}else{y=clamp(y,Y0,Y1+.1);wi.style.transform=''}
 we.style.transform=`translate(${((x*.5+.5)*view.w).toFixed(1)}px,${((.5-y*.5)*view.h).toFixed(1)}px) translate(-50%,-100%)`;const stopIt=V&&!way.tag&&d<9&&spd(V)>2.5&&!(t.vx!=null&&mis?.need==1);set(wt,stopIt?'멈추세요':(way.tag?way.tag+' ':'')+Math.max(1,Math.round(way.L<30?d:way.L))+'m')}

/* ---------- 둘이 하기: 주고받기 ---------- */
const q5=v=>Math.round(v*50),u5=v=>(+v||0)/50,TYL=Object.keys(TY),qh=h=>Math.round(wrap(h)*1000),num=(v,a,b,d=0)=>{v=+v;return Number.isFinite(v)?clamp(v,a,b):d},hex=k=>/^#[0-9a-f]{6}$/i.test(k)?k:'#e9e9e7',FITS=[...new Set([...Object.values(FIT),...PF])],txt=t=>String(t??'').slice(0,80),XY=v=>num(u5(v),-400,850);
const carNow=c=>[c.id,q5(c.x),q5(c.z),qh(c.h),q5(c.vx),q5(c.vz),Math.round(c.steer*50),(c.dead?1:0)|(c.fire?2:0)|(c.driver?4:0)|(c.mode=='chase'?8:0)|(c.honk>0?16:0)|(c.run?32:0)|(c.slip?64:0)|(c.out?128:0)|(c.lay?c.lay>0?256:512:0)|(c.thr>0?1024:0),Math.round(c.hp),c.own],packCar=c=>[TYL.indexOf(c.type),c.color,carNow(c),c.log];
const meNow=()=>[q5(P.x),q5(P.z),q5(P.y),qh(P.h),q5(P.v),P.mv,P.car?P.car.id:0,P.ride?P.ride.id:0,P.gone?P.ko?2:1:P.fall>0?3:0,Math.round(P.hp),Math.round(P.rev*10),P.hd,P.hold?P.hold.id:0];
function putCar(c,a,first){const x=XY(a[1]),z=XY(a[2]);c.n={x,z,h:num(a[3]/1000,-7,7),t:0};c.vx=num(u5(a[4]),-90,90);c.vz=num(u5(a[5]),-90,90);c.steer=num(a[6]/50,-1.2,1.2);if(first){c.x=x;c.z=z;c.h=c.n.h}}
function carFlags(c,a){const f=a[7]|0;c.driver=!!(f&4);c.mode=f&8?'chase':c.mode=='chase'?'traffic':c.mode;c.honk=f&16?.2:0;c.run=f&32?1:0;c.slip=!!(f&64);c.out=f&128?1:null;c.lay=f&256?1:f&512?-1:0;c.thr=f&1024?1:0;c.fire=f&2?9:0;c.hp=num(a[8],-50,200);c.own=a[9]|0}
function makeCar(a){if(!Array.isArray(a)||!Array.isArray(a[2])||byId.has(a[2][0]))return;const c=addCar(TYL[a[0]]||'sedan',0,0,0,hex(a[1]));byId.delete(c.id);c.id=a[2][0];byId.set(c.id,c);putCar(c,a[2],1);carFlags(c,a[2]);for(const L of(Array.isArray(a[3])?a[3]:[]).slice(0,9))if(Array.isArray(L)&&L.length==6&&L.every(Number.isFinite)){c.log.push(L);wreck(c,L,true)}if((a[2][7]|0)&1){c.dead=true;carBurn(c)}}
function makePed(a){if(!Array.isArray(a)||byPed.has(a[0]))return;const p=addPed(num(a[2],-400,850),num(a[3],-400,400),FITS.includes(a[1])?a[1]:PF[0]);byPed.delete(p.id);p.id=a[0];byPed.set(p.id,p)}
/* 상대가 움직이는 차: 받은 자리로 부드럽게 따라간다 */
function netCar(c,dt){const n=c.n;if(n){n.t+=dt;const k=Math.min(n.t,.4),x=n.x+c.vx*k,z=n.z+c.vz*k;if(hyp(x-c.x,z-c.z)>9){c.x=x;c.z=z;c.h=n.h}else{const a=1-Math.exp(-13*dt);if(n.t<.4){c.x+=c.vx*dt;c.z+=c.vz*dt}c.x+=(x-c.x)*a;c.z+=(z-c.z)*a;c.h+=wrap(n.h-c.h)*a}}
 const vf=c.vx*Math.sin(c.h)+c.vz*Math.cos(c.h);if(c.slip&&R()<.4&&nearP(c.x,c.z)<80)puff(c.x-Math.sin(c.h)*c.t.wb,.2,c.z-Math.cos(c.h)*c.t.wb,0,.6,0,.7,.5,1.8,[.8,.8,.8],.28);sync(c,dt,vf)}
function netPed(p,dt){const b=p.b,n=p.n,far=hyp(p.x-camera.position.x,p.z-camera.position.z),vis=far<105&&inView(p.x,1,p.z,2.4)||p.st=='held'&&far<60;b.g.visible=b.g.matrixWorldAutoUpdate=vis;let v=0;if(p.st=='lie'){if(n){p.x=n.x;p.z=n.z;p.h=n.h}return lieStep(p,dt)}if(p.lf){const l=p.lf;if(p.st!='held'||(l.t+=dt)>1.2)p.lf=null;else{l.vy-=14*dt;p.x+=l.vx*dt;p.z+=l.vz*dt;p.y+=l.vy*dt;downPose(p,dt);b.skip=0;if(vis)animate(b,0,dt,0,false,p.dn);b.g.position.set(p.x,p.y+(P.gy||0),p.z);b.g.rotation.set(0,p.h,0);return}}if(p.st=='held'||P.hold==p&&P.hd)return heldStep(p,dt);if(p.st=='swim'&&n){p.x=damp(p.x,n.x,9,dt);p.z=damp(p.z,n.z,9,dt);p.h=n.h;p.y=n.y;b.i.rotation.set(0,0,0);b.i.position.set(0,0,0);b.g.position.set(p.x,p.y,p.z);b.g.rotation.set(0,p.h,0);if(vis){b.skip=0;animate(b,0,dt);swim(b,T+p.id)}return}b.blob.visible=true;
 if(n){const dx=n.x-p.x,dz=n.z-p.z,d=hyp(dx,dz);if(d>6){p.x=n.x;p.z=n.z}else{const a=1-Math.exp(-9*dt);p.x+=dx*a;p.z+=dz*a;v=d*a/dt}p.h+=wrap(n.h-p.h)*Math.min(1,dt*9);p.y=damp(p.y,n.y,16,dt)}
 p.vs=damp(p.vs||0,v,6,dt);p.dn=damp(p.dn||0,p.st=='down'?1:0,9,dt);if(p.st=='down'||p.dn>.02)downPose(p,dt);else{b.i.rotation.set(0,0,0);b.i.position.y=0}
 b.skip=far>60?3:far>32?1:0;if(vis)animate(b,p.st=='down'||p.vs<.3?0:p.vs,dt,0,false,p.dn);p.gy=p.y>.1?p.gy??0:damp(p.gy??gh(p.x,p.z),gh(p.x,p.z),15,dt);b.g.position.set(p.x,p.y+p.gy,p.z);b.g.rotation.y=p.h}
/* 친구 모습 */
function paintTag(t){const c=document.createElement('canvas');c.width=192;c.height=64;const g=c.getContext('2d');g.fillStyle='#1d56b8';g.fillRect(8,6,176,50);g.fillStyle='#fff';g.font='700 34px "Noto Sans KR","Malgun Gothic",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,96,32);const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;return x}
const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:paintTag('친구'),depthTest:false,transparent:true}));tag.visible=false;tag.renderOrder=9;scene.add(tag);
function setF(a){F.tx=XY(a[0]);F.tz=XY(a[1]);F.ty=num(u5(a[2]),0,20);F.th=num(a[3]/1000,-7,7);F.v=num(u5(a[4]),0,12);{const m=num(a[5],0,5)|0;if(m&&m!=F.lm){F.mv=m;F.mt=0}F.lm=m}{const h=num(a[11],0,3)|0;if(h!=(F.hd||0)){F.hd=h;F.ht=0}}F.gone=a[8]|0;F.hp=num(a[9],0,100);F.car=a[6]?byId.get(a[6])||null:null;F.ride=a[7]?byId.get(a[7])||null:null}
const together=()=>indoor(F)==indoor(P)&&(!indoor(P)||Math.abs(F.x-P.x)<20),sv=new THREE.Vector3;
/* 차에 앉히기: 오른쪽이면 옆자리 */
function seatBody(b,c,right,dt){const[x,y,z]=seat(c,right);c.g.updateMatrixWorld(true);sv.set(x,y-SITY,z-.08);c.tilt.localToWorld(sv);b.g.position.copy(sv);b.g.rotation.y=c.h;b.i.rotation.set(0,0,0);b.i.position.y=0;b.blob.visible=false;b.skip=0;animate(b,0,dt);sit(b,!right)}
const SITY=1.6;
function friend(dt){if(!F.on){tag.visible=false;return}const c=veh(F),b=F.b;if(F.mv&&(F.mt+=dt)>=MV[F.mv].d)F.mv=0;if(c){F.x=F.tx=c.x;F.z=F.tz=c.z;F.mx=c.vx;F.mz=c.vz;const inC=!!cam.cab&&c==meCar();b.g.visible=inC;if(inC)seatBody(b,c,c!=F.car,dt)}
 else{b.blob.visible=true;const d=hyp(F.tx-F.x,F.tz-F.z),k=d>8?1:1-Math.exp(-11*dt);F.x+=(F.tx-F.x)*k;F.z+=(F.tz-F.z)*k;F.h+=wrap(F.th-F.h)*Math.min(1,dt*12);F.mx=Math.sin(F.h)*F.v;F.mz=Math.cos(F.h)*F.v;F.y=damp(F.y,F.ty||0,16,dt);F.dn=damp(F.dn||0,F.gone>=2?1:0,8,dt);b.g.visible=F.gone!=1&&together();b.i.rotation.x=-PI/2*F.dn;b.i.position.y=.13*F.dn;animate(b,F.v,dt,F.mv&&[F.mv,F.mt/MV[F.mv].d],F.y>.1&&!onCab(F),F.dn);if(F.hd){F.ht=(F.ht||0)+dt;carry(b,F.hd,F.ht,F.v)}footing(F,dt);if(F.wet){b.blob.visible=false;if(b.g.visible)swim(b,T*(1+F.v*.25))}b.g.position.set(F.x,F.y+F.gy,F.z);b.g.rotation.set(0,F.h,0);if(onCab(F)){let m=1e9,q;for(let k=0;k<FW.n;k++){const p=cabAt(k,T),d=hyp(p[0]-F.x,p[1]-1.84-F.y-F.gy);if(d<m){m=d;q=p}}if(m<4.5){b.g.position.set(q[0],q[1]-1.84,q[2]-.15);b.blob.visible=false}}}
 const d=hyp(F.x-camera.position.x,F.z-camera.position.z),q=clamp(d*.075,.55,9);tag.visible=(playing&&c!=meCar()||playing&&!c)&&together();tag.position.set(F.x,(c?2.1+c.g.position.y:(F.gone==2?1:2.15)+(F.gy||0))+d*.012,F.z);tag.scale.set(q,q/3,1)}
function dress(isHost){const G1='Female_Adult_12',me=isHost?FIT.me:G1,you=isHost?G1:FIT.me;if(F.b)scene.remove(F.b.g);F.b=body(you);if((P.fit||FIT.me)!=me){const v=P.b.g.visible;scene.remove(P.b.g);P.b=body(me);P.b.g.visible=v}P.fit=me}
/* 방장: 친구가 들어옴 */
function netJoin(){Object.assign(F,{on:true,x:P.x+1.5,z:P.z,tx:P.x+1.5,tz:P.z,car:null,ride:null,gone:0,hp:100,bust:0,y:0});gotS=0;dress(true);
 N.send({t:'init',cars:cars.map(packCar),peds:peds.map(p=>[p.id,p.fit,p.x,p.z]),props:props.filter(p=>p.down).map(p=>[p.n,p.dx*8,p.dz*8]),sig:sigT,x:P.x,z:P.z,h:P.h,prog});say('친구가 들어왔습니다');ding([523,784]);roomBox()}
function netLeave(){const guest=!N.host;Object.assign(F,{on:false,car:null,ride:null,gone:0});if(F.b){scene.remove(F.b.g);F.b=null}if(P.ride){P.ride=null;P.b.g.visible=true;slide(P,.35)}if(P.ko){P.ko=0;P.gone=Math.min(P.gone,2)}
 for(const c of cars){if(c==P.car){c.own=1;continue}if(c.own){c.own=0;c.driver=false;c.mode='left'}if(guest){c.ai=null;c.out=null;c.run=0;if(c.driver){c.mode='traffic';c.cr=10}}}
 if(guest){mis=null;targets=[];stars=heat=0;idN=2e7;for(const p of[...peds])rmPed(p);for(let i=0;i<20;i++)newPed(true);N.close()}say('친구가 나갔습니다. 혼자 계속할 수 있습니다',4);roomBox()}
let seq=0,gotS=0,netT=0,rr=0;
function netSend(dt){if(!N.on)return;netT-=dt;if(netT>0)return;netT=N.host?.066:.05;seq++;if(!N.host){const m={t:'g',s:seq,p:meNow()};if(P.car)m.c=carNow(P.car);N.send(m);return}
 const L=[];cars.forEach((c,i)=>{const mv=spd(c)>.05||Math.abs(c.spin)>.05;c.nt=mv?10:(c.nt||0)-1;if(c.own==2)return;if(c.nt>0||(i+rr)%12==0||c==P.car)L.push(carNow(c))});rr++;
 const m={t:'h',s:seq,p:meNow(),c:L,k:peds.map(p=>[p.id,q5(p.x),q5(p.z),q5(p.y),qh(p.h),p.st=='down'?1:p.st=='cop'?2:p.st=='held'?3:p.st=='swim'?4:p.st=='lie'?5:0]),w:[Math.round(sigT*100),stars,unseen>1?1:0,Math.round(F.bust*100),prog,police.seen?1:0,Math.round(esc*10)],m:mis?[mis.i,mis.goal,mis.time==null?-1:Math.round(mis.time*10),targets.slice(0,8).map(t=>[q5(t.x),q5(t.z)]),mis.need|0,mis.keep?mis.keep.id:0]:0};if(rr%15==0)m.ids=cars.map(c=>c.id);N.send(m)}
function netMsg(m){if(m.t=='full'){say('방에 이미 두 사람이 있습니다',4);return}if(m.t=='init'&&!N.host)return netInit(m);if(m.t=='e')return netEvent(m);
 if(m.t=='g'&&N.host){if(!(m.s>gotS)||!Array.isArray(m.p))return;gotS=m.s;setF(m.p);if(Array.isArray(m.c)){const c=byId.get(m.c[0]);if(c&&c.own==2){putCar(c,m.c);c.hp=num(m.c[8],-50,200);c.slip=!!(m.c[7]&64);c.honk=m.c[7]&16?.2:0;c.thr=m.c[7]&1024?1:0;if(c.hp<=0&&!c.fire&&!c.dead)c.fire=6}}return}
 if(m.t=='h'&&!N.host){if(!F.on||!(m.s>gotS))return;gotS=m.s;if(Array.isArray(m.c))for(const a of m.c){const c=Array.isArray(a)&&byId.get(a[0]);if(!c||c==P.car)continue;putCar(c,a);carFlags(c,a)}if(Array.isArray(m.p))setF(m.p);
  if(Array.isArray(m.k)){const has=new Set;for(const a of m.k){if(!Array.isArray(a))continue;has.add(a[0]);const p=byPed.get(a[0]);if(!p)continue;p.n={x:XY(a[1]),z:XY(a[2]),y:num(u5(a[3]),-5,20),h:num(a[4]/1000,-7,7)};p.st=a[5]==1?'down':a[5]==2?'cop':a[5]==3?'held':a[5]==4?'swim':a[5]==5?'lie':'walk';p.cop=a[5]==2}for(const p of[...peds])if(!has.has(p.id)&&p.n)rmPed(p)}
  if(Array.isArray(m.ids)){const h=new Set(m.ids);for(const c of[...cars])if(!h.has(c.id)&&c!=P.car)rmCar(c)}
  if(Array.isArray(m.w)){sigT=num(m.w[0]/100,0,24);const b=stars;stars=num(m.w[1],0,5)|0;if(stars>b)ding([440,330]);unseen=m.w[2]?2:0;bust=num(m.w[3]/100,0,1);prog=num(m.w[4],0,1e6)|0;police.seen=!!m.w[5];esc=num((m.w[6]||0)/10,0,20)}
  if(Array.isArray(m.m)){const i=num(m.m[0],0,MIS.length-1)|0;mis={i,d:MIS[i],goal:txt(m.m[1]),time:m.m[2]<0?null:num(m.m[2]/10,0,999),need:m.m[4]|0,keep:byId.get(m.m[5])||null};targets=(Array.isArray(m.m[3])?m.m[3]:[]).slice(0,8).filter(Array.isArray).map(t=>({x:XY(t[0]),z:XY(t[1])}));offer=null}else{mis=null;targets=[];offer=places[MIS[prog%MIS.length].at]||places.치킨}}}
const arr=(v,n)=>Array.isArray(v)?v.slice(0,n):[];
function netInit(m){for(const c of[...cars])rmCar(c);for(const p of[...peds])rmPed(p);idN=1e7;P.car=P.ride=null;P.in=null;for(const a of arr(m.cars,220))makeCar(a);for(const a of arr(m.peds,120))makePed(a);for(const a of arr(m.props,900)){const p=Array.isArray(a)&&props[a[0]|0];if(p)knockProp(p,num(a[1],-20,20),num(a[2],-20,20),true)}
 sigT=num(m.sig,0,24);prog=num(m.prog,0,1e6)|0;const x=num(m.x,EX0,850),z=num(m.z,EZ0,165);P.x=x+1.5;P.z=z+.6;slide(P,.35);P.h=cam.yaw=num(m.h,-7,7);stars=0;mis=null;gotS=0;Object.assign(F,{on:true,x,z,tx:x,tz:z,car:null,ride:null,gone:0,hp:100,y:0});dress(false);P.b.g.visible=true;say('친구 방에 들어왔습니다',4);ding([523,784]);roomBox()}
function netEvent(m){const a=arr(m.a,12),f=a.filter(Number.isFinite),H=N.host;switch(m.k){
 case'cr':{const c=byId.get(a[0]),q=a[1];if(c&&!auth(c)&&Array.isArray(q)&&q.length==5&&q.every(Number.isFinite)){const i=clamp(q[4],0,40);crash(c,q[0],q[1],q[2],q[3],i);if(c==P.ride){feel(i,q[2],q[3]);hurt((i-13)*1.2)}}break}
 case'wa':if(f.length==6)wallFx(f[0],f[1],f[2],f[3],clamp(f[4],0,40),!!f[5]);break;
 case'la':{const c=byId.get(a[0]);if(c?.t.two&&c!=P.car)c.lay=c.lay||(c.id%2?1:-1);break}
 case'pr':{const p=props[a[0]|0];if(p&&f.length==3)knockProp(p,clamp(f[1],-60,60),clamp(f[2],-60,60));break}
 case'ex':if(!H){const c=byId.get(a[0]);if(c&&!c.dead)explode(c)}break;
 case'kn':if(!H){const p=byPed.get(a[0]);if(p){const[v,n]=ear(p.x,p.z,60),q=num(a[1],0,60);if(q>7)p.tum=(1.5+q*.25)*(p.id%2?1:-1);play(q>7?'body':'punch2',v,1,n);if(P.car&&q>7&&hyp(p.x-P.x,p.z-P.z)<6)feel(Math.min(9,q*.4))}}break;
 case'nc':if(!H)makeCar(a[0]);break;case'np':if(!H)makePed(a[0]);break;
 case'sa':say(txt(a[0]));break;case'di':ding(f.slice(0,4).map(v=>clamp(v,80,2000)));break;
 case'dr':if(f.length==3)addDrop(f[0],f[1],clamp(f[2],0,6000)|0);break;
 case'en':if(!H){const i=num(a[1],0,MIS.length-1)|0;mis=null;targets=[];endSay(!!a[0],MIS[i].n,num(a[2],0,120000)|0)}break;
 case'bust':if(!H&&!P.gone){down('체포',places.경찰서,.1);P.hp=Math.max(P.hp,1)}break;
 case'no':if(!H&&P.car&&P.car.id==a[0]){const c=P.car;P.car=null;c.own=1;P.b.g.visible=true;slide(P,.35)}break;
 case'cm':if(H)crime(num(a[0],0,2),'친구가 사고를 냈습니다');break;
 case'pu':if(H){const p=byPed.get(a[0]);if(p&&f.length==4)smack(p,clamp(f[1],-13,13),clamp(f[2],-13,13),clamp(f[3]|0,1,5))}break;
 case'gb':if(H){const p=byPed.get(a[0]);if(p&&hyp(p.x-F.x,p.z-F.z)<5)take2(p,F)}break;
 case'th':if(H){const p=byPed.get(a[0]);if(p&&p.by==F&&f.length==7)release(p,F,clamp(f[1],EX0-2,850),clamp(f[2],EZ0-2,163),f[3],clamp(f[4],-14,14),clamp(f[5],-14,14),clamp(f[6],0,6))}break;
 case'sp':if(!H&&f.length==2)splashFx(f[0],f[1]);break;
 case'kc':if(H){const c=byId.get(a[0]);if(c&&c!=P.car&&f.length==6&&hyp(f[1]-c.x,f[2]-c.z)<5)kickCar(c,f[1],f[2],clamp(f[3],-1,1),clamp(f[4],-1,1),clamp(f[5],3,10))}break;
 case'in':if(H){const c=byId.get(a[0]);if(!c||c==P.car||c.dead||c.own)ev('no',a[0]);else{take(c,F,2);c.n=null;F.car=c}}break;
 case'out':if(H){const c=byId.get(a[0]);if(c&&c.own==2&&f.length==7){c.own=0;c.driver=false;c.mode='left';c.age=0;c.x=clamp(f[1],-300,850);c.z=clamp(f[2],-300,300);c.h=f[3];c.vx=clamp(f[4],-60,60);c.vz=clamp(f[5],-60,60);c.hp=f[6];c.thr=c.steer=0;c.nt=10;if(F.car==c)F.car=null}}break;
 case'cut':if(H)heat=stars=Math.max(0,stars-1);break;
 case'fx':{const c=byId.get(a[0]);if(c){fixCar(c,hex(a[1]));if(H)stars=heat=0}break}}}

/* ---------- 카메라 ---------- */
const cam={yaw:0,pitch:.16,d:5,sh:0,free:0,lx:0,ly:1.6,lz:0,px:0,py:0,pz:0,fp:true,cab:null,ch:0};try{cam.fp=localStorage.dn_fp!=='0'}catch(e){}
function toggleView(){if(meCar()&&open(meCar()))return;cam.fp=!cam.fp;try{localStorage.dn_fp=cam.fp?1:0}catch(e){}if(meCar())say(cam.fp?'차 안에서 봅니다':'차 밖에서 봅니다',1.6)}
/* 차 안 시점: 앉은 자리의 눈에서 본다. 둘러보다 손을 떼면 앞을 본다 */
const fv=new THREE.Vector3;
function fpCam(c,dt){const v=spd(c);cam.yaw+=wrap(c.h-cam.ch);cam.ch=c.h;let rel=wrap(cam.yaw-c.h);if(cam.free<0){rel*=Math.exp(-5*dt);cam.pitch=damp(cam.pitch,.02,4,dt)}rel=clamp(rel,-2.7,2.7);cam.yaw=c.h+rel;cam.pitch=clamp(cam.pitch,-.25,.7);
 camera.fov=damp(camera.fov,64+v*.3,4,dt);cam.cab.wh.rotation.z=-c.steer*1.5;
 shake=Math.max(0,shake-dt*(1+shake*2.6));const q=shake*shake*.12,n=performance.now()*.038,j=(a,b)=>(Math.sin(n*a+b)+Math.sin(n*a*1.7+b*2))*.5*q;for(const k of['px','py','pz'])cam[k]=damp(cam[k],0,7,dt);
 const[x,y,z]=seat(c,c==P.ride);c.g.updateMatrixWorld(true);fv.set(x,y,z);c.tilt.localToWorld(fv);const el=-cam.pitch,ce=Math.cos(el);camera.position.set(fv.x+j(1,0)+cam.px*.3,fv.y+j(1.2,3)+cam.py*.3,fv.z+j(.9,5)+cam.pz*.3);camera.lookAt(camera.position.x+Math.sin(cam.yaw)*ce,camera.position.y+Math.sin(el),camera.position.z+Math.cos(cam.yaw)*ce);camera.rotateZ(-c.roll*.5+j(.7,2)*.3);cam.cd=2}
function look(dx,dy,k){cam.yaw-=dx*k;cam.pitch=clamp(cam.pitch+dy*k*.8,-.25,1.15);cam.free=1.6}
function cameraStep(dt){cam.free-=dt;const V=meCar();{const w=V&&cam.fp&&!open(V)?cabin(V):null;if(cam.cab!=w){if(cam.cab)cabShow(cam.cab,false);if(w){cabShow(w,true,V);cam.ch=V.h;cam.yaw=V.h;cam.pitch=.02}cam.cab=w}}if(P.fw){const cp=Math.cos(cam.pitch),fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw),y=P.y+P.gy+1.6;camera.fov=damp(camera.fov,62,6,dt);camera.position.set(P.x+fx*.45,y,P.z+.15+fz*.35);camera.lookAt(camera.position.x+fx*cp,y-Math.sin(cam.pitch),camera.position.z+fz*cp);return camEnd(null,dt)}if(cam.cab){fpCam(V,dt);return camEnd(V,dt)}let want,hy;if(V){const c=V,v=spd(c);want=(c.t.surf?5.6:c.t.boat?8.2:c.t.two?4.3:6.1)+v*.06;hy=c.t.boat?2:c.t.two?1.35:1.45;if(cam.free<0){const back=c.vx*Math.sin(c.h)+c.vz*Math.cos(c.h)<-2;const a=v>4&&!back?Math.atan2(c.vx,c.vz)*.6+(Math.atan2(c.vx,c.vz)+wrap(c.h-Math.atan2(c.vx,c.vz)))*.4:c.h+(back?PI:0);cam.yaw+=wrap(a-cam.yaw)*(1-Math.exp(-3.6*dt));cam.pitch=damp(cam.pitch,.17,3,dt)}camera.fov=damp(camera.fov,52+v*.46,4,dt)}else{const r=clamp((P.v-3.4)/3.6,0,1);want=(P.hd?3.2:2.75)+r*.75;hy=1.52+P.y*.6;camera.fov=damp(camera.fov,50+r*7,4,dt)}
 cam.d=damp(cam.d,want,5,dt);cam.ly=damp(cam.ly,hy+(V?V.g.position.y:P.gy||0),10,dt);cam.sh=damp(cam.sh,V?0:.5,5,dt);let sh=cam.sh;{const rx=-Math.cos(cam.yaw),rz=Math.sin(cam.yaw),h=segHit(P.x,P.z,P.x+rx*(sh+.4),P.z+rz*(sh+.4),1.5+(V?0:P.gy||0),1.5+(V?0:P.gy||0));sh=Math.max(0,Math.min(sh,h*(sh+.4)-.4));var tx=P.x+rx*sh,tz=P.z+rz*sh}const cp=Math.cos(cam.pitch),fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw);let dist=cam.d;const ey=cam.ly+Math.sin(cam.pitch)*dist,h=segHit(tx,tz,tx-fx*cp*dist,tz-fz*cp*dist,cam.ly,ey);if(h<1)dist=Math.max(.9,dist*h-.35);cam.cd=dist<(cam.cd||9)?dist:damp(cam.cd,dist,6,dt);dist=cam.cd;
 shake=Math.max(0,shake-dt*(1+shake*2.6));const q=shake*shake*.34,n=performance.now()*.038,j=(a,b)=>(Math.sin(n*a+b)+Math.sin(n*a*1.7+b*2))*.5*q;for(const k of['px','py','pz'])cam[k]=damp(cam[k],0,7,dt);
 camera.position.set(tx-fx*cp*dist+j(1,0)+cam.px,Math.max(atSea(tx-fx*cp*dist,tz-fz*cp*dist)?Math.max(SEA+.45,gh(tx-fx*cp*dist,tz-fz*cp*dist)+.4):.35+Math.max(0,gh(tx-fx*cp*dist,tz-fz*cp*dist)-.17),cam.ly+Math.sin(cam.pitch)*dist)+j(1.2,3)+cam.py*.5,tz-fz*cp*dist+j(.9,5)+cam.pz);if(P.in){const h=FY+(P.in.r.K.h||RH)-.3;if(camera.position.y>h)camera.position.y=h}camera.lookAt(tx+fx*2+cam.px*.4,cam.ly-Math.sin(cam.pitch)*2*.6+j(.8,1)*.5,tz+fz*2+cam.pz*.4);camera.rotateZ(j(.7,2)*.12+(cam.rl=damp(cam.rl||0,V?.t.two?-V.roll*.28:V?0:(P.sw||0)*.16+Math.sin(P.b.ph*PI*2)*clamp((P.v-3)/4,0,1)*.004,5,dt)));
 camEnd(V,dt)}
function camEnd(V,dt){kick=Math.max(0,kick-dt*(1.2+kick*5));kickFx.value=Math.min(.4,kick*.45+(V?clamp((spd(V)-24)/40,0,.22)*.35:0));camera.fov+=kick*5;camera.updateProjectionMatrix();camera.fov-=kick*5}

/* ---------- 화면 글자 ---------- */
let msgT=0;function say(t,s=3){$('#msg').textContent=t;$('#msg').style.opacity=1;msgT=s}
const set=(el,v)=>{if(el._v!==v){el._v=v;el.textContent=v}},tog=(el,h)=>{if(el._h!==h){el._h=h;el.classList.toggle('hide',h)}};
const E={};for(const k of['money','stars','goal','msg','hint','speed','street','bust','map'])E[k]=$('#'+k);const hb=$('#hb b'),cb=$('#cb b'),bb=$('#bust b'),bt=$('#bust span'),mg=E.map.getContext('2d'),tb=[...document.querySelectorAll('#touch button')];
function hud(dt){wayHud();msgT-=dt;if(msgT<0)E.msg.style.opacity=0;set(E.money,money.toLocaleString()+'원');[...E.stars.children].forEach((e,i)=>e.classList.toggle('on',i>=5-stars));E.stars.classList.toggle('lost',unseen>1);E.stars.classList.toggle('none',!stars);hurtFx.value=clamp((45-P.hp)/45,0,1)*(.8+.2*Math.sin(T*5));hb.style.width=P.hp+'%';hb.style.background=P.hp<35?'#e5383b':'#4cc36b';const V=meCar();tog($('#cb'),!V);if(V)cb.style.width=clamp(V.hp,0,100)+'%';
 const run=stars>0&&esc>0&&!P.gone;tog(E.bust,!run&&bust<.05);E.bust.classList.toggle('run',run);set(bt,run?`도망가세요 ${Math.min(ESC,Math.ceil(esc))}초`:'체포되는 중');bb.style.width=(run?Math.min(1,esc/ESC):bust)*100+'%';tog(E.speed,!V);if(V){const v=Math.round(spd(V)*3.6);if(E.speed._v!==v){E.speed._v=v;E.speed.innerHTML=v+'<small>km/h</small>'}}
 const gt=mis?mis.goal:offer?stars?'경찰을 먼저 따돌리세요':`일거리: ${MIS[oi()].n}`:'',tt=!mis&&offer&&!stars?'화살표를 따라가세요':mis&&mis.time!=null?`${Math.floor(mis.time/60)}:${String(Math.floor(mis.time%60)).padStart(2,'0')}`:'';if(E.goal._v!==gt+tt){E.goal._v=gt+tt;E.goal.textContent=gt;if(tt){const s=document.createElement('small');s.textContent=tt;if(!mis)s.className='s';E.goal.append(s)}E.goal.classList.toggle('hide',!gt)}
 const dr=!V&&!P.gone&&nearDoor(),ia=P.in?inAct():0,nc=!V&&!P.gone&&!P.in&&nearCar(),ride=nc&&nc==F.car,jb=!P.gone&&!P.in&&atBar(),ko=F.on&&F.gone==2&&!P.gone,gb=P.hd==2||!nc&&!dr&&canGrab();set(E.hint,ko?hyp(F.x-P.x,F.z-P.z)<2.6&&!V?'일으키는 중':'친구가 쓰러졌습니다. 곁에 서서 일으켜 주세요':P.ko&&P.gone?`친구를 기다리는 중 ${Math.ceil(P.gone)}`:P.in?inHint():TOUCH?'':dr?dr.kd==8?'F  호텔 들어가기':'F  가게 들어가기':jb?'F  과일 주스 마시기 4,000원':P.fw?'F  내리기':atWheel()?'F  관람차 타기 3,000원':nc?(ride?`F  친구 ${nm(nc)}에 타기`:nc.driver?`F  ${nm(nc)} 빼앗기`:`F  ${nm(nc)} 타기`):onStage()?P.dance?'F  그만 추기':'F  훌라 추기':P.hd==2?'G  던지기':gb?'G  붙잡기':'');
 const g=v=>{const i=Math.round(v/S)+2;return Math.abs(v-nodeX(i))<9?i:null},a=g(P.x),b=g(P.z);let s=lay(P.x,P.z);s={apt:'바다아파트',shops:'상가 골목',park:'공원',civic:'경찰서와 병원',villa:'빌라촌',school:'초등학교',garage:'차고와 주유소',fair:'놀이공원',market:'우리 시장',hanok:'한옥마을',lake:'호수공원',site:'공사장',field:'우리 축구장'}[s];if(b!=null)s=STREETS_Z[b]||s;else if(a!=null)s=STREETS_X[a]||s;if(P.x>161&&!P.in)s=inland(P.x,P.z)>-4||isle(P.x)&&!wetAt(P.x,P.z)?hyp(P.x-VOL.x,P.z-VOL.z)<70?'불의 화산':hyp(P.x-FALL.px,P.z-FALL.pz)<20?'무지개 폭포':hyp(P.x-SURF.x,P.z-SURF.z)<34?'파도타기 해변':P.x>466&&P.x<500&&P.z>32&&P.z<64?'훌라 공연장':'하와이':wetAt(P.x,P.z)?P.x>300&&wave(P.x,P.z,0)?'파도타기 해변':'바다':'선착장';set(E.street,P.in?P.in.r.K.n:s);
 if(TOUCH){const c=!!P.car;tb.slice(1).forEach(b=>tog(b,!!P.ride||b.dataset.k=='a4'&&(!!V||!!P.in)));set(tb[4],P.hd==2?'던지기':'잡기');tb[4].style.opacity=gb||P.hd?1:.35;set(tb[0],P.in?(ia==2?'사기':'나가기'):V?'내리기':dr?'들어가기':jb?'마시기':P.fw?'내리기':atWheel()?'타기':!nc&&onStage()?P.dance?'그만':'춤추기':ride?'같이 타기':nc&&nc.driver?'뺏기':'타기');tb[0].style.opacity=V||nc||dr||ia||jb||P.fw||onStage()||atWheel()?1:.35;tog(vwB,!V||open(V));set(tb[1],c?V.t.surf?'젓기':'가속':'달리기');set(tb[2],c?'멈춤':'주먹');set(tb[3],c&&!V.t.surf?'미끄럼':'점프')}
 /* 지도 */
 const MP=P.in?doorOf(P.in.f):P;
 mg.setTransform(1,0,0,1,0,0);mg.fillStyle='#6d94ac';mg.fillRect(0,0,340,340);const z=V?V.t.boat?1.25:2.1:2.8,ro=cam.yaw-PI;mg.translate(170,205);mg.rotate(ro);mg.scale(z,z);mg.translate(-MP.x,-MP.z);mg.drawImage(mapImg,-330,-250,500,420);mg.drawImage(isleImg,IX-150,-150,430,300);mg.fillStyle='#b98a5a';for(const w of WALKS)if(w[0]<300)mg.fillRect(w[0],w[2]-.6,w[1]-w[0],w[3]-w[2]+1.2);
 const dot=(x,y,r,k)=>{mg.fillStyle=k;mg.beginPath();mg.arc(x,y,r/z,0,7);mg.fill()};for(const c of cars)if(c.type=='police'&&(c.mode=='chase'||c.out))dot(c.x,c.z,8,Math.floor(T*4)%2?'#ff3b30':'#2f6bff');for(const p of peds)if(p.cop)dot(p.x,p.z,6,'#2f6bff');dot(places.차고.x,places.차고.z,7,'#f08a1d');for(const c of cars)if(c.t.boat&&c!=V&&hyp(c.x-MP.x,c.z-MP.z)<160)dot(c.x,c.z,5,'#fff');{/* 선착장: 멀면 지도 가장자리에 */const q=isle(MP.x)?[384,0]:[184,0],dx=q[0]-MP.x,dz=q[1]-MP.z,k=Math.min(1,(150/z)/(hyp(dx,dz)||1));dot(MP.x+dx*k,MP.z+dz*k,9,'#0b5560');dot(MP.x+dx*k,MP.z+dz*k,6.5,'#35d3e0')}
 if(F.on){const dx=F.x-MP.x,dz=F.z-MP.z,d=hyp(dx,dz),k=Math.min(1,(150/z)/(d||1));dot(MP.x+dx*k,MP.z+dz*k,12,'#123');dot(MP.x+dx*k,MP.z+dz*k,9,'#35d07f')}
 if(way.to&&way.path){mg.lineJoin=mg.lineCap='round';for(const[w,k]of[[9,'#1a1a1acc'],[5.5,'#ffcf2e']]){mg.strokeStyle=k;mg.lineWidth=w/z;mg.beginPath();way.path.forEach(([x,y],i)=>i?mg.lineTo(x,y):mg.moveTo(x,y));mg.stroke()}}
 for(const m of mis?targets:offer?[offer]:[]){const dx=m.x-MP.x,dz=m.z-MP.z,d=hyp(dx,dz),k=Math.min(1,(150/z)/(d||1));dot(MP.x+dx*k,MP.z+dz*k,13,'#1a1a1a');dot(MP.x+dx*k,MP.z+dz*k,10,'#ffcf2e')}
 mg.translate(MP.x,MP.z);mg.rotate(-(V?V.h:P.h)+PI);mg.fillStyle='#fff';mg.strokeStyle='#111';mg.lineWidth=2/z;mg.beginPath();mg.moveTo(0,-13/z);mg.lineTo(9/z,10/z);mg.lineTo(0,5/z);mg.lineTo(-9/z,10/z);mg.closePath();mg.fill();mg.stroke()}
function sounds(){if(!au.c||!au.hg)return;const n=au.c.currentTime,s=(p,v,t=.06)=>p.setTargetAtTime(v,n,t),c=meCar(),on=playing&&!P.gone;if(c&&on){const v=spd(c),g=Math.min(4,Math.floor(v/10)),r=clamp(.12+((v-g*10)/10)*.62+g*.05,0,1);engineSnd(c.type=='moto'?clamp(r*1.1+.14,0,1):c.t.boat?clamp(.12+v/23*.62,0,1):r,c==P.car?inp.gas:v>3,!c.fire&&!c.dead&&c.type!='bike'&&!c.t.surf,n);s(au.sk.gain,c.slip?.2:0);s(au.wind.gain,v*v*.00011);s(au.roll.gain,clamp(v*.012,0,.3))}else{engineSnd(0,0,false,n);s(au.sk.gain,0);s(au.wind.gain,0);s(au.roll.gain,0)}s(au.scr.gain,on?scrape*.5:0,.03);{const isl=playing&&P.x>330&&!P.in,dc=hyp(camera.position.x-SURF.x,camera.position.z-SURF.z);s(au.fall.gain,isl?.3*Math.pow(clamp(1-hyp(camera.position.x-FALL.px,camera.position.z-FALL.pz)/60,0,1),1.6):0,.2);s(au.sea.gain,isl?(.05+.13*clamp(1-dc/110,0,1))*(.6+.4*Math.sin(T*1.08)):P.x>165&&playing&&!P.in?.05:0,.3);s(au.lava.gain,isl?(.12+1.1*erupt(T))*clamp(1.25-hyp(camera.position.x-VOL.x,camera.position.z-VOL.z)/190,0,1):0,.25);hulaSong(T*BEAT,playing&&!P.in&&P.x>330?.2*Math.pow(clamp(1-hyp(camera.position.x-483,camera.position.z-43)/62,0,1),1.5):0)}scrape=Math.max(0,scrape-.06);
 let d=1e9;for(const q of cars)if(q.mode=='chase'&&!q.dead)d=Math.min(d,hyp(q.x-P.x,q.z-P.z));s(au.sg.gain,on&&d<160?.13*Math.pow(1-d/160,2):0);au.si.frequency.setTargetAtTime(760+Math.sin(T*3.6)*260,n,.02);let h=c&&inp.horn?.12:0;for(const q of cars)if(q.honk>0)h=Math.max(h,.08*clamp(1-hyp(q.x-P.x,q.z-P.z)/40,0,1));s(au.hg.gain,on?h:0,.01)}

/* ---------- 조작 ---------- */
/* 아이폰: 두 손가락 확대와 화면 끌림 막기 */
for(const k of['gesturestart','touchmove','dblclick'])document.addEventListener(k,e=>{if(!e.target.closest?.('#gate')&&e.cancelable)e.preventDefault()},{passive:false});
const tc={x:0,y:0,a1:0,a2:0,a3:0};
addEventListener('keydown',e=>{if(!playing)return;if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(!e.repeat&&(e.code=='KeyF'||e.code=='KeyE'))act();if(!e.repeat&&e.code=='KeyV')toggleView();if(!e.repeat&&(e.code=='KeyG'||e.code=='KeyQ'))grab();keys[e.code]=1;if(e.code=='KeyJ'&&!e.repeat)punch();if(e.code=='KeyH'&&P.car)scare(P.x,P.z,9)});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
const cv=$('#c');cv.addEventListener('mousedown',e=>{if(!playing||TOUCH)return;if(document.pointerLockElement!=cv)cv.requestPointerLock?.()?.catch?.(()=>{});else if(e.button==0)punch()});
addEventListener('mousemove',e=>{if(playing&&(document.pointerLockElement==cv||(e.buttons&1&&e.target==cv&&!TOUCH)))look(e.movementX,e.movementY,.0024)});
let lk=null;cv.addEventListener('pointerdown',e=>{if(e.pointerType=='touch'&&!TOUCH){setTouch();if(playing)$('#touch').classList.remove('hide')}if(TOUCH&&lk==null)lk={id:e.pointerId,x:e.clientX,y:e.clientY}});addEventListener('pointermove',e=>{if(lk&&lk.id==e.pointerId){{const a=e.clientX-lk.x,b=e.clientY-lk.y;view.rot?look(b,-a,.006):look(a,b,.006)};lk.x=e.clientX;lk.y=e.clientY}if(sj!=null&&sj==e.pointerId)stick(e)});
const se=$('#stick'),sn=$('#stick i');let sj=null;function stick(e){const r=se.getBoundingClientRect(),x0=(e.clientX-r.left)/r.width*2-1,y0=(e.clientY-r.top)/r.height*2-1,x=view.rot?y0:x0,y=view.rot?-x0:y0,l=Math.max(1,hyp(x,y)),a=x/l,b=y/l;tc.x=Math.abs(a)<.14?0:a;tc.y=P.car?0:Math.abs(b)<.14?0:-b;sn.style.transform=`translate(${a*42}px,${b*42}px)`}
se.style.pointerEvents='auto';se.addEventListener('pointerdown',e=>{e.preventDefault();sj=e.pointerId;stick(e)});const up=e=>{if(lk&&lk.id==e.pointerId)lk=null;if(sj==e.pointerId){sj=null;tc.x=tc.y=0;sn.style.transform=''}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
tb.forEach(b=>{const k=b.dataset.k,off=()=>{b.classList.remove('dn');if(k!='act')tc[k]=0};b.addEventListener('pointerdown',e=>{b.setPointerCapture?.(e.pointerId);b.classList.add('dn');if(k=='act')act();else if(k=='a4')grab();else{tc[k]=1;if(k=='a2'&&!P.car)punch()}});b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off)});addEventListener('contextmenu',e=>e.preventDefault());
const vwB=$('#vw');vwB.onclick=toggleView;
$('#snd').onclick=()=>{au.on=!au.on;if(au.m)au.m.gain.value=au.on?.8:0;$('#snd').textContent=au.on?'소리 끄기':'소리 켜기'};

/* ---------- 돌리기 ---------- */
let playing=false,T=0;
function step(dt){T+=dt;time.value=T;roomStep(P.in?P.in.r:null,dt);signals(dt);readInput();friend(dt);meStep(dt);const H=host();for(const c of[...cars]){if(c.honk>0)c.honk-=dt;if(c.fire>0&&H){c.fire-=dt;if(c.fire<=0)explode(c)}if(!H);else if(c.driver&&!c.own&&!c.dead){if(c.mode=='traffic')traffic(c,dt);else if(c.mode=='chase')chase(c,dt)}else if(!c.own){c.thr=0;c.brk=0;c.hand=0}carStep(c,dt)}carPairs();for(const c of cars)if(c.t.two)riders(c,dt);else if(c.t.boat)crew(c,dt);for(const p of[...peds])pedStep(p,dt);if(H)police(dt);missions(dt);guide(dt);stepBits(dt);stepShards(dt);netSend(dt);
 if(!P.in&&nearP(BALL.cx,BALL.cz)<70)ballStep(dt,who(),t=>{say(t);ding([659,784,988,1319])},v=>hit(v*.4,700,.09));
 for(const p of props)if(p.down)propStep(p,dt);
 const bl=Math.floor(T*5)%2,hot=stars>0;redL.color.setRGB(...(hot&&bl?[9,.5,.3]:[.16,.02,.015]));blueL.color.setRGB(...(hot&&!bl?[.4,1.4,10]:[.015,.03,.16]));particles(dt)}

let last=0;
let hT=0;const spl=(x,z,k)=>{const[v]=ear(x,z,90);if(v>.02)hit(v*k*.7,1900,.4);for(let i=0;i<16*k+4;i++){const a=R()*6.28,q=R()*1.8*k;puff(x+Math.cos(a)*.4*k,SEA+.1,z+Math.sin(a)*.4*k,Math.cos(a)*q,1.4+R()*4*Math.sqrt(k),Math.sin(a)*q,.7+R()*.6,.14*(1+k*.5),.6*(1+k*.4),[.92,.97,1],.6,8)}};
function draw(){time.value=T;isleStep(T);{const dt=clamp(T-hT,0,.1);hT=T;hawaiiStep(P,camera.position,dt,puff,bufH()*.95,spl)}newStep(camera.position);if(!P.in)sunAt(P.x,P.z);cullTown(camera,staticDirty());pt.mat.uniforms.h.value=bufH()*.95;render(P)}
function frame(n){requestAnimationFrame(frame);if(n-last<15.2)return;const raw=(n-last)/1000;last=n;const dt=clamp(raw,.001,.066);
 if(playing){let d=dt;if(stop>0){stop-=raw;d*=.07}else if(slow>0){slow-=raw;d*=.38}const k=Math.ceil(d/.0168);for(let i=0;i<k;i++)step(d/k);cameraStep(dt);hud(dt);if(!document.hidden)adapt(raw*1000)}
 else{if(!N.on)step(dt);const a=Math.sin(n*.00009)*26-34;camera.fov=50;camera.updateProjectionMatrix();camera.position.set(a,2.1,-1);camera.lookAt(a+30,4.6,3)}
 sounds();draw()}
const fsOn=()=>document.fullscreenElement||document.webkitFullscreenElement;let leaving=false;
function full(){if(fsOn()||leaving)return;try{const e=document.documentElement,p=(e.requestFullscreen||e.webkitRequestFullscreen)?.call(e,{navigationUI:'hide'});p?.then?.(()=>screen.orientation?.lock?.('landscape')?.catch?.(()=>{}))?.catch?.(()=>{})}catch(e){}}
/* 어디를 눌러도 전체화면. 뒤로 가기로 풀렸어도 다음에 누르면 다시 켜진다 */
if(TOUCH)addEventListener('touchend',e=>{if(!e.target.closest?.('#out,#out2,#inv'))full()},true);
for(const k of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(k,()=>{refit();setTimeout(refit,300)});
/* 나가기: 창을 닫고, 안 닫히면 들어오기 전 화면으로 돌아간다 */
async function quit(){if(leaving)return;leaving=true;playing=false;save();N.close();for(const k in keys)keys[k]=0;try{au.c?.suspend?.()}catch(e){}try{document.exitPointerLock?.();if(fsOn())await(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch(e){}
 if(/KAKAOTALK/i.test(navigator.userAgent)){location.href=/iPhone|iPad/.test(navigator.userAgent)?'kakaoweb://closeBrowser':'kakaotalk://inappbrowser/close'}else window.close();
 setTimeout(()=>{if(history.length>1)history.back()},350);
 setTimeout(()=>{const g=document.createElement('div');g.id='gate';g.innerHTML='<p>게임에서 나왔습니다. '+(navigator.standalone?'화면 아래를 위로 쓸어 올리면 닫힙니다.':'이 창을 닫으셔도 됩니다.')+'</p><button class="go">다시 하기</button>';g.querySelector('button').onclick=()=>location.reload();document.body.append(g)},1500)}
$('#out').onclick=$('#out2').onclick=quit;addEventListener('pageshow',e=>{if(e.persisted&&leaving)location.reload()});
function start(){if(playing)return;initAudio();playing=true;camera.fov=50;last=performance.now();$('#menu').classList.add('hide');$('#hud').classList.remove('hide');if(TOUCH){$('#touch').classList.remove('hide');full()}else try{cv.requestPointerLock?.()?.catch?.(()=>{})}catch(e){}if(!F.on){say('노란 화살표를 따라가면 일거리가 시작됩니다',6);setTimeout(()=>{if(!mis&&!isSea(P.x)&&!meCar()?.t.boat)say(R()<.5?'동쪽 선착장에서 보트를 타면 하와이에 갈 수 있습니다':'서쪽으로 가면 놀이공원과 시장이 있습니다',6)},9000)};roomBox()}
for(const k of['pointerdown','touchend','visibilitychange'])addEventListener(k,()=>{if(au.c&&au.c.state!='running')au.c.resume?.().catch?.(()=>{})});
$('#start').onclick=start;
/* 둘이 하기 화면 */
const two=$('#two'),pad=$('#pad'),no=$('#no'),tip=$('#tip');let code='';
const errT=e=>({timeout:'연결이 늦어집니다. 인터넷을 확인하고 다시 해 주세요.','peer-unavailable':'그런 방이 없습니다. 번호를 다시 확인해 주세요.'}[e?.type]||'지금은 연결할 수 없습니다. 공개 주소(simhyan.github.io)에서 열었는지 확인해 주세요.');
const show=t=>{tip.textContent=t},codeShow=()=>{no.textContent=code.padEnd(5,'·')};
$('#co').onclick=()=>{two.classList.remove('hide');$('#first').classList.add('hide');code='';codeShow();show('한 사람은 방을 만들고, 다른 사람은 그 번호를 누르세요.')};
$('#back').onclick=()=>{two.classList.add('hide');$('#first').classList.remove('hide');N.close()};
let busy=false;$('#make').onclick=async()=>{if(busy)return;busy=true;initAudio();if(TOUCH)full();show('방을 만드는 중입니다');try{await N.open();start()}catch(e){N.close();show(errT(e))}busy=false};
async function enter(){if(busy||code.length<5)return;busy=true;initAudio();if(TOUCH)full();show('들어가는 중입니다');try{await N.join(code);start()}catch(e){N.close();show(errT(e))}busy=false}
for(const k of'123456789<0>'){const b=document.createElement('button');b.textContent=k=='<'?'지움':k=='>'?'입장':k;if(k=='>')b.className='ok';b.onclick=()=>{if(k=='<')code=code.slice(0,-1);else if(k=='>')return enter();else if(code.length<5)code+=k;codeShow()};pad.append(b)}
function roomBox(){const e=$('#room');e.classList.toggle('hide',!(N.wait||N.on));$('#rn').textContent=N.on?'둘이 하는 중':`방 번호 ${roomNo}`;$('#inv').classList.toggle('hide',!N.wait)}
$('#inv').onclick=()=>inviteSheet(location.href.split(/[?#]/)[0]+'?r='+roomNo,`친구 부르기 · 방 번호 ${roomNo}`);
mountBar($('#gqBar'),{full:false});
{const q=/[?&]r=(\d{5})/.exec(location.search);if(q){$('#co').onclick();code=q[1];codeShow();show('입장을 누르면 친구 방으로 들어갑니다.')}}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('#big').textContent='화면을 다시 여는 중';$('#big').style.opacity=1;setTimeout(()=>location.reload(),1200)});

/* ---------- 시작 자리와 차 놓기 ---------- */
{const h=places.치킨;P.x=h.x+9;P.z=h.z-2.5*Math.sign(1);slide(P,.35);P.h=cam.yaw=-PI/2}
for(const[x,z,h,k]of parkedAt)addCar(k==2?'police':pick(['sedan','suv','mini','van']),x,z,h);
{const keep=Object.values(places),free=(x,z)=>!keep.some(p=>hyp(p.x-x,p.z-z)<7);for(const[n,[ax,a,b]]of SEGS.entries())for(const s of[-1,1])if(sr()<(n<SEGS.old?.34:.2)){const o=(sr()-.5)*36+(b-1.5)*S,c=nodeX(a)+s*5.85,x=ax?o:c,z=ax?c:o;if(free(x,z))addCar(pick(['sedan','suv','mini','truck','van','sports'],sr),x,z,ax?(s>0?PI/2:-PI/2):(s>0?0:PI))}}
const pp=places.치킨;{const c=addCar('mini',pp.x-9,pp.z+1.2,PI/2,'#e0a526');for(const o of[...cars])if(o!=c&&hyp(o.x-c.x,o.z-c.z)<6)rmCar(o)}
{const no=(x,z)=>solids.some(s=>x>s.x0-.4&&x<s.x1+.4&&z>s.z0-.4&&z<s.z1+.4),put=(t,x,z,h)=>{if(no(x,z)||cars.some(o=>hyp(o.x-x,o.z-z)<(o.t.two?1.1:3.2)))return;const c=addCar(t,x,z,h);c.roll=-.13;return c};put('moto',P.x-3.4,P.z-.4,-PI/2+.5);put('bike',P.x-3.2,P.z+1.3,-PI/2+.5);scootAt.forEach(([x,z,h],i)=>put(i%5<3?'moto':'bike',x,z,h||0))}
BERTHS.forEach((_,i)=>newBoat(i));
for(let i=0;i<(TOUCH?13:17);i++)newTraffic();for(let i=0;i<(TOUCH?26:36);i++)newPed();
signals(0);for(const c of cars)sync(c,.016,0);camera.position.set(0,17,62);camera.lookAt(0,7,0);refreshStatic();render(P);cullTown(camera);setCity(bakeStreet(glassy.map(m=>[m,1])));
$('#lbar').classList.add('hide');$('#first').classList.remove('hide');
window.G={newIsle,FW,BALL,ZONES,atWheel,THREE,time,wave,surfStep,rideEnd,onStage,erupt,SURF,VOL,FALL,wetAt,gh,seaRoute,shoreAt,grab,release,shoreCount,tired,tumble,riders,get cop(){return police.rest},dress,goIn,goOut,nearDoor,doorOf,toggleView,room,move,fronts,P,cars,peds,cam,places,keys,step,start,act,punch,solids,props,sig,sees,addCar,spd,cameraStep,hud,MIS,startMis,explode,N,F,crash,hurtCar,feel,view,au,enter,setCode(v){code=v},byId,take,knockProp,hurt,sync,carPairs,renderer,scene,camera,crime,draw,setQ,quality,get mis(){return mis},get target(){return targets[0]},get targets(){return targets},get esc(){return esc},get bust(){return bust},get stars(){return stars},set stars(v){stars=v;heat=v},get money(){return money},get prog(){return prog},set playing(v){playing=v}};
requestAnimationFrame(frame);

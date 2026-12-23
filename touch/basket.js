// 농구: 30초 슛 대결. 다섯 자리를 돌며 던질 때마다 달라지는 조준점에 겨눠 던진다. 공은 림과 백보드에 실제로 튕긴다. 골대는 원점 위, 선수는 +z 쪽에 선다.
import {court,ledMap,board,skirt,netMap} from './venue.js';
import {clamp,num,r3,mix,ease,gauss} from './sport.js';
export const TIME=30;const RIM=3.05,RR=.2286,BR=.12,G9=9.8,READY=3.2,PER=3;
// 자리: 각도(도), 거리(m)
const SPOT=[[-58,4.4],[-28,5.6],[0,6.9],[28,5.6],[58,4.4]];
// 조준점까지 남은 거리(화면 짧은 쪽의 10분의 1을 1로): 들어가는 폭, 완벽한 폭. 오래 쥐면 손이 떨린다
const OK=.62,FINE=.26,FIRE=6,HOLD=3.5;
// 들어가는 힘: 놓는 자리에서 골대까지의 첫 속도
export function launch(p,off=0,side=0){const dx=-p[0],dz=-p[2],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,D=L+off,a=(L>6.5?50:53)*Math.PI/180,h=RIM-p[1],v=Math.sqrt(G9*D*D/(2*Math.cos(a)**2*(D*Math.tan(a)-h)));const c=v*Math.cos(a);return[ux*c-uz*side,v*Math.sin(a),uz*c+ux*side]}
// 공 하나를 조금 움직인다. 돌려주는 값: 부딪친 것
export function fly(b,dt){let hit='';const n=Math.ceil(dt/.004),h=dt/n;for(let i=0;i<n;i++){b.v[1]-=G9*h;const oy=b.p[1];for(let k=0;k<3;k++)b.p[k]+=b.v[k]*h;
    const[x,y,z]=b.p;if(oy>=RIM&&y<RIM&&Math.hypot(x,z)<RR-.02&&!b.in){b.in=1;hit='in'}
    // 백보드: z=-.38, 폭 1.83, 높이 2.9~3.97
    if(z<-.38+BR&&z>-.6&&Math.abs(x)<.915&&y>2.85&&y<4.02&&b.v[2]<0){b.p[2]=-.38+BR;b.v[2]*=-.62;b.touch=1;hit=hit||'board'}
    // 림
    const r=Math.hypot(x,z)||1e-6,qx=x/r*RR,qz=z/r*RR,nx=x-qx,ny=y-RIM,nz=z-qz,d=Math.hypot(nx,ny,nz);if(d<BR&&d>1e-5){const ax=nx/d,ay=ny/d,az=nz/d,vn=b.v[0]*ax+b.v[1]*ay+b.v[2]*az;b.p[0]=qx+ax*BR;b.p[1]=RIM+ay*BR;b.p[2]=qz+az*BR;if(vn<0){const e=1.52;b.v[0]-=e*vn*ax;b.v[1]-=e*vn*ay;b.v[2]-=e*vn*az;b.touch=1;if(vn<-.6)hit=hit||'rim'}}
    if(b.in&&b.p[1]<RIM-.02&&b.p[1]>RIM-.5){b.v[0]*=1-5*h;b.v[2]*=1-5*h;if(b.p[1]<RIM-.1&&b.v[1]<-3.2)b.v[1]=-3.2}
    if(b.p[1]<BR&&b.v[1]<0){b.p[1]=BR;b.v[1]*=-.68;b.v[0]*=.8;b.v[2]*=.8;b.fl=(b.fl||0)+1;if(b.v[1]>.7)hit=hit||'floor'}}return hit}
// 조준이 어긋난 만큼 공도 빗나간다: 좌우는 방향, 위아래는 거리(m)
export const aimMiss=(x,y)=>{const q=Math.hypot(x,y),k=q<FINE?.02:.2;return[.02+gauss(.008)+k*-y*(y<0?1.35:.5),k*.9*x+gauss(.006)]};
export function createBasket(K){
  const{THREE}=K;let man,twin=null,clk=null,balls=[],net,nb,nt=0,g0=-1,clock=0,t=0,S=null,cool=0,spot=0,n=0,pts=0,made=0,shots=0,streak=0,fire=0,pose=0,fin=false,msg=null,msgT=0,moveT=9,from=0,live=false,sumT=0,all=null,host=false,ended=false,cpuT=3,beep=9,cur=null,ring=null,goal=[0,0],dot=[0,0],last=null;
  const G={duel:false};
  const place=i=>{const[a,d]=SPOT[i],r=a*Math.PI/180;return[Math.sin(r)*d,Math.cos(r)*d]};
  G.build=root=>{const g=G.env=new THREE.Group();root.add(g);const Sx=1536,w=24,P=Sx/w,X=x=>(x+w/2)*P,Z=z=>(z+6)*P;
    const t=K.canvas(Sx,Sx,g=>{g.clearRect(0,0,Sx,Sx);const blue='#173a70',edge='#122c57';
      g.fillStyle=blue;g.fillRect(X(-2.45),Z(-1.57),4.9*P,5.8*P);g.strokeStyle='#fff';g.lineWidth=P*.055;g.strokeRect(X(-2.45),Z(-1.57),4.9*P,5.8*P);g.beginPath();g.arc(X(0),Z(4.23),1.8*P,0,7);g.stroke();g.beginPath();g.arc(X(0),Z(0),6.75*P,.11,Math.PI-.11);g.stroke();g.beginPath();g.moveTo(X(-6.7),Z(.75));g.lineTo(X(-6.7),Z(-1.57));g.moveTo(X(6.7),Z(.75));g.lineTo(X(6.7),Z(-1.57));g.moveTo(X(-7.6),Z(-1.57));g.lineTo(X(7.6),Z(-1.57));g.stroke();g.strokeRect(X(-7.6),Z(-1.57),15.2*P,18*P);g.beginPath();g.arc(X(0),Z(0),1.25*P,0,Math.PI);g.stroke();
      for(const s of[-1,1])for(const z of[1.2,2.05,2.9,3.6])g.fillRect(X(s*2.45)-(s<0?.16*P:0),Z(z),.16*P,.06*P);
      g.fillStyle=edge;g.fillRect(0,0,Sx,Z(-1.6));g.fillRect(0,0,X(-7.65),Sx);g.fillRect(X(7.65),0,Sx,Sx);g.fillStyle='#e8edf5';g.font=`900 ${P*1.15}px "Noto Sans KR","Malgun Gothic",sans-serif`;g.textAlign='center';g.textBaseline='middle';for(const s of[-1,1])g.fillText('우리집',X(s*5.1),Z(-2.75))});
    g.add(court(K,t,{x:-w/2,z:-6,w},K.tex.arena,{R:20,H:14,y:.3,rep:7}),K.bowl('arena',20,14,.3,7),skirt(19.8,1,'#3c4657','#141b28'));
    const under=new THREE.Mesh(new THREE.PlaneGeometry(90,90).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#05070c',fog:false}));under.position.y=-9;g.add(under);
    // 바닥에 비칠 것은 거꾸로 선 짝을 바닥 아래에 둔다
    const down=new THREE.Group();down.scale.y=-1;g.add(down);const twinOf=m=>{const c=m.clone();c.renderOrder=-6;c.traverse(q=>q.renderOrder=-6);down.add(c);return c};
    const led=ledMap(K,[['우리집게임','#8c1420','#fff','#c42431'],['농구','#0c1118','#ffd45a'],['끝까지 함께','#123c8f','#fff','#1a58cf'],['우리집게임','#e9edf2','#8c1420']],96);
    for(const[len,x,z,r]of[[22.6,0,-5.4,0],[21,-11.3,5.2,Math.PI/2],[21,11.3,5.2,-Math.PI/2]]){const b=board(led,len,.78,'#3d5fa8',16.6);b.children.pop();b.position.set(x,0,z);b.rotation.y=r;g.add(b);twinOf(b)}
    const M=(c,r=.5,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}),add=(geo,mat,x,y,z,o=root)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);o.add(m);return m},hoop=[],put=(...a)=>{const m=add(...a);hoop.push(m);return m};
    const bd=K.canvas(1024,600,(g,w,h)=>{g.fillStyle='#cfe0ee26';g.fillRect(0,0,w,h);const q=g.createLinearGradient(0,0,w,h);q.addColorStop(.12,'#fff0');q.addColorStop(.2,'#ffffff3c');q.addColorStop(.3,'#ffffff10');q.addColorStop(.34,'#ffffff34');q.addColorStop(.42,'#fff0');q.addColorStop(.7,'#fff0');q.addColorStop(.76,'#ffffff22');q.addColorStop(.8,'#fff0');g.fillStyle=q;g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=22;g.strokeRect(24,24,w-48,h-48);g.lineWidth=20;g.strokeRect(w/2-165,h-300,330,250)});
    const steel=M('#2b313b',.35,.55),silver=M('#aab2bd',.3,.6),pad=new THREE.MeshStandardMaterial({roughness:.62,map:K.canvas(256,512,(g,w,h)=>{const q=g.createLinearGradient(0,0,w,0);q.addColorStop(0,'#0e2a5c');q.addColorStop(.25,'#1f55b0');q.addColorStop(.75,'#1a4a9c');q.addColorStop(1,'#0b2149');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#ffffff';g.fillRect(0,h*.1,w,h*.02);g.fillRect(0,h*.88,w,h*.02);g.save();g.translate(w/2,h/2);g.rotate(-Math.PI/2);g.font='900 88px "Noto Sans KR","Malgun Gothic",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('우리집',0,4);g.restore();g.fillStyle='#0004';g.fillRect(0,h*.49,w,2)})});
    const glass=put(new THREE.PlaneGeometry(1.83,1.07),new THREE.MeshBasicMaterial({map:bd,transparent:true,side:THREE.DoubleSide}),0,3.44,-.385);
    // 백보드 틀과 아래 완충대
    for(const s of[-1,1])put(new THREE.BoxGeometry(.045,1.12,.06),silver,s*.93,3.44,-.41);put(new THREE.BoxGeometry(1.9,.045,.06),silver,0,3.99,-.41);put(new THREE.CapsuleGeometry(.05,1.82,6,12).rotateZ(Math.PI/2),pad,0,2.89,-.4);
    // 받침: 기울어 뻗은 두 팔, 감싼 기둥, 바닥 받침
    const arm=(x0,y0,z0,x1,y1,z1,r)=>{const a=new THREE.Vector3(x0,y0,z0),b=new THREE.Vector3(x1,y1,z1),m=put(new THREE.CylinderGeometry(r,r,a.distanceTo(b),14),steel,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.sub(a).normalize())};
    for(const s of[-1,1]){arm(s*.14,2.15,-2.62,s*.3,3.75,-.46,.05);arm(s*.14,1.75,-2.62,s*.3,3.1,-.46,.045)}arm(-.3,3.75,-.47,.3,3.75,-.47,.035);arm(-.3,3.1,-.47,.3,3.1,-.47,.035);arm(0,.5,-2.7,0,2.35,-2.62,.13);
    const cap=(w,h,d,r)=>{const s=new THREE.Shape(),a=w/2-r,b=d/2-r;s.absarc(a,b,r,0,Math.PI/2);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.absarc(-a,-b,r,Math.PI,Math.PI*1.5);s.absarc(a,-b,r,Math.PI*1.5,Math.PI*2);const q=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2,curveSegments:5}).rotateX(-Math.PI/2),p=q.attributes.position,u=q.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h);return q};
    put(cap(.62,1.85,.42,.1),pad,0,.12,-2.42);put(cap(1.05,.34,1.5,.08),M('#1a1f29',.6,.2),0,.02,-3.35);
    // 백보드 위 남은 시간
    const cc=document.createElement('canvas');cc.width=128;cc.height=72;clk={n:-1,g:cc.getContext('2d'),t:new THREE.CanvasTexture(cc)};clk.t.colorSpace=THREE.SRGBColorSpace;put(new THREE.BoxGeometry(.6,.36,.12),steel,0,4.24,-.46);put(new THREE.PlaneGeometry(.54,.3),new THREE.MeshBasicMaterial({map:clk.t}),0,4.24,-.395);
    ring=put(new THREE.TorusGeometry(RR,.018,12,48).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:0xff5418,roughness:.32,metalness:.25,emissive:0x7a2000}),0,RIM,0);put(new THREE.BoxGeometry(.16,.13,.03),M('#e0480f',.4,.3),0,RIM-.03,-.365);put(new THREE.BoxGeometry(.13,.02,.15),M('#ff5418',.4,.3),0,RIM-.005,-.295);
    // 그물: 천처럼 짠 무늬를 입힌 자루
    const N=24,R=8,v=[],uv=[],ix=[];for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){const a=i/N*6.2832,r=RR*(1-.45*Math.sin(j/R*1.5));v.push(Math.cos(a)*r,-j/R*.46,Math.sin(a)*r);uv.push(i/N,1-j/R);if(j<R&&i<N){const k=j*(N+1)+i,o=k+N+1;ix.push(k,o,k+1,k+1,o,o+1)}}nb=new Float32Array(v);const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.BufferAttribute(new Float32Array(v),3));ng.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));ng.setIndex(ix);net=new THREE.Mesh(ng,new THREE.MeshBasicMaterial({map:netMap(K,12,5),transparent:true,side:THREE.DoubleSide,depthWrite:false}));net.position.y=RIM;net.frustumCulled=false;root.add(net);hoop.push(net);hoop.forEach(twinOf);
    man=K.actor('shooter',2.3);root.add(man.o);twin={man:twinOf(man.m),balls:[]};
    const skin=gold=>K.canvas(512,256,(g,w,h)=>{g.fillStyle=gold?'#f0b429':'#d8702a';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){g.fillStyle=Math.random()<.5?'#00000018':'#ffffff18';g.fillRect(Math.random()*w,Math.random()*h,2,2)}g.strokeStyle='#1b1210';g.lineWidth=5;g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);for(const x of[0,w/2]){g.moveTo(x,0);g.lineTo(x,h)}g.stroke();for(const x of[w/4,w*.75]){g.beginPath();g.ellipse(x,h/2,w*.11,h*.42,0,0,7);g.stroke()}});const a=skin(0),b=skin(1);
    for(let i=0;i<5;i++){const q=K.ball(BR,a);q.a=a;q.b=b;q.st=0;q.t=0;root.add(q.o);balls.push(q);twin.balls.push(twinOf(q.m))}};
  // ---------- 진행 ----------
  G.begin=(i,count)=>{t=-READY;who=i;synced=false;pts=made=shots=streak=n=spot=0;fire=0;cool=0;g0=-1;fin=ended=false;moveT=9;pose=0;msg=null;beep=9;cpuT=3;live=false;sumT=0;all=Array.from({length:Math.max(2,count)},()=>[0,0,0]);balls.forEach(b=>{b.st=0;b.seen=false;b.reset()});view(1);hold();K.bar('')};
  const view=k=>{const[x,z]=place(spot),L=Math.hypot(x,z),ux=x/L,uz=z/L,a=K.camera.aspect,b=a<1?4.4:4.1;K.cam(x+ux*b+uz*.7,2.6,z+uz*b-ux*.7,0,a<1?2:2.05,0,K.fov(a<1?50:41,24),k)};
  const handAt=()=>{const[x,z]=place(spot),L=Math.hypot(x,z),ux=x/L,uz=z/L;return[x-ux*.18+uz*.14,2.28,z-uz*.18-ux*.14]};
  const hold=()=>{cur=balls.find(b=>b.st===0)||balls.find(b=>b.st===1&&b.t>1.4)||balls[0];cur.st=2;cur.reset();newAim();cur.gold=n%PER===PER-1;cur.m.material.map=cur.gold?cur.b:cur.a};
  const W=()=>(K.net?1:[1.45,1.1,.9][K.level]);
  // 조준점과 내 점: 골대를 기준으로 한 화면 위 자리. 던질 때마다 둘 다 새로 정한다
  const unit=()=>Math.min(innerWidth,innerHeight)*.1,onScr=a=>{const h=K.px(0,RIM,0),u=unit();return[clamp(h[0]+a[0]*u,u,innerWidth-u),clamp(h[1]+a[1]*u,u*1.3,innerHeight-u*1.6)]};
  const newAim=()=>{const o=goal;do{goal=[(Math.random()*2-1)*3.4,-2+Math.random()*3.6]}while(Math.hypot(goal[0]-o[0],goal[1]-o[1])<1.6);do{const a=Math.random()*6.283,d=2.4+Math.random()*1.6;dot=[goal[0]+Math.cos(a)*d,goal[1]+Math.sin(a)*d]}while(Math.abs(dot[0])>4.6||dot[1]<-2.6||dot[1]>2.6)};
  const shake=()=>{const k=.05+Math.min(.45,Math.max(0,g0-.5)*.16);return[Math.sin(clock*5.1)*k+Math.sin(clock*8.7)*k*.35,Math.cos(clock*4.3)*k+Math.sin(clock*9.9+1)*k*.35]};
  const gap=()=>{const u=unit(),a=onScr(goal),b=onScr(dot),q=g0>=0?shake():[0,0];return[(b[0]-a[0])/u+q[0],(b[1]-a[1])/u+q[1]]};
  G.down=(x,y)=>{if(t<0||t>=TIME||cool>0||moveT<.45||g0>=0||!cur)return;g0=0;last=[x,y];K.snd.play('whoosh',{gain:.2,rate:.7})};
  G.move=(x,y)=>{if(g0<0||!last)return;const u=unit(),h=K.px(0,RIM,0),p=onScr(dot);dot=[(p[0]+(x-last[0])*1.25-h[0])/u,(p[1]+(y-last[1])*1.25-h[1])/u];last=[x,y]};
  G.up=(x,y,cancel)=>{if(g0<0)return;if(cancel&&x<0){g0=-1;return}if(g0<.12){g0=-1;return}shoot()};
  function shoot(){const w=W(),[ex,ey]=gap().map(v=>v/w),q=Math.hypot(ex,ey),perfect=q<FINE;g0=-1;shots++;const b=cur;cur=null;b.st=1;b.t=0;b.in=0;b.touch=0;b.fl=0;b.p3=handAt();b.sp=spot;b.late=t;
    const[off,side]=aimMiss(ex,ey),v=launch(b.p3,off,side);b.f={p:[...b.p3],v,in:0};b.perfect=perfect;b.scored=false;pose=.001;cool=.45;K.snd.play('throw',{gain:.5});K.imp.vib(1,perfect?[15,20,28]:[18]);
    msg=perfect?'완벽!':q<OK?'':Math.abs(ex)>Math.abs(ey)?(ex<0?'왼쪽으로 빗나갔어요':'오른쪽으로 빗나갔어요'):ey>0?'짧아요':'길어요';msgT=.8;if(++n%PER===0){from=spot;moveT=0;spot=(spot+1)%SPOT.length}}
  function score(b){b.scored=true;const far=SPOT[b.sp][1]>6.75,v=((far?3:2)+(fire>0?1:0))*(b.gold?2:1)+(b.perfect&&!b.f.touch?1:0);made++;streak++;pts+=v;nt=.6;K.snd.play('swish');if(b.perfect&&!b.f.touch)K.snd.play('perfect',{at:.05,gain:.7});K.flash(new THREE.Vector3(0,RIM-.1,0),b.gold?1.6:.9,b.gold?'#ffd04a':'#fff');
    if(fire>0)fire=Math.min(10,fire+1);else if(streak>=3){fire=FIRE;K.snd.play('fire');K.imp.hit(3,{light:.2});K.pop('불꽃 슛!')}K.snd.play(b.gold||streak>2?'cheer':'small',{gain:.7});{const big=b.gold||b.perfect&&!b.f.touch;stopT=big?.08:.04;K.imp.play('thump',{gain:big?1.1:.7});K.imp.hit(big?3:2,{light:b.gold?.22:0,p:big?[40,25,75]:[45]});K.puff(0,RIM-.3,0,big?12:6,b.gold?'#ffd04a':'#ffffff',1.8)}bump=`+${v}`;bumpT=1;K.post({k:'p',p:pts,m:made,n:shots})}
  let stopT=0,bump='',bumpT=0,who=0,synced=false;
  // 방장: 점수를 모아 알려 준다
  G.input=(i,m,send)=>{if(!all[i]||m.k!=='p')return;all[i]=[clamp(num(m.p),0,999),clamp(num(m.m),0,99),clamp(num(m.n),0,99)];send({k:'p',S:all})};
  G.state=m=>{if(m.k==='p'&&Array.isArray(m.S))all=m.S.map(a=>Array.isArray(a)?a.slice(0,3).map(num):[0,0,0]);if(m.c!=null&&!synced){synced=true;t=num(m.c);const a=all[who];if(a&&a[0]>pts){pts=a[0];made=a[1];shots=a[2]}}};
  G.hello=send=>send({k:'p',S:all,c:t});
  G.rank=()=>all.map((a,i)=>[i,a[0],a[1]]).sort((a,b)=>b[1]-a[1]);
  G.update=(dt,s)=>{clock+=dt;t+=dt;stopT=Math.max(0,stopT-dt);const left=TIME-t;
    const c=Math.ceil(-t);if(t<0&&c!==beep&&c<=3){beep=c;K.pop(String(c));K.snd.play('beep')}if(t>=0&&!live){live=true;K.pop('시작');K.snd.play('go');K.snd.play('whistle',{gain:.5})}
    const r=Math.ceil(left);if(live&&!fin&&r<=5&&r>0&&r!==beep){beep=r;K.snd.play('beep')}
    if(left<=0&&!fin){fin=true;if(g0>=0)shoot();K.snd.play('buzzer');K.pop('끝!')}
    if(K.count===1&&s.host!==false&&t>0&&!fin){cpuT-=dt;if(cpuT<=0){const L=K.level,a=all[1];cpuT=1.75+Math.random()*.7;a[2]++;if(Math.random()<[.4,.56,.72][L]){a[1]++;a[0]+=(Math.random()<.25?3:2)*(Math.random()<.25?2:1);K.post({k:'p',p:pts,m:made,n:shots})}}}
    if(s.host!==false&&fin&&!ended&&t>TIME+2.8){ended=true;K.finish?.(G.rank())}
    if(cool>0){cool-=dt;if(cool<=0&&!cur)hold()}if(!cur&&cool<=0)hold();
    if(moveT<.45)moveT+=dt;if(pose>0)pose+=dt;if(fire>0){fire-=dt}msgT-=dt;bumpT-=dt;if(g0>=0){g0+=dt;if(g0>HOLD)shoot()}
    view(1-Math.exp(-dt*(moveT<.45||pose&&pose<.5?4.5:9)));
    // 선수
    const i=pose>0&&pose<.42&&moveT<.45?from:spot,[x,z]=place(i),rise=pose>0&&pose<.6?Math.sin(clamp(pose/.6,0,1)*Math.PI)*.34:0;if(pose>.7)pose=0;man.at(x,z,rise);man.cell(g0>=0?(g0>.25?1:0):pose>0?(pose<.07?3:pose<.34?4:5):0);
    for(const b of balls){if(b.st===2){const p=place(spot),L=Math.hypot(...p),k=g0>=0?clamp(g0/.4,0,1):0;b.seen=moveT>.3;const ux=p[0]/L,uz=p[1]/L;b.put(p[0]-ux*.3+uz*.3,1.38+k*.1-(g0>=0?.12:0),p[1]-uz*.3-ux*.3);b.hot=fire>0?0xff7a1a:0;b.step(dt,0)}
      else if(b.st===1){b.t+=dt;b.seen=b.t<3.2;const h=fly(b.f,stopT>0?0:dt);b.put(...b.f.p);if(h==='in'&&!b.scored)score(b);else if(h==='rim'){K.snd.play('rim',{gain:.8,gap:.06});K.shake=Math.max(K.shake,.22);K.imp.play('clang',{gain:.35,rate:.8,gap:.12});K.imp.hit(1,{p:[22]})}else if(h==='board'){K.snd.play('board',{gain:.8,gap:.08});K.imp.play('puk',{gain:.5,gap:.1});K.imp.hit(1,{p:[28]})}else if(h==='floor'){K.snd.play('bounce',{gain:.7/(b.f.fl||1),gap:.05});if(b.f.fl===1&&!b.scored&&!b.out){miss(b)}}
        if(!b.scored&&!b.out&&b.t>2.3)miss(b);b.hot=b.gold?0xffd04a:fire>0||b.perfect?0xff8a2a:0;b.step(dt,-9);if(b.t>3.2){b.st=0;b.seen=false;b.out=0;b.step(0,0)}}
      else{b.seen=false;b.step(dt,0)}}
    if(nt>0){nt-=dt;const p=net.geometry.attributes.position,k=nt>0?nt/.6:0;for(let i=0;i<p.count;i++){const y=nb[i*3+1],d=-y/.44,w=Math.sin((1-k)*13-d*2)*k*d;p.setXYZ(i,nb[i*3]*(1+w*.55),y*(1-w*.3),nb[i*3+2]*(1+w*.55))}p.needsUpdate=true}
    mirror(left);hud(left);K.say(t>0&&t<9&&shots<2?'끌어서 흰 점을 초록 동그라미에 맞추고 떼세요':'')};
  // 바닥에 비친 모습과 백보드 위 시계
  const mirror=left=>{if(!twin)return;const a=man.m;twin.man.position.set(man.o.position.x,a.position.y,man.o.position.z);twin.man.rotation.copy(a.rotation);balls.forEach((b,i)=>{const q=twin.balls[i];q.visible=b.m.visible&&b.p.y<5;q.position.copy(b.p);q.rotation.copy(b.m.rotation);q.material=b.m.material});
    const s=Math.max(0,Math.min(TIME,Math.ceil(left)));if(s!==clk.n){clk.n=s;const g=clk.g;g.fillStyle='#0a0203';g.fillRect(0,0,128,72);g.fillStyle=s<=10?'#ff3a24':'#ffb02e';g.font='900 62px "Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(s),64,39);clk.t.needsUpdate=true}};
  function miss(b){b.out=1;streak=0;fire=0}
  const hud=left=>{const e=K.esc,o=all.map((a,i)=>[i,i===K.me?pts:a[0]]).sort((a,b)=>b[1]-a[1]);K.hud(`<div class="sb bk"><div class="clk${left<=10?' low':''}">${Math.max(0,Math.min(TIME,Math.ceil(left)))}</div><div>${o.map(([i,p])=>`<div class="tm${i===K.me?' on':''}"><span>${e(K.name(i))}</span><b>${p}</b></div>`).join('')}</div></div>`)};
  G.draw=(g,Wd,H)=>{const tall=H>Wd;
    // 남은 공
    const p0=K.px(...(([x,z])=>[x,.05,z])(place(spot)));for(let i=0;i<PER;i++){const k=n%PER,x=p0[0]-39+i*26,y=H-(tall?64:20);g.globalAlpha=i<k?.25:1;g.beginPath();g.arc(x,y,9,0,7);g.fillStyle=i===PER-1?'#ffc93a':'#e87a2e';g.fill();g.lineWidth=2;g.strokeStyle='#000a';g.stroke()}g.globalAlpha=1;
    if(t>=0&&!fin&&cur&&moveT>=.45){const w=W(),u=unit(),a=onScr(goal),[ex,ey]=gap(),b=[a[0]+ex*u,a[1]+ey*u],q=Math.hypot(ex,ey)/w,c=q<FINE?'#8dffac':q<OK?'#ffe27a':'#fff';
      g.fillStyle='#39d66b30';g.beginPath();g.arc(a[0],a[1],OK*w*u,0,7);g.fill();K.ring(a[0],a[1],OK*w*u,'#39d66b',3);K.ring(a[0],a[1],Math.max(4,FINE*w*u),'#c8ffd6',3);
      if(q>OK){g.setLineDash([3,8]);g.lineWidth=2.5;g.strokeStyle='#ffffff90';g.beginPath();g.moveTo(b[0],b[1]);g.lineTo(a[0]-ex/Math.hypot(ex,ey)*-OK*w*u,a[1]+ey/Math.hypot(ex,ey)*OK*w*u);g.stroke();g.setLineDash([])}
      g.lineWidth=6;g.strokeStyle='#000a';for(const s of['#000a',c]){g.strokeStyle=s;g.lineWidth=s===c?2.5:6;g.beginPath();g.arc(b[0],b[1],13,0,7);for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(b[0]+i*9,b[1]+j*9);g.lineTo(b[0]+i*21,b[1]+j*21)}g.stroke()}g.fillStyle=c;g.beginPath();g.arc(b[0],b[1],4.5,0,7);g.fill()}
    const r=K.px(0,RIM+.5,0);if(bumpT>0)K.text(bump,r[0]+46,r[1]+10-(1-bumpT)*34,34,'#ffe27a');if(msgT>0&&msg)K.text(msg,p0[0],K.px(...(([x,z])=>[x,2.55,z])(place(spot)))[1]-10,22,msg==='완벽!'?'#8dffac':'#ffd0a0');
    if(fire>0){const L=Math.min(150,Wd*.3),x=Wd/2-L/2,y=tall?H*.135:16;g.fillStyle='#000a';g.fillRect(x-2,y-2,L+4,12);g.fillStyle='#ff7a1a';g.fillRect(x,y,L*Math.min(1,fire/FIRE),8);K.text('불꽃 +1점',Wd/2,y+30,16,'#ffc27a')}};
  Object.defineProperty(G,'dbg',{get:()=>({goal,dot,gap:t>-9&&gap(),pts,made,shots,t,g0,can:t>=0&&cool<=0&&moveT>=.45&&!!cur,onScr})});
  return G}
createBasket.ART=['shooter','arena'];

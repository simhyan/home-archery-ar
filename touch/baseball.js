// 야구: 투수와 타자의 대결. 양쪽 게이지가 위아래로 움직이고, 초록 칸에 왔을 때 누른다. 왼쪽은 구속(타자는 스윙 힘), 오른쪽은 명중(타자는 때)이다. 크게 높게 빠진 공은 타자 몸에 맞는다. 주루는 없고 주자는 안타에 따라 저절로 나아간다. 화면은 포수 뒤에서 본다.
import {field as turf,ledMap,skirt} from './venue.js';
import {clamp,num,r3,mix,ease,gauss} from './sport.js';
// 구종: 이름, 홈까지 걸리는 시간(초), 휘는 크기(x,y m), 휘기 시작하는 늦기, 제구가 쉬운 폭
export const PITCH=[['직구',.60,0,.04,3,.26],['슬라이더',.69,.36,-.1,4,.18],['커브',.88,.12,-.5,3,.18],['체인지업',.84,-.12,-.2,4,.2],['포크',.72,0,-.42,6,.15]];
const KMH=[[134,158],[122,143],[102,124],[112,131],[118,138]];   // 구종마다 가장 느린 구속과 빠른 구속
const speedOf=(k,v)=>Math.round(mix(...KMH[k],v)),easyOf=(k,v)=>PITCH[k][5]*mix(1.15,.9,v);
// 왼쪽 게이지: t초의 높이(0~1). 초록 칸(SWEET)에서 누르면 힘이 1이고, 벗어날수록 약해진다
const SWEET=.84,BAND=.075,WEAK=.1,RISE=[1.1,.92,.78],SWEEP=[.92,.74,.6],MID=.74,HIT=.05,FOLLOW=[4.2,3.2,2.4];
export const lift=(t,r=1)=>{const u=t/r%2;return Math.pow(u<1?u:2-u,1.7)},powerAt=h=>clamp(1-Math.max(0,Math.abs(h-SWEET)-BAND)/.62,WEAK,1);
const WIND=1.1,LEAD=.085,REL=[-.52,1.86,-16.7],ZX=.3,ZY0=.45,ZY1=1.15,OPEN=.115,SLOW=[1.28,1.08,.94];
const POS=[[0,-17.6],[17.5,-25],[9,-37],[-10,-37],[-18.5,-25],[-36,-73],[0,-89],[36,-73]],BASE=27.43/Math.SQRT2;
export const fence=a=>97+21*Math.cos(2*a);
// 공이 날아가고 구르는 길과 결과. 모든 폰이 같은 계산을 한다
export function fly(p,v){const path=[];let[x,y,z]=p,[vx,vy,vz]=v,b=0,res=null;const dt=1/60,fair=Math.abs(Math.atan2(vx,-vz))<=Math.PI/4;
  for(let i=0;i<540;i++){const s=Math.hypot(vx,vy,vz),k=.0052*s*dt;vx-=vx*k;vy-=vy*k+9.8*dt;vz-=vz*k;x+=vx*dt;y+=vy*dt;z+=vz*dt;
    if(y<.04){y=.04;if(fair===false&&!b){b=1}b++;if(Math.abs(vy)>1.2){vy*=-.42;vx*=.72;vz*=.72}else{vy=0;const q=Math.max(0,1-3.2*dt/Math.max(.5,Math.hypot(vx,vz)));vx*=q;vz*=q}}
    const t=(i+1)*dt,d=Math.hypot(x,z),a=Math.atan2(x,-z),F=fence(a);path.push([x,y,z]);
    if(!res&&!fair){if(b||t>2.4)res={k:'foul',t};}
    else if(!res&&d>=F&&y>=2.6){res={k:b?'double':'hr',t}}
    else if(d>F-.5&&y<2.6&&res?.k!=='hr'){const nx=x/d,nz=z/d,q=vx*nx+vz*nz;if(q>0){vx-=1.4*q*nx;vz-=1.4*q*nz}x=nx*(F-.5);z=nz*(F-.5)}
    if(!res&&t>.12&&y<2.7)for(let f=0;f<8;f++){const in_=f<5,r=Math.hypot(x-POS[f][0],z-POS[f][1]),reach=(in_?4.6:6.9)*Math.max(0,t-(in_?.38:.45))+(b?.75:1.0);if(f===0&&t<.5&&r>.5)continue;if(r<=reach){
      if(!b){res={k:'fly',t,f};break}
      if(in_&&b){const to=Math.hypot(x-BASE,z+BASE),th=t+.75+to/33;res=th<4.15?{k:'ground',t,f}:{k:'single',t,f};break}
      const run=t+.7+d/33;res={k:run<8.5?'single':run<11.4?'double':'triple',t,f};break}}
    if(res&&t>res.t+(res.k==='hr'?1.6:.9))break}
  return{path,res:res||{k:'single',t:path.length/60,f:6}}}
// 맞은 정도(때 e초, 어긋난 거리 dx·dy)와 스윙 힘 p(0~1)로 타구를 만든다. null이면 헛스윙
export function contact(e,dx,dy,rnd=gauss,w=1,p=.5){const r=Math.hypot(dx/(.34*w),dy/(.29*w)),u=Math.abs(e)/(OPEN*w);if(r>=1||u>=1)return null;const q=Math.exp(-r*r*2-u*u*1.7);
  if(q<.14)return{foul:true,q};const s=17+mix(20,34.2,p)*Math.pow(q,.7)+rnd(1.6),la=clamp(14+dy/.29*-46+rnd(6),-28,78)*Math.PI/180,a=clamp(e/(OPEN*w)*62+dx/.34*-8+rnd(7),-88,88)*Math.PI/180;
  return{q,v:[r3(s*Math.cos(la)*Math.sin(a)),r3(s*Math.sin(la)),r3(-s*Math.cos(la)*Math.cos(a))]}}

// 선수 명단: 그림판, 살색, 몸집이 저마다 다르다. 타자는 타석이 끝날 때마다, 투수는 회가 바뀔 때마다 다음 사람이 나온다
const BAT=[['batter',1,1,1],['batter2',1,1.04,1.02],['batter3',1,.97,1.04],['batter',.5,1.1,.97],['batter3',.72,1.07,.95],['batter2',1.35,.95,1.03],['batter',1.12,.92,1.06]];
const PIT=[['pitcher',1,1,1],['pitcher2',1,1.03,1],['pitcher3',1,.97,1.04],['pitcher',.5,1.06,1.03],['pitcher3',.7,1.06,.97],['pitcher2',.6,.96,1.03]];
const TEAM=['#a01c28','#1c429a'],who=(l,team,k)=>{const[sheet,skin,w,h]=l[(team*3+k)%l.length];return{sheet,skin,w,h,team:TEAM[team]}};
export function createBaseball(K){
  const{THREE}=K;let bat,pit,men=[],ball,mode='',swing=-1,done=false,A=null,res=null,tgt={x:0,y:.8},type=0,grip=false,px=0,py=0,late=0,lh=0,lock=null,lv=0,rh=0,rv=0,rq=null,lean=0,swept=null,fl=null,clock=0,rings=[],stopT=0;
  const G={duel:true,shown:0};const ROT=60;
  G.build=root=>{const g=G.env=new THREE.Group();root.add(g);
    const S=2048,P=S/260,X=x=>(x+130)*P,Z=z=>(z+215)*P,grass=['#39692c','#4d8236'];
    const field=K.canvas(S,S,g=>{g.fillStyle='#1c3f1d';g.fillRect(0,0,S,S);g.save();g.beginPath();for(let i=0;i<=60;i++){const a=-Math.PI/4-.12+(Math.PI/2+.24)*i/60,f=fence(clamp(a,-Math.PI/4,Math.PI/4));g.lineTo(X(Math.sin(a)*f),Z(-Math.cos(a)*f))}g.lineTo(X(30),Z(22));g.lineTo(X(-30),Z(22));g.closePath();g.clip();
      for(let i=0;i<40;i++){g.fillStyle=grass[i%2];g.fillRect(0,Z(-150+i*6),S,P*6+1)}g.fillStyle='#d8ffb00f';for(let i=0;i<22;i++)g.fillRect(X(-132+i*12),0,P*6,S);
      g.strokeStyle='#8a5a35';g.lineWidth=P*9;g.beginPath();for(let i=0;i<=60;i++){const a=-Math.PI/4-.12+(Math.PI/2+.24)*i/60,f=fence(clamp(a,-Math.PI/4,Math.PI/4));g.lineTo(X(Math.sin(a)*f),Z(-Math.cos(a)*f))}g.stroke();g.restore();
      g.fillStyle='#9c6a41';g.beginPath();g.arc(X(0),Z(-18.4),29*P,Math.PI*1.04,-Math.PI*.04);g.lineTo(X(2),Z(3));g.lineTo(X(-2),Z(3));g.fill();
      g.save();g.beginPath();const q=BASE-1.6;g.moveTo(X(0),Z(-3.4));g.lineTo(X(q),Z(-BASE));g.lineTo(X(0),Z(-2*BASE+3));g.lineTo(X(-q),Z(-BASE));g.closePath();g.clip();for(let i=0;i<40;i++){g.fillStyle=grass[i%2];g.fillRect(0,Z(-60+i*3),S,P*3+1)}g.restore();
      g.fillStyle='#a37046';g.beginPath();g.arc(X(0),Z(-18.4),2.9*P,0,7);g.fill();g.fillRect(X(-.3),Z(-18.4),0,0);g.fillStyle='#a37046';g.beginPath();g.arc(X(0),Z(0),4*P,0,7);g.fill();
      g.strokeStyle='#f4f1e6';g.lineWidth=2.2;for(const s of[-1,1]){g.beginPath();g.moveTo(X(s*1.2),Z(-1.2));g.lineTo(X(s*69),Z(-69));g.stroke()}g.fillStyle='#fff';for(const[x,z]of[[BASE,-BASE],[0,-2*BASE],[-BASE,-BASE]])g.fillRect(X(x)-4,Z(z)-4,8,8);g.fillRect(X(-.35),Z(-18.5),6,2)});
    const f=turf(field,260,260,K.tex['track/turf'],1.9);f.position.set(0,0,-85);g.add(f);
    const pt=K.canvas(1024,1024,(g,w)=>{const u=w/10,c=w/2;g.clearRect(0,0,w,w);const q=g.createRadialGradient(c,c,u*3.4,c,c,u*4.1);q.addColorStop(0,'#a37046');q.addColorStop(.9,'#9a683f');q.addColorStop(1,'#9a683f00');g.fillStyle=q;g.fillRect(0,0,w,w);for(let i=0;i<5000;i++){g.fillStyle=Math.random()<.5?'#7b4e2b30':'#d1a27530';const a=Math.random()*7,r=Math.sqrt(Math.random())*u*4;g.fillRect(c+Math.cos(a)*r,c+Math.sin(a)*r,2+Math.random()*4,2+Math.random()*3)}
      g.strokeStyle='#f3efe2d0';g.lineWidth=u*.085;for(const s of[-1,1]){g.strokeRect(c+s*u*.98-u*.6,c-u*.95,u*1.2,u*1.9);g.beginPath();g.moveTo(c+s*u*1.25,c-u*1.25);g.lineTo(c+s*u*4.4,c-u*4.4);g.stroke()}
      g.fillStyle='#fffdf5';g.beginPath();const a=u*.23;g.moveTo(c-a,c-a);g.lineTo(c+a,c-a);g.lineTo(c+a,c);g.lineTo(c,c+a);g.lineTo(c-a,c);g.fill()});
    const pm=new THREE.Mesh(new THREE.PlaneGeometry(10,10).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:pt,transparent:true,depthWrite:false}));pm.position.set(0,.006,0);pm.renderOrder=-4;root.add(pm);
    // 담장
    const v=[],uv=[],ix=[],n=64,wall=ledMap(K,[['','#0f3b2a'],['','#0f3b2a'],['우리집게임','#0f3b2a','#e9f2ea'],['','#0f3b2a'],['','#0f3b2a'],['','#0f3b2a'],['끝까지 함께','#0f3b2a','#f4d774'],['','#0f3b2a']],128,4096);{const g=wall.image.getContext('2d'),k=wall.image.width/4096;g.setTransform(k,0,0,k,0,0);g.fillStyle='#0004';for(let x=0;x<4096;x+=128)g.fillRect(x,0,2,128);g.fillStyle='#f2cf3a';g.fillRect(0,0,4096,11);g.fillStyle='#0005';g.fillRect(0,11,4096,3)}
    let s=0,px=0,pz=0;for(let i=0;i<=n;i++){const a=-Math.PI/4-.12+(Math.PI/2+.24)*i/n,F=fence(clamp(a,-Math.PI/4,Math.PI/4)),x=Math.sin(a)*F,z=-Math.cos(a)*F;if(i)s+=Math.hypot(x-px,z-pz);px=x;pz=z;v.push(x,0,z,x,2.62,z);uv.push(s/84,0,s/84,1);if(i<n){const o=i*2;ix.push(o,o+2,o+1,o+1,o+2,o+3)}}
    const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(v,3));fg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));fg.setIndex(ix);g.add(new THREE.Mesh(fg,new THREE.MeshBasicMaterial({map:wall,side:THREE.DoubleSide})),skirt(149,3,'#3a4658','#151c28'));
    for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,15,8),new THREE.MeshBasicMaterial({color:0xffd92e}));p.position.set(s*68.6,7.5,-68.6);g.add(p)}
    const sky=K.bowl('ballpark',150,84,-1,7.5);g.add(sky);
    bat=K.actor('batter',2.23,true);pit=K.actor('pitcher',2.19,true);men=POS.slice(1).map(p=>K.actor('fielder',2.19,true));root.add(bat.o,pit.o,...men.map(m=>m.o));
    ball=K.ball(.055,K.canvas(256,128,(g,w,h)=>{g.fillStyle='#fbf8ef';g.fillRect(0,0,w,h);g.strokeStyle='#c8281e';g.lineWidth=4;g.setLineDash([5,4]);g.beginPath();for(let x=0;x<=w;x+=4)g.lineTo(x,h/2+Math.sin(x/w*Math.PI*4)*h*.27);g.stroke()}));root.add(ball.o)};
  // ---------- 규칙(방장) ----------
  G.fresh=round=>({inn:1,half:0,first:round%2,att:0,def:0,b:0,s:0,o:0,bs:0,run:[0,0],hit:[0,0],bn:[0,0],n:0,hr:0,lt:0,over:false});
  G.turn=D=>{D.def=D.half?1-D.first:D.first;D.att=1-D.def;D.n++};
  G.clean=(D,v0)=>{const k=clamp(Math.round(num(v0.k)),0,4),qs=clamp(num(v0.q),-1,1),q=Math.abs(qs),P=PITCH[k],v=clamp(num(v0.v),0,1),w=easyOf(k,v);let x=clamp(num(v0.x),-.46,.62),y=clamp(num(v0.y),.12,1.5),m=1,wild=0;
    const sd=q<w?.02:.05+(q-w)*.22;if(q>=w)y+=Math.sign(qs)*(q-w)*.55;if(q>.82){wild=1;m=.25}x=r3(x+gauss(sd)-Math.max(0,qs-.7)*3);return{k,x,hb:x<-.5?1:0,y:r3(clamp(y+gauss(sd),.06,1.75)),m,w:wild,g:q<w?1:0,kmh:speedOf(k,v),sp:r3(v),T:r3(P[1]*(K.net?1.06:SLOW[K.level])*mix(1.28,.9,v)*(q<w?.98:1.02))}};
  G.auto=(D,L)=>{const k=Math.random()<.4?0:1+Math.floor(Math.random()*4),edge=Math.random()<[.35,.6,.75][L],out=D.s===2&&Math.random()<.45||Math.random()<.24;if(Math.random()<[.009,.007,.005][L])return{k:0,v:.7,x:-.2,y:.8,q:.93};const sx=Math.random()<.5?-1:1;
    return{k,v:clamp([.35,.5,.62][L]+gauss(.22),0,1),x:out?sx*(.36+Math.random()*.12):edge?sx*.24:gauss(.14),y:k===4||k===2?(out?.3:.5+Math.random()*.2):out&&Math.random()<.5?1.28:.55+Math.random()*.5,q:clamp(gauss([.5,.34,.24][L]),-.95,.7)}};
  const inZone=(x,y)=>Math.abs(x)<=ZX+.04&&y>=ZY0-.04&&y<=ZY1+.04;
  G.len=a=>WIND+a.T;
  G.cpuDef=(D,a,L)=>{if(a.hb)return{at:G.len(a)+.02,d:null};const z=inZone(a.x,a.y),brk=Math.abs(PITCH[a.k][2])+Math.abs(PITCH[a.k][3])*a.m,go=Math.random()<(z?[.72,.82,.88][L]:[.42,.3,.18][L]+(D.s===2?.14:0)+brk*.2);if(!go)return{at:G.len(a)+.02,d:null};
    // 빠른 공에는 때를 놓치기 쉽고, 앞 공과 빠르기가 다르면 속는다
    const e=gauss(([.05,.043,.033][L]+brk*.02)*mix(.8,1.25,a.sp))+(D.lt?clamp((D.lt-a.T)*.2,-.045,.045):0),s=[.14,.105,.08][L]+brk*.05;return{at:G.len(a)+Math.max(0,e),d:{e,x:a.x+gauss(s),y:a.y+gauss(s*.9),p:clamp([.45,.6,.72][L]+gauss(.22),WEAK,1)}}};
  const force=(D,n)=>{let run=0,b=D.bs;if(n===0){if(b&1){if(b&2){if(b&4)run++;b|=4}b|=2}b|=1}else if(n===4){run=1+(b&1)+(b>>1&1)+(b>>2&1);b=0}else{let nb=0;for(let i=0;i<3;i++)if(b>>i&1){const to=i+n;to>=3?run++:nb|=1<<to}nb|=1<<(n-1);b=nb}D.bs=b;D.run[D.def]+=run;D.hr+=run;return run};
  G.judge=(D,a,d)=>{const r={k:'',t:'',show:1.35,run:0};let out=0,end=false;const w=K.net?1.15:D.def===0&&K.count===1?[1.35,1.18,1.05][K.level]:1.05;D.lt=a.T;
    if(a.hb){if(d&&!d.n){r.k='swing';r.e=r3(clamp(num(d.e),-.4,.3));r.x=r3(num(d.x));r.y=r3(num(d.y));D.s++}else{r.k='dead';r.run=force(D,0);end=true;r.show=2}}
    else if(!d||d.n){if(inZone(a.x,a.y)){r.k='strike';D.s++}else{r.k='ball';D.b++}}
    else{const e=num(d.e),x=num(d.x),y=num(d.y),c=contact(e,x-a.x,y-a.y,gauss,w,clamp(num(d.p),0,1));r.e=r3(clamp(e,-.4,.3));r.x=r3(x);r.y=r3(y);
      if(!c){r.k='swing';D.s++}else if(c.foul){r.k='tip';if(D.s<2)D.s++}
      else{const p=[a.x,a.y,-.1],f=fly(p,c.v);r.v=c.v;r.q=r3(c.q);r.k=f.res.k;r.h=f.res.t;r.f=f.res.f;r.show=Math.min(7.2,f.res.t+(r.k==='hr'?3.1:r.k==='foul'?.7:1.9));
        if(r.k==='foul'){if(D.s<2)D.s++}else if(r.k==='fly'||r.k==='ground'){out=1;end=true}else{const n={single:1,double:2,triple:3,hr:4}[r.k];D.hit[D.def]++;r.run=force(D,n);end=true}}}
    if(D.s>=3){r.so=1;out=1;end=true;r.show=1.9}else if(D.b>=4){r.bb=1;r.run=force(D,0);end=true;r.show=1.8}
    if(end){D.b=0;D.s=0;D.bn[D.def]++}D.o+=out;
    const bot=D.half===1,lead=D.run[D.def]-D.run[D.att];
    if(bot&&D.inn>=2&&lead>0){D.over=true;r.show+=.8}
    else if(D.o>=3||D.hr>=5){r.cap=D.o<3?1:0;D.o=0;D.hr=0;D.bs=0;r.sw=1;r.show+=.9;D.half^=1;if(!D.half){D.inn++;if(D.inn>2){if(lead!==0||D.inn>5&&!K.tour)D.over=true;else D.bs=3}}else if(D.inn>=2&&lead<0){D.over=true}else if(D.inn>2)D.bs=3}
    return r};
  G.rank=D=>[0,1].map(i=>[i,D.run[i],D.hit[i]]).sort((a,b)=>b[1]-a[1]);
  // ---------- 화면 ----------
  const iPitch=d=>d&&d.att===K.me,iBat=d=>d&&d.def===K.me,role=d=>iPitch(d)?'p':iBat(d)?'b':'w';
  G.begin=()=>{tgt={x:0,y:.8};type=0;lh=rh=0;lock=rq=null;grip=false;home(1)};
  const home=k=>{const f=K.fov(25,21);K.cam(0,1.72,6.4,0,mix(1.02,1.12,Math.min(1,K.camera.aspect)),-6,f,k)};
  G.onTurn=(d,lateJoin)=>{A=res=null;G.shown=0;swing=-1;done=false;lh=rh=lv=rv=lean=0;lock=rq=null;bat.m.rotation.z=0;if(!iBat(d))grip=false;if(!grip)tgt={x:0,y:.8};swept=null;fl=null;mode='t';bat.look(who(BAT,d.def,d.bn?.[d.def]||0));pit.look(who(PIT,d.att,d.inn-1));men.forEach((m,i)=>m.look({team:TEAM[d.att],skin:[1,.62,1.1,.85,.5,1,.75][i%7],w:[1,1.06,.94,1.02,.97,1.08,1][i%7],h:[1,.97,1.04,1,1.03,.98,1.02][i%7]}));home(1);ball.reset();K.bar(iPitch(d)?'bb':iBat(d)?'bt':'');document.querySelectorAll('#spPitch button').forEach((b,i)=>b.setAttribute('aria-pressed',i===type));bar()};
  const net2=a=>K.net?a[1]:a[K.level],band=()=>iPitch(dd)?easyOf(type,lock??.7)/2:HIT*MID/((A?.T||.75)-LEAD);let dd=null;
  // 두 게이지의 글과 자리. 초록 칸의 가운데(--c)와 폭(--h), 지금 높이(--v)를 넘긴다
  const show=(e,c,h,v,t,u,cls)=>{const q=(a,b)=>e.style.setProperty(a,(b*100).toFixed(1)+'%');q('--c',c);q('--h',h);q('--v',v);if(e.className!==cls)e.className=cls;const k=t+u;if(e.dataset.t!==k){e.dataset.t=k;e.firstElementChild.textContent=t;e.lastElementChild.textContent=u;e.setAttribute('aria-label',t+' '+u)}};
  const bar=()=>{const b=K.el.root.dataset.bar;if(!b)return;const p=lock,P=b==='bb';
    show(K.el.pow,SWEET,BAND,lv,P?'구속':'스윙 힘',p==null?'':P?speedOf(type,p)+'km':p>=1?'최고':p>.75?'세게':p>.4?'보통':'약하게','gz'+(p==null?' run':p>=1?' ok':' set'));
    const w=band(),r=rq==null?'':P?(Math.abs(rq)<easyOf(type,p)?'정확':Math.abs(rq)>.82?'실투':'빗나감'):Math.abs(rq)<HIT?'정확':rq<0?'빠름':'늦음';
    show(K.el.hit,P?.5:MID,w,rv,P?'명중':'타이밍',r,'gz'+(rq!=null?(r==='정확'?' ok':' set'):P&&p!=null||!P&&mode==='a'?' run':''))};
  const good=ok=>{if(ok){K.snd.play('perfect',{gain:.6});K.buzz(20)}else{K.snd.play('tick');K.buzz(8)}};
  // 게이지를 누른 순간의 높이로 정해진다. 왼쪽(0)은 힘, 오른쪽(1)은 던지기나 휘두르기. 공 하나에 한 번씩
  G.power=(side,s)=>{if(!K.el.root.dataset.bar||!s?.d)return;if(side){if(iBat(s.d))swingIt(s);else if(s.phase==='t')throwIt()}else if(lock==null&&!done&&lh>.12){lock=r3(powerAt(lv));rh=0;good(lock>=1);bar()}};
  G.onAct=a=>{A=a;mode='a';K.snd.play('step',{gain:.6,at:.35})};
  const at=u=>{const P=PITCH[A.k],n=P[4],bx=P[2]*A.m,by=P[3]*A.m,[rx,ry,rz]=REL,un=Math.pow(Math.max(0,u),n);return[rx+(A.x-bx-rx)*u+bx*un,ry+(A.y-by-ry)*u+by*un+(u<1?4.9*A.T*A.T*.75*(u-u*u):0),rz*(1-u)]};
  const seen=u=>{const P=PITCH[A.k],n=P[4],w=n*Math.pow(u,n-1)-(n-1)*Math.pow(u,n),k=Math.max(0,u);return[A.x+P[2]*A.m*(Math.min(1,w)-1),A.y+P[3]*A.m*(Math.min(1,w)-1)]};
  // 빈 곳을 끌면 과녁(방망이)이 따라온다. 손가락은 움직인 만큼만, 마우스는 가리킨 자리로 옮긴다
  const aim=(x,y,first)=>{const[a,b]=K.onPlane(x,y,0);if(K.mouse)tgt={x:a,y:b};else if(!first){const[c,d]=K.onPlane(px,py,0);tgt={x:tgt.x+(a-c)*1.15,y:tgt.y+(b-d)*1.15}}px=x;py=y;tgt.x=clamp(tgt.x,iPitch(dd)?-.46:-.62,.62);tgt.y=clamp(tgt.y,.12,1.5)};
  G.down=(x,y,s)=>{if(!s.d||done||!(iPitch(s.d)&&s.phase==='t'||iBat(s.d)))return;grip=true;aim(x,y,true)};
  G.move=(x,y)=>{if(grip&&!done)aim(x,y)};G.up=()=>{grip=false};
  const throwIt=()=>{if(done||lock==null||rh<.12)return;done=true;grip=false;rq=r3(clamp((rv-.5)*2,-1,1));K.act({k:type,v:lock,x:r3(tgt.x),y:r3(tgt.y),q:rq});good(Math.abs(rq)<easyOf(type,lock));bar()};
  const swingIt=s=>{if(s.phase!=='a'||done||!A)return;const t=s.T-WIND;if(t<A.T*.3||t>A.T+.12)return;done=true;swing=0;rq=r3(t+LEAD-A.T);swept=[tgt.x,tgt.y];K.snd.play('whoosh');K.buzz(12);K.reply({e:rq,x:r3(tgt.x),y:r3(tgt.y),p:lock??WEAK});bar()};
  G.press=(k,s)=>{if(k[0]==='p'){if(mode!=='t'||K.el.root.dataset.bar!=='bb'||lock!=null)return;type=+k[1];document.querySelectorAll('#spPitch button').forEach((b,i)=>b.setAttribute('aria-pressed',i===type));bar();K.snd.play('tick')}
    else if(s?.d)G.power(lock==null&&!(iBat(s.d)&&s.phase==='a'&&s.T>WIND)?0:1,s)};
  const NAME={strike:'스트라이크',ball:'볼',swing:'헛스윙',tip:'파울',foul:'파울',fly:'뜬공 아웃',ground:'땅볼 아웃',single:'안타',double:'2루타',triple:'3루타',hr:'홈런!',dead:'데드볼'};
  function start(r,d){res=r;G.shown=0;const x=A.x,y=A.y;
    if(r.e!=null&&swing<0){swing=0;K.snd.play('whoosh')}
    if(r.v){fl=fly([x,y,-.1],r.v);{const hr=r.k==='hr',big=r.q>.55;stopT=hr?.14:big?.09:.04;K.imp.play('whack',{gain:.5+r.q*.7,rate:r.k==='foul'?1.25:1});if(big)K.imp.play('thump',{gain:hr?1.3:1});K.imp.hit(hr?4:big?3:2,{light:hr?.3:0,p:hr?[110,30,60]:big?[40,20,60]:[35]})}K.puff(x,y,0,r.q>.55?10:5,'#f4e6c0',2.6);K.flash(new THREE.Vector3(x,y,.1),r.q>.6?1.5:.8);K.snd.play(r.k==='foul'?'foul':'bat',{gain:.6+r.q*.5,rate:.9+r.q*.2});K.shake=r.q>.6?1:.4;if(r.q>.5&&r.k!=='foul')K.snd.play('small',{at:.2})}
    else if(r.k==='dead'){K.imp.play('thump',{gain:1});K.imp.play('puk',{gain:.8});K.imp.hit(2,{p:[70]});K.shake=.6;K.puff(x,y,.2,8,'#e8dcc0',1.4);K.flash(new THREE.Vector3(x,y,.2),.8)}
    else if(r.k==='tip'){K.snd.play('foul');K.flash(new THREE.Vector3(x,y,.1),.6)}else{K.snd.play('glove');K.imp.play('puk',{gain:.7});K.imp.hit(1,{p:[25]});K.puff(x,y,.9,5,'#d9c39c',.8)}
    late=0}
  function tell(r,d){if(late)return;late=1;const t=r.k==='fly'&&r.v[1]<6?'직선타 아웃':r.so?'삼진 아웃':r.bb?'볼넷':r.k==='double'&&r.f==null?'인정 2루타':NAME[r.k];K.pop(t+(!r.run?'':r.k==='hr'?`\n${r.run}점`:r.bb||r.k==='dead'?'\n밀어내기 1점':r.run===1?'\n3루 주자 득점'.replace('3루 ',r.k==='single'?'3루 ':''):`\n주자 ${r.run}명 득점`));const good=['single','double','triple','hr'].includes(r.k)||r.bb;
    if(r.k==='hr'){K.snd.play('roar');K.buzz([60,40,60,40,120])}else if(r.run)K.snd.play('roar',{gain:.8});else if(r.k==='dead')K.snd.play('ooh',{gain:.9});else if(good)K.snd.play('cheer');else if(r.so||r.k==='fly'||r.k==='ground')K.snd.play(iBat(d)?'ooh':r.so?'cheer':'clap',{gain:.85});else if(r.k==='strike'||r.k==='swing')K.snd.play('small',{gain:.6})}
  G.update=(dt,s)=>{const{T,phase,d}=s;clock+=dt;dd=d;if(!d)return;G.hud(s);
    // 게이지: 왼쪽은 누를 때까지 오르내리고, 투수의 오른쪽은 그다음에, 타자의 오른쪽은 공이 떠날 때부터 움직인다
    if(lock==null&&!done){lh+=dt;lv=lift(lh,net2(RISE))}
    if(iPitch(d)){if(lock!=null&&!done&&phase==='t'){rh+=dt;const u=rh/net2(SWEEP)%2;rv=u<1?u:2-u}if(phase==='a'&&T>.75&&K.el.root.dataset.bar)K.bar('')}
    else if(phase==='a'&&!done)rv=clamp(MID*(T-WIND)/(A.T-LEAD),0,1);
    // 방망이는 공 쪽으로 조금 따라가고, 끌어서 더 맞출 수 있다
    if(phase==='a'&&iBat(d)&&!done&&T>WIND){const[x,y]=seen(clamp((T-WIND)/A.T,0,1)),k=1-Math.exp(-dt*net2(FOLLOW)*(grip?.5:1));tgt.x+=(clamp(x,-.62,.62)-tgt.x)*k;tgt.y+=(clamp(y,.12,1.5)-tgt.y)*k}
    bar();if(stopT>0){stopT-=dt;dt=0}
    if(swing>=0)swing+=dt;
    // 투수
    const t=phase==='a'?T:0;pit.at(0,-17.6);pit.cell(phase!=='a'?0:t<.12?0:t<.58?1:t<.8?2:t<1.0?3:t<1.22?4:t<1.7?5:res&&(res.so||res.k==='swing')?7:6);
    bat.at(-.74,.12);bat.cell(swing>=0?(swing<.035?3:swing<.12?4:swing<.22?5:swing<.75||res?.v?6:7):phase==='a'&&t>WIND-.2?(t<WIND+(A.T*.45)?1:2):res&&res.so&&!res.v?7:0);
    men.forEach((m,i)=>{const p=POS[i+1];if(!(fl&&res.f===i+1))m.at(p[0],p[1]).cell(0)});
    ball.seen=false;ball.hot=0;
    if(phase==='a'&&!fl){const u=(T-WIND)/A.T;if(u>=0){if(u<=1){const p=at(u);ball.put(...p);ball.seen=true}else if(!res){const k=(T-WIND-A.T)/.07;if(k<1){ball.put(A.x,A.y-.05*k,k*1.2);ball.seen=true}}if(u<.05)K.snd.play('throw',{gap:.5})}}
    if(phase==='a'&&iBat(d)&&!done&&T>G.len(A)+(A.hb?0:.14)){done=true;K.reply({n:1})}
    if(s.r&&!res)start(s.r,d);
    if(res){G.shown+=dt;if(fl){const i=Math.min(fl.path.length-1,Math.floor(G.shown*60)),p=fl.path[i],caught=res.f!=null&&G.shown>=res.h;ball.seen=!caught;ball.hot=res.k==='hr'?0xffb347:0;if(!caught)ball.put(...p);
        if(res.f!=null){const S=POS[res.f],e=fl.path[Math.min(fl.path.length-1,Math.floor(res.h*60))],k=clamp((G.shown-.3)/Math.max(.1,res.h-.3),0,1),m=res.f?men[res.f-1]:pit,x=mix(S[0],e[0],ease(k)),z=mix(S[1],e[2],ease(k));m.at(x,z);m.m.scale.x=m.w*(e[0]<S[0]?-1:1);m.cell(k>=1?(G.shown<res.h+.35?(res.k==='fly'?(e[1]>1.2?4:5):5):res.k==='fly'?4:6):G.shown<.3?0:1+Math.floor(clock*9)%3)}
        if(!K.photo){const q=ball.p,kk=1-Math.exp(-dt*(G.shown<.25?1.5:4));const far=Math.min(0,q.z);if(G.shown>.12)K.cam(q.x*.72,Math.max(3.2,q.y*.55+4.5),far*.78+13,q.x,Math.max(1,q.y*.8),far-4,K.fov(30,34),kk)}
        if(G.shown>=res.h)tell(res,d)}
      else{tell(res,d);if(res.k==='dead'){const q=G.shown;lean=Math.sin(Math.min(1,q/.7)*Math.PI)*.24;bat.at(-.74-.25*ease(clamp(q/.3,0,1)),.12);bat.m.rotation.z=lean;ball.put(A.x+q*.5,Math.max(.06,A.y+q*.8-4.9*q*q),.35+q*.6);ball.seen=q<1.4}}
      if(late===1&&G.shown>(res.h||0)+.9){late=2;s.commit();if(res.sw&&!res.next?.over)setTimeout(()=>K.pop((res?.cap?'5점, 공수 교대':'공수 교대')+(res?.next?.bs===3?'\n주자 1, 2루에서 시작':'')),350)}}
    else if(!fl)home(phase==='a'?1-Math.exp(-dt*6):1-Math.exp(-dt*9));
    ball.step(dt,fl?-22:-30,fl?.0045:.0052);
    const r=role(d),two=lock==null?'왼쪽 게이지를 초록 칸에서 누르세요':r==='p'?'오른쪽 게이지를 초록 칸에서 누르세요':'공이 올 때 오른쪽 게이지를 누르세요';K.say(phase==='t'&&r!=='w'?(r==='p'&&s.left<6?`${Math.ceil(s.left)}초 안에 던지세요`:d.n<9?two:''):'')};
  G.hud=({d})=>{const e=K.esc,dots=(n,m,c)=>Array.from({length:m},(_,i)=>`<i class="${i<n?c:''}"></i>`).join('');
    K.hud(`<div class="sb"><div class="tm${d.def===d.first?' on':''}"><span>${e(K.name(d.first))}</span><b>${d.run[d.first]}</b></div><div class="tm${d.def!==d.first?' on':''}"><span>${e(K.name(1-d.first))}</span><b>${d.run[1-d.first]}</b></div><div class="inn">${d.inn}회${d.half?'말':'초'}<svg viewBox="0 0 40 30"><path class="${d.bs&2?'on':''}" d="M20 2l7 7-7 7-7-7z"/><path class="${d.bs&4?'on':''}" d="M10 12l7 7-7 7-7-7z"/><path class="${d.bs&1?'on':''}" d="M30 12l7 7-7 7-7-7z"/></svg></div><div class="bso"><p>볼${dots(d.b,3,'g')}</p><p>스트라이크${dots(d.s,2,'y')}</p><p>아웃${dots(d.o,2,'r')}</p></div></div>`)};
  G.draw=(g,W,H,s)=>{const d=s.d;if(!d||fl)return;const a=K.px(-ZX,ZY1,0),b=K.px(ZX,ZY0,0),w=b[0]-a[0],h=b[1]-a[1];g.lineWidth=2;g.strokeStyle='#ffffffb0';g.fillStyle='#0a142822';g.fillRect(a[0],a[1],w,h);g.strokeRect(a[0],a[1],w,h);g.strokeStyle='#ffffff38';g.lineWidth=1;g.beginPath();for(const i of[1,2]){g.moveTo(a[0]+w*i/3,a[1]);g.lineTo(a[0]+w*i/3,b[1]);g.moveTo(a[0],a[1]+h*i/3);g.lineTo(b[0],a[1]+h*i/3)}g.stroke();
    const m=h/(ZY1-ZY0);
    if(s.phase==='t'&&iPitch(d)&&!done){const p=K.px(tgt.x,tgt.y,0),P=PITCH[type];K.ring(p[0],p[1],m*.1,'#ffd94a',4);g.strokeStyle='#ffd94a';g.lineWidth=3;g.beginPath();g.arc(p[0],p[1],3,0,7);g.stroke();
      if(P[2]||P[3]<-.05){const q=K.px(tgt.x-P[2],tgt.y-P[3],0);g.setLineDash([6,6]);g.beginPath();g.moveTo(...q);g.quadraticCurveTo(q[0],p[1]*.4+q[1]*.6,p[0],p[1]-m*.1);g.stroke();g.setLineDash([])}}
    if(s.phase==='a'&&A&&!res){const u=(s.T-WIND)/A.T;if(iBat(d)&&!done&&u>.1&&u<1.02){const[x,y]=seen(clamp(u,0,1)),easy=!K.net&&K.level===0,al=clamp((u-.1)*8,0,1)*(easy?1:clamp((.84-u)*9,0,1)),p=K.px(x,y,0);if(al>0)K.ring(p[0],p[1],m*(.11+.34*Math.max(0,1-LEAD/A.T-u)),'#7fe3ff',3.5,al*.95)}}
    if(iBat(d)&&!done&&!res){const p=K.px(tgt.x,tgt.y,0);K.ring(p[0],p[1],m*.15,'#ffd94a',grip?4:3,grip?1:.8);g.fillStyle='#ffd94a';g.beginPath();g.arc(p[0],p[1],2.5,0,7);g.fill()}
    // 관중석 앞에서도 공이 보이게 어두운 테를 두른다
    if(s.phase==='a'&&ball.seen&&!res){const q=K.px(ball.p.x,ball.p.y,ball.p.z),e=K.px(ball.p.x+ball.r*ball.m.scale.x,ball.p.y,ball.p.z);g.lineWidth=3;g.strokeStyle='#000a';g.beginPath();g.arc(q[0],q[1],Math.abs(e[0]-q[0])+1.5,0,7);g.stroke()}
    if(swept&&!fl){const p=K.px(swept[0],swept[1],0);K.ring(p[0],p[1],m*.12,'#ffe27a',3,clamp(1-swing*1.2,0,1));if(res&&res.e!=null&&!res.v&&swing<1.6)K.text(Math.abs(res.e)<HIT?'때는 맞았습니다':res.e<0?'조금 빨랐습니다':'조금 늦었습니다',p[0],p[1]-m*.22,17,'#ffe9b0')}
    if(res&&!fl&&res.k!=='dead'&&G.shown<1.2){const p=K.px(A.x,A.y,0);g.fillStyle=res.k==='ball'?'#58b7ff':'#ff5a45';g.beginPath();g.arc(p[0],p[1],m*.075,0,7);g.fill();g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke()}
    if(s.phase==='a'&&A&&s.T<WIND&&iPitch(d))K.text(A.g?'완벽한 제구':A.w?'실투!':'',W/2,H*.3,26,A.g?'#8dffac':'#ff8a6a');
    if(res&&role(d)!=='w')K.text(`${PITCH[A.k][0]} ${A.kmh}km`,b[0]+12,b[1]-4,16,'#fff','left')};
  return G}
createBaseball.ART=['batter','batter2','batter3','pitcher','pitcher2','pitcher3','fielder','ballpark','track/turf'];

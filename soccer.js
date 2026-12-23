// 축구: 키커와 골키퍼의 대결. 승부차기와 벽이 있는 프리킥을 번갈아 찬다. 골대 선은 z=0, 공은 z=거리.
import {field,ledMap,board,skirt} from './venue.js';
import {clamp,num,r3,mix,ease,gauss} from './sport.js';
const GW=3.66,GH=2.44,RB=.11,RUN=1.0,SAVE=.41;
// 공이 가는 길: u는 0~1
export const path=(a,s,u)=>{const L=mix(s.x,a.x,u),w=4*u*(1-u);return[L+a.c*w,mix(RB,a.y,u)+a.h*w,s.z*(1-u)]};
// 골키퍼 손이 시간 안에 닿는 자리. t는 공을 찬 뒤 몸을 던진 때
export function hand(d,T){const dx=d.x,dy=d.y-1,r=Math.hypot(dx,dy),need=.1+r/7.8,k=clamp((T-d.t)/need,0,1);return[dx*k,1+dy*k,k]}
const BEND=[5,8.5];   // 공이 옆으로 휘는 힘의 한계(m/s²): 승부차기, 프리킥
export function createSoccer(K){
  const{THREE}=K;let kick,keep,wall=[],ball,net,A=null,res=null,late=0,swipe=null,done=false,dive=null,clock=0,nt=0,np=[0,0],sp={x:0,z:11},base=null,landed=false,last='';
  const G={duel:true,shown:0},pts=[];
  G.build=root=>{const g=G.env=new THREE.Group();root.add(g);
    const S=1536,w=80,P=S/w,X=x=>(x+w/2)*P,Z=z=>(z+14)*P;
    const t=K.canvas(S,S,g=>{for(let i=0;i<40;i++){g.fillStyle=i%2?'#4c7f34':'#37662a';g.fillRect(0,Z(-14+i*5.5),S,5.5*P+1);const q=g.createLinearGradient(0,Z(-14+i*5.5)-P*.35,0,Z(-14+i*5.5)+P*.35);q.addColorStop(0,i%2?'#37662a':'#4c7f34');q.addColorStop(1,i%2?'#4c7f34':'#37662a');g.fillStyle=q;g.fillRect(0,Z(-14+i*5.5)-P*.35,S,P*.7)}
      // 닳은 자리: 골문 앞, 페널티 지점
      const worn=(x,z,rx,rz,n,a)=>{for(let i=0;i<n;i++){const q=Math.sqrt(Math.random()),b=Math.random()*6.283,r=(.15+Math.random()*.5)*P*(1-q*.5);g.fillStyle=`rgba(${Math.random()<.5?'116,112,58':'98,98,48'},${a*(1-q*.7)})`;g.beginPath();g.ellipse(X(x+Math.cos(b)*rx*q),Z(z+Math.sin(b)*rz*q),r*1.5,r,0,0,7);g.fill()}};worn(0,1,4,1.3,320,.06);worn(0,11.1,.8,.6,60,.05);worn(0,5,3.5,2.5,140,.035);
      g.strokeStyle='#eef2e6';g.lineWidth=P*.12;g.beginPath();g.moveTo(0,Z(0));g.lineTo(S,Z(0));g.stroke();g.strokeRect(X(-20.16),Z(0),40.32*P,16.5*P);g.strokeRect(X(-9.16),Z(0),18.32*P,5.5*P);g.fillStyle='#fff';g.beginPath();g.arc(X(0),Z(11),P*.12,0,7);g.fill();g.beginPath();g.arc(X(0),Z(11),9.15*P,Math.PI*.2,Math.PI*.8);g.stroke()});
    const f=field(t,w,w,K.tex['track/turf'],1.6);f.position.set(0,0,w/2-14);g.add(f);
    // 관중석은 통로가 골대 뒤에 오게 반 칸 돌린다
    K.tex.pitch.offset.x=.5;g.add(K.bowl('pitch',42,33,.1,4),skirt(41.6,1.15,'#8a95a3','#3b4654','#27331f'));
    const led=ledMap(K,[['우리집게임','#0a2560','#d9e2f2','#103c90'],['축구','#101a2c','#d9e2f2'],['끝까지 함께','#6d111b','#efdcdc','#8f1d28'],['우리집게임','#0c1118','#e0bb55'],['FAIR PLAY','#0a4a3e','#d8ebe5','#0c6653']],74);
    const ad=board(led,70,.95,'#4d7fd8',23.4);ad.position.set(0,0,-6.6);g.add(ad);for(const s of[-1,1]){const b=board(led,46,.95,'#4d7fd8',23.4);b.position.set(s*31,0,16);b.rotation.y=-s*Math.PI/2;g.add(b)}
    // 골대 뒤 그물 버팀대
    const pole=new THREE.MeshBasicMaterial({color:'#8b949e'});for(const s of[-1,1]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,2.6,8),pole);m.position.set(s*3.9,1.3,-2.5);g.add(m)}
    // 골대
    const white=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.35}),bar=(L,x,y,z,rx,rz)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,L,14),white);m.position.set(x,y,z);m.rotation.set(rx,0,rz);root.add(m)};bar(GH+.06,-GW-.06,GH/2,0,0,0);bar(GH+.06,GW+.06,GH/2,0,0,0);bar(GW*2+.24,0,GH+.06,0,0,Math.PI/2);
    // 그물: 뒤, 위, 옆. 공이 맞은 데가 출렁인다
    const v=[],ix=[],id=new Map(),D=1.9,at=(x,y,z)=>{const k=[x,y,z].map(r3).join();if(!id.has(k)){id.set(k,v.length/3);v.push(x,y,z)}return id.get(k)},sheet=(n,m,f)=>{for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){if(i<n)ix.push(at(...f(i/n,j/m)),at(...f((i+1)/n,j/m)));if(j<m)ix.push(at(...f(i/n,j/m)),at(...f(i/n,(j+1)/m)))}};
    sheet(46,16,(a,b)=>[mix(-GW,GW,a),GH*b,-D+b*.55]);sheet(46,9,(a,b)=>[mix(-GW,GW,a),GH,-(D-.55)*b]);for(const s of[-1,1])sheet(11,16,(a,b)=>[s*GW,GH*b,-(D-b*.55)*a]);
    const ng=new THREE.BufferGeometry();base=new Float32Array(v);ng.setAttribute('position',new THREE.BufferAttribute(new Float32Array(v),3));ng.setIndex(ix);net=new THREE.LineSegments(ng,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.42}));net.frustumCulled=false;root.add(net);
    keep=K.actor('keeper',2.16,true);kick=K.actor('kicker',2.05,true);wall=[0,1,2,3].map(i=>{const w=K.actor('wall',2.05,true);w.i=i;return w});root.add(keep.o,kick.o,...wall.map(w=>w.o));
    ball=K.ball(RB,K.canvas(512,256,(g,w,h)=>{g.fillStyle='#f6f7f8';g.fillRect(0,0,w,h);const P=[[0,1],[0,-1]];for(let i=0;i<5;i++){P.push([i/5*w,.45],[(i+.5)/5*w,-.45])}for(const[x,y]of P){const la=Math.asin(y),cy=h/2-la/Math.PI*h,k=1/Math.max(.25,Math.cos(la));for(const o of[-w,0,w]){g.beginPath();for(let j=0;j<5;j++){const a=j/5*6.283-1.57;g.lineTo(x+o+Math.cos(a)*27*k,cy+Math.sin(a)*27)}g.closePath();g.fillStyle='#14181f';g.fill()}}}));root.add(ball.o)};
  // ---------- 규칙(방장) ----------
  G.fresh=r=>({first:r%2,n:0,att:0,def:1,kicks:[[],[]],x:0,z:11,fk:false,over:false});
  G.turn=D=>{const n=D.n++,pair=n>>1;D.att=n%2?1-D.first:D.first;D.def=1-D.att;if(n%2===0){D.fk=pair<5&&pair%2===1;D.z=D.fk?r3(18+Math.random()*4):11;D.x=D.fk?r3((Math.random()<.5?-1:1)*(2+Math.random()*5)):0}};
  const timeOf=(D,p)=>(.98-.42*p)*(D.fk?1.45:1)*(K.net?1.04:[1.18,1.04,.94][K.level]),most=(D,T)=>BEND[D.fk?1:0]*T*T/8;
  // 공은 처음 찬 쪽으로 떠나 중력과 회전만큼만 휜다. 그보다 크게 휘게 그으면 덜 휘어서 그만큼 옆으로 벗어난다
  G.clean=(D,v)=>{const p=clamp(num(v.p),0,1),T=timeOf(D,p),c0=clamp(num(v.c),-4,4),m=most(D,T),c=clamp(c0,-m,m),sd=.05+Math.max(0,p-.72)*1.1+clamp(num(v.w),0,1)*1.6;const x=clamp(num(v.x)+(c0-c)*4,-14,14)+gauss(sd),y=clamp(num(v.y),RB,4.6)+Math.abs(gauss(sd*.8))*(p>.72?1:.4);
    return{x:r3(x),y:r3(Math.max(RB,y)),c:r3(c),p:r3(p),h:r3(9.8*T*T/8),T:r3(T)}};
  const clear=(D,v)=>{const w=wallAt(D),T=timeOf(D,v.p),m=most(D,T),p=path({...v,c:clamp(v.c,-m,m),h:9.8*T*T/8},{x:D.x,z:D.z},w.u);return Math.abs(p[0]-w.x)>1.3||p[1]>2.25};
  G.auto=(D,L)=>{let v;for(let i=0;i<[2,4,9][L];i++){v=pick(D,L);if(!D.fk||clear(D,v))break}return v};
  const pick=(D,L)=>{const s=Math.random()<.5?-1:1,p=.35+Math.random()*.4,e=[.75,.5,.32][L];let y=Math.random()<.5?.3+Math.random()*.5:1.3+Math.random()*.7,c=D.fk?gauss(.8):gauss(.18),m=most(D,timeOf(D,p))*1.05;c=clamp(c,-m,m);return{x:s*(2.5+Math.random()*.7)+gauss(e),y:Math.max(.12,y+gauss(e*.5)),c,p}};
  G.len=a=>RUN+a.T;
  G.cpuDef=(D,a,L)=>{const know=Math.random()<[.42,.6,.75][L],e=[.6,.45,.32][L],far=Math.abs(a.x);let x,y,t;if(know){x=a.x+gauss(e);y=a.y+gauss(e);t=[.3,.23,.17][L]*(D.fk?1.6:1)+Math.random()*.1}else{x=(Math.random()<.5?-1:1)*(1.4+Math.random()*1.6);y=.4+Math.random()*1.2;t=-.12+Math.random()*.2}
    return{at:RUN+Math.max(0,t)+.02,d:{x:clamp(x,-3.6,3.6),y:clamp(y,.15,2.4),t:r3(t)}}};
  const wallAt=D=>{const d=Math.hypot(D.x,D.z),k=9.15/d,x=D.x*(1-k),z=D.z*(1-k),side=D.x>0?1:-1;return{x:x+side*.55,z,u:k}};
  G.judge=(D,a,v)=>{const r={k:'',show:2.5},sp={x:D.x,z:D.z},d=v&&!v.n?{x:clamp(num(v.x),-3.9,3.9),y:clamp(num(v.y),.1,2.7),t:clamp(num(v.t),-RUN,a.T+.3)}:null;if(d)r.d={x:r3(d.x),y:r3(d.y),t:r3(d.t)};
    if(D.fk){const w=wallAt(D),p=path(a,sp,w.u);if(Math.abs(p[0]-w.x)<1.05&&p[1]<2.1){r.k='wall';r.u=r3(w.u);r.show=2.1}}
    if(!r.k){const ax=Math.abs(a.x),post=ax>GW-.05&&ax<GW+.17&&a.y<GH+.1||ax<GW&&a.y>GH-.06&&a.y<GH+.17;
      if(d){const[hx,hy,k]=hand(d,a.T+.03),q=Math.hypot(hx-a.x,(hy-a.y)*.9),body=Math.hypot((hx*.55-a.x)*1,(1-a.y)*.55);if(a.y<2.75&&(q<SAVE||body<.42)&&!(ax>GW+.2)){r.k='save';r.c=q<.24||body<.3&&Math.abs(a.x)<.6?1:0}}
      else if(Math.hypot(a.x,(a.y-1)*.6)<.42)r.k='save',r.c=1;
      if(!r.k)r.k=post?'post':ax<GW&&a.y<GH?'goal':'miss'}
    const g=r.k==='goal'?1:0;D.kicks[D.att].push(g);const s=D.kicks.map(k=>k.reduce((a,b)=>a+b,0)),n=D.kicks.map(k=>k.length),left=n.map(k=>Math.max(0,5-k));
    if(n[0]>=5&&n[1]>=5){if(n[0]===n[1]&&s[0]!==s[1]||n[0]>=12&&n[0]===n[1]&&!K.tour)D.over=true}else if(s[0]>s[1]+left[1]||s[1]>s[0]+left[0])D.over=true;if(D.over)r.show+=1;return r};
  G.rank=D=>[0,1].map(i=>[i,D.kicks[i].reduce((a,b)=>a+b,0),D.kicks[i].length]).sort((a,b)=>b[1]-a[1]);
  // ---------- 화면 ----------
  let stopT=0;const isK=d=>d&&d.att===K.me,isG=d=>d&&d.def===K.me;
  const cam=k=>{const L=Math.hypot(sp.x,sp.z),b=K.camera.aspect<1?7:6.8,x=sp.x*(1+b/L),z=sp.z*(1+b/L),dist=Math.hypot(x,z),wide=2*Math.atan((GW+1.1+Math.abs(sp.x)*.12)/dist)*180/Math.PI;K.cam(x,2.9,z,0,K.camera.aspect<1?-.1:.05,0,K.fov(33,Math.max(wide,29)),k)};
  G.begin=()=>{last=''};
  G.onTurn=d=>{A=res=null;G.shown=0;swipe=null;done=false;dive=null;landed=false;late=0;sp={x:d.x,z:d.z};ball.reset();ball.put(sp.x,RB,sp.z);ball.seen=true;cam(1);pts.length=0;const w=wallAt(d);wall.forEach((a,i)=>{a.o.visible=d.fk;a.at(w.x+(i-1.5)*.5,w.z);a.cell(i)});kick.o.visible=true;K.snd.play('whistle',{gain:.7,at:.2});
    if(last!==(d.fk?'f':'p')+d.n){last=(d.fk?'f':'p')+d.n;const k=d.kicks[0].length+d.kicks[1].length;if(k===0||k>=10&&k%2===0||d.n%2===1)K.pop(k>=10?'서든데스':d.fk?'프리킥':'승부차기')}};
  G.onAct=a=>{A=a;done=isK(null)};
  G.down=(x,y,s)=>{if(s.phase==='t'&&isK(s.d)&&!done){const q=K.px(sp.x,RB,sp.z);if(Math.hypot(x-q[0],y-q[1])>Math.max(90,innerHeight*.3))return;swipe=[[x,y,performance.now()]];return}
    if(s.phase==='a'&&isG(s.d)&&!dive&&A){const[a,b]=K.onPlane(x,y,0);dive={x:r3(clamp(a,-3.9,3.9)),y:r3(clamp(b,.1,2.7)),t:r3(s.T-RUN)};K.buzz(15);K.snd.play('whoosh',{gain:.6});K.reply(dive)}};
  G.move=(x,y)=>{if(swipe&&!done){const p=swipe.at(-1);if(Math.hypot(x-p[0],y-p[1])>3)swipe.push([x,y,performance.now()])}};
  G.up=(x,y,cancel)=>{const s=swipe;if(!s||done)return;if(cancel){swipe=null;return}G.move(x,y);const a=s[0],b=s.at(-1),L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<50||b[1]>a[1]-24){swipe=null;return}
    // 끝난 자리가 노리는 곳, 휘어진 만큼이 감아차기, 빠르기가 힘
    const[tx,ty]=K.onPlane(b[0],b[1],0);let m=0;for(const p of s){const k=((p[0]-a[0])*(b[1]-a[1])-(p[1]-a[1])*(b[0]-a[0]))/L;if(Math.abs(k)>Math.abs(m))m=k}
    let len=0;for(let i=1;i<s.length;i++)len+=Math.hypot(s[i][0]-s[i-1][0],s[i][1]-s[i-1][1]);const wild=clamp((len/L-1.3)*2,0,1);   // 구불구불하거나 되돌아온 선은 헛맞은 공이 된다
    const sec=Math.max(.05,(b[2]-a[2])/1000),px=K.px(sp.x*.5+.5,1,sp.z*.5)[0]-K.px(sp.x*.5-.5,1,sp.z*.5)[0],p=clamp((L/innerHeight/sec-.7)/3.2,0,1)*(1-wild*.8);done=true;swipe.end=clock;K.act({x:r3(tx),y:r3(Math.max(RB,ty)),c:r3(-m/Math.max(20,px)*1.2),p:r3(p),w:r3(wild)})};
  function ripple(dt){if(nt<=0)return;nt-=dt;const p=net.geometry.attributes.position,k=nt>0?Math.sin((.9-nt)*15)*Math.exp(-(.9-nt)*4.2):0,push=nt>0?Math.exp(-(.9-nt)*3):0;for(let i=0;i<p.count;i++){const x=base[i*3],y=base[i*3+1],z=base[i*3+2],w=Math.exp(-((x-np[0])**2+(y-np[1])**2)/.9)*(z<-.4?1:.15);p.setXYZ(i,x,y,z-w*(.55*push+.18*k))}p.needsUpdate=true}
  const TX={goal:'골!',save:'막았다!',miss:'빗나갔다',post:'골대!',wall:'벽에 막혔다'};
  function start(r,d){res=r;G.shown=0;late=0;if(r.d&&!dive)dive=r.d;const me=isK(d)?1:isG(d)?-1:0;K.pop(TX[r.k]);
    if(r.k==='goal'){nt=.9;np=[A.x,A.y];K.snd.play('net');K.snd.play('roar',{at:.08});K.shake=.6;stopT=.06;K.imp.play('thump',{gain:1.1});K.imp.hit(3,{light:me>0?.22:0,p:me>0?[50,30,80]:[40]})}else if(r.k==='save'){K.snd.play('save');K.snd.play('cheer',{at:.1});K.flash(new THREE.Vector3(A.x,A.y,.1),1.2);K.shake=.5;stopT=.08;K.imp.play('puk',{gain:1.2});K.imp.play('thump');K.imp.hit(3,{p:me<0?[60,30,80]:[40]});K.puff(A.x,A.y,.2,9,'#ffffff',2.2)}else if(r.k==='post'){K.snd.play('post');K.snd.play('ooh',{at:.15});K.shake=.5;stopT=.07;K.imp.play('clang');K.imp.hit(3,{p:[30,20,90]});K.flash(new THREE.Vector3(A.x,A.y,.1),.9)}else{if(r.k==='wall'){K.snd.play('save');stopT=.05;K.imp.play('puk');K.imp.hit(2,{p:[45]})}K.snd.play('ooh',{at:.1})}}
  G.update=(dt,s)=>{const{T,phase,d}=s;clock+=dt;if(!d)return;if(!dive&&s.pre?.d&&!isG(d))dive=s.pre.d;if(stopT>0){stopT-=dt;dt=0}ripple(dt);cam(1-Math.exp(-dt*5));K.bar('');
    const t=phase==='a'?T:-1,end=G.len(A||{T:9});
    // 키커: 비스듬히 달려와 찬다
    const L=Math.hypot(sp.x,sp.z),bx=sp.x/L,bz=sp.z/L,k=clamp(t/RUN,0,1),kx=sp.x-.34+mix(K.camera.aspect<1?-.62:-1.5,0,ease(k))+bx*mix(2.3,.25,ease(k)),kz=sp.z+bz*mix(2.3,.28,ease(k))+.02;kick.at(t>RUN+.9?kx:kx,kz);
    kick.cell(t<0||t<.1?0:t<RUN-.2?1+Math.floor(t*7)%2:t<RUN-.04?3:t<RUN+.1?4:t<RUN+.7||!res?5:res.k==='goal'?6:7);if(t>.1&&t<RUN-.2)K.snd.play('step',{gap:.16,gain:.6});
    const sw=res&&res.k==='wall'?mix(0,1,1):0;
    // 공
    ball.hot=0;let spin=0;
    if(t>=RUN&&A){const tt=t-RUN,u=tt/A.T;if(!landed){landed=true;K.snd.play('kick',{gain:.7+A.p*.4});K.puff(sp.x,.05,sp.z,8,'#4f8f45',1.6+A.p);K.imp.play('thump',{gain:.6+A.p*.6});K.imp.hit(A.p>.6?2:1,{p:[25+Math.round(A.p*45)]})}
      const stop=res&&res.k==='wall'?res.u:1;spin=-24;if(A.p>.75)ball.hot=0xffc27a;
      if(u<=stop||!res)ball.put(...path(A,sp,Math.min(u,res?stop:1.0)));
      else{const q=G.shown;if(res.k==='goal'){const z=-Math.min(1.75,q*9),y=q<.2?A.y:Math.max(RB,A.y-4.9*(q-.2)**2);ball.put(clamp(A.x,-3.5,3.5),y,z);spin=q<.4?-12:0}
        else if(res.k==='save'){if(res.c){const h=keepPos();ball.put(h[0],Math.max(RB,h[1]),.25);spin=0}else{const s=A.x<0?-1:1;ball.put(A.x+s*q*5,Math.max(RB,A.y+q*2.5-4.9*q*q),q*3.4)}}
        else if(res.k==='post'){const s=Math.abs(A.x)>GW-.1?-Math.sign(A.x):0;ball.put(A.x+s*q*2.5,Math.max(RB,A.y+(A.y>GH-.1?-1:.5)*q-4.9*q*q),q*6.5)}
        else if(res.k==='wall'){const p=path(A,sp,stop);ball.put(p[0]+q*1.8*(A.c>0?1:-1),Math.max(RB,p[1]+q*2.6-4.9*q*q),p[2]+q*4.5)}
        else{const p=path(A,sp,1),o=path(A,sp,.96),v=.04*A.T;ball.put(p[0]+(p[0]-o[0])/v*q,Math.max(RB,p[1]+(p[1]-o[1])/v*q-4.9*q*q),p[2]+(p[2]-o[2])/v*q)}}}
    if(phase==='t'){ball.put(sp.x,RB,sp.z)}ball.step(dt,spin,.0052);
    // 벽: 공이 올 때 뛴다
    if(d.fk){const w=wallAt(d),j=A&&t>RUN?clamp((t-RUN)/(A.T*w.u)-.45,0,1.1):0,y=Math.sin(Math.min(1,j)*Math.PI*.9)*.42;wall.forEach((a,i)=>{a.cell(j>0&&j<1.05?4+i:i);a.m.position.y=y})}
    // 골키퍼
    if(phase==='a'&&isG(d)&&!dive&&T>end+.06&&!done){done=true;K.reply({n:1})}
    if(s.r&&!res)start(s.r,d);if(res)G.shown+=dt;
    pose(t-RUN,dt);
    if(res&&!late&&G.shown>.7){late=1;s.commit()}
    G.hud(s);K.say(phase==='t'?(isK(d)?(s.left<6?`${Math.ceil(s.left)}초 안에 차세요`:d.fk?'공에서 골대로 밀어 차세요. 휘게 밀면 벽을 돌아갑니다':'공에서 골대로 밀어 차세요. 빠를수록 셉니다'):isG(d)?'키커가 차면 막을 자리를 누르세요':''):'')};
  let hp=[0,1];const keepPos=()=>hp;
  function pose(tt,dt){const m=keep.m;m.rotation.z=0;m.scale.x=1;if(!dive||tt<dive.t){const b=Math.sin(clock*5)*.1;keep.at(b*(dive?0:1),.1);keep.cell(res&&res.k==='save'&&res.c?6:res&&G.shown>.8?7:0);hp=[0,1];return}
    const end=A?A.T:9,t=res&&tt>end?end+Math.min(.12,tt-end):tt,[hx,hy,k]=hand(dive,t),s=dive.x<0?-1:1,ax=Math.abs(dive.x),fall=res?Math.max(0,G.shown-.1):0;hp=[hx,hy];
    let c,gx,gy;if(ax<.75){c=dive.y>1.45?5:0;gx=0;gy=c===5?1.97:1}else if(k<.22){c=1;gx=.55;gy=1}else if(dive.y>1.5){c=4;gx=.69;gy=1.55}else if(dive.y>.75){c=3;gx=.67;gy=.48}else{c=2;gx=.71;gy=.33}
    if(res&&G.shown>1.25)c=res.k==='save'?6:7;keep.cell(c);m.scale.x=s;let x,y;if(c===1||c===6||c===7){x=c===1?hx*.5:hx*.65;y=0}else{x=hx-s*gx;y=hy-gy;if(c===0)y=0;y=Math.max(0,y-4.9*fall*fall)}keep.at(x,.1,y);if(c===6&&res.c)hp=[x,1.25]}
  G.hud=({d})=>{const e=K.esc,row=i=>`<div class="tm${d.att===i?' on':''}"><span>${e(K.name(i))}</span><em>${Array.from({length:Math.max(5,d.kicks[0].length,d.kicks[1].length)},(_,k)=>`<i class="${d.kicks[i][k]==null?'':d.kicks[i][k]?'g':'x'}"></i>`).slice(-5).join('')}</em><b>${d.kicks[i].reduce((a,b)=>a+b,0)}</b></div>`;K.hud(`<div class="sb so">${row(d.first)}${row(1-d.first)}<div class="inn">${d.fk?`프리킥 ${Math.round(Math.hypot(d.x,d.z))}m`:'승부차기'}</div></div>`)};
  G.draw=(g,W,H,s)=>{const d=s.d;if(!d)return;
    if(swipe&&swipe.length>1&&isK(d)){const al=swipe.end?clamp(1-(clock-swipe.end)*1.6,0,1):1;if(al>0){g.globalAlpha=al;g.lineCap=g.lineJoin='round';for(const[w,c]of[[13,'#0007'],[7,'#ffe27a']]){g.lineWidth=w;g.strokeStyle=c;g.beginPath();swipe.forEach(p=>g.lineTo(p[0],p[1]));g.stroke()}g.globalAlpha=1;const p=swipe.at(-1);if(!swipe.end)K.ring(p[0],p[1],15,'#ffe27a',3)}}
    else if(s.phase==='t'&&isK(d)){const p=K.px(sp.x,RB,sp.z),q=(clock*.7)%1;K.ring(p[0],p[1],18+q*26,'#ffe27a',3,1-q)}
    if(s.phase==='a'&&A&&!res&&isG(d)){const u=(s.T-RUN)/A.T,easy=!K.net&&K.level===0;if(u>.06&&u<1){const x=A.x+A.c*4*(1-u)*(1-u)*(d.fk?.8:1),y=A.y,al=clamp((u-.06)*9,0,1)*(easy?1:clamp((.8-u)*9,0,1));if(al>0){const p=K.px(clamp(x,-5,5),clamp(y,.1,3.2),0),m=K.px(1,0,0)[0]-K.px(0,0,0)[0];K.ring(p[0],p[1],m*(.2+.5*(1-u)),'#7fe3ff',3.5,al*.95)}}}
    if(dive&&isG(d)&&(!res||G.shown<.8)){const p=K.px(dive.x,dive.y,0),m=K.px(1,0,0)[0]-K.px(0,0,0)[0];K.ring(p[0],p[1],m*SAVE*.8,'#ffe27a',3,.9)}};
  return G}
createSoccer.ART=['keeper','kicker','wall','pitch','track/turf'];

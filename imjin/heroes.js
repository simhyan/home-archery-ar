// 장수 셋: 저마다 무기와 움직임이 다르다. 기관총은 모두 쓴다
import * as THREE from 'three';
import {bin} from './army.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),rnd=(a=1,b=0)=>b+Math.random()*(a-b);
export const HEROES=[
 {k:'sword',name:'조선 장수',wn:'환도',txt:'칼을 크게 휘둘러 둘레를 쓸어버린다',btn:['베기','강타','칼'],size:[1,1],pit:.20},
 {k:'spear',name:'정기룡',wn:'장창',txt:'말을 몰아 적진을 뚫던 장수. 긴 창으로 멀리 찌르고 꿰뚫는다',btn:['찌르기','돌파','창'],size:[1.035,1.075],belly:1,pit:.24,idle:'sidle',run:'srun',up:.12,tip:[.9,1.98],horse:1.35,arc:'#ffb27a',
  // 짧게 두 번 찌르고, 휩쓸고, 깊이 찌르고, 크게 돌린다
  CB:[{c:'thrust',f:1,h:[5,12],e:17,sp:1.5,r:5.2,arc:.75,d:13,push:4,go:3.6,thr:1},{c:'thrust',f:1,h:[5,12],e:17,sp:1.7,r:5.2,arc:.75,d:13,push:4,go:3.6,thr:1},{c:'heavy',f:6,h:[10,16],e:21,sp:1.1,r:4.9,arc:3.4,d:14,push:6,go:3,ti:-.1},{c:'thrust',f:0,h:[5,13],e:19,sp:1.25,r:6,arc:.9,d:22,push:9,up:3,go:6.5,thr:1,big:1},{c:'heavy',f:49,h:[51,57],e:63,sp:1.05,r:5.3,arc:6.3,d:21,push:9,up:5,go:3,ti:.05,big:1}],
  ST:[{c:'thrust',f:0,h:[4,15],e:21,sp:.55,r:5.4,arc:1.5,d:36,push:9,up:5.5,go:21,big:1,dash:1,thr:1},{c:'a2',f:2,h:[5,9],e:19,sp:.9,r:5.2,arc:2.6,d:24,push:3,up:9,go:3,ti:1.2,big:1},{c:'heavy',f:28,h:[32,37],e:46,sp:1,r:5.8,arc:4.6,d:28,push:12,up:5,go:5,ti:0,big:1},{c:'heavy',f:49,h:[51,57],e:64,sp:.95,r:6.6,arc:6.3,d:31,push:11,up:7,go:2,ti:0,big:1},{c:'heavy',f:64,h:[76,79],e:92,sp:1.25,r:7,arc:6.3,d:42,push:9,up:10,go:4,slam:1,big:1}]},
 {k:'bow',name:'황진',wn:'각궁',txt:'이치 고개를 활로 지킨 장수. 멀리서 꿰뚫고 화살비를 내린다',btn:['쏘기','화살비','활'],size:[.985,.93],belly:-1,pit:.05,aim:'bwi',run:'run3',tip:null,arc:'#ffe2a0',
  CB:[{c:'bwd',f:18,h:[33,36],e:39,sp:1.75,bow:1,d:19,go:0,push:4},{c:'bwd',f:18,h:[33,36],e:39,sp:1.95,bow:1,d:19,go:0,push:4},{c:'bwd',f:14,h:[33,36],e:42,sp:1.5,bow:3,d:15,go:0,push:6,big:1}],
  ST:[{c:'bwd',f:4,h:[34,37],e:45,sp:1.35,bow:9,d:26,go:0,push:4,up:4,big:1},{c:'bwd',f:10,h:[33,36],e:42,sp:1.35,bow:5,d:19,go:0,push:8,up:3,big:1},{c:'bwd',f:6,h:[33,36],e:44,sp:1.2,bow:8,d:38,go:0,push:9,up:7,big:1}]}];
// ── 무기 모양. 오른손 뼈(20) 자리에 맞춘 처음 자세로 만든다
export function pack(L,bone){const P=[],N=[],C=[],U=[],I=[];for(const[g,c,m=0,R=0]of L){const o=P.length/3,q=g.attributes,ix=g.index;for(let i=0;i<q.position.count;i++){P.push(q.position.getX(i),q.position.getY(i),q.position.getZ(i));N.push(q.normal.getX(i),q.normal.getY(i),q.normal.getZ(i));C.push(...c);U.push(m,R)}for(let i=0;i<(ix?ix.count:q.position.count);i++)I.push(o+(ix?ix.getX(i):i))}
  const g=new THREE.BufferGeometry(),n=P.length/3,F=(k,a,s)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));F('position',P,3);F('normal',N,3);F('color',C,3);F('uv',U,2);F('ao1',new Array(n).fill(1),1);const b=new Float32Array(n*2),w=new Float32Array(n*2);for(let i=0;i<n;i++){b[i*2]=bone;w[i*2]=1}g.setAttribute('bi',new THREE.BufferAttribute(b,2));g.setAttribute('bw',new THREE.BufferAttribute(w,2));g.setIndex(I);return g}
const HX=-.815,HY=1.41,cyl=(a,b,l,z,n=10)=>new THREE.CylinderGeometry(a,b,l,n).rotateX(Math.PI/2).translate(0,0,z);
const vary=(a,b)=>{const k=rnd(a,b);return v=>v*k};   // 가닥마다 밝기만 다르게(색은 그대로)
function spear(){const L=[],lac=[.16,.035,.022],gold=[.62,.42,.16],st=[.62,.65,.70],red=[.42,.02,.02];L.push([cyl(.0165,.0185,3.0,.12),lac,.15]);for(const z of[-1.2,-.35,.42,1.15,1.52])L.push([cyl(.0225,.0225,.045,z),gold,1]);L.push([cyl(.006,.022,.17,-1.44),st,1]);
  // 날: 가운데가 볼록한 버들잎
  const P=[],I=[],n=16;for(let i=0;i<=n;i++){const t=i/n,w=.040*Math.pow(Math.sin(Math.PI*Math.min(1,.16+t*.84)),.75)*(t>.55?Math.pow((1-t)/.45,.6):1)+.001,h=.011*(1-t*.8),z=1.60+t*.46;P.push(w,0,z,0,h,z,-w,0,z,0,-h,z)}for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4;I.push(a,b,a+4,b,b+4,a+4)}const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(P,3));b.setIndex(I);const f=b.toNonIndexed();f.computeVertexNormals();L.push([f,st,1]);
  for(const s of[1,-1])L.push([new THREE.ConeGeometry(.013,.13,4).rotateZ(-s*1.15).translate(s*.075,0,1.60),st,1]);
  // 붉은 상모
  for(let i=0;i<44;i++){const a=i*2.4,l=rnd(.24,.15);L.push([new THREE.ConeGeometry(.0065,l,4).rotateX(Math.PI).translate(0,-l/2,0).rotateX(1.25+rnd(.3,-.3)).rotateZ(a).translate(0,0,1.50),red.map(vary(1.4,.7)),0])}
  return L.map(([g,c,m])=>[g.translate(HX,HY,0),c,m])}
function bow(){const L=[],P=(t)=>{const s=Math.sign(t),a=Math.abs(t),y=a<.8?a*.66:.528+(a-.8)*.42,z=a<.8?-.055-.17*Math.pow(a/.8,1.7):-.225+.62*(a-.8)*(.7+a*.6);return V(0,s*y,z+.02)};
  const seg=(a,b,r0,r1,c,m=0)=>{const n=10,q=[];for(let i=0;i<=n;i++)q.push(P(a+(b-a)*i/n));const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q),n*2,1,8),p=g.attributes.position,uv=g.attributes.uv,cu=new THREE.CatmullRomCurve3(q);for(let i=0;i<p.count;i++){const t=uv.getX(i),o=cu.getPointAt(Math.min(1,t)),r=r0+(r1-r0)*t;p.setXYZ(i,o.x+(p.getX(i)-o.x)*r*1.55,o.y+(p.getY(i)-o.y)*r,o.z+(p.getZ(i)-o.z)*r)}L.push([g,c,m])};
  const hon=[.36,.17,.06],blk=[.03,.025,.022],red=[.36,.03,.02],gold=[.62,.42,.16];seg(-.12,.12,.019,.019,red,.1);for(const s of[1,-1]){seg(s*.12,s*.78,.0165,.0125,hon,.35);seg(s*.78,s*1,.0135,.0085,blk,.2);for(const t of[.14,.45,.78]){const p=P(s*t);L.push([new THREE.TorusGeometry(.019,.005,5,12).rotateX(Math.PI/2).translate(p.x,p.y,p.z),gold,1])}}
  const a=P(1),b=P(-1);L.push([new THREE.CylinderGeometry(.0028,.0028,a.y-b.y,4).translate(0,0,a.z-.005),[.75,.70,.58],0]);return L.map(([g,c,m])=>[g.translate(HX,HY,0),c,m])}
// 등에 메는 화살통
function quiver(){const L=[],R=g=>g.rotateZ(.42).translate(-.14,1.24,-.215);L.push([R(new THREE.CylinderGeometry(.062,.05,.52,12)),[.13,.045,.025],.1]);for(const y of[-.25,-.05,.24])L.push([R(new THREE.CylinderGeometry(.066,.066,.022,12).translate(0,y,0)),[.60,.40,.15],1]);for(let i=0;i<11;i++){const x=Math.sin(i*2.4)*.038,z=Math.cos(i*2.4)*.038;L.push([R(new THREE.CylinderGeometry(.0045,.0045,.3,4).translate(x,.36,z)),[.42,.30,.16],0]);for(const a of[0,1.57])L.push([R(new THREE.BoxGeometry(.034,.10,.002).rotateY(a+i).translate(x,.45,z)),i%3?[.72,.68,.58]:[.45,.05,.04],0])}return L}
// ── 투구와 어깨. 몸 모형에서 원래 것(세모 5822~6796번)을 빼고 저마다 다른 것을 얹는다
const ell=(pr,n=22,a0=0,a1=Math.PI*2)=>{const P=[],I=[],full=a1-a0>6.28;for(const[y,rx,rz,cz=.013,w=0]of pr)for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;P.push(Math.sin(a)*rx,y+w*Math.sin(a*2)**2,cz+Math.cos(a)*rz)}for(let r=0;r<pr.length-1;r++)for(let i=0;i<n;i++){const a=r*(n+1)+i,b=a+n+1;I.push(a,a+1,b,b,a+1,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();if(full){const q=g.attributes.normal;for(let r=0;r<pr.length;r++){const a=r*(n+1),b=a+n,v=V().fromBufferAttribute(q,a).add(V().fromBufferAttribute(q,b)).normalize();q.setXYZ(a,v.x,v.y,v.z);q.setXYZ(b,v.x,v.y,v.z)}}return g};
const stud=(x,y,z,r=.0075)=>new THREE.SphereGeometry(r,7,5).translate(x,y,z),ST_=[.30,.32,.36],DK=[.035,.036,.042],GO=[.56,.33,.085],HAIR=[.012,.010,.009];
// 정기룡: 뾰족하게 솟은 검은 첨주, 흰 말총, 징 박은 긴 드림
function helm1(){const L=[],put=(g,c,m)=>L.push([g,c,m]);
  put(ell([[1.70,.112,.132],[1.74,.115,.135],[1.80,.106,.124],[1.86,.080,.094],[1.92,.046,.053],[1.98,.020,.023],[2.03,.012,.013]]),DK,.85);
  for(let i=0;i<8;i++){const a=i*Math.PI/4+.39,P=[[1.75,.117,.137],[1.80,.109,.127],[1.86,.083,.097],[1.92,.049,.056],[1.98,.022,.025]].map(([y,x,z])=>V(Math.sin(a)*x,y,.013+Math.cos(a)*z));put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),8,.0042,5),ST_,1)}
  put(ell([[1.712,.1185,.1385],[1.722,.121,.141],[1.744,.121,.141],[1.754,.117,.137]]),GO,1);for(let i=0;i<16;i++){const a=i*Math.PI/8;put(stud(Math.sin(a)*.122,1.733,.013+Math.cos(a)*.142),ST_,1)}
  {const g=ell([[1.722,.119,.139],[1.712,.128,.168],[1.700,.134,.192]],12,-1.05,1.05);put(g,DK,.8);put(ell([[1.703,.1345,.190],[1.697,.1355,.195]],12,-1.05,1.05),GO,1)}
  // 이마의 쇠뿔 장식
  for(const s of[1,-1])put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s*.012,1.765,.146),V(s*.055,1.80,.158),V(s*.082,1.87,.150),V(s*.078,1.94,.132)]),12,.0078,6),GO,1);put(new THREE.SphereGeometry(.020,12,8).scale(1,1,.6).translate(0,1.768,.146),GO,1);
  // 창날 꼭지와 흰 말총
  put(new THREE.CylinderGeometry(.017,.022,.022,10).translate(0,2.035,.013),GO,1);put(new THREE.ConeGeometry(.013,.19,6).translate(0,2.14,.013),[.62,.65,.70],1);
  for(let i=0;i<120;i++){const a=i*2.4,l=rnd(.40,.24),o=Math.sin(a)*.5,k=rnd(1.25,.75);const c=new THREE.QuadraticBezierCurve3(V(Math.sin(a)*.012,2.045,.013+Math.cos(a)*.012),V(Math.sin(a)*.055*k,2.085,-.035+Math.cos(a)*.045),V(o*.10*k,2.045-l,-.150-.05*k));put(new THREE.TubeGeometry(c,6,.0036,3),[.78,.74,.66].map(vary(1.1,.62)),0)}
  // 드림: 세 겹 비늘
  for(let r=0;r<4;r++){const y=1.722-r*.046,q=.004+r*.0065;put(ell([[y,.115+q,.133+q],[y-.026,.120+q,.138+q],[y-.056,.127+q,.145+q]],26,1.02,Math.PI*2-1.02),r%2?[.045,.050,.085]:[.030,.034,.062],.45);for(let i=0;i<14;i++){const a=1.10+i*(Math.PI*2-2.2)/13;put(stud(Math.sin(a)*(.124+q),y-.030,.013+Math.cos(a)*(.142+q),.0055),GO,1)}}return L}
// 황진: 넓은 전립, 공작 깃, 구슬 끈
function helm2(){const L=[],put=(g,c,m)=>L.push([g,c,m]),FE=[.030,.026,.024];
  put(ell([[1.600,.070,.060,-.030],[1.65,.092,.092,-.014],[1.70,.099,.112,.000],[1.76,.099,.115,.006]],20,1.15,Math.PI*2-1.15),HAIR,.12);
  put(ell([[1.752,.246,.256,.013,.010],[1.760,.248,.258,.013,.010],[1.766,.180,.192,.013,.004],[1.768,.112,.128],[1.80,.108,.124],[1.845,.099,.114],[1.880,.074,.086],[1.893,.030,.035],[1.895,.001,.001]],30),FE,.08);put(ell([[1.752,.246,.256,.013,.010],[1.758,.17,.18],[1.760,.10,.11]],30),[.16,.018,.014],0);
  put(ell([[1.750,.2475,.2575,.013,.010],[1.763,.2495,.2595,.013,.010]],30),GO,.9);put(ell([[1.772,.1125,.1285],[1.792,.1115,.1275]]),[.34,.025,.018],.1);put(ell([[1.7705,.1135,.1295],[1.7745,.1135,.1295]]),GO,1);put(ell([[1.790,.1125,.1285],[1.794,.1125,.1285]]),GO,1);
  put(new THREE.SphereGeometry(.018,12,8).translate(0,1.785,.140),[.10,.42,.26],.35);put(new THREE.SphereGeometry(.014,10,8).translate(0,1.905,.013),GO,1);
  // 붉은 상모와 공작 깃 둘
  for(let i=0;i<70;i++){const a=i*2.4,k=rnd(1,.6);put(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0,1.905,.010),V(Math.sin(a)*.05*k,1.935,.01+Math.cos(a)*.05*k),V(Math.sin(a)*.085*k,1.862,Math.cos(a)*.085*k)),4,.0032,3),[.46,.025,.02].map(vary(1.3,.6)),0)}
  for(const s of[1,.45]){const c=new THREE.QuadraticBezierCurve3(V(-.03*s,1.90,0),V(-.10*s,2.02,-.10),V(-.16*s,1.93,-.33));put(new THREE.TubeGeometry(c,10,.0028,4),[.32,.24,.10],0);for(let i=0;i<34;i++){const t=.30+.70*i/33,p=c.getPoint(t),l=.034*Math.sin(Math.PI*Math.min(1,t*.93))+.006;for(const q of[1,-1])put(new THREE.ConeGeometry(.0048,l,3).rotateZ(-q*1.05).translate(p.x+q*l*.42,p.y+.002,p.z-l*.3),t>.84&&t<.95?[.03,.10,.42]:[.03,.20,.10],.25)}}
  // 턱 끈 구슬
  for(const s of[1,-1])for(let i=0;i<9;i++){const t=i/9;put(stud(s*(.104-.066*t*t),1.748-.158*t,.052+.052*t,i%3?.0062:.0085),i%3?[.40,.16,.04]:[.10,.42,.26],.3)}return L}
// 머리카락 술: 뿌리에서 부풀었다가 늘어지는 가는 가닥
const tuft=(put,n,x,y,z,r,len,c,back=0)=>{for(let i=0;i<n;i++){const a=i*2.39996,k=Math.sqrt((i+.5)/n),R=r*(.55+.45*k)*rnd(1.08,.92),l=len*rnd(1.12,.82);put(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(V(x,y,z),V(x+Math.sin(a)*R*.7,y+.030*(1.2-k),z+Math.cos(a)*R*.7),V(x+Math.sin(a)*R*1.12,y-l*.25,z+Math.cos(a)*R*1.12-back*.4),V(x+Math.sin(a)*R*1.02,y-l,z+Math.cos(a)*R*1.02-back)),6,.0027,3),c.map(vary(1.35,.5)),0)}};
// 띠에 돋은 넝쿨무늬
const vine=(put,rx,rz,y,h,n,c)=>{for(let i=0;i<n;i++){const P=[];for(let k=0;k<=9;k++){const t=k/9,a=(i+t)/n*Math.PI*2,q=1+.004/rx;P.push(V(Math.sin(a)*rx*q,y+Math.sin(t*Math.PI*2)*h,.013+Math.cos(a)*rz*q))}put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),12,.0021,5),c,1,.30)}};
// 조선 장수: 네 쪽 쇠를 금빛 이음쇠로 물린 둥근 투구, 붉은 상모와 삼지창, 비늘 드림
function helm0(){const L=[],put=(g,c,m,r)=>L.push([g,c,m,r]),IR=[.115,.120,.135],W=[[1.700,.112,.132],[1.725,.1145,.1345],[1.760,.1125,.1325],[1.795,.1065,.1255],[1.830,.0955,.1125],[1.862,.0795,.0935],[1.890,.0590,.0690],[1.912,.0370,.0430],[1.925,.0180,.0200]];
  put(ell(W,56),IR,.9,.36);
  // 이음쇠 넷: 가운데 줄과 양옆 테
  for(let q=0;q<4;q++)for(const d of[-.105,0,.105]){const a=q*Math.PI/2+d;put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(W.slice(1).map(([y,x,z])=>V(Math.sin(a)*(x+.0015),y+.001,.013+Math.cos(a)*(z+.0015)))),18,d?.0030:.0066,6),GO,1,.30)}
  for(let q=0;q<4;q++)for(let k=0;k<6;k++){const[y,x,z]=W[1+k];for(const d of[-.055,.055]){const a=q*Math.PI/2+d;put(stud(Math.sin(a)*(x+.002),y+.012,.013+Math.cos(a)*(z+.002),.0034),GO,1,.3)}}
  // 이마 띠
  put(ell([[1.706,.1165,.1365],[1.712,.1195,.1395],[1.744,.1195,.1395],[1.750,.1165,.1365]],56),[.40,.23,.06],1,.38);for(const y of[1.710,1.746])put(new THREE.TorusGeometry(1,.022,6,56).rotateX(Math.PI/2).scale(.1205,.13,.1405).translate(0,y,.013),GO,1,.28);vine(put,.1200,.1400,1.728,.0085,14,GO);
  // 챙: 옻칠한 가죽에 쇠테
  {const V0=ell([[1.722,.119,.139,.013],[1.716,.128,.158,.013],[1.706,.135,.178,.013],[1.700,.137,.186,.013]],28,-1.12,1.12);put(V0,[.028,.020,.018],.25,.30);put(ell([[1.718,.119,.139,.013],[1.698,.136,.185,.013]],28,-1.12,1.12),[.03,.022,.02],0);
   const P=[];for(let i=0;i<=20;i++){const a=(i/20-.5)*2.24;P.push(V(Math.sin(a)*.1375,1.700,.013+Math.cos(a)*.1865))}put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),36,.0033,6),GO,1,.30)}
  // 이마 앞 금빛 장식판과 구슬
  put(new THREE.SphereGeometry(.026,18,12).scale(1,1.25,.45).translate(0,1.752,.150),GO,1,.27);put(new THREE.SphereGeometry(.0105,14,10).translate(0,1.754,.163),[.30,.015,.012],.3,.16);
  // 꼭지: 연꽃 받침, 구슬, 간주
  put(new THREE.LatheGeometry([[.0,0],[.034,.0],[.036,.004],[.028,.010],[.018,.014],[.020,.022],[.015,.030],[.0085,.036],[.0085,.085],[.0150,.092],[.0165,.101],[.0110,.110],[.0070,.116],[.0070,.135],[0,.136]].map(([x,y])=>new THREE.Vector2(x,y)),22).translate(0,1.918,.013),GO,1,.27);
  tuft(put,190,0,2.012,.013,.050,.085,[.42,.018,.014]);
  // 삼지창
  const pr=(x0,x1,y0,y1)=>put(new THREE.ConeGeometry(.0052,y1-y0,8).scale(1,1,.55).translate((x0+x1)/2,(y0+y1)/2,.013),ST_,1,.26);pr(0,0,2.05,2.165);for(const s of[1,-1]){put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0,2.062,.013),V(s*.020,2.064,.013),V(s*.027,2.080,.013),V(s*.025,2.105,.013)]),10,.0036,6),ST_,1,.26);put(new THREE.ConeGeometry(.0044,.036,8).scale(1,1,.55).translate(s*.0245,2.120,.013),ST_,1,.26)}
  // 드림: 가죽 비늘 다섯 줄과 털 테
  const A0=1.06,A1=Math.PI*2-1.06;for(let r=0;r<5;r++){const y=1.712-r*.036,q=.004+r*.0058,n=26;put(ell([[y+.004,.114+q,.133+q],[y-.034,.121+q,.140+q]],40,A0,A1),[.020,.016,.020],0);for(let i=0;i<n;i++){const a=A0+(A1-A0)*(i+(r%2?.5:.0)+.25)/(n+.5),k=rnd(1.2,.8);const g=new THREE.BoxGeometry(.0275,.043,.0032,2,2,1),p=g.attributes.position;for(let v=0;v<p.count;v++){const yy=p.getY(v);p.setX(v,p.getX(v)*(yy<-.01?.72:1));p.setZ(v,p.getZ(v)+.0022*(1-(p.getX(v)/.014)**2))}g.computeVertexNormals();g.rotateX(-.13).rotateY(a).translate(Math.sin(a)*(.1215+q),y-.016,.013+Math.cos(a)*(.1405+q));put(g,[.105*k,.030*k,.022*k],.15,.38);if(i%2===r%2)put(stud(Math.sin(a)*(.1255+q),y-.008,.013+Math.cos(a)*(.1445+q),.0032),GO,1,.3)}}
  for(let i=0;i<230;i++){const a=A0+(A1-A0)*i/229,t=rnd(.012,-.004);put(new THREE.ConeGeometry(.0042,rnd(.034,.020),3).rotateX(Math.PI-.35).rotateY(a).translate(Math.sin(a)*.1505,1.534+t,.013+Math.cos(a)*.1695),[.085,.050,.028].map(vary(1.6,.5)),0)}
  return L}
// 왜장: 줄 돋은 옻칠 투구, 사슴뿔, 끈으로 엮은 목가리개, 쇠 탈
const lace=(put,y0,y1,x0,z0,x1,z1,a0,a1,n,c)=>{const m=(x0+x1)/2+.006,mz=(z0+z1)/2+.006;for(let i=0;i<n;i++){const a=a0+(a1-a0)*(i+.5)/n,s=Math.sin(a),k=Math.cos(a),v=rnd(1.2,.72),g=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(s*x0,y0,.013+k*z0),V(s*m,(y0+y1)/2,.013+k*mz),V(s*x1,y1,.013+k*z1)),3,.0046,4);put(g,c.map(q=>q*v),0)}};
function kabuto(){const L=[],put=(g,c,m,r)=>L.push([g,c,m,r]),LQ=[.013,.011,.013],RD=[.26,.014,.012],W=[[1.700,.118,.138],[1.730,.1215,.1415],[1.765,.1200,.1400],[1.800,.1125,.1315],[1.832,.0985,.1155],[1.858,.0785,.0925],[1.876,.0530,.0620],[1.886,.0270,.0310]];
  put(ell(W,64),LQ,.35,.30);for(let q=0;q<32;q++){const a=(q+.5)*Math.PI/16;put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(W.slice(1).map(([y,x,z])=>V(Math.sin(a)*(x+.0012),y,.013+Math.cos(a)*(z+.0012)))),12,.0023,4),q%8===0?GO:[.030,.026,.030],q%8===0?1:.5,.28)}
  for(let q=0;q<32;q++){const a=q*Math.PI/16;put(stud(Math.sin(a)*.1235,1.742,.013+Math.cos(a)*.1435,.0036),GO,1,.3)}
  put(new THREE.LatheGeometry([[0,.026],[.010,.026],[.013,.021],[.011,.014],[.020,.010],[.028,.004],[.030,-.003],[.026,-.006]].map(([x,y])=>new THREE.Vector2(x,y)).reverse(),22).translate(0,1.886,.013),GO,1,.28);
  put(ell([[1.692,.1200,.1400],[1.697,.1245,.1445],[1.716,.1245,.1445],[1.721,.1205,.1405]],56),[.34,.19,.05],1,.36);
  // 챙과 금테
  put(ell([[1.722,.122,.142],[1.720,.129,.156],[1.713,.135,.169],[1.707,.137,.175]],30,-1.15,1.15),LQ,.35,.24);put(ell([[1.716,.121,.141],[1.705,.136,.174]],30,-1.15,1.15),RD,0,.5);{const P=[];for(let i=0;i<=22;i++){const a=(i/22-.5)*2.3;P.push(V(Math.sin(a)*.1375,1.707,.013+Math.cos(a)*.1755))}put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),40,.0032,6),GO,1,.3)}
  // 앞장식: 해 모양 판
  put(new THREE.CylinderGeometry(.034,.034,.005,36).rotateX(Math.PI/2-.16).translate(0,1.792,.163),GO,1,.22);put(new THREE.TorusGeometry(.034,.0032,8,36).rotateX(-.16).translate(0,1.792,.164),[.42,.24,.06],1,.32);
  // 사슴뿔: 굵기가 줄며 갈라진다
  const horn=(P,r0,r1,n=16)=>{const cu=new THREE.CatmullRomCurve3(P),g=new THREE.TubeGeometry(cu,n,1,9),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const t=uv.getX(i),o=cu.getPointAt(Math.min(1,t)),b=1+.10*Math.sin(t*46+uv.getY(i)*12),r=(r0+(r1-r0)*t)*(t>.86?Math.sqrt(Math.max(.02,(1-t)/.14)):1)*b;p.setXYZ(i,o.x+(p.getX(i)-o.x)*r,o.y+(p.getY(i)-o.y)*r,o.z+(p.getZ(i)-o.z)*r)}g.computeVertexNormals();put(g,[.44,.25,.065],1,.34)};
  for(const s of[1,-1]){horn([V(s*.030,1.770,.150),V(s*.080,1.815,.158),V(s*.128,1.895,.150),V(s*.152,1.990,.128),V(s*.150,2.085,.104),V(s*.128,2.150,.092)],.0125,.0045,26);horn([V(s*.100,1.842,.156),V(s*.140,1.858,.176),V(s*.168,1.898,.186)],.0085,.003);horn([V(s*.145,1.950,.138),V(s*.196,1.975,.140),V(s*.232,2.035,.128)],.0088,.003);horn([V(s*.153,2.040,.116),V(s*.190,2.080,.108),V(s*.204,2.135,.096)],.0072,.0028)}
  // 목가리개 네 단
  const A0=1.02,A1=Math.PI*2-1.02;for(let r=0;r<4;r++){const y=1.690-r*.042,x=.126+r*.0165,z=.146+r*.0150;put(ell([[y,x,z],[y-.004,x+.006,z+.006],[y-.030,x+.016,z+.015],[y-.036,x+.015,z+.014]],48,A0,A1),LQ,.35,.28);put(ell([[y-.0305,x+.0168,z+.0158],[y-.0355,x+.0168,z+.0158]],48,A0,A1),GO,1,.32);if(r<3)lace(put,y-.026,y-.050,x+.0165,z+.0155,x+.0240,z+.0225,A0+.03,A1-.03,54,RD);else for(let i=0;i<54;i++){}}
  // 젖혀진 귀: 금테 두른 판
  for(const s of[1,-1]){const g=new THREE.CylinderGeometry(.1535,.1525,.066,10,1,true,s>0?.86:-1.16,.30);put(g.translate(0,1.668,.02),LQ,.35,.30);const a0=s*1.01,P=[];for(let i=0;i<=24;i++){const t=i/24*Math.PI*2,k=Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t))),u=Math.cos(t)/k*.15,h=Math.sin(t)/k*.033;P.push(V(Math.sin(a0+u)*.1545,1.668+h,.02+Math.cos(a0+u)*.1545))}put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),60,.0026,5),GO,1,.3);for(let j=0;j<6;j++){const q=j/6*Math.PI*2,u=a0+Math.cos(q)*.055;put(stud(Math.sin(u)*.156,1.668+Math.sin(q)*.0085,.02+Math.cos(u)*.156,.0048),GO,1,.3)}}
  // 쇠 탈: 코 아래를 덮는다
  put(ell([[1.668,.074,.112,.030],[1.655,.081,.122,.030],[1.636,.083,.127,.030],[1.618,.080,.125,.030],[1.600,.072,.120,.030],[1.584,.058,.108,.030],[1.574,.040,.090,.030]],34,-1.30,1.30),[.050,.010,.009],.45,.30);
  for(const s of[1,-1]){put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s*.010,1.660,.158),V(s*.030,1.652,.156),V(s*.044,1.634,.146),V(s*.040,1.614,.140)]),12,.0042,6),[.062,.013,.012],.45,.28);for(let i=0;i<64;i++){const x=.004+.040*Math.pow(i/63,.9);put(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(s*x,1.643,.158-x*.22),V(s*(x+.010),1.641-x*.15,.166-x*.22),V(s*(x+.021+rnd(.006,-.004)),1.624-x*.42+rnd(.009,-.009),.158-x*.33+rnd(.004,-.003))),4,.00075,3),[.060,.052,.045].map(vary(1.3,.45)),0)}}
  put(ell([[1.629,.030,.128,.031],[1.618,.031,.128,.031]],14,-.75,.75),[.012,.008,.008],0);for(let i=0;i<8;i++){const a=(i-3.5)*.085*2;put(new THREE.BoxGeometry(.0052,.0068,.003).rotateY(a*.24).translate(Math.sin(a*.24)*.128,1.6245,.031+Math.cos(a*.24)*.1285),GO,1,.3)}
  // 턱 아래 드림 세 단
  for(let r=0;r<3;r++){const y=1.574-r*.030,x=.062+r*.012,z=.098+r*.013;put(ell([[y+.014,x-.010,z-.010,.030],[y,x,z,.030],[y-.022,x+.010,z+.011,.030]],30,-1.62,1.62),LQ,.35,.3);put(ell([[y-.0215,x+.0106,z+.0116,.030],[y-.0245,x+.0106,z+.0116,.030]],30,-1.62,1.62),GO,1,.32)}
  return L}
export const bareHead=g=>{const x=[...g.index.array];x.splice(5822*3,(6797-5822)*3);g.setIndex(x);return g};      // 조선 장수의 옛 투구를 뺀다(어깨도 함께)
export const bareBoss=g=>{const x=[...g.index.array];x.splice(6140*3,(7439-6140)*3);g.setIndex(x);return g};      // 왜장의 옛 투구와 탈을 뺀다
// 왜장 어깨 드림: 옻칠한 쇠판 여섯 단을 붉은 끈으로 엮어 팔을 따라 드리운다
export function sode(s){const L=[],LQ=[.013,.011,.013],RD=[.27,.014,.012],n=14,Z=-.066,W=.158,yy=(x,a)=>1.575-(x-.15)*.17-a*a*(.052+.05*(x-.15));
  const lam=(x0,x1,h0,h1,c,m,r,w=W)=>{const P=[],I=[];for(const[x,h]of[[x0,h0],[x0+(x1-x0)*.12,h0+.004],[x0+(x1-x0)*.88,h1+.004],[x1,h1],[x1,h1-.007],[x0,h0-.007]])for(let i=0;i<=n;i++){const a=(i/n-.5)*2;P.push(s*x,yy(x,a)+h,Z+a*w)}for(let j=0;j<5;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;s>0?I.push(a,a+1,b,b,a+1,b+1):I.push(a,b,a+1,b,b+1,a+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);const f=g.toNonIndexed();f.computeVertexNormals();L.push([f,c,m,r])};
  const cord=(x0,x1,z,h,r,c=RD)=>{const a=(z-Z)/W;L.push([new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(s*x0,yy(x0,a)+h,z),V(s*(x0+x1)/2,yy((x0+x1)/2,a)+h+.006,z),V(s*x1,yy(x1,a)+h,z)),4,r,5),c,0,.8])};
  lam(.150,.186,.010,.012,[.30,.17,.045],1,.34,W*.97);lam(.158,.178,.0135,.0155,LQ,.35,.25,W*.90);
  for(let k=0;k<6;k++){const x=.180+k*.048,h=.004-k*.0022;lam(x,x+.056,h,h+.007,LQ,.35,.27);lam(x+.050,x+.0565,h+.0085,h+.0085,[.42,.24,.065],1,.34,W+.0006);if(k<5)for(let i=0;i<15;i++)cord(x+.038,x+.062,Z+(i/14-.5)*2*W*.93,h+.011,.0052);else for(let i=0;i<9;i++)L.push([stud(s*(x+.030),yy(x+.03,(i/8-.5)*1.8)+h+.012,Z+(i/8-.5)*1.8*W,.0052),GO,1,.3])}
  for(const e of[1,-1])cord(.172,.470,Z+e*W*.985,.008,.0055,[.34,.20,.055]);{const g=new THREE.TorusGeometry(.013,.004,7,16).rotateX(Math.PI/2);L.push([g.translate(s*.168,yy(.168,0)+.020,Z),GO,1,.3])}
  return L}
// 조선 장수 어깨: 팔을 감싸는 쇠판 다섯 단, 금테, 어깨 위로 엎드린 금빛 용(견철)
function spaul(s){const L=[],put=(g,c,m,r)=>L.push([g,c,m,r]),IR=[.085,.088,.100],n=22,Y=1.440,Z=-.064,A=1.38,at=(x,a,R)=>V(s*x,Y+R*Math.cos(a),Z+R*1.04*Math.sin(a));
  const lam=(x0,x1,R0,R1,c,m,r,e=A)=>{const P=[],I=[];for(const[x,R]of[[x0,R0],[x0+(x1-x0)*.2,R0+(R1-R0)*.35+.002],[x0+(x1-x0)*.8,R1+.001],[x1,R1],[x1,R1-.006]])for(let i=0;i<=n;i++){const p=at(x,(i/n-.5)*2*e,R);P.push(p.x,p.y,p.z)}for(let j=0;j<4;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;s>0?I.push(a,a+1,b,b,a+1,b+1):I.push(a,b,a+1,b,b+1,a+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();put(g,c,m,r)};
  const rim=(x,R,r,e=A)=>{const P=[];for(let i=0;i<=16;i++)P.push(at(x,(i/16-.5)*2*e,R));put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),30,r,6),GO,1,.30)};
  for(let k=0;k<5;k++){const x=.146+k*.041,R=.1085+k*.0030,e=A-k*.05;lam(x,x+.054,R,R+.0075,k%2?[.075,.014,.012]:IR,k%2?.30:.9,k%2?.28:.34,e);rim(x+.054,R+.0078,.0030,e);for(let i=0;i<9;i++){const a=(i/8-.5)*1.86*e;if(Math.abs(a)<.16)continue;const p=at(x+.034,a,R+.0085);put(stud(p.x,p.y,p.z,.0050),GO,1,.3)}
    for(const d of[1,-1]){const P=[];for(let i=0;i<=5;i++)P.push(at(x+.054*i/5,d*e,R+.0075*i/5));put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),8,.0030,5),GO,1,.30)}}
  // 견철: 마디진 금빛 용
  {const cu=new THREE.CatmullRomCurve3([at(.118,0,.100),at(.150,.10,.1185),at(.190,-.10,.1235),at(.232,.10,.1275),at(.275,-.06,.1310),at(.318,0,.1380),at(.345,0,.1500)]),g=new THREE.TubeGeometry(cu,70,1,12),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const t=uv.getX(i),o=cu.getPointAt(Math.min(1,t)),r=(.0050+.0095*Math.sin(Math.PI*Math.min(1,.12+t*.80)))*(1+.16*Math.abs(Math.sin(t*58+Math.floor(uv.getY(i)*6)*1.57)));p.setXYZ(i,o.x+(p.getX(i)-o.x)*r,o.y+(p.getY(i)-o.y)*r,o.z+(p.getZ(i)-o.z)*r)}g.computeVertexNormals();put(g,GO,1,.28);
   for(let i=0;i<15;i++){const t=.06+i*.058,o=cu.getPointAt(t),r=.0130*Math.sin(Math.PI*Math.min(1,.12+t*.80));put(new THREE.ConeGeometry(.0040,.0150,5).rotateZ(s*.7).translate(o.x,o.y+r+.0045,o.z),GO,1,.30)}
   const h=cu.getPointAt(1),S=(a,b,c,x,y,z,col=GO,m=1,r=.27)=>put(new THREE.SphereGeometry(1,14,10).scale(a,b,c).translate(h.x+s*x,h.y+y,h.z+z),col,m,r);S(.0170,.0135,.0135,.004,.003,0);S(.0145,.0060,.0095,.019,.003,0);S(.0125,.0040,.0085,.016,-.0075,0);S(.0050,.0045,.0060,.031,.0065,0);for(const d of[1,-1]){S(.0040,.0040,.0032,.010,.0105,d*.0095,[.02,.02,.02],.2,.12);put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(h.x-s*.002,h.y+.012,h.z+d*.006),V(h.x-s*.016,h.y+.021,h.z+d*.011),V(h.x-s*.032,h.y+.022,h.z+d*.010)]),8,.0022,5),GO,1,.3);put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(h.x+s*.028,h.y+.003,h.z+d*.006),V(h.x+s*.036,h.y+.000,h.z+d*.016),V(h.x+s*.026,h.y+.003,h.z+d*.026)]),8,.0012,4),GO,1,.3)}
   for(const[t,d]of[[.30,1],[.36,-1],[.66,1],[.72,-1]]){const o=cu.getPointAt(t),P=[V(o.x,o.y,o.z),V(o.x+s*.004,o.y+.002,o.z+d*.018),V(o.x+s*.014,o.y-.004,o.z+d*.028)];put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),8,.0036,6),GO,1,.3);for(const q of[-.5,0,.5])put(new THREE.ConeGeometry(.0020,.013,5).rotateZ(-s*1.4).rotateY(-s*(d*.9+q)).translate(P[2].x+s*.004,P[2].y,P[2].z+d*.003+q*.006),GO,1,.3)}}
  return L}
export const bossHelm=async o=>(await setupHero(-1,o,false)).G;
// 어깨. s: 1 왼쪽, -1 오른쪽. 위팔 뼈를 따라간다
const plate=(s,x0,x1,y0,y1,w,dr,n=9)=>{const P=[],I=[];for(let r=0;r<3;r++)for(let i=0;i<=n;i++){const a=(i/n-.5)*2,t=r/2;P.push(s*(x0+(x1-x0)*t),y0+(y1-y0)*t-a*a*dr+(r===1?.006:0),-.066+a*w)}for(let r=0;r<2;r++)for(let i=0;i<n;i++){const a=r*(n+1)+i,b=a+n+1;s>0?I.push(a,a+1,b,b,a+1,b+1):I.push(a,b,a+1,b,b+1,a+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g};
function pads(i,s){const L=[],put=(g,c,m)=>L.push([g,c,m]);
  if(i===1){for(let k=0;k<4;k++){const x=.150+k*.052,y=1.560-k*.010,w=.128-k*.008;put(plate(s,x,x+.072,y,y-.016,w,.085),k%2?[.055,.060,.075]:DK,.85);put(plate(s,x+.062,x+.074,y-.012,y-.015,w+.002,.085),GO,1);for(let q=0;q<5;q++){const a=(q/4-.5)*1.7;put(stud(s*(x+.034),y-.003-a*a*.085,-.066+a*w,.0062),GO,1)}}
    put(new THREE.SphereGeometry(.034,12,8).scale(1,.62,1).translate(s*.185,1.566,-.066),GO,1);put(new THREE.ConeGeometry(.011,.06,7).translate(s*.185,1.606,-.066),ST_,1)}
  else{const LE=[.105,.045,.020];if(s>0){put(plate(s,.150,.285,1.552,1.530,.118,.080),LE,.18);put(plate(s,.262,.345,1.530,1.512,.104,.072),[.075,.030,.014],.18);for(const x of[.156,.278,.338])for(let q=0;q<7;q++){const a=(q/6-.5)*1.8;put(stud(s*x,1.552-(x-.15)*.19-a*a*.076,-.066+a*(x>.3?.103:.117),.0052),GO,1)}}
    // 털 깃
    for(let q=0;q<150;q++){const a=rnd(2.4,-2.4),x=rnd(.175,.115),r=rnd(.085,.04),l=rnd(.055,.03),y=1.538-(x-.115)*.35-Math.abs(a)*.012;const g=new THREE.ConeGeometry(.0062,l,3).translate(0,l/2,0).rotateX(a*.62).rotateZ(-s*rnd(1.3,.5));put(g.translate(s*x,y,-.055+Math.sin(a/1.6)*.115),[.115,.075,.042].map(vary(1.5,.45)),0)}}
  return L}
const back=(L,m)=>L.map(([g,c,k])=>[g.clone().translate(-HX,-HY,0).applyMatrix4(m),c,k]);
const faceOf=async i=>{const[j,b]=await Promise.all([fetch(`a/hero${i}.json?v=${VER}`).then(r=>r.json()),bin('hero'+i)]);return{...j,b}};
// 몸통 두께: 1 우람한 가슴과 배, -1 마른 몸
export const build=(g,k)=>{if(!k)return g;const p=g.attributes.position,s=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=s(.78,.98,y)*(1-s(1.36,1.50,y))*(1-s(.17,.24,Math.abs(x)));if(w<=0)continue;const e=k>0?.15*Math.exp(-(((y-1.08)/.16)**2))+.07:-.07;p.setX(i,x*(1+e*w*.7));p.setZ(i,z*(1+e*w*(z>0?1.25:.6)))}p.needsUpdate=true;return g};
export const bare=g=>{const x=[...g.index.array];x.splice(5822*3,(6797-5822)*3);g.setIndex(x);return g};   // 원래 투구와 어깨를 뺀 몸
// 친구 장수: 몸, 얼굴, 든 무기, 멘 무기, 투구
export async function mateHero(i,{Troop,A,skinned,bodyMat,skinMat}){const[bm,sm]=await Promise.all([bodyMat('hero',true,false,i),skinMat(1,false,i)]);A.j.mesh.hd0H??=A.j.mesh.hdH;if(i)A.j.mesh.hdM=await faceOf(i);const N=new Troop('heroN',bm,1),F=new Troop(i?'hdM':'hd0H',sm,1);if(!i){bareHead(N.m.geometry);return[N,F,new Troop('heroW',bm,1),new Troop('heroS',bm,1),(await setupHero(0,{Troop,A,skinned},false)).G]}build(bare(N.m.geometry),HEROES[i].belly);const k=await setupHero(i,{Troop,A,skinned},false);return[N,F,k.W,k.S,k.G]}
export async function setupHero(i,{Troop,A,skinned},me=true){const D=HEROES[i];
  if(me&&i){A.j.mesh.hd0H=A.j.mesh.hdH;A.j.mesh.hdH=await faceOf(i)}
  const mat=()=>{const m=skinned(new THREE.MeshStandardMaterial({vertexColors:true,side:2,roughness:.5}),0,me),o=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{o(s,r);s.vertexShader='varying float vMt,vRg;varying vec3 vRs;\n'+s.vertexShader.replace('mat4 bm=body();','vMt=uv.x;vRg=uv.y;vRs=position;mat4 bm=body();').replace('attribute vec2 bi','attribute vec2 bi');s.fragmentShader=`varying float vMt,vRg;varying vec3 vRs;float wDu=0.,wSm=0.;
float wh(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
float wn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float wA=wn(vRs*24.),wB=wn(vRs*95.),wK=smoothstep(4.5,1.2,length(vViewPosition)),wS=smoothstep(.80,.93,wn(vRs*vec3(260.,34.,90.)+wA*3.))*vMt,wL=step(.01,vRg)*step(vRg,.45);
      diffuseColor.rgb*=mix(1.,(.52+.75*wA)*(.72+.56*wB),mix(.85,.34,wL));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.34,.28),smoothstep(.55,.78,wn(vRs*41.+7.))*.6);diffuseColor.rgb+=wS*wK*vec3(.16,.15,.13);diffuseColor.rgb*=mix(1.,.80,vMt);
      {vec3 wq=normalize(vNormal);float cv=length(fwidth(wq))/max(length(fwidth(vViewPosition)),1e-5),gd=step(.13,diffuseColor.r)*step(.4,vMt),ed_=smoothstep(45.,150.,cv+(wB-.5)*60.)*smoothstep(.45,.75,wA*.6+wB*.4)*(1.-gd)*step(.3,vMt)*wK;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.27,.23)*(.6+.6*wB),ed_*.65);
      float wC=wn(vRs*9.+3.);wDu=smoothstep(.40,.95,(vec4(wq,0.)*viewMatrix).y+(wA-.5)*.6)*(.2+.8*wC)*.44*(1.-wL*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.170,.132,.090)*(.7+.5*wB),wDu*(1.-gd*.55));wSm=(wC-.5)*.34*step(.3,vMt)+wDu*.8;}
      float wH=mix(mix(.0012*wn(vRs*420.)*smoothstep(2.4,1.2,length(vViewPosition))+.0012*wB,.0022*wA+.0010*wB-.0006*wS,step(.3,vMt)),.0009*wA-.0005*wS,wL)*wK;`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float dt_=dot(dx,r1)*(gl_FrontFacing?1.:-1.);vec3 gr=sign(dt_)*(dFdx(wH)*r1+dFdy(wH)*r2);normal=normalize(abs(dt_)*normal-gr);}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=vRg>.01?vRg+(wA-.5)*.16+(wB-.5)*.05-wS*.08+.04+wSm:mix(.88,.50,vMt)+(wA-.5)*.42-wS*.14+wSm;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vMt*.92*(1.-min(1.,wDu*1.6));')};m.userData.key='wp';m.customProgramCacheKey=()=>'wp'+me;return m};
  if(i<=0){const G=new Troop(i?merge2(merge2(pack(kabuto(),5),pack(sode(1),7)),pack(sode(-1),11)):merge2(merge2(pack(helm0(),5),pack(spaul(1),7)),pack(spaul(-1),11)),mat(),i?4:1,true,me&&!i);if(i)for(const q of[G.m.material,G.m.customDepthMaterial])q.defines={...q.defines,O3:1};return{D,G}}
  const M=new THREE.Matrix4(),E=(x,y,z)=>new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x,y,z));let W,S;
  if(D.k==='spear'){const L=spear();W=pack(L,20);M.makeTranslation(-.10,1.62,-.27).multiply(E(0,0,.42)).multiply(E(-Math.PI/2,0,0)).multiply(new THREE.Matrix4().makeScale(.82,.82,.82));S=pack(back(L,M),3)}
  else{const L=bow(),q=quiver();W=merge2(pack(L,20),pack(q,3));M.makeTranslation(.02,1.26,-.25).multiply(E(0,0,-.55)).multiply(E(0,Math.PI,0));S=pack([...back(L,M),...q],3)}
  const G_=merge2(merge2(pack(i===1?helm1():helm2(),5),pack(pads(i,1),7)),pack(pads(i,-1),11));
  return{D,G:new Troop(G_,mat(),1,true,me),W:new Troop(W,mat(),1,true,me),S:new Troop(S,mat(),1,true,me)}}
function merge2(a,b){const g=new THREE.BufferGeometry(),o=a.attributes.position.count;for(const k in a.attributes){const x=a.attributes[k],y=b.attributes[k],r=new Float32Array(x.array.length+y.array.length);r.set(x.array);r.set(y.array,x.array.length);g.setAttribute(k,new THREE.BufferAttribute(r,x.itemSize))}g.setIndex([...a.index.array,...Array.from(b.index.array,v=>v+o)]);return g}
// ── 활: 꿰뚫는 화살과 화살비
export function makeBow(X){const{scene,G,hero,fx,say,at,H,hurt,sweep}=X,L=[],N=90,g=new THREE.BufferGeometry(),m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:2,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),N),B={};
  {const p=[],c=[],q=[];for(const a of[0,1.571]){const s=Math.sin(a),t=Math.cos(a),b=p.length/3;for(const[z,w,k]of[[.5,.01,4.6],[-.1,.075,3.2],[-5.2,.012,0]]){p.push(-t*w,-s*w,z,t*w,s*w,z);for(let i=0;i<2;i++)c.push(k,k*.72,k*.32)}q.push(b,b+1,b+2,b+2,b+1,b+3,b+2,b+3,b+4,b+4,b+3,b+5)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(q)}
  m.frustumCulled=false;m.count=0;m.renderOrder=6;scene.add(m);const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(0,0,0,'YXZ'),P=V(),S=V(1,1,1),rain=[];
  const add=(x,y,z,a,p,o)=>{if(L.length<N)L.push({x,y,z,vx:Math.sin(a)*Math.cos(p)*o.v,vy:Math.sin(p)*o.v,vz:Math.cos(a)*Math.cos(p)*o.v,t:0,L:o.L||.62,o,set:new Set(),n:0})};
  // u: 겨눈 적, ry: 쏘는 쪽
  B.loose=(o,ry,u)=>{const h=hero,y=h.y+h.h+1.5,x=h.x+Math.sin(ry)*.8,z=h.z+Math.cos(ry)*.8,d=u?Math.hypot(u.x-x,u.z-z):14,ty=u?u.y+(u.h||0)+(u.cav?1.7:1.2)*(u.T?.s||1):h.y+1.2,p=Math.atan2(ty-y,d);say('bow',{gain:.9,rate:o.big?.8:1.05});fx.flash(x,y,z,.45,[2.4,1.7,.8]);G.shake=Math.max(G.shake,o.big?.2:.08);
    if(o.bow===9){const dd=Math.min(24,Math.max(7,d)),cx=h.x+Math.sin(ry)*dd,cz=h.z+Math.cos(ry)*dd;for(let i=0;i<5;i++)add(x,y,z,ry+rnd(.2,-.2),1.15,{v:46,L:.5,d:0,pass:1});rain.push({x:cx,z:cz,t:-.38,k:0,o});fx.ring(cx,cz,5,'#ffc46a',.8);return}
    if(o.bow===8){add(x,y,z,ry,p,{...o,v:62,boom:1});return}
    const n=o.bow;for(let i=0;i<n;i++)add(x,y,z,ry+(i-(n-1)/2)*(n>3?.13:.10),p,{...o,v:66})};
  B.clear=()=>{L.length=rain.length=0;m.count=0};
  const boom=(x,y,z,o)=>{fx.slam(x,z,.9);fx.flash(x,y+.4,z,2.6,[4.5,2.4,.8],.16);say('thud',{gain:.9});sweep({r:4.2,arc:7,d:o.d,push:o.push,up:o.up,big:1},new Set(),x,z,0,hero,G.foes);G.shake=Math.max(G.shake,.6)};
  B.tick=dt=>{if(!dt)return;for(let i=rain.length-1;i>=0;i--){const r=rain[i];r.t+=dt;const R=4.6;while(r.k<26&&r.t>r.k*.045){r.k++;const a=rnd(6.28),q=Math.sqrt(Math.random())*R,x=r.x+Math.sin(a)*q,z=r.z+Math.cos(a)*q,y=H(x,z);add(x-.25*9,y+13,z,Math.PI/2,-1.40,{v:52,L:.27,d:0,pass:1,hit:1});if(r.k%5===0)setTimeout(()=>{if(!G.on)return;sweep({r:R+.4,arc:7,d:r.o.d*.52,push:3,up:r.k%10===0?4.5:0,big:0},new Set(),r.x,r.z,0,hero,G.foes);say('arrow',{gain:.5});say('hit',{gain:.4});G.shake=Math.max(G.shake,.18)},230)}if(r.k>=26)rain.splice(i,1)}
    let n=0;for(let i=L.length-1;i>=0;i--){const o=L[i],px=o.x,pz=o.z;o.t+=dt;o.vy-=5*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;let dead=o.t>o.L;const y=H(o.x,o.z);if(o.y<y+.05){dead=true;if(o.o.hit&&Math.random()<.7)fx.dust(o.x,y,o.z,1,.7,.8);if(o.o.boom)boom(o.x,y,o.z,o.o)}
      if(!o.o.pass&&!dead){const dx=o.x-px,dz=o.z-pz,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l;for(const u of G.foes){if(u.dead||u.st==='dead'||o.set.has(u))continue;const a=u.x-px,b=u.z-pz,f=a*ux+b*uz;if(f<-.3||f>l+.3||Math.abs(a*uz-b*ux)>(u.T.big||u.cav?.95:.62)||o.y>u.y+u.h+2.7||o.y<u.y+u.h-.2)continue;o.set.add(u);if(o.o.boom){boom(o.x,u.y,o.z,o.o);dead=true;break}
            hurt(u,o.o.d,ux,uz,o.o.push,o.o.up||0,hero);fx.spark(u.x,u.y+u.h+1.25,u.z,6,ux*.6,uz*.6);if(o.n<2)fx.flash(u.x,u.y+u.h+1.25,u.z,.6,[2.4,1.8,1]);say('hit',{gain:.6,gap:.05});G.stop=Math.max(G.stop,.02);if(++o.n>=(u.T.big?1:5)||u.T.big){dead=true;break}}
        if(X.G.goal?.sweep&&!o.gl&&G.goal.sweep({r:1.1,arc:7,d:o.o.d,push:1,big:0},o.gs??=new Set(),o.x,o.z,0,hero))o.gl=1}
      if(dead){L.splice(i,1);continue}}
    for(const o of L){if(n>=N)break;E.set(-Math.atan2(o.vy,Math.hypot(o.vx,o.vz)),Math.atan2(o.vx,o.vz),0);m.setMatrixAt(n++,M.compose(P.set(o.x,o.y,o.z),Q.setFromEuler(E),S))}m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true};
  return B}

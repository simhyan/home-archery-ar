// 부장의 투구·얼굴가리개·목가리개·어깨 드림, 병사의 삿갓과 창대를 코드로 새로 만든다
// 원래 모형(a/army.bin)은 그대로 두고, 읽어 들일 때 그 세모만 빼고 새 모양을 얹는다. 왜장 투구는 heroes.js 의 kabuto() 를 그대로 쓴다
import * as THREE from 'three';
import {A,Troop,skinned} from './army.js';
import {NZ} from './land.js';
import {pack,sode} from './heroes.js';
import {dress} from './garb.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),TAU=Math.PI*2,sm=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
let seed=7;const rn=(a=1,b=0)=>b+((seed=seed*16807%2147483647)/2147483647)*(a-b);   // 늘 같은 모양이 나오게 씨앗을 둔다

// ── 원래 모형에서 뺄 세모와 삿갓 자리(처음 번호, 마지막 번호)
const CUT={captainN:[5860,6700],captain0:[1597,2285],captain1:[532,1088]};   // captainN 은 어깨 드림(뼈 7, 11)까지
const HAT={spearN:[5384,5515],gunN:[5384,5515],bowN:[5384,5515],spear0:[1329,1460],gun0:[1329,1460],bow0:[1329,1460],spear1:[380,467],gun1:[380,467],bow1:[380,467]};
let low=false;export const setLow=v=>{low=v};   // 480 화질: 각 수를 절반으로, 삿갓은 원래대로
// 번호가 맞는지 확인: 모두 정한 뼈에 붙었고 y0 보다 높아야 한다. 자료가 바뀌었으면 건드리지 않는다
const okPart=(g,a,b,y0,bones=[5])=>{const x=g.index.array,p=g.attributes.position,q=g.attributes.bi;if(b*3+2>=x.length)return false;for(let i=a*3;i<b*3+3;i++)if(!bones.includes(q.getX(x[i]))||p.getY(x[i])<y0)return false;return true};
const cut=(g,a,b)=>{const x=Array.from(g.index.array);x.splice(a*3,(b-a+1)*3);g.setIndex(x)};
// 새 모양을 원래 모형 뒤에 붙인다. h 는 add 로 모은 묶음, 그림 자리(uv)는 한 점으로 모은다
function join(g,h,u,v){const n0=g.attributes.position.count,n=h.P.length/3,put=(k,s,f)=>{const o=g.attributes[k],a=new o.array.constructor(o.array.length+n*s);a.set(o.array);for(let i=0;i<n;i++)f(a,(n0+i)*s,i);g.setAttribute(k,new THREE.BufferAttribute(a,s,o.normalized))};
  put('position',3,(a,o,i)=>{for(let c=0;c<3;c++)a[o+c]=h.P[i*3+c]});put('normal',3,(a,o,i)=>{for(let c=0;c<3;c++)a[o+c]=Math.round(h.N[i*3+c]*127)});put('uv',2,(a,o)=>{a[o]=u;a[o+1]=v});
  put('ao1',1,(a,o,i)=>{a[o]=Math.round(h.O[i]*255)});put('bi',2,(a,o)=>{a[o]=5;a[o+1]=0});put('bw',2,(a,o)=>{a[o]=255;a[o+1]=0});const x=Array.from(g.index.array);for(const i of h.I)x.push(n0+i);g.setIndex(x);return g}
A.fix=(n,g)=>{const c=CUT[n],h=HAT[n];
  // 허리에 찬 칼집을 바깥으로 비껴 찬다(망토를 뚫지 않게)
  if(n==='heroS'||n==='heroW'){const p=g.attributes.position,q=g.attributes.normal,b=g.attributes.bi,R=new THREE.Matrix4().makeRotationY(-.42).multiply(new THREE.Matrix4().makeRotationX(-.62)),v=new THREE.Vector3(),N=new Float32Array(q.count*3);for(let i=0;i<p.count;i++){N[i*3]=q.getX(i);N[i*3+1]=q.getY(i);N[i*3+2]=q.getZ(i);if(b.getX(i)!==0)continue;v.fromBufferAttribute(p,i);v.x-=.16;v.y-=1.03;v.z-=.20;v.applyMatrix4(R);p.setXYZ(i,v.x+.175,v.y+1.03,v.z+.20);v.set(N[i*3],N[i*3+1],N[i*3+2]).applyMatrix4(R);N.set([v.x,v.y,v.z],i*3)}g.setAttribute('normal',new THREE.BufferAttribute(N,3))}
  if(c){if(okPart(g,c[0],c[1],1.40,[5,7,11]))cut(g,...c);else console.warn('투구 번호가 달라 그대로 둡니다',n)}
  if(h&&!low){if(okPart(g,h[0],h[1],1.7)){const i=g.index.array[h[0]*3],u=g.attributes.uv.array;cut(g,...h);join(g,hat(/1$/.test(n)?14:/0$/.test(n)?20:28),u[i*2],Math.max(u[i*2+1],16384))}else console.warn('삿갓 번호가 달라 그대로 둡니다',n)}
  // 왜장 얼굴(hdW): 가리개에 덮이는 아랫얼굴과 수염은 뺀다(뚫고 나오지 않고 세모도 준다)
  if(n==='hdW'){const p=g.attributes.position,x=g.index.array,o=[],hid=i=>{const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i)-.02;return Y>1.552&&Y<1.654-.018*sm(.9,1.3,Math.abs(Math.atan2(X,Z)))&&Z>.012};for(let i=0;i<x.length;i+=3)if(!(hid(x[i])&&hid(x[i+1])&&hid(x[i+2])))o.push(x[i],x[i+1],x[i+2]);g.setIndex(o)}
  // 왜군 창대: 새까만 옻칠 칸(3)에서 나무 칸(2)으로 옮기고 그늘을 넣어 짙은 갈색으로
  if(/^spear\d|^spearN/.test(n)){const u=g.attributes.uv.array,b=g.attributes.bi,o=g.attributes.ao1.array;for(let i=0;i<b.count;i++)if(b.getX(i)===20&&u[i*2+1]<13107&&Math.floor(u[i*2]/4096)===3){u[i*2]-=4096;o[i]=150}}
  return dress(n,g)};

// ── 모양 모으기: 빛깔 c([r,g,b] 또는 함수), 쇠 m, 거칠기 r, 그늘 o(수 또는 함수)
const bag=()=>({P:[],N:[],C:[],U:[],O:[],I:[]});
function add(B,g,c,m=0,r=.6,o=1){const p=g.attributes.position,q=g.attributes.normal,x=g.index,b=B.P.length/3;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);B.P.push(X,Y,Z);B.N.push(q.getX(i),q.getY(i),q.getZ(i));B.C.push(...(typeof c==='function'?c(X,Y,Z,i):c));B.U.push(m,r);B.O.push(typeof o==='function'?o(X,Y,Z,i):o)}for(let i=0;i<(x?x.count:p.count);i++)B.I.push(b+(x?x.getX(i):i))}
const geoOf=(P,I)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g};
// 격자 한 장: f(열 0~1, 줄 0~1, 열 번호, 줄 번호) 가 자리를 준다. wrap 이면 옆이 이어진다
function sheet(nu,nv,f,wrap){const P=[],I=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(...f(i/nu,j/nv,i,j));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;I.push(a,a+1,b,b,a+1,b+1)}const g=geoOf(P,I);
  if(wrap){const q=g.attributes.normal;for(let j=0;j<=nv;j++){const a=j*(nu+1),b=a+nu,v=V().fromBufferAttribute(q,a).add(V().fromBufferAttribute(q,b)).normalize();q.setXYZ(a,v.x,v.y,v.z);q.setXYZ(b,v.x,v.y,v.z)}}return g}
// 머리를 두르는 띠: rows 는 [높이, 옆 반지름, 앞뒤 반지름]. a0~a1 은 앞(0)에서 잰 각
const CZ=.013,ring=(rows,n,a0=0,a1=TAU,cz=CZ)=>sheet(n,rows.length-1,(u,v,i,j)=>{const a=a0+(a1-a0)*u,[y,x,z]=rows[j];return[Math.sin(a)*x,y,cz+Math.cos(a)*z]},a1-a0>6.28);
// 끝으로 갈수록 가늘어지는 둥근 뿔. L 자리들, r0 밑 굵기, r1 끝 굵기, w 울퉁불퉁한 만큼
function horn(L,r0,r1,ns,nr,w=0,pw=.8){const c=new THREE.CatmullRomCurve3(L.map(q=>V(...q))),F=c.computeFrenetFrames(ns,false),q=[];for(let j=0;j<=ns;j++)q.push(c.getPointAt(j/ns));
  return sheet(nr,ns,(u,v,i,j)=>{const a=u*TAU,k=r1+(r0-r1)*Math.pow(1-v,pw),r=k*(1+w*Math.sin(v*31+a*2)*(1-v)+w*.7*Math.sin(v*67+a*3)*(1-v)),n=F.normals[j],b=F.binormals[j],s=Math.sin(a)*r,t=Math.cos(a)*r;return[q[j].x+n.x*t+b.x*s,q[j].y+n.y*t+b.y*s,q[j].z+n.z*t+b.z*s]},true)}
const ball=(x,y,z,r,a=8,b=6,sy=1,sz=1)=>new THREE.SphereGeometry(r,a,b).scale(1,sy,sz).translate(x,y,z);
const BLK=[.017,.015,.018],GOLD=[.60,.375,.105],GOL2=[.40,.235,.062],IND=[.022,.030,.058],IRN=[.215,.200,.190];

// ── 병사의 삿갓: 살대가 도드라진 둥근 갓. 빛깔은 mats.js 가 병사마다 다르게 입힌다
function hat(n){const B=bag(),T=n>16?[[1.7345,.2625],[1.7475,.2430],[1.7690,.2050],[1.7940,.1560],[1.8190,.1060],[1.8420,.0610],[1.8575,.0230],[1.8620,.0006]]:[[1.7345,.2625],[1.7690,.2050],[1.8190,.1060],[1.8620,.0006]],D=[[1.7780,.1000],[1.7480,.1800],[1.7235,.2560],[1.7225,.2625],[1.7285,.2660],[1.7345,.2625]];
  add(B,sheet(n,T.length-1,(u,v,i,j)=>{const a=u*TAU,[y,r]=T[j],k=n>16&&i%2===0?.0022*sm(.0,.05,r):0;return[Math.sin(a)*r,y+k,.010+Math.cos(a)*r]},true),[1,1,1],0,.6,(x,y,z)=>.62+.38*sm(1.86,1.74,y)+.0*z);
  add(B,sheet(n,D.length-1,(u,v,i,j)=>{const a=u*TAU,[y,r]=D[j];return[Math.sin(a)*r,y,.010+Math.cos(a)*r]},true),[1,1,1],0,.6,(x,y,z)=>Math.hypot(x,z-.01)>.258?1:.30);return B}

// ── 투구 그릇: 골이 솟은 쇠 그릇, 허리띠, 못머리, 꼭지
function bowl(B,k,ribs,base,rib){const R=[[1.700,.1215,.1405],[1.722,.1225,.1415],[1.750,.1205,.1390],[1.780,.1140,.1310],[1.808,.1010,.1160],[1.832,.0820,.0940],[1.850,.0580,.0665],[1.861,.0320,.0370],[1.865,.0120,.0140]],n=Math.round(48*k);
  add(B,ring(R,n),base,.05,.30);
  // 세로 골: 삼각 단면으로 3mm 솟는다
  for(let q=0;q<ribs;q++){const a=(q+.5)/ribs*TAU,s=Math.sin(a),c=Math.cos(a);add(B,sheet(2,k<1?4:7,(u,v,i,j)=>{const jj=1+j*(k<1?7/4:1),j0=Math.min(R.length-2,Math.floor(jj)),t=jj-j0,y=R[j0][0]+(R[j0+1][0]-R[j0][0])*t,x=R[j0][1]+(R[j0+1][1]-R[j0][1])*t,z=R[j0][2]+(R[j0+1][2]-R[j0][2])*t,w=(i-1)*.0021*(1-.55*v),h=i===1?.0034*(1-.4*v):-.0006;return[s*(x+h)+c*w,y+(i===1?.0010:0),CZ+c*(z+h)-s*w]}),rib,.95,.36)}
  add(B,ring([[1.6985,.1235,.1425],[1.7015,.1250,.1440],[1.7055,.1250,.1440],[1.7075,.1236,.1426]],n),GOLD,1,.33);add(B,ring([[1.7225,.1237,.1427],[1.7245,.1246,.1436],[1.7265,.1236,.1426]],n),GOL2,1,.36);
  for(let q=0;q<ribs;q++){const a=q/ribs*TAU;add(B,ball(Math.sin(a)*.1236,1.7148,CZ+Math.cos(a)*.1426,.0040,6,4),GOLD,1,.34)}
  add(B,ring([[1.8590,.0310,.0330],[1.8650,.0335,.0355],[1.8690,.0270,.0285],[1.8705,.0215,.0225],[1.8760,.0245,.0255],[1.8805,.0180,.0190],[1.8900,.0135,.0140],[1.8960,.0165,.0170],[1.9000,.0110,.0110],[1.9010,.0010,.0010]],Math.round(20*k)),GOLD,1,.30)}
// 챙: 두께 5mm, 앞으로 볼록하고 끝에 금테
function visor(B,k){const n=Math.round(30*k);add(B,ring([[1.7300,.1218,.1398],[1.7285,.1250,.1560],[1.7235,.1290,.1730],[1.7155,.1325,.1885],[1.7115,.1330,.1900]],n,-1.13,1.13),BLK,.05,.26);add(B,ring([[1.7115,.1330,.1900],[1.7110,.1305,.1865],[1.7185,.1255,.1690],[1.7240,.1200,.1430]],n,-1.13,1.13),[.10,.016,.013],0,.45,.45);
  const L=[];for(let i=0;i<=n;i++){const a=-1.14+2.28*i/n;L.push([Math.sin(a)*.1333,1.7132,CZ+Math.cos(a)*.1902])}add(B,horn(L,.0024,.0024,n,5),GOLD,1,.32)}
// 겹쳐 내려오는 판 한 단: 옻칠 판 위에 끈을 촘촘히 엮었다. y0 위 높이, h 길이, x·z 위 반지름, d 아래로 벌어지는 만큼
function lame(B,k,y0,h,x,z,d,a0,a1,cz,lace,cords,last){const n=Math.round(36*k),y1=y0-h;add(B,ring([[y0,x,z],[y0-h*.5,x+d*.56,z+d*.56],[y1,x+d,z+d],[y1-.0028,x+d+.0004,z+d+.0004],[y1-.0024,x+d-.0036,z+d-.0036]],n,a0,a1,cz),k<.4?lace:BLK,k<.4?0:.05,k<.4?.9:.28,(X,Y)=>.42+.58*sm(y0-.004,y0-h*.5,Y));
  if(k>=.4)for(let q=0;q<cords;q++){const a=a0+(a1-a0)*(q+.5)/cords,s=Math.sin(a),c=Math.cos(a),w=(a1-a0)/cords*(x+z)*.5*.45;add(B,sheet(2,2,(u,v,i,j)=>{const t=.10+.80*v,e=d*t+(t<.6?.0015:0)+(i===1?.0042:.0008);return[s*(x+e)+c*w*(i-1),y0-h*t,cz+c*(z+e)-s*w*(i-1)]}),(X,Y,Z,i)=>i%3===1?lace.map(v=>v*1.35):lace,0,.92,(X,Y)=>.40+.60*sm(y0-.006,y0-h*.55,Y))}
  add(B,ring([[y1+.0050,x+d-.0002,z+d-.0002],[y1+.0040,x+d+.0014,z+d+.0014],[y1+.0008,x+d+.0014,z+d+.0014],[y1,x+d,z+d]],n,a0,a1,cz),last?GOLD:GOL2,1,.36)}
// 목가리개 다섯 단과 앞에서 뒤로 젖힌 귀
function neck(B,k,rows,lace){for(let q=0;q<rows;q++)lame(B,k,1.7085-q*.0365,.0455,.1265+q*.0148,.1450+q*.0150,.0190,1.20,TAU-1.20,CZ,lace,Math.round((38+q*3)*k),q===rows-1);
  for(const s of[1,-1]){const g=1.22,S=[Math.sin(g)*.1315,CZ+Math.cos(g)*.1500],t=[-Math.cos(g),Math.sin(g)],o=[Math.sin(g),Math.cos(g)],R=.0215,at=u=>{const f=Math.min(2.45,u*3.4),e=Math.max(0,u*3.4-2.45)*R*1.25,a=(1-Math.cos(f))*R+Math.sin(2.45)*e,b=Math.sin(f)*R+Math.cos(2.45)*e;return[S[0]+o[0]*a+t[0]*b,S[1]+o[1]*a+t[1]*b]};
    const edge=(u,v)=>{const y=1.7085-.0600*v,c=.0105*Math.max(0,(v-.72)/.28)**2+.006*Math.max(0,(.16-v)/.16)**2,w=Math.min(1,u*(1-c*14*0)+0),q=at(w*(1-c*4*sm(.7,1,u)));return[s*q[0],y,q[1]]};
    add(B,sheet(Math.round(14*k),4,edge),BLK,.05,.26);const L=[];for(let i=0;i<=8;i++)L.push(edge(i/8,0));for(let i=1;i<=5;i++)L.push(edge(1,i/5));for(let i=7;i>=0;i--)L.push(edge(i/8,1));add(B,horn(L,.0021,.0021,Math.round(34*k),5),GOLD,1,.33);
    const q=at(.86),q2=at(.90),nx=q2[1]-q[1],nz=-(q2[0]-q[0]),l=Math.hypot(nx,nz)||1;for(let j=0;j<5;j++){const a=j/5*TAU;add(B,ball(0,0,0,.0052,7,5,1,.45).rotateY(Math.atan2(s*-nx,-nz)).translate(s*(q[0]-nx/l*.0018)+Math.cos(a)*.0068*s*nz/l*-1,1.6790+Math.sin(a)*.0068,q[1]-nz/l*.0018+Math.cos(a)*.0068*nx/l),GOLD,1,.33)}}}

// ── 얼굴가리개: 왜장 얼굴 모형(hdW)의 아랫얼굴을 옆 12도, 위아래 12mm 마다 재 둔 값(mm)에서 시작해 8.5mm 띄우고 콧등·볼 주름·입을 새긴다
const FY=[1.544,1.556,1.568,1.580,1.592,1.604,1.616,1.628,1.640,1.652,1.664,1.676],FR=[[46,45,40,34,30,28,28],[64,62,54,43,35,32,32],[82,79,67,51,42,38,38],[88,86,75,61,50,45,43],[88,87,80,69,58,52,48],[88,87,83,75,66,59,55],[91,89,86,80,73,66,61],[92,89,87,84,80,73,67],[94,90,88,88,87,79,72],[94,89,88,91,91,82,75],[92,87,88,90,91,83,76],[90,86,88,89,88,82,76]];
const faceR=(t,y)=>{const a=Math.min(5.999,Math.abs(t)/.20944),b=Math.min(10.999,Math.max(0,(y-1.544)/.012)),i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),w=v*v*(3-2*v);return((FR[j][i]*(1-s)+FR[j][i+1]*s)*(1-w)+(FR[j+1][i]*(1-s)+FR[j+1][i+1]*s)*w)/1000};
const G2=(x,w)=>Math.exp(-((x/w)**2));
function mask(B,k,col,met,rgh,hair,teeth){const nu=Math.round(52*k/2)*2,nv=Math.round(34*k),mo=(t,y)=>{const e=(t/.50)**2+((y-1.6005-.004*Math.cos(t*3))/.0105)**2;return 1-sm(.62,1.05,e)};
  const top=t=>1.6745-.0075*G2(t,.10)*-1-.0065*sm(.16,.34,Math.abs(t))*(1-sm(.5,.9,Math.abs(t)))-.026*sm(.95,1.32,Math.abs(t)),bot=t=>1.5480+.045*sm(.35,1.25,Math.abs(t));
  const rad=(t,y)=>{const q=Math.abs(t);let r=faceR(t,y)+.0085;
    r+=.0150*G2(t,.135)*sm(1.6225,1.6310,y)*(1-.55*sm(1.644,1.676,y))+.0060*G2(q-.165,.060)*G2(y-1.6325,.0062);           // 콧등과 콧방울
    r+=.0062*G2(t,.24)*G2(y-1.5700,.0085)-.0045*G2(q-.02,.30)*G2(y-1.5850,.0045);                                                // 턱 끝과 그 위 골
    const W=sm(.27,.42,q)*(1-sm(.98,1.20,q))*sm(1.592,1.606,y)*(1-sm(1.652,1.667,y)),w=Math.sin((y-1.60)*330+(q-.3)*6.5);r+=W*.0034*(w>0?Math.sqrt(w):w*.55);   // 볼 주름
    const e=(t/.50)**2+((y-1.6005-.004*Math.cos(t*3))/.0105)**2;return r+.0036*G2(e-1.35,.42)-.0150*mo(t,y)};
  const at=(t,y,d=0)=>{const r=rad(t,y)+d;return[Math.sin(t)*r,y,.02+Math.cos(t)*r]};
  add(B,sheet(nu,nv,(u,v)=>{const t=(u-.5)*2.64;return at(t,bot(t)+(top(t)-bot(t))*v)}),(x,y,z)=>{const t=Math.atan2(x,z-.02),m=mo(t,y),q=Math.abs(t),w=Math.sin((y-1.60)*330+(q-.3)*6.5),d=1-.45*sm(.27,.42,q)*(1-sm(.98,1.20,q))*sm(1.592,1.606,y)*(1-sm(1.652,1.667,y))*(w<0?1:0);return col.map((v,i)=>(v*d)*(1-m)+[.010,.004,.004][i]*m)},met,rgh,(x,y,z)=>{const t=Math.atan2(x,z-.02);return(1-.65*mo(t,y))*(1-.5*G2(y-1.6240,.0045)*G2(t,.26))*(.55+.45*sm(1.548,1.566,y))});
  for(const[f,r]of[[top,.0021],[bot,.0021]]){const L=[];for(let i=0;i<=nu/2;i++){const t=(i/(nu/2)-.5)*2.64;L.push(at(t,f(t),.0002))}add(B,horn(L,r,r,nu/2,5),GOL2,1,.35)}
  if(teeth)for(const[y,h]of[[1.6066,.0058],[1.5952,.0050]])for(let i=0;i<8;i++){const t=(i-3.5)*.098,p=at(t,y,.0072);add(B,new THREE.BoxGeometry(.0068,h,.0038).rotateY(t).translate(...p),[.50,.42,.26],.15,.38,.75)}
  // 콧수염과 턱수염(먼 모형에는 없다)
  if(k<.35)return;const n=Math.round(15*k);for(const s of[1,-1])for(let i=0;i<n;i++){const t=.045+.235*i/n,y=1.6200-.0035*Math.abs(i/n-.3),a=at(t,y,-.001),l=rn(.034,.020)*(1-.35*i/n);add(B,horn([[s*a[0],a[1],a[2]],[s*(a[0]+l*.35),a[1]-l*.10+.002,a[2]+.006],[s*(a[0]+l*.75),a[1]-l*.55,a[2]+.0035],[s*(a[0]+l*.98),a[1]-l*1.05,a[2]-.004]],.0021,.0003,4,3),hair.map(v=>v*rn(1.25,.70)),0,.85)}
  for(let i=0;i<n;i++){const t=(i/(n-1)-.5)*.62,a=at(t,1.5585,-.002),l=rn(.046,.026)*(1-.9*Math.abs(t));add(B,horn([[a[0],a[1],a[2]],[a[0]*1.06,a[1]-l*.45,a[2]+.0055],[a[0]*1.03,a[1]-l,a[2]+.001]],.0023,.0003,4,3),hair.map(v=>v*rn(1.2,.65)),0,.85)}}
// 턱 밑 판 세 단과 투구 끈
function throat(B,k,lace,cord){for(let q=0;q<3;q++)lame(B,k*.6,1.5650-q*.0225,.0300,.0560+q*.0130,.0720+q*.0095,.0135,-1.18,1.18,.02,lace,Math.round(17*k)+q*2,q===2);
  for(const s of[1,-1])add(B,horn([[s*.1185,1.7020,.0480],[s*.1060,1.6600,.0560],[s*.0850,1.6100,.0760],[s*.0480,1.5620,.0960],[0,1.5430,.1060]],.0044,.0044,Math.round(16*k),6),cord,0,.9);add(B,ball(0,1.5430,.1075,.0085,8,6),cord,0,.9);for(const s of[1,-1])add(B,horn([[0,1.5430,.1100],[s*.0120,1.5220,.1180],[s*.0160,1.4900,.1230]],.0040,.0050,5,6),cord,0,.9)}

// ── 부장: 열여섯 골 쇠 투구, 초승달, 남빛 끈, 쇠 가리개
function capGeo(k){seed=11;const B=bag();bowl(B,k,Math.round(16*k),[.062,.054,.050],[.20,.175,.15]);visor(B,k);neck(B,k,4,IND);
  add(B,sheet(4,Math.round(44*k),(u,v,i)=>{const t=(v-.5)*2,f=t*2.02,w=(.0230*(1-Math.pow(Math.abs(t),2.3))+.0012)*[0,-1,0,1,0][i],d=[-.0030,.0004,.0052,.0004,-.0030][i]*(1-Math.abs(t)*.8),R=.1580+w;return[Math.sin(f)*R,1.9340-Math.cos(f)*R,.1610+d-.030*Math.abs(t)**2]}),(x,y)=>{const t=sm(1.78,2.0,y);return[.44+.20*t,.265+.145*t,.070+.045*t]},.96,.28);
  add(B,new THREE.CylinderGeometry(.0150,.0180,.0180,Math.round(14*k)).rotateX(Math.PI/2).translate(0,1.7720,.1530),GOL2,1,.34);add(B,ball(0,1.7720,.1640,.0120,10,7,1,.6),GOLD,1,.30);
  mask(B,k*.8,IRN,.60,.42,[.085,.070,.058],true);throat(B,k,IND,[.40,.34,.24]);return B}

function mat(){const m=skinned(new THREE.MeshStandardMaterial({vertexColors:true,side:2,roughness:1,metalness:1}),0,false),o=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{o(s,r);s.uniforms.uNz=NZ;s.vertexShader='varying vec2 vMr;varying vec3 vRs;\n'+s.vertexShader.replace('mat4 bm=body();','vMr=uv;vRs=position;mat4 bm=body();');
    s.fragmentShader=`varying vec2 vMr;varying vec3 vRs;uniform highp sampler2D uNz;
float hn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uNz,(i+f+.5)/256.,0.).r;}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float nk=smoothstep(5.,1.5,length(vViewPosition)),n1=hn(vRs.xy*70.+vRs.z*53.),n2=hn(vRs.xy*310.+vRs.z*vec2(240.,-270.));
      diffuseColor.rgb*=.84+.32*n1;diffuseColor.rgb*=1.-nk*.20*(n2-.5)*(.4+.6*vMr.x);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.46,.38,.30),(1.-vAo)*.7);
      float n3=hn(vRs.xy*19.+vRs.z*17.),gd=step(.16,diffuseColor.r),dus=smoothstep(.45,.95,(vec4(normalize(vNormal),0.)*viewMatrix).y+(n1-.5)*.5)*(.25+.75*n3)*.42;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.122,.085),dus*(1.-gd*.5));`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vMr.y+.05+(n3-.5)*.36+(n1-.5)*.22+(n2-.5)*.14*nk+dus*.9,.16,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vMr.x;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectSpecular*=mix(.38,1.,vMr.x);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {float hh=(n1*.0006+n2*.00020)*nk*vMr.x;vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float dt_=dot(dx,r1);vec3 gr=sign(dt_)*(dFdx(hh)*r1+dFdy(hh)*r2),nn=abs(dt_)*normal-gr;if(vMr.x>.05&&dot(nn,nn)>0.)normal=normalize(nn);}`)};
  m.userData.key='ofh';return m}
// 어깨 드림: 왜장 것(heroes.js 의 sode)을 조금 줄이고 붉은 끈을 남빛으로 바꾼다
function plates(B,s){const g=pack(sode(s),s>0?7:11),p=g.attributes.position,q=g.attributes.normal,c=g.attributes.color,u=g.attributes.uv,b=B.P.length/3;for(let i=0;i<p.count;i++){const x=p.getX(i),r=c.getX(i),e=c.getY(i),l=c.getZ(i),cord=r>.1&&r>e*6;
  B.P.push(s*(.150+(Math.abs(x)-.150)*.88),p.getY(i),-.066+(p.getZ(i)+.066)*.86);B.N.push(q.getX(i),q.getY(i),q.getZ(i));B.C.push(...(cord?IND.map(v=>v*r/.24):[r,e,l]));B.U.push(u.getX(i),u.getY(i)||(u.getX(i)>.3?.5:.88));B.O.push(1);B.bone[b+i]=s>0?7:11}
  for(let i=0;i<g.index.count;i++)B.I.push(b+g.index.getX(i));return B}
function troop(B,mx,env,envI,O3){const g=new THREE.BufferGeometry(),n=B.P.length/3,F=(k,a,s)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));F('position',B.P,3);F('normal',B.N,3);F('color',B.C,3);F('uv',B.U,2);F('ao1',B.O,1);
  const b=new Uint8Array(n*2),w=new Uint8Array(n*2);for(let i=0;i<n;i++){b[i*2]=B.bone?.[i]||5;w[i*2]=255}g.setAttribute('bi',new THREE.BufferAttribute(b,2));g.setAttribute('bw',new THREE.BufferAttribute(w,2,true));g.setIndex(B.I);
  const m=mat(),t=new Troop(g,m,mx);if(O3)for(const q of[m,t.m.customDepthMaterial])q.defines={...q.defines,O3:1};m.envMap=env;m.envMapIntensity=envI;return t}
// 돌려주는 값은 [가까운 부장(어깨까지), 먼 부장(투구만, 각 수 절반)]. 몸과 같은 행렬과 동작으로 put 하면 머리와 팔 뼈를 따라간다
export function officers(env,envI,lv){const near=capGeo(lv==='480'?.6:1);near.bone=[];plates(near,1);plates(near,-1);return[troop(near,4,env,envI,true),troop(capGeo(.39),8,env,envI,false)]}

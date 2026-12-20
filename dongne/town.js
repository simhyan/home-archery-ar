// 동네: 길, 건물, 가게, 나무, 길가 물건
import {THREE,scene,std,tex,paintTex,bakeSky,GLSL,STATIC,MOVING,PI,lerp,clamp,sunDir,time} from './gfx.js';
let seed=20261;export const sr=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
export const pick=(a,r=Math.random)=>a[Math.floor(r()*a.length)];
const hyp=Math.hypot,col=h=>new THREE.Color(h);
export const S=74,HALF=148,RW=7,nodeX=i=>(i-2)*S;
export const LAY=[['apt','shops','shops','park'],['shops','civic','shops','villa'],['villa','shops','school','shops'],['garage','villa','shops','apt']];
export const STREETS_Z=['바닷가길','시장길','중앙로','학교길','언덕길'],STREETS_X=['등대길','은행나무길','우체국길','방앗간길','솔밭길'];
export const solids=[],places={},props=[],parkedAt=[],mapRects=[];
const cells=new Map(),NONE=[];
export function solid(x,z,w,d,h){const s={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h};solids.push(s);for(let i=Math.floor((s.x0-2)/10);i<=Math.floor((s.x1+2)/10);i++)for(let j=Math.floor((s.z0-2)/10);j<=Math.floor((s.z1+2)/10);j++){const k=i*1000+j;(cells.get(k)||cells.set(k,[]).get(k)).push(s)}return s}
export const near=(x,z)=>cells.get(Math.floor(x/10)*1000+Math.floor(z/10))||NONE;
export function segHit(ax,az,bx,bz,ay=1.5,by=1.5){let best=1;const dx=bx-ax,dz=bz-az;for(const s of solids){if(s.h<2)continue;let t0=0,t1=best;
  if(Math.abs(dx)<1e-6){if(ax<s.x0||ax>s.x1)continue}else{let a=(s.x0-ax)/dx,b=(s.x1-ax)/dx;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b)}
  if(Math.abs(dz)<1e-6){if(az<s.z0||az>s.z1)continue}else{let a=(s.z0-az)/dz,b=(s.z1-az)/dz;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b)}
  if(t0<t1&&lerp(ay,by,t0)<s.h)best=t0}return best}
export const sees=(a,b)=>segHit(a.x,a.z,b.x,b.z)>=1;

/* ---------- 도형 묶기 ---------- */
class Batch{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
 quad(a,b,c,d,n,uv,k){const s=this.p.length/3;this.p.push(...a,...b,...c,...d);for(let q=0;q<4;q++){this.n.push(...n);this.c.push(k.r,k.g,k.b)}this.u.push(...uv);this.i.push(s,s+1,s+2,s,s+2,s+3)}
 walls(x,y,z,w,h,d,k,t,faces='zZxX'){const X=w/2,Z=d/2,f=L=>{const n=t?Math.max(1,Math.round(L/t[0])):1,m=t?Math.max(1,Math.round(h/t[1])):1;return[0,0,n,0,n,m,0,m]};
  if(faces.includes('Z'))this.quad([x-X,y,z+Z],[x+X,y,z+Z],[x+X,y+h,z+Z],[x-X,y+h,z+Z],[0,0,1],f(w),k);
  if(faces.includes('z'))this.quad([x+X,y,z-Z],[x-X,y,z-Z],[x-X,y+h,z-Z],[x+X,y+h,z-Z],[0,0,-1],f(w),k);
  if(faces.includes('X'))this.quad([x+X,y,z+Z],[x+X,y,z-Z],[x+X,y+h,z-Z],[x+X,y+h,z+Z],[1,0,0],f(d),k);
  if(faces.includes('x'))this.quad([x-X,y,z-Z],[x-X,y,z+Z],[x-X,y+h,z+Z],[x-X,y+h,z-Z],[-1,0,0],f(d),k)}
 top(x,y,z,w,d,k){const X=w/2,Z=d/2;this.quad([x-X,y,z+Z],[x+X,y,z+Z],[x+X,y,z-Z],[x-X,y,z-Z],[0,1,0],[0,0,1,0,1,1,0,1],k)}
 box(x,y,z,w,h,d,k){this.walls(x,y,z,w,h,d,k);this.top(x,y+h,z,w,d,k);const X=w/2,Z=d/2;if(y>.4)this.quad([x-X,y,z-Z],[x+X,y,z-Z],[x+X,y,z+Z],[x-X,y,z+Z],[0,-1,0],[0,0,1,0,1,1,0,1],k)}
 /* 벽에 붙은 상자: n 방향 벽에서 t만큼 옆, out만큼 튀어나옴 */
 wbox(x,y,z,nx,nz,w,h,out,k){this.box(x+nx*out/2,y,z+nz*out/2,nx?out:w,h,nx?w:out,k)}
 plate(x,y,z,nx,nz,w,h,k,uv=[0,0,1,0,1,1,0,1]){const tx=nz*w/2,tz=-nx*w/2;this.quad([x-tx,y,z-tz],[x+tx,y,z+tz],[x+tx,y+h,z+tz],[x-tx,y+h,z-tz],[nx,0,nz],uv,k)}
 mesh(mat,cast=true){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
  if(this.i.length<9000){g.setIndex(this.i);return still(new THREE.Mesh(g,mat),cast)}
  /* 큰 묶음은 구역으로 나눠 안 보이는 쪽을 빼고 그린다 */
  const cell={},P=this.p;for(let k=0;k<this.i.length;k+=3){const a=this.i[k]*3,key=Math.floor((P[a]+400)/74)+','+Math.floor((P[a+2]+400)/74);(cell[key]??=[]).push(this.i[k],this.i[k+1],this.i[k+2])}
  for(const key in cell){const q=new THREE.BufferGeometry();for(const n in g.attributes)q.setAttribute(n,g.attributes[n]);q.setIndex(cell[key]);const b=new THREE.Box3(),v=new THREE.Vector3;for(const i of cell[key])b.expandByPoint(v.fromArray(P,i*3));q.boundingSphere=b.getBoundingSphere(new THREE.Sphere);still(new THREE.Mesh(q,mat),cast).frustumCulled=true}}}
/* 소품: 카메라에 보이는 것만 추려서 그린다 */
const culls=[],frus=new THREE.Frustum,fm=new THREE.Matrix4,sp=new THREE.Sphere;
export function setProp(m,i,M){M.toArray(m.userData.all,i*16);m.userData.dirty=1}
export const inView=(x,y,z,r)=>{sp.center.set(x,y,z);sp.radius=r;return frus.intersectsSphere(sp)};
export function cullTown(cam){cam.updateMatrixWorld();frus.setFromProjectionMatrix(fm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const cx=cam.position.x,cz=cam.position.z;
 for(const m of culls){const u=m.userData,A=u.all,n=u.n,ids=u.ids;let k=0,ch=u.dirty;for(let i=0;i<n;i++){const x=A[i*16+12],y=A[i*16+13],z=A[i*16+14],dx=x-cx,dz=z-cz;if(dx*dx+dz*dz>u.far2||!inView(x,y+u.r*.6,z,u.r))continue;if(ids[k]!==i){ids[k]=i;ch=1}k++}
  if(k!==m.count){m.count=k;ch=1}if(!ch)continue;u.dirty=0;const B=m.instanceMatrix.array;for(let j=0;j<k;j++){const i=ids[j]*16;for(let q=0;q<16;q++)B[j*16+q]=A[i+q]}m.instanceMatrix.needsUpdate=true;if(u.col){const C=m.instanceColor.array;for(let j=0;j<k;j++)for(let q=0;q<3;q++)C[j*3+q]=u.col[ids[j]*3+q];m.instanceColor.needsUpdate=true}}}
function cullable(m){const g=m.geometry;g.computeBoundingSphere();const r=g.boundingSphere.radius+g.boundingSphere.center.length(),u=m.userData;let s=1;u.all=m.instanceMatrix.array.slice();for(let i=0;i<m.count;i++)s=Math.max(s,Math.hypot(u.all[i*16+4],u.all[i*16+5],u.all[i*16+6]));u.n=m.count;u.ids=new Int32Array(m.count).fill(-1);u.r=r*s*1.15+(m.layers.mask&4?2:0);u.far2=(r*s<.8?75:r*s<1.6?115:r*s<3?170:420)**2;culls.push(m)}
function still(m,cast=true){m.castShadow=cast;m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();m.frustumCulled=false;if(cast)m.layers.enable(STATIC);scene.add(m);return m}
export const M4=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
export function merge(parts){const P=[],N=[],C=[],U=[];for(const[g0,m,k]of parts){const g=(g0.index?g0.toNonIndexed():g0.clone());if(m)g.applyMatrix4(m);const c=col(k);for(const v of g.attributes.position.array)P.push(v);for(const v of g.attributes.normal.array)N.push(v);for(const v of g.attributes.uv.array)U.push(v);for(let i=0;i<g.attributes.position.count;i++)C.push(c.r,c.g,c.b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g}

/* ---------- 재질 ---------- */
const PX={asphalt:1,paver:1,brick:1,stucco:1,tile:1},TX={};
for(const k in PX)TX[k]=[tex(k+'_c.webp',true),tex(k+'_n.webp'),tex(k+'_r.webp')];
const grassC=tex('grass_c.webp',true),concC=tex('conc_c.webp',true),leakT=tex('leak.webp');
/* 벽은 벽 방향, 바닥은 위에서 내려다본 좌표로 사진 재질을 입힌다 */
const HEAD=`uniform sampler2D tC,tN,tR;uniform float tS;
vec3 gN(){return normalize(cross(dFdx(vW),dFdy(vW)));}
vec2 wuv(vec3 n){return abs(n.y)>.6?vec2(vW.x,-vW.z):vec2(dot(vW,normalize(cross(vec3(0,1,0),n))),vW.y);}
vec3 wallN(vec3 n,vec3 t,float k){t=t*2.-1.;t.xy*=k;vec3 T,B;if(abs(n.y)>.6){T=vec3(1,0,0);B=vec3(0,0,-1);}else{T=normalize(cross(vec3(0,1,0),n));B=vec3(0,1,0);}return normalize((viewMatrix*vec4(normalize(T*t.x+B*t.y+n*t.z),0.)).xyz);}`;
const photo=(k,s)=>({tC:{value:TX[k][0]},tN:{value:TX[k][1]},tR:{value:TX[k][2]},tS:{value:s}});
/* 단단한 조각들: 콘크리트 결 + 꼭짓점 색 */
const matSolid=std({vertexColors:true,key:'solid',uni:{tC:{value:concC},tN:{value:TX.stucco[1]},tR:{value:TX.stucco[2]},tS:{value:.4},tL:{value:leakT}},glsl:{head:HEAD+'uniform sampler2D tL;',color:`vec3 gn=gN();vec2 wu=wuv(gn);float pl=dot(texture2D(tC,wu*tS).rgb,vec3(.333));diffuseColor.rgb*=mix(.82,1.16,smoothstep(.15,.6,pl))*(.92+.16*fbm(wu*.35));if(abs(gn.y)<.6){diffuseColor.rgb*=1.-.3*texture2D(tL,vec2(wu.x*.13,1.-fract(wu.y*.31)*.98)).r*smoothstep(.35,.7,vn(wu*.4));diffuseColor.rgb*=mix(.66,1.,smoothstep(.05,1.1,vW.y));}`,rough:'roughnessFactor=clamp(texture2D(tR,wu*tS).g*.95+.1,.5,.95);',normal:'normal=wallN(gn,texture2D(tN,wu*tS).rgb,.85);'}});
export const matProp=std({vertexColors:true,key:'prop',roughness:.6,glsl:{color:'float dn=fbm(vW.xz*4.+vW.y*2.);diffuseColor.rgb*=(.8+.3*dn)*mix(.7,1.,smoothstep(.1,.7,vW.y));',rough:'roughnessFactor=clamp(.34+.42*dn,.28,.88);'}});
const matMetal=std({vertexColors:true,key:'metal',roughness:.42,metalness:.08,glsl:{color:'float dn=fbm(vW.xz*1.7+vec2(vW.y*.9,vW.y*.4));diffuseColor.rgb*=.8+.3*dn;',rough:'roughnessFactor=clamp(.3+.4*dn,.28,.85);'}});

/* 창문이 있는 벽: 테두리는 그림, 벽은 사진, 유리 너머는 방 */
const FW=512;export const glassy=[],fronts=[];
function facade(kind,wall,scale,draw,o={}){const A=document.createElement('canvas'),M=document.createElement('canvas');A.width=A.height=M.width=M.height=FW;const a=A.getContext('2d'),m=M.getContext('2d');m.fillStyle='#00f';m.fillRect(0,0,FW,FW);
 const sh=(x,y,w,h)=>{for(let i=0;i<16;i++){m.fillStyle='rgba(0,0,0,.055)';m.fillRect(x-i*1.6,y-i,w+i*3.2,h+i*2.6)}};
 const box=(x,y,w,h,c)=>{a.fillStyle=c;a.fillRect(x,y,w,h);m.globalCompositeOperation='source-over';m.fillStyle='#f0f';m.fillRect(x,y,w,h);m.fillStyle='#f0f';m.fillRect(x,y,w,h)};
 const glass=(x,y,w,h)=>{a.fillStyle='#223';a.fillRect(x,y,w,h);m.fillStyle='#0ff';m.fillRect(x,y,w,h);const g=m.createLinearGradient(0,y,0,y+h*.35);g.addColorStop(0,'rgba(0,255,70,1)');g.addColorStop(1,'rgba(0,255,255,1)');m.fillStyle=g;m.fillRect(x,y,w,h*.35)};
 const frame=(x,y,w,h,c)=>{m.fillStyle='#f0f';m.fillRect(x,y,w,h);a.fillStyle=c;a.fillRect(x,y,w,h)};
 draw({a,m,sh,box,glass,frame});const t=[A,M].map((c,i)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(!i)t.colorSpace=THREE.SRGBColorSpace;return t});
 return glassy[glassy.push(std({vertexColors:true,key:'fac',uni:{...photo(wall,scale),fC:{value:t[0]},fM:{value:t[1]},bay:{value:new THREE.Vector3(...(o.bay||[3.4,3.3,3.6]))},gTint:{value:col(o.glass||'#9fb8c4')},tL:{value:leakT}},glsl:{vhead:'varying vec2 vU;',vert:'vU=uv;',
  head:HEAD+`varying vec2 vU;uniform sampler2D fC,fM,tL;uniform vec3 bay,gTint;vec3 gn;vec2 wu;vec3 fm;vec3 room(out float fr){vec3 N=gn,T=normalize(cross(vec3(0,1,0),N)),V=normalize(vW-cameraPosition);vec2 id=floor(vU);float h=h21(id+floor(vColor.rg*97.+.31)+floor(N.xz*3.+.5)),h2=h21(id*1.7+3.1);
   vec3 ro=vec3(fract(vU),0.),rd=vec3(dot(V,T)/bay.x,V.y/bay.y,-dot(V,N)/bay.z);rd+=vec3(equal(rd,vec3(0.)))*1e-4;vec3 t=(step(0.,rd)-ro)/rd;float k=min(t.x,min(t.y,t.z));vec3 p=ro+rd*k;
   vec3 wc=mix(vec3(.78,.74,.66),vec3(.62,.68,.7),step(.5,h2));vec3 c;if(k==t.z){c=wc*.5;c=mix(c,vec3(.16,.11,.08),step(p.y,.34)*step(abs(p.x-.35-h2*.3),.24));c=mix(c,vec3(.5,.42,.3)*h2,step(abs(p.y-.66),.12)*step(abs(p.x-.55),.1));}else if(k==t.y)c=rd.y>0.?vec3(.7):vec3(.34,.22,.13);else c=wc*.6;
   float lit=step(.93,h);c*=mix(vec3(.5,.56,.62)*exp(-p.z*1.3)*.5,vec3(1.1,.85,.55),lit);
   float cu=step(h2,.46),cx=.5+.5*h21(id+9.);float side=step(fract(vU.x),cx*.55);vec3 cloth=mix(vec3(.75,.70,.62),vec3(.5,.56,.6),h)*(.62+.2*sin(vU.x*95.)*smoothstep(.12,.02,fwidth(vU.x)));c=mix(c,cloth*.42,cu*max(side,step(.72,h2*2.2)));
   fr=.05+.9*pow(1.-max(dot(-V,N),0.),4.);return c*gTint;}`,
  color:`gn=gN();wu=wuv(gn);fm=texture2D(fM,vU).rgb;vec3 wc=texture2D(tC,wu*tS).rgb;wc*=diffuseColor.rgb*1.12;wc*=.88+.24*fbm(wu*.22);{float fl=floor(vU.y),lk=texture2D(tL,vec2(wu.x*.085+h21(vec2(fl,3.)),fract(vU.y)*.96+.02)).r,l2=texture2D(tL,vec2(wu.x*.05,clamp(1.-fract(vU.y*.2+.03),.02,.98))).g;wc*=1.-.5*lk*smoothstep(.3,.62,vn(vec2(wu.x*.23+fl*3.,fl*1.7)))-.28*l2;}wc*=mix(.6,1.,smoothstep(.1,1.6,vW.y));wc*=fm.b;
   diffuseColor.rgb=mix(wc,texture2D(fC,vU).rgb*(.8+.2*fm.b)*(.82+.22*fbm(wu*.8)),fm.r);float gM=step(.5,fm.g)*(1.-fm.r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),gM);`,
  rough:`roughnessFactor=mix(mix(texture2D(tR,wu*tS).g*.95,.5,fm.r),.045+.05*h21(floor(vU)),gM);`,
  normal:`{vec3 wn=wallN(gn,texture2D(tN,wu*tS).rgb,1.1);vec3 jit=gn+(vec3(h21(floor(vU*2.)),h21(floor(vU*2.)+5.),h21(floor(vU*2.)+9.))-.5)*.022;vec3 fl=normalize((viewMatrix*vec4(normalize(jit),0.)).xyz);normal=mix(wn,fl,max(gM,fm.r*.8));normal=normalize(normal);}`,
  emis:`if(gM>.5){float fr;vec3 c=room(fr);totalEmissiveRadiance+=c*(1.-fr)*mix(.3,.85,fm.b);}`}}))-1]}
const railing=(q,y,h,c,x0=24,x1=488)=>{q.frame(x0,y,x1-x0,9,c);q.frame(x0,y+h-8,x1-x0,8,c);for(let x=x0;x<x1;x+=17)q.frame(x,y,4.5,h,c)};
const FACM={
 apt:facade('apt','stucco',.33,q=>{q.sh(26,86,460,330);q.box(20,78,472,350,'#e4e2dc');for(const x of[32,182,332])q.glass(x,92,148,322);q.frame(176,92,9,322,'#f3f3f0');q.frame(328,92,9,322,'#f3f3f0');q.frame(32,206,448,6,'#e9e9e6');railing(q,268,158,'#c9ccce');q.box(0,474,512,38,'#cfcac0')},{bay:[4,2.85,3.8],glass:'#a9c2cf'}),
 brick:facade('brick','brick',.42,q=>{q.sh(120,110,272,262);q.box(108,98,296,286,'#eeece6');q.glass(122,112,128,256);q.glass(262,112,128,256);q.box(96,380,320,20,'#cdc6b8');railing(q,262,112,'#f0f0ee',116,398)}),
 tile:facade('tile','tile',.5,q=>{q.sh(46,104,420,262);q.box(36,94,440,282,'#d9dcdc');for(const x of[48,190,332])q.glass(x,106,132,256);q.frame(48,180,416,7,'#e4e6e6');q.box(28,374,456,18,'#bdb8ac')}),
 stucco:facade('stucco','stucco',.3,q=>{q.sh(80,112,352,250);q.box(70,102,372,270,'#3d4246');q.glass(80,112,172,250);q.glass(260,112,172,250);q.box(62,370,388,18,'#c9c3b6')}),
 glass:facade('glass','stucco',.3,q=>{q.box(0,0,512,512,'#aab2b6');for(const x of[8,180,352])q.glass(x,10,154,400);q.box(0,418,512,94,'#8d979c');q.frame(0,300,512,6,'#c9d0d3')},{glass:'#7fa6b8'})};

/* 가게 앞: 유리문과 안쪽 진열 */
const SHOPKIND={치킨:0,편의점:1,카페:2,정육점:3,약국:4,미용실:5,국밥:6,빵집:7};
const roomAtlas=paintTex(2048,512,(g,W,H)=>{const r=sr,T=(i,f)=>{g.save();g.beginPath();g.rect(i%4*512,(i>>2)*256,512,256);g.clip();g.translate(i%4*512,(i>>2)*256);f();g.restore()},bg=(c)=>{g.fillStyle=c;g.fillRect(0,0,512,256)},shelf=(cols,y0=26,rows=5,h=44)=>{for(let y=0;y<rows;y++){g.fillStyle='#4b4036';g.fillRect(14,y0+y*h+h-7,484,6);for(let x=18;x<492;x+=9+r()*8){const hh=14+r()*(h-24);g.fillStyle=pick(cols,r);g.fillRect(x,y0+y*h+h-7-hh,7+r()*5,hh);g.fillStyle='#fff8';g.fillRect(x+1,y0+y*h+h-4-hh,5,4)}}};
 T(0,()=>{bg('#7a2a1c');g.fillStyle='#e6b04a';g.fillRect(0,140,512,14);g.fillStyle='#2c2522';g.fillRect(40,20,430,96);g.fillStyle='#ffe9b0';for(let i=0;i<5;i++){g.fillRect(56+i*84,34,66,8);g.fillRect(56+i*84,52,50,5);g.fillStyle=`hsl(${25+r()*15},70%,50%)`;g.fillRect(60+i*84,68,58,38);g.fillStyle='#ffe9b0'}g.fillStyle='#c9ced1';g.fillRect(0,170,512,86);g.fillStyle='#8b9093';for(let x=0;x<512;x+=80)g.fillRect(x,170,3,86)});
 T(1,()=>{bg('#e9eef0');shelf(['#d33','#28a','#fb0','#3a5','#f70','#fff','#83c','#e57'])});
 T(2,()=>{bg('#5b4636');g.fillStyle='#23201e';g.fillRect(30,18,300,84);g.fillStyle='#e8dcc8';for(let i=0;i<12;i++)g.fillRect(46+(i%3)*94,34+(i/3|0)*16,50+r()*24,4);g.fillStyle='#a77b4e';g.fillRect(0,168,512,88);g.fillStyle='#ccd2d4';g.fillRect(350,120,96,48);g.fillStyle='#222';g.fillRect(362,132,28,22);g.fillStyle='#ffdf9e';for(let x=60;x<500;x+=90){g.beginPath();g.arc(x,122,9,0,7);g.fill()}});
 T(3,()=>{bg('#f1eeec');g.fillStyle='#b33';g.fillRect(0,14,512,28);g.fillStyle='#dfe6e8';g.fillRect(10,110,492,130);for(let y=0;y<3;y++)for(let x=20;x<490;x+=34){g.fillStyle=`hsl(${352+r()*12},${45+r()*20}%,${38+r()*18}%)`;g.fillRect(x,122+y*38,28,22);g.fillStyle='#f6e6e0';g.fillRect(x+4,126+y*38,20,4)}});
 T(4,()=>{bg('#f4f8f6');shelf(['#fff','#5b9','#8cc','#fc8','#9bd','#eee','#e88'],20,5,44);g.fillStyle='#0a8f5b';g.fillRect(226,96,60,20);g.fillRect(246,76,20,60)});
 T(5,()=>{bg('#e8dfe0');for(let i=0;i<4;i++){g.fillStyle='#c9d8de';g.fillRect(24+i*124,30,84,128);g.strokeStyle='#b89a6a';g.lineWidth=5;g.strokeRect(24+i*124,30,84,128);g.fillStyle='#2b2627';g.fillRect(40+i*124,176,52,70)}});
 T(6,()=>{bg('#d9c7a2');g.fillStyle='#8a5a30';g.fillRect(0,150,512,8);for(let i=0;i<6;i++){g.fillStyle='#fffdf2';g.fillRect(20+i*82,24,62,92);g.fillStyle='#7b1f12';for(let k=0;k<4;k++)g.fillRect(28+i*82,34+k*20,46,7)}for(let i=0;i<4;i++){g.fillStyle='#6e4423';g.fillRect(10+i*128,188,104,12);g.fillStyle='#2a2320';g.fillRect(30+i*128,216,24,40);g.fillRect(72+i*128,216,24,40)}});
 T(7,()=>{bg('#efe0c4');for(let y=0;y<4;y++){g.fillStyle='#8c6236';g.fillRect(12,58+y*52,488,7);for(let x=22;x<480;x+=30){g.fillStyle=`hsl(${26+r()*12},${55+r()*15}%,${42+r()*22}%)`;g.beginPath();g.ellipse(x+10,50+y*52,12,9,0,0,7);g.fill()}}})},{rep:false});
const shopF=paintTex(1024,512,(g,w,h)=>{g.clearRect(0,0,w,h);const f=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};f(0,0,w,26,'#3c4146');f(0,h-70,620,70,'#5a5f63');f(0,h-76,620,8,'#8d9397');f(0,0,20,h,'#3c4146');f(w-20,0,20,h,'#3c4146');f(612,0,22,h,'#3c4146');f(300,26,12,h-96,'#3c4146');f(634,h-26,370,26,'#4a4f54');f(808,26,16,h,'#50565b');f(634,26,10,h,'#50565b');f(994,26,10,h,'#50565b');f(634,104,370,8,'#50565b');f(784,230,9,120,'#e3e6e8');f(838,230,9,120,'#e3e6e8');
 g.globalAlpha=.85;f(50,330,220,44,'#fff');g.globalAlpha=1;g.fillStyle='#c22';g.font='700 30px sans-serif';g.textAlign='center';g.fillText('영업중',160,363)},{rep:false});
const matShop=std({vertexColors:true,key:'shop',uni:{sF:{value:shopF},sA:{value:roomAtlas}},glsl:{vhead:'varying vec2 vU;',vert:'vU=uv;',head:`varying vec2 vU;uniform sampler2D sF,sA;vec4 fr;`,
 color:`vec3 pk=vColor.rgb;fr=texture2D(sF,vU);diffuseColor.rgb=mix(vec3(.012),fr.rgb,fr.a);`,rough:`roughnessFactor=mix(.04,.45,fr.a);`,
 emis:`{vec3 N=normalize(cross(dFdx(vW),dFdy(vW))),T=normalize(cross(vec3(0,1,0),N)),V=normalize(vW-cameraPosition);float id=floor(pk.r*16.+.5),w=pk.g*20.;vec3 ro=vec3(vU,0.),rd=vec3(dot(V,T)/w,V.y/3.2,-dot(V,N)/3.4);rd+=vec3(equal(rd,vec3(0.)))*1e-4;vec3 t=(step(0.,rd)-ro)/rd;float k=min(t.x,min(t.y,t.z));vec3 p=clamp(ro+rd*k,.002,.998);vec2 off=vec2(mod(id,4.),1.-floor(id/4.));float rep=max(1.,floor(w/6.5));
 vec3 c;if(k==t.z)c=texture2D(sA,(off+vec2(fract(p.x*rep)*.98+.01,p.y*.98+.01))/vec2(4.,2.)).rgb;else if(k==t.y){if(rd.y>0.){c=vec3(.62);c+=vec3(2.4,2.3,2.)*step(abs(fract(p.x*w/2.4)-.5),.16)*step(abs(fract(p.z*2.)-.5),.2);}else c=mix(vec3(.42,.34,.25),vec3(.5,.46,.4),step(.5,fract(p.x*w))*.5);}else c=texture2D(sA,(off+vec2(fract(p.z)*.98+.01,p.y*.98+.01))/vec2(4.,2.)).rgb*.8;
 c=mix(vec3(dot(c,vec3(.333))),c,.72);c*=mix(.8,.32,p.z)*(.55+.6*p.y)*vec3(1.,.95,.86);float F=.1+.86*pow(1.-max(dot(-V,N),0.),3.6);totalEmissiveRadiance+=c*.17*(1.-F)*(1.-fr.a);}`}});glassy.push(matShop);

/* 간판 */
export const NAMES=['치킨','분식','편의점','약국','미용실','세탁소','PC방','부동산','국밥','카페','노래방','꽃집','정육점','빵집','문구점','철물점','안경','태권도','피아노','떡집','삼겹살','중국집','과일','사진관','칼국수','당구장','경찰서','병원','차고','초등학교','101동','102동','103동','104동','105동','106동','주유소','족발'];
const SUB={치킨:'바삭한 통닭',분식:'떡볶이 순대 튀김',편의점:'24시간',약국:'처방 조제',미용실:'컷트 펌 염색',세탁소:'운동화 이불',PC방:'최고 사양',부동산:'매매 전세 월세',국밥:'30년 전통',카페:'COFFEE',노래방:'지하 1층',꽃집:'꽃다발 화분',정육점:'한우 한돈',빵집:'매일 굽는 빵',문구점:'학용품',철물점:'열쇠 수도',안경:'시력 검사',태권도:'관원 모집',피아노:'음악 학원',떡집:'주문 떡',삼겹살:'생고기',중국집:'짜장 짬뽕',과일:'산지 직송',사진관:'증명 여권',칼국수:'손반죽',당구장:'2층'};
const SC=[['#c8102e','#fff'],['#ffce2e','#8b1a10'],['#0f7a3f','#fff'],['#f7f7f3','#138a43'],['#5b2a86','#fff'],['#0e5aa7','#fff'],['#12182a','#37e0c8'],['#f7f7f3','#1b4fa0'],['#5f2d14','#ffe7b0'],['#2d241e','#f3e6d0'],['#e0247a','#fff34f'],['#f9dfe7','#b0295f'],['#b3131b','#fff'],['#f2d7a0','#5c3310'],['#1c8fd1','#fff'],['#efeade','#222']];
const FONTS=['"Black Han Sans"','"Do Hyeon"','"Jua"'],signRect={},vertRect={};let signTex;
function makeSigns(){signTex=paintTex(2048,2560,(g,w,h)=>{NAMES.forEach((n,i)=>{const c=i%2,r=i>>1,x=c*640,y=r*128,off=n.endsWith('동'),pub={경찰서:['#14386f','#fff'],병원:['#f7f7f5','#0a8f5b'],차고:['#f08a1d','#151515'],초등학교:['#e9e4d2','#234a2c'],주유소:['#d9252a','#fff']}[n];const[b,f]=pub||(off?['#f1efe8','#234a7c']:SC[i%SC.length]);
  const q=g.createLinearGradient(0,y,0,y+128);q.addColorStop(0,b);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(x,y,640,128);if(!off){g.fillStyle='#ffffff22';g.fillRect(x,y,640,10);g.fillStyle='#0003';g.fillRect(x,y+118,640,10)}
  const font=FONTS[i%3]+',"Malgun Gothic",sans-serif';g.textBaseline='middle';const sub=SUB[n];g.font=`400 92px ${font}`;const tw=Math.min(g.measureText(n).width,sub?380:560);const sx=sub?x+30:x+320-tw/2;g.textAlign='left';if(!off){g.fillStyle='#0005';g.fillText(n,sx+4,y+71,sub?380:560)}g.fillStyle=f;g.fillText(n,sx,y+67,sub?380:560);if(sub){g.font=`400 34px ${font}`;g.textAlign='right';g.fillText(sub,x+618,y+52,610-tw-40);g.font='700 22px sans-serif';g.globalAlpha=.8;g.fillText('000-0000',x+618,y+90);g.globalAlpha=1}
  signRect[n]=[x/w,1-(y+128)/h,(x+640)/w,1-(y+128)/h,(x+640)/w,1-y/h,x/w,1-y/h];
  if(i<26){const vx=1280+(i%8)*96,vy=(i>>3)*384;g.fillStyle=b;g.fillRect(vx,vy,96,384);g.fillStyle=f;g.textAlign='center';const ch=[...(n=='PC방'?['PC','방']:n)],st=Math.min(96,330/ch.length);g.font=`400 ${Math.min(80,st)}px ${font}`;ch.forEach((t,k)=>g.fillText(t,vx+48,vy+192+(k-(ch.length-1)/2)*st,86));const u=[vx/w,(vx+96)/w],v=[1-(vy+384)/h,1-vy/h];vertRect[n]=[u[0],v[0],u[1],v[0],u[1],v[1],u[0],v[1]]}});
  /* 길바닥 글씨, 현수막, 배너 */
  g.clearRect(1280,1600,768,960);g.fillStyle='#a3372c';g.fillRect(1280,1600,768,384);g.fillStyle='#f3efe6';g.textAlign='center';g.font='400 150px "Do Hyeon","Malgun Gothic",sans-serif';g.fillText('어린이',1664,1700);g.fillText('보호구역',1664,1870);signRect.school=[1280/w,1-1984/h,1,1-1984/h,1,1-1600/h,1280/w,1-1600/h];
  [['#1b4fa0','#fff','우리동네 벚꽃 축제'],['#f7f3e6','#c8102e','상가 임대 문의'],['#0f7a3f','#fff','주민센터 무료 강좌'],['#ffce2e','#222','골목 시장 세일']].forEach(([b,f,t],i)=>{const y=2000+i*110;g.fillStyle=b;g.fillRect(1280,y,768,100);g.fillStyle=f;g.font='400 70px "Jua","Malgun Gothic",sans-serif';g.fillText(t,1664,y+54,740);signRect['b'+i]=[1280/w,1-(y+100)/h,1,1-(y+100)/h,1,1-y/h,1280/w,1-y/h]})},{rep:false})}

/* ---------- 쌓아 두는 묶음 ---------- */
const B={};for(const k of['apt','brick','tile','stucco','glass','shop','sign','solid','metal','pave','lot','grass','mark'])B[k]=new Batch;
const W=col('#ffffff'),GREEN=col('#4f8a6c'),roofs=[GREEN,GREEN,col('#8f9190'),col('#6a957c')],trees=[],lamps=[],hydrants=[],bins=[],ac=[],tanks=[],bags=[],scoot=[],cones=[],boll=[],plants=[],rects=[],poles=[],shut=[];
const FN=[[0,1],[0,-1],[1,0],[-1,0]];
function building(x,z,w,d,fl,fh,kind,tint,o={}){const base=o.base||0,h=fl*fh,bay=kind=='apt'?4:3.4,y0=.15+base;B[kind].walls(x,y0,z,w,h,d,tint,[bay,fh]);const y=y0+h,trim=o.trim||col(pick(['#d8d3c7','#c9c6be','#e2ddd0','#b9b4a9'],sr));
 B.solid.top(x,y,z,w-.3,d-.3,pick(roofs,sr));
 for(const[a,b,c,e]of[[0,d/2-.1,w+.24,.32],[0,-d/2+.1,w+.24,.32],[w/2-.1,0,.32,d+.2],[-w/2+.1,0,.32,d+.2]]){B.solid.box(x+a,y-.12,z+b,c,1.05,e,trim)}
 B.solid.box(x+w*.2,y,z-d*.15,3.2,2.6,3.2,tint.clone().multiplyScalar(.85));B.metal.box(x+w*.2,y+.1,z-d*.15+1.62,.95,2,.06,col('#5d666c'));
 if(sr()<.75)tanks.push([x-w*.25,y,z+d*.15,sr()<.5]);for(let i=0;i<2;i++)B.metal.box(x+(sr()-.5)*w*.7,y,z+(sr()-.5)*d*.7,.06,2.4+sr()*2,.06,col('#888'));
 /* 층 띠, 창턱, 실외기, 배관 */
 for(const[nx,nz]of FN){const L=nx?d:w,D=nx?w:d,cx=x+nx*D/2,cz=z+nz*D/2,n=Math.max(1,Math.round(L/bay)),bw=L/n;
  for(let f=0;f<=fl;f++)if(kind!='glass'||f==0||f==fl)B.solid.wbox(cx,y0+f*fh-.09,cz,nx,nz,L+(kind=='apt'?.5:.16),.18,kind=='apt'&&nz?.55:.1,trim);
  if(kind=='apt'&&nz){for(let i=0;i<=n;i+=2){const t=-L/2+i*bw;B.solid.wbox(cx+nz*t,y0,cz-nx*t,nx,nz,.16,h,.55,trim)}}
  else if(kind!='glass')for(let f=0;f<fl;f++)for(let i=0;i<n;i++){const t=-L/2+(i+.5)*bw,px=cx+nz*t,pz=cz-nx*t;if(kind=='brick')B.solid.wbox(px,y0+f*fh+fh*.215,pz,nx,nz,bw*.62,.09,.16,trim);if(sr()<(o.ac??.2))ac.push([px+nx*.32,y0+f*fh+.28,pz+nz*.32,Math.atan2(nx,nz)])}
  if(kind!='glass'&&sr()<.8){const t=(sr()<.5?-1:1)*(L/2-.35);B.metal.wbox(cx+nz*t,.2,cz-nx*t,nx,nz,.09,y-.4,.12,col('#d7c46a'));B.metal.wbox(cx+nz*(t*.96),.2,cz-nx*(t*.96),nx,nz,.1,y-.4,.12,col('#c9ccca'))}}
 solid(x,z,w,d,h+base);mapRects.push([x,z,w,d]);rects.push([x,z,w,d,h+base+.5])}
let signN=0,bnN=0;
function shopLot(x,z,nx,nz,w,d){const fl=2+Math.floor(sr()*4),bw=nx?d:w,bd=nx?w:d,kind=pick(['tile','tile','brick','stucco','glass'],sr),tint=col(pick(['#ffffff','#f4e6d4','#e4ecef','#efd9ca','#e0e4d4','#d9d4cc'],sr));
 building(x,z,bw,bd,fl-1,3.3,kind,tint,{base:4.7});const wallK=kind=='glass'?'stucco':kind;B.solid.walls(x,.15,z,bw,4.7,bd,tint.clone().multiplyScalar(.72));
 for(const s of[-1,1]){const sx=nx?0:s,sz=nx?s:0,q=x+sx*w/2,e=z+sz*w/2;B.solid.wbox(q,.15,e,sx,sz,d,.75,.05,col('#6f6a64'));for(const t of[-3.2,1.4]){const a=q+sz*t,b=e-sx*t;B.stucco.plate(a+sx*.04,1.2,b+sz*.04,sx,sz,2.6,2.5,W);B.solid.wbox(a,3.7,b,sx,sz,2.7,.1,.3,col('#b9b4a9'))}if(sr()<.5)shut.push([q+sx*-.2+sz*.0+sz*(-.2),.15,e-sx*(-.2),Math.atan2(sx,sz)]);if(sr()<.7){const a=q+sz*4.4,b=e-sx*4.4;B.metal.wbox(a,.15,b,sx,sz,1,2.2,.06,col(pick(['#5d6b73','#7a3b2c','#3f5a4a'],sr)))}if(sr()<.5)ac.push([q+sx*.32+sz*-.6,2.2,e+sz*.32+sx*.6,Math.atan2(sx,sz)])}
 const ox=x+nx*(d/2+.02),oz=z+nz*(d/2+.02),A=(t,o)=>[ox+nz*t+nx*o,oz-nx*t+nz*o];const two=w>11,n=two?2:1;
 for(let i=0;i<n;i++){const nm=NAMES[signN++%26],t=(i-(n-1)/2)*(w/n),sw=w/n-.5,kd=SHOPKIND[nm]??[1,7,4,6][signN%4];const[a,b]=A(t,.02);
  B.shop.plate(a,.2,b,nx,nz,sw-.1,3.2,new THREE.Color(kd/16,(sw-.1)/20,0));
  fronts.push({x:a,z:b,nx,nz,w:sw});
  for(const s of[-1,1]){const[c,e]=A(t+s*(sw/2+.12),0);B.solid.wbox(c,.15,e,nx,nz,.36,3.4,.28,trimOf(tint))}
  {const[c,e]=A(t,0);B.metal.wbox(c,3.44,e,nx,nz,sw+.24,1.4,.34,col('#33373b'));B.sign.plate(c+nx*.37,3.54,e+nz*.37,nx,nz,sw,1.2,W,signRect[nm]);B.metal.wbox(c,4.82,e,nx,nz,sw+.3,.07,.62,col('#777c80'));for(let k=-1;k<=1;k++){const[g,f]=A(t+k*sw*.3,.5);B.metal.box(g,4.72,f,.14,.1,.14,col('#eee'))}}
  if(sr()<.45){const c=col(pick(['#8f2f29','#2b5e42','#27496f','#b0772e','#5f5245'],sr)),[p,q]=A(t,.3),T=nz?[sw/2*nz,0]:[0,-sw/2*nx];const a1=[p-T[0],3.38,q-T[1]],b1=[p+T[0],3.38,q+T[1]],a0=[a1[0]+nx*1.05,2.86,a1[2]+nz*1.05],b0=[b1[0]+nx*1.05,2.86,b1[2]+nz*1.05];B.solid.quad(a0,b0,b1,a1,[nx*.44,.9,nz*.44],[0,0,1,0,1,1,0,1],c);B.solid.quad(a1,b1,b0,a0,[-nx*.44,-.9,-nz*.44],[0,0,1,0,1,1,0,1],c);const a2=[a0[0],2.68,a0[2]],b2=[b0[0],2.68,b0[2]];B.solid.quad(a2,b2,b0,a0,[nx,0,nz],[0,0,1,0,1,1,0,1],c)}
  if(!places[nm])places[nm]={x:ox+nz*t+nx*6,z:oz-nx*t+nz*6};
  if(fl>2&&sr()<.6){const m2=NAMES[(signN+7+i)%26],[c,e]=A(t,0);B.metal.wbox(c,.15+7.55,e,nx,nz,sw*.74,.95,.16,col('#33373b'));B.sign.plate(c+nx*.18,.15+7.6,e+nz*.18,nx,nz,sw*.72,.85,W,signRect[m2])}
  /* 가게 앞 물건 */
  const[c,e]=A(t-sw*.36,.75);if(sr()<.5)plants.push([c,e,.8+sr()*.5]);const[g,f]=A(t+sw*.3,1.3);if(sr()<.35)cones.push([g,f,Math.atan2(nx,nz)])}
 if(sr()<.8){const t=(sr()<.5?1:-1)*(w/2-.45),nm=NAMES[(signN+3)%26],[c,e]=A(t,.72),h=2.9;B.metal.box(c,5,e,nx?.96:.22,h,nx?.22:.96,col('#2f3336'));for(const s of[1,-1])B.sign.plate(c+(nx?0:s*.12),5.06,e+(nx?s*.12:0),nx?0:s,nx?s:0,.86,h-.12,W,vertRect[nm]);B.metal.box(c-nx*.5,6,e-nz*.5,nx?.5:.06,.06,nx?.06:.5,col('#666'))}
 if(sr()<.3){const[c,e]=A(0,.13);B.sign.plate(c,10.2<.15+4.7+(fl-1)*3.3-1?8.9:5.3,e,nx,nz,Math.min(w*.7,7),.92,W,signRect['b'+(bnN++%4)])}}
const trimOf=c=>c.clone().multiplyScalar(.9);
function tree(x,z,s=1,kind=0,grate=true){trees.push([x,z,s*(.85+sr()*.35),kind]);solid(x,z,.5,.5,1.5);if(grate)B.metal.box(x,.15,z,1.2,.025,1.2,col('#4a4641'))}
let aptNo=101;
export function buildTown(){makeSigns();
for(let j=0;j<4;j++)for(let i=0;i<4;i++){const cx=(i-1.5)*S,cz=(j-1.5)*S,t=LAY[j][i];
 B.pave.walls(cx,0,cz,59.4,.15,59.4,col('#c9c5bc'));B.pave.top(cx,.15,cz,60,60,W);for(const[nx,nz]of FN)B.solid.box(cx+nx*29.86,0,cz+nz*29.86,nx?.28:60,.17,nx?60:.28,col('#a5a198'));
 const gk={park:0,school:'#d8b985',apt:'#8f9196',villa:'#a3a099',shops:'#97958f',civic:'#c6c0b4',garage:'#9c9d9d'}[t];if(gk)B.lot.top(cx,.17,cz,52,52,col(gk));else B.grass.top(cx,.17,cz,52,52,W);
 for(const[nx,nz]of FN)for(const o of[-21,-7,7,21]){const x=cx+nx*29+nz*o,z=cz+nz*29+nx*o;if(o==-7||o==21)tree(x,z,1,(i+j)%3==0?1:0);else lamps.push([x,z,Math.atan2(nx,nz)])}
 hydrants.push([cx+28.9,cz+15]);hydrants.push([cx-15,cz-28.9]);bins.push([cx-28.6,cz+10],[cx+14,cz+28.6],[cx+16,cz+28.6]);
 for(const a of[-1,1])for(const b of[-1,1]){for(const k of[0,1.5,3])boll.push([cx+a*(29.2),cz+b*(24.5-k)],[cx+b*(24.5-k),cz+a*29.2]);B.solid.box(cx+a*28.9,.15,cz+b*25.6,1.2,.02,3,col('#e3a51c'));B.solid.box(cx+a*25.6,.15,cz+b*28.9,3,.02,1.2,col('#e3a51c'))}
 if(t=='shops'||t=='villa'){const c=[[-29.3,-29.3],[-29.3,0],[-29.3,29.3],[0,29.3],[29.3,29.3],[29.3,0],[29.3,-29.3],[0,-29.3]];poles.push(c.map(([x,z])=>[cx+x,cz+z]))}
 if(t=='shops'){for(const n of[1,-1]){let o=-26;for(const w of[13.5,11,14.5,10.5]){shopLot(cx+(o+w/2)*n,cz+n*20,0,n,w-.4,12);o+=w+.83}for(const q of[-6.4,6.4])shopLot(cx+n*20,cz+q,n,0,11.6,12)}
  for(let k=0;k<5;k++)scoot.push([cx+(sr()-.5)*44,cz+(sr()<.5?1:-1)*27.6,sr()*.5+(sr()<.5?0:PI)]);for(let k=0;k<4;k++)bags.push([cx+(sr()<.5?-1:1)*28.3,cz+(sr()-.5)*40])}
 else if(t=='apt'){for(const q of[-17,0,17]){const fl=13+Math.floor(sr()*3),H=fl*2.85;building(cx-2,cz+q,42,9.5,fl,2.85,'apt',W,{trim:col('#ebe8e0')});const nm=(aptNo++)+'동';for(const s of[1,-1]){B.solid.box(cx-2+s*21.1,.15,cz+q,.2,H,3,col('#c9d2d6'));B.solid.box(cx-2+s*21.12,H-7,cz+q,.22,4.2,9.6,col('#2f6f9c'));B.sign.plate(cx-2+s*21.26,H-6,cz+q,s,0,8,2.2,W,signRect[nm])}B.solid.box(cx-2,.15,cz+q+5.6,5,3.4,2,col('#d4cfc4'));places[nm]={x:cx+31.5,z:cz+q};for(let x=-16;x<20;x+=3)B.mark.top(cx+x,.19,cz+q+8.2,.12,4.6,W);
   for(let x=-18;x<18;x+=2.4)plants.push([cx+x,cz+q-5.6,1.1])}
  for(const q of[-8.5,8.5])for(const x of[-13,-4,11])if(sr()<.7)parkedAt.push([cx+x+.5,cz+q,0,1])}
 else if(t=='villa'){for(const a of[-18.5,0,18.5])for(const b of[-18.5,0,18.5]){const kd=sr()<.62?'brick':'stucco',tn=col(pick(['#ffffff','#f1d9c9','#e2cdbb','#f5eee2'],sr)),w=12.6+sr()*1.2,d=12.6+sr()*1.2,fl=2+Math.floor(sr()*2),x=cx+a,z=cz+b;building(x,z,w,d,fl,3,kd,tn,{base:2.7,ac:.32});B.solid.box(x,.15,z-1,w-2.4,2.75,d-3.4,col('#b9b3a8'));for(const p of[-1,1])for(const q of[-1,1])B.solid.box(x+p*(w/2-.4),.15,z+q*(d/2-.4),.55,2.7,.55,col('#cfc9bd'));
   B.glass.plate(x,.2,z+d/2-2.65,0,1,2.6,2.4,W);if(sr()<.5)scoot.push([x+w*.28,z+d/2-1.2,.2]);if(sr()<.5)bags.push([x-w*.3,z+d/2+.6]);if(sr()<.5)plants.push([x+w/2+.6,z,1])}}
 else if(t=='park'){B.lot.top(cx,.185,cz,4,52,col('#cdb58b'));B.lot.top(cx,.19,cz,52,4,col('#cdb58b'));B.lot.top(cx,.195,cz,14,14,col('#c9bda6'));for(let k=0;k<38;k++){const x=sr()*46-23,z=sr()*46-23;if((Math.abs(x)>4&&Math.abs(z)>4)&&(Math.abs(x)>9||Math.abs(z)>9))tree(cx+x,cz+z,1.15+sr()*.4,k%3,false)}for(let k=0;k<60;k++){const s=sr()<.5?-1:1,a=(sr()-.5)*46;if(Math.abs(a)>3)plants.push(sr()<.5?[cx+a,cz+s*2.7,.9]:[cx+s*2.7,cz+a,.9])}
  B.solid.box(cx,.15,cz,7,.6,7,col('#cfc8ba'));B.metal.top(cx,.76,cz,6.2,6.2,col('#3f7f92'));B.solid.box(cx,.15,cz,1,2.2,1,col('#cfc8ba'));solid(cx,cz,7,7,1.5);places.공원={x:cx,z:cz+31.5};for(const s of[-1,1])for(const o of[-14,14]){B.solid.box(cx+o,.5,cz+s*3.1,1.9,.09,.5,col('#8a5b34'));B.solid.box(cx+o,.85,cz+s*3.34,1.9,.4,.07,col('#8a5b34'));for(const k of[-.8,.8])B.metal.box(cx+o+k,.15,cz+s*3.1,.08,.4,.45,col('#444'))}}
 else if(t=='civic'){building(cx-14,cz-6,21,16,4,3.4,'glass',W);B.metal.box(cx-14,10.9,cz+2.1,9.4,2.7,.3,col('#14386f'));B.sign.plate(cx-14,11.2,cz+2.27,0,1,9,2,W,signRect.경찰서);B.solid.box(cx-14,3.5,cz+4,8,.4,4,col('#dfe3e5'));for(const s of[-3.6,3.6])B.metal.box(cx-14+s,.15,cz+5.6,.22,3.4,.22,col('#c8ccce'));
  building(cx+13,cz-8,21,18,7,3.4,'tile',W);B.sign.plate(cx+13,20.6,cz+1.3,0,1,10,2.2,W,signRect.병원);B.solid.box(cx+13,3.4,cz+3.4,9,.45,4.6,col('#f2f4f4'));for(const s of[-4,4])B.metal.box(cx+13+s,.15,cz+5.2,.25,3.3,.25,col('#d8dcde'));places.경찰서={x:cx-14,z:cz+12};places.병원={x:cx+13,z:cz+12};for(const x of[-22,-17,-8])parkedAt.push([cx+x,cz+14,0,2]);for(let x=-24;x<-5;x+=3)B.mark.top(cx+x,.19,cz+14,.12,5,W);for(let x=-24;x<25;x+=1.6)if(Math.abs(x+14)>3&&Math.abs(x-13)>3)plants.push([cx+x,cz+24.5,.8])}
 else if(t=='school'){building(cx,cz-18,46,11,4,3.4,'tile',col('#f7dcb8'));B.sign.plate(cx,10.5,cz-12.2,0,1,13,2.2,W,signRect.초등학교);places.초등학교={x:cx,z:cz+31.5};for(const s of[-1,1]){const x=cx+s*21;for(const z of[-2,10])B.metal.box(x,.15,cz+z,.12,2.4,.12,W);B.metal.box(x,2.5,cz+4,.12,.12,12.1,W)}for(const q of[[0,-7,44,.12],[0,15,44,.12],[-22,4,.12,22],[22,4,.12,22],[0,4,.12,22]])B.mark.top(cx+q[0],.19,cz+q[1],q[2],q[3],W);for(let x=-24;x<25;x+=1.5)plants.push([cx+x,cz-11.4,.8])}
 else if(t=='garage'){building(cx-12,cz-12,24,20,2,3.6,'stucco',col('#e3e8eb'));B.metal.box(cx-12,4.9,cz-1.84,12.6,2.6,.3,col('#2a2d30'));B.sign.plate(cx-12,5.1,cz-1.66,0,1,12,2.2,W,signRect.차고);for(const s of[-5.5,5.5]){B.solid.box(cx-12+s,.15,cz-1.95,9,4.1,.12,col('#3b4046'));for(let k=0;k<13;k++)B.metal.box(cx-12+s,.25+k*.3,cz-1.86,8.5,.25,.07,col(k%2?'#b9c1c5':'#cdd3d6'))}places.차고={x:cx-12,z:cz+5};for(let k=0;k<4;k++)B.mark.top(cx-21+k*6,.19,cz+6,.12,8,W);
  B.metal.box(cx+14,4.6,cz+12,18,.8,12,col('#f3f3f0'));B.metal.box(cx+14,4.62,cz+18.02,18.02,.76,.06,col('#d9252a'));B.metal.box(cx+4.98,4.62,cz+12,.06,.76,12,col('#d9252a'));B.sign.plate(cx+14,4.62,cz+18.08,0,1,4.6,.76,W,signRect.주유소);for(const a of[-5,0,5])for(const b of[-3,3])B.sign.plate(cx+14+a,4.6,cz+12+b,0,1,0,0,W);for(const s of[-6,6]){B.metal.box(cx+14+s,.15,cz+12,.5,4.5,.5,W);B.solid.box(cx+14+s,.15,cz+13,1.6,.18,5,col('#c9c5bc'));B.metal.box(cx+14+s,.3,cz+14,.75,1.7,1.1,col('#d9252a'));B.metal.box(cx+14+s+.38,1.1,cz+14,.03,.5,.7,col('#20262a'));solid(cx+14+s,cz+13,1,3.2,4)}rects.push([cx+14,cz+12,18,12,4.6]);for(let k=0;k<9;k++)bags.push([cx-23+k*.5,cz+22])}}
/* 길에 그린 선 */
const ye=col('#f2b32c');for(let a=0;a<5;a++)for(let b=0;b<4;b++){const c=nodeX(a),m=(b-1.5)*S;for(const ax of[0,1]){const P=(o,al,w,l,k)=>ax?B.mark.top(m+al,.02,c+o,l,w,k):B.mark.top(c+o,.02,m+al,w,l,k);
  P(-.14,0,.12,S-25,ye);P(.14,0,.12,S-25,ye);P(-4.75,0,.1,S-25,W);P(4.75,0,.1,S-25,W);for(let k=-22;k<=22;k+=5.5)for(const s of[-1,1])P(s*5.85,k,2.1,.1,W);
  for(const s of[-1,1]){P(s*3.4,s*-25.2,6.4,.4,W);for(let k=-6;k<=6;k+=1.2)P(k,s*28,.6,3,W);
   /* 화살표 */const y=s*-17,o=s*(ax?-2.6:2.6)*(ax?1:1);P(ax?s*2.6:-s*2.6,-s*17,.16,2.6,W)}}}
{const cx=.5*S,cz=.5*S;B.sign.quad([cx-9.5,.03,cz+37+5.4],[cx+9.5-11,.03,cz+37+5.4],[cx+9.5-11,.03,cz+37+.4],[cx-9.5,.03,cz+37+.4],[0,1,0],signRect.school,W)}
/* 바깥 산책로, 바다 */
for(const s of[-1,1]){B.pave.top(s*158,.15,0,6,322,W);B.pave.top(0,.15,s*158,310,6,W);B.solid.box(s*155.1,0,0,.28,.17,310,col('#bdb9b0'));B.solid.box(0,0,s*155.1,310,.17,.28,col('#bdb9b0'));B.solid.box(s*161.3,-3,0,.5,3.6,323,col('#d2ccbf'));B.solid.box(0,-3,s*161.3,322,3.6,.5,col('#d2ccbf'));for(let k=-160;k<=160;k+=2.5){B.metal.box(s*161.3,.6,k,.07,.6,.07,col('#e6e9ea'));B.metal.box(k,.6,s*161.3,.07,.6,.07,col('#e6e9ea'))}B.metal.box(s*161.3,1.18,0,.1,.07,322,col('#e6e9ea'));B.metal.box(0,1.18,s*161.3,322,.07,.1,col('#e6e9ea'));solid(s*163.5,0,5,340,1.9);solid(0,s*163.5,340,5,1.9)}
bakeSky(rects);
/* 바닥 재질 */
const photoG=(k,s,key,o)=>std({vertexColors:true,key,uni:{...photo(k,s),g2:{value:grassC}},...o});
const road=std({key:'road',uni:photo('asphalt',.22),glsl:{head:HEAD+'float pud,trk;',color:`vec2 wu=vec2(vW.x,-vW.z);vec3 a=texture2D(tC,wu*tS).rgb,a2=texture2D(tC,wu.yx*.031+.3).rgb;float big=fbm(wu*.06);vec3 c=a*(a2/.19*.35+.62)*1.22;c=mix(c,vec3(dot(c,vec3(.333))),.6);c*=.84+.34*big;
  vec2 m=abs(mod(vW.xz+111.,74.)-37.);m=abs(m-37.);vec2 o=abs(mod(vW.xz+37.+148.*4.,74.)-37.);trk=0.;for(int i=0;i<2;i++){float q=i==0?o.x:o.y,r=i==0?o.y:o.x;if(q<7.&&r>7.){float l=abs(q-2.6);trk=max(trk,smoothstep(.42,.1,abs(l-.74)));trk=max(trk,.5*smoothstep(.5,0.,l));}}c*=1.-.2*trk;
  float patch_=step(.83,vn(floor(wu*.16)+.5))*step(.1,fract(wu.x*.16))*step(.1,fract(wu.y*.16));c*=1.-.25*patch_;float ed=min(min(o.x,74.-o.x),min(o.y,74.-o.y));float gut=smoothstep(5.9,6.9,min(o.x,o.y));pud=smoothstep(.66,.78,fbm(wu*.22+11.))*smoothstep(5.9,6.8,min(o.x,o.y))*.6;c*=1.-.16*gut;c*=mix(1.,.45,pud);diffuseColor.rgb=c;`,rough:`roughnessFactor=mix(clamp(texture2D(tR,wu*tS).g*1.05-trk*.26,.4,.96),.16,pud);`,normal:`normal=wallN(vec3(0,1,0),mix(texture2D(tN,wu*tS).rgb,vec3(.5,.5,1.),pud),1.25);`}});
{const g=new THREE.PlaneGeometry(312,312);g.rotateX(-PI/2);still(new THREE.Mesh(g,road),false)}
B.pave.mesh(photoG('paver',.62,'pave',{glsl:{head:HEAD,color:`vec3 gn=gN();vec2 wu=wuv(gn);vec3 c=texture2D(tC,wu*tS).rgb;c=mix(c,vec3(dot(c,vec3(.333))),.62)*vec3(1.62,1.6,1.58)*(.78+.36*fbm(wu*.13));c*=1.-.3*smoothstep(.62,.8,vn(wu*.9))*.5;diffuseColor.rgb*=c;`,rough:'roughnessFactor=texture2D(tR,wu*tS).g;',normal:'normal=wallN(gn,texture2D(tN,wu*tS).rgb,1.);'}}),false);
B.lot.mesh(photoG('stucco',.22,'lot',{polygonOffset:true,polygonOffsetFactor:-1,glsl:{head:HEAD,color:`vec2 wu=vec2(vW.x,-vW.z);float p=dot(texture2D(tC,wu*tS).rgb,vec3(.333));vec3 b=diffuseColor.rgb;float sand=smoothstep(.12,.25,b.r-b.b);b*=mix(.75,1.2,p)*(.74+.46*fbm(wu*.09));vec2 j=abs(fract(wu/3.2)-.5);b*=1.-.32*(1.-sand)*smoothstep(.488,.496,max(j.x,j.y));b*=1.-.35*(1.-sand)*smoothstep(.66,.82,fbm(wu*.5+4.));b*=1.-.3*(1.-sand)*smoothstep(.55,.75,fbm(wu*.23+9.));diffuseColor.rgb=b;`,rough:'roughnessFactor=clamp(.95-.35*fbm(wu*.4),.55,.95);',normal:'normal=wallN(vec3(0,1,0),texture2D(tN,wu*tS*2.).rgb,1.);'}}),false);
B.grass.mesh(photoG('stucco',.3,'grass',{glsl:{head:HEAD+'uniform sampler2D g2;',color:`vec2 wu=vec2(vW.x,-vW.z);vec3 c=mix(texture2D(g2,wu*.55).rgb,texture2D(g2,wu.yx*.11+.3).rgb,.4);float bl=vn(wu*9.5)*.6+vn(wu*23.)*.4;c=mix(c,vec3(.15,.25,.065)*(dot(c,vec3(.6))*3.1),.6);c*=(.7+.6*bl)*(.8+.5*fbm(wu*.14));c=mix(c,vec3(.25,.21,.15),smoothstep(.56,.74,fbm(wu*.25+7.))*.5);diffuseColor.rgb=c;`,normal:'normal=wallN(vec3(0,1,0),texture2D(tN,wu*2.4).rgb,1.8);'}}),false);
for(const k in FACM)B[k].mesh(FACM[k]);
B.shop.mesh(matShop,false);B.solid.mesh(matSolid);B.metal.mesh(matMetal);
B.sign.mesh(std({key:'sign',map:signTex,roughness:.35,emissive:0xffffff,emissiveMap:signTex,emissiveIntensity:.035,glsl:{color:'diffuseColor.rgb*=.78+.24*fbm(vW.xy*1.3+vW.z);',rough:'roughnessFactor=.3+.3*fbm(vW.xy*2.+vW.z*2.);'}}),false);
B.mark.mesh(std({key:'mark',uni:photo('asphalt',.22),vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,roughness:.5,glsl:{head:HEAD,normal:'normal=wallN(vec3(0,1,0),texture2D(tN,vec2(vW.x,-vW.z)*tS).rgb,.9);',color:'{vec2 w=vW.xz;diffuseColor.rgb*=.66*(.7+.5*texture2D(tC,vec2(vW.x,-vW.z)*tS).g/.2);diffuseColor.rgb=min(diffuseColor.rgb,vec3(.8));diffuseColor.a=.92-.62*smoothstep(.5,.75,fbm(w*2.2))-.22*smoothstep(.6,.9,vn(w*9.));}'}}),false);
decals();wires();things();greens();far()}

/* 도로 금, 맨홀, 보도 뚜껑 */
function decals(){let q=77;const h=()=>{q=(q*1664525+1013904223)>>>0;return q/4294967296};const C=new Batch,V=new Batch,H=new Batch,g=col('#6d6a66'),put=(b,x,y,z,a,l,w,uv,k)=>{const c=Math.cos(a),s=Math.sin(a),p=(u,v)=>[x+c*u-s*v,y,z+s*u+c*v];b.quad(p(-l/2,w/2),p(l/2,w/2),p(l/2,-w/2),p(-l/2,-w/2),[0,1,0],uv,k)};
 const rows=[[.76,1],[.53,.74],[.29,.5],[.0,.27]];
 for(let a=0;a<5;a++)for(let b=0;b<4;b++)for(const ax of[0,1])for(let k=0;k<5;k++){const al=(b-1.5)*S+(h()-.5)*56,o=nodeX(a)+(h()-.5)*11,[v0,v1]=rows[Math.floor(h()*4)],L=2.6+h()*3.4,f=h()<.5?0:1;put(C,ax?al:o,.0215,ax?o:al,h()*6.28,L,L*(v1-v0)*1.05,[f,v0,1-f,v0,1-f,v1,f,v1],g);}
 for(let a=0;a<5;a++)for(let b=0;b<4;b++){const al=(b-1.5)*S,o=nodeX(a);put(H,o+1.4,.0225,al+(h()-.5)*30,h()*6,.86,.86,[0,0,1,0,1,1,0,1],W);put(H,al+(h()-.5)*30,.0225,o-1.5,h()*6,.86,.86,[0,0,1,0,1,1,0,1],W)}
 for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(const[nx,nz]of FN)for(const o of[-12,3,17])if(h()<.7)put(V,(i-1.5)*S+nx*27.4+nz*o,.1535,(j-1.5)*S+nz*27.4+nx*o,nx?PI/2:0,1.3,.65,[0,0,1,0,1,1,0,1],col('#b5b1ab'));
 const M=(map,key,o={})=>std({key,map,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,roughness:.94,...o});
 C.mesh(M(tex('crack.webp',true,false),'crack',{opacity:.6}),false);V.mesh(M(tex('cover.webp',true,false),'cover'),false);
 H.mesh(M(paintTex(256,256,(c,w)=>{c.clearRect(0,0,w,w);const D=(r,k)=>{c.fillStyle=k;c.beginPath();c.arc(128,128,r,0,7);c.fill()};D(127,'#3a3836');D(112,'#1d1c1b');D(106,'#4a4745');c.save();c.beginPath();c.arc(128,128,98,0,7);c.clip();for(let y=0;y<16;y++)for(let x=0;x<16;x++){c.fillStyle=(x+y)%2?'#5b5754':'#33302e';c.fillRect(x*16+1,y*16+1,13,13)}c.restore();D(22,'#4a4745');c.fillStyle='#23211f';c.font='700 20px sans-serif';c.textAlign='center';c.fillText('오수',128,135)},{rep:false}),'hole',{roughness:.5,metalness:.4}),false)}

/* ---------- 같은 모양 여러 개 ---------- */
const bx=new THREE.BoxGeometry(1,1,1),cyl=(a,b,n=8)=>new THREE.CylinderGeometry(a,b,1,n),sph=new THREE.SphereGeometry(1,9,6);
function inst(geo,list,f,mat=matProp,moving=false,cast=true){const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((a,i)=>m.setMatrixAt(i,f(a)));m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=false;m.layers.enable(moving?MOVING:STATIC);scene.add(m);queueMicrotask(()=>{if(m.instanceColor)m.userData.col=m.instanceColor.array.slice();cullable(m)});return m}
function breakables(geo,list,kind,mat=matProp){const m=inst(geo,list,a=>M4(a[0],.15,a[1],0,a[2]||0,0),mat,true);list.forEach((a,i)=>props.push({m,i,x:a[0],z:a[1],ry:a[2]||0,kind,down:0,t:0,dx:0,dz:0}))}
/* 사진에서 만든 물건들 */
let PM;const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
export async function loadProps(){const d=await fetch('a/props.json').then(r=>r.json());PM={};for(const k in d){const g=new THREE.BufferGeometry(),e=d[k];g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(b64(e.p)),3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b64(e.n)),4,true));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(b64(e.u)),2));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b64(e.i)),1));
 const t=['c','n','m'].map((q,i)=>{const t=tex(`p_${k}_${q}.webp`,!i);t.flipY=false;return t});PM[k]={g,m:std({key:'photo',map:t[0],normalMap:t[1],roughnessMap:t[2],metalnessMap:t[2],roughness:1,metalness:k=='tb'?0:.8})}}}
export const sigMat={};
function things(){
 breakables(merge([[cyl(.06,.1),M4(0,2.9,0,0,0,0,1,5.8,1),'#4d565d'],[cyl(.035,.045),M4(0,5.85,.75,PI/2-.1,0,0,1,1.6,1),'#4d565d'],[bx,M4(0,5.9,1.65,-.08,0,0,.26,.09,.7),'#41494f'],[bx,M4(0,5.85,1.65,-.08,0,0,.2,.03,.58),'#fff6dd'],[cyl(.13,.16),M4(0,.3,0,0,0,0,1,.6,1),'#3a4248']]),lamps,'lamp');
 breakables(merge([[cyl(.13,.14),M4(0,.35,0,0,0,0,1,.7,1),'#c3281f'],[sph,M4(0,.7,0,0,0,0,.15,.14,.15),'#c3281f'],[cyl(.07,.07),M4(0,.48,0,0,0,PI/2,1,.44,1),'#d6ae35'],[cyl(.17,.17),M4(0,.04,0,0,0,0,1,.08,1),'#8e1d16']]),hydrants,'hydrant');
 breakables(merge([[cyl(.27,.24,16),M4(0,.45,0,0,0,0,1,.86,1),'#3c6f54'],[cyl(.29,.29,16),M4(0,.9,0,0,0,0,1,.07,1),'#27483a'],[cyl(.2,.2,16),M4(0,.935,0,0,0,0,1,.02,1),'#111']]),bins,'bin');
 breakables(merge([[cyl(.055,.06),M4(0,.42,0,0,0,0,1,.84,1),'#e9e6dd'],[cyl(.062,.062),M4(0,.68,0,0,0,0,1,.12,1),'#e0a21b']]),boll,'boll');
 breakables(merge([[bx,M4(0,.5,.12,-.22,0,0,.56,1,.03),'#f4efe2'],[bx,M4(0,.5,-.12,.22,0,0,.56,1,.03),'#f4efe2'],[bx,M4(0,.72,.09,-.22,0,0,.46,.3,.02),'#c8102e'],[bx,M4(0,.38,.165,-.22,0,0,.4,.05,.02),'#333'],[bx,M4(0,.28,.187,-.22,0,0,.4,.05,.02),'#333']]),cones,'sign');
 const sc=(c)=>merge([[cyl(.22,.22,14),M4(0,.22,.62,0,0,PI/2,1,.1,1),'#17181a'],[cyl(.22,.22,14),M4(0,.22,-.55,0,0,PI/2,1,.12,1),'#17181a'],[cyl(.1,.1,12),M4(0,.22,.62,0,0,PI/2,1,.12,1),'#b9bec1'],[bx,M4(0,.36,.05,0,0,0,.3,.08,.6),c],[bx,M4(0,.62,.5,-.32,0,0,.36,.62,.07),c],[sph,M4(0,.56,-.45,0,0,0,.18,.22,.42),c],[bx,M4(0,.8,-.28,.05,0,0,.27,.1,.66),'#1b1b1d'],[cyl(.02,.02),M4(0,1.02,.4,0,0,PI/2,1,.62,1),'#222'],[sph,M4(0,.97,.46,0,0,0,.14,.12,.1),c],[sph,M4(0,.97,.55,0,0,0,.07,.07,.03),'#fffbe6'],[bx,M4(0,1.06,-.62,0,0,0,.42,.4,.4),'#d6352b'],[bx,M4(0,1.1,-.83,0,0,0,.3,.16,.01),'#fff']]);
 breakables(sc('#2f6fb0'),scoot.filter((_,i)=>i%2),'scoot');breakables(sc('#e8e6df'),scoot.filter((_,i)=>!(i%2)),'scoot');
 inst(PM.ac.g,ac,a=>M4(a[0],a[1]+.33,a[2],0,a[3],0,.94,.94,.94),PM.ac.m);inst(PM.rs.g,shut,a=>M4(a[0],a[1],a[2],0,a[3],0,1.7,1.05,1),PM.rs.m);{const L=[];lamps.forEach((a,i)=>{if(i%3!=1)return;const s=Math.sin(a[2]),c=Math.cos(a[2]);L.push([a[0]+c*1.4-s*.2,a[1]-s*1.4-c*.2,a[2]])});breakables(PM.ub.g,L,'ubox',PM.ub.m)}
 inst(merge([[cyl(.85,.95,20),M4(0,.9,0,0,0,0,1,1.5,1),'#f0bd1c'],[cyl(.5,.86,20),M4(0,1.78,0,0,0,0,1,.28,1),'#f0bd1c'],[bx,M4(0,.08,0,0,0,0,1.7,.16,1.7),'#777']]),tanks.filter(t=>t[3]),a=>M4(a[0],a[1],a[2]));
 inst(merge([[cyl(.85,.95,20),M4(0,.9,0,0,0,0,1,1.5,1),'#2a6fb5'],[cyl(.5,.86,20),M4(0,1.78,0,0,0,0,1,.28,1),'#2a6fb5'],[bx,M4(0,.08,0,0,0,0,1.7,.16,1.7),'#777']]),tanks.filter(t=>!t[3]),a=>M4(a[0],a[1],a[2]));
 {const L=[];for(const[x,z]of bags)for(const[a,b,r]of[[0,0,0],[.5,.14,2],[.2,-.42,4]])L.push([x+a,z+b,x*3+r]);breakables(PM.tb.g,L,'bag',PM.tb.m)}
 const SP=[];for(let i=0;i<5;i++)for(let j=0;j<5;j++)for(const[sx,sz]of[[1,1],[-1,-1],[1,-1],[-1,1]])SP.push([nodeX(i)+sx*7.7,nodeX(j)+sz*7.7]);
 inst(merge([[cyl(.07,.1),M4(0,2.7,0,0,0,0,1,5.4,1),'#59626a'],[bx,M4(0,5.1,0,0,0,0,.34,1.15,.34),'#1c2023'],[bx,M4(0,5.72,0,0,0,0,.46,.05,.46),'#1c2023'],[bx,M4(0,1.2,.14,0,0,0,.18,.3,.1),'#d9a21b']]),SP,a=>M4(a[0],.1,a[1]));
 const g=new THREE.CircleGeometry(.12,16);for(const ax of'xz')for(const[c,k]of[['r',0],['y',1],['g',2]]){const m=sigMat[ax+c]=new THREE.MeshBasicMaterial(),L=[];for(const a of SP)for(const s of[1,-1])L.push(ax=='x'?M4(a[0]+s*.18,5.46-k*.35,a[1],0,s*PI/2,0):M4(a[0],5.46-k*.35,a[1]+s*.18,0,s>0?0:PI,0));const q=new THREE.InstancedMesh(g,m,L.length);L.forEach((e,i)=>q.setMatrixAt(i,e));q.frustumCulled=false;scene.add(q)}}
function wires(){const v=[],b=new Batch;for(const c of poles){c.forEach(([x,z],i)=>{b.walls(x,.15,z,.3,9.6,.3,col('#aba69c'));b.box(x,8.8,z,1.7,.13,.13,col('#6d7073'));b.box(x,8.2,z,1.3,.11,.11,col('#6d7073'));if(i%2)b.box(x+.36,6.6,z,.5,.95,.5,col('#8b9094'));b.box(x,2.2,z,.34,1,.34,col('#e0b02a'));solid(x,z,.4,.4,1.5);
   const[q,r]=c[(i+1)%c.length];for(const[o,y]of[[-.75,8.95],[0,8.95],[.75,8.95],[-.5,8.3],[.5,8.3],[.1,7.5]])for(let k=0;k<10;k++)for(const t of[k/10,(k+1)/10])v.push(lerp(x,q,t)+o,y-Math.sin(t*PI)*(.5+y*.06),lerp(z,r,t)+o*.3);
   if(sr()<.7){const tx=x+(sr()-.5)*14,tz=z+(sr()-.5)*14;for(let k=0;k<6;k++)for(const t of[k/6,(k+1)/6])v.push(lerp(x,tx,t),7.6-Math.sin(t*PI)*.6+t*1.2,lerp(z,tz,t))}})}
 b.mesh(matSolid);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x22262b,transparent:true,opacity:.62}));l.frustumCulled=false;scene.add(l)}

/* ---------- 나무와 풀 ---------- */
function greens(){const leafM=k=>std({key:'leaf',map:tex(`leaf${k}.webp`,true,false),alphaTest:.36,side:THREE.DoubleSide,vertexColors:true,roughness:.85,alphaToCoverage:true,glsl:{phys:'material.specularF90=.12;material.specularColor*=.35;',color:'{vec2 a=dFdx(vMapUv)*512.,b=dFdy(vMapUv)*512.;diffuseColor.a*=1.+.12*max(0.,.5*log2(max(dot(a,a),dot(b,b))));float k=smoothstep(.15,-.45,dot(normalize(vNormal),normalize(vViewPosition)));k=max(k,.85*smoothstep(-.1,.8,dot(normalize(vW-cameraPosition),sunD_)));diffuseColor.rgb*=mix(vec3(1.),vec3(.4,.52,.16),k);}',vert:`{float a=.035*smoothstep(1.5,6.,position.y);transformed.xz+=a*vec2(sin(tm*1.7+position.x*1.3+position.y),cos(tm*1.4+position.z*1.7));}`,vhead:'uniform float tm;',normal:'normal=normalize(vNormal);',emis:`{vec3 V=normalize(vW-cameraPosition);float b=pow(max(dot(V,sunD_),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(.5,.75,.2)*b*.22;}`}});
 const bark='#5d4b3b';const crown=(n,fn,size)=>{const P=[],N=[],U=[],C=[],v=new THREE.Vector3,q=new THREE.Quaternion;for(let i=0;i<n;i++){const[c,o,s]=fn(i/n);q.setFromEuler(new THREE.Euler((sr()-.5)*2.4,sr()*6.28,(sr()-.5)*1.2));const nn=c.clone().sub(o).normalize();nn.y+=.35;nn.normalize();const sh=clamp(.5+c.clone().sub(o).length()*.28+(c.y-o.y)*.12,.36,.92)*(.85+sr()*.2);for(const[a,b,uu,vv]of[[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,-1,0,0],[1,1,1,1],[-1,1,0,1]]){v.set(a*s*size,b*s*size,0).applyQuaternion(q).add(c);P.push(v.x,v.y,v.z);N.push(nn.x,nn.y,nn.z);U.push(uu,vv);C.push(sh,sh,sh)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g};
 const ball=(o,r)=>()=>{const a=sr()*6.28,y=sr()*2-1,k=Math.sqrt(1-y*y),R=.55+.45*Math.cbrt(sr()),i=Math.floor(sr()*o.length),c=o[i];return[new THREE.Vector3(c[0]+Math.cos(a)*k*c[3]*R,c[1]+y*c[3]*.82*R,c[2]+Math.sin(a)*k*c[3]*R),new THREE.Vector3(0,4,0),.8+sr()*.5]};
 const defs=[[crown(190,ball([[0,4.7,0,1.5],[1,4,.5,1.15],[-.9,4.1,-.5,1.2],[.2,3.7,-1,1.05],[-.2,5.6,.2,1]]),.5),merge([[cyl(.1,.17,8),M4(0,1.5,0,0,0,0,1,3,1),bark],[cyl(.04,.08,6),M4(.45,3.3,.2,.3,0,-.6,1,1.7,1),bark],[cyl(.04,.08,6),M4(-.4,3.4,-.25,-.3,0,.55,1,1.7,1),bark],[cyl(.04,.1,6),M4(0,3.9,0,0,0,.05,1,2,1),bark]])],
 [crown(170,t=>{const y=sr(),r=(1-y*.75)*1.15,a=sr()*6.28,k=.5+.5*sr();return[new THREE.Vector3(Math.cos(a)*r*k,2.4+y*4.6,Math.sin(a)*r*k),new THREE.Vector3(0,2.4+y*4,0),.7+sr()*.45]},.5),merge([[cyl(.05,.15,8),M4(0,3,0,0,0,0,1,6,1),'#6b5c4c']])],
 [crown(190,t=>{const y=sr(),la=Math.floor(y*5)/5,r=(1-la*.72)*1.75,a=sr()*6.28,k=.3+.7*sr();return[new THREE.Vector3(Math.cos(a)*r*k+.2,2.5+la*3.8+sr()*.35,Math.sin(a)*r*k),new THREE.Vector3(0,1.2+la*3.8,0),1+sr()*.5]},.62),merge([[cyl(.09,.18,8),M4(0,2.6,0,0,0,.04,1,5.2,1),'#7a4e38']])]];
 defs.forEach(([leaf,wood],k)=>{const L=trees.filter(t=>t[3]==k);if(!L.length)return;const f=a=>M4(a[0],.12,a[1],0,a[0]*7,0,a[2],a[2],a[2]),m=inst(leaf,L,f,leafM(k));L.forEach((a,i)=>m.setColorAt(i,new THREE.Color().setRGB(.76+sr()*.2,.8+sr()*.16,.66+sr()*.14)));inst(wood,L,f)});
 const bush=crown(26,()=>{const a=sr()*6.28,r=.42*Math.sqrt(sr());return[new THREE.Vector3(Math.cos(a)*r,.18+sr()*.45,Math.sin(a)*r),new THREE.Vector3(0,.1,0),.8+sr()*.4]},.24);inst(bush,plants,a=>M4(a[0],.15,a[1],0,a[0]*5+a[1],0,a[2],a[2],a[2]),leafM(0))}

/* ---------- 먼 경치 ---------- */
function far(){const sea=new THREE.Mesh(new THREE.RingGeometry(150,1250,96,1),std({key:'sea',color:0x16405a,roughness:.09,glsl:{normal:`{vec2 p=vW.xz;float e=.6,a=length(vW-cameraPosition);float t=tm*.5;
 #define H(q) (vn((q)*.16+t*.35)*1.1+vn((q)*.43-t*.5)*.45+vn((q)*1.1+t*.8)*.16)
 float h0=H(p),hx=H(p+vec2(e,0.)),hz=H(p+vec2(0.,e));float k=.55/(1.+a*.006);normal=normalize((viewMatrix*vec4(normalize(vec3(-(hx-h0)/e*k,1.,-(hz-h0)/e*k)),0.)).xyz);}`,color:`{float ed=max(abs(vW.x),abs(vW.z))-161.5;float f=smoothstep(3.5,0.,ed+vn(vW.xz*.5+tm*.4)*2.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75),f*.6);}`}}));sea.rotation.x=-PI/2;sea.position.y=-2.2;sea.updateMatrix();sea.matrixAutoUpdate=false;scene.add(sea);
 const ridge=(R,h0,h1,c,sd)=>{const n=220,P=[],I=[];for(let i=0;i<=n;i++){const a=i/n*2*PI,f=k=>Math.sin(a*k+sd*k*1.7);const h=h0+h1*Math.max(0,.42+.3*f(3)+.22*f(7)+.12*f(17)+.03*f(37)+.012*f(71));P.push(Math.cos(a)*R,-6,Math.sin(a)*R,Math.cos(a)*(R+h*.5),h,Math.sin(a)*(R+h*.5));if(i<n){const q=i*2;I.push(q,q+1,q+2,q+1,q+3,q+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{c:{value:col(c)},s:{value:sunDir}},vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 w;uniform vec3 c,s;${GLSL}void main(){vec3 d=w-cameraPosition;float an=atan(w.z,w.x);vec2 q=vec2(an*46.,w.y*.07);float e=.35,h0=fbm(q),hx=fbm(q+vec2(e,0.)),hy=fbm(q+vec2(0.,e));vec3 o=normalize(vec3(-cos(an),.75,-sin(an))),t=vec3(-sin(an),0.,cos(an));vec3 n=normalize(o-t*(hx-h0)*5.-vec3(0.,1.,0.)*(hy-h0)*4.);float tr=vn(vec2(an*700.,w.y*1.1));vec3 b=c*(.55+.5*tr)*(.35+1.9*max(dot(n,s),0.));gl_FragColor=vec4(mix(b,haze(d,s),fogK(d,w.y)*.9),1.);}`}));m.frustumCulled=false;scene.add(m)};
 ridge(900,20,140,'#3d5c63',2.1);ridge(620,4,72,'#33523f',.7);
 const L=[];for(let i=0;i<90;i++){const a=sr()*6.28,r=520+sr()*70;if(Math.sin(a*3+2.1)>.1)continue;const h=22+sr()*52;L.push([Math.cos(a)*r,h,Math.sin(a)*r,14+sr()*22,-a])}
 const c=new THREE.InstancedMesh(bx,std({key:'farb',color:0xa3a9ae,glsl:{color:'{float f=step(.45,fract(vW.y/3.1))*step(.3,fract(dot(vW.xz,vec2(.21,.17))));diffuseColor.rgb*=mix(1.,.55,f);}'}}),L.length);L.forEach((a,i)=>c.setMatrixAt(i,M4(a[0],a[1]/2-4,a[2],0,a[4],0,12,a[1],a[3])));c.frustumCulled=false;scene.add(c)}

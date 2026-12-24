// 병사 떼: 구워 둔 동작(a/army.bin)을 그래픽 칩이 읽어 수백 명을 한 번에 그린다
import {LM,CR,CRF,FLS,FLF,DSF,DSH} from './land.js';
import * as THREE from 'three';
export const A={};
// 묶음 자료는 압축해 두고 받아서 푼다. 풀 줄 모르는 기기는 그냥 묶음을 받는다
export const bin=async n=>{if(self.DecompressionStream)try{const r=await fetch(`a/${n}.gz?v=${VER}`),b=await r.arrayBuffer(),h=new Uint8Array(b,0,2);if(r.ok){if(h[0]!==31||h[1]!==139)return b;return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}}catch{}return(await fetch(`a/${n}.bin?v=${VER}`)).arrayBuffer()};
const half=h=>{const s=h>>15?-1:1,e=h>>10&31,f=h&1023;return e?s*2**(e-15)*(1+f/1024):s*2**-14*f/1024};
// 받은 동작은 서고 걷고 뛸 때 두 팔이 옆으로 40~50도나 벌어져 있다. 어깨에서 몸 쪽으로 내리고, 아래팔은 앞으로 모은다.
// 무기를 쥔 오른손은 자리만 옮기고 무기의 방향은 그대로 둔다
const TUCK={idle:1,run:1,jog:1,walk:1,hrun:1,sidle:1,srun:1,swalk:1,run2:1,run3:1,srun4:1,taunt:.8};
function tuck(j,px){const F=A.f32,w=A.nb*12,V=(o,b,x)=>{const p=o+b*12;return[0,4,8].map(k=>F[p+k]*x+F[p+k+1]*1.44-F[p+k+2]*.066+F[p+k+3])};
  // 점 c 를 가운데로, 축 ax(2=z, 1=y) 둘레로 돌린다
  const rot=(o,bs,c,ax,g)=>{const C=Math.cos(g),S=Math.sin(g),[i,k]=ax===2?[0,1]:[2,0];for(const b of bs){const p=o+b*12;for(let n=0;n<4;n++){const q=n===3?1:0,u=F[p+i*4+n]-q*c[i],v=F[p+k*4+n]-q*c[k];F[p+i*4+n]=u*C-v*S+q*c[i];F[p+k*4+n]=u*S+v*C+q*c[k]}}},
    mv=(o,bs,d)=>{for(const b of bs)for(let k=0;k<3;k++)F[o+b*12+k*4+3]+=d[k]};
  for(const n in TUCK){const c=j.clips[n];if(!c)continue;for(let r=c[0];r<c[0]+c[1];r++){const o=r*w;for(const s of[1,-1]){const[U,L,H]=s>0?[7,8,9]:[11,12,13],sh=V(o,U,s*.17),hw=s<0?[13,20]:[],h0=V(o,H,s*.72),arm=[U,L,...(s>0?[H]:[])];
    let e=V(o,L,s*.45);const out=Math.atan2(s*(e[0]-sh[0]),sh[1]-e[1]),lim=s>0?.26:.36;if(out>lim&&out<1.4)rot(o,arm,sh,2,-s*(out-lim)*.86*TUCK[n]);
    e=V(o,L,s*.45);const hd=V(o,L,s*.72),qx=s*(hd[0]-e[0]),qz=hd[2]-e[2],ql=Math.hypot(qx,qz);if(ql>.05&&qx>-.03){const a=Math.atan2(qx,Math.max(qz,.02)),g=Math.min(.9,(a+.22)*.75*Math.min(1,ql/.12))*TUCK[n];if(g>0)rot(o,s>0?[L,H]:[L],e,1,-s*g)}
    if(s<0){const h1=V(o,L,s*.72);mv(o,hw,[0,1,2].map(k=>h1[k]-h0[k]))}}
    for(const b of[7,8,9,11,12,13,20])for(let k=0;k<12;k++)px[o+b*12+k]=THREE.DataUtils.toHalfFloat(F[o+b*12+k])}}}
export async function loadArmy(){
  const[j,b]=await Promise.all([fetch('a/army.json?v='+VER).then(r=>r.json()),bin('army')]);A.j=j;A.b=b;A.clips=j.clips;A.nb=j.bones.length;A.rows=j.rows;
  const raw=new Uint16Array(b,...j.anim),w=A.nb*3,px=new Uint16Array(w*j.rows*4);px.set(raw);A.f32=Float32Array.from(raw,half);tuck(j,px);
  const t=A.tex=new THREE.DataTexture(px,w,j.rows,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true}
const flagGeo=()=>{const g=geo0('flag'),p=g.attributes.position,u=g.attributes.uv,ix=[...g.index.array].filter((_,i,a)=>{const k=a[i-i%3];return Math.floor(u.getX(k)*16)!==8||u.getY(k)>.2});
  // 천 두 조각을 잘게 나눈 천으로 바꾼다
  const n0=p.count,NX=6,NY=5,n=n0+(NX+1)*(NY+1),o=new THREE.BufferGeometry(),P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),AO=new Float32Array(n).fill(1),BI=new Uint8Array(n*2).fill(3),BW=new Float32Array(n*2);for(let i=0;i<n;i++)BW[i*2]=1;
  for(let i=0;i<n0;i++){for(let c=0;c<3;c++){P[i*3+c]=p.array[i*3+c];N[i*3+c]=g.attributes.normal.array[i*3+c]/127}U[i*2]=u.getX(i);U[i*2+1]=u.getY(i)}
  for(let y=0,k=n0;y<=NY;y++)for(let x=0;x<=NX;x++,k++){const a=x/NX,b=y/NY;P.set([0,1.62+.95*b,-.2-.03*b-.365*a],k*3);N.set([1,0,0],k*3);U.set([(8.03+.94*a)/16,(.1+3*b)/16],k*2);if(x<NX&&y<NY){const w=NX+1;ix.push(k,k+1,k+w,k+1,k+w+1,k+w)}}
  for(const[a,b,c]of[['position',P,3],['normal',N,3],['uv',U,2],['ao1',AO,1],['bi',BI,2],['bw',BW,2]])o.setAttribute(a,new THREE.BufferAttribute(b,c));o.setIndex(ix);return o};
export function geo(n){return n==='flag'?flagGeo():geo0(n)}
function geo0(n){const g=geo1(n);return A.fix?A.fix(n,g):g}
function geo1(n){const m=A.j.mesh[n],g=new THREE.BufferGeometry(),b=m.b||A.b;
  g.setAttribute('position',new THREE.BufferAttribute(m.P[2]?Float32Array.from(new Int16Array(b,m.P[0],m.P[1]),v=>v*m.P[2]/32767):new Float32Array(b,...m.P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b,...m.N),3,true));g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(b,...m.U),2,true));
  g.setAttribute('ao1',new THREE.BufferAttribute(new Uint8Array(b,...m.A),1,true));g.setAttribute('bi',new THREE.BufferAttribute(new Uint8Array(b,...m.J),2));g.setAttribute('bw',new THREE.BufferAttribute(new Uint8Array(b,...m.W),2,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,...m.I),1));if(m.M){const q=new Int16Array(b,...m.M),n=m.P[1]/3;for(let k=0;k<3;k++)g.setAttribute('mo'+k,new THREE.BufferAttribute(new Int16Array(q.subarray(k*n*3,k*n*3+n*3)),3,true))}return g}
const HEAD=`attribute vec2 bi,bw;attribute float ao1;attribute vec4 iA;attribute vec2 iB;uniform float uWH;vec3 gV;mat4 gR,gN;uniform sampler2D uAn;uniform vec2 uAs;varying float vFl,vAo;
#ifdef BEND
uniform mat4 uUp,uLow;uniform float uLR;uniform vec2 uO3;
#endif
// 병사마다 다른 몸가짐: 허리와 고개를 저마다 조금씩 틀고, 고개는 천천히 둘러본다(키와 몸집에서 씨앗을 얻어 몸·얼굴·깃발이 함께 돈다)
mat4 rotAt(vec3 p,float x,float y,float z){float a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);mat3 m=mat3(c,0.,-d,0.,1.,0.,d,0.,c)*mat3(1.,0.,0.,0.,a,b,0.,-b,a)*mat3(e,f,0.,-f,e,0.,0.,0.,1.);return mat4(vec4(m[0],0.),vec4(m[1],0.),vec4(m[2],0.),vec4(p-m*p,1.));}
void vary(){
#ifdef USE_INSTANCING
float l=length(instanceMatrix[1].xyz),w=length(instanceMatrix[0].xyz)/l,k=step(.0004,abs(l-1.))*step(l,1.078);gV=(fract(vec3(l*31.,w*23.+l*7.,l*57.+w*11.))-.5)*2.*k;
if(gV.x!=0.){gR=rotAt(vec3(0.,1.02,0.),gV.y*.15,gV.x*.26,gV.z*.085);gN=mat4(.885,0.,0.,0.,0.,.885,0.,0.,0.,0.,.885,0.,0.,1.505*.115,0.,1.)*rotAt(vec3(0.,1.56,-.01),gV.z*.13,gV.y*.26+sin(uWH*(.5+.3*gV.x)+gV.y*9.)*.28,gV.x*.10);}
#else
gV=vec3(0.);
#endif
}
mat4 bone(float b,float r){
#ifdef BEND
if(uLR>=0.&&b>13.5&&b<19.5)r=uLR;
#endif
float v=(r+.5)/uAs.y;vec4 a=texture2D(uAn,vec2((b*3.+.5)/uAs.x,v)),c=texture2D(uAn,vec2((b*3.+1.5)/uAs.x,v)),d=texture2D(uAn,vec2((b*3.+2.5)/uAs.x,v));mat4 m=mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);
#ifdef BEND
if((b>1.5&&b<13.5)||b>19.5)m=uUp*m;else if(b>13.5||b<.5)m=uLow*m;
#else
if(gV.x!=0.&&((b>.5&&b<13.5)||b>19.5)){if(b>4.5&&b<5.5)m=m*gN;m=gR*m;}
#endif
return m;}
mat4 pose(float r){mat4 m=bone(bi.x,r);if(bw.y>.01)m=m*bw.x+bone(bi.y,r)*bw.y;return m;}
mat4 body(){
#ifndef BEND
vary();
#endif
mat4 m=pose(iA.x);if(iA.z>.003)m=m*(1.-iA.z)+pose(iA.y)*iA.z;
#ifdef BEND
if(uO3.y>.003)m=m*(1.-uO3.y)+pose(uO3.x)*uO3.y;
#elif defined(O3)
if(iB.y>.003)m=m*(1.-iB.y)+pose(iB.x)*iB.y;
#endif
return m;}
`;
export const WT={value:0},SKT={value:new THREE.Vector4()};   // 바람 때, 주인공 옷자락이 뒤처지는 만큼(x·z), 들림(y), 비틀림(w)
export const RIM={value:new THREE.Vector3()};   // 밤에 달빛이 두르는 가장자리
export const BD={up:{value:new THREE.Matrix4()},low:{value:new THREE.Matrix4()},lr:{value:-1},o3:{value:new THREE.Vector2()}};
export function skinned(mat,depth,bend){if(bend)mat.defines={...mat.defines,BEND:1};const old=mat.onBeforeCompile;mat.onBeforeCompile=(s,r)=>{old?.(s,r);s.uniforms.uAn={value:A.tex};s.uniforms.uWH=WT;s.uniforms.uRm=RIM;s.uniforms.uAs={value:new THREE.Vector2(A.nb*3,A.rows)};if(bend){s.uniforms.uUp=BD.up;s.uniforms.uLow=BD.low;s.uniforms.uLR=BD.lr;s.uniforms.uO3=BD.o3}
    if(!depth)Object.assign(s.uniforms,{uDP:DSH.p,uDK:DSH.k,uLM:LM.map,uLC:LM.c,uLF:LM.f,uCR:CR.map,uCv:CR.v,uFV:FLS.v,uFC:FLS.c});s.vertexShader=HEAD+(depth?'':CRF+FLF+DSF+'varying vec3 vFs;varying float vCr;varying vec4 vLm;uniform sampler2D uLM;uniform vec3 uLC;\nvec3 lA(vec2 q){return textureLod(uLM,(q+vec2(100.,70.))/200.,0.).rgb;}\n')+s.vertexShader;
    if(depth)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=(body()*vec4(position,1.)).xyz;');
    else{s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','mat4 bm=body();vFl=iA.w;vAo=ao1;vec3 objectNormal=normalize(mat3(bm)*normal);').replace('#include <begin_vertex>','vec3 transformed=(bm*vec4(position,1.)).xyz;').replace('#include <project_vertex>',`#include <project_vertex>
{vec2 q=instanceMatrix[3].xz;vFs=vec3(0.);if(uFV.w>.01)vFs=vec3((viewMatrix*vec4(normalize(vec3(uFV.x-q.x,1.6,uFV.y-q.y)),0.)).xy,flAt(q));vCr=crAt(q)*(1.-smoothstep(.05,1.35,transformed.y));if(uDK>.01)vCr=max(vCr,dsAt(q)*.95);vec3 c=lA(q);vec2 e=abs(q-uLC.xz);float fx=lA(q+vec2(1.6,0.)).b-lA(q-vec2(1.6,0.)).b,fz=lA(q+vec2(0.,1.6)).b-lA(q-vec2(0.,1.6)).b;vec3 vd=(viewMatrix*vec4(vec3(fx,.12*c.b,fz)*2.2,0.)).xyz;vLm=vec4(c.r*max(smoothstep(15.,20.,max(e.x,e.y)),smoothstep(43.,47.,abs(q.x))),vd.xy,min(c.b*c.b*c.b*1.15,.62));}`);
      s.fragmentShader='varying vec3 vFs;uniform vec3 uFC;varying float vFl,vAo,vCr;varying vec4 vLm;uniform float uLF;uniform vec3 uRm;\n'+s.fragmentShader.replace('#include <aomap_fragment>','reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.85));reflectedLight.indirectDiffuse*=vAo*1.35;reflectedLight.indirectSpecular=min(reflectedLight.indirectSpecular,vec3(1.));reflectedLight.indirectSpecular*=vAo*mix(.22,1.,smoothstep(-.45,.45,inverseTransformDirection(normal,viewMatrix).y));reflectedLight.directDiffuse*=.4+.6*vAo;reflectedLight.indirectDiffuse+=diffuseColor.rgb*.075*vAo*max(0.,dot(normal,normalize(vViewPosition)));reflectedLight.indirectDiffuse*=1.-.70*vCr;reflectedLight.indirectSpecular*=1.-.7*vCr;reflectedLight.directDiffuse*=1.-.38*vCr;reflectedLight.directDiffuse*=1.-.8*vLm.x;reflectedLight.directSpecular*=1.-.8*vLm.x;reflectedLight.directDiffuse+=(diffuseColor.rgb+.012)*vec3(2.3,.95,.28)*min(uLF,1.05+.22*uLF)*(vLm.w*.20+min(.72,1.6*max(0.,dot(normalize(vec3(vLm.yz,.25)),normal)*length(vLm.yz))));if(vFs.z>.004)reflectedLight.directDiffuse+=(diffuseColor.rgb+.015)*uFC*vFs.z*(.22+1.15*max(0.,dot(normalize(vec3(vFs.xy,.30)),normal)));').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=vFl>=0.?vec3(1.,.80,.52)*vFl*(.05+rim*.4):vec3(1.,.10,.03)*(-vFl)*(.05+rim*1.5);totalEmissiveRadiance+=uRm*rim*(.25+.75*max(0.,normal.y+.2))*vAo;')}};
  mat.customProgramCacheKey=()=>(depth?'d':'s')+(bend?'b':'')+(mat.userData.key||'');return mat}
export class Troop{
  constructor(n,mat,max,shadow=true,bend=false){const g=typeof n==='string'?geo(n):n;this.iA=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);this.iA.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iA',this.iA);this.iB=new THREE.InstancedBufferAttribute(new Float32Array(max*2),2);this.iB.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iB',this.iB);
    const m=this.m=new THREE.InstancedMesh(g,mat,max);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(max*3).fill(1),3);m.instanceColor.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=shadow;m.receiveShadow=true;m.count=0;m.customDepthMaterial=skinned(new THREE.MeshDepthMaterial({side:2}),1,bend);if(typeof n==='string'&&/N$|^hd|^flag$/.test(n))for(const q of[mat,m.customDepthMaterial])q.defines={...q.defines,O3:1};   // 세 자세 섞기는 가까운 병사만
    this.max=max}
  begin(){this.m.count=0}
  put(mx,a,b,x,f,c,o=0,w=0){const i=this.m.count;if(i>=this.max)return;this.m.count++;mx.toArray(this.m.instanceMatrix.array,i*16);const q=this.iA.array;q[i*4]=a;q[i*4+1]=b;q[i*4+2]=x;q[i*4+3]=f;this.iB.array[i*2]=o;this.iB.array[i*2+1]=w;const k=this.m.instanceColor.array;k[i*3]=c[0];k[i*3+1]=c[1];k[i*3+2]=c[2]}
  end(){const n=this.m.count;this.m.visible=n>0;for(const[a,s]of[[this.m.instanceMatrix,16],[this.iA,4],[this.iB,2],[this.m.instanceColor,3]]){a.clearUpdateRanges();a.addUpdateRange(0,n*s);a.needsUpdate=true}}}
// 동작 재생기: 이름을 바꾸면 앞 동작에서 부드럽게 넘어간다
// 넘어가는 동안 앞 동작도 계속 흐르고(발이 얼지 않는다), 섞는 도중 또 바뀌면 더 많이 보이던 쪽에서 이어 간다
export const paceOf=n=>A.clips[n][1]===29?3.05:4.2;   // 달리기 동작이 디딘 발로 땅을 미는 빠르기(m/s)
export class Anim{
  constructor(n='idle'){this.c=A.clips[n];this.n=n;this.t=0;this.row=this.c[0];this.old=this.row;this.mx=this.mr=0;this.o3=this.w3=this.r3=this.k3=0;this.oc=null;this.ot=this.os=0;this.ms=0;this.sp=1;this.done=false}
  play(n,fade=.12,sp=1,from=0,force=false){if(n===this.n&&!force){this.sp=sp;return}const keep=this.mr>.5&&this.oc;if(this.mr>.01&&fade>0&&this.r3<.3){this.o3=keep?this.row:this.old;this.w3=this.k3=keep?1-this.mx:this.mx;this.r3=1}if(!keep){this.oc=this.c;this.ot=this.t;this.os=this.sp;this.old=this.row}this.mr=this.mx=fade>0?1:0;this.ms=1/Math.max(.075,fade*1.25);this.n=n;this.c=A.clips[n];this.t=from;this.sp=sp;this.done=false;this.set()}
  at(c,t){const[s,l,lp]=c;let f=t*30;return s+(lp?((f%(l-1))+(l-1))%(l-1):Math.max(0,Math.min(l-1,f)))}
  set(){if(!this.c[2]&&this.t*30>=this.c[1]-1)this.done=true;this.row=this.at(this.c,this.t)}
  get len(){return(this.c[1]-1)/30/this.sp}
  tick(dt){this.t+=dt*this.sp;if(this.r3>0){const m=this.r3=Math.max(0,this.r3-dt*this.ms);this.w3=this.k3*m*m*(3-2*m)}if(this.mr>0){const m=this.mr=Math.max(0,this.mr-dt*this.ms);this.mx=m*m*(3-2*m);if(this.oc){this.ot+=dt*this.os;this.old=this.at(this.oc,this.ot)}}this.set()}}
// 뼈의 지금 자리(무기 궤적과 망토용)
const uM=new THREE.Matrix4();
export function boneMat(out,b,an,bend){const w=A.nb*12,g=(r,i)=>{const r0=Math.floor(r),f=r-r0,p=(r0*w)+b*12+i,q=Math.min(A.rows-1,r0+1)*w+b*12+i;return A.f32[p]*(1-f)+A.f32[q]*f},e=out.elements,x=an.mx;
  for(let i=0;i<12;i++){let v=g(an.row,i);if(x>.003)v=v*(1-x)+g(an.old,i)*x;if(bend&&an.w3>.003)v=v*(1-an.w3)+g(an.o3,i)*an.w3;e[(i%4)*4+(i>>2)]=v}e[3]=e[7]=e[11]=0;e[15]=1;if(bend){if(b>1&&b<14||b===20)out.premultiply(BD.up.value);else if(b>13||b===0)out.premultiply(BD.low.value)}return out}

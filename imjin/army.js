// 병사 떼: 구워 둔 동작(a/army.bin)을 그래픽 칩이 읽어 수백 명을 한 번에 그린다
import {LM} from './land.js';
import * as THREE from 'three';
export const A={};
// 묶음 자료는 압축해 두고 받아서 푼다. 풀 줄 모르는 기기는 그냥 묶음을 받는다
export const bin=async n=>{if(self.DecompressionStream)try{const r=await fetch(`a/${n}.gz?v=${VER}`),b=await r.arrayBuffer(),h=new Uint8Array(b,0,2);if(r.ok){if(h[0]!==31||h[1]!==139)return b;return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}}catch{}return(await fetch(`a/${n}.bin?v=${VER}`)).arrayBuffer()};
const half=h=>{const s=h>>15?-1:1,e=h>>10&31,f=h&1023;return e?s*2**(e-15)*(1+f/1024):s*2**-14*f/1024};
export async function loadArmy(){
  const[j,b]=await Promise.all([fetch('a/army.json?v='+VER).then(r=>r.json()),bin('army')]);A.j=j;A.b=b;A.clips=j.clips;A.nb=j.bones.length;A.rows=j.rows;
  const raw=new Uint16Array(b,...j.anim),w=A.nb*3,px=new Uint16Array(w*j.rows*4);px.set(raw);A.f32=Float32Array.from(raw,half);
  const t=A.tex=new THREE.DataTexture(px,w,j.rows,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true}
export function geo(n){const m=A.j.mesh[n],g=new THREE.BufferGeometry(),b=m.b||A.b;
  g.setAttribute('position',new THREE.BufferAttribute(m.P[2]?Float32Array.from(new Int16Array(b,m.P[0],m.P[1]),v=>v*m.P[2]/32767):new Float32Array(b,...m.P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b,...m.N),3,true));g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(b,...m.U),2,true));
  g.setAttribute('ao1',new THREE.BufferAttribute(new Uint8Array(b,...m.A),1,true));g.setAttribute('bi',new THREE.BufferAttribute(new Uint8Array(b,...m.J),2));g.setAttribute('bw',new THREE.BufferAttribute(new Uint8Array(b,...m.W),2,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,...m.I),1));if(m.M){const q=new Int16Array(b,...m.M),n=m.P[1]/3;for(let k=0;k<3;k++)g.setAttribute('mo'+k,new THREE.BufferAttribute(new Int16Array(q.subarray(k*n*3,k*n*3+n*3)),3,true))}return g}
const HEAD=`attribute vec2 bi,bw;attribute float ao1;attribute vec4 iA;uniform sampler2D uAn;uniform vec2 uAs;varying float vFl,vAo;
#ifdef BEND
uniform mat4 uUp,uLow;uniform float uLR;
#endif
mat4 bone(float b,float r){
#ifdef BEND
if(uLR>=0.&&b>13.5&&b<19.5)r=uLR;
#endif
float v=(r+.5)/uAs.y;vec4 a=texture2D(uAn,vec2((b*3.+.5)/uAs.x,v)),c=texture2D(uAn,vec2((b*3.+1.5)/uAs.x,v)),d=texture2D(uAn,vec2((b*3.+2.5)/uAs.x,v));mat4 m=mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);
#ifdef BEND
if((b>1.5&&b<13.5)||b>19.5)m=uUp*m;else if(b>13.5||b<.5)m=uLow*m;
#endif
return m;}
mat4 pose(float r){mat4 m=bone(bi.x,r);if(bw.y>.01)m=m*bw.x+bone(bi.y,r)*bw.y;return m;}
mat4 body(){mat4 m=pose(iA.x);if(iA.z>.003)m=m*(1.-iA.z)+pose(iA.y)*iA.z;return m;}
`;
export const BD={up:{value:new THREE.Matrix4()},low:{value:new THREE.Matrix4()},lr:{value:-1}};
export function skinned(mat,depth,bend){if(bend)mat.defines={...mat.defines,BEND:1};const old=mat.onBeforeCompile;mat.onBeforeCompile=(s,r)=>{old?.(s,r);s.uniforms.uAn={value:A.tex};s.uniforms.uAs={value:new THREE.Vector2(A.nb*3,A.rows)};if(bend){s.uniforms.uUp=BD.up;s.uniforms.uLow=BD.low;s.uniforms.uLR=BD.lr}
    if(!depth)Object.assign(s.uniforms,{uLM:LM.map,uLC:LM.c,uLF:LM.f});s.vertexShader=HEAD+(depth?'':'varying vec4 vLm;uniform sampler2D uLM;uniform vec3 uLC;\nvec3 lA(vec2 q){return textureLod(uLM,(q+vec2(100.,70.))/200.,0.).rgb;}\n')+s.vertexShader;
    if(depth)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=(body()*vec4(position,1.)).xyz;');
    else{s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','mat4 bm=body();vFl=iA.w;vAo=ao1;vec3 objectNormal=normalize(mat3(bm)*normal);').replace('#include <begin_vertex>','vec3 transformed=(bm*vec4(position,1.)).xyz;').replace('#include <project_vertex>',`#include <project_vertex>
{vec2 q=instanceMatrix[3].xz;vec3 c=lA(q);vec2 e=abs(q-uLC.xz);float fx=lA(q+vec2(1.6,0.)).b-lA(q-vec2(1.6,0.)).b,fz=lA(q+vec2(0.,1.6)).b-lA(q-vec2(0.,1.6)).b;vec3 vd=(viewMatrix*vec4(vec3(fx,.12*c.b,fz)*2.2,0.)).xyz;vLm=vec4(c.r*max(smoothstep(15.,20.,max(e.x,e.y)),smoothstep(43.,47.,abs(q.x))),vd.xy,c.b*c.b);}`);
      s.fragmentShader='varying float vFl,vAo;varying vec4 vLm;uniform float uLF;\n'+s.fragmentShader.replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vAo*1.35;reflectedLight.directDiffuse*=.4+.6*vAo;reflectedLight.indirectDiffuse+=diffuseColor.rgb*.16*vAo*max(0.,dot(normal,normalize(vViewPosition)));reflectedLight.directDiffuse*=1.-.8*vLm.x;reflectedLight.directSpecular*=1.-.8*vLm.x;reflectedLight.directDiffuse+=(diffuseColor.rgb+.012)*vec3(2.3,.95,.28)*uLF*(vLm.w*.35+1.5*max(0.,dot(normalize(vec3(vLm.yz,.25)),normal)*length(vLm.yz)));').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=vFl>=0.?vec3(1.,.80,.52)*vFl*(.05+rim*.4):vec3(1.,.10,.03)*(-vFl)*(.05+rim*1.5);')}};
  mat.customProgramCacheKey=()=>(depth?'d':'s')+(bend?'b':'')+(mat.userData.key||'');return mat}
export class Troop{
  constructor(n,mat,max,shadow=true,bend=false){const g=typeof n==='string'?geo(n):n;this.iA=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);this.iA.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iA',this.iA);
    const m=this.m=new THREE.InstancedMesh(g,mat,max);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(max*3).fill(1),3);m.instanceColor.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=shadow;m.receiveShadow=true;m.count=0;m.customDepthMaterial=skinned(new THREE.MeshDepthMaterial({side:2}),1,bend);this.max=max}
  begin(){this.m.count=0}
  put(mx,a,b,x,f,c){const i=this.m.count;if(i>=this.max)return;this.m.count++;mx.toArray(this.m.instanceMatrix.array,i*16);const q=this.iA.array;q[i*4]=a;q[i*4+1]=b;q[i*4+2]=x;q[i*4+3]=f;const k=this.m.instanceColor.array;k[i*3]=c[0];k[i*3+1]=c[1];k[i*3+2]=c[2]}
  end(){const n=this.m.count;this.m.visible=n>0;for(const[a,s]of[[this.m.instanceMatrix,16],[this.iA,4],[this.m.instanceColor,3]]){a.clearUpdateRanges();a.addUpdateRange(0,n*s);a.needsUpdate=true}}}
// 동작 재생기: 이름을 바꾸면 앞 동작에서 부드럽게 넘어간다
export class Anim{
  constructor(n='idle'){this.c=A.clips[n];this.n=n;this.t=0;this.row=this.c[0];this.old=this.row;this.mx=0;this.ms=0;this.sp=1;this.done=false}
  play(n,fade=.12,sp=1,from=0,force=false){if(n===this.n&&!force){this.sp=sp;return}this.old=this.row;this.mx=fade>0?1:0;this.ms=1/Math.max(.001,fade);this.n=n;this.c=A.clips[n];this.t=from;this.sp=sp;this.done=false;this.set()}
  set(){const[s,l,lp]=this.c;let f=this.t*30;if(lp)f=((f%(l-1))+(l-1))%(l-1);else if(f>=l-1){f=l-1;this.done=true}this.row=s+f}
  get len(){return(this.c[1]-1)/30/this.sp}
  tick(dt){this.t+=dt*this.sp;this.mx=Math.max(0,this.mx-dt*this.ms);this.set()}}
// 뼈의 지금 자리(무기 궤적과 망토용)
const uM=new THREE.Matrix4();
export function boneMat(out,b,an,bend){const w=A.nb*12,g=(r,i)=>{const r0=Math.floor(r),f=r-r0,p=(r0*w)+b*12+i,q=Math.min(A.rows-1,r0+1)*w+b*12+i;return A.f32[p]*(1-f)+A.f32[q]*f},e=out.elements,x=an.mx;
  for(let i=0;i<12;i++){let v=g(an.row,i);if(x>.003)v=v*(1-x)+g(an.old,i)*x;e[(i%4)*4+(i>>2)]=v}e[3]=e[7]=e[11]=0;e[15]=1;if(bend){if(b>1&&b<14||b===20)out.premultiply(BD.up.value);else if(b>13||b===0)out.premultiply(BD.low.value)}return out}

// 발이 땅에 붙어 보이게 하는 그늘 (0.12.0)
//  1) 무리 그늘: 장수 둘레 48m 를 64x64 칸으로 보고 병사마다 부드러운 점을 더한다. 땅·풀·병사 아랫몸이 이 그림을 읽어 어두워진다
//  2) 발 그늘: 두 발 밑에 타원을 하나씩. 발이 들리면 넓고 옅어진다
//  3) 몸 그늘과 해 그늘: 진짜 그림자 상자 밖의 병사는 해 반대쪽으로 길게 눕힌 그늘을 깐다
//  4) 먼 대군의 해 그늘 판
import * as THREE from 'three';
import {CR} from './land.js';
import {BD,boneMat} from './army.js';
import {H as H0,SUN,GYF} from './field.js';
// 셈으로 낸 높이와 그려진 땅은 몇 cm 어긋난다. 발과 발밑 그늘은 눈에 보이는 땅에 맞춘다
const H=(x,z)=>{const h=H0(x,z),g=GYF.f?GYF.f(x,z):h;return Math.abs(g-h)<.3?g:h};

// ── 무리 그늘 그림
const N=64,CELL=.75,SZ=N*CELL,RAD=2.1/CELL,AMP=.34;       // 칸 수, 한 칸(m), 한 변(m), 점 반지름(칸), 한 사람의 세기
const acc=new Float32Array(N*N),px=new Uint8Array(N*N),LUT=Uint8Array.from({length:1024},(_,i)=>Math.round(255*(1-Math.exp(-i/256))));
let ox=0,oz=0,lit=false;
function crowdTex(){const t=new THREE.DataTexture(px,N,N,THREE.RedFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t}
// 병사 한 명의 점. k 는 몸집(사람 1, 말 1.6, 누운 몸 .5)
function dot(x,z,k){const fx=(x-ox)/CELL+N/2-.5,fz=(z-oz)/CELL+N/2-.5;if(!(fx>-3&&fz>-3&&fx<N+2&&fz<N+2))return;
  const a=Math.max(1,Math.ceil(fx-RAD)),b=Math.min(N-2,Math.floor(fx+RAD)),c=Math.max(1,Math.ceil(fz-RAD)),d=Math.min(N-2,Math.floor(fz+RAD)),q=1/(RAD*RAD),A=AMP*k*256;
  for(let j=c;j<=d;j++){const v=(j-fz)*(j-fz);for(let i=a;i<=b;i++){const w=1-((i-fx)*(i-fx)+v)*q;if(w>0)acc[j*N+i]+=A*w*w}}}

// ── 눕힌 그늘 조각들: 한 번에 그린다
const MAX=640,iP=new Float32Array(MAX*4),iQ=new Float32Array(MAX*4),iG=new Float32Array(MAX*3);let n=0,mesh=null,at=null;
// x,y,z 자리 / 진하기 / 길이 방향 dx,dz / 길이·너비(m) / 땅 기울기 gx,gz / 가장자리 무르기(클수록 가운데만 진하다)
function put(x,y,z,a,dx,dz,len,wid,gx,gz,soft){if(n>=MAX||a<.02)return;const i=n*4,k=n*3;n++;iP[i]=x;iP[i+1]=y+.045;iP[i+2]=z;iP[i+3]=a;iQ[i]=dx;iQ[i+1]=dz;iQ[i+2]=len;iQ[i+3]=wid;iG[k]=gx;iG[k+1]=gz;iG[k+2]=soft}
function patches(scene,night){const g=new THREE.InstancedBufferGeometry(),p=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);g.index=p.index;g.setAttribute('position',p.attributes.position);
  at=[['iP',iP,4],['iQ',iQ,4],['iG',iG,3]].map(([k,a,s])=>{const b=new THREE.InstancedBufferAttribute(a,s);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,b);return[b,s]});g.instanceCount=0;
  mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{uC:{value:new THREE.Color(night?'#0a0d16':'#140c06')}},
    vertexShader:`attribute vec4 iP,iQ;attribute vec3 iG;varying vec2 vP,vK;
void main(){vec2 d=iQ.xy,o=d*(position.z*iQ.z)+vec2(d.y,-d.x)*(position.x*iQ.w);vP=position.xz*2.;vK=vec2(iP.w,iG.z);gl_Position=projectionMatrix*viewMatrix*vec4(iP.x+o.x,iP.y+dot(o,iG.xy),iP.z+o.y,1.);}`,
    fragmentShader:`uniform vec3 uC;varying vec2 vP,vK;
void main(){float r=dot(vP,vP);if(r>=1.)discard;gl_FragColor=vec4(uC,vK.x*pow(1.-r,vK.y));}`}));
  mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh)}

// 땅 기울기는 .6m 움직일 때마다 한 번만 잰다
function slope(u){const dx=u.x-(u._sx??1e9),dz=u.z-(u._sz??1e9);if(dx*dx+dz*dz>.36){u._sx=u.x;u._sz=u.z;const h=u._sy=H(u.x,u.z);u._gx=(H(u.x+.5,u.z)-h)*2;u._gz=(H(u.x,u.z+.5)-h)*2}return u._sy+(u.x-u._sx)*u._gx+(u.z-u._sz)*u._gz}
const FEET={480:10,720:18,1080:26,'2k':26,'4k':30};let far=18,cx=0,cz=0,SL=1.6,sx=0,sz=1,sunA=.5;
const SOLE=[[16,.092],[19,-.092]],B=new THREE.Matrix4(),P=new THREE.Vector3(),F=new THREE.Vector3(),LG={row:0,old:0,mx:0,o3:0,w3:0};
export const ease=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};

export const GR={
  // 처음 한 번. lv 는 화질 글자, night 는 밤 전장
  init(scene,lv,night){far=FEET[lv]||18;CR.map.value=crowdTex();patches(scene,night);
    const h=Math.hypot(SUN.x,SUN.z)||1;sx=-SUN.x/h;sz=-SUN.z/h;SL=Math.min(2.4,1.35*h/Math.max(.25,SUN.y));sunA=night?.34:.55},
  quality(lv){far=FEET[lv]||18},
  // 한 장 그릴 때마다: 그림자 상자 가운데(LM.c)를 넘긴다
  begin(x,z){n=0;cx=x;cz=z;ox=Math.round(x/CELL)*CELL;oz=Math.round(z/CELL)*CELL;acc.fill(0);CR.v.value.set(ox,oz,1/SZ,1)},
  crowd(u,k=1){dot(u.x,u.z,k)},
  // 몸 밑 둥근 그늘. r 지름(m), k 앞뒤 늘임. near 0 이면 발 그늘이 없는 먼 병사, 1 이면 발 그늘까지 있는 가까운 병사
  body(u,r,k=1,near=0){if((u.h||0)>=1.2)return;const y=slope(u),lift=1-Math.min(1,(u.h||0)/1.2),e=Math.max(Math.abs(u.x-cx),Math.abs(u.z-cz)),s=ease(15,20,e);
    put(u.x,y,u.z,(.86-.22*near)*lift,Math.sin(u.ry),Math.cos(u.ry),r*(k||1),r,u._gx,u._gz,2.8);
    // 진짜 그림자 상자 밖: 해 반대쪽으로 길게 누운 그늘
    if(s>.02){const g=(u.s||1),l=SL*g;put(u.x+sx*l*.46,y+(sx*u._gx+sz*u._gz)*l*.46,u.z+sz*l*.46,sunA*s*lift,sx,sz,l+.7,.82*g*(k>1?1.6:1),u._gx,u._gz,1.1)}},
  // 두 발 밑 그늘. M 은 병사의 놓임(place 뒤), an 은 동작, d 는 카메라까지 거리. 돌려주는 값은 가까운 몫(0~1)
  fit(u){const y=slope(u);return Math.abs(y-u.y)<.3&&!(u.h>0)?y:u.y},
  feet(u,M,an,d,bend){const near=1-ease(far-4,far,d);if(near<=0||(u.h||0)>.9)return 0;slope(u);const q=u.s||u.scale||1;
    if(bend&&BD.lr.value>=0){LG.row=BD.lr.value;an=LG}
    for(const[b,x]of SOLE){boneMat(B,b,an,bend).premultiply(M);P.set(x,0,.04).applyMatrix4(B);const e=B.elements,l=Math.hypot(e[8],e[10])||1,y=u._sy+(P.x-u._sx)*u._gx+(P.z-u._sz)*u._gz,h=Math.max(0,P.y-y)/q,k=Math.max(0,1-h/.42);
      put(P.x,y,P.z,.97*near*k*k,e[8]/l,e[10]/l,(.50+h*.9)*q,(.32+h*.9)*q,u._gx,u._gz,1.25)}
    return near},
  end(){for(let i=0;i<N*N;i++)px[i]=LUT[acc[i]>1023?1023:acc[i]|0];CR.map.value.needsUpdate=true;if(!mesh)return;mesh.geometry.instanceCount=n;mesh.visible=n>0;for(const[a,s]of at){a.clearUpdateRanges();a.addUpdateRange(0,n*s);a.needsUpdate=true}},
  get count(){return n}};

// ── 먼 대군의 해 그늘 판. t 는 그 떼(Troop), uT 때, ht 높이 그림, v 걷는 빠르기(m/s), Z0·LEN 은 war.js 와 같은 값
export function farShade(scene,t,uT,ht,v,Z0,LEN){const g=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);g.deleteAttribute('normal');g.deleteAttribute('uv');g.setAttribute('iA',t.iA);const f=x=>Number(x).toFixed(3);
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,uniforms:{uT,uH:{value:ht},uS:{value:new THREE.Vector4(sx,sz,SL,sunA)}},
    vertexShader:`attribute vec4 iA;uniform float uT;uniform sampler2D uH;uniform vec4 uS;varying vec2 vP;varying float vA;
void main(){float x0=instanceMatrix[3].x,z=instanceMatrix[3].z-mod(uT*${f(v)}+iA.y,${f(LEN)});if(z<${f(Z0)})z+=${f(LEN)};
float ed=smoothstep(${f(Z0)},${f(Z0+4)},z)*(1.-smoothstep(${f(Z0+LEN-6)},${f(Z0+LEN)},z));vec2 w=vec2(x0,z)+uS.xy*(uS.z*.42+position.z*(uS.z+1.))+vec2(uS.y,-uS.x)*position.x;
float y=texture2D(uH,vec2(w.x/180.+.5,(w.y-${f(Z0-10)})/${f(LEN+20)})).x;vP=position.xz*2.;vA=ed*uS.w;gl_Position=projectionMatrix*viewMatrix*vec4(w.x,y+.13,w.y,1.);}`,
    fragmentShader:`varying vec2 vP;varying float vA;
void main(){float r=dot(vP,vP);if(r>=1.)discard;gl_FragColor=vec4(.007,.005,.003,vA*pow(1.-r,1.1));}`});
  const o=new THREE.InstancedMesh(g,m,t.m.count);o.instanceMatrix=t.m.instanceMatrix;o.frustumCulled=false;o.renderOrder=1;scene.add(o);return o}

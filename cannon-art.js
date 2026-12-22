// 대포 싸움의 그림: 동물 대포 수레, 패이는 땅, 산수 배경, 포탄·상자, 폭발.
// 모델은 art/cannon/models.gz(미리 빚어 그늘까지 구운 것), 움직임과 빛은 모두 셰이더가 맡아 그리기 횟수가 적다.
// 부모가 통째로 줄거나 돌아가도(책상 위 AR) 빛·연기·안개가 따라간다: uS는 크기, uUp·uSun은 돌아간 방향.
import * as THREE from 'three';
import {buildTank} from './cannon-tanks.js';
export const W=48,N=385,DEPTH=5,PIVOT=1.25,BARREL=1.75,TEAM=['#c8372d','#2f6fc4','#e0a526','#3f9a55'];
export const MODELS=['turtle','tiger','dragon','bear','iron','raven','bee','rocket','octopus','sub','crab','beetle'];
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI=Math.PI,H2=W/2,D2=DEPTH/2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),R=k=>(Math.random()-.5)*k,f1=v=>v.toFixed(4);
const SUN=V(-.60,.58,.55).normalize();

// ---------- 불러오기 ----------
const tex={},geo={};let want=null,ok=false;const ART=['sky','land','cards','strata','turf','relief','fx'];
async function models(){const r=await fetch('art/cannon/models.gz');if(!r.ok)throw new Error('models '+r.status);
  let b=await r.arrayBuffer();const u=new Uint8Array(b);if(u[0]===31&&u[1]===139)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n=new Uint32Array(b,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));
  // 성분마다 앞 값과의 차이로 적혀 있다
  for(const[k,[o,m,c,s]]of Object.entries(h)){let p=4+n+o;const g=new THREE.BufferGeometry(),un=(T,w,pad,cnt=m)=>{const q=new T(cnt*pad),two=q.BYTES_PER_ELEMENT===2,y=new Uint8Array(b,p,cnt*w*(two?2:1)),hi=cnt*w;p+=y.length;for(let j=0;j<w;j++){let v=0;for(let i=0;i<cnt;i++){const e=j*cnt+i;v+=two?y[e]|y[hi+e]<<8:y[e];q[i*pad+j]=v}}return q},a=(nm,q,w,norm)=>g.setAttribute(nm,new THREE.BufferAttribute(q,w,norm));
    a('position',un(Int16Array,3,4),4);a('uv',un(Int16Array,2,2),2);a('normal',un(Int8Array,3,4),4,true);a('color',un(Uint8Array,4,4),4,true);a('mat',un(Uint8Array,4,4),4);g.setIndex(new THREE.BufferAttribute(un(Uint16Array,1,1,c),1));g.boundingSphere=new THREE.Sphere(V(0,1,0),4);g.userData.q=1/s;geo[k]=g}}
// 전화망이 잠깐 끊겨도 한 번 더 받아 본다
const wait=ms=>new Promise(r=>setTimeout(r,ms)),twice=f=>f().catch(()=>wait(500).then(f)).catch(()=>wait(1500).then(f)).catch(e=>{throw e instanceof Error?e:new Error('대포 그림을 받지 못했습니다')});
export function loadCannon(onProgress=()=>{}){if(want){want.then(()=>onProgress(1),()=>{});return want}let got=0;const step=()=>onProgress(++got/(ART.length+1)),L=new THREE.TextureLoader();
  return want=Promise.all([twice(models).then(step),...ART.map(async n=>{const t=await twice(()=>L.loadAsync(`art/cannon/${n}.webp`));t.colorSpace=n==='relief'?THREE.NoColorSpace:THREE.SRGBColorSpace;t.anisotropy=16;
    if(n==='strata'||n==='turf'||n==='relief')t.wrapS=t.wrapT=THREE.RepeatWrapping;if(n==='strata')t.wrapT=THREE.MirroredRepeatWrapping;if(n==='sky')t.wrapS=THREE.MirroredRepeatWrapping;tex[n]=t;step()})]).then(()=>{ok=true}).catch(e=>{want=null;throw e})}
export const cannonReady=()=>ok;

// ---------- 함께 쓰는 빛 ----------
const U={uT:{value:0},uS:{value:1},uMini:{value:0},uSun:{value:SUN.clone()},uUp:{value:V(0,1,0)},uRt:{value:V(1,0,0)},uBu:{value:V(0,1,0)},uBoom:{value:new THREE.Vector4(0,0,0,0)},SUNC:{value:V(1.62,1.24,.82)},SKYC:{value:V(.46,.56,.70)},GRDC:{value:V(.36,.27,.17)},MIST:{value:V(.86,.66,.46)},...Object.fromEntries(['gSky','gTurf','gSoil','gCard','gWater'].map(k=>[k,{value:new THREE.Vector4(1,1,1,k==='gWater'?0:1)}]))};
// 맵마다 다른 빛과 색. 그림 색에 곱하는 값이고, 마지막은 원래 색을 남기는 정도다(물은 덮는 정도)
export const MAPS=[{n:'강변'},
  {n:'설산',sun:[1.35,1.38,1.45],sky:[.62,.74,.95],grd:[.40,.45,.55],mist:[.80,.90,1.02],g:[[.95,1.10,1.30,.22],[3.4,3.6,3.9,.02],[.85,1.0,1.25,.30],[1.5,1.65,1.85,.25],[.5,.7,.85,.25]],trees:[0,1,4,0,5,4],few:.35},
  {n:'사막',sun:[1.85,1.42,.86],sky:[.58,.56,.52],grd:[.50,.36,.20],mist:[1.02,.80,.52],g:[[1.28,1.0,.66,.45],[3.0,2.15,1.2,.05],[1.5,1.12,.72,.55],[1.5,1.15,.65,.45],[.9,.62,.32,.55]],trees:[4,4,5],few:.12,gap:1.7},
  {n:'달밤',sun:[.62,.80,1.22],sky:[.26,.36,.62],grd:[.10,.13,.22],mist:[.20,.29,.50],g:[[.20,.32,.62,.30],[.75,1.05,1.25,.60],[.70,.82,1.15,.50],[.55,.75,1.10,.50],[.02,.05,.12,.35]],trees:[0,3,5,1,3],few:1},
  {n:'화산',sun:[1.75,1.0,.58],sky:[.50,.32,.30],grd:[.75,.24,.08],mist:[.50,.17,.08],g:[[1.05,.34,.20,.30],[.62,.45,.42,.08],[.75,.48,.42,.22],[.55,.38,.34,.20],[1.25,.22,.025,1]],trees:[4,4,0],few:.1,gap:1.5}];
export function setMap(i){const m=MAPS[i]||MAPS[0],d=[[1,1,1,1],[1,1,1,1],[1,1,1,1],[1,1,1,1],[0,0,0,0]];U.SUNC.value.set(...m.sun||[1.62,1.24,.82]);U.SKYC.value.set(...m.sky||[.46,.56,.70]);U.GRDC.value.set(...m.grd||[.36,.27,.17]);U.MIST.value.set(...m.mist||[.86,.66,.46]);['gSky','gTurf','gSoil','gCard','gWater'].forEach((k,j)=>U[k].value.set(...(m.g||d)[j]))}
const COM=`uniform float uT,uS,uMini;uniform vec3 uSun,uUp,uRt,uBu;uniform vec4 uBoom;
uniform vec3 SUNC,SKYC,GRDC,MIST;uniform vec4 gSky,gTurf,gSoil,gCard,gWater;
vec3 gd(vec3 c,vec4 g){return mix(vec3(dot(c,vec3(.35,.5,.15))),c,g.a)*g.rgb;}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+19.)*.15+ns(p*8.7+3.)*.08;}
// 밝은 곳이 하얗게 날아가지 않게 누른다
vec3 tone(vec3 c){vec3 e=max(c-.62,0.);return min(c,.62)+e/(1.+e*1.9);}
vec3 boomL(vec3 w,vec3 n){vec3 d=uBoom.xyz-w;float l=length(d)/uS;return vec3(2.6,1.25,.42)*uBoom.w*max(dot(n,normalize(d+1e-5))*.6+.4,0.)/(1.+l*l*.10);}
`,OUT='\n#include <colorspace_fragment>\n';
const M=(vs,fs,o={},u={})=>new THREE.ShaderMaterial({uniforms:{...U,...u},vertexShader:COM+vs,fragmentShader:COM+fs,...o});
// 미리 곱한 투명도: 연기는 덮고 불꽃은 더해지며, 빈 바탕(AR) 위에서도 바르게 겹친다
const PRE={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor};
const PM='\n#include <colorspace_fragment>\ngl_FragColor.rgb*=gl_FragColor.a;';

// ---------- 모델 재질: 놋쇠·옻칠·털·비늘을 무늬 번호로 나눈다 ----------
const MV=`attribute vec4 mat;attribute vec4 color;uniform float uQ;
#ifdef TANK
uniform mat4 uBody,uBar;uniform float uRoll;
#endif
varying vec3 vP,vN,vO,vW,vC;varying vec2 vU;varying float vA,vPart;varying vec3 vM;
void main(){vec3 p=position.xyz*uQ,n=normal.xyz;vU=uv/2000.;vC=color.rgb*color.rgb;vA=color.a;vM=vec3(mat.xy/255.,mat.z);vPart=mat.w;vP=p;vO=n;
#ifdef TANK
  if(mat.w>1.5){float a=uRoll/vU.y,c=cos(a),s=sin(a);mat2 r=mat2(c,-s,s,c);p.xy=r*(p.xy-vU)+vU;n.xy=r*n.xy;}
  mat4 m=mat.w>.5&&mat.w<1.5?uBar:uBody;p=(m*vec4(p,1.)).xyz;n=mat3(m)*n;
#endif
  vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`;
const MF=`uniform sampler2D relief;uniform float uHurt,uDead,uCharge;uniform vec3 uTint;varying vec3 vP,vN,vO,vW,vC;varying vec2 vU;varying float vA,vPart;varying vec3 vM;
// 놋쇠와 옻칠에 비치는 아침 하늘
vec3 env(vec3 r,float g){float y=dot(r,uUp),w=.06+g*.55;vec3 c=mix(vec3(.20,.12,.06),vec3(.30,.21,.12),smoothstep(-1.,-.1,y));c=mix(c,vec3(1.30,.92,.56),smoothstep(-w,w,y+.02));c=mix(c,vec3(.42,.60,.74),smoothstep(.12-w*.3,.55+w,y));c=mix(c,vec3(.20,.36,.52),smoothstep(.6,1.,y));
  float k=max(dot(r,uSun),0.);return c+SUNC*(pow(k,mix(240.,5.,sqrt(g)))*mix(5.,.35,sqrt(g)));}
float rel(vec2 q){return texture2D(relief,q).r;}
// 등딱지: x 가장자리까지 거리, yz 칸 안의 자리
vec3 hex(vec3 P){vec3 d=normalize((P-vec3(-.1,.50,0.))/vec3(1.16,1.,.86));vec2 s=d.xz/(d.y+.55)*2.35+vec2(.02,0.),r=vec2(1.,1.7320508),ha=r*.5,a=mod(s,r)-ha,b=mod(s-ha,r)-ha,g=dot(a,a)<dot(b,b)?a:b;vec2 ga=abs(g);return vec3(.5-max(dot(ga,vec2(.5,.8660254)),ga.x),g);}
float scl(vec2 u){vec2 s=vec2(u.x/.098,u.y/6.28318*14.);vec2 a=vec2(fract(s.x),fract(s.y+mod(floor(s.x),2.)*.5)-.5);float e=a.x-1.+sqrt(max(0.,1.-a.y*a.y*3.6))*.95;return mix(a.x+.55,a.x-.45,smoothstep(-.06,.05,e));}
float fur(vec2 q){vec2 f=vec2(q.x*.75+q.y*.5,q.y*.8-q.x*.5);return ns(f*vec2(13.,46.))*.6+ns(f*vec2(30.,95.))*.4;}
float skin(vec2 q){vec2 g=q*17.,i=floor(g),f=fract(g);float m=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 b=vec2(x,y);m=min(m,length(b+vec2(h2(i+b),h2(i+b+5.))*.8+.1-f));}return m;}
float hgt(float pt,vec2 q,vec2 u,vec3 P){if(pt<1.5)return smoothstep(.60,.82,rel(q*.9+.13))*.010;if(pt<2.5)return rel((vPart>.5&&vPart<1.5&&P.x>.05?vec2(u.x,u.y*.16):q)*1.35)*.020;if(pt<3.5||pt>4.5&&pt<5.5)return fur(q)*.013;if(pt<4.5)return scl(u)*.018;if(pt<6.5){float e=hex(P).x;return smoothstep(.02,.12,e)*.045+.010*smoothstep(.02,.0,abs(e-.16)-.006);}return -skin(q)*.014;}
void main(){vec3 n=normalize(vN),v=normalize(vW-cameraPosition),c=vC;if(dot(n,v)>.25)n=-n;float ro=vM.x,me=vM.y,pt=floor(vM.z+.5),px=length(fwidth(vP)),ao=vA;vec3 o=abs(vO);vec2 q=o.z>o.y?vP.xy:vP.xz;
  float fine=smoothstep(.035,.008,px),emi=0.;
  if(pt<1.5&&pt>.5){float k=texture2D(relief,q*.9+.13).r;float t=smoothstep(.62,.80,k);c=mix(c,vec3(.62,.36,.07),t*.75);me=mix(me,1.,t*.75);ro=mix(ro,.3,t);c*=.92+.16*ns(q*vec2(3.,9.));}
  else if(pt<2.5&&pt>1.5){float k=texture2D(relief,(vPart>.5&&vPart<1.5&&vP.x>.05?vec2(vU.x,vU.y*.16):q)*1.35).r;c*=mix(.42,1.12,smoothstep(.42,.75,k));ro+=.08*(1.-k);}
  else if(pt<3.5&&pt>2.5||pt>4.5&&pt<5.5){float k=fur(q);c*=mix(1.,.62+.72*k,fine*.9+.1);
    if(pt>4.5){float f,w;if(vU.x>0.){f=vU.x*4.6;w=.46;}                                             // 호랑이 줄무늬: 끝이 뾰족한 가는 띠
      else if(vPart>.5){vec2 e=vP.xy-vec2(1.46,.10);f=atan(e.y,-e.x)*2.5+ns(vP.xy*7.)*.55;w=.50*smoothstep(.20,.42,length(e))*smoothstep(-.34,-.02,vP.y)*(.55+.6*ns(vP.xy*5.+3.));}
      else{f=vP.x*4.3-vP.y*1.1+abs(vP.z)*.6+ns(vP.xy*vec2(2.2,5.))*.75;w=.56*smoothstep(.66,1.12,vP.y)*(.45+.75*ns(vP.xy*vec2(3.,4.)+8.));if(vP.y<.82){f=vP.x*6.+ns(vP.xy*6.)*.5;w=.30*smoothstep(1.0,.75,vP.x)*smoothstep(.55,.72,vP.y);}}
      float g=abs(fract(f)-.5)*2.,a=fwidth(f)*2.+.05;c=mix(c,vec3(.028,.042,.090),smoothstep(1.-w-a,1.-w+a,g)*step(.02,w));}}
  else if(pt<4.5&&pt>3.5){float l=scl(vU);c*=mix(1.,.45+.75*l,fine*.8+.2);c=mix(c,c*vec3(1.1,.75,.45),(1.-l)*.5);}
  else if(pt<6.5&&pt>5.5){vec3 hx=hex(vP);float e=hx.x,w=fwidth(e)+.004;vec2 g=hx.yz;
    float gl=1.-smoothstep(.030,.030+w*1.5,e),ring=smoothstep(.02,.0,abs(e-.16)-.006);c*=mix(.70,1.25,smoothstep(.0,.45,e));c=mix(c,vec3(.60,.34,.07),max(gl,ring*.55));me=max(gl,ring*.5);float k=smoothstep(.62,.8,texture2D(relief,g*.55+.5).r)*smoothstep(.2,.26,e);c=mix(c,vec3(.60,.34,.07),k*.8);me=max(me,k*.8);}
  else if(pt<7.5&&pt>6.5){vec2 f=o.x>.7?vP.zy:q;f=vPart>1.5?vP.xy-vU:f;float k=ns(vPart>1.5?vec2(atan(f.y,f.x)*3.,length(f)*70.):f*vec2(4.,60.));c*=.72+.5*k;}
  else if(pt<8.5&&pt>7.5){float d=vU.x,w=fwidth(d)+.01;vec3 iris=c*(.55+.9*smoothstep(.99,.80,d));c=mix(vec3(.80,.74,.62),iris,smoothstep(.66-w,.66+w,d));c=mix(c,vec3(.01),clamp(smoothstep(.885-w,.885+w,d)+smoothstep(.05,.0,abs(d-.66)-.005)*.8,0.,1.));emi=.35;}
  else if(pt<10.5&&pt>9.5){float m=skin(q);c*=mix(1.,1.22-.65*m,fine);}
  else if(pt>10.5&&pt<11.5)emi=2.6+sin(uT*31.)*.5+sin(uT*47.)*.4;
  else if(pt>11.5){float k=mod(floor(vU.y+.5),2.);c=mix(vec3(.86,.78,.62),uTint,k);c=mix(c,vec3(.62,.38,.08),clamp(smoothstep(.93,.95,vU.x)+smoothstep(.03,.015,abs(fract(vU.y)-.5)),0.,1.));ao=1.;}
  if(fine>0.&&pt>.5&&(pt<6.5||pt>9.5&&pt<10.5)){vec3 sx=dFdx(vW),sy=dFdy(vW),px3=dFdx(vP),py3=dFdy(vP),a=cross(sy,n),b=cross(n,sx);vec2 qx=dFdx(q),qy=dFdy(q),ux=dFdx(vU),uy=dFdy(vU);float h0=hgt(pt,q,vU,vP),d=dot(sx,a);vec3 g=sign(d)*((hgt(pt,q+qx,vU+ux,vP+px3)-h0)*a+(hgt(pt,q+qy,vU+uy,vP+py3)-h0)*b);n=normalize(abs(d)*n-g*uS*fine);}
  // 부서지면 그을리고 틈에서 불씨가 남는다
  float ash=0.;if(uDead>0.){float k=fbm(q*3.+vPart*7.);c=mix(c,mix(vec3(.018,.015,.014),vec3(.075,.062,.055),ns(q*9.)),uDead*.93);me*=1.-uDead*.75;ro=mix(ro,.8,uDead);ash=uDead*smoothstep(.035,.0,abs(k-.5))*(.55+.45*sin(uT*2.+k*40.+vP.x*3.));}
  float u=dot(n,uUp)*.5+.5,nl=dot(n,uSun),nv=max(-dot(n,v),0.),fr=pow(1.-nv,5.);vec3 r=reflect(v,n),E=env(r,ro)*mix(.35,1.,ao);if(me>.5){float g=dot(E,vec3(.35,.5,.15));E=mix(E,vec3(1.12,1.,.80)*g,.75)*1.12;}
  float sss=pt>11.5?.5:(pt>2.5&&pt<3.5||pt>4.5&&pt<5.5)?.18:0.;
  vec3 L=SUNC*max((nl+sss)/(1.+sss),0.)*mix(.45,1.,smoothstep(.15,.6,ao))+mix(GRDC,SKYC,u)*ao*1.15+boomL(vW,n);
  vec3 F0=mix(vec3(.04),c,me),spec=E*(F0+(1.-F0)*fr*(1.-ro*.8))*mix(1.,.25,ro*(1.-me));
  vec3 k=c*(1.-me)*L+spec*mix(1.,1.25,me)+me*c*(boomL(vW,n)+mix(GRDC,SKYC,u)*.22*ao);
  k+=vec3(1.,.80,.52)*pow(1.-nv,3.)*smoothstep(.1,.9,u)*.22*ao;                                   // 하늘에서 오는 테두리 빛
  k+=c*emi+vec3(2.2,.55,.08)*ash;
  if(vPart>.5&&vPart<1.5&&uCharge>0.)k+=vec3(1.9,.62,.10)*uCharge*uCharge*(.12+.88*smoothstep(.2,1.7,vP.x))*(.82+.18*sin(uT*38.+vP.x*6.))*(me>.5||vP.x>1.4?1.:.28);
  k=mix(k,vec3(1.5,1.05,.85),uHurt*.5)+vec3(.8,.08,.02)*uHurt*pow(1.-nv,2.);
  gl_FragColor=vec4(tone(k),1.);${OUT}}`;
const modelMat=(g,tank=false)=>M(MV,MF,{side:THREE.DoubleSide,defines:tank?{TANK:1}:{}},{uQ:{value:g.userData.q},uHurt:{value:0},uDead:{value:0},uCharge:{value:0},uTint:{value:new THREE.Color(1,1,1)},relief:{value:tex.relief},...(tank?{uBody:{value:new THREE.Matrix4()},uBar:{value:new THREE.Matrix4()},uRoll:{value:0}}:{})});
const model=(k,tank)=>{const g=geo[k];return new THREE.Mesh(g,modelMat(g,tank))};
// 땅에 어두운 자국을 남기는 것들: 땅 셰이더가 직접 그린다
const casters=new Set(),SHN=12;

// 카메라를 보는 은은한 빛 (힘 모을 때의 포구, 떨어진 상자)
const glowMat=beam=>M(`varying vec2 vU;uniform vec2 uSz;uniform vec3 uAt;void main(){vU=uv;vec4 w=modelMatrix*vec4(uAt,1.);w.xyz+=(uRt*position.x*uSz.x+${beam?'uUp':'uBu'}*(position.y${beam?'+.5':''})*uSz.y)*uS;gl_Position=projectionMatrix*viewMatrix*w;}`,
  beam?`varying vec2 vU;uniform vec3 uCol;uniform float uA;void main(){float x=abs(vU.x-.5)*2.,k=pow(max(0.,1.-x),2.)*pow(1.-vU.y,1.4)*smoothstep(0.,.06,vU.y);k*=.8+.2*sin(uT*2.6);k+=pow(max(0.,1.-length(vec2(x,(vU.y-.04)*9.))),2.)*.5;gl_FragColor=vec4(uCol*k*uA,k*uA*.75);${OUT}}`
  :`varying vec2 vU;uniform vec3 uCol;uniform float uA;void main(){vec2 p=(vU-.5)*2.;float r=length(p),a=atan(p.y,p.x),k=pow(max(0.,1.-r),2.6)*(.8+.5*pow(.5+.5*sin(a*6.+uT*5.),3.))+smoothstep(.06,.0,abs(r-fract(1.-uT*1.6)*.9))*max(0.,1.-r)*.35;gl_FragColor=vec4(uCol*k*uA,k*uA*.2);${OUT}}`,
  PRE,{uSz:{value:new THREE.Vector2(1,1)},uAt:{value:V()},uCol:{value:new THREE.Color()},uA:{value:0}});
const glow=beam=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),glowMat(beam));m.frustumCulled=false;m.renderOrder=7;m.visible=false;return m};

// ---------- 대포 수레 ----------
export function makeTank(i){const k=MODELS[i%MODELS.length];geo[k]??=buildTank(k);
  const group=new THREE.Group(),m=model(k,true),u=m.material.uniforms,g=glow(false),shade={o:group,w:1.5,k:1};m.frustumCulled=false;group.add(m,g);casters.add(shade);g.material.uniforms.uCol.value.setRGB(1.6,.72,.18);
  let yaw=null,kick=0,ti=0,roll=0,t=0,bob=0,bv=0,dead=0;const A=new THREE.Matrix4(),B=new THREE.Matrix4(),C=new THREE.Matrix4();
  return{group,fire(){kick=1;bv-=3.2},dispose(){casters.delete(shade);m.material.dispose();g.geometry.dispose();g.material.dispose();group.removeFromParent()},
    update(dt,{angle=0,vx=0,tilt=0,hurt=0,dead:dd=false,charge=0}={}){dt=Math.min(dt,.05);t+=dt;
      const cs=Math.cos(angle),left=Math.abs(cs)<.004?(yaw??0)<-PI/2:cs<0,to=left?-PI:0,e=k=>1-Math.exp(-dt*k);yaw=yaw===null?to:yaw+(to-yaw)*e(13);ti+=(tilt-ti)*e(16);kick*=Math.exp(-dt*6.5);dead+=((dd?1:0)-dead)*e(dd?7:20);
      // 몸의 출렁임: 반동과 달리기
      bv+=(-bob*260-bv*15)*dt;bob+=bv*dt;roll+=vx*dt*Math.cos(yaw);const mv=Math.min(1,Math.abs(vx)/2.5),sh=charge*charge*.016,jx=Math.sin(t*71)*sh,jy=Math.sin(t*93+1)*sh+Math.sin(t*17)*.018*mv;
      // 기운 땅에서도 포신 축이 (0, PIVOT)에 머물도록 몸을 비탈을 따라 민다
      const s=PIVOT*Math.sin(ti),rock=bob*.055*(left?1:-1)+dead*.07*(left?1:-1)+clamp(vx,-4,4)*.010;
      A.makeRotationZ(ti+rock).setPosition(Math.cos(ti)*s+jx,Math.sin(ti)*s+jy*.5-dead*.10,0);u.uBody.value.copy(A).multiply(B.makeRotationY(yaw));
      const el=left?PI-angle:angle,a=el+(-.42-el)*dead+bob*.02,k=kick*.34;A.makeTranslation(jx,PIVOT+jy-dead*.12,0);u.uBar.value.copy(A).multiply(B.makeRotationY(yaw)).multiply(C.makeRotationZ(a)).multiply(B.makeTranslation(-k,0,0));
      u.uRoll.value=roll;u.uHurt.value=hurt;u.uDead.value=dead<.01?0:dead;
      const c=dead>.1?0:charge;u.uCharge.value=c;g.visible=c>.02;if(g.visible){const q=g.material.uniforms;q.uAt.value.set(BARREL,0,0).applyMatrix4(u.uBar.value);q.uAt.value.z+=.25;q.uA.value=.25+c*.40;const z=.7+c*1.0;q.uSz.value.set(z,z)}}}}

// ---------- 땅: 모양은 높이 그림 한 줄이 정한다. 패일 때 그림만 바꾸므로 아주 가볍다 ----------
const LIP=.16,BOT=-1.2;
const HV=`uniform highp sampler2D hmap;vec4 hAt(float x){float i=clamp((x/${f1(W)}+.5)*${f1(N-1)},0.,${f1(N-1.001)}),f=floor(i);return mix(texelFetch(hmap,ivec2(int(f),0),0),texelFetch(hmap,ivec2(int(f)+1,0),0),i-f);}
`;
const terraMat=(hm,cs)=>M(HV+`attribute float part;varying vec3 vP,vN,vW;varying vec4 vH;varying float vK,vCv;
void main(){vec3 p=position;vec4 h=hAt(p.x);float sl=(hAt(p.x+.16).r-hAt(p.x-.16).r)/.32;vCv=(hAt(p.x-1.6).r+hAt(p.x+1.6).r)*.5-h.r;vK=part;vH=h;
  p.y=part<.5?h.r-position.y:(position.y>.5?h.r-${f1(LIP)}:${f1(BOT)});vP=p;vec3 n=part<.5?vec3(-sl,1.,position.z>2.2?(position.z>2.45?2.2:.5):0.):normal;vN=mat3(modelMatrix)*normalize(n);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
`uniform sampler2D strata,turf;uniform vec4 uCs[${SHN}];varying vec3 vP,vN,vW;varying vec4 vH;varying float vK,vCv;
// 흙의 층: 위 9m까지는 그림 그대로, 더 깊으면 바위층을 되풀이한다
vec3 soil(float x,float d){float y=1.-d*.104;if(d>9.2)y=.02+abs(mod(d*.104-.957,.62)-.31);return gd(textureGrad(strata,vec2(x*.108,y),dFdx(vP.xy)*.106,dFdy(vP.xy)*.106).rgb,gSoil);}
void main(){vec3 n=normalize(vN),v=normalize(vW-cameraPosition),c;float L=1.,y=vP.y,cut=vH.g-vH.r;
  float a=vK<1.5?vP.x:vP.z,d=max(vH.r-y,0.),dO=max(vH.g-y,0.)+sin(vP.x*.35+vP.y*.2)*.35+.35;
  if(vK<.5){                                                                                     // 윗면
    float er=smoothstep(.05,.22,cut+(ns(vP.xz*2.2)-.5)*.16);vec3 g=gd(texture2D(turf,vP.xz*.42).rgb,gTurf)*vec3(1.15,1.02,.9);g*=.72+.6*ns(vP.xz*vec2(.5,.9)+3.);g=mix(g,g*vec3(1.6,1.12,.6),smoothstep(.55,.8,ns(vP.xz*.35+9.))*.5);
    float sy=1.-min(cut+.9+ns(vP.xz*1.7)*.9,9.)*.104;vec3 s=gd(textureLod(strata,vec2(vP.x*.108,sy),4.5).rgb,gSoil)*dot(texture2D(strata,vec2((vP.x*.8+vP.z*.35)*.13,.745+(vP.z-vP.x*.1*sin(vP.x*.3))*.036)).rgb,vec3(2.1))*(.70+.5*ns(vP.xz*4.));float ch=smoothstep(2.2,.2,cut)*.25+.20;s=mix(s,s*vec3(.34,.28,.26),ch+smoothstep(.45,.75,ns(vP.xz*1.3+4.))*.35);c=mix(g,s,er);
    L=1.-clamp(vCv*.42,0.,.55);for(int i=0;i<${SHN};i++){vec4 k=uCs[i];if(k.w<=0.)continue;vec2 q=vec2((vP.x-k.x-.15)/k.z,vP.z/(k.z*.62));L*=1.-k.w*.62*smoothstep(1.15,.25,length(q));}}
  else{                                                                                          // 잘린 면: 흙과 돌의 층
    c=soil(a,dO);float l0=dot(c,vec3(.4)),l1=dot(soil(a+.07,dO-.07),vec3(.4));c*=1.06+clamp((l0-l1)*3.4,-.5,.75);c*=mix(vec3(1.),vec3(.80,.86,.98),smoothstep(3.,11.,d)*.6);
    L=mix(.52,1.,smoothstep(0.,.85,d));float er=smoothstep(.04,.3,cut);c=mix(c,c*vec3(.42,.36,.34),er*smoothstep(.55,.0,d+(ns(vec2(a*3.,y*3.))-.5)*.5)*.85);
    // 위에서 늘어진 풀
    float gr=0.,ld=1.;for(int i=0;i<3;i++){float w=.085+.02*float(i),q=a/w+float(i)*.37,id=floor(q),f=fract(q)-.5,len=(.14+.46*pow(h2(vec2(id,float(i)+1.)),1.6))*(1.-er)*(.7+.6*ns(vec2(a*.7,2.)));f+=sin(uT*1.4+id*.3)*.06*d;float t=d/max(len,.001),k=smoothstep(.5,.40,abs(f)+t*t*.42)*step(t,1.);if(k>gr){gr=k;ld=t+.18*float(i);}}
    vec3 g=gd(texture2D(turf,vec2(a,y)*.42).rgb,gTurf)*vec3(1.2,1.05,.8)*mix(1.25,.72,clamp(ld,0.,1.));c=mix(c,g,gr);L=mix(L,1.,gr*.8);
    L*=1.-smoothstep(1.6,-.6,y)*.25;if(vK>1.5)L*=.8;}
  float nl=max(dot(n,uSun),0.);if(vK<.5)nl=mix(nl,max(nl,.25),.5);
  vec3 k=c*(SUNC*nl*1.18*L+mix(GRDC,SKYC,dot(n,uUp)*.5+.5)*1.1*L+boomL(vW,n)*1.1);
  float bk=pow(1.-max(-dot(n,v),0.),3.);if(vK<.5)k+=c*vec3(.9,.75,.25)*bk*.55*L;
  k=mix(k,MIST*.82,(1.-uMini)*smoothstep(3.2,-.4,y+ns(vec2(a*.22+uT*.05,y*.4))*1.8-.9)*.55);       // 물안개가 발치를 적신다
  gl_FragColor=vec4(tone(k),1.);${OUT}}`,{side:THREE.DoubleSide},{hmap:{value:hm},strata:{value:tex.strata},turf:{value:tex.turf},uCs:{value:cs}});
// 그림판 칸: 0 노송 1 바람소나무 2 단풍 3 대숲 4 바위 5 석등 6 정자섬 7 돛배 8 바위섬 9 갈대 10 풀 11 들꽃
const ASP=[1.213,1.488,1.256,.828,1.532,.556,1.205,1.167,1.18,1.22,1.788,1.823],cellUV=`vec2 cell(float c,vec2 u){return vec2(mod(c,4.)+mix(.006,.994,u.x),2.-floor(c/4.)+mix(.006,.994,u.y))/vec2(4.,3.);}`;
const quadI=(n,sets)=>{const q=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);for(const[k,a,w]of sets)g.setAttribute(k,new THREE.InstancedBufferAttribute(a instanceof Float32Array?a:new Float32Array(a),w));g.instanceCount=n;return g};
let heightTex=null;
const terrains=new Set(),miniBlend=k=>{const b=U.uMini.value>.5;k.blendSrcAlpha=b?THREE.OneFactor:THREE.ZeroFactor;k.blendDstAlpha=b?THREE.ZeroFactor:THREE.OneFactor};
export function makeTerrain(seed=1,map=0){const MP=MAPS[map]||MAPS[0];setMap(map);
  let sd=(Math.abs(Math.round((+seed||1)*7919))%2147483645)+1;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd();for(let i=0;i<5;i++)rnd();
  const group=new THREE.Group(),data=new Float32Array(N*4),hm=new THREE.DataTexture(data,N,1,THREE.RGBAFormat,THREE.FloatType),cs=Array.from({length:SHN},()=>new THREE.Vector4());hm.minFilter=hm.magFilter=THREE.NearestFilter;hm.needsUpdate=true;heightTex=hm;
  // 윗면 줄들 + 앞·뒤 + 양옆
  const P=[],Q=[],K=[],I=[],X=i=>-H2+i*W/(N-1),strip=(z0,y0,z1,y1,k,n)=>{const b=P.length/3;for(let i=0;i<N;i++){P.push(X(i),y0,z0,X(i),y1,z1);Q.push(...n,...n);K.push(k,k);if(i<N-1){const a=b+i*2;I.push(a,a+2,a+3,a,a+3,a+1)}}};
  const rows=[[D2,LIP],[D2-.04,.07],[D2-.16,.015],[D2-.4,0],[-D2+.3,0],[-D2,LIP]];for(let j=0;j<rows.length-1;j++)strip(rows[j][0],rows[j][1],rows[j+1][0],rows[j+1][1],0,[0,1,0]);strip(D2,0,D2,1,1,[0,0,1]);strip(-D2,1,-D2,0,1,[0,0,-1]);
  for(const s of[-1,1]){const b=P.length/3;P.push(s*H2,0,-s*D2,s*H2,0,s*D2,s*H2,1,s*D2,s*H2,1,-s*D2);for(let i=0;i<4;i++){Q.push(s,0,0);K.push(2)}I.push(b,b+1,b+2,b,b+2,b+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));g.setAttribute('part',new THREE.Float32BufferAttribute(K,1));g.setIndex(I);
  const m=new THREE.Mesh(g,terraMat(hm,cs));m.frustumCulled=false;group.add(m);
  const inv=new THREE.Matrix4(),q=V();m.onBeforeRender=(r,scene)=>{inv.copy(m.matrixWorld).invert();let n=0;for(const c of casters){if(n>=SHN)break;let o=c.o,vis=true;while(o&&vis){vis=o.visible;if(o===scene)break;o=o.parent}if(!vis||!o)continue;q.setFromMatrixPosition(c.o.matrixWorld).applyMatrix4(inv);const i=clamp((q.x/W+.5)*(N-1),0,N-1)|0,up=q.y-data[i*4];cs[n++].set(q.x,0,c.w,c.k*clamp(1-up/7,0,1))}while(n<SHN)cs[n++].set(0,0,1,0);m.material.uniformsNeedUpdate=true};
  // 풀·꽃·나무: 땅이 패이면 함께 사라진다
  const F=[],put=(c,x,z,h,t=1,tr=.13)=>(c<10||rnd()<(MP.few??1))&&F.push({c,x,z,h,w:h*ASP[c]*(rnd()<.5?-1:1),t,tr});
  const spots=[];for(let x=-21.5;x<22;x+=rr(3.6,6.6)*(MP.gap||1))spots.push(x);const kinds=MP.trees||[0,2,4,3,1,5,4,0];let o=Math.floor(rnd()*8);for(const x of spots){const c=kinds[o++%kinds.length];put(c,x,-D2+.35+rr(0,.3),c===4?rr(.9,1.5):c===5?1.9:rr(2.6,3.9),rr(.82,.95),.5)}
  for(const z of[-2.25,-1.5])for(let x=-23.6;x<23.7;x+=rr(.5,.95))put(rnd()<.25?11:10,x,z+rr(-.15,.15),rr(.38,.68),rr(.72,.95));
  for(let x=-23.5;x<23.6;x+=rr(.7,1.4))put(rnd()<.3?11:10,x,rr(1.1,1.8),rr(.22,.36),rr(.85,1.05));
  for(let x=-23.8;x<23.8;x+=rr(.32,.6))put(rnd()<.22?11:10,x,rr(2.24,2.42),rr(.26,.48),rr(.95,1.15));
  if(MP.few<1)put(4,-22,2.2,.5,.9);F.sort((a,b)=>a.z-b.z);
  const fg=quadI(F.length,[['iP',F.flatMap(k=>[k.x,k.z,k.c]),3],['iA',F.flatMap(k=>[k.w,k.h,k.t,k.tr]),4]]);
  const fm=new THREE.Mesh(fg,M(HV+cellUV+`attribute vec3 iP;attribute vec4 iA;varying vec2 vU,vQ;varying vec3 vW;varying float vT,vC;
void main(){vQ=uv;vC=iP.z;vU=cell(iP.z,vec2(iA.x<0.?1.-uv.x:uv.x,uv.y));vT=iA.z;vec4 h=hAt(iP.x);float g=1.-smoothstep(iA.w*.5,iA.w,h.g-h.r);vec4 w=modelMatrix*vec4(iP.x,h.r-.04*iA.y-(iP.y>2.2?.06:0.),iP.y,1.);
  float s=sin(uT*1.5+iP.x*.9+iP.y)*(iP.z>8.5?.10:iP.z<3.5?.022:0.)*iA.y*uv.y*uv.y;w.xyz+=(uRt*((uv.x-.5)*abs(iA.x)+s)+normalize(mix(uUp,uBu,.35))*uv.y*iA.y)*uS*g;vW=w.xyz;gl_Position=g<.02?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*w;}`,
`uniform sampler2D map;varying vec2 vU,vQ;varying vec3 vW;varying float vT,vC;void main(){vec4 t=texture2D(map,vU,-.5);vec2 tx=fwidth(vU)*vec2(2048.,1536.);float lod=max(0.,log2(max(tx.x,tx.y))),a=t.a*(1.+lod*.2);a=clamp((a-.42)/max(fwidth(a),.08)+.5,0.,1.);if(a<.04||(uMini>.5&&a<.5))discard;
  vec3 c=gd(t.rgb,gCard)*vT*(vC>9.5?vec3(1.0,.95,.80)*mix(.62,1.22,vQ.y):vec3(1.02,.96,.86)*mix(.75,1.05,smoothstep(0.,.3,vQ.y)));if(vC<3.5)c=mix(c,MIST*.8,.34*(1.-uMini*.6));c*=1.+boomL(vW,uUp)*.9;gl_FragColor=vec4(tone(c),uMini>.5?1.:a);${OUT}}`,{side:THREE.DoubleSide,alphaToCoverage:true,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor},{hmap:{value:hm},map:{value:tex.cards}}));
  fm.frustumCulled=false;fm.renderOrder=-1;group.add(fm);terrains.add(fm.material);miniBlend(fm.material);
  let first=true;
  return{group,set(h,from=0,to=N-1){from=clamp(Math.floor(from),0,N-1);to=clamp(Math.ceil(to),0,N-1);if(first){from=0;to=N-1}for(let i=from;i<=to;i++){const j=i*4;data[j]=h[i];if(first||h[i]>data[j+1])data[j+1]=h[i]}first=false;hm.needsUpdate=true},
    dispose(){terrains.delete(fm.material);g.dispose();m.material.dispose();fg.dispose();fm.material.dispose();hm.dispose();if(heightTex===hm)heightTex=null;group.removeFromParent()}}}

// ---------- 배경 ----------
const SKY=`vec3 skyG(vec3 c){return mix(vec3(dot(c,vec3(.35,.5,.15))),c,gSky.a);}
vec3 skyT(sampler2D m,vec3 d,float b){float el=degrees(asin(clamp(d.y,-1.,1.)));return gSky.rgb*skyG(textureLod(m,vec2(degrees(atan(d.x,-d.z))/52.+.56,clamp((el+1.5)/33.,.003,.997)),b).rgb);}
`;
const blankH=()=>{const t=new THREE.DataTexture(new Float32Array(N*4),N,1,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t};
export function makeScene(){
  const group=new THREE.Group(),far=new THREE.Group(),light=new THREE.Group(),sun=new THREE.DirectionalLight('#ffdfae',2.9),hemi=new THREE.HemisphereLight('#cfe0f5','#8b7a55',1.9);sun.position.copy(SUN).multiplyScalar(60);light.add(sun,sun.target,hemi);group.add(far);U.uMini.value=0;terrains.forEach(miniBlend);
  const add=(g,m,o)=>{const k=new THREE.Mesh(g,m);k.frustumCulled=false;k.renderOrder=o;far.add(k);return k},none=blankH();
  add(new THREE.SphereGeometry(10,32,16),M(`varying vec3 vP;void main(){vP=position;vec4 q=projectionMatrix*viewMatrix*vec4(cameraPosition+mat3(modelMatrix)*position,1.);gl_Position=q.xyww;}`,SKY+`uniform sampler2D sky;varying vec3 vP;void main(){vec3 d=normalize(vP),c=skyT(sky,d,0.);c=mix(c*1.04,MIST*1.12,smoothstep(.06,-.02,d.y));gl_FragColor=vec4(c,1.);${OUT}}`,{side:THREE.BackSide,depthWrite:false},{sky:{value:tex.sky}}),5);
  // 강물: 하늘과 절벽이 비친다
  const wm=M(`varying vec3 vP,vW;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
HV+SKY+`uniform sampler2D sky,strata,turf;uniform vec3 uCam;varying vec3 vP,vW;void main(){vec2 p=vP.xz;vec3 v=normalize(vP-uCam);float dist=length(vP-uCam),fl=exp(-dist*.006);vec2 q=p*vec2(.55,1.5);
  vec2 r=vec2(ns(q*1.2+vec2(uT*.35,uT*.8))+.5*ns(q*2.9-vec2(uT*.6,-uT*.5)),ns(q*1.1+31.-vec2(uT*.5,uT*.3))+.5*ns(q*2.6+vec2(uT*.4,uT*.9)+9.))-.75;vec3 n=normalize(vec3(r.x*.07*fl,1.,r.y*.11*fl)),e=reflect(v,n);e.y=abs(e.y)+.004;
  vec3 c=skyT(sky,e,3.2)*.95;c=mix(MIST*1.1,c,smoothstep(.0,.10,e.y));
  // 앞물에는 싸움터의 절벽이 거꾸로 비친다
  if(p.y>${f1(D2)}&&e.z<0.){float t=(p.y-${f1(D2)})/-e.z,x=p.x+e.x*t,y=e.y*t;float h=abs(x)<${f1(H2)}?hAt(x).r:-1.;if(y<h+.2){float d=max(h-y,0.);vec3 s=gd(textureLod(strata,vec2(x*.108,1.-min(d+.35,9.)*.104),2.).rgb,gSoil)*1.05;s=mix(gd(textureLod(turf,vec2(x,y)*.42,3.).rgb,gTurf)*1.2,s,smoothstep(.1,1.2,d));c=mix(c,s*vec3(.80,.82,.86),smoothstep(h+.2,h-.7,y)*smoothstep(${f1(H2)},${f1(H2-.6)},abs(x))*.92);}}
  float fr=.22+.78*pow(1.-clamp(-v.y,0.,1.),4.);vec3 deep=mix(vec3(.020,.085,.095),vec3(.05,.16,.15),ns(p*.08));c=mix(deep,c,clamp(fr+.12,0.,1.));
  c+=SUNC*pow(max(dot(e,normalize(vec3(-.5,.42,-.75))),0.),90.)*.5;c+=vec3(1.,.8,.55)*smoothstep(.80,.97,ns(q*vec2(1.,2.4)+vec2(uT*.4,uT*1.1)))*.10*fl;
  // 절벽 발치의 물거품
  vec2 b=max(abs(p)-vec2(${f1(H2)},${f1(D2)}),0.);float l=length(b);if(l<1.6&&l>0.){float f=smoothstep(.9,.0,l+ns(p*2.3+uT*.3)*.8-.2)*(.5+.5*sin(l*9.-uT*1.8+ns(p*1.5)*5.));c=mix(c,vec3(.95,.86,.74),f*.55);c*=mix(.72,1.,smoothstep(0.,1.4,l));}
  if(gWater.a>0.){float q=fbm(p*vec2(.22,.5)+vec2(uT*.06,uT*.03)),k=smoothstep(.40,.62,q);c=mix(c,gWater.rgb*(gWater.a>.9?.18+1.5*k:.75+.5*q),gWater.a);}
  c=mix(c,MIST*1.02,smoothstep(-6.,-95.,p.y)*.92);
  gl_FragColor=vec4(tone(c),1.);${OUT}}`,{},{sky:{value:tex.sky},strata:{value:tex.strata},turf:{value:tex.turf},hmap:{value:none},uCam:{value:V()}});
  add(new THREE.PlaneGeometry(1600,520).rotateX(-PI/2).translate(0,0,-60),wm,4);
  // 먼 산, 안개, 궁성이 선 절벽: 한 번에 그린다. 0 먼 산 1 궁성 2 안개
  const L=[],lay=(k,x,y,z,w,h,f=1,a=1)=>L.push([x,y,z,k,w,h,f,a]);
  for(let i=-3;i<=3;i++)lay(0,i*188-30,-6,-250,188,79,i%2?-1:1,.80);lay(2,0,-9,-215,900,46,1,.95);
  for(const[x,f,z]of[[-262,1,-150],[262,-1,-150],[-132,-1,-140],[132,-1,-138],[6,1,-120]])lay(1,x,-7,z,118,49,f,1);lay(2,0,-7,-100,620,24,1,.95);lay(2,40,-5,-62,460,13,-1,.7);
  const lg=quadI(L.length,[['iP',L.flatMap(e=>e.slice(0,4)),4],['iA',L.flatMap(e=>e.slice(4)),4]]);
  add(lg,M(`attribute vec4 iP,iA;varying vec2 vU;varying vec4 vA;varying vec3 vP;void main(){vU=uv;vA=vec4(iP.w,iA.z,iA.w,iA.x/iA.y);vP=vec3(iP.x+position.x*iA.x,iP.y+uv.y*iA.y,iP.z);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(vP,1.);}`,
`uniform sampler2D map;varying vec2 vU;varying vec4 vA;varying vec3 vP;void main(){vec4 t;vec2 uu=vec2(vA.y<0.?1.-vU.x:vU.x,mix(.502,.998,vU.y)-(vA.x<.5?0.:.5));vec4 tx=texture2D(map,uu);if(vA.x>1.5){vec2 q=vec2(vP.x*.018+vA.y*3.+uT*.010*vA.y,vP.y*.055);float n=fbm(q+vec2(0.,uT*.006));float a=smoothstep(.0,.45,vU.y)*smoothstep(1.,.12,vU.y+(n-.5)*1.1)*smoothstep(0.,.1,min(vU.x,1.-vU.x));t=vec4(mix(MIST,MIST*1.3+.02,n)*1.02,a*vA.z);}
  else{vec3 c=gd(tx.rgb*tx.rgb*.55+tx.rgb*.55,gSky);
    if(vA.x<.5){c=mix(c,(MIST+SKYC)*.5,.50);c=mix(c,MIST,smoothstep(.55,.1,vU.y)*.75);}else{c=mix(c*vec3(1.08,1.,.92),MIST*.95,.30+smoothstep(.55,.06,vU.y)*.62);}t=vec4(c,tx.a*smoothstep(.0,.12,vU.y));if(vA.x>.5)t.a*=smoothstep(.0,.05,min(vU.x,1.-vU.x));}
  if(t.a<.004)discard;gl_FragColor=vec4(tone(t.rgb),t.a);${PM}}`,PRE,{map:{value:tex.land}}),-4);
  // 물 위의 섬·배·갈대와 물에 비친 모습
  const C=[],isl=(c,x,z,h,t=1,hz=0,dr=0)=>{C.push({c,x,z,h,t,hz,dr,r:1});C.push({c,x,z,h,t,hz,dr,r:0})};
  isl(8,-34,-58,17,.95,.42);isl(8,58,-70,20,.9,.5);isl(6,-11,-44,11,1,.28);isl(7,24,-34,7,1,.2,1);isl(8,30,-26,9,.95,.14);isl(6,-62,-30,13,1,.2);isl(8,-29.5,-9,8.5,.95,.05);isl(8,31.5,-6,7.5,.9,.04);
  isl(4,-27,5,2.1,.9);isl(9,-25.6,6.5,2.6,.95);isl(7,-9,14,3.8,.95,.06,-.6);isl(4,27.5,6,2.6,.9);isl(9,26,8,2.8,.95);isl(9,28.2,8.4,2.3,.9);isl(8,-40,16,9,.85);isl(9,-15.5,27,3,.9);isl(4,-18.5,26,2.4,.85);isl(9,17.5,24,2.8,.9);isl(4,20,23,2,.85);
  C.sort((a,b)=>a.z-b.z||b.r-a.r);
  const cg=quadI(C.length,[['iP',C.flatMap(k=>[k.x,k.z,k.c,k.r]),4],['iA',C.flatMap(k=>[k.h*ASP[k.c],k.h,k.hz,k.dr]),4],['iT',C.map(k=>k.t),1]]);
  add(cg,M(cellUV+`uniform vec3 uCam;attribute vec4 iP,iA;attribute float iT;varying vec2 vU,vQ,vL;varying vec3 vI;void main(){vQ=uv;vI=vec3(iP.w,iA.z,iT);float x=iP.x+(abs(iA.w)>.01?mod(uT*.35*iA.w+30.,60.)-30.:0.),b=abs(iA.w)>.01?sin(uT*.9+iP.x)*.10:0.,y=uv.y*iA.y-(iP.z>8.5?.1:.06)*1.5+b;vec3 p=vec3(x+position.x*iA.x+(iP.z>8.5&&iP.z<9.5?sin(uT*1.2+iP.x)*.05*iA.y*uv.y*uv.y:0.),iP.w>.5?-y-.1:y,iP.y);vL=p.xy;vU=cell(iP.z,uv);if(iP.w>.5){p=uCam+(p-uCam)*(uCam.y/max(uCam.y-p.y,.01));p.y=.03;}gl_Position=iP.z>6.5&&iP.z<7.5&&gWater.a>.5?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`,
`uniform sampler2D map;varying vec2 vU,vQ,vL;varying vec3 vI;void main(){vec2 u=vU;float y=vQ.y;if(vI.x>.5)u.x+=(ns(vec2(vL.x*.8,vL.y*5.+uT*1.6))-.5)*.016*(.3+y);vec4 t=texture2D(map,u);if(vI.x<.5&&vL.y<0.)discard;vec3 c=gd(t.rgb*t.rgb*.35+t.rgb*.72,gCard);c=mix(c*vI.z,MIST,min(vI.y+(1.-smoothstep(.0,.30,y))*vI.y*1.1,.9));
  if(vI.x>.5){t.a*=(1.-smoothstep(.15,.85,y))*.62;c*=vec3(.66,.74,.80);}if(t.a<.01)discard;gl_FragColor=vec4(tone(c),t.a);${PM}}`,PRE,{map:{value:tex.cards},uCam:wm.uniforms.uCam}),-3);
  const base=model('base');base.frustumCulled=false;base.visible=false;group.add(base);
  // 포탄·상자·빛의 셰이더를 첫 화면에서 미리 만들어 첫 발에 멈칫하지 않게 한다
  const warm=[model('shell0'),glow(true),glow(false)];for(const m of warm){m.visible=true;m.frustumCulled=false;m.scale.setScalar(1e-5);group.add(m);m.onAfterRender=()=>{m.userData.ok=true}}
  const Q=new THREE.Quaternion(),T=V(),S=V(),F=V();
  return{group,light,setMini(b){U.uMini.value=b?1:0;far.visible=!b;base.visible=!!b;terrains.forEach(miniBlend)},
    update(dt,time,camera){if(warm.length&&warm[0].userData.ok)for(const m of warm.splice(0)){m.removeFromParent();m.material.dispose();if(m.geometry!==geo.shell0)m.geometry.dispose()}U.uT.value=time%3600;wm.uniforms.hmap.value=heightTex||none;group.updateWorldMatrix(true,false);camera.updateWorldMatrix(true,false);group.matrixWorld.decompose(T,Q,S);U.uS.value=S.x;U.uSun.value.copy(SUN).applyQuaternion(Q);U.uUp.value.set(0,1,0).applyQuaternion(Q);
      const e=camera.matrixWorld.elements;F.set(-e[8],-e[9],-e[10]);S.crossVectors(F,U.uUp.value);if(S.lengthSq()<1e-4)S.set(e[0],e[1],e[2]);U.uRt.value.copy(S.normalize());U.uBu.value.crossVectors(S,F).normalize();
      group.worldToLocal(wm.uniforms.uCam.value.setFromMatrixPosition(camera.matrixWorld))},
    dispose(){const keep=new Set(Object.values(geo));group.traverse(m=>{if(m.isMesh){m.material.dispose();if(!keep.has(m.geometry))m.geometry.dispose()}});none.dispose();group.removeFromParent();light.removeFromParent()}}}

// ---------- 포탄과 상자 ----------
export function makeShell(kind=0){const g=new THREE.Group(),m=model('shell'+kind),s={o:g,w:[.4,.6,.3][kind],k:.6};m.frustumCulled=false;g.add(m);g.addEventListener('removed',()=>casters.delete(s));g.addEventListener('added',()=>casters.add(s));return g}
export function makeCrate(kind=0){
  const group=new THREE.Group(),sway=new THREE.Group(),m=model('crate'+kind),c=model('chute'),b=glow(true),s={o:group,w:.95,k:1};c.material.uniforms.uTint.value.set(['#b32a20','#5b35a8','#1f9166'][kind]);sway.add(m,c);group.add(sway,b);c.visible=false;
  group.addEventListener('removed',()=>casters.delete(s));group.addEventListener('added',()=>casters.add(s));
  {const u=b.material.uniforms;u.uCol.value.setRGB(...[[1.5,.34,.16],[.86,.44,1.6],[.20,1.35,.72]][kind]);u.uSz.value.set(1.9,5.2);u.uAt.value.set(0,.02,-.5);u.uA.value=.36;b.visible=true}const ph=Math.random()*6;let on=false,k=0,ld=0;
  return{group,chute(v){v=!!v;if(on&&!v)ld=1;on=v;c.visible=v},update(dt,time=0){k+=((on?1:0)-k)*(1-Math.exp(-dt*9));ld*=Math.exp(-dt*6);sway.rotation.z=Math.sin(time*1.7+ph)*.13*k;sway.rotation.y=Math.sin(time*.6+ph)*.35*k;const q=1-Math.sin(ld*9)*.16*ld;sway.scale.set(2-q,q,2-q);b.visible=!on},
    dispose(){casters.delete(s);for(const x of[m,c,b])x.material.dispose();b.geometry.dispose();group.removeFromParent()}}}

// ---------- 효과: 모든 입자를 한 번에 그린다 ----------
// 칸: 0~3 불덩이 4~7 연기 8,9 흙 튀김 10 포구 불길 11 먼지 고리 12 빛 13 흙덩이 14 불티
export function makeFx(){
  const MAX=850,L=[[],[],[],[]],A={iP:new Float32Array(MAX*4),iA:new Float32Array(MAX*4),iC:new Float32Array(MAX*4)},g=quadI(0,[['iP',A.iP,4],['iA',A.iA,4],['iC',A.iC,4]]);for(const k in A)g.attributes[k].setUsage(THREE.DynamicDrawUsage);
  const m=new THREE.Mesh(g,M(`attribute vec4 iP,iA,iC;varying vec2 vU,vQ;varying vec4 vC;varying float vK,vA;void main(){vQ=uv-.5;vC=iC;vK=iA.z;vA=iA.w;float q0=min(iA.z,11.);vU=vec2(mod(q0,4.)+mix(.01,.99,uv.x),2.-floor(q0/4.)+mix(.01,.99,uv.y))/vec2(4.,3.);
  vec4 w=modelMatrix*vec4(iP.xyz,1.);float a=iA.y,c=cos(a),s=sin(a);vec2 q=mat2(c,s,-s,c)*(vQ*(iA.z>13.5?vec2(2.6,.5):vec2(1.)));w.xyz+=(uRt*q.x+uBu*q.y)*iA.x*uS;gl_Position=projectionMatrix*viewMatrix*w;}`,
`uniform sampler2D map;varying vec2 vU,vQ;varying vec4 vC;varying float vK,vA;void main(){vec4 c,t=texture2D(map,vU);float r=length(vQ)*2.;
  if(vK<11.5){float a=t.a*smoothstep((1.-vA)*.45,(1.-vA)*.45+.6,t.a)*min(1.,vA*1.5);vec3 k=t.rgb;if(vK<3.5||vK>9.5&&vK<10.5){float l=(k.r*.45+k.g*.45+k.b*.25)*(.35+.65*t.a)*(.45+.75*min(1.,vA*1.3));k=vec3(smoothstep(.02,.42,l)*1.5,smoothstep(.16,.86,l)*1.15,smoothstep(.55,1.15,l)*.85)+vec3(.035,.012,.008);}else if(vK<7.5)k=mix(k*k,k,.35)*1.15;c=vec4(k*vC.rgb,a);}
  else if(vK<12.5)c=vec4(vC.rgb*1.3,pow(max(0.,1.-r),2.2)*vA);
  else if(vK<13.5){if(r>.72+.28*ns(vQ*5.+vC.r*40.))discard;c=vec4(vC.rgb*(.55+.9*smoothstep(-.5,.5,vQ.y-vQ.x)),min(1.,vA*3.));}
  else{float k=pow(max(0.,1.-r),1.3);c=vec4(vC.rgb*(1.+k),k*vA);}
  if(c.a<.004)discard;c.rgb=tone(c.rgb);gl_FragColor=c;
  #include <colorspace_fragment>
  gl_FragColor.rgb*=gl_FragColor.a;gl_FragColor.a*=1.-vC.a;}`,PRE,{map:{value:tex.fx}}));m.frustumCulled=false;m.renderOrder=8;let hot=false;m.onAfterRender=()=>{hot=true};
  const group=new THREE.Group();group.add(m);let flash=0;const fp=V(),w=V(),CAP=[430,150,110,160];
  // 층: 0 연기 1 흙 2 불 3 빛·불티
  const P=(l,e)=>{const q=L[l];if(q.length>=CAP[l])q.shift();q.push({t:0,z:0,vx:0,vy:0,r:0,vr:0,g:0,dr:0,s1:e.s,c:[1,1,1],ad:0,o:1,d:0,...e})};
  const boom=(x,y,r=2.2)=>{const k=r/2.2,z=.9;flash=Math.max(flash,.9+.4*k);fp.set(x,y+.6,1.6);
    P(3,{x,y,z:2,k:12,s:r*2.2,s1:r*5.2,l:.20,c:[1.6,1.15,.62],ad:1});P(3,{x,y,z:1.6,k:12,s:r*5,s1:r*3.4,l:.55,c:[1.2,.42,.10],ad:1,o:.55});
    P(1,{x,y,z:1.7,k:11,s:r*.9,s1:r*3.5,l:.42,c:[1.15,1.0,.85],o:.85});
    for(let i=0;i<3;i++)P(1,{x:x+R(r*.5),y:y+r*(.55+.25*i),z:z+R(1),k:8+i%2,s:r*(1.3+.4*i),s1:r*(2.5+.5*i),vy:r*1.1,l:.65+.18*i,r:R(.7),c:[1.15,.95,.78]});
    for(let i=0;i<7;i++){const a=Math.random()*6.3,d=Math.sqrt(Math.random())*r*.42;P(2,{x:x+Math.cos(a)*d,y:y+Math.sin(a)*d*.8+.15*r,z:z+R(1.4),vx:Math.cos(a)*r*1.4,vy:Math.sin(a)*r+r*1.1,k:[0,1,3][i%3],s:r*(.7+Math.random()*.4),s1:r*(1.5+Math.random()*.7),l:.34+Math.random()*.34,d:i*.016,r:a,vr:R(2.4),c:[1.12,1,1],ad:.3,dr:2.5})}
    for(let i=0;i<11;i++){const a=Math.random()*PI,d=Math.random()*r*.6,q=.42+Math.random()*.34;P(0,{x:x+Math.cos(a)*d,y:y+Math.sin(a)*d*.7,z:R(2.4)+.3,vx:Math.cos(a)*r*1.5+R(.6),vy:Math.sin(a)*r*1.1+1.1,k:4+i%4,s:r*.6,s1:r*(1.5+Math.random()*.9),l:.95+Math.random()*.95,d:.05+i*.018,r:Math.random()*6.3,vr:R(1.1),c:i%3?[q*1.25,q*1.10,q*.98]:[q*1.9,q*1.5,q*1.15],o:.74,dr:2.6,g:-.5})}
    const n=Math.round(13*Math.min(1.7,k));for(let i=0;i<n;i++){const a=PI*(.12+.76*Math.random()),v=(4.5+Math.random()*7)*Math.sqrt(k),q=Math.random();P(1,{x:x+R(r*.6),y:y+R(.5),z:1+R(2.5),vx:Math.cos(a)*v,vy:Math.sin(a)*v+2,k:13,s:(.10+Math.random()*.24)*Math.sqrt(k),l:.8+Math.random()*.6,r:Math.random()*6,vr:R(14),g:15,c:q<.35?[.30,.28,.26]:q<.8?[.26,.13,.065]:[.13,.07,.04]})}
    for(let i=0;i<n;i++){const a=PI*(.02+.96*Math.random()),v=(7+Math.random()*11)*Math.sqrt(k);P(3,{x,y,z:1.2+R(2),vx:Math.cos(a)*v,vy:Math.sin(a)*v,k:14,s:.14+Math.random()*.14,s1:.04,l:.35+Math.random()*.5,g:9,dr:1.6,al:1,c:[1.8,.85,.22],ad:1})}};
  const muzzle=(x,y,a=0)=>{const c=Math.cos(a),s=Math.sin(a);flash=Math.max(flash,.45);fp.set(x+c*.6,y+s*.6,1.2);P(2,{x:x+c*.95,y:y+s*.95,z:.35,k:10,s:1.5,s1:2.7,l:.17,r:a,c:[1.4,1.2,1],ad:.6});P(2,{x:x+c*.4,y:y+s*.4,z:.4,k:1,s:.7,s1:1.5,l:.2,r:a,c:[1.3,1.1,.9],ad:.6});P(3,{x:x+c*.4,y:y+s*.4,z:.6,k:12,s:3.2,s1:1.5,l:.18,c:[1.6,1,.45],ad:1});
    P(1,{x:x+c*.2,y:y+s*.2,z:.3,k:11,s:.5,s1:1.9,l:.3,c:[1,.92,.8],o:.6});
    for(let i=0;i<9;i++){const v=1.5+i*.75;P(0,{x:x+c*.2,y:y+s*.2,z:.2+R(.5),vx:c*v+R(1),vy:s*v+R(1)+.3,k:4+i%4,s:.35,s1:1.0+Math.random()*.7,l:.6+Math.random()*.6,r:Math.random()*6.3,vr:R(1.4),c:[.82,.74,.66],o:.62,dr:3.2,g:-.5})}for(let i=0;i<7;i++)P(3,{x,y,z:.3,vx:c*(8+Math.random()*9)+R(5),vy:s*(8+Math.random()*9)+R(5),k:14,s:.13,s1:.03,l:.2+Math.random()*.25,g:6,dr:2,al:1,c:[1.8,.95,.3],ad:1})};
  return{group,boom,muzzle,
    trail(x,y){P(0,{x:x+R(.06),y:y+R(.06),z:R(.1),vx:R(.25),vy:.15+R(.2),k:4+(Math.random()*4|0),s:.34,s1:1.05,l:.6+Math.random()*.3,r:Math.random()*6.3,vr:R(1),c:[.92,.85,.78],o:.6});if(Math.random()<.6)P(3,{x,y,z:.05,vx:R(.8),vy:R(.8),k:12,s:.42,s1:.1,l:.16,c:[1.6,.62,.15],ad:1,o:.8})},
    dust(x,y){if(Math.random()<.45)P(0,{x:x+R(1.5),y:y+.12,z:.75+R(.6),vx:R(1.2),vy:.45+Math.random()*.5,k:4+(Math.random()*4|0),s:.3,s1:1.05,l:.5+Math.random()*.35,r:Math.random()*6.3,vr:R(1.5),c:[.86,.66,.44],o:.5,dr:1.5})},
    spark(x,y){flash=Math.max(flash,.35);fp.set(x,y,1.5);P(3,{x,y,z:1,k:12,s:1.7,s1:.6,l:.2,c:[1.6,1.1,.5],ad:1});P(1,{x,y,z:1,k:11,s:.4,s1:2.1,l:.28,c:[1.1,1,.85],o:.7});for(let i=0;i<14;i++){const a=Math.random()*6.3,v=4+Math.random()*8;P(3,{x,y,z:.9,vx:Math.cos(a)*v,vy:Math.sin(a)*v+2,k:14,s:.13+Math.random()*.1,s1:.03,l:.25+Math.random()*.35,g:12,dr:1.5,al:1,c:[1.8,1.1,.4],ad:1})}},
    // 덤: 부서진 수레에서 피어오르는 연기. 원하면 매 프레임 부른다
    smolder(x,y){if(Math.random()<.16)P(0,{x:x+R(.9),y:y+R(.3),z:.3+R(.5),vx:.25+R(.3),vy:1.1+Math.random()*.6,k:4+(Math.random()*4|0),s:.4,s1:1.7,l:1.5+Math.random()*.7,r:Math.random()*6.3,vr:R(.8),c:[.15,.135,.13],o:.6})},
    update(dt){dt=Math.min(dt,.05);flash*=Math.exp(-dt*9);group.updateWorldMatrix(true,false);w.copy(fp).applyMatrix4(group.matrixWorld);U.uBoom.value.set(w.x,w.y,w.z,flash<.01?0:flash);let n=0;
      for(let l=0;l<4;l++){const q=L[l];let j=0;for(let i=0;i<q.length;i++){const e=q[i];e.t+=dt;if(e.t-e.d>=e.l)continue;q[j++]=e;if(e.t<e.d||n>=MAX)continue;const f=Math.exp(-e.dr*dt);e.vx*=f;e.vy=e.vy*f-e.g*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.r+=e.vr*dt;const k=(e.t-e.d)/e.l,z=1-(1-k)**2.4,s=e.s+(e.s1-e.s)*z,o=e.k===13?Math.min(1,(1-k)*4):e.k<12?e.o*Math.min(1,(1-k)*(e.k>3&&e.k<8?1.15:1.5))*Math.min(1,k*14+.35):e.o*(1-k)**1.3,b=n*4;
          A.iP[b]=e.x;A.iP[b+1]=e.y;A.iP[b+2]=e.z;A.iA[b]=s;A.iA[b+1]=e.al?Math.atan2(e.vy,e.vx):e.r;A.iA[b+2]=e.k;A.iA[b+3]=o;A.iC[b]=e.c[0];A.iC[b+1]=e.c[1];A.iC[b+2]=e.c[2];A.iC[b+3]=e.ad;n++}q.length=j}
      g.instanceCount=Math.max(n,hot?0:1);m.visible=n>0||!hot;if(n)for(const k in A){const t=g.attributes[k];t.clearUpdateRanges();t.addUpdateRange(0,n*4);t.needsUpdate=true}},
    clear(){for(const q of L)q.length=0;g.instanceCount=0;m.visible=false;flash=0;U.uBoom.value.w=0},dispose(){g.dispose();m.material.dispose();group.removeFromParent()}}}

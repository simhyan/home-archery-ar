// 화면: 빛, 그림자, 하늘, 안개, 재질, 마무리 효과
import * as THREE from 'three';
import {capPR,onQuality} from './gq.js';
export {THREE};
export const PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
export let TOUCH=matchMedia('(pointer:coarse)').matches||matchMedia('(any-pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches||/[?&]touch/.test(location.search);
export const setTouch=()=>{if(!TOUCH){TOUCH=true;document.documentElement.classList.add('tch');resize()}};
export const renderer=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:false,powerPreference:'high-performance'});
renderer.toneMapping=THREE.AgXToneMapping;renderer.toneMappingExposure=1.42;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.info.autoReset=false;
/* 큰 그림(2배 무늬, 큰 그림자)을 써도 되는 기기인지. 주소 끝에 ?hi ?lo로 바꿔 볼 수 있다 */
let wasLost=false;try{wasLost=!!sessionStorage.dnLo}catch(e){}
/* 큰 그림 때문에 그래픽이 끊기면(메모리 부족) 작은 그림으로 다시 연다 */
renderer.domElement.addEventListener('webglcontextlost',()=>{if(HI&&!wasLost){try{sessionStorage.dnLo=1}catch(e){return}location.reload()}});
const GQ0=(()=>{try{return localStorage.gq}catch(e){}})();export const HI=!wasLost&&!(TOUCH&&GQ0=='480')&&!/[?&]lo\b/.test(location.search)&&(/[?&]hi\b/.test(location.search)||renderer.capabilities.maxTextureSize>=8192&&(navigator.deviceMemory||4)>=8);
/* a/2k 폴더에 큰 것이 있는 그림. 휴대폰은 메모리를 아끼려고 올록볼록(_n)은 작은 것을 쓴다 */
const BIG=new Set(['skyp.webp','grass_c.webp','conc_c.webp',...['taxi','sedan','suv','mini','truck','van','asphalt','paver','brick','stucco','tile'].flatMap(n=>[n+'_c.webp',n+'_n.webp']),'Police_Male_01_ec.webp','Police_Male_03_ec.webp',...['Business_Female_01','Business_Male_02','Female_Adult_03','Female_Adult_05','Female_Adult_08','Female_Adult_12','Female_Adult_14','Male_Adult_02','Male_Adult_07','Male_Adult_08','Male_Adult_09','Male_Adult_10','Male_Adult_13','Male_Adult_20','Police_Male_01','Police_Male_03'].flatMap(n=>[n+'_bc.webp',n+'_hc.webp'])]);
export const MID=TOUCH&&GQ0=='720',NEAR=/^(asphalt|paver|brick|conc|grass|tile)_c|_hc/,big=f=>HI&&BIG.has(f)&&!(TOUCH&&f.endsWith('_n.webp'))&&(!MID||NEAR.test(f))?'2k/'+f:f;
export const scene=new THREE.Scene();
export const camera=new THREE.PerspectiveCamera(58,1,.2,1600);
/* 한낮이 조금 지난 때: 해 높이 41도 */
export const sunDir=new THREE.Vector3(.887,.81,.271).normalize();
export const time={value:0};
/* 시간과 날씨가 바꾸는 값. wx: 밤, 젖음, 구름, 바람 */
export const WX={wx:{value:new THREE.Vector4()},wxA:{value:new THREE.Vector3(1,1,1)},hzA:{value:new THREE.Vector3(.40,.58,.86)},hzB:{value:new THREE.Vector3(1.05,.95,.80)},fgK:{value:1},dk:{value:1},lampT:{value:null},hlP:{value:new THREE.Vector4()},hlD:{value:new THREE.Vector3(0,0,1)}};
{const t=new THREE.DataTexture(new Uint8Array(4),1,1);t.needsUpdate=true;WX.lampT.value=t}
/* 빛을 안 받는 재질: 밤에는 색을 어둡게 한다 */
export const dimMats=[],dim=(m,min=.06)=>{dimMats.push({m,c:m.color.clone(),min});return m};

/* 두 장의 그림자: 움직이지 않는 것은 한 번만, 움직이는 것은 매번 */
{const k='vDirectionalShadowCoord[ i ] ) : 1.0;',c=THREE.ShaderChunk.lights_fragment_begin;if(!c.includes(k))console.warn('그림자 연결 자리를 찾지 못함');
 THREE.ShaderChunk.lights_fragment_begin=c.replace(k,k+`
 #if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
 directLight.color *= receiveShadow ? getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowIntensity,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]) : 1.0;
 #endif`)}
export const STATIC=1,MOVING=2;
function sunLight(sx,sy,half,k,layer,I){const l=new THREE.DirectionalLight(0xffe3bd,I);l.castShadow=true;l.shadow.mapSize.set(sx,sy);Object.assign(l.shadow.camera,{left:-half,right:half,top:half*k,bottom:-half*k,near:1,far:760});l.shadow.camera.layers.set(layer);l.shadow.normalBias=.05;l.shadow.bias=-.0004;l.shadow.radius=1.9;scene.add(l,l.target);
 /* three가 만드는 그림자 판에는 안 쓰는 색(네 바이트)이 붙는다. 한 바이트 색과 16비트 깊이로 직접 만든다 */
 const m=l.shadow.map=new THREE.WebGLRenderTarget(sx,sy,{format:THREE.RedFormat,generateMipmaps:false}),d=m.depthTexture=new THREE.DepthTexture(sx,sy,THREE.UnsignedShortType);d.format=THREE.DepthFormat;d.compareFunction=THREE.LessEqualCompare;d.minFilter=d.magFilter=THREE.LinearFilter;l.shadow.camera.updateProjectionMatrix();return l}
export const SK={x:314,z:396,s:600};
export const sunS=sunLight(HI?TOUCH?6144:8192:4096,HI&&!TOUCH?6144:4096,214,.8,STATIC,7.4),sunD=sunLight(HI?2048:1024,HI?2048:1024,27,1,MOVING,0);
sunS.position.copy(sunDir).multiplyScalar(380);sunS.shadow.autoUpdate=false;sunS.shadow.normalBias=.17;sunS.shadow.bias=-.00025;
export const refreshStatic=()=>{sunS.shadow.needsUpdate=true},staticDirty=()=>sunS.shadow.needsUpdate&&sunS.target.position;
/* 섬으로 가면 움직이지 않는 그림자를 섬에 맞춰 다시 굽는다 */
let sunX=0,sunZ=0;export function sunAt(x,z=0){const isl=sunX==560?x>315:x>335,n=isl?560:sunX==-130?x<-45?-130:0:x<-105?-130:0,m=isl?0:Math.abs(z-sunZ)>75||sunX==560?clamp(Math.round(z/90)*90,-630,0):sunZ;if(n==sunX&&m==sunZ)return;sunX=n;sunZ=m;sunS.target.position.set(n,0,m);sunS.position.copy(sunDir).multiplyScalar(380);sunS.position.x+=n;sunS.position.z+=m;refreshStatic()}
/* 해가 움직이면 그림자를 다시 굽는다 */
export function sunMove(d){sunDir.copy(d).normalize();sunS.position.copy(sunDir).multiplyScalar(380).add(sunS.target.position);refreshStatic()}
scene.add(new THREE.HemisphereLight(0xa9c6ee,0x8a7660,.5));

/* 셰이더에서 같이 쓰는 함수 */
export const GLSL=`uniform vec4 wx;uniform vec3 wxA,hzA,hzB;uniform float fgK,dk;
float rstep(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.3+vn(p*4.1+3.)*.2;}
vec3 haze(vec3 d,vec3 s){float a=max(dot(normalize(d),s),0.);return mix(hzA,hzB,pow(a,4.)*.7);}
float fogK(vec3 d,float y){float L=length(d);return 1.-exp(-L*(.00012+.00072*exp(-max(y,0.)*.018))*fgK);}`;
const skyT={value:null};
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{s:{value:sunDir.clone()},t:skyT,ro:{value:0},nt:{value:0},oc:{value:0},fl:{value:0},lm:{value:1},dus:{value:0},drift:{value:0},...WX},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 s;uniform sampler2D t;uniform float ro,nt,oc,fl,lm,dus,drift;${GLSL}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);float u=atan(v.z,v.x)*.1591549+ro+drift;float el=asin(y)*57.29578;el=el<22.?el*2.209:48.6+(el-22.)*.609;vec2 g=vec2(u,clamp(el/90.,.004,.996));float f=fwidth(g.x);vec3 c=f>.5?textureLod(t,g,0.).rgb:texture2D(t,g).rgb;float l=dot(c,vec3(.333));float sn=max(dot(v,s),0.),cl=smoothstep(.16,.62,l)*rstep(.62,.3,(c.b-c.r)/(c.b+.01));vec3 sk=mix(vec3(.02,.115,.50),vec3(.22,.43,.80),exp(-y*3.6));sk=mix(sk,vec3(.95,.90,.80),pow(sn,7.)*.45);vec3 lit=mix(vec3(1.25,1.24,1.26),vec3(1.9,1.75,1.5),pow(sn,3.));c=mix(sk,lit*(.34+1.05*smoothstep(.25,.95,l)),cl);
 /* 노을: 해 쪽 하늘과 구름이 물든다 */
 c*=mix(vec3(1.),mix(vec3(.62,.56,.80),vec3(1.5,.74,.42),pow(sn,1.6)*exp(-y*1.4)),dus*.85);c*=mix(1.,lm,.92);
 /* 밤: 별과 달 */if(nt>.01){vec3 q=v*90.;vec3 id=floor(q),f3=fract(q)-.5;float h=h21(id.xy+id.z*17.3),tw=.7+.3*sin(h*90.+dk*0.+drift*900.*h);float st=step(.972,h)*rstep(.17,.03,length(f3+(vec3(h21(id.yz),h21(id.zx),h21(id.xy+3.))-.5)*.4))*tw;c=mix(c,vec3(.006,.011,.030)+vec3(.012,.018,.035)*cl*l,nt);c+=vec3(.8,.9,1.1)*st*nt*(1.-cl*.9)*smoothstep(.03,.25,y);vec3 md=normalize(vec3(-.446,.743,.499));float m=dot(v,md);c+=nt*(vec3(1.7,1.75,1.8)*smoothstep(.99955,.9997,m)*(.7+.4*vn(v.xy*140.))+vec3(.10,.13,.2)*pow(max(m,0.),260.));}
 /* 흐린 하늘: 천천히 흐르는 두꺼운 구름 */if(oc>.01){vec2 p=v.xz/(y+.13)*.55+drift*vec2(60.,25.);float n=fbm(p)*.6+fbm(p*2.7+3.)*.4;vec3 g=mix(vec3(.30,.33,.38),vec3(.80,.83,.87),smoothstep(.28,.72,n)*(1.-.45*wx.w));g=g*mix(lm,.035,nt)+vec3(.05,.032,.018)*nt+fl*vec3(.7,.75,.9)*(.4+n);c=mix(c,g,oc*smoothstep(1.-oc-.25,1.-oc+.25,n*.9+oc*.35));}
 c=mix(c,haze(v,s),exp(-y*mix(8.,2.6,clamp((fgK-1.)/9.,0.,1.)))*.85);float a=max(dot(v,s),0.);c+=mix(vec3(1.,.9,.72),vec3(1.,.5,.2),dus)*(1.-oc)*step(-.06,s.y)*(smoothstep(.9993,.9998,a)*26.+pow(a,420.)*3.+pow(a,28.)*.55);gl_FragColor=vec4(c,1.);}`});
export const skyU=skyMat.uniforms;
export const sky=new THREE.Mesh(new THREE.SphereGeometry(1300,32,20),skyMat);sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);

/* 공통 재질: 하늘이 얼마나 보이는지(그늘), 안개, 세계 좌표 */
export const skyVol={value:null};
export function std(o={}){const{glsl={},uni={},key='',...p}=o;const m=new(p.clearcoat?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial)({roughness:.85,metalness:0,...p});m.userData.uni=uni;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{skyVol,sunD_:{value:sunDir},tm:time},WX,uni);
  s.vertexShader='varying vec3 vW;\n'+(glsl.vhead||'')+'\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 q=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   q=instanceMatrix*q;
  #endif
  vW=(modelMatrix*q).xyz;}`).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(glsl.vert||''));
  let f=s.fragmentShader;const add=(k,c)=>{if(c)f=f.replace(`#include <${k}>`,`#include <${k}>\n${c}`)};
  add('color_fragment',glsl.color);add('roughnessmap_fragment',(glsl.rough||'')+`
  /* 비에 젖으면 어둡고 매끈해진다 */float wetU=0.;if(wx.y>.02&&vW.z<300.&&vW.y>-1.5){float uy=normalize(cross(dFdx(vW),dFdy(vW))).y;wetU=wx.y*mix(.45,1.,smoothstep(.3,.9,uy));float pu=smoothstep(.42,.62,fbm(vW.xz*.22+11.))*smoothstep(.95,.99,uy)*step(vW.y,.4);diffuseColor.rgb*=1.-wetU*mix(.30,.5,pu);roughnessFactor=mix(roughnessFactor,mix(.34,.05,pu),wetU*.85);wetU*=pu;}`);add('metalnessmap_fragment',glsl.metal);add('normal_fragment_maps',(glsl.normal||'')+`
  if(wetU>.02)normal=normalize(mix(normal,normalize(vNormal),wetU*.9));`);add('emissivemap_fragment',glsl.emis);add('lights_physical_fragment',glsl.phys);
  add('aomap_fragment',(glsl.ao||'')+`{vec3 wN=inverseTransformDirection(normal,viewMatrix),q=vW+wN*.9;if(vW.z>300.&&vW.y>-1.5&&vW.y<9.5){float up=clamp(wN.y*.5+.5,0.,1.);reflectedLight.directDiffuse=vec3(0.);reflectedLight.directSpecular=vec3(0.);reflectedLight.indirectDiffuse=diffuseColor.rgb*vec3(1.,.95,.86)*(.5+.55*up)*mix(.72,1.,smoothstep(0.,1.3,vW.y))*INK;reflectedLight.indirectSpecular*=.12;}else{float sk=texture(skyVol,vec3((q.x+${SK.x}.)/${SK.s}.,(q.z+${SK.z}.)/${SK.s}.,(pow(clamp(q.y,.2,55.)/56.,.625)*32.-.0)/32.)).r;if(vW.x>300.)sk=.96;float up=clamp(wN.y*.5+.5,0.,1.);sk=mix(sk*(.55+.75*up),sk,abs(wN.y));sk=mix(.1,1.,pow(sk,1.3));reflectedLight.indirectDiffuse*=sk;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.30,.25,.19)*(1.-up*.75)*(.25+.75*max(dot(normalize(wN.xz+1e-4),-normalize(sunD_.xz)),0.))*sk*.55;reflectedLight.indirectSpecular*=mix(smoothstep(.04,.8,sk),1.,mix(.12,.6,rstep(.2,.05,roughnessFactor)));}}`.replace('INK','1.05')+`
  if(vW.z<300.){reflectedLight.indirectDiffuse*=wxA;reflectedLight.indirectSpecular*=wxA;if(wx.x>.01){vec3 nn=inverseTransformDirection(normal,viewMatrix),lt=texture2D(lampT,(vW.xz+vec2(330.,400.))/vec2(1136.,600.)).rgb;lt*=lt;float gy=vW.x>300.?max(0.,vW.y-1.5):vW.y;reflectedLight.indirectDiffuse+=diffuseColor.rgb*lt*((1.-metalnessFactor*.75)*wx.x*3.*rstep(9.,2.6,gy)*mix(.38,1.,nn.y*.5+.5));}
   /* 내 차 전조등 */if(hlP.w>.01){vec3 l=hlP.xyz-vW;float D=length(l);l/=D;float cs=dot(-l,hlD);reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.93,.80)*(hlP.w*smoothstep(.84,.975,cs)*(.22+.78*max(dot(inverseTransformDirection(normal,viewMatrix),l),0.))/(1.+D*D*.012)*rstep(75.,30.,D));}}`);
  f=f.replace('#include <fog_fragment>',`{vec3 d=vW-cameraPosition;gl_FragColor.rgb=mix(gl_FragColor.rgb,haze(d,sunD_),fogK(d,vW.y)*.95);}`);
  /* 먼 배경은 z가 300을 넘어도 실내가 아니다 */if(glsl.far)f=f.replaceAll('vW.z>300.','false').replaceAll('vW.z<300.','true');
  s.fragmentShader=`varying vec3 vW;uniform highp sampler3D skyVol;uniform vec3 sunD_;uniform float tm;uniform sampler2D lampT;uniform vec4 hlP;uniform vec3 hlD;${GLSL}\n`+f.replace('void main() {',(glsl.head||'')+'\nvoid main() {')};
 m.customProgramCacheKey=()=>key;return m}

/* 그림 파일과 그린 그림 */
const TL=new THREE.TextureLoader();
export function tex(f,srgb=false,rep=true){const t=TL.load('a/'+big(f),()=>{sunS.shadow.needsUpdate=true});if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=16;return t}
/* 그린 그림은 그래픽 카드로 넘긴 뒤 원본 캔버스를 비운다 */
export const freeAfter=t=>{t.onUpdate=()=>{t.onUpdate=null;const c=t.image;setTimeout(()=>{c.width=c.height=1},0)};return t};
export function paintTex(w,h,draw,{srgb=true,rep=true}={}){const k=HI&&!MID?Math.min(2,4096/Math.max(w,h)):HI&&Math.max(w,h)<=512?2:1,c=document.createElement('canvas'),g=c.getContext('2d');c.width=Math.round(w*k);c.height=Math.round(h*k);g.scale(c.width/w,c.height/h);draw(g,w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return freeAfter(t)}

/* 건물 높이로 그늘 굽기 */
const fsq=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),fcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);fsq.frustumCulled=false;const fsc=new THREE.Scene();fsc.add(fsq);
function pass(mat,target,layer){fsq.material=mat;renderer.setRenderTarget(target,layer||0);renderer.render(fsc,fcam)}
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
/* 그늘 상자: 마을 전체를 덮는 정사각형 (왼쪽 위 -x,-z, 한 변 s) */
export function bakeSky(rects){const N=960,H=new Float32Array(N*N);for(const[x,z,w,d,h]of rects){const i0=Math.max(0,Math.round((x-w/2+SK.x)/SK.s*N)),i1=Math.min(N,Math.round((x+w/2+SK.x)/SK.s*N)),j0=Math.max(0,Math.round((z-d/2+SK.z)/SK.s*N)),j1=Math.min(N,Math.round((z+d/2+SK.z)/SK.s*N));for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)H[j*N+i]=Math.max(H[j*N+i],h)}
 const h=new THREE.DataTexture(H,N,N,THREE.RedFormat,THREE.FloatType);h.needsUpdate=true;
 const vol=new THREE.WebGL3DRenderTarget(280,280,32,{format:THREE.RedFormat,type:THREE.UnsignedByteType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 const m=new THREE.ShaderMaterial({uniforms:{h:{value:h},y:{value:0}},vertexShader:VS,fragmentShader:`varying vec2 v;uniform sampler2D h;uniform float y;void main(){float a=0.;for(int i=0;i<14;i++){float g=float(i)*.448799;vec2 d=vec2(cos(g),sin(g))/${SK.s}.;float m=0.,r=.7;for(int s=0;s<17;s++){m=max(m,(texture2D(h,v+d*r).r-y)/r);r*=1.28;}a+=1./(1.+m*m);}gl_FragColor=vec4(a/14.);}`,depthTest:false,toneMapped:false});
 for(let i=0;i<32;i++){m.uniforms.y.value=Math.pow((i+.5)/32,1.6)*56;pass(m,vol,i)}renderer.setRenderTarget(null);skyVol.value=vol.texture;h.dispose()}

/* 마무리: HDR 그림 → 빛 번짐 → 색 */
const gl=renderer.getContext(),F11=!!renderer.extensions.get('EXT_color_buffer_float');
const fmt=F11?{format:THREE.RGBFormat,type:THREE.UnsignedInt101111Type}:{type:THREE.HalfFloatType};
export const Q={scale:1,ms:4,bloom:1,shadowEvery:1,ao:1};let main,b1,b2,b3,ao,W=1,H=1;
const down=new THREE.ShaderMaterial({depthTest:false,toneMapped:false,uniforms:{t:{value:null},p:{value:new THREE.Vector2()},th:{value:0}},vertexShader:VS,fragmentShader:`varying vec2 v;uniform sampler2D t;uniform vec2 p;uniform float th;vec3 g(vec2 o){vec3 c=min(texture2D(t,v+o*p).rgb,vec3(16.));float l=max(c.r,max(c.g,c.b));return c*mix(1.,smoothstep(th,th*2.2+.001,l),step(.01,th));}void main(){vec3 c=g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1))+g(vec2(0,-1.8))+g(vec2(0,1.8))+g(vec2(-1.8,0))+g(vec2(1.8,0));gl_FragColor=vec4(c/8.,1.);}`});
/* 구석 그늘: 깊이 그림으로 물건이 맞닿은 곳을 어둡게 */
const LZ='float rstep(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}float lz(sampler2D z,vec2 q,vec2 nf){float d=texture2D(z,q).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}';
const aoM=new THREE.ShaderMaterial({depthTest:false,toneMapped:false,uniforms:{z:{value:null},nf:{value:new THREE.Vector2(.2,1600)},k:{value:new THREE.Vector2()},px:{value:new THREE.Vector2()}},vertexShader:VS,fragmentShader:`varying vec2 v;uniform highp sampler2D z;uniform vec2 nf,k,px;${LZ}
 vec3 P(vec2 q){return vec3((q*2.-1.)*k,-1.)*lz(z,q,nf);}
 void main(){vec3 p=P(v);float D=-p.z;if(D>90.){gl_FragColor=vec4(1.,1.,0.,1.);return;}
 vec3 r=P(v+vec2(px.x,0.))-p,l=p-P(v-vec2(px.x,0.)),u=P(v+vec2(0.,px.y))-p,b=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
 float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,a=0.;float R=clamp(.85/(D*k.y)*.5,px.y*3.,.11);
 for(int i=0;i<8;i++){float f=(float(i)+.6)/8.,t=g+float(i)*2.39996;vec2 q=v+vec2(cos(t)*px.x/px.y,sin(t))*R*f;vec3 s=P(q)-p;float L=length(s);a+=max(dot(n,s)/(L+1e-4)-.07-.0008*D,0.)*rstep(1.7,.3,L);}
 a=1.-a/8.*2.3;gl_FragColor=vec4(mix(clamp(a,0.,1.),1.,smoothstep(45.,90.,D)),min(D/90.,1.),0.,1.);}`});
const comp=new THREE.ShaderMaterial({depthTest:false,uniforms:{t:{value:null},a:{value:null},b:{value:null},c3:{value:null},ao:{value:null},ap:{value:new THREE.Vector2()},z:{value:null},nf:{value:new THREE.Vector2(.2,1600)},ak:{value:1},bl:{value:1},hurt:{value:0},kick:{value:0},wet:{value:0},tm:{value:0},rf:{value:0},sea:{value:0},kk:{value:new THREE.Vector2()},rs:{value:new THREE.Vector2()},ci:{value:new THREE.Matrix4()},vp:{value:new THREE.Matrix4()},cp:{value:new THREE.Vector3()}},vertexShader:VS,fragmentShader:`varying vec2 v;uniform sampler2D t,a,b,c3,ao;

uniform highp sampler2D z;uniform vec2 ap,nf;uniform float bl,hurt,kick,ak,wet,tm,rf,sea;uniform vec2 kk,rs;uniform mat4 ci,vp;uniform vec3 cp;${LZ}
 float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.3+vn(p*4.1+3.)*.2;}
 /* 화면에 보이는 것을 바닥에 비춘다 */
 vec3 mirror(vec3 c,vec2 v){v=(floor(v*rs)+.5)/rs;vec3 rd=(ci*vec4((v*2.-1.)*kk,-1.,0.)).xyz;if(rd.y>-.002)return c;float D=lz(z,v,nf);if(D>240.)return c;vec3 P=cp+rd*D;bool G=rf>.02&&P.y>-.06&&P.y<.24,S=sea>.5&&abs(P.y+2.2)<.02+D*.0008;if(!G&&!S)return c;{vec2 a=v+vec2(1.,0.)/rs,b=v+vec2(0.,1.)/rs;vec3 pa=cp+(ci*vec4((a*2.-1.)*kk,-1.,0.)).xyz*lz(z,a,nf),pb=cp+(ci*vec4((b*2.-1.)*kk,-1.,0.)).xyz*lz(z,b,nf);if(abs(normalize(cross(pa-P,pb-P)).y)<.9&&D<60.)return c;}
  vec3 d=normalize(rd);vec2 w;float K;if(S){w=(vec2(vn(P.xz*.9+tm*.9),vn(P.xz*.9-tm*.8+9.))-.5)*.075+(vec2(vn(P.xz*3.1+tm*1.7),vn(P.xz*3.1-tm*1.5+5.))-.5)*.04;K=1.;}else{float pu=smoothstep(.42,.62,fbm(P.xz*.22+11.));K=rf*mix(.30,1.,pu);w=(vec2(vn(P.xz*7.),vn(P.xz*7.+31.))-.5)*mix(.09,.012,pu);if(rf>.5){vec2 q=P.xz*2.3,i=floor(q);float t=fract(tm*1.3+h21(i)*7.);float r=length(fract(q)-.5-(vec2(h21(i+3.),h21(i+8.))-.5)*.5);w+=normalize(fract(q)-.5+1e-3)*sin(clamp((r-t*.45)*38.,-3.14,3.14))*.05*(1.-t)*step(r,.48)*pu;}}
  vec3 r=normalize(reflect(d,normalize(vec3(w.x,1.,w.y))));if(r.y<.01)r.y=.01;float F=mix(S?.03:.10,1.,pow(1.-abs(d.y),S?4.:3.));float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),m_=(.3+D*.012)*(.85+.4*jt),mo=0.;vec2 hu=vec2(.5);float hit=0.;for(int i=0;i<20;i++){vec3 q=P+r*m_;vec4 h=vp*vec4(q,1.);if(h.w<.1)break;vec2 u=h.xy/h.w*.5+.5;if(u.x<0.||u.x>1.||u.y>1.||u.y<0.)break;float Z=textureLod(z,u,0.).r;Z=nf.x*nf.y/(nf.y-Z*(nf.y-nf.x));if(h.w>Z){float a=mo,b=m_,g=0.;for(int j=0;j<6;j++){float e=(a+b)*.5;vec4 k=vp*vec4(P+r*e,1.);vec2 w2=k.xy/k.w*.5+.5;float y=textureLod(z,w2,0.).r;y=nf.x*nf.y/(nf.y-y*(nf.y-nf.x));if(k.w>y){b=e;hu=w2;g=k.w-y;}else a=e;}if(g<.35+m_*.09){hit=1.;break;}}mo=m_;m_*=1.34;}
  vec3 col=textureLod(t,hu,0.).rgb;hit*=smoothstep(0.,.08,min(min(hu.x,1.-hu.x),1.-hu.y));
  return mix(c,min(col,vec3(9.)),F*K*hit*smoothstep(240.,120.,D));}
 void main(){vec2 v0=v;vec2 v=v0;if(wet>.5)v+=vec2(sin(v0.y*17.+tm*1.7),cos(v0.x*13.+tm*1.3))*.0022;vec3 c=texture2D(t,v).rgb;if((rf>.02||sea>.5)&&wet<.5)c=mirror(c,v);
 if(kick>.003){vec2 d=(v-vec2(.5,.45))*kick;vec3 s=c;for(int i=1;i<6;i++)s+=texture2D(t,v-d*float(i)*.2).rgb;c=mix(c,s/6.,smoothstep(.05,.45,length(v-vec2(.5,.45))));}
 if(ak>.5){float D=min(lz(z,v,nf)/90.,1.),w=0.,s=0.;for(int i=0;i<9;i++){vec2 q=texture2D(ao,v+vec2(float(i%3)-1.,float(i/3)-1.)*ap).rg;float k=exp(-abs(q.g-D)*90.*(3./(D*90.*.15+1.)))+.0005;w+=k;s+=q.r*k;}float o=s/w;float l=dot(c,vec3(.3333));c*=mix(1.,o,mix(.92,.55,smoothstep(.5,2.5,l)));}
 if(wet>.5){float D=min(lz(z,v,nf),60.);vec3 W=mix(vec3(.004,.10,.15),vec3(.04,.34,.40),smoothstep(-.1,1.1,v.y));vec3 T=exp(-D*vec3(.21,.075,.06));c=c*T*vec3(.75,1.,1.)+W*(1.-exp(-D*.085));}
 if(bl>.5)c+=texture2D(a,v).rgb*.045+texture2D(b,v).rgb*.055+texture2D(c3,v).rgb*.06;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 vec3 g=gl_FragColor.rgb;float l=dot(g,vec3(.2126,.7152,.0722));g=mix(vec3(l),g,1.24);g=mix(g,g*g*(3.-2.*g),.78);g*=mix(vec3(.985,.99,1.02),vec3(1.03,1.,.95),smoothstep(.08,.75,l));g-=vec3(-.002,.003,.008)*smoothstep(.02,.16,l)*rstep(.5,.2,l)*smoothstep(.01,.06,g.b-g.r);
 vec2 q=v-.5;g*=1.-dot(q,q)*.24;g=mix(g,vec3(.5,.02,.02),hurt*dot(q,q)*1.8);float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));g+=(n-.5)/255.;gl_FragColor=vec4(clamp(g,0.,1.),1.);}`});
export const kickFx=comp.uniforms.kick;
export const compU=comp.uniforms;
export const wetFx=comp.uniforms.wet;
export const hurtFx=comp.uniforms.hurt;
/* 휴대폰을 세로로 들면 화면을 통째로 돌려 가로로 보여 준다 */
export const view={rot:false,w:1,h:1};
let lw=0,lh=0;/* 아이폰은 돌리거나 주소창이 바뀐 뒤 크기를 늦게 알려 준다 */
onQuality(()=>resize());
export const refit=()=>{if(innerWidth!=lw||innerHeight!=lh)resize()};
export function resize(){const iw=innerWidth||1280,ih=innerHeight||720,rot=view.rot=TOUCH&&ih>iw*1.05,w=view.w=rot?ih:iw,h=view.h=rot?iw:ih,dp=devicePixelRatio||1,pr=Math.min(TOUCH?Math.min(dp,4):Math.max(dp,2),capPR(w,h)),st=document.getElementById('st');
 st.style.cssText=`width:${w}px;height:${h}px;`+(rot?`transform:translateX(${iw}px) rotate(90deg)`:'');lw=iw;lh=ih;document.documentElement.classList.toggle('rot',rot);renderer.setPixelRatio(pr);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 W=Math.round(w*pr*Q.scale);H=Math.round(h*pr*Q.scale);main?.depthTexture?.dispose();for(const t of[main,b1,b2,b3,ao])t?.dispose();const dt=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);main=new THREE.WebGLRenderTarget(W,H,{...fmt,samples:Q.ms,depthBuffer:true,depthTexture:dt,resolveDepthBuffer:true});const mk=k=>new THREE.WebGLRenderTarget(Math.max(2,W>>k),Math.max(2,H>>k),{...fmt,depthBuffer:false});b1=mk(2);b2=mk(4);b3=mk(5);ao=new THREE.WebGLRenderTarget(Math.max(2,W>>1),Math.max(2,H>>1),{depthBuffer:false,format:THREE.RGBAFormat})}
addEventListener('resize',refit);window.visualViewport?.addEventListener('resize',refit);for(const k of['orientationchange','pageshow'])addEventListener(k,()=>{for(const t of[100,400,1000])setTimeout(refit,t)});resize();
/* 셰이더를 한꺼번에 준비한다. 하나씩 기다리는 것보다 훨씬 빠르다 */
const ofMats=(o,f)=>{for(const m of[].concat(o.material||[]))if(m)f(m)},warmed=new Set,vk=(o,m)=>m.uuid+(o.isInstancedMesh?'i':'')+(o.instanceColor?'k':'')+(o.isSkinnedMesh?'s':'')+(o.geometry?.attributes?.color?'c':'')+(o.receiveShadow?'r':'')+(o.geometry?.attributes?.color?.itemSize==4?'4':'')+(o.geometry?.attributes?.normal?'':'n');
function compile(L){renderer.setRenderTarget(main);const c=renderer.compileAsync({traverse:f=>L.forEach(f),traverseVisible:()=>{}},camera,scene).catch(()=>{});renderer.setRenderTarget(null);return c}
/* 아직 준비되지 않은 것은 잠깐 감춘다. 보이게 두면 그 자리에서 하나씩 기다리느라 화면이 멈춘다 */
/* 재질이 달라도 같은 계산식을 쓰면 이미 준비된 것이다 */const fam=(o,m)=>[m.customProgramCacheKey?.()||m.type,m.side,m.transparent,m.alphaTest>0,!!m.map,!!m.normalMap,m.vertexColors,!!m.clearcoat,!!m.envMap,!!m.roughnessMap,!!m.metalnessMap,!!m.emissiveMap,!!m.alphaMap,!!m.aoMap,!!m.bumpMap,m.flatShading,m.toneMapped,m.fog,m.blending,m.premultipliedAlpha,m.alphaToCoverage,m.alphaHash,m.forceSinglePass,m.map?.colorSpace,vk(o,m).slice(m.uuid.length)].join();
/* 화살표·표시·연기처럼 가벼운 재질. 지금 꺼져 있어도 곧 켜지므로 처음에 함께 준비한다 */
const light1=o=>[].concat(o.material||[]).every(m=>!m.isMeshStandardMaterial),shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true},sp1=new THREE.Sphere;
const distTo=(o,x,z)=>{if(!o.geometry||o.isInstancedMesh||o.isSkinnedMesh)return o.isInstancedMesh?90:0;if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();sp1.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);return Math.hypot(sp1.center.x-x,sp1.center.z-z)-sp1.radius};
const hid=[];function hideCold(){showWarm(1);scene.traverse(o=>{if(!o.isMesh&&!o.isPoints&&!o.isLine&&!o.isSprite)return;let c=0;ofMats(o,m=>{if(!done.has(fam(o,m)))c=1});if(c){hid.push([o,o.layers.mask]);o.layers.mask=1<<30}})}
function showWarm(all){let one=null;for(let i=hid.length;i--;){const[o,k]=hid[i];let c=0,f='';ofMats(o,m=>{f+=fam(o,m);if(!all&&!done.has(fam(o,m)))c=1});if(c&&!o.isInstancedMesh&&shown(o)&&distTo(o,camera.position.x,camera.position.z)<110)c=0;if(c||!all&&one!=null&&f!=one)continue;one=f;o.layers.mask=k;hid.splice(i,1)}return one!=null}
/* 한 번에 다 보이면 멈칫하므로 한 가지씩 */const wait=t=>new Promise(r=>setTimeout(r,t)),showSlow=async()=>{while(showWarm(0))await wait(40)};
const done=new Set;
/* near: [x,z,거리]. 시작 자리에서 보이는 것만 먼저 준비한다. 같은 재질은 한 번만 */
/* 놀이가 시작되면 하나씩만 천천히 */export async function warm(near,busy_=()=>0){const L=[],T=new Set,fm=new THREE.Matrix4,fr_=new THREE.Frustum,sp=new THREE.Sphere,add=t=>{if(t?.isTexture&&!t.isRenderTargetTexture&&!t.isDepthTexture&&(t.image?.complete??t.image?.width>0))T.add(t)};
 camera.updateMatrixWorld();scene.updateMatrixWorld();fr_.setFromProjectionMatrix(fm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const see=o=>{if(!(o.isMesh||o.isPoints||o.isLine||o.isSprite))return;if(near&&!light1(o)){if(!shown(o)||o.isInstancedMesh&&!o.count)return;if(o.geometry&&!o.isInstancedMesh&&!o.isSkinnedMesh){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);const d=Math.hypot(sp.center.x-near[0],sp.center.z-near[1])-sp.radius;if(d>near[2]||d>60&&!fr_.intersectsSphere(sp))return}}ofMats(o,m=>{const k=vk(o,m)+m.version;if(warmed.has(k))return;warmed.add(k);L.push(o);for(const q in m)if(m[q]?.isTexture)add(m[q]);for(const u of[m.uniforms,m.userData?.uni])for(const q in u||{})add(u[q]?.value)})};
 scene.traverse(see);
 if(!near){/* 나머지는 놀이를 막지 않게 조금씩 */const cx=camera.position.x,cz=camera.position.z;L.sort((a,b)=>(shown(b)-shown(a))||distTo(a,cx,cz)-distTo(b,cx,cz));const up=[...T];for(let i=0,n;i<L.length;i+=n){n=busy_()?1:4;const q=L.slice(i,i+n);await compile(q);for(let k=Math.ceil(up.length/Math.max(1,(L.length-i)/4*.6));k-->0&&up.length;){try{renderer.initTexture(up.pop())}catch(e){}await new Promise(r=>setTimeout(r,16))}for(const o of q)ofMats(o,m=>done.add(fam(o,m)));await showSlow();await wait(busy_()?90:40)}await showSlow();showWarm(1);return L.length}
 const c=compile(L);
 /* 셰이더를 기다리는 동안 그림을 그래픽 카드로 미리 올린다 */let t0=performance.now();for(const t of T){try{renderer.initTexture(t)}catch(e){}if(performance.now()-t0>24){await new Promise(r=>setTimeout(r));t0=performance.now()}}
 await c;for(const o of L)ofMats(o,m=>done.add(fam(o,m)));hideCold();return L.length}
let fr=0;export const bufH=()=>H;
export function render(focus){renderer.info.reset();fr++;sky.position.copy(camera.position);
 const s=54/sunD.shadow.mapSize.x,x=Math.round(focus.x/s)*s,z=Math.round(focus.z/s)*s;sunD.shadow.autoUpdate=fr%Q.shadowEvery==0;if(sunD.shadow.autoUpdate){sunD.target.position.set(x,0,z);sunD.position.copy(sunDir).multiplyScalar(90).add(sunD.target.position)}
 renderer.setRenderTarget(main);renderer.render(scene,camera);
 if(Q.bloom){const d=(i,o,th)=>{down.uniforms.t.value=i.texture;down.uniforms.p.value.set(1.2/i.width,1.2/i.height);down.uniforms.th.value=th;pass(down,o)};d(main,b1,1.7);d(b1,b2,0);d(b2,b3,0)}
 if(Q.ao){const q=aoM.uniforms;q.z.value=main.depthTexture;const ty=Math.tan(camera.fov*PI/360)/camera.zoom;q.k.value.set(ty*camera.aspect,ty);q.px.value.set(1/ao.width,1/ao.height);pass(aoM,ao)}
 const u=comp.uniforms;u.ao.value=ao.texture;u.ap.value.set(1/ao.width,1/ao.height);u.z.value=main.depthTexture;u.ak.value=Q.ao;{const ty=Math.tan(camera.fov*PI/360)/camera.zoom;u.kk.value.set(ty*camera.aspect,ty);u.rs.value.set(W,H);u.ci.value.copy(camera.matrixWorld);u.vp.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);u.cp.value.copy(camera.position)}u.tm.value=time.value;u.t.value=main.texture;u.a.value=b1.texture;u.b.value=b2.texture;u.c3.value=b3.texture;u.bl.value=Q.bloom;pass(comp,null)}

/* 느리면 낮추고 여유가 있으면 되돌린다 */
const STEPS=[[1,4,1,1,1],[.87,4,1,1,1],[.75,4,1,1,1],[.65,2,1,1,1],[.56,2,1,1,1],[.48,2,1,2,1],[.4,2,1,2,0],[.33,2,0,2,0]].map(([scale,ms,bloom,shadowEvery,ao])=>({scale,ms,bloom,shadowEvery,ao}));
let lv=0,buf=[],hold=0,bad=0,acc=0,l30=0,l30off=false;export const quality=()=>lv;export function setQ(i){lv=clamp(i,0,STEPS.length-1);Object.assign(Q,STEPS[lv]);resize()}
/* 1.5초마다 본다. 많이 느리면 한 번에 여러 칸 내리고, 한참 뒤에 다시 올려 본다(영영 막아 두지 않는다).
   1초에 30번으로 묶인 화면(절전 등)은 두 칸까지만 내려 보고, 그래도 같으면 되돌린 뒤 그대로 둔다 */
export function adapt(ms){if(ms>200)return;buf.push(ms);acc+=ms;if(buf.length<90&&(acc<1500||buf.length<20))return;buf.sort((a,b)=>a-b);const n=buf.length,md=buf[n>>1],flat=buf[n*.85|0]-buf[n*.15|0]<4;buf=[];acc=0;hold--;
 if(md>31&&md<35.5&&flat){if(l30off)return;if(l30<2&&lv<STEPS.length-1){l30++;setQ(lv+1)}else{setQ(lv-l30);l30=0;l30off=true}return}
 if(l30&&md<20.5)l30=0;
 if(md>20.5&&lv<STEPS.length-1){const want=Q.scale*Math.sqrt(19/md);let i=lv+1;while(i<STEPS.length-1&&STEPS[i].scale>want)i++;setQ(i);hold=6+bad*12;if(bad<8)bad++}else if(md<17.4&&lv>0&&hold<0){setQ(lv-1);hold=8}}

/* 하늘 사진으로 반사 만들기 */
export async function loadEnv(){const im=await new THREE.ImageLoader().loadAsync('a/sky.webp'),w=im.width,h=im.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const p=x.getImageData(0,0,w,h).data,d=new Uint16Array(w*h*4);let b=-1,bi=0;
 for(let i=0;i<w*h;i++){const up=1-Math.floor(i/w)/(h*.5),tn=up>0?[lerp(1.18,.78,Math.min(1,up*1.4)),lerp(.95,.92,up),lerp(.78,1.05,Math.min(1,up*1.4))]:[1.12,.95,.8];for(let k=0;k<3;k++)d[i*4+k]=THREE.DataUtils.toHalfFloat((2**(p[i*4+k]/255*Math.log2(225))-1)/16*tn[k]);d[i*4+3]=15360;if(p[i*4+1]>b){b=p[i*4+1];bi=i}}
 const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.HalfFloatType);t.flipY=true;t.minFilter=t.magFilter=THREE.LinearFilter;t.mapping=THREE.EquirectangularReflectionMapping;t.needsUpdate=true;
 const u=(bi%w+.5)/w,a=(u-.5)*2*PI;scene.environment=t;scene.environmentIntensity=.66;scene.environmentRotation.y=Math.atan2(sunDir.z,sunDir.x)-a}

/* 하늘 사진: 사진 속 해를 게임의 해 방향에 맞춘다 */
export async function loadSky(){const t=await TL.loadAsync('a/'+big('skyp.webp'));t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;skyT.value=t;skyMat.uniforms.ro.value=.5947-Math.atan2(sunDir.z,sunDir.x)/(2*PI)}
/* 거리 한가운데에서 둘러본 그림: 차와 유리창에 비친다 */
export function bakeStreet(mats,x=3,y=2.4,z=3){const rt=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:false}),c=new THREE.CubeCamera(.3,1500,rt);c.position.set(x,y,z);sky.position.copy(c.position);const tm=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;c.update(renderer,scene);const g=new THREE.PMREMGenerator(renderer),e=g.fromCubemap(rt.texture).texture;renderer.toneMapping=tm;renderer.setRenderTarget(null);for(const[m,k]of mats){m.envMap=e;m.envMapIntensity=k;m.needsUpdate=true}rt.dispose();g.dispose();return e}

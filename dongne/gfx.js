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
export const HI=!wasLost&&!/[?&]lo\b/.test(location.search)&&(/[?&]hi\b/.test(location.search)||renderer.capabilities.maxTextureSize>=8192&&(navigator.deviceMemory||4)>=8);
/* a/2k 폴더에 큰 것이 있는 그림. 휴대폰은 메모리를 아끼려고 올록볼록(_n)은 작은 것을 쓴다 */
const BIG=new Set(['skyp.webp','grass_c.webp','conc_c.webp',...['taxi','sedan','suv','mini','truck','van','asphalt','paver','brick','stucco','tile'].flatMap(n=>[n+'_c.webp',n+'_n.webp']),'Police_Male_01_ec.webp','Police_Male_03_ec.webp',...['Business_Female_01','Business_Male_02','Female_Adult_03','Female_Adult_05','Female_Adult_08','Female_Adult_12','Female_Adult_14','Male_Adult_02','Male_Adult_07','Male_Adult_08','Male_Adult_09','Male_Adult_10','Male_Adult_13','Male_Adult_20','Police_Male_01','Police_Male_03'].flatMap(n=>[n+'_bc.webp',n+'_hc.webp'])]);
export const big=f=>HI&&BIG.has(f)&&!(TOUCH&&f.endsWith('_n.webp'))?'2k/'+f:f;
export const scene=new THREE.Scene();
export const camera=new THREE.PerspectiveCamera(58,1,.2,1600);
/* 한낮이 조금 지난 때: 해 높이 41도 */
export const sunDir=new THREE.Vector3(.887,.81,.271).normalize();
export const time={value:0};

/* 두 장의 그림자: 움직이지 않는 것은 한 번만, 움직이는 것은 매번 */
{const k='vDirectionalShadowCoord[ i ] ) : 1.0;',c=THREE.ShaderChunk.lights_fragment_begin;if(!c.includes(k))console.warn('그림자 연결 자리를 찾지 못함');
 THREE.ShaderChunk.lights_fragment_begin=c.replace(k,k+`
 #if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
 directLight.color *= receiveShadow ? getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowIntensity,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]) : 1.0;
 #endif`)}
export const STATIC=1,MOVING=2;
function sunLight(sx,sy,half,k,layer,I){const l=new THREE.DirectionalLight(0xffe3bd,I);l.castShadow=true;l.shadow.mapSize.set(sx,sy);Object.assign(l.shadow.camera,{left:-half,right:half,top:half*k,bottom:-half*k,near:1,far:760});l.shadow.camera.layers.set(layer);l.shadow.normalBias=.05;l.shadow.bias=-.0004;l.shadow.radius=1.9;scene.add(l,l.target);return l}
export const SK={x:314,z:276,s:480};
export const sunS=sunLight(HI?8192:4096,HI?6144:4096,214,.8,STATIC,7.4),sunD=sunLight(HI?2048:1024,HI?2048:1024,27,1,MOVING,0);
sunS.position.copy(sunDir).multiplyScalar(380);sunS.shadow.autoUpdate=false;sunS.shadow.normalBias=.17;sunS.shadow.bias=-.00025;
export const refreshStatic=()=>{sunS.shadow.needsUpdate=true},staticDirty=()=>sunS.shadow.needsUpdate;
/* 섬으로 가면 움직이지 않는 그림자를 섬에 맞춰 다시 굽는다 */
let sunX=0,sunZ=0;export function sunAt(x,z=0){const isl=sunX==560?x>315:x>335,n=isl?560:sunX==-130?x<-45?-130:0:x<-105?-130:0,m=isl?0:sunZ?z<-20?-80:0:z<-65?-80:0;if(n==sunX&&m==sunZ)return;sunX=n;sunZ=m;sunS.target.position.set(n,0,m);sunS.position.copy(sunDir).multiplyScalar(380);sunS.position.x+=n;sunS.position.z+=m;refreshStatic()}
scene.add(new THREE.HemisphereLight(0xa9c6ee,0x8a7660,.5));

/* 셰이더에서 같이 쓰는 함수 */
export const GLSL=`
float rstep(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.3+vn(p*4.1+3.)*.2;}
vec3 haze(vec3 d,vec3 s){float a=max(dot(normalize(d),s),0.);return mix(vec3(.40,.58,.86),vec3(1.05,.95,.80),pow(a,4.)*.7);}
float fogK(vec3 d,float y){float L=length(d);return 1.-exp(-L*(.00012+.00072*exp(-max(y,0.)*.018)));}`;
const skyT={value:null};
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{s:{value:sunDir},t:skyT,ro:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 s;uniform sampler2D t;uniform float ro;${GLSL}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);float u=atan(v.z,v.x)*.1591549+ro;float el=asin(y)*57.29578;el=el<22.?el*2.209:48.6+(el-22.)*.609;vec2 g=vec2(u,clamp(el/90.,.004,.996));float f=fwidth(g.x);vec3 c=f>.5?textureLod(t,g,0.).rgb:texture2D(t,g).rgb;float l=dot(c,vec3(.333));float sn=max(dot(v,s),0.),cl=smoothstep(.16,.62,l)*rstep(.62,.3,(c.b-c.r)/(c.b+.01));vec3 sk=mix(vec3(.02,.115,.50),vec3(.22,.43,.80),exp(-y*3.6));sk=mix(sk,vec3(.95,.90,.80),pow(sn,7.)*.45);vec3 lit=mix(vec3(1.25,1.24,1.26),vec3(1.9,1.75,1.5),pow(sn,3.));c=mix(sk,lit*(.34+1.05*smoothstep(.25,.95,l)),cl);
 c=mix(c,haze(v,s),exp(-y*8.)*.85);float a=max(dot(v,s),0.);c+=vec3(1.,.9,.72)*(smoothstep(.9993,.9998,a)*26.+pow(a,420.)*3.+pow(a,28.)*.55);gl_FragColor=vec4(c,1.);}`});
export const sky=new THREE.Mesh(new THREE.SphereGeometry(1300,32,20),skyMat);sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);

/* 공통 재질: 하늘이 얼마나 보이는지(그늘), 안개, 세계 좌표 */
export const skyVol={value:null};
export function std(o={}){const{glsl={},uni={},key='',...p}=o;const m=new(p.clearcoat?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial)({roughness:.85,metalness:0,...p});m.userData.uni=uni;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{skyVol,sunD_:{value:sunDir},tm:time},uni);
  s.vertexShader='varying vec3 vW;\n'+(glsl.vhead||'')+'\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 q=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   q=instanceMatrix*q;
  #endif
  vW=(modelMatrix*q).xyz;}`).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(glsl.vert||''));
  let f=s.fragmentShader;const add=(k,c)=>{if(c)f=f.replace(`#include <${k}>`,`#include <${k}>\n${c}`)};
  add('color_fragment',glsl.color);add('roughnessmap_fragment',glsl.rough);add('metalnessmap_fragment',glsl.metal);add('normal_fragment_maps',glsl.normal);add('emissivemap_fragment',glsl.emis);add('lights_physical_fragment',glsl.phys);
  add('aomap_fragment',`{vec3 wN=inverseTransformDirection(normal,viewMatrix),q=vW+wN*.9;if(vW.z>300.&&vW.y>-1.5){float up=clamp(wN.y*.5+.5,0.,1.);reflectedLight.directDiffuse=vec3(0.);reflectedLight.directSpecular=vec3(0.);reflectedLight.indirectDiffuse=diffuseColor.rgb*vec3(1.,.95,.86)*(.5+.55*up)*mix(.72,1.,smoothstep(0.,1.3,vW.y))*INK;reflectedLight.indirectSpecular*=.12;}else{float sk=texture(skyVol,vec3((q.x+${SK.x}.)/${SK.s}.,(q.z+${SK.z}.)/${SK.s}.,(pow(clamp(q.y,.2,55.)/56.,.625)*32.-.0)/32.)).r;if(vW.x>300.)sk=.96;float up=clamp(wN.y*.5+.5,0.,1.);sk=mix(sk*(.55+.75*up),sk,abs(wN.y));sk=mix(.1,1.,pow(sk,1.3));reflectedLight.indirectDiffuse*=sk;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.30,.25,.19)*(1.-up*.75)*(.25+.75*max(dot(normalize(wN.xz+1e-4),-normalize(sunD_.xz)),0.))*sk*.55;reflectedLight.indirectSpecular*=mix(smoothstep(.04,.8,sk),1.,mix(.12,.6,rstep(.2,.05,roughnessFactor)));}}`.replace('INK','1.05'));
  f=f.replace('#include <fog_fragment>',`{vec3 d=vW-cameraPosition;gl_FragColor.rgb=mix(gl_FragColor.rgb,haze(d,sunD_),fogK(d,vW.y)*.95);}`);
  s.fragmentShader=`varying vec3 vW;uniform highp sampler3D skyVol;uniform vec3 sunD_;uniform float tm;${GLSL}\n`+f.replace('void main() {',(glsl.head||'')+'\nvoid main() {')};
 m.customProgramCacheKey=()=>key;return m}

/* 그림 파일과 그린 그림 */
const TL=new THREE.TextureLoader();
export function tex(f,srgb=false,rep=true){const t=TL.load('a/'+big(f),()=>{sunS.shadow.needsUpdate=true});if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=16;return t}
export function paintTex(w,h,draw,{srgb=true,rep=true}={}){const k=HI?Math.min(2,4096/Math.max(w,h)):1,c=document.createElement('canvas'),g=c.getContext('2d');c.width=Math.round(w*k);c.height=Math.round(h*k);g.scale(c.width/w,c.height/h);draw(g,w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}

/* 건물 높이로 그늘 굽기 */
const fsq=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),fcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);fsq.frustumCulled=false;const fsc=new THREE.Scene();fsc.add(fsq);
function pass(mat,target,layer){fsq.material=mat;renderer.setRenderTarget(target,layer||0);renderer.render(fsc,fcam)}
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
/* 그늘 상자: 마을 전체를 덮는 정사각형 (왼쪽 위 -x,-z, 한 변 s) */
export function bakeSky(rects){const N=768,H=new Float32Array(N*N);for(const[x,z,w,d,h]of rects){const i0=Math.max(0,Math.round((x-w/2+SK.x)/SK.s*N)),i1=Math.min(N,Math.round((x+w/2+SK.x)/SK.s*N)),j0=Math.max(0,Math.round((z-d/2+SK.z)/SK.s*N)),j1=Math.min(N,Math.round((z+d/2+SK.z)/SK.s*N));for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)H[j*N+i]=Math.max(H[j*N+i],h)}
 const h=new THREE.DataTexture(H,N,N,THREE.RedFormat,THREE.FloatType);h.needsUpdate=true;
 const vol=new THREE.WebGL3DRenderTarget(236,236,32,{format:THREE.RedFormat,type:THREE.UnsignedByteType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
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
const comp=new THREE.ShaderMaterial({depthTest:false,uniforms:{t:{value:null},a:{value:null},b:{value:null},c3:{value:null},ao:{value:null},ap:{value:new THREE.Vector2()},z:{value:null},nf:{value:new THREE.Vector2(.2,1600)},ak:{value:1},bl:{value:1},hurt:{value:0},kick:{value:0}},vertexShader:VS,fragmentShader:`varying vec2 v;uniform sampler2D t,a,b,c3,ao;uniform highp sampler2D z;uniform vec2 ap,nf;uniform float bl,hurt,kick,ak;${LZ}
 void main(){vec3 c=texture2D(t,v).rgb;
 if(kick>.003){vec2 d=(v-vec2(.5,.45))*kick;vec3 s=c;for(int i=1;i<6;i++)s+=texture2D(t,v-d*float(i)*.2).rgb;c=mix(c,s/6.,smoothstep(.05,.45,length(v-vec2(.5,.45))));}
 if(ak>.5){float D=min(lz(z,v,nf)/90.,1.),w=0.,s=0.;for(int i=0;i<9;i++){vec2 q=texture2D(ao,v+vec2(float(i%3)-1.,float(i/3)-1.)*ap).rg;float k=exp(-abs(q.g-D)*90.*(3./(D*90.*.15+1.)))+.0005;w+=k;s+=q.r*k;}float o=s/w;float l=dot(c,vec3(.3333));c*=mix(1.,o,mix(.92,.55,smoothstep(.5,2.5,l)));}
 if(bl>.5)c+=texture2D(a,v).rgb*.045+texture2D(b,v).rgb*.055+texture2D(c3,v).rgb*.06;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 vec3 g=gl_FragColor.rgb;float l=dot(g,vec3(.2126,.7152,.0722));g=mix(vec3(l),g,1.24);g=mix(g,g*g*(3.-2.*g),.78);g*=mix(vec3(.985,.99,1.02),vec3(1.03,1.,.95),smoothstep(.08,.75,l));g-=vec3(-.002,.003,.008)*smoothstep(.02,.16,l)*rstep(.5,.2,l)*smoothstep(.01,.06,g.b-g.r);
 vec2 q=v-.5;g*=1.-dot(q,q)*.24;g=mix(g,vec3(.5,.02,.02),hurt*dot(q,q)*1.8);float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));g+=(n-.5)/255.;gl_FragColor=vec4(clamp(g,0.,1.),1.);}`});
export const kickFx=comp.uniforms.kick;
export const hurtFx=comp.uniforms.hurt;
/* 휴대폰을 세로로 들면 화면을 통째로 돌려 가로로 보여 준다 */
export const view={rot:false,w:1,h:1};
let lw=0,lh=0;/* 아이폰은 돌리거나 주소창이 바뀐 뒤 크기를 늦게 알려 준다 */
onQuality(()=>resize());
export const refit=()=>{if(innerWidth!=lw||innerHeight!=lh)resize()};
export function resize(){const iw=innerWidth||1280,ih=innerHeight||720,rot=view.rot=TOUCH&&ih>iw*1.05,w=view.w=rot?ih:iw,h=view.h=rot?iw:ih,dp=devicePixelRatio||1,pr=Math.min(TOUCH?Math.min(dp,4):Math.max(dp,2),capPR(w,h)),st=document.getElementById('st');
 st.style.cssText=`width:${w}px;height:${h}px;`+(rot?`transform:translateX(${iw}px) rotate(90deg)`:'');lw=iw;lh=ih;document.documentElement.classList.toggle('rot',rot);renderer.setPixelRatio(pr);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 W=Math.round(w*pr*Q.scale);H=Math.round(h*pr*Q.scale);main?.depthTexture?.dispose();for(const t of[main,b1,b2,b3,ao])t?.dispose();const dt=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);main=new THREE.WebGLRenderTarget(W,H,{...fmt,samples:Q.ms,depthBuffer:true,depthTexture:Q.ao?dt:null,resolveDepthBuffer:!!Q.ao});const mk=k=>new THREE.WebGLRenderTarget(Math.max(2,W>>k),Math.max(2,H>>k),{...fmt,depthBuffer:false});b1=mk(2);b2=mk(4);b3=mk(5);ao=new THREE.WebGLRenderTarget(Math.max(2,W>>1),Math.max(2,H>>1),{depthBuffer:false,format:THREE.RGBAFormat})}
addEventListener('resize',refit);window.visualViewport?.addEventListener('resize',refit);for(const k of['orientationchange','pageshow'])addEventListener(k,()=>{for(const t of[100,400,1000])setTimeout(refit,t)});resize();
let fr=0;export const bufH=()=>H;
export function render(focus){renderer.info.reset();fr++;sky.position.copy(camera.position);
 const s=54/sunD.shadow.mapSize.x,x=Math.round(focus.x/s)*s,z=Math.round(focus.z/s)*s;sunD.shadow.autoUpdate=fr%Q.shadowEvery==0;if(sunD.shadow.autoUpdate){sunD.target.position.set(x,0,z);sunD.position.copy(sunDir).multiplyScalar(90).add(sunD.target.position)}
 renderer.setRenderTarget(main);renderer.render(scene,camera);
 if(Q.bloom){const d=(i,o,th)=>{down.uniforms.t.value=i.texture;down.uniforms.p.value.set(1.2/i.width,1.2/i.height);down.uniforms.th.value=th;pass(down,o)};d(main,b1,1.7);d(b1,b2,0);d(b2,b3,0)}
 if(Q.ao){const q=aoM.uniforms;q.z.value=main.depthTexture;const ty=Math.tan(camera.fov*PI/360)/camera.zoom;q.k.value.set(ty*camera.aspect,ty);q.px.value.set(1/ao.width,1/ao.height);pass(aoM,ao)}
 const u=comp.uniforms;u.ao.value=ao.texture;u.ap.value.set(1/ao.width,1/ao.height);u.z.value=main.depthTexture;u.ak.value=Q.ao;u.t.value=main.texture;u.a.value=b1.texture;u.b.value=b2.texture;u.c3.value=b3.texture;u.bl.value=Q.bloom;pass(comp,null)}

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

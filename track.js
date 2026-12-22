// 경마장: 해 질 녘 잔디 트랙, 흰 난간, 관람석, 산과 하늘. 트랙의 모양은 race-path.js를 그대로 따른다.
// 움직이지 않는 것은 재질마다 하나로 합쳐 그리고, 나무·꽃·사람은 카메라를 보는 그림판을 한 번에 그린다.
import * as THREE from 'three';
import {at,near,LEN,PARTS,HOME,RADIUS,HALF} from './race-path.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),H=HOME,PI=Math.PI,ARC=PI*RADIUS,RAIL=HALF+1,EDGE=36; // RAIL: 난간 자리, EDGE: 작은 판에서 보이는 바깥 끝
const SUN=V(-.52,.44,-.73).normalize(),col=c=>{const k=new THREE.Color(c);return[k.r,k.g,k.b]},f1=v=>v.toFixed(4);
const mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],mixc=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},rr=(a,b)=>a+(b-a)*rnd();

// ---------- 그림 불러오기 ----------
const tex={};let want=null,got=0;const ART=[['sky',0],['turf',1],['sand',1],['bands',2],['cards',0]];
export function loadTrack(onProgress=()=>{}){if(want){want.then(()=>onProgress(1),()=>{});return want}got=0;const L=new THREE.TextureLoader();
  return want=Promise.all(ART.map(async([n,r])=>{const t=await L.loadAsync(`art/track/${n}.webp`);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;
    if(r){t.wrapS=THREE.RepeatWrapping;if(r===1)t.wrapT=THREE.RepeatWrapping}if(n==='sky'){t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.anisotropy=1}
    tex[n]=t;onProgress(++got/ART.length)})).then(()=>{}).catch(e=>{want=null;throw e})}
export const trackReady=()=>got>=ART.length&&!!want;

// ---------- 함께 쓰는 빛과 안개 ----------
const U={uT:{value:0},uHz:{value:1},uS:{value:1},uMini:{value:0},uSun:{value:SUN.clone()},uUp:{value:V(0,1,0)},uRt:{value:V(1,0,0)},uBu:{value:V(0,1,0)},uCam:{value:V()},uPath:{value:null}};
// 길 지도: 1m마다 길까지의 거리와 s를 미리 재어 둔다
const PM={x:-190,z:-200,w:380,h:340};let pathTex=null;
function pathMap(){if(pathTex)return pathTex;const a=new Float32Array(PM.w*PM.h*2);for(let j=0;j<PM.h;j++)for(let i=0;i<PM.w;i++){const[d,s]=near(PM.x+i,PM.z+j),q=(j*PM.w+i)*2;a[q]=d;a[q+1]=s}pathTex=new THREE.DataTexture(a,PM.w,PM.h,THREE.RGFormat,THREE.FloatType);pathTex.needsUpdate=true;return U.uPath.value=pathTex}
const HAZE=`vec3(.66,.53,.36)+vec3(.34,.20,.03)*(k*k*.55+pow(k,10.)*.45)`;
const COM=`precision highp sampler2D;uniform sampler2D uPath;uniform float uT,uHz,uS,uMini;uniform vec3 uSun,uUp,uRt,uBu,uCam;
const vec3 SUNC=vec3(1.42,1.12,.70),SKYC=vec3(.40,.47,.60),GRDC=vec3(.26,.27,.17);
vec2 pathAt(vec2 p){vec2 q=clamp(p-vec2(${f1(PM.x)},${f1(PM.z)}),vec2(0.),vec2(${f1(PM.w-1.01)},${f1(PM.h-1.01)}));ivec2 i=ivec2(floor(q));vec2 f=q-vec2(i);
  vec2 r=mix(mix(texelFetch(uPath,i,0).rg,texelFetch(uPath,i+ivec2(1,0),0).rg,f.x),mix(texelFetch(uPath,i+ivec2(0,1),0).rg,texelFetch(uPath,i+ivec2(1,1),0).rg,f.x),f.y);r.x+=length(p-vec2(${f1(PM.x)},${f1(PM.z)})-q);return r;}
float dO(vec2 p){return pathAt(p).x;}
vec3 hazeC(vec3 v){float k=max(dot(v,uSun),0.);return ${HAZE};}
vec3 haze(vec3 c,vec3 w){vec3 v=w-cameraPosition;float d=length(v);float f=1.-exp(-pow(d/(uS*330.),1.45));return mix(c,hazeC(v/d),f*uHz*.96);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
`;
const OUT=`
#include <colorspace_fragment>
`;
const M=(vs,fs,o={},u={})=>new THREE.ShaderMaterial({uniforms:{...U,...u},vertexShader:COM+vs,fragmentShader:COM+fs,...o});
// 빛을 더하되 화면의 투명도는 건드리지 않는다
const KEEP={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor},
  ADD={...KEEP,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor},OVER={...KEEP,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor};

// ---------- 모양 모으기 ----------
class Geo{constructor(ex=0){this.p=[];this.n=[];this.c=[];this.u=ex?[]:null}
  tri(a,b,c,k,na,nb=na,nc=na){this.p.push(...a,...b,...c);this.n.push(...na,...nb,...nc);this.c.push(...k,...k,...k)}
  quad(a,b,c,d,k,n){if(!n){const x=V(...b).sub(V(...a)),y=V(...d).sub(V(...a));n=x.cross(y).normalize().toArray()}this.tri(a,b,c,k,n);this.tri(a,c,d,k,n)}
  smooth(a,b,c,d,k,na,nb,nc,nd){this.tri(a,b,c,k,na,nb,nc);this.tri(a,c,d,k,na,nc,nd)}
  // 그림을 입히는 네모: u는 되풀이, v는 묶음 그림 속 높이
  pic(a,b,c,d,u0,u1,v0,v1,k,kind){this.quad(a,b,c,d,k);this.u.push(u0,v0,kind,u1,v0,kind,u1,v1,kind,u0,v0,kind,u1,v1,kind,u0,v1,kind)}
  box(x0,x1,y0,y1,z0,z1,k){const q=this.quad.bind(this);q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],k);q([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],k);q([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],k);q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],k);q([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],k);if(y0>.3)q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],k)}
  cyl(x,z,y0,y1,r0,r1,m,k,cap=false){for(let i=0;i<m;i++){const a=i/m*2*PI,b=(i+1)/m*2*PI,ca=Math.cos(a),sa=-Math.sin(a),cb=Math.cos(b),sb=-Math.sin(b);this.smooth([x+ca*r0,y0,z+sa*r0],[x+cb*r0,y0,z+sb*r0],[x+cb*r1,y1,z+sb*r1],[x+ca*r1,y1,z+sa*r1],k,[ca,0,sa],[cb,0,sb],[cb,0,sb],[ca,0,sa]);if(cap)this.tri([x,y1,z],[x+ca*r1,y1,z+sa*r1],[x+cb*r1,y1,z+sb*r1],k,[0,1,0])}}
  ball(x,y,z,r,k){const m=8,t=5,P=(i,j)=>{const a=i/m*2*PI,b=j/t*PI-PI/2;return[Math.cos(a)*Math.cos(b),Math.sin(b),-Math.sin(a)*Math.cos(b)]},q=n=>[x+n[0]*r,y+n[1]*r,z+n[2]*r];for(let i=0;i<m;i++)for(let j=0;j<t;j++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);this.smooth(q(a),q(b),q(c),q(d),k,a,b,c,d)}}
  // 길을 따라가는 관: 옆으로 d, 높이 y, 반지름 rx·ry
  rail(d,y,rx,ry,k,list=RING,m=8){for(let i=0;i<list.length-1;i++){const A=list[i],B=list[i+1],f=(s,j)=>{const a=j/m*2*PI,c=Math.cos(a),e=Math.sin(a),p=at(s,d+c*rx),o=side(s);return[[p.x,y+e*ry,p.z],[o[0]*c,e,o[1]*c]]};for(let j=0;j<m;j++){const a=f(A,j),b=f(B,j),c=f(B,j+1),e=f(A,j+1);this.smooth(e[0],c[0],b[0],a[0],k,e[1],c[1],b[1],a[1])}}}
  add(g,m,k){const q=g.index?g.toNonIndexed():g,p=q.attributes.position,n=q.attributes.normal,N=new THREE.Matrix3().getNormalMatrix(m),v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(N).normalize();this.n.push(v.x,v.y,v.z);this.c.push(...k)}}
  make(){const g=new THREE.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new THREE.BufferAttribute(new Float32Array(a),s));f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);if(this.u)f('pic',this.u,3);this.p=this.n=this.c=null;return g}}
const side=s=>{const a=at(s,0),b=at(s,1);return[b.x-a.x,b.z-a.z]};                                // 바깥쪽 방향
const steps=(a,b,st)=>{const o=[],n=Math.max(1,Math.round((b-a)/st));for(let i=0;i<=n;i++)o.push(a+(b-a)*i/n);return o};
const RING=[0,...PARTS.flatMap(p=>steps(p.s,p.s+p.len,p.k?Math.min(2.3,p.r*.06):15).slice(1))];
const C={white:col('#f4f1e8'),stone:col('#ddd3c0'),brass:col('#c9963e'),dark:col('#2b2f36'),navy:col('#16264a'),wine:col('#7c1428'),ivory:col('#f3e6c8'),gold:col('#e3a92f'),green:col('#1d4a34'),steel:col('#9aa0a6')};

// ---------- 땅: 잔디 무늬·모래길·물·그림자를 한 장에서 계산한다 ----------
const SH={x:186,z:176,k:2048/372};                                                               // 그림자 지도가 덮는 넓이
const LAKE=[6,-2,50,13.5];
// 풍경 그림: 한 바퀴에 두 번 되풀이, 위아래 -7도~34도
const SKY=`const vec3 SUNL=vec3(${SUN.toArray().map(f1)});vec3 skyTex(sampler2D m,vec3 d){float el=degrees(asin(clamp(d.y,-1.,1.))),v=.17+el/41.;vec3 c=texture2D(m,vec2(atan(d.x,-d.z)/3.14159265+.12,clamp(v,.004,.996))).rgb;return mix(c,vec3(.10,.26,.60),smoothstep(.86,1.9,v));}
`;
const ground=shade=>M(`varying vec3 vP,vW;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
`uniform sampler2D turf,sand,sky,shade;varying vec3 vP,vW;${SKY}
const vec3 TURFAVG=vec3(.033,.122,.003);const float GAIN=1.5;const vec2 uSh=vec2(${f1(SUN.x/SUN.y)},${f1(SUN.z/SUN.y)});
float band(float x,float a,float b){float w=fwidth(x)+.02;return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
void main(){vec2 p=vP.xz,pa=pathAt(p);float d=pa.x;if(uMini>.5&&d>${f1(EDGE)})discard;
  vec3 V=vW-cameraPosition;float dist=length(V)/uS;
  // 길을 따라 잰 거리
  float h=${f1(H)},s=pa.y;if(p.y>0.&&abs(p.x)<h)s=p.x<0.?p.x+${f1(LEN)}:p.x;
  vec2 gd=vec2(dO(p+vec2(.5,0.))-dO(p-vec2(.5,0.)),dO(p+vec2(0.,.5))-dO(p-vec2(0.,.5)));vec2 tg=normalize(vec2(gd.y,-gd.x)+vec2(1e-5,0.));vec2 ds=vec2(dot(dFdx(p),tg),dot(dFdy(p),tg));
  float n1=ns(p*.11),n2=ns(p*.55+7.),n3=ns(p*2.3);
  vec2 tu=abs(d)<8.8?vec2(d*.62,s*.40):p*.5;vec3 t1=textureGrad(turf,tu,abs(d)<8.8?vec2(dFdx(d)*.62,ds.x*.40):dFdx(p)*.5,abs(d)<8.8?vec2(dFdy(d)*.62,ds.y*.40):dFdy(p)*.5).rgb,t2=texture2D(turf,mat2(.8,.6,-.6,.8)*p*.19).rgb,sa=texture2D(sand,mat2(.96,.28,-.28,.96)*p*.29).rgb;
  vec3 g=t1*(.45+.55*t2/TURFAVG);g=mix(g,vec3(dot(g,vec3(.35,.6,.05))),.30)*vec3(1.85,1.45,1.15);
  float far=smoothstep(30.,160.,dist);
  // 달리는 길: 바둑판처럼 깎은 잔디
  float c1=sin(s*${(2*PI*43/LEN).toFixed(8)}),c2=sin((d+8.5)*${(2*PI/8.5).toFixed(6)});
  float chk=(smoothstep(-.25,.25,c1)*2.-1.)*mix(1.,smoothstep(-.2,.2,c2)*2.-1.,.8);
  vec3 tr=g*mix(vec3(.74,.76,.92),vec3(1.46,1.26,1.0),chk*.5+.5);
  float lane=smoothstep(8.2,3.,abs(d)),wear=0.,hoof=0.;
  if(lane>0.&&dist<110.)wear=lane*smoothstep(110.,60.,dist)*smoothstep(.45,.95,ns(vec2(s*.22,d*3.3))*.5+ns(vec2(s*.05,d*.5))*.35+n3*.25);
  if(lane>0.&&dist<26.)hoof=lane*smoothstep(26.,8.,dist)*smoothstep(.62,.80,ns(vec2(s*8.,d*11.)))*smoothstep(.40,.65,n2);
  tr*=mix(vec3(1.),vec3(1.42,1.10,.95),wear*.75);tr*=1.-.22*hoof;
  // 둘레 잔디와 안마당
  float mow=sin((p.x*.8+p.y*.6)*.55);vec3 lawn=g*vec3(1.15,.98,1.1)*(.95+.10*smoothstep(-.2,.2,mow));
  lawn*=.86+.28*n1;vec3 wild=mix(lawn*.8,g*vec3(1.5,.8,.7)*.62,smoothstep(.35,.75,n1*.6+n2*.4));
  lawn*=.92;vec3 c=mix(lawn,wild,smoothstep(20.,32.,d));
  float tk=band(d,-8.75,8.75);c=mix(c,tr,tk);
  // 꽃밭 흙, 안쪽 모래 연습길, 바깥 산책길
  float hs=step(0.,p.y)*step(abs(p.x),h);
  c=mix(c,sa*vec3(.20,.17,.15),band(d,-11.1,-8.9)*.92+band(d,9.6,11.2)*.9*(1.-hs));
  float sw=band(d,-20.,-13.6);c=mix(c,sa*vec3(.92,.95,1.1)*(1.+.10*sin(d*9.)*(1.-far)),sw);
  float prom=band(d,9.2,13.4)*step(0.,p.y)*step(abs(p.x),h+3.);vec2 pv=p*.8,pf=abs(fract(pv)-.5);float jw=fwidth(pv.x)+fwidth(pv.y),joint=smoothstep(.485-jw,.49,max(pf.x,pf.y))*(1.-far);
  c=mix(c,vec3(.50,.44,.35)*(.88+.18*h2(floor(pv)))*(1.-.35*joint),prom);
  c=mix(c,vec3(.62,.58,.50),band(d,-13.75,-13.5)+band(d,-20.15,-19.95)+band(d,9.05,9.22)*step(0.,p.y));
  // 결승선 바둑무늬
  float s0=s>${f1(LEN/2)}?s-${f1(LEN)}:s,fl=band(s0,-.85,.85)*band(d,-8.4,8.4);
  vec2 cq=vec2(s0,d)/.85,cf=fwidth(vec2(d,d))/.85+.015,ck=(abs(fract((cq-.5*cf)*.5)-.5)-abs(fract((cq+.5*cf)*.5)-.5))/cf;c=mix(c,mix(vec3(.02,.025,.03),vec3(.66,.64,.60),clamp(.5-2.*ck.x*ck.y,0.,1.))*(.86+.2*t1.g/TURFAVG.g),fl*.95);
  // 햇빛과 그림자
  float sd=texture2D(shade,vec2(p.x/${f1(2*SH.x)}+.5,.5-p.y/${f1(2*SH.z)})).r;
  vec2 o=p+uSh*1.12;float rw=.05+fwidth(d)*.5,dr=abs(dO(o)),ra=smoothstep(rw,0.,abs(dr-${f1(RAIL)})-.04)*.65*(1.-far);
  float lit=1.-max(sd*.92,ra);
  vec3 L=SUNC*.62*lit+SKYC*1.05;c*=L*GAIN;
  // 역광으로 볼 때 잔디 끝이 빛난다
  float bk=max(dot(normalize(V),uSun),0.);c+=c*vec3(1.1,.85,.2)*bk*bk*lit*.5*(1.-sw)*(1.-prom);
  // 호수
  vec2 q=(p-vec2(${f1(LAKE[0])},${f1(LAKE[1])}))/vec2(${f1(LAKE[2])},${f1(LAKE[3])});float lk=length(q)+(n1-.5)*.16;
  if(lk<1.2){float sh=smoothstep(1.16,1.02,lk);c=mix(c,sa*vec3(.50,.44,.34)*L,sh*.8);
    vec2 r=vec2(ns(p*vec2(1.1,3.)+vec2(uT*.5,uT*.9)),ns(p*vec2(1.3,2.6)-vec2(uT*.7,uT*.4)+9.))-.5;vec3 v=normalize(vP-uCam),re=reflect(v,normalize(vec3(r.x*.10,1.,r.y*.10)));re.y=abs(re.y);
    vec3 rc=skyTex(sky,re);rc=mix(vec3(.10,.13,.06),rc,smoothstep(.02,.16,re.y+(n2-.5)*.06));
    float fr=.18+.82*pow(1.-max(re.y,0.),3.);vec3 wa=mix(vec3(.035,.085,.075),rc,fr)+vec3(1.5,1.1,.6)*pow(max(dot(re,SUNL),0.),260.);c=mix(c,wa,smoothstep(1.02,.985,lk));}
  gl_FragColor=vec4(haze(c,vW),1.);${OUT}}`,{},{turf:{value:tex.turf},sand:{value:tex.sand},sky:{value:tex.sky},shade:{value:shade}});
const skyMat=()=>M(`varying vec3 vP;void main(){vP=position;vec4 q=projectionMatrix*viewMatrix*vec4(cameraPosition+mat3(modelMatrix)*position,1.);gl_Position=q.xyww;}`,
`uniform sampler2D sky;varying vec3 vP;${SKY}
void main(){vec3 d=normalize(vP);float k=max(dot(d,SUNL),0.);vec3 c=skyTex(sky,d);vec3 hz=${HAZE};
  c=mix(c,hz,1.-smoothstep(-.01,.045,d.y));c+=vec3(.55,.34,.10)*pow(k,6.)*.45+vec3(1.,.72,.34)*pow(k,48.)*.32+vec3(1.6,1.4,1.)*smoothstep(.99935,.9997,k)+vec3(1.,.8,.5)*pow(k,600.)*.8;
  gl_FragColor=vec4(c,1.);${OUT}}`,{side:THREE.BackSide,depthWrite:false},{sky:{value:tex.sky}});

// ---------- 단단한 것: 난간·기둥·지붕·문 ----------
const solid=(o={})=>M(`attribute vec3 color;varying vec3 vC,vN,vW;
#ifdef DOOR
attribute vec3 hinge;uniform float uOpen;
#endif
void main(){vec3 p=position,n=normal;
#ifdef DOOR
  float a=hinge.z*uOpen;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));p.xz=r*(p.xz-hinge.xy)+hinge.xy;n.xz=r*n.xz;
#endif
  vC=color;vN=mat3(modelMatrix)*n;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
`varying vec3 vC,vN,vW;void main(){vec3 n=normalize(vN),v=normalize(vW-cameraPosition);if(dot(n,v)>0.)n=-n;float u=dot(n,uUp)*.5+.5;
  vec3 L=SUNC*max(dot(n,uSun),0.)+mix(GRDC,SKYC,u);float f=pow(1.-max(-dot(n,v),0.),4.);vec3 r=reflect(v,n);
  vec3 c=vC*L+mix(GRDC,vec3(.75,.68,.6),smoothstep(-.1,.3,dot(r,uUp)))*(f*.28+.04)+SUNC*pow(max(dot(r,uSun),0.),42.)*.45;
  float me=smoothstep(.12,.3,vC.r-vC.b*1.6);c=mix(c,vC*(mix(vec3(.35,.3,.25),vec3(1.5,1.35,1.1),smoothstep(-.35,.6,dot(r,uUp)))+SUNC*2.2*pow(max(dot(r,uSun),0.),9.)),me*.75);
  gl_FragColor=vec4(haze(c,vW),1.);${OUT}}`,{side:THREE.DoubleSide,...o});
// ---------- 긴 그림 띠: 관중 0, 유리 건물 1, 생울타리 2 ----------
const bandMat=()=>M(`attribute vec3 color,pic;varying vec3 vC,vB,vW;void main(){vC=color;vB=pic;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
`uniform sampler2D map;varying vec3 vC,vB,vW;void main(){vec2 u=vB.xy;float cr=step(vB.z,.5);float px=floor(u.x*13.);
  vec2 gx=dFdx(vB.xy),gy=dFdy(vB.xy);u.y+=cr*.0035*sin(uT*(5.+3.*h2(vec2(px,1.)))+px*2.4);vec3 t=textureGrad(map,u,gx*.7,gy*.7).rgb;vec3 c=t*vC;
  if(cr>.5){vec2 q=vec2(u.x*9.,vB.y*60.);vec2 i=floor(q);float f=step(.992,h2(i+floor(uT*3.+h2(i)*9.)*7.))*smoothstep(.4,.0,length(fract(q)-.5));c+=vec3(1.3,1.25,1.1)*f;}
  if(abs(vB.z-1.)<.5)c+=t*t*vec3(1.1,.75,.35)*.7;
  gl_FragColor=vec4(haze(c,vW),1.);${OUT}}`,{side:THREE.DoubleSide},{map:{value:tex.bands}});
// ---------- 천: 깃발과 줄 깃발 ----------
const clothMat=()=>M(`attribute vec3 color,wave;varying vec3 vC,vW;varying float vS;void main(){vC=color;vec4 w=modelMatrix*vec4(position,1.);float a=uT*wave.z+wave.y+position.x*.5;w.xyz+=mat3(modelMatrix)*vec3(sin(a*.7)*.25,0.,sin(a))*wave.x;vS=cos(a+1.)*min(wave.x*4.,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
`varying vec3 vC,vW;varying float vS;void main(){vec3 v=normalize(vW-cameraPosition);float b=max(dot(v,uSun),0.);vec3 c=vC*(SUNC*(.62+.25*vS)+SKYC*.8+SUNC*b*.5);gl_FragColor=vec4(haze(c,vW),1.);${OUT}}`,{side:THREE.DoubleSide});

// ---------- 카메라를 보는 그림판: 나무·꽃·사람 ----------
const ROWS=6,cardMat=()=>M(`attribute vec3 iP,iT;attribute vec4 iA;attribute float iK;varying vec2 vU,vQ;varying vec3 vT,vW;varying float vK;
void main(){vQ=uv;vK=iK;vU=(iA.zw+vec2(iK<0.?1.-uv.x:uv.x,uv.y)*.992+.004)/vec2(3.,${ROWS}.);vT=iT;vec4 w=modelMatrix*vec4(iP,1.);
  float sw=sin(uT*1.3+iP.x*.7+iP.z*.4)*.012*iA.y*uv.y*uv.y*step(1.5,abs(iK)),hop=abs(iK)<.5?abs(sin(uT*5.+iP.x*3.))*.07:0.;
  w.xyz+=(uRt*((uv.x-.5)*iA.x+sw)+uBu*(uv.y*iA.y+hop))*uS*(uMini>.5&&abs(iK)>1.5?.7:1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;if(uMini>.5&&dO(iP.xz)>${f1(EDGE-4)})gl_Position=vec4(0.,0.,2.,1.);}`,
`uniform sampler2D map;varying vec2 vU,vQ;varying vec3 vT,vW;varying float vK;void main(){vec4 t=texture2D(map,vU,-.6);
  vec2 tx=fwidth(vU)*vec2(1536.,3072.);float lod=max(0.,log2(max(tx.x,tx.y))),a=t.a*(1.+lod*.16);a=clamp((a-.42)/max(fwidth(a),.08)+.5,0.,1.);if(a<.04||(uMini>.5&&a<.5))discard;
  vec3 v=normalize(vW-cameraPosition);float b=dot(v,uSun),sd=dot(uRt,uSun)*(vQ.x-.5);
  vec3 c=t.rgb*vT*(mix(vec3(1.22,1.10,.92),vec3(.62,.66,.70),smoothstep(-.6,.75,b))+vec3(.9,.7,.4)*sd);
  if(abs(vK)<.5)c*=.86;if(abs(vK)>1.5){c*=mix(.72,1.06,smoothstep(0.,.55,vQ.y));c+=t.rgb*vec3(1.5,1.,.3)*pow(max(b,0.),3.)*.5;}
  gl_FragColor=vec4(haze(c,vW),uMini>.5?1.:a);${OUT}}`,{side:THREE.DoubleSide,alphaToCoverage:true,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor},{map:{value:tex.cards}});
// 칸 번호(왼쪽 위부터): 0 소나무 1 느티나무 2 은행나무 3 단풍 4 버들 5 편백 | 6 흰장미 7 붉은꽃 8 노란꽃 9 긴풀 10 둥근나무 11 정자 | 12~17 구경꾼. ASP: 그림의 너비/높이
const ASP=[.66,.86,.72,.82,.80,.56,2.45,2.5,2.5,1.67,1.1,1.05,.94,1.06,.98,.96,.98,1.06];
const cards=[],card=(c,x,z,h,{w=h*ASP[c],k=2,t=1,y=0}={})=>{if(!y&&Math.abs(near(x,z)[0])<(c<6?13:9))return; // 길을 막는 것은 심지 않는다
  const v=[t*rr(.93,1.07),t,t*rr(.92,1.06)];cards.push({c,x,y,z,w,h,k:rnd()<.5&&c!==11?-k-.01:k+.01,t:v})};
const onPath=(c,s,d,h,o)=>{const p=at(s,d);card(c,p.x,p.z,h,o)};

const INFO={};                                                                                    // 확인용
export function makeTrack(){
  pathMap();seed=7;cards.length=0;const g=new THREE.Group(),S=new Geo(),B=new Geo(1),cloth={p:[],c:[],w:[]},shadowBox=[];
  const CLUB=.84,club=(s,d)=>d<38&&s>H&&s<H+ARC/2&&Math.abs((s-H)/RADIUS-CLUB)<32/(RADIUS+d),home=s=>{const p=at(s);return p.z>0&&Math.abs(p.x)<=H};
  // 난간
  for(const d of[-RAIL,RAIL]){S.rail(d,1.14,.11,.085,C.white);S.rail(d,.6,.04,.04,C.white,RING,5);const n=Math.round(LEN/2.6);
    for(let i=0;i<n;i++){const q=at(i/n*LEN,d+Math.sign(d)*.10);S.cyl(q.x,q.z,0,1.10,.06,.05,6,C.white)}}
  // 생울타리: 앞면, 비스듬한 어깨, 윗면
  const HB=[.006,.328],cr=(a,n)=>{const k=Math.max(0,a[0]*SUN.x+a[1]*SUN.y+a[2]*SUN.z);return[.46+1.10*k,.50+.88*k,.56+.52*k].map(v=>v*n)};
  const hedge=(d,w,h,list)=>{const pr=[[-w/2,0],[-w/2,h-.14],[-w/2+.13,h],[w/2-.13,h],[w/2,h-.14],[w/2,0]];for(let i=0;i<list.length-1;i++){const a=list[i],b=list[i+1],o=side((a+b)/2),sh=rr(.86,1.1);
      for(let j=0;j<5;j++){const[x0,y0]=pr[j],[x1,y1]=pr[j+1],l=Math.hypot(x1-x0,y1-y0),P=(s,x,y)=>{const p=at(s,d+x);return[p.x,y,p.z]},nx=-(y1-y0)/l,ny=(x1-x0)/l,n=[o[0]*nx,ny,o[1]*nx],v0=HB[0]+(j%4?.12:0),v1=Math.min(HB[1],v0+l/1.27*(HB[1]-HB[0]));
        B.pic(P(a,x0,y0),P(b,x0,y0),P(b,x1,y1),P(a,x1,y1),a/1.9,b/1.9,v0,v1,cr(n,sh*(j%4?1.05:.9)),2)}}};
  const part=(a,b)=>steps(a,b,2.6);
  for(let s=-H;s<LEN-H-1;s+=39){const e=Math.min(s+34,LEN-H);hedge(-10.5,.9,.62,part(s,e))}
  hedge(10.6,1,.95,part(H+4,LEN-H-4));
  const boxSh=(x0,x1,z0,z1,h)=>shadowBox.push([x0,x1,z0,z1,h]);

  // ---------- 천 ----------
  const ct=(a,b,c,k,wa,wb,wc,ph,sp)=>{cloth.p.push(...a,...b,...c);cloth.c.push(...k,...k,...k);for(const w of[wa,wb,wc])cloth.w.push(w,ph,sp)};
  const flag=(x,y,z,w,h,k,k2)=>{const ph=rnd()*6,n=7;for(let i=0;i<n;i++)for(const[y0,y1,c]of[[0,.18,k2],[.18,.82,k],[.82,1,k2]]){const u=i/n,v=(i+1)/n,P=(a,b)=>[x+a*w,y-b*h-a*a*.3,z],wa=u*.28,wb=v*.28;ct(P(u,y0),P(v,y0),P(v,y1),c,wa,wb,wb,ph,3.4);ct(P(u,y0),P(v,y1),P(u,y1),c,wa,wb,wa,ph,3.4)}};
  const banner=(x,y,z,w,h,k,k2)=>{const ph=rnd()*6,n=8;for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,wa=a*a*.13,wb=b*b*.13;for(const[u0,u1,c]of[[0,.1,k2],[.1,.9,k],[.9,1,k2]]){const P=(u,v)=>[x,y-v*h-(v===1?.5*w*(1-Math.abs(u-.5)*2):0),z+u*w],cc=i===1&&u0===.1?mixc(k,k2,.85):c;ct(P(u0,a),P(u1,a),P(u1,b),cc,wa,wa,wb,ph,2.2);ct(P(u0,a),P(u1,b),P(u0,b),cc,wa,wb,wb,ph,2.2);if(i===n-1&&u0===.1)ct(P(.1,1),P(.9,1),P(.5,1),cc,wb,wb,wb,ph,2.2)}}};
  const bunting=(a,b,sag,n,h)=>{const ks=[C.wine,C.ivory,C.navy,C.gold];let q=null;for(let i=0;i<=n;i++){const t=i/n,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t];if(q)ct(q,p,[(p[0]+q[0])/2,(p[1]+q[1])/2-h,(p[2]+q[2])/2],ks[i%4],0,0,.07,i*.6,4);q=p}};

  // ---------- 관람석 ----------
  const Z=60.8,white=C.white,stone=C.stone,CB=[.672,.995],FB=[.339,.661];
  const crowd=(xa,xb,y,z,k)=>{const r=k%5,u=rr(0,3),v0=CB[0]+(4-r)/9*(CB[1]-CB[0])*1.6,sh=rr(.92,1.08)*(1.22-.02*k);B.pic([xb,y,z],[xa,y,z],[xa,y+1.3,z],[xb,y+1.3,z],u,u+(xb-xa)/10,v0,v0+(CB[1]-CB[0])*1.9/9,[sh,sh*.96,sh*.86],0)};
  const glass=(a,b,y0,y1,k=1)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);B.pic([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],a[0]/10.2,a[0]/10.2+l/10.2,FB[0],FB[0]+(FB[1]-FB[0])*Math.min(1,(y1-y0)/6.8),[k,k*.95,k*.86],1)};
  const roof=(xa,xb,y,z0,z1,lift)=>{const nx=14,nz=8,f=(i,j)=>{const u=i/nx,v=j/nz;return[xa+(xb-xa)*u,y+lift*Math.sin(u*PI)+2.6*(1-v)**1.8-.35*Math.sin(v*PI),z0+(z1-z0)*v]},th=j=>.14+.55*Math.sin(Math.min(1,j/nz+.05)*PI*.5),under=col('#d9b98a');
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=f(i,j),b=f(i+1,j),c=f(i+1,j+1),d=f(i,j+1),dn=(p,q)=>[p[0],p[1]-th(q),p[2]];S.quad(d,c,b,a,white);S.quad(dn(a,j),dn(b,j),dn(c,j+1),dn(d,j+1),under)}
    for(let i=0;i<nx;i++){const a=f(i,0),b=f(i+1,0);S.quad([b[0],b[1]-.2,b[2]-.03],[a[0],a[1]-.2,a[2]-.03],[a[0],a[1]+.04,a[2]-.03],[b[0],b[1]+.04,b[2]-.03],C.brass)}
    for(const i of[0,nx])for(let j=0;j<nz;j++){const a=f(i,j),b=f(i,j+1);S.quad([a[0],a[1]-th(j),a[2]],[b[0],b[1]-th(j+1),b[2]],b,a,white)}
    for(let i=0;i<=nx;i++)for(let j=0;j<nz;j++){const a=f(i,j),b=f(i,j+1),x=a[0];const l=.14+.34*j/nz,m=.14+.34*(j+1)/nz,q=(e,p,y)=>[x+e,p[1]-y,p[2]];for(const e of[-.1,.1])S.quad(q(e,a,th(j)+l),q(e,b,th(j+1)+m),q(e,b,th(j+1)),q(e,a,th(j)),stone,[Math.sign(e),0,0]);S.quad(q(-.1,a,th(j)+l),q(.1,a,th(j)+l),q(.1,b,th(j+1)+m),q(-.1,b,th(j+1)+m),stone)}};
  const hedgeBox=(xa,xb,z0,z1,h)=>{const v1=HB[0]+(HB[1]-HB[0])*h/1.27;B.pic([xb,0,z0],[xa,0,z0],[xa,h,z0],[xb,h,z0],xa/1.9,xb/1.9,HB[0],v1,cr([0,0,-1],1),2);B.pic([xb,h,z0],[xa,h,z0],[xa,h,z1],[xb,h,z1],xa/1.9,xb/1.9,HB[0],HB[0]+(v1-HB[0])*.9,cr([0,1,0],1),2);for(const x of[xa,xb])B.pic([x,0,z0],[x,0,z1],[x,h,z1],[x,h,z0],0,.4,HB[0],v1,cr([x===xa?-1:1,0,0],1),2)};
  const block=(xa,xb,tall)=>{
    S.box(xa,xb,0,1.5,Z,Z+.4,stone);S.box(xa,xb,1.5,1.62,Z-.06,Z+.46,C.brass);hedgeBox(xa,xb,Z-.9,Z-.1,.8);
    for(let x=xa;x<xb-1;x+=4)S.box(x+.3,x+3.7,.35,1.2,Z-.03,Z,C.white);
    for(let r=0;r<9;r++)crowd(xa,xb,1.25+r*.54,Z+.7+r*.9,r);
    S.box(xa,xb,6.0,6.5,Z+7.4,Z+9.4,white);S.box(xa,xb,6.46,6.54,Z+7.36,Z+7.42,C.brass);glass([xb,Z+8.9],[xa,Z+8.9],6.5,13.1,1.15);
    for(let x=xa;x<=xb+.1;x+=(xb-xa)/Math.round((xb-xa)/5.1))S.box(x-.14,x+.14,6.5,13.1,Z+8.5,Z+8.95,white);
    S.box(xa,xb,9.65,9.95,Z+8.2,Z+9,white);S.box(xa,xb,13.1,13.7,Z+7.2,Z+17.4,white);S.box(xa,xb,13.64,13.74,Z+7.15,Z+7.22,C.brass);
    S.box(xa,xb,0,13.1,Z+9,Z+17,stone);let top=13.7;
    if(tall){for(let r=0;r<5;r++)crowd(xa,xb,13.6+r*.56,Z+7.9+r*.9,r+2);S.box(xa,xb,13.7,17.4,Z+12.3,Z+12.6,stone);top=17.4}
    roof(xa-1.2,xb+1.2,top+1.2,Z-1.2,Z+18,tall?1.2:.5);
    for(let x=xa+5.1;x<xb-1;x+=10.2)S.cyl(x,Z+7.6,5.6,top+1.6,.15,.12,8,white);
    boxSh(xa,xb,Z,Z+17,top)};
  const tower=(x,h)=>{const a=x-3.2,b=x+3.2,z=Z-.6,e=Z+17.2;glass([b,z],[a,z],1.6,Math.min(h,8.4),1.15);if(h>8.4)glass([b,z],[a,z],8.4,h,1.15);S.box(a-.1,b+.1,0,1.6,z-.1,e,stone);
    for(let y=1.6;y<h-1;y+=6.8)for(const q of[[a,z,a,e],[b,e,b,z]])glass([q[0],q[1]],[q[2],q[3]],y,Math.min(h,y+6.8),q[0]===a?1.1:.8);
    for(const px of[a,x-1.1,x+1.1,b])S.box(px-.18,px+.18,0,h+.2,z-.28,z+.1,white);for(const y of[1.6,5,8.4,11.8])if(y<h)S.box(a-.2,b+.2,y-.16,y+.16,z-.2,e,white);S.box(a-.6,b+.6,h,h+.5,z-.7,e+.4,white);S.box(a-.66,b+.66,h+.26,h+.40,z-.76,e+.46,C.brass);S.box(a+.8,b-.8,h+.5,h+2,z+.8,z+6,stone);S.cyl(x,z+3,h+2,h+9,.07,.04,6,C.steel);flag(x,h+8.8,z+3,3,1.7,C.wine,C.gold);boxSh(a,b,z,e,h)};
  block(-36,-4,0);block(4,42,1);block(50,94,0);tower(-39.6,14.8);tower(0,19.5);tower(46,19.5);tower(97.6,14.8);
  // 첫 굽은 길 바깥의 클럽하우스: 곧은 길을 달릴 때 정면에 보인다
  {const n0=[S.p.length,B.p.length,cloth.p.length],sh=shadowBox.length;block(-23,-3.2,0);block(3.2,23,0);tower(0,18.5);tower(-26.4,12.4);tower(26.4,12.4);shadowBox.length=sh;const a=CLUB,r=RADIUS+15,cx=H+Math.sin(a)*r,cz=Math.cos(a)*r,c=Math.cos(a),e=Math.sin(a),turn=(A,i0,o)=>{for(let i=i0;i<A.length;i+=3){const x=A[i],z=A[i+2]-(o?Z:0);A[i]=x*c+z*e+(o?cx:0);A[i+2]=-x*e+z*c+(o?cz:0)}};
    turn(S.p,n0[0],1);turn(S.n,n0[0],0);turn(B.p,n0[1],1);turn(B.n,n0[1],0);turn(cloth.p,n0[2],1)}
  for(const[x,y]of[[12,21.3],[23,21.9],[34,21.3]]){S.cyl(x,Z+2,y-1.4,y+5,.06,.04,6,C.steel);flag(x,y+4.9,Z+2,2.6,1.5,x===23?C.gold:C.navy,C.ivory)}
  // 앞쪽 길가: 깃대와 줄 깃발
  const bk=[C.wine,C.navy,C.green,C.wine];let prev=null;
  for(let i=0;i<=15;i++){const x=-74+i*9.9,z=RADIUS+9.5;S.cyl(x,z,0,.5,.16,.12,8,C.brass);S.cyl(x,z,.5,7.2,.065,.05,7,C.white);S.ball(x,7.3,z,.15,C.gold);S.box(x-.03,x+.03,6.75,6.82,z,z+1.35,C.brass);banner(x,6.75,z+.12,1.15,3.1,bk[i%4],C.gold);if(prev!=null)bunting([prev,3.5,z],[x,3.5,z],.5,18,.42);prev=x;boxSh(x-.06,x+.06,z-.06,z+.06,7)}
  // 등기둥
  for(let i=0;i<44;i++){const s=i/44*LEN+6,o=home(s)||i%2?-11.9:12.2,p=at(s,o);S.cyl(p.x,p.z,0,.45,.15,.1,7,C.dark);S.cyl(p.x,p.z,.45,3.7,.055,.04,6,C.dark);S.cyl(p.x,p.z,3.7,4.15,.10,.20,6,col('#ffe2a8'));S.cyl(p.x,p.z,4.15,4.42,.25,.02,6,C.dark);boxSh(p.x-.08,p.x+.08,p.z-.08,p.z+.08,4.2)}
  // ---------- 결승 문 ----------
  {const a=RADIUS-9.9,b=RADIUS+9.9;for(const z of[a,b]){S.box(-.75,.75,0,.9,z-.75,z+.75,stone);S.box(-.8,.8,.9,1.02,z-.8,z+.8,C.brass);S.box(-.45,.45,1,6.6,z-.45,z+.45,white);for(const q of[-.47,.47])S.box(-.1,.1,1.4,6.2,z+q-.02,z+q+.02,C.brass);S.ball(0,8.6,z,.46,C.gold)}
    S.box(-.5,.5,6.5,8.1,a-.5,b+.5,C.navy);S.box(-.56,.56,6.42,6.54,a-.55,b+.55,C.brass);S.box(-.56,.56,8.04,8.16,a-.55,b+.55,C.brass);
    const n=40,w=(b-a-1)/n;for(let i=0;i<n;i++)for(let j=0;j<2;j++)if((i+j)%2)for(const x of[-.515,.515]){const z=a+.5+i*w,y=6.75+j*.5;S.quad([x,y,z],[x,y,z+w],[x,y+.5,z+w],[x,y+.5,z],C.white,[Math.sign(x),0,0])}
    for(const x of[-.53,.53])for(const y of[6.7,7.78])S.box(x-.02,x+.02,y,y+.05,a+.5,b-.5,C.gold);
    // 가운데 금빛 편자 장식
    S.box(-.6,.6,6.3,8.5,RADIUS-1.35,RADIUS+1.35,C.wine);for(const y of[6.25,8.45])S.box(-.64,.64,y,y+.1,RADIUS-1.4,RADIUS+1.4,C.gold);const sh=shoeGeo(1.5,.2);for(const x of[-.66,.66])S.add(sh,new THREE.Matrix4().makeRotationY(PI/2).setPosition(x,7.42,RADIUS),C.gold);
    for(const x of[-.6,.6]){bunting([x,6.4,a+.5],[x,6.4,RADIUS-1.3],.35,14,.4);bunting([x,6.4,RADIUS+1.3],[x,6.4,b-.5],.35,14,.4)}boxSh(-.5,.5,a,b,7.5);
    // 안쪽 결승 기둥
    const p=at(1.6,-9.5);S.cyl(p.x,p.z,0,3.2,.09,.07,8,C.white);for(let i=0;i<4;i++)S.cyl(p.x,p.z,.5+i*.66,.83+i*.66,.1,.1,8,C.wine);S.add(new THREE.TorusGeometry(.5,.09,8,24),new THREE.Matrix4().makeRotationY(PI/2).setPosition(p.x,3.75,p.z),C.gold);S.add(new THREE.CylinderGeometry(.34,.34,.07,20).rotateZ(PI/2),new THREE.Matrix4().setPosition(p.x,3.75,p.z),C.wine)}
  // ---------- 뒤쪽 곧은 길의 꽃문 ----------
  {const AS=(q=>q.s+q.len*.2)(PARTS.filter(p=>!p.k&&p.s>200)[1]),m=32,f=(t,r)=>{const a=PI*t;return[Math.cos(a)*(10.9+r),Math.sin(a)**.75*(6.6+r)]};for(let i=0;i<m;i++){const a=f(i/m,0),b=f((i+1)/m,0),c=f((i+1)/m,1.1),d=f(i/m,1.1),P=(q,o)=>{const e=at(AS-o,q[0]);return[e.x,q[1],e.z]},u=i*.4,sh=rr(.9,1.1),v=HB[0]+(HB[1]-HB[0])*.85;
    for(const o of[-.7,.7])B.pic(P(a,o),P(b,o),P(c,o),P(d,o),u,u+.4,HB[0],v,cr([Math.sign(o),0,0],sh),2);B.pic(P(a,-.7),P(b,-.7),P(b,.7),P(a,.7),u,u+.4,HB[0],v,cr([0,-1,0],sh),2);B.pic(P(d,-.7),P(c,-.7),P(c,.7),P(d,.7),u,u+.4,HB[0],v,cr([0,1,0],sh),2);
    const e=f((i+.5)/m,.55);for(const o of[-.85,.85])if(e[1]>.9&&i%2){const q=at(AS-o,e[0]);card([6,7,8][(i>>1)%3],q.x,q.z,.95,{y:e[1]-.5,k:1})}}for(const e of[-11,11]){const q=at(AS,e);boxSh(q.x-.6,q.x+.6,q.z-.6,q.z+.6,6)}}
  // ---------- 급하게 굽은 길의 화살표 판: 바깥쪽에 서서 어느 쪽으로 도는지 알려 준다 ----------
  for(const p of PARTS){if(!p.k||p.r>30)continue;const e=p.k>0?1:-1,n=6;for(let i=0;i<n;i++){const s=p.s+p.len*(.12+i/n*.95),q=at(s,e*9.95),yaw=p.yaw+p.k*(s-p.s),f=[-Math.sin(yaw),-Math.cos(yaw)],o=[-f[1],f[0]],w=1.15,
      R=[o[0]*.8-f[0]*e*.6,o[1]*.8-f[1]*e*.6],pt=(u,y,g=0)=>[q.x+R[0]*u*w-f[0]*g-o[0]*e*g,y,q.z+R[1]*u*w-f[1]*g-o[1]*e*g];
      S.quad(pt(-1,1.15),pt(1,1.15),pt(1,2.75),pt(-1,2.75),C.gold);S.quad(pt(-.94,1.22,.03),pt(.94,1.22,.03),pt(.94,2.68,.03),pt(-.94,2.68,.03),C.wine);
      for(const c of[-.45,.15]){const t=-e;S.quad(pt((c+.05)*1-.1*t,1.35,.06),pt(c+.25-.1*t,1.35,.06),pt(c+.25+.35*t,1.95,.06),pt(c+.05+.35*t,1.95,.06),C.ivory);S.quad(pt(c+.05+.35*t,1.95,.06),pt(c+.25+.35*t,1.95,.06),pt(c+.25-.1*t,2.55,.06),pt(c+.05-.1*t,2.55,.06),C.ivory)}
      for(const u of[-.8,.8]){const b=pt(u,0,-.06);S.cyl(b[0],b[2],0,1.3,.05,.05,5,C.white)}}}
  // ---------- 남은 거리 표지 ----------
  const num=document.createElement('canvas');num.width=512;num.height=256;const nc=num.getContext('2d'),np=[],nu=[];nc.textAlign='center';nc.textBaseline='middle';
  for(let i=1;i<=5;i++){const cx=((i-1)%4)*128,cy=i>4?128:0;nc.fillStyle='#c9963e';nc.fillRect(cx,cy,128,128);nc.fillStyle='#14233f';nc.fillRect(cx+6,cy+6,116,116);nc.fillStyle='#fff6df';nc.font='700 58px Georgia,serif';nc.fillText(i*100,cx+64,cy+68);
    const s=LEN-i*100,p=at(s,-9.75),o=side(s),fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw),W=.72,y0=1.75,y1=3.19,X=k=>[p.x+o[0]*W*k-fx*.1,p.z+o[1]*W*k-fz*.1];S.cyl(p.x,p.z,0,3.3,.07,.06,7,C.white);S.ball(p.x,3.36,p.z,.12,C.gold);boxSh(p.x-.4,p.x+.4,p.z-.1,p.z+.1,3);
    const[ax,az]=X(-1),[bx,bz]=X(1),u0=cx/512,v1=1-cy/256,u1=u0+.25,v0=v1-.5;np.push(ax,y0,az,bx,y0,bz,bx,y1,bz,ax,y0,az,bx,y1,bz,ax,y1,az);nu.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1)}

  // ---------- 나무와 꽃 ----------
  // 바깥 가로수: 구간마다 다른 나무가 줄지어 선다
  for(let s=H+10;s<LEN-H-8;s+=8.4){if(club(s,14))continue;const c=[2,1,0,2,1,3][Math.floor((s-H)/34)%6];onPath(rnd()<.14?5:c,s+rr(-.8,.8),rr(14.2,15.4),rr(8.6,10.8)*(c===3?.85:1),{t:rr(.94,1.06)})}
  const belt=(d,gap,h0,h1,set,t)=>{for(let s=0;s<LEN;s+=gap*1.1){const p=at(s,d);if(p.z>0&&Math.abs(p.x)<104&&d<46||club(s,d)||Math.abs(near(p.x,p.z)[0]-d)>2)continue;onPath(set[Math.floor(rnd()*set.length)],s,d+rr(-2.5,2.5),rr(h0,h1),{t:rr(t-.06,t+.06)})}};
  belt(21,7.6,9,12.5,[0,0,1,2,1,1,5,3],.92);belt(29,8,10,14,[0,1,1,5,1,0],.86);belt(42,8.4,12,16,[0,1,5,0,1,2],.82);belt(60,10,13,18,[0,1,0,5,1],.8);belt(84,11,15,21,[0,1,5,0],.78);
  for(let x=-84;x<=110;x+=8)card([1,0,5][Math.floor(rnd()*3)],x,RADIUS+EDGE+6+rr(-2,2),rr(12,17),{t:.85});
  [[-58,66],[-50,70],[-66,72],[-74,64],[-47,64.5]].forEach(([x,z],i)=>card([2,1,0,3,2,1,3,0][i],x,z,rr(8.5,11.5)));
  // 안마당
  for(const[c,x,z,h]of[[4,-40,10,9],[4,50,9,9.5],[4,38,-15,8.5],[1,-58,-2,11],[1,66,2,11.5],[2,-64,9,9],[2,73,-9,9.5],[3,-52,-12,7.5],[3,60,14,7],[0,-70,-8,11],[0,80,6,12],[0,22,-18.5,9],[3,30,17,6.5],[2,8,19,7.5],[1,-18,18.5,8],[5,-29,17,8],[5,-26,18.5,7],[0,90,-6,11],[1,-84,4,11],[3,96,10,7.5],[2,-92,-10,8.5],[4,-48,-5,8.5]])card(c,x,z,h);
  card(11,-31,-16.5,8.5,{k:1,t:1.05});
  for(let i=0;i<34;i++){const a=i/34*2*PI,x=LAKE[0]+Math.cos(a)*LAKE[2]*1.04,z=LAKE[1]+Math.sin(a)*LAKE[3]*1.06;i%3?card(9,x,z,rr(1.1,1.8),{t:.9}):card([6,8,7][i%9/3|0],x,z,1,{k:1})}
  // 안쪽 난간 꽃밭: 빛깔을 구간으로 나누고 사이에 둥근 나무를 둔다
  for(let s=-H;s<LEN-H;s+=1.75){const k=Math.floor((s+H)/39),o=(s+H)%39;if(o>33.4){if(o<35.2)onPath(10,s+1.6,-10.6,1.7,{k:1});continue}onPath([7,6,8][k%3],s,-9.5+rr(-.1,.1),rr(.78,.95),{k:1,t:1.06})}
  for(let s=H+5;s<LEN-H-5;s+=2.1){const k=Math.floor(s/26)%5;onPath(k<2?9:[8,6,7][k-2],s,9.75+rr(-.1,.1),k<2?rr(.6,.95):.85,{k:k<2?2:1})}
  for(let s=H+5;s<LEN-H-5;s+=17)onPath(10,s,12,1.5,{k:1});
  // 길가 구경꾼
  for(let x=-73;x<74;x+=2.15){if(Math.abs(x)<1.6)continue;card(12+Math.floor(rnd()*6),x+rr(-.3,.3),RADIUS+10.5+rr(-.25,.5),rr(1.85,1.95),{k:.2,t:rr(.95,1.1)});}

  // ---------- 그림자 지도 ----------
  const sc=document.createElement('canvas');sc.width=2048;sc.height=Math.round(2*SH.z*SH.k);const x2=sc.getContext('2d');x2.fillStyle='#000';x2.fillRect(0,0,sc.width,sc.height);
  const im=tex.cards.image,cw=im.width/3/4,sil=document.createElement('canvas');sil.width=cw*3;sil.height=cw*ROWS;const y2=sil.getContext('2d');y2.drawImage(im,0,0,sil.width,sil.height);y2.globalCompositeOperation='source-in';y2.fillStyle='#fff';y2.fillRect(0,0,sil.width,sil.height);
  const lx=-SUN.x/SUN.y,lz=-SUN.z/SUN.y,ln=Math.hypot(lx,lz),K=SH.k,px=x=>(x+SH.x)*K,pz=z=>(z+SH.z)*K;
  x2.fillStyle='#fff';for(const[a,b,c,d,h]of shadowBox){const P=[[a,c],[b,c],[b,d],[a,d]],q=h*lx,w=h*lz;for(let i=0;i<4;i++){const[e,f]=P[i],[m,n]=P[(i+1)%4];x2.beginPath();x2.moveTo(px(e),pz(f));x2.lineTo(px(m),pz(n));x2.lineTo(px(m+q),pz(n+w));x2.lineTo(px(e+q),pz(f+w));x2.fill()}}
  for(const k of cards){if(k.c===9||k.y>0)continue;const w=k.w*K*.95,h=k.h*K,ox=px(k.x),oz=pz(k.z);x2.globalAlpha=k.c<6?.86:.7;x2.setTransform(-lz/ln*w/cw,lx/ln*w/cw,-lx*h/cw,-lz*h/cw,ox,oz);x2.drawImage(sil,(k.c%3)*cw,Math.floor(k.c/3)*cw,cw,cw,-cw/2,-cw,cw,cw);x2.setTransform(1,0,0,1,0,0);
    if(k.c<6){x2.globalAlpha=.5;const q=w*.3,r=x2.createRadialGradient(ox,oz,0,ox,oz,q);r.addColorStop(0,'#fff');r.addColorStop(1,'rgba(255,255,255,0)');x2.fillStyle=r;x2.fillRect(ox-q,oz-q,q*2,q*2)}}
  const shade=new THREE.CanvasTexture(sc);shade.anisotropy=16;

  // ---------- 그리기 묶음 ----------
  const mesh=(ge,ma,n)=>{const m=new THREE.Mesh(ge,ma);m.frustumCulled=false;m.name=n;g.add(m);return m},attr=(a,n)=>new THREE.BufferAttribute(new Float32Array(a),n),ia=(a,n)=>new THREE.InstancedBufferAttribute(new Float32Array(a),n);
  mesh(S.make(),solid(),'solid');mesh(B.make(),bandMat(),'bands');mesh(new THREE.PlaneGeometry(1800,1800,24,24).rotateX(-PI/2),ground(shade),'ground').renderOrder=1;
  const cg=new THREE.BufferGeometry();cg.setAttribute('position',attr(cloth.p,3));cg.setAttribute('color',attr(cloth.c,3));cg.setAttribute('wave',attr(cloth.w,3));mesh(cg,clothMat(),'cloth');
  const ng=new THREE.BufferGeometry();ng.setAttribute('position',attr(np,3));ng.setAttribute('uv',attr(nu,2));const nt=new THREE.CanvasTexture(num);nt.colorSpace=THREE.SRGBColorSpace;nt.anisotropy=16;mesh(ng,M(`varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,`uniform sampler2D map;varying vec2 vU;varying vec3 vW;void main(){gl_FragColor=vec4(haze(texture2D(map,vU).rgb*1.05,vW),1.);${OUT}}`,{side:THREE.DoubleSide},{map:{value:nt}}),'numbers');
  const q=new THREE.PlaneGeometry(1,1),ig=new THREE.InstancedBufferGeometry();ig.index=q.index;ig.setAttribute('position',q.attributes.position);ig.setAttribute('uv',q.attributes.uv);
  ig.setAttribute('iP',ia(cards.flatMap(k=>[k.x,k.y-k.h*.012,k.z]),3));ig.setAttribute('iA',ia(cards.flatMap(k=>[k.w,k.h,k.c%3,ROWS-1-Math.floor(k.c/3)]),4));ig.setAttribute('iT',ia(cards.flatMap(k=>k.t),3));ig.setAttribute('iK',ia(cards.map(k=>k.k),1));ig.instanceCount=cards.length;
  const tree=mesh(ig,cardMat(),'cards'),sky=mesh(new THREE.SphereGeometry(10,32,16),skyMat(),'sky');sky.renderOrder=5;tree.renderOrder=-1;
  const puff=makePuffs(g);

  // ---------- 해와 하늘 빛 ----------
  const light=new THREE.Group(),sun=new THREE.DirectionalLight('#ffdcab',2.9),hemi=new THREE.HemisphereLight('#cfdcf5','#8b8a55',2);sun.position.copy(SUN).multiplyScalar(60);light.add(sun,sun.target,hemi);
  INFO.parts=Object.fromEntries(g.children.map(m=>[m.name||'etc',(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.geometry.isInstancedBufferGeometry?m.geometry.instanceCount:1)]));
  const Q=new THREE.Quaternion(),T=V(),R=V(),F=V();let mini=false;
  return{group:g,light,
    setMini(b){mini=!!b;U.uMini.value=b?1:0;U.uHz.value=b?0:1;sky.visible=!b;tree.material.blendSrcAlpha=b?THREE.OneFactor:THREE.ZeroFactor;tree.material.blendDstAlpha=b?THREE.ZeroFactor:THREE.OneFactor},
    update(dt,time,camera){U.uT.value=time%3600;g.updateWorldMatrix(true,false);camera.updateWorldMatrix(true,false);g.matrixWorld.decompose(T,Q,R);U.uS.value=R.x;U.uSun.value.copy(SUN).applyQuaternion(Q);U.uUp.value.set(0,1,0).applyQuaternion(Q);
      // 그림판은 카메라의 오른쪽을 따라 눕지 않고 선다. 작은 판에서는 내려다보는 만큼 살짝 젖힌다
      const e=camera.matrixWorld.elements;F.set(-e[8],-e[9],-e[10]);R.crossVectors(F,U.uUp.value);if(R.lengthSq()<1e-4)R.set(e[0],e[1],e[2]);U.uRt.value.copy(R.normalize());T.crossVectors(R,F).normalize();U.uBu.value.copy(U.uUp.value).lerp(T,mini?.5:0).normalize();
      U.uCam.value.setFromMatrixPosition(camera.matrixWorld);g.worldToLocal(U.uCam.value);puff.update(dt)},
    dust:puff.dust,boostTrail:puff.boost,info:INFO,
    dispose(){g.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});shade.dispose();nt.dispose();g.removeFromParent();light.removeFromParent()}}}

// ---------- 흙먼지·잔디 조각과 부스터 빛 ----------
const PV=`attribute vec3 iP,iV;attribute vec4 iA;varying vec2 vU;varying vec4 vA;varying vec3 vW;
void main(){vU=uv-.5;vA=iA;vec4 w=modelMatrix*vec4(iP,1.);
#ifdef STREAK
  vec3 u=normalize(mat3(modelMatrix)*iV),r=normalize(cross(u,cameraPosition-w.xyz));w.xyz+=(r*vU.x*iA.x*.16+u*vU.y*iA.x*2.6)*uS;
#else
  float a=iA.z*6.28;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*vU;w.xyz+=(uRt*q.x+uBu*q.y)*iA.x*uS;
#endif
  vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
function makePuffs(g){
  const N=96,mk=(n0,fs,o)=>{const q=new THREE.PlaneGeometry(1,1),ge=new THREE.InstancedBufferGeometry();ge.index=q.index;ge.setAttribute('position',q.attributes.position);ge.setAttribute('uv',q.attributes.uv);const A={};for(const[n,s]of[['iP',3],['iV',3],['iA',4]]){A[n]=new THREE.InstancedBufferAttribute(new Float32Array(N*s),s);A[n].setUsage(THREE.DynamicDrawUsage);ge.setAttribute(n,A[n])}ge.instanceCount=0;const m=new THREE.Mesh(ge,M(PV,fs,o));m.frustumCulled=false;m.renderOrder=8;m.visible=false;m.name=n0;g.add(m);return{m,ge,A,list:[]}};
  // iA: 크기, 투명도, 씨앗, 갈래(0 먼지, 1 잔디 조각)
  const D=mk('dust',`varying vec2 vU;varying vec4 vA;varying vec3 vW;void main(){float r=length(vU)*2.;float a;vec3 c;if(vA.w>.5){a=smoothstep(.9,.7,r+ns(vU*7.+vA.z*50.)*.5);c=mix(vec3(.05,.08,.02),vec3(.17,.12,.06),vA.z);}else{float n=ns(vU*5.+vA.z*37.)*.6+ns(vU*11.+vA.z*91.)*.4;a=smoothstep(1.,.15,r+(n-.5)*.9)*.8;c=vec3(.62,.50,.33)*(.75+.5*n+.3*vU.y);}a*=vA.y;if(a<.01)discard;gl_FragColor=vec4(haze(c,vW),a);${OUT}}`,OVER),
    G=mk('boost',`varying vec2 vU;varying vec4 vA;void main(){vec2 q=abs(vU)*2.;float k=smoothstep(1.,0.,q.x)*smoothstep(1.,.1,q.y);k*=k;vec3 c=mix(vec3(1.,.30,.0),vec3(1.,.74,.20),k);gl_FragColor=vec4(c*1.15,min(1.,k*1.25)*vA.y*.9);${OUT}}`,{...OVER,defines:{STREAK:1}});
  const push=(o,e)=>{if(o.list.length>=N)o.list.shift();o.list.push(e)},R=k=>(Math.random()-.5)*k;
  return{dust(p,k=1){const n=k>.6?2:1;for(let i=0;i<n;i++)if(Math.random()<.35+k*.65)push(D,{x:p.x+R(.5),y:p.y+.12,z:p.z+R(.5),vx:R(1.1),vy:.5+Math.random()*.7,vz:R(1.1),t:0,l:.75+Math.random()*.5,s:.35+.5*k,gr:1.7,o:.34*k+.06,w:0});for(let i=0;i<3;i++)if(Math.random()<k)push(D,{x:p.x+R(.3),y:p.y+.05,z:p.z+R(.3),vx:R(3.4),vy:2+Math.random()*2.6,vz:R(3.4),t:0,l:.6+Math.random()*.3,s:.04+Math.random()*.07,gr:0,o:1,w:1})},
    boost(p,yaw){const fx=-Math.sin(yaw),fz=-Math.cos(yaw);for(let i=0;i<3;i++){const s=R(1.7),b=Math.random()*1.4;push(G,{x:p.x-fx*b-fz*s,y:p.y+.25+Math.random()*1.9,z:p.z-fz*b+fx*s,vx:-fx*5,vy:R(.5),vz:-fz*5,t:0,l:.3+Math.random()*.28,s:.45+Math.random()*.6,gr:.2,o:.95,w:0})}},
    update(dt){for(const o of[D,G]){let n=0;o.list=o.list.filter(e=>(e.t+=dt)<e.l);for(const e of o.list){if(e.w)e.vy-=12*dt;else if(o===D){e.vx*=1-dt*1.6;e.vz*=1-dt*1.6;e.vy*=1-dt*1.4}e.x+=e.vx*dt;e.y=Math.max(.03,e.y+e.vy*dt);e.z+=e.vz*dt;const k=e.t/e.l;o.A.iP.setXYZ(n,e.x,e.y,e.z);o.A.iV.setXYZ(n,e.vx,e.vy,e.vz);o.A.iA.setXYZW(n,e.s*(1+e.gr*k),e.o*(e.w?1-k*k:(1-k)*Math.min(1,k*9+.2)),e.sd??=Math.random(),e.w);n++}
      o.ge.instanceCount=n;o.m.visible=n>0;if(n)for(const a of Object.values(o.A))a.needsUpdate=true}}}}

// ---------- 길 위의 물건 ----------
// 편자: 아래가 벌어진 고리를 두껍게 뽑고 못 구멍을 뚫는다
function shoeGeo(h,t){const s=new THREE.Shape(),r=h*.47,w=h*.2,A=PI*.15,n=26,P=(R,k)=>{const a=-PI/2+A+(2*PI-2*A)*k;return[Math.cos(a)*R*.9,Math.sin(a)*R*1.06]};
  for(let i=0;i<=n;i++){const[x,y]=P(r,i/n);i?s.lineTo(x,y):s.moveTo(x,y)}for(let i=n;i>=0;i--)s.lineTo(...P(r-w*(.72+.28*Math.sin(i/n*PI)),i/n));
  for(const k of[.14,.25,.36,.64,.75,.86]){const o=new THREE.Path();o.absellipse(...P(r-w*.48,k),h*.026,h*.026,0,2*PI);s.holes.push(o)}
  return new THREE.ExtrudeGeometry(s,{depth:t*.5,bevelEnabled:true,bevelThickness:t*.25,bevelSize:h*.025,bevelSegments:2,curveSegments:5}).translate(0,0,-t*.25)}
export function makeItems(){
  const SPIN=`float ph=uT*2.2+modelMatrix[3].x*.5/uS+modelMatrix[3].z*.5/uS,sp=sin(ph)*.75;`;
  const sg=shoeGeo(.92,.16),sm=M(`varying vec3 vN,vW;void main(){${SPIN}mat2 r=mat2(cos(sp),sin(sp),-sin(sp),cos(sp));vec3 p=position,n=normal;p.xz=r*p.xz;n.xz=r*n.xz;p.y+=1.1+sin(ph*1.3)*.06;vN=mat3(modelMatrix)*n;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `varying vec3 vN,vW;void main(){vec3 n=normalize(vN),v=normalize(vW-cameraPosition),r=reflect(v,n);float y=dot(r,uUp);vec3 c=mix(vec3(.50,.20,.02),vec3(1.,.62,.12),smoothstep(-.7,.25,y));c=mix(c,vec3(1.,.93,.62),smoothstep(.2,.75,y));c+=vec3(1.,.85,.5)*pow(max(dot(r,uSun),0.),14.)*1.2+vec3(1.,.6,.1)*pow(1.-max(-dot(n,v),0.),2.5)*.8;gl_FragColor=vec4(c*1.1,1.);${OUT}}`);
  // 뒤의 은은한 빛과 바닥의 빛 고리를 한 번에 그린다 (uv.x가 2를 넘으면 바닥)
  const hg=new THREE.BufferGeometry(),pp=[],uu=[];for(const[q,o]of[[new THREE.PlaneGeometry(1,1),0],[new THREE.PlaneGeometry(2.3,2.3).rotateX(-PI/2),4]]){const e=q.toNonIndexed();pp.push(...e.attributes.position.array);for(let i=0;i<6;i++)uu.push(e.attributes.uv.getX(i)+o,e.attributes.uv.getY(i))}hg.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));hg.setAttribute('uv',new THREE.Float32BufferAttribute(uu,2));
  const hm=M(`varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(uv.x>2.?position+vec3(0.,.04,0.):vec3(0.,1.1,0.),1.);if(uv.x<2.)w.xyz+=(uRt*position.x+uBu*position.y)*2.7*uS;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `varying vec2 vU;void main(){float f=step(2.,vU.x);vec2 p=(vU-vec2(4.*f+.5,.5))*2.;float r=length(p),an=atan(p.y,p.x),k;if(f>.5)k=smoothstep(.22,0.,abs(r-.62))*.75+smoothstep(.8,0.,r)*.25;else{float ray=pow(.5+.5*sin(an*7.+uT*.9),3.)*.5+pow(.5+.5*sin(an*5.-uT*1.3),4.)*.5;k=pow(max(0.,1.-r),2.2)*(.55+.75*ray);}k*=.85+.15*sin(uT*4.);gl_FragColor=vec4(mix(vec3(1.,.47,.04),vec3(1.,.80,.34),k),min(1.,k*1.15)*smoothstep(1.,.85,r));${OUT}}`,OVER);
  const mg=new THREE.PlaneGeometry(2.7,3.6).rotateX(-PI/2),mm=M(`varying vec2 vU;varying vec3 vW;varying float vS;void main(){vU=uv*2.-1.;vS=fract(modelMatrix[3].x/uS*.37+modelMatrix[3].z/uS*.21)*40.;vec4 w=modelMatrix*vec4(position+vec3(0.,.025,0.),1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `varying vec2 vU;varying vec3 vW;varying float vS;void main(){vec2 q=vU*vec2(1.35,1.8);float n=ns(q*1.5+vS)*.72+ns(q*4.1+vS)*.28,r=length(vU)+(n-.5)*.55,a=smoothstep(.92,.66,r+(ns(q*14.+vS)-.5)*.10),wet=smoothstep(.60,.50,r+(ns(q*3.2+vS+9.)-.5)*.5);if(a<.01)discard;
    float e=.03;vec2 g=vec2(ns((q+vec2(e,0.))*4.+vS)-ns((q-vec2(e,0.))*4.+vS),ns((q+vec2(0.,e))*4.+vS)-ns((q-vec2(0.,e))*4.+vS))/e;vec3 N=normalize(uUp+vec3(g.x,0.,g.y)*mix(.13,.012,wet)),v=normalize(vW-cameraPosition),R=reflect(v,N);
    vec3 c=mix(vec3(.120,.062,.028),vec3(.040,.021,.010),smoothstep(.72,.5,r))*(SUNC*max(dot(N,uSun),0.)*1.3+SKYC);float f=.05+.6*pow(1.-max(-dot(v,N),0.),3.);c+=vec3(.62,.50,.38)*f*wet*.26+vec3(1.4,1.1,.7)*pow(max(dot(R,uSun),0.),60.)*(wet+.2);gl_FragColor=vec4(haze(c,vW),a*.96);${OUT}}`,{...OVER,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const gateGeo=(()=>{const S=new Geo(),hi=[],mark=(x=0,z=0,k=0)=>{while(hi.length<S.p.length)hi.push(x,z,k)},w=C.white,pad=C.green,Z0=-1.75,Z1=1.75,L=[-4.5,-1.5,1.5,4.5];
    for(const l of L){for(const e of[-1,1]){const x=l+e*.78;S.box(x-.07,x+.07,.35,1.75,Z0+.1,Z1,pad);S.box(x-.09,x+.09,1.75,1.83,Z0,Z1,C.gold);S.box(x-.05,x+.05,0,3.2,Z0-.05,Z0+.1,w);S.box(x-.05,x+.05,0,2.5,Z1-.1,Z1+.05,w);S.box(x-.05,x+.05,2.42,2.52,Z0,Z1,w)}
      S.box(l-.83,l+.83,2.55,3.1,Z0-.1,Z0+.08,C.navy);S.box(l-.83,l+.83,3.1,3.16,Z0-.13,Z0+.11,C.gold);S.box(l-.83,l+.83,2.5,2.56,Z0-.13,Z0+.11,C.gold);S.add(new THREE.CylinderGeometry(.2,.2,.04,18).rotateX(PI/2),new THREE.Matrix4().setPosition(l,2.83,Z0+.1),C.ivory)}
    for(const x of[-3,0,3]){S.box(x-.72,x+.72,2.6,2.75,Z0-.04,Z0+.04,w);S.box(x-.72,x+.72,.5,.6,Z0-.04,Z0+.04,w);S.box(x-.72,x+.72,2.42,2.5,Z1-.1,Z1,w)}
    S.box(-6.4,6.4,3.2,3.42,-1.95,-1.6,w);S.box(-6.4,6.4,3.42,3.47,-1.98,-1.57,C.gold);for(const x of[-6.1,6.1]){S.box(x-.14,x+.14,0,3.2,-1.9,-1.62,w);S.ball(x,3.66,-1.77,.2,C.gold);S.cyl(x,1.6,0,.6,.3,.3,10,C.dark,true)}mark();
    for(const l of L)for(const e of[-1,1]){const h=l+e*.72,x0=Math.min(h,l+e*.02),x1=Math.max(h,l+e*.02);S.box(x0,x1,.5,2.1,Z0-.13,Z0-.07,w);S.box(x0+.07,x1-.07,.62,1.26,Z0-.15,Z0-.05,C.wine);S.box(x0+.07,x1-.07,1.34,1.98,Z0-.15,Z0-.05,C.wine);S.box(x0,x1,1.28,1.32,Z0-.155,Z0-.045,C.gold);mark(h,Z0-.1,e*2)}
    const g=S.make();g.setAttribute('hinge',new THREE.BufferAttribute(new Float32Array(hi),3));return g})();
  sg.boundingSphere=new THREE.Sphere(V(0,1.1,0),.9);hg.boundingSphere=new THREE.Sphere(V(0,1,0),2.2);
  // 뛰어넘는 울타리: 네모난 생울타리에 흰 기둥과 금빛 띠, 양옆 날개
  const FB2=(()=>{const S=new Geo(),B=new Geo(1),W=7.75,h=.86,v0=.006,v1=.006+.322*h/1.27,k=n=>[.95*n,.93*n,.84*n],q=(a,b,c,d,n)=>B.pic(a,b,c,d,0,2*W/1.9,v0,v1,k(n),2);
    q([-W,0,.5],[W,0,.5],[W,h,.3],[-W,h,.3],1);q([W,0,-.5],[-W,0,-.5],[-W,h,-.3],[W,h,-.3],.7);q([-W,h,.3],[W,h,.3],[W,h,-.3],[-W,h,-.3],1.45);
    S.box(-W,W,0,.2,.46,.58,C.navy);S.box(-W,W,.2,.25,.45,.59,C.gold);S.box(-W,W,0,.2,-.58,-.46,C.navy);
    for(const x of[-5.17,-2.58,0,2.58,5.17])S.box(x-.06,x+.06,0,h+.02,.36,.56,C.white);S.box(-W,W,h-.02,h+.07,.22,.33,C.white);
    for(const e of[-1,1]){const x=e*(W+.12);S.box(x-.13,x+.13,0,1.75,-.6,.6,C.white);S.box(x-.16,x+.16,1.75,1.84,-.64,.64,C.gold);S.box(x-.15,x+.15,.5,1.5,-.4,.4,C.wine);S.ball(x,2.02,0,.18,C.gold)}
    const s=new THREE.Mesh(S.make(),solid()),b=new THREE.Mesh(B.make(),bandMat());return[s,b]})();
  return{fence(){const o=new THREE.Group();for(const m of FB2){const c=m.clone();c.frustumCulled=false;o.add(c)}return o},
    shoe(){const o=new THREE.Group(),h=new THREE.Mesh(hg,hm);h.renderOrder=7;o.add(new THREE.Mesh(sg,sm),h);return o},
    mud(){const m=new THREE.Mesh(mg,mm);m.renderOrder=1;return m},
    gate(){const o=new THREE.Group(),m=solid({defines:{DOOR:1}});m.uniforms.uOpen={value:0};o.add(new THREE.Mesh(gateGeo,m));o.userData.open=t=>{const k=Math.max(0,Math.min(1,t));m.uniforms.uOpen.value=.92*(1-(1-k)**3)};return o}}}

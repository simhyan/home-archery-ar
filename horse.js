// 경주마와 기수. 몸은 art/horse/horse.bin(뼈 무게가 든 그물), 털 무늬는 coat.webp, 갈기·꼬리는 hair.webp.
// 걷기·속보·구보·질주는 발굽 자리를 먼저 정하고 다리를 거꾸로 풀어(IK) 만든다. 앞은 -z, 단위 m.
import * as THREE from 'three';
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{sin,cos,PI,abs,min,max,sqrt,hypot,atan2,acos,exp}=Math,TAU=PI*2;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)},ease=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt));
// 털빛: 몸 어두운·가운데·밝은 색, 다리 끝, 갈기, 주둥이, 윤기, 점무늬, 이마 흰 줄, 흰 양말(왼앞·오른앞·왼뒤·오른뒤)
export const COATS=[
  {name:'적갈색',dark:'#2a0d05',mid:'#8a3d14',light:'#d07a34',legs:'#0e0b0a',mane:'#15100e',muzzle:'#1d1614',gloss:1,blaze:.5,socks:[0,0,.7,0]},
  {name:'흑마',dark:'#040304',mid:'#1b1614',light:'#4a3c34',legs:'#080707',mane:'#0c0b0c',muzzle:'#0d0c0c',gloss:1.5,blaze:1,socks:[0,0,0,0]},
  {name:'백마',dark:'#77747a',mid:'#d3cfca',light:'#fffaf2',legs:'#6b686c',mane:'#ece6dc',muzzle:'#4c484b',gloss:.6,dapple:1,blaze:0,socks:[0,0,0,0]},
  {name:'황금빛',dark:'#6b3206',mid:'#c9852f',light:'#f6cf82',legs:'#b87a34',mane:'#f4e6c6',muzzle:'#6a4a3a',gloss:1.35,blaze:1,socks:[1,1,1,1]},
  {name:'밤색',dark:'#350f04',mid:'#a04716',light:'#e58d44',legs:'#8a3a12',mane:'#8e4318',muzzle:'#4a2416',gloss:1.15,blaze:1,socks:[0,1,1,1]}];
// ---------- 불러오기 ----------
let D=null,tex=null,wait=null;
const base=new URL('art/horse/',import.meta.url).href;
export const horsesReady=()=>!!D;
export async function loadHorses(onProgress=()=>{}){
  if(D){onProgress(1);return}
  if(!wait)wait=(async()=>{let n=0;const L=new THREE.TextureLoader(),tick=x=>{onProgress(++n/4);return x},img=f=>L.loadAsync(base+f).catch(()=>L.loadAsync(base+f)).catch(()=>{throw Error(f+' 불러오기 실패')}).then(t=>{t.anisotropy=16;return tick(t)});
    const [b,coat,hair,cloth]=await Promise.all([fetch(base+'horse.bin?2').then(r=>{if(!r.ok)throw Error('horse.bin '+r.status);return r.arrayBuffer()}).then(tick),img('coat.webp?2'),img('hair.webp'),img('rider.webp')]);
    coat.wrapS=coat.wrapT=THREE.ClampToEdgeWrapping;hair.wrapS=THREE.RepeatWrapping;tex={coat,hair,cloth};D=parse(b)})().catch(e=>{wait=null;throw e});
  await wait}
const ARR={u1:Uint8Array,u2:Uint16Array,i1:Int8Array};
function parse(buf){const n=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o=4+n,g={};
  for(const [k,m] of Object.entries(h.mesh)){const G=g[k]=new THREE.BufferGeometry();
    for(const [a,[t,c,off,len]] of Object.entries(m.a)){const A=new ARR[t](buf,o+off,len);
      if(a==='index')G.setIndex(new THREE.BufferAttribute(A,1));
      else if(a==='position'){const P=new Float32Array(m.n*3);for(let i=0;i<m.n;i++)for(let j=0;j<3;j++)P[i*3+j]=m.lo[j]+A[i*4+j]/65535*m.size[j];G.setAttribute(a,new THREE.BufferAttribute(P,3))}
      else G.setAttribute(a,new THREE.BufferAttribute(A,c,a!=='skinIndex'))}}
  const bones=h.bones.map(([name,par,p])=>({name,par,p}));
  // 꼬리 뒷마디는 여기서 이어 붙인다
  const t=bones.find(b=>b.name==='tail0').p;for(let i=1;i<=TN;i++)bones.push({name:'tail'+i,par:'tail0',p:[0,t[1]-.02-i*TL,t[2]+.07]});
  const ix=Object.fromEntries(bones.map((b,i)=>[b.name,i]));
  return{g,bones,ix,hair:hairGeo(g.body,bones,ix)}}
// ---------- 갈기와 꼬리 ----------
const TN=7,TL=.125; // 꼬리 마디 수와 마디 길이
function rnd(s){return()=>{s=s*16807%2147483647;return s/2147483647}}
function hairGeo(body,bones,ix){
  const R=rnd(7),P=[],N=[],U=[],H=[],SI=[],SW=[],I=[];let n=0;
  // 꼬리: 가운데 축을 둘러싼 얇은 가닥 띠들. 축 하나마다 마디 뼈 둘에 나눠 붙는다
  const t0=bones[ix.tail0].p,zc=t0[2]+.07,yc=t0[1]-.02;
  for(let k=0;k<38;k++){const a=k*2.399,r0=.004+.012*R(),sp=.012+.075*sqrt(R()),w=.016+.020*R(),len=.5+.6*sqrt(R()),u=R(),uw=.10+.08*R(),seg=7,tw=a+PI/2+(R()-.5)*1.3,cv=(R()-.5)*.11,tone=R();
    for(let j=0;j<=seg;j++){const v=j/seg,L=v*len*TN*TL*1.06,rr=r0+sp*sin(min(1,v*1.2)*PI*.66),x=cos(a)*rr+cv*v*sin(v*6+k),z=sin(a)*rr*.85+cv*v*cos(v*5+k*2),ww=w*(.5+1.1*sin(min(1,v*1.7)*PI/2))*(1-.55*v*v),b=clamp((L-.03)/TL,0,TN-.001),i=b|0,f=b-i;
      for(const s of[-1,1]){P.push(x+cos(tw)*ww*s,yc+.03-L,zc+z+sin(tw)*ww*s);const nl=hypot(x,z)||1;N.push(x/nl*.8,.35,z/nl*.8);U.push(u+uw*(s+1)/2,1-v*.97-.01);H.push(v,0,tone);
        SI.push(ix['tail'+i],ix['tail'+min(TN,i+1)],0,0);SW.push(1-f,f,0,0)}
      if(j<seg)I.push(n,n+2,n+1,n+1,n+2,n+3);n+=2}}
  // 갈기: 목 윗선을 따라 난 짧은 가닥 띠(양쪽으로 조금씩, 오른쪽으로 더 넘어감)
  const pos=body.attributes.position,si=body.attributes.skinIndex,sw=body.attributes.skinWeight,crest=[];
  for(let i=0;i<pos.count;i++)if(abs(pos.getX(i))<1e-4&&pos.getY(i)>1.5&&body.attributes.normal.getY(i)>.3)crest.push(i);
  crest.sort((a,b)=>pos.getZ(a)-pos.getZ(b));
  const near=z=>{let b=crest[0],m=9;for(const i of crest){const d=abs(pos.getZ(i)-z);if(d<m){m=d;b=i}}return b},yAt=z=>{for(let i=1;i<crest.length;i++){const a=pos.getZ(crest[i-1]),b=pos.getZ(crest[i]);if(z<=b)return mix(pos.getY(crest[i-1]),pos.getY(crest[i]),clamp((z-a)/(b-a||1)))}return pos.getY(crest.at(-1))};
  const Z0=-1.2,Z1=-.4,NM=46;
  for(let k=0;k<NM;k++){const fl=k<5,z=fl?-1.235-R()*.03:mix(Z0,Z1,(k-5+R()*.7)/(NM-5)),y=yAt(z)-.012,side=fl?(k%2?1:-1)*.35:(k%3?1:-1),len=(fl?.2:.2+.09*R())*(1-.45*ss(-.62,-.4,z)),w=.045+.02*R(),u=R(),uw=.2,b=near(z),seg=4,slope=.55;
    for(let j=0;j<=seg;j++){const v=j/seg,L=v*len,out=sin(min(1,v*1.6)*PI/2)*(.045+.03*R()*0+.035*v),dn=L*(.15+.85*v),up=.028*sin(v*PI);
      for(const s of[-1,1]){const dz=s*w*.5*(1+.3*v);P.push(side*out*(fl?.5:1)+(fl?side*.02:0),y+up-dn*.82-dz*slope*(1-v)*(fl?0:1),z+dz+(fl?-L*.42:L*.28));N.push(side*.75,.6,fl?-.5:.1);U.push(u+uw*(s+1)/2,1-v*.97-.02);H.push(v,1,R()*.15+k*.13);
        for(let q=0;q<4;q++){SI.push(si.getComponent(b,q));SW.push(sw.getComponent(b,q))}}
      if(j<seg)I.push(n,n+2,n+1,n+1,n+2,n+3);n+=2}}
  const G=new THREE.BufferGeometry(),F=(a,c)=>new THREE.Float32BufferAttribute(a,c);G.setAttribute('position',F(P,3));G.setAttribute('normal',F(N,3));G.setAttribute('uv',F(U,2));G.setAttribute('hair',F(H,3));G.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));G.setAttribute('skinWeight',F(SW,4));G.setIndex(I);return G}
// ---------- 재질 ----------
// 하늘빛이 매끈한 털과 새틴에 비치는 느낌을 환경 그림 없이 흉내 낸다
const SKY=`vec3 skyGloss(vec3 n,vec3 v,float pw){vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 r=reflect(-v,n);float h=dot(r,up),f=pow(1.-clamp(dot(n,v),0.,1.),4.);return mix(vec3(.16,.15,.13),vec3(.95,.98,1.05),smoothstep(-.1,.95,h))*(.05+.6*f)*pow(clamp(h*.5+.5,0.,1.),pw);}`;
function coatMat(i){const c=COATS[i%COATS.length],C=s=>new THREE.Color(s),m=new THREE.MeshStandardMaterial({roughness:.5,metalness:0});
  const u={tCoat:{value:tex.coat},cD:{value:C(c.dark)},cM:{value:C(c.mid)},cL:{value:C(c.light)},cG:{value:C(c.legs)},cH:{value:C(c.mane)},cZ:{value:C(c.muzzle)},gl:{value:c.gloss},dap:{value:c.dapple||0},blz:{value:c.blaze},sock:{value:new THREE.Vector4(...c.socks)}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 ao;varying vec3 vR;varying vec3 vRN;varying float vAO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;vRN=normal;vAO=ao.x;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vR;varying vec3 vRN;varying float vAO;uniform sampler2D tCoat;uniform vec3 cD,cM,cL,cG,cH,cZ;uniform float gl,dap,blz;uniform vec4 sock;float gD,gPt,gEye,gHoof;${SKY}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vor(vec2 p){vec2 i=floor(p),f=fract(p);float d=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h2(i+g),h2(i+g+7.3));d=min(d,length(g+o*.8+.1-f));}return d;}
vec3 coatTex(){const vec2 A=vec2(1./1536.,1./1024.);vec3 n=normalize(vRN);float ax=abs(vR.x);
 vec3 a=texture2D(tCoat,vec2(clamp((vR.z+1.6)*432.,2.,1100.),clamp(vR.y*432.,1.,923.))*A).xyz;
 vec3 b=texture2D(tCoat,vec2(1106.+clamp(ax*600.,1.,214.),clamp(vR.y*600.,1.,1022.))*A).xyz;
 vec3 f=texture2D(tCoat,vec2(1326.+clamp(ax*600.,1.,178.),clamp((vR.y-.85)*600.,1.,784.))*A).xyz;
 vec3 t=texture2D(tCoat,vec2(clamp((vR.z+1.6)*432.,2.,1100.),1024.-(4.+clamp(ax*250.,1.,83.)))*A).xyz;
 vec4 w=vec4(pow(abs(n.x),3.)+.02,pow(max(n.z,0.),3.)*smoothstep(.42,.6,vR.z),pow(max(-n.z,0.),3.)*smoothstep(.92,1.05,vR.y)*smoothstep(-.62,-.72,vR.z),pow(max(n.y,0.),4.)*smoothstep(1.3,1.42,vR.y)*smoothstep(-1.1,-.95,vR.z));
 w/=w.x+w.y+w.z+w.w;return a*w.x+b*w.y+f*w.z+t*w.w;}`)
    .replace('#include <color_fragment>',`vec3 ct=coatTex();gD=ct.x*2.;gPt=smoothstep(.12,.75,ct.y);
 float lum=gD*mix(.82,1.08,ct.z);vec3 cc=mix(cD,cM,smoothstep(.25,1.,lum));cc=mix(cc,cL,smoothstep(.95,2.1,lum)*.85);
 if(dap>0.){vec3 q=vR*vec3(1.,1.,1.);float d=vor(q.zy*17.)*abs(vRN.x)+vor(q.xz*17.)*(1.-abs(vRN.x));float z=smoothstep(.2,.75,vR.z+.9)*smoothstep(.75,1.15,vR.y);cc*=mix(1.,mix(1.06,.66,smoothstep(.22,.62,d)),z*.8);}
 float mz=smoothstep(-1.36,-1.43,vR.z-(vR.y-1.62)*.12),crest=smoothstep(1.36,1.44,vR.y)*(1.-mz)*smoothstep(-1.33,-1.2,vR.z);
 vec3 pt=mix(cG,cH,crest);pt=mix(pt,cZ,mz);gPt=max(gPt,mz*.75);
 float white=0.;{float s0=vR.z<0.?(vR.x<0.?sock.x:sock.y):(vR.x<0.?sock.z:sock.w),e=.30*s0+.03*sin(vR.z*55.)+.02*sin(vR.x*90.);white=s0*smoothstep(e+.02,e-.02,vR.y);
  float bl=smoothstep(.022,.013,abs(vR.x)+.006*sin(vR.y*50.))*smoothstep(1.66,1.72,vR.y)*smoothstep(2.,1.92,vR.y)*smoothstep(-1.15,-1.19,vR.z)*smoothstep(.1,.5,-vRN.z+vRN.y*.4);white=max(white,bl*blz);}
 cc=mix(cc,pt*mix(.55,1.35,smoothstep(.3,1.7,gD)),gPt);cc=mix(cc,vec3(.86,.82,.76)*mix(.75,1.08,clamp(gD*.6,0.,1.)),white);
 gHoof=smoothstep(.098,.088,vR.y-(vR.z<0.?-vR.z-.745:.755-vR.z)*.22);cc=mix(cc,mix(vec3(.07,.06,.055),vec3(.30,.24,.18),max(white,step(.5,dot(cG,vec3(.5)))*.5))*(.8+.25*sin(vR.y*260.)),gHoof);
 gEye=smoothstep(.0245,.0215,length(vec2(vR.z+1.2807,vR.y-1.885)*vec2(1.,1.25)));cc=mix(cc,vec3(.012,.006,.004),gEye);
 float ao=mix(.32,1.,vAO);diffuseColor.rgb=cc*ao;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.52,.62,gPt),.12,gEye);roughnessFactor=mix(roughnessFactor,.35,gHoof);')
    .replace('#include <normal_fragment_maps>',`{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);float b=gD*.0045;vec3 g=sign(dt)*(dFdx(b)*r1+dFdy(b)*r2);normal=normalize(abs(dt)*normal-g*smoothstep(0.,1e-12,abs(dt)));}`)
    .replace('#include <opaque_fragment>',`{vec3 sg=skyGloss(normal,normalize(vViewPosition),2.2)*gl*(1.-.5*gPt)*mix(.35,1.,vAO)*mix(.7,1.25,clamp(gD*.6,0.,1.));vec3 vv=normalize(vViewPosition),hv=normalize(vv+normalize((viewMatrix*vec4(.3,.9,.25,0.)).xyz));float nh=max(dot(normal,hv),0.),sh=(pow(nh,12.)*.16+pow(nh,55.)*.22)*gl*(1.-.6*gPt)*mix(.3,1.,vAO)*mix(.55,1.3,clamp(gD*.6,0.,1.));
 outgoingLight+=sh*mix(vec3(1.,.97,.92),cL*1.5+.2,.45);outgoingLight+=sg*mix(vec3(1.),cL*1.6+.25,.55)*.9+gEye*skyGloss(normal,normalize(vViewPosition),1.)*1.2;}
#include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'horseCoat';return m}
// 가닥 가장자리는 다중 표본으로 다듬되 화면 투명도는 건드리지 않는다(뒤 바탕색이 새어 푸른 테두리가 생기던 것)
function hairMat(i){const c=COATS[i%COATS.length],m=new THREE.MeshStandardMaterial({color:c.mane,roughness:.55,side:THREE.DoubleSide,alphaTest:.5,alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor}),u={tHair:{value:tex.hair},wind:{value:0},tm:{value:0}};m.userData.u=u;
  const V='attribute vec3 hair;varying vec2 vH;varying vec2 vT;uniform float wind,tm;',M=`#include <begin_vertex>
 vT=vec2(hair.x,fract(hair.z*7.31));vH=uv;if(hair.y>.5){float k=hair.x*hair.x,p=hair.z*6.283;float g=sin(tm*(5.+wind*9.)+p*2.+position.z*9.)*.5+sin(tm*(8.+wind*15.)+p*5.)*.35;
 transformed+=k*vec3((.012+.05*wind)*g,wind*(.135+.05*g),wind*(.11+.03*g))+k*vec3(-sign(position.x)*.03*wind,0.,0.);}`;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+V).replace('#include <begin_vertex>',M);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vH;varying vec2 vT;uniform sampler2D tHair;'+SKY).replace('#include <map_fragment>',`vec2 hx=texture2D(tHair,vH).xy;diffuseColor.a=hx.y*mix(1.,smoothstep(.12,.55,hx.x),smoothstep(.15,.95,vT.x));diffuseColor.rgb*=mix(.2,1.8,hx.x)*mix(.5,1.1,min(1.,vT.x*1.6))*mix(.72,1.25,vT.y);`)
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
    .replace('#include <opaque_fragment>',`{vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition),T=normalize(px*dFdy(vH.y)-py*dFdx(vH.y)+1e-9),hv=normalize(normalize(vViewPosition)+normalize((viewMatrix*vec4(.25,.9,.3,0.)).xyz));float q=dot(T,hv),a=sqrt(max(0.,1.-q*q));
 outgoingLight+=(skyGloss(normal,normalize(vViewPosition),3.)*vec3(.3,.28,.25)+pow(a,26.)*.22*(.4+vT.y))*(.25+diffuse*1.6)*smoothstep(.1,.8,hx.x)*1.3;}
#include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'horseHair';return m}
// ---------- 걸음새 ----------
// 빠르기마다: 보폭, 발이 땅에 있는 비율, 발 차례(왼앞·오른앞·오른뒤, 왼뒤가 0), 앞·뒷발 드는 높이, 위아래(한 번·두 번), 몸 기울임, 허리 굽힘, 낮추기, 목, 머리
const GAIT=[
  [0,  1.2,.75, .25,.75,.5,  .05,.04, 0,.004, 0,0, 0, 0,0],
  [1.6,1.75,.62,.25,.75,.5,  .10,.07, 0,.014, .008,.02, .035,-.10,.06],
  [4,  2.7,.42, .5,1,.5,     .20,.15, 0,.035, .012,.04, .02,-.12,.02],
  [8,  4.0,.31, .34,.62,.20, .30,.22, .04,.008, .07,.12, .05,-.28,.16],
  [15, 6.3,.215,.33,.49,.11, .40,.30, .042,0, .075,.22, .065,-.44,.26],
  [24, 8.6,.17, .32,.46,.10, .46,.36, .045,0, .085,.28, .085,-.54,.34]];
function gaitAt(v,o){let i=1;while(i<GAIT.length-1&&v>GAIT[i][0])i++;const a=GAIT[i-1],b=GAIT[i],t=clamp((v-a[0])/(b[0]-a[0]));for(let k=0;k<a.length;k++)o[k]=mix(a[k],b[k],t);return o}
const LEG=[['L',1],['R',1],['L',0],['R',0]]; // 0 왼앞, 1 오른앞, 2 왼뒤, 3 오른뒤
// (z,y) 평면에서 x축 둘레로 도는 계산
const rz=(z,y,a)=>y*sin(a)+z*cos(a),ry=(z,y,a)=>y*cos(a)-z*sin(a),ang=(z,y)=>atan2(-z,-y); // 아래로 곧게 = 0, 앞으로 +
export function makeHorse({coat=0,silk='#b3202a',rider=true}={}){
  if(!D)throw Error('loadHorses를 먼저 기다려야 한다');
  const group=new THREE.Group(),inner=new THREE.Group();group.add(inner);inner.rotation.order='ZYX';
  const B={},list=D.bones.map(b=>{const o=new THREE.Bone();o.name=b.name;o.rotation.order='YXZ';B[b.name]=o;return o}),R={};
  D.bones.forEach((b,i)=>{R[b.name]=b.p;const p=b.par?D.bones[D.ix[b.par]].p:[0,0,0];list[i].position.set(b.p[0]-p[0],b.p[1]-p[1],b.p[2]-p[2]);(b.par?B[b.par]:inner).add(list[i])});
  inner.updateMatrixWorld(true);const skel=new THREE.Skeleton(list),mats=[],meshes=[];
  const add=(g,m)=>{const o=new THREE.SkinnedMesh(g,m);o.frustumCulled=false;o.castShadow=true;o.receiveShadow=false;inner.add(o);o.bind(skel,new THREE.Matrix4());mats.push(m);meshes.push(o);return o};
  add(D.g.body,coatMat(coat));const hairM=hairMat(coat);add(D.hair,hairM);
  // 다리마다 뼈 길이와 처음 각도
  const V=(a,b)=>[R[b][2]-R[a][2],R[b][1]-R[a][1]],legs=LEG.map(([s,f])=>{const n=f?['scap','hum','rad','can','pas','hof']:['fem','tib','met','hpa','hho'];return{f,s,n:n.map(x=>x+s),b:n.map(x=>B[x+s]),top:R[n[0]+s],seg:n.slice(1).map((x,i)=>V(n[i]+s,x+s)),hz:R[n.at(-1)+s][2],hy:R[n.at(-1)+s][1],ph:0,st:false,p:[0,0]}});
  const TOE=[-.085,-.07]; // 발굽 관절에서 발끝까지
  const par=n=>D.bones[D.ix[n]].par;
  const W={};const world=(n,z,y)=>{const w=W[n],r=R[n];return[w[0]+rz(z-r[2],y-r[1],w[2]),w[1]+ry(z-r[2],y-r[1],w[2])]}; // 뼈 n에 붙은 점이 지금 있는 곳
  const set=(n,a)=>{const p=par(n),q=p?W[p]:[0,0,0];W[n]=p?[...world(p,R[n][2],R[n][1]),q[2]+a]:[R[n][2],R[n][1],a];return W[n]};
  const G=[];let ph=Math.random(),t=Math.random()*50,v=0,ln=0,bo=0,sp=0,first=true;
  const tail=Array.from({length:TN+1},()=>({}));let kick=0,kickY=R.pelvis[1];
  const q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),dn=V3(0,-1,0),tv=V3(),tw=V3(),m4=new THREE.Matrix4(),earA=[0,0];
  const rid=rider&&D.g.rider?makeRider({B,R,D,add,silk,inner,W,world}):null;
  function foreleg(L,foot,fp,pp,ext){ // foot: 발굽 관절, fp: 발굽 각, pp: 발목 각
    const [s0,s1,s2,s3,s4]=L.seg,top=L.p,tl=W.thorax[2];
    const fw=clamp((top[0]-.12-foot[0])/.9,-.9,1.1),a0=tl+clamp(fw*.26,-.16,.28),sz=top[0]+rz(...s0,a0),sy=top[1]+ry(...s0,a0);
    const fz=foot[0]-rz(...s4,pp),fy=foot[1]-ry(...s4,pp);
    let a1=tl*.5+clamp(fw*.62+ext*.25,-.45,.85),ez,ey,d;const L2=hypot(...s2),L3=hypot(...s3);
    for(let i=0;i<8;i++){ez=sz+rz(...s1,a1);ey=sy+ry(...s1,a1);d=hypot(fz-ez,fy-ey);if(d<(L2+L3)*.998||a1>1.1)break;a1+=.09}
    d=min(d,(L2+L3)*.9995);const A=acos(clamp((L2*L2+d*d-L3*L3)/(2*L2*d),-1,1)),C=acos(clamp((L3*L3+d*d-L2*L2)/(2*L3*d),-1,1)),dir=ang(fz-ez,fy-ey);
    const r2=dir+A-ang(...s2),r3=dir-C-ang(...s3);
    const b=L.b;b[0].rotation.x=a0-tl;b[1].rotation.x=a1-a0;b[2].rotation.x=r2-a1;b[3].rotation.x=r3-r2;b[4].rotation.x=pp-r3;b[5].rotation.x=fp-pp;return d}
  function hindleg(L,foot,fp,pp){
    const [s0,s1,s2,s3]=L.seg,top=L.p,fz=foot[0]-rz(...s3,pp),fy=foot[1]-ry(...s3,pp),d=hypot(fz-top[0],fy-top[1]);
    let lo=-.64,hi=1.75,z,y;for(let i=0;i<13;i++){const k=(lo+hi)/2,a=-k,c=a+k*.95;z=s0[0]+rz(...s1,a)+rz(...s2,c);y=s0[1]+ry(...s1,a)+ry(...s2,c);if(hypot(z,y)>d)lo=k;else hi=k}
    const k=(lo+hi)/2,a0=ang(fz-top[0],fy-top[1])-ang(z,y),a1=a0-k,a2=a1+k*.95,b=L.b;
    b[0].rotation.x=a0-W.pelvis[2];b[1].rotation.x=a1-a0;b[2].rotation.x=a2-a1;b[3].rotation.x=pp-a2;b[4].rotation.x=fp-pp;return d}
  function update(dt,{speed=0,boost=0,lean=0,spur=0,air=-1,onStep=null}={}){
    const A=air>0&&air<1?sin(PI*air)**.6:0; // 울타리를 넘는 정도: 앞발을 접고 뒷발을 뒤로 뻗는다
    dt=clamp(dt,0,.1);t+=dt;if(first){v=speed;ln=lean;first=false}
    v=ease(v,max(0,speed),9,dt);ln=ease(ln,lean,6,dt);bo=ease(bo,boost,5,dt);sp=ease(sp,spur,spur>sp?28:9,dt);
    gaitAt(v,G);const [,stride,duty,pLF,pRF,pRH,lF,lH,y1,y2,pit,flx,drop,neck,head]=G,go=ss(.12,.9,v),gal=ss(6,13,v),fr=v/stride;
    ph=(ph+fr*dt*(1-.9*A))%1;const C=(c,n=1)=>cos(TAU*n*(ph-c)),idle=1-go,br=sin(t*1.5);
    // 몸통: 위아래, 앞뒤 기울임, 허리 굽힘(뒷다리를 당겨 모을 때 둥글게)
    const bob=go*(y1*C(.86)+y2*C(.25,2))-drop*go-bo*.02+idle*br*.003,pt=go*pit*C(.13),fl=go*flx*(C(.93)+.15);
    W.root=[R.root[2]+go*.02*C(.4),R.root[1]+bob,pt];B.root.position.y=W.root[1];B.root.position.z=W.root[0];B.root.rotation.x=pt;
    const set1=(n,a)=>{B[n].rotation.x=a;return set(n,a)};
    set1('loin',fl*.42);set1('pelvis',fl*.62);set1('thorax',-fl*.16);
    B.thorax.scale.set(1+idle*br*.008,1,1);
    const ya=-ln*.16,wk=go*(1-ss(2.5,4,v)),look=idle*sin(t*.31)*sin(t*.17+1)*.22,low=idle*(ss(.2,.9,sin(t*.13))*-.12);
    const n1=go*neck*.55-pt*.6+gal*.06*C(.48)+wk*.05*C(.1,2)-bo*.05-sp*.04+low,n2=go*neck*.45+gal*.07*C(.46)+wk*.03*C(.1,2)+low,hd=head*go-(n1+n2)*.22-pt*.3-gal*.07*C(.5)+bo*.05+idle*.02*sin(t*.7);
    set1('neck1',n1);set1('neck2',n2);set1('head',hd);B.neck1.rotation.y=ya*.5+look*.4;B.neck2.rotation.y=ya*.6+look*.5;B.head.rotation.y=ya*.4+look*.5;B.head.rotation.z=-ln*.05;
    B.loin.rotation.y=ln*.05+go*(1-gal)*.02*C(0);B.pelvis.rotation.z=go*(1-gal)*.03*C(.2);
    for(let i=0;i<2;i++){const s=i?1:-1,e=B[i?'earR':'earL'];earA[i]=ease(earA[i],idle*max(0,sin(t*(.9+i*.23)+i*2)-.7)*1.6-gal*(.45+.35*bo)-sp*.3,8,dt);e.rotation.set(earA[i],-s*earA[i]*.8,0)}
    inner.rotation.z=-ln*.24;inner.position.x=0;
    // 다리
    const T=stride*duty,off=[pLF,pRF,0,pRH];
    for(let i=0;i<4;i++){const L=legs[i],p=((ph-off[i])%1+1)%1,f=L.f;L.p=world(f?'thorax':'pelvis',L.top[2],L.top[1]);
      const rest=L.hz,cz=mix(rest,f?-.60:.50,gal)+(1-gal)*go*(f?.04:-.03);let z,y=0,fp=0,pp=0;
      const down=p<duty;if(down&&!L.st&&v>.3&&onStep&&A<.1)onStep(i);L.st=down;
      if(down){const s=p/duty,k=ss(.72,1,s)*go;z=cz+(s-.5)*T;fp=-k*(f?.75:.6);pp=sin(min(1,s*1.15)*PI)*(.1+.28*gal)*go-k*.5}
      else{const s=(p-duty)/(1-duty),m=T*(1-duty)/duty*mix(.8,.36,gal),a=cz+T/2,b=cz-T/2,s2=s*s,s3=s2*s;z=(2*s3-3*s2+1)*a+(s3-2*s2+s)*m+(-2*s3+3*s2)*b+(s3-s2)*m;
        const u=f?s**.82:s**.8;y=(f?lF:lH)*sin(PI*u)**1.35*(1+.2*sin(TAU*s));const cu=ss(0,.22,s)*(1-ss(.5,.93,s));
        fp=mix(-(f?.75:.6)*(1-s)*(1-ss(0,.3,s)),-(f?1.5:1.15)*mix(.55,1,gal),cu)+.12*ss(.8,.95,s)*(1-ss(.95,1,s));pp=fp*.82+cu*.1}
      if(A>0){const late=ss(.35,.8,air);z=mix(z,f?rest-.42+late*.15:rest+mix(.55,-.1,late),A);y=mix(y,f?.5-.25*late:.18+.38*late,A);const q=f?mix(-1.5,-.4,late):mix(-1.2,-.8,late);fp=mix(fp,q,A);pp=mix(pp,q*.8,A)}
      // 발끝이 길을 따라가고, 발굽이 들리면 관절도 함께 올라간다
      z=mix(rest,z,go)+TOE[0];y=y*go;fp*=go;pp*=go;const j=[z-rz(...TOE,fp),y+L.hy+TOE[1]-ry(...TOE,fp)];
      if(f)foreleg(L,j,fp,pp,0);else hindleg(L,j,fp,pp);
      const tuck=gal*.05*(f?1:1.3)*(L.s==='L'?1:-1);L.b[f?1:0].rotation.z=tuck*(f?.8:1);}
    // 꼬리: 바람과 무게를 받는 사슬
    inner.updateMatrixWorld(true);m4.copy(inner.matrixWorld).invert().multiply(B.tail0.matrixWorld);const iq=q1.setFromRotationMatrix(m4).invert(),inv=m4.clone().invert(),gust=.5+.5*sin(t*2.3)*sin(t*1.1+2);
    const str=ss(1,17,v),c=tv.set(0,-.02,.07).applyMatrix4(m4),wv=3+v*.42,sw=idle*ss(.2,.9,sin(t*.43)),ky=(W.pelvis[1]-kickY)/max(dt,.004);kickY=W.pelvis[1];kick=ease(kick,clamp(ky,-1.2,1.2),9,dt);
    for(let i=1;i<=TN;i++){const u=i/TN,A=tail[i],b=B['tail'+i];
      // 위로 든 각(0 아래, 90도 뒤)과 옆으로 흔들리는 각
      const p=mix(i===1?.75:i===2?.38:.12-.08*u,i===1?1.12:1.42-.42*u+.1*bo,str)+(.05+.2*str)*u*sin(t*wv-i*.95)+(.02+.10*str)*sin(t*wv*.53-i*.5)*u-kick*.22*u+pt*.6,
        y=(.05+.15*str)*u*sin(t*wv*.71-i*.85+1)+sw*(.25+.55*u)*sin(t*4.2-i*.55)+ln*.28*u*str;
      const k=mix(16,5.5,u)*(.55+.6*str);A.a=ease(A.a??p,p,k,dt);A.y=ease(A.y??y,y,k,dt);
      const dx=sin(A.y),r=cos(A.y);tw.set(dx,-cos(A.a)*r,sin(A.a)*r);
      b.position.copy(c).applyMatrix4(inv);q0.setFromUnitVectors(dn,tw);b.quaternion.copy(iq).multiply(q0);c.addScaledVector(tw,TL)}
    const hu=hairM.userData.u;hu.wind.value=clamp(v/20,0,1.15)*(.9+.1*gust);hu.tm.value=t;
    if(rid)rid({dt,t,v,go,gal,bo,ln,sp,C,ph,idle})}
  update(0,{});
  return{group,ph:()=>ph,inner,bones:B,legs,update,meshes,dispose(){for(const m of mats)m.dispose();skel.dispose();group.removeFromParent()}}}
// ---------- 기수 ----------
const PC=['','#f4f1ea','#0c0b0c','#7d3f1e','#c48c69','','#17110f','#1b110c','','#cfd3d8','#08090b'];
function riderMat(silk){const m=new THREE.MeshStandardMaterial({roughness:.5,side:THREE.DoubleSide}),a=new THREE.Color(silk),h={};a.getHSL(h);
  const b=new THREE.Color(h.l>.55&&h.s<.5?'#1c2b5a':'#f0e6cf'),col=PC.map((c,i)=>i===0||i===8?a.clone():i===5?b.clone():new THREE.Color(c)),u={tR:{value:tex.cloth},pc:{value:col},c2:{value:b},wind:{value:0},tm:{value:0}};m.userData.u=u;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 ao;varying vec3 vR;varying vec3 vRN;varying vec2 vA;uniform float wind,tm;').replace('#include <begin_vertex>',`#include <begin_vertex>
 vR=position;vRN=normal;vA=vec2(ao.x,floor(ao.y*255./20.+.5));
 if(vA.y<.5){float k=smoothstep(-.42,-.1,position.z)*smoothstep(1.78,1.9,position.y)+.35;transformed+=normal*wind*k*(.006+.007*sin(tm*31.+position.z*38.+position.x*17.)+.004*sin(tm*47.-position.z*61.));}
 else if(vA.y>7.5&&vA.y<8.5){float k=smoothstep(1.5,1.2,position.y)*(.3+.7*smoothstep(-.3,.2,position.z));transformed.x+=sign(position.x)*k*wind*(.004+.008*sin(tm*24.-position.z*26.+position.y*9.));}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vR;varying vec3 vRN;varying vec2 vA;uniform sampler2D tR;uniform vec3 pc[11];uniform vec3 c2;float gD,gl;${SKY}`).replace('#include <color_fragment>',`int p=int(vA.y+.5);vec3 n=normalize(vRN);float px=(vR.z*456.8+730.5)/.981,py=1071.-vR.y*456.8,V=.918*vR.y-.395*vR.z,bx=510.+vR.x*541.,by=118.+(2.151-V)*541.;
 float ds=texture2D(tR,vec2((clamp(px,401.,829.)-400.)/820.,1.-(clamp(py,96.,514.)-95.)/544.)).x,db=texture2D(tR,vec2((clamp(bx,321.,699.)+116.)/820.,1.-(clamp(by,111.,648.)-110.)/544.)).x;
 float wb=smoothstep(.25,.75,dot(n,vec3(0.,.395,.918))+(1.-abs(n.x))*.25);if(p==8)wb=0.;if(p==5)wb=.5;if(p==4&&vR.z<-.42)wb=0.;gD=mix(ds,db,wb)*2.;
 vec3 cc=pc[p];float e=fwidth(bx)+.8;
 if(p==0){float d=abs((bx-520.)*.549+(by-277.)*.836)-21.;float s=smoothstep(e,-e,d)*smoothstep(.205,.195,abs(vR.x)+max(0.,vR.y-1.9)*.2);s=max(s,smoothstep(497.+e,497.-e,px)*step(.1,abs(vR.x)));cc=mix(cc,c2,s);}
 if(p==8){float d=max(max(588.-px,px-822.),py-520.),q=abs(d-2.)-3.;cc=mix(cc,c2,smoothstep(e,-e,q));}
 if(p==5){float a=atan(vR.x,vR.z+.55);cc*=1.-.18*smoothstep(.06,.0,abs(abs(sin(a*2.))))*step(1.97,vR.y);if(py<112.)cc=pc[0];}
 float k=p==0||p==8?.95:p==1||p==5?.62:p==4?.35:p==9?.0:.8;cc*=mix(1.,gD,k);if(p==0||p==8)cc=mix(cc,cc*cc*1.6,.25*(1.-clamp(gD,0.,1.)));
 gl=p==0||p==8?1.3:p==2||p==10?1.5:p==9?3.:p==3||p==7?.9:p==5?.8:.35;
 diffuseColor.rgb=cc*mix(.45,1.,vA.x);`).replace('#include <roughnessmap_fragment>','float roughnessFactor=p==0||p==8?.46:p==2||p==10?.22:p==9?.2:p==5?.35:.6;')
    .replace('#include <normal_fragment_maps>',`{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1),b=gD*(p==0||p==8?.0035:.002);vec3 g=sign(dt)*(dFdx(b)*r1+dFdy(b)*r2);normal=normalize(abs(dt)*normal-g);}`)
    .replace('#include <opaque_fragment>',`outgoingLight+=skyGloss(normal,normalize(vViewPosition),2.)*gl*mix(vec3(1.),cc*1.8+.15,p==9?.3:.6)*clamp(gD,.4,1.5)*mix(.3,1.,vA.x);
#include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'horseRider';return m}
function makeRider({B,R,add,silk,inner,W,world}){
  const mat=riderMat(silk);add(D.g.rider,mat);const P=n=>V3(...R[n]),out={},up=V3(0,1,0),q=new THREE.Quaternion(),a=V3(),b=V3(),c=V3();
  const side=['L','R'].map((s,i)=>({x:i?1:-1,s,hip:P('rTh'+s),knee:P('rSh'+s),ank:P('rFt'+s),sho:P('rUa'+s),elb:P('rFa'+s),hand:P('rHa'+s)}));
  const hip=P('rPel'),tor=P('rTor'),hd=P('rHd');for(const n of['rPel','rTor','rHd',...['L','R'].flatMap(s=>['rUa','rFa','rHa','rTh','rSh','rFt'].map(x=>x+s))])B[n].rotation.order='YXZ';
  // 뼈 둘로 된 팔다리: 끝점을 맞추고 pole 쪽으로 굽힌다
  const ik=(A,C,l1,l2,pole)=>{const d=a.subVectors(C,A),n=min(d.length(),(l1+l2)*.999);d.setLength(1);const k=(l1*l1+n*n-l2*l2)/(2*n),h=sqrt(max(0,l1*l1-k*k));b.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();return V3().copy(A).addScaledVector(d,k).addScaledVector(b,h)};
  const aim=(n,from,r0,r1,to)=>{B[n].position.copy(from);a.subVectors(r1,r0).normalize();c.subVectors(to,from).normalize();B[n].quaternion.setFromUnitVectors(a,c)};
  const rot=(p,o,ax)=>p.sub(o).applyAxisAngle(a.set(1,0,0),ax).add(o),poleOf=(p0,p1,p2)=>{const m=V3().subVectors(p2,p0).normalize(),k=V3().subVectors(p1,p0);return k.addScaledVector(m,-k.dot(m)).normalize()};
  for(const s of side){s.kp=poleOf(s.hip,s.knee,s.ank);s.ep=poleOf(s.sho,s.elb,s.hand);s.l=[s.hip.distanceTo(s.knee),s.knee.distanceTo(s.ank),s.sho.distanceTo(s.elb),s.elb.distanceTo(s.hand)]}
  let ky=0,sit=0;
  return({dt,t,v,go,gal,bo,ln,sp,C,idle})=>{
    const w=W.thorax,u=mat.userData.u;u.tm.value=t;u.wind.value=clamp(v/18,.05,1.2);
    // 엉덩이는 말 등의 출렁임을 반쯤만 따라가고(무릎이 받아 준다) 앞뒤로 밀어 준다
    sit=ease(sit,1-ss(.4,5,v),3,dt);const [bz,by]=world('thorax',R.rPel[2],R.rPel[1]),push=gal*C(.42),trot=go*(1-ss(5,8,v))*ss(2,3.5,v);
    const hp=V3(-ln*.03,mix(R.rPel[1],by,mix(.45,1,sit))-sit*.125-bo*.035-gal*.035+gal*.018*C(.1)+trot*.03*C(.1,2)-sp*.02,mix(R.rPel[2],bz,.6)-push*.035-sp*.06-bo*.03-sit*.05);
    const lean=-bo*.09-sp*.13-gal*(.13+.05*C(.45))+sit*.62+w[2]*.35+(1-gal)*(1-sit)*.1+idle*sin(t*1.3)*.012;
    const off=p=>V3().copy(p).sub(hip).add(hp);
    B.rPel.position.copy(hp);B.rPel.rotation.set(lean*.35,-ln*.05,0);const tp=rot(off(tor),hp,lean*.35);B.rTor.position.copy(tp);B.rTor.rotation.set(lean,-ln*.08,-ln*.04);
    const onT=p=>V3().copy(p).sub(tor).applyQuaternion(B.rTor.quaternion).add(tp);B.rHd.position.copy(onT(hd));B.rHd.rotation.set(-.06+lean*.25+gal*.03*C(.2)-bo*.03,-ln*.22+idle*sin(t*.4)*.25,-ln*.06);
    for(const s of side){
      const hj=V3().copy(s.hip).sub(hip).applyQuaternion(B.rPel.quaternion).add(hp),[az,ay]=world('thorax',s.ank.z,s.ank.y),k=sp*(.75+.25*sin(t*38));
      const an=V3(s.ank.x-s.x*k*.055,ay+k*.055+sit*-.02,az+k*.13+sit*-.02),kn=ik(hj,an,s.l[0],s.l[1],s.kp);
      aim('rTh'+s.s,hj,s.hip,s.knee,kn);aim('rSh'+s.s,kn,s.knee,s.ank,an);B['rFt'+s.s].position.copy(an);B['rFt'+s.s].rotation.set(w[2]*.6-k*.5+.06,-s.x*k*.35,0);
      // 손은 목의 끄덕임을 따라간다
      const [hz,hy]=world('neck1',s.hand.z,s.hand.y),pu=gal*.03*C(.42)+sp*.06+bo*.03,ha=V3(s.hand.x-ln*.01,max(hy,0)+sit*.03-(1-gal)*.0,hz-pu+sit*.10),sh=onT(s.sho),el=ik(sh,ha,s.l[2],s.l[3],s.ep);
      aim('rUa'+s.s,sh,s.sho,s.elb,el);aim('rFa'+s.s,el,s.elb,s.hand,ha);B['rHa'+s.s].position.copy(ha);B['rHa'+s.s].rotation.set(W.neck1[2]*.5,0,0)}}}

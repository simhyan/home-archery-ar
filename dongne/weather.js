// 시간과 날씨: 해와 달, 노을, 구름, 비, 안개, 번개, 젖은 땅, 밤거리 불빛
import {THREE,scene,camera,renderer,WX,sunDir,sunS,sunD,sunMove,sky,skyU,compU,PI,clamp,lerp,time,TOUCH,Q,dimMats} from './gfx.js';
import {au,play,thump,skySnd} from './snd.js';
import {SET} from './ui.js';
const C=(r,g,b)=>new THREE.Color(r,g,b),R=Math.random,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},hyp=Math.hypot;
/* 하루는 40분. 낮이 밤보다 길다 */
const DAY=2400,HR={morning:7.1,day:11.5,sunset:18.35,night:22.5};
/* 날씨: [구름, 비, 안개, 폭풍] */
const SK={clear:[0,0,0,0],cloud:[.78,0,.12,0],rain:[.92,.62,.25,0],fog:[.55,0,1,0],storm:[1,1,.4,1]},ORDER=['clear','clear','cloud','clear','rain','cloud','clear','fog','clear','cloud','storm','rain'];
export const W={h:9.4,oc:0,rn:0,fg:0,st:0,wet:0,night:0,dusk:0,flash:0,name:'clear',shared:false};
let slot=0,left=150,fast=1,bolt=5,ang0=null,moon=false;const cur=[0,0,0,0];
const sunCol=C(1,.89,.74),tmp=C(),A=C(),B=C();
/* 시각에 따른 색: [해 높이, 바탕빛, 먼 안개색, 해 쪽 안개색, 햇빛색, 밝기] */
const KEY=[[-14,[.044,.060,.125],[.012,.019,.045],[.022,.026,.050],[.45,.58,1],.0,2.05],[-5,[.10,.115,.21],[.07,.09,.19],[.40,.20,.15],[1,.45,.2],0,1.85],[1,[.36,.32,.40],[.30,.31,.46],[1.25,.56,.24],[1,.46,.17],2.2,1.6],[9,[.72,.66,.68],[.42,.48,.66],[1.30,.82,.46],[1,.66,.38],5.4,1.48],[24,[.95,.95,.98],[.40,.56,.82],[1.10,.93,.72],[1,.82,.61],7.1,1.42],[90,[1,1,1],[.40,.58,.86],[1.05,.95,.80],[1,.89,.74],6.3,1.36]];
const mixK=(e)=>{let i=0;while(i<KEY.length-2&&e>KEY[i+1][0])i++;const a=KEY[i],b=KEY[i+1],t=ss(a[0],b[0],e);return a.map((v,k)=>k?Array.isArray(v)?v.map((x,j)=>lerp(x,b[k][j],t)):lerp(v,b[k],t):0)};
/* 해 자리: 6시에 떠서 19시에 진다 */
function place(h){const f=(h-6)/13,up=f>=0&&f<=1,e=up?Math.sin(f*PI)*64:-Math.min(18,(f<0?-f:f-1)*13*7),a=(up?lerp(-8,188,f):f<0?-8:188)*PI/180;return[e,a]}
let init=false;const dir=new THREE.Vector3;
export function weatherStep(dt,P,inside){
 /* 시간 */if(W.shared){const s=Date.now()/1000;W.h=(s%DAY)/DAY*24;const k=Math.floor(s/150);if(k!=slot){slot=k;W.auto=ORDER[(k*7)%ORDER.length]}}else{if(SET.time=='flow')W.h=(W.h+dt*24/DAY*(W.h>20||W.h<5?1.7:1))%24;else{const t=HR[SET.time]??11.5;W.h=init?W.h+(((t-W.h+36)%24)-12)*Math.min(1,dt*2.5):t;W.h=(W.h+24)%24}
  left-=dt;if(left<0){left=110+R()*110;slot++;W.auto=ORDER[slot%ORDER.length]}}
 const nm=SET.sky=='auto'||W.shared?W.auto||'clear':SET.sky;if(nm!=W.name){W.name=nm;fast=SET.sky=='auto'?.12:.9}
 const T=SK[nm]||SK.clear,k=init?1-Math.exp(-dt*fast*2.2):1;for(let i=0;i<4;i++)cur[i]+=(T[i]-cur[i])*k;[W.oc,W.rn,W.fg,W.st]=cur;W.wet+=((W.rn>.08?1:0)-W.wet)*(1-Math.exp(-dt*(W.rn>.08?.22*fast*4:.03)));
 const[e,az]=place(W.h),K=mixK(e),oc=W.oc;W.night=ss(3,-7,e);W.dusk=ss(-9,1,e)*ss(16,5,e);W.elev=e;
 /* 그림자 방향은 조금씩만 옮긴다: 움직이지 않는 그림자를 다시 굽는 값이 크다 */
 const mn=e<-4;let a=az,q=Math.max(e,3.5);if(mn){a=2.3;q=48}dir.set(Math.cos(a)*Math.cos(q*PI/180),Math.sin(q*PI/180),Math.sin(a)*Math.cos(q*PI/180));
 if(ang0==null||mn!=moon||dir.angleTo(ang0)>(e<14?.03:.045)){moon=mn;(ang0??=new THREE.Vector3).copy(dir);sunMove(dir)}
 const I=mn?.55*ss(-4,-9,e)*(1-oc*.9):K[5]*(1-Math.pow(oc,.8)*.93);sunS.intensity=I;sunS.color.setRGB(...(mn?[.55,.7,1]:K[4]));
 /* 번개 */W.flash=Math.max(0,W.flash-dt*3.4);if(W.st>.6&&(bolt-=dt)<0){bolt=4+R()*9;W.flash=1;W.fl2=.14;const d=R();setTimeout(()=>{if(inside)return;play('boom',.5+.5*(1-d),.42+R()*.12,R()-.5);thump(.9*(1-d*.6),52,1.1)},250+d*1900)}if(W.fl2>0&&(W.fl2-=dt)<=0)W.flash=Math.max(W.flash,.8);const fl=W.flash*W.flash*1.6;
 /* 바탕빛과 먼 안개 */const lum=(K[1][0]+K[1][1]+K[1][2])/3,g=[.93,.98,1.04],am=K[1].map((v,i)=>lerp(v,lum*g[i]*.92,oc)+fl*g[i]);WX.wxA.value.set(...am);const dk=clamp(lum*lerp(1,.8,oc)+fl,.03,1.5);WX.dk.value=dk;
 const gy=[.50,.55,.61].map(v=>v*lum*lerp(1,.86,W.rn)+fl*.6),wg=[.66,.68,.70].map(v=>v*Math.max(lum,.05));const ha=K[2].map((v,i)=>lerp(lerp(v,gy[i],oc*.9),wg[i],W.fg*.8)),hb=K[3].map((v,i)=>lerp(lerp(v,gy[i]*1.08,oc*.9),wg[i],W.fg*.85));
 if(W.night>.05){/* 도시 불빛이 낮은 하늘에 번진다 */ha[0]+=.020*W.night;ha[1]+=.013*W.night;ha[2]+=.007*W.night}WX.hzA.value.set(...ha);WX.hzB.value.set(...hb);WX.fgK.value=1+W.rn*3.2+W.fg*W.fg*15+oc*.5;WX.wx.value.set(W.night,W.wet,oc,W.st+W.rn*.4);
 renderer.toneMappingExposure=lerp(K[6],lerp(K[6],1.62,.6),oc*(1-W.night));
 /* 하늘 */const u=skyU;u.nt.value=W.night;u.oc.value=oc;u.fl.value=fl;u.lm.value=lum;u.dus.value=W.dusk*(1-oc*.8);{const a=az,q=e*PI/180;u.s.value.set(Math.cos(a)*Math.cos(q),Math.sin(q),Math.sin(a)*Math.cos(q))}u.drift.value+=dt*(.0006+.004*W.st+.0012*oc);
 for(const d of dimMats)d.m.color.copy(d.c).multiplyScalar(lerp(d.min,1,clamp(dk,0,1)));
 compU.rf.value=inside?0:W.wet*(Q.ao?1:0);compU.sea.value=inside||!Q.ao?0:1;
 rain(dt,inside);skySnd(inside?W.rn*.25:W.rn,inside?0:W.night*(1-W.rn)*(P.x<170?1:.8),inside?0:W.st*.6+W.rn*.15);init=true}
/* ---------- 빗줄기 ---------- */
const N=TOUCH?900:1800;let rm;
function rain(dt,inside){if(W.rn<.02||inside){if(rm)rm.visible=false;return}if(!rm){const g=new THREE.InstancedBufferGeometry,q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);const s=new Float32Array(N*4);for(let i=0;i<s.length;i++)s[i]=R();g.setAttribute('s',new THREE.InstancedBufferAttribute(s,4));g.instanceCount=N;
  rm=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{t:{value:0},r:{value:0},w:{value:0},c:WX.wxA,cp:{value:camera.position}},vertexShader:`attribute vec4 s;varying float a;varying vec2 v;uniform float t,r,w;uniform vec3 cp;void main(){v=uv;vec3 vel=vec3(-1.5-6.*w,-15.-5.*s.w,-.6-3.*w);vec3 b=vec3(26.,15.,26.);vec3 p=mod(s.xyz*b+vel*t-cp,b)-b*.5+cp;p.y+=2.;vec3 d=normalize(vel),to=p-cp;float D=length(to);vec3 sd=normalize(cross(d,to));float L=.42+.4*s.w;p+=d*position.y*L+sd*position.x*(.011+.0019*D);a=step(s.w*.98,r)*smoothstep(1.1,2.6,D)*smoothstep(13.,8.,D);if(p.y<.05&&cp.x<165.)a=0.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:'varying float a;varying vec2 v;uniform vec3 c;void main(){gl_FragColor=vec4(c*1.15+.05,a*.6*sin(v.y*3.1416)*(1.-abs(v.x*2.-1.)));}'}));rm.frustumCulled=false;rm.renderOrder=6;scene.add(rm)}
 rm.visible=true;const u=rm.material.uniforms;u.t.value=(u.t.value+dt)%600;u.r.value=clamp(W.rn*1.1,0,1);u.w.value=W.st}
/* ---------- 밤거리 불빛 지도: 가로등과 가게 불빛이 닿는 곳 ---------- */
export function lampMap(spots){const w=2048,h=1082,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';const k=w/1136;for(const[x,z,r,col,a]of spots){const X=(x+330)*k,Z=(z+400)*k,q=g.createRadialGradient(X,Z,0,X,Z,r*k);q.addColorStop(0,`rgba(${col},${a})`);q.addColorStop(.35,`rgba(${col},${a*.55})`);q.addColorStop(.7,`rgba(${col},${a*.16})`);q.addColorStop(1,`rgba(${col},0)`);g.fillStyle=q;g.fillRect(X-r*k,Z-r*k,r*2*k,r*2*k)}
 const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;WX.lampT.value=t}
/* ---------- 차 불빛: 전조등, 미등, 브레이크등, 방향지시등 ---------- */
let LG,PG;const LN=64,m4=new THREE.Matrix4,qq=new THREE.Quaternion,eu=new THREE.Euler,p3=new THREE.Vector3,s3=new THREE.Vector3,cc=new THREE.Color;
export function initLights(){const q=new THREE.PlaneGeometry(1,1);LG=new THREE.InstancedMesh(q,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 v;varying vec3 c;void main(){v=uv*2.-1.;c=instanceColor;vec4 o=viewMatrix*vec4(instanceMatrix[3].xyz,1.);float S=length(instanceMatrix[0].xyz);float D=-o.z;o.xyz*=1.-min(.25,.35/max(D,.5));o.xy+=position.xy*S*(1.+D*.012);gl_Position=projectionMatrix*o;}',fragmentShader:'varying vec2 v;varying vec3 c;void main(){float r=length(v);if(r>1.)discard;gl_FragColor=vec4(c*(pow(1.-r,3.)*.55+smoothstep(.34,.16,r)*1.6),1.);}'}),LN*8);LG.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(LN*24),3);
 const f=new THREE.PlaneGeometry(1,1);f.rotateX(-PI/2);f.translate(0,0,.5);PG=new THREE.InstancedMesh(f,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{k:{value:0}},polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,vertexShader:'varying vec2 v;void main(){v=vec2(position.x*2.,position.z);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float k;void main(){float w=.28+.72*v.y,a=smoothstep(1.,.15,abs(v.x)/w)*smoothstep(0.,.1,v.y)*pow(max(0.,1.-v.y),1.4);gl_FragColor=vec4(vec3(1.,.9,.72)*a*k,1.);}'}),LN);for(const o of[LG,PG]){o.frustumCulled=false;o.count=0;o.renderOrder=4;scene.add(o)}}
export function carLights(cars,mine,T){if(!LG)return;const on=W.night>.25||W.rn>.35||W.fg>.5||W.dusk>.75,k=clamp(Math.max(W.night,W.rn*.35,W.dusk*.4),.15,1),px=camera.position.x,pz=camera.position.z;let n=0,b=0;const put=(x,y,z,s,r,g,bb)=>{if(n>=LN*8)return;m4.makeScale(s,s,s);m4.setPosition(x,y,z);LG.setMatrixAt(n,m4);LG.instanceColor.setXYZ(n++,r,g,bb)};
 for(const c of cars){if(c.dead||!c.driver||c.t.surf||c.type=='bike'||(c.lights===false))continue;const d=hyp(c.x-px,c.z-pz);if(d>170)continue;const e=c.vis.R.e,s=Math.sin(c.h),o=Math.cos(c.h),y=(c.gy||0)+(c.t.boat?1:c.t.two?.75:c.type=='truck'?.85:.68),w=c.t.two||c.t.boat?0:e.w*.36,at=(lx,lz)=>[c.x+o*lx+s*lz,y,c.z-s*lx+o*lz];
  const br=c.brk>.05||c.hand||c==mine&&c.thr<0,L=on||c.lights;
  for(const q of w?[-1,1]:[0]){if(L){const f=at(q*w,e.zf+.03);if((px-c.x)*s+(pz-c.z)*o>0)put(f[0],f[1],f[2],.55,3.4*k+.6,3.1*k+.5,2.5*k+.4)}if(L||br){const r=at(q*w*1.08,e.zr-.04);if((px-c.x)*s+(pz-c.z)*o<.5)put(r[0],r[1]+.12,r[2],br?.5:.34,(br?4.2:1.1),.10,.05)}
   const st=c.ind??0;if(q&&st&&Math.sign(q)==Math.sign(st)&&T*1.6%1<.55)for(const z of[e.zf-.05,e.zr])put(...(a=>[a[0],a[1]+.05,a[2]])(at(q*w*1.25,z)),.4,3.2,1.3,.12)}
  if(L&&c!=mine&&b<LN&&!c.t.boat&&d<110){m4.compose(p3.set(c.x+s*(e.zf+.2),(c.gy||0)+.13,c.z+o*(e.zf+.2)),qq.setFromEuler(eu.set(0,c.h,0)),s3.set(6.5,1,15));PG.setMatrixAt(b++,m4)}}
 LG.count=n;PG.count=b;LG.instanceMatrix.needsUpdate=LG.instanceColor.needsUpdate=PG.instanceMatrix.needsUpdate=true;PG.material.uniforms.k.value=.42*k;
 const L=mine&&!mine.dead&&!mine.t.surf&&(on||mine.lights)&&mine.lights!==false;WX.hlP.value.w=L?3.2*k+.3:0;if(L){const s=Math.sin(mine.h),o=Math.cos(mine.h),y=mine.gy||0,z=mine.vis.R.e.zf;WX.hlP.value.set(mine.x+s*(z+.1),y+.85,mine.z+o*(z+.1),WX.hlP.value.w);WX.hlD.value.set(s,-.055,o).normalize()}}
export const lightsOn=()=>W.night>.25||W.rn>.35||W.fg>.5||W.dusk>.75;

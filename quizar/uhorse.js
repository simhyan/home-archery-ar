// 말 한 마리: 몸매 바꾸기, 갈기와 꼬리, 눈, 윤기, 걸음걸이
import * as THREE from 'three';
import {initBake,warmBake,bakeCoat,rngOf,lin} from './ucoat.js';
export {rngOf};
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
let D=null,furTex=null,musTex=null,blobT=null,HT=null,eyeTex=null;
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
export const sunView={dir:{value:V3(.4,.8,.4)},col:{value:new THREE.Color(1,.9,.75)}};
const TB0=[[6,1.57,-.965],[7,1.515,-1.077],[37,1.30,-1.12],[38,1.06,-1.125],[39,.80,-1.12],[40,.54,-1.11]],TB=[[6,1.595,-.927],[7,1.54,-1.036],[37,1.29,-1.097],[38,1.04,-1.12],[39,.78,-1.12],[40,.52,-1.11]];
function tailSeg(y,TB_=TB){const TB=TB_;for(let k=0;k<5;k++)if(y>TB[k+1][1]){const t=clamp((TB[k][1]-y)/(TB[k][1]-TB[k+1][1]));return[TB[k][0],TB[k+1][0],k?t*.5:t]}return[39,40,1]}

export async function loadHorse(r,base='a/'){
 const twice=async f=>{try{return await f()}catch{await new Promise(r=>setTimeout(r,1500));return f()}};const j=await twice(async()=>(await fetch(base+'unicorn.json')).json()),q=(a,lo,hi)=>{const o=new Float32Array(a.length);for(let i=0;i<a.length;i++)o[i]=lo+(hi-lo)*a[i]/65535;return o};
 D={n:j.v,h:j.h,ih:j.ih,J:j.J,eye:j.eye,gk:j.gk,gi:j.gi,gw:j.gw,gm:j.gm,P:q(b64(j.p,Uint16Array),j.lo,j.hi),P0:q(b64(j.p0,Uint16Array),j.lo,j.hi),U:q(b64(j.u,Uint16Array),0,1),F:q(b64(j.f,Uint16Array),-2,3),C:b64(j.c,Uint8Array),JI:b64(j.ji,Uint8Array),JW:b64(j.jw,Uint8Array),I:b64(j.i,Uint16Array),G:q(b64(j.gp,Uint16Array),j.lo,j.hi)};
 const un=a=>{const n=b64(a,Int8Array),o=new Float32Array(n.length);for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;for(let k=0;k<3;k++)o[i+k]=n[i+k]/l}return o},n=D.N=un(j.n);D.N0=un(j.n0);
 const T=D.T=new Float32Array(n.length);   // 털이 눕는 방향
 for(let i=0;i<D.P.length;i+=3){const y=D.P0[i+1],z=D.P0[i+2];let a=[0,-.45,-1];const mix=(b,t)=>{a=a.map((v,k)=>lerp(v,b[k],t))};mix([0,-1,-.08],ss(1.05,.8,y));mix([0,-.75,-.75],ss(.42,.62,z)*ss(1.35,1.6,y));mix([0,-.8,.35],ss(1.0,1.1,z)*ss(1.5,1.6,y));
  const nx=D.N[i],ny=D.N[i+1],nz=D.N[i+2],d=a[0]*nx+a[1]*ny+a[2]*nz;a=[a[0]-d*nx,a[1]-d*ny,a[2]-d*nz];const l=Math.hypot(...a)||1;for(let k=0;k<3;k++)T[i+k]=a[k]/l}
 for(let i=0;i<D.n;i++){const y=D.P0[i*3+1],z=D.P0[i*3+2];if(y>1&&y<1.5&&z<-1.032&&Math.abs(D.P0[i*3])<.042){const s=tailSeg(y,TB0),w=Math.round(255*s[2]);D.JI.set([s[0],s[1],0,0],i*4);{const py=D.P[i*3+1];let az=TB[0][2];for(let k=0;k<5;k++)if(py<=TB[k][1])az=lerp(TB[k][2],TB[k+1][2],clamp((TB[k][1]-py)/(TB[k][1]-TB[k+1][1])));const q=lerp(1,.35,ss(1.5,1.4,y));D.P[i*3]*=q;D.P[i*3+2]=lerp(az,D.P[i*3+2],q)}D.JW.set([255-w,w,0,0],i*4)}}
 /* 움직이는 살: 숨 쉬는 옆구리, 어깨, 배, 엉덩이 / 콧구멍, 귀 */
 const M=D.M=new Float32Array(D.n*4),M2=D.M2=new Float32Array(D.n*2),bl=(x,y,z,a,b,c,r)=>Math.exp(-(((x-a)**2+(y-b)**2+(z-c)**2)/(r*r)));
 for(let i=0;i<D.n;i++){const x=Math.abs(D.P0[i*3]),y=D.P0[i*3+1],z=D.P0[i*3+2],lat=ss(.05,.2,x);M[i*4]=Math.exp(-(((z+.22)/.30)**2))*ss(.95,1.1,y)*ss(1.66,1.4,y)*(.35+.65*lat);M[i*4+1]=bl(x,y,z,.24,1.22,.42,.22)+.6*bl(x,y,z,.18,1.1,.6,.16);M[i*4+2]=bl(x,y,z,.1,1.0,-.2,.30);M[i*4+3]=bl(x,y,z,.26,1.25,-.80,.27);M2[i*2]=bl(x,y,z,.06,1.56,1.36,.035);M2[i*2+1]=ss(2.03,2.14,y+(x-.06)*.25)*ss(.024,.055,x)*ss(1.01,1.08,z)}
 const TL=new THREE.TextureLoader();musTex?.dispose();furTex?.dispose();musTex=await twice(()=>TL.loadAsync(base+'tex/mus.webp'));musTex.anisotropy=8;
 furTex=await twice(()=>new THREE.TextureLoader().loadAsync(base+'tex/fur.webp'));furTex.wrapS=furTex.wrapT=THREE.RepeatWrapping;furTex.anisotropy=4;
 initBake(r,{...D,P:D.P0,N:D.N0});await warmBake();makeTex()}

/* ---------- 몸매 ---------- */
export const SHAPE={h:1.56,leg:1,legL:1,barrel:1,belly:1,neckT:1,arch:0,neckL:1,head:1,dish:0,muzzle:1,croup:1,chest:1,mane:.5,wave:.2,dens:1,tail:.8,feather:0,tailUp:0,young:0};
/* 갓난 망아지는 다리가 길고 몸통이 얇고 주둥이가 짧다. age 0(갓 태어남) → 1(어른) */
export function growShape(s,age){const y=1-clamp(age),y2=y*y,m=(k,v)=>lerp(s[k]??SHAPE[k],v,y);
 return{...SHAPE,...s,h:(s.h||1.56)*lerp(1,.60,Math.pow(y,1.15)),leg:m('leg',1.06),legL:(s.legL||1)*(1+.24*y),barrel:(s.barrel||1)*(1-.20*y),belly:(s.belly||1)*(1-.30*y),neckT:(s.neckT||1)*(1-.16*y),arch:(s.arch||0)*(1-y),neckL:(s.neckL||1)*(1-.16*y),head:(s.head||1)*(1-.02*y),dish:lerp(s.dish||0,-.9,y*.7),muzzle:1-.16*y,croup:(s.croup||1)*(1-.14*y),chest:(s.chest||1)*(1-.14*y),tailUp:lerp(s.tailUp||0,.5,y),young:y,youngHair:y2}}
const FL=[[0,.454],[.131,.399],[.261,.359],[.568,.357],[.933,.333],[1.3,.356]],HL=[[0,-.942],[.117,-.998],[.247,-1.045],[.609,-1.024],[.926,-.839],[1.23,-.788]];
const along=(L,y)=>{for(let i=0;i<L.length-1;i++)if(y<L[i+1][0])return lerp(L[i][1],L[i+1][1],clamp((y-L[i][0])/(L[i+1][0]-L[i][0])));return L[L.length-1][1]};
const HP=[2.07,.97],NB=[1.531,.42],AL=Math.hypot(HP[0]-NB[0],HP[1]-NB[1]),UY=(HP[0]-NB[0])/AL,UZ=(HP[1]-NB[1])/AL;
export const GZ=[1.28,.45,0,-.40,-.88,-.19,.26,.035];   // 풀 뜯기: 목뼈 넷과 머리의 각도, 목 뿌리가 내려가고 나가는 길이, 몸이 낮아지는 길이
const BI={barrel:.05,belly:.17,croup:.10,chest:.09,legL:-.035,neckT:.07};   // 모든 말의 바탕 체형: 깊은 몸통, 큰 엉덩이
export function deform(p,s0,o){let s=s0;if(!s.bi){s=s0._b;if(!s){s={...s0,bi:1};for(const k in BI)s[k]+=BI[k]*(k==='legL'?1:1-s0.young*.75);Object.defineProperty(s0,'_b',{value:s})}}return defo(p,s,o)}
function defo(p,s,o){let x=p[0],y=p[1],z=p[2];const y0=y;
 const lw=ss(1.08,.72,y);if(lw>0){const hind=z<-.3,cx=Math.sign(x)*(hind?.178:.19),cz=along(hind?HL:FL,y),f=1+(s.leg-1)*lw;x=cx+(x-cx)*f;z=cz+(z-cz)*f}
 const tw=Math.exp(-(((z+.20)/.47)**2))*ss(.9,1.1,y);x*=1+(s.barrel-1)*tw;y-=(s.belly-1)*.42*tw*ss(1.45,.98,y);
 const cw=Math.exp(-(((z+.78)/.30)**2))*ss(.95,1.2,y0);x*=1+(s.croup-1)*cw;y+=(s.croup-1)*.12*cw*ss(1.4,1.7,y0);
 const bw=Math.exp(-(((z-.42)/.26)**2))*ss(.95,1.15,y0)*ss(1.75,1.5,y0);x*=1+(s.chest-1)*bw;z+=(s.chest-1)*.18*bw*ss(.4,.65,z);
 const t=((y-NB[0])*UY+(z-NB[1])*UZ)/AL,ny=UZ,nz=-UY,d=(y-NB[0])*ny+(z-NB[1])*nz,nk=ss(-.15,.35,t)*ss(.40,.55,z),hw=ss(.86,1.06,t+ss(.95,1.1,z)*.3)*ss(.9,1.02,z),g=(s.neckL-1)*AL;
 if(nk>0){x*=1+(s.neckT-1)*nk*(1-hw);const a=Math.sin(Math.PI*clamp(t*.92+.06)),dd=d*(s.neckT-1)*.8*nk*(1-hw)+s.arch*.085*a*nk*ss(-.22,.12,d),e=g*clamp(t)*nk;y+=ny*dd+UY*e;z+=nz*dd+UZ*e}
 if(hw>0){const hy=HP[0]+UY*g,hz=HP[1]+UZ*g,f=1+(s.head-1)*hw;x*=f;y=hy+(y-hy)*f;z=hz+(z-hz)*f;
  let v=((hy-y)*.79+(z-hz)*.61)/s.head,w=((y-hy)*.61+(z-hz)*.79);const pr=ss(0,.12,w)*Math.exp(-(((v-.36)/.12)**2));y+=s.dish*.030*.54*pr*hw;z+=s.dish*.030*.84*pr*hw;
  {const k=Math.min(0,w+.06)*-.14*ss(.0,.14,v)*ss(.40,.28,v)*hw;y+=.61*k;z+=.79*k;x*=1-.05*ss(.0,.14,v)*ss(.40,.28,v)*hw*ss(0,-.08,w)}const mz=ss(.28,.62,v)*hw,sh=(s.muzzle-1)*(v-.22)*ss(.18,.34,v)*hw;y-=sh*.84;z+=sh*.54;x*=1+(Math.min(s.dish,0)*.07+(s.muzzle-1)*.5-.11)*mz}
 y+=(s.legL-1)*(y<.95?y:.95);
 o[0]=x;o[1]=y;o[2]=z;return o}

/* ---------- 재질 ---------- */
function coatMaterial(rt,c,young,live,shell){const m=new THREE.MeshStandardMaterial({map:rt.texture,roughness:.8,metalness:0});const she=(c.sheen||0)*(1-young*.8);if(shell!=null){m.alphaToCoverage=true;m.shadowSide=THREE.FrontSide}
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,live,{sunV:sunView.dir,sunC:sunView.col,uSheen:{value:she},uSat:{value:lerp(.42,1,clamp(c.sheen||0))*(1-young*.72)},uGl:{value:1-young*.55},uMus:{value:lerp(1.6,.5,Math.sqrt(young))},uFz:{value:1+young*1.6},fur:{value:furTex},mus:{value:musTex},uH:{value:shell??0}});
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
   attribute vec3 flow;attribute vec2 fuv,mk2;attribute vec4 mk;attribute float ao;uniform vec4 uBody,uEar;uniform vec3 uEB;uniform float uNos,uH,uFz;varying float vHd;varying vec3 vT,vA,vB,vC;varying vec2 vF;varying float vAO,vFu;`)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   if(mk2.y>0.){bool ep=position.x>0.;float a=(ep?uEar.x:uEar.y)*mk2.y,b=(ep?uEar.z:uEar.w)*mk2.y,c=cos(a),s=sin(a);objectNormal.yz=vec2(objectNormal.y*c-objectNormal.z*s,objectNormal.y*s+objectNormal.z*c);c=cos(b);s=sin(b);objectNormal.xz=vec2(objectNormal.x*c+objectNormal.z*s,objectNormal.z*c-objectNormal.x*s);}`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed+=objectNormal*(mk.x*uBody.x+mk.y*uBody.y+mk.z*uBody.z+mk.w*uBody.w);{float sg=sign(position.x);transformed+=vec3(sg*1.,.15,.25)*mk2.x*uNos;
    if(mk2.y>0.){vec3 o=vec3(uEB.x*sg,uEB.yz),q=transformed-o;float a=(sg>0.?uEar.x:uEar.y)*mk2.y,b=(sg>0.?uEar.z:uEar.w)*mk2.y,c=cos(a),s=sin(a);q.yz=vec2(q.y*c-q.z*s,q.y*s+q.z*c);c=cos(b);s=sin(b);q.xz=vec2(q.x*c+q.z*s,q.z*c-q.x*s);transformed=o+q;}}
   vFu=0.;vHd=smoothstep(1.0,1.12,position.z)*smoothstep(1.4,1.6,position.y)+mk2.y*2.;
   #ifdef SHELL
   vFu=smoothstep(.17,.30,ao)*(1.-mk2.x)*smoothstep(.10,.16,position.y);transformed+=(objectNormal*.62+normalize(flow+1e-5)*.9*uH)*uH*.0085*uFz*vFu;
   #endif`)
   .replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nvec3 ft=flow;mat3 sm=mat3(1.);\n#ifdef USE_SKINNING\nsm=mat3(skinMatrix);ft=sm*flow;\n#endif\nvT=normalize(normalMatrix*ft);sm=normalMatrix*sm;vA=sm[0];vB=sm[1];vC=sm[2];vF=fuv*vec2(.6,1.25);vAO=ao;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 sunV,sunC;uniform float uSheen,uSat,uGl,uMus,uH;uniform sampler2D fur,mus;varying float vHd;varying vec3 vT,vA,vB,vC;varying vec2 vF;varying float vAO,vFu;')
   .replace('#include <map_fragment>',`vec4 tx=texture2D(map,vMapUv);float dV=length(vViewPosition),nr=smoothstep(9.,2.5,dV);float fh=texture2D(fur,vF*2.).g,fh2=texture2D(fur,vF*.63+.3).g,fh3=texture2D(fur,vF*5.3+.1).g;float fd=((fh-.5)*1.0+(fh2-.5)*.5)*mix(.45,1.,nr)+(fh3-.5)*1.5*nr;fd*=mix(.95,.34,uSat);
    #ifdef SHELL
    {float d=texture2D(fur,vF*6.1+vec2(.37,.11)).g+(texture2D(fur,vF*2.3).g-.5)*.5;float th=mix(.42,.80,uH);diffuseColor.a=smoothstep(th-.03,th+.05,d)*step(.3,vFu);if(diffuseColor.a<.3)discard;}
    #endif
    vec3 c0=tx.rgb*tx.rgb;c0=mix(vec3(dot(c0,vec3(.3,.55,.15))),c0,.84-.22*smoothstep(.5,.9,(c0.r-c0.g)/(c0.r+.01)));c0=max(c0,vec3(.0105,.0092,.0085));float dk=1.-smoothstep(.01,.05,c0.r);vec3 N00=normalize(vNormal);c0*=mix(vec3(1.),vec3(1.42,1.40,1.46),smoothstep(.16,.34,c0.r)*(1.-smoothstep(.3,.6,uSat))*(1.-smoothstep(.5,.8,c0.b)));c0*=mix(vec3(1.),vec3(.80,.74,.70),smoothstep(-.1,.9,(vec4(N00,0.)*viewMatrix).y)*.75);{ float mt_=texture2D(fur,vF*.23+.1).g*.55+texture2D(fur,vF*.085+.4).g*.45, un_=(vec4(N00,0.)*viewMatrix).y; c0*=mix(.93,1.05,smoothstep(.34,.60,mt_)); c0*=mix(vec3(.60,.56,.56),vec3(1.),smoothstep(-.75,.45,un_)); } diffuseColor.rgb=min(c0*vec3(1.24,1.08,1.20),vec3(.94))*(1.+fd*.55)*(1.+uH*.10)*mix(.10,1.,smoothstep(.22,.43,vAO));float gloss=(tx.a-.25)/.75*uGl;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(mix(.95,mix(.78,.56,uSat),gloss)-fd*.30,.42,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=uSat*uSat*.28*uSheen*gloss;')
   .replace('#include <normal_fragment_maps>',`vec3 N0=normal;{vec3 dn=(texture2D(mus,vMapUv).rgb*255.-128.)/127.*.8;normal=normalize(normal+(vA*dn.x+vB*dn.y+vC*dn.z)*uMus*.62*(1.-.5*min(vHd,1.)));
     vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec2 dh=vec2(dFdx(fd),dFdy(fd))*.00085*nr*(1.-.65*step(.01,uH));vec3 g=sign(dt)*(dh.x*r1+dh.y*r2);normal=normalize(abs(dt)*normal-g);}`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    {vec3 V=normalize(vViewPosition),H=normalize(V+sunV),T=normalize(vT-normal*dot(vT,normal));float nl=dot(normal,sunV),nv=max(dot(normal,V),0.);
    float sh=clamp(1.2*dot(reflectedLight.directDiffuse,vec3(.33))/max(dot(material.diffuseColor*RECIPROCAL_PI*max(nl,.02)*sunC,vec3(.33)),1e-4),0.,1.);
    vec3 T1=normalize(T+normal*(-.10+fd*.30)),T2=normalize(T+normal*(.12+fd*.45));float a=dot(T1,H),b=dot(T2,H);float s1=pow(max(1.-a*a,0.),mix(22.,40.,gloss)),s2=pow(max(1.-b*b,0.),mix(12.,24.,gloss));float fr=.03+.97*pow(1.-nv,5.);
    vec3 tint=pow(diffuseColor.rgb+.004,vec3(.62));float k=smoothstep(-.05,.35,nl)*sh*gloss*vAO;
    reflectedLight.directSpecular*=.5;
    {vec3 Ls=normalize((viewMatrix*vec4(.30,.86,.42,0.)).xyz);float ha=max(dot(normal,normalize(V+Ls)),0.),hb=max(dot(normal,H),0.);vec3 pl=mix(vec3(1.,.97,.92),tint*1.5,.30);
     reflectedLight.directSpecular+=gloss*uSat*vAO*max(1.+fd*1.2,0.)*pl*(sunC*sh*smoothstep(-.1,.3,nl)*(pow(hb,12.)*.020+pow(hb,50.)*.030)+vec3(1.,1.02,1.05)*(pow(ha,10.)*.040+pow(ha,60.)*.045)*mix(1.,.62,smoothstep(.2,.5,c0.r)));}reflectedLight.directSpecular+=sunC*k*(mix(vec3(1.),tint*1.4,.35+.45*uSheen)*s1*(.016+.030*uSheen+.016*dk)*(.8+1.5*fr)*max(1.+fd*2.2,0.)+tint*s2*(.040+.12*uSheen)*max(1.+fd*1.8,0.));
    float rim=pow(1.-nv,3.2);reflectedLight.indirectDiffuse+=diffuseColor.rgb*rim*vAO*(.22+.6*uSheen);reflectedLight.directDiffuse+=sunC*tint*rim*pow(max(dot(-V,sunV)*.5+.5,0.),2.)*sh*.05;reflectedLight.directDiffuse+=sunC*vec3(1.,.96,.78)*diffuseColor.rgb*pow(max(1.-nv,0.),1.8)*smoothstep(-.25,.65,nl)*mix(.4,1.,sh)*vAO*.16;{vec3 gd_=normalize((viewMatrix*vec4(.85,.10,.35,0.)).xyz);reflectedLight.indirectDiffuse+=sunC*vec3(.50,.54,.26)*diffuseColor.rgb*smoothstep(-.2,.9,dot(normal,gd_))*vAO*.06;}reflectedLight.directDiffuse+=sunC*vec3(1.,.88,.80)*diffuseColor.rgb*clamp(vHd-1.,0.,1.)*max(.25-.75*nl,0.)*.10;}`)
   .replace('#include <aomap_fragment>','float cav=clamp(1.+dot(normal-N0,normalize(vViewPosition))*1.3,.45,1.15);reflectedLight.indirectDiffuse*=mix(.28,1.,vAO)*cav*mix(.78,.70,smoothstep(.25,.5,c0.g));reflectedLight.indirectSpecular*=vAO*vAO*cav*.8*mix(vec3(1.),pow(diffuseColor.rgb+.004,vec3(.6))*1.5,.8);reflectedLight.directDiffuse*=mix(.55,1.,vAO)*mix(1.,cav,.5);\n#ifdef SHELL\nreflectedLight.directDiffuse*=mix(.86,1.05,uH);\n#endif')};
 if(shell!=null)m.defines={...m.defines,SHELL:1};m.customProgramCacheKey=()=>'coat23'+(shell!=null);return m}
function hoofMaterial(){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,envMapIntensity:.45});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvp=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vp;float h1(float x){return fract(sin(x*91.7)*437.5);}float n1(float x){float i=floor(x);return mix(h1(i),h1(i+1.),smoothstep(0.,1.,x-i));}')
  .replace('#include <color_fragment>','#include <color_fragment>\n{float a=atan(vp.x-sign(vp.x)*.185,vp.z-(vp.z<0.?-.94:.45));float f=n1(a*60.)*.5+n1(a*23.+4.)*.5,r=n1(vp.y*150.+n1(a*4.)*1.5);diffuseColor.rgb*=(.62+.5*f)*(.80+.34*r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.085,.05),smoothstep(.035,.0,vp.y+f*.012)*.7);}')};m.customProgramCacheKey=()=>'hoof2';return m}
function makeTex(){const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),r=rngOf(77);
 for(let k=0;k<4;k++){const x0=k*256;g.save();g.beginPath();g.rect(x0+2,0,252,1024);g.clip();const n=[400,360,300,240][k];
  for(let i=0;i<n;i++){const u=r(),x=x0+18+u*220,edge=1-Math.abs(u-.5)*2,len=1024*lerp(.42,1,Math.pow(r(),.6)*(.35+.65*edge)),w=lerp(2.6,6.4,r()),l=Math.round(lerp(80,255,r()*r()*.5+r()*.4)),cx=x0+128,b=(r()-.5)*44;let px=x,py=0;
   for(let s=1;s<=22;s++){const t=s/22,nx=lerp(x,cx+(x-cx)*.62,t*t)+b*Math.sin(t*2.6+u*5)*t,ny=len*t;g.strokeStyle=`rgb(${l},${l},${l})`;g.lineWidth=w*(1-t*.6);g.beginPath();g.moveTo(px,py);g.lineTo(nx,ny+1);g.stroke();px=nx;py=ny}}g.restore()}
 HT=new THREE.CanvasTexture(c);HT.flipY=false;HT.anisotropy=8;
 eyeTex=hex=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),q=new THREE.Color(hex).multiplyScalar(.30),s='#'+q.getHexString(),d='#'+q.clone().multiplyScalar(.16).getHexString();g.fillStyle='#0d0806';g.fillRect(0,0,256,256);const R=g.createRadialGradient(128,128,20,128,128,104);R.addColorStop(0,s);R.addColorStop(.72,s);R.addColorStop(1,d);g.fillStyle=R;g.beginPath();g.arc(128,128,104,0,7);g.fill();
  const r=rngOf(3);g.globalAlpha=.10;for(let i=0;i<120;i++){const a=r()*6.28;g.strokeStyle=r()>.5?'#000':'#fff';g.beginPath();g.moveTo(128+Math.cos(a)*46,128+Math.sin(a)*34);g.lineTo(128+Math.cos(a)*98,128+Math.sin(a)*98);g.stroke()}g.globalAlpha=1;
  g.fillStyle='#050404';g.beginPath();g.ellipse(128,128,66,38,0,0,7);g.fill();for(let i=0;i<5;i++){g.beginPath();g.ellipse(96+i*16,102+Math.abs(i-2)*3,9,8,0,0,7);g.fill()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.repeat.set(2,1);t.offset.set(-.5,0);return t}}
const calm=c=>{const l=c.r*.3+c.g*.55+c.b*.15,k=.30*ss(.4,.9,(c.r-c.g)/(c.r+.01));return c.setRGB(lerp(c.r,l,k),lerp(c.g,l,k),lerp(c.b,l,k))};
function hairMaterial(c,flow){const m=new THREE.MeshStandardMaterial({map:HT,roughness:.75,envMapIntensity:.22,side:THREE.DoubleSide,alphaTest:.30,alphaToCoverage:true});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{sunV:sunView.dir,sunC:sunView.col,cR:{value:calm(lin(c.mane)).multiplyScalar(.85)},cT:{value:calm(lin(c.mane2||c.mane))},cF:{value:lin(c.featherC||c.mane)},uFlow:flow.vec,uT:flow.t,uG:flow.g,uSh:{value:c.sheen||0}});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 tan3;attribute vec4 hp;uniform vec3 uFlow;uniform float uT,uG;varying vec3 vT;varying vec4 vH;')
  .replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nvT=normalize(normalMatrix*((skinMatrix*vec4(tan3,0.)).xyz+step(0.,position.z)*(1.-hp.w)*(vec3(0.,-1.,0.)-(skinMatrix*vec4(0.,-1.,0.,0.)).xyz)));vH=hp;')
  .replace('#include <skinning_vertex>',`#include <skinning_vertex>
   {float h=hp.x*hp.y,k=h*(.35+.65*hp.x);float a=uT*(2.2+length(uFlow)*5.)+hp.z*6.28-hp.x*2.6;transformed+=uFlow*k*(.75+.5*hp.z)+vec3(sin(a)*.10,sin(a*1.31+1.)*.06,cos(a*.83)*.07)*k*(.25+min(length(uFlow),1.2));transformed.y+=uG*k;
   transformed+=step(0.,position.z)*(1.-hp.w)*h*.92*(vec3(0.,-1.,0.)-(skinMatrix*vec4(0.,-1.,0.,0.)).xyz);}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 sunV,sunC,cR,cT,cF;uniform float uSh;varying vec3 vT;varying vec4 vH;')
  .replace('#include <map_fragment>',`vec4 tx=texture2D(map,vMapUv);float lm=tx.r/max(tx.a,.2);{vec2 q_=vMapUv*1024.;float lo_=max(0.,.5*log2(max(dot(dFdx(q_),dFdx(q_)),dot(dFdy(q_),dFdy(q_)))));float u_=fract(vMapUv.x*4.),ed_=mix(1.,smoothstep(.0,.46,min(u_,1.-u_)),smoothstep(.02,.30,vH.x)),st_=.5+.5*sin(u_*18.85+vH.z*41.+vH.x*2.5);lm*=mix(1.,.93+.14*st_,smoothstep(1.,3.5,lo_));diffuseColor.a=clamp(tx.a*(1.+lo_*.42),0.,1.)*ed_*(1.-.80*smoothstep(.50+.22*fract(vH.z*5.1),1.,vH.x))*mix(1.,smoothstep(0.,.4,vH.x),step(.5,vH.w));}diffuseColor.rgb=mix(mix(cR,cT,clamp(vH.x*.9+(vH.z-.5)*.5,0.,1.)),cF,step(.5,vH.w))*mix(.14+lm*lm*1.45,.50+lm*lm*.72,smoothstep(.35,.7,cR.g))*mix(mix(.38,.97,smoothstep(.1,.5,cR.g)),1.,smoothstep(0.,.42,vH.x))*mix(.90,1.0,fract(vH.z*7.3));`)
  .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);{vec3 Ve=normalize(vViewPosition);float q=dot(normal,Ve);if(q<0.)normal=normalize(normal-q*Ve*1.3);}')
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {vec3 T=normalize(vT+normal*((lm-.6)*.35)),V=normalize(vViewPosition),H=normalize(V+sunV);float a=dot(T,H),b=dot(normalize(T+normal*.22),H);float s1=pow(max(1.-a*a,0.),60.),s2=pow(max(1.-b*b,0.),18.);float nl=clamp(dot(normal,sunV)*.6+.4,0.,1.);
   reflectedLight.directSpecular+=sunC*nl*lm*(s1*(diffuseColor.rgb*.5+.05)*.30*(1.+uSh)+s2*(diffuseColor.rgb+.002)*.40);float wr=clamp(dot(normal,sunV)*.5+.5,0.,1.),bk=max(dot(-V,sunV)*.5+.5,0.),eg=max(1.-abs(dot(normal,V)),0.);reflectedLight.directDiffuse+=sunC*diffuseColor.rgb*(1.-wr)*smoothstep(.15,.4,cR.g)*(1.-smoothstep(.35,.8,vH.x))*(1.-vH.w)*.14;reflectedLight.directDiffuse+=sunC*vec3(1.,.95,.74)*diffuseColor.rgb*(bk*bk*(.03+.07*vH.x)+wr*wr*eg*eg*.12);if(vH.w>.5){reflectedLight.directDiffuse*=.4;reflectedLight.directSpecular*=.4;}}`)};
 m.customProgramCacheKey=()=>'hair17';return m}

/* ---------- 만들기 ---------- */
const PAR={3:-1,4:3,5:4,6:5,7:6,8:5,9:8,10:9,11:10,12:11,13:5,14:13,15:14,16:15,17:16,18:3,19:18,20:19,21:20,22:21,23:3,24:23,25:24,26:25,27:26,28:27,29:23,30:3,31:30,32:31,33:32,34:33,35:34,36:30,37:7,38:37,39:38,40:39};
export class Horse{
 constructor(coat,shape,opt={}){this.coat=coat;this.s={...SHAPE,...shape};this.opt=opt;this.group=new THREE.Group();Object.assign(this,{phase:Math.random(),t:Math.random()*50,speed:0,gait:0,graze:0,grazeT:0,look:0,lookT:0,up:0,upT:0,rear:0,lean:0,v:0,rs:Math.random()*6,wind:[0,0],br:Math.random(),ex:0,bt:1+Math.random()*4,bl:-1,et:0,ear:[0,0,0,0],earT:[0,0,0,0],sp:[[0,0],[0,0],[0,0]],hd:[0,0,0,0],onStep:null,puffT:0});
  this.flow={vec:{value:V3()},t:{value:0},g:{value:0}};this.build()}
 build(){const s=this.s,o=[0,0,0],n=D.n,P=new Float32Array(n*3),N=new Float32Array(n*3),e=.003,k=[[0,0,0],[0,0,0],[0,0,0]],DJ=p=>deform(p,s,[0,0,0]),EP=DJ([.076,2.07,1.10]);
  for(let i=0;i<n;i++){const x=D.P[i*3],y=D.P[i*3+1],z=D.P[i*3+2];deform([x,y,z],s,o);P.set(o,i*3);deform([x+e,y,z],s,k[0]);deform([x,y+e,z],s,k[1]);deform([x,y,z+e],s,k[2]);for(const q of k)for(let c=0;c<3;c++)q[c]=(q[c]-o[c])/e;
   const[A,B,C]=k,nx=D.N[i*3],ny=D.N[i*3+1],nz=D.N[i*3+2];
   const X=(B[1]*C[2]-B[2]*C[1])*nx+(C[1]*A[2]-C[2]*A[1])*ny+(A[1]*B[2]-A[2]*B[1])*nz,Y=(B[2]*C[0]-B[0]*C[2])*nx+(C[2]*A[0]-C[0]*A[2])*ny+(A[2]*B[0]-A[0]*B[2])*nz,Z=(B[0]*C[1]-B[1]*C[0])*nx+(C[0]*A[1]-C[1]*A[0])*ny+(A[0]*B[1]-A[1]*B[0])*nz,l=Math.hypot(X,Y,Z)||1;N[i*3]=X/l;N[i*3+1]=Y/l;N[i*3+2]=Z/l;
   /* 귀를 쫑긋 세워 둔다: 모형의 귀는 앞으로 38도 누워 있고 머리도 16도 숙인다. 여기서 세우면 그림자와 빛 방향도 함께 맞는다 */
   const ew=D.M2[i*2+1];if(ew>0){const sg=o[0]<0?-1:1,ca=Math.cos(-.66*ew),sa=Math.sin(-.66*ew),cb=Math.cos(.38*ew*sg),sb=Math.sin(.38*ew*sg),turn=(q,a,b,c)=>{const x1=q[i*3]-a,y1=q[i*3+1]-b,z1=q[i*3+2]-c,z2=y1*sa+z1*ca;q[i*3]=a+x1*cb+z2*sb;q[i*3+1]=b+y1*ca-z1*sa;q[i*3+2]=c+z2*cb-x1*sb};turn(P,EP[0]*sg,EP[1],EP[2]);turn(N,0,0,0)}}
  this.J={};for(let i=3;i<37;i++)this.J[i]=DJ(D.J[i]);for(let i=2;i<6;i++)this.J[TB[i][0]]=DJ([0,TB[i][1],TB[i][2]]);
  const b=this.b=[];for(let i=0;i<41;i++)b.push(new THREE.Bone());const root=this.root=new THREE.Group();b[0].add(b[1],b[2]);root.add(b[0]);
  for(let i=3;i<41;i++){const p=PAR[i],j=this.J[i];if(p<0){root.add(b[i]);b[i].position.set(...j)}else{b[p].add(b[i]);b[i].position.set(j[0]-this.J[p][0],j[1]-this.J[p][1],j[2]-this.J[p][2])}b[i].rotation.order='YZX'}
  this.group.add(root);root.updateMatrixWorld(true);const sk=this.sk=new THREE.Skeleton(b);
  const g=new THREE.BufferGeometry(),S=(nm,ar,c,nn)=>g.setAttribute(nm,new THREE.BufferAttribute(ar,c,nn)),ao=new Float32Array(n),col=new Float32Array(n*3),c=this.coat;
  const hb=lin(0x4b423a),hl=lin(0xb39a78),hoof=[0,1,2,3].map(i=>c.wht||c.hoof||(c.legs||[])[i]>.05||c.tob||c.spl||c.sab?hl:hb);
  for(let i=0;i<n;i++){ao[i]=Math.max(D.C[i*4+3]/255,Math.min(1,D.M2[i*2+1]*2)*.72,ss(1.99,2.025,D.P0[i*3+1])*ss(1.03,1.07,D.P0[i*3+2])*.82);if(i>=D.h){const x=D.P0[i*3],y=D.P0[i*3+1],z=D.P0[i*3+2],f=.72+.1*Math.sin(y*260)+(y>.09?.2:0)-(y<.012?.35:0),st=c.leo?(Math.sin(Math.atan2(x-Math.sign(x)*.15,z-(z<0?-.9:.45))*9)>0?hb:hl):hoof[(x>0?0:1)+(z<0?2:0)];col.set([st.r*f,st.g*f,st.b*f],i*3)}}
  S('position',P,3);S('normal',N,3);S('uv',D.U,2);S('fuv',D.F,2);S('flow',D.T,3);S('ao',ao,1);S('color',col,3);S('mk',D.M,4);S('mk2',D.M2,2);S('skinIndex',D.JI,4);S('skinWeight',D.JW,4,true);g.setIndex(new THREE.BufferAttribute(D.I,1));g.addGroup(0,D.ih,0);g.addGroup(D.ih,D.I.length-D.ih,1);
  this.rt=bakeCoat(c,this.opt.tex||1024);{const e=deform([.076,2.07,1.10],s,[0,0,0]);this.live={uBody:{value:new THREE.Vector4(0,0,0,0)},uEar:{value:new THREE.Vector4(0,0,0,0)},uEB:{value:V3(...e)},uNos:{value:0}}}this.mat=coatMaterial(this.rt,c,s.young,this.live);this.hoofMat=hoofMaterial();
  const body=this.body=new THREE.SkinnedMesh(g,[this.mat,this.hoofMat]);body.castShadow=body.receiveShadow=true;body.frustumCulled=false;body.userData.horse=this;this.group.add(body);body.bind(sk,new THREE.Matrix4);
  this.hair();this.eyes();
  if(!blobT){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'rgba(0,0,0,.95)');q.addColorStop(.45,'rgba(0,0,0,.55)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,64,64);blobT=[new THREE.CanvasTexture(c),new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)]}
  {const m=this.blob=new THREE.InstancedMesh(blobT[1],new THREE.MeshBasicMaterial({map:blobT[0],color:0x0a0d04,transparent:true,depthWrite:false,opacity:.62,polygonOffset:true,polygonOffsetFactor:-2}),4);m.frustumCulled=false;m.renderOrder=1;this.group.add(m)}
this.scale=s.h/(1.6+(s.legL-1)*.95);this.group.scale.setScalar(this.scale);
  /* 다리와 목 길이가 저마다 달라서, 입이 풀에 닿는 깊이를 말마다 찾는다 */
  {const g0=this.graze,J=this.J[22],nose=[[0,1.50,1.30],[0,1.52,1.40]].map(p=>{const q=deform(p,s,[0,0,0]);return V3(q[0]-J[0],q[1]-J[1],q[2]-J[2])}),v=V3();this.graze=1;let a=-.8,z=3.2;for(let i=0;i<9;i++){this.gd=(a+z)/2;this.pose(0);this.root.updateMatrixWorld(true);const y=Math.min(...nose.map(p=>v.copy(p).applyMatrix4(b[22].matrixWorld).y));if(y>.045)a=this.gd;else z=this.gd}this.graze=g0||0}
  this.pose(0)}
 eyes(){const h=this.b[22],J=this.J[22],k=this.s.head*(1+.10*this.s.young),r=.0358*k,geo=this.eyeGeo=new THREE.SphereGeometry(r,24,18),lg=this.lidGeo=new THREE.SphereGeometry(r*1.045,20,10,0,6.2832,0,1.5708);this.eyeMat=new THREE.MeshPhysicalMaterial({map:eyeTex(this.coat.eye),roughness:.12,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:.32});this.eyeMat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{vec3 ev=normalize(vViewPosition);outgoingLight+=vec3(1.,.97,.9)*(smoothstep(.9955,.9985,dot(normal,normalize(ev+vec3(.25,.75,.55))))*1.1+.05*pow(max(dot(normal,normalize(ev+vec3(-.3,-.6,.6))),0.),30.));}\n#include <opaque_fragment>')};this.eyeMat.customProgramCacheKey=()=>'eye2';
  this.lidMat=new THREE.MeshStandardMaterial({color:lin(this.coat.muz||0x2a1d16).lerp(lin(0x120c0a),.72),roughness:.7,side:THREE.DoubleSide});this.lids=[];
  for(const e of D.eye){const sg=Math.sign(e[0]),p=deform([e[0]-sg*.0200,e[1]-.0015,e[2]-.0085],this.s,[0,0,0]),m=new THREE.Mesh(geo,this.eyeMat);m.position.set(p[0]-J[0],p[1]-J[1],p[2]-J[2]);m.rotation.y=sg>0?-.42:Math.PI+.42;h.add(m);
   for(const up of[1,0]){const l=new THREE.Mesh(lg,this.lidMat);l.position.copy(m.position);l.rotation.order='YXZ';l.rotation.y=sg>0?-.42:Math.PI+.42;h.add(l);this.lids.push([l,up]);if(up){const q=[],n=34;for(let i=0;i<n;i++){const a=lerp(-1.05,1.15,i/(n-1)),b=a+.035,R1=r*1.04,R2=r*(1.30+.10*Math.sin(i*2.3)),d=-.10*r*(1+.5*Math.sin(i*1.7));q.push(Math.cos(a)*R1,0,Math.sin(a)*R1,Math.cos(b)*R1,0,Math.sin(b)*R1,Math.cos(a+.03)*R2,d,Math.sin(a+.03)*R2*1.05)}if(!this.lashGeo){this.lashGeo=new THREE.BufferGeometry();this.lashGeo.setAttribute('position',new THREE.Float32BufferAttribute(q,3));this.lashGeo.computeVertexNormals();this.lashMat=new THREE.MeshStandardMaterial({color:lin(this.coat.wht?0x8d8378:0x0d0a08),roughness:.8,side:THREE.DoubleSide})}l.add(new THREE.Mesh(this.lashGeo,this.lashMat))}}}this.blink(0)}
 blink(v){for(const[l,up]of this.lids)l.rotation.z=up?lerp(.86,-.20,v):Math.PI-lerp(.80,.22,v)}   // 반구가 눈알 위로 내려온다
 hair(){const s=this.s,c=this.coat,r=rngOf((c.seed||5)*31+7),pos=[],nor=[],tan=[],uv=[],hp=[],ji=[],jw=[],ix=[],M=D.gm,side=this.side=r()<.5?1:-1,yh=s.youngHair||0,DJ=p=>deform(p,s,[0,0,0]);
  const ribbon=(pts,outs,w,bw,par,col)=>{const b=pos.length/3,m=pts.length,ph=r()*6.28,wv=s.wave*(.6+r()*.8),id=r();for(let i=0;i<m;i++){const t=i/(m-1),p=pts[i],q=pts[Math.min(i+1,m-1)],l=pts[Math.max(i-1,0)],T=V3(q[0]-l[0],q[1]-l[1],q[2]-l[2]).normalize(),O=outs(i),W=V3().crossVectors(T,O).normalize(),N=V3().crossVectors(W,T).normalize();if(N.dot(O)<0)N.negate();
    const tw=par.tw*(t-.2),ww=w*(1-.30*t-.28*t*t)*(t<.08?.75:1),off=Math.sin(t*par.len*17+ph)*.026*wv*ss(0,.4,t),W2=W.clone().multiplyScalar(Math.cos(tw)).addScaledVector(N,Math.sin(tw));
    for(const e of[-1,1]){pos.push(p[0]+W2.x*ww*e*.5+W.x*off,p[1]+W2.y*ww*e*.5+W.y*off,p[2]+W2.z*ww*e*.5+W.z*off);const nn=(par.nf?N.clone().multiplyScalar(.3).add(par.nf(t)):N.clone()).addScaledVector(W,e*(par.nf?0.18:0.45)).normalize();nor.push(nn.x,nn.y,nn.z);tan.push(T.x,T.y,T.z);uv.push((col+(e<0?.02:.98))/4,t*.985+.005);hp.push(t,par.sw*par.len,id,par.lay);const B=bw(i,t);ji.push(...B[0]);jw.push(...B[1])}
    if(i)ix.push(b+i*2-2,b+i*2-1,b+i*2,b+i*2,b+i*2-1,b+i*2+1)}};
  // 갈기와 앞머리: 어릴수록 짧고 위로 선다
  const stand=ss(.35,.8,s.young);
  for(let gg=0;gg<D.gk.length*3;gg++){const g=gg%D.gk.length,ps=Math.floor(gg/D.gk.length),jz=ps?(r()-.5)*.03:0,jx=ps?(r()-.3)*.010:0;const[kind,t,lay]=D.gk[g];if(r()>(kind?Math.min(1,s.dens*1.1):s.dens)||lay===3)continue;let L=[1,.86,.72][ps]*(kind?.36*lerp(.35,1.1,s.mane):lerp(.08,.95,s.mane)*(1-.35*ss(.75,1,t)-.25*ss(.2,0,t)))*lerp(.62,1.14,r())*(lay===3?.6:1);L=lerp(L,Math.min(L,kind?.07:.085),Math.pow(s.young,.45));const full=kind?.40:.62,pts=[],m=s.young>.5?7:M,fl=kind?1:r()<.36?-side:side;
   for(let i=0;i<m;i++){const d=L*i/(m-1)/full*(M-1),a=Math.min(Math.floor(d),M-2),f=d-a,k=(g*M+a)*3,q=[0,1,2].map(c=>lerp(D.G[k+c],D.G[k+3+c],f));q[0]*=fl;if(kind){const u=i/(m-1);q[0]*=lay?.52:.62;q[2]+=(lay?.022:.004)*u}q[2]+=jz;q[0]+=jx*Math.sign(q[0]||fl)*Math.min(1,i/3);if(stand){const u=i/(m-1),b=[D.G[g*M*3]*fl,D.G[g*M*3+1],D.G[g*M*3+2]];q[0]=lerp(q[0],b[0]*(1+u)+(r()-.5)*.01*u,stand);q[1]=lerp(q[1],b[1]+u*L*.85,stand);q[2]=lerp(q[2],b[2]+(kind?u*L*.6:-u*L*.3),stand)}pts.push(DJ(q))}
   const sx=kind?0:fl*(lay===3?-1:1);ribbon(pts,()=>kind?V3(pts[0][0]*3,.35,1):V3(sx,.25,.05),[1.3,.9,1.1][ps]*(kind?.034:lerp(.052,.084,s.mane)),()=>[D.gi[g],D.gw[g]],{tw:(r()-.5)*.5,len:L,sw:1,lay:0,nf:kind?t=>{const k=ss(.25,.8,t);return V3(Math.sign(pts[pts.length>>1][0])*.35*k,lerp(1,.45,k),lerp(-.25,.55,k)).normalize()}:t=>{const k=ss(0,.42,t);return V3(sx*k,lerp(1,.30,k),lerp(-.25,.05,k)).normalize()}},Math.floor(r()*(lay?3.99:2.5)))}
  // 꼬리
  const C=[[1.598,-.915],[1.575,-.990],[1.479,-1.052],[1.30,-1.092],[1.10,-1.118],[.90,-1.125],[.70,-1.125],[.50,-1.12],[.30,-1.11],[.12,-1.10]],cl=[0];for(let i=1;i<C.length;i++)cl.push(cl[i-1]+Math.hypot(C[i][0]-C[i-1][0],C[i][1]-C[i-1][1]));
  const at=d=>{for(let i=0;i<C.length-1;i++)if(d<=cl[i+1]||i==C.length-2){const f=(d-cl[i])/(cl[i+1]-cl[i]);return[lerp(C[i][0],C[i+1][0],f),lerp(C[i][1],C[i+1][1],f)]}};
  const nT=Math.round(lerp(150,60,yh)*Math.max(s.dens,.75)),TL=lerp(lerp(.85,1.72,s.tail),.60,Math.sqrt(s.young));
  for(let g=0;g<nT;g++){const s0=Math.pow(r(),1.3)*.40+.01,an=r()*6.283,rr=Math.sqrt(r()),L=Math.min(Math.max(TL-s0,.12),lerp(1.5,.24,Math.sqrt(s.young)))*lerp(.7,1.05,r()),pts=[],m=15;
   for(let i=0;i<m;i++){const t=i/(m-1),q=at(s0+L*t),R=(.018+.058*ss(0,.35,t)*(1-.35*t))*rr*lerp(.8,1.2,s.dens)*(1-.4*yh),h=ss(0,.12,t);pts.push(DJ([Math.cos(an)*(R*(.5+.5*h)+.014),q[0],q[1]+Math.sin(an)*(R*.85*(.5+.5*h)+.012)]))}
   ribbon(pts,()=>V3(Math.cos(an),.1,Math.sin(an)-.35),.080,i=>{const k=tailSeg(at(s0+L*i/(m-1))[0]);return[[k[0],k[1],0,0],[1-k[2],k[2],0,0]]},{tw:(r()-.5)*1.4,len:L,sw:.55,lay:0},Math.floor(r()*3.99))}
  // 발목털
  const fe=s.feather*(1-s.young*.85);
  if(fe>.08)for(const[cx,cz0,cb,pb]of[[.19,.36,26,27],[-.19,.36,33,34],[.178,-1.04,10,11],[-.178,-1.04,15,16]])for(let g=0,n=Math.round(34*fe);g<n;g++){const y0=lerp(.17,.23+.26*fe,r()),an=Math.PI*1.5+(r()-.5)*lerp(3.4,5.4,r()),R=.022+.006*r(),L=lerp(.10,.24,fe)*lerp(.7,1.15,r()),cz=along(cz0<0?HL:FL,y0),pts=[];
   for(let i=0;i<6;i++){const t=i/5;pts.push(DJ([cx+Math.cos(an)*(R+.055*t*fe),Math.max(.012,y0-L*t),cz+Math.sin(an)*(R+.05*t*fe)+.04*t]))}
   ribbon(pts,()=>V3(Math.cos(an),.2,Math.sin(an)),.052,(i,t)=>{const w=y0>.24?clamp(.4+t*.8):1-.25*(1-clamp(.4+t*.8));return[[cb,pb,0,0],[1-w,w,0,0]]},{tw:(r()-.5)*.8,len:L,sw:.35,lay:1},1+Math.floor(r()*2.99))}
  const g=new THREE.BufferGeometry(),S=(n,a,c)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,c));S('position',pos,3);S('normal',nor,3);S('tan3',tan,3);S('uv',uv,2);S('hp',hp,4);g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ji,4));S('skinWeight',jw,4);g.setIndex(ix);
  const H=this.hairM=new THREE.SkinnedMesh(g,hairMaterial(c,this.flow));H.castShadow=true;H.frustumCulled=false;this.group.add(H);H.bind(this.sk,new THREE.Matrix4);H.material.alphaTest=.55;const m2=hairMaterial(c,this.flow);m2.alphaTest=.02;m2.alphaToCoverage=false;m2.transparent=true;m2.depthWrite=false;m2.customProgramCacheKey=()=>'hair17b';const H2=this.hairS=new THREE.SkinnedMesh(g,m2);H2.frustumCulled=false;H2.renderOrder=1;this.group.add(H2);H2.bind(this.sk,new THREE.Matrix4)}
 dispose(){this.rt.dispose();this.body.geometry.dispose();this.hairM.geometry.dispose();this.mat.dispose();this.hairM.material.dispose();this.hairS.material.dispose();this.hoofMat.dispose();this.eyeGeo.dispose();this.lidGeo.dispose();this.lashGeo.dispose();this.lashMat.dispose();this.lidMat.dispose();this.setFur(false);this.blob.dispose();this.eyeMat.map.dispose();this.eyeMat.dispose();this.sk.dispose();this.group.removeFromParent()}
  /* 가까이 볼 때만 겉털 몇 겹을 덧입힌다 */
 setFur(on,n=4){if(!!this.sh===!!on)return;if(!on){for(const m of this.sh){m.removeFromParent();m.material.dispose()}this.sh=null;return}
  this.sh=[];const g=this.body.geometry,gg=new THREE.BufferGeometry();for(const k in g.attributes)gg.setAttribute(k,g.attributes[k]);gg.setIndex(g.index);gg.setDrawRange(0,D.ih);for(let i=1;i<=n;i++){const m=new THREE.SkinnedMesh(gg,coatMaterial(this.rt,this.coat,this.s.young,this.live,i/n));m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=i*.01;this.group.add(m);m.bind(this.sk,new THREE.Matrix4);this.sh.push(m)}}
 /* ---------- 걸음 ---------- */
 update(dt,speed=this.speed){dt=Math.min(dt,.06);this.speed=speed;const v=speed/this.scale,e=(a,b,k)=>lerp(a,b,1-Math.exp(-k*dt));
  const gt=v<.05?0:v<2.3?ss(0,1,v):v<5.6?1+ss(2.3,3.1,v):v<11?2+ss(5.6,6.6,v):3+ss(10.5,14,v);this.gait=e(this.gait,gt,4.5);
  this.graze=e(this.graze,v>1.2?0:this.grazeT,1.6);this.look=e(this.look,this.lookT,2);this.up=e(this.up,this.upT,2.5);this.t+=dt;this.v=v;
  const G=GAIT(this.gait),p0=this.phase,dp=dt*v/(2*G.A/G.D);this.phase=(p0+dp)%1;
  /* 발이 닿는 순간: 살이 출렁이고 소리가 난다 */
  if(dp>0)for(let i=0;i<4;i++){const a=((p0-G.off[i])%1+1)%1;if(a+dp>=1){const k=clamp(v/13,.12,1),hind=i>1;this.sp[hind?2:0][1]-=.36*k;this.sp[1][1]-=.42*k;if(this.onStep)this.onStep(i,hind,k)}}
  for(const[q,w,z]of[[this.sp[0],58,.26],[this.sp[1],34,.24],[this.sp[2],46,.25]])for(let n=0;n<4;n++){const h=dt/4;q[1]+=(-w*w*q[0]-2*z*w*q[1])*h;q[0]+=q[1]*h}
  /* 숨 */
  this.ex=e(this.ex,clamp(v/14),v>3?.25:.05);const gl=this.gait>2.6;this.br=gl?(this.phase+.45)%1:(this.br+dt*lerp(.19,1.1,this.ex))%1;const bu=this.br,bw=(bu<.42?ss(0,.42,bu):1-ss(.45,.95,bu)),ba=lerp(.007,.013,this.ex);
  this.puffT=Math.max(0,this.puffT-dt);const pf=this.puffT>0?.5+.5*Math.sin(this.t*150):0;
  this.live.uBody.value.set(bw*ba+this.sp[1][0]*.35,this.sp[0][0],bw*ba*.8+this.sp[1][0],this.sp[2][0]);this.live.uNos.value=bw*lerp(.0015,.007,this.ex)+(this.puffT>0?.006+.004*pf:0);
  /* 눈 깜박임, 귀 */
  if(this.bl<0){this.bt-=dt;if(this.bt<0){this.bl=0;this.bt=Math.random()<.12?.15:2.5+Math.random()*4.5}}if(this.bl>=0){this.bl+=dt;const q=this.bl;this.blink(q<.07?ss(0,.07,q):q<.10?1:1-ss(.10,.24,q));if(q>.25){this.bl=-1;this.blink(0)}}
  this.et-=dt;if(this.et<0){this.et=.5+Math.random()*2.6;const k=Math.random()<.55?2:3,side=Math.random()<.5?0:1;for(let i=0;i<2;i++)if(k===2||i===side){this.earT[i]=(Math.random()-.5)*.22;this.earT[i+2]=(i?-1:1)*(Math.random()-.5)*.32}}
  const run=ss(5,12,v);for(let i=0;i<4;i++)this.ear[i]=e(this.ear[i],i<2?lerp(this.earT[i]+this.graze*.1,-.08+Math.sin(this.phase*6.283+i)*.04,run):this.earT[i]*(1-run),9);this.live.uEar.value.set(...this.ear);
  this.pose(dt)}
 pose(dt){const g=this.gait,G=GAIT(g),mv=clamp(g),b=this.b,J=this.J,t=this.t,ph=this.phase,TAU=6.28319,idle=1-mv,gal=ss(2,3.6,g),R=this.rear;
  const bob=G.b2*Math.cos((ph+G.o2)*TAU*2)+G.b1*Math.cos((ph+G.o1)*TAU),pit=G.p1*Math.cos((ph+G.o3)*TAU)-R*.75,flex=G.fl*Math.cos((ph+G.o4)*TAU);
  let by=J[3][1]+bob-G.drop+Math.sin(t*1.5)*.0035*idle-this.graze*(.02+GZ[7]*this.gd),bz=J[3][2];
  if(R>.01){const hy=J[8][1]-J[3][1],hz=J[8][2]-J[3][2],c=Math.cos(pit),s=Math.sin(pit);by+=hy-(hy*c-hz*s)-R*.10;bz+=hz-(hy*s+hz*c)}
  b[3].position.set(Math.sin(t*.43)*.006*idle,by,bz);b[3].rotation.set(pit,0,this.lean+Math.sin(ph*TAU)*G.roll);b[4].rotation.set(flex*.25,0,0);b[5].rotation.set(flex,0,Math.sin(ph*TAU+1)*G.roll);
  const rot=(y,z,a)=>[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)],fk=L=>{let y=by,z=bz,a=pit,p=3;for(const k of L){const d=rot(J[k][1]-J[p][1],J[k][2]-J[p][2],a);y+=d[0];z+=d[1];a+=b[k].rotation.x;p=k}return[y,z,a]},ang=(y0,z0,y1,z1)=>{const a=Math.atan2(z1,y1)-Math.atan2(z0,y0);return a>Math.PI?a-TAU:a<-Math.PI?a+TAU:a};
  for(const[i,hind,S,E,K,F,H,C]of LEGS){const p=(ph-G.off[i]+2)%1,D0=G.D*(hind?1.04:1),A=G.A*(hind?1.02:1),hz0=J[H][2]+(hind?G.hz:G.fz);let zf,yf,ca,pa,ha;
   if(p<D0){const u=p/D0,load=Math.sin(Math.PI*u),e=ss(.82,1,u);zf=lerp(A,-A,u);ca=hind?lerp(-.10-A*.42,.16+A*.80,u*u*.5+u*.5):-Math.atan(zf);pa=ca*.35-load*G.load+e*.55;yf=-load*.012*G.load+e*.045;ha=e*.55}
   else{const u=(p-D0)/(1-D0),e=u*u*(3-2*u);zf=lerp(-A,A,lerp(u,e,.65))+(u>.8?Math.sin((u-.8)*5*Math.PI)*.03*A:0);yf=G.lift*Math.pow(Math.sin(Math.PI*Math.pow(u,.82)),1.15)*(hind?.95:1)+.045*(1-ss(0,.3,u));
     const c0=hind?.16+A*.80:Math.atan(A),c1=hind?-.10-A*.42:-Math.atan(A),fk2=hind?1.12:1.24,fl=u*fk2<1?G.knee*Math.pow(Math.sin(Math.PI*u*fk2),1.1):0;ca=lerp(c0,c1,e)+fl*(hind?.62:1);pa=ca*.5+fl*.55+.5*(1-ss(0,.35,u));ha=ca*.8+fl*.9+.55*(1-ss(0,.3,u));const w=ss(.75,1,u);pa=lerp(pa,c1*.35,w);ha=lerp(ha,0,w)}
   const rest=i===3?ss(.2,.7,Math.sin(t*.11+this.rs))*idle*(1-this.graze):0;zf*=mv;yf*=mv;ca*=mv;pa*=mv;ha*=mv;
   if(!hind&&this.graze>.01){const w=this.graze*idle*(i===0?.22:-.10)*(.6+.4*this.gd);zf+=w;ca-=w*.9;pa-=w*.3}
   if(rest){yf+=.035*rest;zf+=.05*rest;ca+=.20*rest;pa+=.45*rest;ha+=.55*rest}
   if(R>.01)if(hind){zf+=R*.16;ca=lerp(ca,-.25,R)}else{yf=lerp(yf,(i?.8:1)*.62+Math.sin(t*7+i)*.05,R);zf=lerp(zf,.28+i*.10,R);ca=lerp(ca,1.15+Math.sin(t*7+i)*.15,R);pa=lerp(pa,1.6,R);ha=lerp(ha,1.8,R)}
   // 발굽에서 거꾸로 올라가며 구절, 무릎 자리를 잡고 위쪽 두 뼈를 맞춘다
   const pv=rot(J[F][1]-J[H][1],J[F][2]-J[H][2],pa),cv=rot(J[K][1]-J[F][1],J[K][2]-J[F][2],ca),ky=J[H][1]+yf+Math.abs(ha)*.03+pv[0]+cv[0],kz=hz0+zf+pv[1]+cv[1];
   if(C)b[C].rotation.x=-zf*.36-R*.2;b[S].rotation.x=0;const[Sy,Sz,pa0]=fk(C?[C,S]:[4,5,S]),l1=Math.hypot(J[E][1]-J[S][1],J[E][2]-J[S][2]),l2=Math.hypot(J[K][1]-J[E][1],J[K][2]-J[E][2]);let dy=ky-Sy,dz=kz-Sz,d=Math.hypot(dy,dz);const dc=clamp(d,Math.abs(l1-l2)*1.15+.02,(l1+l2)*.997);dy*=dc/d;dz*=dc/d;d=dc;
   const a1=Math.atan2(dz,dy)+(hind?-1:1)*Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),ey=Math.cos(a1)*l1,ez=Math.sin(a1)*l1,rs=ang(J[E][1]-J[S][1],J[E][2]-J[S][2],ey,ez),re=ang(J[K][1]-J[E][1],J[K][2]-J[E][2],dy-ey,dz-ez);
   b[S].rotation.x=rs-pa0;b[E].rotation.x=re-rs;b[K].rotation.x=ca-re;b[F].rotation.x=pa-ca;b[H].rotation.x=ha-pa;b[S].rotation.z=-this.lean*.6}
  const nod=G.nod*Math.cos((ph+G.o5)*TAU*(g<2?2:1)),gz=this.graze,st=G.neck+.0,nk=(1-gz)*(1-R)*(1-gal*.75)*(1-this.s.young*.4),up=this.up*(1-gz),sw=Math.sin(t*.37)*.05*idle*(1-gz),nib=gz*Math.sin(t*3.1)*.02,lk=this.look;
  {const q=b[18];q.p0||(q.p0=q.position.clone());q.position.set(q.p0.x,q.p0.y+gz*GZ[5]*(.5+.5*this.gd),q.p0.z+gz*GZ[6])}b[18].rotation.set(nk*.13+gz*(GZ[0]+.10*(this.gd-1))+nod*.3+st*.25-pit*.35,lk*.12,0);b[19].rotation.set(nk*.09+gz*GZ[1]+nod*.5+st*.35-up*.14,lk*.22,0);b[20].rotation.set(nk*.03+gz*GZ[2]+nod*.4+st*.2-up*.10+sw*.5,lk*.25+sw*.5,0);b[21].rotation.set(gz*GZ[3]-up*.02-pit*.25,lk*.22+sw,0);b[22].rotation.set(nk*.10+gz*GZ[4]-nod*.9-st*.95+up*.12+nib+R*.35+sw*.3,lk*.25,Math.sin(t*.23)*.03*idle);
  const tl=this.s.tailUp||0,v=clamp(this.v/16),sx=Math.sin(t*.9)*Math.max(0,Math.sin(t*.31))*idle*.5;[6,7,37,38,39,40].forEach((k,i)=>{const w=Math.sin(ph*TAU*(g>2?1:2)-i*.75)*(.06+.11*gal)*mv;b[k].rotation.x=[.10,.26,.24,.14,.04,-.04][i]*v*1.45+[.5,.45,.1,0,-.1,-.15][i]*tl*(.35+.65*mv)+w-(i?0:pit*.6+flex*.8);b[k].rotation.z=sx*[.1,.25,.35,.35,.3,.25][i]*Math.sin(t*4.2-i*.5)+Math.sin(t*.8-i*.6)*.02});
  const f=this.flow,w=this.wind;f.t.value=t;f.vec.value.lerp(V3(w[0]*.35,clamp(v*1.5)*.20+Math.sin(ph*TAU)*.10*gal,-clamp(v*1.35)*.82+w[1]*.35),dt?1-Math.exp(-5*dt):1);f.g.value=-bob*2.2*gal;
  /* 발밑 그늘 */
  if(dt){this.root.updateMatrixWorld(true);const I=this.blob,m=new THREE.Matrix4,q=V3(),inv=new THREE.Matrix4().copy(this.group.matrixWorld).invert();LEGS.forEach((L,i)=>{q.setFromMatrixPosition(b[L[6]].matrixWorld).applyMatrix4(inv);const h=q.y-J[L[6]][1]*(L[1]?1:1),k=.30*(1-ss(.02,.22,h))+.001;m.makeScale(k*.85,1,k*1.15);m.setPosition(q.x,.014,q.z+.03);I.setMatrixAt(i,m)});I.instanceMatrix.needsUpdate=true}}
}
const LEGS=[[0,0,24,25,26,27,28,23],[1,0,31,32,33,34,35,30],[2,1,8,9,10,11,12,0],[3,1,13,14,15,16,17,0]];
const TAB=[ // 서기, 평보, 속보, 구보, 습보 — 발 딛는 순서는 실제 보법을 따른다
 {A:.40,D:.62,off:[.25,.75,0,.5],lift:.10,knee:.8,load:.15,b2:0,o2:0,b1:0,o1:0,p1:0,o3:0,fl:0,o4:0,roll:0,drop:0,nod:0,o5:0,neck:0,hz:0,fz:0},
 {A:.42,D:.62,off:[.25,.75,0,.5],lift:.10,knee:.48,load:.62,b2:.013,o2:.1,b1:0,o1:0,p1:0,o3:0,fl:.022,o4:0,roll:.020,drop:.014,nod:.145,o5:.1,neck:.20,hz:.06,fz:0},
 {A:.42,D:.42,off:[.5,1,0,.5],lift:.20,knee:1.20,load:.66,b2:.034,o2:.28,b1:0,o1:0,p1:0,o3:0,fl:.015,o4:0,roll:.010,drop:.026,nod:.025,o5:.1,neck:.02,hz:.02,fz:.02},
 {A:.50,D:.34,off:[.30,.62,0,.28],lift:.22,knee:1.35,load:.80,b2:0,o2:0,b1:.042,o1:.22,p1:.085,o3:.60,fl:.10,o4:.05,roll:.012,drop:.035,nod:.11,o5:.62,neck:.16,hz:.08,fz:.04},
 {A:.60,D:.245,off:[.36,.54,0,.17],lift:.31,knee:1.75,load:1.3,b2:0,o2:0,b1:.052,o1:.25,p1:.055,o3:.60,fl:.16,o4:.05,roll:.010,drop:.060,nod:.17,o5:.6,neck:.54,hz:.15,fz:.08}];
function GAIT(g){const i=Math.min(Math.floor(g),3),f=g-i,a=TAB[i],b=TAB[i+1],o={};for(const k in a)o[k]=k==='off'?a.off.map((v,n)=>lerp(v,b.off[n],f)):lerp(a[k],b[k],f);return o}

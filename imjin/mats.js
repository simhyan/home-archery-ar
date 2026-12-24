// 사람의 겉: 갑옷·천·가죽은 가까이서 결이 보이게, 살은 빛이 스미게
import * as THREE from 'three';
import {skinned} from './army.js';
import {tex} from './field.js';
export const face={blink:{value:0},mouth:{value:0},glow:{value:0}};
// 장수마다 다른 갑옷 빛깔: 0 붉은 갑옷, 1 남빛 갑옷과 쇠장식, 2 풀빛 갑옷
export const look={v:0};const LK=look;
export const wetSun={value:new THREE.Color(1,.8,.55)};
const N3=`float mh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1,1)),f.x),f.y);}\n`;
// k: 어떤 군사, near: 바로 앞용(잔결까지)
export async function bodyMat(k,near=false,bend=false,v){const look={get v(){return v??LK.v}};const[t,n]=await Promise.all([tex('t_'+k,0),tex('n_'+k,0,0)]);
  const m=skinned(new THREE.MeshStandardMaterial({map:t,normalMap:n,normalScale:new THREE.Vector2(near?1.25:.9,near?1.25:.9),side:2,roughness:k==='ally'?.86:.56,metalness:0}),0,bend),ob=m.onBeforeCompile;
  m.onBeforeCompile=(s,q)=>{ob(s,q);s.uniforms.uGlow=face.glow;s.uniforms.wetC=wetSun;s.vertexShader='varying vec3 vRe;\n'+s.vertexShader.replace('vec3 transformed=(bm*vec4(position,1.)).xyz;','vRe=position;vec3 transformed=(bm*vec4(position,1.)).xyz;');s.fragmentShader='varying vec3 vRe;\n'+s.fragmentShader;s.fragmentShader=N3+'uniform float uGlow;uniform vec3 wetC;\n'+s.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
      ${k==='ally'?`{float st=max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))/max(min(length(dFdx(vMapUv)),length(dFdy(vMapUv))),1e-6);float hat=smoothstep(1.60,1.66,vRe.y)*smoothstep(.085,.115,length(vRe.xz-vec2(0.,.03)));vec3 fl=textureLod(map,vMapUv,5.).rgb;float gr0=mn(vRe.xz*260.)*.5+mn(vRe.xz*70.)*.5;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(fl,vec3(.33)))*vec3(.62,.58,.56)*(.72+.5*gr0),hat);}`:''}
      float strip=step(vMapUv.y,.2),sid=floor(vMapUv.x*16.),mtl=strip*(step(sid,1.5)+step(9.5,sid)*step(sid,10.5));vec3 c0=diffuseColor.rgb;float lum=dot(c0,vec3(.33)),sat=(max(c0.r,max(c0.g,c0.b))-min(c0.r,min(c0.g,c0.b)))/(max(c0.r,max(c0.g,c0.b))+.02);
      // 그림 속 금빛과 쇠붙이도 쇠처럼 빛나게 한다
      float gold=(1.-strip)*smoothstep(.10,.26,lum)*smoothstep(.45,.70,sat)*smoothstep(.0,.06,c0.g-c0.b)*smoothstep(.50,.68,c0.g/(c0.r+.001));${k==='hero'?'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.26,.055,.05),smoothstep(.30,.48,lum)*(1.-smoothstep(.22,.40,sat))*(1.-strip));':''}mtl=max(mtl,gold*${k==='ally'?'0.':'.9'});diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(1.02,.74,.40),gold*${k==='ally'?'0.':'.72'});${k==='hero'&&look.v?`{float rd=smoothstep(.02,.09,c0.r-max(c0.g,c0.b)*1.35)*(1.-gold)*(1.-strip),l2=dot(c0,vec3(.5,.3,.2)),bl=smoothstep(.0,.05,c0.b-c0.r)*(1.-strip);${look.v===1?'diffuseColor.rgb=mix(diffuseColor.rgb,l2*vec3(.30,.42,.80),rd);diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(.95,.98,1.04),gold*.85);diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(1.15,.32,.24),bl*.85);':'diffuseColor.rgb=mix(diffuseColor.rgb,l2*vec3(.42,.66,.40),rd);diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(1.05,.92,.70),bl*.9);'}}`:''}
      #ifdef NEAR
      vec2 mu=vMapUv*vec2(2.,1.)*${k==='hero'?'1500.':'1000.'};float dist=length(vViewPosition),nr=smoothstep(5.5,1.6,dist);float aw=1.9*max(fwidth(mu.x),fwidth(mu.y)),wv=sin(mu.x*1.9)*sin(mu.y*1.9)*(1.-smoothstep(.45,1.1,aw))*(1.-smoothstep(1.58,1.63,vRe.y))*(1.-gold),gr=mn(mu*.35),sc=smoothstep(.80,.97,mn(vec2(mu.x*.035+mu.y*.012,mu.y*.9)))+smoothstep(.84,.97,mn(vec2(mu.x*.7,mu.y*.03-mu.x*.02)));float micro=mix(wv*.5+gr-.5,sc*1.1-.1,mtl);diffuseColor.rgb*=1.+nr*micro*mix(.22,.35,mtl);float dirt=mn(vRe.xy*13.+vRe.z*9.)*.6+mn(vRe.xy*31.-vRe.z*17.)*.4;diffuseColor.rgb*=mix(1.,.70+.5*dirt,.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.115,.075),smoothstep(.55,.05,vRe.y)*(.25+.5*dirt)*.7);
      #endif`)
    .replace('#include <color_fragment>',k==='ally'||k==='hero'?`{float hi=max(vColor.r,max(vColor.g,vColor.b)),lo=min(vColor.r,min(vColor.g,vColor.b)),kk=smoothstep(.16,.42,(hi-lo)/hi)*smoothstep(.50,.26,lum)*(1.-mtl)*(1.-smoothstep(.02,.10,c0.r-c0.b)*smoothstep(.09,.2,lum));vec3 pl=diffuseColor.rgb*mix(vec3(dot(vColor.rgb,vec3(.33))),vColor.rgb,.12);diffuseColor.rgb=mix(mix(diffuseColor.rgb*vColor.rgb,pl,smoothstep(.16,.42,(hi-lo)/hi)),mix(c0,vec3(lum),.55)*1.1*vColor.rgb,kk*.8);}`:`
      // 부대 빛깔은 소매·바지·갑옷 끈에만 물들인다. 갑옷 판은 옻칠 검정, 각반과 얼굴과 손은 제 빛깔 그대로
      float ax=abs(vRe.x),arm=(1.-strip)*(1.-smoothstep(.15,.19,ax))*smoothstep(.60,.64,vRe.y)*(1.-smoothstep(1.44,1.49,vRe.y)),
        slv=(1.-strip)*smoothstep(.15,.19,ax)*(1.-smoothstep(.29,.31,ax))*smoothstep(1.1,1.2,vRe.y)*(1.-smoothstep(1.50,1.54,vRe.y)),pan=(1.-strip)*smoothstep(.33,.37,vRe.y)*(1.-smoothstep(.60,.64,vRe.y)),
        wrap=(1.-strip)*(1.-smoothstep(.33,.37,vRe.y)),dye=strip*(step(3.5,sid)*step(sid,5.5)+step(6.5,sid)*step(sid,7.5)+step(8.5,sid)*step(sid,9.5)+step(13.5,sid)*step(sid,14.5));
      {vec3 q=diffuseColor.rgb,vc=vColor.rgb;float l=dot(q,vec3(.3,.5,.2)),g=dot(vc,vec3(.3,.45,.25));vec3 hu=vc/max(g,.05);
      float cord=arm*smoothstep(.03,.12,c0.r-max(c0.g,c0.b));      // 갑옷을 엮은 끈
      vec3 a=${k==='spear'?'mix(q*1.35+.006,mix(vec3(l)*3.2,l*3.4*hu,.80),cord)':'q*1.25'};
      vec3 f=mix(q*1.3,l*2.1*hu*mix(1.,g,.6),${k==='spear'?'.88':'.0'});
      q=mix(q*1.12,a,arm);q=mix(q,f,min(1.,slv+pan));q=mix(q,q*1.45,wrap);${k==='spear'?`{      // 병사마다 다른 차림: 갑옷 칠, 삿갓, 바지, 허리띠
        float h1=fract(vc.r*97.31),h2=fract(vc.g*83.17),h3=fract(vc.b*71.53),lq=dot(q,vec3(.33));
        float ap=arm*(1.-cord);q=mix(q,lq*(h1<.22?vec3(2.3,1.45,.85):h1<.42?vec3(2.5,.62,.48):h1<.56?vec3(1.5,1.6,1.75):vec3(1.)),ap*.85);
        float hat=(1.-strip)*smoothstep(1.60,1.64,vRe.y)*smoothstep(.09,.12,length(vRe.xz));q=mix(q,h2<.34?vec3(.33,.235,.115)*(.55+3.2*lq)*(.75+.5*mn(vec2(atan(vRe.x,vRe.z)*16.,vRe.y*30.))):h2<.52?lq*vec3(2.6,.70,.50):q,hat*.9);
        q=mix(q,lq*(h3<.30?vec3(1.75,1.60,1.35):h3<.55?vec3(.62,.58,.56):vec3(1.05,.98,1.12)),pan*.8);
        q*=mix(1.,.72+.6*h3,wrap);}`:''}diffuseColor.rgb=q*mix(vec3(1.),vc,dye);}`)
    .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(${k==='ally'||k==='hero'?'roughness+.2*(lum-.1)':'mix(.88,.36,arm)+.2*(lum-.1)'},.26+.20*mn(vMapUv*vec2(160.,80.)),mtl);
      #ifdef NEAR
      roughnessFactor=clamp(roughnessFactor-nr*micro*.22*mtl+nr*gr*.12*(1.-mtl),.26,1.);
      #endif`)
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=mtl*.9;')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      #ifdef NEAR
      {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec2 dh=vec2(dFdx(micro),dFdy(micro))*.0007*nr;normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2));}
      #endif`)
    .replace('#include <opaque_fragment>',`{float rm=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.),sdN=0.;
#if NUM_DIR_LIGHTS>0
sdN=dot(normal,directionalLights[0].direction);
#endif
${k==='hero'?'outgoingLight=outgoingLight*1.06+wetC*rm*.16+vec3(3.2,1.9,.5)*uGlow*(rm*1.6+mtl*.35);':'outgoingLight+=wetC*rm*vAo*(.02+.20*smoothstep(-.1,.6,sdN));'}}\n#include <opaque_fragment>`)};
  if(near)m.defines={...m.defines,NEAR:1};m.userData.key=k+(near?'n':'')+(v==null?'':'v'+v);return m}
// 살갗: 가장자리와 그늘 경계에 붉은 빛이 돌고, 땀과 기름기가 비친다
export async function skinMat(hero,bend=hero,v){const look={get v(){return v??LK.v}};const[t,n]=await Promise.all([tex(hero?'hd_hero'+(look.v?'_'+look.v:''):'hd_men',0),tex(hero?'hd_heron'+(look.v?'_'+look.v:''):'hd_menn',0,0)]);
  const m=skinned(new THREE.MeshStandardMaterial({map:t,normalMap:n,normalScale:new THREE.Vector2(1.1,1.1),roughness:.52,side:2}),0,bend),ob=m.onBeforeCompile;m.defines={...m.defines};
  m.onBeforeCompile=(s,q)=>{ob(s,q);Object.assign(s.uniforms,{uBl:face.blink,uMo:face.mouth,uGlow:face.glow});s.vertexShader=(hero?'attribute vec3 mo0,mo1,mo2;uniform float uBl,uMo;\n':'')+'varying vec3 vRest;\n'+s.vertexShader.replace('vec3 transformed=(bm*vec4(position,1.)).xyz;',`vRest=position;vec3 q0=position;${hero?'q0+=(mo0*uBl+mo1*uMo)*.02;':''}vec3 transformed=(bm*vec4(q0,1.)).xyz;`);
    s.fragmentShader=N3+'varying vec3 vRest;uniform float uGlow;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        float eyeZ=1.-smoothstep(.0112,.0128,min(distance(vRest,vec3(.0315,1.686,.1000)),distance(vRest,vec3(-.0315,1.686,.1000))));float pore=mn(vRest.xy*900.+vRest.z*300.);float hair=1.-smoothstep(.035,.09,dot(diffuseColor.rgb,vec3(.33)));diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.38,.42,.20))),diffuseColor.rgb,.70)*vec3(1.0,.97,.95);diffuseColor.rgb*=.92+.16*pore;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.82,eyeZ);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.46+.22*pore,.62,hair),.06,eyeZ);')
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        {float w=clamp(dot(reflectedLight.directDiffuse,vec3(.33))/max(dot(diffuseColor.rgb,vec3(.33)),.02),0.,1.2);float e=exp(-pow((w-.22)/.2,2.))*(1.-hair)*(1.-eyeZ);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.20,.08,.05)*e;${hero?'reflectedLight.directDiffuse+=diffuseColor.rgb*.10*max(0.,dot(normal,normalize(vViewPosition)));':''}}`)
      .replace('#include <opaque_fragment>',`{float rm=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=diffuseColor.rgb*vec3(.95,.78,.64)*rm*.6;${hero?'outgoingLight+=vec3(9.,5.2,1.2)*uGlow*eyeZ+vec3(2.,1.1,.3)*uGlow*rm*.6;':''}}\n#include <opaque_fragment>`)};
  m.userData.key='skin'+(hero?'h':'')+(bend==hero?'':'m');return m}

// 등깃발: 천 칸을 깃발 그림으로 바꾸고 바람에 떨리게
export async function flagMat(){const[t,f]=await Promise.all([tex('t_spear',0),tex('f_flags',0)]);const m=skinned(new THREE.MeshStandardMaterial({map:t,roughness:.9,side:2})),ob=m.onBeforeCompile;m.onBeforeCompile=(s,q)=>{ob(s,q);s.uniforms.uF={value:f};s.vertexShader=s.vertexShader.replace('vFl=iA.w;','vFl=iA.w;');s.fragmentShader='uniform sampler2D uF;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  if(floor(vMapUv.x*16.)==8.&&vMapUv.y<.2){vec2 q=vec2(fract(vMapUv.x*16.),vMapUv.y/.19);vec4 c=texture2D(uF,vec2((floor(vFl*1000.)+.10+.80*clamp((q.x-.1)/.8,0.,1.))/6.,.08+.84*clamp(q.y,0.,1.)));diffuseColor.rgb=c.rgb;}`)};m.userData.key='flag';return m}

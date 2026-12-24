// 사람의 겉: 갑옷·천·가죽은 가까이서 결이 보이게, 살은 빛이 스미게
import * as THREE from 'three';
import {skinned,WT,SKT} from './army.js';
import {tex} from './field.js';
import {NZ} from './land.js';
export const face={blink:{value:0},mouth:{value:0},glow:{value:0}};
// 장수마다 다른 갑옷 빛깔: 0 붉은 갑옷, 1 남빛 갑옷과 쇠장식, 2 풀빛 갑옷
export const look={v:0};const LK=look;
export const wetSun={value:new THREE.Color(1,.8,.55)};
const N3=`uniform highp sampler2D uNz;float mh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float mn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uNz,(i+f+.5)/256.,0.).r;}\n`;
// 옷자락: 허리 아래로 갈수록 몸보다 늦게 따라오고 바람에 물결친다
const SWAY=h=>`{float rr=length(position.xz),sw=smoothstep(1.02,.46,position.y)*step(.36,position.y)*smoothstep(.135,.20,rr),an=atan(position.x,position.z),ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3;vec2 od=normalize(position.xz+1e-4);float wv=sin(uWT*4.3+an*3.+ph)*.6+sin(uWT*2.6-an*2.+ph*1.3)*.4;
  transformed.xz+=od*(wv*${h?'.020':'.026'}+.006)*sw;${h?'float ta=uSkt.w*sw;transformed.xz=mat2(cos(ta),-sin(ta),sin(ta),cos(ta))*transformed.xz+uSkt.xz*sw*(1.+.25*wv)+od*max(0.,uSkt.y)*sw;transformed.y+=(uSkt.y*.6+length(uSkt.xz)*.22)*sw*sw;':''}}`;
// k: 어떤 군사, near: 바로 앞용(잔결까지)
export async function bodyMat(k,near=false,bend=false,v){const look={get v(){return v??LK.v}};const[t,n]=await Promise.all([tex('t_'+k,0),tex('n_'+k,0,0)]);
  const m=skinned(new THREE.MeshStandardMaterial({map:t,normalMap:n,normalScale:new THREE.Vector2(near?1.25:.9,near?1.25:.9),side:2,roughness:k==='ally'?.86:.56,metalness:0}),0,bend),ob=m.onBeforeCompile;
  m.onBeforeCompile=(s,q)=>{ob(s,q);s.uniforms.uGlow=face.glow;s.uniforms.wetC=wetSun;s.uniforms.uWT=WT;s.uniforms.uSkt=SKT;s.vertexShader='uniform float uWT;uniform vec4 uSkt;\n'+'varying vec3 vRe;\n'+s.vertexShader.replace('vec3 transformed=(bm*vec4(position,1.)).xyz;','vRe=position;'+'vec3 pf=position;'+'vec3 transformed=(bm*vec4(pf,1.)).xyz;'+(near||k==='hero'?SWAY(k==='hero'):''));s.fragmentShader='varying vec3 vRe;\n'+s.fragmentShader;s.uniforms.uNz=NZ;s.fragmentShader=N3+'uniform float uGlow;uniform vec3 wetC;\n'+s.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
      ${k==='ally'?`{float st=max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))/max(min(length(dFdx(vMapUv)),length(dFdy(vMapUv))),1e-6);float hat=smoothstep(1.60,1.66,vRe.y)*smoothstep(.085,.115,length(vRe.xz-vec2(0.,.03)));vec3 fl=textureLod(map,vMapUv,5.).rgb;float gr0=mn(vRe.xz*260.)*.5+mn(vRe.xz*70.)*.5;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(fl,vec3(.33)))*vec3(.62,.58,.56)*(.72+.5*gr0),hat);}`:''}
      float strip=step(vMapUv.y,.2),sid=floor(vMapUv.x*16.),mtl=strip*(step(sid,1.5)+step(9.5,sid)*step(sid,10.5));vec3 c0=diffuseColor.rgb;float lum=dot(c0,vec3(.33)),sat=(max(c0.r,max(c0.g,c0.b))-min(c0.r,min(c0.g,c0.b)))/(max(c0.r,max(c0.g,c0.b))+.02);
      // 그림 속 금빛과 쇠붙이도 쇠처럼 빛나게 한다
      float gold=(1.-strip)*smoothstep(.10,.26,lum)*smoothstep(.45,.70,sat)*smoothstep(.0,.06,c0.g-c0.b)*smoothstep(.50,.68,c0.g/(c0.r+.001));${k==='hero'?'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.26,.055,.05),smoothstep(.30,.48,lum)*(1.-smoothstep(.22,.40,sat))*(1.-strip));':''}mtl=max(mtl,gold*${k==='ally'?'0.':'.9'});diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(1.02,.74,.40)*${k==='boss'||k==='captain'?'.62':'1.'},gold*${k==='ally'?'0.':'.8'});${k==='hero'&&look.v?`{float rd=smoothstep(.02,.09,c0.r-max(c0.g,c0.b)*1.35)*(1.-gold)*(1.-strip),l2=dot(c0,vec3(.5,.3,.2)),bl=smoothstep(.0,.05,c0.b-c0.r)*(1.-strip);${look.v===1?'diffuseColor.rgb=mix(diffuseColor.rgb,l2*vec3(.30,.42,.80),rd);diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(.95,.98,1.04),gold*.85);diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(1.15,.32,.24),bl*.85);':'diffuseColor.rgb=mix(diffuseColor.rgb,l2*vec3(.42,.66,.40),rd);diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(1.05,.92,.70),bl*.9);'}}`:''}
      ${k==='ally'?`float chh=0.,cfd=0.;{float ax=abs(vRe.x),md=length(vViewPosition),sg=vRe.x>0.?1.:-1.;
        float sl=(1.-strip)*smoothstep(.150,.185,ax)*(1.-smoothstep(.735,.752,ax))*smoothstep(1.16,1.24,vRe.y)*(1.-smoothstep(1.60,1.64,vRe.y)),pn=(1.-strip)*(1.-smoothstep(.47,.52,vRe.y))*smoothstep(.335,.365,vRe.y);
        cfd=(sl+pn)*smoothstep(26.,14.,md);
        if(cfd>.01){float a,l,f,pk=smoothstep(.013,.0035,length(fwidth(vRe)));
          if(sl>pn){a=atan(vRe.z+.064,vRe.y-1.44);l=ax;float ga=smoothstep(.62,.74,l);
            // 팔을 따라 비스듬히 흐르는 골 + 소매 끝에서 조여 겹친 잔주름
            f=mn(vec2(l*17.-a*1.15+sg*5.,a*2.1+l*7.+11.))*.62+mn(vec2(l*33.+a*1.9+sg*3.,a*1.3-l*5.))*.38;float r=mn(vec2(l*(46.+22.*ga)+sin(a*2.+sg)*1.1,a*1.25+3.));f=mix(f,r,(.25+.45*ga)*pk);}
          else{a=atan(vRe.z,(ax-.095));l=vRe.y;float ga=smoothstep(.47,.37,l);f=mn(vec2(a*2.2+l*5.+sg*4.,l*7.+a*.7))*.62+mn(vec2(a*4.3-l*9.,l*13.+sg*7.))*.38;float r=mn(vec2(l*58.+sin(a*2.4+sg)*1.2,a*1.4+9.));f=mix(f,r,(.18+.52*ga)*pk);}
          f=mix(smoothstep(.10,.90,f),smoothstep(.24,.74,f),pk);chh=f*.0065*pk*pk*smoothstep(15.,7.,md);f=mix(f,smoothstep(.28,.88,vAo),.86);cfd*=1.;vec3 fc=sl>pn?vec3(.47,.43,.355)*(.80+.30*fract(vColor.g*61.7)):textureLod(map,vMapUv,4.5).rgb*1.30;
          float wv=(sin(vRe.x*2600.+vRe.z*900.)*.5+sin(vRe.y*2600.+vRe.z*700.)*.5)*smoothstep(3.2,1.2,md);
          diffuseColor.rgb=mix(diffuseColor.rgb,fc*(.24+1.16*f)*(1.+.10*wv)*(.86+.28*mn(vRe.xy*vec2(31.,27.)+vRe.z*19.)),cfd*.80);}}`:k==='spear'?`float chh=0.,cfd=0.;{float ax=abs(vRe.x),md=length(vViewPosition),sg=vRe.x>0.?1.:-1.;
        float sl=(1.-strip)*max(smoothstep(.15,.185,ax),smoothstep(.100,.125,ax)*smoothstep(1.455,1.475,vRe.y))*(1.-smoothstep(.548,.556,ax))*smoothstep(1.16,1.24,vRe.y)*(1.-smoothstep(1.60,1.64,vRe.y)),pn=(1.-strip)*(1.-smoothstep(.655,.665,vRe.y))*smoothstep(.335,.365,vRe.y);
        cfd=(sl+pn)*smoothstep(26.,14.,md);
        if(cfd>.01){float a,l,f,pk=smoothstep(.013,.0035,length(fwidth(vRe)));
          if(sl>pn){a=atan(vRe.z+.064,vRe.y-1.44);l=ax;float ga=smoothstep(.44,.54,l);
            // 팔을 따라 비스듬히 흐르는 골 + 소매 끝에서 조여 겹친 잔주름
            f=mn(vec2(l*17.-a*1.15+sg*5.,a*2.1+l*7.+11.))*.62+mn(vec2(l*33.+a*1.9+sg*3.,a*1.3-l*5.))*.38;float r=mn(vec2(l*(46.+22.*ga)+sin(a*2.+sg)*1.1,a*1.25+3.));f=mix(f,r,(.25+.45*ga)*pk);}
          else{a=atan(vRe.z,(ax-.095));l=vRe.y;float ga=smoothstep(.47,.37,l);f=mn(vec2(a*2.2+l*5.+sg*4.,l*7.+a*.7))*.62+mn(vec2(a*4.3-l*9.,l*13.+sg*7.))*.38;float r=mn(vec2(l*58.+sin(a*2.4+sg)*1.2,a*1.4+9.));f=mix(f,r,(.18+.52*ga)*pk);}
          f=mix(smoothstep(.10,.90,f),smoothstep(.24,.74,f),pk);chh=f*.0065*pk*pk*smoothstep(15.,7.,md);f=mix(f,smoothstep(.28,.88,vAo),.86);cfd*=1.;vec3 fc=vec3(mix(.052,.105,fract(vColor.g*61.7)))*(sl>pn?1.:1.15);
          float wv=(sin(vRe.x*2600.+vRe.z*900.)*.5+sin(vRe.y*2600.+vRe.z*700.)*.5)*smoothstep(3.2,1.2,md);
          diffuseColor.rgb=mix(diffuseColor.rgb,fc*(.24+1.16*f)*(1.+.10*wv)*(.86+.28*mn(vRe.xy*vec2(31.,27.)+vRe.z*19.)),cfd*.88);}}`:''}
      float hlm=0.,btt=0.,slk=0.;${k==='hero'||k==='boss'||k==='captain'?`{ // 눌려 번진 그림 대신 부위마다 제 재질을 입힌다
        float an=atan(vRe.x,vRe.z-.013),bl=dot(textureLod(map,vMapUv,4.).rgb,vec3(.33)),hr=length(vRe.xz-vec2(0.,.013)),dn=mn(vec2(an*9.,vRe.y*60.)),d2=mn(vec2(an*40.,vRe.y*190.));
        {float fz=(1.-strip)*smoothstep(1.40,1.44,vRe.y)*(1.-smoothstep(1.56,1.60,vRe.y))*(1.-smoothstep(.10,.13,abs(vRe.x)))*step(0.,vRe.z)*(1.-smoothstep(.10,.20,lum))*(1.-smoothstep(.10,.22,sat));float fs=mn(vec2(vRe.x*330.+vRe.y*150.,vRe.y*70.))*.6+mn(vec2(vRe.x*620.-vRe.y*200.,vRe.y*120.))*.4;diffuseColor.rgb*=mix(1.,.30+1.5*fs*fs,fz);${k==='hero'?'float lin=(1.-strip)*smoothstep(1.625,1.64,vRe.y)*step(.03,vRe.z)*(1.-smoothstep(.095,.105,abs(vRe.x)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.022,.018),lin);':''}}
        hlm=(1.-strip)*smoothstep(${k==='hero'?'1.725,1.738':'1.745,1.758'},vRe.y)*(1.-smoothstep(.22,.24,hr));
        float rb=${k==='hero'?'abs(fract(an*1.2732+.5)-.5)*2.':'abs(fract(an*3.8197)-.5)*2.'},sm=smoothstep(.0,.10,rb);
        vec3 hc=${k==='hero'?'mix(vec3(.030,.024,.022),vec3(.23,.225,.22)*(.55+.55*dn+.25*d2),sm)':k==='boss'?'mix(vec3(.20,.12,.035),vec3(.020,.017,.019)*(.8+.8*dn),sm)':'mix(vec3(.05),vec3(.075,.062,.055)*(.7+.7*dn),sm)'};
        diffuseColor.rgb=mix(diffuseColor.rgb,hc,hlm);mtl=mix(mtl,${k==='hero'?'.85':'.55'},hlm);gold*=1.-hlm;
        btt=(1.-strip)*(1.-smoothstep(${k==='hero'?'.315,.33':'.10,.12'},vRe.y));float bg=mn(vRe.xy*70.+vRe.z*55.)*.6+mn(vRe.xy*190.-vRe.z*170.)*.4,tr_=${k==='hero'?'smoothstep(.285,.292,vRe.y)*(1.-smoothstep(.308,.315,vRe.y))':'0.'};
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.060,.040,.028)*(.55+.9*bg),vec3(.42,.27,.10),tr_),btt);mtl=mix(mtl,tr_*.9,btt);gold*=1.-btt;
        ${k==='hero'?`slk=(1.-strip)*smoothstep(.185,.20,abs(vRe.x))*(1.-smoothstep(.40,.42,abs(vRe.x)))*smoothstep(1.25,1.3,vRe.y);float fo=mn(vec2(vRe.x*46.,vRe.y*9.+vRe.z*12.))*.6+mn(vec2(vRe.x*110.,vRe.z*30.))*.4;diffuseColor.rgb=mix(diffuseColor.rgb,${['vec3(.052,.062,.120)','vec3(.040,.048,.085)','vec3(.085,.080,.055)'][look.v]||'vec3(.052,.062,.120)'}*(.55+.95*fo),slk);mtl*=1.-slk;gold*=1.-slk;`:k==='boss'?`{ // 왜장 팔과 정강이: 검은 쇠사슬 천과 옻칠 판
          slk=(1.-strip)*smoothstep(.185,.20,abs(vRe.x))*(1.-smoothstep(.56,.58,abs(vRe.x)))*smoothstep(1.2,1.25,vRe.y);float mx=.5+.5*sin(vRe.x*420.)*sin(vRe.z*420.+vRe.y*420.),pl=smoothstep(.30,.31,abs(vRe.x)),rd=step(.5,fract(abs(vRe.x)*22.));
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.050,.045,.048)*(.5+.8*mx),mix(vec3(.022,.018,.02),vec3(.20,.022,.018),rd*.55)*(.7+.6*dn),pl),slk);mtl=mix(mtl,.35*pl,slk);gold*=1.-slk;
          float shn=(1.-strip)*smoothstep(.10,.12,vRe.y)*(1.-smoothstep(.40,.43,vRe.y));float sa=fract(atan(vRe.z,abs(vRe.x)-.11)*2.2);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.24,.15,.05),vec3(.026,.022,.024)*(.7+.7*dn),smoothstep(.02,.14,sa)),shn*.92);mtl=mix(mtl,.4,shn);gold*=1.-shn;}`:''}
      }`:''}
      float wrn=0.;{float md=length(vViewPosition),mk=max(mtl,gold*.8)*(1.-strip*smoothstep(.45,.6,abs(vRe.x))*.85),fa=smoothstep(9.,2.5,md);if(mk>.03&&md<16.){vec3 mp=vRe;float g1=mn(mp.xy*21.+mp.z*17.)*.6+mn(mp.zy*47.-mp.x*31.)*.4,g2=.5,s1=0.;if(fa>.02){g2=mn(vec2(mp.x*34.+mp.z*29.,mp.y*260.)),s1=smoothstep(.83,.95,mn(vec2((mp.x+mp.z)*520.,mp.y*38.+mp.x*60.)))+smoothstep(.86,.96,mn(vec2(mp.x*70.-mp.y*55.,(mp.y+mp.z)*610.)));}
      wrn=(g1-.5)*.55+(g2-.5)*.22*fa-s1*.16*fa;diffuseColor.rgb*=mix(1.,mix(.40,1.12,smoothstep(.22,.66,g1))*(1.+.55*s1*fa),mk);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.052,.032),mk*smoothstep(.44,.26,g1)*.55);}}
      ${k==='ally'||k==='spear'?`{ // 손: 볕에 그을리고 때 묻은 살빛, 손가락 사이와 손등의 얼룩
        float hs=(1.-strip)*smoothstep(${k==='ally'?'.752,.765':'.672,.690'},abs(vRe.x));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.170,.096,.058)*(.62+.42*mn(vRe.xy*60.+vRe.z*50.)+.22*mn(vRe.xy*210.-vRe.z*170.))*(.45+.55*vAo),hs);}`:''}
      #ifdef NEAR
      vec2 mu=vMapUv*vec2(2.,1.)*${k==='hero'?'1500.':'1000.'};float dist=length(vViewPosition),nr=smoothstep(5.5,1.6,dist);float aw=1.9*max(fwidth(mu.x),fwidth(mu.y)),wv=sin(mu.x*1.9)*sin(mu.y*1.9)*(1.-smoothstep(.45,1.1,aw))*(1.-smoothstep(1.58,1.63,vRe.y))*(1.-gold),gr=mn(mu*.35),sc=smoothstep(.80,.97,mn(vec2(mu.x*.035+mu.y*.012,mu.y*.9)))+smoothstep(.84,.97,mn(vec2(mu.x*.7,mu.y*.03-mu.x*.02)));float micro=mix(wv*.5+gr-.5,sc*1.1-.1,mtl)*(1.-smoothstep(.6,1.6,aw));diffuseColor.rgb*=1.+nr*micro*mix(.26,.16,mtl)+.07*mtl;float dirt=mn(vRe.xy*13.+vRe.z*9.)*.6+mn(vRe.xy*31.-vRe.z*17.)*.4;diffuseColor.rgb*=mix(1.,.70+.5*dirt,.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.115,.075),smoothstep(.55,.05,vRe.y)*(.25+.5*dirt)*.7);
      #endif`)
    .replace('#include <color_fragment>',k==='ally'||k==='hero'?`{float hi=max(vColor.r,max(vColor.g,vColor.b)),lo=min(vColor.r,min(vColor.g,vColor.b)),kk=smoothstep(.16,.42,(hi-lo)/hi)*smoothstep(.50,.26,lum)*(1.-mtl)*(1.-smoothstep(.02,.10,c0.r-c0.b)*smoothstep(.09,.2,lum));vec3 pl=diffuseColor.rgb*mix(vec3(dot(vColor.rgb,vec3(.33))),vColor.rgb,.12);diffuseColor.rgb=mix(mix(diffuseColor.rgb*vColor.rgb,pl,smoothstep(.16,.42,(hi-lo)/hi)),mix(c0,vec3(lum),.55)*1.1*vColor.rgb,kk*.8);}`:`
      float hatN=0.,hatS=1.,hatG=0.;
      // 부대 빛깔은 소매·바지·갑옷 끈에만 물들인다. 갑옷 판은 옻칠 검정, 각반과 얼굴과 손은 제 빛깔 그대로
      float ax=abs(vRe.x),arm=(1.-strip)*(1.-smoothstep(.15,.19,ax))*smoothstep(.60,.64,vRe.y)*(1.-smoothstep(1.44,1.49,vRe.y)),
        slv=(1.-strip)*max(smoothstep(.15,.185,ax),smoothstep(.100,.125,ax)*smoothstep(1.455,1.475,vRe.y))*(1.-smoothstep(.548,.556,ax))*smoothstep(1.1,1.2,vRe.y)*(1.-smoothstep(1.58,1.62,vRe.y)),pan=(1.-strip)*smoothstep(.33,.37,vRe.y)*(1.-smoothstep(.60,.64,vRe.y)),
        wrap=(1.-strip)*(1.-smoothstep(.33,.37,vRe.y)),dye=strip*(step(3.5,sid)*step(sid,5.5)+step(6.5,sid)*step(sid,7.5)+step(8.5,sid)*step(sid,9.5)+step(13.5,sid)*step(sid,14.5));
      {vec3 q=diffuseColor.rgb,vc=vColor.rgb;float l=dot(q,vec3(.3,.5,.2)),g=dot(vc,vec3(.3,.45,.25));vec3 hu=mix(vec3(1.),vc/max(g,.05),.62);
      float cord=arm*smoothstep(.03,.12,c0.r-max(c0.g,c0.b));      // 갑옷을 엮은 끈
      vec3 a=${k==='spear'?'mix(q*1.35+.006,mix(vec3(l)*3.2,l*3.4*hu,.80),cord)':'q*1.25'};
      vec3 f=mix(q*1.3,l*2.1*hu*mix(1.,g,.6),${k==='spear'?'.88':'.0'});
      q=mix(q*1.12,a,arm);q=mix(q,f,min(1.,slv+pan));q=mix(q,q*1.45,wrap);${k==='spear'?`{      // 병사마다 다른 차림: 갑옷 칠, 삿갓, 바지, 허리띠
        float h1=fract(vc.r*97.31),h2=fract(vc.g*83.17),h3=fract(vc.b*71.53),lq=dot(q,vec3(.33));
        float ap=arm*(1.-cord);q=mix(q,lq*(h1<.22?vec3(2.3,1.45,.85):h1<.42?vec3(2.5,.62,.48):h1<.56?vec3(1.5,1.6,1.75):vec3(1.)),ap*.85);
        float hat=(1.-strip)*smoothstep(1.700,1.716,vRe.y)*smoothstep(.09,.12,length(vRe.xz));hatN=(1.-strip)*step(1.70,vRe.y)*step(dot(fwidth(vMapUv),vec2(1.)),1e-7);
        if(hatN>.5){float ha=atan(vRe.x,vRe.z-.010),hr=length(vRe.xz-vec2(0.,.010)),und=smoothstep(.007,.013,1.862-.40*hr-.33*hr*hr-vRe.y),wv=.5+.5*sin(hr*430.+3.14*step(.5,fract(ha*11.14)))*smoothstep(9.,3.,length(vViewPosition)),n1=mn(vec2(ha*6.,hr*24.)),n2=mn(vec2(ha*31.,hr*70.));
          hatS=step(h2,.46);vec3 hs=vec3(.40,.285,.135)*(.55+.55*n1)*(.72+.42*wv)*(.80+.4*n2),hl=h2<.62?vec3(.150,.022,.016):h2<.80?vec3(.020,.026,.050):vec3(.026,.022,.020);hl*=.70+.6*n1;
          vec2 cp=vec2(ha,(hr-.150)*7.);float em=smoothstep(.030,.012,abs(length(cp)-.30))+smoothstep(.10,.07,length(cp-vec2(.0,.10)))+smoothstep(.10,.07,length(cp-vec2(.10,-.08)))+smoothstep(.10,.07,length(cp+vec2(.10,.08)));hatG=(1.-hatS)*max(min(em,1.)*step(abs(ha),.6),smoothstep(.2515,.2535,hr)*.8)*(1.-und);hl=mix(hl,vec3(.52,.33,.10)*(.7+.5*n2),hatG);
          q=mix(mix(hs,hl,1.-hatS),vec3(.115,.085,.050)*(.6+.6*n2),und);hat=0.;}
        q=mix(q,h2<.34?vec3(.33,.235,.115)*(.55+3.2*lq)*(.75+.5*mn(vec2(atan(vRe.x,vRe.z)*16.,vRe.y*30.))):h2<.52?lq*vec3(2.6,.70,.50):q,hat*.9);
        q=mix(q,lq*(h3<.30?vec3(1.75,1.60,1.35):h3<.55?vec3(.62,.58,.56):vec3(1.05,.98,1.12)),pan*.8);
        q*=mix(1.,.72+.6*h3,wrap);}`:''}diffuseColor.rgb=q*mix(vec3(1.),vc,dye);}`)
    .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(${k==='hero'?'mix(mix(.86,.93,slk),.50,btt)+.2*(lum-.1)':k==='ally'?'roughness+.2*(lum-.1)':'mix(mix(.88,.36,arm),.5,btt)+.2*(lum-.1)'},.33+.20*mn(vMapUv*vec2(160.,80.)),mtl)+wrn*max(mtl,gold*.8)*(1.-strip*smoothstep(.45,.6,abs(vRe.x))*.7);
      #ifdef NEAR
      roughnessFactor=clamp(roughnessFactor-nr*micro*.22*mtl+nr*gr*.12*(1.-mtl),.26,1.);
      #endif`)
    .replace('#include <metalnessmap_fragment>',`float metalnessFactor=mtl*.9;${k==='spear'?'if(hatN>.5){roughnessFactor=mix(mix(.36,.95,hatS),.36,hatG);metalnessFactor=mix(.10*(1.-hatS),.92,hatG);}':''}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      ${k==='ally'||k==='spear'?`if(cfd>.01&&chh>0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec2 dh=vec2(dFdx(chh),dFdy(chh))*cfd;vec3 nn=abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2);if(dot(nn,nn)>0.)normal=normalize(nn);}`:''}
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
  m.onBeforeCompile=(s,q)=>{ob(s,q);Object.assign(s.uniforms,{uBl:face.blink,uMo:face.mouth,uGlow:face.glow});s.vertexShader=(hero?'attribute vec3 mo0,mo1,mo2;uniform float uBl,uMo;\n':'')+'varying vec3 vRest;\n'+s.vertexShader.replace('vec3 transformed=(bm*vec4(position,1.)).xyz;',`vRest=position;vec3 q0=position;${hero?'q0+=(mo0*uBl+mo1*uMo)*.02;':`{float fz=smoothstep(.045,.085,position.z),ax=abs(position.x),h1=gV.x,h2=gV.y,h3=gV.z;float br=exp(-pow((position.y-1.700)/.008,2.))*smoothstep(.055,.03,ax)*fz;q0.z+=br*(.0042+.0016*h2);q0.y-=br*.0015;
      float ck=exp(-pow((position.y-1.662)/.013,2.)-pow((ax-.052)/.016,2.))*step(.02,position.z);q0.x+=sign(position.x)*ck*(.0026+.0024*h1);q0.z+=ck*.002;float ho=exp(-pow((position.y-1.630)/.014,2.)-pow((ax-.047)/.016,2.))*step(.01,position.z);q0.x-=sign(position.x)*ho*(.0052+.0032*h3);
      float jw=smoothstep(1.640,1.585,position.y)*smoothstep(1.52,1.575,position.y)*smoothstep(-.03,.03,position.z);q0.x*=1.+jw*(.075*h2-.045);float ch=exp(-pow((position.y-1.588)/.012,2.)-pow(ax/.022,2.))*fz;q0.z+=ch*(.003+.003*h1);float ns=exp(-pow((position.y-1.662)/.014,2.)-pow(ax/.011,2.))*fz;q0.z+=ns*(.002+.0025*h3);}`}vec3 transformed=(bm*vec4(q0,1.)).xyz;`);
    s.uniforms.uEx={value:hero?[.0315,.0331,.0295][look.v]||.0315:.0315};s.uniforms.uNz=NZ;s.fragmentShader=N3+'varying vec3 vRest;uniform float uGlow,uEx;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        float eyeZ=1.-smoothstep(.0112,.0128,min(distance(vRest,vec3(uEx,1.686,.1000)),distance(vRest,vec3(-uEx,1.686,.1000))));float pore=mn(vRest.xy*900.+vRest.z*300.);float hair=1.-smoothstep(.035,.09,dot(diffuseColor.rgb,vec3(.33)));diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.38,.42,.20))),diffuseColor.rgb,.66)*vec3(.90,.875,.80);diffuseColor.rgb*=.90+.20*pore;{float b1=mn(vRest.xy*70.+vRest.z*50.),b2=mn(vRest.xy*210.-vRest.z*160.),lo=smoothstep(1.665,1.60,vRest.y);diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.10,.90,.84),vec3(.90,.98,.94),b1),.75);diffuseColor.rgb*=1.-.26*smoothstep(.52,.80,b2*.6+b1*.4)*(.5+.5*lo);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.60,.52,.44),smoothstep(.55,.85,mn(vRest.xy*24.+vRest.z*31.+5.))*.55);}{vec2 ed=vec2(abs(vRest.x)-uEx,vRest.y-1.6855);float er=length(ed);vec3 ec=mix(vec3(.225,.185,.165)*(1.-.45*smoothstep(.006,.0115,abs(ed.x))),vec3(.085,.042,.022)*(.7+.9*smoothstep(.0,-.005,ed.y)),1.-smoothstep(.0066,.0078,er));ec=mix(ec,vec3(.006),1.-smoothstep(.0028,.0036,er));ec*=1.-.70*smoothstep(-.001,.0065,ed.y);diffuseColor.rgb=mix(diffuseColor.rgb,ec,eyeZ*.92);}${hero?'':`
        { // 병사 얼굴: 놀란 듯 치켜뜬 눈썹을 지우고 낮고 짙은 눈썹, 눈구멍·볼·턱 밑 그늘, 까칠한 수염
        float ax=abs(vRest.x),fz=smoothstep(.03,.07,vRest.z),y=vRest.y;vec3 sk=textureLod(map,vMapUv,6.).rgb*vec3(.86,.80,.72);
        float ob=smoothstep(1.7005,1.703,y)*smoothstep(1.732,1.727,y)*smoothstep(.008,.013,ax)*smoothstep(.070,.062,ax)*fz;diffuseColor.rgb=mix(diffuseColor.rgb,max(diffuseColor.rgb,sk*.92),ob);
        float by=1.6985+.17*(ax-.012)-smoothstep(.040,.060,ax)*.006,bt=mix(.0040,.0018,smoothstep(.02,.055,ax)),bk=smoothstep(bt+.0012,bt-.0012,abs(y-by))*smoothstep(.009,.013,ax)*smoothstep(.058,.050,ax)*fz;bk*=.62+.55*mn(vec2(vRest.x*900.+y*500.,y*300.));
        float so=exp(-pow((y-1.692)/.006,2.)-pow((ax-.030)/.020,2.))*fz,ub=exp(-pow((y-1.6735)/.0045,2.)-pow((ax-.031)/.015,2.))*fz,nl=exp(-pow((ax-.021-(1.655-y)*.42)/.0035,2.))*smoothstep(1.660,1.650,y)*smoothstep(1.622,1.632,y)*fz,ck=exp(-pow((y-1.634)/.017,2.)-pow((ax-.050)/.013,2.))*fz,jw=smoothstep(1.592,1.560,y);
        diffuseColor.rgb*=(1.-.58*so)*(1.-.26*ub)*(1.-.34*nl)*(1.-.34*ck)*(1.-.62*jw);
        float bd=smoothstep(1.640,1.618,y)*smoothstep(1.556,1.580,y)*smoothstep(-.01,.03,vRest.z)*(1.-smoothstep(.0,.004,.011-length(vec2(ax*.55,y-1.6215)))*.9);float bn=mn(vec2(vRest.x*520.,y*210.))*.6+mn(vec2(vRest.x*1100.,y*420.))*.4;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.024,.021),bd*smoothstep(.30,.62,bn)*.62);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.012,.010),bk*.92);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.12,.08),smoothstep(.60,.82,mn(vRest.xy*38.+vRest.z*27.))*.42*(1.-eyeZ));}`}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.40+.34*pore+.16*mn(vRest.xy*60.),.88,hair),.06,eyeZ);')
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        {float w=clamp(dot(reflectedLight.directDiffuse,vec3(.33))/max(dot(diffuseColor.rgb,vec3(.33)),.02),0.,1.2);float e=exp(-pow((w-.22)/.2,2.))*(1.-hair)*(1.-eyeZ);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.20,.08,.05)*e;${hero?'reflectedLight.directDiffuse+=diffuseColor.rgb*.11*max(0.,dot(normal,normalize(vViewPosition)));':`{ // 갓 그늘 속 얼굴도 땅에서 되비친 볕을 받는다
        reflectedLight.indirectDiffuse*=1.30;
        #if NUM_DIR_LIGHTS>0
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*(.050+.035*dot(normal,normalize(vViewPosition)))*(1.-eyeZ*.5);
        #endif
        }`}}`)
      .replace('#include <opaque_fragment>',`{float rm=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=diffuseColor.rgb*vec3(.95,.78,.64)*rm*.6;outgoingLight+=vec3(.42,.44,.47)*eyeZ*(1.-smoothstep(.0009,.0017,length(vRest.xy-vec2(sign(vRest.x)*uEx+.0024,1.6882))));${hero?'outgoingLight+=vec3(9.,5.2,1.2)*uGlow*eyeZ+vec3(2.,1.1,.3)*uGlow*rm*.6;':''}}\n#include <opaque_fragment>`)};
  m.userData.key='skin'+(hero?'h':'')+(bend==hero?'':'m');return m}

// 얇은 천은 해가 뒤에 있으면 비쳐 보인다
export const THRU=(k='1.')=>`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0
{float bl=max(0.,-dot(normal,directionalLights[0].direction));reflectedLight.directDiffuse+=diffuseColor.rgb*(.6+.4*diffuseColor.rgb)*directionalLights[0].color*bl*.115*${k};}
#endif`;
// 등깃발: 천 칸을 깃발 그림으로 바꾸고 바람에 떨리게
export async function flagMat(){const[t,f]=await Promise.all([tex('t_spear',0),tex('f_flags',0)]);const m=skinned(new THREE.MeshStandardMaterial({map:t,roughness:.9,side:2})),ob=m.onBeforeCompile;m.onBeforeCompile=(s,q)=>{ob(s,q);s.uniforms.uF={value:f};s.uniforms.uWT=WT;s.vertexShader='uniform float uWT;\n'+s.vertexShader.replace('mat4 bm=body();','mat4 bm=body();float fa=(floor(uv.x*16.)==8.&&uv.y<.2)?clamp((fract(uv.x*16.)-.03)/.94,0.,1.):0.,fp=uWT*6.5-fa*4.2+position.y*2.1+instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7,fg=.65+.35*sin(uWT*.9+instanceMatrix[3].x*.4);').replace('vec3 objectNormal=normalize(mat3(bm)*normal);','vec3 objectNormal=normalize(mat3(bm)*(normal+(fa>0.?vec3(0.,(cos(fp)*2.1*.085*fg+cos(fp*.53+1.)*.055)*-1.*fa,(cos(fp)*4.2*.085*fg+cos(fp*.53+1.)*.11)/.365*fa*.55):vec3(0.))));').replace('vec3 transformed=(bm*vec4(position,1.)).xyz;','vec3 transformed=(bm*vec4(position+vec3(sin(fp)*.085*fg+sin(fp*.53+1.)*.05,cos(fp*.7)*.02,(1.-fg)*.10)*fa,1.)).xyz;');s.fragmentShader='uniform sampler2D uF;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  if(floor(vMapUv.x*16.)==8.&&vMapUv.y<.2){vec2 q=vec2(fract(vMapUv.x*16.),vMapUv.y/.19);vec4 c=texture2D(uF,vec2((floor(vFl*1000.)+.10+.80*clamp((q.x-.1)/.8,0.,1.))/6.,.08+.84*clamp(q.y,0.,1.)));diffuseColor.rgb=c.rgb*(.80+.34*mn(q*vec2(9.,5.)));flg=1.;}`).replace('#include <lights_fragment_end>',THRU('flg'));s.fragmentShader=N3+'float flg=0.;\n'+s.fragmentShader;s.uniforms.uNz=NZ};m.userData.key='flag';return m}

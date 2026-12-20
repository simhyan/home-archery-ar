// 다가오는 적들. 적마다 여덟 자세가 든 그림(art/*.webp)을 세워 두고 자세를 바꿔 가며 움직인다.
// 칸 순서: 0~3 걷기, 4 치켜들기, 5 내리치기, 6 맞음, 7 쓰러짐
import * as THREE from 'three';
const V2=(x,y)=>new THREE.Vector2(x,y);
// 이름, 키(m), 체력, 방패가 막는 횟수, 빠르기(m/s), 멈추는 거리(m), 때리는 힘, 점수
// wide: 몸 반지름(키 비율), big: 큰 적, jump: 뛰어서 옴, px: 그림 속 키, step: 네 걸음 그림이 도는 거리(m)
export const FOES=[
  {name:'칼잡이',h:1.72,hp:2,sh:0,v:1.2,stop:1.8,dmg:1,pts:10,img:'swordsman',px:486,step:1.5},
  {name:'자객',h:1.5,hp:1,sh:0,v:2.3,stop:1.8,dmg:1,pts:15,img:'assassin',px:448,step:2},
  {name:'왜군 궁수',h:1.7,hp:2,sh:0,v:1.3,stop:8,dmg:1,pts:20,bow:true,img:'archer',px:470,step:1.5},
  {name:'방패병',h:1.78,hp:3,sh:3,v:.9,stop:2.1,dmg:1,pts:25,img:'spearman',img2:'spearman2',px:474,step:1.4},
  {name:'큰칼잡이',h:2.1,hp:6,sh:0,v:.75,stop:2.3,dmg:2,pts:40,big:true,wide:.25,img:'brute',px:486,step:1.6},
  {name:'왜장',h:2.6,hp:16,sh:0,v:.65,stop:2.9,dmg:2,pts:150,big:true,wide:.22,img:'boss',px:480,step:1.8},
  {name:'멧돼지',h:1.3,hp:3,sh:0,v:2.5,stop:2,dmg:1,pts:20,beast:true,wide:.3,img:'boar',px:465,step:2.4,hr:.2},
  {name:'독두꺼비',h:1.05,hp:3,sh:0,v:1.3,stop:2.3,dmg:1,pts:20,beast:true,jump:true,wide:.5,img:'toad',px:285,step:1,hr:.2}];
for(const T of FOES){T.wide??=.2;T.hr??=.125}
// 칸마다 머리 자리(칸 높이에 대한 비율): art/pack.py가 계산한 값
const HEAD=[[[0,.854],[.004,.854],[.006,.854],[.006,.854],[-.033,.773],[.016,.715],[-.082,.812]],
  [[.033,.65],[.023,.65],[0,.65],[.031,.65],[-.006,.721],[-.002,.689],[-.086,.807]],
  [[.012,.838],[.018,.838],[.01,.838],[.012,.838],[.008,.744],[-.004,.705],[-.068,.771]],
  [[-.021,.809],[-.023,.809],[-.023,.809],[-.025,.809],[-.025,.785],[-.031,.719],[-.104,.844]],
  [[.012,.828],[.012,.828],[.008,.828],[.016,.828],[-.006,.736],[-.002,.727],[-.121,.816]],
  [[-.01,.809],[-.012,.809],[-.014,.809],[-.014,.809],[-.037,.715],[.006,.727],[-.078,.781]],
  [[.006,.557],[0,.557],[.002,.557],[0,.557],[-.004,.395],[.049,.746],[-.057,.629]],
  [[.006,.45],[.035,.371],[.004,.57],[-.004,.199],[0,.611],[.006,.611],[-.055,.65]]];

// ---------- 그림 불러오기 ----------
const tex={},loader=new THREE.TextureLoader();let want=null,got=0,total=1;const fresh=[];
const ART=[...FOES.flatMap(f=>f.img2?[f.img,f.img2]:[f.img]),'crossbow','matchlock','spear','bomb','props','fx'];
export const art=n=>tex[n];
export function loadArt(tick){if(want)return want;total=ART.length;got=0;
  want=Promise.all(ART.map(async n=>{const t=await loader.loadAsync(`art/${n}.webp`);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;tex[n]=t;fresh.push(t);got++;tick?.(got/total)})).catch(e=>{want=null;throw e});return want}
export const artReady=()=>got>=total&&!!want;
export const warm=r=>{const t=fresh.pop();if(t)r.initTexture(t)};   // 화면이 멈추지 않게 한 장씩 올린다

// ---------- 그리기 ----------
const VERT=`uniform float uT,uLean,uSway;varying vec2 vC;
void main(){vC=uv;vec3 p=position;float h=uv.y;p.x+=uLean*h*h+sin(uT*2.7+h*5.)*uSway*h;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const FRAG=`uniform sampler2D map;uniform vec2 uA,uB;uniform float uMix,uFlash,uWarn,uDis,uT,uHaze;uniform vec3 uTint,uHazeC,uFlashC;varying vec2 vC;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec4 cell(vec2 c,float b){return texture2D(map,(c+clamp(vC,.006,.994))*vec2(.25,.5),b);}
void main(){vec4 a=cell(uA,-.4);if(uMix<1.){vec4 b=cell(uB,-.4);float al=mix(b.a,a.a,uMix);a=vec4(mix(b.rgb*b.a,a.rgb*a.a,uMix)/max(al,.001),min(al*1.8,max(a.a,b.a)));}
  vec3 c=a.rgb*uTint;float l=dot(c,vec3(.3,.6,.1));c=mix(c,uHazeC,uHaze);c=c*(1.+uFlash*1.6)+uFlashC*uFlash*l*1.1;
  if(uDis>0.){float n=ns(vC*vec2(24.,32.))*.6+ns(vC*vec2(60.,80.))*.4,k=n*.72+vC.y*.28-uDis*1.25+.12;if(k<0.)discard;float e=1.-smoothstep(0.,.15,k);c=mix(c*(1.-.75*(1.-smoothstep(.05,.4,k))),vec3(1.,.20+.35*e*e,.02+.12*e*e*e),e*e*step(.2,a.a));}
  float g=0.;if(uWarn>0.){g=cell(uA,4.2).a*(1.-a.a)*uWarn;c=mix(c,c+vec3(.5,.04,.0)*l*2.,uWarn*.5);}
  float o=a.a+g*.8;if(o<.02)discard;gl_FragColor=vec4((c*a.a+vec3(1.6,.12,.04)*g*.8)/o,o);
  #include <colorspace_fragment>
}`;
// 바닥에 눕는 그림자: 같은 그림을 검게 흐려서 쓴다
const SVERT=`varying vec2 vC;uniform float uK;void main(){vC=uv;vec3 p=vec3(position.x+position.y*.34,.012,position.y*uK);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const SFRAG=`uniform sampler2D map;uniform vec2 uA;uniform float uO;varying vec2 vC;void main(){float a=texture2D(map,(uA+clamp(vC,.01,.99))*vec2(.25,.5),2.+vC.y*3.5).a;gl_FragColor=vec4(.02,.015,.02,a*uO*(1.-vC.y*.75));}`;
// 빛 더하기. 투명도는 그대로 두어야 카메라 화면을 가리지 않는다
export const GLOW={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor};
export const light={tint:new THREE.Color(1,1,1),haze:0,hazeC:new THREE.Color('#b08a78')};  // 연습 풍경에서는 노을빛
const geos={},blob=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(5,4,6,.75)');r.addColorStop(.55,'rgba(5,4,6,.34)');r.addColorStop(1,'rgba(5,4,6,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
export const blobMat=new THREE.MeshBasicMaterial({map:blob,transparent:true,depthWrite:false});
export const flatGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
const geo=k=>geos[k]??=(()=>{const s=FOES[k].h/FOES[k].px;return new THREE.PlaneGeometry(384*s,512*s,1,14).translate(0,(256-12)*s,0)})();
const plane=new THREE.PlaneGeometry(1,1),flat=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,depthTest:false}),barBack=flat('#120b08'),barGood=flat('#c8372a'),barBig=flat('#e8a52c'),names=[];
function nameMat(k){if(names[k])return names[k];const c=document.createElement('canvas');c.width=384;c.height=80;const g=c.getContext('2d');g.font='400 50px "Song Myung","Noto Serif KR",serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=9;g.strokeStyle='#120b08e0';g.strokeText(FOES[k].name,192,42);g.fillStyle=FOES[k].big?'#ffcf6b':'#f6ead6';g.fillText(FOES[k].name,192,42);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return names[k]=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,depthTest:false})}

export function makeFoe(k,tint){
  const T=FOES[k],u={map:{value:tex[T.img]},uA:{value:V2(0,1)},uB:{value:V2(0,1)},uMix:{value:1},uFlash:{value:0},uFlashC:{value:new THREE.Color('#bff6ff')},uWarn:{value:0},uDis:{value:1},uT:{value:Math.random()*9},uLean:{value:0},uSway:{value:T.beast?0:.006*T.h},uHaze:{value:0},uTint:{value:tint?light.tint.clone().multiply(tint):light.tint},uHazeC:{value:light.hazeC}};
  const o=new THREE.Group(),rig=new THREE.Group(),body=new THREE.Mesh(geo(k),new THREE.ShaderMaterial({uniforms:u,vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false,side:2}));
  const su={map:u.map,uA:u.uA,uO:{value:.42},uK:{value:.5}},shade=new THREE.Mesh(geo(k),new THREE.ShaderMaterial({uniforms:su,vertexShader:SVERT,fragmentShader:SFRAG,transparent:true,depthWrite:false,side:2}));shade.renderOrder=-2;shade.frustumCulled=false;
  const foot=new THREE.Mesh(flatGeo,blobMat);foot.scale.set(T.h*(T.beast?.95:.62),1,T.h*(T.beast?.6:.34));foot.position.y=.008;foot.renderOrder=-3;rig.add(body);o.add(rig,shade,foot);
  const tag=new THREE.Group(),back=new THREE.Mesh(plane,barBack),fill=new THREE.Mesh(plane,T.big?barBig:barGood),label=new THREE.Mesh(plane,nameMat(k));
  back.scale.set(.62,.05,1);label.scale.set(.82,.17,1);label.position.y=.11;back.renderOrder=8;fill.renderOrder=9;label.renderOrder=9;tag.add(back,fill,label);tag.position.y=T.h*(T.jump?1.5:1.1);o.add(tag);
  let cur=0,shown=0,mixT=1,fadeT=.07,sh=true;const s=T.h/T.px*512;
  const go=(c,d)=>{if(c===cur)return;cur=c;u.uB.value.copy(u.uA.value);u.uA.value.set(c%4,c<4?1:0);mixT=0;fadeT=d};
  const m={o,rig,tag,get frame(){return cur},
    get head(){const h=HEAD[k][Math.min(6,cur)];return{x:h[0]*s,y:h[1]*s+rig.position.y}},
    life(x){m.lf=x;fill.scale.set(.6*Math.max(.001,x),.03,1);fill.position.x=-.3*(1-x)},
    set shield(v){if(v!==sh){sh=v;u.map.value=tex[v?T.img:T.img2]||u.map.value}},
    tick(dt,r){u.uT.value+=dt;mixT+=dt;u.uMix.value=Math.min(1,mixT/fadeT);u.uHaze.value=light.haze*Math.min(1,r/13);shown=Math.min(1,shown+dt*2.2);if(!m.dead)u.uDis.value=Math.max(0,1-shown);su.uO.value=.42*shown},
    // walk: 걸은 거리, st: 0 걷기 1 겨누기 2 내리치기, t: 그 동작을 시작한 뒤 시간, w: 겨누는 시간, hurt: 방금 맞음(1→0), head: 머리를 맞음
    pose(walk,st,t,w,hurt,crit){const q=walk/T.step,a=q*Math.PI*4;const set=(c,d)=>{to=c;td=d};let to=cur,td=.07,y=0,z=0,lean=0,rz=0,sc=1;
      if(T.jump&&!st){const p=t%1,up=p<.5?Math.sin(p*2*Math.PI):0;set(p<.07?1:p<.44?2:p<.66?3:0,.05);y=up*.5}
      else if(!st){set(Math.floor(q*4)%4,Math.min(.09,.3*T.step/4/T.v));y=T.beast?0:Math.abs(Math.sin(a))*.022*T.h;rz=Math.sin(a/2)*(T.big?.022:.012);lean=Math.sin(a/2)*.02*T.h}
      else if(st===1){set(4,.1);const e=Math.min(1,t/w);z=-.12*e;sc=1+.03*e;lean=T.bow?0:Math.sin(t*26)*.004*e*T.h}
      else{set(t<(T.bow?.5:.42)?5:4,t<.4?.04:.16);z=T.bow?0:.55*Math.exp(-t*5)*Math.min(1,t/.05);sc=1+(T.bow?0:.06*Math.exp(-t*6))}
      if(hurt>.45&&!(T.big&&st)){set(6,.001);z-=.12*hurt}
      go(to,cur===6?.04:td);   // 한 번만 바꾼다: 여러 번 바꾸면 섞기가 되풀이되어 비쳐 보인다
      u.uFlash.value=hurt*hurt*.6;u.uFlashC.value.set(crit?'#ffd98a':'#bff6ff');u.uWarn.value=st===1?Math.min(1,t/w)*(.55+.45*Math.sin(t*16)):0;
      rig.position.set(Math.sin(hurt*40)*.02*hurt,y,z);rig.rotation.z=rz;rig.scale.setScalar(sc);u.uLean.value=lean;shade.position.set(0,0,z);su.uK.value=.5*(1-y*.5);foot.scale.x=T.h*(T.beast?.95:.62)*(1-y*.5)},
    // 쓰러진 뒤: 밀려나며 넘어지고, 재가 되어 사라진다. 다 사라지면 true
    die(t,side){m.dead=true;go(t<.15?6:7,.05);const e=1-Math.exp(-t*5);rig.position.set(.15*side*e,t>.15&&t<.5?Math.sin((t-.15)/.35*Math.PI)*.12:0,-.7*e);rig.rotation.z=0;u.uLean.value=0;shade.position.copy(rig.position).setY(0);foot.position.set(rig.position.x,.008,rig.position.z);
      u.uWarn.value=0;u.uFlash.value=Math.max(0,.6-t*4);const d=Math.min(1,Math.max(0,(t-.8)/.8));u.uDis.value=d;su.uO.value=.42*(1-d);foot.visible=d<.6;tag.visible=false;return t>1.65},
    dispose(){body.material.dispose();shade.material.dispose()}};
  return m}

// 임진왜란의 무대: 손에 든 쇠뇌, 타격 빛과 연기, 둘레에 세우는 등불과 울타리, 떠다니는 불티, 연습용 마을 풍경
import * as THREE from 'three';
import {HIGH} from './rampart.js';
import {art,blobMat,flatGeo,GLOW as ADD} from './foes.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const quad=new THREE.PlaneGeometry(1,1);
const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.25,'#8a8a8a');r.addColorStop(.6,'#262626');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();

// ---------- 타격 효과: 검은 바탕 그림을 빛으로 더한다 ----------
// 칸: 0 빛 터짐, 1 퍼지는 불꽃, 2 금빛 터짐, 3 칼자국, 4 연기, 5 흙먼지, 6 총구 빛, 7 쇠불꽃
const FXV=`varying vec2 vC;void main(){vC=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FXF=`uniform sampler2D map;uniform vec2 uC;uniform float uO;uniform vec3 uT;varying vec2 vC;void main(){vec3 c=texture2D(map,(uC+clamp(vC,.01,.99))*vec2(.25,.5)).rgb;gl_FragColor=vec4(c*uT*uO,1.);
#include <colorspace_fragment>
}`;
export function makeFx(scene){
  const pool=[],live=[];
  const get=()=>pool.pop()||(()=>{const m=new THREE.Mesh(quad,new THREE.ShaderMaterial({uniforms:{map:{value:null},uC:{value:new THREE.Vector2()},uO:{value:1},uT:{value:new THREE.Color()}},vertexShader:FXV,fragmentShader:FXF,transparent:true,depthWrite:false,depthTest:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcColorFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}));m.renderOrder=20;return m})();
  // p: 자리, c: 칸, size: 크기(m), life: 길이(초), grow: 커지는 배수, o: 밝기, v: 움직임, roll: 기울기
  return{add(p,c,size,life,{grow=1.4,o=1,tint='#ffffff',v=null,roll=Math.random()*6.28,delay=0}={}){if(!art('fx')||live.length>46)return;const m=get(),u=m.material.uniforms;u.map.value=art('fx');u.uC.value.set(c%4,c<4?1:0);u.uT.value.set(tint);m.position.copy(p);m.visible=false;scene.add(m);live.push({m,size,life,grow,o,v,roll,t:-delay})},
    update(dt,quat){for(let i=live.length;i--;){const f=live[i],k=(f.t+=dt)/f.life;if(k>=1){scene.remove(f.m);pool.push(f.m);live.splice(i,1);continue}if(k<0)continue;f.m.visible=true;if(f.v)f.m.position.addScaledVector(f.v,dt);f.m.quaternion.copy(quat).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),f.roll));f.m.scale.setScalar(f.size*(1+(f.grow-1)*(1-(1-k)**2)));f.m.material.uniforms.uO.value=f.o*(1-k)**1.4}},
    clear(){for(const f of live){scene.remove(f.m);pool.push(f.m)}live.length=0}}}

// ---------- 쇠뇌: 두 손으로 든 모습을 화면 오른쪽 아래에 맞춰 붙인다 ----------
// kind: 0 쇠뇌, 1 조총, 2 창
const ARMS=[{f:'crossbow',gem:[.555,.465],col:'#35e8ff',tip:[.43,.36],dy:0},{f:'matchlock',gem:[.573,.475],col:'#ff8a2a',tip:[.235,.19],dy:-.17},{f:'spear',gem:null,tip:[.15,.19],dy:-.15}];
export function makeBow(){
  const g=new THREE.Group(),mk=c=>{const a=quad.clone(),u=a.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,(u.getX(i)+c)/2);const m=new THREE.Mesh(a,new THREE.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false}));m.renderOrder=40;g.add(m);return m},A=mk(0),B=mk(1),one=k=>{const m=new THREE.Mesh(quad,new THREE.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false}));m.renderOrder=40;m.visible=false;g.add(m);return m},C=[null,one(1),one(2)],
    gem=new THREE.Mesh(quad,new THREE.MeshBasicMaterial({map:halo,color:'#35e8ff',...ADD,depthTest:false}));gem.renderOrder=41;g.add(gem);
  const blast=[0,1].map(i=>{const m=new THREE.Mesh(quad,new THREE.MeshBasicMaterial({map:halo,color:i?'#fff0c8':'#ff7a1e',...ADD,depthTest:false}));m.renderOrder=41;m.visible=false;g.add(m);return m});let kind=0,want=0,sw=0,jab=9;
  const D=.5,tip=V();let flash=0,fs=1,lagX=0,lagY=0,w=.3,h=.4,bx=0,by=0;
  return{g,tip,get kind(){return kind},use(k){want=k;if(!g.visible)kind=k},shot(s=1){fs=s;flash=kind===1?.09*Math.min(1,s+.3):.06},jab(){jab=0},
    layout(hw,hh){w=Math.min(2*hw,1.25*hh)*D;h=w*4/3;bx=hw*D-w*.5+w*.02;by=-hh*D+h*.5-.012},
    update(dt,{kick,re,ammo,dx,dy,time}){if(!A.material.map&&art('crossbow')){A.material.map=B.material.map=art('crossbow');A.material.needsUpdate=B.material.needsUpdate=true}g.visible=!!A.material.map;for(const i of[1,2])if(!C[i].material.map&&art(ARMS[i].f)){C[i].material.map=art(ARMS[i].f);C[i].material.needsUpdate=true}
      sw=want===kind?Math.max(0,sw-dt*6):Math.min(1,sw+dt*9);if(sw>=1&&want!==kind)kind=want;const K=ARMS[kind],e=1-Math.pow(1-sw,2);jab+=dt;
      flash-=dt;A.visible=kind===0&&flash<=0;B.visible=kind===0&&flash>0;C[1].visible=kind===1;C[2].visible=kind===2;const k=1-Math.exp(-dt*9);lagX+=(Math.max(-.05,Math.min(.05,dx*.5))-lagX)*k;lagY+=(Math.max(-.04,Math.min(.04,dy*.5))-lagY)*k;
      const th=kind===2&&jab<.34?Math.sin(Math.min(1,jab/.34)**.6*Math.PI):0,down=re>0&&kind<2?Math.sin(Math.min(1,re)*Math.PI)**.7:0,shake=re>.12&&re<.6?Math.sin(re*75)*.004:0;
      const gk=kind===1?1.9:kind===2?0:1;g.position.set(bx+lagX+kick*.012*gk+Math.sin(time*1.3)*.0016+shake-th*w*.3,by+K.dy*h+lagY-kick*.014*gk-down*h*.3-e*h*.75+Math.sin(time*2.1)*.0018+th*h*.17,-D);g.rotation.z=-kick*.035*gk-down*.16+lagX*.6-e*.25-th*.06;const s=1+kick*.035*gk+th*.16;A.scale.set(w*s,h*s,1);B.scale.copy(A.scale);C[1].scale.copy(A.scale);C[2].scale.copy(A.scale);
      gem.visible=!!K.gem;if(K.gem){gem.position.set(w*(K.gem[0]-.5),h*(.5-K.gem[1]),.002);gem.material.color.set(K.col)}
      blast.forEach((m,i)=>{m.visible=kind===1&&flash>0;m.position.set(w*(K.tip[0]-.5-.02),h*(.5-K.tip[1]+.02),.003);m.scale.setScalar(w*(i?.5:1.15)*(.7+flash*5)*fs)});gem.scale.setScalar(w*(.26+.05*Math.sin(time*5)+kick*.5));gem.material.opacity=.1+.22*ammo+kick*.35;
      tip.set(bx+w*(K.tip[0]-.5),by+h*(.5-K.tip[1]+K.dy),-D)}}}

// ---------- 둘레 ----------
// 그림 칸, 각도, 거리, 높이(m), 그림 속 위아래, 빛 자리(칸 비율)
const PROPS=[[0,-.62,7.6,2.5],[0,.98,7.8,2.5],[7,-.25,6.6,1.25],[7,.4,6.8,1.25],[7,-1.35,6.4,1.25],[7,1.42,6.6,1.25],[2,-1.02,7.4,1.6],[2,.66,8.4,1.6],[3,.16,9,2.7],[3,-1.55,8,2.7],[3,1.2,8.6,2.7],[1,-.44,8.2,1.15],[1,.82,8.3,1.15],[1,-1.18,8.3,1.15],[1,1.6,7.6,1.15],[5,-.82,7,.9],[5,1.1,6.8,.8],[5,.02,8.6,.7],[6,-1.48,7,1.1],[6,.56,7.6,1.1],[4,-.14,6.2,.6],[4,.28,6.4,.7],[4,-.72,6.1,.65],[4,.86,6.2,.6],[4,-1.12,6.3,.7],[4,1.3,6.2,.65]];
// 성벽 맵: 성문 기둥 위 화톳불, 바깥 담의 깃발과 등, 들판의 바위와 풀. 여섯째 값은 바닥에서 높이
const PROPS2=[[7,-.322,7.6,1.05,2.5],[7,.322,7.6,1.05,2.5],[3,-.74,7.25,2.3,1.3],[3,.74,7.25,2.3,1.3],[0,-1.1,7.1,2,1.3],[0,1.1,7.1,2,1.3],[6,-.62,6.5,1],[6,.66,6.4,1.1],[7,-.95,6,1.1],[7,.95,6,1.1],[5,-.5,12.5,1],[5,.62,14,1.3],[5,-.95,16,1.4],[5,.2,18.5,.9],[1,.42,16,1.2],[1,-.28,17.5,1.2],[1,.9,12,1.2],[1,-.8,11.5,1.2],[4,-.36,11,.7],[4,.3,12,.7],[4,.75,10.5,.7],[4,-.7,14,.8],[4,.05,15.5,.7],[3,-.55,19,2.8],[3,.5,20,2.8],[7,-.16,20.5,1.5],[7,.8,19,1.5]].map(p=>[...p.slice(0,4),(p[4]||0)-HIGH]);
const BOX=[[29,502],[203,502],[48,502],[13,502],[116,478],[205,478],[167,479],[70,479]],GLOW={0:[.315,.36,'#ff8a3a',1.5],2:[.5,.42,'#ffb14d',1],7:[.5,.2,'#ff7a22',2.1]};
export function makeStage(M=0){
  const g=new THREE.Group(),lamps=[],geos={};const mat=new THREE.MeshBasicMaterial({color:M?'#c6cbe4':'#ffffff',map:art('props'),transparent:true,alphaTest:.06,depthWrite:false});
  const geo=c=>geos[c]??=(()=>{const q=quad.clone(),u=q.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(u.getX(i)*.985+.0075+c%4)/4,(u.getY(i)*.985+.0075+(c<4?1:0))/2);return q})();
  (M?PROPS2:PROPS).forEach(([c,a,r,h,y=0],i)=>{const[y0,y1]=BOX[c],s=h/(y1-y0),o=new THREE.Group(),m=new THREE.Mesh(geo(c),mat),b=new THREE.Mesh(flatGeo,blobMat),flip=i%2&&c!==0?-1:1;m.scale.set(384*s*flip,512*s,1);if(flip<0)m.scale.x=384*s;m.position.y=(y1-256)*s;b.scale.set(h*(c===1||c===5||c===6?1.5:.7),1,h*.4);b.position.y=.006;b.renderOrder=-4;o.add(m,b);o.position.set(Math.sin(a)*r,y,-Math.cos(a)*r);o.rotation.y=-a;g.add(o);
    const L=GLOW[c];if(L){const q=new THREE.Mesh(quad,new THREE.MeshBasicMaterial({map:halo,color:L[2],...ADD})),p=new THREE.Mesh(flatGeo,new THREE.MeshBasicMaterial({map:halo,color:L[2],...ADD}));q.position.set((L[0]*384-192)*s*(c===0?1.2:1),(y1-L[1]*512)*s,.03);p.position.set(q.position.x,.01,.3);p.renderOrder=-4;o.add(q,p);lamps.push({q,p,k:L[3],z:i*1.7,fire:c===7})}});
  // 떠다니는 불티
  const n=90,pos=new Float32Array(n*3),sd=new Float32Array(n);for(let i=0;i<n;i++){const a=(Math.random()-.5)*3.6,r=1.4+Math.random()*7;pos.set([Math.sin(a)*r,Math.random()*3,-Math.cos(a)*r],i*3);sd[i]=Math.random()}
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));pg.setAttribute('seed',new THREE.BufferAttribute(sd,1));const pu={uT:{value:0},uH:{value:800}};
  const pts=new THREE.Points(pg,new THREE.ShaderMaterial({uniforms:pu,...ADD,vertexShader:`attribute float seed;uniform float uT,uH;varying float vA;void main(){vec3 p=position;float k=fract(position.y/3.+uT*(.05+.07*seed)+seed);p.y=k*3.2;p.x+=sin(uT*(.5+seed)+seed*40.)*.35;p.z+=cos(uT*(.4+seed)+seed*70.)*.35;vA=sin(k*3.1416)*(.55+.45*sin(uT*(5.+9.*seed)+seed*90.));vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=min(14.,uH*(.012+.014*seed)/-m.z);gl_Position=projectionMatrix*m;}`,fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.46,.12)*smoothstep(.5,0.,d)*1.8,vA);}`}));pts.frustumCulled=false;g.add(pts);
  let t=0;return{g,update(dt,h){t+=dt;pu.uT.value=t;pu.uH.value=h;for(const l of lamps){const f=l.fire?.8+.14*Math.sin(t*11+l.z)+.1*Math.sin(t*23.7+l.z*3):.9+.06*Math.sin(t*3.1+l.z);l.q.scale.setScalar(l.k*f);l.q.material.opacity=.42*f;l.p.scale.set(l.k*1.9*f,1,l.k*1.2*f);l.p.material.opacity=.34*f}}}}

// ---------- 연습용 풍경: 노을 진 마을이 빙 둘러선다 ----------
export function makePano(){
  const t=new THREE.TextureLoader().load('art/village.webp');t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;
  // 풍경 한 바퀴 224도, 위아래 82.7도. 앞쪽(0)이 마을 한가운데, 담장 밑이 눈높이에서 3도 아래
  const m=new THREE.Mesh(new THREE.SphereGeometry(120,40,24),new THREE.ShaderMaterial({uniforms:{map:{value:t},uN:{value:0}},side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D map;uniform float uN;varying vec3 vP;void main(){vec3 d=normalize(vP);float az=degrees(atan(d.x,-d.z))*(1.+uN*.7),el=degrees(asin(d.y))*(1.+uN*.55)-uN*1.,v=.497+(el+3.)/82.7,u=.277+az/224.;vec3 c=texture2D(map,vec2(u,clamp(v,.004,.996))).rgb;vec3 sky=mix(vec3(.20,.14,.20),vec3(.42,.36,.50),uN),gr=mix(vec3(.10,.058,.038),vec3(.22,.15,.12),uN);c=mix(c,sky,smoothstep(.86,1.02,v));c=mix(c,gr,1.-smoothstep(-.02,.14,v));if(uN>0.){float l=dot(c,vec3(.3,.59,.11)),w=smoothstep(.12,.5,c.r-c.b)*smoothstep(.55,.9,c.r)*(1.-smoothstep(.5,.56,v));vec3 n=mix(vec3(l),c,.38)*vec3(.36,.47,.78)*(.75+.9*l);c=mix(n,c*1.05,w);}gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}));m.renderOrder=-10;m.frustumCulled=false;return m}

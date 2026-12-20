// 적막기의 무대: 손에 든 무기, 타격 효과, 둘레에 세우는 깃발과 울타리, 카메라 없이 할 때의 풍경
import * as THREE from 'three';
import {HIGH} from './rampart.js';
import {art,blobMat,flatGeo} from './foes.js';
import {drawPano,PANO,GRASS,YARD,SKY} from './war-art.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const quad=new THREE.PlaneGeometry(1,1);

// ---------- 타격 효과 ----------
const FXV=`varying vec2 vC;void main(){vC=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FXF=`uniform sampler2D map;uniform vec2 uC;uniform float uO;uniform vec3 uT;varying vec2 vC;void main(){vec4 c=texture2D(map,(uC+clamp(vC,.01,.99))*vec2(.25,.5));if(c.a<.02)discard;gl_FragColor=vec4(c.rgb*uT,c.a*min(1.,uO));
#include <colorspace_fragment>
}`;
export function makeFx(scene){
  const pool=[],live=[];
  const get=()=>pool.pop()||(()=>{const m=new THREE.Mesh(quad,new THREE.ShaderMaterial({uniforms:{map:{value:null},uC:{value:new THREE.Vector2()},uO:{value:1},uT:{value:new THREE.Color()}},vertexShader:FXV,fragmentShader:FXF,transparent:true,depthWrite:false,depthTest:false}));m.renderOrder=20;return m})();
  // p: 자리, c: 칸, size: 크기(m), life: 길이(초), grow: 커지는 배수, o: 밝기, v: 움직임, roll: 기울기
  return{add(p,c,size,life,{grow=1.4,o=1,tint='#ffffff',v=null,roll=Math.random()*6.28,delay=0}={}){if(!art('fx')||live.length>46)return;const m=get(),u=m.material.uniforms;u.map.value=art('fx');u.uC.value.set(c%4,c<4?1:0);u.uT.value.set(tint);m.position.copy(p);m.visible=false;scene.add(m);live.push({m,size,life,grow,o,v,roll,t:-delay})},
    update(dt,quat){for(let i=live.length;i--;){const f=live[i],k=(f.t+=dt)/f.life;if(k>=1){scene.remove(f.m);pool.push(f.m);live.splice(i,1);continue}if(k<0)continue;f.m.visible=true;if(f.v)f.m.position.addScaledVector(f.v,dt);f.m.quaternion.copy(quat).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),f.roll));f.m.scale.setScalar(f.size*(1+(f.grow-1)*(1-(1-k)**2)));f.m.material.uniforms.uO.value=f.o*(1-k)**1.4}},
    clear(){for(const f of live){scene.remove(f.m);pool.push(f.m)}live.length=0}}}

// ---------- 손에 든 무기: 화면 오른쪽 아래에 맞춰 붙인다 ----------
export function makeHand(){
  const g=new THREE.Group(),mk=c=>{const a=quad.clone(),u=a.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,(u.getX(i)+c)/2);const m=new THREE.Mesh(a,new THREE.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false}));m.renderOrder=40;g.add(m);return m},A=mk(0),B=mk(1);
  const D=.5,tip=V();let flash=0,lagX=0,lagY=0,w=.3,h=.4,bx=0,by=0,arm=-1,swap=0;
  return{g,tip,shot(t){flash=t},
    layout(hw,hh){w=Math.min(1.36*hw,1.12*hh)*D;h=w*4/3;bx=hw*D-w*.5-(hw>hh?.07:-w*.1);by=-hh*D+h*.5-h*.06},
    // want: 든 무기, re: 다시 채우는 정도(0~1), empty: 손이 비었음
    update(dt,{want,kick,re,empty,dx,dy,time}){if(want!==arm&&art('arm'+want)){arm=want;swap=1;flash=0;A.material.map=B.material.map=art('arm'+want);A.material.needsUpdate=B.material.needsUpdate=true}g.visible=!!A.material.map;
      flash-=dt;swap=Math.max(0,swap-dt*5);A.visible=flash<=0&&!empty;B.visible=!A.visible;const k=1-Math.exp(-dt*9);lagX+=(Math.max(-.05,Math.min(.05,dx*.5))-lagX)*k;lagY+=(Math.max(-.04,Math.min(.04,dy*.5))-lagY)*k;
      const down=Math.max(swap,re>0?Math.sin(Math.min(1,re)*Math.PI)**.7:0);
      g.position.set(bx+lagX-kick*.02+Math.sin(time*1.3)*.0016,by+lagY+kick*.02-down*h*.5+Math.sin(time*2.1)*.0018,-D);g.rotation.z=kick*.07-down*.16+lagX*.6;const s=1+kick*.04;A.scale.set(w*s,h*s,1);B.scale.copy(A.scale);
      tip.set(bx-w*.02,by+h*.17,-D)}}}

// ---------- 둘레 ----------
// 그림 칸, 각도, 거리, 높이(m), 그림 속 위아래, 빛 자리(칸 비율)
const PROPS=[[0,-.62,7.6,2.5],[0,.98,7.8,2.5],[7,-.25,6.6,1.25],[7,.4,6.8,1.25],[7,-1.35,6.4,1.25],[7,1.42,6.6,1.25],[2,-1.02,7.4,1.6],[2,.66,8.4,1.6],[3,.16,9,2.7],[3,-1.55,8,2.7],[3,1.2,8.6,2.7],[1,-.44,8.2,1.15],[1,.82,8.3,1.15],[1,-1.18,8.3,1.15],[1,1.6,7.6,1.15],[5,-.82,7,.9],[5,1.1,6.8,.8],[5,.02,8.6,.7],[6,-1.48,7,1.1],[6,.56,7.6,1.1],[4,-.14,6.2,.6],[4,.28,6.4,.7],[4,-.72,6.1,.65],[4,.86,6.2,.6],[4,-1.12,6.3,.7],[4,1.3,6.2,.65]];
// 성벽 맵: 성문 기둥 위 화톳불, 바깥 담의 깃발과 등, 들판의 바위와 풀. 여섯째 값은 바닥에서 높이
const PROPS2=[[7,-.322,7.6,1.05,2.5],[7,.322,7.6,1.05,2.5],[3,-.74,7.25,2.3,1.3],[3,.74,7.25,2.3,1.3],[0,-1.1,7.1,2,1.3],[0,1.1,7.1,2,1.3],[6,-.62,6.5,1],[6,.66,6.4,1.1],[7,-.95,6,1.1],[7,.95,6,1.1],[5,-.5,12.5,1],[5,.62,14,1.3],[5,-.95,16,1.4],[5,.2,18.5,.9],[1,.42,16,1.2],[1,-.28,17.5,1.2],[1,.9,12,1.2],[1,-.8,11.5,1.2],[4,-.36,11,.7],[4,.3,12,.7],[4,.75,10.5,.7],[4,-.7,14,.8],[4,.05,15.5,.7],[3,-.55,19,2.8],[3,.5,20,2.8],[7,-.16,20.5,1.5],[7,.8,19,1.5]].map(p=>[...p.slice(0,4),(p[4]||0)-HIGH]);
export function makeStage(M=0){
  const g=new THREE.Group(),geos={};const mat=new THREE.MeshBasicMaterial({map:art('props'),transparent:true,alphaTest:.06,depthWrite:false});
  const geo=c=>geos[c]??=(()=>{const q=quad.clone(),u=q.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(u.getX(i)*.985+.0075+c%4)/4,(u.getY(i)*.985+.0075+(c<4?1:0))/2);return q})();
  (M?PROPS2:PROPS).forEach(([c,a,r,h,y=0],i)=>{const s=h/488,o=new THREE.Group(),m=new THREE.Mesh(geo(c),mat),b=new THREE.Mesh(flatGeo,blobMat);m.scale.set(384*s,512*s,1);m.position.y=244*s;b.scale.set(h*(c===1||c===5||c===6?1.5:.7),1,h*.4);b.position.y=.006;b.renderOrder=-4;o.add(m,b);o.position.set(Math.sin(a)*r,y,-Math.cos(a)*r);o.rotation.y=-a;g.add(o)});
  return{g,update(){}}}

// ---------- 카메라 없이 할 때의 풍경: 성안 마당과 성벽 밖 바다 ----------
export function makePano(){
  const maps=[],get=n=>maps[n]??=(()=>{const t=new THREE.CanvasTexture(drawPano(n));t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t})();
  const u={map:{value:get(0)},uS:{value:new THREE.Color(SKY)},uG:{value:new THREE.Color(YARD)}};
  const m=new THREE.Mesh(new THREE.SphereGeometry(120,40,24),new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D map;uniform vec3 uS,uG;varying vec3 vP;void main(){vec3 d=normalize(vP);float v=(degrees(asin(d.y))-(${PANO[0].toFixed(1)}))/${(PANO[1]-PANO[0]).toFixed(1)};vec3 c=texture2D(map,vec2(.5+atan(d.x,-d.z)/6.2831853,clamp(v,.003,.997))).rgb;c=mix(c,uS,smoothstep(.94,1.,v));c=mix(c,uG,1.-smoothstep(0.,.05,v));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}));m.renderOrder=-10;m.frustumCulled=false;m.set=n=>{u.map.value=get(n);u.uG.value.set(n?GRASS:YARD)};return m}

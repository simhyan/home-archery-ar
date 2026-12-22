// 상품 모양. 재질이 같은 조각은 하나로 합쳐 폰에서도 가볍게 그린다.
// 치수는 머리 반지름이 1쯤인 단위로 적고, 끝에서 rules.js의 높이(m)에 맞춘다.
import * as THREE from 'three';
import {PRIZES} from './rules.js';
import {HK} from './hd.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), Z=V(0,0,1);

// 털 결. 화면이 촘촘한 기기에서는 네 배 크기로 그려 가까이서도 올이 보인다
const fuzz=(()=>{const N=HK>1?1024:512,q=N/256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,N,N);g.lineCap='round';
  for(let i=0;i<5200*q*q;i++){const x=Math.random()*N,y=Math.random()*N,a=Math.random()*6.3,v=Math.random()<.5?40:225,l=3+Math.random()*4;g.lineWidth=.9+Math.random()*.8;g.strokeStyle=`rgba(${v},${v},${v},.4)`;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5*q/2,3*q/2);t.anisotropy=16;return t})();
const MATS={
  plush:new THREE.MeshPhysicalMaterial({vertexColors:true,color:new THREE.Color().setScalar(1.12),roughness:1,sheen:.45,sheenRoughness:.45,sheenColor:new THREE.Color('#fff0e6'),bumpMap:fuzz,bumpScale:.7}),
  gloss:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.32,clearcoat:.8,clearcoatRoughness:.15}),
  glow:new THREE.MeshBasicMaterial({vertexColors:true})};
// 둘레 빛(반사). 유광 조각에 비치고 털에는 은은하게 감돈다
export function setEnv(t){MATS.plush.envMap=MATS.gloss.envMap=t;MATS.plush.envMapIntensity=.45;MATS.gloss.envMapIntensity=1;MATS.plush.needsUpdate=MATS.gloss.needsUpdate=true}
export const getEnv=()=>MATS.gloss.envMap;

// 밑그림 도형
const big=new THREE.SphereGeometry(1,44,30), small=new THREE.SphereGeometry(1,18,12), mid=new THREE.SphereGeometry(1,26,18);
const bend=(g,f)=>{const o=g.clone(),p=o.attributes.position,v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v);p.setXYZ(i,v.x,v.y,v.z)}o.computeVertexNormals();return o};
const pear=bend(big,v=>{const k=1-.24*v.y;v.x*=k;v.z*=k});
const lobe=bend(new THREE.SphereGeometry(1,20,16),v=>{const t=(v.x+1)/2,k=.3+.85*Math.sin(Math.min(1,t*1.15)*Math.PI/2);v.y*=k;v.z*=.5+.5*t;v.x=v.x*.5+.5});
const earTip=bend(new THREE.SphereGeometry(1,24,18),v=>{const t=(v.y+1)/2;v.x*=1.25-t*.95;v.z*=1.2-t*.6});
const boxy=q=>{const s=x=>Math.sign(x)*Math.abs(x)**q,g=big.clone(),p=g.attributes.position,n=g.attributes.normal,v=V();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const r=Math.hypot(v.x,v.z)||1e-6,m=s(r),x=m*s(v.x/r),y=s(v.y),z=m*s(v.z/r);p.setXYZ(i,x,y,z);const e=2/q-1,N=V(Math.sign(x)*Math.abs(x)**e,Math.sign(y)*Math.abs(y)**e,Math.sign(z)*Math.abs(z)**e).normalize();n.setXYZ(i,N.x,N.y,N.z)}return g};
const box3=boxy(.3), box2=boxy(.16);
const heart=(()=>{const s=new THREE.Shape();s.moveTo(0,-.9);s.bezierCurveTo(-.5,-.45,-1.05,-.05,-1.05,.42);s.bezierCurveTo(-1.05,1.05,-.25,1.1,0,.5);s.bezierCurveTo(.25,1.1,1.05,1.05,1.05,.42);s.bezierCurveTo(1.05,-.05,.5,-.45,0,-.9);
  return new THREE.ExtrudeGeometry(s,{depth:.2,bevelThickness:.3,bevelSize:.22,bevelSegments:6,curveSegments:14}).translate(0,0,-.1)})();

export const SHAPES={big,mid,small,pear,box2,box3,earTip,heart};
export function kit(B=big){
  const out={};for(const k in MATS)out[k]={p:[],n:[],u:[],c:[],i:[]};
  const M=new THREE.Matrix4(),Nm=new THREE.Matrix3(),v=V();
  const raw=(g,c,k,m)=>{const o=out[k],base=o.p.length/3,a=g.attributes,col=new THREE.Color(c);Nm.getNormalMatrix(m);
    for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(m);o.p.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(Nm).normalize();o.n.push(v.x,v.y,v.z);o.u.push(a.uv?a.uv.getX(i):0,a.uv?a.uv.getY(i):0);o.c.push(col.r,col.g,col.b)}
    if(g.index)for(const i of g.index.array)o.i.push(base+i);else for(let i=0;i<a.position.count;i++)o.i.push(base+i)};
  const E=new THREE.Euler();
  const K={
    put:(g,c,p,s,r=[0,0,0],k='plush')=>raw(g,c,k,M.compose(V(...p),new THREE.Quaternion().setFromEuler(E.set(...r)),Array.isArray(s)?V(...s):V(s,s,s))),
    ball:(c,p,s,r,k)=>K.put((Array.isArray(s)?Math.max(...s):s)>.3?B:small,c,p,s,r,k),
    two:f=>{f(1);f(-1)},
    // 머리 h=[x,y,z, 가로, 세로, 깊이] 겉면 위의 한 점. cyl이면 원기둥
    at:(h,x,y,lift=0)=>{const a=h[3],b=h[4],d=h[5],q=Math.sqrt(Math.max(.02,1-(x/a)**2-(h.cyl?0:(y/b)**2))),n=V(x/a/a,h.cyl?0:y/b/b,q/d).normalize();return{p:V(h[0]+x,h[1]+y,h[2]+d*q).addScaledVector(n,lift),q:new THREE.Quaternion().setFromUnitVectors(Z,n)}},
    // 겉면에 붙이기: o는 그 자리에서의 작은 이동
    stick:(h,x,y,g,c,s,k='plush',o=[0,0,0],rz=0)=>{const a=K.at(h,x,y),q=a.q;raw(g,c,k,M.compose(V(...o).applyQuaternion(q).add(a.p),q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Z,rz)),V(...s)))},
    line:(h,pts,r,c,k='gloss')=>K.tube(pts.map(([x,y])=>K.at(h,x,y,r*.3).p),r,c,k),
    tube:(pts,r,c,k='plush')=>{raw(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,r,8),c,k,M.identity());for(const e of[pts[0],pts.at(-1)])K.put(small,c,[e.x,e.y,e.z],r,[0,0,0],k)},
    eyes:(h,dx,y,r,iris,lash)=>K.two(s=>{const x=dx*s,e=(c,a,b,d,o,k='gloss')=>K.stick(h,x,y,r>.12&&B===big?big:small,c,[a*r,b*r,d*r],k,o.map(q=>q*r));
      e('#24171a',1,1.14,.36,[0,0,0]);e(iris,.74,.7,.28,[0,-.26,.12]);e('#1a0f12',.42,.5,.22,[0,-.05,.22]);
      e('#ffffff',.31,.35,.12,[-.32,.42,.3],'glow');e('#ffffff',.15,.16,.08,[.34,-.42,.31],'glow');
      if(lash)for(const i of[0,1,2]){const a=.35+i*.38;K.line(h,[[x+s*Math.cos(a)*r*.92,y+Math.sin(a)*r*1.05],[x+s*Math.cos(a)*r*1.2,y+Math.sin(a)*r*1.42],[x+s*Math.cos(a-.12)*r*1.45,y+Math.sin(a+.1)*r*1.68]],r*.07,'#24171a')}}),
    blush:(h,dx,y,r,c='#f7a3ae')=>K.two(s=>K.stick(h,dx*s,y,small,c,[r*1.25,r*.8,r*.12],'glow')),
    // ω 모양 입
    mouth:(h,y,r,c='#5a2c2c')=>K.two(s=>K.line(h,[[0,y],[s*r*.18,y-r*.62],[s*r*.62,y-r*.78],[s*r*1.05,y-r*.42]],r*.11,c)),
    bow:(c,p,s,r=[0,0,0],k='gloss',tails=true)=>{const b=new THREE.Matrix4().compose(V(...p),new THREE.Quaternion().setFromEuler(E.set(...r)),V(s,s,s)),sub=(g,c,q,z,t)=>raw(g,c,k,new THREE.Matrix4().compose(V(...q),new THREE.Quaternion().setFromEuler(E.set(...t)),V(...z)).premultiply(b)),dark='#'+new THREE.Color(c).multiplyScalar(.72).getHexString();
      for(const i of[0,1]){sub(lobe,c,[0,0,0],[1.05,.58,.3],[0,i*Math.PI,.16]);sub(lobe,dark,[i?-.3:.3,i?.05:.05,.1],[.5,.2,.22],[0,i*Math.PI,.16]);if(tails)sub(lobe,c,[0,-.05,-.04],[1.05,.3,.12],[0,0,i?-2.2:-.95])}
      sub(big,c,[0,0,.12],[.23,.26,.24],[0,0,0])},
    flower:(p,s,c,r=[0,0,0])=>{const q=new THREE.Quaternion().setFromEuler(E.set(...r));for(let i=0;i<5;i++){const a=i*1.2566,o=V(Math.sin(a)*s*.62,Math.cos(a)*s*.62,0).applyQuaternion(q);raw(small,c,'plush',new THREE.Matrix4().compose(V(...p).add(o),q,V(s*.46,s*.46,s*.2)))}const o=V(0,0,s*.12).applyQuaternion(q);raw(small,'#ffcf3f','plush',new THREE.Matrix4().compose(V(...p).add(o),q,V(s*.34,s*.34,s*.24)))},
    // 크기를 f배로 줄여 그릴 수 있는 모양으로 만든다. a는 바닥 높이
    bake:(f,a=0)=>{const list=[];
      for(const k in out){const o=out[k];if(!o.i.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p.map((x,i)=>(i%3===1?x-a:x)*f),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));g.setIndex(o.i);list.push([g,MATS[k]])}return list},
    done:height=>{let a=1e9,b=-1e9,w=0;for(const k in out)for(let i=0;i<out[k].p.length;i+=3){a=Math.min(a,out[k].p[i+1]);b=Math.max(b,out[k].p[i+1]);w=Math.max(w,Math.abs(out[k].p[i]))}const f=height/(b-a),list=K.bake(f,a);list.width=w*f*2;return list}};
  return K}

const MAKE=[
  // 딸기맛 음료수
  K=>{const h=[0,1.5,0,1,1.5,1];h.cyl=true;const can=new THREE.LatheGeometry([[0,0],[.74,0],[.84,.06],[1,.3],[1,2.72],[.86,2.96],[.84,3.05],[.8,3.05],[.78,2.98],[0,2.98]].map(p=>new THREE.Vector2(...p)),40);
    K.put(can,'#ff7f9c',[0,0,0],1,[0,0,0],'gloss');for(const y of[.34,2.66])K.put(new THREE.CylinderGeometry(1.012,1.012,.12,40),'#fff3ea',[0,y,0],1,[0,0,0],'gloss');
    K.ball('#d7dde2',[0,3.02,0],[.78,.03,.78],undefined,'gloss');K.put(new THREE.TorusGeometry(.17,.05,8,20),'#eef2f4',[0,3.09,.24],1,[Math.PI/2,0,0],'gloss');
    K.tube([V(.3,2.9,-.2),V(.42,3.6,-.22),V(.5,3.95,-.2),V(.85,4.1,-.12)],.085,'#fff3ea','gloss');
    K.eyes(h,.42,.12,.2,'#b8465f');K.blush(h,.66,-.22,.15,'#f2607f');K.mouth(h,-.1,.22);
    K.two(s=>K.stick(h,s*.5,.78,small,'#ffd9e0',[.1,.1,.03],'gloss'));K.stick(h,0,.86,heart,'#fff3ea',[.17,.17,.06],'gloss')},
  // 리본 선물 상자
  K=>{K.put(box2,'#8fd6cf',[0,.95,0],[1.12,.95,1.12],undefined,'gloss');K.put(box2,'#a9e5dd',[0,1.82,0],[1.24,.24,1.24],undefined,'gloss');
    for(const r of[0,Math.PI/2]){K.put(box2,'#ff7f9c',[0,.95,0],[.2,.965,1.145],[0,r,0],'gloss');K.put(box2,'#ff7f9c',[0,1.82,0],[.21,.26,1.265],[0,r,0],'gloss')}
    for(const[x,y]of[[-.75,.5],[-.45,1.15],[-.85,1.35],[.5,.4],[.82,.9],[.5,1.3]])K.ball('#ffffff',[x,y,1.1],[.085,.085,.05],undefined,'gloss');
    K.bow('#ff7f9c',[0,2.3,.1],1.05,[-.2,0,0]);K.put(heart,'#ffd45c',[.62,1.72,1.3],[.2,.2,.14],[0,0,-.15],'gloss')},
  // 아기 오리
  K=>{const y='#ffd65a',h=[0,2.35,.05,1.02,.94,.95];K.put(pear,y,[0,.88,0],[.92,.82,.92]);K.ball('#ffeaa0',[0,.82,.36],[.62,.6,.6]);K.ball(y,h.slice(0,3),h.slice(3));
    K.two(s=>{K.ball('#ffc93a',[s*.95,1,.05],[.2,.52,.42],[0,0,s*.5]);K.ball('#ff9a3d',[s*.4,.1,.75],[.32,.12,.42],[0,s*.2,0])});
    K.ball('#ff9a3d',[0,2.16,1.03],[.34,.1,.28],[-.1,0,0],'gloss');K.ball('#f5822a',[0,2.07,.98],[.26,.08,.2],[.15,0,0],'gloss');
    K.eyes(h,.46,.02,.25,'#8a5526');K.blush(h,.7,-.3,.17,'#f9a26a');
    K.tube([V(0,3.2,0),V(.02,3.5,.02),V(.16,3.66,.04)],.07,y);K.tube([V(-.08,3.2,0),V(-.14,3.42,.02),V(-.28,3.48,.04)],.06,y);
    K.ball('#5bb8e8',[0,1.55,.05],[.74,.17,.72]);K.bow('#5bb8e8',[0,1.42,.83],.5,[-.12,0,0])},
  // 로봇
  K=>{const c='#9edfd2',d='#6fc3b6',h=[0,2.75,0,1.2,.95,.9];K.put(box3,c,[0,2.75,0],[1.2,.92,.88],undefined,'gloss');K.put(box3,'#22303c',[0,2.72,.42],[.98,.68,.5],undefined,'gloss');
    K.put(box3,c,[0,1.05,0],[.82,.75,.66],undefined,'gloss');K.ball(d,[0,1.82,0],[.4,.16,.4],undefined,'gloss');K.put(heart,'#ff7f9c',[0,1.1,.68],[.3,.3,.18],undefined,'gloss');
    K.two(s=>{K.put(new THREE.CapsuleGeometry(.2,.5,8,18),d,[s*1.02,1.1,.1],1,[-.25,0,s*.32],'gloss');K.ball('#fff3ea',[s*1.14,.66,.24],.26,undefined,'gloss');K.put(box3,d,[s*.42,.2,.12],[.34,.24,.46],undefined,'gloss');K.put(new THREE.CylinderGeometry(.32,.32,.22,28),'#ffd45c',[s*1.22,2.75,0],1,[0,0,Math.PI/2],'gloss');
      K.ball('#7ff3ff',[s*.4,2.82,.92],[.17,.23,.03],undefined,'glow');K.ball('#ffffff',[s*.4-.06,2.92,.945],[.06,.07,.02],undefined,'glow');K.ball('#ff8fa8',[s*.66,2.5,.9],[.12,.07,.03],undefined,'glow')});
    K.tube([V(-.16,2.56,.93),V(0,2.48,.94),V(.16,2.56,.93)],.032,'#7ff3ff','glow');K.tube([V(0,3.6,0),V(0,3.95,0)],.05,'#fff3ea','gloss');K.put(heart,'#ff7f9c',[0,4.12,0],[.22,.22,.22],undefined,'gloss')},
  // 토끼
  K=>{const w='#fbeeee',p='#ffb3c4',h=[0,2.5,.05,1.04,.92,.94];K.put(pear,w,[0,1,0],[.62,.8,.58]);K.ball(w,h.slice(0,3),h.slice(3));
    const ear=(x,y,r,f)=>{K.ball(w,[x,y,0],[.27,.82,.17],[0,0,r]);K.ball(p,[x-Math.sin(r)*-.02,y-.02,.11],[.15,.62,.1],[0,0,r])};ear(-.42,3.95,.14);ear(.46,3.93,-.24);
    // 주름 치마
    const sk=new THREE.LatheGeometry([[.44,1.5],[.56,1.42],[.74,1.05],[1,.5],[1.01,.45],[.96,.46],[.6,.95]].map(q=>new THREE.Vector2(...q)),72);K.put(bend(sk,v=>{const a=Math.atan2(v.z,v.x),t=Math.max(0,1.35-v.y),k=1+.085*t*Math.cos(a*12);v.x*=k;v.z*=k}),'#ff9ab2',[0,0,0],1);
    for(let i=0;i<24;i++){const a=i*Math.PI/12;K.ball('#fff6f2',[Math.cos(a)*1.02,.47,Math.sin(a)*1.02],[.14,.09,.1],[0,-a,0])}
    K.two(s=>{K.ball(w,[s*.7,1.22,.28],[.2,.42,.2],[-.5,0,s*.75]);K.ball(w,[s*.36,.16,.42],[.28,.2,.42]);K.ball(p,[s*.36,.18,.81],[.13,.1,.05])});
    K.ball('#fff6f2',[0,1.55,.1],[.56,.13,.54]);K.bow('#ff6f91',[0,1.48,.62],.42,[-.15,0,0]);
    K.eyes(h,.44,-.1,.27,'#d4567f',true);K.blush(h,.7,-.42,.17);K.stick(h,0,-.32,small,'#ff7f9c',[.09,.065,.06],'gloss');K.mouth(h,-.37,.2);
    K.flower([.62,3.22,.42],.36,'#ffffff',[-.35,.35,0]);K.flower([.28,3.36,.42],.24,'#ffd0dc',[-.5,.1,0])},
  // 펭귄
  K=>{const n='#4c6fae',w='#f7f3ee',h=[0,2.3,0,1.1,.96,.98];K.put(pear,n,[0,1,0],[.92,.96,.84]);K.ball(n,h.slice(0,3),h.slice(3));K.ball(w,[0,.88,.26],[.74,.76,.68]);
    K.two(s=>K.ball(w,[s*.4,2.26,.16],[.53,.62,.87]));K.ball(w,[0,2.02,.2],[.78,.5,.8]);
    K.two(s=>{K.ball(n,[s*1.02,1.12,.1],[.16,.6,.34],[0,0,s*.55]);K.ball('#ffa640',[s*.42,.1,.62],[.34,.13,.46],[0,s*.22,0]);K.ball('#ff8fa8',[s*1.13,2.42,0],[.22,.38,.38]);K.ball('#ffc2cf',[s*1.22,2.42,0],[.2,.24,.24])});
    K.put(new THREE.TorusGeometry(1.13,.075,10,40,Math.PI),'#fff3ea',[0,2.34,0],1,undefined,'gloss');
    const e=[0,2.3,.11,1.1,.96,1];K.eyes(e,.42,-.04,.24,'#3f7fd0');K.blush([0,2.02,.2,.78,.5,.8],.5,-.06,.15);K.ball('#ffa640',[0,2.06,1.04],[.17,.1,.17],undefined,'gloss');
    K.put(new THREE.TorusGeometry(.68,.2,14,40),'#ff6f7d',[0,1.52,.04],1,[Math.PI/2,0,0]);K.ball('#ff6f7d',[.42,1.12,.82],[.2,.42,.1],[-.15,.3,.12]);K.ball('#fff3ea',[.45,.92,.87],[.19,.07,.1],[-.15,.3,.12]);K.ball('#fff3ea',[.43,1.14,.85],[.205,.06,.1],[-.15,.3,.12])},
  // 고양이
  K=>{const c='#ffd9ae',d='#f2a765',w='#fff6ec',h=[0,2.4,.05,1.14,.94,.96];K.put(pear,c,[0,.98,0],[.74,.9,.7]);K.ball(w,[0,.98,.26],[.48,.64,.52]);K.ball(c,h.slice(0,3),h.slice(3));K.ball(w,[0,2.08,.5],[.5,.36,.56]);
    K.two(s=>{K.put(earTip,c,[s*.68,3.2,0],[.36,.46,.22],[0,0,-s*.32]);K.put(earTip,'#ffa9b8',[s*.68,3.17,.13],[.22,.31,.14],[0,0,-s*.32]);K.ball(c,[s*.6,1.1,.42],[.2,.46,.2],[-.6,0,s*.3]);K.ball(w,[s*.5,.8,.7],[.2,.17,.2]);K.ball(w,[s*.42,.17,.56],[.28,.2,.42]);
      K.line(h,[[s*.72,-.26],[s*.94,-.2],[s*1.05,-.16]],.016,'#a8683c');K.line(h,[[s*.72,-.36],[s*.92,-.36],[s*1.02,-.36]],.016,'#a8683c');
      K.stick(h,s*.24,.66,small,d,[.07,.24,.04],'plush',[0,0,0],s*-.2);K.stick(h,s*.97,.12,small,d,[.16,.055,.05])});K.stick(h,0,.64,small,d,[.08,.3,.04]);
    K.tube([V(.4,.5,-.45),V(1,.55,-.5),V(1.28,1.05,-.4),V(1.12,1.6,-.3),V(1.3,1.95,-.25)],.17,c);K.ball(w,[1.3,1.96,-.25],.2);
    K.eyes(h,.5,-.06,.27,'#2fa67c');K.blush(h,.76,-.4,.15);K.stick(h,0,-.28,small,'#ff7f8f',[.1,.07,.07],'gloss',[0,0,.04]);
    const m=[0,2.08,.5,.5,.36,.56];K.mouth(m,.0,.2);
    K.put(new THREE.TorusGeometry(.56,.1,12,36),'#ef5a6f',[0,1.6,.06],1,[Math.PI/2,0,0],'gloss');K.ball('#ffc838',[0,1.46,.7],.18,undefined,'gloss');K.ball('#7a5310',[0,1.4,.86],[.045,.045,.03],undefined,'gloss')},
  // 왕곰
  K=>{const c='#c98f5c',l='#f3d9b4',h=[0,2.62,0,1.16,1,1];K.put(pear,c,[0,1.05,0],[.98,1.02,.9]);K.ball(l,[0,1,.32],[.66,.76,.64]);K.ball(c,h.slice(0,3),h.slice(3));
    const m=[0,2.32,.62,.5,.38,.5];K.ball(l,m.slice(0,3),m.slice(3));K.stick(m,0,.16,small,'#5a3424',[.17,.12,.1],'gloss');K.ball('#ffffff',[-.05,2.55,1.17],[.045,.028,.02],undefined,'glow');K.mouth(m,.02,.22);
    K.two(s=>{K.ball(c,[s*.88,3.36,-.02],[.39,.39,.24]);K.ball('#ffc3b8',[s*.88,3.35,.14],[.24,.24,.14]);
      K.ball(c,[s*.86,1.22,.5],[.28,.56,.28],[-.85,0,s*.12]);K.ball(c,[s*.66,.3,.82],[.4,.4,.5]);K.ball(l,[s*.66,.32,1.24],[.28,.28,.1]);K.ball('#ffa9a0',[s*.66,.26,1.32],[.13,.11,.05]);for(const i of[-1,0,1])K.ball('#ffa9a0',[s*.66+i*.13,.45-Math.abs(i)*.05,1.31],[.05,.05,.035])});
    K.put(heart,'#ff5c78',[0,1.06,1.06],[.46,.44,.5],[-.1,0,0]);
    K.eyes(h,.48,.06,.23,'#8a4f24');K.blush(h,.78,-.26,.18,'#ee9184');K.bow('#ff5c78',[0,1.78,.82],.66,[-.1,0,0])},
  // 강아지
  K=>{const c='#f6e0bd',d='#b4733c',w='#fffaf0',h=[0,2.4,.05,1.12,.95,.96];K.put(pear,c,[0,.98,0],[.78,.9,.72]);K.ball(w,[0,.95,.28],[.5,.62,.52]);K.ball(c,h.slice(0,3),h.slice(3));
    const m=[0,2.12,.56,.52,.38,.52];K.ball(w,m.slice(0,3),m.slice(3));K.stick(m,0,.17,small,'#3b2620',[.16,.11,.09],'gloss');K.ball('#ffffff',[-.05,2.36,1.1],[.04,.026,.02],undefined,'glow');K.mouth(m,.02,.2);K.ball('#ff8fa0',[0,1.86,.98],[.11,.15,.06],undefined,'gloss');
    K.two(s=>{K.ball(d,[s*1.06,2.42,.02],[.3,.74,.44],[0,0,s*.2]);K.ball(c,[s*.62,1.1,.44],[.2,.46,.2],[-.6,0,s*.3]);K.ball(w,[s*.52,.8,.72],[.2,.17,.2]);K.ball(w,[s*.44,.17,.56],[.29,.2,.43]);K.ball('#ffb3ba',[s*.44,.18,.96],[.13,.1,.05])});
    K.stick(h,-.47,-.02,small,d,[.36,.4,.035]);K.ball(d,[.2,1.2,-.55],[.34,.3,.2]);
    K.tube([V(0,.55,-.6),V(.12,1.1,-.9),V(0,1.55,-.82)],.13,d);
    K.eyes(h,.47,-.04,.25,'#6b4226');K.blush(h,.78,-.38,.15);
    K.put(new THREE.TorusGeometry(.58,.1,12,40),'#3f8fe0',[0,1.6,.06],1,[Math.PI/2,0,0],'gloss');K.put(new THREE.CylinderGeometry(.19,.19,.06,28),'#ffd45c',[0,1.42,.72],1,[Math.PI/2,0,0],'gloss');K.put(heart,'#ff7f9c',[0,1.42,.76],[.08,.08,.04],undefined,'gloss')},
  // 판다
  K=>{const w='#fbf8f2',b='#34303a',h=[0,2.55,.02,1.16,1,1];K.put(pear,w,[0,1.02,0],[.94,.98,.86]);K.ball(w,h.slice(0,3),h.slice(3));K.ball(b,[0,1.6,-.02],[.84,.3,.74]);
    K.two(s=>{K.ball(b,[s*.86,3.36,-.02],[.37,.37,.24]);K.stick(h,s*.47,.0,small,b,[.3,.37,.03],'plush',[0,0,0],s*.45);
      K.ball(b,[s*.9,1.22,.44],[.27,.56,.27],[-.8,0,s*.15]);K.ball(b,[s*.62,.3,.78],[.38,.38,.48]);K.ball('#ffb7c0',[s*.62,.3,1.24],[.15,.14,.05]);for(const i of[-1,0,1])K.ball('#ffb7c0',[s*.62+i*.13,.5-Math.abs(i)*.05,1.2],[.05,.05,.035])});
    const m=[0,2.26,.62,.44,.32,.46];K.ball(w,m.slice(0,3),m.slice(3));K.stick(m,0,.14,small,b,[.14,.1,.08],'gloss');K.ball('#ffffff',[-.04,2.46,1.1],[.036,.024,.02],undefined,'glow');K.mouth(m,.02,.18,'#34303a');
    K.eyes(h,.47,.0,.2,'#9a7650');K.blush(h,.82,-.36,.16);
    K.put(new THREE.CylinderGeometry(.085,.085,1.7,14),'#86cf6c',[.5,1.25,1.02],1,[0,0,.5],'gloss');for(const y of[-.4,.15,.6])K.put(new THREE.TorusGeometry(.09,.022,6,16),'#5aa84a',[.5-Math.sin(.5)*y,1.25+Math.cos(.5)*y,1.02],1,[Math.PI/2,.5,0],'gloss');
    K.put(lobe,'#5fb04f',[.1,2.0,1.04],[.6,.2,.06],[0,0,2.2],'gloss');K.put(lobe,'#74c25e',[.1,2.0,1.04],[.5,.18,.06],[0,0,1.2],'gloss')},
  // 여우
  K=>{const o='#f58a3c',w='#fff6ec',d='#4a2a20',h=[0,2.4,.05,1.14,.94,.96];K.put(pear,o,[0,.98,0],[.74,.9,.7]);K.ball(w,[0,.98,.26],[.48,.66,.52]);K.ball(o,h.slice(0,3),h.slice(3));
    K.two(s=>{K.ball(w,[s*.5,2.0,.3],[.52,.34,.66]);K.put(earTip,o,[s*.66,3.26,0],[.38,.6,.22],[0,0,-s*.28]);K.put(earTip,d,[s*.66,3.24,.12],[.2,.42,.13],[0,0,-s*.28]);
      K.ball(o,[s*.6,1.1,.42],[.2,.46,.2],[-.6,0,s*.3]);K.ball(d,[s*.5,.8,.7],[.2,.17,.2]);K.ball(d,[s*.42,.17,.56],[.28,.2,.42])});
    const m=[0,2.06,.56,.4,.3,.56];K.ball(w,m.slice(0,3),m.slice(3));K.stick(m,0,.15,small,'#2b1a18',[.12,.085,.08],'gloss');K.mouth(m,.02,.17);
    K.tube([V(.4,.5,-.5),V(1.05,.7,-.6),V(1.35,1.35,-.5),V(1.22,2.0,-.4)],.3,o);K.ball(w,[1.2,2.12,-.4],.34);
    K.eyes(h,.5,.02,.25,'#d08a22',true);K.blush(h,.8,-.3,.14);
    K.put(new THREE.TorusGeometry(.6,.17,14,40),'#2f9d6b',[0,1.6,.04],1,[Math.PI/2,0,0]);K.ball('#2f9d6b',[-.4,1.15,.8],[.19,.42,.1],[-.15,-.3,-.12]);for(const y of[.86,1.0])K.ball('#fff3ea',[-.43,y,.86],[.195,.045,.1],[-.15,-.3,-.12])},
];
const cache=[];
const parts=k=>{if(!cache[k]){const K=kit();MAKE[k](K);cache[k]=K.done(PRIZES[k].h)}return cache[k]};
export const widthOf=k=>parts(k).width;
export const makePrize=k=>{const g=new THREE.Group();for(const[a,m]of parts(k))g.add(new THREE.Mesh(a,m));return g};

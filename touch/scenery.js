// 양궁의 활터와 인형쏘기의 야시장. 먼 풍경은 사진 같은 그림 한 장을 눈높이에 맞춰 펴고, 가까운 것은 3D로 세운다
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), EYE=1.5;
const load=(f,wrap)=>{const t=new THREE.TextureLoader().load(f);t.colorSpace=THREE.SRGBColorSpace;if(wrap)t.wrapS=t.wrapT=wrap;t.anisotropy=8;return t};
const ADD={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
const glow=(()=>{let t;return()=>t??=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,255,255,.55)');r.addColorStop(.5,'rgba(255,255,255,.12)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})()})();
// 바닥에 지는 그림자
export const shadow=(w,h,o=.5)=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,4,32,32,32);r.addColorStop(0,`rgba(0,0,0,${o})`);r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));m.position.y=.004;m.renderOrder=-3;return m};

// 풍경 그림: 지평선이 그림 한가운데에 있다. W는 그림이 덮는 너비(눈에서 1m 앞에서 잰 값), 그 밖은 거울처럼 이어진다
function backdrop(file,W,hz,detail){const t=load(file,THREE.MirroredRepeatWrapping);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;const u={map:{value:t},turf:{value:detail?load(detail,THREE.RepeatWrapping):null},k:{value:V(W,W*756/1344,hz)},mul:{value:new THREE.Color('#fff')}};
  const m=new THREE.Mesh(new THREE.SphereGeometry(150,32,20),new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D map,turf;uniform vec3 k,mul;varying vec3 d;void main(){vec3 n=normalize(d);float z=max(-n.z,.12);vec2 q=n.xy/z;vec2 uv=vec2(.5+q.x/k.x,k.z+q.y/k.y);uv.y=clamp(uv.y,.004,.996);vec3 c=texture2D(map,uv).rgb;
      ${detail?`if(n.y<-.02){vec2 p=n.xz*${EYE.toFixed(2)}/-n.y;float r=length(p),a=texture2D(turf,p*.42).g,b=texture2D(turf,p*.11+.3).g;c*=mix(1.,clamp(a/.30,.45,1.7),.75*smoothstep(26.,3.,r))*mix(1.,clamp(b/.30,.6,1.5),.35*smoothstep(60.,8.,r));}`:''}
      gl_FragColor=vec4(c*mul,1.);
#include <colorspace_fragment>
}`}));m.position.y=EYE;m.renderOrder=-20;m.frustumCulled=false;return{m,u}}

// ---------- 활터 ----------
export function makeRange(){
  const g=new THREE.Group(),bg=backdrop('art/range.webp',2.5,.503,'art/track/turf.webp');g.add(bg.m);
  const line=new THREE.MeshBasicMaterial({color:'#f3efdc',transparent:true,opacity:.62,depthWrite:false}),strip=(w,l,x,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l).rotateX(-Math.PI/2),line);m.position.set(x,.006,z);m.renderOrder=-4;g.add(m);return m};
  strip(14,.07,0,-3);const far=strip(14,.06,0,-20),sides=[-1.5,1.5].map(x=>strip(.05,1,x,0));
  const sh=shadow(1.9,1.1,.55);g.add(sh);
  // 바람 깃발: 과녁 옆에서 바람이 부는 쪽으로 펄럭인다
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.012,.016,2.15,8).translate(0,1.075,0),new THREE.MeshStandardMaterial({color:'#e8e4d8',roughness:.5})),cloth=new THREE.Mesh(new THREE.PlaneGeometry(.62,.36,14,3).translate(.31,0,0),new THREE.MeshStandardMaterial({color:'#d8322a',roughness:.8,side:2})),flag=new THREE.Group();cloth.position.y=1.93;flag.add(pole,cloth);g.add(flag);const base=cloth.geometry.attributes.position.array.slice();let blow=.3;
  return{g,update(dt,t,wind=0,dist=20){const z=-dist;far.position.z=z;for(const s of sides){s.scale.z=dist-3;s.position.z=-3-(dist-3)/2}sh.position.z=z-.05;flag.position.set(1.15+dist*.012,0,z-.1);
    blow+=((wind||.35)-blow)*Math.min(1,dt*2);const a=cloth.geometry.attributes.position,p=Math.min(1,Math.abs(blow)/2.2),s=blow<0?-1:1;for(let i=0;i<a.count;i++){const x=base[i*3],y=base[i*3+1],k=x/.62;a.setXYZ(i,s*x*(.32+.68*p),y-(1-p)*k*k*.34+Math.sin(t*(5+4*p)-k*6)*.02*k,Math.sin(t*(6+5*p)-k*7+y*2)*.055*k)}a.needsUpdate=true}}}

// ---------- 야시장 ----------
export function makeFair(){
  const g=new THREE.Group(),bg=backdrop('art/fair.webp',2.05,.478);g.add(bg.m);const bulbs=[],wood=load('art/wood.webp',THREE.RepeatWrapping);
  const M=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.75,...o}),box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);stall.add(o);return o};
  // 노점: 뒤판, 아래 천, 앞 탁자. 자리는 선반(booth.js)과 같다
  const stall=new THREE.Group();stall.position.set(0,1.35,-7);g.add(stall);const dark=M('#6a3f22',{map:wood}),lit=M('#b5793f',{map:wood});
  box(2.05,1.95,.03,0,.24,-.02,dark);for(const x of[-1.04,1.04])box(.07,2.62,.07,x,-.03,.38,lit);
  const c=document.createElement('canvas');c.width=1024;c.height=256;{const q=c.getContext('2d');for(let i=0;i<14;i++){const x=i*1024/14,w=1024/14;q.fillStyle=i%2?'#f4ead6':'#b3231d';q.fillRect(x,0,w+1,256);const s=q.createLinearGradient(x,0,x+w,0);s.addColorStop(0,'#0005');s.addColorStop(.35,'#fff1');s.addColorStop(1,'#0006');q.fillStyle=s;q.fillRect(x,0,w+1,256)}const s=q.createLinearGradient(0,0,0,256);s.addColorStop(0,'#0000');s.addColorStop(1,'#000a');q.fillStyle=s;q.fillRect(0,0,1024,256)}
  const skirt=new THREE.CanvasTexture(c);skirt.colorSpace=THREE.SRGBColorSpace;const cl=new THREE.Mesh(new THREE.PlaneGeometry(2.14,.66),M('#fff',{map:skirt}));cl.position.set(0,-1.02,.42);stall.add(cl);
  box(2.24,.05,.5,0,-.68,.3,lit);
  // 알전구와 빛
  const bulbG=new THREE.SphereGeometry(.026,10,8),bulbM=new THREE.MeshBasicMaterial({color:'#fff2cc'});for(let i=0;i<9;i++){const x=-.96+i*.24,y=1.1-.03*Math.sin(i/8*Math.PI*4),b=new THREE.Mesh(bulbG,bulbM),s=new THREE.Sprite(new THREE.SpriteMaterial({map:glow(),color:'#ffb658',...ADD}));b.position.set(x,y,.47);s.position.set(x,y,.49);s.scale.setScalar(.34);stall.add(b,s);bulbs.push(s)}
  const wash=new THREE.Mesh(new THREE.PlaneGeometry(4.2,2.6),new THREE.MeshBasicMaterial({map:glow(),color:'#8a4a18',...ADD}));wash.position.set(0,.3,-.06);wash.renderOrder=-5;stall.add(wash);
  const pool=new THREE.Mesh(new THREE.PlaneGeometry(4.6,3.2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glow(),color:'#7a3f16',...ADD}));pool.position.set(0,-1.34,1.2);pool.renderOrder=-4;stall.add(pool);
  const sh=shadow(3,1.2,.7);sh.position.set(0,.005,-6.9);g.add(sh);
  return{g,update(dt,t){bulbs.forEach((b,i)=>b.material.opacity=.8+.14*Math.sin(t*2.3+i*1.9)+.06*Math.sin(t*13+i*5))}}}

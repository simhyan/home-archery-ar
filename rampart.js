// 수성전의 성벽 맵: 발밑의 성가퀴, 앞쪽 아래의 성문과 바깥 담, 성 밖 들판
import * as THREE from 'three';
export const HIGH=3.4, GATE_R=7.2;                  // 성벽 높이(m), 성문까지 거리(m)
const DOOR=[2,1.45], POST=2.4;                      // 문짝 너비와 높이, 기둥 자리

// 밝은 화강암 돌담 무늬
function stones(){const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),C=['#eef1f3','#e4e9ec','#dbe2e6','#f5f7f8'];g.fillStyle='#b4bfc7';g.fillRect(0,0,W,H);
  for(let r=0;r<5;r++){const h=H/5,y=r*h;let x=-(r%2)*70-Math.random()*40,first=x,n=r;while(x<first+W){let w=130+Math.random()*110;if(first+W-x-w<90)w=first+W-x;g.fillStyle=C[n++*7%4];for(const o of[0,W]){g.beginPath();g.roundRect(x+o+4,y+4,w-8,h-8,12);g.fill()}x+=w}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
// 성문에 생기는 금. 단계가 오를수록 많아진다
function cracks(){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);let step=-1;
  return{t,set(n){if(n===step)return;step=n;g.clearRect(0,0,512,256);let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
    for(let i=0;i<n*5;i++){let x=40+rnd()*430,y=30+rnd()*190,a=rnd()*6.28;g.beginPath();g.moveTo(x,y);for(let j=0;j<6;j++){a+=(rnd()-.5)*1.3;x+=Math.cos(a)*(12+rnd()*18);y+=Math.sin(a)*(10+rnd()*14);g.lineTo(x,y)}g.lineWidth=3+rnd()*4;g.strokeStyle='#3a2414';g.stroke();g.lineWidth=1.2;g.strokeStyle='#f0cf9a';g.translate(1.5,2);g.stroke();g.translate(-1.5,-2)}
    if(n>2)for(let i=0;i<4;i++){const x=70+rnd()*370,y=50+rnd()*150;g.beginPath();for(let j=0;j<9;j++){const a=j/9*6.28,r=12+rnd()*18;g.lineTo(x+Math.cos(a)*r*.5,y+Math.sin(a)*r*1.35)}g.closePath();g.fillStyle='#060403';g.fill();g.lineWidth=1.5;g.strokeStyle='#5a3a22';g.stroke()}
    t.needsUpdate=true}}}

export function makeRampart(){
  const g=new THREE.Group(),low=new THREE.Group(),map=stones();low.position.y=-HIGH;g.add(low);
  // 상자 여러 개를 한 덩어리로 묶는다. 면마다 밝기를 달리 칠해 빛을 흉내 낸다
  const tone=l=>l.map(c=>new THREE.Color(c)),ST=tone(['#d3dbe1','#d3dbe1','#ffffff','#a9b4bd','#eef2f5','#cfd8de']),WD=tone(['#8a5a34','#8a5a34','#c99562','#5a3a20','#b57f4c','#8a5a34']),IR=tone(['#39434e','#39434e','#5d6873','#222','#4d5966','#39434e']),GD=tone(['#c99a2e','#c99a2e','#ffe27a','#8a6512','#ffd65c','#a87812']);
  const heap=()=>{const P=[],U=[],C=[],I=[];return{add(m,cs){m.updateMatrix();const q=m.geometry.attributes,v=new THREE.Vector3(),n=P.length/3;for(let i=0;i<24;i++){v.fromBufferAttribute(q.position,i).applyMatrix4(m.matrix);P.push(v.x,v.y,v.z);U.push(q.uv.getX(i),q.uv.getY(i));const c=cs[i>>2];C.push(c.r,c.g,c.b)}for(const i of m.geometry.index.array)I.push(n+i);m.geometry.dispose()},
    mesh(map){const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(P,3));b.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));b.setAttribute('color',new THREE.Float32BufferAttribute(C,3));b.setIndex(I);return new THREE.Mesh(b,new THREE.MeshBasicMaterial({map,vertexColors:true}))}}};
  const near=heap(),base=heap();
  // 크기에 맞춰 무늬를 펴서 늘어나 보이지 않게 한다
  const box=(w,h,d,s=1.7)=>{const b=new THREE.BoxGeometry(w,h,d),u=b.attributes.uv,S=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]],o=Math.random();for(let i=0;i<24;i++){const[a,c]=S[i>>2];u.setXY(i,u.getX(i)*a/s/2+o,u.getY(i)*c/s+o)}return new THREE.Mesh(b)};
  const put=(m,a,r,y)=>{m.position.set(Math.sin(a)*r,y,-Math.cos(a)*r);m.rotation.y=-a;return m},rock=m=>near.add(m,ST),far=m=>base.add(m,ST);
  // 발밑의 성가퀴: 낮은 담 위에 네모난 이가 솟는다
  for(let i=-5;i<=5;i++){const a=i*.38;rock(put(box(.47,.6,.3,.75),a,1.16,.3))}
  for(const s of[-1,1])for(const a of[.62,1.3,1.95]){rock(put(box(.5,.26,.28,.75),s*a,1.16,.73));rock(put(box(.58,.06,.36,.75),s*a,1.16,.89))}
  // 성벽 바깥면: 담 너머로 내려다보면 보인다
  for(let i=-5;i<=5;i++)rock(put(box(.56,HIGH,.2,.9),i*.38,1.34,-HIGH/2));
  // 바깥 담과 성문 기둥
  for(const s of[-1,1]){const p=box(.75,2.35,.8);p.position.set(s*POST,1.17,-GATE_R);far(p);const q=box(.95,.16,1);q.position.set(s*POST,2.43,-GATE_R);far(q);
    for(let i=0;i<5;i++){const a=s*(.49+i*.215),w=1.62;far(put(box(w,1.3,.55),a,GATE_R,.65));far(put(box(w,.14,.75),a,GATE_R,1.36))}}
  // 문 앞뒤의 돌 문턱: 문 아래로 빈 땅이 비치지 않게 한다
  {const m=box(5.6,.1,3.4);m.position.set(0,.03,-GATE_R+1.2);far(m)}
  g.add(near.mesh(map));low.add(base.mesh(map));
  // 문짝: 널빤지와 쇠띠, 빗장
  const wc=document.createElement('canvas');wc.width=wc.height=64;{const c=wc.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,64,64);c.fillStyle='#e9dccb';for(const x of[9,30,47])c.fillRect(x,0,3,64)}const wood=new THREE.CanvasTexture(wc);wood.colorSpace=THREE.SRGBColorSpace;wood.wrapS=wood.wrapT=THREE.RepeatWrapping;
  const ck=cracks(),leaves=[];
  for(const s of[-1,1]){const o=new THREE.Group();o.position.set(0,0,-GATE_R);low.add(o);const w=DOOR[0],n=6,wd=heap(),ir=heap(),bit=(W,h,d,x,y,z,cs)=>{const m=box(W,h,d);m.position.set(s*x,y,z);ir.add(m,cs)};
    for(let i=0;i<n;i++){const h=DOOR[1],b=box(w/n-.012,h,.16,1.1);b.position.set(s*(i+.5)*w/n,h/2,0);wd.add(b,WD)}
    // 검은 쇠띠와 금빛 못, 윗변의 금테, 가운데 문고리
    for(const y of[.3,1.06]){bit(w-.02,.15,.2,w/2,y,0,IR);for(let i=0;i<n;i++)bit(.065,.065,.05,(i+.5)*w/n,y,.12,GD)}
    bit(w,.09,.24,w/2,DOOR[1]+.03,0,IR);bit(w,.035,.27,w/2,DOOR[1]+.09,0,GD);bit(.09,DOOR[1],.2,.05,DOOR[1]/2,0,IR);bit(.2,.2,.05,.3,.7,.1,IR);bit(.11,.11,.07,.3,.7,.12,GD);o.add(wd.mesh(wood),ir.mesh(null));
    const c=new THREE.Mesh(new THREE.PlaneGeometry(w,DOOR[1]),new THREE.MeshBasicMaterial({map:ck.t,transparent:true,depthWrite:false}));c.position.set(s*w/2,DOOR[1]/2,.115);c.renderOrder=-1;o.add(c);leaves.push({o,s})}
  // 성 밖 풀밭과 성문으로 이어지는 길
  const land=new THREE.Mesh(new THREE.RingGeometry(1.2,27,72,8,Math.PI/2-1.75,3.5).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){float r=length(p),a=abs(atan(p.x,-p.y)),w=1.9+max(0.,-p.y-7.)*.035+sin(p.y*.9)*.12,k=step(.5,fract(p.y*.16+sin(p.x*.5)*.12));vec3 c=mix(vec3(.397,.661,.144),vec3(.451,.708,.178),k);c=mix(c,vec3(.815,.716,.456),1.-smoothstep(w-.08,w+.08,abs(p.x+sin(p.y*.3)*.4)));gl_FragColor=vec4(c,(1.-smoothstep(19.,26.5,r))*(1.-smoothstep(1.35,1.74,a)));
#include <colorspace_fragment>
}`}));land.renderOrder=-6;low.add(land);
  let shake=0,fall=-1,life=1,t=0;
  return{g,reset(){fall=-1;shake=0;life=1;ck.set(0)},
    hit(n){shake=Math.min(1.4,shake+.5+n*.2)},
    set life(v){life=v;ck.set(v>.75?0:v>.5?1:v>.25?2:3)},
    open(){if(fall<0)fall=0},
    update(dt){t+=dt;shake*=Math.exp(-dt*6);if(fall>=0)fall=Math.min(1,fall+dt*1.5);for(const{o,s}of leaves){const j=Math.sin(t*55+s)*shake*.05;o.rotation.x=fall>=0?fall*fall*1.5:j+(life<.25?.1:0);o.rotation.y=fall>=0?s*fall*.18:(life<.5?s*.03:0);o.position.y=fall>=0?.04:0}}}}

// 인형 사격장: 선반, 상품, 코르크 총
import {hiCanvas} from './hd.js';
import * as THREE from 'three';
import {PRIZES,shelf} from './rules.js';
import {makePrize,setEnv,getEnv} from './dolls.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const mat=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
const ROW_Y=[-.62,-.04,.54], ITEM_Z=.15;
const tex=(c,rx=1,ry=1)=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=16;return t};
// 나뭇결
const woodTex=(()=>{const{c,g}=hiCanvas(512,128,2048);g.fillStyle='#b27a45';g.fillRect(0,0,512,128);
  for(let i=0;i<260;i++){const y=Math.random()*128,l=60+Math.random()*300,x=Math.random()*512-80,d=Math.random()<.5;g.strokeStyle=d?`rgba(70,38,14,${.05+Math.random()*.16})`:`rgba(255,214,150,${.04+Math.random()*.1})`;g.lineWidth=.5+Math.random()*1.6;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+l*.3,y+Math.random()*5-2.5,x+l*.7,y+Math.random()*5-2.5,x+l,y+Math.random()*3-1.5);g.stroke()}
  for(let i=0;i<3;i++){const x=Math.random()*512,y=20+Math.random()*88;for(let r=9;r>1;r-=2){g.strokeStyle='rgba(70,38,14,.22)';g.lineWidth=.8;g.beginPath();g.ellipse(x,y,r*2.2,r,0,0,6.3);g.stroke()}}return tex(c)})();
// 뒤에 드리운 주름 막
const drapeTex=(()=>{const{c,g}=hiCanvas(512,512,2048);const v=g.createLinearGradient(0,0,0,512);v.addColorStop(0,'#101c33');v.addColorStop(1,'#1d3257');g.fillStyle=v;g.fillRect(0,0,512,512);
  for(let i=0;i<16;i++){const x=i*32,f=g.createLinearGradient(x,0,x+32,0);f.addColorStop(0,'rgba(0,0,0,.34)');f.addColorStop(.45,'rgba(120,160,230,.16)');f.addColorStop(.6,'rgba(120,160,230,.1)');f.addColorStop(1,'rgba(0,0,0,.34)');g.fillStyle=f;g.fillRect(x,0,32,512)}
  for(let i=0;i<5000;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.035})`;g.fillRect(Math.random()*512,Math.random()*512,1,2)}return tex(c)})();
// 상품 밑에 깔리는 그림자
const blobMat=(()=>{const{c,g}=hiCanvas(128,128,256);const r=g.createRadialGradient(64,64,4,64,64,62);r.addColorStop(0,'rgba(20,10,4,.62)');r.addColorStop(.55,'rgba(20,10,4,.3)');r.addColorStop(1,'rgba(20,10,4,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false})})();
const blobGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
// 둘레 빛: 위는 밝은 하늘, 아래는 따뜻한 바닥, 옆에 큰 조명 두 개
export function lightDolls(renderer){try{const sc=new THREE.Scene(),{c,g}=hiCanvas(16,256,256),v=g.createLinearGradient(0,0,0,256);v.addColorStop(0,'#eaf2ff');v.addColorStop(.45,'#c9d3df');v.addColorStop(.55,'#8f7f6c');v.addColorStop(1,'#4a3a2c');g.fillStyle=v;g.fillRect(0,0,16,256);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;sc.add(new THREE.Mesh(new THREE.SphereGeometry(20,24,16),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide})));
  for(const[x,y,z,s,k]of[[-7,6,8,5,4],[8,4,6,3.4,3],[0,10,-2,6,1.6]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(s,s),new THREE.MeshBasicMaterial({color:new THREE.Color().setScalar(k),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);sc.add(m)}
  const p=new THREE.PMREMGenerator(renderer);setEnv(p.fromScene(sc,.03).texture);p.dispose()}catch(e){console.warn(e)}}

// 선반에 매다는 점수표
const tagMats={};
function tagMat(n){if(tagMats[n])return tagMats[n];const{c,g}=hiCanvas(256,160);
  g.beginPath();g.roundRect(8,8,240,144,40);g.fillStyle=n>=10?'#f2b93c':n>=5?'#a31d1d':'#15181c';g.fill();g.lineWidth=16;g.strokeStyle='#08090b';g.stroke();g.lineWidth=7;g.strokeStyle='#d9ab4c';g.stroke();
  g.fillStyle=n<10?'#fff3d9':'#17191c';g.font='900 100px "Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n+'점',128,88,216);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return tagMats[n]=new THREE.MeshBasicMaterial({map:t,transparent:true})}
const tagGeo=new THREE.PlaneGeometry(.232,.145);

export function makeBooth(onFall){
  const group=new THREE.Group(),wood=mat('#ffffff',{map:woodTex,roughness:.62}),edge=mat('#f7efe2',{roughness:.5});
  const back=new THREE.Mesh(new THREE.PlaneGeometry(1.96,1.95),mat('#ffffff',{map:drapeTex,roughness:.95}));back.position.set(0,.22,.004);group.add(back);
  ROW_Y.forEach(y=>{const b=new THREE.Mesh(new THREE.BoxGeometry(1.96,.035,.32),wood);b.position.set(0,y-.018,.16);const e=new THREE.Mesh(new THREE.BoxGeometry(1.96,.055,.012),edge);e.position.set(0,y-.02,.325);group.add(b,e)});
  const up=woodTex.clone();up.rotation=Math.PI/2;up.center.set(.5,.5);up.repeat.set(1,.35);up.needsUpdate=true;const post=mat('#ffffff',{map:up,roughness:.62});
  for(const k of[1,-1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.045,1.95,.32),post);p.position.set(k*.99,.22,.16);group.add(p)}
  // 빨강·하양 차양
  for(let i=0;i<10;i++){const m=mat(i%2?'#ffffff':'#e0322c'),x=-.93+i*.2067,a=new THREE.Mesh(new THREE.BoxGeometry(.2067,.015,.46),m);a.position.set(x,1.24,.22);a.rotation.x=.42;const f=new THREE.Mesh(new THREE.CircleGeometry(.1033,20,Math.PI,Math.PI),mat(i%2?'#ffffff':'#e0322c',{side:2}));f.position.set(x,1.147,.432);group.add(a,f)}
  let seed=null,list=[],items=[];
  const shift=(row,t)=>row===1?.09*Math.sin(t*.9):0;   // 가운데 줄만 좌우로 움직인다
  const at=(i,t)=>V(list[i].x+shift(list[i].row,t),ROW_Y[list[i].row],ITEM_Z);
  return{group,get list(){return list},
    top:i=>items[i]?.o.getWorldPosition(V()),
    sync(s,hp){if(s!==seed||items.some((it,i)=>hp[i]>it.hp)){items.forEach(it=>group.remove(it.o,it.tag,it.sh));seed=s;list=shelf(s);items=list.map((p,i)=>{const o=makePrize(p.k);const tag=new THREE.Mesh(tagGeo,tagMat(PRIZES[p.k].pts)),sh=new THREE.Mesh(blobGeo,blobMat);sh.scale.set(PRIZES[p.k].w*1.5,1,.3);sh.renderOrder=1;group.add(sh,o,tag);return{o,tag,sh,hp:hp[i]??1,fall:0,tilt:0,v:V(),spin:V()}});items.forEach(it=>{if(it.hp<=0)it.fall=9});return}
      items.forEach((it,i)=>{if(hp[i]<it.hp){it.hp=hp[i];it.tilt=.42;if(it.hp<=0&&!it.fall){it.fall=.001;it.v.set((Math.random()-.5)*.7,1.5,.9);it.spin.set(5,Math.random()*3,Math.random()*4-2);onFall(it.o,list[i].k)}}})},
    update(dt,t,k){if(!group.visible)return;items.forEach((it,i)=>{const o=it.o;it.tag.visible=it.sh.visible=!it.fall;if(it.fall){it.fall+=dt;o.visible=it.fall<1.3;if(it.fall>1.3)return;it.v.y-=5.5*dt;o.position.addScaledVector(it.v,dt);o.rotation.x+=it.spin.x*dt;o.rotation.y+=it.spin.y*dt;o.rotation.z+=it.spin.z*dt;return}
      it.tilt*=Math.exp(-3.2*dt);o.position.copy(at(i,t));it.sh.position.set(o.position.x,o.position.y+.002,ITEM_Z+.02);it.tag.position.set(o.position.x,o.position.y-.075,.336);it.tag.rotation.z=it.tilt*.5*Math.cos(it.tilt*38);o.rotation.set(-it.tilt*Math.cos(it.tilt*38),0,0)})},
    // 코르크가 상품에 닿았는지. 위쪽 1/3을 맞히면 힘이 두 배
    hit(a,b,t){if(!(a.z>=ITEM_Z&&b.z<ITEM_Z))return null;const q=a.clone().lerp(b,(a.z-ITEM_Z)/(a.z-b.z));let best=null,bd=9;
      items.forEach((it,i)=>{if(it.fall)return;const p=PRIZES[list[i].k],c=at(i,t),dx=Math.abs(q.x-c.x),y=(q.y-c.y)/p.h;if(dx<p.w/2&&y>0&&y<1&&dx<bd){bd=dx;best={b:i,f:y>.64?2:1}}});return best}}}

export function makeGun(){
  const gun=new THREE.Group(),wood=mat('#7a4a28'),iron=mat('#2c3338',{metalness:.5,roughness:.4});
  const cyl=(r,l,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,18).rotateX(Math.PI/2),m);o.position.set(x,y,z);gun.add(o);return o};
  cyl(.0125,.5,iron,0,0,-.5);cyl(.016,.06,iron,0,0,-.73);const stock=new THREE.Mesh(new THREE.BoxGeometry(.036,.05,.42),wood);stock.position.set(0,-.032,-.36);gun.add(stock);
  const grip=new THREE.Mesh(new THREE.BoxGeometry(.034,.08,.2),wood);grip.position.set(0,-.06,-.1);grip.rotation.x=-.28;gun.add(grip);const post=new THREE.Mesh(new THREE.BoxGeometry(.005,.018,.005),iron);post.position.set(0,.022,-.74);gun.add(post);
  const cork=cyl(.0105,.03,mat('#d8b078'),0,0,-.768);
  gun.scale.set(.62,.62,1);gun.position.set(.05,-.12,0);gun.rotation.set(.075,.055,0);
  return{gun,pose(kick,loaded){gun.position.z=kick*.07-.14;gun.rotation.x=.075+kick*.09;cork.visible=loaded}}}
const corkGeo=new THREE.CylinderGeometry(.014,.011,.032,14).rotateX(Math.PI/2),corkMat=mat('#d8b078');
export const makeCork=()=>{const g=new THREE.Group();g.add(new THREE.Mesh(corkGeo,corkMat));return g};

let cache=null;
export function prizePics(){if(cache)return cache;cache=[];try{
  const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}),sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(22,1,.1,10);r.setSize(384,384,false);const env=getEnv();setEnv(null);
  sc.add(new THREE.HemisphereLight(0xffffff,0x9a9a88,2.4));const l=new THREE.DirectionalLight(0xffffff,1.6);l.position.set(1,2,3);sc.add(l);
  PRIZES.forEach((p,k)=>{const o=makePrize(k);o.rotation.y=-.35;sc.add(o);const h=Math.max(p.h,p.w*1.15);cam.position.set(0,p.h*.75,h*3.1);cam.lookAt(0,p.h*.5,0);r.render(sc,cam);cache.push(r.domElement.toDataURL());sc.remove(o)});
  r.dispose();r.forceContextLoss();if(env)setEnv(env)}catch(e){console.warn(e)}return cache}

// 인형 사격장: 선반, 상품, 코르크 총
import * as THREE from 'three';
import {PRIZES,shelf} from './rules.js';
import {makePrize} from './dolls.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const mat=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
const ROW_Y=[-.62,-.04,.54], ITEM_Z=.15;

// 선반에 매다는 점수표
const tagMats={};
function tagMat(n){if(tagMats[n])return tagMats[n];const c=document.createElement('canvas');c.width=256;c.height=160;const g=c.getContext('2d');
  g.beginPath();g.roundRect(8,8,240,144,40);g.fillStyle=n>=10?'#f2b93c':n>=5?'#a31d1d':'#15181c';g.fill();g.lineWidth=16;g.strokeStyle='#08090b';g.stroke();g.lineWidth=7;g.strokeStyle='#d9ab4c';g.stroke();
  g.fillStyle=n<10?'#fff3d9':'#17191c';g.font='900 100px "Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n+'점',128,88,216);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return tagMats[n]=new THREE.MeshBasicMaterial({map:t,transparent:true})}
const tagGeo=new THREE.PlaneGeometry(.232,.145);

export function makeBooth(onFall){
  const group=new THREE.Group(),wood=mat('#a86f3d'),edge=mat('#f7efe2');
  ROW_Y.forEach(y=>{const b=new THREE.Mesh(new THREE.BoxGeometry(1.96,.035,.32),wood);b.position.set(0,y-.018,.16);const e=new THREE.Mesh(new THREE.BoxGeometry(1.96,.055,.012),edge);e.position.set(0,y-.02,.325);group.add(b,e)});
  for(const k of[1,-1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.045,1.95,.32),wood);p.position.set(k*.99,.22,.16);group.add(p)}
  // 빨강·하양 차양
  for(let i=0;i<10;i++){const m=mat(i%2?'#ffffff':'#e0322c'),x=-.93+i*.2067,a=new THREE.Mesh(new THREE.BoxGeometry(.2067,.015,.46),m);a.position.set(x,1.24,.22);a.rotation.x=.42;const f=new THREE.Mesh(new THREE.CircleGeometry(.1033,20,Math.PI,Math.PI),mat(i%2?'#ffffff':'#e0322c',{side:2}));f.position.set(x,1.147,.432);group.add(a,f)}
  let seed=null,list=[],items=[];
  const shift=(row,t)=>row===1?.1*Math.sin(t*.9):row===2?.16*Math.sin(t*1.4+1):0;
  const at=(i,t)=>V(list[i].x+shift(list[i].row,t),ROW_Y[list[i].row],ITEM_Z);
  return{group,get list(){return list},
    top:i=>items[i]?.o.getWorldPosition(V()),
    sync(s,hp){if(s!==seed||items.some((it,i)=>hp[i]>it.hp)){items.forEach(it=>group.remove(it.o,it.tag));seed=s;list=shelf(s);items=list.map((p,i)=>{const o=makePrize(p.k);const tag=new THREE.Mesh(tagGeo,tagMat(PRIZES[p.k].pts));group.add(o,tag);return{o,tag,hp:hp[i]??1,fall:0,tilt:0,v:V(),spin:V()}});items.forEach(it=>{if(it.hp<=0)it.fall=9});return}
      items.forEach((it,i)=>{if(hp[i]<it.hp){it.hp=hp[i];it.tilt=.42;if(it.hp<=0&&!it.fall){it.fall=.001;it.v.set((Math.random()-.5)*.7,1.5,.9);it.spin.set(5,Math.random()*3,Math.random()*4-2);onFall(it.o,list[i].k)}}})},
    update(dt,t,k){if(!group.visible)return;items.forEach((it,i)=>{const o=it.o;it.tag.visible=!it.fall;if(it.fall){it.fall+=dt;o.visible=it.fall<1.3;if(it.fall>1.3)return;it.v.y-=5.5*dt;o.position.addScaledVector(it.v,dt);o.rotation.x+=it.spin.x*dt;o.rotation.y+=it.spin.y*dt;o.rotation.z+=it.spin.z*dt;return}
      it.tilt*=Math.exp(-3.2*dt);o.position.copy(at(i,t));it.tag.position.set(o.position.x,o.position.y-.075,.336);it.tag.rotation.z=it.tilt*.5*Math.cos(it.tilt*38);o.rotation.set(-it.tilt*Math.cos(it.tilt*38),0,0)})},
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
  const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}),sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(22,1,.1,10);r.setSize(192,192,false);
  sc.add(new THREE.HemisphereLight(0xffffff,0x9a9a88,2.4));const l=new THREE.DirectionalLight(0xffffff,1.6);l.position.set(1,2,3);sc.add(l);
  PRIZES.forEach((p,k)=>{const o=makePrize(k);o.rotation.y=-.35;sc.add(o);const h=Math.max(p.h,p.w*1.15);cam.position.set(0,p.h*.75,h*3.1);cam.lookAt(0,p.h*.5,0);r.render(sc,cam);cache.push(r.domElement.toDataURL());sc.remove(o)});
  r.dispose();r.forceContextLoss()}catch(e){console.warn(e)}return cache}

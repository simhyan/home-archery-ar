// 인형 사격장: 선반, 상품, 코르크 총
import * as THREE from 'three';
import {PRIZES,shelf} from './rules.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const mat=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
const ball=new THREE.SphereGeometry(1,24,18);
const ROW_Y=[-.62,-.04,.54], ITEM_Z=.15;

// 상품은 바닥이 y=0, 정면이 +z. 크기는 rules.js의 w, h에 맞춘다
function kit(){const g=new THREE.Group();
  const s=(c,x,y,z,a,b=a,d=a,o)=>{const m=new THREE.Mesh(ball,mat(c,o));m.position.set(x,y,z);m.scale.set(a,b,d);g.add(m);return m};
  const put=(geo,c,x,y,z,o)=>{const m=new THREE.Mesh(geo,mat(c,o));m.position.set(x,y,z);g.add(m);return m};
  const eyes=(y,z,dx,r)=>{for(const k of[1,-1])s('#17191c',k*dx,y,z,r,r,r*.6,{roughness:.2})};
  return{g,s,put,eyes}}
const MAKE=[
  ()=>{const{g,put}=kit();put(new THREE.CylinderGeometry(.065,.065,.2,28),'#d92b2b',0,.11,0,{roughness:.3,metalness:.3});put(new THREE.CylinderGeometry(.0655,.0655,.055,28),'#ffffff',0,.12,0,{roughness:.3});put(new THREE.CylinderGeometry(.052,.065,.016,28),'#c9ced2',0,.218,0,{metalness:.7,roughness:.3});put(new THREE.CylinderGeometry(.065,.054,.014,28),'#c9ced2',0,.006,0,{metalness:.7,roughness:.3});return g},
  ()=>{const{g,put,s}=kit();put(new THREE.BoxGeometry(.2,.17,.18),'#2f8fd0',0,.085,0);put(new THREE.BoxGeometry(.21,.04,.19),'#2478b5',0,.175,0);put(new THREE.BoxGeometry(.036,.2,.194),'#ffd92e',0,.1,0);put(new THREE.BoxGeometry(.214,.2,.034),'#ffd92e',0,.1,0);for(const k of[1,-1]){const b=s('#ffd92e',k*.035,.215,0,.04,.022,.02);b.rotation.z=k*.5}return g},
  ()=>{const{g,s,eyes}=kit();s('#ffd02e',0,.085,0,.1,.085,.11);s('#ffd02e',0,.2,.03,.068);const b=s('#f08a1d',0,.19,.1,.034,.013,.034);b.name='b';eyes(.22,.083,.028,.011);for(const k of[1,-1]){const w=s('#f5bd14',k*.095,.095,-.01,.022,.05,.065);w.rotation.z=k*.25}return g},
  ()=>{const{g,put,s}=kit();put(new THREE.BoxGeometry(.17,.15,.11),'#8fa3b3',0,.13,0,{metalness:.3});put(new THREE.BoxGeometry(.14,.1,.11),'#aebecb',0,.265,0,{metalness:.3});for(const k of[1,-1]){put(new THREE.BoxGeometry(.05,.06,.08),'#5c6f7e',k*.045,.03,0);put(new THREE.CylinderGeometry(.018,.018,.13,12),'#5c6f7e',k*.105,.135,0);s('#ffe25a',k*.033,.275,.056,.016,.016,.008,{emissive:'#ffd92e',emissiveIntensity:.6})}put(new THREE.BoxGeometry(.07,.012,.01),'#37444e',0,.237,.056);put(new THREE.BoxGeometry(.07,.05,.01),'#e8382f',0,.145,.056);put(new THREE.CylinderGeometry(.004,.004,.05,8),'#37444e',0,.34,0);s('#e8382f',0,.37,0,.014);return g},
  ()=>{const{g,s,eyes}=kit();s('#f6f1ee',0,.1,0,.085,.1,.08);s('#f6f1ee',0,.235,.01,.075,.07,.07);for(const k of[1,-1]){const e=s('#f6f1ee',k*.035,.35,0,.022,.085,.016);e.rotation.z=-k*.14;const i=s('#f3a5b5',k*.036,.35,.011,.012,.065,.01);i.rotation.z=-k*.14;s('#f6f1ee',k*.05,.022,.06,.034,.022,.05);s('#f6f1ee',k*.083,.13,.035,.024,.045,.024)}eyes(.25,.072,.027,.01);s('#e8708a',0,.23,.08,.009);return g},
  ()=>{const{g,s,eyes}=kit();s('#27313a',0,.13,0,.098,.13,.085);s('#ffffff',0,.115,.028,.074,.1,.065);s('#27313a',0,.265,0,.074,.066,.07);for(const k of[1,-1]){s('#ffffff',k*.026,.262,.034,.034,.04,.038);const w=s('#27313a',k*.1,.14,0,.02,.075,.04);w.rotation.z=k*.35;s('#f08a1d',k*.042,.012,.05,.034,.012,.044)}eyes(.272,.07,.026,.01);s('#f08a1d',0,.245,.078,.017,.01,.02);return g},
  ()=>{const{g,s,put,eyes}=kit();s('#e8963a',0,.1,0,.088,.1,.08);s('#fbe3c4',0,.095,.026,.058,.075,.06);s('#e8963a',0,.24,.01,.085,.074,.072);for(const k of[1,-1]){const e=put(new THREE.ConeGeometry(.03,.06,4),'#e8963a',k*.05,.318,0);e.rotation.z=-k*.25;s('#e8963a',k*.05,.022,.06,.034,.022,.045)}eyes(.252,.078,.032,.012);s('#e8708a',0,.23,.083,.009,.007,.006);const t=put(new THREE.TorusGeometry(.06,.014,10,20,Math.PI*1.2),'#e8963a',.1,.07,-.04);t.rotation.z=-1.2;return g},
  ()=>{const{g,s,put,eyes}=kit(),c='#a8703f',l='#e2bd8f';s(c,0,.155,0,.13,.15,.115);s(l,0,.15,.048,.085,.1,.08);s(c,0,.36,.01,.115,.105,.1);s(l,0,.335,.085,.05,.04,.04);s('#2b1c12',0,.35,.122,.017,.012,.01);for(const k of[1,-1]){s(c,k*.085,.45,0,.042,.042,.026);s(l,k*.085,.45,.016,.026,.026,.016);s(c,k*.135,.2,.04,.042,.085,.045);s(c,k*.085,.045,.08,.052,.052,.07);s(l,k*.085,.045,.142,.032,.032,.012)}eyes(.385,.098,.042,.014);for(const k of[1,-1]){const b=put(new THREE.ConeGeometry(.034,.055,4),'#e8382f',k*.03,.258,.09);b.rotation.z=k*Math.PI/2}s('#b5201a',0,.258,.1,.014);return g},
];
export const makePrize=k=>{const g=MAKE[k]();const b=new THREE.Box3().setFromObject(g),h=b.max.y-b.min.y;g.scale.setScalar(PRIZES[k].h/h);g.children.forEach(o=>o.position.y-=b.min.y);return g};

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
    sync(s,hp){if(s!==seed){items.forEach(it=>group.remove(it.o));seed=s;list=shelf(s);items=list.map((p,i)=>{const o=makePrize(p.k);group.add(o);return{o,hp:hp[i]??1,fall:0,tilt:0,v:V(),spin:V()}});items.forEach(it=>{if(it.hp<=0)it.fall=9});return}
      items.forEach((it,i)=>{if(hp[i]<it.hp){it.hp=hp[i];it.tilt=.42;if(it.hp<=0&&!it.fall){it.fall=.001;it.v.set((Math.random()-.5)*.7,1.5,.9);it.spin.set(5,Math.random()*3,Math.random()*4-2);onFall(it.o,list[i].k)}}})},
    update(dt,t,k){if(!group.visible)return;items.forEach((it,i)=>{const o=it.o;if(it.fall){it.fall+=dt;o.visible=it.fall<1.3;if(it.fall>1.3)return;it.v.y-=5.5*dt;o.position.addScaledVector(it.v,dt);o.rotation.x+=it.spin.x*dt;o.rotation.y+=it.spin.y*dt;o.rotation.z+=it.spin.z*dt;return}
      it.tilt*=Math.exp(-3.2*dt);o.position.copy(at(i,t));o.rotation.set(-it.tilt*Math.cos(it.tilt*38),0,0)})},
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
  const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}),sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(22,1,.1,10);r.setSize(144,144,false);
  sc.add(new THREE.HemisphereLight(0xffffff,0x9a9a88,2.4));const l=new THREE.DirectionalLight(0xffffff,1.6);l.position.set(1,2,3);sc.add(l);
  PRIZES.forEach((p,k)=>{const o=makePrize(k);o.rotation.y=-.35;sc.add(o);const h=Math.max(p.h,p.w*1.15);cam.position.set(0,p.h*.75,h*3.1);cam.lookAt(0,p.h*.5,0);r.render(sc,cam);cache.push(r.domElement.toDataURL());sc.remove(o)});
  r.dispose();r.forceContextLoss()}catch(e){console.warn(e)}return cache}

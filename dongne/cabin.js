// 차 안: 운전석에서 보이는 계기판, 운전대, 기둥, 지붕, 문, 의자. 내가 탄 차에만 만들어 붙인다
import {dim,THREE,std,PI} from './gfx.js';
import {Bag} from './inside.js';
/* 모델마다 눈높이와 앞뒤 자리(바퀴 사이 한가운데가 0) */
const SEAT={taxi:[1.3,-.18],sedan:[1.24,-.2],sport:[1.13,-.2],super:[1.03,-.2],suv:[1.36,-.12],mini:[1.2,-.1],truck:[1.75,.78],van:[1.7,.5]};
export const seat=(c,right)=>{const[y,z]=SEAT[c.vis.n]||SEAT.sedan;return[(right?-1:1)*c.vis.R.e.w*.2,y,z]};
let mat,wm,pm;
export function cabin(c){const v=c.vis;if(v.cab)return v.cab;mat??=dim(new THREE.MeshBasicMaterial({vertexColors:true}),.05);pm??=dim(new THREE.MeshBasicMaterial({color:0x1c1e21}),.12);wm??=std({key:'cabinW',color:0x17181a,roughness:.5});
 const e=v.R.e,[sx,ey,ez]=seat(c),hw=e.w/2-.13,B=Bag(),K=s=>new THREE.Color(s),g=new THREE.Group(),dk=K('#1b1d20'),md=K('#2a2d31'),lt=K('#8f8d86'),st=K('#3b3f45'),fr=ez+.98,bk=ez-1.45,cab=v.n=='truck'||v.n=='van';
 const bx=(x,y,z,w,h,d,k)=>B.box(x,y,z,w,h,d,k);
 /* 바닥, 앞 칸막이, 계기판 */
 bx(0,ey-1,(fr+bk)/2,hw*2,.05,fr-bk,dk);bx(0,ey-1,fr,hw*2,.76,.06,dk);
 bx(0,ey-.58,ez+.74,hw*2,.26,.5,md);bx(0,ey-.33,ez+.8,hw*2,.025,.42,dk);bx(sx,ey-.33,ez+.6,.44,.07,.2,dk);bx(sx,ey-.41,ez+.52,.3,.1,.04,K('#0c0d0e'));bx(sx-.07,ey-.395,ez+.497,.1,.07,.005,K('#d7e3ea'));bx(sx+.07,ey-.395,ez+.497,.1,.07,.005,K('#d7e3ea'));
 bx(0,ey-.62,ez+.42,.3,.38,.2,md);bx(0,ey-.42,ez+.5,.24,.14,.03,K('#0f1416'));bx(0,ey-.95,ez-.1,.24,.28,.9,md);bx(0,ey-.67,ez+.08,.05,.16,.05,K('#101112'));
 /* 문, 기둥, 지붕 */
 for(const s of[1,-1]){bx(s*(hw+.04),ey-1,(fr+bk)/2,.07,.76,fr-bk,md);bx(s*(hw-.01),ey-.38,ez+.2,.05,.06,.9,st);bx(s*(hw+.02),ey-.24,ez-.28,.09,.5,.11,dk);bx(s*(hw-.05),ey-.24,bk+.14,.2,.5,.3,dk)}
 bx(0,ey+.25,(ez+.42+bk)/2,hw*2+.16,.05,ez+.42-bk,lt);bx(0,ey+.19,ez+.4,hw*2+.1,.07,.09,dk);bx(0,ey+.1,ez+.36,.24,.07,.03,K('#0e0f10'));bx(0,ey+.115,ez+.343,.2,.045,.004,K('#7f97a8'));
 /* 뒤: 선반과 뒷벽 */
 bx(0,ey-1,bk,hw*2,cab?1.25:.72,.08,cab?lt:md);if(!cab)bx(0,ey-.3,bk-.3,hw*2,.03,.6,dk);
 /* 의자 */
 for(const s of[1,-1]){const x=s*e.w*.2;bx(x,ey-.95,ez+.02,.48,.2,.5,st);bx(x,ey-.78,ez-.27,.46,.6,.12,st);bx(x,ey-.16,ez-.27,.24,.17,.09,st)}
 if(!cab)bx(0,ey-.95,ez-1.05,hw*2-.1,.22,.5,st),bx(0,ey-.76,ez-1.33,hw*2-.1,.5,.12,st);
 const G=B.geo(),gc=G.attributes.color.array,gn=G.attributes.normal.array;for(let i=0;i<gc.length;i+=3){const f=1.5*(.78+.3*gn[i+1]-.12*gn[i+2]);gc[i]*=f;gc[i+1]*=f;gc[i+2]*=f}const m=new THREE.Mesh(G,mat);m.frustumCulled=false;g.add(m);
 /* 앞 유리 기둥: 비스듬한 막대 */
 for(const s of[1,-1]){const a=new THREE.Vector3(s*(hw+.03),ey-.33,fr+.02),b=new THREE.Vector3(s*(hw-.04),ey+.22,ez+.4),p=new THREE.Mesh(new THREE.BoxGeometry(.05,a.distanceTo(b),.07),pm);p.position.copy(a).add(b).multiplyScalar(.5);p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());p.frustumCulled=false;g.add(p)}
 /* 운전대: 축을 운전자 쪽으로 눕히고 그 축으로 돌린다 */
 const col=new THREE.Group(),wh=new THREE.Group();col.position.set(sx,ey-.36,ez+.47);col.rotation.x=-.42;const ring=new THREE.Mesh(new THREE.TorusGeometry(.175,.02,8,28),wm),hub=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.04,16),wm);hub.rotation.x=PI/2;wh.add(ring,hub);for(const a of[0,2.2,-2.2]){const sp=new THREE.Mesh(new THREE.BoxGeometry(.03,.17,.018),wm);sp.position.set(Math.sin(a)*.09,-Math.cos(a)*.09,0);sp.rotation.z=a;wh.add(sp)}const stem=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.26,10),wm);stem.rotation.x=PI/2;stem.position.z=.14;col.add(wh);g.add(col);g.traverse(o=>{o.frustumCulled=false});
 /* 앞 덮개: 바깥 차체는 안에서 보면 조각만 떠 보여서 숨기고 덮개만 따로 그린다 */
 const hd=new THREE.Mesh(new THREE.BoxGeometry(hw*2+.1,.06,Math.max(.2,e.zf-fr-.12)),new THREE.MeshBasicMaterial({color:new THREE.Color(c.color).multiplyScalar(.75)}));hd.position.set(0,ey-.4,(e.zf+fr)/2-.02);hd.rotation.x=.06;hd.frustumCulled=false;g.add(hd);
 g.visible=false;v.tilt.add(g);return v.cab={g,wh,v,hd}}
export function cabShow(k,on,c){k.g.visible=on;k.v.body.visible=!on;if(k.v.gut)k.v.gut.visible=!on;if(on&&c)k.hd.material.color.set(c.color).multiplyScalar(.75)}

// 과녁, 화살, 활, 연습장 모양
import * as THREE from 'three';
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const FACE_R=.4, BUTT_R=.46, FACE_Z=.062;        // 큰 과녁 기준(m). 과녁 원점 = 벽에 닿는 가운데
export const COLORS=['#e8382f','#2c6fdb','#2fa84f','#f08a1d'];
export const RING=['#ffffff','#ffffff','#17242b','#17242b','#41b7e6','#41b7e6','#e8382f','#e8382f','#ffd92e','#ffd92e'];
const mat=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.75,...o});

export function drawFace(g,c,R){
  for(let i=0;i<10;i++){g.beginPath();g.arc(c,c,R*(10-i)/10,0,7);g.fillStyle=RING[i];g.fill();
    g.lineWidth=Math.max(1,R*.006);g.strokeStyle=(i===2||i===3)?'#fff':'#17242b';g.stroke()}
  g.beginPath();g.arc(c,c,R*.05,0,7);g.stroke()}
function bar(a,b,r,m){const d=b.clone().sub(a),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),10),m);
  o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}

// 새끼를 감아 만든 짚 과녁의 결
function coil(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#c99f5c';g.fillRect(0,0,512,512);
  for(let r=252;r>2;r-=11){const s=g.createRadialGradient(256,256,Math.max(0,r-11),256,256,r);s.addColorStop(0,'#7d5a2b');s.addColorStop(.5,'#e2bf7e');s.addColorStop(1,'#8a6431');g.strokeStyle=s;g.lineWidth=11;g.beginPath();g.arc(256,256,Math.max(1,r-5.5),0,7);g.stroke();
    g.lineWidth=1.6;g.strokeStyle='#6b4a2288';const n=Math.round(r*.55);for(let i=0;i<n;i++){const a=i/n*6.283+r;g.beginPath();g.moveTo(256+Math.cos(a)*(r-10),256+Math.sin(a)*(r-10));g.lineTo(256+Math.cos(a+.035)*r,256+Math.sin(a+.035)*r);g.stroke()}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
export function makeTarget(){
  const target=new THREE.Group(),stand=new THREE.Group();
  let c=document.createElement('canvas');c.width=c.height=1024;drawFace(c.getContext('2d'),512,510);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  const straw=coil(),butt=new THREE.Mesh(new THREE.CylinderGeometry(BUTT_R,BUTT_R,.06,48),[mat('#b98f4e'),mat('#ffffff',{map:straw,roughness:1}),mat('#ffffff',{map:straw,roughness:1})]);butt.rotation.x=Math.PI/2;butt.position.z=.03;
  const face=new THREE.Mesh(new THREE.CircleGeometry(FACE_R,64),mat('#ffffff',{map:t,roughness:.9}));face.position.z=FACE_Z;
  // 벽에 지는 그림자
  c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,40,64,64,64);
  r.addColorStop(0,'rgba(0,0,0,.5)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.16,1.16),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));sh.position.set(.02,-.05,.003);
  const wt=new THREE.TextureLoader().load('art/wood.webp');wt.colorSpace=THREE.SRGBColorSpace;const w=mat('#a8744a',{map:wt}),y=-1.2;
  stand.add(bar(V(-.42,y,0),V(-.1,.55,-.06),.022,w),bar(V(.42,y,0),V(.1,.55,-.06),.022,w),bar(V(0,y,-.62),V(0,.5,-.08),.022,w));
  // mover: 움직이는 과녁에서 좌우로 오가는 부분
  const mover=new THREE.Group(),disc=new THREE.Group();disc.add(butt,face);mover.add(disc,sh,stand);target.add(mover);return{target,mover,disc,stand,shade:sh}}

// 화살: 촉이 원점, 몸통은 +z 쪽
const aShaft=new THREE.CylinderGeometry(.0034,.0034,.68,8).rotateX(Math.PI/2).translate(0,0,.36);
const aTip=new THREE.ConeGeometry(.005,.03,8).rotateX(-Math.PI/2).translate(0,0,.015);
const aFin=new THREE.ShapeGeometry(new THREE.Shape([[0,0],[.03,.014],[.075,.014],[.08,0]].map(p=>new THREE.Vector2(...p)))).rotateY(-Math.PI/2).translate(0,.004,.6);
const mShaft=mat('#22282c'),mTip=mat('#c8ccd0',{metalness:.6,roughness:.3}),mFin=COLORS.map(c=>mat(c,{side:2})),mWhite=mat('#ffffff',{side:2});
export function makeArrow(i=0){const g=new THREE.Group();g.add(new THREE.Mesh(aShaft,mShaft),new THREE.Mesh(aTip,mTip));
  for(let k=0;k<3;k++){const f=new THREE.Mesh(aFin,k?mFin[i%4]:mWhite);f.rotation.z=k*Math.PI*2/3;g.add(f)}return g}

export function makeBow(){
  const bow=new THREE.Group(),arch=new THREE.Group();bow.add(arch);
  // 손과 활은 그림 한 장(눈앞 70cm), 시위와 화살은 3D
  const H=.75,W=H*.75,at=V(.13,-.115,-.7),px=(u,v)=>V(at.x+(u-.52)*W,at.y+(.55-v)*H,at.z),t=new THREE.TextureLoader().load('art/hand-bow.webp');t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  const hand=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:t,transparent:true,alphaTest:.25}));hand.position.set(at.x-.02*W,at.y+.05*H,at.z);hand.renderOrder=1;arch.add(hand);
  const strand=()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.0007,.0007,1,6).rotateX(Math.PI/2),mat('#efe6cf'));arch.add(m);return m},cord=[strand(),strand()],tips=[px(.395,.045),px(.39,.945)];
  const ring=(a,b,c)=>{const m=new THREE.Mesh(new THREE.RingGeometry(a,b,40),new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true}));m.renderOrder=9;m.position.z=-1;sight.add(m)},sight=new THREE.Group();bow.add(sight);
  ring(.0175,.0215,'#101a20');ring(.0185,.0205,'#ffffff');ring(0,.0028,'#101a20');ring(0,.0018,'#ffffff');
  let nocked=null,nockCol=-1;
  function poseBow(d,col,show){
    if(col!==nockCol){if(nocked)arch.remove(nocked);nocked=makeArrow(col);arch.add(nocked);nockCol=col}
    const n=V(.15+.03*d,-.14-.045*d,-.44+.13*d);
    cord.forEach((m,i)=>{const v=tips[i].clone().sub(n);m.position.copy(n).addScaledVector(v,.5);m.scale.z=v.length();m.quaternion.setFromUnitVectors(V(0,0,1),v.normalize())});
    const dir=V(.104,-.083,-.7).sub(n).normalize();nocked.quaternion.setFromUnitVectors(V(0,0,-1),dir);nocked.position.copy(n).addScaledVector(dir,.7);nocked.visible=show}
  return{bow,arch,poseBow,sight}}



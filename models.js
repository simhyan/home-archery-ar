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

export function makeTarget(){
  const target=new THREE.Group(),stand=new THREE.Group();
  let c=document.createElement('canvas');c.width=c.height=1024;drawFace(c.getContext('2d'),512,510);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  const butt=new THREE.Mesh(new THREE.CylinderGeometry(BUTT_R,BUTT_R,.06,48),mat('#d9b777'));butt.rotation.x=Math.PI/2;butt.position.z=.03;
  const face=new THREE.Mesh(new THREE.CircleGeometry(FACE_R,64),mat('#ffffff',{map:t,roughness:.9}));face.position.z=FACE_Z;
  // 벽에 지는 그림자
  c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,40,64,64,64);
  r.addColorStop(0,'rgba(0,0,0,.5)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.16,1.16),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));sh.position.set(.02,-.05,.003);
  const w=mat('#8a5a34'),y=-1.2;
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
  const bow=new THREE.Group(),tilt=new THREE.Group();tilt.position.set(.068,-.07,-.7);tilt.rotation.z=-.16;const arch=new THREE.Group();bow.add(arch);arch.add(tilt);
  const up=[V(0,.1,0),V(0,.24,-.015),V(0,.4,.05),V(0,.52,.13),V(0,.57,.12)];
  const curve=(p,n,r,m)=>new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),n,r,10),m);
  tilt.add(curve([V(0,-.12,0),V(0,-.05,.015),V(0,.03,0),V(0,.12,0)],20,.0085,mat('#b5342b')));
  for(const s of[1,-1])tilt.add(curve(up.map(p=>V(0,p.y*s,p.z)),30,.005,mat('#f1ece0')));
  const string=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(),V(),V()]),new THREE.LineBasicMaterial({color:0xffffff}));string.frustumCulled=false;arch.add(string);
  tilt.updateMatrix();const tips=[V(0,.57,.12).applyMatrix4(tilt.matrix),V(0,-.57,.12).applyMatrix4(tilt.matrix)];
  const ring=(a,b,c)=>{const m=new THREE.Mesh(new THREE.RingGeometry(a,b,40),new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true}));m.renderOrder=9;m.position.z=-1;sight.add(m)},sight=new THREE.Group();bow.add(sight);
  ring(.0175,.0215,'#101a20');ring(.0185,.0205,'#ffffff');ring(0,.0028,'#101a20');ring(0,.0018,'#ffffff');
  let nocked=null,nockCol=-1;
  function poseBow(d,col,show){
    if(col!==nockCol){if(nocked)arch.remove(nocked);nocked=makeArrow(col);arch.add(nocked);nockCol=col}
    const n=V(.045-.02*d,-.075-.025*d,-.5+.17*d),p=string.geometry.attributes.position;
    [tips[0],n,tips[1]].forEach((q,i)=>p.setXYZ(i,q.x,q.y,q.z));p.needsUpdate=true;
    const dir=V(.045,-.062,-.66).sub(n).normalize();nocked.quaternion.setFromUnitVectors(V(0,0,-1),dir);nocked.position.copy(n).addScaledVector(dir,.7);nocked.visible=show}
  return{bow,arch,poseBow,sight}}

export function makeField(){
  const field=new THREE.Group(),b=c=>new THREE.MeshBasicMaterial({color:c});
  const grass=new THREE.Mesh(new THREE.PlaneGeometry(400,400),b('#9fd36a'));grass.rotation.x=-Math.PI/2;grass.position.y=-.01;field.add(grass);
  for(let i=0;i<16;i++){const l=new THREE.Mesh(new THREE.PlaneGeometry(40,.06),b('#f4fbe8'));l.rotation.x=-Math.PI/2;l.position.z=-5*i;field.add(l)}
  const tr=b('#5fb583');for(let i=0;i<34;i++){const s=2.5+((i*37)%10)/4,m=new THREE.Mesh(new THREE.SphereGeometry(s,12,8),tr);m.scale.setScalar(2.2);m.position.set(-88+i*5.5,s*1.1,-100-(i*13%7)*2);field.add(m)}
  return field}

// 오목판과 돌. 규칙은 omok-rules.js, 차례는 rules.js가 맡는다.
import {HK} from './hd.js';
import * as THREE from 'three';
import {N,boardOf,banned} from './omok-rules.js';
const STEP=1/15.6, R=STEP*.47, TH=.075;                  // 판 너비를 1로 봤을 때 칸, 돌 반지름, 판 두께
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), at=i=>V((i%N-7)*STEP,0,(((i/N)|0)-7)*STEP), load=f=>{const t=new THREE.TextureLoader().load(f);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return t};
export function createOmok({imp,sound,buzz}){
  const g=new THREE.Group(),geo=new THREE.SphereGeometry(1,28,16),M=new THREE.Matrix4(),Q=new THREE.Quaternion();g.visible=false;
  const face=document.createElement('canvas');face.width=face.height=1536*HK>2048?2048:1536;const tx=new THREE.CanvasTexture(face);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=16;
  const draw=img=>{const c=face.getContext('2d'),S=face.width,p=k=>S/2+(k-7)*STEP*S;if(img)c.drawImage(img,0,0,S,S);else{c.fillStyle='#d9a55c';c.fillRect(0,0,S,S)}
    c.strokeStyle='#23150acc';c.lineCap='square';for(let k=0;k<N;k++){c.lineWidth=(k%14?4:7)*S/1536;c.beginPath();c.moveTo(p(k),p(0));c.lineTo(p(k),p(14));c.moveTo(p(0),p(k));c.lineTo(p(14),p(k));c.stroke()}
    c.fillStyle='#1c1008';for(const x of[3,7,11])for(const y of[3,7,11]){if((x===7)!==(y===7))continue;c.beginPath();c.arc(p(x),p(y),10*S/1536,0,7);c.fill()}tx.needsUpdate=true};
  draw();const img=new Image();img.onload=()=>draw(img);img.src='art/wood.webp';
  const side=new THREE.MeshStandardMaterial({color:'#b07a3c',roughness:.6,map:load('art/wood.webp')}),top=new THREE.MeshStandardMaterial({map:tx,color:'#dccfbd',roughness:.6});
  const slab=new THREE.Mesh(new THREE.BoxGeometry(1,TH,1),[side,side,top,side,side,side]);slab.position.y=TH/2;
  const glow=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.filter='blur(9px)';x.fillStyle='#000';x.fillRect(18,18,92,92);return new THREE.CanvasTexture(c)})();
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(1.34,1.34).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glow,transparent:true,opacity:.55,depthWrite:false}));shade.position.set(.02,.002,.03);
  const table=new THREE.Mesh(new THREE.PlaneGeometry(4.4,4.4).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:load('art/table.webp'),color:'#b9ada2'}));table.position.y=-.002;table.visible=false;
  // 돌: 위가 살짝 빛나는 납작한 알
  const stone=c=>{const m=new THREE.InstancedMesh(geo,new THREE.MeshPhongMaterial(c?{color:'#e9e6dd',specular:'#8d8d8d',shininess:95}:{color:'#15161a',specular:'#7c8088',shininess:60}),N*N);m.count=0;m.frustumCulled=false;g.add(m);return m},st=[stone(0),stone(1)];
  const rd=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),r=x.createRadialGradient(32,32,12,32,32,32);r.addColorStop(0,'rgba(20,8,0,.75)');r.addColorStop(1,'rgba(20,8,0,0)');x.fillStyle=r;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
  const under=new THREE.InstancedMesh(new THREE.PlaneGeometry(R*2.9,R*2.9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:rd,transparent:true,depthWrite:false}),N*N);under.count=0;under.frustumCulled=false;
  const flat=(a,b,c,o=1)=>{const m=new THREE.Mesh(new THREE.RingGeometry(a,b,36).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false}));m.visible=false;g.add(m);return m};
  const mark=flat(0,R*.3,'#ff4a30'),rings=Array.from({length:15},()=>flat(R*.78,R*1.12,'#ffd92e')),cross=new THREE.Group(),bar=new THREE.MeshBasicMaterial({color:'#ffcf4a',transparent:true,opacity:.75,depthWrite:false});
  const bx=new THREE.Mesh(new THREE.BoxGeometry(STEP*14,.001,STEP*.1),bar),bz=new THREE.Mesh(new THREE.BoxGeometry(STEP*.1,.001,STEP*14),bar);cross.add(bx,bz);cross.visible=false;
  const ghost=[0,1].map(c=>{const m=new THREE.Mesh(geo,new THREE.MeshPhongMaterial({color:c?'#f4f1e8':'#15161a',transparent:true,opacity:.72}));m.scale.set(R,R*.42,R);m.visible=false;g.add(m);return m});
  g.add(table,shade,slab,under,cross);
  let moves=[],line=null,round=-1,fall=0,pick=-1,bad=false,time=0;const Y=TH+R*.42;
  function lay(){const n=[0,0];moves.forEach((i,k)=>{const p=at(i),c=k%2,last=k===moves.length-1;p.y=Y+(last?fall*fall*.5:0);st[c].setMatrixAt(n[c]++,M.compose(p,Q,V(R,R*.42,R)));under.setMatrixAt(k,M.makeTranslation(p.x+.004,TH+.0012,p.z+.005))});
    st.forEach((s,c)=>{s.count=n[c];s.instanceMatrix.needsUpdate=true});under.count=moves.length-(fall>.3?1:0);under.instanceMatrix.needsUpdate=true;
    const l=moves.at(-1);mark.visible=l!=null&&!fall&&!line;if(l!=null)mark.position.copy(at(l)).setY(TH+R*.85)}
  return{g,table,get pick(){return pick},get bad(){return bad},get count(){return moves.length},
    reset(){moves=[];line=null;pick=-1;round=-1;lay()},
    sync(r,m,l){const fresh=r!==round,add=m.length>moves.length;if(fresh||m.length!==moves.length){pick=-1;fall=add&&!(fresh&&m.length>1)?1:0}round=r;moves=[...m];line=l;lay()},
    // 화면에서 고른 자리를 판 위의 칸으로 바꾼다
    aim(o,d){const p=g.worldToLocal(o.clone()),q=g.worldToLocal(o.clone().add(d)).sub(p);if(q.y>-1e-6)return false;p.addScaledVector(q,(TH-p.y)/q.y);const x=Math.round(p.x/STEP)+7,y=Math.round(p.z/STEP)+7;
      if(Math.abs(p.x)>.56||Math.abs(p.z)>.56)return false;const i=Math.min(14,Math.max(0,y))*N+Math.min(14,Math.max(0,x));if(i===pick)return true;const b=boardOf(moves);if(b[i])return true;pick=i;bad=banned(b,i,moves.length%2+1);buzz(6);return true},
    drop(){pick=-1},
    update(dt,turn){time+=dt;if(fall>0){const f=fall;fall=Math.max(0,fall-dt*5.5);if(!fall){sound('stone');const win=!!line;imp.play('clack');if(win)imp.play('thump',{at:.02});imp.hit(win?3:1,{light:win?.15:0,p:win?[40,40,40,40,110]:[24]})}if(f!==fall)lay()}
      const on=pick>=0&&turn>=0;cross.visible=on;ghost.forEach((m,c)=>{m.visible=on&&c===turn;if(m.visible)m.position.copy(at(pick)).setY(Y)});bar.color.set(bad?'#ff3b22':'#ffcf4a');if(on){const p=at(pick);bx.position.set(0,TH+.002,p.z);bz.position.set(p.x,TH+.002,0)}
      rings.forEach((r,k)=>{r.visible=!!line&&k<line.length&&!fall;if(r.visible){r.position.copy(at(line[k])).setY(TH+R*.86);r.scale.setScalar(1+.1*Math.sin(time*6-k*.6))}})}}}

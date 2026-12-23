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
    // 노란 기를 빼고 오래된 비자나무 빛으로, 한쪽에서 든 창빛과 닳은 가장자리
    c.fillStyle='#e9cf9c5c';c.fillRect(0,0,S,S);{const q=c.createLinearGradient(0,0,S*.75,S);q.addColorStop(0,'#fff3d650');q.addColorStop(.45,'#fff3d600');q.addColorStop(1,'#3a1c0838');c.fillStyle=q;c.fillRect(0,0,S,S);for(const[x0,y0,x1,y1]of[[0,0,1,0],[1,0,0,0],[0,0,0,1],[0,1,0,0]]){const e=c.createLinearGradient(x0*S,y0*S,x1*S,y1*S);e.addColorStop(0,y0||x0?'#4a250c90':'#fff0cc90');e.addColorStop(.007,y0||x0?'#4a250c40':'#fff0cc30');e.addColorStop(.02,'#4a250c00');c.fillStyle=e;c.fillRect(0,0,S,S)}}
    c.strokeStyle='#23150acc';c.lineCap='square';for(let k=0;k<N;k++){c.lineWidth=(k%14?4:7)*S/1536;c.beginPath();c.moveTo(p(k),p(0));c.lineTo(p(k),p(14));c.moveTo(p(0),p(k));c.lineTo(p(14),p(k));c.stroke()}
    c.fillStyle='#1c1008';for(const x of[3,7,11])for(const y of[3,7,11]){if((x===7)!==(y===7))continue;c.beginPath();c.arc(p(x),p(y),10*S/1536,0,7);c.fill()}tx.needsUpdate=true};
  draw();const img=new Image();img.onload=()=>draw(img);img.src='art/wood.webp';
  const side=new THREE.MeshStandardMaterial({color:'#a8743c',roughness:.5,map:load('art/wood.webp')}),top=new THREE.MeshStandardMaterial({map:tx,color:'#dfd3c2',roughness:.42});
  const slab=new THREE.Mesh(new THREE.BoxGeometry(1,TH,1),[side,side,top,side,side,side]);slab.position.y=TH/2;
  const glow=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.filter='blur(7px)';x.fillStyle='#0008';x.fillRect(20,20,96,98);x.filter='blur(3px)';x.fillStyle='#000c';x.fillRect(17,17,93,93);return new THREE.CanvasTexture(c)})();
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(1.34,1.34).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glow,transparent:true,opacity:.8,depthWrite:false}));shade.position.set(.025,.002,.03);
  const table=new THREE.Mesh(new THREE.PlaneGeometry(4.4,4.4).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:load('art/table.webp'),color:'#d8c4b0'}));table.position.y=-.002;table.visible=false;
  // 돌: 위가 살짝 빛나는 납작한 알
  const cap=w=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),r=x.createRadialGradient(104,92,8,128,128,134);(w?[[0,'#ffffff'],[.45,'#f3efe4'],[.78,'#cfc6b4'],[1,'#8c7a62']]:[[0,'#50555f'],[.35,'#292c33'],[.75,'#121317'],[.93,'#1b1612'],[1,'#4a3520']]).forEach(p=>r.addColorStop(...p));x.fillStyle=r;x.fillRect(0,0,256,256);x.filter='blur(5px)';x.save();x.translate(100,86);x.rotate(-.5);x.fillStyle=w?'#ffffff':'#dfe8f5b0';x.fillRect(-26,-15,24,30);x.fillRect(3,-15,24,30);x.restore();x.filter='blur(9px)';x.strokeStyle=w?'#fff6':'#c98a4a50';x.lineWidth=10;x.beginPath();x.arc(128,128,104,.5,1.7);x.stroke();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t},caps=[cap(0),cap(1)];
  const stone=c=>{const m=new THREE.InstancedMesh(geo,new THREE.MeshMatcapMaterial({matcap:caps[c]}),N*N);m.count=0;m.frustumCulled=false;g.add(m);return m},st=[stone(0),stone(1)];
  const rd=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),r=x.createRadialGradient(32,32,12,32,32,32);r.addColorStop(0,'rgba(20,8,0,.75)');r.addColorStop(1,'rgba(20,8,0,0)');x.fillStyle=r;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
  const under=new THREE.InstancedMesh(new THREE.PlaneGeometry(R*2.9,R*2.9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:rd,transparent:true,depthWrite:false}),N*N);under.count=0;under.frustumCulled=false;
  const flat=(a,b,c,o=1)=>{const m=new THREE.Mesh(new THREE.RingGeometry(a,b,36).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false}));m.visible=false;g.add(m);return m};
  const mark=flat(0,R*.3,'#ff4a30'),rings=Array.from({length:15},()=>flat(R*.78,R*1.12,'#ffd92e')),cross=new THREE.Group(),bar=new THREE.MeshBasicMaterial({color:'#ffcf4a',transparent:true,opacity:.75,depthWrite:false});
  const bx=new THREE.Mesh(new THREE.BoxGeometry(STEP*14,.001,STEP*.1),bar),bz=new THREE.Mesh(new THREE.BoxGeometry(STEP*.1,.001,STEP*14),bar);cross.add(bx,bz);cross.visible=false;
  const ghost=[0,1].map(c=>{const m=new THREE.Mesh(geo,new THREE.MeshMatcapMaterial({matcap:caps[c],transparent:true,opacity:.72}));m.scale.set(R,R*.42,R);m.visible=false;g.add(m);return m});
  const room=new THREE.Group();room.visible=false;{const pr=[[0,0],[.1,0],[.125,.012],[.15,.05],[.155,.085],[.145,.115],[.132,.125],[.122,.12],[.128,.09],[.12,.06],[0,.05]].map(p=>new THREE.Vector2(...p)),bowl=new THREE.LatheGeometry(pr,40),bm=new THREE.MeshStandardMaterial({color:'#8a4c26',roughness:.34,map:load('art/table.webp')}),fill=[0,1].map(c=>{const m=new THREE.InstancedMesh(geo,new THREE.MeshMatcapMaterial({matcap:caps[c],color:c?'#c9c2b4':'#ffffff'}),34);let n=0;for(const[k,r,y]of[[1,0,.103],[6,.042,.098],[12,.083,.09],[15,.098,.078]])for(let i=0;i<k;i++){const a=i/k*6.283+k,j=Math.sin(i*7.3+k)*.004;m.setMatrixAt(n++,M.compose(V(Math.cos(a)*r+j,y+j*.6,Math.sin(a)*r-j),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(i*3.1)*.35,0,Math.cos(i*5.7)*.35)),V(R,R*.42,R)))}return m});
    [[-.76,.24],[.76,-.3]].forEach(([x,z],c)=>{const o=new THREE.Group(),s=new THREE.Mesh(new THREE.PlaneGeometry(.41,.41).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:rd,transparent:true,depthWrite:false}));s.position.set(.02,.0015,.025);o.add(s,new THREE.Mesh(bowl,bm),fill[c]);o.position.set(x,0,z);room.add(o)});
    const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),r=x.createRadialGradient(108,100,10,128,128,150);r.addColorStop(0,'#ffe2b04a');r.addColorStop(.45,'#ffd9a010');r.addColorStop(.6,'#0000');r.addColorStop(1,'#000000c0');x.fillStyle=r;x.fillRect(0,0,256,256);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const l=new THREE.Mesh(new THREE.PlaneGeometry(4.4,4.4).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));l.position.y=.0008;l.renderOrder=-1;room.add(l)}
  g.add(table,shade,slab,under,cross,room);
  let moves=[],line=null,round=-1,fall=0,pick=-1,bad=false,time=0;const Y=TH+R*.42;
  function lay(){const n=[0,0];moves.forEach((i,k)=>{const p=at(i),c=k%2,last=k===moves.length-1;p.y=Y+(last?fall*fall*.5:0);st[c].setMatrixAt(n[c]++,M.compose(p,Q,V(R,R*.42,R)));under.setMatrixAt(k,M.makeTranslation(p.x+.0065,TH+.0012,p.z+.008))});
    st.forEach((s,c)=>{s.count=n[c];s.instanceMatrix.needsUpdate=true});under.count=moves.length-(fall>.3?1:0);under.instanceMatrix.needsUpdate=true;
    const l=moves.at(-1);mark.visible=l!=null&&!fall&&!line;if(l!=null)mark.position.copy(at(l)).setY(TH+R*.85)}
  return{g,table,get pick(){return pick},get bad(){return bad},get count(){return moves.length},
    reset(){moves=[];line=null;pick=-1;round=-1;lay()},
    sync(r,m,l){const fresh=r!==round,add=m.length>moves.length;if(fresh||m.length!==moves.length){pick=-1;fall=add&&!(fresh&&m.length>1)?1:0}round=r;moves=[...m];line=l;lay()},
    // 화면에서 고른 자리를 판 위의 칸으로 바꾼다
    aim(o,d){const p=g.worldToLocal(o.clone()),q=g.worldToLocal(o.clone().add(d)).sub(p);if(q.y>-1e-6)return false;p.addScaledVector(q,(TH-p.y)/q.y);const x=Math.round(p.x/STEP)+7,y=Math.round(p.z/STEP)+7;
      if(Math.abs(p.x)>.56||Math.abs(p.z)>.56)return false;const i=Math.min(14,Math.max(0,y))*N+Math.min(14,Math.max(0,x));if(i===pick)return true;const b=boardOf(moves);if(b[i])return true;pick=i;bad=banned(b,i,moves.length%2+1);buzz(6);return true},
    drop(){pick=-1},
    update(dt,turn){time+=dt;room.visible=table.visible;if(fall>0){const f=fall;fall=Math.max(0,fall-dt*5.5);if(!fall){sound('stone');const win=!!line;imp.play('clack');if(win)imp.play('thump',{at:.02});imp.hit(win?3:1,{light:win?.15:0,p:win?[40,40,40,40,110]:[24]})}if(f!==fall)lay()}
      const on=pick>=0&&turn>=0;cross.visible=on;ghost.forEach((m,c)=>{m.visible=on&&c===turn;if(m.visible)m.position.copy(at(pick)).setY(Y)});bar.color.set(bad?'#ff3b22':'#ffcf4a');if(on){const p=at(pick);bx.position.set(0,TH+.002,p.z);bz.position.set(p.x,TH+.002,0)}
      rings.forEach((r,k)=>{r.visible=!!line&&k<line.length&&!fall;if(r.visible){r.position.copy(at(line[k])).setY(TH+R*.86);r.scale.setScalar(1+.1*Math.sin(time*6-k*.6))}})}}}

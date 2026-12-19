// 풍선과 색종이
import * as THREE from 'three';
import {balloons,floatAt} from './rules.js';
const HUE={5:'#2c6fdb',7:'#2fa84f',10:'#e8382f'};

export function makeBalloons(onPop){
  const group=new THREE.Group(),geo=new THREE.SphereGeometry(1,28,20),knot=new THREE.ConeGeometry(.16,.22,10).translate(0,-1.2,0);
  const lab={};for(const n of[5,7,10]){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fff';g.font='900 84px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(n,64,70);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;lab[n]=t}
  const items=[...Array(20)].map(()=>{const o=new THREE.Group(),m=new THREE.MeshStandardMaterial({roughness:.25});o.add(new THREE.Mesh(geo,m),new THREE.Mesh(knot,m));
    const l=new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.2),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}));l.position.z=1.02;o.add(l);o.userData={m,l};group.add(o);return o});
  let seed=null,len=0,list=[],gone=new Set();
  const at=(i,t)=>new THREE.Vector3(...floatAt(list[i],t));
  return{group,at,get list(){return list},has:i=>!gone.has(i),
    sync(s,popped){const fresh=s!==seed||popped.length<len;len=popped.length;if(fresh){const had=seed!==null;if(had&&group.visible)list.forEach((b,i)=>{if(!gone.has(i))gone.add(i)});seed=s;list=balloons(s);gone=new Set(popped);
        items.forEach((o,i)=>{const b=list[i];o.scale.setScalar(b.r);o.userData.m.color.set(HUE[b.n]);o.userData.l.material.map=lab[b.n];o.userData.l.material.needsUpdate=true})}
      else popped.forEach(i=>this.pop(i))},
    pop(i){if(gone.has(i)||!list[i])return;gone.add(i);onPop(items[i],HUE[list[i].n])},
    update(t){if(group.visible)items.forEach((o,i)=>{o.visible=list.length>0&&!gone.has(i);if(o.visible)o.position.copy(at(i,t))})},
    // 화살이 지나간 짧은 선분 a→b가 풍선에 닿았는지
    hit(a,b,t){let best=-1,bk=2;const d=b.clone().sub(a),L=d.lengthSq()||1e-9;for(let i=0;i<list.length;i++){if(gone.has(i))continue;const c=at(i,t),k=THREE.MathUtils.clamp(c.clone().sub(a).dot(d)/L,0,1);if(a.clone().addScaledVector(d,k).distanceTo(c)<=list[i].r&&k<bk){bk=k;best=i}}return best}}}

export function makeConfetti(){
  const N=120,mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({side:2}),N),bits=[...Array(N)].map(()=>({life:0,p:new THREE.Vector3(),v:new THREE.Vector3(),r:new THREE.Vector3(),s:0}));
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),Sc=new THREE.Vector3(),C=new THREE.Color();let next=0,alive=false;
  mesh.frustumCulled=false;for(let i=0;i<N;i++)mesh.setColorAt(i,C.set('#fff'));mesh.visible=false;
  return{mesh,burst(p,colors,count,size){for(let k=0;k<count;k++){const i=next++%N,b=bits[i];b.p.copy(p);b.v.set(Math.random()-.5,Math.random()*.9-.1,Math.random()-.5).normalize().multiplyScalar((1+Math.random()*2)*size);b.r.set(Math.random()*9,Math.random()*9,Math.random()*9);b.s=(.02+Math.random()*.025)*size;b.life=.9+Math.random()*.5;mesh.setColorAt(i,C.set(colors[k%colors.length]))}mesh.instanceColor.needsUpdate=true;alive=mesh.visible=true},
    update(dt){if(!alive)return;alive=false;bits.forEach((b,i)=>{b.life-=dt;if(b.life>0){alive=true;b.v.y-=3*dt;b.v.multiplyScalar(1-1.2*dt);b.p.addScaledVector(b.v,dt)}E.set(b.r.x*b.life,b.r.y*b.life,b.r.z);M.compose(b.p,Q.setFromEuler(E),Sc.setScalar(b.life>0?b.s*Math.min(1,b.life*3):0));mesh.setMatrixAt(i,M)});mesh.instanceMatrix.needsUpdate=true;mesh.visible=alive}}}

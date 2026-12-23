// 몸 움직이기: 손끝과 발끝이 갈 자리를 정하면 무릎과 팔꿈치가 따라 굽는다. 발차기 동작과 자전거 타는 자세가 이것을 쓴다
import {THREE,clamp,lerp,PI} from './gfx.js';
const V=THREE.Vector3,Q=THREE.Quaternion,M=THREE.Matrix4;
const TRUNK=['Pelvis','Spine','Spine1','Spine2','Neck','Head'],ALL=[...TRUNK,...['L','R'].flatMap(s=>['Clavicle','UpperArm','Forearm','Hand','Thigh','Calf','Foot'].map(n=>s+'_'+n))];
const a=new V,b1=new V,c1=new V,d1=new V,h1=new V,p1=new V,q0=new Q,q1=new Q,q2=new Q,m1=new M,eu=new THREE.Euler(0,0,0,'YXZ');
/* 처음 서 있는 자세에서 몸통과 발의 방향을 적어 둔다 */
export function limbRest(b){b.i.updateMatrixWorld(true);b.i.getWorldQuaternion(q0).invert();const r=b.rest={q:{}};for(const n of[...TRUNK,'L_Foot','R_Foot'])r.q[n]=q0.clone().multiply(b.b[n].getWorldQuaternion(new Q));
 const P=n=>b.i.worldToLocal(b.b[n].getWorldPosition(new V));r.ank=P('L_Foot').y;r.hip=P('L_Thigh').y;r.pel=b.b.Pelvis.position.y;r.leg=[P('L_Thigh').distanceTo(P('L_Calf')),P('L_Calf').distanceTo(P('L_Foot'))];r.arm=[P('L_UpperArm').distanceTo(P('L_Forearm')),P('L_Forearm').distanceTo(P('L_Hand'))]}
/* 몸 기준 방향 q를 뼈에 넣는다 */
function put(b,n,q){const o=b.b[n];b.i.getWorldQuaternion(q0);o.parent.getWorldQuaternion(q1).invert();o.quaternion.copy(q1).multiply(q0).multiply(q);o.updateMatrixWorld(true)}
export function turn(b,n,x,y,z){eu.set(x,y,z);q2.setFromEuler(eu).multiply(b.rest.q[n]);put(b,n,q2)}
/* 뼈 방향 d, 접히는 축 h */
function bone(b,n,d,h){c1.copy(h).negate();a.crossVectors(c1,d);m1.makeBasis(d,a,c1);q2.setFromRotationMatrix(m1);put(b,n,q2)}
const A=new V,B=new V;
/* 두 마디 뻗기. up: 위 마디, lo: 아래 마디, t: 끝이 갈 자리, pole: 무릎(팔꿈치)이 향할 쪽 */
export function reach(b,up,lo,len,t,pole){b.i.worldToLocal(b.b[up].getWorldPosition(A));d1.copy(t).sub(A);const[l1,l2]=len,L=clamp(d1.length(),Math.abs(l1-l2)+.04,(l1+l2)*.997);d1.normalize();p1.copy(pole).addScaledVector(d1,-pole.dot(d1));if(p1.lengthSq()<1e-5)p1.set(0,.01,1);p1.normalize();h1.crossVectors(p1,d1).normalize();
 const k=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),s=Math.sqrt(1-k*k);b1.copy(d1).multiplyScalar(k).addScaledVector(p1,s);B.copy(d1).multiplyScalar(L).addScaledVector(b1,-l1).normalize();const e=b1.clone();bone(b,up,e,h1);bone(b,lo,B,h1)}
const zA=new V(0,0,1);
export const footFlex=(b,s,k)=>{const o=b.b[s+'_Foot'];o.quaternion.copy(b.b0[s]).multiply(q2.setFromAxisAngle(zA,k));o.updateMatrixWorld(true)};
const TT=new V,PP=new V;
export const leg=(b,s,x,y,z,px,py,pz)=>reach(b,s+'_Thigh',s+'_Calf',b.rest.leg,TT.set(x,y,z),PP.set(px,py,pz)),arm=(b,s,x,y,z,px,py,pz)=>reach(b,s+'_UpperArm',s+'_Forearm',b.rest.arm,TT.set(x,y,z),PP.set(px,py,pz));

/* ---------- 발차기 ----------
   한 줄: [때, 몸 돌기, 골반 x y z, 골반 기울기(앞뒤, 돌기, 옆), 가슴 기울기(앞뒤, 돌기, 옆), 오른발 x y z, 왼발 x y z, 오른 무릎 방향 x y z, 발목 폄, 왼발 돌기, 왼발 뒤꿈치, 오른팔 휘두름, 왼팔 휘두름]
   +z 앞, +x 왼쪽. 발 높이는 땅에서부터 */
const G0=[0,-.05,-.03,.05,-.25,0,.14,-.32,0,-.16,0,-.28,.1,0,.18,-.25,0,1,0,.15,0,0,0],G=(u,y=0)=>[u,y,...G0];
const KICK={
 3:[G(0),
  [.13,0,.05,-.11,.07,.12,-.28,0,.24,-.3,0,-.16,.06,-.25,.1,0,.18,-.15,0,1,.5,.2,0,.15,0],
  [.27,0,.07,-.05,.13,-.1,.02,.05,.1,-.08,0,-.1,.5,.16,.1,0,.18,-.12,.5,1,.35,.45,0,.55,.1],
  [.4,0,.06,-.01,.27,-.42,.32,.07,-.2,.22,.02,-.02,.93,1.02,.1,0,.18,0,1,.4,-.25,.85,.05,1,.15],
  [.48,0,.06,-.01,.28,-.44,.34,.07,-.2,.24,.02,-.02,.95,1.04,.1,0,.18,0,1,.4,-.2,.85,.05,1,.15],
  [.62,0,.07,-.05,.17,-.16,.12,.05,.04,.04,0,-.09,.52,.27,.1,0,.18,-.1,.5,1,.3,.6,0,.6,.1],
  [.8,0,.04,-.1,.05,.06,-.14,0,.2,-.2,0,-.15,.03,-.12,.1,0,.18,-.2,0,1,.1,.3,0,.2,0],G(1)],
 4:[G(0),
  [.12,.22,.05,-.11,.05,.1,-.3,0,.22,-.45,0,-.2,.05,-.26,.1,0,.18,-.3,0,1,.5,.1,0,.2,0],
  [.27,.8,.09,-.04,.05,-.02,-.1,-.28,.08,-.2,-.25,-.5,.62,-.18,.1,0,.18,-.7,.35,.6,.5,.2,.03,.5,.1],
  [.42,1.5,.12,0,.08,-.05,.08,-.6,-.02,.1,-.62,-.95,1.02,.14,.1,0,.18,-.1,.2,1,.55,.3,.06,1,.2],
  [.52,2.2,.12,0,.08,-.05,.14,-.55,-.02,.2,-.56,-.9,.93,.34,.1,0,.18,-.1,.2,1,.5,.3,.06,.9,.2],
  [.67,3.75,.09,-.04,.08,.02,0,-.22,.08,0,-.2,-.48,.42,.2,.1,0,.18,-.5,.2,.8,.4,.2,.04,.5,.1],
  [.82,5.35,.05,-.11,.03,.08,-.2,0,.2,-.25,0,-.2,.03,-.16,.1,0,.18,-.3,0,1,.1,.15,0,.2,0],G(1,PI*2)],
 5:[[0,0,0,-.12,0,.12,0,0,.25,0,0,-.1,.02,-.3,.1,0,.16,-.1,0,1,.4,0,0,0,0],
  [.13,0,.02,.02,.05,.05,-.1,0,.12,-.1,0,-.1,.42,.1,.1,.03,-.24,-.1,.3,1,.3,0,.2,.2,.2],
  [.32,0,.03,.03,.1,-.45,.4,.05,-.2,.35,.05,-.02,.92,1.0,.13,.42,-.14,0,1,.4,-.2,0,.3,1,.1],
  [.6,0,.03,.03,.1,-.42,.4,.05,-.16,.35,.05,-.03,.86,.98,.13,.4,-.12,0,1,.4,-.2,0,.3,.9,.1],
  [.82,0,0,-.06,.03,-.05,.1,0,.12,.05,0,-.1,.14,.36,.1,.1,-.12,-.1,.2,1,.1,0,.1,.4,.2],
  [1,0,0,-.16,0,.12,0,0,.26,0,0,-.13,0,.24,.12,0,-.16,-.1,0,1,0,0,.1,.1,.1]]};
/* 줄과 줄 사이를 부드럽게 잇는다 (튀지 않는 곡선) */
const out=new Float32Array(24);function at(K,u){let i=0;while(i<K.length-2&&u>K[i+1][0])i++;const k0=K[Math.max(0,i-1)],k1=K[i],k2=K[i+1],k3=K[Math.min(K.length-1,i+2)],h=k2[0]-k1[0],t=clamp((u-k1[0])/h,0,1),t2=t*t,t3=t2*t;
 for(let j=1;j<k1.length;j++){const s=(k2[j]-k1[j])/h,sa=k1==k0?0:(k1[j]-k0[j])/(k1[0]-k0[0]),sb=k3==k2?0:(k3[j]-k2[j])/(k3[0]-k2[0]),m=(x,y)=>x*y<=0?0:2*x*y/(x+y),g1=m(sa,s)*h,g2=m(s,sb)*h;out[j-1]=(2*t3-3*t2+1)*k1[j]+(t3-2*t2+t)*g1+(3*t2-2*t3)*k2[j]+(t3-t2)*g2}return out}
const keep=ALL.map(()=>new Q),up=new V(0,1,0),ft=new Q;
export function kick(b,m,u,aim,w){const R=b.rest,k=at(KICK[m],u),I=b.i,Pv=b.b.Pelvis,[y,px,py,pz,h1x,h1y,h1z,tx,ty,tz,rx,ry,rz,lx,ly,lz,kx,ky,kz,fl,ly2,lh,ar,al]=k;
 const s=Math.sin(y),c=Math.cos(y);I.rotation.set(0,y,0);I.position.x=(lx-(lx*c+lz*s))*w;I.position.z=(lz-(lz*c-lx*s))*w;b.mvd=1;b.g.updateMatrixWorld(true);
 const y0=Pv.position.y,x0=Pv.position.x,z0=Pv.position.z;Pv.position.set(x0+px,R.pel+py,z0+pz);Pv.updateMatrixWorld(true);
 turn(b,'Pelvis',h1x,h1y,h1z);turn(b,'Spine',h1x,h1y,h1z);const mid=(p,q)=>lerp(p,q,.5);turn(b,'Spine1',mid(h1x,tx),mid(h1y,ty),mid(h1z,tz));turn(b,'Spine2',tx,ty,tz);
 /* 얼굴은 맞는 쪽을 본다 */const hy=m==4?-Math.min(y,PI*2-y)*.75*(y<PI?1:-1):0;turn(b,'Neck',tx*.5,clamp(ty*.5+hy*.4,-1,1),tz*.5);turn(b,'Head',tx*.15+.04,clamp(hy*.8,-1.25,1.25),tz*.25);
 leg(b,'R',rx,ry+R.ank,rz,kx,ky,kz);footFlex(b,'R',-fl);
 leg(b,'L',lx,ly+R.ank+lh,lz,m==5?.25:.12+Math.sin(ly2)*.9,m==5?.4:0,m==5?1:Math.cos(ly2));
 if(m==5)footFlex(b,'L',-.5);else{eu.set(lh*3.2,ly2,0);ft.setFromEuler(eu).multiply(R.q.L_Foot);put(b,'L_Foot',ft)}
 const ca=Math.cos(ty),sa=Math.sin(ty),D=(n,x,yy,z,q)=>q>.01&&aim(b,n,x*ca+z*sa,yy,z*ca-x*sa,q);D('R_UpperArm',-.55,-.8,-.45,ar*.9);D('R_Forearm',-.35,-.75,.35,ar*.85);D('L_UpperArm',.5,-.65,.55,al);D('L_Forearm',-.25,.8,.55,al);
 if(w<1){Pv.position.set(lerp(x0,Pv.position.x,w),lerp(y0,Pv.position.y,w),lerp(z0,Pv.position.z,w))}else if(0)Pv.position.x=x0}
export function hold(b){ALL.forEach((n,i)=>keep[i].copy(b.b[n].quaternion))}
export function mix(b,w){if(w<1)ALL.forEach((n,i)=>{const q=b.b[n].quaternion;qx.copy(keep[i]).slerp(q,w);q.copy(qx)})}const qx=new Q;

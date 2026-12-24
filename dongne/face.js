/* 얼굴 뼈로 사람마다 다른 얼굴, 눈 깜박임, 시선, 말하는 입. 머리 뼈 기준 x=위, y=앞, z=왼쪽(미터) */
import * as THREE from 'three';
const rnd=(s,i)=>{const x=Math.sin(s*127.1+i*311.7)*43758.5453;return(x-Math.floor(x))*2-1},NM=['LCheek','RCheek','LMasseter','RMasseter','MNose','LMouthCorner','RMouthCorner','LInnerEyebrow','RInnerEyebrow','LOuterEyebrow','ROuterEyebrow','MMiddleEyebrow','LEyeBlinkTop','REyeBlinkTop','LEyeBlinkBottom','REyeBlinkBottom','MUpperLip','LUpperlip','RUpperlip','LCaninus','RCaninus'];
export function faceSet(b,s,k=1){const B=b.b;if(!B.Head||!B.LEyeBlinkTop)return;const f=b.f??={r:{}};for(const n of NM)if(B[n])f.r[n]??=B[n].position.clone();f.j??=B.MJaw?.quaternion.clone();f.jp??=B.MJaw?.position.clone();f.e??=[B.LEye?.quaternion.clone(),B.REye?.quaternion.clone()];
 const r=i=>rnd(s+1,i)*k,sm=.35+.35*r(9),o={cheek:[r(1)*.002+sm*.002,r(2)*.003,r(3)*.0045],jaw:[r(4)*.004,0,r(5)*.006],nose:[r(6)*.0022,r(7)*.0042,0],mouth:[.0012+sm*.0032,-sm*.0012,r(8)*.002+sm*.0022],bi:[.001+r(10)*.0026,0,r(11)*.002],bo:[r(12)*.0026,0,0],lip:[r(13)*.0012,r(14)*.0018,0],top:[-.0016+r(15)*.0011,0,0],bot:[.0006+sm*.001,0,0]};
 f.o={};for(const n of NM){const q=/Cheek|Canin/.test(n)?o.cheek:/Mass/.test(n)?o.jaw:/Nose/.test(n)?o.nose:/Corner/.test(n)?o.mouth:/Inner|Middle/.test(n)?o.bi:/Outer/.test(n)?o.bo:/ipp?|pper/i.test(n)&&!/Blink/.test(n)?o.lip:/Top/.test(n)?o.top:o.bot,c=/Canin/.test(n)?.5:1,z=n[0]=='R'?-1:n[0]=='M'?0:1;f.o[n]=[q[0]*c,q[1]*c,q[2]*z*c]}
 for(const n in f.o)if(B[n]){const a=f.r[n],q=f.o[n];B[n].position.set(a.x+q[0],a.y+q[1],a.z+q[2])}
 if(B.MJaw){B.MJaw.position.copy(f.jp);B.MJaw.position.x+=r(16)*.003;B.MJaw.position.y+=r(17)*.003}
 B.Head.scale.set(1+r(18)*.025,1+r(19)*.02,1+r(20)*.03);f.t=1+Math.abs(rnd(s,21))*4;f.bl=0;f.gx=f.gy=0;f.gt=0;f.s=s;f.T=rnd(s,22)*50}
const Q=new THREE.Quaternion,E=new THREE.Euler;
/* 가까운 사람만 */
export function faceStep(b,dt,talk){const f=b.f;if(!f?.o)return;const B=b.b;f.T+=dt;f.t-=dt;if(f.t<0){f.t=2+Math.random()*4;f.bl=.17}let c=0;if(f.bl>0){f.bl-=dt;c=Math.sin(Math.PI*Math.min(1,Math.max(0,f.bl/.17)))}
 for(const s of'LR'){const t=B[s+'EyeBlinkTop'],u=B[s+'EyeBlinkBottom'],n=s+'EyeBlinkTop',m=s+'EyeBlinkBottom';if(t)t.position.x=f.r[n].x+f.o[n][0]-c*.0105;if(u)u.position.x=f.r[m].x+f.o[m][0]+c*.0022}
 f.gt-=dt;if(f.gt<0){f.gt=.8+Math.random()*2.6;f.tx=(Math.random()-.5)*.34;f.ty=(Math.random()-.5)*.12}const k=1-Math.exp(-22*dt);f.gx+=((f.tx||0)-f.gx)*k;f.gy+=((f.ty||0)-f.gy)*k;['LEye','REye'].forEach((n,i)=>{const o=B[n];if(o&&f.e[i])o.quaternion.copy(Q.setFromEuler(E.set(f.gx,0,f.gy))).multiply(f.e[i])});
 const T=f.T,w=talk?Math.max(0,Math.sin(T*1.1+f.s)*.6+.55):0,a=w*(.035+.075*Math.abs(Math.sin(T*8.3)*Math.sin(T*5.1+1)));if(B.MJaw)B.MJaw.quaternion.copy(Q.setFromEuler(E.set(0,0,-a))).multiply(f.j)}

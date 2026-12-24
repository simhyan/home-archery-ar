// 길 안내: 목표까지 길을 찾아 바닥 화살표와 머리 위 화살표로 보여 준다
import {THREE,scene,time,PI,clamp,lerp} from './gfx.js';
import {nodeX,segHit} from './town.js';
import {I0,I1,J0,J1,X0,X1,Z0,Z1} from './geo.js';
const hyp=Math.hypot,S=74,GAP=3.2,MAX=26;
/* 가장 가까운 길 한가운데 */
function snap(x,z){let b,m=1e9;for(let i=Math.min(I0,J0);i<=Math.max(I1,J1);i++){const n=nodeX(i),lo=i==1?-148:Z0,a=i<I0||i>I1?1e9:Math.abs(x-n)+Math.max(0,lo-z),c=Math.abs(z-n);if(a<m){m=a;b={ax:0,i,x:n,z:clamp(z,lo,Z1)}}if(i>=J0&&i<=J1&&c<m){m=c;b={ax:1,i,x:clamp(x,X0,X1),z:n}}}return b}
/* 강이 된 길 토막 */const wet=(x,z0,z1)=>x==-74&&z0!=z1&&Math.min(z0,z1)<-148;
const ends=p=>{const v=p.ax?p.x:p.z,j=clamp(Math.floor(v/S)+2,p.ax?I0:J0,(p.ax?I1:J1)-1);return[j,j+1].map(k=>p.ax?[k,p.i]:[p.i,k])};
/* 지나갈 점들. h는 차가 향한 쪽(뒤로 돌아가는 길은 되도록 피한다) */
export function route(ax,az,bx,bz,h=null){const d=hyp(bx-ax,bz-az);if(d<24||h==null&&d<48&&segHit(ax,az,bx,bz,1.2,1.2)>=1)return[[ax,az],[bx,bz]];
 const a=snap(ax,az),b=snap(bx,bz),out=[[a.x,a.z]];const back=(x,z)=>{if(h==null)return 0;const d=hyp(x-ax,z-az);return d>12&&(x-ax)*Math.sin(h)+(z-az)*Math.cos(h)<-.5*d?38:0};
 if(a.ax==b.ax&&a.i==b.i);
 else{let m=1e9,n;for(const p of ends(a))for(const q of ends(b)){const px=nodeX(p[0]),pz=nodeX(p[1]),qx=nodeX(q[0]),qz=nodeX(q[1]),L=Math.abs(px-a.x)+Math.abs(pz-a.z)+Math.abs(px-qx)+Math.abs(pz-qz)+Math.abs(qx-b.x)+Math.abs(qz-b.z)+back(px,pz)+(wet(px,pz,qz)&&wet(qx,pz,qz)?148:0);if(L<m-.01){m=L;n=[px,pz,qx,qz]}}
  const A=wet(n[2],n[1],n[3]),C=wet(n[0],n[1],n[3]);if(A&&C)out.push([n[0],n[1]],[0,n[1]],[0,n[3]],[n[2],n[3]]);else out.push([n[0],n[1]],a.ax&&!A||C?[n[2],n[1]]:[n[0],n[3]],[n[2],n[3]])}
 out.push([b.x,b.z]);
 /* 겹친 점과 곧은 길 중간 점을 뺀다 */
 const p=[];for(const q of out){const l=p[p.length-1];if(l&&hyp(l[0]-q[0],l[1]-q[1])<1)continue;const k=p[p.length-2];if(k&&Math.abs((l[0]-k[0])*(q[1]-l[1])-(l[1]-k[1])*(q[0]-l[0]))<.5&&(l[0]-k[0])*(q[0]-l[0])+(l[1]-k[1])*(q[1]-l[1])>0)p.pop();p.push(q)}
 /* 오른쪽 차로로 옮기고 모퉁이를 둥글린다 */
 const o=2.6,dir=i=>{const A=p[i],B=p[i+1],L=hyp(B[0]-A[0],B[1]-A[1]);return[(B[0]-A[0])/L,(B[1]-A[1])/L]},r=[];
 if(p.length<2)return[[ax,az],[bx,bz]];
 for(let i=0;i<p.length;i++){const u=i?dir(i-1):null,v=i<p.length-1?dir(i):null;let x=p[i][0],z=p[i][1];if(u&&v&&u[0]*v[0]+u[1]*v[1]<-.5){r.push([x-u[1]*o,z+u[0]*o],[x-v[1]*o,z+v[0]*o]);continue}for(const q of u&&v?[u,v]:[u||v]){x-=q[1]*o;z+=q[0]*o}
  if(u&&v){const c=5;for(const t of[0,.25,.5,.75,1]){const A=[x-u[0]*c,z-u[1]*c],B=[x+v[0]*c,z+v[1]*c],s=1-t;r.push([s*s*A[0]+2*s*t*x+t*t*B[0],s*s*A[1]+2*s*t*z+t*t*B[1]])}}else r.push([x,z])}
 if(hyp(r[0][0]-ax,r[0][1]-az)<9)r[0]=[ax,az];else r.unshift([ax,az]);r.push([bx,bz]);
 /* 이미 지나온 앞쪽 점은 뺀다 */
 while(r.length>2&&hyp(r[1][0]-ax,r[1][1]-az)<3)r.splice(1,1);return r}
export const pathLen=p=>{let L=0;for(let i=1;i<p.length;i++)L+=hyp(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return L};
export function along(p,s){for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],L=hyp(b[0]-a[0],b[1]-a[1]);if(s<=L||i==p.length-1){const t=L?clamp(s/L,0,1):0;return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),Math.atan2(b[0]-a[0],b[1]-a[1])]}s-=L}return[p[0][0],p[0][1],0]}

/* 바닥 화살표 */
const g=new THREE.BufferGeometry();{const w=.95,t=.5,d=.62,P=[[0,d],[w,-.1],[w,-.1-t],[0,d-t],[-w,-.1-t],[-w,-.1]];g.setAttribute('position',new THREE.Float32BufferAttribute(P.flatMap(([x,z])=>[x,0,z]),3));g.setIndex([0,3,1,1,3,2,0,5,3,5,4,3])}
const cm=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,uniforms:{t:time},vertexShader:'attribute float k;varying float a;uniform float t;void main(){vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);float d=-m.z;a=k*smoothstep(3.2,6.,d)*(.72+.28*sin(t*7.-k*0.-float(gl_InstanceID)*.9));gl_Position=projectionMatrix*m;}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(vec3(3.,1.25,.0),a);}'}),MAX);
const ks=new THREE.InstancedBufferAttribute(new Float32Array(MAX),1);g.setAttribute('k',ks);cm.frustumCulled=false;cm.renderOrder=3;cm.visible=false;scene.add(cm);
/* 머리 위 화살표 */
const sh=new THREE.Shape([[0,1],[.62,.28],[.27,.28],[.27,-.72],[-.27,-.72],[-.27,.28],[-.62,.28]].map(([x,y])=>new THREE.Vector2(x,y))),ag=new THREE.ExtrudeGeometry(sh,{depth:.14,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:2});ag.translate(0,0,-.1);ag.rotateX(PI/2);
const arrow=new THREE.Mesh(ag,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,vertexShader:'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 n;void main(){float l=.45+.75*max(dot(normalize(n),normalize(vec3(.35,.8,.5))),0.);gl_FragColor=vec4(vec3(1.5,.5,.0)*l,1.);}'}));arrow.renderOrder=20;arrow.frustumCulled=false;arrow.visible=false;scene.add(arrow);
const M=new THREE.Matrix4,q=new THREE.Quaternion,Y=new THREE.Vector3(0,1,0),V=new THREE.Vector3,s1=new THREE.Vector3(1,1,1);let yaw=0;
export function hideGuide(){cm.visible=arrow.visible=false}
export function showGuide(p,x,y,z,car,dt,land,cy=0){const L=pathLen(p),n0=car?5:2.4,ph=(time.value*3.4)%GAP;cm.visible=L>6;let k=0;for(let i=0;i<MAX+6&&k<MAX;i++){const s=(L%GAP)+i*GAP+ph-GAP;if(s<n0)continue;if(s>L-2.5)break;const[a,b,h]=along(p,s);M.compose(V.set(a,land(a,b)+.07,b),q.setFromAxisAngle(Y,h),s1);cm.setMatrixAt(k,M);ks.array[k]=clamp((s-n0)/3,0,1)*clamp((MAX*GAP*.92-s)/18,0,1)*.95;k++}cm.count=k;cm.instanceMatrix.needsUpdate=ks.needsUpdate=true;
 arrow.visible=L>5;if(!arrow.visible)return;const[ax,az]=along(p,Math.min(L,car?20:9)),w=Math.atan2(ax-x,az-z);yaw+=(((w-yaw+PI)%(2*PI)+2*PI)%(2*PI)-PI)*(1-Math.exp(-9*dt));arrow.position.set(x,y+(car?2.55:2.42)+Math.sin(time.value*4)*.05,z);arrow.rotation.set(0,yaw,0);arrow.rotateOnWorldAxis(V.set(-Math.cos(cy),0,Math.sin(cy)),.7);arrow.scale.setScalar(car?.6:.2)}

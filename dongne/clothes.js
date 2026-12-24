// 가게에 걸린 옷, 개어 놓은 옷, 마네킹, 신발. 모두 코드로 만든 입체 모양
import {THREE,std,PI} from './gfx.js';
const H=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)};
const PAL=['#27303c','#d8d0c0','#8a3b3b','#33566b','#eceae4','#5f6b4a','#b98a5a','#1d1f22','#d9a7a0','#7d8fa6','#c9a24a','#46566e'];
let mat;const M=()=>mat??=std({key:'cloth',vertexColors:true,roughness:.93,side:THREE.DoubleSide,glsl:{color:'diffuseColor.rgb*=.95+.08*vn(vec2(vW.x+vW.z,vW.y)*140.);'}});
export function wardrobe(t){const p=[],n=[],c=[],ix=[],C=new THREE.Color;
 /* 관: 고리 [x,y,z,가로,세로,주름] 를 이어 붙인다. m은 놓을 자리 */
 const tube=(m,L,k,seg=12,cap=0,sq=1)=>{const b=p.length/3,q=new THREE.Vector3,N=new THREE.Matrix3().setFromMatrix4(m);L.forEach(([x,y,z,a,d,f=0,sh=1],j)=>{C.set(k).multiplyScalar(sh);const A=L[Math.max(0,j-1)],Z=L[Math.min(L.length-1,j+1)],dy=(Z[1]-A[1])||1e-3,sl=-((Z[3]+Z[4])-(A[3]+A[4]))/2/dy;for(let i=0;i<=seg;i++){const w=i/seg*2*PI,U=Math.cos(w),V=Math.sin(w),u=Math.sign(U)*Math.abs(U)**sq,v=Math.sign(V)*Math.abs(V)**sq,r=1+f*Math.sin(w*5+j*.4+x*9);q.set(x+u*a*r,y,z+v*d*r).applyMatrix4(m);p.push(q.x,q.y,q.z);q.set(u/Math.max(a,.01),sl/Math.max((a+d)/2,.01),v/Math.max(d,.01)).normalize().applyMatrix3(N).normalize();n.push(q.x,q.y,q.z);const e=1-.55*f*(1-Math.sin(w*5+j*.4+x*9));c.push(C.r*e,C.g*e,C.b*e)}});for(let j=0;j<L.length-1;j++)for(let i=0;i<seg;i++){const s=b+j*(seg+1)+i;ix.push(s,s+1,s+seg+1,s+1,s+seg+2,s+seg+1)}if(cap){const j=L.length-1,s=b+j*(seg+1),e=p.length/3;q.set(0,1,0).applyMatrix3(N).normalize();for(let i=0;i<=seg;i++){const o=(s+i)*3;p.push(p[o],p[o+1],p[o+2]);n.push(q.x,q.y,q.z);c.push(c[o],c[o+1],c[o+2])}for(let i=1;i<seg-1;i++)ix.push(e,e+i,e+i+1)}};
 const at=(x,y,z,ry=0,rz=0,s=1)=>new THREE.Matrix4().compose(new THREE.Vector3(t.X+x,t.FY+y,t.RZ+z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,rz,'YXZ')),new THREE.Vector3(s,s,s));
 const S={
 /* 한 벌: 옷걸이 봉 높이가 y. ry 0이면 앞이 +z */
 hang(x,y,z,ry,i){const k=PAL[Math.floor(H(i)*PAL.length)],T=H(i+.3),m=at(x,y,z,ry,(H(i+.7)-.5)*.05),L=T<.55?.66+H(i)*.08:T<.8?1.02:.78,st='#8f9498';
  tube(m,[[0,.02,0,.004,.004],[0,-.09,0,.004,.004]],st,5);tube(m,[[0,-.085,0,.03,.006],[0,-.12,0,.17,.008],[0,-.128,0,.17,.004]],st,8);
  if(T<.8){tube(m,[[0,-.075,0,.062,.05,0,.8],[0,-.1,0,.085,.052],[0,-.125,0,.16,.05],[0,-.16,0,.205,.056],[0,-.28,0,.2,.062,.05],[0,-.42,0,.185,.058,.09],[0,-L*.8-.05,0,.2+(T>.55?.05:0),.062,.14],[0,-L-.05,0,.205+(T>.55?.08:0),.066,.17,.92]],k,16);
   const sl=T<.3?.5:T<.55?.24:.2;for(const e of[-1,1])tube(m,[[e*.185,-.135,0,.035,.045],[e*.225,-.19,.004,.05,.05],[e*.25,-.19-sl*.5,.012,.047,.045,.06],[e*.262,-.19-sl,.02,.042,.04,.05,.88]],k,9);
   if(T<.18)tube(m,[[0,-.13,.057,.012,.004],[0,-L-.04,.068,.012,.004]],'#e9e6de',6);else if(T<.42)tube(m,[[0,-.3,.004,.2,.066,.05],[0,-.37,.004,.196,.066,.06]],PAL[Math.floor(H(i+5)*PAL.length)],16)}
  else for(const e of[-1,1])tube(m,[[e*.085,-.11,0,.085,.03],[e*.088,-.3,0,.082,.036,.04],[e*.092,-.6,0,.07,.034,.05],[e*.095,-.92,0,.066,.032,.03,.9]],k,10)},
 /* 봉 하나: 가운데 자리, 봉이 뻗은 방향(z면 1), 길이 */
 rail(x,y,z,al,len,seed=0,ry0){const N=Math.floor(len/.125);for(let i=0;i<N;i++){const o=-len/2+(i+.5)*len/N+(H(seed+i*3)-.5)*.03,r=(ry0??(al?0:PI/2))+(H(seed+i)-.5)*.34;if(H(seed+i*7+2)<.07)continue;S.hang(x+(al?0:o),y,z+(al?o:0),r,seed+i*1.37)}},
 /* 벽에 앞모습이 보이게 건 옷 */
 face(x,y,z,ry,n,gap,seed){for(let i=0;i<n;i++){const o=(i-(n-1)/2)*gap;S.hang(x+Math.cos(ry)*o,y,z-Math.sin(ry)*o,ry,seed+i*2.11)}},
 /* 개어 쌓은 옷 */
 fold(x,y,z,k,seed){let h=y;for(let i=0;i<k;i++){const m=at(x+(H(seed+i)-.5)*.015,h,z+(H(seed+i*2)-.5)*.015,(H(seed+i*3)-.5)*.08),c=PAL[Math.floor(H(seed+i*.7)*PAL.length)];tube(m,[[0,.002,0,.145,.115],[0,.014,0,.158,.126],[0,.034,0,.156,.124],[0,.044,0,.14,.11]],c,24,1,.35);h+=.044}},
 shoe(x,y,z,ry,c){for(const e of[-1,1]){const m=at(x+Math.cos(ry)*e*.06,y,z-Math.sin(ry)*e*.06,ry);tube(m,[[0,0,0,.044,.135],[0,.022,0,.046,.138],[0,.024,0,.043,.132]],'#f1efe9',14,1);tube(m,[[0,.024,0,.042,.13],[0,.05,-.012,.04,.112],[0,.072,-.045,.036,.072],[0,.1,-.062,.032,.05,0,.85]],c,14)}},
 /* 마네킹 */
 dummy(x,y,z,ry,top,bot,i=0){const m=at(x,y,z,ry),sk='#e6ddd2';tube(m,[[0,0,0,.2,.2],[0,.02,0,.2,.2],[0,.021,0,.02,.02]],'#c9ccce',18);for(const e of[-1,1])tube(m,[[e*.1,.06,.02,.035,.05],[e*.1,.12,0,.04,.045]],sk,8),tube(m,[[e*.1,.1,0,.062,.07,.03],[e*.1,.45,.01,.068,.075,.02],[e*.095,.72,.005,.08,.09],[e*.07,.92,0,.095,.105]],bot,12);
  tube(m,[[0,.86,0,.175,.125,.06],[0,.98,0,.165,.118,.04],[0,1.12,0,.16,.11,.02],[0,1.3,0,.19,.122],[0,1.4,0,.185,.105],[0,1.455,0,.1,.07],[0,1.47,0,.062,.062]],top,16);for(const e of[-1,1]){tube(m,[[e*.175,1.4,0,.05,.055],[e*.225,1.32,0,.056,.058],[e*.25,1.12,.01,.05,.05,.04],[e*.262,.93,.045,.043,.043,.03]],top,10);tube(m,[[e*.262,.94,.045,.026,.028],[e*.266,.84,.06,.03,.02],[e*.266,.77,.065,.012,.012]],sk,8)}
  tube(m,[[0,1.45,0,.048,.05],[0,1.54,.005,.045,.05],[0,1.57,.015,.055,.068],[0,1.64,.02,.074,.092],[0,1.71,.012,.076,.096],[0,1.765,.003,.055,.07],[0,1.785,0,.01,.012]],sk,14);if(i)tube(m,[[0,.84,0,.182,.13],[0,.875,0,.182,.13]],'#3b2a20',16)},
 done(){const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);const m=new THREE.Mesh(g,M());m.frustumCulled=false;t.g.add(m);return m}};
 return S}

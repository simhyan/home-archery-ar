// 보트: 모양과 물 위에서의 움직임
import {THREE,scene,std,MOVING,PI,clamp,lerp,time} from './gfx.js';
import {twoPaint} from './bikes.js';
import {SEA,wave} from './geo.js';
const V=THREE.Vector3,K=h=>new THREE.Color(h);
export const BOAT={boat:{L:6.4,w:2.3,wb:2,h:1.5,max:23,acc:6.5,boat:1,open:1}};
const Z0=-3,Z1=3.4;
/* t: 뒤 0, 앞 1 */
const wid=t=>1.13*(1-Math.pow(clamp((t-.42)/.58,0,1),2.3)*.97)*(.93+.07*Math.min(1,t*5)),top=t=>.56+.36*t*t,chi=t=>.02+.42*Math.pow(clamp((t-.45)/.55,0,1),1.7),kee=t=>-.42+1.12*Math.pow(clamp((t-.5)/.5,0,1),2.6);
let G;
function geos(){if(G)return G;const lay={};const L=b=>lay[b]??={p:[],c:[],i:[]};
 const grid=(b,fn,nu,nv,c)=>{const q=L(b),s=q.p.length/3,k=K(c);for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){q.p.push(...fn(i/nu,j/nv));q.c.push(k.r,k.g,k.b)}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=s+j*(nu+1)+i;q.i.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1)}};
 const add=(b,g,c)=>{const q=L(b),s=q.p.length/3,k=K(c);q.p.push(...g.attributes.position.array);for(let i=0;i<g.attributes.position.count;i++)q.c.push(k.r,k.g,k.b);for(const i of g.index?g.index.array:g.attributes.position.array.keys())if(g.index||i<g.attributes.position.count)q.i.push(s+i)};
 const box=(b,x,y,z,w,h,d,c,rx=0)=>{const g=new THREE.BoxGeometry(w,h,d);g.rotateX(rx);g.translate(x,y,z);add(b,g.toNonIndexed(),c)},rod=(b,p,q,r,c,s=10)=>{const A=new V(...p),B=new V(...q),g=new THREE.CylinderGeometry(r,r,A.distanceTo(B),s);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),B.clone().sub(A).normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());add(b,g,c)};
 const z=t=>lerp(Z0,Z1,t),band=t=>lerp(chi(t),top(t),.62);
 for(const s of[1,-1]){const N=30,f=(a,b)=>s>0?(u,v)=>{const t=u;return[lerp(a(t)[0],b(t)[0],v),lerp(a(t)[1],b(t)[1],v),z(t)]}:(u,v)=>{const t=1-u;return[-lerp(a(t)[0],b(t)[0],v),lerp(a(t)[1],b(t)[1],v),z(t)]};const g=(b,A,B,c)=>grid(b,f(B,A),N,2,c);
  const ke=t=>[0,kee(t)],ch=t=>[wid(t)*.86,chi(t)],bd=t=>[wid(t)*.96,band(t)],tp=t=>[wid(t),top(t)],rm=t=>[Math.max(0,wid(t)-.13),top(t)+.035],fl=t=>[Math.max(0,wid(t)-.17),.1];
  g('h',ke,ch,'#f4f5f3');g('p',ch,bd,'#ffffff');g('h',bd,tp,'#fbfbf9');g('h',tp,rm,'#ffffff');
  /* 안벽: 뒤쪽 좌석칸만 */const N2=18,q=(u,v)=>{const t=(s>0?1-u:u)*.63,a=rm(t),b=fl(t);return[s*lerp(b[0],a[0],v),lerp(b[1],a[1],v),z(t)]};grid('h',q,N2,1,'#e7e3da');
  /* 바닥 반쪽(나무 결) */grid('w',(u,v)=>{const t=(s>0?1-u:u)*.63;return[s*fl(t)[0]*(1-v),.1,z(t)]},N2,1,'#b98a5a');
  /* 앞 덮개 */grid('h',(u,v)=>{const t=.63+.37*(s>0?1-u:u),a=rm(t);return[s*a[0]*(1-v),a[1]+.09*Math.sin(v*PI/2)*(1-(t-.63)/.37),z(t)]},14,3,'#fbfbf8');
  rod('m',[s*.95,.62,-1.9],[s*1.0,.8,-1.9],.014,'#d6dadd');rod('m',[s*1.0,.8,-1.9],[s*1.02,.82,-.6],.014,'#d6dadd');rod('m',[s*1.02,.82,-.6],[s*1.0,.66,-.55],.014,'#d6dadd');
  /* 뱃머리 난간 */const R=[];for(let i=0;i<=6;i++){const t=.68+.31*i/6;R.push([s*Math.max(.03,wid(t)-.1),top(t)+.34,z(t)])}for(let i=0;i<6;i++)rod('m',R[i],R[i+1],.014,'#d6dadd');for(const i of[0,2,4])rod('m',R[i],[R[i][0],R[i][1]-.32,R[i][2]],.012,'#d6dadd');
  /* 의자 */box('k',s*.46,.34,-.35,.56,.46,.5,'#f1ede4');box('w',s*.46,.62,-.36,.58,.12,.56,'#c7763b');box('w',s*.46,.92,-.66,.56,.56,.11,'#c7763b',-.14)}
 box('w',0,.42,-2.28,1.7,.13,.55,'#c7763b');box('k',0,.23,-2.28,1.66,.3,.5,'#f1ede4');
 /* 뒤판과 조종대 */{const w=wid(0);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,kee(0),Z0,-w*.86,chi(0),Z0,-w,top(0),Z0, 0,kee(0),Z0,-w,top(0),Z0,w,top(0),Z0, 0,kee(0),Z0,w,top(0),Z0,w*.86,chi(0),Z0],3));add('h',g,'#f4f5f3')}
 box('k',0,.5,.92,1.5,.56,.3,'#e7e3da');box('k',.46,.8,.78,.62,.2,.34,'#23282c',.5);for(const x of[.34,.58])rod('k',[x,.88,.7],[x,.9,.69],.06,'#e9eef0',16);
 {const g=new THREE.TorusGeometry(.17,.018,8,26);g.rotateX(-.55);g.translate(.46,.86,.1);add('k',g,'#1c1f22');rod('k',[.46,.86,.1],[.46,.72,.8],.02,'#1c1f22');rod('k',[.3,.86,.1],[.62,.86,.1],.012,'#1c1f22')}
 /* 뒤에 달린 엔진 */box('k',0,.72,-3.22,.42,.5,.52,'#23272b');box('k',0,1.0,-3.22,.36,.1,.46,'#2f3438');box('k',0,.2,-3.26,.16,.8,.24,'#4b5257');box('k',0,-.36,-3.3,.3,.03,.42,'#4b5257');rod('m',[0,-.5,-3.12],[0,-.5,-3.5],.065,'#7b8388');box('m',0,.72,-3.485,.3,.05,.01,'#d8dcde');
 /* 앞 유리 */const gl=new THREE.BufferGeometry();{const P=[],n=16;for(let i=0;i<n;i++){const q=k=>{const a=(k/n-.5)*2,x=a*.98,zz=1.16-.42*a*a;return[[x,.74+.0*a,zz],[x*.93,1.16-.07*a*a,zz-.3]]},[a,b]=q(i),[c,d]=q(i+1);P.push(...a,...c,...d,...a,...d,...b);rod('m',b,d,.013,'#d6dadd',6)}gl.setAttribute('position',new THREE.Float32BufferAttribute(P,3));gl.computeVertexNormals()}
 G={gl};for(const b in lay){const q=lay[b],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(q.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(q.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(q.p.length/3*2),2));g.setIndex(q.i);g.computeVertexNormals();G[b]=g}return G}
let M;const mats=()=>M??={h:std({key:'boH',vertexColors:true,clearcoat:.8,clearcoatRoughness:.12,roughness:.4,side:THREE.DoubleSide}),w:std({key:'boW',vertexColors:true,roughness:.62,side:THREE.DoubleSide,glsl:{color:'diffuseColor.rgb*=.86+.2*vn(vW.xz*9.);'}}),k:std({key:'boK',vertexColors:true,roughness:.5}),m:std({key:'boM',vertexColors:true,roughness:.2,metalness:.85}),gl:new THREE.MeshStandardMaterial({color:0x9fc4cf,transparent:true,opacity:.3,roughness:.05,metalness:.2,side:THREE.DoubleSide,depthWrite:false})};
/* 뒤로 퍼지는 물결 */
const wakeG=new THREE.PlaneGeometry(1,1,1,1);wakeG.rotateX(-PI/2);
const wakeM=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:time,k:{value:0}},vertexShader:'varying vec2 v;varying vec3 w;void main(){v=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
 fragmentShader:`varying vec2 v;varying vec3 w;uniform float t,k;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float y=1.-v.y,x=abs(v.x-.5)*2.,e=.16+.8*y;float arm=smoothstep(.13,.0,abs(x-e))*(1.-y),mid=smoothstep(.2+.3*y,.0,x)*(1.-smoothstep(.1,.85,y));float f=n(w.xz*2.2+t*.3)*.6+n(w.xz*6.-t*.5)*.4;float a=(arm*.8+mid*1.1)*smoothstep(.25,.62,f+.25*(1.-y))*k*smoothstep(0.,.04,y);gl_FragColor=vec4(vec3(1.5,1.6,1.62),min(a*1.35,.94));}`});
export function boatMesh(color){const q=geos(),m=mats(),g=new THREE.Group(),tilt=new THREE.Group(),body=new THREE.Group(),ps=[];g.add(tilt);tilt.add(body);for(const b of'hpwkm'){const o=new THREE.Mesh(q[b],m[b]||m.h);o.castShadow=o.receiveShadow=true;o.layers.enable(MOVING);if(b=='p')ps.push(o);body.add(o)}const gl=new THREE.Mesh(q.gl,m.gl);body.add(gl);
 const wk=new THREE.Mesh(wakeG,wakeM());wk.position.set(0,.04,-11);wk.scale.set(9,1,17);wk.renderOrder=2;wk.visible=false;g.add(wk);scene.add(g);
 const vis={g,tilt,body,wheels:[],R:{e:{w:2.3,zf:3.2,zr:-3.2,r:.3,wb:2,h:1.5,len:6.4}},lod:0,n:'boat',off:[],two:1,boat:1,ps,wk,wv:0};twoPaint(vis,color);return vis}
/* 앉는 자리: 왼쪽이 조종석 */
export const boatSeat=back=>[back?-.46:.46,-.2,-.42];
/* 떠서 흔들리기, 달리면 앞이 들리고 도는 쪽으로 눕는다 */
export function boatPose(c,dt,vf,far){const v=c.vis,g=c.g,T=time.value+c.id*1.7,k=clamp(Math.abs(vf)/16,0,1),d=(a,b,s)=>lerp(a,b,1-Math.exp(-s*dt));c.bh=d(c.bh??0,.2*k,3);const w=c.x>300&&wave(c.x,c.z,time.value),wh=w?w[0]*.8:0;const chop=k*.05*Math.sin(T*8.3);
 g.position.set(c.x,SEA+wh+.06+.055*Math.sin(T*1.3)+c.bh+chop,c.z);g.rotation.y=c.h;c.pit=d(c.pit,-.13*k*(vf>0?1:-.4)*(1.25-.45*k)+.012*Math.sin(T*1.1)+chop*.35,4);c.roll=d(c.roll,clamp(c.steer*vf*.017,-.3,.3)+.025*Math.sin(T*.9+1),4);v.tilt.rotation.x=c.pit;v.tilt.rotation.z=c.roll;
 v.wv=d(v.wv,vf>2?clamp((vf-2)/10,0,1):0,vf>2?2:1.2);const wm=v.wk.material;v.wk.visible=!!wm.uniforms&&v.wv>.02&&far<200;if(!v.wk.visible)return;v.wk.material.uniforms.k.value=v.wv;const L=9+v.wv*9;v.wk.scale.set(5+v.wv*4.5,1,L);v.wk.position.z=1.4-L/2;v.wk.position.y=SEA+.05-g.position.y}

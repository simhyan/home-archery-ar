// 언덕을 덮는 덤불·억새·어린 솔·풀 난 바위 (0.12.0)
// 네 가지를 코드로 만들어 처음 한 번 256칸 그림(빛깔, 면 방향)으로 찍고, 카메라를 보는 판으로 많이 세운다. 새 그림 파일은 없다
import * as THREE from 'three';
import {LM,LMF,LIT,bindLM,NZ} from './land.js';
const S=256,N=4,HW=1.1,HH=2.2;   // 한 칸 크기, 가지 수, 찍는 폭의 절반(m), 높이(m)
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
let sd=9;const rn=(a=1,b=0)=>b+((sd=sd*16807%2147483647)/2147483647)*(a-b);
const bag=()=>({P:[],N:[],C:[]});
// 세모 하나: 세 점, 면 방향, 빛깔(밑, 끝)
const tri=(B,a,b,c,n,c0,c1)=>{for(const[p,k]of[[a,c0],[b,c0],[c,c1]]){B.P.push(p.x,p.y,p.z);B.N.push(n.x,n.y,n.z);B.C.push(...k)}};
const mul=(c,k)=>c.map(v=>v*k);
// 휘어진 풀잎: 밑에서 끝까지 네 토막
function blade(B,x,z,h,a,bend,w,c0,c1){const d=V(Math.sin(a),0,Math.cos(a)),s=V(Math.cos(a),0,-Math.sin(a)),n=V(d.x*.5,.75,.45).normalize(),at=t=>V(x+d.x*bend*t*t,h*(t-.32*bend/h*t*t*t),z+d.z*bend*t*t);let p0=at(0),k0=mul(c0,.45);
  for(let i=1;i<=4;i++){const t=i/4,p1=at(t),q0=w*(1-(i-1)/4*.8),q1=w*(1-t*.98),k1=c0.map((v,j)=>v+(c1[j]-v)*t),A=p0.clone().addScaledVector(s,-q0),C=p0.clone().addScaledVector(s,q0),D=p1.clone().addScaledVector(s,-q1),E=p1.clone().addScaledVector(s,q1);tri(B,A,C,D,n,k0,k1);tri(B,C,E,D,n,k0,k1);p0=p1;k0=k1}return p0}
// 잎 한 장: 자리 p, 면 방향 n, 크기 w, 빛깔 c
function leaf(B,p,n,w,c){const a=rn(6.283),d=V(Math.sin(a),rn(.7,-.4),Math.cos(a)).normalize(),t=V().crossVectors(d,n).normalize();tri(B,p.clone().addScaledVector(t,-w*.5),p.clone().addScaledVector(t,w*.5),p.clone().addScaledVector(d,w*1.7),n,mul(c,.70),c)}
// 덤불: 땅에서부터 솟은 덩이 여럿. 겉에 잎을 붙이고 속과 밑은 어둡게, 볕 드는 위쪽은 누르스름하게
function bush(B){const L=[];for(let i=0;i<11;i++){const u=i/10*2-1,R=rn(.40,.24);L.push([u*rn(.72,.55),R*rn(1.0,.55)+(1-u*u)*rn(.46,.10),rn(.28,-.28),R])}
  for(const[X,Y,Z,R]of L)for(let i=0;i<360;i++){const u=rn(1,-.75),f=rn(6.283),q=Math.sqrt(1-u*u),n=V(q*Math.sin(f),u,q*Math.cos(f)),e=R*(1+.26*(rn()*rn())-.30*rn()),p=V(X+n.x*e,Y+n.y*e,Z+n.z*e);if(p.y<.01)continue;
    const h=Math.min(1,p.y/.85),k=(.46+.54*h)*(.58+.42*Math.min(1,e/R))*rn(1.22,.76),y=rn();leaf(B,p,n,rn(.066,.034),[(.138+.060*y*h)*k,.186*k,.062*k])}
  for(let i=0;i<14;i++){const a=rn(1.2,-1.2);blade(B,rn(.6,-.6),rn(.3),rn(1.12,.80),a,rn(.24,.05),.0065,[.10,.085,.040],[.26,.25,.09])}
  for(let i=0;i<70;i++)blade(B,rn(.95,-.95),rn(.45,.1),rn(.34,.12),rn(6.283),rn(.20,.04),.010,[.13,.14,.05],[.34,.32,.13])}
// 억새: 좁은 밑동에서 부채처럼 휘어 퍼진 잎과 은빛 이삭
function reed(B){for(let i=0;i<250;i++){const u=Math.sqrt(rn())*(rn()<.5?-1:1),a=Math.asin(u)+(rn()<.5?Math.PI-2*Math.asin(u):0),r=rn(.16)*Math.abs(u),h=rn(1.45,.55)*(1-.34*Math.abs(u)),o=rn();blade(B,Math.sin(a)*r,Math.cos(a)*r,h,a,h*rn(1.05,.42),rn(.0185,.0105),mul([.100,.108,.040],rn(1.2,.7)),mul(o<.45?[.36,.31,.14]:[.23,.28,.095],rn(1.2,.72)))}
  for(let i=0;i<22;i++){const a=rn(6.283),h=rn(1.80,1.25),e=blade(B,Math.sin(a)*.05,Math.cos(a)*.05,h,a,rn(.62,.12),.0090,[.20,.17,.075],[.42,.35,.19]),k=rn(1.1,.82);for(let j=0;j<64;j++){const t=j/64,l=rn(.115,.055)*(1-t*.55),b=a+rn(1.7,-1.7),p=V(e.x+Math.sin(a)*t*.10,e.y+.06-t*.33,e.z+Math.cos(a)*t*.10),d=V(Math.sin(b)*.75,-.40+rn(.55,-.2),Math.cos(b)*.75).normalize();tri(B,p.clone().add(V(-.0085,0,0)),p.clone().add(V(.0085,0,0)),p.clone().addScaledVector(d,l),V(d.x*.5,.6,.6).normalize(),mul([.42,.35,.24],k),mul([.66,.58,.44],k))}}}
// 어린 솔: 고르지 않은 가지 끝마다 바늘잎 뭉치
function pine(B){const bx=y=>.07*Math.sin(y*1.9)+.03*Math.sin(y*4.3);for(let i=0;i<10;i++){const y=i*.185,w=.030-i*.0024;for(const e of[0,1])tri(B,V(bx(y)-w,y,0),V(bx(y)+w,y,0),V(bx(y+.20)+(e?w:-w)*.9,y+.20,0),V(e?.4:-.4,.2,1).normalize(),[.110,.070,.045],[.135,.086,.054])}
  const tuft=(c,r,k)=>{for(let j=0;j<46;j++){const f=rn(6.283),u=rn(1,-.35),q=Math.sqrt(Math.max(0,1-u*u)),n=V(Math.sin(f)*q,u,Math.cos(f)*q),g=k*(.55+.45*Math.max(0,u))*rn(1.2,.75);tri(B,c.clone().add(V(-.0085,0,0)),c.clone().add(V(.0085,0,0)),c.clone().addScaledVector(n,r*rn(1.15,.70)),V(n.x*.8,.35+n.y*.6,.35+n.z*.5).normalize(),mul([.062,.082,.030],g),mul([.135,.172,.058],g))}};
  for(let w=0;w<7;w++){const y=.34+w*.225,nb=w>5?3:6;for(let i=0;i<nb;i++){const a=i/nb*6.283+w*2.1+rn(.5,-.5),l=(.86*(1-w/8.2)+.05)*rn(1.12,.52),rise=rn(.42,.10);for(let q=0;q<5;q++){const t=.24+.19*q,c=V(bx(y)+Math.sin(a)*l*t,y+l*t*rise+rn(.03,-.03),Math.cos(a)*l*t);tuft(c,.105+.035*t,(.48+.52*t)*(.62+.38*y/1.8))}}}
  tuft(V(bx(1.86),1.88,0),.15,1.05);tuft(V(bx(1.75),1.74,0),.14,1)}
// 풀 난 바위: 둥글게 닳은 면
function rock(B){for(const[X,Z,R,Y]of[[-.18,0,.54,.46],[.44,.14,.34,.28]]){const g=new THREE.IcosahedronGeometry(1,5),p=g.attributes.position,f=(x,y,z)=>1+.18*Math.sin(x*3.1+Y*9+1)*Math.sin(z*2.7+y*2)+.10*Math.sin(x*6.3+y*5+R*20)+.045*Math.sin(z*13+x*11)*Math.sin(y*12),P=(x,y,z)=>{const e=f(x,y,z);return V(X+x*e*R,Y*.52+y*e*Y,Z+z*e*R)},N=(x,y,z)=>{const n=V(x,y,z),t=V().crossVectors(n,Math.abs(y)<.9?V(0,1,0):V(1,0,0)).normalize(),b=V().crossVectors(n,t),q=.05,A=n.clone().addScaledVector(t,q).normalize(),C=n.clone().addScaledVector(b,q).normalize(),o=P(x,y,z);return V().crossVectors(P(A.x,A.y,A.z).sub(o),P(C.x,C.y,C.z).sub(o)).normalize()};
    for(let i=0;i<p.count;i+=3){const v=[],n=[],c=[];for(let k=0;k<3;k++){const x=p.getX(i+k),y=p.getY(i+k),z=p.getZ(i+k),q=P(x,y,z),m=N(x,y,z);if(m.dot(V(x,y,z))<0)m.negate();v.push(q);n.push(m);const e=(.40+.60*Math.min(1,Math.max(0,q.y)/.38))*(.84+.30*Math.sin(q.x*31+q.y*47)*Math.sin(q.y*23+q.x*9)),g_=Math.min(1,Math.max(0,m.y-.55)*2.4*(.5+.5*Math.sin(q.x*17+q.z*13)));c.push([.300*(1-g_*.50)*e,.272*(1-g_*.22)*e,.222*(1-g_*.66)*e])}
      for(let k=0;k<3;k++){B.P.push(v[k].x,v[k].y,v[k].z);B.N.push(n[k].x,n[k].y,n[k].z);B.C.push(...c[k])}}}
  for(let i=0;i<150;i++){const a=rn(6.283),r=rn(.82,.42);blade(B,Math.sin(a)*r,Math.cos(a)*r*.5+.2,rn(.44,.16),a,rn(.24,.05),.010,mul([.125,.125,.048],rn(1.2,.8)),mul([.36,.34,.15],rn(1.2,.7)))}}

// 네 가지를 한 장(1024x256)에 찍는다. 돌려주는 값은 [빛깔 그림, 면 방향 그림]
export function bakeBrush(r){sd=9;const mk=()=>new THREE.WebGLRenderTarget(S*N,S,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,colorSpace:THREE.NoColorSpace}),A=mk(),D=mk(),sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-HW,HW,HH,0,-20,20);
  const M=n=>new THREE.ShaderMaterial({side:2,vertexColors:true,vertexShader:'varying vec3 c,n;void main(){c=color;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 c,n;void main(){gl_FragColor=vec4(${n?'normalize(n)*.5+.5':'sqrt(c)'},1.);}`}),ms=[M(0),M(1)];
  const gs=[bush,reed,pine,rock].map(f=>{const B=bag();f(B);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(B.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(B.N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(B.C,3));return g});
  const o0=r.getRenderTarget(),cc=new THREE.Color(),ca=r.getClearAlpha(),ac=r.autoClear;r.getClearColor(cc);r.autoClear=false;
  [A,D].forEach((t,k)=>{r.setRenderTarget(t);r.setClearColor(0,0);r.clear();gs.forEach((g,i)=>{sc.clear();const m=new THREE.Mesh(g,ms[k]);m.frustumCulled=false;sc.add(m);t.viewport.set(i*S,0,S,S);t.scissor.set(i*S,0,S,S);t.scissorTest=true;r.setRenderTarget(t);r.render(sc,cam)});t.viewport.set(0,0,S*N,S);t.scissorTest=false});
  r.setRenderTarget(o0);r.setClearColor(cc,ca);r.autoClear=ac;gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());return[A.texture,D.texture]}

// 땅 셰이더의 잡음 vn 과 똑같은 값(land.js 의 NZ 그림을 그대로 읽는다). 그래서 덤불이 땅의 짙은 풀 얼룩 위에 정확히 선다
const vn=(()=>{let t=null;return(x,y)=>{if(!t){const d=NZ.value.image.data;t=Float32Array.from(d,v=>THREE.DataUtils.fromHalfFloat(v))}const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const a=(j&255)*256,b=((j+1)&255)*256,p=i&255,q=(i+1)&255;return(t[a+p]*(1-f)+t[a+q]*f)*(1-g)+(t[b+p]*(1-f)+t[b+q]*f)*g}})();
// field.js 땅 셰이더의 bs(짙은 풀 얼룩)와 같은 값(0~1 로 펴기 전)
const dark=(x,z)=>vn(x*.85+3,z*.85+3)*.55+vn(x*2.1,z*2.1)*.30+vn(x*5.3,z*5.3)*.15;
// 심을 자리: [x,y,z,크기,가지(0 덤불, 1 억새, 2 어린 솔, 3 바위)]. H 땅 높이, ns 얼룩 잡음, r 난수, n 개수, C 전장, walls 는 집과 울타리 [x,z,반너비,반깊이,돌린 각]
export function brushSpots(H,ns,r,n,C,walls){const l=[],X0=C.canyon?40:27,hit=(x,z)=>{for(const[a,b,w,d,t=0]of walls){const u=x-a,v=z-b,c=Math.cos(t),s=Math.sin(t);if(Math.abs(u*c-v*s)<w+.8&&Math.abs(u*s+v*c)<d+.8)return true}return false};
  let k=0;while(l.length<n&&k++<n*14){
    // 자리 뽑기: 옆 언덕(가까울수록 자주) 셋에 둘, 적진 뒤 언덕 셋에 하나
    let x,z;if(r()<.68){x=(r()<.5?-1:1)*(X0+Math.pow(r(),1.7)*88);z=-40+r()*150}else{x=(r()-.5)*170;z=67+Math.pow(r(),1.25)*78}
    if((x>0?C.seaE:C.seaW)&&Math.abs(x)>49||z<-33&&(Math.abs(x)<62||C.gate)||C.river&&z<-30)continue;
    const y=H(x,z);if(y<-.9&&(C.seaE||C.seaW||C.river||C.canyon))continue;const gx=H(x+.6,z)-H(x-.6,z),gz=H(x,z+.6)-H(x,z-.6),ny=1.2/Math.sqrt(1.44+gx*gx+gz*gz);if(ny<.72)continue;
    const D=dark(x,z),M=ns(x*.045+31,z*.045);let t,s;
    if(C.paddy&&Math.abs(x)>31&&ny>.985){   // 논: 둑 위에만 풀 포기
      const px=x/13-Math.floor(x/13)-.5,pz=(z+3)/9-Math.floor((z+3)/9)-.5,bank=Math.max(Math.abs(px)*13-6.1,Math.abs(pz)*9-4.1);if(bank<-.15)continue;t=1;s=.26+.24*r()}
    else if(M>.60){if(D<.44)continue;t=r()<.86?1:0;s=t?.50+.42*r():.62+.5*r()}           // 억새밭
    else if(D>.545){t=r()<.80?0:r()<.5?2:3;s=t===0?.62+.72*r()*r()+.12*r():t===2?.70+.75*r():.45+.75*r()}   // 짙은 얼룩: 덤불, 어린 솔, 바위
    else{if(r()>.34)continue;t=1;s=.22+.24*r()}                                                    // 나머지: 낮은 풀 포기
    const A=Math.abs(x),pit=z>-33&&z<60;if(pit&&A<46){if(t>1||A<34&&t===0)continue;if(t===0){if(r()<.45)continue;s=Math.min(s,.74)}else s=Math.min(s,A<34?.42:.62)}   // 사람이 걷는 곳에는 작은 것만
    if(hit(x,z))continue;l.push([x,y-.05,z,s,t]);
    // 덤불 곁에는 작은 것이 한둘 더 난다
    if(t===0&&r()<.55){const a=r()*6.283,q=s*(.7+.5*r()),u=x+Math.sin(a)*q,v=z+Math.cos(a)*q;if(!hit(u,v))l.push([u,H(u,v)-.05,v,s*(.45+.35*r()),r()<.6?0:1])}}
  return l}
// 밑동 그늘: field.js 의 나무 밑 그늘 그림(tsC, 빨강 칸, 400m, 가운데 (0,55))에 옅게 더한다
export function brushShade(tsC,l){const c=tsC.getContext('2d'),k=1024/400;c.save();c.globalCompositeOperation='lighten';for(const[x,,z,s,t]of l){const R=(t===0?1.25:t===3?1.0:t===2?.95:.75)*s*k,X=(x/400+.5)*1024,Y=((z-55)/400+.5)*1024;if(R<.7)continue;const g=c.createRadialGradient(X,Y,0,X,Y,R+.8);g.addColorStop(0,t===1?'#5a0000':'#960000');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(X-R-1,Y-R-1,2*R+2,2*R+2)}c.restore()}

export function plantBrush(g,[A,D],l,C){const q=new THREE.InstancedBufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute([-HW,0,0,HW,0,0,-HW,HH,0,HW,HH,0],3));q.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));q.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));q.setIndex([0,1,2,2,1,3]);
  const P=new Float32Array(l.length*4),K=new Float32Array(l.length*4);l.forEach((t,i)=>{P.set([t[0],t[1],t[2],t[3]],i*4);K.set([t[4],(i*7)%2?1:-1,.80+((i*37)%50)/100,((i*53)%40)/100],i*4)});q.setAttribute('iP',new THREE.InstancedBufferAttribute(P,4));q.setAttribute('iK',new THREE.InstancedBufferAttribute(K,4));q.instanceCount=l.length;
  const m=new THREE.MeshStandardMaterial({roughness:1,side:2,alphaToCoverage:true});m.onBeforeCompile=s=>{bindLM(s);s.uniforms.tA={value:A};s.uniforms.tB={value:D};s.uniforms.uTm=LM.t;
    s.vertexShader='attribute vec4 iP,iK;uniform float uTm;varying vec2 vC;varying vec4 vK;varying float vLy;varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed;{vec2 d=cameraPosition.xz-iP.xz;float nr=smoothstep(1.2,3.6,length(d));d=normalize(d);vec2 e=vec2(d.y,-d.x);float hy=position.y/${HH.toFixed(1)},wd=(sin(uTm*1.5+iP.x*.35+iP.z*.22)*.055+.02)*hy*hy*(iK.x<.5?.5:iK.x<1.5?1.6:iK.x<2.5?.35:.3),px=position.x*iP.w+wd;
px*=nr;
transformed=iP.xyz+vec3(e.x*px,position.y*iP.w*nr*(.86+.30*fract(iP.x*7.13)),e.y*px);vK=iK;vLy=hy;vW=iP.xyz;vC=vec2((iK.x+.004+.992*(iK.y>0.?uv.x:1.-uv.x))/${N}.,uv.y);}`);
    s.fragmentShader='uniform sampler2D tA,tB;varying vec2 vC;varying vec4 vK;varying float vLy;varying vec3 vW;\n'+LMF+s.fragmentShader.replace('#include <map_fragment>',`vec4 t=texture2D(tA,vC);float ta=t.a;{vec2 dx=dFdx(vC*vec2(${S*N}.,${S}.)),dy=dFdy(vC*vec2(${S*N}.,${S}.));ta*=1.+(vK.x>.5&&vK.x<1.5?.42:.28)*max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));}
if(ta<.22)discard;diffuseColor.a=clamp((ta-.42)/max(fwidth(ta),.02)+.5,0.,1.);if(diffuseColor.a<.02)discard;t.rgb/=max(t.a,.08);vec4 nb=texture2D(tB,vC);nb.rgb/=max(nb.a,.08);
diffuseColor.rgb=t.rgb*t.rgb*vK.z*(vK.x>.5&&vK.x<1.5?mix(vec3(.66,.69,.72),vec3(.80,.74,.66),vK.w*2.):mix(vec3(1.18),vec3(1.48,1.23,.88),vK.w*1.4))*${C.night?'.75':C.cover>.4?'vec3(.92,1.06,.86)':'vec3(1.12,1.,.88)'};${C.snow?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.78,.90),smoothstep(.30,.72,(nb.g-.5)*2.)*.75);':''}`)
      .replace('#include <normal_fragment_begin>','vec3 normal=nb.rgb*2.-1.;normal.x*=vK.y;normal=normalize(normal+vec3(0.,.15,.2));vec3 nonPerturbedNormal=normal;').replace('#include <normal_fragment_maps>','')
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor=vec3(0.);material.specularF90=0.;').replace('#include <lights_fragment_end>',LIT()+'\n{float s=smoothstep(.0,.30,vLy);reflectedLight.directDiffuse*=.55+.45*s;reflectedLight.indirectDiffuse*=.62+.38*s;}')};
  const o=new THREE.Mesh(q,m);o.frustumCulled=false;g.add(o);return o}

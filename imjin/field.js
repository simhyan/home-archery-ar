// 전장: 성문 앞 벌판. 북쪽(-z)은 조선 성벽, 남쪽(+z)은 왜군 진영, 양옆은 바위 절벽
import * as THREE from 'three';
export const R={x:44,n:-33,s:58};          // 움직일 수 있는 자리
export const SUN=new THREE.Vector3(-.80,.46,.44).normalize();
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
export const rng=s=>()=>(s=s*16807%2147483647)/2147483647;
const hs=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
export const ns=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return(hs(i,j)*(1-f)+hs(i+1,j)*f)*(1-g)+(hs(i,j+1)*(1-f)+hs(i+1,j+1)*f)*g};
const fbm=(x,y)=>ns(x,y)*.5+ns(x*2.1+7,y*2.1)*.27+ns(x*4.3,y*4.3+3)*.15+ns(x*8.7,y*8.7)*.08;
// 땅 높이. 가운데 길은 낮고 평평하다
export const H=(x,z)=>{const road=Math.exp(-((x-Math.sin(z*.045)*5)**2)/90);return(fbm(x*.045+3,z*.045)-.45)*2.6*(1-road*.75)*ss(-40,-22,z)+(ns(x*.35,z*.35)-.5)*.16+ss(40,60,Math.abs(x))*3.2};
const L=new THREE.TextureLoader();
export const tex=(n,rep=1,srgb=1)=>new Promise(ok=>L.load(`a/${n}.webp?v=${VER}`,t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}t.anisotropy=8;ok(t)},0,()=>ok(null)));
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const world=(s,body,extra='')=>{s.vertexShader='varying vec3 vW,vNw;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {vec4 q=vec4(transformed,1.);vec3 nn=normal;
 #ifdef USE_INSTANCING
 q=instanceMatrix*q;nn=mat3(instanceMatrix)*nn;
 #endif
 vW=(modelMatrix*q).xyz;vNw=normalize(mat3(modelMatrix)*nn);}`);s.fragmentShader='varying vec3 vW,vNw;\n'+NOISE+extra+'\n'+s.fragmentShader.replace('#include <map_fragment>',body)};
export async function makeField(scene,hi){
  const T={},names=['ground','groundn','rock','rockn','wall','walln','sky','gate','flags','grass','wood'];await Promise.all(names.map(async n=>{T[n]=await tex('f_'+n,!['sky','gate','flags','grass'].includes(n),!n.endsWith('n'))}));
  const g=new THREE.Group(),upd=[],r=rng(11);scene.add(g);
  // ── 땅
  {const n=hi?190:120,geo=new THREE.PlaneGeometry(190,190,n,n).rotateX(-Math.PI/2),p=geo.attributes.position;for(let i=0;i<p.count;i++){p.setZ(i,p.getZ(i)+10);p.setY(i,H(p.getX(i),p.getZ(i)))}geo.computeVertexNormals();
    const m=new THREE.MeshStandardMaterial({map:T.ground,normalMap:T.groundn,roughness:.95,normalScale:new THREE.Vector2(1.3,1.3)});const uv=geo.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/5.5,p.getZ(i)/5.5);
    m.onBeforeCompile=s=>world(s,`vec2 q=vW.xz;float a=vn(q*.07),b=vn(q*.23+9.),c=vn(q*1.7);
      vec3 t1=texture2D(map,vMapUv).rgb,t2=texture2D(map,vMapUv.yx*.37+.31).rgb;vec3 col=mix(t1,t2,smoothstep(.35,.65,vn(q*.19+3.)));
      float road=exp(-pow(q.x-sin(q.y*.045)*5.,2.)/60.);col*=mix(.80,1.14,a)*mix(.86,1.1,b);col=mix(col,col*vec3(1.13,1.0,.84),road*.7);
      float gr=smoothstep(.50,.72,vn(q*.11+21.)+.14*c)*(1.-road);col=mix(col,vec3(.235,.215,.10)*(.55+.9*c),gr*.55);
      float wet=smoothstep(.70,.80,vn(q*.16+40.));col*=1.-.36*wet;
      float ash=smoothstep(.76,.84,vn(q*.13+70.));col=mix(col,vec3(.07,.06,.055),ash*.55);
      col=mix(vec3(dot(col,vec3(.33))),col,.80);diffuseColor.rgb*=col;`);
    const o=new THREE.Mesh(geo,m);o.receiveShadow=true;g.add(o)}
  // ── 바위(절벽과 흩어진 돌): 세 방향에서 그림을 비춘다
  const rockM=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.92});
  rockM.onBeforeCompile=s=>{s.uniforms.uR={value:T.rock};s.uniforms.uRn={value:T.rockn};world(s,`vec3 w=pow(abs(vNw),vec3(4.));w/=w.x+w.y+w.z;float k=.16;
      vec3 c=texture2D(uR,vW.zy*k).rgb*w.x+texture2D(uR,vW.xz*k).rgb*w.y+texture2D(uR,vW.xy*k).rgb*w.z;vec3 c2=texture2D(uR,vW.zy*.045).rgb*w.x+texture2D(uR,vW.xz*.045).rgb*w.y+texture2D(uR,vW.xy*.045).rgb*w.z;
      float l=dot(c,vec3(.33))*.55+dot(c2,vec3(.33))*.6;vec3 col=mix(vec3(.20,.145,.10),vec3(.74,.57,.37),smoothstep(.12,.62,l));float cr=vn(vec2((vW.x+vW.z)*.22,vW.y*.16))*.6+vn(vec2((vW.x-vW.z)*.7,vW.y*.5))*.4;col*=mix(.50,1.15,smoothstep(.25,.62,cr))*(.72+.5*vn(vec2(vW.x+vW.z,vW.y*3.)*.12));
      col=mix(col,vec3(.17,.16,.075),smoothstep(.62,.9,vNw.y)*.55*vn(vW.xz*.6));diffuseColor.rgb*=col;`,'uniform sampler2D uR,uRn;');
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`{vec3 e=(texture2D(uRn,abs(vNw.x)>abs(vNw.z)?vW.zy*.16:vW.xy*.16).xyz*2.-1.);vec3 e2=(texture2D(uRn,abs(vNw.x)>abs(vNw.z)?vW.zy*.04:vW.xy*.04).xyz*2.-1.);e=e*.9+e2*1.1;vec3 fn=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(fn,vNw)<0.)fn=-fn;vec3 nw=normalize(mix(vNw,fn,.7)+vec3(e.x*(1.-abs(vNw.x)),e.y,e.x*abs(vNw.x)));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}`)};
  {// 절벽 띠
    const cliff=(pts,h,seed)=>{const U=hi?150:80,V=hi?22:12,P=[],I=[],c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],0,p[1])));
      for(let i=0;i<=U;i++){const t=i/U,q=c.getPointAt(t),d=c.getTangentAt(t),nx=-d.z,nz=d.x;for(let j=0;j<=V;j++){const v=j/V,hh=h*(.62+.6*ns(t*9+seed,1.5)+.18*ns(t*31+seed,4)),y=v*hh-1.5;
          const ledge=(Math.floor(v*4+ns(t*14,seed)*1.6)/4)*5.5,rug=(fbm(t*26+seed,v*3.4)-.5)*7.5+(Math.abs(ns(t*44+seed,v*2.2)-.5)*-5.),o=-ledge-v*2.5+rug*(.35+.65*Math.sin(Math.min(1,v*1.2)*Math.PI*.8))-(j===V?9:0);P.push(q.x-nx*o*-1,y,q.z-nz*o*-1)}}
      for(let i=0;i<U;i++)for(let j=0;j<V;j++){const a=i*(V+1)+j,b=a+V+1;I.push(a,a+1,b,b,a+1,b+1)}
      let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setIndex(I);geo.computeVertexNormals();const o=new THREE.Mesh(geo,rockM);rockM.side=2;o.castShadow=false;o.receiveShadow=true;g.add(o)};
    cliff([[-50,-60],[-51,-34],[-55,-8],[-53,18],[-57,44],[-50,70],[-34,92],[-22,112]],19,3);cliff([[24,112],[37,92],[52,70],[57,44],[53,18],[56,-8],[51,-34],[50,-60]],16,40)}
  const rockGeo=k=>{const q=new THREE.IcosahedronGeometry(1,hi?3:2),p=q.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const f=.72+.55*ns(v.x*1.7+k*5,v.y*1.7+v.z*2.1)+.16*ns(v.x*5+k,v.z*5+v.y*4);v.multiplyScalar(f);v.y=Math.max(v.y*.72,-.3);p.setXYZ(i,v.x,v.y,v.z)}q.computeVertexNormals();return q};
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const inst=(geo,mat,list,cast=true)=>{const o=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((l,i)=>o.setMatrixAt(i,M.compose(V(l[0],l[1],l[2]),Q.setFromEuler(E.set(l[4]||0,l[3]||0,l[5]||0,'YXZ')),V(l[6]??1,l[7]??l[6]??1,l[8]??l[6]??1))));o.castShadow=cast;o.receiveShadow=true;g.add(o);return o};
  for(let k=0;k<3;k++){const l=[];for(let i=0;i<26;i++){const side=r()<.7,x=side?(r()<.5?-1:1)*(36+r()*14):(r()-.5)*70,z=-30+r()*105,s=side?.8+r()*r()*3.4:.15+r()*.4;l.push([x,H(x,z)-.1*s,z,r()*6.3,0,0,s,s*(.7+r()*.6),s])}inst(rockGeo(k),rockM,l)}
  // ── 성벽과 성문
  const wallM=new THREE.MeshStandardMaterial({map:T.wall,normalMap:T.walln,roughness:.9,color:'#e9dcc6'});const ubox=(w,h,d,s=5)=>{const b=new THREE.BoxGeometry(w,h,d),u=b.attributes.uv,S=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let i=0;i<24;i++){const q=S[i>>2];u.setXY(i,u.getX(i)*q[0]/s,u.getY(i)*q[1]/s)}return b};
  const add=(geo,mat,x,y,z,ry=0,c=true)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=c;o.receiveShadow=true;g.add(o);return o};
  const WZ=-39;for(const s of[-1,1]){add(ubox(44,8.4,5),wallM,s*35.9,2.75,WZ-2.35);const cap=new THREE.MeshStandardMaterial({color:'#6b6256',roughness:.9});add(ubox(44,.3,5.6),cap,s*35.9,7.0,WZ-2.4);
    const l=[];for(let i=0;i<20;i++)l.push([s*(15+i*2.18),7.75,WZ-.2,0]);inst(ubox(1.7,1.5,.7),wallM,l);inst(new THREE.BoxGeometry(1.9,.18,.95),cap,l.map(q=>[q[0],8.52,q[2],0]))}
  if(T.gate){// 가운데 문루: 그림을 높이마다 앞뒤로 접어 처마가 튀어나오고 지붕이 뒤로 눕게 한다
    const W=28,HH=15.75,Z=[[0,0],[.478,0],[.479,-1.7],[.565,-1.7],[.566,.7],[.72,-2.4],[.805,-2.4],[.806,-.1],[.985,-3.4],[1,-3.4]],P=[],U=[],I=[];for(const[v,z]of Z)for(const u of[0,1]){P.push((u-.5)*W,v*HH-.55,z);U.push(u,v)}for(let i=0;i<Z.length-1;i++){const q=i*2;I.push(q,q+1,q+2,q+2,q+1,q+3)}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));q.setIndex(I);q.computeVertexNormals();add(q,new THREE.MeshStandardMaterial({map:T.gate,alphaTest:.5,roughness:.85,side:2}),0,0,WZ+.15);add(ubox(27.6,7,4.6),wallM,0,3.2,WZ-2.4)}
  // ── 나무 물건: 목책, 진영 울타리, 부서진 수레
  const wood=new THREE.MeshStandardMaterial({map:T.wood,color:'#a98a68',roughness:.95});
  {const st=new THREE.CylinderGeometry(.075,.10,2.3,6);{const p=st.attributes.position;}const tip=new THREE.ConeGeometry(.078,.4,6).translate(0,1.34,0),l=[],bar=[];
    for(let k=0;k<13;k++){const x=(r()<.5?-1:1)*(7+r()*32),z=-20+r()*70,a=(r()-.5)*.8,y=H(x,z);for(let i=0;i<5;i++){const o=(i-2)*.55;l.push([x+Math.cos(a)*o,y+.72,z-Math.sin(a)*o,a,.62*(i%2?1:-1)])}bar.push([x,y+.75,z,a,0,Math.PI/2,1,1.35,1])}
    inst(st,wood,l);inst(tip,wood,l);inst(st,wood,bar);
    const f=[];for(let i=0;i<84;i++){const x=-42+i*1.0;if(Math.abs(x)<5.5)continue;const z=66+Math.sin(i*.3)*1.2;f.push([x,H(x,z)+1.5,z,r()*6,(r()-.5)*.08,(r()-.5)*.08,1.5,1.75,1.5])}inst(st,wood,f);inst(tip,wood,f.map(q=>[...q]));
    for(const x of[-6,6]){const o=add(new THREE.CylinderGeometry(.28,.34,8.5,8),wood,x,3.6,66);}add(new THREE.CylinderGeometry(.24,.24,14,8).rotateZ(Math.PI/2),wood,0,7.2,66)}
  // 왜군 천막
  const tent=new THREE.MeshStandardMaterial({color:'#b9a98c',roughness:1,side:2});for(let i=0;i<9;i++){const x=(i<5?-1:1)*(11+(i%5)*7.5),z=75+r()*8,q=new THREE.ConeGeometry(3.6+r(),3.4,4,1,true).rotateY(Math.PI/4);add(q,tent,x,H(x,z)+1.5,z,r()*.5)}
  // ── 깃발: 바람에 물결친다
  {const cloth=new THREE.MeshStandardMaterial({map:T.flags,color:T.flags?'#fff':'#8a1f1c',side:2,roughness:.95,alphaTest:.4}),uT={value:0};
    cloth.onBeforeCompile=s=>{s.uniforms.uT=uT;s.vertexShader='uniform float uT;attribute float iF;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      #ifdef USE_MAP
      vMapUv=vec2((iF+.06+.88*uv.x)/6.,.04+uv.y*.92);
      #endif`).replace('#include <begin_vertex>',`vec3 transformed=position;float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z;float w=uv.x*(1.1-uv.y*.35);transformed.z+=(sin(uT*4.3+uv.x*4.+uv.y*2.2+ph)*.13+sin(uT*7.+uv.y*6.+ph)*.05)*w+w*w*.28;`)};
    const geo=new THREE.PlaneGeometry(.95,2.9,6,10).translate(.475,-1.45,0),L2=[],F=[],pole=new THREE.CylinderGeometry(.035,.045,5.2,6),pl=[];const put=(x,z,f,s=1,yy)=>{const y=yy??H(x,z);L2.push([x,y+4.95*s,z,r()*.7-.35+(f>2&&f<5?Math.PI:0),0,0,s]);F.push(f);pl.push([x,y+2.5*s,z,0,(r()-.5)*.05,(r()-.5)*.05,s])};
    for(let i=0;i<26;i++)put((r()-.5)*78,42+r()*36,i%3,1+r()*.5);for(let i=0;i<12;i++)put((r()<.5?-1:1)*(10+r()*26),-4+r()*40,i%3,.9+r()*.3);for(let i=0;i<16;i++)put((i-7.5)*5.4+(i<8?-3:3),WZ-1,3+i%2,1.05,7.7);for(let i=0;i<8;i++)put((i-3.5)*5,-31+r()*3,3+i%2,1);
    const o=inst(geo,cloth,L2);o.geometry.setAttribute('iF',new THREE.InstancedBufferAttribute(new Float32Array(F),1));inst(pole,wood,pl);upd.push(t=>uT.value=t)}
  // ── 마른 풀
  if(T.grass){const n=hi?2600:1100,geo=new THREE.BufferGeometry(),P=[],U=[],I=[],N=[];for(let k=0;k<2;k++){const a=k*Math.PI/2+.4,c=Math.cos(a)*.5,s=Math.sin(a)*.5,b=k*4;P.push(-c,-.05,-s,c,-.05,s,-c,.95,-s,c,.95,s);U.push(0,0,1,0,0,1,1,1);for(let i=0;i<4;i++)N.push(0,1,0);I.push(b,b+1,b+2,b+2,b+1,b+3)}
    geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setIndex(I);const uT={value:0},uP={value:new THREE.Vector3()};
    const m=new THREE.MeshStandardMaterial({map:T.grass,side:2,alphaTest:.42,roughness:1,color:'#e8cf98'});m.onBeforeCompile=s=>{s.uniforms.uT=uT;s.uniforms.uP=uP;s.vertexShader='uniform float uT;uniform vec3 uP;attribute float iF;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vMapUv=vec2((iF+.04+.92*uv.x)/8.,uv.y);`).replace('#include <begin_vertex>',`vec3 transformed=position;vec3 gp=instanceMatrix[3].xyz;float hh=uv.y*uv.y;transformed.x+=(sin(uT*2.1+gp.x*.6+gp.z*.4)*.10+.08)*hh;vec3 dv=gp-uP;float dd=length(dv.xz);transformed.y*=mix(.35,1.,smoothstep(.3,1.5,dd));`)};
    const l=[],F=[];let k=0;while(l.length<n&&k++<n*9){const x=(r()-.5)*104,z=-34+r()*112,road=Math.exp(-((x-Math.sin(z*.045)*5)**2)/60);if(ns(x*.11+21,z*.11)+(Math.abs(x)>34?.25:0)<.52+road*.4&&r()>.05)continue;const s=.5+r()*.75;l.push([x,H(x,z),z,r()*6.3,0,0,s*1.25,s*(.7+r()*.6),s*1.25]);F.push(Math.floor(r()*8))}
    const o=inst(geo,m,l,false);o.geometry.setAttribute('iF',new THREE.InstancedBufferAttribute(new Float32Array(F),1));upd.push((t,p)=>{uT.value=t;uP.value.copy(p)})}
  // ── 하늘: 먼 산과 구름 그림을 둥글게 두르고 위는 하늘빛으로
  {const m=new THREE.ShaderMaterial({side:1,depthWrite:false,uniforms:{map:{value:T.sky},S:{value:SUN},has:{value:T.sky?1:0}},vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 d;uniform sampler2D map;uniform vec3 S;uniform float has;void main(){vec3 n=normalize(d);float a=atan(n.x,n.z)/6.28318;float e=n.y;float su=max(0.,dot(n,S));vec3 top=mix(vec3(.36,.31,.28),vec3(.17,.22,.29),smoothstep(.4,.9,e));vec3 c=top;
      if(has>.5){float q=fract(a+.335),u=q<.62?q/.62:1.-(q-.62)/.38*.6;float v=.50+e*1.05;vec2 uv=vec2(.01+.98*u,clamp(v,.01,.985));vec3 t=textureLod(map,uv,0.).rgb;t=mix(t,textureLod(map,vec2(.40,uv.y),0.).rgb,smoothstep(.03,0.,q));t=pow(t,vec3(.92))*1.75;t=mix(t,vec3(.62,.50,.38),smoothstep(.10,-.02,e)*.75);c=mix(t,top,smoothstep(.86,.985,v));}
      c+=vec3(1.,.72,.38)*(pow(su,6.)*.30+pow(su,60.)*.8)+vec3(1.,.9,.7)*pow(su,900.)*6.;gl_FragColor=vec4(c,1.);}`});const o=new THREE.Mesh(new THREE.SphereGeometry(420,40,24),m);o.renderOrder=-10;o.frustumCulled=false;g.add(o);upd.push((t,p,c)=>o.position.copy(c))}
  // ── 화톳불 자리
  const fires=[[-7,-27],[7,-27],[-15,8],[17,20],[-24,34],[12,46],[-9,55],[26,-6],[30,40]].map(([x,z])=>V(x,H(x,z),z)),iron=new THREE.MeshStandardMaterial({color:'#2a2320',roughness:.7,metalness:.5});
  inst(new THREE.CylinderGeometry(.46,.24,.42,9,1,true),Object.assign(iron,{side:2}),fires.map(f=>[f.x,f.y+1.15,f.z]));{const l=[];for(const f of fires)for(let i=0;i<3;i++){const a=i*2.094;l.push([f.x+Math.sin(a)*.26,f.y+.5,f.z+Math.cos(a)*.26,a,-.28])}inst(new THREE.CylinderGeometry(.035,.035,1.25,5),iron,l)}
  return{g,fires,T,update(t,p,c){for(const f of upd)f(t,p,c)}}}

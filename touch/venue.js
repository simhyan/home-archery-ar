// 야구·축구·농구 경기장의 바닥과 시설: 잔디, 나무 코트와 비침, 전광 광고판, 그물, 조명탑 그림자. 후처리 없이 재질만으로 그린다.
import * as THREE from 'three';
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
`;
const plane=(w,d)=>new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2);
const FONT='"Noto Sans KR","Malgun Gothic",sans-serif';

// 잔디 운동장: 큰 그림(깎은 줄, 흙, 선) 위에 두 크기의 잔디 결과 얼룩을 겹친다. 붉은 데는 흙으로 본다
export function field(map,w,d,turf,size){turf.wrapS=turf.wrapT=THREE.RepeatWrapping;const m=new THREE.MeshBasicMaterial({map,transparent:true});
  m.onBeforeCompile=s=>{s.uniforms.uG={value:turf};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vW;varying float vD;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;vD=-mvPosition.z;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vW;varying float vD;uniform sampler2D uG;\n'+NOISE).replace('#include <map_fragment>',`#include <map_fragment>
      {vec3 c=diffuseColor.rgb;float dirt=smoothstep(.0,.03,c.r-c.g)*step(c.b,c.r*.8),near=1.-smoothstep(8.,60.,vD);
      float a=dot(texture2D(uG,vW/${size.toFixed(2)}).rgb,vec3(6.42)),b=dot(texture2D(uG,vec2(vW.x*.8-vW.y*.6,vW.x*.6+vW.y*.8)/${(size*3.6).toFixed(2)}).rgb,vec3(6.42)),n=vn(vW*.16)*.6+vn(vW*.55+7.)*.4;
      vec3 g=c*mix(1.,.38+.62*a,near*.95)*mix(1.,b,.4)*(.8+.4*n);g*=mix(vec3(1.),vec3(1.16,1.03,.78),clamp(a-.9,0.,1.)*near*.8+n*.25);
      float k=vn(vW*9.)*.5+vn(vW*31.)*.5,r=vn(vec2(vW.x*2.,vW.y*22.));vec3 e=c*(.82+.36*n)*mix(1.,.72+.56*k,near)*mix(1.,.93+.14*r,near);
      diffuseColor.rgb=mix(g,e,dirt);}`)};
  const o=new THREE.Mesh(plane(w,d),m);o.renderOrder=-5;return o}

// 윤이 나는 나무 코트. paint는 선과 칠만 있는 그림(나무 자리는 투명), arena는 비칠 관중석 그림
export function court(K,paint,{x,z,w},arena,{R,H,y,rep}){paint.premultiplyAlpha=true;
  const N=40,S=1024,wood=K.canvas(S,S,g=>{const P=S/N;for(let i=0;i<N;i++){let y=-(i*397%300);while(y<S){const L=190+Math.random()*240,v=Math.random(),q=v*30-15;const box=(yy)=>{g.fillStyle=`rgb(${206+q},${160+q*1.05},${106+q})`;g.fillRect(i*P,yy,P,L);for(let j=0;j<7;j++){g.fillStyle=`rgba(${j%2?'120,70,30':'255,226,176'},${.04+Math.random()*.08})`;g.fillRect(i*P+Math.random()*P,yy,1+Math.random()*2.5,L)}g.fillStyle='#4b2a1270';g.fillRect(i*P,yy+L-1.5,P,1.5)};box(y);y+=L}g.fillStyle='#4b2a1255';g.fillRect(i*P,0,1.1,S)}},[1,1]);
  const img=arena.image,c=document.createElement('canvas');c.width=192;c.height=128;const cg=c.getContext('2d');cg.filter='blur(1.6px)';cg.drawImage(img,0,0,192,128);const env=new THREE.CanvasTexture(c);env.colorSpace=THREE.SRGBColorSpace;env.wrapS=THREE.MirroredRepeatWrapping;env.generateMipmaps=false;env.minFilter=THREE.LinearFilter;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uP:{value:paint},uW:{value:wood},uE:{value:env}},
    vertexShader:'varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform sampler2D uP,uW,uE;varying vec3 vP;
${NOISE}
void main(){vec2 u=(vP.xz-vec2(${x.toFixed(3)},${z.toFixed(3)}))/${w.toFixed(1)};u.y=1.-u.y;vec4 p=texture2D(uP,clamp(u,.002,.998));vec3 wd=texture2D(uW,vP.xz/2.56).rgb;float gr=dot(wd,vec3(.333));wd*=.86+.28*vn(vP.xz*.5);
  vec3 c=wd*(1.-p.a)+p.rgb*mix(1.,gr*2.55,.55*p.a);float d=length(vP.xz-vec2(0.,3.));c*=mix(1.12,.3,smoothstep(2.,15.,d));
  vec3 v=normalize(vP-cameraPosition),r=vec3(v.x,-v.y,v.z);r.xz+=(vn(vP.xz*3.)-.5)*.02;float f=pow(1.-clamp(-v.y,0.,1.),4.);
  float A=dot(r.xz,r.xz),B=dot(vP.xz,r.xz),t=(-B+sqrt(max(0.,B*B-A*(dot(vP.xz,vP.xz)-${(R*R).toFixed(1)}))))/A;vec3 h=vP+r*t;float U=atan(h.x,h.z)/6.28318*${rep.toFixed(1)},V=(h.y-${y.toFixed(2)})/${H.toFixed(1)};
  vec3 e=vec3(0.);for(int i=0;i<4;i++)e+=texture2D(uE,vec2(U,clamp(V+(float(i)-1.5)*.045,.0,.99))).rgb;e*=.25;
  float al=.94-.15*f;c=c/al+e*(.08+.7*f)*1.2;gl_FragColor=vec4(c,al);
#include <colorspace_fragment>
}`});const o=new THREE.Mesh(plane(R*2+4,R*2+4),m);o.renderOrder=-5;return o}

// 전광 광고판 그림: 칸마다 바탕색과 글
export function ledMap(K,cells,h=80,W=2048){return K.canvas(W,h,(g,w)=>{const c=w/cells.length;cells.forEach(([t,bg,fg='#fff',bg2],i)=>{const q=g.createLinearGradient(i*c,0,i*c+c,0);q.addColorStop(0,bg);q.addColorStop(1,bg2||bg);g.fillStyle=q;g.fillRect(i*c,0,c+1,h);g.save();g.beginPath();g.rect(i*c,0,c,h);g.clip();g.fillStyle='#ffffff12';for(let x=-h;x<c;x+=h*2.6){g.beginPath();g.moveTo(i*c+x,h);g.lineTo(i*c+x+h,0);g.lineTo(i*c+x+h*1.7,0);g.lineTo(i*c+x+h*.7,h);g.fill()}
    g.fillStyle=fg;g.font=`900 ${h*.62}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,i*c+c/2,h*.53);g.restore()});
    g.fillStyle='#0000002c';for(let y=0;y<h;y+=4)g.fillRect(0,y,w,1.4);const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#fff2');s.addColorStop(.3,'#fff0');s.addColorStop(1,'#0005');g.fillStyle=s;g.fillRect(0,0,w,h)},[1,1])}
const glowMap=()=>{const c=document.createElement('canvas');c.width=4;c.height=64;const g=c.getContext('2d'),q=g.createLinearGradient(0,0,0,64);q.addColorStop(0,'#fff');q.addColorStop(.3,'#777');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,4,64);return new THREE.CanvasTexture(c)};
// 광고판: 앞은 전광, 위와 옆은 검은 틀, 바닥에는 번진 빛
export function board(map,len,h,color='#3a6fd0',cell=0){const o=new THREE.Group(),t=cell?map.clone():map;if(cell){t.repeat.set(len/cell,1);t.needsUpdate=true}
  const f=new THREE.Mesh(new THREE.PlaneGeometry(len,h),new THREE.MeshBasicMaterial({map:t}));f.position.set(0,h/2+.05,.13);const b=new THREE.Mesh(new THREE.BoxGeometry(len+.06,h+.1,.24),new THREE.MeshBasicMaterial({color:'#0b0d12'}));b.position.y=h/2+.05;
  const l=new THREE.Mesh(plane(len,h*2.2),new THREE.MeshBasicMaterial({map:glowMap(),color,transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false}));l.position.set(0,.012,h*1.1+.13);l.renderOrder=-4;o.add(b,f,l);return o}

// 관중석 아래 벽과 바깥 바닥: 운동장과 관중석 사이의 빈 데를 메운다
export function skirt(R,h,top,bottom,ground){const o=new THREE.Group(),c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d'),q=g.createLinearGradient(0,0,0,64);q.addColorStop(0,top);q.addColorStop(.12,top);q.addColorStop(.16,bottom);q.addColorStop(1,'#05070b');g.fillStyle=q;g.fillRect(0,0,64,64);g.fillStyle='#0006';g.fillRect(0,8,1.5,56);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.repeat.set(Math.round(R*2),1);t.anisotropy=8;
  const w=new THREE.Mesh(new THREE.CylinderGeometry(R,R,h,72,1,true),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,depthWrite:false,fog:false}));w.position.y=h/2;w.renderOrder=-9;o.add(w);
  if(ground){const f=new THREE.Mesh(new THREE.CircleGeometry(R,72).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:ground,depthWrite:false,fog:false}));f.renderOrder=-8;f.position.y=-.02;o.add(f)}return o}

// 네 조명탑이 만드는 십자 그림자
let four=null;export function floodShadow(tall){if(!four){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);g.filter='blur(4px)';for(const[a,l,o]of[[.62,112,.5],[2.45,100,.42],[3.75,84,.3],[5.6,92,.34]]){g.save();g.rotate(a);const q=g.createLinearGradient(0,0,l,0);q.addColorStop(0,`rgba(0,0,0,${o})`);q.addColorStop(.7,`rgba(0,0,0,${o*.55})`);q.addColorStop(1,'#0000');g.fillStyle=q;g.beginPath();g.moveTo(0,-5);g.lineTo(l*.45,-11);g.lineTo(l*.8,-9);g.lineTo(l,-5);g.lineTo(l,5);g.lineTo(l*.8,9);g.lineTo(l*.45,11);g.lineTo(0,5);g.fill();g.restore()}four=new THREE.CanvasTexture(c)}
  const m=new THREE.Mesh(plane(tall*1.9,tall*1.9),new THREE.MeshBasicMaterial({map:four,transparent:true,depthWrite:false}));m.position.y=.01;m.renderOrder=-3;return m}

// 짜인 그물 무늬(마름모)
export function netMap(K,nx,ny){const t=K.canvas(1024,512,(g,w,h)=>{g.clearRect(0,0,w,h);const a=w/nx,b=h/ny;for(const[col,lw]of[['#c3cad4',13],['#ffffff',9]]){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();for(let i=-ny;i<=nx+ny;i++){g.moveTo(i*a,0);g.lineTo((i+ny)*a,h);g.moveTo(i*a,0);g.lineTo((i-ny)*a,h)}g.stroke()}g.fillStyle='#fff';for(let j=0;j<=ny*2;j++)for(let i=0;i<=nx*2;i++)if((i+j)%2===0){g.beginPath();g.arc(i*a/2,j*b/2,9,0,7);g.fill()}});t.wrapS=THREE.RepeatWrapping;return t}

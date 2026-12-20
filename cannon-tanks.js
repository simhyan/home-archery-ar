// 대포쏘기의 새 탱크 여덟 대. 파일을 받지 않고 둥근 덩어리를 이어 붙여 그 자리에서 빚는다.
// 성분은 cannon-art.js의 셰이더와 같다. mat: 거칠기, 금속, 무늬 번호(0 민무늬 1 옻칠 4 비늘 7 나무 8 눈 10 살갗 11 불빛), 부분(0 몸 1 포신 2 바퀴)
import * as THREE from 'three';
const PI=Math.PI,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function heap(){const P=[],Nn=[],U=[],C=[],M=[],I=[],c=new THREE.Color(),v=V(),n=V();
  const h={part:0,
    // g를 m만큼 옮겨 붙인다. o: {c 색, r 거칠기, k 금속, p 무늬, w [바퀴 중심 x,y], e 눈이 보는 쪽, i 눈동자 색}
    add(g,m,o={}){const b=P.length/3,q=g.attributes,nm=new THREE.Matrix3().getNormalMatrix(m),flip=m.determinant()<0;c.set(o.c??'#888');const col=[c.r,c.g,c.b].map(x=>Math.sqrt(x));g.computeBoundingBox();
      for(let i=0;i<q.position.count;i++){v.fromBufferAttribute(q.position,i).applyMatrix4(m);n.fromBufferAttribute(q.normal,i).applyMatrix3(nm).normalize();P.push(v.x,v.y,v.z);Nn.push(n.x,n.y,n.z);
        const y=h.part===1?v.y+1.25:v.y,ao=Math.min(1,Math.max(.35,.62+.3*n.y+Math.min(.3,y*.22)));C.push(...col,o.p===8||o.p===11?1:ao);
        if(o.e)U.push(Math.max(0,n.dot(o.e))*2000,0);else if(o.w)U.push(o.w[0]*2000,o.w[1]*2000);else U.push(v.x*2000,v.y*2000);M.push((o.r??.45)*255,(o.k??0)*255,o.p??0,h.part)}
      const ix=g.index?g.index.array:[...Array(q.position.count).keys()];for(let i=0;i<ix.length;i+=3)flip?I.push(b+ix[i],b+ix[i+2],b+ix[i+1]):I.push(b+ix[i],b+ix[i+1],b+ix[i+2]);g.dispose();return h},
    geo(){const g=new THREE.BufferGeometry(),a=(k,d,w)=>g.setAttribute(k,new THREE.Float32BufferAttribute(d,w));a('position',P,3);a('normal',Nn,3);a('uv',U,2);a('color',C,4);a('mat',M,4);g.setIndex(I);g.boundingSphere=new THREE.Sphere(V(0,1,0),4);g.userData.q=1;return g}};return h}
const mat=(x,y,z,rx=0,ry=0,rz=0,s=1)=>new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'ZYX')),Array.isArray(s)?V(...s):V(s,s,s));
// 모서리가 둥근 상자부터 공까지: k가 작을수록 네모나다
function blob(k=1){const g=new THREE.SphereGeometry(1,30,20),p=g.attributes.position,f=x=>Math.sign(x)*Math.abs(x)**k;if(k!==1){for(let i=0;i<p.count;i++)p.setXYZ(i,f(p.getX(i)),f(p.getY(i)),f(p.getZ(i)));g.computeVertexNormals()}return g}
const tor=(r,t,a=PI*2)=>new THREE.TorusGeometry(r,t,10,28,a),cone=(r,h)=>new THREE.ConeGeometry(r,h,20),cyl=(a,b,h,n=24)=>new THREE.CylinderGeometry(a,b,h,n);
const BLACK='#14161c',GOLD='#f0b93a',BRASS={c:'#d9a032',r:.28,k:.9};
export function buildTank(name){const h=heap(),both=f=>{f(1);f(-1)};
  const egg=(x,y,z,a,b,c,o,k=1,rz=0,rx=0,ry=0)=>h.add(blob(k),mat(x,y,z,rx,ry,rz,[a,b,c]),o);
  const wheel=(x,r,z,o,hub=BRASS,w=.16)=>both(s=>{h.part=2;h.add(tor(r-.09,.1),mat(x,r,s*z),{...o,w:[x,r]});h.add(cyl(r-.1,r-.1,w,20),mat(x,r,s*z,PI/2),{c:'#33251c',r:.7,w:[x,r]});for(let i=0;i<5;i++)h.add(new THREE.BoxGeometry(.07,(r-.1)*2,w+.06),mat(x,r,s*z,0,0,i*PI/5),{...hub,w:[x,r]});h.add(blob(),mat(x,r,s*(z+w*.6),0,0,0,[.11,.11,.07]),{...hub,w:[x,r]});h.part=0});
  // 큰 눈: 양쪽에 하나씩. lid는 졸리거나 화난 눈꺼풀
  const eyes=(x,y,z,r,iris='#2a5a9a',lid=null,tilt=.35)=>both(s=>{h.add(new THREE.SphereGeometry(r,22,16),mat(x,y,s*z),{c:iris,r:.12,p:8,e:V(.74,.06,s*.67).normalize()});if(lid)h.add(new THREE.SphereGeometry(r*1.1,22,10,0,PI*2,0,PI*.42),mat(x,y,s*z,s*.25,0,-tilt),{c:lid,r:.4})});
  // 포신: 축은 (0,0), 앞은 +x. 굵기를 순서대로 적는다
  const barrel=(pts,bands,bore=.2)=>{h.part=1;for(const[a,b,r0,r1,o]of pts)h.add(cyl(r1,r0,b-a,28),mat((a+b)/2,0,0,0,0,-PI/2),o);for(const[x,r,t,o]of bands)h.add(tor(r,t),mat(x,0,0,0,PI/2),o);h.add(cyl(bore,bore,.06),mat(1.725,0,0,0,0,-PI/2),{c:'#020203',r:1});h.add(blob(),mat(pts[0][0],0,0,0,0,0,[pts[0][2]*.7,pts[0][2]*1.02,pts[0][2]*1.02]),pts[0][4]);h.part=0};
  if(name==='iron'){const A={c:'#4a5568',r:.3,k:.75},B={c:'#262b36',r:.4,k:.5},R={c:'#d8322c',r:.3};
    both(s=>{egg(0,.42,s*.78,1.42,.42,.26,{c:BLACK,r:.8},.45);for(let i=0;i<13;i++)h.add(new THREE.BoxGeometry(.1,.09,.56),mat(-1.2+i*.2,.86,s*.78),{c:'#3a404c',r:.6,k:.5})});for(const x of[-.98,-.33,.33,.98])wheel(x,.34,.95,{c:GOLD,r:.4},{c:GOLD,r:.35,k:.3},.1);
    egg(0,.98,0,1.3,.36,.72,A,.4);egg(.75,1.02,0,.62,.2,.76,R,.4);egg(-.32,1.52,0,.78,.42,.62,B,.45);egg(-.3,1.94,0,.5,.12,.44,A,.5);eyes(.42,1.62,.36,.26,'#e07a1a','#262b36',.55);h.add(cyl(.05,.05,.6),mat(-1.05,1.55,.4,0,0,.25),A);h.add(blob(),mat(-1.13,1.88,.4,0,0,0,.1),{c:'#ff5a2a',p:11});
    barrel([[-.1,1.3,.34,.3,A],[1.25,1.75,.42,.42,B]],[[.5,.34,.05,R],[1.75,.36,.07,BRASS]],.28)}
  if(name==='raven'){const A={c:'#2d3350',r:.35,k:.25},W={c:'#171a2c',r:.5},Y={c:'#ffb524',r:.3};
    egg(0,.92,0,1.15,.52,.6,A);egg(-.1,.74,0,1.0,.4,.5,{c:'#d9dde8',r:.5});egg(-1.15,1.08,0,.55,.14,.42,W,1,-.35);
    both(s=>{for(let i=0;i<5;i++)egg(-.35-i*.2,1.35+i*.17,s*(.62+i*.05),.95-i*.1,.13,.07,i%2?A:W,1,-.95+i*.2+PI,0,0)});wheel(.6,.42,.66,{c:'#aab2c4',r:.3,k:.8},{c:'#c8372d',r:.3});wheel(-.6,.42,.66,{c:'#aab2c4',r:.3,k:.8},{c:'#c8372d',r:.3});
    egg(.55,1.45,0,.52,.48,.46,A);h.add(cone(.22,.75),mat(1.22,1.28,0,0,0,-PI/2-.2,[1,1,.8]),Y);eyes(.78,1.6,.27,.21,'#e8a012','#2d3350',.5);for(let i=0;i<3;i++)egg(.28-i*.14,1.98-i*.05,0,.1,.3,.06,{c:'#c8372d',r:.4},1,.5+i*.25);
    barrel([[-.1,1.45,.24,.22,{c:'#8f99b4',r:.22,k:.9}],[1.4,1.75,.3,.34,{c:'#3a4266',r:.3,k:.7}]],[[.6,.25,.05,BRASS],[1.1,.24,.05,BRASS],[1.74,.28,.06,BRASS]],.22)}
  if(name==='bee'){const Y={c:'#ffc21f',r:.35},K={c:'#241a14',r:.45},G={c:'#cfeaff',r:.12,k:.15};
    egg(-.2,1.08,0,1.2,.72,.72,Y);for(const[x,r]of[[-.85,.55],[-.4,.68],[.05,.69]])h.add(tor(r,.12),mat(x,1.08,0,0,PI/2,0,[1,1,1.3]),K);h.add(cone(.16,.5),mat(-1.6,1.05,0,0,0,PI/2),K);
    both(s=>{egg(-.35,2.05,s*.42,.34,.62,.06,G,1,.5,s*.5);egg(-.8,1.85,s*.42,.26,.46,.05,G,1,.9,s*.5);h.add(cyl(.035,.035,.5),mat(.75,2.0,s*.2,s*.3,0,-.4),K);egg(.86,2.26,s*.28,.1,.1,.1,{c:'#ff7a2a',r:.3})});
    egg(.62,1.42,0,.5,.46,.5,Y);eyes(.84,1.56,.3,.25,'#3a2415');wheel(.55,.4,.62,K,{c:'#ff7a2a',r:.35});wheel(-.65,.4,.62,K,{c:'#ff7a2a',r:.35});
    barrel([[-.1,1.5,.28,.25,K],[1.45,1.75,.36,.4,Y]],[[.75,.29,.07,Y],[1.1,.28,.07,Y],[1.75,.33,.06,K]],.25)}
  if(name==='rocket'){const B={c:'#2f86e8',r:.22,k:.2},W={c:'#f3f6fb',r:.3},R={c:'#ee3b2f',r:.28};
    egg(-.1,1.0,0,1.35,.55,.55,W,.8);egg(.5,1.0,0,.85,.57,.57,B,.85);h.add(tor(.56,.07),mat(-.3,1.0,0,0,PI/2),R);h.add(cyl(.3,.46,.4),mat(-1.45,1.0,0,0,0,PI/2*-1),{c:'#59606e',r:.3,k:.9});h.add(cone(.34,1.0),mat(-2.05,1.0,0,0,0,PI/2),{c:'#ff9a2a',p:11});h.add(cone(.18,.6),mat(-1.9,1.0,0,0,0,PI/2),{c:'#fff0a0',p:11});
    egg(-.95,1.75,0,.5,.5,.09,R,.7,.6);both(s=>egg(-.95,.95,s*.8,.5,.1,.42,R,.7,0,0,s*.5));egg(.15,1.6,0,.5,.36,.4,{c:'#9be2ff',r:.06,k:.35});eyes(.72,1.42,.34,.24,'#1c1f2a');wheel(.6,.36,.56,{c:BLACK,r:.6},W);wheel(-.55,.36,.56,{c:BLACK,r:.6},W);
    barrel([[-.1,1.35,.27,.27,W],[1.3,1.75,.35,.35,R]],[[.45,.28,.06,B],[.8,.28,.06,B],[1.75,.3,.05,W]],.23)}
  if(name==='octopus'){const A={c:'#c2479f',r:.28,p:10},L={c:'#f6a6cf',r:.35};
    egg(-.45,1.75,0,.88,.95,.8,A);egg(.0,1.02,0,.95,.42,.75,A);both(s=>{for(const[x,r,a]of[[.95,.42,-.4],[.25,.46,0],[-.5,.46,.1],[-1.15,.4,.5]]){h.add(tor(r,.15,PI*1.35),mat(x,.5,s*.72,0,s>0?.3:-.3,-PI*.15+a),A);for(let i=0;i<4;i++){const t=-PI*.1+a+i*.75;egg(x+Math.cos(t)*r,.5+Math.sin(t)*r,s*.87,.07,.07,.05,L)}}});
    for(let i=0;i<5;i++)egg(-.9+i*.16,2.35-Math.abs(i-2)*.1,.45+(i%2)*.12,.1,.1,.05,L);eyes(.18,1.72,.46,.3,'#3b1d5c');wheel(.62,.3,.5,{c:'#5c2350',r:.5},BRASS,.12);wheel(-.62,.3,.5,{c:'#5c2350',r:.5},BRASS,.12);
    barrel([[-.1,1.2,.36,.24,A],[1.15,1.75,.24,.42,L]],[[1.75,.36,.09,A]],.3)}
  if(name==='sub'){const T={c:'#12a39a',r:.25,k:.25},O={c:'#ff8a1f',r:.3},D={c:'#0b5f66',r:.35,k:.3};
    egg(-.1,.98,0,1.5,.62,.62,T,.85);egg(-.1,.74,0,1.35,.44,.56,D,.85);egg(-.25,1.72,0,.5,.34,.34,T,.6);h.add(cyl(.07,.07,.65),mat(-.35,2.2,0),BRASS);h.add(cyl(.1,.1,.4),mat(-.2,2.5,0,0,0,PI/2),BRASS);h.add(cyl(.085,.085,.03),mat(.01,2.5,0,0,0,PI/2),{c:'#9be2ff',r:.05,k:.4});
    both(s=>{for(const x of[-.85,-.3]){h.add(tor(.17,.055),mat(x,1.1,s*.6),O);egg(x,1.1,s*.58,.15,.15,.05,{c:'#bff0ff',r:.05,k:.35})}});for(let i=0;i<4;i++)egg(-1.72,.98+Math.cos(i*PI/2+.4)*.3,Math.sin(i*PI/2+.4)*.3,.05,.26,.13,BRASS,1,0,i*PI/2+.4);egg(-1.3,1.45,0,.28,.34,.07,O,.7,.4);
    eyes(.82,1.34,.38,.27,'#14506a');wheel(.6,.36,.6,{c:BLACK,r:.6},O);wheel(-.6,.36,.6,{c:BLACK,r:.6},O);barrel([[-.1,1.4,.28,.26,D],[1.35,1.75,.34,.38,O]],[[.6,.29,.06,BRASS],[1.05,.28,.06,BRASS],[1.75,.32,.06,BRASS]],.25)}
  if(name==='crab'){const R={c:'#f0432a',r:.28},D={c:'#a81f18',r:.35},P={c:'#ffd9b0',r:.45};
    egg(-.15,1.0,0,1.15,.55,.95,R,.85);egg(-.1,.8,0,1.1,.36,.9,P,.85);both(s=>{for(let i=0;i<3;i++){egg(-.85+i*.42,.62,s*1.08,.1,.1,.42,D,1,0,s*.5);egg(-.9+i*.42,.28,s*1.38,.07,.36,.08,R,1,-.1,s*-.15)}
      egg(.75,.85,s*1.05,.42,.15,.16,D,1,.35,0,s*-.3);egg(1.28,1.25,s*1.12,.42,.36,.2,R,.9,.7);h.add(cone(.2,.6),mat(1.62,1.68,s*1.12,0,0,-.15,[1,1,.7]),R);h.add(cone(.14,.5),mat(1.28,1.72,s*1.12,0,0,-.45,[1,1,.7]),D);
      h.add(cyl(.07,.08,.5),mat(.35,1.7,s*.34,s*.15),R);for(let i=0;i<3;i++)egg(-.9+i*.3,1.42+(i===1?.06:0),s*.45,.11,.08,.11,P)});eyes(.42,2.02,.4,.25,'#20262e');wheel(.5,.32,.7,{c:'#5c1712',r:.5},BRASS,.12);wheel(-.6,.32,.7,{c:'#5c1712',r:.5},BRASS,.12);
    barrel([[-.1,1.4,.3,.27,{c:'#6b7486',r:.25,k:.85}],[1.35,1.75,.36,.4,D]],[[.65,.31,.06,BRASS],[1.75,.34,.07,BRASS]],.27)}
  if(name==='beetle'){const G={c:'#1f9a4d',r:.14,k:.45},D={c:'#0f4f33',r:.25,k:.4},B={c:'#4a2f1a',r:.4};
    egg(-.35,1.1,0,1.2,.78,.85,G,.95);h.add(tor(.8,.035,PI),mat(-.35,1.1,0,0,0,0,[1.5,1,1]),BRASS);both(s=>{for(const[x,y]of[[-1,1.35],[-.5,1.6],[-.05,1.4]])egg(x,y,s*.62,.16,.15,.1,{c:'#f5d33a',r:.2,k:.2},1,0,s*-.5)});
    egg(.75,1.05,0,.5,.45,.55,D);h.add(tor(.85,.14,PI*.55),mat(.55,1.35,0,0,0,-.05),B);h.add(cone(.16,.42),mat(.52,2.36,0,0,0,1.35),B);h.add(cone(.1,.35),mat(1.3,2.05,0,0,0,-.7),B);eyes(1.0,1.2,.38,.23,'#c23a1a','#0f4f33',.3);
    wheel(.65,.42,.72,{c:BLACK,r:.6},{c:'#f5d33a',r:.3,k:.3});wheel(-.75,.5,.78,{c:BLACK,r:.6},{c:'#f5d33a',r:.3,k:.3});barrel([[-.1,1.45,.26,.24,B],[1.4,1.75,.32,.36,{c:'#f5d33a',r:.25,k:.4}]],[[.55,.27,.06,BRASS],[1.0,.26,.06,BRASS],[1.75,.3,.06,D]],.24)}
  return h.geo()}

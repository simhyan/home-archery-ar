// 자전거와 오토바이: 모양, 기울기, 타는 자세
import {THREE,scene,std,MOVING,PI,clamp,lerp,paintTex} from './gfx.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {turn,leg,arm,footFlex} from './limb.js';
const V=THREE.Vector3,v=(x,y,z)=>new V(x,y,z),K=h=>new THREE.Color(h);
/* len 길이, wb 바퀴 사이 절반, r 바퀴 반지름, 손잡이 축 자리 */
export const TWO={bike:{L:1.75,w:.56,wb:.54,r:.34,h:1.05,max:9.5,acc:3.4,two:1,head:v(0,.84,.335),rake:.33,grip:[.27,1.03,.27],hip:[.98,-.25],hip2:[.87,-.66],lean:.42},
 moto:{L:2.02,w:.66,wb:.7,r:.31,h:1.1,max:44,acc:11.5,two:1,head:v(0,.93,.4),rake:.42,grip:[.34,1.06,.3],hip:[.9,-.24],hip2:[.95,-.6],lean:.34}};
/* ---------- 모양 만들기: 칠(p), 쇠(m), 검정(k) 세 묶음 ---------- */
function kit(){const L={p:[],m:[],k:[]},add=(b,g,c)=>{g=g.index?g.toNonIndexed():g;for(const n of Object.keys(g.attributes))if(!['position','normal','uv'].includes(n))g.deleteAttribute(n);const n=g.attributes.position.count,a=new Float32Array(n*3),q=K(c||'#ffffff');for(let i=0;i<n;i++)a.set([q.r,q.g,q.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));L[b].push(g);return g};
 const o={L,add,tube:(b,p,r,c,closed)=>add(b,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>v(...q)),!!closed,'catmullrom',.4),p.length*7,r,8,!!closed),c),
 rod:(b,p,q,r1,r2,c,s=12)=>{const A=v(...p),B=v(...q),g=new THREE.CylinderGeometry(r2,r1,A.distanceTo(B),s);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0,1,0),B.clone().sub(A).normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());return add(b,g,c)},
 ball:(b,p,s,c,rx=0)=>{const g=new THREE.SphereGeometry(1,22,16);g.scale(...s);g.rotateX(rx);g.translate(...p);return add(b,g,c)},
 /* 옆모습 (z,y)을 그려 두께 w로 뽑는다 */
 side:(b,pts,w,bev,c)=>{const s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);const q=pts.slice(1);s.splineThru([...q,pts[0]].map(p=>new THREE.Vector2(...p)));const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.01,w-bev*2),bevelEnabled:true,bevelSize:bev*.7,bevelThickness:bev,bevelSegments:5,curveSegments:10});g.translate(0,0,-(w-bev*2)/2);g.rotateY(-PI/2);return add(b,g,c)},
 ring:(b,y,z,R,r,c,a0=0,a1=PI*2,flat=1)=>{const g=new THREE.TorusGeometry(R,r,10,36,a1-a0);g.rotateZ(a0);g.scale(1,1,flat);g.rotateY(-PI/2);g.translate(0,y,z);return add(b,g,c)}};return o}
let mm,km;const pm={},paint=c=>pm[c]??=std({key:'bkP',color:c,clearcoat:.9,clearcoatRoughness:.08,roughness:.36,metalness:.3,vertexColors:true,envMapIntensity:1.1});
const MAT=()=>{mm??=std({key:'bkM',roughness:.24,metalness:.92,vertexColors:true,envMapIntensity:1.2});km??=std({key:'bkK',color:0x9a9a9e,envMapIntensity:.6,roughness:.8,metalness:.05,vertexColors:true})};
let burnM;const parts=(o)=>Object.fromEntries(Object.entries(o.L).filter(([,l])=>l.length).map(([b,l])=>[b,mergeGeometries(l)]));
/* 바퀴: 축이 원점 */
function wheel(n,rear){const o=kit(),R=TWO[n].r;if(n=='bike'){o.ring('k',0,0,R-.02,.02,'#141516');o.ring('m',0,0,R-.045,.012,'#c9ced2',0,PI*2,1.5);o.rod('m',[-.045,0,0],[.045,0,0],.02,.02,'#aab0b4');for(let i=0;i<20;i++){const a=i/20*PI*2,b=a+(i%2?.35:-.35),s=i%4<2?.03:-.03;o.rod('m',[s,Math.sin(b)*.02,Math.cos(b)*.02],[0,Math.sin(a)*(R-.05),Math.cos(a)*(R-.05)],.0016,.0016,'#d5d9dc',4)}}
 else{const t=rear?.075:.058;o.ring('k',0,0,R-t,t,'#131415',0,PI*2,rear?1.05:1);o.ring('m',0,0,R-t*1.75,.018,'#3b4045',0,PI*2,2.6);o.rod('m',[-.07,0,0],[.07,0,0],.045,.045,'#7d8489');for(let i=0;i<5;i++)for(const s of[-.16,.16]){const a=i/5*PI*2;o.rod('m',[0,Math.sin(a)*.04,Math.cos(a)*.04],[0,Math.sin(a+s)*(R-t*1.8),Math.cos(a+s)*(R-t*1.8)],.016,.011,'#3b4045',8)}
  for(const s of rear?[1]:[1,-1]){o.rod('m',[s*.075,0,0],[s*.08,0,0],rear?.11:.14,rear?.11:.14,'#aeb4b8',28);o.rod('k',[s*.0745,0,0],[s*.0815,0,0],rear?.06:.085,rear?.06:.085,'#2a2d30',20)}}return parts(o)}
function bikeGeo(){const o=kit(),f=kit(),W='#c4c9cc';const bb=[0,.29,-.06],st=[0,.8,-.23],ht=[0,.82,.34],hb=[0,.69,.385],ax=[0,.34,-.54];
 o.rod('p',bb,st,.017,.016);o.tube('p',[ht,[0,.72,.2],[0,.5,.04],[0,.32,-.05]].map(p=>p),.02);o.tube('p',[hb,[0,.56,.24],[0,.38,.06],bb],.019);o.rod('p',[0,.85,.33],[0,.66,.395],.024,.024);
 for(const s of[1,-1]){o.rod('p',[s*.03,.29,-.08],[s*.06,.34,-.54],.011,.009);o.rod('p',[s*.02,.76,-.22],[s*.06,.34,-.54],.009,.008);o.rod('m',[s*.06,.36,-.54],[s*.055,.72,-.6],.005,.005,W);o.rod('m',[s*.055,.74,-.3],[s*.055,.74,-.82],.006,.006,W)}
 for(let i=0;i<5;i++)o.rod('m',[-.055,.742,-.34-i*.11],[.055,.742,-.34-i*.11],.004,.004,W,6);
 o.rod('m',st,[0,.9,-.262],.013,.013,W);o.side('k',[[-.4,.925],[-.33,.955],[-.2,.935],[-.09,.925],[-.1,.9],[-.22,.895],[-.36,.89]],.1,.04,'#1d1a18');o.ball('k',[0,.925,-.34],[.085,.032,.09],'#1d1a18');
 o.ring('p',.34,-.54,.375,.028,'#ffffff',.15,2.75,.35);o.rod('k',[0,.63,-.815],[0,.655,-.8],.022,.022,'#c21a14');
 o.rod('k',[-.024,.34,-.54],[-.03,.34,-.54],.045,.045,'#3a3d40',18);o.tube('k',[[-.045,.385,-.54],[-.045,.38,-.06],[-.045,.29,.03],[-.045,.2,-.06],[-.045,.295,-.54]],.006,'#26282a');o.side('p',[[-.56,.4],[-.3,.41],[-.02,.4],[.05,.33],[-.02,.36],[-.3,.375]],.012,.004);
 const sd=kit();sd.rod('m',[.05,.34,-.5],[.13,.045,-.42],.007,.006,W);
 /* 앞: 포크, 손잡이, 바구니 */
 f.rod('p',[0,.66,.395],[0,.6,.415],.024,.024);for(const s of[1,-1]){f.tube('p',[[0,.62,.41],[s*.04,.59,.42],[s*.048,.45,.465],[s*.05,.34,.54]],.011);f.rod('k',[s*.23,1.03,.27+.02],[s*.32,1.025,.235],.017,.016,'#2a1d15');f.rod('m',[s*.2,1.02,.33],[s*.29,1.0,.32],.005,.004,W,6)}
 f.rod('m',[0,.84,.335],[0,.98,.29],.012,.012,W);f.tube('m',[[-.3,1.026,.245],[-.2,1.035,.3],[-.07,.985,.31],[.07,.985,.31],[.2,1.035,.3],[.3,1.026,.245]],.011,W);
 f.ring('p',.34,.54,.375,.028,'#ffffff',.35,2.5,.35);f.ball('m',[0,.8,.44],[.035,.035,.045],W);f.ball('k',[0,.8,.475],[.03,.03,.02],'#fff3d0');f.ball('m',[.1,1.02,.3],[.022,.02,.022],W);
 for(let i=0;i<5;i++){const y=.72+i*.052,g=.0+i*.007,a=.13+g,z0=.44-g*.4,z1=.7+g;f.tube('m',[[-a,y,z0],[-a,y,z1],[a,y,z1],[a,y,z0]],i==4?.007:.0035,'#8f959a',true)}for(let i=0;i<15;i++){const t=i/14*3,x=t<1?-.14:t<2?-.14+.28*(t-1):.14,z=t<1?.44+.27*t:t<2?.71:.71-.27*(t-2);f.rod('m',[x*.93,.72,z-.005],[x*1.1,.935,z+.01],.003,.003,'#8f959a',5)}for(let i=0;i<5;i++)f.rod('m',[-.13,.72,.48+i*.052],[.13,.72,.48+i*.052],.003,.003,'#8f959a',5);
 /* 페달 */
 const c=kit();c.rod('m',[-.045,0,0],[-.052,0,0],.095,.095,'#5b6166',30);c.rod('m',[-.07,0,0],[.07,0,0],.018,.018,W);for(const s of[1,-1])c.rod('m',[s*.068,0,0],[s*.075,s*.17,0],.012,.01,W),c.rod('k',[s*.075,s*.17,0],[s*.165,s*.17,0],.022,.022,'#1b1c1e');
 return{b:parts(o),f:parts(f),c:parts(c),s:parts(sd)}}
function motoGeo(){const o=kit(),f=kit(),W='#c8cdd1',D='#2b2f33',N='#8b9297';
 /* 뼈대와 엔진 */
 o.tube('k',[[0,.92,.4],[0,.74,.42],[.0,.5,.33],[0,.3,.2],[0,.27,-.1],[0,.42,-.24],[0,.66,-.3]],.024,D);for(const s of[1,-1]){o.tube('k',[[s*.03,.9,.38],[s*.1,.8,.1],[s*.11,.72,-.2],[s*.1,.74,-.5],[s*.06,.8,-.82]],.016,D);o.tube('k',[[s*.1,.42,-.2],[s*.12,.37,-.45],[s*.11,.31,-.7]],.027,'#4a5055');o.rod('m',[s*.13,.36,-.6],[s*.12,.55,-.52],.016,.016,W);o.rod('p',[s*.12,.53,-.53],[s*.11,.72,-.45],.024,.024,'#dfe3e6');for(let i=0;i<6;i++)o.rod('m',[s*.13,.39+i*.027,-.587+i*.011],[s*.13,.398+i*.027,-.584+i*.011],.032,.032,W);
  o.rod('m',[s*.1,.34,-.1],[s*.24,.34,-.1],.011,.011,N);o.rod('k',[s*.17,.345,-.1],[s*.27,.345,-.1],.018,.018,'#17181a');o.rod('k',[s*.13,.42,-.46],[s*.24,.42,-.46],.014,.014,'#17181a')}
 o.side('m',[[-.2,.52],[-.05,.56],[.16,.52],[.22,.4],[.14,.29],[-.12,.28],[-.22,.38]],.25,.04,N);for(const s of[1,-1]){o.rod('m',[s*.11,.42,.06],[s*.15,.42,.06],.088,.078,W,28);o.rod('k',[s*.149,.42,.06],[s*.153,.42,.06],.05,.05,D,24);o.rod('m',[s*.11,.41,-.12],[s*.14,.41,-.12],.06,.052,N,24)}
 for(let i=0;i<9;i++){const g=new THREE.BoxGeometry(.235-.01*Math.abs(i-4),.009,.21);g.rotateX(.28);g.translate(0,.535+i*.021,.12+i*.0065);o.add('m',g,i%2?N:'#6d747a')}{const g=new THREE.BoxGeometry(.17,.2,.15);g.rotateX(.28);g.translate(0,.62,.145);o.add('k',g,D);const h=new THREE.BoxGeometry(.22,.05,.2);h.rotateX(.28);h.translate(0,.735,.18);o.add('m',h,W)}
 /* 배기관 */
 for(const s of[.05,-.05])o.tube('m',[[s,.66,.23],[s*1.3,.6,.36],[s*1.6-.02,.42,.37],[-.1+s*.3,.265,.24],[-.13,.25,-.02],[-.155,.27,-.25]],.019,W);o.rod('m',[-.155,.265,-.22],[-.185,.38,-.82],.03,.047,W,20);o.rod('k',[-.1852,.381,-.822],[-.186,.384,-.835],.034,.034,'#0c0c0d',16);
 /* 기름통, 옆 덮개, 안장, 꼬리 */
 {const g=new THREE.SphereGeometry(1,34,24),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const t=(z+1)/2;x*=lerp(.085,.165,Math.pow(clamp(t*1.25,0,1),.8))*(y<0?1:.95);const q=y<-.35?-.35-(y+.35)*.12:y;p.setXYZ(i,x,.86+q*.135-(1-t)*.045+t*.015,.13+z*.3)}g.computeVertexNormals();o.add('p',g);o.rod('m',[0,.985,.2],[0,1.005,.203],.035,.032,W,20)}
 o.side('k',[[-.86,.87],[-.7,.885],[-.5,.875],[-.42,.84],[-.25,.815],[-.1,.835],[-.09,.79],[-.3,.75],[-.6,.775],[-.84,.82]],.25,.055,'#1b1a1a');for(const s of[1,-1]){const g=new THREE.SphereGeometry(1,20,14);g.scale(.022,.085,.14);g.rotateX(-.25);g.translate(s*.12,.66,-.2);o.add('p',g)}
 o.side('p',[[-.95,.83],[-.8,.82],[-.6,.775],[-.62,.735],[-.82,.765],[-.95,.8]],.17,.03);o.ball('k',[0,.8,-.955],[.06,.028,.02],'#c5130d');o.ring('p',.31,-.7,.355,.075,'#ffffff',.75,2.3,.3);
 {const g=new THREE.BoxGeometry(.2,.13,.006);g.rotateX(.35);g.translate(0,.6,-1.0);o.add('k',g,'#e9ebea');o.rod('k',[0,.78,-.92],[0,.62,-.99],.012,.012,D)}for(const s of[1,-1]){o.rod('k',[s*.06,.77,-.86],[s*.15,.77,-.88],.007,.007,D);o.ball('k',[s*.165,.77,-.885],[.024,.022,.03],'#e08a1c')}
 const sd=kit();sd.rod('k',[.09,.3,-.05],[.2,.03,-.02],.013,.012,D);
 /* 앞: 포크, 전조등, 계기판, 손잡이, 거울 */
 for(const s of[1,-1]){f.rod('m',[s*.1,.95,.41],[s*.1,.6,.57],.02,.02,W);f.rod('k',[s*.1,.62,.56],[s*.1,.31,.7],.03,.028,'#3d4247');f.rod('m',[s*.06,1.0,.38],[s*.13,1.045,.35],.013,.013,W);f.rod('k',[s*.27,1.065,.315],[s*.41,1.055,.275],.021,.02,'#151617');f.rod('m',[s*.25,1.06,.37],[s*.39,1.045,.345],.006,.005,W,6);f.tube('k',[[s*.24,1.07,.33],[s*.3,1.17,.35],[s*.34,1.23,.33]],.006,D);f.ball('k',[s*.36,1.25,.33],[.065,.043,.02],D);f.ball('m',[s*.36,1.25,.312],[.056,.035,.006],'#dfe8ee');f.rod('k',[s*.09,.87,.47],[s*.18,.87,.47],.007,.007,D);f.ball('k',[s*.195,.87,.475],[.024,.024,.03],'#e08a1c')}
 f.tube('m',[[-.4,1.055,.278],[-.24,1.068,.325],[-.12,1.045,.352],[.12,1.045,.352],[.24,1.068,.325],[.4,1.055,.278]],.0125,W);for(const[y,z]of[[.95,.41],[.79,.483]])f.rod('m',[-.12,y,z],[.12,y,z],.027,.027,N);
 f.ball('p',[0,.87,.525],[.1,.1,.095],'#ffffff');f.ring('m',0,0,.094,.012,W);{const g=f.L.m.at(-1);g.rotateY(PI/2);g.translate(0,.87,.6)}f.ball('k',[0,.87,.6],[.088,.088,.032],'#fffaf0');for(const s of[.05,-.05]){f.rod('k',[s,1.0,.44],[s,1.03,.42],.045,.045,D,20);f.rod('k',[s,1.03,.4195],[s,1.032,.418],.037,.037,'#eceff0',20)}
 f.ring('p',.31,.7,.35,.062,'#ffffff',.55,2.35,.3);
 return{b:parts(o),f:parts(f),c:null,s:parts(sd)}}
const GEO={};const geo=n=>GEO[n]??={...(n=='bike'?bikeGeo():motoGeo()),w:[wheel(n,0),wheel(n,1)]};
const mv=m=>{m.castShadow=m.receiveShadow=true;m.layers.enable(MOVING);return m};
export function twoMesh(n,color){MAT();const G=geo(n),T=TWO[n],g=new THREE.Group(),tilt=new THREE.Group(),ps=[];g.add(tilt);const put=(q,to)=>{for(const b in q){const m=mv(new THREE.Mesh(q[b],b=='p'?paint(color):b=='m'?mm:km));if(b=='p')ps.push(m);to.add(m)}return to};
 const body=put(G.b,new THREE.Group());tilt.add(body);const sd=put(G.s,new THREE.Group());tilt.add(sd);const ax=new THREE.Group(),st=new THREE.Group(),inn=new THREE.Group();ax.position.copy(T.head);ax.rotation.x=-T.rake;ax.updateMatrix();inn.applyMatrix4(ax.matrix.clone().invert());ax.add(st);st.add(inn);put(G.f,inn);tilt.add(ax);
 const fw=put(G.w[0],new THREE.Group()),rw=put(G.w[1],new THREE.Group());fw.position.set(0,T.r,T.wb);rw.position.set(0,T.r,-T.wb);inn.add(fw);tilt.add(rw);let cr=null;if(G.c){cr=put(G.c,new THREE.Group());cr.position.set(0,.29,-.06);tilt.add(cr)}
 scene.add(g);return{g,tilt,body,wheels:[],R:{e:{w:T.w,zf:T.L/2,zr:-T.L/2,r:T.r,wb:T.wb,h:T.h,len:T.L}},lod:0,n,off:[],two:1,ps,sd,st,inn,fw,rw,cr,ft:0}}
export const twoPaint=(vis,c)=>{for(const m of vis.ps)m.material=paint(c)};
export const twoBurn=vis=>{burnM??=std({key:'bkB',color:0x1b1918,roughness:.95});vis.g.traverse(o=>{if(o.isMesh)o.material=burnM})};
/* 기울기, 바퀴, 페달. yaw는 초당 도는 각도 */
export function twoStep(c,dt,vf,far){const w=c.vis,on=c.driver&&!c.lay,d=(a,b,k)=>lerp(a,b,1-Math.exp(-k*dt)),yaw=dt>0?((c.h-(c.lh??c.h)+PI*3)%(PI*2)-PI)/dt:0;c.lh=c.h;const v=Math.abs(vf);w.ft=d(w.ft,on&&v<1.1?1:0,7);
 const want=c.lay?c.lay*1.38:!c.driver?-.13:-clamp(Math.atan(v*clamp(yaw,-4,4)/9.8)*1.05,-.8,.8)-.1*w.ft;c.roll=d(c.roll,want,c.lay?6:8);w.tilt.rotation.z=c.roll;w.tilt.position.y=c.lay?Math.abs(Math.sin(c.roll))*.14:0;w.tilt.rotation.x=0;
 if(far>90)return;const s=c.driver?c.steer*lerp(.55,.07,clamp(v/9,0,1)):.42;w.sa=d(w.sa||0,s,10);w.st.rotation.y=w.sa;w.sd.visible=!c.driver;c.wr+=vf/w.R.e.r*dt;w.fw.rotation.x=w.rw.rotation.x=c.wr;if(w.cr){if(on&&c.thr>0&&vf>.2)w.pa=(w.pa||0)+dt*clamp(vf*1.15,2.5,9.5);w.cr.rotation.x=w.pa||0}}
/* 타는 자세. back이면 뒷자리 */
const p=new V,fx=new THREE.Quaternion().setFromAxisAngle(new V(0,0,1),-1.05);
export function ride(b,c,back){const w=c.vis,T=TWO[w.n],bi=w.n=='bike',f=back?0:w.ft,[hy,hz]=back?T.hip2:T.hip,y=hy-f*(bi?.17:.07),z=hz+f*(bi?.2:.06),pv=b.b.Pelvis,v=Math.hypot(c.vx,c.vz),le=(back?.12:T.lean+(bi?0:clamp(v/44,0,1)*.28))*(1-.35*f),pd=w.cr?Math.sin(w.pa||0)*.05*(1-f):0;
 w.tilt.updateWorldMatrix(true,true);w.tilt.getWorldPosition(b.g.position);w.tilt.getWorldQuaternion(b.g.quaternion);b.mvd=1;b.blob.visible=false;b.i.rotation.set(0,0,0);b.i.position.set(f*.06,0,z);pv.position.set(b.px,y,b.pz);b.g.updateMatrixWorld(true);
 const hd=clamp((c.steer||0)*.35,-.4,.4);turn(b,'Pelvis',le*.45,0,pd);turn(b,'Spine',le*.45,0,pd);turn(b,'Spine1',le*.8,0,0);turn(b,'Spine2',le*1.12,0,-pd*.4);turn(b,'Neck',le*.6,hd*.4,0);turn(b,'Head',le*.12,hd,c.roll*-.5*(back?.3:1));
 const X=b.i.position.x,Z=b.i.position.z,ak=b.rest.ank,mir=(t,s)=>[t[0]*s-X,t[1],t[2]-Z];
 for(const[S,s]of[['L',1],['R',-1]]){let t,fl=0;if(back)t=bi?[.2,.33+ak,-.5]:[.22,.43+ak,-.47];else if(bi){const a=(w.pa||0)+(s>0?0:PI);t=[.115,.29+.17*Math.cos(a)+ak+.02,-.06+.17*Math.sin(a)-.09];fl=-.12-.2*Math.sin(a)}else{t=[.21,.355+ak,-.16]}
  if(s>0&&f>.01){const g=[.3,ak-.1*c.roll*0+.02,bi?-.02:-.08];t=t.map((q,i)=>lerp(q,g[i],f));if(bi)t[1]+=Math.sin(f*PI)*.1}const[x,y1,z1]=mir(t,s);leg(b,S,x,y1,z1,s*(back?.55:bi?.16:.42),.25,1);footFlex(b,S,fl);
  /* 손: 손잡이가 도는 만큼 따라간다 */if(back)p.set(s*.17-X,T.hip[0]+.16,T.hip[1]+.03-Z);else{p.set(s*T.grip[0],T.grip[1]+.035,T.grip[2]-.055);p.applyMatrix4(w.inn.matrixWorld);b.i.worldToLocal(p)}arm(b,S,p.x,p.y,p.z,s*(back?1:.75),-.55,-.55)}
 if(b.fg)for(const[o,q]of b.fg)o.quaternion.copy(q).multiply(fx)}

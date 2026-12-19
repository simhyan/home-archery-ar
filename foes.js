// 다가오는 적들의 모습. 사람은 몸, 다리, 팔을 따로 만들어 걷고 휘두르게 한다.
import * as THREE from 'three';
import {kit,SHAPES} from './dolls.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), {big,mid,small,pear,box2,box3,earTip}=SHAPES;
// 이름, 키(m), 체력, 방패가 막는 횟수, 빠르기(m/s), 멈추는 거리(m), 때리는 힘, 점수
// eye: 머리 높이(키 비율), wide: 몸 반지름(키 비율), big: 큰 적, jump: 뛰어서 옴
export const FOES=[
  {name:'칼잡이',h:1.55,hp:2,sh:0,v:1.2,stop:1.7,dmg:1,pts:10},
  {name:'자객',h:1.4,hp:1,sh:0,v:2.3,stop:1.6,dmg:1,pts:15},
  {name:'삿갓 궁수',h:1.5,hp:2,sh:0,v:1.3,stop:8,dmg:1,pts:20,bow:true},
  {name:'창방패병',h:1.6,hp:3,sh:3,v:.9,stop:1.9,dmg:1,pts:25},
  {name:'산적',h:2.05,hp:6,sh:0,v:.75,stop:2.2,dmg:2,pts:40,big:true},
  {name:'산적 두목',h:2.6,hp:16,sh:0,v:.65,stop:2.8,dmg:2,pts:150,big:true},
  {name:'멧돼지',h:1,hp:3,sh:0,v:2.5,stop:1.9,dmg:1,pts:20,beast:true,eye:.55,wide:.44},
  {name:'독두꺼비',h:1,hp:3,sh:0,v:1.3,stop:2.2,dmg:1,pts:20,beast:true,eye:.66,wide:.5,jump:true}];
for(const T of FOES){T.eye??=.733;T.wide??=.23}
const SKIN='#f4cba6', STEEL='#cfd8df', INK='#2a2329', GOLD='#e9b949', WRAP='#f3ead9';

// 휘어진 칼날: 손잡이에서 +z로 뻗는다
const sabre=(()=>{const s=new THREE.Shape();s.moveTo(0,-.08);s.quadraticCurveTo(.6,-.16,1.12,.02);s.quadraticCurveTo(1.36,.12,1.5,.36);s.quadraticCurveTo(1.18,.26,.98,.24);s.quadraticCurveTo(.5,.1,0,.09);
  return new THREE.ExtrudeGeometry(s,{depth:.03,bevelThickness:.02,bevelSize:.02,bevelSegments:2,curveSegments:10}).translate(0,0,-.015).rotateY(-Math.PI/2)})();
const hilt=a=>{a.put(new THREE.CylinderGeometry(.17,.17,.05,18),GOLD,[0,-.86,.28],1,[Math.PI/2,0,0],'gloss');a.put(box3,'#8c2f2a',[0,-.86,0],[.07,.07,.28],undefined,'gloss');a.ball('#d8392f',[0,-.9,-.36],[.06,.1,.12])};
const pole=(a,len,c='#7a4a2c')=>a.put(new THREE.CylinderGeometry(.065,.065,len,10),c,[0,-.86,len*.22],1,[Math.PI/2,0,0],'gloss');
const cap=(b,c,s=[1.09,1.04,1.06],tilt=-.22)=>{b.put(new THREE.SphereGeometry(1,30,18,0,Math.PI*2,0,Math.PI*.5),c,[0,2.8,-.05],s,[tilt,0,0]);b.ball(c,[0,2.62,-.42],[1.0,.8,.66])};
const bangs=(b,c)=>{for(const[x,r]of[[-.62,.5],[-.28,.22],[.1,-.12],[.48,-.4]])b.ball(c,[x,3.26-Math.abs(x)*.16,.66-Math.abs(x)*.2],[.26,.17,.2],[.3,0,r])};
const band=(b,c)=>{b.put(new THREE.TorusGeometry(1.03,.085,10,36),c,[0,3.02,0],[1,.95,1.2],[Math.PI/2+.06,0,0]);b.ball(c,[.2,2.8,-1.12],[.1,.42,.05],[.25,0,.3]);b.ball(c,[-.08,2.74,-1.14],[.1,.46,.05],[.25,0,-.12])};

// o: 옷, 깃, 허리띠, 바지, 신발, 피부 색
function figure(o,head,torso,right,left){
  const b=kit(mid),h=[0,2.75,0,1,.92,.92],skin=o.skin||SKIN;
  b.put(pear,o.top,[0,1.45,0],[.72,.78,.6]);
  // 엇갈려 여민 깃
  b.tube([V(.44,2.08,.3),V(.3,1.8,.5),V(.04,1.46,.64),V(-.22,1.16,.68)],.07,o.trim);b.tube([V(-.44,2.08,.3),V(-.3,1.84,.5),V(-.08,1.6,.6)],.07,o.trim);
  // 옷자락과 허리띠
  b.put(new THREE.CylinderGeometry(.7,.92,.52,28,1,true),o.top,[0,.82,0],[1,1,.86]);b.put(new THREE.TorusGeometry(.92,.035,8,32),o.trim,[0,.56,0],[1,.86,1],[Math.PI/2,0,0]);
  b.put(new THREE.CylinderGeometry(.75,.76,.24,28),o.sash,[0,1.08,0],[1,1,.86]);b.ball(o.sash,[.2,1.06,.68],[.16,.15,.1]);b.ball(o.sash,[.12,.76,.78],[.08,.3,.05],[-.12,0,-.15]);b.ball(o.sash,[.34,.8,.76],[.08,.26,.05],[-.12,0,.2]);
  b.put(big,skin,[0,2.75,0],[1,.92,.92]);
  b.eyes(h,.38,-.1,.19,o.iris||'#7a4a2a');b.two(s=>b.line(h,[[s*.14,.1],[s*.4,.2],[s*.64,.31]],.065,o.brow||INK));
  b.ball(o.nose||'#e8a883',[0,2.52,.93],[.1,.085,.09]);b.line(h,[[-.2,-.5],[0,-.43],[.2,-.5]],.035,'#6b2f2a');
  head?.(b,h);torso?.(b);
  const arm=f=>{const a=kit(mid);a.ball(o.sleeve||o.top,[0,-.34,0],[.25,.42,.25]);a.ball(o.cuff||'#4a3430',[0,-.64,0],[.2,.16,.2]);a.ball(skin,[0,-.86,0],[.19,.19,.19]);f?.(a);return a};
  const leg=kit(mid);leg.ball(o.pants,[0,-.24,0],[.33,.38,.33]);leg.put(new THREE.CylinderGeometry(.2,.17,.3,16),o.wrap||WRAP,[0,-.58,0],1);leg.ball(o.boots,[0,-.82,.12],[.24,.16,.36]);
  return{body:b,armR:arm(right),armL:arm(left),leg}}

const boar=()=>{const b=kit(mid),c='#8a5535',d='#4a2c22',l='#d9a878',h=[0,1.02,.92,.62,.58,.56];
  b.put(big,c,[0,1.02,-.1],[.8,.74,1.12]);b.ball(l,[0,.72,.02],[.6,.5,.92]);b.ball(c,h.slice(0,3),h.slice(3));
  for(const[x,z,r]of[[.5,-.5,.3],[.62,-.05,.15],[-.5,-.5,-.3],[-.62,-.05,-.15]])b.ball(d,[x,1.34,z],[.1,.36,.1],[0,0,r]);
  for(let i=0;i<9;i++){const t=i/8;b.put(earTip,d,[0,1.66+Math.sin(t*3)*.2,.9-t*1.9],[.17,.36,.2],[-.75-t*.3,0,0])}
  b.ball('#c9876a',[0,.86,1.48],[.32,.27,.24]);b.two(s=>{b.ball('#4a2420',[s*.12,.88,1.7],[.06,.09,.04],undefined,'gloss');b.put(earTip,c,[s*.48,1.52,.78],[.2,.28,.1],[.2,0,-s*.6]);
    b.tube([V(s*.26,.68,1.42),V(s*.44,.72,1.58),V(s*.5,.96,1.64),V(s*.42,1.14,1.62)],.075,'#fff6e2','gloss');b.line(h,[[s*.1,.2],[s*.26,.3],[s*.42,.4]],.06,d)});b.eyes(h,.27,.12,.14,'#c03a24');
  b.tube([V(0,1.2,-1.2),V(.1,1.36,-1.4),V(-.04,1.5,-1.44)],.06,d);
  const leg=kit(mid);leg.ball(c,[0,-.16,0],[.21,.32,.23]);leg.ball('#33211c',[0,-.48,.03],[.17,.13,.19],undefined,'gloss');return{body:b,leg}};
const toad=()=>{const b=kit(mid),c='#6f9a3c',d='#4d7429',l='#e6e0a0',h=[0,1.06,.2,1.06,.78,.92];
  b.put(big,c,[0,.8,-.2],[1.02,.76,1.02]);b.put(big,c,h.slice(0,3),h.slice(3));b.ball(l,[0,.66,.34],[.84,.58,.74]);
  b.two(s=>{b.ball(c,[s*.56,1.72,.42],[.34,.34,.34]);b.ball('#f4ee9a',[s*.58,1.75,.62],[.25,.25,.2],undefined,'gloss');b.ball('#1c1a14',[s*.58,1.73,.8],[.07,.17,.05],undefined,'gloss');b.ball('#ffffff',[s*.58-.06,1.84,.82],[.05,.05,.03],undefined,'glow');b.ball(d,[s*.54,1.96,.56],[.36,.1,.28],[.35,0,s*.28]);
    b.ball(c,[s*.95,.5,-.5],[.46,.48,.66],[0,s*.3,0]);b.ball(d,[s*1.12,.12,.1],[.3,.11,.4],[0,s*.4,0]);b.ball(c,[s*.72,.44,.62],[.2,.42,.22],[.1,0,-s*.2]);b.ball(d,[s*.78,.1,.86],[.28,.1,.28])});
  b.line(h,[[-.78,-.06],[-.4,-.2],[0,-.16],[.4,-.2],[.78,-.06]],.055,'#3a4a1e');
  for(const[x,y,z,r]of[[.3,1.72,-.1,.13],[-.36,1.66,-.26,.15],[.62,1.4,-.5,.14],[-.72,1.3,-.46,.12],[.05,1.5,-.72,.16],[-.2,1.8,.14,.09],[.86,1.16,-.1,.1],[-.9,1.06,0,.1]])b.ball('#a8bf4a',[x,y,z],r);
  const tongue=kit(mid);tongue.tube([V(0,0,0),V(0,0,.5),V(0,0,1)],.09,'#ef6f86','gloss');tongue.ball('#ef6f86',[0,0,1],[.17,.13,.15],undefined,'gloss');return{body:b,tongue}};

const MAKE=[
  // 칼잡이: 상투와 붉은 머리띠, 휘어진 칼
  ()=>figure({top:'#3f6fa8',trim:'#f3ead9',sash:'#c8372f',pants:'#e9dfcc',boots:'#3a2a28',cuff:'#2f4468'},b=>{cap(b,INK);bangs(b,INK);b.ball(INK,[0,3.9,-.3],[.34,.36,.34]);b.put(new THREE.TorusGeometry(.2,.07,8,20),'#c8372f',[0,3.64,-.26],1,[Math.PI/2-.2,0,0]);band(b,'#c8372f')},null,a=>{hilt(a);a.put(sabre,STEEL,[0,-.86,.3],1,undefined,'gloss')}),
  // 자객: 검은 복면과 긴 말총머리, 단검 둘
  ()=>figure({top:'#4a3a5c',trim:'#a86fd0',sash:'#a86fd0',pants:'#332a40',boots:'#221c2a',wrap:'#5d4a74',cuff:'#2d2438',iris:'#a04fd0'},b=>{cap(b,'#3a2f52');bangs(b,'#3a2f52');b.ball('#2d2438',[0,2.36,.1],[.95,.54,.9]);b.ball('#a86fd0',[0,3.66,-.5],[.2,.16,.2]);b.tube([V(0,3.66,-.5),V(0,3.95,-1),V(.1,3.2,-1.45),V(.05,2.3,-1.3)],.19,'#3a2f52');b.put(new THREE.TorusGeometry(.6,.17,10,26),'#a86fd0',[0,1.98,0],1,[Math.PI/2,0,0]);b.ball('#a86fd0',[.3,1.6,-.75],[.17,.5,.06],[.35,0,.25])},null,
    a=>{hilt(a);a.put(sabre,STEEL,[0,-.86,.28],[.8,.7,.55],undefined,'gloss')},a=>{hilt(a);a.put(sabre,STEEL,[0,-.86,.28],[.8,.7,.55],undefined,'gloss')}),
  // 삿갓 궁수
  ()=>figure({top:'#7c9a52',trim:'#e9dfb6',sash:'#8a5a33',pants:'#6b5236',boots:'#4a3626',cuff:'#5a3b28',iris:'#4f8a3a'},b=>{cap(b,'#4a3222');bangs(b,'#4a3222');b.put(new THREE.ConeGeometry(1.75,.95,32,1,true),'#d8b26a',[0,3.62,-.04],1,[-.08,0,0]);b.put(new THREE.ConeGeometry(1.7,.9,32,1,true),'#a8803f',[0,3.6,-.04],[-1,1,1],[-.08,0,0]);for(const[y,r]of[[3.18,1.74],[3.42,1.3],[3.66,.86]])b.put(new THREE.TorusGeometry(r,.035,6,36),'#a8803f',[0,y,-.04],1,[Math.PI/2-.08,0,0]);b.ball('#c8372f',[0,4.1,-.1],.12)},
    b=>{b.put(new THREE.CylinderGeometry(.24,.2,1.1,16),'#8a5a33',[.35,1.75,-.72],1,[0,0,-.4],'gloss');for(const x of[-.1,.04,.16])b.ball('#ffffff',[.62+x,2.42-x*.4,-.72],[.05,.2,.09],[0,0,-.4])},null,
    a=>{a.tube([V(0,-.6,-1.25),V(0,-.9,-.8),V(0,-1.02,0),V(0,-.9,.8),V(0,-.6,1.25)],.075,'#8c2f2a','gloss');a.tube([V(0,-.6,-1.25),V(0,-.56,0),V(0,-.6,1.25)],.018,'#ffffff','glow')}),
  // 창방패병: 붉은 술이 달린 투구와 비늘 갑옷
  ()=>figure({top:'#8c2f2a',trim:GOLD,sash:'#3a3036',pants:'#4a3f46',boots:'#2f2830',cuff:'#59606a',wrap:'#59606a'},b=>{cap(b,'#6d7883',[1.12,1.06,1.08],-.1);b.put(new THREE.TorusGeometry(1.08,.08,10,36),GOLD,[0,2.96,0],[1,.97,1],[Math.PI/2+.04,0,0],'gloss');b.ball(GOLD,[0,3.16,1.02],[.2,.22,.08],undefined,'gloss');b.put(new THREE.ConeGeometry(.13,.5,12),GOLD,[0,4.02,-.1],1,undefined,'gloss');for(let i=0;i<8;i++){const t=i*Math.PI/4;b.ball('#e0392e',[Math.sin(t)*.2,4.1,Math.cos(t)*.2-.1],[.09,.26,.09],[Math.cos(t)*.6,0,-Math.sin(t)*.6])}b.two(s=>b.ball('#6d7883',[s*.94,2.5,-.05],[.16,.46,.5],[0,0,s*.12]))},
    b=>{for(let r=0;r<3;r++)for(let i=-2;i<=2;i++){const t=i*.38+(r%2?.19:0);b.ball('#8a949e',[Math.sin(t)*.72,1.86-r*.22,Math.cos(t)*(.58+r*.03)],[.16,.15,.05],[0,t,0],'gloss')}},a=>{pole(a,3,'#8c2f2a');a.put(new THREE.ConeGeometry(.17,.6,4),STEEL,[0,-.86,2.45],[1,1,.5],[Math.PI/2,0,0],'gloss');a.ball('#e0392e',[0,-.86,2.08],[.17,.17,.15])}),
  // 산적: 곰 같은 덩치, 수염, 가시 방망이
  ()=>figure({top:'#7a5a3a',trim:'#4b3424',sash:'#c8702c',pants:'#4f4238',boots:'#33261f',cuff:'#4b3424',skin:'#e6ae82',brow:'#2a2018'},b=>{cap(b,'#2a2018');b.ball('#2a2018',[0,3.84,-.3],[.4,.3,.4]);band(b,'#c8702c');b.ball('#2a2018',[0,2.2,.58],[.68,.46,.42]);b.two(s=>{b.ball('#2a2018',[s*.56,2.36,.52],[.34,.36,.34]);b.ball('#3a2c20',[s*.24,2.42,.95],[.28,.1,.12],[0,0,-s*.25])});b.line([0,2.75,0,1,.92,.92],[[.5,.3],[.62,.02],[.66,-.28]],.04,'#b5604a')},
    b=>{for(let i=0;i<14;i++){const t=i*Math.PI/7;b.ball(i%2?'#c9a878':'#b8935f',[Math.sin(t)*.72,2,Math.cos(t)*.52],[.28,.2,.24],[0,t,0])}},a=>{pole(a,1.5);a.put(new THREE.CylinderGeometry(.34,.17,1.5,18),'#6b4a30',[0,-.86,1.35],1,[Math.PI/2,0,0]);for(let r=0;r<3;r++)for(let i=0;i<6;i++){const t=i*Math.PI/3+r*.5,q=.22+r*.05;a.put(new THREE.ConeGeometry(.07,.22,8),STEEL,[Math.sin(t)*(q+.1),-.86+Math.cos(t)*(q+.1),1.05+r*.4],1,[0,0,-t],'gloss')}}),
  // 산적 두목: 호랑이 가죽, 금 머리장식, 언월도
  ()=>figure({top:'#3a2c38',trim:GOLD,sash:'#c8372f',pants:'#2b2430',boots:'#1e1a22',cuff:'#8c2f2a',wrap:'#8c2f2a',skin:'#e0a57a',iris:'#e8382f',brow:'#181318'},b=>{cap(b,'#1e181f');bangs(b,'#1e181f');b.put(new THREE.CylinderGeometry(.4,.34,.34,20,1,true),GOLD,[0,3.8,-.24],1,[-.2,0,0],'gloss');b.put(new THREE.ConeGeometry(.14,.56,4),GOLD,[0,4.02,.1],[1,1,.4],undefined,'gloss');b.ball('#1e181f',[0,4.04,-.3],[.34,.34,.34]);b.tube([V(0,4.05,-.4),V(.1,4.2,-1),V(.25,3.4,-1.6),V(.2,2.2,-1.5)],.24,'#1e181f');
      b.ball('#1e181f',[0,2.06,.74],[.22,.5,.18],[-.1,0,0]);b.two(s=>{b.ball('#1e181f',[s*.28,2.38,.93],[.3,.07,.09],[0,0,s*.4]);b.ball('#1e181f',[s*.52,2.2,.84],[.06,.28,.06],[0,0,s*.2])})},
    b=>{for(let i=0;i<14;i++){const t=i*Math.PI/7;b.ball('#e8a13c',[Math.sin(t)*.78,2.02,Math.cos(t)*.56],[.3,.22,.26],[0,t,0]);if(i%2)b.ball('#2a1c14',[Math.sin(t)*.95,2.08,Math.cos(t)*.74],[.06,.2,.1],[0,t,.3])}b.two(s=>{b.ball('#8c2f2a',[s*.88,1.96,0],[.4,.3,.42],undefined,'gloss');b.ball(GOLD,[s*1,2.1,.2],[.14,.14,.1],undefined,'gloss')});b.ball('#b3202c',[0,1.25,-.66],[.92,1.1,.16],[.16,0,0])},
    a=>{pole(a,3.2,'#8c2f2a');a.put(new THREE.TorusGeometry(.12,.07,8,18),GOLD,[0,-.86,1.95],1,undefined,'gloss');a.put(sabre,STEEL,[0,-.9,2],[1.4,2.1,.95],undefined,'gloss');a.ball('#e0392e',[0,-1.02,1.8],[.13,.2,.16])}),
  boar,toad];
// 방패는 부서질 수 있어 따로 만든다
function shieldKit(){const k=kit(mid);k.ball('#7a4a2c',[0,0,0],[.82,.82,.14]);k.put(new THREE.TorusGeometry(.8,.09,10,36),GOLD,[0,0,0],1,undefined,'gloss');k.put(new THREE.TorusGeometry(.45,.05,8,30),GOLD,[0,0,.12],1,undefined,'gloss');k.ball('#c8372f',[0,0,.13],[.26,.26,.14],undefined,'gloss');for(let i=0;i<8;i++){const a=i*Math.PI/4;k.ball(GOLD,[Math.sin(a)*.63,Math.cos(a)*.63,.1],.06,undefined,'gloss')}return k}
const cache=[],meshes=list=>{const g=new THREE.Group();for(const[a,m]of list)g.add(new THREE.Mesh(a,m));return g};
const unit=k=>FOES[k].beast?2:3.75;   // 그림 단위로 잰 키
function parts(k){if(!cache[k]){const m=MAKE[k](),c={f:FOES[k].h/unit(k)};for(const n in m)c[n]=m[n].bake(c.f);if(FOES[k].sh)c.shield=shieldKit().bake(c.f);cache[k]=c}return cache[k]}
let warmed=0;export const warm=()=>{if(warmed<FOES.length)parts(warmed++)};   // 한 번에 하나씩 미리 만든다

const blob=new THREE.CircleGeometry(1,28).rotateX(-Math.PI/2),blobMat=new THREE.MeshBasicMaterial({color:'#0b1418',transparent:true,opacity:.34,depthWrite:false});
const plane=new THREE.PlaneGeometry(1,1),flat=c=>new THREE.MeshBasicMaterial({color:c}),barBack=flat('#14210f'),barGood=flat('#4fc24a'),barBig=flat('#e8382f'),names=[];
function nameMat(k){if(names[k])return names[k];const c=document.createElement('canvas');c.width=384;c.height=80;const g=c.getContext('2d');g.font='800 54px "Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=12;g.strokeStyle='#1a1418';g.strokeText(FOES[k].name,192,42);g.fillStyle=FOES[k].big?'#ffd35c':'#ffffff';g.fillText(FOES[k].name,192,42);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return names[k]=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false})}

export function makeFoe(k){
  const T=FOES[k],c=parts(k),f=c.f,o=new THREE.Group(),rig=new THREE.Group(),body=meshes(c.body),shadow=new THREE.Mesh(blob,blobMat);shadow.scale.setScalar(T.beast?T.h*.6:1.1*f);shadow.position.y=.01;rig.add(body);o.add(rig,shadow);
  // 머리 위 이름과 체력
  const tag=new THREE.Group(),back=new THREE.Mesh(plane,barBack),fill=new THREE.Mesh(plane,T.big?barBig:barGood),label=new THREE.Mesh(plane,nameMat(k));back.scale.set(.72,.085,1);fill.position.z=.004;label.scale.set(.96,.2,1);label.position.y=.15;tag.add(back,fill,label);tag.position.y=T.h*(T.beast?1.22:T.bow?1.24:1.2);o.add(tag);
  const base={o,rig,tag,shadow,shield:null,life(x){fill.scale.set(.68*Math.max(.001,x),.05,1);fill.position.x=-.34*(1-x)}};
  if(T.jump){const tongue=meshes(c.tongue);tongue.position.set(0,.92*f,.95*f);tongue.visible=false;body.add(tongue);
    return{...base,pose(walk,s,t,w,hurt){const q=t%1,up=s?0:q<.5?Math.sin(q*2*Math.PI):0,land=s?0:q>=.5&&q<.7?1-(q-.5)*5:0;rig.position.y=up*.55;body.scale.set(1+land*.14,1-land*.2+up*.08,1);body.rotation.x=-up*.25-hurt*.3;
      if(s===1){const u=Math.min(1,t/w);body.scale.set(1+u*.1,1-u*.12+Math.sin(t*22)*.015*u,1);body.rotation.x=-.28*u}tongue.visible=s===2&&t<.4;if(tongue.visible)tongue.scale.z=.3+2.4*Math.sin(Math.min(1,t/.4)*Math.PI)}}}
  if(T.beast){const legs=[[-.42,.55],[.42,.55],[-.42,-.65],[.42,-.65]].map(([x,z])=>{const l=meshes(c.leg);l.position.set(x*f,.6*f,z*f);rig.add(l);return l});
    return{...base,pose(walk,s,t,w,hurt){const a=walk*5.5;legs.forEach((l,i)=>l.rotation.x=s?0:Math.sin(a+(i===0||i===3?0:Math.PI))*.85);body.position.set(0,s?0:Math.abs(Math.sin(a))*.07,0);body.rotation.x=s?0:Math.sin(a)*.07;rig.position.z=0;
      if(s===1){const u=Math.min(1,t/w);rig.position.z=-.35*u;body.rotation.x=.22*u;legs[0].rotation.x=-Math.abs(Math.sin(t*9))*.7}else if(s===2){const q=Math.max(0,1-t*2.5);rig.position.z=.6*q;body.rotation.x=-.3*q}body.rotation.x-=hurt*.25}}}
  const armR=meshes(c.armR),armL=meshes(c.armL),legR=meshes(c.leg),legL=meshes(c.leg);let shield=null;
  armR.position.set(-.82*f,1.95*f,0);armL.position.set(.82*f,1.95*f,0);legR.position.set(-.36*f,.98*f,0);legL.position.set(.36*f,.98*f,0);body.add(armR,armL);rig.add(legR,legL);
  if(c.shield){shield=meshes(c.shield);shield.position.set(.3*f,1.42*f,1.02*f);body.add(shield)}
  // walk: 걸은 거리, s: 0 걷기 1 겨누기(치켜들기) 2 내리치기, t: 그 동작을 시작한 뒤 시간(초), w: 겨누는 시간
  return{...base,shield,pose(walk,s,t,w,hurt){const a=walk*5.1/T.h,sw=s?0:Math.sin(a);legR.rotation.x=sw*.75;legL.rotation.x=-sw*.75;body.position.y=s?0:Math.abs(Math.cos(a))*.05;body.rotation.set((k===1&&!s?.25:0)-hurt*.5,s?0:sw*.08,s?0:Math.cos(a)*.05);
    const up=Math.min(1,t/w);let R=-.95+sw*.18,L=-sw*.5;
    if(T.bow){R=s===1?-1.45+up*.1:-.2-sw*.4;L=s?-1.5:-.5;armR.rotation.z=s===1?up*.5:0;body.rotation.y+=s?-.35:0}
    else if(s===1){R=-.95-1.75*up;body.rotation.x-=.16*up}else if(s===2){R=-2.7+2.3*Math.min(1,t/.14);body.rotation.x+=.3*Math.max(0,1-t*2)}
    if(shield)L=-1;if(k===1)L=s===1?R:s===2?R:.5+sw*.2;if(k===1&&!s)R=.5-sw*.2;armR.rotation.x=R;armL.rotation.x=L}}}

// 둘레에 세우는 마을 풍경: 등불, 대나무 울타리, 꽃
export function makeVillage(){
  const k=kit(mid),bam='#c9b27a',at=(a,r,f)=>{const s=Math.sin(a),c=-Math.cos(a);f((x,y,z)=>V(s*r+x*-c-z*s,y,c*r+x*s-z*c),a)}; // 자리(a,r)에서 사람 쪽을 앞으로 본 좌표
  for(const a of[-1.62,-.62,.62,1.62])at(a,7.2,q=>{k.tube([q(0,0,0),q(.03,.9,0),q(0,2,0)],.06,bam);k.tube([q(-.1,1.9,0),q(.3,2.02,0),q(.62,1.94,0)],.04,bam);k.tube([q(.55,1.94,0),q(.55,1.8,0)],.012,INK);const p=q(.55,1.6,0);k.ball('#ff8a4a',[p.x,p.y,p.z],[.17,.2,.17],undefined,'glow');k.ball('#ffe2a0',[p.x,p.y-.02,p.z],[.175,.1,.175],undefined,'glow');for(const y of[1.4,1.8])k.put(new THREE.CylinderGeometry(.12,.12,.05,16),'#8c2f2a',[p.x,y,p.z],1)});
  for(const a0 of[-1.36,-.98,-.36,.2,.82,1.2])at(a0,7.6,q=>{for(const x of[0,.75,1.5])k.tube([q(x,0,0),q(x+.02,.62,0)],.05,bam);k.tube([q(-.2,.42,.05),q(.75,.45,.05),q(1.75,.4,.05)],.035,bam);k.tube([q(-.15,.22,.05),q(1.7,.24,.05)],.03,bam)});
  let z=7;const rnd=()=>(z=(z*16807)%2147483647)/2147483647;
  for(let i=0;i<34;i++)at((rnd()-.5)*3.2,5.4+rnd()*3.2,q=>{const y=.12+rnd()*.12,c=['#8f7fe0','#f2c84a','#ef8fb0'][i%3],p=q(0,y,0);k.ball('#5f8f3a',[p.x,y*.5,p.z],[.02,y*.55,.02]);for(let j=0;j<5;j++){const t=j*1.2566;k.ball(c,[p.x+Math.sin(t)*.055,p.y,p.z+Math.cos(t)*.055],[.042,.02,.042])}k.ball('#fff3b0',[p.x,p.y+.01,p.z],.025)});
  return meshes(k.bake(1))}

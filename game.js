import * as THREE from 'three';
const $=id=>document.getElementById(id), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

// 조절할 값들
const FACE_R=.4, BUTT_R=.46, FACE_Y=1.2, FACE_Z=.062;   // 과녁 반지름·높이(m)
const V_MIN=10, V_MAX=28, G=V(0,-9.8,0);                 // 화살 속도(m/s)
const ENDS=3, SHOTS=3, MIN_DRAW=.15, NEAR=1.5, FAR=18;

const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.domElement.className='gl';
document.body.prepend(renderer.domElement);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.xr.enabled=true;
renderer.xr.setReferenceSpaceType('local');
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(38,1,.02,120);
scene.add(new THREE.HemisphereLight(0xffffff,0x9a9a88,2.2));
const sun=new THREE.DirectionalLight(0xffffff,1.6); sun.position.set(2,6,4); scene.add(sun);
function resize(){if(renderer.xr.isPresenting)return;renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

// ---------- 모양 ----------
const mat=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:.75,...o});
const RING=['#ffffff','#ffffff','#17242b','#17242b','#41b7e6','#41b7e6','#e8382f','#e8382f','#ffd92e','#ffd92e'];
function drawFace(g,c,R){
  for(let i=0;i<10;i++){g.beginPath();g.arc(c,c,R*(10-i)/10,0,7);g.fillStyle=RING[i];g.fill();
    g.lineWidth=Math.max(1,R*.006);g.strokeStyle=(i===2||i===3)?'#fff':'#17242b';g.stroke()}
  g.beginPath();g.arc(c,c,R*.05,0,7);g.stroke();
}
function faceTexture(){const c=document.createElement('canvas');c.width=c.height=1024;drawFace(c.getContext('2d'),512,510);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function bar(a,b,r,m){const d=b.clone().sub(a),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),10),m);
  o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}

const target=new THREE.Group();
{ const straw=mat('#d9b777'),wood=mat('#8a5a34');
  const butt=new THREE.Mesh(new THREE.CylinderGeometry(BUTT_R,BUTT_R,.12,48),straw);butt.rotation.x=Math.PI/2;butt.position.y=FACE_Y;
  const face=new THREE.Mesh(new THREE.CircleGeometry(FACE_R,64),new THREE.MeshStandardMaterial({map:faceTexture(),roughness:.9}));face.position.set(0,FACE_Y,FACE_Z);
  target.add(butt,face,bar(V(-.42,0,.05),V(-.1,1.75,-.09),.022,wood),bar(V(.42,0,.05),V(.1,1.75,-.09),.022,wood),bar(V(0,0,-.62),V(0,1.7,-.1),.022,wood),bar(V(-.34,.62,.07),V(.34,.62,.07),.022,wood));
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,5,64,64,64);gr.addColorStop(0,'#0008');gr.addColorStop(1,'#0000');g.fillStyle=gr;g.fillRect(0,0,128,128);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.set(0,.004,-.22);target.add(sh);
}
target.visible=false;scene.add(target);

// 화살: 촉이 원점, 몸통은 +z 쪽
const aShaft=new THREE.CylinderGeometry(.0034,.0034,.68,8).rotateX(Math.PI/2).translate(0,0,.36), aTip=new THREE.ConeGeometry(.005,.03,8).rotateX(-Math.PI/2).translate(0,0,.015);
const fs=new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(.03,.014),new THREE.Vector2(.075,.014),new THREE.Vector2(.08,0)]);
const aFin=new THREE.ShapeGeometry(fs).rotateY(-Math.PI/2).translate(0,.004,.6);
const mShaft=mat('#22282c'),mTip=mat('#c8ccd0',{metalness:.6,roughness:.3}),mFin=[mat('#e8382f',{side:2}),mat('#ffd92e',{side:2}),mat('#ffd92e',{side:2})];
function makeArrow(){const g=new THREE.Group();g.add(new THREE.Mesh(aShaft,mShaft),new THREE.Mesh(aTip,mTip));
  mFin.forEach((m,i)=>{const f=new THREE.Mesh(aFin,m);f.rotation.z=i*Math.PI*2/3;g.add(f)});return g}

// 활: 눈 위치에 붙어 따라다님
const bow=new THREE.Group(), BOW=V(.068,-.07,-.7);
let string,nocked,sight;
{ const wood=mat('#b5342b'),limb=mat('#f1ece0'),tilt=new THREE.Group();tilt.position.copy(BOW);tilt.rotation.z=-.16;bow.add(tilt);
  const up=[V(0,.1,0),V(0,.24,-.015),V(0,.4,.05),V(0,.52,.13),V(0,.57,.12)];
  tilt.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0,-.12,0),V(0,-.05,.015),V(0,.03,.0),V(0,.12,0)]),20,.0085,10),wood));
  for(const s of[1,-1])tilt.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(up.map(p=>V(0,p.y*s,p.z))),30,.005,8),limb));
  string=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(),V(),V()]),new THREE.LineBasicMaterial({color:0xffffff}));string.frustumCulled=false;bow.add(string);
  tilt.updateMatrix();string.userData.tips=[V(0,.57,.12).applyMatrix4(tilt.matrix),V(0,-.57,.12).applyMatrix4(tilt.matrix)];
  nocked=makeArrow();bow.add(nocked);
  sight=new THREE.Group();const sm=c=>new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true});
  const ring=(a,b,c)=>{const m=new THREE.Mesh(new THREE.RingGeometry(a,b,40),sm(c));m.renderOrder=9;sight.add(m)};
  ring(.0175,.0215,'#101a20');ring(.0185,.0205,'#ffffff');ring(0,.0028,'#101a20');ring(0,.0018,'#ffffff');sight.position.z=-1;bow.add(sight);
}
bow.visible=false;scene.add(bow);
function poseBow(d){const n=V(.045-.02*d,-.075-.025*d,-.5+.17*d),p=string.geometry.attributes.position,t=string.userData.tips;
  [t[0],n,t[1]].forEach((q,i)=>p.setXYZ(i,q.x,q.y,q.z));p.needsUpdate=true;
  const dir=V(.045,-.062,-.66).sub(n).normalize();nocked.quaternion.setFromUnitVectors(V(0,0,-1),dir);nocked.position.copy(n).addScaledVector(dir,.7)}

const reticle=new THREE.Mesh(new THREE.RingGeometry(.14,.18,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffd92e,side:2}));reticle.visible=false;scene.add(reticle);

// 연습장(카메라 없이 할 때만)
const field=new THREE.Group();
{ const grass=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.MeshBasicMaterial({color:'#6fa653'}));grass.rotation.x=-Math.PI/2;grass.position.y=-.01;field.add(grass);
  for(let i=0;i<9;i++){const l=new THREE.Mesh(new THREE.PlaneGeometry(40,.06),new THREE.MeshBasicMaterial({color:'#e9f0df'}));l.rotation.x=-Math.PI/2;l.position.z=-3*i;field.add(l)}
  const tree=new THREE.MeshBasicMaterial({color:'#3f7446'});for(let i=0;i<34;i++){const s=2.5+((i*37)%10)/4,m=new THREE.Mesh(new THREE.SphereGeometry(s,12,8),tree);m.position.set(-40+i*2.5,s*.5,-45-(i*13%7));field.add(m)}
}
field.visible=false;scene.add(field);

// ---------- 상태 ----------
const S={mode:null,state:'home',shots:[],wind:0,useWind:false,dist:5,draw:0,head:V(0,1.5,0),quat:new THREE.Quaternion(),tracked:false,yaw:0,pitch:0,timer:0,blocked:false};
let flying=null,stuck=[],loose=[],session=null,hitSrc=null,lastHit=null,anchor=null,anchorOff=null,press=null,wobble=null,wantAnchor=false;
const faceCenter=()=>target.localToWorld(V(0,FACE_Y,FACE_Z));
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function say(t){const m=$('msg');if(m.textContent!==t)m.textContent=t;m.hidden=!t}
function setState(s){S.state=s;S.draw=0;press=null;
  $('home').hidden=s!=='home';$('hud').hidden=s==='home';
  const play=['aim','flying','break'].includes(s);
  $('board').style.visibility=play?'':'hidden';$('mini').style.visibility=play?'':'hidden';$('pow').hidden=!['aim','flying'].includes(s);
  $('adjBar').hidden=s!=='adjust';$('nextBar').hidden=s!=='break';$('result').hidden=s!=='result';
  reticle.visible=false;target.visible=!['home','scan'].includes(s);bow.visible=s==='aim'||s==='flying';
  if(s!=='aim')say('');
  if(s==='home'){bow.visible=field.visible=false}
}
const scoreOf=r=>r<=FACE_R?Math.max(1,10-Math.floor(r/(FACE_R/10)-1e-9)):0;
function chipStyle(el,s){el.textContent=s==null?'':s.x?'X':s.n||'M';const c=s&&s.n?RING[s.n-1]:'#fff';el.style.background=c;el.style.color=c==='#17242b'?'#fff':'#101a20';el.style.borderColor=s?'#101a20':'#cdd4d8'}
const endNo=()=>Math.min(ENDS-1,Math.floor((S.shots.length-(S.state==='break'||S.state==='flying'&&!flying?1:0))/SHOTS));
const sum=a=>a.reduce((t,s)=>t+s.n,0);
function board(){const e=Math.max(0,endNo()),cur=S.shots.slice(e*SHOTS,e*SHOTS+SHOTS);
  document.querySelectorAll('.chip').forEach((c,i)=>chipStyle(c,cur[i]));$('tot').textContent=sum(S.shots);
  $('info').textContent=`${e+1}/${ENDS}회전 · ${S.dist.toFixed(1)}m`+(S.useWind?` · 바람 ${S.wind<0?'←':'→'} ${Math.abs(S.wind).toFixed(1)}`:'');
  const g=$('mini').getContext('2d');g.clearRect(0,0,276,276);drawFace(g,138,118);
  cur.forEach(s=>{if(s.p){g.beginPath();g.arc(138+s.p.x/FACE_R*118,138-s.p.y/FACE_R*118,8,0,7);g.fillStyle='#39d353';g.fill();g.lineWidth=3;g.strokeStyle='#101a20';g.stroke()}})}
function clearArrows(){stuck.forEach(a=>target.remove(a));loose.forEach(a=>scene.remove(a));stuck=[];loose=[];if(flying)scene.remove(flying.mesh);flying=null;wobble=null}
function newWind(){S.wind=S.useWind?(Math.random()<.5?-1:1)*(.5+Math.random()*2.5):0}
function startGame(){S.dist=flat(S.head,target.position);S.shots=[];clearArrows();newWind();setState('aim');board()}
const key=()=>`archery-best-${Math.round(S.dist)}${S.useWind?'w':''}`;
function finish(){const t=sum(S.shots);let best=0;try{best=+localStorage.getItem(key())||0;if(t>best)localStorage.setItem(key(),t)}catch{}
  setState('result');$('rh').textContent=`${S.dist.toFixed(1)}m${S.useWind?' · 바람':''} 기록`;$('rt').innerHTML=`${t}<small> / 90점</small>`;
  const e=[0,1,2].map(i=>`${i+1}회전 ${sum(S.shots.slice(i*3,i*3+3))}점`).join(', ');
  $('rends').textContent=`${e}. `+(t>best&&best?`최고 기록을 ${t-best}점 넘었습니다.`:t>best?'이 거리 첫 기록입니다.':`이 거리 최고 기록은 ${best}점입니다.`)}

// ---------- 화살 ----------
function shoot(draw){
  const f=V(0,0,-1).applyQuaternion(S.quat), start=V(.045,-.062,-.66).applyQuaternion(S.quat).add(S.head);
  // 끝까지 당겼을 때 조준점에 맞도록 맞춘 조준기
  const aim=S.head.clone().addScaledVector(f,S.head.distanceTo(faceCenter())), t=aim.distanceTo(start)/V_MAX;
  const v=aim.sub(start).divideScalar(t).addScaledVector(G,-t/2).normalize().multiplyScalar(V_MIN+(V_MAX-V_MIN)*draw);
  const mesh=makeArrow();scene.add(mesh);flying={mesh,p:start,v,age:0};placeArrow(flying);
  nocked.visible=false;setState('flying');sound('shoot');buzz(25)}
function placeArrow(a){a.mesh.position.copy(a.p);a.mesh.quaternion.setFromUnitVectors(V(0,0,-1),a.v.clone().normalize())}
function stepArrow(dt){
  const acc=G.clone().addScaledVector(V(1,0,0).applyQuaternion(target.quaternion),S.wind);
  const n=Math.ceil(dt*240),h=dt/n;
  for(let i=0;i<n&&flying;i++){const a=flying,prev=a.p.clone();
    a.p.addScaledVector(a.v,h).addScaledVector(acc,h*h/2);a.v.addScaledVector(acc,h);a.age+=h;
    const l0=target.worldToLocal(prev),l1=target.worldToLocal(a.p.clone());
    if(l0.z>=FACE_Z&&l1.z<FACE_Z){const k=(l0.z-FACE_Z)/(l0.z-l1.z),q=l0.lerp(l1,k),dx=q.x,dy=q.y-FACE_Y,r=Math.hypot(dx,dy);
      if(r<=BUTT_R){placeArrow(a);scene.remove(a.mesh);target.add(a.mesh);
        a.mesh.quaternion.premultiply(target.quaternion.clone().invert());
        a.mesh.position.copy(q).add(V(0,0,-.07).applyQuaternion(a.mesh.quaternion));
        stuck.push(a.mesh);wobble={m:a.mesh,q:a.mesh.quaternion.clone(),t:0};land(scoreOf(r),{x:dx,y:dy},r<=FACE_R/20);return}}
    if(a.p.y<=target.position.y){a.p.y=target.position.y-.03;placeArrow(a);loose.push(a.mesh);land(0);return}
    if(a.age>4){scene.remove(a.mesh);land(0);return}
  }
  if(flying)placeArrow(flying)}
function land(n,p,x){flying=null;S.shots.push({n,p,x});sound(p?'hit':'miss');if(n>=9)sound('gold');buzz(p?60:15);
  const e=$('pop');e.textContent=n?(x?'X':n):'빗나감';e.style.fontSize=n?'':'56px';e.style.color=n>=9?'#ffd92e':'#fff';e.classList.remove('on');void e.offsetWidth;e.classList.add('on');
  board();S.timer=1.2}
function afterShot(){nocked.visible=true;
  if(S.shots.length%SHOTS===0){setState('break');board();const e=sum(S.shots.slice(-SHOTS));
    $('next').textContent=S.shots.length>=ENDS*SHOTS?'결과 보기':'화살 뽑고 다음 회전';say(`이번 회전 ${e}점.`+(S.mode==='ar'?' 과녁에 가까이 가서 봐도 됩니다.':''))}
  else{newWind();setState('aim');board()}}

// ---------- 소리·진동 ----------
let ac;const buzz=n=>{try{navigator.vibrate?.(n)}catch{}};
function wakeAudio(){try{ac??=new AudioContext();ac.resume()}catch{}}
function sound(k){if(!ac)return;const t=ac.currentTime,tone=(f,f2,d,v,at=0,type='sine')=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t+at);o.frequency.exponentialRampToValueAtTime(f2,t+at+d);g.gain.setValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.001,t+at+d);o.connect(g).connect(ac.destination);o.start(t+at);o.stop(t+at+d)};
  const noise=(d,f,v)=>{const b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length)**2;const s=ac.createBufferSource(),l=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;l.type='lowpass';l.frequency.value=f;g.gain.value=v;s.connect(l).connect(g).connect(ac.destination);s.start()};
  if(k==='shoot'){tone(210,85,.16,.35,0,'triangle');noise(.22,2600,.25)}
  if(k==='hit'){tone(150,55,.14,.7);noise(.09,900,.8)}
  if(k==='miss')noise(.14,400,.4);
  if(k==='gold'){tone(880,880,.18,.16,.12);tone(1318,1318,.35,.16,.24)}}

// ---------- 입력 ----------
const ui=$('ui');
ui.addEventListener('pointerdown',e=>{if(e.target.closest('button,label,#home,#result')||press)return;
  if(S.state==='scan'){place();return}
  if(S.state!=='aim'||S.blocked)return;press={id:e.pointerId,y:e.clientY,x:e.clientX,py:e.clientY,full:false};try{ui.setPointerCapture(e.pointerId)}catch{}});
ui.addEventListener('pointermove',e=>{
  if(S.mode==='practice'){
    if(e.pointerType==='mouse'){S.yaw=-(e.clientX/innerWidth-.5)*.5;S.pitch=-(e.clientY/innerHeight-.5)*.4}
    else if(press?.id===e.pointerId){S.yaw+=(e.clientX-press.x)*-.0006;S.pitch+=(e.clientY-press.py)*-.0006;press.x=e.clientX;press.py=e.clientY;S.yaw=clamp(S.yaw,-.4,.4);S.pitch=clamp(S.pitch,-.3,.3)}}
  else if(press?.id===e.pointerId)S.draw=clamp((e.clientY-press.y)/(innerHeight*.3),0,1)});
ui.addEventListener('pointerup',e=>{if(press?.id!==e.pointerId)return;press=null;const d=S.draw;S.draw=0;if(S.state==='aim'&&!S.blocked&&S.tracked&&d>=MIN_DRAW)shoot(d)});
ui.addEventListener('pointercancel',e=>{if(press?.id===e.pointerId){press=null;S.draw=0}});
ui.addEventListener('contextmenu',e=>e.preventDefault());
$('next').onclick=()=>{if(S.shots.length>=ENDS*SHOTS)return finish();clearArrows();newWind();setState('aim');board()};
$('again').onclick=()=>{clearArrows();setState('adjust');if(S.mode==='practice'||flat(S.head,target.position)>=NEAR)startGame()};
$('move').onclick=()=>{clearArrows();setState('adjust')};
$('start').onclick=startGame;
$('near').onclick=()=>shift(-1);$('far').onclick=()=>shift(1);
$('quit').onclick=()=>session?session.end():goHome();
function goHome(){clearArrows();S.mode=null;nocked.visible=true;setState('home');resize()}

// ---------- 과녁 세우기 ----------
function faceUser(){target.rotation.set(0,Math.atan2(S.head.x-target.position.x,S.head.z-target.position.z),0);target.updateMatrixWorld(true)}
function shift(m){const d=flat(S.head,target.position),n=clamp(d+m,NEAR,FAR),k=V(target.position.x-S.head.x,0,target.position.z-S.head.z);
  if(d<.05)k.set(0,0,-1).applyQuaternion(S.quat).setY(0);k.normalize();target.position.x=S.head.x+k.x*n;target.position.z=S.head.z+k.z*n;faceUser();if(anchor)anchorOff=null}
function place(){if(!reticle.visible)return;target.position.copy(reticle.position);setState('adjust');if(flat(S.head,target.position)<NEAR)shift(0);faceUser();buzz(30);dropAnchor();wantAnchor=true}
function dropAnchor(){try{anchor?.delete()}catch{}anchor=anchorOff=null}

// ---------- AR ----------
async function startAR(){wakeAudio();$('goAR').disabled=true;
  try{const s=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['local','hit-test','dom-overlay'],optionalFeatures:['anchors'],domOverlay:{root:ui}});
    session=s;s.addEventListener('end',()=>{session=null;hitSrc=null;lastHit=null;wantAnchor=false;dropAnchor();$('goAR').disabled=false;goHome()});
    await renderer.xr.setSession(s);
    hitSrc=await s.requestHitTestSource({space:await s.requestReferenceSpace('viewer')});
    S.mode='ar';S.tracked=false;S.useWind=$('wind').checked;field.visible=false;scene.background=null;setState('scan');
  }catch(e){console.warn(e);if(session)session.end();$('goAR').disabled=false;
    $('note').textContent=e.name==='NotAllowedError'?'카메라 사용을 허용해야 AR로 할 수 있습니다. 다시 눌러 허용해 주세요.':'AR을 켜지 못했습니다. 크롬과 "Google Play 서비스(AR)"를 업데이트한 뒤 다시 해 주세요.'}}
function startPractice(){wakeAudio();S.mode='practice';S.tracked=true;S.useWind=$('wind').checked;S.yaw=S.pitch=0;S.head.set(0,1.5,0);scene.background=new THREE.Color('#bfe3f2');field.visible=true;
  target.position.set(0,0,-8);faceUser();setState('adjust')}
$('goAR').onclick=startAR;$('goPr').onclick=startPractice;$('goPr').disabled=false;
(async()=>{let ok=false;try{ok=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar')}catch{}
  $('goAR').disabled=!ok;
  $('note').textContent=ok?'주변이 밝고 넓은 곳에서 하세요. 움직이기 전에 발밑과 뒤쪽을 살펴보세요.':!isSecureContext?'이 주소로는 AR이 열리지 않습니다. https 주소로 열어 주세요.':/iPhone|iPad/.test(navigator.userAgent)?'아이폰 사파리는 AR을 지원하지 않습니다. 연습은 할 수 있습니다.':'이 기기에서는 AR을 쓸 수 없습니다. 안드로이드 폰의 크롬에서 열어 주세요.'})();

function arFrame(frame){const ref=renderer.xr.getReferenceSpace(),pose=ref&&frame.getViewerPose(ref);
  S.tracked=!!pose;if(!pose)return;
  const{position:p,orientation:o}=pose.transform;S.head.set(p.x,p.y,p.z);S.quat.set(o.x,o.y,o.z,o.w);
  if(S.state==='scan'&&hitSrc){reticle.visible=false;lastHit=null;
    for(const h of frame.getHitTestResults(hitSrc)){const q=h.getPose(ref);if(!q)continue;const m=q.transform.matrix;
      if(m[5]>.85&&p.y-m[13]>.4){reticle.position.set(m[12],m[13],m[14]);reticle.visible=true;lastHit=h;break}}}
  if(wantAnchor){wantAnchor=false;const h=lastHit;if(h?.createAnchor)h.createAnchor().then(a=>{if(session&&target.visible)anchor=a;else a.delete()}).catch(()=>{})}
  // 폰이 공간을 다시 계산해도 과녁이 제자리에 있게 함
  if(anchor&&!flying){const q=frame.getPose(anchor.anchorSpace,ref);if(q){const a=q.transform.position;if(!anchorOff)anchorOff=target.position.clone().sub(a);else target.position.set(a.x+anchorOff.x,a.y+anchorOff.y,a.z+anchorOff.z)}}}

// ---------- 매 화면 ----------
let last=0,clock=0;
function tick(time,frame){const dt=clamp((time-last)/1000,0,.05);last=time;clock+=dt;
  if(S.mode==='ar'&&frame)arFrame(frame);
  if(S.mode==='practice'){const w=S.state==='aim'?.0035:0;
    S.quat.setFromEuler(new THREE.Euler(S.pitch+w*Math.sin(clock*1.7)+w*.4*Math.sin(clock*4.1),S.yaw+w*Math.sin(clock*1.13+1),0,'YXZ'));
    camera.position.copy(S.head);camera.quaternion.copy(S.quat);if(press&&S.state==='aim')S.draw=Math.min(1,S.draw+dt/.9)}
  update(dt);renderer.render(scene,camera)}
function update(dt){
  target.updateMatrixWorld(true);
  if(press&&S.draw>=1&&!press.full){press.full=true;buzz(15)}
  if(S.state==='scan')say(!S.tracked?'폰을 천천히 좌우로 움직여 주세요':reticle.visible?'노란 원이 놓인 곳을 누르면 과녁이 섭니다':'바닥을 비추고 폰을 천천히 움직여 주세요');
  if(S.state==='adjust')say(`과녁까지 ${flat(S.head,target.position).toFixed(1)}m`);
  if(S.state==='aim'){const back=S.mode==='ar'?S.dist*.9-flat(S.head,target.position):0;S.blocked=back>0||!S.tracked;
    if(S.blocked){press=null;S.draw=0}
    say(!S.tracked?'위치를 놓쳤습니다. 폰을 천천히 움직여 주세요':back>0?`쏘던 자리로 ${Math.max(.1,back+S.dist*.1).toFixed(1)}m 물러나 주세요`:S.draw>=1?'조준점을 과녁에 맞추고 손을 떼세요':S.draw>0?'덜 당기면 화살이 아래로 떨어집니다':S.shots.length?'':S.mode==='ar'?'화면을 누른 채 아래로 당기세요':'누르고 있으면 활이 당겨집니다')}
  if(flying)stepArrow(dt);else if(S.state==='flying'&&(S.timer-=dt)<=0)afterShot();
  if(wobble){wobble.t+=dt;const w=.05*Math.exp(-7*wobble.t)*Math.sin(70*wobble.t);wobble.m.quaternion.copy(wobble.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),w));if(wobble.t>1)wobble=null}
  bow.position.copy(S.head);bow.quaternion.copy(S.quat);bow.visible=bow.visible&&S.tracked||((S.state==='aim'||S.state==='flying')&&S.tracked);
  poseBow(S.draw);$('pow').firstElementChild.style.transform=`scaleY(${S.draw})`;$('pow').classList.toggle('full',S.draw>=1)}
renderer.setAnimationLoop(tick);
setState('home');
window.game={S,shoot,target,scoreOf,update,reticle,get flying(){return flying},faceCenter,startGame,THREE};

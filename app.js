import * as THREE from 'three';
import {createNet} from './net.js';
import {V,FACE_R,BUTT_R,FACE_Z,COLORS,RING,drawFace,makeTarget,makeArrow,makeBow,makeField} from './models.js';
import {makeScope} from './scope.js';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), num=v=>Number.isFinite(v)?v:0;

// ---------- 조절할 값들 ----------
const V_MIN=20, V_MAX=55, G0=V(0,-9.8,0);               // 화살 속도(m/s)
const ENDS=3, SHOTS=3, MIN_DRAW=.15, NEAR=1.2, MAXP=4;
const DISTS=[3,5,10,15,20,30,50,70], FIRST=10;            // 과녁 거리 단계(m)
const zoomFor=d=>clamp(d*.3,1.6,14);                     // 조준경 배율: 10m에서 3배
const SIZES={big:1,small:.5};

const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.domElement.className='gl';$('ui').before(renderer.domElement);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(38,1,.02,260);
scene.add(new THREE.HemisphereLight(0xffffff,0x9a9a88,2.2));
const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(2,6,4);scene.add(sun);
const{target,stand,shade}=makeTarget(),{bow,poseBow}=makeBow(),field=makeField(),scope=makeScope();
bow.add(scope.group);scene.add(target,bow,field);
function resize(){if(renderer.xr.isPresenting)return;renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;
  camera.fov=S.mode==='cam'?(innerHeight>innerWidth?62:40):38;camera.updateProjectionMatrix()}

// ---------- 상태 ----------
// S: 이 폰만의 상태, G: 모두가 함께 보는 판(방장이 관리)
const S={mode:null,kind:'solo',me:'me',placed:false,confirmed:false,free:false,freeDist:FIRST,scanT:0,lostT:0,dist:3,draw:0,hold:0,blocked:false,
  head:V(0,1.5,0),quat:new THREE.Quaternion(),tracked:false,yaw:0,pitch:0,ghost:false,air:false,screen:'',noAR:false,lite:false,scope:0,halfW:.28,view:null};
const newG=()=>({phase:'lobby',round:0,turn:0,wind:0,useWind:$('wind').checked,size:'big',players:[]});
let G=newG(),flights=[],stuck=[],session=null,hitSrc=null,anchor=null,anchorOff=null,wantAnchor=false,press=null,wobble=null,camStream=null,orient=null,arOK=false;
let seen={round:-1,n:0};
const host=()=>S.kind!=='net'||net.isHost;
const mine=p=>!!p&&p.owner===S.me, cur=()=>G.players[G.turn], live=()=>G.players.filter(p=>!p.off);
const sum=a=>a.reduce((t,s)=>t+s.n,0), flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const faceCenter=()=>target.localToWorld(V(0,0,FACE_Z));

// ---------- 규칙(방장 또는 혼자 하는 폰에서만 실행) ----------
const addP=owner=>G.players.push({owner,name:`${G.players.length+1}번`,shots:[],ready:false,off:false});
function newWind(){G.wind=G.useWind?+((Math.random()<.5?-1:1)*(.5+Math.random()*2.5)).toFixed(1):0}
function setTurn(p){G.turn=G.players.indexOf(p);newWind()}
function pickTurn(){const a=live();if(!a.length)return;const n=a.map(p=>p.shots.length),m=Math.min(...n);
  if(m===Math.max(...n)&&m>0&&m%SHOTS===0){G.phase=m>=ENDS*SHOTS?'result':'break';return}
  setTurn(a.find(p=>p.shots.length===m))}
function newRound(){G.players=live();G.players.forEach(p=>p.shots=[]);G.phase='play';G.round++;setTurn(G.players[0])}
function tryStart(){const a=live();if(G.phase==='lobby'&&a.length&&a.every(p=>p.ready)&&(S.kind!=='net'||a.length>1))newRound()}
function act(from,m){
  const me=G.players.find(p=>p.owner===from);
  if(m.t==='join'){
    if(me)me.off=false;
    else if(G.phase!=='lobby'&&G.phase!=='result')return net.to(from,{t:'no',why:'이미 시작한 방입니다. 이번 판이 끝나면 들어오세요.'});
    else if(live().length>=MAXP)return net.to(from,{t:'no',why:`한 방에 ${MAXP}명까지 할 수 있습니다.`});
    else{G.phase='lobby';G.players=live();addP(from);G.players.forEach((p,i)=>p.name=`${i+1}번`)}}
  else if(!me)return;
  if(m.t==='ready'){G.players.filter(p=>p.owner===from).forEach(p=>p.ready=!!m.v);if(!m.v&&G.phase==='result')G.phase='lobby';tryStart()}
  if(m.t==='size'&&G.phase==='lobby'&&from===S.me)G.size=SIZES[m.v]?m.v:'big';
  if(m.t==='shot'){if(cur()?.owner===from&&G.phase==='play'){if(S.kind==='net')net.all(m,from);if(from!==S.me)remoteShot(m)}return}
  if(m.t==='land'&&cur()?.owner===from&&G.phase==='play'){cur().shots.push({n:clamp(Math.round(num(m.n)),0,10),x:!!m.x,p:m.p?{x:num(m.p.x),y:num(m.p.y)}:null});pickTurn()}
  if(m.t==='next'&&G.phase==='break'){G.phase='play';G.round++;setTurn(live()[0])}
  if(m.t==='again'&&G.phase==='result')newRound();
  if(m.t==='leave'){me.off=true;me.ready=false;if(G.phase==='lobby'){G.players=live();tryStart()}else if(G.phase==='play')pickTurn()}
  changed()}
const send=m=>host()?act(S.me,m):net.send(m);
function changed(){if(S.kind==='net'&&net.isHost)net.all({t:'st',g:G});view()}
function view(){ // 판이 바뀌면 이 폰 화면에 반영
  const all=G.players.reduce((t,p)=>t+p.shots.length,0);
  if(seen.round!==G.round){clearArrows();seen={round:G.round,n:all};S.hold=0;$('pop').classList.remove('on')}
  else if(all>seen.n){seen.n=all;S.hold=1.3}
  const s=SIZES[G.size]||1;target.scale.setScalar(s);if(S.mode==='practice')target.position.y=1.2*s;
  lobby();board()}

const net=createNet({
  onOpen(code){if(net.isHost){S.me='host';G=newG();addP('host');qr(code)}else{S.me=net.pid;G=newG();$('qr').hidden=true}seen={round:-1,n:0};lobby()},
  onMsg(from,m){
    if(net.isHost){if(['join','ready','shot','land','next','again'].includes(m.t))act(from,m);return}
    if(m.t==='st'&&Array.isArray(m.g?.players)){G=m.g;view()}
    else if(m.t==='shot')remoteShot(m);
    else if(m.t==='no')leaveRoom(String(m.why).slice(0,60))},
  onLeave(id){act(id,{t:'leave'})},
  onFail(why){leaveRoom(why)}});
function leaveRoom(why=''){net.close();S.me='me';G=newG();seen={round:-1,n:0};clearArrows();if(S.mode)quit();lobby();$('roomMsg').textContent=why}

// ---------- 첫 화면 ----------
const KIND={solo:'혼자 9발을 쏩니다.',pass:'폰 하나를 넘겨 가며 한 발씩 쏩니다.',net:''};
function lobby(){const k=S.kind,inRoom=k==='net'&&!!net.code&&G.players.length>0;
  document.querySelectorAll('#kinds button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));
  $('kindMsg').textContent=KIND[k];$('kindMsg').hidden=k==='net';$('room').hidden=k!=='net';$('roomNew').hidden=inRoom;$('roomIn').hidden=!inRoom;
  $('windRow').hidden=k==='net'&&!(inRoom&&net.isHost);
  $('goCam').disabled=$('goPr').disabled=k==='net'&&!inRoom;
  if(inRoom){$('roomCode').textContent=net.code;$('roomCnt').textContent=`${live().length}명 들어옴`+(G.phase==='lobby'?`, ${live().filter(p=>p.ready).length}명 준비`:', 게임 중')}}
async function qr(code){try{
  const m=await import('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm'),q=m.default(0,'M');q.addData(location.origin+location.pathname+'?room='+code);q.make();
  const n=q.getModuleCount(),c=$('qr'),s=6;c.width=c.height=(n+4)*s;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+2)*s,(y+2)*s,s,s);c.hidden=false}catch{$('qr').hidden=true}}
document.querySelectorAll('#kinds button').forEach(b=>b.onclick=()=>{if(b.dataset.k===S.kind)return;if(net.on)leaveRoom();S.kind=b.dataset.k;S.me='me';lobby()});
const busy=(on,t='')=>{$('mk').disabled=$('jn').disabled=on;$('roomMsg').textContent=t};
const why=e=>({'peer-unavailable':'그 번호의 방이 없습니다. 번호를 확인해 주세요.',timeout:'연결되지 않았습니다. 두 폰을 같은 와이파이에 연결하고 다시 해 주세요.'}[e?.type]||'연결하지 못했습니다. 인터넷을 확인하고 다시 해 주세요.');
$('mk').onclick=async()=>{busy(true,'방을 만드는 중');try{await net.open();busy(false)}catch(e){net.close();busy(false,why(e))}};
$('jn').onclick=async()=>{const c=$('code').value.replace(/\D/g,'');if(c.length!==5)return busy(false,'방 번호 5자리를 넣어 주세요.');
  busy(true,'들어가는 중');try{await net.join(c);busy(false)}catch(e){net.close();busy(false,why(e))}};
$('lv').onclick=()=>leaveRoom();
$('wind').onchange=()=>{if(host()&&G.phase==='lobby'){G.useWind=$('wind').checked;if(net.on)changed()}};

// ---------- 게임 화면 ----------
function say(t){const m=$('msg');if(m.textContent!==t)m.textContent=t;m.hidden=!t}
function screenNow(){if(!S.mode)return'home';if(!S.placed)return'scan';if(!S.confirmed)return'adjust';if(G.phase==='lobby')return'wait';
  if(S.hold>0||flights.length)return'watch';if(G.phase==='play')return mine(cur())?'aim':'watch';return G.phase}
function show(s){if(s===S.screen)return;S.screen=s;press=null;S.draw=0;
  $('home').hidden=s!=='home';$('hud').hidden=s==='home';const play=['aim','watch','break'].includes(s);
  $('board').style.visibility=play?'':'hidden';$('pow').hidden=s!=='aim';$('moveBtn').hidden=!play||S.mode==='practice';
  $('freeBar').hidden=s!=='scan'&&s!=='adjust';$('adjBar').hidden=s!=='adjust';$('redo').hidden=S.mode==='practice';$('nextBar').hidden=s!=='break';$('result').hidden=s!=='result';
  if(s==='result')finish();board()}
const scoreOf=r=>r<=FACE_R?Math.max(1,10-Math.floor(r/(FACE_R/10)-1e-9)):0;
function board(){const rows=$('rows');rows.textContent='';const many=G.players.length>1;
  const least=Math.min(...live().map(p=>p.shots.length),ENDS*SHOTS),done=G.phase==='break'||G.phase==='result';
  const e=clamp(Math.floor((done?least-1:least)/SHOTS),0,ENDS-1);
  G.players.forEach((p,i)=>{const r=document.createElement('div');r.className='row'+(p.off?' off':'')+(many&&G.phase==='play'&&i===G.turn?' turn':'');
    if(many){const n=document.createElement('b');n.textContent=mine(p)&&S.kind==='net'?'나':p.name;n.style.borderColor=COLORS[i%4];r.append(n)}
    for(let k=0;k<SHOTS;k++){const s=p.shots[e*SHOTS+k],c=document.createElement('span');c.className='chip';
      if(s){c.textContent=s.x?'X':s.n||'M';const b=s.n?RING[s.n-1]:'#fff';c.style.cssText=`background:${b};color:${b==='#17242b'?'#fff':'#101a20'};border-color:#101a20`}r.append(c)}
    const t=document.createElement('span');t.className='tot';t.textContent=sum(p.shots);r.append(t);rows.append(r)});
  $('info').textContent=`${e+1}/${ENDS}회전, ${S.dist.toFixed(1)}m`+(G.useWind?`, 바람 ${G.wind<0?'←':'→'} ${Math.abs(G.wind).toFixed(1)}`:'');
  const g=$('mini').getContext('2d');g.clearRect(0,0,276,276);drawFace(g,138,118);
  G.players.forEach((p,i)=>p.shots.slice(e*SHOTS,e*SHOTS+SHOTS).forEach(s=>{if(!s.p)return;g.beginPath();g.arc(138+s.p.x/FACE_R*118,138-s.p.y/FACE_R*118,10,0,7);g.fillStyle=COLORS[i%4];g.fill();g.lineWidth=4;g.strokeStyle='#fff';g.stroke()}))}
function finish(){const ps=live(),top=Math.max(...ps.map(p=>sum(p.shots)));
  if(ps.length<2){let best=0;const key=`archery-best2-${Math.round(S.dist)}-${G.size}${G.useWind?'w':''}`;
    try{best=+localStorage.getItem(key)||0;if(top>best)localStorage.setItem(key,top)}catch{}
    $('rh').textContent=`${S.dist.toFixed(1)}m 기록`;$('rt').textContent=`${top}점`;
    $('rends').textContent=top>best&&best?`최고 기록을 ${top-best}점 넘었습니다.`:top>best?'90점 만점. 이 거리 첫 기록입니다.':`이 거리 최고 기록은 ${best}점입니다.`;return}
  const w=ps.filter(p=>sum(p.shots)===top),nm=p=>mine(p)&&S.kind==='net'?'나':p.name;
  $('rh').textContent='결과';$('rt').textContent=w.length>1?'비겼습니다':nm(w[0])==='나'?'이겼습니다':`${nm(w[0])} 승리`;
  $('rends').textContent=[...ps].sort((a,b)=>sum(b.shots)-sum(a.shots)).map(p=>`${nm(p)} ${sum(p.shots)}점`).join(', ')}

// ---------- 화살 ----------
function shoot(draw){
  const f=V(0,0,-1).applyQuaternion(S.quat),start=V(.045,-.062,-.66).applyQuaternion(S.quat).add(S.head),c=faceCenter(),n=V(0,0,1).applyQuaternion(target.quaternion);
  // 끝까지 당겼을 때 조준점에 맞도록 맞춘 조준기
  const fn=f.dot(n);let D=fn<-.15?c.clone().sub(S.head).dot(n)/fn:S.head.distanceTo(c);D=clamp(D,1,90);
  const aim=S.head.clone().addScaledVector(f,D),t=aim.distanceTo(start)/V_MAX;
  const v=aim.sub(start).divideScalar(t).addScaledVector(G0,-t/2).normalize().multiplyScalar(V_MIN+(V_MAX-V_MIN)*draw);
  // 다른 폰에는 과녁을 기준으로 한 위치를 보낸다
  const iq=target.quaternion.clone().invert(),a=start.clone().sub(target.position).applyQuaternion(iq),b=v.clone().applyQuaternion(iq);
  fly(start,v,G.turn,G.wind,true);send({t:'shot',a:a.toArray(),v:b.toArray(),i:G.turn,w:G.wind})}
function remoteShot(m){if(!S.mode||!S.placed||!Array.isArray(m.a)||!Array.isArray(m.v)||m.a.length<3||m.v.length<3)return;
  const a=V(...m.a.slice(0,3).map(num)).clampLength(0,90),v=V(...m.v.slice(0,3).map(num)).clampLength(0,70);
  fly(a.applyQuaternion(target.quaternion).add(target.position),v.applyQuaternion(target.quaternion),clamp(Math.round(num(m.i)),0,3),clamp(num(m.w),-5,5),false)}
function fly(p,v,i,w,own){const f={mesh:makeArrow(i),p,v,w,own,age:0};scene.add(f.mesh);flights.push(f);pose(f);sound('shoot');if(own)buzz(25)}
function pose(a){a.mesh.position.copy(a.p);a.mesh.quaternion.setFromUnitVectors(V(0,0,-1),a.v.clone().normalize())}
function stepArrow(a,dt){if(!dt)return;
  const acc=G0.clone().addScaledVector(V(1,0,0).applyQuaternion(target.quaternion),a.w),n=Math.ceil(dt*240),h=dt/n,s=target.scale.x;
  for(let i=0;i<n;i++){const prev=a.p.clone();a.p.addScaledVector(a.v,h).addScaledVector(acc,h*h/2);a.v.addScaledVector(acc,h);a.age+=h;
    const l0=target.worldToLocal(prev),l1=target.worldToLocal(a.p.clone());
    const cross=z=>l0.z>=z&&l1.z<z?l0.clone().lerp(l1,(l0.z-z)/(l0.z-l1.z)):null;
    const q=cross(FACE_Z),r=q?Math.hypot(q.x,q.y):9;
    if(r<=BUTT_R){stick(a,q,.05/s);return land(a,scoreOf(r),{x:q.x,y:q.y},r<=FACE_R/20)}
    const wall=S.mode!=='practice'&&!S.air&&cross(0);
    if(wall&&Math.hypot(wall.x,wall.y)*s<5){stick(a,wall,.02/s);return land(a,0)} // 빗나가면 벽에 꽂힘
    if(S.mode==='practice'&&a.p.y<=0){a.p.y=-.03;pose(a);stuck.push(a.mesh);return land(a,0)}
    if(a.age>3||S.mode!=='practice'&&l1.z*s<-8||a.p.y<S.head.y-9){scene.remove(a.mesh);return land(a,0)}}
  pose(a)}
function stick(a,q,depth){pose(a);scene.remove(a.mesh);target.add(a.mesh);a.mesh.scale.setScalar(1/target.scale.x);
  a.mesh.quaternion.premultiply(target.quaternion.clone().invert());a.mesh.position.copy(q).add(V(0,0,-depth).applyQuaternion(a.mesh.quaternion));
  stuck.push(a.mesh);wobble={m:a.mesh,q:a.mesh.quaternion.clone(),t:0}}
function land(a,n,p,x){flights=flights.filter(f=>f!==a);sound(p?'hit':'miss');if(n>=9)sound('gold');if(a.own)buzz(p?60:15);S.hold=1.3;
  const e=$('pop');e.textContent=n?(x?'X':n):'빗나감';e.style.fontSize=n?'':'56px';e.style.color=n>=9?'#ffd92e':'#fff';e.classList.remove('on');void e.offsetWidth;e.classList.add('on');
  if(a.own)send({t:'land',n,p:p||null,x:!!x})}
function clearArrows(){stuck.forEach(m=>m.parent?.remove(m));flights.forEach(f=>scene.remove(f.mesh));stuck=[];flights=[];wobble=null}

// ---------- 소리·진동 ----------
let ac;const buzz=n=>{try{navigator.vibrate?.(n)}catch{}};
function wakeAudio(){try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}}
function sound(k){if(!ac)return;const t=ac.currentTime;
  const tone=(f,f2,d,v,at=0,type='sine')=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t+at);o.frequency.exponentialRampToValueAtTime(f2,t+at+d);g.gain.setValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.001,t+at+d);o.connect(g).connect(ac.destination);o.start(t+at);o.stop(t+at+d)};
  const noise=(d,f,v)=>{const b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length)**2;const s=ac.createBufferSource(),l=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;l.type='lowpass';l.frequency.value=f;g.gain.value=v;s.connect(l).connect(g).connect(ac.destination);s.start()};
  if(k==='shoot'){tone(210,85,.16,.35,0,'triangle');noise(.22,2600,.25)}
  if(k==='hit'){tone(150,55,.14,.7);noise(.09,900,.8)}
  if(k==='miss')noise(.14,400,.4);
  if(k==='gold'){tone(880,880,.18,.16,.12);tone(1318,1318,.35,.16,.24)}}

// ---------- 손가락 ----------
const ui=$('ui');
ui.addEventListener('pointerdown',e=>{if(e.target.closest('button,label,input,#home,#result')||press)return;
  if(S.screen==='scan')return place();
  if(S.screen!=='aim'||S.blocked)return;press={id:e.pointerId,y:e.clientY,x:e.clientX,py:e.clientY,full:false};try{ui.setPointerCapture(e.pointerId)}catch{}});
ui.addEventListener('pointermove',e=>{
  if(S.mode==='practice'){
    if(e.pointerType==='mouse'){S.yaw=-(e.clientX/innerWidth-.5)*.5;S.pitch=-(e.clientY/innerHeight-.5)*.4}
    else if(press?.id===e.pointerId){S.yaw=clamp(S.yaw-(e.clientX-press.x)*.0006,-.4,.4);S.pitch=clamp(S.pitch-(e.clientY-press.py)*.0006,-.3,.3);press.x=e.clientX;press.py=e.clientY}}
  else if(press?.id===e.pointerId)S.draw=clamp((e.clientY-press.y)/(innerHeight*.3),0,1)});
ui.addEventListener('pointerup',e=>{if(press?.id!==e.pointerId)return;press=null;const d=S.draw;S.draw=0;if(S.screen==='aim'&&!S.blocked&&S.tracked&&d>=MIN_DRAW)shoot(d)});
ui.addEventListener('pointercancel',e=>{if(press?.id===e.pointerId){press=null;S.draw=0}});
ui.addEventListener('contextmenu',e=>e.preventDefault());
$('next').onclick=()=>send({t:'next'});$('again').onclick=()=>send({t:'again'});
$('move').onclick=()=>{unplace();send({t:'ready',v:false})};$('moveBtn').onclick=$('redo').onclick=()=>unplace();
$('start').onclick=()=>{S.dist=flat(S.head,target.position);S.confirmed=true;send({t:'ready',v:true})};
$('size').onclick=()=>send({t:'size',v:G.size==='big'?'small':'big'});
$('near').onclick=()=>shift(-1);$('far').onclick=()=>shift(1);
$('freeBtn').onclick=()=>{S.free=!S.free;S.lostT=0;S.scanT=0};
$('quit').onclick=()=>quit();

// ---------- 과녁 걸기 ----------
function unplace(){S.confirmed=false;if(S.mode==='practice')return;S.placed=S.ghost=false;S.scanT=0;dropAnchor()}
const gaze=()=>V(0,0,-1).applyQuaternion(S.quat);
function shift(way){const d=S.placed?flat(S.head,target.position):S.freeDist;
  const n=way>0?DISTS.find(x=>x>d+.3)??DISTS.at(-1):DISTS.findLast(x=>x<d-.3)??DISTS[0];S.freeDist=n;if(!S.placed)return;
  const k=target.position.clone().sub(S.head),y=target.position.y;target.position.copy(S.head).addScaledVector(k,n/d);if(S.mode==='practice')target.position.y=y;
  S.air=S.mode!=='practice';target.rotation.set(0,Math.atan2(-k.x,-k.z),0);anchorOff=null}
function place(){if(!S.ghost||!S.tracked||flat(S.head,target.position)<NEAR-.01)return;S.placed=true;buzz(30);dropAnchor();wantAnchor=S.mode==='ar'}
function dropAnchor(){try{anchor?.delete()}catch{}anchor=anchorOff=null;wantAnchor=false}
// 미리보기 과녁을 벽(p: 자리, n: 벽이 보는 쪽)으로 부드럽게 옮긴다
function ghostTo(p,n){const k=S.ghost?.35:1;S.ghost=true;n.y=0;n.normalize();if(n.dot(V().subVectors(S.head,p))<0)n.negate();
  target.position.lerp(p,k);target.quaternion.slerp(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),Math.atan2(n.x,n.z)),k)}
function ghostFree(){const f=gaze(),h=Math.hypot(f.x,f.z);if(h<.3){S.ghost=false;return}S.air=true;
  const p=S.head.clone().addScaledVector(f,S.freeDist/h);p.y=clamp(p.y,S.head.y-S.freeDist*.6,S.head.y+S.freeDist*.6);ghostTo(p,V(-f.x,0,-f.z))}
// 폰이 잰 깊이로 벽을 찾는다(무늬 없는 벽 대비): 점들이 세로 평면 하나에 모이면 벽
function wallFromDepth(frame,ps){const v=ps.views[0];let d;try{d=frame.getDepthInformation?.(v)}catch{return null}if(!d)return null;
  const P=v.projectionMatrix,M=new THREE.Matrix4().fromArray(v.transform.matrix),pts=[];
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const u=.5+i*.04,w=.5+j*.03;let z;try{z=d.getDepthInMeters(u,w)}catch{continue}
    if(z>.5&&z<8)pts.push(V((2*u-1+P[8])*z/P[0],(1-2*w+P[9])*z/P[5],-z).applyMatrix4(M))}
  if(pts.length<25)return null;
  const c=V();pts.forEach(p=>c.add(p));c.divideScalar(pts.length);
  let a=0,b=0,e=0;pts.forEach(p=>{const x=p.x-c.x,z=p.z-c.z;a+=x*x;b+=x*z;e+=z*z});
  const th=.5*Math.atan2(2*b,a-e),n=V(-Math.sin(th),0,Math.cos(th)),rms=Math.sqrt(pts.reduce((t,p)=>t+((p.x-c.x)*n.x+(p.z-c.z)*n.z)**2,0)/pts.length);
  if(rms>.02+.012*S.head.distanceTo(c))return null;
  const f=gaze(),fn=f.dot(n);if(Math.abs(fn)<.3)return null;
  return{p:S.head.clone().addScaledVector(f,c.sub(S.head).dot(n)/fn),n}}

// ---------- 카메라 켜기 ----------
function enter(mode){S.mode=null;unplace();S.mode=mode;S.free=true;S.freeDist=FIRST;S.scope=0;S.view=null;S.tracked=false;press=null;
  if(S.kind!=='net'){S.me='me';G=newG();seen={round:-1,n:0};addP('me');if(S.kind==='pass')addP('me')}
  view();field.visible=stand.visible=mode==='practice';scene.background=mode==='practice'?new THREE.Color('#bfe3f2'):null;$('cam').hidden=mode!=='cam';resize()}
async function startAR(){
  const s=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['local','hit-test','dom-overlay'],domOverlay:{root:ui},
    ...(S.lite?{optionalFeatures:['anchors']}:{optionalFeatures:['anchors','depth-sensing','camera-access'],depthSensing:{usagePreference:['cpu-optimized'],dataFormatPreference:['luminance-alpha','float32']}})});
  session=s;s.addEventListener('end',()=>{session=null;hitSrc=null;home()});
  await renderer.xr.setSession(s);const space=await s.requestReferenceSpace('viewer');
  try{hitSrc=await s.requestHitTestSource({space,entityTypes:['plane','point']})}catch{hitSrc=await s.requestHitTestSource({space})}
  enter('ar')}
// AR이 안 되는 폰(아이폰 등): 카메라 화면 위에 과녁을 띄우고 폰 기울기로만 조준
async function startCam(){
  const ask=window.DeviceOrientationEvent?.requestPermission?.();if(ask&&await ask!=='granted')throw{name:'Motion'};
  camStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
  const v=$('cam');v.srcObject=camStream;await v.play();orient=null;addEventListener('deviceorientation',onOrient);
  enter('cam');S.head.set(0,1.4,0)}
function onOrient(e){if(e.alpha==null||e.beta==null)return;const r=Math.PI/180,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(e.beta*r,e.alpha*r,-e.gamma*r,'YXZ'));
  orient=q.multiply(new THREE.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),-(screen.orientation?.angle??window.orientation??0)*r))}
$('goCam').onclick=async()=>{wakeAudio();$('goCam').disabled=true;const note=$('note');
  try{if(arOK&&!S.noAR)await startAR();else await startCam()}
  catch(e){console.warn(e);if(session)try{await session.end()}catch{}stopCam();
    if(e?.name==='NotAllowedError'||e?.name==='Motion')note.textContent='카메라와 움직임 센서 사용을 허용해야 합니다. 다시 눌러 허용해 주세요.';
    else if(arOK&&!S.lite){S.lite=true;note.textContent='카메라를 켜다가 멈췄습니다. 한 번 더 눌러 주세요.'}
    else if(arOK&&!S.noAR){S.noAR=true;note.textContent='이 폰에서 AR이 켜지지 않아 간단한 카메라 방식으로 바꿨습니다. 한 번 더 눌러 주세요.'}
    else note.textContent='카메라를 켜지 못했습니다. 크롬에서 열었는지 확인하고 새로고침해 주세요.'}
  lobby()};
$('goPr').onclick=()=>{wakeAudio();S.placed=true;enter('practice');S.placed=S.tracked=true;S.yaw=S.pitch=0;S.head.set(0,1.5,0);target.position.set(0,1.2*target.scale.x,-FIRST);target.rotation.set(0,0,0)};
function stopCam(){camStream?.getTracks().forEach(t=>t.stop());camStream=null;camTex?.dispose();camTex=null;$('cam').srcObject=null;$('cam').hidden=true;removeEventListener('deviceorientation',onOrient)}
function quit(){if(session)session.end();else home()}
function home(){stopCam();S.mode=null;unplace();scene.background=null;field.visible=false;clearArrows();
  if(S.kind==='net'&&net.on){if(G.phase==='lobby')send({t:'ready',v:false})}else{G=newG();seen={round:-1,n:0}}
  lobby();resize()}

// ---------- 매 화면 ----------
function arFrame(frame){const ref=renderer.xr.getReferenceSpace(),ps=ref&&frame.getViewerPose(ref);S.tracked=!!ps&&!ps.emulatedPosition;if(!ps)return;
  const{position:p,orientation:o}=ps.transform;S.head.set(p.x,p.y,p.z);S.quat.set(o.x,o.y,o.z,o.w);S.view=ps.views[0];S.halfW=1/S.view.projectionMatrix[0];
  if(!S.placed&&!S.free&&hitSrc){let w=null;
    for(const h of frame.getHitTestResults(hitSrc)){const m=h.getPose(ref)?.transform.matrix;if(m&&Math.abs(m[5])<.35){w={p:V(m[12],m[13],m[14]),n:V(m[4],m[5],m[6])};break}}
    w??=wallFromDepth(frame,ps);
    if(w&&S.head.distanceTo(w.p)<12){S.air=false;ghostTo(w.p,w.n);S.lostT=0}else if(++S.lostT>20)ghostFree()} // 벽이 없으면 허공에
  if(wantAnchor){wantAnchor=false;const t=target.position;try{frame.createAnchor?.(new XRRigidTransform({x:t.x,y:t.y,z:t.z}),ref).then(a=>{if(session&&S.placed)anchor=a;else a.delete()}).catch(()=>{})}catch{}}
  // 폰이 공간을 다시 계산해도 과녁이 제자리에 있게 함
  if(anchor&&!flights.length){let q=null;try{q=frame.getPose(anchor.anchorSpace,ref)}catch{dropAnchor()}if(q){const a=q.transform.position;
    if(!anchorOff)anchorOff=target.position.clone().sub(a);else target.position.set(a.x+anchorOff.x,a.y+anchorOff.y,a.z+anchorOff.z)}}}
let last=0,clock=0;
function tick(time,frame){const dt=clamp((time-last)/1000,0,.05);last=time;clock+=dt;
  if(S.mode==='ar'&&frame)arFrame(frame);
  if(S.mode==='cam'){S.tracked=!!orient;if(orient)S.quat.slerp(orient,.5)}
  if(S.mode==='practice'){const w=S.screen==='aim'?.0035:0;
    S.quat.setFromEuler(new THREE.Euler(S.pitch+w*Math.sin(clock*1.7)+w*.4*Math.sin(clock*4.1),S.yaw+w*Math.sin(clock*1.13+1),0,'YXZ'));
    if(press&&S.screen==='aim')S.draw=Math.min(1,S.draw+dt/.9)}
  if(S.mode&&S.mode!=='ar'){camera.position.copy(S.head);camera.quaternion.copy(S.quat)}
  update(dt);drawScope(dt);renderer.render(scene,camera)}
// 활을 당기면 조준경이 열리고, 화살이 꽂힐 때까지 보여준다
function camImage(){try{
  if(S.mode==='ar'&&S.view?.camera&&!S.lite){const t=renderer.xr.getCameraTexture(S.view.camera),P=S.view.projectionMatrix;if(t)return{texture:t,uv:(x,y)=>[(x*P[0]-P[8]+1)/2,(y*P[5]-P[9]+1)/2]}}
  if(S.mode==='cam'&&camStream){const v=$('cam'),h=Math.tan(camera.fov*Math.PI/360),A=camera.aspect,B=v.videoWidth/v.videoHeight;if(!B)return null;camTex??=new THREE.VideoTexture(v);
    const kx=A<B?A/B:1,ky=A<B?1:B/A;return{texture:camTex,uv:(x,y)=>[.5+x/(h*A)*kx/2,.5+y/h*ky/2]}}}catch(e){console.warn(e);S.lite=true}return null}
let camTex=null;
function drawScope(dt){const own=flights.some(f=>f.own),open=S.tracked&&(S.screen==='aim'&&S.draw>.05||S.screen==='watch'&&S.scope>.02&&(own||S.hold>.15));
  S.scope=clamp(S.scope+(open?dt/.25:-dt/.2),0,1);const on=bow.visible&&S.scope>.02;scope.group.visible=on;if(!on)return;
  if(S.mode!=='ar')S.halfW=Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect);
  const k=1-(1-S.scope)**3,radius=Math.min(.23,S.halfW*.76)*k,full=zoomFor(flat(S.head,target.position)),zoom=1+(full-1)*k;
  scope.setBackground(camImage(),radius,zoom);scope.render(renderer,scene,S.head,S.quat,radius,zoom,[bow])}
function update(dt){
  if(S.mode&&!S.placed&&S.free&&S.tracked)ghostFree();
  target.visible=!!S.mode&&(S.placed||S.ghost);shade.visible=!S.air&&S.mode==='ar';target.updateMatrixWorld(true);
  for(const f of[...flights])stepArrow(f,dt);if(S.hold>0)S.hold-=dt;
  show(screenNow());const s=S.screen,c=cur();
  if(press&&S.draw>=1&&!press.full){press.full=true;buzz(15)}
  $('near').hidden=$('far').hidden=s==='scan'&&!S.air;$('freeBtn').hidden=!(s==='scan'&&S.mode==='ar');
  if(s==='scan'){S.scanT+=dt;const d=S.ghost?flat(S.head,target.position):9;$('freeBtn').textContent=S.free?'벽에 걸기':'멀리 띄우기';
    say(!S.tracked?'폰을 천천히 좌우로 움직여 주세요':!S.ghost?'폰을 세워 과녁을 걸 곳을 비춰 주세요':d<NEAR-.01?'조금만 뒤로 물러나 주세요':S.kind==='net'?(S.air?`거리 ${S.freeDist}m. `:'')+'모두 같은 곳을 보고 화면을 누르세요':S.air?`화면을 누르면 ${S.freeDist}m 앞에 과녁이 섭니다`:'화면을 누르면 벽에 과녁이 걸립니다')}
  if(s==='adjust'){$('size').hidden=!host()||G.phase!=='lobby';$('size').textContent=G.size==='big'?'작은 과녁':'큰 과녁';$('start').textContent=G.phase!=='lobby'?'계속':S.kind==='net'?'준비':'시작';say(`과녁까지 ${flat(S.head,target.position).toFixed(1)}m`)}
  if(s==='wait'){const a=live();say(a.length<2?'다른 사람이 들어오기를 기다립니다':`${a.length}명 중 ${a.filter(p=>p.ready).length}명 준비. 모두 준비하면 시작합니다`)}
  if(s==='break')say('이번 회전이 끝났습니다.'+(S.mode==='ar'&&S.dist<6?' 과녁에 가까이 가서 봐도 됩니다.':''));
  if(s==='watch')say(G.phase==='play'&&S.hold<=0&&!flights.length&&c?`${c.name} 차례입니다`:'');
  if(s==='result')say('');
  S.blocked=false;
  if(s==='aim'){const back=S.mode==='ar'?S.dist*.85-flat(S.head,target.position):0;S.blocked=back>0||!S.tracked;if(S.blocked){press=null;S.draw=0}
    const who=S.kind==='pass'?`${c.name} 차례. `:S.kind==='net'?'내 차례입니다. ':'';
    say(!S.tracked?'위치를 놓쳤습니다. 폰을 천천히 움직여 주세요':back>0?`쏘던 자리로 ${(back+S.dist*.15).toFixed(1)}m 물러나 주세요`:S.draw>=1?'조준점을 맞추고 손을 떼세요':S.draw>0?'덜 당기면 화살이 아래로 떨어집니다':who||!c.shots.length?who+(S.mode==='practice'?'누르고 있으면 활이 당겨집니다':'화면을 누른 채 아래로 당기세요'):'')}
  if(wobble){wobble.t+=dt;wobble.m.quaternion.copy(wobble.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),.05*Math.exp(-7*wobble.t)*Math.sin(70*wobble.t)));if(wobble.t>1)wobble=null}
  bow.visible=S.tracked&&(s==='aim'||s==='watch');bow.position.copy(S.head);bow.quaternion.copy(S.quat);
  poseBow(S.draw,(mine(c)?G.turn:Math.max(0,G.players.findIndex(mine)))%4,s==='aim');
  $('pow').firstElementChild.style.transform=`scaleY(${S.draw})`;$('pow').classList.toggle('full',S.draw>=1)}

addEventListener('resize',resize);field.visible=false;resize();renderer.setAnimationLoop(tick);
window.game={S,get G(){return G},get flights(){return flights},get stuck(){return stuck},target,faceCenter,net,shoot,THREE};
(async()=>{try{arOK=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar')}catch{}
  $('note').textContent=!isSecureContext?'https 주소로 열어야 카메라를 쓸 수 있습니다.':arOK?'벽이 보이는 밝은 곳에서 하세요. 움직이기 전에 주변을 살펴보세요.':navigator.maxTouchPoints>0?'이 폰은 제자리에 서서 하는 간단한 카메라 방식으로 됩니다.':'카메라 게임은 폰에서 됩니다. PC에서는 연습만 할 수 있습니다.';
  const r=new URLSearchParams(location.search).get('room')||'';if(/^\d{5}$/.test(r)){S.kind='net';$('code').value=r;lobby();$('jn').click()}else lobby()})();

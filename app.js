import {Q} from './hd.js';
import {capPR,onQuality,mountBar} from './gq.js';
import * as THREE from 'three';
import {createNet} from './net.js';
import {V,FACE_R,BUTT_R,FACE_Z,COLORS,RING,drawFace,makeTarget,makeArrow,makeBow,makeField} from './models.js';
import {makeScope} from './scope.js';
import {makeBalloons,makeConfetti} from './fx.js';
import {makeBooth,makeGun,makeCork,prizePics,lightDolls} from './booth.js';
import {createSiege,WAVES} from './siege.js';
import {createImpact} from './impact.js';
import {createOmok} from './omok.js';
import {think} from './omok-rules.js';
import {createRace,AI_NAMES} from './race.js';
import {createCannon,CPU_NAMES} from './cannon.js';
import {createSport,SPORTS} from './sport.js';
import {SHOTS,ENDS,TIME,ARROWS,CORKS,PRIZES,timed,cleared,RULE_NAMES,sum,rush,liveOf,newGame,addPlayer,reduce,PAIR,isBot,judgeOf} from './rules.js';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), num=v=>Number.isFinite(v)?v:0;

// ---------- 조절할 값들 ----------
const V_MIN=20, V_MAX=55, G0=V(0,-9.8,0);               // 화살 속도(m/s)
const MIN_DRAW=.15, NEAR=1.2;
const DISTS=[3,4,5,7,10,15,20,30,50,70], first=()=>G.rule==='prize'?7:G.rule==='classic'?20:10;            // 과녁 거리 단계(m)
const zoomFor=d=>G.rule==='classic'?clamp(d*.15,1.15,7):clamp(d*.3,1.6,14);   // 조준경 배율: 10m에서 3배. 기본 과녁은 절반만 커진다
const SIZES={big:1,small:.5};

const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.domElement.className='gl';$('ui').before(renderer.domElement);
// 4K 수준: 폰은 화면 본래 해상도, PC는 4K까지 그린다. 느려지면 스스로 낮추고 나아지면 다시 올린다
const TOUCHY=matchMedia('(pointer:coarse)').matches,LV=[1,.87,.75,.65,.56,.48];let lv=0,fAcc=0,fN=0,fGood=0;
const basePR=()=>{const dp=devicePixelRatio||1,w=innerWidth||1280,h=innerHeight||720;return Math.max(.4,Math.min(TOUCHY?Math.min(dp,3.5):Math.max(dp,2),capPR(w,h)))};   // 고른 화질(1080·2K·4K)만큼만 그린다
const applyPR=()=>{const b=basePR(),p=Math.max(Math.min(b,2),b*LV[lv]);   // 아무리 느려도 예전 화질(2배) 아래로는 내리지 않는다
  Q.pr=p;if(Math.abs(renderer.getPixelRatio()-p)>.01){renderer.setPixelRatio(p);if(!renderer.xr.isPresenting)renderer.setSize(innerWidth,innerHeight,false)}};
const pace=dt=>{if(renderer.xr.isPresenting||document.hidden||!dt)return;fAcc+=dt;fN++;if(fAcc<1.5)return;const ms=fAcc/fN*1000;fAcc=fN=0;
  if(ms>24&&lv<LV.length-1){lv++;fGood=0;applyPR()}else if(ms<17.5&&lv>0){if(++fGood>=3){lv--;fGood=0;applyPR()}}else fGood=0};
renderer.setPixelRatio(basePR());onQuality(()=>{lv=0;fGood=0;applyPR()});mountBar($('gqBar'));
renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(38,1,.02,260);
const sky=new THREE.HemisphereLight(0xffffff,0x9a9a88,2.2);scene.add(sky);
const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(2,6,4);scene.add(sun);
const imp=createImpact({getAc:()=>ac,buzz:n=>rawBuzz(n),host:$('ui'),renderer});   // 임진왜란을 뺀 여덟 게임의 타격감
const{target,mover,disc,stand,shade}=makeTarget(),{bow,arch,poseBow,sight}=makeBow(),{gun,pose:poseGun}=makeGun(),field=makeField(),scope=makeScope();
const confetti=makeConfetti(),bal=makeBalloons((o,c)=>{confetti.burst(o.getWorldPosition(V()),[c,'#ffffff'],26,target.scale.x);sound('pop');imp.play('burst');imp.hit(2,{p:S.kind!=='net'?[45]:null})});
const booth=makeBooth((o,k)=>{confetti.burst(o.getWorldPosition(V()),['#ffd92e','#e8382f','#41b7e6','#ffffff'],50,target.scale.x);sound('cheer');imp.play('thump',{at:.04});imp.hit(3,{light:.15,p:[50,40,90]});popText(`${PRIZES[k].name.replace(' 인형','')} +${PRIZES[k].pts}`)});
lightDolls(renderer);mover.add(bal.group,booth.group);bow.add(scope.group,gun);
const siege=createSiege({scene,confetti,getAc:()=>ac,buzz:n=>rawBuzz(n),popText:t=>popText(t),
  send(m){if(m.t==='over')send(m);else if(m.t==='sg'){if(S.kind==='net')net.all(m)}else net.send(m)},
  el:{radar:$('radar'),wave:$('sgWave'),life:$('sgLife'),lifeN:$('sgLifeN'),score:$('sgScore'),ammo:$('ammo'),atk:$('atk'),bomb:$('bomb'),left:$('eL'),right:$('eR'),hurt:$('hurt'),mark:$('mark'),pts:$('sgPts'),boss:$('sgBoss'),down:$('down'),downN:$('downN'),giveUp:$('giveUp'),shake:$('sg'),renderer,names:()=>G.players.map(nm)}});
const omok=createOmok({imp,sound:k=>sound(k),buzz:n=>buzz(n)});scene.add(omok.g);
const race=createRace({imp,scene,camera,lights:[sky,sun],getAc:()=>ac,buzz:n=>buzz(n),popText:t=>popText(t),
  send(m){if(m.t==='fin')send(m);else if(m.t==='rs')net.all(m);else net.send(m)},
  el:{root:$('rc'),map:$('rcMap'),place:$('rcPl'),lap:$('rcLap'),time:$('rcTime'),speed:$('rcSp'),en:$('rcEn'),gas:$('rcGas'),brk:$('rcBrake'),knob:$('rcKnob'),turn:$('rcTurn'),jump:$('rcJump'),boost:$('rcBoost'),off:i=>!!G.players[i]?.off,name:i=>horseName(i)}});
const cannon=createCannon({imp,scene,camera,renderer,lights:[sky,sun],getAc:()=>ac,buzz:n=>buzz(n),popText:t=>popText(t),
  send(m){if(m.t==='fin')send(m);else if(m.t==='cs'||m.t==='ct')net.all(m);else net.send(m)},
  el:{spin:$('cnSpin'),map:$('cnMap'),turn:$('cnTurn'),time:$('cnTime'),move:$('cnMove'),wind:$('cnWind'),ang:$('cnAng'),angT:$('cnAngT'),pow:$('cnPow'),powT:$('cnPowT'),fire:$('cnFire'),fireT:$('cnFireT'),off:i=>!!G.players[i]?.off,name:i=>G.players[i]?(mine(G.players[i])?'나':nm(G.players[i])):CPU_NAMES[cannon.skin(i)]}});
const sport=createSport({imp,scene,camera,lights:[sky,sun],getAc:()=>ac,buzz:n=>buzz(n),popText:t=>popText(t),
  send(m){if(m.t==='fin')send(G.tr?{t:'mfin',id:sport.round,r:m.r}:m);else if(!net.isHost)net.send(m);else if(m.t==='qs')net.all(m);else toJudge(myNo(),m)},
  el:{root:$('sp'),cv:$('spCv'),top:$('spTop'),say:$('spSay'),pow:$('spPow'),hit:$('spHit'),net:()=>S.kind==='net',bot:i=>isBot(G,i),off:i=>!!G.players[i]?.off,name:i=>G.players[i]?(mine(G.players[i])?'나':nm(G.players[i])):'컴퓨터'}});
bow.add(siege.gun);scene.add(target,bow,field,confetti.mesh);
function resize(){if(renderer.xr.isPresenting)return;applyPR();renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;
  camera.fov=S.mode==='cam'&&!flatOn()||S.mode&&sg()?(innerHeight>innerWidth?62:40):38;camera.updateProjectionMatrix()}

// ---------- 상태 ----------
// S: 이 폰만의 상태, G: 모두가 함께 보는 판(방장이 관리)
const S={mode:null,kind:'solo',me:'me',placed:false,confirmed:false,free:false,freeDist:10,k:1,kick:0,scanT:0,lostT:0,dist:3,draw:0,hold:0,blocked:false,
  head:V(0,1.5,0),quat:new THREE.Quaternion(),tracked:false,yaw:0,pitch:0,ghost:false,air:false,screen:'',noAR:false,lite:false,scope:0,halfW:.28,view:null,
  rule:'classic',m:0,lens:'',fol:null,spy:null,spyT:0,tl:TIME,level:1,from:1,list:true,tOn:false,tKey:'',up:false};
try{S.map=localStorage.getItem('siege-map')==='1'?1:0}catch{S.map=0}
const newG=()=>newGame({map:S.map,lv:S.level,useWind:$('wind').checked,sets:$('sets').checked,rule:S.rule});
let G=newG(),flights=[],stuck=[],session=null,hitSrc=null,anchor=null,anchorOff=null,wantAnchor=false,press=null,wobble=null,camStream=null,orient=null,arOK=false;
let seen={round:-1,id:0};
const host=()=>S.kind!=='net'||net.isHost;
const mine=p=>!!p&&p.owner===S.me, ffa=()=>rush(G)&&S.kind==='net', cur=()=>ffa()?G.players.find(mine):G.players[G.turn], live=()=>liveOf(G);
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// 실제 벽에 걸 때는 과녁을 k배로 줄여 먼 거리에서 본 크기로 만든다. vd()는 그렇게 본 거리(m)
const vd=()=>flat(S.head,target.position)/S.k, prize=()=>G.rule==='prize', sg=()=>G.rule==='siege', om=()=>G.rule==='omok', hr=()=>G.rule==='horse', cn=()=>G.rule==='cannon', sp=()=>SPORTS.includes(G.rule), flatOn=()=>om()||hr()||cn()||sp(); // flatOn: 책상이나 바닥에 놓는 게임
const horseName=i=>G.players[i]?(mine(G.players[i])?'나':nm(G.players[i])):AI_NAMES[i];
const faceCenter=()=>mover.localToWorld(V(0,0,FACE_Z));
const quick=()=>G.rule==='time'||rush(G), lock=()=>prize()||!flatOn()&&!sg()&&G.phase!=='lobby'; // lock: 하던 중에 옮길 때와 인형 사격은 거리를 바꿀 수 없다
const holdTime=()=>quick()?.35:prize()?.45:1.6;

// ---------- 판 관리(규칙은 rules.js) ----------
const names=()=>[$('n1').value,$('n2').value];
function act(from,m){const r=reduce(G,from,m,{multi:S.kind==='net',host:S.me});if(!r)return;
  if(r.reply)return net.to(from,r.reply);
  if(r.relay){if(S.kind==='net')net.all(m,from);if(from!==S.me)remote(m);return}
  changed()}
const send=m=>host()?act(S.me,m):net.send(m);
const remote=m=>m.t==='shot'?remoteShot(m):remoteAim(m);
function changed(){if(S.kind==='net'&&net.isHost)net.all({t:'st',g:G,m:seen.round===G.round?S.m:0});view()}
function view(){ // 판이 바뀌면 이 폰 화면에 반영
  const id=G.last?.id||0;
  if(seen.round!==G.round){clearArrows();seen={round:G.round,id};S.hold=0;if(rush(G))S.m=0;$('pop').classList.remove('on')}
  else if(id>seen.id&&ffa())seen.id=id;
  else if(id>seen.id){seen.id=id;S.hold=holdTime();if(!mine(G.players[G.last.i])){S.fix=G.last;applyFix()}}
  if(S.mode&&S.kindNow!==first()){S.kindNow=first();setDist(first())}
  if(prize()){booth.sync(G.seed,G.hp);const l=G.last;if(l&&l.got!=null&&S.saved!==G.round+':'+l.id){S.saved=G.round+':'+l.id;if(mine(G.players[l.i]))keep(l.got)}}
  if(sg()&&G.phase==='play'){if(siege.round!==G.round||!siege.on)siege.begin(G.round,host(),live().length,Math.max(0,G.players.findIndex(mine)),G.map,S.from)}else if(siege.on&&!(sg()&&G.phase==='result'))siege.stop();
  if(om()&&!G.tr){const o=G.om;if(!o)omok.reset();else{const end=G.round+':'+G.phase;if(G.phase==='result'&&S.omEnd!==end)S.hold=2.6;S.omEnd=end;omok.sync(G.round,o.m,o.line)}}
  const away=(gm,t)=>{if(S.kind==='net'&&!host()&&gm.gone!==G.round){gm.gone=G.round;net.send({t,r:G.round,q:1})}}; // 첫 화면에 있는 사람 자리는 컴퓨터가 맡는다
  if(G.tr)tourView();
  if(G.tr&&G.phase==='play');else if(hr()&&G.phase==='play'&&!S.mode)away(race,'rh');else if(cn()&&G.phase==='play'&&!S.mode)away(cannon,'ci');else if(sp()&&G.phase==='play'&&!S.mode)away(sport,'qi');
  else if(hr()&&G.phase==='play'){if(race.round!==G.round||!race.on)race.begin(G.round,host(),G.players.length,Math.max(0,G.players.findIndex(mine)),S.level)}
  else if(cn()&&G.phase==='play'){if(cannon.round!==G.round||!cannon.on)cannon.begin(G.round,host(),G.players.length,Math.max(0,G.players.findIndex(mine)),S.level,G.seed)}
  else if(sp()&&G.phase==='play'){if(sport.round!==G.round||!sport.on)sport.begin(G.round,host(),G.players.length,Math.max(0,G.players.findIndex(mine)),S.level,G.rule)}
  else if(sp()&&G.phase==='result'){if(sport.on){sport.hush();S.hold=.6}}
  else if(hr()&&G.phase==='result'){if(race.on){race.hush();S.hold=.4}}
  else if(cn()&&G.phase==='result'){if(cannon.on){cannon.hush();S.hold=1.6}}else{if(race.round>=0)race.stop();if(cannon.round>=0)cannon.stop();if(sport.round>=0)sport.stop()}
  if(rush(G)){bal.sync(G.seed,G.popped);const end=G.phase==='result'?G.round:-1;if(end>0&&S.popEnd!==end)S.hold=1.2;S.popEnd=end}
  lobby();board()}

// ---------- 토너먼트(오목, 야구, 축구, 농구에서 폰이 셋이나 넷일 때) ----------
// S.fm: 지금 보는 경기, S.was: 바로 앞에 본 경기, S.go: 대진표를 다 보여 주고 경기로 들어갔는지, S.late: 이긴 돌을 잠깐 더 보여 주는 시간, S.card: 대진표를 보여 주는 시간
const CARD=5, myNo=()=>G.players.findIndex(mine), whoIs=i=>G.players[i]?(mine(G.players[i])?'나':nm(G.players[i])):'컴퓨터';
// 내 경기가 있으면 내 경기, 없으면 아직 안 끝난 다른 경기를 구경한다
const focus=()=>{const i=myNo(),l=G.tr.m.filter(m=>m.w==null);return l.find(m=>m.p.includes(i))||l[0]||G.tr.m.at(-1)};
// 농구는 저마다 던지므로 구경하는 사람은 대진표에서 점수를 본다
const onlySee=()=>G.rule==='basket'&&!focus().p.includes(myNo());
function tourView(){const T=G.tr,f=focus();
  if(G.phase==='result'){if(om()){if(S.omEnd!==f.id){S.omEnd=f.id;S.hold=f.om.line&&S.fm===f.id&&S.go?2.6:0}omok.sync(f.id,f.om.m,f.om.line)}return}
  if(!S.mode){if(S.gone!==G.round&&!T.out.includes(myNo())){S.gone=G.round;send({t:'quit'})}return}
  if(S.fm!==f.id){const w=T.m.find(m=>m.id===S.fm);S.was=w;S.late=w?.om?.line&&S.go?2.6:0;S.fm=f.id;S.go=false;S.card=CARD;if(sport.on)sport.hush()}
  if(om()){const q=S.go?f:S.late>0?S.was:null;if(q)omok.sync(q.id,q.om.m,q.om.line)}bracket($('trB'));tourText()}
function tourTick(dt){if(!G.tr||G.phase!=='play'||!S.fm||S.go)return;
  if(S.late>0){S.late-=dt;return}if((S.card-=dt)>0||sp()&&!sport.ready())return;
  S.go=true;const f=focus(),i=f.p.indexOf(myNo());if(sp()&&!onlySee())sport.begin(f.id,judgeOf(G,f)===myNo(),isBot(G,f.p[1])?1:2,i<0?2:i,G.lv,G.rule,f.p);view()}
// 누른 것은 그 경기의 심판 폰으로, 심판이 정한 것은 모두에게 보낸다(늘 방장 폰을 거친다)
function toJudge(i,m){const q=G.tr?.m.find(x=>x.id===m.r);if(!q)return;const j=judgeOf(G,q),k=q.p.indexOf(i);if(j===myNo())sport.onInput(k,m);else net.to(G.players[j].owner,{...m,f:k})}
function liveScore(m){if(G.tr&&m.k==='p'&&Array.isArray(m.S)){S.pts={id:m.r,s:m.S.map(a=>num(a?.[0]))};if(S.screen==='tour')bracket($('trB'))}}
function bracket(el){const T=G.tr,f=G.phase==='play'?focus():null;el.textContent='';el.className='br';
  for(let k=0;k<3;k++){const m=T.m[k],d=document.createElement('div'),h=document.createElement('span'),s=m&&(m.s?m.s.map(a=>a[0]):m.w==null&&S.pts?.id===m.id?S.pts.s:null);d.className='bm m'+k+(m&&m===f?' on':'');h.textContent=k<2?`준결승 ${k+1}`:'결승';d.append(h);
    for(let i=0;i<2;i++){const r=document.createElement('div'),b=document.createElement('b'),e=document.createElement('em'),n=m?.p[i];b.textContent=m?whoIs(n):'?';e.textContent=s?String(s[i]):m&&m.w!=null&&m.w===n?'승':'';r.className=m?.w==null?'':m.w===n?'win':'lose';if(m&&n===myNo())r.classList.add('me');r.append(b,e);d.append(r)}el.append(d)}}
function tourText(){const T=G.tr,f=focus(),i=myNo(),my=f.p.includes(i),name=f.k<2?'준결승':'결승',foe=my?whoIs(f.p[f.p[0]===i?1:0]):'',was=S.was;
  $('trH').textContent=f.k<2&&!my?'다른 준결승':name;
  $('trN').textContent=f.n?'비겨서 한 판 더 합니다':my?(was&&was.k<2&&was.w===i&&was.ff?'상대가 나가서 올라왔습니다. ':'')+`상대는 ${foe}입니다`:onlySee()?'경기가 끝나기를 기다립니다':T.out.includes(i)||f.k===2||was?.w!==i?`${whoIs(f.p[0])} 대 ${whoIs(f.p[1])} 경기를 구경합니다`:'결승 상대가 정해지는 경기를 구경합니다'}
function finishTour(){const T=G.tr,m=T.m[2],i=myNo(),w=G.win[0],won=w===i,two=!won&&m?.p.includes(i);$('loot').hidden=true;$('em').classList.toggle('lost',!won);
  $('rh').textContent=won?'우승했습니다':two?'준우승입니다':`${whoIs(w)} 우승`;$('rn').textContent=m.ff?'상대가 나가서 경기가 끝났습니다':two?`${whoIs(w)} 우승`:'';$('rends').textContent='';const b=document.createElement('section');$('rends').append(b);bracket(b);countUp(won?'1등':two?'2등':'4강');
  if(sp())sport.over(won);else sound(won?'win':'miss');if(won)confetti.burst(om()||S.mode!=='practice'?target.position.clone().add(V(0,.2,0)):S.head.clone().addScaledVector(gaze(),2.5),COLORS.concat('#ffd92e'),90,om()&&S.mode==='practice'?.16:.4)}

const net=createNet({
  onOpen(code){race.gone=cannon.gone=sport.gone=null;if(net.isHost){S.me='host';G=newG();addPlayer(G,'host',names()[0]);qr(code)}else{S.me=net.pid;G=newG();$('qr').hidden=true}seen={round:-1,id:0};lobby()},
  hello:()=>({name:names()[0]}),
  onMsg(from,m){
    if(net.isHost){if(m.t==='sh'){const i=G.players.findIndex(p=>p.owner===from);if(i>=0)siege.onShot(i,m);return}if(m.t==='rh'){const i=G.players.findIndex(p=>p.owner===from);if(i>0)race.onHorse(i,m);return}if(m.t==='ci'||m.t==='cf'||m.t==='cg'){const i=G.players.findIndex(p=>p.owner===from);if(i>0)cannon.onInput(i,m);return}if(G.tr&&(m.t==='qi'||m.t==='qs')){const i=G.players.findIndex(p=>p.owner===from);if(i<0)return;if(m.t==='qi')return toJudge(i,m);const q=G.tr.m.find(x=>x.id===m.r);if(q&&judgeOf(G,q)===i){net.all(m,from);sport.onState(m);liveScore(m)}return}if(m.t==='qi'){const i=G.players.findIndex(p=>p.owner===from);if(i>0)sport.onInput(i,m);return}if(m.t==='coin'){if(G.players.some(p=>p.owner===from))siege.onCoin(m);return}if(m.t==='again'&&!S.mode&&G.phase==='result'){send({t:'ready',v:false});return} // 방장이 첫 화면에 있으면 돌아올 때까지 기다린다
    if(['join','ready','shot','aim','land','timeup','next','again','put','mfin','quit'].includes(m.t))act(from,m);return}
    if(m.t==='st'&&Array.isArray(m.g?.players)){G=m.g;view();if(ffa()){const d=num(m.m)-S.m;S.m+=Math.abs(d)>.25?d:d*.3}} // 풍선 움직임을 방장 폰에 맞춘다
    else if(m.t==='shot'||m.t==='aim')remote(m);
    else if(m.t==='sg')siege.onSnap(m);
    else if(m.t==='rs')race.onState(m);
    else if(m.t==='cs'||m.t==='ct')cannon.onState(m);
    else if(m.t==='qs'){sport.onState(m);liveScore(m)}
    else if(m.t==='qi')sport.onInput(num(m.f),m);   // 토너먼트에서 이 폰이 심판일 때
    else if(m.t==='go'){if(CARDS.includes(m.k)&&/^\d{5}$/.test(m.c)){net.close();toCards(m.k,`&go=1&room=${m.c}`)}}
    else if(m.t==='no')leaveRoom(String(m.why).slice(0,60))},
  quiet:()=>G.phase==='play'&&(sg()||hr()||cn()||sp())?15000:60000, // 차례로 하는 놀이와 기다리는 방에서는 카톡에 다녀올 틈을 넉넉히 준다
  onWait(w){if(w)S.back=G.phase==='lobby'&&!!G.players.find(mine)?.ready;else if(S.back){S.back=false;net.send({t:'ready',v:true})}$('roomMsg').textContent=w?'다시 연결하는 중':''},
  onLeave(id){act(id,{t:'leave'})},
  onFail(why){leaveRoom(why)}});
function leaveRoom(why=''){net.close();S.me='me';G=newG();seen={round:-1,id:0};clearArrows();if(S.mode)quit();lobby();$('roomMsg').textContent=why}

// ---------- 첫 화면 ----------
// 목록에 나오는 게임. 새 게임은 여기에 한 줄 더한다: [고르는 값, 이름, 설명, 그림]
const GAMES=[['arch','양궁','벽에 과녁을 걸고 조준경으로 쏩니다','archery'],['prize','인형쏘기','30초 안에 선반의 상품을 떨어뜨립니다','dolls'],['siege','임진왜란','성안과 성벽에서 왜군을 막습니다','siege'],['omok','오목','컴퓨터나 친구와 돌 다섯 개를 겨룹니다','omok'],['horse','경마','굽이진 트랙 두 바퀴를 달립니다','horse'],['cannon','대포쏘기','동시에 쏘며 끝까지 버팁니다','cannon'],['baseball','야구','투수와 타자가 공 하나로 맞붙습니다','baseball'],['soccer','축구','키커와 골키퍼가 번갈아 겨룹니다','soccer'],['basket','농구','30초 동안 조준점을 맞춰 슛을 던집니다','basket'],['poker','포커','네 명이 텍사스 홀덤을 칩니다','poker'],['gostop','고스톱','둘이면 맞고, 셋이면 고스톱을 칩니다','gostop'],['dori','도리짓고땡','세 장으로 짓고 두 장으로 겨룹니다','dori']];
// 카드 게임은 cards 화면에서 한다. 방에 모여 있으면 같은 방 번호로 다 함께 넘어간다
const CARDS=['poker','gostop','dori'],toCards=(g,q='')=>{location.href=`cards/?k=${g}${q}`};
for(const[g,name,text,pic]of GAMES){const b=document.createElement('button'),i=new Image(),d=document.createElement('span'),n=document.createElement('b');b.dataset.g=g;i.src=`art/menu-${pic}.webp`;i.alt='';n.textContent=name.replace(' ','\n');d.append(n,text);b.append(i,d);b.onclick=()=>pick(g);$('games').append(b)}
// 첫 목록: 작은 그림을 누르면 장면이 바뀌고, 시작하기를 누르면 그 게임으로 들어간다
const bests=p=>{let b=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(p))b=Math.max(b,+localStorage.getItem(k)||0)}}catch{}return b};
function record(g){let v=0;if(CARDS.includes(g)){try{v=JSON.parse(localStorage.getItem('cards.v1'))?.chips}catch{}return v>0?['내 칩',Math.round(v).toLocaleString('ko-KR')]:null}const many=(k,t)=>{for(const n of[2,3,4])if(v=+localStorage.getItem(k+n))return[`${t}${n}인 최고 기록`,v+'점'];return null};if(g==='arch')return(v=bests('archery-best5-classic-'))?['기본 최고 기록',v+'점']:null;if(g==='prize')return(v=bests('archery-best5-prize30-'))?['최고 기록',v+'점']:null;
  try{if(g==='siege'&&S.map)return(v=+localStorage.getItem('siege-wall-best'))?['성벽 최고 기록',v+'점']:many('siege-wall-best','성벽 ');if(g==='siege')return(v=+localStorage.getItem('siege-best'))?['최고 기록',v+'점']:many('siege-best','');if(g==='horse')return(v=+localStorage.getItem('horse-best3'))?['최고 기록',race.clock(v)]:null;if(g==='basket')return(v=+localStorage.getItem('basket-best30'))?['최고 기록',v+'점']:null;
    const r=JSON.parse(localStorage.getItem((SPORTS.includes(g)||g==='cannon'?g:'omok')+'-'+S.level));return r?[`컴퓨터 ${['쉬움','보통','어려움'][S.level]}`,`${+r[0]||0}승 ${+r[1]||0}패`]:null}catch{return null}}
const scenes={};function sceneOf(g){if(!scenes[g]){const i=scenes[g]=new Image(),pic=GAMES.find(x=>x[0]===g)[3];i.alt='';i.src=pic==='siege'?'art/cover.webp':`art/scene-${pic}.webp`;$('scene').append(i)}return scenes[g]}
function pick(g){S.pick=g;try{localStorage.setItem('home-pick',g)}catch{}const[,name,text]=GAMES.find(x=>x[0]===g),r=record(g),b=document.createElement('b');sceneOf(g);void scenes[g].offsetWidth;for(const k in scenes)scenes[k].classList.toggle('on',k===g);
  document.querySelectorAll('#games button').forEach(e=>e.setAttribute('aria-pressed',e.dataset.g===g));$('pkName').textContent=name;$('pkText').textContent=text;$('pkRec').textContent=r?r[0]+' ':'';if(r){b.textContent=r[1];$('pkRec').append(b)}}
addEventListener('load',()=>GAMES.forEach(g=>sceneOf(g[0])));
const gameOf=r=>GAMES.some(g=>g[0]===r)?r:'arch';
$('menu').onclick=()=>{S.list=true;narrow();lobby();$('home').scrollTop=0};
// 임진왜란: 10스테이지마다 저장해 두고 그다음부터 이어서 한다
const reached=()=>{try{return clamp(Math.floor(+localStorage.getItem('siege-stage')||1),1,WAVES)}catch{return 1}};
function froms(show){const n=Math.floor((reached()-1)/10);$('from').hidden=!show||!n;if(S.from>n*10+1)S.from=1;if(n)$('from').replaceChildren(...[...Array(n+1)].map((_,i)=>{const b=document.createElement('button'),v=i*10+1;b.textContent=i?v+'부터':'처음부터';b.setAttribute('aria-pressed',S.from===v);b.onclick=()=>{S.from=v;lobby()};return b}))}
document.querySelectorAll('#levels button').forEach(b=>b.onclick=()=>{S.level=+b.dataset.l;try{localStorage.setItem('omok-level',S.level)}catch{}if(net.on&&net.isHost)act(S.me,{t:'opt',lv:S.level});lobby()});
try{const v=k=>clamp(Math.round(num(+(localStorage.getItem(k)??1))),0,2);S.level=v('omok-level');}catch{}
try{S.tall=localStorage.getItem('home-tall')==='1'}catch{}
document.querySelectorAll('#turn button').forEach(b=>b.onclick=()=>{S.tall=b.dataset.v==='1';try{localStorage.setItem('home-tall',S.tall?'1':'0')}catch{}lobby();if(canAR()&&!S.arAsIs)wide()});
const baseNote=()=>{const o=S.rule==='omok',h=S.rule==='horse';if(SPORTS.includes(S.rule))return'카메라를 켜면 찍은 사진 위에서 합니다. 경기장에서 하려면 카메라 없이 시작하세요.';if(S.rule==='cannon')return'카메라를 켜면 찍은 사진 위에 싸움터가 고정됩니다. 화면이 저절로 돌지 않으면 폰을 눕혀 주세요.';if(h)return'가로 화면으로 달립니다. 화면이 저절로 돌지 않으면 폰을 눕혀 주세요.';if(o&&isSecureContext&&navigator.maxTouchPoints>0)return'카메라로 찍은 사진 위에 오목판이 고정됩니다.';return!isSecureContext?'https 주소로 열어야 카메라를 쓸 수 있습니다.':arOK?'벽이 보이는 밝은 곳에서 하세요. 움직이기 전에 주변을 살펴보세요.':navigator.maxTouchPoints>0?'이 폰은 제자리에 서서 하는 간단한 카메라 방식으로 됩니다.':o?'카메라는 폰에서 됩니다. PC에서는 카메라 없이 할 수 있습니다.':'카메라 게임은 폰에서 됩니다. PC에서는 연습만 할 수 있습니다.'};
const RULE_MSG={baseball:'양쪽 게이지가 위아래로 움직입니다. 초록 칸에 왔을 때 정확히 누르세요. 투수는 왼쪽을 맞추면 공이 빨라지고, 오른쪽을 맞추면 겨눈 곳에 명중합니다. 겨눌 곳은 빈 화면을 끌어서 옮깁니다. 오른쪽을 너무 위에서 누르면 타자가 공에 맞아 1루로 나갑니다. 타자는 왼쪽을 맞추면 타구가 세지고, 공이 올 때 오른쪽을 맞추면 잘 맞습니다. 치지 않으려면 누르지 않으면 됩니다. 2회까지 하고, 한 회에 5점이 나면 공수를 바꿉니다.',soccer:'공에서 골대로 손가락을 밀면 찹니다. 손가락이 끝난 자리로 가고, 빠르게 밀수록 세지만 덜 정확합니다. 휘게 밀면 공도 휩니다. 골키퍼는 키커가 찬 뒤 막을 자리를 눌러 몸을 던집니다. 승부차기와 프리킥을 번갈아 다섯 번씩 차고, 비기면 서든데스입니다.',basket:'화면을 누른 채 끌어서 흰 점을 초록 동그라미에 맞추고 떼면 던집니다. 오래 쥐고 있으면 손이 떨립니다. 세 개를 던지면 다음 자리로 옮기고, 세 번째 금빛 공은 두 배입니다. 세 번 잇달아 넣으면 6초 동안 1점씩 더 받습니다.',classic:'20m 떨어진 과녁에 3발씩 3회전 쏩니다. 가운데가 10점입니다.',balloon:'30초 동안 화살 10발로 움직이는 풍선을 터뜨립니다. 작은 풍선일수록 점수가 높습니다. 폰이 여러 대면 모두 동시에 쏘고, 먼저 맞힌 사람이 점수를 가집니다.',time:'30초 동안 마음껏 쏩니다. 처음 당길 때 시간이 갑니다.',prize:'선반의 상품을 떨어뜨리면 가집니다. 30초 동안 30발까지 쏩니다. 다 떨어뜨리면 남은 1초마다 1점을 더 받습니다.',siege:'왼쪽 발사 버튼을 누르고 있으면 화살을 계속 쏩니다. 적이 가까이 오면 저절로 창을 듭니다. 머리를 맞히면 더 셉니다. 왜장이 멀리서 날리는 검기와 불덩이도 쏘아서 없애세요. 다섯 번 맞으면 쓰러집니다.',omok:'돌 다섯 개를 먼저 나란히 놓으면 이깁니다. 열린 3을 한 번에 두 줄 만드는 3-3은 둘 수 없습니다. 판마다 먼저 두는 사람이 바뀝니다.',horse:'박차를 누르고 있으면 빨라지고, 왼쪽 방향 조절기를 밀면 그쪽으로 몸을 돌립니다. 굽은 길에서는 화살표가 붉어지기 전에 고삐를 당겨 줄이세요. 너무 빠르면 바깥으로 밀려 난간에 긁힙니다. 울타리 앞에서 점프를 누르거나 화면 위쪽을 톡 치면 뛰어넘고, 걸리면 느려집니다. 달리거나 금빛 편자를 먹거나 앞말 뒤에 바짝 붙으면 힘이 모입니다. 가득 차면 부스터를 쓰세요. 네 마리가 두 바퀴를 달리고, 빈자리는 컴퓨터 말이 채웁니다.',cannon:'룰렛으로 탱크와 맵을 뽑습니다. 차례 없이 모두 동시에 움직이고 쏩니다. 쏜 뒤에는 잠깐 장전합니다. 화면을 끌거나 아래 막대로 방향과 힘을 맞추세요. 마지막까지 남으면 이깁니다.'};
const WALL_MSG='성벽 위에서 성문으로 한꺼번에 몰려오는 왜군을 막습니다. 왼쪽 발사 버튼으로 조총을 쏘고, 혼자 할 때는 누르고 있으면 연달아 나갑니다. 성문 힘이 다 닳으면 끝납니다. 폭탄은 보고 있는 곳으로 던지고, 6초마다 하나씩 다시 찹니다.';
// 받은 상품은 이 폰에 모아 둔다
const bag=()=>{try{const a=JSON.parse(localStorage.getItem('archery-prizes')||'[]');return PRIZES.map((_,i)=>Math.max(0,+a[i]||0))}catch{return PRIZES.map(()=>0)}};
function keep(k){const a=bag();a[k]++;try{localStorage.setItem('archery-prizes',JSON.stringify(a))}catch{}}
function pics(el,counts,all){el.textContent='';const P=prizePics();counts.forEach((n,k)=>{if(!n&&!all)return;const f=document.createElement('figure'),i=new Image(),c=document.createElement('figcaption');i.src=P[k]||'';i.alt='';if(!n)f.className='no';c.append(PRIZES[k].name,document.createElement('br'),`${PRIZES[k].pts}점`+(n?`, ${n}개`:''));f.append(i,c);el.append(f)})}
$('bagBtn').onclick=()=>{pics($('bagList'),bag(),true);$('bag').hidden=false};$('bagClose').onclick=()=>$('bag').hidden=true;
function lobby(){const k=S.kind,inRoom=k==='net'&&!!net.code&&G.players.length>0,own=k!=='net'||inRoom&&net.isHost,rule=k==='net'&&inRoom?G.rule:S.rule;
  document.querySelectorAll('#kinds button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));
  document.querySelectorAll('#rules button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===rule));
  const shootG=rule==='prize',war=rule==='siege',omk=rule==='omok',hor=rule==='horse',can=rule==='cannon',spo=SPORTS.includes(rule),pair=!!PAIR[rule],rac=hor||can||spo,now=gameOf(rule);if(!own)S.list=false;$('home').classList.toggle('list',S.list);$('home').dataset.g=now;$('menu').hidden=S.list||!own;$('turn').hidden=S.list||!(navigator.maxTouchPoints>0);document.querySelectorAll('#turn button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.v==='1')===!!S.tall));$('title').textContent=S.list?'우리집게임':GAMES.find(x=>x[0]===now)[1];$('kPass').hidden=war||rac;$('kPass').innerHTML='폰 하나로<br>둘이';$('kSolo').textContent=omk||rac?'컴퓨터와':'혼자';$('kNet').textContent='각자 폰으로 (4명까지)';$('levels').hidden=!(omk&&k!=='pass'&&own||rac&&own);froms(war&&own&&!S.map);document.querySelectorAll('#levels button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.l===S.level));$('goPr').textContent=omk?'카메라 없이 하기':can||spo?'카메라 없이 시작':hor?'달리기 시작':'카메라 없이 연습';document.title=$('title').textContent;
  $('games').hidden=!S.list;if(S.list){let g='';try{g=localStorage.getItem('home-pick')}catch{}pick(gameOf(S.pick||g))}$('bagBtn').hidden=!shootG;$('rules').hidden=$('opts').hidden=!own||shootG||war||omk||rac;const mp=k==='net'&&inRoom?G.map:S.map;$('maps').hidden=!(war&&own);document.querySelectorAll('#maps button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.m===mp));$('setRow').hidden=k==='solo'||rule==='time'||rule==='balloon';
  $('ruleMsg').hidden=k==='net'&&!inRoom;$('ruleMsg').textContent=(own?'':RULE_NAMES[rule]+'. ')+(k==='pass'?`폰을 넘겨 가며 번갈아 ${omk?'둡':'쏩'}니다. `:'')+(k==='net'&&pair?'셋이나 넷이 모이면 토너먼트로 겨룹니다. 셋이면 빈자리를 컴퓨터가 채웁니다. ':'')+(k==='net'&&war?'넷까지 함께 막습니다. 사람이 많을수록 왜군도 많이 옵니다. ':'')+(war&&mp?WALL_MSG:RULE_MSG[rule]);$('ruleMsg').textContent=$('ruleMsg').textContent.replace(/\. (?=\S)/g,'.\n');
  $('names').hidden=k==='solo'||inRoom;$('n2').hidden=k!=='pass';
  $('room').hidden=k!=='net';$('roomNew').hidden=inRoom;$('roomIn').hidden=!inRoom;
  document.body.classList.toggle('dark',!S.list);$('goCam').hidden=hor;$('goPr').classList.toggle('main',rac);$('goCam').classList.toggle('main',!rac);if(spo)sport.use(rule);const gm=can?cannon:hor?race:spo?sport:siege,wait=(war||rac)&&!S.list&&!gm.ready();$('loadT').textContent=can?'대포와 싸움터를 불러오는 중':hor?'말과 경주장을 불러오는 중':spo?'선수와 경기장을 불러오는 중':'왜군을 불러오는 중';if(wait)gm.load(p=>{$('load').style.setProperty('--p',p);if(p>=1)view()}).catch(()=>{$('note').textContent='그림을 불러오지 못했습니다. 인터넷을 확인하고 새로고침해 주세요.'});$('load').hidden=!wait;
  $('goCam').disabled=$('goPr').disabled=k==='net'&&!inRoom||wait;
  if(inRoom){$('roomCode').textContent=net.code;$('roomCnt').textContent=live().map(p=>nm(p)+(p.ready?'(준비)':'')).join(', ')+(G.phase==='lobby'||G.phase==='result'?'':', 게임 중')}}
async function qr(code){try{
  const m=await import('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm'),q=m.default(0,'M');q.addData(location.origin+location.pathname+'?room='+code);q.make();
  const n=q.getModuleCount(),c=$('qr'),s=6;c.width=c.height=(n+4)*s;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+2)*s,(y+2)*s,s,s);c.hidden=false}catch{$('qr').hidden=true}}
document.querySelectorAll('#kinds button').forEach(b=>b.onclick=()=>{if(b.dataset.k===S.kind)return;if(net.on)leaveRoom();S.kind=b.dataset.k;S.me='me';$('roomMsg').textContent='';lobby()});
document.querySelectorAll('#maps button').forEach(b=>b.onclick=()=>{S.map=+b.dataset.m;try{localStorage.setItem('siege-map',S.map)}catch{}opts()});
document.querySelectorAll('#rules button').forEach(b=>b.onclick=()=>{S.rule=S.arch=b.dataset.r;opts()});
$('enter').onclick=()=>{const g=S.pick;if(CARDS.includes(g)){if(!(net.on&&net.isHost&&net.code))return toCards(g);const c=net.code;net.all({t:'go',k:g,c});return void setTimeout(()=>{net.close();toCards(g,`&go=host&room=${c}`)},500)}S.list=false;S.rule=g==='arch'?S.arch||'classic':g;if((g==='siege'||g==='horse'||g==='cannon'||SPORTS.includes(g))&&S.kind==='pass')S.kind='solo';opts();$('note').textContent=baseNote();$('home').scrollTop=0;if(canAR()&&!S.arAsIs)wide()};
function opts(){if(net.on&&net.isHost){if(G.phase==='result'){G.phase='lobby';G.players.forEach(p=>{if(mine(p))p.ready=false})}act(S.me,{t:'opt',rule:S.rule,map:S.map,lv:S.level,wind:$('wind').checked,sets:$('sets').checked})}lobby()}
for(const id of['n1','n2']){try{$(id).value=localStorage.getItem('archery-'+id)||''}catch{}$(id).onchange=()=>{try{localStorage.setItem('archery-'+id,$(id).value.trim())}catch{}}}
const busy=(on,t='')=>{$('mk').disabled=$('jn').disabled=on;$('roomMsg').textContent=t};
const why=e=>({'peer-unavailable':'그 번호의 방이 없습니다. 번호를 확인해 주세요.',timeout:'연결되지 않았습니다. 두 폰을 같은 와이파이에 연결하고 다시 해 주세요.'}[e?.type]||'연결하지 못했습니다. 인터넷을 확인하고 다시 해 주세요.');
$('mk').onclick=async()=>{busy(true,'방을 만드는 중');try{await net.open();busy(false)}catch(e){net.close();busy(false,why(e))}};
$('jn').onclick=async()=>{const c=$('code').value.replace(/\D/g,'');if(c.length!==5)return busy(false,'방 번호 5자리를 넣어 주세요.');
  busy(true,'들어가는 중');try{await net.join(c);busy(false)}catch(e){net.close();busy(false,why(e))}};
$('lv').onclick=()=>leaveRoom();
$('wind').onchange=$('sets').onchange=opts;

// ---------- 게임 화면 ----------
function say(t){const m=$('msg');if(m.textContent!==t)m.textContent=t;m.hidden=!t}
function screenNow(){if(!S.mode)return'home';if(!S.placed)return'scan';if(!S.confirmed)return'adjust';if(G.phase==='lobby')return'wait';if(G.tr&&G.phase==='play')return S.late>0?'omok':S.go&&!onlySee()?om()?'omok':'sport':'tour';if(sg()&&G.phase==='play')return'fight';if(om())return G.phase==='play'||S.hold>0?'omok':'result';if(hr())return G.phase==='play'||S.hold>0?'race':'result';if(cn())return G.phase==='play'||S.hold>0?'tank':'result';if(sp())return G.phase==='play'||S.hold>0?'sport':'result';
  if(prize()&&G.phase==='play'&&mine(cur())&&!(ffa()&&cur().done))return'aim';   // 앞 총알이 날아가는 동안에도 쏠 수 있다
  if(S.hold>0||(ffa()&&G.phase==='play'?flights.some(f=>f.own):flights.length))return'watch';if(G.phase==='play')return mine(cur())&&!(ffa()&&cur().done)?'aim':'watch';return G.phase}
function show(s){if(s===S.screen)return;S.screen=s;press=null;S.fire=false;S.draw=0;
  $('home').hidden=s!=='home';$('hud').hidden=s==='home';const play=['aim','watch','break'].includes(s);
  $('board').style.visibility=play?'':'hidden';$('pow').hidden=s!=='aim'||prize();$('snap').hidden=s!=='scan';$('pzFire').hidden=true;$('sg').hidden=s!=='fight';$('hud').classList.toggle('war',sg()||flatOn());$('hud').classList.toggle('sgw',sg());$('hud').classList.toggle('tnk',cn());$('hud').classList.toggle('rac',hr()||cn());$('hud').classList.toggle('spt',sp());$('sp').hidden=s!=='sport';$('rc').hidden=s!=='race';$('cn').hidden=s!=='tank';$('hud').classList.toggle('om',om());$('om').hidden=s!=='omok';$('tour').hidden=s!=='tour';$('move').hidden=flatOn()&&S.mode==='practice';$('move').textContent=flatOn()?'다시 찍기':'다시 걸기';$('front').hidden=s!=='fight'||S.mode==='practice';$('mus').hidden=s!=='fight'&&s!=='race'&&s!=='tank'&&s!=='sport';$('moveBtn').hidden=!play||S.mode==='practice';$('moveBtn').textContent='옮기기';$('clock').hidden=!(play&&(timed(G)||rush(G)));$('near').hidden=$('far').hidden=lock();
  $('freeBar').hidden=s!=='scan'&&s!=='adjust'||sg()||flatOn();$('adjBar').hidden=s!=='adjust';$('redo').hidden=S.mode==='practice';$('nextBar').hidden=s!=='break';$('result').hidden=s!=='result';
  if(s==='break')$('next').textContent=G.pend?'한 발 승부 시작':G.setMode?'다음 세트':'화살 뽑고 다음 회전';
  if(s==='result')finish();board()}
const scoreOf=r=>r<=FACE_R?Math.max(1,10-Math.floor(r/(FACE_R/10)-1e-9)):0;
const nm=p=>!p.named&&mine(p)&&S.kind==='net'?'나':p.name;
function chip(s){const c=document.createElement('span');c.className='chip';if(s){c.textContent=s.x?'X':s.n||'M';const b=s.n?RING[s.n-1]:'#fff';c.style.cssText=`background:${b};color:${b==='#17242b'?'#fff':'#101a20'};border-color:#101a20`}return c}
function board(){const rows=$('rows');rows.textContent='';const many=G.players.length>1,time=timed(G)||rush(G),lastSo=G.players.some(p=>p.so.length);
  const e=G.phase==='play'?G.ends:Math.max(0,G.ends-1),so=G.so||(G.phase==='result'&&lastSo?{n:Math.max(...G.players.map(p=>p.so.length))}:null);
  const now=p=>so?p.so.slice(-1):time?p.shots:p.shots.slice(e*SHOTS,e*SHOTS+SHOTS);
  G.players.forEach((p,i)=>{const r=document.createElement('div');r.className='row'+(p.off?' off':'')+(many&&G.phase==='play'&&!ffa()&&i===G.turn?' turn':'');
    if(many){const n=document.createElement('b');n.textContent=nm(p);n.style.borderColor=COLORS[i%4];r.append(n)}
    if(time){const c=document.createElement('span');c.className='cnt';c.textContent=prize()?`상품 ${p.loot.length}개, ${Math.max(0,CORKS-p.shots.length)}발`:rush(G)?`화살 ${ARROWS-p.shots.length}발`:`${p.shots.length}발`;r.append(c)}
    else if(so)r.append(chip(p.so[so.n-1]));
    else for(let k=0;k<SHOTS;k++)r.append(chip(p.shots[e*SHOTS+k]));
    const t=document.createElement('span');t.className='tot';t.textContent=G.setMode?p.sp:sum(p.shots);r.append(t);rows.append(r)});
  const where=G.so?'한 발 승부':prize()?'인형쏘기 30초':rush(G)?`남은 풍선 ${bal.list.length-G.popped.length}개`:time?'30초':G.setMode?`${e+1}세트, 먼저 6점`:`${e+1}/${ENDS}회전`;
  $('info').textContent=`${where}, ${S.dist.toFixed(1)}m`+(G.useWind?`, 바람 ${G.wind<0?'←':'→'} ${Math.abs(G.wind).toFixed(1)}`:'');
  const g=$('mini').getContext('2d');g.clearRect(0,0,276,276);$('mini').hidden=G.rule==='balloon'||prize();drawFace(g,138,118);
  G.players.forEach((p,i)=>now(p).forEach(s=>{if(!s?.p)return;g.beginPath();g.arc(138+s.p.x/FACE_R*118,138-s.p.y/FACE_R*118,10,0,7);g.fillStyle=COLORS[i%4];g.fill();g.lineWidth=4;g.strokeStyle='#fff';g.stroke()}))}
function table(rows){$('rends').textContent='';for(const[k,v]of rows){const d=document.createElement('div'),b=document.createElement('b');b.textContent=v;d.append(k,b);$('rends').append(d)}}
// 점수가 차례로 나타난다. 누르면 바로 끝까지 보인다
let cnt=0;function countUp(n,unit=''){const e=$('result'),u=document.createElement('small'),num=document.createTextNode(''),still=matchMedia('(prefers-reduced-motion:reduce)').matches,id=++cnt,t0=performance.now()+600;u.textContent=unit;$('rt').textContent='';$('rt').append(num,u);
  const end=()=>{cnt++;num.data=n;e.classList.remove('play');e.onpointerdown=null};e.onpointerdown=end;num.data=typeof n==='number'?0:n;e.classList.remove('play');if(still)return end();void e.offsetWidth;e.classList.add('play');
  const t=setInterval(()=>{if(id!==cnt)return clearInterval(t);const k=clamp((performance.now()-t0)/600,0,1);if(typeof n==='number')num.data=Math.round(n*(1-(1-k)**3));if(performance.now()>t0+1300){clearInterval(t);end()}},33)}
function finishWar(){const r=G.sg||{p:[],life:0},a=G.players.map((p,i)=>[p,r.p[i]||[0,0,0]]),top=a.reduce((t,[,x])=>t+x[0],0)+(G.map?0:r.life*20);let best=0;
  if(!r.quit)siege.over(r.win);const wl=!!G.map,key=(wl?'siege-wall-best':'siege-best')+(a.length>1?a.length:'');try{best=+localStorage.getItem(key)||0;if(top>best&&!r.quit)localStorage.setItem(key,top)}catch{}
  $('loot').hidden=true;$('em').classList.toggle('lost',!r.win||!!r.quit);$('rh').textContent=r.quit?'방장이 그만두었습니다':wl?'성문이 깨졌습니다':r.win?'모두 막았습니다':`스테이지 ${r.wave}에서 쓰러졌습니다`;
  $('rn').textContent=r.quit?'':top>best?(best?'최고 기록을 새로 썼습니다':'첫 기록입니다'):`최고 기록 ${best}점`;
  table([...wl?[['막은 무리',Math.max(0,r.wave-1)+'번']]:[],...a.length>1?a.map(([p,x])=>[nm(p),`${x[0]}점, 적 ${x[1]}명, 머리 ${x[2]}번`]):[['물리친 적',a[0][1][1]+'명'],['머리 명중',a[0][1][2]+'번']],...r.life&&!wl?[[`남은 생명 ${r.life}개`,`+${r.life*20}점`]]:[],...r.coins?[['이어하기',r.coins+'번']]:[]]);countUp(top,'점');
  if(r.win&&!r.quit)confetti.burst(S.head.clone().addScaledVector(gaze(),2.5),COLORS.concat('#ffd92e'),110,1.2)}
function finishOmok(){const w=G.players[G.win[0]],n=G.om?.m.length||0,solo=S.kind==='solo',me=w&&mine(w)&&S.kind!=='pass',play=S.kind==='pass'||G.players.slice(0,2).some(mine),left=G.om&&!G.om.line&&w;
  $('loot').hidden=true;$('rh').textContent=!w?'비겼습니다':S.kind==='pass'||!play?`${w.name} 승리`:me?'이겼습니다':'졌습니다';$('rn').textContent=left?'상대가 나갔습니다':'다음 판은 먼저 두는 사람이 바뀝니다';const rows=[];
  if(solo&&w){const key='omok-'+S.level;let r=[0,0];try{r=JSON.parse(localStorage.getItem(key))||r;r[me?0:1]++;localStorage.setItem(key,JSON.stringify(r))}catch{}rows.push([`컴퓨터 ${['쉬움','보통','어려움'][S.level]}`,`${r[0]}승 ${r[1]}패`])}
  table(rows);countUp(n,'수');sound(me||S.kind==='pass'?'win':'miss');if(w&&(me||S.kind==='pass'))confetti.burst(target.position.clone().add(V(0,.1,0)),COLORS.concat('#ffd92e'),70,S.mode==='practice'?.16:.35)}
function finishCannon(){const r=G.rc||[],i=G.players.findIndex(mine),pl=r.findIndex(a=>a[0]===i)+1,t=pl?r[pl-1]:[0,0,0],won=pl===1;let note='';cannon.over(won);$('loot').hidden=true;
  if(S.kind==='solo')try{const k='cannon-'+S.level,a=JSON.parse(localStorage.getItem(k)||'[0,0]');a[won?0:1]++;localStorage.setItem(k,JSON.stringify(a));note=`컴퓨터 ${['쉬움','보통','어려움'][S.level]}: ${a[0]}승 ${a[1]}패`}catch{}
  $('em').classList.toggle('lost',!won);$('rh').textContent=won?'이겼습니다':pl?`${pl}등`:'끝';$('rn').textContent=note;const nmc=k=>G.players[k]?(mine(G.players[k])?'나':nm(G.players[k])):CPU_NAMES[cannon.skin(k)];table(r.map((a,k)=>[`${k+1}등 ${nmc(a[0])}`,`격파 ${a[2]||0}, 준 피해 ${a[1]}`]));countUp(t[2]||0,'대 격파');if(won&&S.mode!=='practice')confetti.burst(target.position.clone().add(V(0,.4,0)),COLORS.concat('#ffd92e'),70,.4)}
function finishRace(){const r=G.rc||[],i=G.players.findIndex(mine),pl=r.findIndex(a=>a[0]===i)+1,t=pl&&r[pl-1][1];let best=0,note='';race.over(pl===1);$('loot').hidden=true;
  if(t){const key='horse-best3';try{best=+localStorage.getItem(key)||0;if(!best||t<best)localStorage.setItem(key,t)}catch{}note=!best?'첫 기록입니다.':t<best?`최고 기록을 ${(best-t).toFixed(1)}초 앞당겼습니다.`:`최고 기록은 ${race.clock(best)}입니다.`}
  $('rh').textContent=pl?`${pl}등`:'끝';$('rn').textContent=note;table(r.map((a,k)=>[`${k+1}등 ${horseName(a[0])}`,a[1]?race.clock(a[1]):'들어오지 못함']));countUp(t?race.clock(t):'끝까지 달리지 못했습니다');if(pl===1&&S.mode!=='practice')confetti.burst(target.position.clone().add(V(0,.2,0)),COLORS.concat('#ffd92e'),70,.4)}
function finishSport(){const r=G.rc||[],i=G.players.findIndex(mine),pl=r.findIndex(a=>a[0]===i)+1,t=pl?r[pl-1]:[0,0,0],g=G.rule,tie=r.length>1&&r[0][1]===r[1][1],won=pl>0&&t[1]===r[0][1]&&!tie,solo=S.kind==='solo';let note='';sport.over(won||!pl);$('loot').hidden=true;
  const nms=k=>G.players[k]?(mine(G.players[k])?'나':nm(G.players[k])):'컴퓨터';try{if(g==='basket'){const b=+localStorage.getItem('basket-best30')||0;if(t[1]>b)localStorage.setItem('basket-best30',t[1]);note=!b?'첫 기록입니다':t[1]>b?`최고 기록을 ${t[1]-b}점 넘었습니다`:`최고 기록 ${b}점`}
    else if(solo){const key=g+'-'+S.level,w=JSON.parse(localStorage.getItem(key)||'[0,0]');if(!tie)w[won?0:1]++;localStorage.setItem(key,JSON.stringify(w));note=`컴퓨터 ${['쉬움','보통','어려움'][S.level]}: ${w[0]}승 ${w[1]}패`}}catch{}
  $('em').classList.toggle('lost',pl>0&&!won);$('rh').textContent=pl>2||g==='basket'&&r.length>2&&pl>1?`${pl}등`:tie?'비겼습니다':!pl?`${nms(r[0]?.[0])} 승리`:won?'이겼습니다':'졌습니다';$('rn').textContent=note;
  const unit=g==='soccer'?'골':'점',sub=g==='baseball'?a=>`${a[1]}점, 안타 ${a[2]}`:g==='soccer'?a=>`${a[1]}골`:a=>`${a[1]}점, 성공 ${a[2]}개`;table(r.map((a,k)=>[`${g==='basket'&&r.length>2?`${k+1}등 `:''}${nms(a[0])}`,sub(a)]));
  if(g==='basket'||!pl)countUp(t[1]||r[0]?.[1]||0,unit);else countUp(`${t[1]} : ${r.find(a=>a[0]!==i)?.[1]??0}`)}
function finish(){if(sg())$('move').hidden=true;$('em').classList.remove('lost');$('rends').classList.toggle('tr',!!G.tr);if(G.tr)return finishTour();if(sp())return finishSport();if(sg())return finishWar();if(om())return finishOmok();if(hr())return finishRace();if(cn())return finishCannon();sound('win');const ps=live();$('loot').hidden=!prize();if(prize()){const w=S.kind==='net'?ps.filter(mine):G.win.length===1?[G.players[G.win[0]]]:ps,c=PRIZES.map(()=>0);w.forEach(p=>p.loot.forEach(k=>c[k]++));pics($('loot'),c,false)}
  if(G.players.length<2){const top=sum(ps[0].shots),key=`archery-best5-${rush(G)?'balloon10':prize()?'prize30':G.rule}-${Math.round(S.dist)}-${G.size}${G.useWind?'w':''}`;let best=0;
    try{best=+localStorage.getItem(key)||0;if(top>best)localStorage.setItem(key,top)}catch{}
    const p=ps[0],n=p.shots.length;$('em').classList.remove('lost');$('rh').textContent=prize()?'인형쏘기 기록':rush(G)?'풍선 기록':`양궁 ${RULE_NAMES[G.rule]} 기록`;
    $('rn').textContent=top>best?(best?`최고 기록을 ${top-best}점 넘었습니다`:'이 거리 첫 기록입니다'):`이 거리 최고 기록 ${best}점`;
    table([['거리',S.dist.toFixed(1)+'m'],...prize()?[['받은 상품',p.loot.length+'개'],...p.bonus?[['남은 시간 점수',`+${p.bonus}점`]]:[]]:rush(G)?[['쏜 화살',n+'발'],['터뜨린 풍선',p.shots.filter(s=>s.n).length+'개']]:G.rule==='time'?[['쏜 화살',n+'발']]:[['만점','90점']]]);countUp(top,'점');return}
  const w=G.win.map(i=>G.players[i]).filter(Boolean),iWin=S.kind==='net'&&w.length===1&&mine(w[0]);
  const pt=p=>G.setMode?p.sp:sum(p.shots),rank=[...ps].sort((a,b)=>pt(b)-pt(a));$('em').classList.toggle('lost',S.kind==='net'&&w.length===1&&!iWin);$('rh').textContent=w.length!==1?'비겼습니다':iWin?'이겼습니다':`${nm(w[0])} 승리`;
  $('rn').textContent=ps.some(p=>p.so.length)?'한 발 승부로 갈렸습니다':G.setMode?'세트 점수':'';
  table(rank.map(p=>[nm(p),`${pt(p)}점`+(rush(G)?`, 풍선 ${p.shots.filter(s=>s.n).length}개`:'')+(p.bonus?`, 남은 시간 ${p.bonus}점`:'')]));countUp(pt(w[0]||rank[0]),'점');
  if(iWin||S.kind==='pass'&&w.length===1)confetti.burst(faceCenter(),COLORS.concat('#ffd92e'),90,Math.max(1,S.dist*.12)*S.k)}

// ---------- 화살 ----------
const rel=()=>target.quaternion.clone().invert();
function shoot(draw){
  const f=V(0,0,-1).applyQuaternion(S.quat),start=V(.045,-.062,-.66).applyQuaternion(S.quat).add(S.head),c=faceCenter(),n=V(0,0,1).applyQuaternion(target.quaternion);
  // 끝까지 당겼을 때 조준점에 맞도록 맞춘 조준기
  const fn=f.dot(n);let D=fn<-.15?c.clone().sub(S.head).dot(n)/fn:S.head.distanceTo(c);D=clamp(D,1,90);
  const aim=S.head.clone().addScaledVector(f,D),k=S.k,t=aim.distanceTo(start)/(V_MAX*k);
  const v=aim.sub(start).divideScalar(t).addScaledVector(G0,-t/2*k).normalize().multiplyScalar((V_MIN+(V_MAX-V_MIN)*draw)*k);
  // 다른 폰에는 과녁을 기준으로 한 위치를 보낸다
  const iq=rel(),a=start.clone().sub(target.position).applyQuaternion(iq).divideScalar(k),b=v.clone().applyQuaternion(iq).divideScalar(k);S.kick=1;
  const me=Math.max(0,G.players.indexOf(cur()));fly(start,v,me,G.wind,true,S.head.clone(),S.quat.clone());send({t:'shot',a:a.toArray(),v:b.toArray(),i:me,w:G.wind,m:S.m})}
const vec=(a,max)=>Array.isArray(a)&&a.length>=3?V(...a.slice(0,3).map(num)).clampLength(0,max):null;
function remoteShot(m){const a=vec(m.a,90),v=vec(m.v,70);S.spy=null;if(!a||!v||!S.mode||!S.placed)return;if(!ffa())S.m=num(m.m);S.remoteStick=S.fix=null;
  const p=a.multiplyScalar(S.k).applyQuaternion(target.quaternion).add(target.position),w=v.multiplyScalar(S.k).applyQuaternion(target.quaternion);
  fly(p,w,clamp(Math.round(num(m.i)),0,3),clamp(num(m.w),-5,5),false,p.clone(),lookQuat(p,p.clone().add(w)))}
// 상대가 겨누는 모습을 조준경으로 같이 본다
function remoteAim(m){const a=vec(m.a,90);if(!a||ffa()||!S.placed||!Array.isArray(m.q)||m.q.length<4)return;const q=new THREE.Quaternion(...m.q.slice(0,4).map(num));if(q.length()<.5)return;
  a.multiplyScalar(S.k).applyQuaternion(target.quaternion).add(target.position);q.normalize().premultiply(target.quaternion);const d=clamp(num(m.d),0,1);
  S.spy=S.spy||{p:a.clone(),q:q.clone()};Object.assign(S.spy,{tp:a,tq:q,d,t:clock});S.m=num(m.m);if(Number.isFinite(m.tl))S.tl=clamp(m.tl,0,TIME)}
function streamAim(dt){if(S.kind!=='net'||ffa()||S.screen!=='aim')return;S.spyT-=dt;const on=S.draw>.02;if(S.spyT>0||!on&&!S.spyOn)return;S.spyT=.08;S.spyOn=on;
  const iq=rel(),r3=v=>+v.toFixed(4);send({t:'aim',a:S.head.clone().sub(target.position).applyQuaternion(iq).divideScalar(S.k).toArray().map(r3),q:iq.multiply(S.quat).toArray().map(v=>+v.toFixed(5)),d:r3(S.draw),m:r3(S.m),tl:r3(S.tl)})}
function lookQuat(from,to){return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(from,to,V(0,1,0)))}
function fly(p,v,i,w,own,eye,look){const f={mesh:prize()?makeCork():makeArrow(i),p,v,w,own,age:0,u:0,eye,look,d0:Math.max(.5,p.distanceTo(faceCenter()))};
  f.rate=Math.min(1,f.d0/v.length()/(quick()||prize()?.25:.8)); // 가까워도 날아가는 모습이 보이게 천천히
  scene.add(f.mesh);flights.push(f);pose(f);sound(prize()?'gun':'shoot');imp.play(prize()?'cork':'twang',{gain:own?1:.5});if(own)imp.hit(1,{p:prize()?[28]:[35,30,12]})}
function pose(a){a.mesh.position.copy(a.p);a.mesh.quaternion.setFromUnitVectors(V(0,0,-1),a.v.clone().normalize());a.mesh.scale.setScalar(1+(S.k-1)*clamp(1-a.p.distanceTo(target.position)/a.d0,0,1))}
function stepArrow(a,dt){if(!dt)return;
  const acc=G0.clone().addScaledVector(V(1,0,0).applyQuaternion(target.quaternion),a.w).multiplyScalar(S.k),n=Math.ceil(dt*240),h=dt/n,s=target.scale.x,B=G.rule==='balloon';
  for(let i=0;i<n;i++){const prev=a.p.clone();a.p.addScaledVector(a.v,h).addScaledVector(acc,h*h/2);a.v.addScaledVector(acc,h);a.age+=h;
    const l0=mover.worldToLocal(prev.clone()),l1=mover.worldToLocal(a.p.clone());
    const cross=(A,C,z)=>A.z>=z&&C.z<z?A.clone().lerp(C,(A.z-z)/(A.z-C.z)):null;
    if(B){const b=bal.hit(l0,l1,S.m);if(b>=0){scene.remove(a.mesh);const pts=bal.list[b].n;if(a.own)bal.pop(b);return land(a,pts,null,false,b)}}
    else if(prize()){const h=booth.hit(l0,l1,S.m);if(h){scene.remove(a.mesh);return land(a,0,null,false,h.b,h.f)}}
    else{const q=cross(l0,l1,FACE_Z),r=q?Math.hypot(q.x,q.y):9;if(r<=BUTT_R){stick(a,q,.05*S.k/s,mover);return land(a,scoreOf(r),{x:q.x,y:q.y},r<=FACE_R/20)}}
    const t1=target.worldToLocal(a.p.clone()),wall=S.mode!=='practice'&&!S.air&&cross(target.worldToLocal(prev),t1,0);
    if(wall&&Math.hypot(wall.x,wall.y)*s<5){stick(a,wall,.02*S.k/s,target);return land(a,0)} // 빗나가면 벽에 꽂힘
    if(S.mode==='practice'&&a.p.y<=0){a.p.y=-.03;pose(a);stuck.push(a.mesh);return land(a,0)}
    if(a.age>3||S.mode!=='practice'&&t1.z*s<-8*S.k||a.p.y<S.head.y-9){scene.remove(a.mesh);return land(a,0)}}
  pose(a)}
function stick(a,q,depth,parent){pose(a);scene.remove(a.mesh);parent.add(a.mesh);a.mesh.scale.setScalar(S.k/target.scale.x);
  a.mesh.quaternion.premultiply(rel());a.mesh.position.copy(q).add(V(0,0,-depth).applyQuaternion(a.mesh.quaternion));
  stuck.push(a.mesh);if(stuck.length>24){const o=stuck.shift();o.parent?.remove(o)}
  wobble={m:a.mesh,q:a.mesh.quaternion.clone(),t:0};if(!a.own&&parent===mover)S.remoteStick={m:a.mesh,x:q.x,y:q.y}}
// 상대 화살은 쏜 폰이 알려준 자리로 맞춘다
function applyFix(){const f=S.fix,r=S.remoteStick;if(!f)return;if(f.p&&r){r.m.position.x+=f.p.x-r.x;r.m.position.y+=f.p.y-r.y;S.remoteStick=null}if(!flights.length&&!prize())popText(f.n,f.x,false)}
function popText(n,x,again=true){const e=$('pop'),t=n?(x?'X':String(n)):'빗나감',word=typeof n==='string';if(!again&&e.textContent===t)return;e.textContent=t;e.style.fontSize=n&&!word?'':t.length>7?`min(56px,${(96/t.length).toFixed(1)}vw)`:'56px';e.style.animationDuration=t.length>9?'2.2s':'';e.style.color=n>=9||word&&prize()&&t!=='흔들!'?'#ffd92e':'#fff';e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
function land(a,n,p,x,b,f2){flights=flights.filter(f=>f!==a);if(!a.own&&ffa())return;const hit=p||b!=null;sound(hit?(prize()?'tok':'hit'):'miss');S.hold=holdTime();
  if(n>=9)sound('gold');if(n===10){sound('cheer');const c=p?mover.localToWorld(V(p.x,p.y,FACE_Z)):faceCenter();if(p)confetti.burst(c,['#ffd92e','#e8382f','#ffffff'],x?70:40,target.scale.x)}
  jolt(a,n,p,hit,b);popText(prize()&&hit?'흔들!':n,x);
  if(a.own)send({t:'land',n,p:p||null,x:!!x,b:b??null,f:f2||1,tl:S.tl});else applyFix()}
// 맞는 순간: 과녁이 뒤로 흔들리고 짚 조각이 튄다. 높은 점수일수록 세다
let kickT=0,kickA=0;
function jolt(a,n,p,hit,b){const q=a.own?1:.5;if(!hit){if(a.own)imp.vib(1,[15]);imp.play('plush',{gain:.5*q});return}
  if(prize()){imp.play('plush',{gain:q});imp.hit(a.own?2:1,{p:a.own?[45]:null});return}if(!p)return;
  imp.play('thunk',{gain:(n>=9?1.15:1)*q});if(n>=9)imp.play('thump',{gain:q,at:.01});kickT=1;kickA=.02+n*.0035;confetti.burst(mover.localToWorld(V(p.x,p.y,FACE_Z)),['#e8d9a8','#c9a86a','#fff6dc'],n>=9?16:9,target.scale.x*.6);
  imp.hit(a.own?n>=9?3:2:1,{light:a.own&&n===10?.25:0,p:a.own?n===10?[60,50,60,50,120]:n===9?[90]:[60]:null})}
function clearArrows(){kickT=0;mover.rotation.x=0;stuck.forEach(m=>m.parent?.remove(m));flights.forEach(f=>scene.remove(f.mesh));stuck=[];flights=[];wobble=null;S.spy=S.fol=S.fix=S.remoteStick=null}

// ---------- 소리·진동 ----------
let ac,out;const rawBuzz=n=>{try{navigator.vibrate?.(n)}catch{}},buzz=n=>imp.buzz(n);
function wakeAudio(){try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume();if(sg())siege.snd.init();else imp.init();if(S.rule==='horse'||hr())race.snd.init();if(S.rule==='cannon'||cn())cannon.snd.init();if(SPORTS.includes(S.rule)||sp())sport.snd.init()}catch{}}
document.addEventListener('visibilitychange',()=>{try{document.hidden?ac?.suspend():ac?.resume()}catch{}});
function sound(k,v=0){if(!ac)return;const t=ac.currentTime;out=ac.destination;
  const tone=(f,f2,d,v,at=0,type='sine')=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t+at);o.frequency.exponentialRampToValueAtTime(f2,t+at+d);g.gain.setValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.001,t+at+d);o.connect(g).connect(out);o.start(t+at);o.stop(t+at+d)};
  const noise=(d,f,v)=>{const b=ac.createBuffer(1,ac.sampleRate*d,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length)**2;const s=ac.createBufferSource(),l=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;l.type='lowpass';l.frequency.value=f;g.gain.value=v;s.connect(l).connect(g).connect(out);s.start()};
  if(k==='creak'){tone(90+v*22,80+v*22,.05,.1,0,'sawtooth');noise(.03,700+v*120,.12);return}
  if(k==='gun'){noise(.1,3800,.7);tone(420,90,.1,.5);return}
  if(k==='tok'){tone(330,170,.08,.6,0,'triangle');noise(.05,1500,.5)}
  if(k==='snap'){noise(.03,6000,.6);setTimeout(()=>sound('snap2'),70)}
  if(k==='snap2')noise(.04,4200,.5);
  if(k==='pop'){noise(.12,5200,.9);tone(520,140,.09,.4)}
  if(k==='beep')tone(990,990,.08,.2);
  if(k==='cheer')[1568,1976,2349].forEach((f,i)=>tone(f,f,.22,.1,.42+i*.09));
  if(k==='win')[523,659,784,1047].forEach((f,i)=>tone(f,f,.28,.16,i*.13,'triangle'));
  if(k==='shoot'){tone(260,70,.22,.5,0,'triangle');tone(130,60,.3,.25,.01,'sawtooth');noise(.3,3000,.35)}
  if(k==='stone'){noise(.025,5200,.55);tone(1500,900,.035,.35,0,'triangle');tone(310,190,.09,.5)}
  if(k==='hit'){tone(150,55,.14,.7);noise(.09,900,.8)}
  if(k==='miss')noise(.14,400,.4);
  if(k==='gold'){tone(880,880,.18,.16,.12);tone(1318,1318,.35,.16,.24)}}

// ---------- 손가락 ----------
const ui=$('ui');
// 인형쏘기 방아쇠: 앞 총알이 날아가는 동안이나 위치를 잠깐 놓친 동안 누른 것도 기억했다가, 쏠 수 있게 되면 쏜다
let trig=null,touchT=-1e9,shotT=-1e9;
const armed=()=>prize()&&G.phase==='play'&&(S.screen==='aim'||S.screen==='watch');
function trigDown(id,src=null,up=false){trig={id,src,up,at:performance.now()}}
function trigUp(id){if(trig&&(trig.id===id||trig.src===id)&&!trig.up){trig.up=true;trig.at=performance.now()}}
function trigStep(){if(!trig)return;if(trig.up&&performance.now()-trig.at>1200||!armed()){trig=null;S.draw=0;return}
  if(S.screen!=='aim'||S.blocked||S.tl<=0||cleared(G))return;if(!trig.up||S.draw<1){S.draw=1;return}if(performance.now()-shotT<280||cur().shots.length+flights.filter(f=>f.own).length>=CORKS)return;trig=null;S.draw=0;shotT=performance.now();shoot(1)}
ui.addEventListener('pointerdown',e=>{if(e.target.closest('button,label,input,#home,#result'))return;
  if(armed()){touchT=performance.now();press={id:e.pointerId,x:e.clientX,y:e.clientY,py:e.clientY,at:touchT};trigDown(e.pointerId);try{ui.setPointerCapture(e.pointerId)}catch{}return}
  // 가로로 쥔 손의 엄지가 먼저 닿아 있어도 나중에 누른 손가락이 쏘게 한다
  if(press){if(S.screen==='aim'){press=null;S.draw=0}else if(press.sport&&G.rule!=='basket'){press=null;sport.up(-1,-1,true)}else return}
  if(S.screen==='fight'){if(e.pointerType==='mouse')S.fire=true;press={id:e.pointerId,x:e.clientX,py:e.clientY,at:performance.now()};try{ui.setPointerCapture(e.pointerId)}catch{}return}
  if(S.screen==='sport'){sport.K.mouse=e.pointerType==='mouse';press={id:e.pointerId,sport:true,x:e.clientX,y:e.clientY};try{ui.setPointerCapture(e.pointerId)}catch{}sport.down(e.clientX,e.clientY);return}
  if(S.screen==='tank'){if(e.target.closest?.('#cnBar'))return;press={id:e.pointerId,x:e.clientX,y:e.clientY,tank:true};return}
  if(S.screen==='race'){if(e.target.closest?.('#rcBar'))return;press={id:e.pointerId,x:e.clientX,race:true,y:e.clientY,at:performance.now()};return}
  if(S.screen==='omok'){if(omMine()){press={id:e.pointerId,om:true};omAim(e)}return}
  if(S.screen!=='aim'||S.blocked||(timed(G)||rush(G))&&S.tl<=0||cleared(G))return;press={id:e.pointerId,y:e.clientY,x:e.clientX,py:e.clientY,full:false,step:0,at:performance.now()};try{ui.setPointerCapture(e.pointerId)}catch{}});
ui.addEventListener('pointermove',e=>{if(sp()){if(press?.sport&&press.id===e.pointerId){const l=e.getCoalescedEvents?.();for(const q of l?.length?l:[e])sport.move(q.clientX,q.clientY)};return}if(cn()){if(press?.tank&&press.id===e.pointerId){cannon.ang-=(e.clientX-press.x)*.005;cannon.pow-=(e.clientY-press.y)*.003;press.x=e.clientX;press.y=e.clientY}return}if(hr()){if(press?.race&&press.id===e.pointerId){race.steer((e.clientX-press.x)/70)}return}if(om()){if(press?.om&&press.id===e.pointerId&&omMine())omAim(e);return}
  if(S.mode==='practice'&&sg()){if(e.pointerType==='mouse'){S.yaw=-(e.clientX/innerWidth-.5)*3.6;S.pitch=-(e.clientY/innerHeight-.5)*.9-.06}
    else if(press?.id===e.pointerId){S.yaw=clamp(S.yaw-(e.clientX-press.x)*.005,-1.8,1.8);S.pitch=clamp(S.pitch-(e.clientY-press.py)*.004,-.6,.5);press.x=e.clientX;press.py=e.clientY}return}
  if(S.mode==='practice'){
    if(e.pointerType==='mouse'){S.yaw=-(e.clientX/innerWidth-.5)*.5;S.pitch=-(e.clientY/innerHeight-.5)*.4}
    else if(press?.id===e.pointerId){S.yaw=clamp(S.yaw-(e.clientX-press.x)*.0006,-.4,.4);S.pitch=clamp(S.pitch-(e.clientY-press.py)*.0006,-.3,.3);press.x=e.clientX;press.py=e.clientY}}
  else if(press?.id===e.pointerId&&!prize())S.draw=clamp((e.clientY-press.y)/(innerHeight*.3),0,1)});
ui.addEventListener('pointerup',e=>{if(prize()){trigUp(e.pointerId);if(press?.id===e.pointerId)press=null;return}if(press?.id!==e.pointerId)return;if(press.sport){press=null;sport.up(e.clientX,e.clientY);return}if(press.race){race.steer(0);if(performance.now()-press.at<250&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<14)race.jump()}release()});
function release(){if(press&&S.screen==='fight')S.fire=false;press=null;const d=S.draw;S.draw=0;if(S.screen==='aim'&&!S.blocked&&S.tracked&&d>=MIN_DRAW)shoot(d)}
ui.addEventListener('pointercancel',e=>{if(prize()){if(trig?.id===e.pointerId&&!trig.src)trigUp(e.pointerId);if(press?.id===e.pointerId)press=null;return}if(press?.id===e.pointerId){if(press.sport)sport.up(-1,-1,true);press=null;S.draw=0}});
// AR에서 손가락 신호를 놓치면 AR이 따로 알려 주는 누름과 뗌으로 쏜다(인형쏘기)
ui.addEventListener('beforexrselect',e=>{if(e.target.closest('button,label,input,#result'))e.preventDefault()});
const xrHeld=new Set();
function xrDown(e){const src=e.inputSource,t=performance.now();xrHeld.add(src);setTimeout(()=>{if(!armed())return;const held=xrHeld.has(src);
  if(Math.abs(touchT-t)<250){if(held&&trig&&!trig.src&&!trig.up)trig.src=src;return}trigDown('xr',src,!held)},80)}
function xrUp(e){const src=e.inputSource;xrHeld.delete(src);setTimeout(()=>trigUp(src),120)}
{const b=$('pzFire');b.onpointerdown=e=>{e.preventDefault();touchT=performance.now();if(armed())trigDown('btn');try{b.setPointerCapture(e.pointerId)}catch{}};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>trigUp('btn');
 addEventListener('keydown',e=>{if(e.code==='Space'&&armed()){e.preventDefault();if(!e.repeat)trigDown('key')}});addEventListener('keyup',e=>{if(e.code==='Space')trigUp('key')})}
ui.addEventListener('contextmenu',e=>e.preventDefault());
{const held=new Map(),mv=()=>cannon.move([...held.values()].at(-1)||0);for(const[id,d]of[['cnL',-1],['cnR',1]]){const b=$(id);b.onpointerdown=e=>{e.preventDefault();held.set(id,d);mv();try{b.setPointerCapture(e.pointerId)}catch{}};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{held.delete(id);mv()}}
 $('cnFire').onpointerdown=e=>{e.preventDefault();cannon.fire()};
 $('cnAng').oninput=e=>cannon.ang=(180-e.target.value)*Math.PI/180;$('cnPow').oninput=e=>cannon.pow=e.target.value/100;
 // 조금씩 맞추는 단추: 누르고 있으면 계속 움직인다
 document.querySelectorAll('#cn [data-n]').forEach(b=>{let t=0;const go=()=>{const[k,v]=b.dataset.n.split(',');if(k==='a')cannon.ang-=v*Math.PI/180;else cannon.pow+=v/100},end=()=>{clearTimeout(t);clearInterval(t)};
  b.onpointerdown=e=>{e.preventDefault();end();go();t=setTimeout(()=>t=setInterval(go,55),320);try{b.setPointerCapture(e.pointerId)}catch{}};b.onpointerup=b.onpointercancel=b.onlostpointercapture=end});
 const keys={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1};addEventListener('keydown',e=>{if(S.screen!=='tank')return;const k=e.code;if(keys[k]){held.set(k,keys[k]);mv()}else if(k==='ArrowUp')cannon.ang+=.02;else if(k==='ArrowDown')cannon.ang-=.02;else if(k==='KeyE')cannon.pow+=.01;else if(k==='KeyQ')cannon.pow-=.01;else if(k==='Space'){if(!e.repeat)cannon.fire()}else return;e.preventDefault()});addEventListener('keyup',e=>{if(keys[e.code]){held.delete(e.code);mv()}})}
{const hold=(id,f)=>{const b=$(id);b.onpointerdown=e=>{e.preventDefault();f(true);try{b.setPointerCapture(e.pointerId)}catch{}};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>f(false)};hold('rcGas',v=>race.gas(v));hold('rcBrake',v=>race.brake(v));
 const p=$('rcSteer');let id=null;const mv=e=>{const r=p.getBoundingClientRect();race.steer((e.clientX-r.left-r.width/2)/(r.width*.36))};p.onpointerdown=e=>{e.preventDefault();id=e.pointerId;try{p.setPointerCapture(id)}catch{}mv(e)};p.onpointermove=e=>{if(e.pointerId===id)mv(e)};p.onpointerup=p.onpointercancel=p.onlostpointercapture=e=>{if(e.pointerId===id){id=null;race.steer(0)}};
 const keys=new Set(),K={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1},set=(k,on)=>{if(K[k]){on?keys.add(k):keys.delete(k);race.steer([...keys].reduce((a,q)=>a+K[q],0))}else if(k==='ArrowUp'||k==='KeyW')race.gas(on);else if(k==='ArrowDown'||k==='KeyS')race.brake(on);else return false;return true};addEventListener('keydown',e=>{if(S.screen==='race'&&set(e.code,true))e.preventDefault()});addEventListener('keyup',e=>set(e.code,false))}
['spPow','spHit'].forEach((q,i)=>$(q).onpointerdown=e=>{e.preventDefault();e.stopPropagation();sport.power(i)});
addEventListener('keydown',e=>{if(S.screen==='sport'&&G.rule==='baseball'&&e.code==='ArrowUp'){e.preventDefault();if(!e.repeat)sport.power(0)}});
document.querySelectorAll('#spPitch button').forEach((b,i)=>b.onpointerdown=e=>{e.preventDefault();sport.press('p'+i)});
addEventListener('keydown',e=>{if(S.screen!=='sport'||e.repeat)return;if(e.code==='Space'){e.preventDefault();if(G.rule==='basket')sport.down(innerWidth/2,innerHeight/2);else sport.press('go')}else if(/^Digit[1-5]$/.test(e.code))sport.press('p'+(e.code.at(-1)-1))});addEventListener('keyup',e=>{if(S.screen==='sport'&&e.code==='Space'&&G.rule==='basket')sport.up(innerWidth/2,innerHeight/2)});
$('rcJump').onpointerdown=e=>{e.preventDefault();race.jump()};$('rcBoost').onpointerdown=e=>{e.preventDefault();race.boost()};
addEventListener('keydown',e=>{if(S.screen!=='race')return;const k=e.code;if(e.repeat)return;else if(k==='Space')race.jump();else if(k==='Enter')race.boost();else return;e.preventDefault()});
$('next').onclick=()=>send({t:'next'});$('again').onclick=()=>send({t:'again'});
$('move').onclick=()=>{unplace();send({t:'ready',v:false})};$('moveBtn').onclick=$('redo').onclick=()=>unplace();
$('start').onclick=()=>{S.dist=vd();S.confirmed=true;send({t:'ready',v:true})};
$('snap').onclick=()=>snap();$('ammo').onclick=()=>siege.reload();
// 임진왜란: 왼쪽 단추를 누르고 있는 동안 공격한다. 화면의 다른 곳은 눌러도 쏘지 않는다(PC는 마우스로 겨누므로 마우스 단추와 스페이스로도 쏜다)
{const b=$('atk'),off=()=>S.fire=false;b.onpointerdown=e=>{e.preventDefault();S.fire=true;try{b.setPointerCapture(e.pointerId)}catch{}};b.onpointerup=b.onpointercancel=b.onlostpointercapture=off;const toss=()=>S.screen==='fight'&&S.tracked&&siege.bomb(S.head,S.quat);$('bomb').onpointerdown=e=>{e.preventDefault();toss()};
 addEventListener('keydown',e=>{if(S.screen!=='fight')return;if(e.code==='Space')S.fire=true;else if(e.code==='KeyB'&&!e.repeat)toss();else return;e.preventDefault()});addEventListener('keyup',e=>{if(e.code==='Space'&&S.screen==='fight')off()})}
$('coin').onclick=()=>siege.coin();$('giveUp').onclick=()=>siege.giveUp();
$('size').onclick=()=>send({t:'opt',size:G.size==='big'?'small':'big'});
$('near').onclick=()=>shift(-1);$('far').onclick=()=>shift(1);
$('freeBtn').onclick=()=>{S.free=!S.free;S.lostT=0;S.scanT=0};
$('quit').onclick=()=>quit();
$('front').onclick=()=>{siege.setBase(S.head,gaze(),S.floor);buzz(25);popText('앞을 맞췄습니다')};
const muLabel=()=>{$('mus').textContent=siege.snd.quiet?'음악 켜기':'음악 끄기';$('mus').classList.toggle('off',siege.snd.quiet)};$('mus').onclick=()=>{const q=siege.snd.toggle();race.snd.mute(q);cannon.snd.mute(q);sport.snd.mute(q);muLabel()};muLabel();

// ---------- 과녁 걸기 ----------
function unplace(){if(S.mode&&S.placed&&lock())S.freeDist=S.dist;S.confirmed=false;if(S.mode==='practice')return;S.placed=S.ghost=false;S.scanT=0;dropAnchor();if(photo())$('cam').play().catch(()=>{})}
const gaze=()=>V(0,0,-1).applyQuaternion(S.quat);
function shift(way){const d=S.placed?vd():S.freeDist;setDist(way>0?DISTS.find(x=>x>d+.3)??DISTS.at(-1):DISTS.findLast(x=>x<d-.3)??DISTS[0])}
function setDist(n){S.freeDist=n;if(!S.placed)return;
  if(S.mode==='ar'&&!S.air)S.k=flat(S.head,target.position)/n; // 벽에 건 과녁은 크기만 바꾼다
  else{const k=target.position.clone().sub(S.head);target.position.copy(S.head).addScaledVector(k,n/Math.max(.1,Math.hypot(k.x,k.z)));target.rotation.set(0,Math.atan2(-k.x,-k.z),0);anchorOff=null}
  S.dist=vd()}
// 사진 찍듯 한 번 누르면 그 자리에 걸고 바로 시작
const photo=()=>S.mode==='cam'&&flatOn(); // 오목과 대포 싸움: 사진 찍듯 뒤 화면까지 멈춰서 판이 절대 움직이지 않게 한다
const canSnap=()=>flatOn()?photo():sg()?S.tracked&&S.floor!=null&&Math.hypot(gaze().x,gaze().z)>.6:S.ghost&&S.tracked&&flat(S.head,target.position)>=NEAR-.01;
function snap(){if(S.screen!=='scan'||!canSnap())return;S.placed=S.confirmed=true;S.dist=lock()?S.freeDist:vd();buzz(35);sound('snap');const f=$('flash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on');
  if(sg()){siege.setBase(S.head,gaze(),S.floor);send({t:'ready',v:true});return}
  if(photo())$('cam').pause();
  dropAnchor();wantAnchor=S.mode==='ar';send({t:'ready',v:true})}
function dropAnchor(){try{anchor?.delete()}catch{}anchor=anchorOff=null;wantAnchor=false}
// 미리보기 과녁을 벽(p: 자리, n: 벽이 보는 쪽)으로 부드럽게 옮긴다
function ghostTo(p,n){const k=S.ghost?.35:1;S.ghost=true;n.y=0;n.normalize();if(n.dot(V().subVectors(S.head,p))<0)n.negate();
  target.position.lerp(p,k);target.quaternion.slerp(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),Math.atan2(n.x,n.z)),k)}
function ghostFree(){const f=gaze(),h=Math.hypot(f.x,f.z);if(h<.3){S.ghost=false;return}S.air=true;S.k=1;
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
function enter(mode){S.mode=null;omok.reset();S.omEnd='';unplace();S.mode=mode;S.free=mode!=='ar';S.k=1;S.scope=0;S.view=null;S.tracked=false;press=null;
  S.m=0;S.floor=null;S.sure=false;S.lens='';if(S.kind!=='net'){S.me='me';G=newG();seen={round:-1,id:0};const n=names();addPlayer(G,'me',S.kind==='pass'?n[0]:'');if(S.kind==='pass')addPlayer(G,'me',n[1]);else if(om()){addPlayer(G,'cpu','컴퓨터');G.players[1].ready=true}}
  camera.far=sp()?500:cn()||mode==='practice'&&hr()?1600:260;camera.near=sp()?.1:cn()?1:mode==='practice'&&hr()?.15:.02; S.freeDist=first();S.kindNow=first();
  view();field.visible=mode==='practice'&&!sg()&&!flatOn();scene.background=mode==='practice'?new THREE.Color(om()?'#2a1a10':sp()?'#050a18':'#76a9e5'):null;$('cam').hidden=mode!=='cam';resize()}
async function startAR(){
  const s=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['local','hit-test','dom-overlay'],domOverlay:{root:ui},
    ...(S.lite?{optionalFeatures:['anchors']}:{optionalFeatures:['anchors','depth-sensing','camera-access'],depthSensing:{usagePreference:['cpu-optimized'],dataFormatPreference:['luminance-alpha','float32']}})});
  session=s;xrHeld.clear();s.addEventListener('selectstart',xrDown);s.addEventListener('selectend',xrUp);s.addEventListener('end',()=>{session=null;hitSrc=null;home();setTimeout(()=>{if(!S.mode)narrow()},500)});
  await renderer.xr.setSession(s);const space=await s.requestReferenceSpace('viewer');
  try{hitSrc=await s.requestHitTestSource({space,entityTypes:['plane','point']})}catch{hitSrc=await s.requestHitTestSource({space})}
  enter('ar')}
// AR이 안 되는 폰(아이폰 등): 카메라 화면 위에 과녁을 띄우고 폰 기울기로만 조준
async function startCam(){
  const still=S.rule==='omok'||S.rule==='cannon'||SPORTS.includes(S.rule)||flatOn(),ask=still?null:window.DeviceOrientationEvent?.requestPermission?.();if(ask&&await ask!=='granted')throw{name:'Motion'};
  camStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
  const v=$('cam');v.srcObject=camStream;await v.play();orient=null;addEventListener('deviceorientation',onOrient);
  enter('cam');S.head.set(0,1.4,0);if(flatOn()){target.position.set(0,0,0);target.rotation.set(0,0,0);S.tracked=true}}
function onOrient(e){if(e.alpha==null||e.beta==null)return;const r=Math.PI/180,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(e.beta*r,e.alpha*r,-e.gamma*r,'YXZ'));
  orient=q.multiply(new THREE.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),-(screen.orientation?.angle??window.orientation??0)*r))}
$('goCam').onclick=async()=>{wakeAudio();$('goCam').disabled=true;const note=$('note');
  try{const ar=canAR()&&!flatOn();if(!ar)await wide();else if(!S.arAsIs&&!turned()){await wide();for(let i=0;i<12&&!turned();i++)await new Promise(r=>setTimeout(r,80));if(turned()){note.textContent='화면을 돌렸습니다. 한 번 더 누르면 시작합니다.';return lobby()}}if(ar)await startAR();else await startCam()}
  catch(e){console.warn(e);const full=document.fullscreenElement&&canAR()&&!S.arAsIs;if(session)try{await session.end()}catch{}stopCam();
    if(e?.name==='NotAllowedError'||e?.name==='Motion'){narrow();note.textContent='카메라와 움직임 센서 사용을 허용해야 합니다. 다시 눌러 허용해 주세요.'}
    else if(full){S.arAsIs=true;narrow();note.textContent='카메라를 켜다가 멈췄습니다. 폰을 원하는 방향으로 들고 한 번 더 눌러 주세요.'}
    else if(arOK&&!S.lite){S.lite=true;note.textContent='카메라를 켜다가 멈췄습니다. 한 번 더 눌러 주세요.'}
    else if(arOK&&!S.noAR){S.noAR=true;note.textContent='이 폰에서 AR이 켜지지 않아 간단한 카메라 방식으로 바꿨습니다. 한 번 더 눌러 주세요.'}
    else note.textContent='카메라를 켜지 못했습니다. 크롬에서 열었는지 확인하고 새로고침해 주세요.'}
  lobby()};
// 고른 방향으로 화면을 돌린다(처음에는 가로). 안 되는 폰에서는 폰을 돌린 대로 한다
// AR은 켤 때의 화면 방향이 끝까지 가므로 켜기 전에 돌려 둔다
const canAR=()=>arOK&&!S.noAR&&S.rule!=='omok'&&S.rule!=='cannon'&&S.rule!=='horse'&&!SPORTS.includes(S.rule),turned=()=>!(navigator.maxTouchPoints>0)||(innerWidth>innerHeight)===!S.tall;
async function wide(){if(!(navigator.maxTouchPoints>0))return;try{await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock(S.tall?'portrait':'landscape')}catch{}}
function narrow(){try{screen.orientation.unlock()}catch{}if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
$('goPr').onclick=()=>{wakeAudio();wide();S.placed=true;enter('practice');S.placed=S.tracked=true;S.yaw=0;S.pitch=sg()&&G.map?-.3:0;S.head.set(0,1.5,0);target.position.set(0,1.2,-first());target.rotation.set(0,0,0);
  if(sg()){S.floor=0;S.confirmed=true;siege.setBase(S.head,V(0,0,-1),0);send({t:'ready',v:true})}
  if(flatOn()){target.position.set(0,0,0);S.confirmed=true;send({t:'ready',v:true})}};
function stopCam(){camStream?.getTracks().forEach(t=>t.stop());camStream=null;camTex?.dispose();camTex=null;$('cam').srcObject=null;$('cam').hidden=true;removeEventListener('deviceorientation',onOrient)}
function quit(){if(session)session.end();else home()}
function home(){stopCam();narrow();if(hr()&&G.phase==='play'&&S.kind==='net')race.leave();if(cn()&&G.phase==='play'&&S.kind==='net')cannon.leave();if(G.tr&&G.phase==='play')send({t:'quit'});else if(sp()&&G.phase==='play'&&S.kind==='net')sport.leave();S.fm=0;S.go=false;S.late=0;S.was=null;if(sg()&&G.phase==='play'&&S.kind==='net'&&net.isHost)send({t:'over',quit:true,wave:siege.st.w,life:0,p:siege.st.p});
  S.mode=null;siege.stop();race.stop();cannon.stop();sport.stop();siege.guide.visible=false;unplace();scene.background=null;field.visible=false;clearArrows();
  if(S.kind==='net'&&net.on){if(G.phase==='lobby')send({t:'ready',v:false})}else{G=newG();seen={round:-1,id:0}}
  lobby();resize()}

// ---------- 매 화면 ----------
function arFrame(frame){const ref=renderer.xr.getReferenceSpace(),ps=ref&&frame.getViewerPose(ref);S.tracked=!!ps&&!ps.emulatedPosition;if(!ps)return;
  const{position:p,orientation:o}=ps.transform;S.head.set(p.x,p.y,p.z);S.quat.set(o.x,o.y,o.z,o.w);S.view=ps.views[0];S.halfW=1/S.view.projectionMatrix[0];
  if(sg()){ // 바닥 높이: 눈에서 0.9~1.9m 아래에 있는 평평한 곳
    if(hitSrc)for(const h of frame.getHitTestResults(hitSrc)){const m=h.getPose(ref)?.transform.matrix,d=m?p.y-m[13]:0;if(m&&m[5]>.85&&d>.9&&d<1.9){if(!S.sure||m[13]<S.floor+.15)S.floor=S.sure?S.floor+(m[13]-S.floor)*.1:m[13];S.sure=true;break}}
    if(!S.sure)S.floor=p.y-1.45}
  else if(!S.placed&&!S.free&&hitSrc){let w=null;
    for(const h of frame.getHitTestResults(hitSrc)){const m=h.getPose(ref)?.transform.matrix;if(m&&Math.abs(m[5])<.35){w={p:V(m[12],m[13],m[14]),n:V(m[4],m[5],m[6])};break}}
    w??=wallFromDepth(frame,ps);
    if(w&&S.head.distanceTo(w.p)<12){S.air=false;ghostTo(w.p,w.n);S.k=clamp(flat(S.head,target.position)/S.freeDist,.01,3);S.lostT=0}else if(++S.lostT>20)ghostFree()} // 벽이 없으면 허공에
  if(wantAnchor){wantAnchor=false;const t=target.position,keepA=a=>{if(session&&S.placed)anchor=a;else a.delete()};
    try{frame.createAnchor?.(new XRRigidTransform({x:t.x,y:t.y,z:t.z}),ref).then(keepA).catch(()=>{})}catch{}}
  // 폰이 공간을 다시 계산해도 과녁이 제자리에 있게 함
  if(anchor&&!flights.length){let q=null;try{q=frame.getPose(anchor.anchorSpace,ref)}catch{dropAnchor()}if(q){const a=q.transform.position;
    if(!anchorOff)anchorOff=target.position.clone().sub(a);else target.position.set(a.x+anchorOff.x,a.y+anchorOff.y,a.z+anchorOff.z)}}}
let last=0,clock=0;
function tick(time,frame){const raw=(time-last)/1000,dt=clamp(raw,0,.05);last=time;clock+=dt;if(raw<.5)pace(raw);
  if(S.mode==='ar'&&frame)arFrame(frame);
  if(S.mode==='cam'&&!flatOn()){S.tracked=!!orient;if(orient)S.quat.slerp(orient,.5)}
  if(S.mode==='practice'||photo()){const w=S.screen==='aim'?.0035:0;
    S.quat.setFromEuler(new THREE.Euler(S.pitch+w*Math.sin(clock*1.7)+w*.4*Math.sin(clock*4.1),S.yaw+w*Math.sin(clock*1.13+1),0,'YXZ'));
    if(press&&S.screen==='aim'&&!prize())S.draw=Math.min(1,S.draw+dt/(quick()?.45:.9))}
  if(S.mode&&S.mode!=='ar'&&!(cn()||sp()||S.mode==='practice'&&hr())){camera.position.copy(S.head);camera.quaternion.copy(S.quat)}
  update(dt);drawScope(dt);renderer.render(scene,camera)}
// 활을 당기면 조준경이 열리고, 화살이 꽂힐 때까지 보여준다
function camImage(){try{
  if(S.mode==='ar'&&S.view?.camera&&!S.lite){const t=renderer.xr.getCameraTexture(S.view.camera),P=S.view.projectionMatrix;if(t)return{texture:t,uv:(x,y)=>[(x*P[0]-P[8]+1)/2,(y*P[5]-P[9]+1)/2]}}
  if(S.mode==='cam'&&camStream){const v=$('cam'),h=Math.tan(camera.fov*Math.PI/360),A=camera.aspect,B=v.videoWidth/v.videoHeight;if(!B)return null;camTex??=new THREE.VideoTexture(v);
    const kx=A<B?A/B:1,ky=A<B?1:B/A;return{texture:camTex,uv:(x,y)=>[.5+x/(h*A)*kx/2,.5+y/h*ky/2]}}}catch(e){console.warn(e);S.lite=true}return null}
let camTex=null;
// 조준경에 비출 곳: aim=내 조준, fol=날아가는 화살 따라가기, spy=상대 조준
function drawScope(dt){const f=ffa()?flights.find(f=>f.own):flights[0],time=quick(),full=zoomFor(vd());let want=null;
  if(S.screen==='aim'&&S.draw>.05)want='aim';else if(f)want=time&&f.own||prize()?(f.own?'aim':null):'fol';else if(S.screen==='watch'&&S.hold>.15&&S.lens)want=S.lens==='spy'?null:S.lens;
  else if(S.screen==='watch'&&S.hold<=0&&S.spy&&S.spy.d>.05&&clock-S.spy.t<1.5)want='spy';
  if(f&&want==='fol')S.fol=f;if(want)S.lens=want;
  S.scope=clamp(S.scope+(want&&S.tracked?dt/.25:-dt/.2),0,1);const on=bow.visible&&S.scope>.02;scope.group.visible=on;gun.visible=prize()&&!on;arch.visible=!prize()&&!sg();siege.gun.visible=sg();sight.visible=!(on&&S.lens==='fol');if(!on){if(!want)S.lens='';return}
  if(S.mode!=='ar')S.halfW=Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect);
  const k=1-(1-S.scope)**3,radius=Math.min(.23,S.halfW*.76)*k;let pos=S.head,q=S.quat,zoom=1+(full-1)*k,bg=camImage(),bz=zoom;
  if(S.lens==='fol'&&S.fol){const a=S.fol,c=faceCenter(),D=a.eye.distanceTo(c),end=Math.min(D,(G.rule==='balloon'?3.8:2.5)*target.scale.x),z0=zoomFor(D/S.k);
    a.u=f===a?Math.max(a.u,clamp(1-a.p.distanceTo(c)/a.d0,0,1)):Math.min(1,a.u+dt*4);const u=a.u,away=a.eye.clone().sub(c).normalize(),side=V(1,0,0).applyQuaternion(target.quaternion);
    pos=c.clone().addScaledVector(away,D-(D-end)*u).addScaledVector(side,.3*end*u*u).add(V(0,.16*end*u*u,0));
    q=a.look.clone().slerp(lookQuat(pos,c),Math.min(1,u*1.6));zoom=z0+(1-z0)*u;bz=z0*(1+2*u);if(!a.own)bg=null}
  else if(S.lens==='spy'&&S.spy){const p=S.spy,g=1-Math.exp(-dt*14);p.p.lerp(p.tp,g);p.q.slerp(p.tq,g);pos=p.p;q=p.q;zoom=zoomFor(flat(p.p,target.position)/S.k);bg=null}
  scope.setBackground(bg,radius,bz);scope.render(renderer,scene,pos,q,radius,zoom,[bow])}
function update(dt){
  if(S.mode&&sg()){if(imp.punch.amp)imp.clear();return updateWar(dt)}
  const pace=imp.tick(dt);if(!S.mode&&imp.punch.amp)imp.clear();
  omok.g.visible=!!S.mode&&om();if(S.mode&&om())return updateOmok(dt);if(S.mode&&hr())return updateRace(dt);if(S.mode&&cn())return updateCannon(dt,pace);if(S.mode&&sp())return updateSport(dt);
  siege.guide.visible=false;
  if(S.mode&&!S.placed&&S.free&&S.tracked)ghostFree();
  const rate=flights.length?flights[0].rate:1,B=G.rule==='balloon';S.m+=B?dt:dt*rate;
  const size=prize()?1:SIZES[G.size]||1;target.scale.setScalar(size*S.k);if(S.mode==='practice')target.position.y=prize()?1.35:1.2*size;
  if(kickT>0){kickT=Math.max(0,kickT-dt*2.6);mover.rotation.x=-kickA*Math.sin((1-kickT)*22)*kickT*kickT}
  target.visible=!!S.mode&&(S.placed||S.ghost);const P=prize(),D=!B&&!P;disc.visible=D;bal.group.visible=B;booth.group.visible=P;stand.visible=S.mode==='practice'&&D;shade.visible=!S.air&&S.mode==='ar'&&D;bal.update(S.m);if(P&&G.phase==='lobby')booth.sync(1,[1,1,1,1,1,1,1,1,1]);booth.update(dt,S.m);target.updateMatrixWorld(true);
  for(const f of[...flights])stepArrow(f,dt*(B?f.rate:rate));if(S.hold>0)S.hold-=dt;confetti.update(dt);
  show(screenNow());const s=S.screen,c=cur();
  // 당길수록 손에 걸리는 느낌: 진동과 소리가 점점 세진다
  if(press&&s==='aim'&&!prize()){const n=Math.floor(S.draw*8);if(n>press.step){buzz(n===8?45:4+n*3);sound('creak',n)}press.step=n;press.full=n===8}
  streamAim(dt);timer(dt,s);
  $('freeBtn').hidden=!(s==='scan'&&S.mode==='ar');
  if(s==='scan'){S.scanT+=dt;const d=S.ghost?flat(S.head,target.position):9;$('freeBtn').textContent=S.free?'벽에 걸기':'허공에';$('snap').disabled=!canSnap();
    say(!S.tracked?'폰을 천천히 좌우로 움직여 주세요':!S.ghost?'폰을 세워 벽을 비춰 주세요':d<NEAR-.01?'조금만 뒤로 물러나 주세요':lock()&&G.phase!=='lobby'?`거리 ${S.freeDist.toFixed(0)}m는 그대로입니다. 새 방향에서 버튼을 누르세요`:(S.kind==='net'?'모두 벽의 같은 곳을 비추고 ':S.air?'벽을 찾는 중입니다. 지금 ':'마음에 드는 자리에서 ')+'버튼을 누르세요')}
  $('size').hidden=!(s==='scan'||s==='adjust')||!host()||G.phase!=='lobby'||prize();$('size').textContent=G.size==='big'?'작게':'크게';
  if(s==='adjust'){$('start').textContent=G.phase!=='lobby'?'계속':S.kind==='net'?'준비':'시작';say(`과녁까지 ${vd().toFixed(0)}m`)}
  if(s==='wait'){const a=live();say(a.length<2?'다른 사람이 들어오기를 기다립니다':`${a.length}명 중 ${a.filter(p=>p.ready).length}명 준비. 모두 준비하면 시작합니다`)}
  if(s==='break')say((G.note||'이번 회전이 끝났습니다.')+(S.mode==='ar'&&!S.air?' 과녁에 가까이 가서 봐도 됩니다.':''));
  if(s==='watch')say(G.phase==='play'&&S.hold<=0&&!flights.length&&c&&ffa()?(c.done?'화살을 다 썼습니다. 다른 사람을 기다립니다':''):G.phase==='play'&&S.hold<=0&&!flights.length&&c?(S.spy&&S.spy.d>.05&&clock-S.spy.t<1.5?`${c.name} 조준 중`:`${c.name} 차례입니다`):'');
  if(s==='result')say('');
  $('pzFire').hidden=!prize()||G.phase!=='play'||s!=='aim'&&s!=='watch';S.blocked=false;
  if(s==='aim'){const back=S.mode==='ar'?(S.dist*(prize()?.6:.85)-vd())*S.k:0;S.lost=S.tracked?0:(S.lost||0)+dt;S.blocked=back>0||(prize()?S.lost>.5:!S.tracked);if(S.blocked){if(!prize())press=null;S.draw=0}
    const who=S.kind==='pass'?`${c.name} 차례. `:ffa()?(c.shots.length?'':'모두 같이 쏘세요. '):S.kind==='net'?'내 차례입니다. ':G.so?'':'';
    say(cleared(G)?'다 떨어뜨렸습니다!':!S.tracked?'위치를 놓쳤습니다. 폰을 천천히 움직여 주세요':back>0?`쏘던 자리로 ${(back+S.dist*.08*S.k).toFixed(1)}m 물러나 주세요`:S.draw>=1?(prize()?'손을 떼면 나갑니다':'조준점을 맞추고 손을 떼세요'):S.draw>0?'덜 당기면 화살이 아래로 떨어집니다':who||!c.shots.length?who+(prize()?'누르고 겨누다가 떼면 나갑니다':S.mode==='practice'?'누르고 있으면 활이 당겨집니다':'화면을 누른 채 아래로 당기세요'):'')}
  trigStep();
  if(wobble){wobble.t+=dt;wobble.m.quaternion.copy(wobble.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),.05*Math.exp(-7*wobble.t)*Math.sin(70*wobble.t)));if(wobble.t>1)wobble=null}
  bow.visible=S.tracked&&(s==='aim'||s==='watch');bow.position.copy(S.head);bow.quaternion.copy(S.quat);
  S.kick*=Math.exp(-9*dt);poseGun(S.kick,s==='aim');poseBow(S.draw,(mine(c)?G.players.indexOf(c):Math.max(0,G.players.findIndex(mine)))%4,s==='aim');
  $('pow').firstElementChild.style.transform=`scaleY(${S.draw})`;$('pow').classList.toggle('full',S.draw>=1)}

// 임진왜란: 누르고 있으면 계속 쏜다
function updateWar(dt){if(S.mode==='cam')S.floor=S.head.y-1.4;target.visible=false;confetti.update(dt);show(screenNow());const s=S.screen,f=gaze(),g=siege.guide;
  if(s==='fight'&&!G.map&&siege.st?.w%10===1&&siege.st.w>reached())try{localStorage.setItem('siege-stage',siege.st.w)}catch{}
  if(S.mode!=='ar')S.halfW=Math.tan(camera.fov*Math.PI/360)*camera.aspect;
  if(S.mode==='practice'&&field.visible)field.visible=false;g.visible=(s==='scan'||s==='wait')&&S.tracked&&S.floor!=null;if(s==='scan'&&g.visible){g.position.set(S.head.x,S.floor+.01,S.head.z);g.rotation.y=Math.atan2(-f.x,-f.z)}
  if(s==='scan'){const ok=canSnap();siege.warm();$('snap').disabled=!ok;say(!S.tracked?'폰을 천천히 좌우로 움직여 주세요':!ok?'폰을 세워 앞을 비춰 주세요':(S.kind==='net'?'모두 나란히 서서 같은 앞쪽을 보고 ':'왜군이 올 앞쪽을 보고 ')+'버튼을 누르세요')}
  else if(s==='wait'){const a=live();say(a.length<2?'다른 사람이 들어오기를 기다립니다':`${a.length}명 중 ${a.filter(p=>p.ready).length}명 준비. 모두 준비하면 시작합니다`)}
  else say(s!=='fight'?'':!S.tracked?'위치를 놓쳤습니다. 폰을 천천히 움직여 주세요':!siege.st.w?G.map?'성문으로 오는 왜군을 막으세요':'제자리에서 몸만 돌려 막으세요':'');
  if(s==='adjust')$('start').textContent=S.kind==='net'?'준비':'시작';
  if(S.sure)siege.root.position.y+=(S.floor-siege.root.position.y)*Math.min(1,dt*2);
  if(s==='fight'&&S.fire&&S.tracked&&siege.fire(S.head,S.quat)&&siege.wp!==2)S.kick=1;
  S.kick*=Math.exp(-14*dt);bow.visible=S.tracked&&s==='fight';bow.position.copy(S.head);bow.quaternion.copy(S.quat);
  siege.update(dt,{head:S.head,quat:S.quat,halfW:S.halfW,halfH:S.mode==='ar'&&S.view?1/S.view.projectionMatrix[5]:Math.tan(camera.fov*Math.PI/360),playing:s==='fight',kick:S.kick,practice:S.mode==='practice',px:renderer.domElement.height,map:sg()?G.map:0})}

// ---------- 오목 ----------
// 지금 화면에 놓인 오목판: 돌, 두 사람의 번호, 차례인 자리
const omNow=()=>{if(!G.tr)return G.om&&{o:G.om,p:[0,1],t:G.turn,live:G.phase==='play'};const q=G.phase==='play'&&S.late>0?S.was:focus();return q?.om&&{o:q.om,p:q.p,t:(q.om.first+q.om.m.length)%2,live:G.phase==='play'&&S.go&&q.w==null,id:q.id}};
const omMine=()=>{if(!om())return false;const q=omNow();return!!q&&q.live&&(G.tr?q.p[q.t]===myNo():mine(cur())&&G.turn<2)};
function omAim(e){const P=S.mode==='ar'&&S.view?S.view.projectionMatrix:camera.projectionMatrix.elements,x=e.clientX/innerWidth*2-1,y=1-e.clientY/innerHeight*2;
  omok.aim(S.head,V((x+P[8])/P[0],(y+P[9])/P[5],-1).applyQuaternion(S.quat))}
let brain=null,asked='';
// 토너먼트에서는 컴퓨터와 겨루는 사람의 폰이 컴퓨터의 수를 생각한다
function botTurn(q){const id=q.id+':'+q.o.m.length;if(!q.live||!isBot(G,q.p[q.t])||!q.p.includes(myNo())||asked===id)return;asked=id;const t0=performance.now(),done=i=>setTimeout(()=>{if(G.tr&&asked===id)send({t:'put',i,cpu:1,id:q.id})},Math.max(0,650-performance.now()+t0)),alone=()=>done(think(q.o.m,G.lv,250));
  try{brain??=new Worker('omok-ai.js?v=45',{type:'module'});brain.onmessage=e=>{if(e.data.id===id)done(e.data.i)};brain.onerror=()=>{brain=null;alone()};brain.postMessage({id,m:q.o.m,level:G.lv})}catch{brain=null;alone()}}
function cpuTurn(){const c=cur(),id=G.round+':'+G.om.m.length;if(c?.owner!=='cpu'||asked===id)return;asked=id;const t0=performance.now(),done=i=>setTimeout(()=>{if(om()&&G.phase==='play'&&G.om&&asked===id&&G.round+':'+G.om.m.length===id)act('cpu',{t:'put',i})},Math.max(0,650-performance.now()+t0)),alone=()=>done(think(G.om.m,S.level,250));
  try{brain??=new Worker('omok-ai.js?v=45',{type:'module'});brain.onmessage=e=>{if(e.data.id===id)done(e.data.i)};brain.onerror=()=>{brain=null;alone()};brain.postMessage({id,m:G.om.m,level:S.level})}catch{brain=null;alone()}}
function updateOmok(dt){siege.guide.visible=field.visible=target.visible=bow.visible=false;confetti.update(dt);if(S.hold>0)S.hold-=dt;
  const prac=S.mode==='practice',g=omok.g;
  { // 판이 화면에 꽉 차도록 위에서 비스듬히 내려다본다
    const v=Math.tan(camera.fov*Math.PI/360),d=Math.max(.5*1.07/(v*Math.min(1,camera.aspect)),.5*(camera.aspect>1.3?1.13:1.5)/v)+.04;S.yaw=0;S.pitch=-1.22;S.head.set(0,Math.sin(1.22)*d+.04,Math.cos(1.22)*d);g.scale.setScalar(1)}
  g.visible=true;g.position.copy(target.position);g.quaternion.copy(target.quaternion);omok.table.visible=prac;g.updateMatrixWorld(true);
  tourTick(dt);show(screenNow());const s=S.screen,q=omNow(),my=s==='omok'&&omMine(),c=cur(),put=(e,t)=>{if(e.textContent!==t)e.textContent=t};if(!my)omok.drop();
  omok.update(dt,my?q.o.m.length%2:-1);
  if(s==='scan'){$('snap').disabled=!canSnap();say('놓고 싶은 곳을 비추고 버튼을 누르면 사진처럼 고정됩니다')}
  else if(s==='wait'){const a=live();say(a.length<2?'다른 사람이 들어오기를 기다립니다':`${a.length}명 중 ${a.filter(p=>p.ready).length}명 준비. 모두 준비하면 시작합니다`)}
  else if(s==='adjust'){$('start').textContent='시작';say('')}
  else say('');
  if(s!=='omok'||!q)return;
  $('moveBtn').hidden=prac;$('moveBtn').textContent='다시 찍기';
  if(G.phase==='play'&&S.kind==='solo')cpuTurn();if(G.tr)botTurn(q);
  q.p.forEach((n,i)=>{const e=$('omP'+i),p=G.players[n];put(e.lastElementChild,G.tr||S.kind==='solo'&&mine(p)?whoIs(n):nm(p));e.className=(i===q.o.first?'bk':'wh')+(q.live&&i===q.t?' on':'')});
  const b=$('omPut');b.hidden=!my;b.disabled=omok.pick<0||omok.bad;put(b,omok.pick<0?'둘 자리를 누르세요':omok.bad?'3-3이라 둘 수 없습니다':'여기에 두기');
  const bot=G.tr?isBot(G,q.p[q.t]):c?.owner==='cpu';put($('omMsg'),!q.live||my?'':bot?'컴퓨터가 생각하는 중':`${G.tr?whoIs(q.p[q.t]):c?nm(c):''} 차례입니다`);$('omMsg').hidden=my||!q.live;
  $('omUndo').hidden=S.kind==='net'||!my;$('omUndo').disabled=q.o.m.length<(S.kind==='solo'?2:1)}
$('omPut').onclick=()=>{if(omMine()&&omok.pick>=0&&!omok.bad)send({t:'put',i:omok.pick})};$('omUndo').onclick=()=>send({t:'undo'});

// 대포 싸움: 맵 전체를 화면 앞쪽에 붙박아 둔다. 카메라를 켜면 찍은 사진이 뒤에 깔린다
function updateCannon(dt,pace=1){siege.guide.visible=field.visible=target.visible=bow.visible=false;confetti.update(dt);if(S.hold>0)S.hold-=dt;
  show(screenNow());const s=S.screen;cannon.update(dt*pace,{mini:S.mode!=='practice',preview:true,net:S.kind==='net'});
  if(s==='scan'){$('snap').disabled=!canSnap();say('원하는 곳을 비추고 버튼을 누르면 사진처럼 고정됩니다')}
  else if(s==='wait'){const a=live();say(a.length<2?'다른 사람이 들어오기를 기다립니다':`${a.length}명 중 ${a.filter(p=>p.ready).length}명 준비. 모두 준비하면 시작합니다`)}
  else say(s!=='tank'?'':cannon.T<0&&camera.aspect<1?'폰을 눕히면 더 크게 보입니다':'')}

// 야구·축구·농구: 경기장에서 하거나, 카메라로 찍은 사진 위에서 한다
function updateSport(dt){siege.guide.visible=field.visible=target.visible=bow.visible=false;confetti.update(dt);if(S.hold>0)S.hold-=dt;
  tourTick(dt);show(screenNow());const s=S.screen;sport.update(dt,{photo:S.mode!=='practice'});
  if(s==='scan'){$('snap').disabled=!canSnap();say('경기할 곳을 비추고 버튼을 누르면 사진처럼 고정됩니다')}
  else if(s==='wait'){const a=live();say(a.length<2?'다른 사람이 들어오기를 기다립니다':`${a.length}명 중 ${a.filter(p=>p.ready).length}명 준비. 모두 준비하면 시작합니다`)}
  else say('')}

// 말 경주: 기수의 눈으로 본다(1인칭). 바닥에 놓는 작은 경주장은 너무 작아 보여 지금은 쓰지 않는다
const HALF_TURN=new THREE.Quaternion(0,1,0,0); // 관중석이 저쪽에 오게 돌려 놓는다
const RC_SIZE=[1/420,1/300,1/190];
function updateRace(dt){siege.guide.visible=field.visible=target.visible=bow.visible=false;confetti.update(dt);if(S.hold>0)S.hold-=dt;const prac=S.mode==='practice',r=race.root;
  if(prac){r.position.set(0,0,0);r.quaternion.identity();r.scale.setScalar(1)}else{r.position.copy(target.position);r.quaternion.copy(target.quaternion).multiply(HALF_TURN);r.scale.setScalar(RC_SIZE[S.omSize])}
  show(screenNow());const s=S.screen;race.update(dt,{mini:!prac,preview:prac||S.placed||S.ghost,net:S.kind==='net'});
  if(s==='scan'){$('snap').disabled=!canSnap();say(!S.tracked?'폰을 천천히 좌우로 움직여 주세요':!S.ghost?'폰을 기울여 바닥이나 책상을 비춰 주세요':'버튼을 누르면 그 자리에 경주장이 놓입니다')}
  else if(s==='wait'){const a=live();say(a.length<2?'다른 사람이 들어오기를 기다립니다':`${a.length}명 중 ${a.filter(p=>p.ready).length}명 준비. 모두 준비하면 출발합니다`)}
  else say(s==='race'&&S.mode==='ar'&&!S.tracked?'위치를 놓쳤습니다. 폰을 천천히 움직여 주세요':s==='race'&&race.T>-3&&race.T<9&&race.me&&!race.me.spurs?'박차를 누르고 있으세요':s==='race'&&race.me&&!race.me.fin&&race.me.s<520&&race.me.jumps<2&&race.ahead()<55?'점프가 빛나면 누르세요':'')}

// 30초 방식: 쏘는 폰이 시간을 잰다
function timer(dt,s){if(G.phase==='play'&&ffa()){ // 동시에 쏠 때는 방장 폰의 시계에 맞춘다
    const k='f'+G.round,b=Math.ceil(S.tl);if(S.tKey!==k){S.tKey=k;S.up=false}S.tl=clamp(TIME-S.m,0,TIME);const n=Math.ceil(S.tl),e=$('clock'),t=String(n);if(n<b&&n<=5&&n>0)sound('beep');if(e.textContent!==t)e.textContent=t;e.classList.toggle('low',S.tl<=5);if(S.tl<=0&&press){press=null;S.draw=0}
    if(net.isHost&&!S.up&&S.m>=TIME+1){S.up=true;send({t:'timeup'})}return}
  if(!timed(G)||G.phase!=='play')return;const k=`${G.round}:${G.turn}`;if(S.tKey!==k){S.tKey=k;S.tl=TIME;S.tOn=S.up=false;S.clr=0}
  if(cleared(G)){const c=cur(),o=S.clr;S.clr+=dt;S.tl=c.bonus; // 다 떨어뜨림: 잠깐 축하하고 차례를 넘긴다
    if(o<.9&&S.clr>=.9){popText(`남은 시간 +${c.bonus}`);sound('win');confetti.burst(faceCenter(),['#ffd92e','#e8382f','#41b7e6','#ffffff'],90,target.scale.x)}
    if(S.clr>2.3&&mine(c)&&!S.up){S.up=true;press=null;S.draw=0;send({t:'timeup'})}}
  else if(mine(cur())){if((press||trig)&&s==='aim')S.tOn=true;if(S.tOn&&S.confirmed){const b=Math.ceil(S.tl);S.tl=Math.max(0,S.tl-dt);const n=Math.ceil(S.tl);if(n<b&&n<=5&&n>0)sound('beep')}
    if(S.tl<=0&&!flights.length&&!S.up){S.up=true;press=null;S.draw=0;sound('win');send({t:'timeup'})}}
  const t=String(Math.ceil(S.tl)),e=$('clock');if(e.textContent!==t)e.textContent=t;e.classList.toggle('low',S.tl<=5&&!cleared(G))}

addEventListener('resize',resize);field.visible=false;resize();renderer.setAnimationLoop(tick);
window.game={siege,omok,race,cannon,sport,think,S,mover,bal,booth,get G(){return G},get flights(){return flights},get stuck(){return stuck},target,faceCenter,net,shoot,THREE};
(async()=>{try{arOK=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar')}catch{}
  $('note').textContent=baseNote();
  const r=new URLSearchParams(location.search).get('room')||'';if(/^\d{5}$/.test(r)){S.kind='net';S.list=false;$('code').value=r;lobby();if($('n1').value)$('jn').click();else $('roomMsg').textContent='이름을 넣고 들어가기를 누르세요. 안 넣어도 됩니다.'}else lobby()})();

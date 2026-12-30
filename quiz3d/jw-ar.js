/* 우리 집 몬스터 (독립 스크립트). 홈의 「몬스터 숲」 카드나 마을의 「몬스터 숲」 문으로 들어감(입장권은 jw-shop.js). 끄기: ?ar=0
   - 시험판은 주소에 ?ar=1: 입장권 없이 마음껏, 물약·안경 1개씩 공짜, 아무것도 저장하지 않음.
   - 뒤쪽 카메라 화면(또는 숲 그림) 위로 몬스터가 정면에서 다가오고, 몬스터나 별 버튼을 누르면 별빛 마법이 휘어 날아감. 한 판 약 1분.
   - 카메라 영상은 배경으로 보여 주기만 함: 저장·전송·분석 없음, 마이크 요청 없음. 판이 끝나거나 화면을 벗어나면 바로 끔.
   - 장비 능력치는 JWTower.power()를 읽기만 함. 이 파일은 직접 저장하지 않고, 입장권·물약·안경은 JWShop이 저장함.
   - 친구랑 둘이(태블릿 두 대): 초대한 쪽이 몬스터를 움직이고 상태를 보냄. 잇는 일은 jw-duo.js. 카메라 영상·이름은 보내지 않음. */
(function(W){'use strict';
var TRY=/[?&]ar=1\b/.test(location.search);if(W.JWAR||/[?&]ar=0\b/.test(location.search)||!TRY&&/[?&]shop=0\b/.test(location.search))return;
function SH(){return TRY?null:W.JWShop}function bag(k){return TRY?1:Math.min(1,SH().state()[k])}
var D=document,BASE=(function(){var s=D.currentScript&&D.currentScript.src;return s?s.replace(/[^\/]*$/,''):'./'})(),V='?v=2',KING,BOOM,CIRC;
function pre(){if(KING)return;KING=img('king');BOOM=img('boom');CIRC=img('circle');['slime','fire','bat','boss','hand','bg'].forEach(function(k){var i=new Image();i.src=BASE+'ar/'+k+'.webp'+V})}
function img(n){var i=new Image();i.src=BASE+'ar/'+n+'.webp?v=2';return i}
/* 몬스터: 그림 칸 0·1 걷기, 2 준비, 3 장난, 4 맞음, 5 항복 */
var M={slime:{n:'새싹 슬라임',hp:2,h:.8,c:'#8fe06a'},fire:{n:'꼬마 불꽃',hp:2,h:.86,c:'#ff9a4a'},bat:{n:'보석 박쥐',hp:3,h:.9,fly:.2,c:'#c98bff'},boss:{n:'솜뭉치 설인 대장',hp:22,h:1.42,c:'#8fd4ff',boss:1}};
/* 나오는 순서: [가장 빠른 때(초), 누구, 자리(-1 왼쪽~1 오른쪽), 다가오는 시간(초)] */
var WAVE=[[.4,'slime',0,6],[5,'slime',-.8,6],[9,'fire',.8,5.2],[11,'slime',-.7,5.2],[15.5,'bat',0,5],[18.5,'fire',-.9,5],[20,'bat',.9,5],[25,'slime',-.8,4.6],[26.4,'fire',.8,4.6],[31,'bat',0,4.6],[34,'fire',-.9,4.4],[35.4,'slime',.8,4.4],[39,'bat',-.8,4.4],[40.4,'bat',.8,4.4]];
var LV=[null,{n:'살금살금',k:1,max:2,w:0},{n:'우르르',k:1.8,max:2,w:60},{n:'와글와글',k:2.8,max:3,w:130}];
var DN=3.3,DE=1.33,root=null,G=null,raf=0,stream=null,ticket=0,ac=null,calm=false;
try{calm=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
function $(q){return root&&root.querySelector(q)}
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
/* ── 장비 → 힘 ── */
function stat(){var p=null;try{if(typeof player!=='undefined'&&player&&W.JWTower)p=JWTower.power()}catch(e){}
  p=p||{atk:4,hp:2,spd:2,all:8};var r=function(v,b,m){return Math.sqrt(clamp((v-b)/m,0,1))};
  return {all:p.all,dmg:1+2*r(p.atk+(p.pet||0)*.5+(p.acc||0),4,110),hearts:3+Math.round(3*r(p.hp,2,100)),cool:400-160*r(p.spd,2,70)}}
/* ── 소리 ── */
function tone(f,t,o){o=o||{};try{if(typeof muted!=='undefined'&&muted)return;ac=ac||new (W.AudioContext||W.webkitAudioContext)();if(ac.state==='suspended')ac.resume();var n=ac.currentTime+(o.at||0),s=ac.createOscillator(),g=ac.createGain();s.type=o.w||'triangle';s.frequency.setValueAtTime(f,n);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,n+t);g.gain.setValueAtTime(o.v||.09,n);g.gain.exponentialRampToValueAtTime(.001,n+t);s.connect(g);g.connect(ac.destination);s.start(n);s.stop(n+t+.02)}catch(e){}}
var SN={shot:function(){tone(700,.14,{to:1500,v:.05,w:'sine'})},hit:function(c){var k=Math.pow(1.06,Math.min(c,8));tone(520*k,.1,{v:.1});tone(1040*k,.16,{v:.05,at:.02,w:'sine'})},
  bye:function(){[660,880,1170,1560].forEach(function(f,i){tone(f,.16,{at:i*.06,v:.08})})},ready:function(){[392,440,494].forEach(function(f,i){tone(f,.1,{at:i*.32,v:.07,w:'sine'})})},
  block:function(){tone(1320,.2,{v:.09});tone(1760,.25,{v:.07,at:.07})},ouch:function(){tone(300,.28,{to:130,v:.12,w:'sine'})},heal:function(){[523,659,784].forEach(function(f,i){tone(f,.18,{at:i*.08,v:.08,w:'sine'})})},
  boss:function(){tone(150,.35,{to:90,v:.16});tone(150,.35,{to:90,v:.16,at:.45})},win:function(){[523,659,784,1047,1319].forEach(function(f,i){tone(f,.3,{at:i*.11,v:.1})})},full:function(){[1047,1319,1568].forEach(function(f,i){tone(f,.22,{at:i*.07,v:.09,w:'sine'})})},king:function(){tone(300,.4,{to:1800,v:.1,w:'sine'});tone(600,.35,{to:2400,v:.05,at:.05})},boom:function(){[392,523,659,784,1047].forEach(function(f,i){tone(f,.55,{at:i*.03,v:.07})})},cnt:function(n){tone(n?520:1040,.18,{v:.09})}};
function buzz(a){try{if(navigator.vibrate)navigator.vibrate(a)}catch(e){}}
/* ── 모양 ── */
var CSS='#jwAr{position:fixed;inset:0;z-index:2147483592;overflow:hidden;background:#1b1733;color:#fff;font-family:inherit;user-select:none;-webkit-user-select:none;touch-action:none}#jwAr *{box-sizing:border-box}#jwAr button{font:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;margin:0}'+
'#jwAr video,#jwAr .ar-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}#jwAr .ar-bg{background:#2b3a5a url('+BASE+'ar/bg.webp'+V+') center/cover}#jwAr .ar-dim{position:absolute;inset:0;background:#120b2a2e}#jwAr.cam .ar-bg{display:none}#jwAr:not(.cam) .ar-dim{display:none}'+
'#jwAr .ar-st{position:absolute;inset:0;overflow:hidden;z-index:0}#jwAr .ar-m{position:absolute;left:0;top:0;will-change:transform;pointer-events:none}#jwAr .ar-m .pic{position:absolute;inset:0;background-repeat:no-repeat;background-size:600% 100%;transform-origin:50% 96%}#jwAr .ar-m .pic.fl{filter:brightness(1.5)}'+
'#jwAr .ar-sh{position:absolute;left:0;top:0;width:200px;height:40px;border-radius:50%;background:radial-gradient(closest-side,#100a24cc,#100a2400);will-change:transform;pointer-events:none}'+
'#jwAr .ar-m .hpb{position:absolute;left:22%;right:22%;top:3%;height:5.5%;border-radius:99px;background:#1d1338cc;overflow:hidden;border:4px solid #fff}#jwAr .ar-m .hpb i{display:block;height:100%;background:linear-gradient(#ffe27a,#ff9f3c);transform-origin:0 50%}'+
'#jwAr .ar-ring{position:absolute;left:0;top:0;width:200px;height:200px;border-radius:50%;border:12px solid #ffcf4a;will-change:transform;pointer-events:none;opacity:0}'+
'#jwAr canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}#jwAr .ar-hand{position:absolute;right:9vh;bottom:-3vh;height:46vh;aspect-ratio:1;background:url('+BASE+'ar/hand.webp'+V+') 0 0/300% 100% no-repeat;pointer-events:none;will-change:transform;transform-origin:80% 100%}'+
'#jwAr .ar-fire{position:absolute;right:22px;bottom:22px;width:118px;height:118px;border-radius:50%;border:5px solid #fff;background:radial-gradient(circle at 38% 30%,#fff3b0,#ffc13a 60%,#f08a1c);box-shadow:0 8px 0 #b55a0a,0 12px 22px #0007;font-size:56px!important;line-height:1;color:#fff;padding:0}#jwAr .ar-fire{touch-action:none!important}#jwAr .ar-fire:active{filter:brightness(1.08)}#jwAr .ar-fire::before{content:"";position:absolute;inset:-19px;border-radius:50%;background:conic-gradient(#ff7ab8,#ffb03a,#ffe84a,#6ad7ff,#b98aff var(--p,0%),#0000 var(--p,0%));-webkit-mask:radial-gradient(closest-side,#0000 82%,#000 83%);mask:radial-gradient(closest-side,#0000 82%,#000 83%);pointer-events:none}'+
'#jwAr .ar-top{position:absolute;left:18px;right:18px;top:14px;display:flex;align-items:center;gap:14px;pointer-events:none}#jwAr .ar-top>*{pointer-events:auto}#jwAr .ar-x{width:60px;height:60px;border-radius:20px;border:3px solid #fff;background:#2d2058d9;color:#fff;font-size:26px!important}'+
'#jwAr .ar-pill{background:#2d2058d9;border:3px solid #ffffffcc;border-radius:22px;padding:6px 16px;font-size:26px;font-weight:900;min-height:56px;display:flex;align-items:center;gap:6px;white-space:nowrap}#jwAr .ar-he{letter-spacing:2px}#jwAr .ar-bossb{flex:1;max-width:520px;margin:0 auto;height:40px;border-radius:20px;border:4px solid #fff;background:#1d1338cc;overflow:hidden;position:relative;visibility:hidden}#jwAr .ar-bossb i{position:absolute;inset:0;background:linear-gradient(#9fe3ff,#3d8ff0);transform-origin:0 50%}#jwAr .ar-bossb b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20px;text-shadow:0 1px 4px #000}'+
'#jwAr .ar-it{position:absolute;left:18px;bottom:22px;display:flex;flex-direction:column;gap:12px}#jwAr .ar-it button{position:relative;width:88px;height:88px;border-radius:26px;border:4px solid #fff;background:#3b2a78e6;font-size:42px!important;line-height:1;color:#fff;padding:0 0 16px}#jwAr .ar-it button span{position:absolute;left:0;right:0;bottom:4px;font-size:18px;font-weight:900}#jwAr .ar-it button:disabled{opacity:.38}#jwAr .ar-it button.on{background:#e08a1c;box-shadow:0 0 0 5px #ffe27a}'+
'#jwAr .ar-say{position:absolute;left:50%;top:14%;transform:translateX(-50%);font-size:min(58px,8vh);font-weight:900;text-align:center;white-space:nowrap;text-shadow:0 3px 0 #3a1f80,0 0 18px #3a1f80,0 0 6px #3a1f80;pointer-events:none;opacity:0;transition:opacity .2s}#jwAr .ar-say.on{opacity:1}'+
'#jwAr .ar-bub{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .25s;background:radial-gradient(circle at 12% 22%,#bfe9ffcc 0 5vh,#0000 5.3vh),radial-gradient(circle at 88% 18%,#e3c8ffcc 0 7vh,#0000 7.3vh),radial-gradient(circle at 7% 66%,#d8f6ffcc 0 8vh,#0000 8.3vh),radial-gradient(circle at 93% 58%,#bfe9ffcc 0 5vh,#0000 5.3vh),radial-gradient(circle at 30% 94%,#e3c8ffcc 0 6vh,#0000 6.3vh),radial-gradient(circle at 70% 95%,#d8f6ffcc 0 5vh,#0000 5.3vh)}#jwAr .ar-bub.on{opacity:1;transition:none}'+
'#jwAr .ar-ov{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#150d33a8;padding:14px}#jwAr .ar-ov[hidden]{display:none}#jwAr .ar-card{width:min(860px,100%);max-height:100%;overflow:auto;background:linear-gradient(#fffaf0,#efe4ff);color:#2f2350;border:5px solid #fff;border-radius:34px;padding:20px 28px;text-align:center;box-shadow:0 12px 40px #0008;touch-action:pan-y}'+
'#jwAr h2{margin:0 0 6px;font-size:36px;color:#4a2b9a;line-height:1.25}#jwAr .ar-card p{margin:8px 0;font-size:21px;font-weight:700;line-height:1.45}#jwAr .ar-lv{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:12px 0}#jwAr .ar-lv button{min-height:92px;border-radius:22px;border:4px solid #cdbcf2;background:#fff;color:#2f2350;font-weight:900;font-size:24px!important;padding:8px;line-height:1.3}#jwAr .ar-lv button small{display:block;font-size:18px;font-weight:700;color:#5d4c8c}#jwAr .ar-lv button.on{border-color:#ff9f2e;background:#fff3c9;box-shadow:0 0 0 4px #ffcf7a}'+
'#jwAr .ar-go{display:flex;gap:14px;margin-top:12px}#jwAr .ar-go button{flex:1;min-height:80px;border-radius:26px;border:0;font-size:26px!important;font-weight:900;color:#fff;background:linear-gradient(#8b6cf0,#5f3fd0);box-shadow:0 6px 0 #3d2594;padding:6px 10px}#jwAr .ar-go button.y{background:linear-gradient(#ffd561,#ffad2b);color:#4a2500;box-shadow:0 6px 0 #c97a10}#jwAr .ar-pw{display:flex;justify-content:center;gap:10px;flex-wrap:wrap}#jwAr .ar-pw span{background:#fff;border:3px solid #d5c4f5;border-radius:18px;padding:5px 14px;font-size:20px;font-weight:800}#jwAr .ar-st3{font-size:72px;line-height:1.1}#jwAr .ar-st3 i{font-style:normal;filter:grayscale(1) opacity(.3)}#jwAr .ar-st3 i.on{filter:none}#jwAr .ar-card .sf{font-size:19px;color:#5d4c8c}'+
'#jwAr .du-row{display:flex;gap:22px;align-items:center;justify-content:center;flex-wrap:wrap}#jwAr .du-qr{background:#fff;border:4px solid #cdbcf2;border-radius:22px;padding:6px;line-height:0}#jwAr .du-qr canvas{position:static;width:min(270px,38vh);height:auto;image-rendering:pixelated}#jwAr .du-no{font-size:min(64px,10vw);font-weight:900;letter-spacing:4px;color:#4a2b9a;line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap}#jwAr .du-in{display:flex;gap:8px;justify-content:center;margin:8px 0}#jwAr .du-in i{font-style:normal;width:52px;height:62px;border-radius:14px;border:4px solid #cdbcf2;background:#fff;font-size:38px;font-weight:900;line-height:54px;color:#4a2b9a}#jwAr .du-in i.on{border-color:#ff9f2e}'+
'#jwAr .du-key{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;width:min(470px,100%)}#jwAr .du-key button{min-height:66px;border-radius:18px;border:4px solid #cdbcf2;background:#fff;color:#2f2350;font-size:30px!important;font-weight:900;padding:0}#jwAr .du-pair{font-size:76px;line-height:1.1;letter-spacing:10px}#jwAr .du-wait{font-weight:900;color:#7a55d8!important}#jwAr .du-ok{background:#e9fbe4;border-radius:18px;padding:6px 14px}#jwAr .ar-ov.scan{background:none;align-items:flex-end}#jwAr .ar-ov.scan:before{content:"";position:absolute;left:50%;top:42%;width:min(50vh,60vw);aspect-ratio:1;transform:translate(-50%,-50%);border:8px dashed #ffe27a;border-radius:30px;box-shadow:0 0 0 200vmax #150d3377}#jwAr .ar-ov.scan .ar-card{position:relative;width:min(560px,100%);padding:10px 20px}#jwAr .ar-fr{display:none;transition:background .2s}#jwAr.duo .ar-fr{display:flex}#jwAr .ar-fr.on{background:linear-gradient(90deg,#ff7ab8,#ffb03a,#6ad7ff);box-shadow:0 0 0 5px #ffe27a}'+
'@media(max-width:900px){#jwAr.duo .ar-bossb{min-width:90px}#jwAr.duo .ar-top{flex-wrap:wrap;gap:8px}#jwAr.duo .ar-top .ar-pill{font-size:21px;min-height:48px;padding:4px 11px}}'+
'@media(max-height:620px){#jwAr h2{font-size:29px}#jwAr .ar-card{padding:12px 20px}#jwAr .ar-lv button{min-height:72px}#jwAr .ar-go button{min-height:64px}}'+
'#jwArBtn{position:fixed;left:236px;bottom:22px;z-index:2147483000;min-height:64px;padding:8px 26px;border-radius:32px;border:4px solid #fff;background:linear-gradient(#8b6cf0,#5f3fd0);color:#fff;font:900 24px system-ui,sans-serif;box-shadow:0 6px 18px #0007;cursor:pointer}';
function style(){if(D.getElementById('jwArCss'))return;var s=D.createElement('style');s.id='jwArCss';s.textContent=CSS;D.head.appendChild(s)}
/* ── 카메라 ── */
function stopCam(){ticket++;if(stream)stream.getTracks().forEach(function(t){t.stop()});stream=null;var v=$('video');if(v)v.srcObject=null;if(root)root.classList.remove('cam')}
function startCam(){stopCam();var my=ticket;if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return Promise.reject({name:'none'});
  return navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30,max:30}}}).then(function(s){
    if(my!==ticket||D.hidden||!root){s.getTracks().forEach(function(t){t.stop()});return Promise.reject({name:'late'})}
    stream=s;var v=$('video');v.srcObject=s;s.getVideoTracks()[0].addEventListener('ended',function(){if(stream===s){stopCam();if($('.ar-ov.scan')){if(!scan.re){scan.re=1;scan()}else{joinIn();say('📷 카메라가 꺼졌어요. 숫자로 해요!',2)}}else say('숲으로 왔어요!',1.4)}});
    return Promise.resolve(v.play()).then(function(){if(my!==ticket||!root)return Promise.reject({name:'late'});root.classList.add('cam')})})}
function camMsg(e){var n=e&&e.name;return n==='NotAllowedError'?'카메라가 막혀 있어요. 어른에게 부탁하거나, 숲에서 해요!':n==='NotFoundError'?'카메라를 찾지 못했어요. 숲에서 해요!':n==='NotReadableError'||n==='AbortError'?'다른 앱이 카메라를 쓰고 있나 봐요. 숲에서 해요!':'이 기기에서는 카메라를 켤 수 없어요. 숲에서 해요!'}
/* ── 기울기: 태블릿을 들고 살짝 돌리면 몬스터가 방에 있는 것처럼 반대로 밀림. 세워 두면 0. 정면은 천천히 다시 잡음 ── */
var tilt={x:0,y:0,yaw:null,p:0,sy:0,sp:0,t:0};
function wrap(v){return((v+540)%360+360)%360-180}
function onTilt(e){if(e.alpha===null||e.beta===null||e.gamma===null||calm)return;var q=Math.PI/180,a=e.alpha*q,b=e.beta*q,g=e.gamma*q,
  x=-(Math.cos(a)*Math.sin(g)+Math.sin(a)*Math.sin(b)*Math.cos(g)),y=-(Math.sin(a)*Math.sin(g)-Math.cos(a)*Math.sin(b)*Math.cos(g)),z=-Math.cos(b)*Math.cos(g);
  var yaw=Math.atan2(x,y)/q,p=Math.asin(clamp(z,-1,1))/q,n=performance.now(),dt=Math.min(.2,(n-tilt.t)/1000);tilt.t=n;
  if(tilt.yaw===null){tilt.yaw=tilt.sy=yaw;tilt.p=tilt.sp=p;return}
  tilt.yaw+=wrap(yaw-tilt.yaw)*Math.min(1,dt*12);tilt.p+=(p-tilt.p)*Math.min(1,dt*12);tilt.sy+=wrap(tilt.yaw-tilt.sy)*Math.min(1,dt/4);tilt.sp+=(tilt.p-tilt.sp)*Math.min(1,dt/4);
  var f=function(v){return Math.abs(v)<.15?0:v};tilt.x=clamp(-f(wrap(tilt.yaw-tilt.sy))/62,-.14,.14);tilt.y=clamp(f(tilt.p-tilt.sp)/40,-.1,.1)}
/* ── 화면 ── */
var sel=1,useCam=false,lastCam=false;
function open(){if(root||!TRY&&!SH())return;style();pre();root=D.createElement('div');root.id='jwAr';
  root.innerHTML='<video autoplay muted playsinline></video><div class="ar-bg"></div><div class="ar-dim"></div><div class="ar-st"></div><div class="ar-hand"></div><canvas></canvas><div class="ar-bub"></div><div class="ar-say"></div>'+
   '<div class="ar-top"><button class="ar-x" aria-label="잠깐 멈추기" data-a="pause">⏸</button><div class="ar-pill ar-he"></div><div class="ar-pill ar-fr">👫 친구</div><div class="ar-bossb"><i></i><b>솜뭉치 설인 대장</b></div><div class="ar-pill" style="margin-left:auto">⭐ <span class="ar-sc">0</span></div></div>'+
   '<div class="ar-it"><button data-a="potion" aria-label="물약">🧪<span>물약</span></button><button data-a="glass" aria-label="조준 안경">🔭<span>안경</span></button></div><button class="ar-fire" data-a="fire" aria-label="별빛 쏘기">⭐</button><div class="ar-ov"></div>';
  root.querySelector('video').muted=true;D.body.appendChild(root);
  root.addEventListener('pointerdown',down);W.addEventListener('pointerup',up);W.addEventListener('pointercancel',up);root.addEventListener('contextmenu',function(e){e.preventDefault()});root.addEventListener('click',click);W.addEventListener('deviceorientation',onTilt);D.addEventListener('visibilitychange',vis);W.addEventListener('pagehide',stopCam);
  intro()}
function close(){if(!root)return;leave();cancelAnimationFrame(raf);stopCam();G=null;stopHum();W.removeEventListener('pointerup',up);W.removeEventListener('pointercancel',up);W.removeEventListener('deviceorientation',onTilt);D.removeEventListener('visibilitychange',vis);W.removeEventListener('pagehide',stopCam);root.remove();root=null}
function ov(h){var o=$('.ar-ov');o.innerHTML=h||'';o.hidden=!h}
function hud(on){['.ar-top','.ar-it','.ar-fire','.ar-hand'].forEach(function(q){$(q).style.visibility=on?'':'hidden'})}
function intro(msg){leave();cancelAnimationFrame(raf);stopCam();G=null;$('.ar-st').innerHTML='';var c=$('canvas');c.getContext('2d').clearRect(0,0,c.width,c.height);hud(false);var s=stat(),l=SH()&&SH().left();
  if(l&&!l.can){ov('<div class="ar-card" style="width:min(640px,100%)"><h2>'+(l.done?'🌙 오늘은 다섯 판 다 놀았어요!':'🎟️ 입장권을 다 썼어요!')+'</h2><p>'+(l.done?'몬스터들도 이제 잘 시간이래요.<br>내일 또 만나자!':'문제를 맞히면 입장권이 또 생겨요.<br>내일은 무료 두 장이 다시 와요!')+'</p><div class="ar-go">'+(l.done?'':'<button data-a="shop">🛍️ 상점 구경</button>')+'<button class="y" data-a="out">좋아요!</button></div></div>');return}
  ov('<div class="ar-card"><h2>🔮 우리 집에 몬스터가 왔어!</h2><p>'+(msg||'톡 누르면 별빛! 꾹 눌렀다 놓으면 필살기!')+'</p><div class="ar-pw"><span>✨ 마법 힘 '+Math.round(s.dmg*10)+'</span><span>💗 마음 '+s.hearts+'개</span><span>💨 빠르기 '+Math.round(4000/s.cool)+'</span>'+(l?'<span>🎟️ 오늘 '+l.can+'판 할 수 있어요</span>':'')+'</div>'+
   '<div class="ar-lv">'+[1,2,3].map(function(i){return '<button data-lv="'+i+'" class="'+(i===sel?'on':'')+'">'+'⭐'.repeat(i)+' '+LV[i].n+'<small>'+(s.all>=LV[i].w?'잘 어울려요':'장비를 모으면 쉬워요')+'</small></button>'}).join('')+'</div>'+
   '<div class="ar-go"><button data-a="cam">📷 우리 집에서 하기</button><button class="y" data-a="forest">🌲 숲에서 하기</button></div>'+(W.JWDuo&&JWDuo.ok()?'<div class="ar-go"><button data-a="duo" style="background:linear-gradient(#ff8fbd,#ee5a95);box-shadow:0 6px 0 #a93366">👫 친구랑 둘이 하기 (태블릿 두 대)</button></div>':'')+'<p class="sf">앉거나 제자리에서 해요. 카메라 화면은 배경으로만 보이고, 저장하거나 보내지 않아요.</p><div class="ar-go" style="margin-top:4px"><button data-a="out" style="background:#8a7fa8;box-shadow:0 5px 0 #5f5580;min-height:60px">나가기</button></div></div>')}
function click(e){var b=e.target.closest('button');if(!b)return;var a=b.dataset.a;if(b.dataset.n!==undefined)return key(b.dataset.n);if(b.dataset.lv){if(N&&!N.host)return;sel=+b.dataset.lv;if(N){N.lv=sel;N.l.send({k:'l',v:sel})}root.querySelectorAll('[data-lv]').forEach(function(x){x.classList.toggle('on',+x.dataset.lv===sel)});return}
  if(a==='cam'){useCam=true;ov('<div class="ar-card"><h2>📷 카메라를 켜고 있어요</h2><p>카메라를 써도 되는지 물어보면 어른과 함께 눌러요.</p><div class="ar-go"><button class="y" data-a="forest">🌲 그냥 숲에서 하기</button></div></div>');
    startCam().then(function(){if(useCam)start()},function(er){if(root&&useCam&&er&&er.name!=='late'){useCam=false;stopCam();if(N)lobby(camMsg(er));else intro(camMsg(er))}})}
  else if(a==='forest'){useCam=false;stopCam();start()}
  else if(a==='duo')gate(function(){duoMenu()});else if(a==='paroff'){JWParent.off();intro('친구랑 둘이 하기를 껐어요. 다시 하려면 부모님을 불러 주세요.')}else if(a==='invite')invite();else if(a==='joinin')joinIn();else if(a==='scan'){scan.re=0;scan()}else if(a==='lobby')lobby();
  else if(a==='out')close();else if(a==='shop'){close();if(SH())SH().open()}else if(a==='pause')pause();else if(a==='home')intro();
  else if(a==='resume'){if(useCam&&!stream){b.disabled=true;startCam().then(go,function(){if(!root)return;useCam=false;stopCam();go()})}else go()}
  else if(a==='again'&&N)lobby();else if(a==='again'){if(useCam&&!stream)startCam().then(begin,function(){if(!root)return;useCam=false;stopCam();begin()});else begin()}
  else if(a==='potion')potion();else if(a==='glass')glass()}
function pause(){if(!G||G.over||G.pause)return;G.pause=true;if(N)N.l.send({k:'p'});G.chg=null;stopHum();ov('<div class="ar-card" style="width:min(560px,100%)"><h2>⏸ 잠깐 쉬는 중</h2><div class="ar-go"><button class="y" data-a="resume">계속하기</button><button data-a="home">그만하기</button></div></div>')}
function go(far){if(!root||!G)return;if(N&&far!==1)N.l.send({k:'g'});ov('');G.pause=false;G.last=performance.now()}
function vis(){if(D.hidden){if(G&&!G.over){pause()}stopCam();if(N&&N.on&&!G&&N.me){N.me=0;N.l.send({k:'r',v:0});lobby()}}}
function say(t,s){var e=$('.ar-say');if(!e)return;e.textContent=t;e.classList.add('on');clearTimeout(say.t);say.t=setTimeout(function(){e.classList.remove('on')},(s||1)*1000)}
/* ── 한 판 ── */
function begin(){if(!root)return;if(SH()&&!SH().left().can){intro();return}cancelAnimationFrame(raf);ov('');hud(true);$('.ar-st').innerHTML='';$('.ar-bossb').style.visibility='hidden';var s=stat(),L=LV[sel];root.classList.toggle('duo',!!N);$('.ar-fr').classList.remove('on');if(N){var l0=LV[N.lv];L={n:l0.n,k:l0.k*1.75,max:l0.max+1,w:l0.w};s={all:s.all,dmg:s.dmg,cool:s.cool,hearts:clamp(Math.round((s.hearts+N.h)/2)+1,4,7)};if(!N.host)s.hearts=N.mx;else N.l.send({k:'b',l:N.lv,h:s.hearts})}
  G={t:-3.2,last:performance.now(),s:s,L:L,ms:[],q:WAVE.slice(),ps:[],fx:[],hearts:s.hearts,max:s.hearts,score:0,combo:0,shots:0,help:0,miss:0,blocks:0,kills:0,cool:0,buf:null,hand:0,ht:0,potion:bag('potion'),glass:bag('glass'),gt:0,safe:0,idle:0,boss:null,over:false,pause:false,shake:0,cnt:4,fr:0,frs:0,chg:null,kings:0,tip:0,nid:0,acc:0,big:-9,fbig:-9,joint:0};
  size();hearts();$('.ar-sc').textContent='0';['potion','glass'].forEach(function(x){var b=$('[data-a='+x+']');b.disabled=false;b.style.visibility=G[x]?'':'hidden';b.classList.remove('on')});raf=requestAnimationFrame(loop)}
function size(){G.pv=-1;var c=$('canvas'),k=Math.min(1.5,W.devicePixelRatio||1);G.W=root.clientWidth;G.H=root.clientHeight;c.width=Math.round(G.W*k);c.height=Math.round(G.H*k);G.k=k}
function hearts(){$('.ar-he').textContent='💗'.repeat(Math.max(0,G.hearts))+'🤍'.repeat(Math.max(0,G.max-G.hearts))}
function spawn(id,lane,ap){var d=M[id],e=D.createElement('div'),b=d.boss?620:440;e.className='ar-m';e.style.width=e.style.height=b+'px';e.innerHTML='<div class="pic" style="background-image:url('+BASE+'ar/'+id+'.webp'+V+')"></div>'+(d.boss?'':'<div class="hpb"><i></i></div>');
  var sh=D.createElement('div'),ri=D.createElement('div');sh.className='ar-sh';ri.className='ar-ring';var st=$('.ar-st');st.appendChild(sh);st.appendChild(e);st.appendChild(ri);
  var hp=d.hp*G.L.k,m={id:id,def:d,el:e,pic:e.firstChild,bar:e.querySelector('.hpb i'),sh:sh,ri:ri,b:b,lane:lane,d:DN,v:(DN-DE)/ap,hp:hp,mx:hp,st:'walk',t:0,age:0,frz:0,hitT:0,sq:0,push:0,wh:0,f:-1,x:0,y:0,h:0,n:G.nid++};
  if(d.boss){G.boss=m;$('.ar-bossb').style.visibility='visible'}G.ms.push(m);return m}
function frame(m,f){if(m.f===f)return;m.f=f;m.pic.style.backgroundPosition=(f*20)+'% 0'}
function drop(m){m.el.remove();m.sh.remove();m.ri.remove();G.ms.splice(G.ms.indexOf(m),1)}
/* ── 쏘기 ── */
function alive(m){return m.st!=='bye'&&m.st!=='leave'}
function near(x,y){var best=null,bd=1e9;G.ms.forEach(function(m){if(!alive(m))return;var cy=m.y-m.h*.5,dx=Math.abs(x-m.x),dy=Math.abs(y-cy),r=Math.max(65,G.H*.08,m.h*.7),over=Math.max(0,Math.max(dx,dy)-r),lim=G.gt>0?1e9:G.W*.12;if(over<=lim){var k=Math.hypot(dx,dy)+m.d*20;if(k<bd){bd=k;best=m}}});return best}
function closest(){var b=null;G.ms.forEach(function(m){if(alive(m)&&(!b||m.d<b.d))b=m});return b}
function down(e){if(!G||G.pause||G.over||G.t<0)return;var b=e.target.closest('button');if(b&&b.dataset.a!=='fire'||e.target.closest('.ar-ov'))return;G.idle=0;
  var r=root.getBoundingClientRect(),x=b?G.W*.5:e.clientX-r.left,y=b?G.H*.45:e.clientY-r.top,m=b?closest():near(x,y);fire(m,x,y);if(!G.chg||e.isPrimary)G.chg={id:e.pointerId,m:m,x:x,y:y,t:0,full:0}}
/* ── 꾹 눌렀다 놓기: 0.2초 뒤부터 모이고, 다 모으면(0.7~0.9초) 무지개 왕별. 덜 모아도 조금 큰 별. 손이 미끄러지거나 맞아도 안 끊김 ── */
function pct(){return G&&G.chg?clamp((G.chg.t-.2)/(.5+.4*G.s.cool/400),0,1):0}
var hum=null;
function startHum(){stopHum();try{if(typeof muted!=='undefined'&&muted)return;ac=ac||new (W.AudioContext||W.webkitAudioContext)();var n=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(260,n);o.frequency.exponentialRampToValueAtTime(780,n+.9);g.gain.setValueAtTime(.001,n);g.gain.exponentialRampToValueAtTime(.05,n+.3);g.gain.setValueAtTime(.05,n+.9);g.gain.exponentialRampToValueAtTime(.001,n+1.3);o.connect(g);g.connect(ac.destination);o.start(n);o.stop(n+1.4);hum=o}catch(e){}}
function stopHum(){if(hum){try{hum.stop()}catch(e){}hum=null}}
function up(e){if(!G||!G.chg||e.pointerId!==G.chg.id)return;var c=G.chg,q=pct();G.chg=null;stopHum();if(G.pause||G.over||q<.35)return;
  var m=c.m&&G.ms.indexOf(c.m)>=0&&alive(c.m)?c.m:closest(),a=tip(),big=q>=1;G.buf=null;G.cool=Math.max(G.cool,.25);G.ht=.001;if(big){G.kings++;SN.king();buzz(25)}else SN.shot();if(N)N.l.send({k:'F',n:m?m.n:-1,b:big?1:0});
  G.ps.push({m:m,x0:a[0],y0:a[1],x:m?m.x:c.x,y:m?m.y-m.h*.5:c.y,t:-.05,T:big?.36:.25,bend:-.05*G.H,tr:[],k:big?3.5:2,big:big});if(big){G.big=G.t;if(N&&N.host)joint()}}
function boom(p){var x=p.x,y=p.y,n=0;G.fx.push({k:'b',x:x,y:y,t:0,T:p.duo?.8:.55,s:p.duo?G.H*1.1:clamp(p.m?p.m.h*1.5:0,G.H*.42,G.H*.72)});SN.boom();buzz([25,25,45]);burst(x,y,20,'#ff8fd0');G.shake=calm?0:1;if(p.m&&G.ms.indexOf(p.m)>=0&&alive(p.m)){hit(p.m,p.duo?p.k*1.8:p.k,3,p.dmg);n=1}
  G.ms.filter(function(m){return m!==p.m&&alive(m)}).sort(function(a,b){return a.d-b.d}).slice(0,p.duo?9:n?2:3).forEach(function(m){hit(m,p.duo?3:1,3,p.dmg)})}
var TIP=[[.494,.351],[.729,.271],[.497,.286]];
function tip(){var h=$('.ar-hand'),w=G.H*.46;return [G.W-G.H*.09-w+TIP[2][0]*w,G.H*1.03-w+TIP[2][1]*w]}
function fire(m,x,y){if(G.cool>0){G.buf=[m,x,y];return}G.cool=G.s.cool/1000;G.ht=.001;SN.shot();G.shots++;var a=tip();if(N)N.l.send({k:'f',n:m?m.n:-1});
  G.ps.push({m:m,x0:a[0],y0:a[1],x:x,y:y,t:-.05,T:.22,bend:(Math.random()<.5?-1:1)*(.05+Math.random()*.06)*G.H,tr:[]})}
function hit(m,k,w,dm){if(N&&!N.host)return ghit(m);k=(dm||G.s.dmg)*(k||1);var big=m.hp-k<=.001,blk=m.st==='ready';m.hp-=k;G.combo++;m.frz=big?.1:.05;m.sq=1;m.hitT=.26;m.fl=.08;m.pic.classList.add('fl');G.shake=calm?0:big?1:.5;
  SN.hit(G.combo);buzz(big?[20,20,30]:15);var cy=m.y-m.h*.5;burst(m.x,cy,big?20:8,m.def.c);ring(m.x,cy,m.h*.5);
  if(m.bar)m.bar.style.transform='scaleX('+clamp(m.hp/m.mx,0,1)+')';if(m.def.boss)$('.ar-bossb i').style.transform='scaleX('+clamp(m.hp/m.mx,0,1)+')';
  if(big)return bye(m);
  if(!m.def.boss)m.push=Math.min(.5,m.push+.25);
  if(w>1&&!blk)m.push=m.def.boss?.5:1;if(blk){m.wh+=w||1;if(m.wh>=(m.def.boss?3:1)){G.blocks++;G.score+=2;SN.block();wordM(m,'막았다!');m.st='back';m.t=0}}
  else if(G.combo%5===0)wordM(m,G.combo+'번 연속!')}
function bye(m){m.st='bye';m.t=0;G.kills++;G.score+=m.def.boss?10:3;SN.bye();word(m.x,m.y-m.h*.9,m.def.boss?'항복이야~!':['좋았어!','반짝!','멋져!'][G.kills%3])}
function hurt(m){if(G.safe>0)return;G.hearts--;G.combo=0;G.miss++;G.safe=1.8;ouch();
  if(G.hearts<=0){G.help++;G.hearts=Math.min(G.max,2);sayB('🧚 요정이 마음을 채워 줬어!',1.8);SN.heal()}else sayB('앗, 간지러워!',.9);hearts()}
function ouch(){SN.ouch();buzz(40);var b=$('.ar-bub');b.classList.add('on');setTimeout(function(){b.classList.remove('on')},550)}
function potion(){if(!G||G.pause||G.over||!G.potion)return;if(G.hearts>=G.max){say('마음이 가득해!',.9);return}if(SH()&&!SH().use('potion'))return;G.potion=0;if(N){N.l.send({k:'h'});if(!N.host)G.hw=G.t+.6}G.hearts=Math.min(G.max,G.hearts+2);hearts();SN.heal();say('💗 마음이 차올랐어!',1.1);$('[data-a=potion]').disabled=true}
function glass(){if(!G||G.pause||G.over||!G.glass||G.t<0||SH()&&!SH().use('glass'))return;G.glass=0;G.gt=10;SN.block();say('🔭 어디를 눌러도 맞아!',1.3);$('[data-a=glass]').classList.add('on')}
/* ── 반짝이 ── */
var SP={};
function star(c){if(SP[c])return SP[c];var k=D.createElement('canvas');k.width=k.height=96;var x=k.getContext('2d');x.translate(48,48);var g=x.createRadialGradient(0,0,2,0,0,46);g.addColorStop(0,'#fff');g.addColorStop(.35,c+'aa');g.addColorStop(1,c+'00');x.fillStyle=g;x.beginPath();x.arc(0,0,46,0,7);x.fill();x.beginPath();for(var i=0;i<10;i++){var r=i%2?13:30,a=i*Math.PI/5-Math.PI/2;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.closePath();x.lineJoin='round';x.lineWidth=7;x.strokeStyle='#fff';x.stroke();x.fillStyle=c;x.fill();return SP[c]=k}
function burst(x,y,n,c){for(var i=0;i<n&&G.fx.length<110;i++){var a=Math.random()*6.28,v=(.25+Math.random()*.5)*G.H;G.fx.push({k:'s',x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.15*G.H,t:0,T:.4+Math.random()*.25,s:G.H*(.04+Math.random()*.05),c:i%2?c:'#ffd94a',r:Math.random()*6})}}
function ring(x,y,r){G.fx.push({k:'r',x:x,y:y,t:0,T:.2,s:r})}
function word(x,y,t){G.fx.push({k:'w',x:clamp(x,G.W*.15,G.W*.85),y:Math.max(G.H*.2,y),t:0,T:.75,s:t})}
/* ── 돌아가는 부분 ── */
function loop(n){if(!root||!G)return;raf=requestAnimationFrame(loop);var dt=Math.min(.05,(n-G.last)/1000);G.last=n;if(G.pause)return;G.fr++;G.frs+=dt;if(root.clientWidth!==G.W||root.clientHeight!==G.H)size();step(dt);if(G)draw(dt)}
function step(dt){G.t+=dt;var i;
  if(!G.paid&&G.t>=0){G.paid=1;if(SH()&&!SH().play()){intro('잠깐 쉬었다가 다시 눌러 줘요!');return}}
  if(G.t<0){var c=Math.ceil(-G.t);if(c!==G.cnt&&c<=3){G.cnt=c;say(c===3?'별빛 마법 준비!':c===2?'하나, 둘…':'시작!',.95);SN.cnt(c-1)}return}
  if(G.cool>0)G.cool-=dt;if(G.cool<=0&&G.buf){var b=G.buf;G.buf=null;fire(b[0]&&alive(b[0])?b[0]:closest(),b[1],b[2])}
  if(G.chg){var ch=G.chg,q0=pct();ch.t+=dt;G.idle=0;var q1=pct();if(!q0&&q1)startHum();if(q1>=1&&!ch.full){if(N)N.l.send({k:'c'});ch.full=ch.t;stopHum();SN.full();buzz(20)}if(ch.full&&ch.t-ch.full>1.5&&!ch.told){ch.told=1;say('👆 이제 손을 놓아요!',1.3)}}
  if(!G.kings&&!G.tip&&G.t>9&&G.ms.length){G.tip=1;say('꾹 눌렀다 놓으면 필살기! 🌈',2.2)}
  if(G.safe>0)G.safe-=dt;if(G.gt>0){G.gt-=dt;if(G.gt<=0){var gb=$('[data-a=glass]');gb.classList.remove('on');gb.disabled=true}}
  if(N){if(!G.tip2&&G.t>17){G.tip2=1;say('👫 둘이 같이 꾹! 동시에 놓으면 합체 별빛!',2.6)}if(G.frT>0){G.frT-=dt;if(G.frT<=0)$('.ar-fr').classList.remove('on')}}
  /* 나오기: 화면이 비면 조금 당겨서 */
  var gu=N&&!N.host,al=G.ms.filter(alive).length;if(!G.over&&!gu){if(!al&&G.q.length&&G.q[0][0]>G.t+.7){var sk=G.q[0][0]-G.t-.7;G.q=G.q.map(function(q){return [q[0]-sk,q[1],q[2],q[3]]})}
    if(G.q.length&&G.t>=G.q[0][0]&&al<G.L.max){var q=G.q.shift();spawn(q[1],q[2],q[3]*(G.help?1.2:1));if(G.q.length&&G.q[0][0]<G.t+1.2)G.q[0][0]=G.t+1.2}
    if(!G.q.length&&!G.ms.length&&!G.boss){sayB('👑 대장이 나타났어!',1.8);SN.boss();spawn('boss',0,5.5);if(!G.kings)G.tip=0;G.bt=G.t}}
  G.idle+=dt;if(G.idle>3.5&&al&&!G.over){G.idle=0;say('👆 몬스터를 톡!',1.2)}
  for(i=G.ms.length-1;i>=0;i--)(gu?gmon:mon)(G.ms[i],dt);
  for(i=G.ps.length-1;i>=0;i--){var p=G.ps[i];p.t+=dt;if(p.t<0)continue;if(p.m&&G.ms.indexOf(p.m)>=0){p.x=p.m.x;p.y=p.m.y-p.m.h*.5}if(p.t>=p.T){G.ps.splice(i,1);if(p.big)boom(p);else if(p.m&&G.ms.indexOf(p.m)>=0&&alive(p.m))hit(p.m,p.k,0,p.dmg);else{G.fx.push({k:'s',x:p.x,y:p.y,vx:0,vy:0,t:0,T:.25,s:G.H*.05,c:'#ffd94a',r:0})}}}
  /* 너무 오래 걸리면 대장이 인사하고 돌아감 */
  if(gu)return;
  if(G.boss&&!G.over&&G.t-G.bt>32&&alive(G.boss)){G.boss.st='leave';G.boss.t=0;G.tired=1;sayB('대장: 졸려… 또 놀자!',1.8)}
  if(G.boss&&!G.over&&G.ms.indexOf(G.boss)<0){G.over=true;G.boss=null;setTimeout(end,700)}
  if(N&&N.host){G.acc+=dt;if(G.acc>.08){G.acc=0;snap()}}}
function mon(m,dt){m.age+=dt;if(m.fl>0){m.fl-=dt;if(m.fl<=0)m.pic.classList.remove('fl')}
  if(m.frz>0){m.frz-=dt;place(m);return}if(m.hitT>0)m.hitT-=dt;m.sq=Math.max(0,m.sq-dt*5);m.t+=dt;var bo=m.def.boss,f=Math.floor(m.age/.24)%2;
  if(m.push>0){var k=Math.min(m.push,dt*2.5);m.push-=k;m.d=Math.min(DN,m.d+k)}
  if(m.st==='walk'){m.d-=m.v*dt*(m.hitT>0?.2:1);if(m.d<=DE){m.d=DE;m.st='ready';m.t=0;m.wh=0;f=2;SN.ready()}}
  else if(m.st==='ready'){f=2;if(m.t>(bo?1.9:1.5)){m.st='play';m.t=0;hurt(m)}}
  else if(m.st==='play'){f=3;if(m.t>.6){if(bo){m.st='back';m.t=0}else{m.st='leave';m.t=0}}}
  else if(m.st==='back'){m.d+=dt*2.6;if(m.d>=(bo?2.7:2.5)){m.st='walk';if(bo)m.v=(2.7-DE)/3}}
  else if(m.st==='bye'){f=5;if(m.t>(bo?1.5:.75)){burst(m.x,m.y-m.h*.5,bo?30:12,m.def.c);var s=$('.ar-sc');if(s)s.textContent=G.score;drop(m);return}}
  else if(m.st==='leave'){f=3;m.d+=dt*3;if(m.t>.7){drop(m);return}}
  if(m.hitT>0&&m.st!=='bye')f=4;frame(m,f);place(m)}
function place(m){var H=G.H,Wd=G.W,q=(1/m.d-1/DN)/(1/DE-1/DN),h=.6/m.d*H*m.def.h,bo=m.def.boss,wk=m.st==='walk',hop=calm?0:Math.abs(Math.sin(m.age*(m.def.fly?5:6.5)))*(wk?.06:.02)*h,fly=(m.def.fly||0)*h;
  var x=Wd*(.5+m.lane*(.09+.2*q)+tilt.x),gy=H*(.46+.41*q+tilt.y),y=gy-hop-fly;m.h=h;m.x=x;m.y=y;
  var rk=wk&&!calm?Math.sin(m.age*6.5)*3.5:0,sx=1+.16*m.sq,sy=1-.16*m.sq,op=Math.min(1,m.age/.4),s=h/m.b*1.12;
  if(m.st==='ready'){var a=m.t/(bo?1.9:1.5),pu=1+.1*Math.min(1,a*1.6);sx*=pu;sy*=pu;rk=calm?0:Math.sin(m.t*22)*1.2}else if(m.st==='play'){sx*=1.16;sy*=1.16}else if(m.st==='bye'){rk=calm?0:Math.sin(m.t*9)*7;var e=clamp((m.t-(bo?1.2:.5))/.25,0,1);sx*=1+.25*e;sy*=1+.25*e;op=1-e*.8}else if(m.st==='leave')op=1-clamp(m.t/.7,0,1);
  var j=G.shake>0?Math.sin(m.age*90)*7*G.shake*G.shake:0;
  m.el.style.zIndex=Math.round(100-m.d*10);m.el.style.opacity=op;m.el.style.transform='translate3d('+(x-m.b/2+j)+'px,'+(y-m.b*.96)+'px,0) scale('+s+')';m.el.style.transformOrigin='50% 96%';m.pic.style.transform='rotate('+rk+'deg) scale('+sx+','+sy+')';
  var sw=h*(m.def.fly?.6:.85)*(1-hop/h*2);m.sh.style.opacity=op*.75;m.sh.style.transform='translate3d('+(x-100+j)+'px,'+(gy-20)+'px,0) scale('+sw/200+','+h*.13/40+')';
  if(m.st==='ready'){var z=m.t/(bo?1.9:1.5),rr=h*(1.7-.75*z)/200;m.ri.style.opacity=.9;m.ri.style.zIndex=101;m.ri.style.transform='translate3d('+(x-100)+'px,'+(y-h*.5-100)+'px,0) scale('+rr+')'}else if(G.gt>0&&alive(m)){m.ri.style.opacity=.6;m.ri.style.transform='translate3d('+(x-100)+'px,'+(y-h*.5-100)+'px,0) scale('+h*1.15/200+')'}else m.ri.style.opacity=0}
function draw(dt){var c=$('canvas'),x=c.getContext('2d');x.setTransform(G.k,0,0,G.k,0,0);x.clearRect(0,0,G.W,G.H);if(G.shake>0)G.shake=Math.max(0,G.shake-dt*5);
  /* 손: 당김 → 휘두름 → 되돌아옴 */
  var hnd=$('.ar-hand'),hf=0,hr=0,hx=0,hy=calm?0:Math.sin(performance.now()/382)*4;if(G.ht>0){G.ht+=dt;var t=G.ht;if(t<.06){hf=1;hr=6*t/.06}else if(t<.19){hf=2;hr=-12;hx=-.03*G.H;hy=-.03*G.H}else if(t<.42){var b=1-(t-.19)/.23;hf=b>.55?2:0;hr=-12*b*b;hx=-.03*G.H*b;hy=-.03*G.H*b}else G.ht=0}
  var cp=pct();if(cp>0&&!G.ht){hf=1;hx=calm?0:Math.sin(G.chg.t*60)*2*cp;hy=.01*G.H}var fb=$('.ar-fire'),pv=Math.round(cp*100);if(G.pv!==pv){G.pv=pv;fb.style.setProperty('--p',pv+'%')}
  if(G.t<0)hy+=clamp(-G.t-1.6,0,1)*G.H*.5;if(G.hand!==hf||!G.hs){G.hs=1;G.hand=hf;hnd.style.backgroundPosition=(hf*50)+'% 0'}hnd.style.transform='translate3d('+hx+'px,'+hy+'px,0) rotate('+hr+'deg)';
  var S=star('#ffd94a'),i,sz=G.H*.17;
  if(cp>0)charge(x,cp);
  G.ps.forEach(function(p){if(p.t<0)return;if(p.big)return king(x,p);var k=clamp(p.t/p.T,0,1),e=k*(2-k),X=p.x0+(p.x-p.x0)*e,Y=p.y0+(p.y-p.y0)*e-Math.sin(k*Math.PI)*Math.abs(p.bend)*1.4,s=sz*(1-.62*e);X+=Math.sin(k*Math.PI)*p.bend;p.tr.push([X,Y,s]);if(p.tr.length>7)p.tr.shift();
    var S1=p.far?star('#6ad7ff'):S;p.tr.forEach(function(q,j){x.globalAlpha=(j+1)/p.tr.length*.45;var z=q[2]*(.3+.5*j/p.tr.length);x.drawImage(S1,q[0]-z/2,q[1]-z/2,z,z)});x.globalAlpha=1;x.save();x.translate(X,Y);x.rotate(k*7);x.drawImage(S1,-s/2,-s/2,s,s);x.restore()});
  for(i=G.fx.length-1;i>=0;i--){var f=G.fx[i];f.t+=dt;if(f.t>=f.T){G.fx.splice(i,1);continue}var a=f.t/f.T;
    if(f.k==='s'){f.vy+=G.H*1.1*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;x.globalAlpha=1-a*a;x.save();x.translate(f.x,f.y);x.rotate(f.r+a*4);x.drawImage(star(f.c),-f.s/2,-f.s/2,f.s,f.s);x.restore()}
    else if(f.k==='b'){var bs=f.s*(.35+.75*Math.sqrt(a));x.globalAlpha=a<.55?1:1-(a-.55)/.45;x.save();x.translate(f.x,f.y);x.rotate(a*.5);pic2(x,BOOM,bs);x.restore()}
    else if(f.k==='r'){x.globalAlpha=(1-a)*.9;x.lineWidth=G.H*.014*(1-a)+1;x.strokeStyle='#fff6c9';x.beginPath();x.arc(f.x,f.y,f.s*(.3+.9*a),0,7);x.stroke()}
    else{x.globalAlpha=a<.7?1:1-(a-.7)/.3;x.font='900 '+Math.round(G.H*.065*(a<.12?.7+a*3.6:1.13-.0*a))+'px system-ui,sans-serif';x.textAlign='center';x.lineJoin='round';x.lineWidth=G.H*.014;x.strokeStyle='#4a2b9a';x.fillStyle='#fff3b0';x.strokeText(f.s,f.x,f.y-a*G.H*.05);x.fillText(f.s,f.x,f.y-a*G.H*.05)}}
  x.globalAlpha=1;var sc=$('.ar-sc');if(sc&&sc.textContent!==String(G.score))sc.textContent=G.score}
function pic2(x,im,s){if(im.complete&&im.naturalWidth)x.drawImage(im,-s/2,-s/2,s,s)}
var RB=['#ff7ab8','#ffb03a','#ffe84a','#6ad7ff','#b98aff'];
/* 모으기: 작은 별이 지팡이로 빨려 들고, 마법진이 돌고, 왕별이 점점 커짐 */
function charge(x,q){var w=G.H*.46,X=G.W-G.H*.09-w+TIP[1][0]*w,Y=G.H*1.04-w+TIP[1][1]*w,t=G.chg.t,i,H=G.H,pop=G.chg.full?clamp(1-(t-G.chg.full)/.18,0,1):0;x.save();x.translate(X,Y);
  x.save();x.globalAlpha=.35+.6*q;x.rotate(calm?0:t*1.6);pic2(x,CIRC,H*(.16+.15*q+.05*pop));x.restore();
  for(i=0;i<10;i++){var u=(t*1.7+i/10)%1,a=i*2.4+t*.8,d=H*.26*(1-u),z=H*.045*(1-u*.5);x.globalAlpha=u*q;x.drawImage(star(RB[i%5]),Math.cos(a)*d-z/2,Math.sin(a)*d-z/2,z,z)}
  x.globalAlpha=Math.min(1,q*1.5);var s=H*(.08+.13*q)*(1+.25*pop+(G.chg.full&&!calm?.04*Math.sin(t*9):0));pic2(x,KING,s);x.restore()}
/* 왕별: 무지개 띠를 끌고 몬스터에게 */
function king(x,p){var k=clamp(p.t/p.T,0,1),e=k*(.6+.4*k),X=p.x0+(p.x-p.x0)*e,Y=p.y0+(p.y-p.y0)*e-Math.sin(k*Math.PI)*G.H*.1,i,c,T=p.tr;T.push([X,Y]);if(T.length>16)T.shift();x.save();x.lineCap='round';x.lineJoin='round';var b=G.H*.022;x.lineWidth=b*1.25;
  if(T.length>1)for(c=0;c<5;c++){x.strokeStyle=RB[c];x.globalAlpha=.9;x.beginPath();for(i=0;i<T.length;i++){var A=T[Math.max(0,i-1)],B=T[Math.min(T.length-1,i+1)],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1,o=(c-2)*b;x[i?'lineTo':'moveTo'](T[i][0]-dy/l*o,T[i][1]+dx/l*o)}x.stroke()}
  x.globalAlpha=1;x.translate(X,Y);x.rotate(calm?0:Math.sin(k*9)*.25);pic2(x,KING,G.H*(.23-.04*e));x.restore()}
function end(){if(!root||!G)return;if(N)N.me=N.fr=0;cancelAnimationFrame(raf);stopCam();G.chg=null;stopHum();var c=$('canvas');c.getContext('2d').clearRect(0,0,c.width,c.height);SN.win();hud(false);$('.ar-bossb').style.visibility='hidden';var s=G.stars||(G.tired||G.help>1?1:G.help||G.miss>2?2:3);G.stars=s;if(N&&N.host)N.l.send({k:'e',s:s,t:G.tired?1:0,sc:G.score,kl:G.kills,kg:G.kings,bl:G.blocks,jo:G.joint});var more=TRY?1:SH().left().can;
  ov('<div class="ar-card"><div class="ar-st3">'+[1,2,3].map(function(i){return '<i class="'+(i<=s?'on':'')+'">⭐</i>'}).join('')+'</div><h2>'+(G.tired?'대장과 신나게 놀았어요!':N?'👫 둘이 힘을 합쳐 해냈어요!':'몬스터를 모두 별빛으로 돌려보냈어요!')+'</h2><div class="ar-pw"><span>⭐ 별빛 '+G.score+'</span><span>🏳️ 항복 '+G.kills+'마리</span><span>🌈 필살기 '+G.kings+'번</span><span>🛡️ 막기 '+G.blocks+'번</span>'+(G.joint?'<span>💞 합체 별빛 '+G.joint+'번</span>':'')+'</div><p>'+(G.blocks?'몸을 부풀릴 때 딱 막았구나! 최고야!':'몬스터가 볼을 부풀릴 때 누르면 장난을 막을 수 있어!')+'</p><div class="ar-go">'+(more?'<button class="y" data-a="again">'+(N?'또 같이 하기!':'한 판 더!')+'</button><button data-a="home">처음으로</button>':'<button class="y" data-a="out">또 만나요!</button>')+'</div><p class="sf">'+(TRY?'시험판이에요. ':more?'오늘 '+more+'판 더 할 수 있어요. ':SH().left().done?'오늘은 다섯 판 다 놀았어요. 내일 또 만나자! ':'문제를 맞히면 입장권이 또 생겨요. ')+'눈과 팔도 잠깐 쉬어요.</p></div>')}
/* ── 친구랑 둘이 ── N: {l:줄, host, on, me·fr(준비), lv, d·h(친구 힘·마음), pair} */
var N=null,typed='',AN=['🐰','🐻','🐱','🐶','🦊','🐼','🐯','🐸'];
function leave(){var n=N;N=null;scanOff();if(root)root.classList.remove('duo');if(n)n.l.close()}
function start(){if(!N)return begin();N.me=1;N.l.send({k:'r',v:1});lobby();both()}
function both(){if(N&&N.host&&N.me&&N.fr&&!G)begin()}
function back(a,t){return '<button data-a="'+a+'" style="background:#8a7fa8;box-shadow:0 5px 0 #5f5580;min-height:60px">'+t+'</button>'}
function gate(f){if(!W.JWParent)return;if(JWParent.ok())return f();JWParent.ask(function(v){if(v&&root)f()})}
function duoMenu(msg){leave();stopCam();ov('<div class="ar-card"><h2>👫 친구랑 둘이 하기</h2><p>'+(msg||'태블릿 두 대가 필요해요. 한 명이 초대하고, 한 명은 초대를 받아요.')+'</p><div class="ar-go" style="margin:18px 0"><button class="y" data-a="invite" style="min-height:120px">📣 내가 초대할래</button><button data-a="joinin" style="min-height:120px">💌 초대받았어</button></div><p class="sf">입장권은 한 명에 한 장씩 써요. 이름이나 카메라 화면은 친구에게 보내지 않아요.</p><div class="ar-go" style="margin-top:4px">'+back('home','뒤로')+back('paroff','부모님: 둘이 하기 끄기')+'</div></div>')}
function net(host,code){leave();var n={host:host,on:0,me:0,fr:0,lv:sel,d:1,h:3,mx:4},mine=function(f){return function(a){if(N===n&&root)f(a)}};
  var cb={code:mine(function(c){n.code=c;inviteCard(c)}),open:mine(function(){n.on=1;var c=+n.l.code,a=c%8,b=(a+1+Math.floor(c/8)%7)%8,s=stat();n.pair=AN[a]+AN[b];n.l.send({k:'hi',v:1,d:s.dmg,h:s.hearts,l:sel});SN.heal();lobby()}),msg:mine(function(o){try{recv(o)}catch(e){console.warn('duo',e)}}),close:mine(lost),
   fail:mine(function(w){N=null;duoMenu(w==='none'?'그 숫자로 기다리는 친구가 없어요. 숫자를 다시 봐 줘요!':w==='path'?'두 태블릿을 잇지 못했어요. 같은 와이파이에 있는지 봐 줘요!':w==='old'?'오래 기다려서 초대가 끝났어요. 다시 초대해 줘요!':'인터넷에 닿지 않아요. 와이파이를 확인하고 다시 해 봐요!')})};
  N=n;n.l=host?JWDuo.host(cb):JWDuo.join(code,cb);return n}
function invite(){net(true);ov('<div class="ar-card"><h2>📣 초대장을 만들고 있어요…</h2><div class="ar-go">'+back('duo','그만하기')+'</div></div>')}
function inviteCard(c){ov('<div class="ar-card"><h2>📣 친구에게 보여 줘요!</h2><div class="du-row"><div class="du-qr"></div><div><p style="margin:0">친구 태블릿의 「초대받았어」에서<br>QR을 찍거나 이 숫자를 눌러요.</p><div class="du-no">'+c.slice(0,3)+' '+c.slice(3)+'</div><p class="du-wait">🌙 친구를 기다리는 중…</p></div></div><div class="ar-go" style="margin-top:8px">'+back('duo','그만하기')+'</div></div>');try{$('.du-qr').appendChild(JWDuo.qr(JWDuo.url(c),420))}catch(e){$('.du-qr').remove()}}
function joinIn(){leave();stopCam();typed='';ov('<div class="ar-card"><h2>💌 친구 화면의 숫자를 눌러요</h2><div class="du-in"></div><div style="display:flex;justify-content:center"><div class="du-key">'+[1,2,3,4,5,6,7,8,9,0].map(function(i){return '<button data-n="'+i+'">'+i+'</button>'}).join('')+'</div></div><div class="ar-go"><button data-n="x" style="background:#8a7fa8;box-shadow:0 5px 0 #5f5580;min-height:60px">⌫ 지우기</button>'+(canScan()?'<button class="y" data-a="scan" style="min-height:60px">📷 QR 찍기</button>':'')+back('duo','뒤로')+'</div></div>');boxes()}
function boxes(){var e=$('.du-in');if(e)e.innerHTML=[0,1,2,3,4,5].map(function(i){return '<i class="'+(i===typed.length?'on':'')+'">'+(typed[i]||'')+'</i>'}).join('')}
function key(n){if(!$('.du-in')||typed.length>5)return;typed=n==='x'?typed.slice(0,-1):typed+n;SN.cnt(1);boxes();if(typed.length===6)setTimeout(function(){if(typed.length===6&&$('.du-in'))joinTo(typed)},250)}
function joinTo(c){if(!W.JWParent||!JWParent.ok())return gate(function(){joinTo(c)});scanOff();stopCam();net(false,c);ov('<div class="ar-card"><h2>🔎 친구를 찾고 있어요…</h2><p class="du-no">'+c.slice(0,3)+' '+c.slice(3)+'</p><div class="ar-go">'+back('joinin','그만하기')+'</div></div>')}
/* QR 찍기: 화면만 읽고 저장하지 않음. 지원하지 않는 기기는 버튼이 안 보임(기본 카메라로 찍어도 됨) */
var scT=0;function canScan(){return !!(W.BarcodeDetector&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)}
function scanOff(){clearTimeout(scT);var o=$('.ar-ov');if(o)o.classList.remove('scan')}
function scan(){var det;try{det=new BarcodeDetector({formats:['qr_code']})}catch(e){return}ov('<div class="ar-card"><p>📷 친구 화면의 QR을 네모 안에 맞춰요!</p><div class="ar-go">'+back('joinin','숫자로 할래')+'</div></div>');
  startCam().then(function(){if(!$('.ar-ov'))return;$('.ar-ov').classList.add('scan');(function f(){var v=$('video');if(!v||!stream||!$('.ar-ov').classList.contains('scan'))return;det.detect(v).then(function(a){var c='';a.forEach(function(q){c=c||JWDuo.read(q.rawValue||'')});if(c&&$('.ar-ov').classList.contains('scan')){SN.full();joinTo(c)}else scT=setTimeout(f,180)},function(){scT=setTimeout(f,400)})})()},function(e){if(root&&e&&e.name!=='late'){joinIn();say('📷 카메라를 쓸 수 없어요. 숫자로 해요!',2)}})}
function lobby(msg){if(!N||!N.on)return;cancelAnimationFrame(raf);G=null;$('.ar-st').innerHTML='';var c=$('canvas');c.getContext('2d').clearRect(0,0,c.width,c.height);hud(false);$('.ar-bossb').style.visibility='hidden';
  var l=SH()&&SH().left();if(l&&!l.can){intro();return}
  ov('<div class="ar-card"><div class="du-pair">'+N.pair+'</div><h2>친구랑 이어졌어요!</h2><p>'+(msg||'친구 화면에도 똑같은 그림이 있나요?')+'</p><div class="ar-lv">'+[1,2,3].map(function(i){return '<button data-lv="'+i+'" class="'+(i===N.lv?'on':'')+'">'+'⭐'.repeat(i)+' '+LV[i].n+'</button>'}).join('')+'</div>'+(N.host?'':'<p class="sf" style="margin:0">단계는 초대한 친구가 골라요.</p>')+
   (N.me?'<p class="du-wait">'+(N.fr?'시작해요!':'✅ 나는 준비 끝! 친구를 기다리는 중…')+'</p>':'<p class="'+(N.fr?'du-ok':'sf')+'">'+(N.fr?'✅ 친구는 준비됐어요! 나도 골라요.':'내 화면 배경을 고르면 준비 끝!')+'</p><div class="ar-go"><button data-a="cam">📷 우리 집에서 하기</button><button class="y" data-a="forest">🌲 숲에서 하기</button></div>')+
   '<div class="ar-go">'+back('home','그만하기')+'</div></div>')}
function lost(){N=null;root.classList.remove('duo');if(G&&!G.over){takeover();G.pause=true;G.chg=null;stopHum();ov('<div class="ar-card" style="width:min(620px,100%)"><h2>👋 친구와 떨어졌어요</h2><p>남은 몬스터는 혼자서도 할 수 있어요!</p><div class="ar-go"><button class="y" data-a="resume">이어서 하기</button><button data-a="home">그만하기</button></div></div>')}
  else if(G){var b=$('[data-a=again]');if(b)b.textContent='한 판 더!';say('👋 친구가 나갔어요',1.6)}else{stopCam();intro('👋 친구가 나갔어요. 또 초대해 봐요!')}}
/* 받은 쪽이 혼자 이어 갈 때: 남은 순서를 이어받음 */
function takeover(){if(G.left===undefined)return;G.L={n:G.L.n,k:G.L.k/1.75,max:G.L.max-1,w:G.L.w};var q=G.left?WAVE.slice(-G.left):[],d=q.length?G.q0-q[0][0]:0;G.q=q.map(function(x){return [x[0]+d,x[1],x[2],x[3]]});G.bt=G.t;G.left=undefined;G.ms.forEach(function(m){m.push=0;if(!m.def.boss){m.hp/=1.75;m.mx/=1.75}})}
function sayB(t,s){say(t,s);if(N&&N.host)N.l.send({k:'y',t:t,s:s})}
function wordM(m,t){word(m.x,m.y-m.h*.9,t);if(N&&N.host)N.l.send({k:'w',n:m.n,t:t})}
function find(n){for(var i=0;i<G.ms.length;i++)if(G.ms[i].n===n)return G.ms[i];return null}
function num(v,a,b){v=Number(v);return isFinite(v)?clamp(v,a,b):a}
var STS=['walk','ready','play','back','bye','leave'];
function snap(){var f=function(v){return Math.round(v*100)/100};N.l.send({k:'s',t:f(G.t),h:G.hearts,sc:G.score,c:G.combo,hp:G.help,lf:G.q.length,q0:G.q.length?f(G.q[0][0]):0,m:G.ms.map(function(m){return [m.n,m.id,m.lane,f(m.d),f(m.v),STS.indexOf(m.st),f(m.t),f(m.hp),f(m.mx)]})})}
/* 둘이 필살기를 1.3초 안에 같이 놓으면 합체 별빛 */
function joint(){if(Math.abs(G.big-G.fbig)>1.3)return;G.big=G.fbig=-9;G.joint++;joined();N.l.send({k:'j'})}
function joined(){for(var i=G.ps.length-1;i>=0;i--)if(G.ps[i].big){G.ps[i].duo=1;break}say('💞 합체 별빛!!',1.5);SN.win()}
function friendShot(o){if(!G||G.over||G.t<0||G.ps.length>30)return;var m=find(num(o.n,-1,1e6)),big=o.k==='F'&&o.b?true:false;if(m&&!alive(m))m=null;if(!m)m=closest();
  G.ps.push({m:m,x0:G.W*.1,y0:G.H*1.02,x:m?m.x:G.W*.5,y:m?m.y-m.h*.5:G.H*.45,t:0,T:big?.36:.22,bend:big?-.05*G.H:.07*G.H,tr:[],k:o.k==='F'?(big?3.5:2):1,big:big,far:1,dmg:N.d});G.idle=0;
  if(o.k==='F'){$('.ar-fr').classList.remove('on');G.frT=0;if(big){if(N.host)G.kings++;SN.king();G.fbig=G.t;if(N.host)joint()}}}
function recv(o){var n=N,m;switch(o.k){
  case 'hi':if(o.v!==1){N=null;n.l.close();return duoMenu('두 태블릿의 게임 버전이 달라요. 둘 다 새로고침해 줘요!')}n.d=num(o.d,1,3);n.h=num(o.h,3,6);if(!n.host){n.lv=Math.round(num(o.l,1,3));if(!G)lobby()}return;
  case 'l':if(!n.host&&!G){n.lv=Math.round(num(o.v,1,3));lobby()}return;
  case 'r':n.fr=o.v?1:0;if(o.v&&G&&G.over)return;if(!G)lobby();both();return;
  case 'b':if(n.host||G&&!G.over)return;n.lv=Math.round(num(o.l,1,3));n.mx=Math.round(num(o.h,3,7));begin();return;
  case 'f':case 'F':return friendShot(o);
  case 'c':if(G){$('.ar-fr').classList.add('on');G.frT=4;if(!G.over&&G.t>0)say('👫 친구가 모았어! 나도 꾹!',1.2)}return;
  case 'h':if(G&&!G.over){if(n.host){G.hearts=Math.min(G.max,G.hearts+2);hearts()}SN.heal();say('💗 친구가 물약을 썼어!',1.2)}return;
  case 'p':if(G&&!G.over&&!G.pause){G.pause=true;G.chg=null;stopHum();ov('<div class="ar-card" style="width:min(560px,100%)"><h2>⏸ 친구가 잠깐 쉬고 있어요</h2><p>친구가 「계속하기」를 누르면 다시 시작해요.</p><div class="ar-go">'+back('home','그만하기')+'</div></div>')}return;
  case 'g':if(G&&G.pause){if(D.hidden)n.l.send({k:'p'});else go(1)}return}
  if(n.host||!G)return;
  if(o.k==='s'&&!G.over)apply(o);
  else if(o.k==='y')say(String(o.t).slice(0,40),num(o.s,.5,3));
  else if(o.k==='w'){m=find(o.n);if(m)word(m.x,m.y-m.h*.9,String(o.t).slice(0,16))}
  else if(o.k==='j'){G.joint++;joined()}
  else if(o.k==='e'&&!G.over){G.over=true;G.stars=Math.round(num(o.s,1,3));G.tired=o.t?1:0;G.score=num(o.sc,0,9999);G.kills=num(o.kl,0,99);G.kings=num(o.kg,0,99);G.blocks=num(o.bl,0,99);G.joint=num(o.jo,0,99);end()}}
/* 받은 쪽 화면: 초대한 쪽이 보낸 상태에 맞춤 */
function apply(o){if(G.t<0||!Array.isArray(o.m))return;if(Math.abs(o.t-G.t)>.2)G.t=num(o.t,0,600);G.score=num(o.sc,0,9999);G.combo=num(o.c,0,999);G.help=num(o.hp,0,99);G.left=num(o.lf,0,WAVE.length);G.q0=num(o.q0,0,600);
  var h=num(o.h,0,7);if(h!==G.hearts&&!(G.hw>G.t)){if(h<G.hearts)ouch();G.hearts=h;hearts()}
  var on={};o.m.slice(0,12).forEach(function(a){if(!Object.prototype.hasOwnProperty.call(M,a[1]))return;var st=STS[a[5]];if(!st)return;on[a[0]]=1;var m=find(a[0]);
    if(!m){if(st==='bye'||st==='leave')return;m=spawn(a[1],num(a[2],-1,1),5);m.n=a[0];m.d=num(a[3],DE,9);if(m.def.boss){SN.boss();G.bt=G.t}}
    m.v=num(a[4],0,5);var d=num(a[3],.5,9);m.dd=d-m.d;m.mx=num(a[8],.1,999);var hp=num(a[7],0,999);if(hp!==m.hp){m.hp=hp;var z='scaleX('+clamp(hp/m.mx,0,1)+')';if(m.bar)m.bar.style.transform=z;if(m.def.boss)$('.ar-bossb i').style.transform=z}
    if(st!==m.st){m.st=st;m.t=num(a[6],0,9);if(st==='ready')SN.ready();else if(st==='bye'){G.kills++;SN.bye();burst(m.x,m.y-m.h*.5,20,m.def.c);word(m.x,m.y-m.h*.9,m.def.boss?'항복이야~!':['좋았어!','반짝!','멋져!'][G.kills%3])}}});
  G.ms.slice().forEach(function(m){if(!on[m.n]){if(m.st==='bye')burst(m.x,m.y-m.h*.5,12,m.def.c);drop(m)}})}
function gmon(m,dt){m.age+=dt;m.t+=dt;if(m.fl>0){m.fl-=dt;if(m.fl<=0)m.pic.classList.remove('fl')}if(m.hitT>0)m.hitT-=dt;m.sq=Math.max(0,m.sq-dt*5);
  if(m.st==='walk'&&m.hitT<=0)m.d=Math.max(DE,m.d-m.v*dt);if(m.dd){var k=m.dd*Math.min(1,dt*12);m.d+=k;m.dd-=k}
  var f=m.st==='ready'?2:m.st==='play'||m.st==='leave'?3:m.st==='bye'?5:Math.floor(m.age/.24)%2;if(m.hitT>0&&m.st!=='bye')f=4;frame(m,f);place(m)}
function ghit(m){m.sq=1;m.hitT=.26;m.fl=.08;m.pic.classList.add('fl');G.shake=calm?0:.5;SN.hit(G.combo);buzz(15);var cy=m.y-m.h*.5;burst(m.x,cy,8,m.def.c);ring(m.x,cy,m.h*.5)}
/* QR을 기본 카메라로 찍어 들어온 경우: 탐험가를 고르면 바로 친구에게 */
(function(){var c=W.JWDuo&&JWDuo.ok()&&JWDuo.read(location.search);if(!c)return;try{history.replaceState(null,'',location.pathname+location.search.replace(/([?&])join=\d{6}&?/,'$1').replace(/[?&]$/,'')+location.hash)}catch(e){}
  var n=0,t=setInterval(function(){if(++n>300)return clearInterval(t);if(D.hidden||root||D.getElementById('jwStory'))return;if(!TRY)try{if(!player||!SH())return;var r=D.getElementById('jq38ui').shadowRoot;if(!r.querySelector('[data-action=explore]'))return}catch(e){return}clearInterval(t);open();if(TRY||SH().left().can)joinTo(c)},700)})();
/* ── 들어가는 곳 ── 홈: 탐험 시작 아래 큰 카드 / 마을: 분수대 왼쪽 마법 문 */
var HC='.jwArCard{position:relative;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:4px;width:100%;min-height:90px;box-sizing:border-box;margin:0;padding:10px 18px;border:2px solid #f0c766;border-radius:16px;overflow:hidden;cursor:pointer;color:#fff;text-align:left;font:inherit;background:linear-gradient(90deg,#24104af2 0,#24104ab8 46%,#24104a22 78%),url("'+BASE+'ar/bg.webp'+V+'") center 58%/cover;touch-action:manipulation}.jwArCard b{font-size:23px;font-weight:900;line-height:1.2;text-shadow:0 2px 5px #000}.jwArCard span{font-size:15px;font-weight:700;text-shadow:0 1px 4px #000}.jwArCard i{position:absolute;bottom:2px;width:84px;height:84px;background-size:600% 100%;animation:jwArHop 1.5s ease-in-out infinite}.jwArCard i.a{right:96px;background-image:url("'+BASE+'ar/slime.webp'+V+'")}.jwArCard i.b{right:16px;bottom:8px;background-image:url("'+BASE+'ar/fire.webp'+V+'");animation-delay:.5s}.jwArCard:focus-visible{outline:4px solid #ffe27a}@keyframes jwArHop{50%{transform:translateY(-6px)}}@media(min-width:701px){#jw71ReviewLink{min-height:56px!important;height:56px!important;padding-top:4px!important;padding-bottom:4px!important;flex-direction:row!important;gap:10px!important}}@media(max-width:700px){.jwArCard{margin:8px 0}}@media(min-width:701px) and (max-height:790px) and (min-height:700px){.jwArCard{min-height:60px;padding:4px 16px}.jwArCard i{width:58px;height:58px}#jw71ReviewLink{min-height:42px!important;height:42px!important}#jw78HomeRecords{margin-left:140px!important}}@media(prefers-reduced-motion:reduce){.jwArCard i{animation:none}}';
function card(){var h=D.getElementById('jq38ui'),r=h&&h.shadowRoot,e=r&&r.querySelector('[data-action=explore].explore');if(!e||!SH())return;var c=r.querySelector('.jwArCard');
  if(!c){if(!r.getElementById('jwArHc')){var s=D.createElement('style');s.id='jwArHc';s.textContent=HC;r.appendChild(s)}c=D.createElement('button');c.type='button';c.className='jwArCard';c.setAttribute('aria-label','몬스터 숲');c.innerHTML='<b>🔮 몬스터 숲</b><span></span><i class="a"></i><i class="b"></i>';c.addEventListener('click',function(x){x.preventDefault();x.stopPropagation();open()});e.insertAdjacentElement('afterend',c)}
  var l=SH().left(),t=l.done?'오늘은 다 놀았어요. 내일 또 만나자!':'혼자서도, 친구랑 둘이도!',q=c.querySelector('span');if(q.textContent!==t)q.textContent=t}
function map(m){if(m.objects.some(function(o){return o.id==='b_arena'}))return m;m.assets.jw_gate={id:'jw_gate',name:'몬스터 숲',category:'Building',src:BASE+'ar/gate.webp?v=2',w:446,h:554,drawScale:.42,pivot:{x:.5,y:.955}};
  m.objects.push({id:'b_arena',name:'몬스터 숲',kind:'building',assetId:'jw_gate',layer:'building',x:548,y:478,collision:[],blocking:false,castShadow:false,entrance:{x:66,y:14},actionId:'arena',buildingId:'arena',opacity:1});return m}
if(!TRY){setInterval(function(){try{card()}catch(e){}},900);(function hook(n){try{var A=W.JWVillageGame&&JWVillageGame.ACTIONS;if(A){A.arena={label:'몬스터 숲',available:function(){return !!SH()},run:open};return}}catch(e){}if(n<60)setTimeout(function(){hook(n+1)},500)})(0)}
W.JWAR={_n:function(){return N},open:open,map:map,close:close,stat:stat,_g:function(){return G},_cam:function(){return stream}};
/* 시험판(?ar=1)에서만 어디서나 보이는 버튼. 평소에는 홈 카드·마을 문으로 들어감 */
if(TRY)D.addEventListener('DOMContentLoaded',function(){style();var b=D.createElement('button');b.id='jwArBtn';b.type='button';b.textContent='🔮 몬스터 놀이 (시험판)';b.onclick=open;D.body.appendChild(b)});
})(window);

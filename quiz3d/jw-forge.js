/* V236.67 마을 대장간 · 장신구 (독립 스크립트)
   - 탑 사냥의 마지막 대장이 구역 정수를 꼭 줌 → 마을 대장간에서 정수+재료로 반지·귀걸이·부적을 만듦(10구역 × 3 = 30개).
   - 실패 없음, 뽑기 없음. 겉모습은 안 바뀌고 구름 탑의 모험력만 오름. 같은 정수로 +5까지 강화.
   - 재료는 LabGearBridge.loadCraft/saveCraft로만 씀. 장신구·정수는 little_lab_forge_v1_<탐험가>에 따로 저장(백업에 들어감). 끄기: ?forge=0 */
(function(W){'use strict';
if(W.JWForge||/[?&]forge=0\b/.test(location.search))return;
var D=document;
var BASE=(function(){var s=D.currentScript&&D.currentScript.src;return s?s.replace(/[^\/]*$/,''):'./'})();
var ZN=['땅','불','물','바람','얼음','보석','빛','번개','달밤','별'];
var POW=[5,7,9,11,13,15,19,22,26,30],MAX=5,NEED=5;
/* 종류마다 재료가 같아 외우기 쉬움. 구역을 가르는 것은 정수 */
var T={ring:{n:'반지',c:{ore:20,gold:5}},ear:{n:'귀걸이',c:{crystal:10,feather:5}},amul:{n:'부적',c:{wood:15,cloth:15}}},TK=['ring','ear','amul'];
function who(){try{return player||''}catch(e){return ''}}
function num(v){v=Number(v);return isFinite(v)&&v>0?Math.floor(v):0}
var mk='',mem=null;
function st(){var p=who();if(!p)return null;var k='little_lab_forge_v1_'+encodeURIComponent(p);if(k===mk&&mem)return mem;var s=null;try{s=JSON.parse(localStorage.getItem(k)||'null')}catch(e){}
  s=s&&typeof s==='object'&&!Array.isArray(s)?s:{};var o=s.own&&typeof s.own==='object'?s.own:{},q=s.eq&&typeof s.eq==='object'?s.eq:{};s.ess=ZN.map(function(_,i){return num((s.ess||[])[i])});s.own={};s.eq={};
  TK.forEach(function(t){ZN.forEach(function(_,z){var id=t+z;if(o[id]!==undefined)s.own[id]=Math.min(MAX,num(o[id]))});if(s.own[q[t]]!==undefined&&String(q[t]).indexOf(t)===0)s.eq[t]=q[t]});mk=k;mem=s;return s}
function write(s){localStorage.setItem(mk,JSON.stringify(s))}
function ty(id){return String(id).slice(0,-1)}function zi(id){return +String(id).slice(-1)}
function name(id){return ZN[zi(id)]+'의 '+T[ty(id)].n}
function pow(id,lv){var b=POW[zi(id)];return b+Math.ceil(b*.1)*num(lv)}
function power(){var s=st(),n=0;if(s)TK.forEach(function(t){if(s.eq[t])n+=pow(s.eq[t],s.own[s.eq[t]])});return n}
function addEss(z,n){var s=st();if(!s||!(z>=0&&z<10))return;s.ess[z]+=num(n);write(s)}
/* 다음에 할 일(만들기 또는 강화)의 값 */
function cost(id){var s=st(),lv=s.own[id];return lv===undefined?{ess:NEED,mat:T[ty(id)].c}:lv<MAX?{ess:lv+2,mat:{}}:null}
function mats(){try{return LabGearBridge.loadCraft().materials}catch(e){return {}}}
function can(id){var c=cost(id),m=mats();return !!c&&st().ess[zi(id)]>=c.ess&&Object.keys(c.mat).every(function(k){return num(m[k])>=c.mat[k]})}
/* 만들기: 장신구를 먼저 저장하고 재료를 뺌. 재료 저장이 실패하면 장신구도 되돌림(재료만 사라지는 일 없음) */
function make(id){if(!T[ty(id)]||!can(id))return null;if(W.JW92Writer&&!JW92Writer.check())return null;var s=st(),c=cost(id),before=JSON.stringify(s),first=s.own[id]===undefined;
  s.ess[zi(id)]-=c.ess;s.own[id]=first?0:s.own[id]+1;var cur=s.eq[ty(id)];if(!cur||pow(id,s.own[id])>pow(cur,s.own[cur]))s.eq[ty(id)]=id;
  try{write(s);var ks=Object.keys(c.mat);if(ks.length){var k=LabGearBridge.loadCraft();k.materials=Object.assign({},k.materials);ks.forEach(function(x){k.materials[x]-=c.mat[x]});LabGearBridge.saveCraft(k)}}
  catch(e){console.warn('forge',e);mem=null;try{localStorage.setItem(mk,before)}catch(x){}return null}
  return {id:id,lv:s.own[id],first:first,worn:s.eq[ty(id)]===id}}
function wear(id){var s=st();if(s.own[id]===undefined)return false;s.eq[ty(id)]=id;write(s);return true}

/* ───── 화면 ───── */
var MT={wood:['🪵','마법 나무'],cloth:['🧵','별빛 천'],ore:['⛏️','은빛 광석'],crystal:['💎','마력 수정'],feather:['🪶','달빛 깃털'],gold:['🌟','황금 조각']};
function img(n,c){return '<img class="'+(c||'')+'" alt="" draggable="false" src="'+BASE+'forge/'+n+'.webp?v=1">'}
var CSS='#jwFg{position:fixed;inset:0;z-index:2147483591;background:#f3c588 url("'+BASE+'forge/room.webp?v=1") center 62%/cover no-repeat;color:#43261a;font-family:inherit;overflow:hidden;display:flex;flex-direction:column;user-select:none;-webkit-user-select:none;touch-action:manipulation}'+
'#jwFg *{box-sizing:border-box}#jwFg button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}#jwFg button:active{transform:translateY(3px)}#jwFg button:focus-visible{outline:4px solid #1f6feb;outline-offset:2px}'+
'#jwFg .fg-top{display:flex;align-items:center;gap:12px;padding:12px 14px;z-index:4}#jwFg .fg-b{min-height:60px;padding:0 20px;border-radius:20px;border:3px solid #7a4a25;background:#fff3d6;box-shadow:0 4px 0 #7a4a25;font-size:21px;font-weight:900;white-space:nowrap}'+
'#jwFg .fg-pw{margin-left:auto;background:#43261ae0;color:#ffe7ad;border-radius:18px;padding:10px 18px;font-size:20px;font-weight:900;white-space:nowrap}'+
'#jwFg .fg-tabs{display:flex;gap:10px}#jwFg .fg-tab{display:flex;align-items:center;gap:6px;min-height:60px;padding:0 16px 0 8px;border-radius:20px;border:3px solid #7a4a25;background:#e9cfa4;font-size:21px;font-weight:900}#jwFg .fg-tab img{width:48px;height:48px}#jwFg .fg-tab.on{background:#fff7df;box-shadow:0 0 0 4px #ffb92e}'+
'#jwFg .fg-mid{flex:1;min-height:0;position:relative;display:flex;align-items:stretch;justify-content:flex-end;padding:0 18px 10px}'+
'#jwFg .fg-bear{position:absolute;left:1%;bottom:0;height:86%;max-height:400px;pointer-events:none;filter:drop-shadow(0 8px 6px #0004)}'+
'#jwFg .fg-say{position:absolute;left:min(25%,300px);top:4px;max-width:27%;background:#fffdf4;border:3px solid #7a4a25;border-radius:22px;padding:12px 16px;font-size:20px;font-weight:800;line-height:1.35;z-index:3;word-break:keep-all}#jwFg .fg-say:after{content:"";position:absolute;left:-15px;bottom:20px;border:8px solid transparent;border-right-color:#7a4a25}'+
'#jwFg .fg-card{width:46%;max-width:620px;background:#fff7e3f5;border:4px solid #7a4a25;border-radius:28px;padding:12px 18px;display:flex;flex-direction:column;justify-content:center;gap:9px;box-shadow:0 8px 20px #0004;z-index:3}'+
'#jwFg .fg-hd{display:flex;align-items:center;gap:14px}#jwFg .fg-hd>img{width:116px;height:116px;background:radial-gradient(#fff,#ffe2a1 70%);border-radius:24px;padding:6px;flex:none}#jwFg h3{margin:0;font-size:28px;line-height:1.15}#jwFg h3 em{font-style:normal;color:#d1480f}'+
'#jwFg .fg-up{display:flex;align-items:center;gap:8px;font-size:21px;font-weight:900;margin-top:6px;flex-wrap:wrap}#jwFg .fg-up b{color:#1b7a3a;font-size:27px}'+
'#jwFg .fg-ms{display:flex;gap:10px}#jwFg .fg-m{flex:1 1 0;min-width:0;word-break:keep-all;min-height:84px;border-radius:18px;border:3px solid #d8b27a;background:#fff;display:flex;align-items:center;justify-content:center;gap:8px;padding:4px 8px;font-size:17px;font-weight:800;line-height:1.2}#jwFg .fg-m i{font-style:normal;font-size:34px}#jwFg .fg-m img{width:48px;height:48px}#jwFg .fg-m b{display:block;font-size:22px;white-space:nowrap}#jwFg .fg-m.ok{border-color:#3fa75c;background:#effbee}#jwFg .fg-m.ok b{color:#1b7a3a}#jwFg .fg-m.no b{color:#a5501a}'+
'#jwFg .fg-go{min-height:74px;border-radius:24px;border:4px solid #8a3c08;background:linear-gradient(#ffc04a,#ff8f1f);box-shadow:0 6px 0 #8a3c08;font-size:28px;font-weight:900;color:#3d1a02;flex:1;padding:0 12px}#jwFg .fg-go.find{background:linear-gradient(#cfe6ff,#8fc1f5);border-color:#275a8f;box-shadow:0 6px 0 #275a8f;color:#12304f;font-size:23px}#jwFg .fg-go.done{background:#e6dcc6;border-color:#b69e78;box-shadow:none;font-size:23px}#jwFg .fg-ac{display:flex;gap:10px;padding-bottom:6px}#jwFg .fg-wear{min-height:74px;border-radius:24px;border:4px solid #7a4a25;background:#fff3d6;box-shadow:0 6px 0 #7a4a25;font-size:22px;font-weight:900;padding:0 18px}'+
'#jwFg .fg-sh{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;padding:12px 14px 14px;background:linear-gradient(#8a5a33,#6d4224);border-top:5px solid #4e2d17;z-index:3}'+
'#jwFg .fg-c{position:relative;height:118px;border-radius:20px;border:3px solid #c79a63;background:#fff1d3;padding:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:17px;font-weight:900;line-height:1.1}#jwFg .fg-c>img{width:76px;height:76px;object-fit:contain}#jwFg .fg-c.own{background:#fff9e8}#jwFg .fg-c.can{border-color:#ffb92e;background:#fffbe0;box-shadow:0 0 0 3px #ffd466,0 0 18px #ffd466}#jwFg .fg-c.sel{border-color:#1f6feb;box-shadow:0 0 0 4px #1f6feb}#jwFg .fg-c:not(.own):not(.can)>img{opacity:.62}'+
'#jwFg .fg-dots{display:flex;gap:4px;margin-top:4px}#jwFg .fg-dots i{width:12px;height:12px;border-radius:50%;border:2px solid #9a6b3c;background:#fff}#jwFg .fg-dots i.f{background:#ff9d2b}#jwFg .fg-tag{position:absolute;right:6px;top:6px;border-radius:12px;padding:3px 8px;font-size:15px;background:#1b7a3a;color:#fff}#jwFg .fg-lv{position:absolute;left:6px;top:6px;border-radius:12px;padding:3px 8px;font-size:15px;background:#7a3cc0;color:#fff}'+
/* 첫 화면 */
'#jwFg .fg-two{position:absolute;right:3%;left:41%;top:50%;transform:translateY(-50%);display:flex;gap:20px}#jwFg .fg-big{flex:1;min-height:250px;border-radius:32px;border:5px solid #7a4a25;background:#fff7e3f2;box-shadow:0 9px 0 #7a4a25;font-size:27px;font-weight:900;padding:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}#jwFg .fg-big small{font-size:18px;font-weight:700;color:#73502f;word-break:keep-all}#jwFg .fg-big .pic{height:116px;display:flex;align-items:center;justify-content:center;font-size:88px;line-height:1}#jwFg .fg-big .pic img{width:104px;height:104px;margin:0 -12px}#jwFg.hi .fg-say{top:2%;left:38%;max-width:52%;font-size:25px}#jwFg.hi .fg-say:after{left:30px;bottom:-16px;border:8px solid transparent;border-top-color:#7a4a25}#jwFg.hi .fg-bear{left:1%;max-height:600px;height:88%}'+
/* 만드는 장면 */
'#jwFg .fg-sc{position:absolute;inset:0;z-index:6;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 52%,#0000 28%,#2a140899 90%),#f3c588 url("'+BASE+'forge/room.webp?v=1") center/cover no-repeat}#jwFg .fg-sc .fg-bear{left:4%;height:62%;max-height:470px}#jwFg .fg-an{position:absolute;left:50%;top:calc(58% - 66px);width:340px;height:340px;transform:translate(-50%,-50%);border:0;background:none;padding:0}#jwFg .fg-an:active{transform:translate(-50%,-50%)!important}#jwFg .fg-an:before{content:"";position:absolute;inset:12%;border-radius:50%;background:radial-gradient(#fff6c8,#ffb93cb0 45%,#ff7a1e00 70%);transform:scale(var(--h,.75));transition:transform .18s}#jwFg .fg-it{position:absolute;left:50%;top:50%;width:170px;height:170px;margin:-85px;filter:brightness(0) invert(62%) sepia(90%) saturate(900%) hue-rotate(345deg);transition:filter .5s,transform .3s}#jwFg .fg-an.done .fg-it{filter:none;transform:scale(1.35)}'+
'#jwFg .fg-mt{position:absolute;left:50%;top:50%;width:70px;height:70px;margin:-35px;font-size:54px;line-height:70px;text-align:center;animation:fgin .75s both cubic-bezier(.5,0,.6,1)}#jwFg .fg-mt img{width:70px;height:70px}@keyframes fgin{from{transform:translate(var(--x),var(--y)) scale(1.1)}70%{opacity:1}to{transform:translate(0,0) scale(.3);opacity:0}}'+
'#jwFg .fg-hm{position:absolute;left:62%;top:10%;font-size:92px;line-height:1;transform-origin:80% 90%;transform:rotate(18deg);pointer-events:none}#jwFg .fg-hm.hit{animation:fghit .32s}@keyframes fghit{35%{transform:rotate(-58deg) translate(-12px,26px)}}#jwFg .fg-sp{position:absolute;left:50%;top:50%;font-size:26px;pointer-events:none;animation:fgsp .6s both ease-out}@keyframes fgsp{to{transform:translate(var(--x),var(--y)) scale(.4);opacity:0}}'+
'#jwFg .fg-tx{position:absolute;left:0;right:0;top:5%;text-align:center;color:#fff3cf;font-size:36px;font-weight:900;text-shadow:0 3px 0 #43261a,0 0 12px #43261a;padding:0 12px;word-break:keep-all}#jwFg .fg-tx small{display:block;font-size:24px;margin-top:6px}#jwFg .fg-tx small b{color:#9cff9f;font-size:32px}#jwFg .fg-ft{position:absolute;left:0;right:0;bottom:5%;display:flex;gap:14px;justify-content:center;align-items:center}#jwFg .fg-ft .fg-go{flex:none;min-width:230px}#jwFg .fg-n{display:flex;gap:12px}#jwFg .fg-n i{width:24px;height:24px;border-radius:50%;border:3px solid #ffe7ad}#jwFg .fg-n i.f{background:#ffb92e}'+
'@media (max-width:900px){#jwFg .fg-tab{padding:0 12px 0 6px;font-size:19px}}@media (max-width:860px),(max-aspect-ratio:1/1){#jwFg .fg-top{flex-wrap:wrap}#jwFg .fg-mid{flex-direction:column;justify-content:flex-end;align-items:center}#jwFg .fg-card{width:100%;max-width:700px}#jwFg .fg-mid>.fg-bear{height:auto;width:34%;bottom:auto;top:0;max-height:38%}#jwFg .fg-say{left:38%;max-width:56%}#jwFg.hi .fg-two{left:5%;right:5%;top:auto;bottom:6%;transform:none}#jwFg.hi .fg-mid>.fg-bear{top:14%;left:30%;width:40%;max-height:none}#jwFg.hi .fg-say{left:10%;max-width:80%}#jwFg .fg-sc .fg-bear{left:0;width:30%;height:auto;bottom:9%}}'+
'@media (max-height:640px){#jwFg .fg-c{height:86px;font-size:14px}#jwFg .fg-c>img{width:50px;height:50px}#jwFg .fg-dots i{width:9px;height:9px}#jwFg .fg-hd>img{width:70px;height:70px}#jwFg .fg-m{min-height:54px}#jwFg .fg-go,#jwFg .fg-wear{min-height:56px}#jwFg .fg-top{padding:6px 12px}#jwFg .fg-card{gap:4px;padding:6px 14px}#jwFg h3{font-size:22px}}'+
'@media (prefers-reduced-motion:reduce){#jwFg .fg-sp{display:none}#jwFg .fg-mt,#jwFg .fg-hm.hit{animation-duration:.01s}}';
var box=null,cat='ring',sel='',T0=[],ac=null,busy=false,made=0;
function later(f,ms){var t=setTimeout(f,ms);T0.push(t);return t}
function clearT(){T0.forEach(clearTimeout);T0=[]}
function beep(a,t,v,gap){try{if(typeof muted!=='undefined'&&muted)return;ac=ac||new (W.AudioContext||W.webkitAudioContext)();var n=ac.currentTime;a.forEach(function(f,i){var o=ac.createOscillator(),g=ac.createGain(),s=n+i*(gap||.1);o.type=t||'triangle';o.frequency.value=f;g.gain.setValueAtTime(v||.08,s);g.gain.exponentialRampToValueAtTime(.001,s+.3);o.connect(g);g.connect(ac.destination);o.start(s);o.stop(s+.32)})}catch(e){}}
function clang(i){var b=[660,784,988][i]||988;beep([b],'triangle',.13);beep([b*2.76],'sine',.05)}
function q(s){return box&&box.querySelector(s)}
function shell(){if(!D.getElementById('jwFgCss')){var s=D.createElement('style');s.id='jwFgCss';s.textContent=CSS;D.head.appendChild(s)}if(!box){box=D.createElement('div');box.id='jwFg';box.setAttribute('role','dialog');box.setAttribute('aria-label','마을 대장간');box.addEventListener('click',tap);D.body.appendChild(box)}return box}
function inVil(){try{return !!(W.JWVillageGame&&JWVillageGame.isOpen)}catch(e){return false}}
function outB(){return '<button type="button" class="fg-b" data-a="out">⬅ '+(inVil()?'마을로':'나가기')+'</button>'}
function close(){clearT();busy=false;if(box){box.remove();box=null}}
function open(){if(!who())return;clearT();busy=false;shell();box.className='hi';
  box.innerHTML='<div class="fg-top">'+outB()+'</div><div class="fg-mid">'+img('bear0','fg-bear')+'<div class="fg-say">어서 와! 뭘 만들어 볼까?</div><div class="fg-two"><button type="button" class="fg-big" data-a="make"><span class="pic">'+img('ring1')+img('ear2')+img('amul9')+'</span>장신구 만들기<small>구름 탑에서 힘이 세져요</small></button><button type="button" class="fg-big" data-a="gear"><span class="pic">⚔️</span>장비 강화<small>내 장비를 더 튼튼하게</small></button></div></div>';beep([523,659],'triangle',.05)}
/* 처음 보여 줄 장신구: 지금 만들 수 있는 것 → 정수가 가장 많은 것 */
function pick(t){var s=st(),b=t+0,m=-1,i;for(i=9;i>=0;i--)if(can(t+i))return t+i;for(i=0;i<10;i++)if(s.ess[i]>m&&cost(t+i)){m=s.ess[i];b=t+i}return b}
function floors(z){return (z*10+1)+'~'+(z*10+10)+'층'}
function reach(z){try{return !W.JWTower||JWTower.state().floor>z*10}catch(e){return true}}
/* 정수를 어디서 얻는지. 아직 못 간 구역이면 먼저 깨야 할 층을 알려 줌 */
function where(z){return reach(z)?ZN[z]+'의 정수는<br>구름 탑 '+floors(z)+'<br>대장이 꼭 줘!':'구름 탑 '+(z*10+1)+'층을 깨면<br>'+ZN[z]+'의 정수를<br>모을 수 있어!'}
function mchip(ic,n,have,need,k){return '<button type="button" class="fg-m '+(have>=need?'ok':'no')+'" data-m="'+k+'">'+ic+'<span>'+n+'<b>'+Math.min(have,need)+'/'+need+'</b></span></button>'}
function view(msg){if(!box)return;box.className='';var s=st(),m=mats();if(!sel||ty(sel)!==cat)sel=pick(cat);var id=sel,z=zi(id),lv=s.own[id],own=lv!==undefined,c=cost(id),ok=can(id),worn=s.eq[cat]===id,h;
  h='<div class="fg-top">'+outB()+'<div class="fg-tabs">'+TK.map(function(t){return '<button type="button" class="fg-tab'+(t===cat?' on':'')+'" data-t="'+t+'" aria-pressed="'+(t===cat)+'">'+img(t+(t===cat?z:1))+T[t].n+'</button>'}).join('')+'</div><div class="fg-pw">💪 장신구 힘 +'+power()+'</div></div>';
  var say=msg||(!c?'더 강하게 할 게 없어.<br>최고야!':ok?(own?'더 강하게 해 줄까?':'재료가 다 모였어!<br>만들어 볼까?'):s.ess[z]<c.ess?where(z):'재료가 조금 모자라.<br>탑에서 모아 오자!');
  h+='<div class="fg-mid">'+img(ok?'bear0':'bear0','fg-bear')+'<div class="fg-say" aria-live="polite">'+say+'</div><div class="fg-card"><div class="fg-hd">'+img(id)+'<div><h3>'+name(id)+(own&&lv?' <em>+'+lv+'</em>':'')+'</h3><div class="fg-up">💪 힘 '+(c?(own?pow(id,lv)+' → ':'')+'<b>+'+pow(id,own?lv+1:0)+'</b>':'<b>+'+pow(id,lv)+'</b>')+'</div></div></div>';
  if(c){h+='<div class="fg-ms">'+mchip(img('ess'+z),ZN[z]+'의 정수',s.ess[z],c.ess,'e');Object.keys(c.mat).forEach(function(k){h+=mchip('<i>'+MT[k][0]+'</i>',MT[k][1],num(m[k]),c.mat[k],k)});h+='</div>'}
  h+='<div class="fg-ac">'+(own&&!worn?'<button type="button" class="fg-wear" data-a="wear">끼기</button>':'')+(!c?'<button type="button" class="fg-go done" disabled>⭐ 가장 강해요'+(worn?' · 끼고 있어요':'')+'</button>':ok?'<button type="button" class="fg-go" data-a="go">🔨 '+(own?'강하게 하기':'만들기')+'</button>':'<button type="button" class="fg-go find" data-a="find">☁️ 탑에 모으러 가기</button>')+'</div></div></div>';
  h+='<div class="fg-sh">';for(var i=0;i<10;i++){var k=cat+i,o=s.own[k],cc=cost(k),n=cc?Math.min(cc.ess,s.ess[i]):0,d='';if(cc)for(var j=0;j<cc.ess;j++)d+='<i class="'+(j<n?'f':'')+'"></i>';
    h+='<button type="button" class="fg-c'+(o!==undefined?' own':'')+(can(k)?' can':'')+(k===id?' sel':'')+'" data-i="'+k+'" aria-label="'+name(k)+'">'+(o?'<span class="fg-lv">+'+o+'</span>':'')+(s.eq[cat]===k?'<span class="fg-tag">✓ 낌</span>':'')+img(k)+name(k)+(cc?'<span class="fg-dots">'+d+'</span>':'<span>⭐</span>')+'</button>'}
  box.innerHTML=h+'</div>'}
/* 만드는 장면: 재료가 모임 → 모루를 세 번 톡 → 공개. 첫 망치질 때 만들어지고 저장됨. 안 누르면 대장장이가 대신 침 */
function scene(){if(busy||!can(sel))return;busy=true;var id=sel,c=cost(id),own=st().own[id]!==undefined,p0=power(),hits=0,res=null,el=D.createElement('div'),end=false;el.className='fg-sc';
  var ms=[img('ess'+zi(id))].concat(Object.keys(c.mat).map(function(k){return MT[k][0]})),pos=[[-260,-40],[230,-130],[260,60]];
  el.innerHTML=img('bear1','fg-bear')+'<div class="fg-tx">모루를 세 번 톡톡!</div><button type="button" class="fg-an" data-a="hit" aria-label="망치로 두드리기">'+img(id,'fg-it')+ms.map(function(x,i){return '<span class="fg-mt" style="--x:'+pos[i][0]+'px;--y:'+pos[i][1]+'px;animation-delay:'+i*.14+'s">'+x+'</span>'}).join('')+'<span class="fg-hm">🔨</span></button><div class="fg-ft"><button type="button" class="fg-b" data-a="stop">그만두기</button><div class="fg-n"><i></i><i></i><i></i></div>'+(made>0?'<button type="button" class="fg-b" data-a="fast">빨리 보기</button>':'')+'</div>';
  box.appendChild(el);ms.forEach(function(_,i){beep([420+i*90],'sine',.05)});var an=el.querySelector('.fg-an'),auto=later(hit,5000);
  function fail(){busy=false;el.remove();view('지금은 만들 수 없어.<br>잠시 뒤에 다시 해 봐!')}
  function craft(){if(res)return true;res=make(id);if(!res){fail();return false}made++;var x=el.querySelector('[data-a=stop]');if(x)x.remove();return true}
  function hit(){if(end||!box)return;if(!craft())return;clearTimeout(auto);var n=hits++;if(n>2)return;clang(n);an.style.setProperty('--h',[.95,1.15,1.4][n]);el.querySelectorAll('.fg-n i')[n].className='f';var h=el.querySelector('.fg-hm');h.classList.remove('hit');void h.offsetWidth;h.classList.add('hit');
    for(var i=0;i<[5,8,12][n];i++){var s=D.createElement('span'),a=Math.random()*6.28,r=90+Math.random()*110;s.className='fg-sp';s.textContent=i%3?'✦':'⭐';s.style.cssText='color:#ffe27a;--x:'+Math.cos(a)*r+'px;--y:'+Math.sin(a)*r+'px';an.appendChild(s);later(function(x){x.remove()}.bind(null,s),650)}
    if(hits>=3)later(show,480);else auto=later(hit,2600)}
  function show(){if(end||!box)return;end=true;clearTimeout(auto);var b=el.querySelector('.fg-bear');b.src=b.src.replace('bear1','bear2');an.classList.add('done');an.style.setProperty('--h',1.5);el.querySelector('.fg-hm').remove();beep([659,784,988,1319],'triangle',.09,.12);var p1=power();
    el.querySelector('.fg-tx').innerHTML=name(id)+(res.lv?' +'+res.lv:'')+(own?' 더 강해졌어!':' 완성!')+'<small>'+(p1>p0?'💪 장신구 힘 '+p0+' → <b>'+p1+'</b>':'지금 낀 것이 더 강해서 그대로 두었어')+'</small>';
    el.querySelector('.fg-ft').innerHTML='<button type="button" class="fg-go" data-a="ok">좋아!</button>'}
  scene.hit=hit;scene.fast=function(){if(!end&&craft())show()};scene.stop=function(){if(!res){clearT();busy=false;view()}}}
function toTower(z){close();var T1=W.JWTower;if(!T1)return;var f=0;try{f=T1.state().floor>=z*10+1?Math.min(T1.state().floor,z*10+10):0}catch(e){}T1.open(f)}
function tap(e){if(!box||!e.target.closest)return;var b=e.target.closest('button');if(!b){if(busy&&e.target.closest('.fg-sc'))scene.hit();return}var a=b.dataset.a;
  if(a==='hit')return scene.hit();if(a==='fast')return scene.fast();if(a==='stop')return scene.stop();if(a==='ok'){busy=false;clearT();return view()}if(busy)return;
  if(a==='out')return close();if(a==='make'){sel='';return view()}
  if(a==='gear'){try{LabGearBridge.openWorkshop('enhance');close()}catch(x){console.warn('forge',x)}return}
  if(a==='go')return scene();if(a==='wear'){if(W.JW92Writer&&!JW92Writer.check())return;wear(sel);beep([784],'triangle',.06);return view('좋았어!<br>'+name(sel)+' 끼기 완료!')}
  if(a==='find')return toTower(zi(sel));
  if(b.dataset.t){cat=b.dataset.t;sel='';beep([600],'sine',.04);return view()}if(b.dataset.i){sel=b.dataset.i;beep([660],'sine',.04);return view()}
  if(b.dataset.m){var k=b.dataset.m;view(k==='e'?where(zi(sel)):MT[k][1]+'?<br>탑에서 사냥하거나<br>상자를 열면 나와!')}}
/* 마을 대장간 건물에 연결: 들어가면 장신구 만들기와 장비 강화 중에 고름 */
(function hook(n){try{var A=W.JWVillageGame&&JWVillageGame.ACTIONS;if(A&&A.enhance){A.enhance.label='대장간';A.enhance.run=open;return}}catch(e){}if(n<60)setTimeout(function(){hook(n+1)},500)})(0);
W.JWForge={ZN:ZN,T:T,TK:TK,POW:POW,MAX:MAX,state:st,name:name,pow:pow,power:power,addEss:addEss,cost:cost,can:can,make:make,wear:wear,mats:mats,open:open,close:close};
})(window);

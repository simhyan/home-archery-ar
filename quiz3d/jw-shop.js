/* V236.71 별방울 상점 · 몬스터 숲 입장권 (독립 스크립트)
   - 별동전: 문제 1개 맞힐 때마다 1개. 상점을 처음 열 때 그동안 푼 문제만큼(최대 500) 감사 선물 1번.
   - 입장권: 날마다 무료 2장(쌓이지 않음) + 맞힌 문제 100개마다 1장 + 상점에서 별동전 100(하루 2장까지). 받은 표는 사라지지 않음. 하루 최대 5판.
   - 뽑기·실제 돈·기간 한정 없음. 장비·펫은 팔지 않음.
   - 저장: little_lab_shop_v1_<탐험가>(백업에 들어감). 문제 기록(little_lab_growth_v1_)은 읽기만 함. 끄기: ?shop=0 */
(function(W){'use strict';
if(W.JWShop||/[?&]shop=0\b/.test(location.search))return;
var D=document,BASE=(function(){var s=D.currentScript&&D.currentScript.src;return s?s.replace(/[^\/]*$/,''):'./'})();
var FREE=2,MAXPLAY=5,PER=100,GIFT=500,HOLD=9;
var ITEMS=[{k:'ticket',n:'놀이 입장권',p:100,d:'몬스터 놀이를 한 판 더!',max:2},{k:'potion',n:'하트 물약',p:30,d:'놀이에서 마음 두 칸이 차올라!'},{k:'glass',n:'조준 안경',p:40,d:'10초 동안 어디를 눌러도 맞아!'},{k:'dye',n:'옷장 물감',p:120,d:'내 옷장에서 새 색을 하나 열 수 있어!'}];
function who(){try{return player||''}catch(e){return ''}}
function gr(){try{return grade||''}catch(e){return ''}}
function num(v){v=Number(v);return isFinite(v)&&v>0?Math.floor(v):0}
function day(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function solved(g){try{return num((JSON.parse(localStorage.getItem('little_lab_growth_v1_'+encodeURIComponent(who())+'_'+encodeURIComponent(g))||'{}')||{}).correctCount)}catch(e){return 0}}
function key(){return 'little_lab_shop_v1_'+encodeURIComponent(who())}
/* 늘 저장된 것을 새로 읽음: 창을 두 개 열어도 덜 어긋남 */
function load(){if(!who())return null;var s=null;try{s=JSON.parse(localStorage.getItem(key())||'null')}catch(e){}s=s&&typeof s==='object'&&!Array.isArray(s)?s:{};
  var o={coin:num(s.coin),tk:num(s.tk),prog:num(s.prog)%PER,last:s.last&&typeof s.last==='object'&&!Array.isArray(s.last)?s.last:{},potion:num(s.potion),glass:num(s.glass),gift:num(s.gift),hello:s.hello?1:0,plays:num(s.plays),day:'',used:0,buy:0,news:num(s.news)};
  if(s.day===day()){o.day=s.day;o.used=num(s.used);o.buy=num(s.buy)}else o.day=day();return o}
function save(s){try{localStorage.setItem(key(),JSON.stringify(s));return true}catch(e){console.warn('shop',e);return false}}
/* 새로 맞힌 문제 → 별동전·입장권 */
function count(){var s=load(),g=gr();if(!s||!g)return null;var n=solved(g),first=s.last[g]===undefined,ch=false;
  if(!s.gift){s.gift=1+Math.min(GIFT,n);s.coin+=Math.min(GIFT,n);s.potion+=1;s.glass+=1;s.last[g]=n;ch=true}
  else if(first){s.last[g]=n;ch=true}
  else if(n!==num(s.last[g])){var d=n-num(s.last[g]);if(d>0){s.coin+=d;s.prog+=d;while(s.prog>=PER){s.prog-=PER;s.tk++;s.news++}}s.last[g]=n;ch=true}
  if(ch)save(s);return s}
function left(s){s=s||load();if(!s)return {free:0,own:0,can:0,done:false};var fr=Math.max(0,FREE-s.used),room=Math.max(0,MAXPLAY-s.used);return {free:fr,own:s.tk,can:Math.min(room,fr+s.tk),done:!room,used:s.used}}
function ok2(){return !W.JW92Writer||JW92Writer.check()}
/* 한 판 시작: 무료 표 먼저, 그다음 모아 둔 표 */
function play(){count();var s=load(),l=left(s);if(!s||l.can<1||!ok2())return false;if(s.used>=FREE)s.tk--;s.used++;s.plays++;return save(s)}
function use(k){var s=load();if(!s||(k!=='potion'&&k!=='glass')||s[k]<1||!ok2())return false;s[k]--;return save(s)}
/* 살 수 있는지: '' = 살 수 있음 */
function why(it,s){if(it.k==='ticket'&&s.buy>=it.max)return 'today';if(it.k==='dye'){var w=W.JWWardrobe;if(!w||!w.addDrop)return 'none';try{if(w.full()||Object.keys(w.colors).filter(function(c){return w.state().open.indexOf(c)<0}).length-2<=w.drops())return 'full'}catch(e){return 'none'}}
  if((it.k==='potion'||it.k==='glass')&&s[it.k]>=HOLD)return 'hold';return s.coin<it.p?'coin':''}
function buy(k){count();var s=load(),it=ITEMS.filter(function(x){return x.k===k})[0];if(!s||!it||why(it,s)||!ok2())return false;s.coin-=it.p;if(k==='ticket'){s.tk++;s.buy++}else if(k!=='dye')s[k]++;if(!save(s))return false;
  if(k==='dye'){try{JWWardrobe.addDrop(1)}catch(e){console.warn('shop',e);s.coin+=it.p;save(s);return false}}return true}

/* ───── 화면 ───── */
function img(n,c){return '<img class="'+(c||'')+'" alt="" draggable="false" src="'+(window.JWTOY||BASE)+'shop/'+n+'.webp?v=1">'}
var CSS='#jwSp{position:fixed;inset:0;z-index:2147483591;background:#f6d9a6 url("'+(window.JWTOY||BASE)+'shop/room.webp?v=1") center/cover no-repeat;color:#43261a;font-family:inherit;overflow:hidden;display:flex;flex-direction:column;user-select:none;-webkit-user-select:none;touch-action:manipulation}#jwSp *{box-sizing:border-box}#jwSp button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}#jwSp button:active{transform:translateY(3px)}#jwSp button:focus-visible{outline:4px solid #1f6feb;outline-offset:2px}'+
'#jwSp .s-top{display:flex;align-items:center;gap:12px;padding:12px 16px;z-index:4}#jwSp .s-b{min-height:60px;padding:0 20px;border-radius:20px;border:3px solid #7a4a25;background:#fff3d6;box-shadow:0 4px 0 #7a4a25;font-size:21px;font-weight:900;white-space:nowrap}#jwSp .s-tt{font-size:30px;font-weight:900;color:#5a3113;text-shadow:0 0 8px #fff,0 0 4px #fff}#jwSp .s-coin{margin-left:auto;display:flex;align-items:center;gap:8px;background:#43261ae8;color:#ffe7ad;border-radius:22px;padding:6px 20px 6px 8px;font-size:30px;font-weight:900}#jwSp .s-coin img{width:48px;height:48px}'+
'#jwSp .s-mid{flex:1;min-height:0;display:flex;gap:16px;padding:0 18px 16px}#jwSp .s-l{position:relative;flex:0 0 33%;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center}#jwSp .s-kp{height:min(58%,440px);max-width:100%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 8px 6px #0004)}#jwSp .s-say{width:100%;background:#fffdf4;border:3px solid #7a4a25;border-radius:24px;padding:14px 16px;font-size:23px;font-weight:800;line-height:1.35;margin-bottom:12px;word-break:keep-all;text-align:center;position:relative;min-height:92px;display:flex;align-items:center;justify-content:center}#jwSp .s-say:after{content:"";position:absolute;left:50%;bottom:-18px;border:8px solid transparent;border-top-color:#7a4a25}'+
'#jwSp .s-r{flex:1;min-width:0;display:flex;flex-direction:column;gap:12px}#jwSp .s-tk{display:flex;align-items:center;gap:12px;background:#4a2f80f0;color:#fff;border:3px solid #fff;border-radius:24px;padding:8px 10px 8px 14px;font-size:20px;font-weight:900;line-height:1.25}#jwSp .s-tk img{height:56px}#jwSp .s-tk .g{flex:1;min-width:0}#jwSp .s-bar{height:16px;border-radius:9px;background:#0005;overflow:hidden;margin-top:5px}#jwSp .s-bar i{display:block;height:100%;background:linear-gradient(90deg,#ffd45c,#ff9f3c)}#jwSp .s-wh{font-size:17px;text-align:center;color:#ffe7ad;padding:0 8px;white-space:nowrap}'+
'#jwSp .s-g{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:12px}#jwSp .s-c{position:relative;min-height:0;border-radius:26px;border:4px solid #c79a63;background:#fffaeaf5;display:flex;align-items:center;gap:8px;padding:8px 12px;text-align:left;box-shadow:0 5px 0 #a87a45}#jwSp .s-c>img{height:78%;max-height:150px;max-width:38%;object-fit:contain}#jwSp .s-c .g{flex:1;min-width:0}#jwSp .s-c b{display:block;font-size:24px;line-height:1.15;word-break:keep-all}#jwSp .s-c .p{display:flex;align-items:center;gap:5px;font-size:27px;font-weight:900;margin-top:5px}#jwSp .s-c .p img{width:34px;height:34px}#jwSp .s-c .h{font-size:17px;font-weight:800;color:#73502f}#jwSp .s-c .s-bar{background:#e8d6b4;height:14px}#jwSp .s-c.can{border-color:#3fa75c;background:#f6ffef}#jwSp .s-c .v{position:absolute;right:10px;top:8px;width:34px;height:34px;border-radius:50%;background:#2f9a50;color:#fff;font-size:22px;line-height:34px;text-align:center;font-weight:900}#jwSp .s-c.sel{box-shadow:0 0 0 6px #ffb92e}'+
'#jwSp .s-ov{position:absolute;inset:0;z-index:8;background:#2a1404a6;display:flex;align-items:center;justify-content:center;padding:14px}#jwSp .s-card{width:min(620px,100%);max-height:100%;overflow:auto;background:#fff9e8;border:5px solid #7a4a25;border-radius:32px;padding:18px 24px;text-align:center}#jwSp .s-card .i{height:min(170px,24vh)}#jwSp .s-card h3{margin:4px 0;font-size:32px}#jwSp .s-card p{margin:4px 0 10px;font-size:22px;font-weight:700;word-break:keep-all}#jwSp .s-cs{display:flex;flex-wrap:wrap;justify-content:center;gap:3px;margin:6px auto 12px;max-width:430px}#jwSp .s-cs img{width:36px;height:36px}#jwSp .s-cs b{font-size:34px;margin-left:8px}#jwSp .s-ac{display:flex;gap:14px}#jwSp .s-ac button{flex:1;min-height:76px;border-radius:24px;border:4px solid #7a4a25;background:#fff3d6;box-shadow:0 6px 0 #7a4a25;font-size:26px;font-weight:900}#jwSp .s-ac .y{background:linear-gradient(#8fe07f,#49b65c);border-color:#1f6b34;box-shadow:0 6px 0 #1f6b34;color:#0c3517}#jwSp .s-fly{animation:spfly .7s both}@keyframes spfly{0%{transform:scale(.4) rotate(-14deg)}60%{transform:scale(1.18) rotate(6deg)}100%{transform:none}}'+
'@media(max-height:640px){#jwSp .s-top{padding:6px 14px}#jwSp .s-b{min-height:50px}#jwSp .s-say{font-size:19px;min-height:66px;padding:8px 12px}#jwSp .s-c b{font-size:20px}#jwSp .s-c .p{font-size:22px;margin-top:2px}#jwSp .s-tk{font-size:17px}#jwSp .s-tk img{height:42px}#jwSp .s-pl{min-height:52px}}'+
'@media(max-width:1060px){#jwSp .s-tt{font-size:25px}#jwSp .s-c b{font-size:21px}#jwSp .s-say{font-size:20px}#jwSp .s-c .h{font-size:15px}}@media(max-aspect-ratio:1/1){#jwSp .s-mid{flex-direction:column}#jwSp .s-r{min-height:0}#jwSp .s-l{flex:0 0 24%;min-height:0;flex-direction:row-reverse;justify-content:center;align-items:center;gap:14px}#jwSp .s-kp{height:100%;max-width:38%}#jwSp .s-say{margin:0;width:auto;flex:1}#jwSp .s-say:after{display:none}#jwSp .s-c{flex-direction:column;justify-content:center;text-align:center}#jwSp .s-c>img{height:42%;max-width:70%}#jwSp .s-c .g{flex:none;width:100%}#jwSp .s-c .p{justify-content:center}}@media(max-width:620px){#jwSp .s-tt{display:none}#jwSp .s-tk{flex-wrap:wrap}}@media(prefers-reduced-motion:reduce){#jwSp .s-fly{animation:none}}';
var box=null,sel='',ac=null,talk='',timer=0;
function beep(a,v){try{if(typeof muted!=='undefined'&&muted)return;ac=ac||new (W.AudioContext||W.webkitAudioContext)();if(ac.state==='suspended')ac.resume();var n=ac.currentTime;a.forEach(function(f,i){var o=ac.createOscillator(),g=ac.createGain(),s=n+i*.1;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(v||.07,s);g.gain.exponentialRampToValueAtTime(.001,s+.3);o.connect(g);g.connect(ac.destination);o.start(s);o.stop(s+.32)})}catch(e){}}
function say(t){try{if(typeof muted!=='undefined'&&muted)return;var ss=W.speechSynthesis;if(!ss)return;ss.cancel();var u=new SpeechSynthesisUtterance(t.replace(/<[^>]*>/g,' '));u.lang='ko-KR';u.rate=.98;ss.speak(u)}catch(e){}}
function inVil(){try{return !!(W.JWVillageGame&&JWVillageGame.isOpen)}catch(e){return false}}
/* 받침에 맞는 말끝 */
function ob(w){var c=w.charCodeAt(w.length-1)-44032;return w+(c>=0&&c%28?'을':'를')}
function it(k){return ITEMS.filter(function(x){return x.k===k})[0]}
function close(){clearInterval(timer);try{W.speechSynthesis&&W.speechSynthesis.cancel()}catch(e){}if(box){box.remove();box=null}}
function open(){if(!who()||box)return;var s=count();if(!s)return;if(!D.getElementById('jwSpCss')){var c=D.createElement('style');c.id='jwSpCss';c.textContent=CSS;D.head.appendChild(c)}
  box=D.createElement('div');box.id='jwSp';box.setAttribute('role','dialog');box.setAttribute('aria-label','별방울 상점');box.addEventListener('click',tap);D.body.appendChild(box);sel='';beep([523,659,784]);
  if(!s.hello){s.hello=1;save(s);view(0);var g=s.gift-1;pop('<img class="i s-fly" alt="" src="'+(window.JWTOY||BASE)+'shop/coin.webp?v=1"><h3>나는 방울이야, 반가워!</h3><p>'+(g?'그동안 문제를 열심히 풀어 줘서 고마워!<br>별동전 '+g+'개와 ':'처음 온 선물이야!<br>')+'물약 하나, 안경 하나를 줄게.<br>문제를 맞히면 별동전이 또 생겨!</p><div class="s-ac"><button type="button" class="y" data-a="ok">고마워!</button></div>');
    say('나는 방울이야, 반가워! '+(g?'그동안 문제를 열심히 풀어 줘서 고마워! 별동전 '+g+'개와 ':'처음 온 선물이야! ')+'물약 하나, 안경 하나를 줄게. 문제를 맞히면 별동전이 또 생겨!')}
  else{var t=s.news?'문제를 많이 풀었네!<br>입장권 '+s.news+'장이 생겼어!':'어서 와!<br>천천히 구경해.';if(s.news){s.news=0;save(s)}view(s.news?2:0,t);say(t)}
  timer=setInterval(function(){if(box&&!who())close()},1000)}
function view(k,t){var s=load();if(!s||!box)return;talk=t||talk||'어서 와!<br>천천히 구경해.';var l=left(s);
  box.innerHTML='<div class="s-top"><button type="button" class="s-b" data-a="out">⬅ '+(inVil()?'마을로':'나가기')+'</button><div class="s-tt">별방울 상점</div><div class="s-coin" aria-label="별동전 '+s.coin+'개">'+img('coin')+s.coin.toLocaleString()+'</div></div><div class="s-mid"><div class="s-l"><div class="s-say" aria-live="polite"><span>'+talk+'</span></div>'+img('keep'+(k||0),'s-kp')+'</div><div class="s-r">'+
   '<div class="s-tk">'+img('ticket')+'<div class="g">'+(l.done?'오늘은 다섯 판 다 놀았어! 내일 또 만나자!':'오늘 무료 '+l.free+'장 · 모은 입장권 '+l.own+'장')+'<div class="s-bar"><i style="width:'+s.prog+'%"></i></div><span style="font-size:.86em">문제 '+(PER-s.prog)+'개 더 맞히면 입장권 한 장!</span></div>'+(W.JWAR?'<b class="s-wh">🔮 몬스터 숲에서<br>써요!</b>':'')+'</div>'+
   '<div class="s-g">'+ITEMS.map(function(x){var w=why(x,s),n=x.k==='ticket'?s.tk:x.k==='dye'?0:s[x.k];return '<button type="button" class="s-c'+(w?'':' can')+(sel===x.k?' sel':'')+'" data-i="'+x.k+'" aria-label="'+x.n+' 별동전 '+x.p+'개">'+img(x.k)+'<span class="g"><b>'+x.n+'</b>'+(n?'<span class="h">'+n+'개 있어요</span>':'')+'<span class="p">'+img('coin')+x.p+'</span>'+(w==='coin'?'<span class="s-bar" style="display:block"><i style="width:'+Math.round(s.coin/x.p*100)+'%"></i></span>':w==='today'?'<span class="h">내일 또 살 수 있어요</span>':w==='full'?'<span class="h">색을 다 모았어요!</span>':w==='hold'?'<span class="h">가방에 가득해요</span>':w?'<span class="h">준비 중이에요</span>':'')+'</span>'+(w?'':'<span class="v">✓</span>')+'</button>'}).join('')+'</div></div></div>'}
function pop(h){var o=box.querySelector('.s-ov');if(!o){o=D.createElement('div');o.className='s-ov';box.appendChild(o)}o.innerHTML='<div class="s-card">'+h+'</div>'}
function pick(k){var s=count(),x=it(k),w=why(x,s);sel=k;if(w){var t=w==='coin'?x.d+'<br>별동전 '+(x.p-s.coin)+'개만 더 모으자!':w==='today'?'입장권은 하루에 두 장까지야.<br>내일 또 만나!':w==='full'?'색을 벌써 다 모았구나!<br>정말 대단해!':w==='hold'?'가방에 가득해!<br>놀이에서 먼저 써 봐.':'이건 아직 준비 중이야.';view(1,t);say(t);beep([440,523],.05);return}
  view(1,x.d);var b=x.p/10,h='';for(var i=0;i<b;i++)h+=img('coin');pop(img(k,'i')+'<h3>'+x.n+'</h3><p>'+x.d+'</p><div class="s-cs">'+h+'<b>'+x.p+'</b></div><div class="s-ac"><button type="button" data-a="no">다음에</button><button type="button" class="y" data-a="buy">살래요!</button></div>');say(ob(x.n)+' 살까? 별동전 '+x.p+'개야.');beep([660],.05)}
function tap(e){var b=e.target.closest&&e.target.closest('button');if(!b||!box)return;var a=b.dataset.a;
  if(b.dataset.i)return pick(b.dataset.i);if(a==='out')return close();
  if(a==='ok'||a==='no'){sel='';talk='';view(0);try{W.speechSynthesis&&W.speechSynthesis.cancel()}catch(x){}return}
  if(a==='buy'){b.disabled=true;var x=it(sel),r=buy(sel);if(!r){sel='';view(1,'앗, 잠깐 쉬었다가<br>다시 눌러 줄래?');return}beep([659,784,988,1319],.09);var t=x.k==='dye'?'옷장에서 색을 골라 봐!':'가방에 쏙! 잘 골랐어!';view(2,t);pop(img(x.k,'i s-fly')+'<h3>'+ob(x.n)+' 샀어요!</h3><p>'+t+'</p><div class="s-ac"><button type="button" class="y" data-a="ok">좋아!</button></div>');say(t);return}}
/* 마을에 가게 놓기: 마을 지도를 펼칠 때 index.html에서 부름 */
function map(m){try{if(!m||m.mapId!=='village_sunny'||m.objects.some(function(o){return o.id==='b_shop'}))return m;
  m.assets.jw_shop={id:'jw_shop',name:'별방울 상점',category:'Building',src:(window.JWTOY||BASE)+'shop/stall.webp?v=3',w:417,h:505,drawScale:.42,pivot:{x:.5,y:.95}};
  m.objects.push({id:'b_shop',name:'별방울 상점',kind:'building',assetId:'jw_shop',layer:'building',x:1058,y:652,collision:[],blocking:false,castShadow:false,entrance:{x:-78,y:14},actionId:'shop',buildingId:'shop',opacity:1});if(W.JWAR&&JWAR.map)JWAR.map(m)}catch(e){console.warn('shop map',e)}return m}
(function hook(n){try{var A=W.JWVillageGame&&JWVillageGame.ACTIONS;if(A){A.shop={label:'별방울 상점',available:function(){return true},run:open};return}}catch(e){}if(n<60)setTimeout(function(){hook(n+1)},500)})(0);
D.addEventListener('DOMContentLoaded',function(){setInterval(function(){try{if(who())count()}catch(e){}},1500)});
W.JWShop={open:open,close:close,state:load,count:count,left:left,play:play,use:use,buy:buy,why:function(k){return why(it(k),load())},map:map,ITEMS:ITEMS};
})(window);

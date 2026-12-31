/* V236.61 오늘의 모험 + 첫 화면 꾸미기 (독립 스크립트, 게임 규칙·보상·재료는 건드리지 않음)
   오늘의 모험: 하루 작은 목표 3개(문제 20개 풀기 · 정답 N개 · 몬스터 2마리). 셋 다 하면 도장 1개 + 몬스터 스티커 1장.
     도장 7개마다 그날 스티커는 반짝 황금. 하루 빠져도 도장은 없어지지 않음(날짜 연속 아님).
     홈 오른쪽 아래 🌟 버튼(문제 10개 푼 뒤 보임, 셋 다 하면 다음 날까지 사라짐) → 목표·도장판·스티커북.
   읽는 곳: little_lab_growth_v1_(earned·correctCount), little_lab_v71_battle_(kills), JW71Assets(몬스터 그림) — 읽기만 함.
   저장: jw_daily_v1_<탐험가>_<학년>. 끄기: ?daily=0
   첫 화면: 탐험가 고르는 화면에 그림책 배경과 토리 소개. */
(function(){'use strict';
if(window.JWDaily||/[?&]daily=0\b/.test(location.search))return;
var D=document,W=window;
var BASE=(function(){var s=D.currentScript&&D.currentScript.src;return s?s.replace(/[^\/]*$/,''):'./'})();
function pk(){var p='',g='';try{p=player;g=grade}catch(e){}return p?encodeURIComponent(p)+'_'+encodeURIComponent(g):''}
function jget(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
function num(v){v=Number(v);return isFinite(v)&&v>0?Math.floor(v):0}
function info(){var k=pk(),g=jget('little_lab_growth_v1_'+k)||{},b=jget('little_lab_v71_battle_'+k)||{};return {n:num(g.earned),c:num(g.correctCount),k:num(b.kills)}}
function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function hash(s){var h=7;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h}
function goalsFor(day){var h=hash(day),c=[8,10,12][h%3];
  return [{kind:'n',need:20,t:'문제 20개 풀기',ic:'📚'},{kind:'c',need:c,t:'정답 '+c+'개 맞히기',ic:'⭐'},{kind:'k',need:2,t:'몬스터 2마리 물리치기',ic:'⚔️'}]}
function save(s){var k=pk();if(k&&s)try{localStorage.setItem('jw_daily_v1_'+k,JSON.stringify(s))}catch(e){}}
function st(){var k=pk();if(!k)return null;var s=jget('jw_daily_v1_'+k);if(!s||typeof s!=='object')s={stamps:0,stickers:[],gold:[]};
  s.stickers=s.stickers||[];s.gold=s.gold||[];s.stamps=num(s.stamps);
  var d=today();if(s.day!==d){var i=info();s.day=d;s.base=i;s.goals=goalsFor(d);s.done=[0,0,0];s.fin=0;save(s)}
  return s}
function prog(s,i){return s.goals.map(function(g){return Math.max(0,Math.min(g.need,(i[g.kind]||0)-(s.base[g.kind]||0)))})}

/* ── 스티커: 게임 몬스터 그림 ── */
function stickerList(){var A=W.JW71Assets,o=[];if(!A||!A.regions||!A.monsters)return o;
  A.regions.forEach(function(r,ri){(r.names||[]).forEach(function(nm,mi){var m=A.monsters[ri+'_'+mi];if(m&&m.idle)o.push({id:ri+'_'+mi,name:nm,src:m.idle,region:r.name})})});return o}
function nextSticker(s){var L=stickerList();for(var i=0;i<L.length;i++)if(s.stickers.indexOf(L[i].id)<0)return L[i];
  for(i=0;i<L.length;i++)if(s.gold.indexOf(L[i].id)<0)return L[i];return L[0]||null}

/* ── 화면 찾기 ── */
function roots(){var r=[D];D.querySelectorAll('*').forEach(function(e){if(e.shadowRoot)r.push(e.shadowRoot)});return r}
function vis(el){if(!el||!el.getClientRects().length)return false;var r=el.getBoundingClientRect();return r.width>4&&r.height>4}
function find(sel){var rs=roots();for(var i=0;i<rs.length;i++){var l=rs[i].querySelectorAll(sel);for(var j=0;j<l.length;j++)if(vis(l[j]))return l[j]}return null}
function busy(){return !!(D.getElementById('jwStory')||D.getElementById('jwgBub')||D.getElementById('jwdPanel')||D.getElementById('jwpPanel')||D.getElementById('jwSp')||D.getElementById('jwAr'))}

var CSS='#jwdBtn{position:fixed;right:max(18px,2vw);bottom:64px;z-index:2147482000;border:3px solid #c9963a;border-radius:20px;background:linear-gradient(#fff3c4,#ffd84a);color:#3a2410;box-shadow:0 5px 0 #7a5420,0 8px 18px #0006;font:900 clamp(16px,1.8vw,22px) "Malgun Gothic","Apple SD Gothic Neo",sans-serif;padding:.35em .9em;cursor:pointer;display:none}'+
'#jwdBtn:active{transform:translateY(3px);box-shadow:0 2px 0 #7a5420}#jwdBtn.all{background:linear-gradient(#c9f7c0,#6ad06a)}#jwdBtn i{font-style:normal;display:inline-block;margin-left:.3em;padding:0 .45em;border-radius:999px;background:#3a2410;color:#ffe9a8;font-size:.8em}'+
'#jwdPanel{position:fixed;inset:0;z-index:2147483200;background:#0a0614b3;display:flex;align-items:center;justify-content:center;font-family:"Malgun Gothic","Apple SD Gothic Neo",sans-serif;animation:jwdIn .25s ease-out}@keyframes jwdIn{from{opacity:0}}'+
'#jwdPanel .jd-card{position:relative;width:min(760px,94vw);max-height:92vh;overflow:auto;box-sizing:border-box;background:#fffaf0;border:5px solid #c9963a;border-radius:28px;box-shadow:0 8px 0 #7a5420,0 20px 50px #000a;padding:22px 26px;color:#3a2410}'+
'#jwdPanel h2{color:#3a2410;background:none;text-shadow:none;margin:0 0 12px;font-size:clamp(24px,3vw,34px);text-align:center}#jwdPanel .jd-x{position:absolute;right:12px;top:10px;border:3px solid #c9963a;background:#fff3c4;border-radius:14px;font:900 22px sans-serif;width:44px;height:44px;cursor:pointer;color:#3a2410}'+
'#jwdPanel .jd-g{display:flex;align-items:center;gap:12px;margin:8px 0;padding:10px 14px;border-radius:16px;background:#fff;border:2px solid #ead9b0;font-weight:900;font-size:clamp(17px,2vw,22px)}#jwdPanel .jd-g.jd-ok{background:#e9fbe3;border-color:#7ccf6a}'+
'#jwdPanel .jd-g .jd-ic{font-size:1.4em;width:1.6em;text-align:center}#jwdPanel .jd-g .jd-lb{flex:1}#jwdPanel .jd-bar{width:28%;height:16px;border-radius:999px;background:#eee2c8;overflow:hidden}#jwdPanel .jd-bar b{display:block;height:100%;background:linear-gradient(90deg,#ffd84a,#ff9f2a)}#jwdPanel .jd-g.jd-ok .jd-bar b{background:#5cc05c}#jwdPanel .jd-g .jd-nm{width:3.6em;text-align:right;font-size:.85em}'+
'#jwdPanel .jd-stamps{display:flex;justify-content:center;gap:10px;margin:16px 0 6px}#jwdPanel .jd-stamps span{width:clamp(38px,5vw,54px);height:clamp(38px,5vw,54px);border-radius:50%;border:3px dashed #c9963a;display:flex;align-items:center;justify-content:center;font-size:clamp(20px,2.6vw,30px);background:#fff}'+
'#jwdPanel .jd-stamps span.jd-on{border-style:solid;background:#ffe5e5;border-color:#e0566a}#jwdPanel .jd-stamps span.jd-last{border-color:#ffb52a;background:#fff3c4}'+
'#jwdPanel .jd-note{text-align:center;font-size:clamp(14px,1.6vw,18px);color:#7a5420;margin:4px 0 12px}'+
'#jwdPanel .jd-row{display:flex;gap:10px;justify-content:center}#jwdPanel .jd-bt{border:3px solid #c9963a;background:#fff3c4;border-radius:18px;box-shadow:0 4px 0 #7a5420;font:900 clamp(16px,1.9vw,22px) "Malgun Gothic",sans-serif;padding:.35em 1.1em;cursor:pointer;color:#3a2410}#jwdPanel .jd-bt.jd-y{background:linear-gradient(#ffe46a,#ffb52a)}'+
'#jwdPanel .jd-book{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px;margin:8px 0 14px}#jwdPanel .jd-sk{position:relative;border-radius:16px;background:#fff;border:2px solid #ead9b0;padding:6px 4px 4px;text-align:center;font-weight:900;font-size:13px}'+
'#jwdPanel .jd-sk img{width:100%;height:78px;object-fit:contain}#jwdPanel .jd-sk.jd-no img{filter:brightness(0) opacity(.18)}#jwdPanel .jd-sk.jd-no .jd-n{color:#c8b890}#jwdPanel .jd-sk.jd-au{border-color:#ffb52a;background:radial-gradient(#fff6c8,#ffe08a);box-shadow:0 0 14px #ffc94a}'+
'#jwdPanel .jd-sk.jd-au::after{content:"✨";position:absolute;right:4px;top:2px}#jwdPanel .jd-rg{grid-column:1/-1;font-weight:900;color:#7a5420;margin-top:6px}'+
'#jwdPanel .jd-yay{text-align:center}#jwdPanel .jd-yay .jd-tori{width:clamp(110px,14vw,160px)}#jwdPanel .jd-yay .jd-stamp{display:inline-block;font-size:clamp(60px,9vw,96px);animation:jwdStamp .6s cubic-bezier(.3,1.6,.5,1) both}@keyframes jwdStamp{from{transform:scale(3) rotate(-20deg);opacity:0}}'+
'#jwdPanel .jd-yay .jd-new{display:inline-block;margin:6px auto 10px;padding:10px 18px 6px;border-radius:22px;background:#fff;border:3px solid #c9963a;animation:jwdPop .6s .5s cubic-bezier(.3,1.6,.5,1) both}@keyframes jwdPop{from{transform:scale(.2);opacity:0}}'+
'#jwdPanel .jd-yay .jd-new.jd-au{background:radial-gradient(#fff6c8,#ffd86a);box-shadow:0 0 30px #ffc94a}#jwdPanel .jd-yay .jd-new img{width:clamp(120px,15vw,170px);height:clamp(120px,15vw,170px);object-fit:contain;display:block;margin:auto}'+
'#jwdToast{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483300;background:#fffaf0;border:3px solid #7ccf6a;border-radius:999px;box-shadow:0 5px 0 #3e8a3e,0 8px 20px #0007;padding:.35em 1.1em;font:900 clamp(16px,1.9vw,22px) "Malgun Gothic",sans-serif;color:#2c5a2c;white-space:nowrap;pointer-events:none;animation:jwdT 3s ease-in-out forwards}'+
'@keyframes jwdT{0%{opacity:0;transform:translate(-50%,-30px)}12%{opacity:1;transform:translate(-50%,0)}85%{opacity:1}100%{opacity:0}}';
function addCss(){if(!D.getElementById('jwdCss')){var s=D.createElement('style');s.id='jwdCss';s.textContent=CSS;D.head.appendChild(s)}}
function say(t){try{var ss=W.speechSynthesis;if(!ss)return;ss.cancel();var u=new SpeechSynthesisUtterance(t);u.lang='ko-KR';u.rate=.98;ss.speak(u)}catch(e){}}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

/* ── 창 ── */
function panel(html){close();addCss();var p=D.createElement('div');p.id='jwdPanel';p.innerHTML='<div class="jd-card"><button class="jd-x" aria-label="닫기">✕</button>'+html+'</div>';
  p.addEventListener('click',function(e){e.stopPropagation();var t=e.target;if(t===p||t.closest('.jd-x')||t.closest('[data-close]')){close();return}
    if(t.closest('[data-book]'))book();else if(t.closest('[data-goals]'))goals()});
  D.body.appendChild(p);return p}
function close(){var p=D.getElementById('jwdPanel');if(p)p.remove();try{W.speechSynthesis&&W.speechSynthesis.cancel()}catch(e){}}
function stampsHtml(s){var on=s.stamps%7;if(s.stamps>0&&on===0&&s.fin&&s.day===today())on=7;var h='';
  for(var i=0;i<7;i++)h+='<span class="'+(i<on?'jd-on':'')+(i===6?' jd-last':'')+'">'+(i<on?'💮':i===6?'🌟':'')+'</span>';return '<div class="jd-stamps">'+h+'</div>'}
function goals(){var s=st();if(!s)return;var p=prog(s,info()),n=p.filter(function(v,i){return v>=s.goals[i].need}).length;
  panel('<h2>🌟 오늘의 모험 <small style="font-size:.6em">'+n+'/3</small></h2>'+s.goals.map(function(g,i){var ok=p[i]>=g.need;
    return '<div class="jd-g'+(ok?' jd-ok':'')+'"><span class="jd-ic">'+(ok?'✅':g.ic)+'</span><span class="jd-lb">'+g.t+'</span><span class="jd-bar"><b style="width:'+Math.round(p[i]/g.need*100)+'%"></b></span><span class="jd-nm">'+p[i]+'/'+g.need+'</span></div>'}).join('')+
   stampsHtml(s)+'<div class="jd-note">셋 다 하면 도장 쾅! + 몬스터 스티커 1장 · 도장 7개마다 반짝 황금 스티커<br>하루 빠져도 괜찮아요. 도장은 없어지지 않아요.</div>'+
   '<div class="jd-row"><button class="jd-bt" data-book>📒 스티커북 ('+s.stickers.length+')</button><button class="jd-bt jd-y" data-close>좋아!</button></div>');
  say('오늘의 모험. '+s.goals.map(function(g,i){return g.t+(p[i]>=g.need?', 다 했어요':'')}).join('. '))}
function book(){var s=st();if(!s)return;var L=stickerList(),h='',rg='';
  L.forEach(function(x){if(x.region!==rg){rg=x.region;h+='<div class="jd-rg">'+esc(rg)+'</div>'}var got=s.stickers.indexOf(x.id)>=0,au=s.gold.indexOf(x.id)>=0;
    h+='<div class="jd-sk'+(got?'':' jd-no')+(au?' jd-au':'')+'"><img alt="" src="'+x.src+'"><div class="jd-n">'+(got?esc(x.name):'?')+'</div></div>'});
  panel('<h2>📒 몬스터 스티커북 <small style="font-size:.6em">'+s.stickers.length+'/'+L.length+'</small></h2><div class="jd-book">'+h+'</div><div class="jd-row"><button class="jd-bt" data-goals>🌟 오늘의 모험</button><button class="jd-bt jd-y" data-close>닫기</button></div>')}
function celebrate(s){var x=s.pend&&stickerList().filter(function(y){return y.id===s.pend.id})[0];var au=s.pend&&s.pend.gold;
  panel('<div class="jd-yay"><img class="jd-tori" alt="" src="'+(window.JWTOY||BASE)+'guide/tori_yay.webp"><h2>오늘의 모험 완료! <span class="jd-stamp">💮</span></h2>'+stampsHtml(s)+
   (x?'<div class="jd-note" style="margin-top:10px">'+(au?'도장 7개! 반짝 황금 스티커를 받았어요!':'새 스티커를 받았어요!')+'</div><div class="jd-new'+(au?' jd-au':'')+'"><img alt="" src="'+x.src+'"><b>'+esc(x.name)+'</b></div>':'')+
   '<div class="jd-row"><button class="jd-bt" data-book>📒 스티커북 보기</button><button class="jd-bt jd-y" data-close>좋아!</button></div></div>');
  say('오늘의 모험 완료! 도장 쾅! '+(x?(au?'반짝 황금 ':'새 ')+'스티커, '+x.name+'!':''));s.pend=null;save(s)}
function toast(t){addCss();var o=D.getElementById('jwdToast');if(o)o.remove();o=D.createElement('div');o.id='jwdToast';o.textContent=t;D.body.appendChild(o);setTimeout(function(){o.remove()},3100)}

/* ── 홈 버튼과 진행 확인 ── */
function btn(){var b=D.getElementById('jwdBtn');if(!b){addCss();b=D.createElement('button');b.id='jwdBtn';b.addEventListener('click',function(e){e.stopPropagation();goals()});D.body.appendChild(b)}return b}
function tick(){var k=pk(),home=k&&find('[data-action=explore].explore'),b=btn();
  if(!k){b.style.display='none';return}
  var s=st();if(!s)return;var i=info(),p=prog(s,i),ch=false;
  var got=[];s.goals.forEach(function(g,j){if(p[j]>=g.need&&!s.done[j]){s.done[j]=1;ch=true;got.push(g.t)}});
  var dn=s.done.filter(Boolean).length;if(got.length&&dn<3)toast('🌟 오늘의 모험: '+got.join(', ')+' 완료! ('+dn+'/3)');
  if(!s.fin&&s.done.every(Boolean)){s.fin=1;s.stamps++;var x=nextSticker(s),au=s.stamps%7===0;
    if(x){if(s.stickers.indexOf(x.id)<0)s.stickers.push(x.id);if(au&&s.gold.indexOf(x.id)<0)s.gold.push(x.id);s.pend={id:x.id,gold:au}}else s.pend={};ch=true;toast('🌟 오늘의 모험 3/3 완료! 홈에서 도장을 받아요')}
  if(ch)save(s);
  var show=!!home&&!s.fin&&(i.n>=10||s.stamps>0);/* 다 하면 그날은 사라짐 */b.style.display=show?'block':'none';
  if(show){var n=s.done.filter(Boolean).length,h=(s.fin?'🌟 오늘의 모험 완료':'🌟 오늘의 모험')+'<i>'+n+'/3</i>';if(b.innerHTML!==h)b.innerHTML=h;b.classList.toggle('all',!!s.fin)}
  if(home&&s.pend&&!busy())celebrate(s)}

/* ── 첫 화면 꾸미기 ── */
var FCSS=':host([data-jwf]){background:transparent!important}#login{position:relative}.jwfBan{display:flex;align-items:center;gap:14px;margin:0 0 14px;padding:12px 16px;border-radius:22px;background:linear-gradient(135deg,#fff8e1f2,#ffe9b8f2);border:3px solid #c9963a;box-shadow:0 5px 0 #7a5420;color:#3a2410;text-align:left}'+
'.jwfBan img{width:96px;flex:none;filter:drop-shadow(0 4px 4px #0005);animation:jwfHop 1.6s ease-in-out infinite}@keyframes jwfHop{50%{transform:translateY(-5px)}}'+
'.jwfBan b{display:block;font-size:21px;line-height:1.35;word-break:keep-all}.jwfBan small{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px;font-size:13px;font-weight:900}.jwfBan small span{padding:2px 9px;border-radius:999px;background:#fff;border:2px solid #e2c98a}';
var T3=!/[?&](skin|toy)=0/.test(location.search);var BG='html.jwFirst,html.jwFirst body,html.jwFirst #jq38ui{background:'+(T3?'linear-gradient(#ffffff20,#ffffff50)':'linear-gradient(#140c2299,#140c22cc)')+',url("'+BASE+(T3?'toy/z6.webp':'story/p1.webp')+'") center/cover fixed!important}';
function first(){var host=D.getElementById('jq38ui'),r=host&&host.shadowRoot,lg=r&&r.getElementById('login'),on=!!(lg&&vis(lg));
  D.documentElement.classList.toggle('jwFirst',on);var inner=host;
  [D.body,inner].forEach(function(el){if(!el)return;if(on){if(!el.hasAttribute('data-jwf')){el.setAttribute('data-jwf','1');el.style.setProperty('background',el===D.body?''+(T3?'linear-gradient(#ffffff20,#ffffff50)':'linear-gradient(#140c2299,#140c22cc)')+',url("'+BASE+(T3?'toy/z6.webp':'story/p1.webp')+'") center/cover fixed':'transparent','important')}}
    else if(el.hasAttribute('data-jwf')){el.removeAttribute('data-jwf');el.style.removeProperty('background')}});
  if(!on)return;
  if(!D.getElementById('jwfBg')){var s=D.createElement('style');s.id='jwfBg';s.textContent=BG;D.head.appendChild(s)}
  if(!r.getElementById('jwfCss')){var c=D.createElement('style');c.id='jwfCss';c.textContent=FCSS;r.appendChild(c)}
  var ct=r.getElementById('loginContent');if(ct&&!ct.querySelector('.jwfBan')){var d=D.createElement('div');d.className='jwfBan';
    d.innerHTML='<img alt="" src="'+(window.JWTOY||BASE)+'guide/tori_point.webp"><div><b>토리와 함께 새벽별 등불을 밝혀<br>잠든 아르누리를 깨워요!</b><small><span>📚 문제 풀기</span><span>⚔️ 몬스터 물리치기</span><span>🎁 보물·장비</span><span>📖 이야기</span></small></div>';
    ct.insertBefore(d,ct.firstChild)}}

setInterval(function(){try{first()}catch(e){}try{tick()}catch(e){}},600);
W.JWDaily={show:goals,book:book,state:st,reset:function(){var k=pk();if(k)try{localStorage.removeItem('jw_daily_v1_'+k)}catch(e){}}};
})();

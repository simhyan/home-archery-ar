/* V236.62 진급 선물 상자 (독립 스크립트, 게임 규칙·보상은 건드리지 않음)
   선물(천상+메카닉) 조건: ① 게임 안 진급(학습 기록의 "🎓 진급하기": 다음 학년 100문제 95%·과목별 90%) 한 번 이상 ② 푼 문제 10,000개 이상.
     그냥 "학년 변경"만 한 경우는 ①이 되지 않음(진급 기록 studyProgressV5.earned는 진급하기에서만 쌓임).
   조건 창은 홈에서 딱 한 번만(푼 문제 2,000개부터) 보여 주고, 다 채운 날 진급 시상식을 엶(천상 장비 8부위, JWCelestial.grant). 게임 안 진급은 했지만 10,000개 전이면 메달만. 점수에 매달리지 않게 버튼·숫자는 늘 띄우지 않음. 두 조건을 다 채운 날을 기록해 둠. 메카닉은 아직 만드는 중이라 시상식에서 '다음에'라고 알림.
   읽는 곳: little_lab_growth_v1_(earned·correctCount), little_lab_extra_v2_<탐험가>_<학년>.studyProgressV5.earned — 읽기만 함. 시상식에서 장비만 더함(신화는 그대로 남음).
   저장: jw_promo_v1_<탐험가>_<학년>(학년 변경 때 따라가지 않으므로 탐험가 이름 기준 jw_promo_v1_<탐험가>도 같이 씀). 끄기: ?promo=0 */
(function(){'use strict';
if(window.JWPromo||/[?&]promo=0\b/.test(location.search))return;
var D=document,W=window,GOAL=10000,SHOW=2000;
var BASE=(function(){var s=D.currentScript&&D.currentScript.src;return s?s.replace(/[^\/]*$/,''):'./'})();
function who(){var p='',g='';try{p=player;g=grade}catch(e){}return {p:p,g:g}}
function jget(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
function num(v){v=Number(v);return isFinite(v)&&v>0?Math.floor(v):0}
function info(){var w=who();if(!w.p)return null;var e=encodeURIComponent,gr=jget('little_lab_growth_v1_'+e(w.p)+'_'+e(w.g))||{},x=jget('little_lab_extra_v2_'+w.p+'_'+w.g)||{},sp=x.studyProgressV5||{};
  var n=num(gr.earned),c=num(gr.correctCount),earned=Array.isArray(sp.earned)?sp.earned:[];
  return {n:n,c:c,rate:n?c/n:0,promoted:earned.length>0,title:earned.length?earned[earned.length-1].title:''}}
function skey(){var w=who();return w.p?'jw_promo_v1_'+encodeURIComponent(w.p):''}
function st(){var k=skey();if(!k)return null;return jget(k)||{}}
function save(s){var k=skey();if(k)try{localStorage.setItem(k,JSON.stringify(s))}catch(e){}}
function roots(){var r=[D];D.querySelectorAll('*').forEach(function(e){if(e.shadowRoot)r.push(e.shadowRoot)});return r}
function vis(el){if(!el||!el.getClientRects().length)return false;var r=el.getBoundingClientRect();return r.width>4&&r.height>4}
function find(sel){var rs=roots();for(var i=0;i<rs.length;i++){var l=rs[i].querySelectorAll(sel);for(var j=0;j<l.length;j++)if(vis(l[j]))return l[j]}return null}
function fmt(n){return n.toLocaleString('ko-KR')}

var CSS='#jwpPanel{position:fixed;inset:0;z-index:2147483200;background:#0a0614b8;display:flex;align-items:center;justify-content:center;font-family:"Malgun Gothic","Apple SD Gothic Neo",sans-serif}'+
'#jwpPanel .jp-card{position:relative;width:min(720px,94vw);max-height:92vh;overflow:auto;box-sizing:border-box;background:#fdf7ff;border:5px solid #b07ad8;border-radius:28px;box-shadow:0 8px 0 #6a3d92,0 20px 50px #000a;padding:20px 26px;color:#3a1c58;text-align:center}'+
'#jwpPanel h2{color:#3a1c58;background:none;text-shadow:none;margin:0 0 6px;font-size:clamp(24px,3vw,34px)}#jwpPanel .jp-x{position:absolute;right:12px;top:10px;border:3px solid #b07ad8;background:#f3e4ff;border-radius:14px;font:900 22px sans-serif;width:44px;height:44px;cursor:pointer;color:#3a1c58}'+
'#jwpPanel .jp-box{font-size:clamp(70px,10vw,110px);line-height:1;margin:4px 0;filter:drop-shadow(0 0 18px #d8a8ff);animation:jpBob 2s ease-in-out infinite}@keyframes jpBob{50%{transform:translateY(-6px) rotate(-3deg)}}'+
'#jwpPanel .jp-hint{font-weight:900;font-size:clamp(15px,1.8vw,20px);color:#6a3d92;margin-bottom:10px}'+
'#jwpPanel .jp-c{display:flex;align-items:center;gap:12px;margin:8px 0;padding:10px 14px;border-radius:16px;background:#fff;border:2px solid #e4d2f4;font-weight:900;font-size:clamp(16px,1.9vw,21px);text-align:left}#jwpPanel .jp-c.jp-ok{background:#e9fbe3;border-color:#7ccf6a}'+
'#jwpPanel .jp-c .jp-i{font-size:1.4em;width:1.6em;text-align:center}#jwpPanel .jp-c .jp-l{flex:1}#jwpPanel .jp-c .jp-l small{display:block;font-size:.72em;color:#7a6a8a;margin-top:2px}#jwpPanel .jp-bar{width:30%;height:16px;border-radius:999px;background:#ece0f6;overflow:hidden}#jwpPanel .jp-bar b{display:block;height:100%;background:linear-gradient(90deg,#c79bf0,#8a4fd0)}#jwpPanel .jp-ok .jp-bar b{background:#5cc05c}'+
'#jwpPanel .jp-n{min-width:5.5em;text-align:right;font-size:.85em}#jwpPanel .jp-msg{margin:12px 0 10px;font-weight:900;font-size:clamp(16px,1.9vw,21px);color:#3a1c58}#jwpPanel .jp-bt{border:3px solid #b07ad8;background:linear-gradient(#f3e4ff,#d9b8f6);border-radius:18px;box-shadow:0 4px 0 #6a3d92;font:900 clamp(16px,1.9vw,22px) "Malgun Gothic",sans-serif;padding:.35em 1.3em;cursor:pointer;color:#3a1c58}'+
'#jwpPanel .jp-stage{background:linear-gradient(160deg,#fffdf4,#f3eaff 45%,#e2f4ff);border-color:#e6c25a;box-shadow:0 8px 0 #a8822a,0 20px 50px #000a;width:min(860px,94vw)}#jwpPanel .jp-open{border:0;background:none;font-size:clamp(100px,20vh,190px);line-height:1.1;cursor:pointer;filter:drop-shadow(0 0 22px #ffe08a);animation:jpBob 1.4s ease-in-out infinite;padding:0 20px}#jwpPanel .jp-pop{animation:jpPop .9s ease-in both}@keyframes jpPop{40%{transform:scale(1.25) rotate(8deg)}60%{transform:scale(1.3) rotate(-8deg)}100%{transform:scale(1.9);opacity:0}}'+
'#jwpPanel .jp-row{display:flex;align-items:center;justify-content:center;gap:18px}#jwpPanel .jp-hero{flex:0 0 auto;height:min(50vh,430px);aspect-ratio:3/4;border-radius:22px;background:radial-gradient(circle at 50% 40%,#5a6fae,#26305c)}#jwpPanel .jp-hero>div{height:100%!important}#jwpPanel .jp-hero button{display:none}#jwpPanel .jp-side{flex:1;min-width:0}'+
'#jwpPanel .jp-gifts{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-width:360px;margin:0 auto}#jwpPanel .jp-gifts img{width:100%;box-sizing:border-box;padding:4px;border-radius:14px;background:#38457a;border:2px solid #bfe0ff}#jwpPanel .jp-later{display:block;font-weight:700;font-size:15px;color:#6a5a80}'+
'#jwpPanel .jp-two{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:12px}#jwpPanel .jp-main{background:linear-gradient(#fff3bf,#ffd75e);border-color:#d9a92a;box-shadow:0 4px 0 #a8822a}@media(max-width:620px){#jwpPanel .jp-row{flex-direction:column;gap:8px}#jwpPanel .jp-hero{height:34vh}#jwpPanel .jp-gifts{max-width:300px}#jwpPanel .jp-msg{margin:8px 0 6px}}';
function addCss(){if(!D.getElementById('jwpCss')){var s=D.createElement('style');s.id='jwpCss';s.textContent=CSS;D.head.appendChild(s)}}
function say(t){try{var ss=W.speechSynthesis;if(!ss)return;ss.cancel();var u=new SpeechSynthesisUtterance(t);u.lang='ko-KR';u.rate=.98;ss.speak(u)}catch(e){}}
function close(){var p=D.getElementById('jwpPanel');if(p)p.remove();try{W.speechSynthesis&&W.speechSynthesis.cancel()}catch(e){}}
function state(i){var a=i.promoted,b=i.n>=GOAL;return {a:a,b:b,all:a&&b}}
function show(){var i=info();if(!i)return;var q=state(i),s=st()||{};close();addCss();
  function row(ok,ic,label,sub,pct,nt){return '<div class="jp-c'+(ok?' jp-ok':'')+'"><span class="jp-i">'+(ok?'✅':ic)+'</span><span class="jp-l">'+label+(sub?'<small>'+sub+'</small>':'')+'</span>'+(pct!=null?'<span class="jp-bar"><b style="width:'+pct+'%"></b></span>':'')+'<span class="jp-n">'+nt+'</span></div>'}
  var msg,voice,medal=q.a&&!q.b;
  if(q.all){ceremony();return}
  if(medal){msg='🎓 진급 축하해요! 메달을 받았어요. 즐겁게 문제를 풀다 보면 선물 상자가 열려요.';voice='진급 축하해요! 메달을 받았어요. 즐겁게 문제를 풀다 보면 선물 상자가 열려요.'}
  else if(!q.b){msg='서두르지 않아도 돼요. 다 채우면 토리가 알려 줄게요!';voice=msg}
  else {msg='거의 다 왔어요! 학습 기록에서 진급 조건을 채우고 진급하면 열려요.';voice=msg}
  var p=D.createElement('div');p.id='jwpPanel';
  p.innerHTML='<div class="jp-card"><button class="jp-x" aria-label="닫기">✕</button><h2>'+(medal?'🏅 진급 메달':'🎁 진급 선물 상자')+'</h2><div class="jp-box">'+(medal?'🏅':'🎁')+'</div>'+
   '<div class="jp-hint">'+(q.a?'✨ 하늘빛 날개 장비가 들어 있어요!':'🤫 깜짝 선물이 들어 있어요!')+'<br>열심히 공부해서 진급한 탐험가만 열 수 있어요.</div>'+
   row(q.b,'📚','문제 10,000개 풀기','',Math.min(100,Math.round(i.n/GOAL*100)),q.b?'다 했어요':'')+
   row(q.a,'🎓','게임 안에서 진급하기','학습 기록의 진급 시험(정답률 95%)을 통과하고 「진급하기」',null,q.a?(i.title||'진급 완료'):'아직')+
   '<div class="jp-msg">'+msg+'</div><button class="jp-bt" data-close>좋아!</button></div>';
  p.addEventListener('click',function(e){e.stopPropagation();if(e.target===p||e.target.closest('.jp-x')||e.target.closest('[data-close]'))close()});
  D.body.appendChild(p);if(medal){s.medal=1;save(s)}say((medal?'':'진급 선물 상자. ')+voice)}
/* ── 진급 시상식: 상자 열기 → 천상 장비를 입은 모습 → 입기/나중에 ── */
var C6={head:'head6',neck:'neck6',wrist:'wrist6',gloves:'gloves6',boots:'boots6',outfit:'outfit6',back:'back6',weapon:'weapon6'};
function cel(){return W.JWCelestial||null}
function got(){var g;try{g=W.LabGearBridge.load()}catch(e){return false}var c=cel();return !!c&&c.slots.every(function(s){return (g.owned||[]).indexOf(s+'6')>=0})}
function heroHtml(){try{var i=W.LabGearBridge.character().index,r=i===5?W.JWChibiRoom:i===0?W.JWKnightRoom:i===1||i===4?W.JWChibi4Room:null;return r&&cel().loaded()?r.html(C6,'preview'):''}catch(e){return ''}}
function gifts(){var c=cel();return '<div class="jp-gifts">'+c.slots.map(function(s){return '<img alt="" src="'+c.icon(s+'6')+'">'}).join('')+'</div>'}
function ceremony(){var c=cel();if(!c)return;close();addCss();c.load();var p=D.createElement('div'),i=info()||{};p.id='jwpPanel';p.className='jp-cer';p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');p.setAttribute('aria-label','진급 시상식');
  p.innerHTML='<div class="jp-card jp-stage"><h2>🎓 진급 시상식</h2><button type="button" class="jp-open" aria-label="선물 상자 열기">🎁</button><div class="jp-msg">진급도 하고, 문제도 정말 많이 풀었어요!<br>선물 상자를 눌러 보세요!</div></div>';
  p.addEventListener('click',function(e){e.stopPropagation();var b=e.target.closest('button');if(!b)return;
    if(b.classList.contains('jp-open')){b.disabled=true;b.classList.add('jp-pop');say('짜잔!');c.sparkle();Promise.race([c.load(),new Promise(function(r){setTimeout(r,6000)})]).then(function(){setTimeout(function(){if(D.body.contains(p))reveal(p)},700)});return}
    if(b.dataset.wear!==undefined){var ok=false;try{ok=c.grant(b.dataset.wear==='1')}catch(x){console.warn(x)}
      if(!ok){p.querySelector('.jp-msg').textContent='앗, 저장이 안 됐어요. 다시 눌러 주세요!';return}
      var s=st()||{};s.given=Date.now();s.told=1;save(s);close();c.sparkle();try{if(typeof W.menu==='function')W.menu()}catch(x){}}});
  D.body.appendChild(p);say('진급 시상식! 진급도 하고, 문제도 정말 많이 풀었어요. 선물 상자를 눌러 보세요!')}
function reveal(p){var h=heroHtml();p.querySelector('.jp-card').innerHTML='<h2>✨ 천상 장비를 받았어요!</h2><div class="jp-row">'+(h?'<div class="jp-hero">'+h+'</div>':'')+'<div class="jp-side">'+gifts()+'<div class="jp-msg">하늘빛 오로라 장비 여덟 개예요.<br>신화 장비도 그대로 가지고 있어요!</div><small class="jp-later">🤖 로봇 장비는 만드는 중이에요. 다 되면 토리가 알려 줄게요.</small></div></div><div class="jp-two"><button type="button" class="jp-bt jp-main" data-wear="1">✨ 바로 입어 볼래!</button><button type="button" class="jp-bt" data-wear="0">나중에 입을래</button></div>';
  cel().sparkle();say('천상 장비를 받았어요! 하늘빛 오로라 장비 여덟 개예요. 바로 입어 볼까요?')}
/* 홈에서 한 번만: seen=조건을 보여 줌, told=다 채운 것을 알려 줌 */
function busy(){return ['jwStory','jwgBub','jwdPanel','jwpPanel','jwSp','jwAr'].some(function(x){return D.getElementById(x)})}
function tick(){var i=info();if(!i)return;var q=state(i),s=st()||{};if(q.all&&!s.readyAt){s.readyAt=Date.now();s.at={n:i.n,c:i.c,title:i.title};save(s)}
  /* 시상식은 받을 때까지(닫거나 껐다 켜도) 홈에서 다시 열림. 이미 받은 탐험가가 다른 학년 기록으로 옮겼는데 장비가 없으면 조용히 채워 줌 */
  if(q.all||s.given){if(!cel()||got())return;if(busy()||!find('[data-action=explore].explore'))return;if(s.given)cel().grant(false);else ceremony();return}
  if(q.a?s.medal:s.seen||i.n<SHOW)return;if(busy()||!find('[data-action=explore].explore'))return;s.seen=1;save(s);show()}
setInterval(function(){try{tick()}catch(e){}},700);
W.JWPromo={show:show,ceremony:ceremony,info:info,state:st};
})();

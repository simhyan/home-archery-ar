/* V236.60 토리 길잡이 + 차례로 열리는 메뉴 (독립 스크립트, 게임 규칙·보상은 건드리지 않음)
   - 새 탐험가에게만 적용(처음 볼 때 푼 문제 0개). 이미 하던 탐험가는 아무것도 잠그지 않고 안내도 안 띄움.
   - 길잡이: 탐험 시작 → 🚀 탐험시작 → 첫 문제 → (10문제 뒤) 아이템 가방 → (상자 생기면) 보물상자. 가리키는 곳만 밝게, 다른 곳도 눌러도 됨.
   - 차례로 열림(푼 문제 수): 영웅 장비실 10 · 마을 20 · 제작 공방 30 · 도안 공방 50 · 용해 공방 80. 열리면 토리가 축하.
     탐험·오답 노트·보스·가방·보물상자·동행 펫·설정·도움말은 처음부터 열림.
   읽는 곳: little_lab_growth_v1_(earned), little_lab_chests_v1_(chests), little_lab_v71_battle_(kills) — 읽기만 함.
   저장: jw_guide_v1_<탐험가>_<학년>. 끄기: ?guide=0 · 다시 처음부터: JWGuide.reset() */
(function(){'use strict';
if(window.JWGuide||/[?&]guide=0\b/.test(location.search))return;
var D=document,W=window;
var BASE=(function(){var s=D.currentScript&&D.currentScript.src;return s?s.replace(/[^\/]*$/,''):'./'})();
var LOCKS=[
 {id:'gear',sel:'[data-action=gear]',need:10,name:'영웅 장비실',t:'영웅 장비실이 열렸어! 멋진 장비를 입어 볼 수 있어.'},
 {id:'craft',sel:'[data-action=craft]',need:30,name:'제작 공방',t:'제작 공방이 열렸어! 모은 재료로 장비를 만들 수 있어.'},
 {id:'blueprints',sel:'[data-action=blueprints]',need:50,name:'도안 공방',t:'도안 공방이 열렸어! 새 장비의 도안을 만들 수 있어.'},
 {id:'salvage',sel:'[data-action=salvage]',need:80,name:'용해 공방',t:'용해 공방이 열렸어! 필요 없는 장비를 녹여서 재료로 바꿀 수 있어.'}];
function pk(){var p='',g='';try{p=player;g=grade}catch(e){}return p?encodeURIComponent(p)+'_'+encodeURIComponent(g):''}
function jget(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
function num(v){v=Number(v);return isFinite(v)&&v>0?v:0}
function info(){var k=pk(),g=jget('little_lab_growth_v1_'+k)||{},c=jget('little_lab_chests_v1_'+k)||{},b=jget('little_lab_v71_battle_'+k)||{};
  return {n:num(g.earned),chests:num(c.chests),kills:num(b.kills)}}
function st(){var k=pk();if(!k)return null;var s=jget('jw_guide_v1_'+k);
  if(!s||typeof s!=='object'){var i=info();s={v:1,fresh:i.n===0&&i.chests===0&&i.kills===0,done:{},open:{}};save(s)}
  s.done=s.done||{};s.open=s.open||{};return s}
function save(s){var k=pk();if(k&&s)try{localStorage.setItem('jw_guide_v1_'+k,JSON.stringify(s))}catch(e){}}

/* ── 화면 안 요소 찾기(그림자 영역 포함) ── */
function roots(){var r=[D];D.querySelectorAll('*').forEach(function(e){if(e.shadowRoot)r.push(e.shadowRoot)});return r}
function vis(el){if(!el||!el.getClientRects().length)return false;var r=el.getBoundingClientRect();return r.width>4&&r.height>4&&r.bottom>0&&r.top<innerHeight}
function find(sel){var rs=roots();for(var i=0;i<rs.length;i++){var l=rs[i].querySelectorAll(sel);for(var j=0;j<l.length;j++)if(vis(l[j]))return l[j]}return null}
function home(){return find('[data-action=explore].explore')}
function busyStory(){return !!D.getElementById('jwStory')}

/* ── 모양 ── */
var CSS='.jwgLock{position:relative!important;filter:grayscale(.9) brightness(.8);opacity:.75}'+
'.jwgLock>*{opacity:.6}.jwgLock>.jwgBadge{opacity:1}'+
'.jwgBadge{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:3;white-space:nowrap;padding:.25em .7em;border-radius:999px;background:#2a2238f0;color:#ffe9a8;border:2px solid #c9963a;font:900 14px "Malgun Gothic",sans-serif;pointer-events:none;filter:none}'+
'.jwgNew{animation:jwgNew 1.2s ease-in-out 4}@keyframes jwgNew{50%{box-shadow:0 0 0 6px #ffd84a,0 0 24px #ffd84a}}';
var GCSS='#jwgDim{position:fixed;z-index:2147483000;pointer-events:none;border-radius:18px;border:4px solid #ffd84a;box-shadow:0 0 0 200vmax #0a061499;transition:all .25s;animation:jwgPulse 1.1s ease-in-out infinite alternate}'+
'@keyframes jwgPulse{to{border-color:#fff3b0;box-shadow:0 0 0 200vmax #0a061499,0 0 26px 6px #ffd84a}}'+
'#jwgBub{position:fixed;z-index:2147483001;display:flex;align-items:flex-end;gap:6px;max-width:min(560px,92vw);pointer-events:none;transition:top .25s,left .25s;animation:jwgIn .4s ease-out}'+
'@keyframes jwgIn{from{opacity:0;transform:translateY(14px)}}'+
'#jwgBub img{width:clamp(84px,10vw,120px);flex:none;filter:drop-shadow(0 5px 5px #0007);animation:jwgHop 1.4s ease-in-out infinite}@keyframes jwgHop{50%{transform:translateY(-6px)}}'+
'#jwgBub .bx{position:relative;background:#fffaf0;border:4px solid #c9963a;border-radius:22px;box-shadow:0 6px 0 #7a5420,0 10px 24px #0007;padding:14px 18px 12px;color:#3a2410;font:900 clamp(18px,2.2vw,26px)/1.4 "Malgun Gothic","Apple SD Gothic Neo",sans-serif;word-break:keep-all;margin-bottom:22px}'+
'#jwgBub .bx b{display:inline-block;padding:.05em .6em;border-radius:999px;background:#5a8ae8;color:#fff;font-size:.7em;margin-bottom:4px}'+
'#jwgBub .bx .ok{display:block;margin:8px 0 0 auto;pointer-events:auto;cursor:pointer;border:3px solid #c9963a;background:#fff3c4;color:#3a2410;border-radius:16px;box-shadow:0 4px 0 #7a5420;font:900 clamp(15px,1.7vw,20px) "Malgun Gothic",sans-serif;padding:.25em .9em}';
function addCss(root){var host=root===D?D.head:root;if(host.querySelector&&host.querySelector(':scope > style.jwgCss'))return;var s=D.createElement('style');s.className='jwgCss';s.textContent=CSS+(root===D?GCSS:'');host.appendChild(s)}

function say(t){try{var ss=W.speechSynthesis;if(!ss)return;ss.cancel();var u=new SpeechSynthesisUtterance(t.replace(/[🔊🚀🎉🔒]/g,''));u.lang='ko-KR';u.rate=.98;ss.speak(u)}catch(e){}}

/* ── 말풍선과 밝은 테두리 ── */
var cur=null; /* {id, el, sel, text, img, btn, auto} */
function drop(){if(cur&&cur.qid){var s=st();if(s){s.queue=[cur.qid].concat((s.queue||[]).filter(function(x){return x!==cur.qid}));save(s)}}if(cur&&cur.newEl)cur.newEl.classList.remove('jwgNew');clear()}
function clear(){['jwgDim','jwgBub'].forEach(function(i){var e=D.getElementById(i);if(e)e.remove()});cur=null}
function place(){if(!cur)return;var dim=D.getElementById('jwgDim'),bub=D.getElementById('jwgBub');if(!bub)return;
  if(!cur.el){bub.style.left='1.5vw';bub.style.top='';bub.style.bottom='2vh';return}
  if(!vis(cur.el)){var again=cur.sel&&find(cur.sel);if(again)cur.el=again;else{drop();return}}
  var r=cur.el.getBoundingClientRect(),p=8;
  if(dim){dim.style.left=(r.left-p)+'px';dim.style.top=(r.top-p)+'px';dim.style.width=(r.width+p*2)+'px';dim.style.height=(r.height+p*2)+'px'}
  var bw=bub.offsetWidth,bh=bub.offsetHeight,x=Math.min(Math.max(10,r.left+r.width/2-bw/2),innerWidth-bw-10),y;
  y=r.bottom+p+14+bh<innerHeight?r.bottom+p+10:Math.max(8,r.top-p-bh-10);
  bub.style.left=x+'px';bub.style.top=y+'px';bub.style.bottom=''}
function tell(o){clear();addCss(D);cur=o;
  if(o.el){var d=D.createElement('div');d.id='jwgDim';D.body.appendChild(d)}
  var b=D.createElement('div');b.id='jwgBub';
  b.innerHTML='<img alt="" src="'+(window.JWTOY||BASE)+'guide/'+(o.yay?'tori_yay':'tori_point')+'.webp"><div class="bx"><b>토리</b><br>'+o.text+(o.btn?'<button class="ok">'+o.btn+'</button>':'')+'</div>';
  D.body.appendChild(b);var ok=b.querySelector('.ok');if(ok)ok.addEventListener('click',function(e){e.stopPropagation();finish()});
  place();say(o.text.replace(/<[^>]+>/g,''));
  if(o.auto)setTimeout(function(){if(cur===o)finish()},o.auto)}
function finish(){if(!cur)return;var s=st();if(s&&cur.id){s.done[cur.id]=1;save(s)}var el=cur.newEl;clear();if(el)el.classList.remove('jwgNew')}

/* ── 잠금 ── */
var hooked=typeof WeakSet==='function'?new WeakSet():null;
function hook(root){if(!hooked||hooked.has(root))return;hooked.add(root);addCss(root);
  root.addEventListener('click',onClick,true);
  try{new MutationObserver(function(){sched()}).observe(root===D?D.body:root,{childList:true,subtree:true})}catch(e){}}
function onClick(e){var path=e.composedPath?e.composedPath():[e.target];
  for(var i=0;i<path.length;i++){var el=path[i];if(el&&el.classList&&el.classList.contains('jwgLock')){
    e.preventDefault();e.stopImmediatePropagation();var left=el.getAttribute('data-jwg-left')||'몇';
    tell({id:'',el:el,text:'아직 잠겨 있어! 문제를 <u>'+left+'개</u> 더 풀면 열려.',btn:'알았어',auto:5000});return}}
  if(cur&&cur.el&&path.indexOf(cur.el)>=0)finish()}
function locks(s,i){LOCKS.forEach(function(L){
  var open=!s.fresh||s.open[L.id]||i.n>=L.need;
  if(s.fresh&&!s.open[L.id]&&i.n>=L.need){s.open[L.id]=1;s.queue=(s.queue||[]).concat(L.id);save(s)}
  var rs=roots();rs.forEach(function(r){r.querySelectorAll(L.sel).forEach(function(el){
    if(open){if(el.classList.contains('jwgLock')){el.classList.remove('jwgLock');var bd=el.querySelector(':scope>.jwgBadge');if(bd)bd.remove()}return}
    hook(r);el.classList.add('jwgLock');var left=L.need-i.n;el.setAttribute('data-jwg-left',left);
    var bd=el.querySelector(':scope>.jwgBadge');if(!bd){bd=D.createElement('span');bd.className='jwgBadge';el.appendChild(bd)}
    var tx='🔒 문제 '+left+'개 더';if(bd.textContent!==tx)bd.textContent=tx})})})}

/* ── 다음 안내 고르기 ── */
function next(s,i){if(cur||busyStory())return;if(townOpen())return;if(W.JWTown&&W.JWTown.on()){/* 마을에서는 토리와 직접 해 보므로 메뉴 안내는 쉬고 첫 문제 안내만 */if(!s.done.quiz&&!(W.JWTour&&W.JWTour.on())&&find('button.answer'))tell({id:'quiz',text:'알맞은 답을 콕 눌러 봐! 모르면 '+(find('#repeat')?'🔊 다시 듣기나 ':'')+'힌트를 써도 돼.',auto:7000});if(s.queue&&s.queue.length){s.queue=[];save(s)}return}
  var h=home();
  if(h&&s.queue&&s.queue.length){var id=s.queue[0];s.queue=s.queue.slice(1);save(s);var L=LOCKS.filter(function(x){return x.id===id})[0],el=L&&find(L.sel);
    if(el){el.classList.add('jwgNew');tell({id:'',qid:id,el:el,newEl:el,yay:1,text:'🎉 '+L.t,btn:'좋아!'})}return}
  if(!s.done.explore&&h){tell({id:'explore',el:h,sel:'[data-action=explore].explore',text:'안녕! 나는 토리야. 여기를 눌러서 첫 탐험을 떠나 보자!',btn:'나중에'});return}
  var go=find('.choice[data-action=all]');
  if(!s.done.start&&go){tell({id:'start',el:go,sel:'.choice[data-action=all]',text:'🚀 탐험시작을 누르면 문제가 나와!',btn:'나중에'});return}
  if(!s.done.quiz&&find('button.answer')){tell({id:'quiz',text:'알맞은 답을 콕 눌러 봐! 모르면 '+(find('#repeat')?'🔊 다시 듣기나 ':'')+'힌트를 써도 돼.',auto:7000});return}
  if(!s.done.bag&&h&&i.n>=10){var bag=find('[data-action=bag]');if(bag){tell({id:'bag',el:bag,sel:'[data-action=bag]',yay:1,text:'잘했어! 문제를 풀어 모은 재료는 아이템 가방에 쏙 들어가. 열어 볼까?',btn:'나중에'});return}}
  if(!s.done.chest&&h&&i.chests>0){var ch=find('[data-action=chest]');if(ch){tell({id:'chest',el:ch,sel:'[data-action=chest]',yay:1,text:'보물상자가 생겼어! 눌러서 열어 보자!',btn:'나중에'});return}}}

var t0=0;function sched(){if(t0)return;t0=setTimeout(function(){t0=0;tick()},120)}
/* 마을이 화면에 보이면 메뉴 안내는 쉼 */
function townOpen(){var b=D.getElementById('jwVillage');return !!(b&&!b.hidden)||!!D.querySelector('.jw3tCover:not(.off)')}
function tick(){var k=pk();if(!k){if(cur)clear();return}if(cur&&cur.id==='quiz'&&(!find('button.answer')||find('#response .feedback,button.answer.correct,button.answer.wrong')))finish();if(cur&&townOpen())drop();
  var s=st();if(!s)return;
  if(!s.fresh){if(cur)clear();return}
  var i=info();hook(D);roots().forEach(function(r){if(r!==D&&r.querySelector('[data-action]'))hook(r)});
  locks(s,i);
  if(cur){if(busyStory())drop();else place();return}
  next(s,i)}
setInterval(function(){try{tick()}catch(e){}},500);
addEventListener('resize',function(){try{place()}catch(e){}});
W.JWGuide={state:st,tick:tick,reset:function(){var k=pk();if(k)try{localStorage.removeItem('jw_guide_v1_'+k)}catch(e){}clear()}};
})();

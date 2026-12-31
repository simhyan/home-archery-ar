/* V236.72 이야기 퀘스트 창 (독립 스크립트). 끄기: ?quest=0
   - 홈 위쪽 「📖 도움말」 옆 「📜 이야기」 버튼 → 어디까지 봤는지, 지금 어느 장인지, 다음에 무엇을 하면 되는지 한 줄.
   - 본 장은 눌러서 처음부터 다시 볼 수 있음. 숫자(남은 문제 수 등)는 일부러 보여 주지 않음(점수에 매달리지 않게).
   - jw-story-intro.js의 JWStory(chapters·state·book·show)만 읽음. 아무것도 저장하지 않음. */
(function(W,D){'use strict';
if(/[?&](quest|story)=0\b/.test(location.search))return;
var BASE=((D.currentScript&&D.currentScript.src)||'').replace(/[?#].*$/,'').replace(/[^\/]*$/,'');
var PARTS=[['🚪','시작'],['😆','소동'],['🐉','꼬미'],['👑','대장'],['🌟','끝']];
var BOOKS=[{t:'1부 · 새벽별 등불과 여덟 번째 노래',a:['intro','c1','c2','c3','c4','c5','c6','c7','c8']},{t:'2부 · 하늘 나라와 하얀 깃털 편지',a:['c9','c10','c11','c12','c13','c14']},{t:'3부 · 똑딱 마을과 쉬는 날을 잊은 시계',a:['c15','c16','c17','c18','c19','c20']},{t:'4부 · 소원나무와 바다 건너 작은 별',a:['c21','c22','c23','c24','c25','c26']},{t:'5부 · 별나라로 보내는 고향 선물',a:['c27','c28','c29','c30','c31','c32']},{t:'6부 · 별나라 초대장과 하늘 배',a:['c33','c34','c35','c36','c37','c38']},{t:'7부 · 토리와 날아간 글자',a:['c39','c40','c41','c42','c43','c44']}];var TABN=[' · 새벽별 등불',' · 하늘 나라',' · 똑딱 마을',' · 바다',' · 별나라 선물',' · 하늘 배',' · 책 나라'];
var root=null,tab=-1;
function S(){return W.JWStory}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function title(p){if(p==='intro')return '첫 그림책 · 아침별 마을';var b=S().book(p+'s1'),t=b&&b[0]&&b[0].ch||p;return t.replace(/^\d부 · /,'')}
function pic(p){var b=S().book(p==='intro'?'intro':p+'s1');return b&&b[0]?(window.JWTOY?window.JWTOY+'story/':BASE+'story/')+b[0].img+'.webp?v=5':''}
/* 장마다 상태: done 다 봄 · now 보는 중 · next 곧 시작 · lock 비밀 */
function info(){var J=S(),s=J.state(),seen=(s&&s.seen)||{},CH=J.chapters||[],reg=J.region(),o={intro:{st:seen.intro?'done':'now',n:seen.intro?5:0,ids:seen.intro?['intro']:[]}};
  CH.forEach(function(h){var ids=[],n=0;for(var i=1;i<=5;i++)if(seen[h.p+'s'+i]){n++;ids.push(h.p+'s'+i)}
    var ok=seen.intro&&(!h.need||seen[h.need]),st=seen[h.p+'s5']?'done':n?'now':ok?'next':'lock',hint='';
    if(st==='next')hint=reg<h.r?'탐험에서 새 지역에 들어가면 시작해요!':'문제를 맞히면 곧 시작해요!';
    else if(st==='now'){var k=1;while(k<=5&&seen[h.p+'s'+k])k++;
      hint=k<5?'문제를 더 맞히면 이야기가 이어져요!':(!h.free&&reg<=h.r?'이 지역 대장을 물리치거나, 문제를 더 맞히면 끝나요!':'문제를 더 맞히면 이야기가 끝나요!')}
    o[h.p]={st:st,n:n,ids:ids,hint:hint,seen:seen,p:h.p}});
  return o}
function current(I){var all=['intro'].concat((S().chapters||[]).map(function(h){return h.p})),c=null;
  all.forEach(function(p){if(!c&&I[p]&&(I[p].st==='now'||I[p].st==='next'))c=p});return c}
var CSS='#jwQuest{position:fixed;inset:0;z-index:99990;background:#0b0716d9;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,"Noto Sans KR",sans-serif;color:#f7ecd6;-webkit-tap-highlight-color:transparent}'+
'#jwQuest .qp{position:relative;width:min(96vw,1180px);height:min(94vh,860px);display:flex;flex-direction:column;border-radius:26px;border:3px solid #d9b25a;background:radial-gradient(ellipse at 50% -20%,#4a3170 0,transparent 60%),linear-gradient(#2a1d3e,#1a1228);box-shadow:0 20px 60px #000a;padding:clamp(10px,2vh,20px) clamp(12px,2vw,24px);box-sizing:border-box}'+
'#jwQuest h2{margin:0;font-size:clamp(22px,3.6vh,32px);color:#ffe4a3;text-align:center}#jwQuest .x{position:absolute;right:14px;top:12px;width:54px;height:54px;border-radius:50%;border:2px solid #d9b25a;background:#3a2850;color:#ffe4a3;font-size:26px;cursor:pointer}'+
'#jwQuest .tb{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:clamp(6px,1.4vh,12px) 0}#jwQuest .tb button{min-height:48px;padding:0 14px;white-space:nowrap;border-radius:24px;border:2px solid #8d6b33;background:#2e2240;color:#e9dcc4;font:700 clamp(15px,2.2vh,19px) inherit;cursor:pointer}#jwQuest .tb button.on{background:linear-gradient(#ffd561,#f0a52b);color:#3a2205;border-color:#fff3c8}'+
'#jwQuest .gr{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(var(--c,5),1fr);gap:clamp(8px,1.4vh,14px);align-content:start;padding:4px}'+
'#jwQuest .cd{position:relative;display:flex;flex-direction:column;border-radius:18px;border:3px solid #6a5084;background:#2b2040;overflow:hidden;cursor:pointer;padding:0;color:inherit;font:inherit;text-align:center}'+
'#jwQuest .cd .im{aspect-ratio:3/2;background:#120c1e center/cover no-repeat}#jwQuest .cd b{display:block;font-size:clamp(14px,2.1vh,18px);padding:6px 4px 2px;line-height:1.2;word-break:keep-all}'+
'#jwQuest .cd .dt{display:flex;gap:5px;justify-content:center;padding:4px 0 8px}#jwQuest .cd .dt i{width:12px;height:12px;border-radius:50%;background:#4a3a5e}#jwQuest .cd .dt i.y{background:#ffd561;box-shadow:0 0 6px #ffd561}'+
'#jwQuest .cd .bd{position:absolute;left:8px;top:8px;padding:3px 10px;border-radius:12px;font-size:clamp(12px,1.8vh,15px);font-weight:800;background:#1b1328d9}'+
'#jwQuest .cd.done{border-color:#7fc07a}#jwQuest .cd.now,#jwQuest .cd.next{border-color:#ffd561;box-shadow:0 0 0 3px #ffd56155,0 0 22px #ffd56188;animation:jwqGlow 1.6s ease-in-out infinite alternate}@keyframes jwqGlow{to{box-shadow:0 0 0 3px #ffd56199,0 0 32px #ffd561cc}}'+
'#jwQuest .cd.lock .im{background:radial-gradient(#2a1d40,#0f0a18)}#jwQuest .cd.lock b{color:#8f80a3}#jwQuest .cd .im{display:flex;align-items:center;justify-content:center}#jwQuest .cd.lock .q{font-size:clamp(34px,6vh,54px);filter:none}'+
'#jwQuest .nw{margin-top:clamp(6px,1.4vh,12px);border-radius:18px;border:2px solid #d9b25a;background:#3a2a52;padding:clamp(8px,1.4vh,12px) 16px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}#jwQuest .nw .tt{flex:1;min-width:240px;font-size:clamp(15px,2.3vh,20px);line-height:1.35;word-break:keep-all}#jwQuest .nw .tt b{color:#ffe4a3}'+
'#jwQuest .ps{display:flex;gap:6px}#jwQuest .ps span{display:flex;flex-direction:column;align-items:center;min-width:52px;padding:4px 2px;border-radius:12px;background:#251a36;font-size:13px;color:#8f80a3}#jwQuest .ps span i{font-style:normal;font-size:22px;filter:grayscale(1) opacity(.45)}#jwQuest .ps span.y{background:#5a4320;color:#ffe4a3}#jwQuest .ps span.y i{filter:none}'+
'#jwQuest .ts{position:absolute;left:50%;bottom:22%;transform:translateX(-50%);background:#fffaf0;color:#3a2410;font-weight:800;padding:12px 20px;border-radius:16px;box-shadow:0 6px 20px #0008;font-size:18px;white-space:nowrap}'+
'body.jwqOpen #jwdBtn,body.jwqOpen #jwpBtn,body.jwqOpen #jwVillageBtn,body.jwqOpen #jwArBtn{display:none!important}@media(orientation:landscape){#jwQuest .gr{grid-auto-rows:minmax(150px,1fr)}#jwQuest .cd .im{aspect-ratio:auto;flex:1;min-height:80px}}@media(max-width:600px){#jwQuest .tb{gap:6px}#jwQuest .tb button{min-height:44px;padding:0 11px;font-size:14px}}@media(orientation:portrait){#jwQuest .gr{--c:2!important;grid-auto-rows:max-content}#jwQuest .cd .im{aspect-ratio:auto;height:min(28vw,250px);flex:none}}@media(prefers-reduced-motion:reduce){#jwQuest .cd.now,#jwQuest .cd.next{animation:none}}';
function open(){if(root||!S()||!S().state()||S().busy())return;var I=info(),cur=current(I);
  {tab=0;BOOKS.forEach(function(b,i){if(cur?b.a.indexOf(cur)>=0:(I[b.a[0]]&&I[b.a[0]].n))tab=i})}
  if(!D.getElementById('jwQuestCss')){var st=D.createElement('style');st.id='jwQuestCss';st.textContent=CSS;D.head.appendChild(st)}
  root=D.createElement('div');root.id='jwQuest';root.setAttribute('role','dialog');root.setAttribute('aria-label','이야기 퀘스트');D.body.appendChild(root);D.body.classList.add('jwqOpen');draw();
  root.addEventListener('click',function(e){var b=e.target.closest('button');if(!b){if(e.target===root)close();return}
    if(b.dataset.x)return close();if(b.dataset.t!=null){tab=+b.dataset.t;return draw()}if(b.dataset.p)play(b.dataset.p)});
  D.addEventListener('keydown',key)}
function key(e){if(e.key==='Escape')close()}
function close(){if(!root)return;root.remove();root=null;D.body.classList.remove('jwqOpen');D.removeEventListener('keydown',key)}
function draw(){var I=info(),cur=current(I),B=BOOKS[tab],h='<h2>📜 나의 이야기</h2><button class="x" data-x="1" aria-label="닫기">✕</button><div class="tb">'+BOOKS.map(function(b,i){return '<button data-t="'+i+'" class="'+(i===tab?'on':'')+'">'+(i+1)+'부'+TABN[i]+'</button>'}).join('')+'</div>';
  h+='<div class="gr" style="--c:'+(B.a.length>6?5:3)+'">'+B.a.map(function(p){var x=I[p]||{st:'lock',n:0},L=x.st==='lock',bd={done:'✅ 다 봤어요',now:'⭐ 모험 중',next:'✨ 다음 이야기',lock:'🔒 비밀'}[x.st];
    return '<button class="cd '+x.st+'" data-p="'+p+'"><div class="im" style="background-image:url(\''+(L?'':pic(p))+'\')">'+(L?'<span class="q">❔</span>':'')+'</div>'+'<span class="bd">'+bd+'</span><b>'+esc(L?'???':title(p))+'</b><div class="dt">'+PARTS.map(function(_,i){return '<i class="'+(i<x.n?'y':'')+'"></i>'}).join('')+'</div></button>'}).join('')+'</div>';
  var c=cur&&I[cur];
  if(cur==='intro')h+='<div class="nw"><div class="tt"><b>⭐ 지금 이야기: 첫 그림책</b><br>탐험가를 고르면 그림책이 시작돼요!</div></div>';
  else if(c)h+='<div class="nw"><div class="tt"><b>⭐ 지금 이야기: '+esc(title(cur))+'</b><br>'+c.hint+'</div><div class="ps">'+PARTS.map(function(q,i){return '<span class="'+(i<c.n?'y':'')+'"><i>'+q[0]+'</i>'+q[1]+'</span>'}).join('')+'</div></div>';
  else h+='<div class="nw"><div class="tt"><b>🎉 지금까지 나온 이야기를 모두 봤어요!</b><br>다음 이야기는 준비하고 있어요. 조금만 기다려 줘요.</div></div>';
  root.innerHTML='<div class="qp">'+h+'</div>'}
function toast(t){var q=root&&root.querySelector('.qp');if(!q)return;var o=q.querySelector('.ts');if(o)o.remove();o=D.createElement('div');o.className='ts';o.textContent=t;q.appendChild(o);setTimeout(function(){o.remove()},1800)}
function play(p){var x=info()[p];if(!x||!x.ids.length)return toast(x&&x.st==='next'?'곧 시작해요! 탐험에서 문제를 풀어 봐요.':'아직 비밀이에요! 앞 이야기를 먼저 봐요.');
  close();x.ids.forEach(function(id,i){S().show(id)})}
/* 홈 버튼: 도움말 옆 */
var BC='#jwQuestBtn{display:inline-flex;align-items:center;gap:4px;min-height:40px;padding:0 12px;margin-left:6px;border-radius:20px;border:2px solid #d9b25a;background:linear-gradient(#5a3f86,#3a2858);color:#ffe4a3;font:800 15px system-ui,-apple-system,"Noto Sans KR",sans-serif;cursor:pointer;white-space:nowrap}#jwQuestBtn:focus-visible{outline:3px solid #ffe27a}';
function btn(){var h=D.getElementById('jq38ui'),r=h&&h.shadowRoot,a=r&&r.getElementById('jqHelpBtn');if(!a||!S()||!S().state())return;if(r.getElementById('jwQuestBtn'))return;
  if(!r.getElementById('jwQuestBc')){var s=D.createElement('style');s.id='jwQuestBc';s.textContent=BC;r.appendChild(s)}
  var b=D.createElement('button');b.id='jwQuestBtn';b.type='button';b.innerHTML='<span aria-hidden="true">📜</span>이야기';b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();open()});a.insertAdjacentElement('afterend',b)}
setInterval(function(){try{btn()}catch(e){}},900);
W.JWQuest={open:open,close:close,info:function(){return S()?info():null}};
})(window,document);

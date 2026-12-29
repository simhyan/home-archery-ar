/* JW 공용 이동 버튼: 모든 화면 오른쪽 위에 [↩ 뒤로][🏠 홈]. 결투 화면(MG04)과 같은 모양.
   뒤로 = 맨 위에 열린 창 하나 닫기(장비실 안 작은 창 → 장비실 → 펫 방 → 안내 창 → 퀴즈는 과목 선택/홈 → 마을은 홈).
   홈 = 열린 것을 모두 닫고 홈 화면. 퀴즈 중에는 게임이 문제·답 기록을 이미 저장하므로 '이어하기'로 돌아올 수 있음.
   끄기: ?nav=0 */
(function(){'use strict';
if(/[?&]nav=0\b/.test(location.search))return;
var W=window,D=document;
function vis(e){if(!e||e.hidden)return false;var s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||+s.opacity===0)return false;var r=e.getBoundingClientRect();return r.width>2&&r.height>2;}
function shadow(){var h=D.getElementById('jq38ui');return h&&h.shadowRoot;}
function hasPlayer(){try{return !!(player&&grade);}catch(e){return false;}}
function lgFrame(){var f=D.getElementById('labGearFrame');try{return f&&f.contentDocument;}catch(e){return null;}}
/* 열린 층: 위에 있는 것부터 */
function layers(){var L=[];
  var dl=D.querySelector('.jwv-mg-close');if(dl&&vis(dl))L.push({k:'duel',back:function(){dl.click();}});
  var ov=D.getElementById('labGearOverlay');
  if(ov&&vis(ov)){var fd=lgFrame();
    if(fd){['compareClose','closeCraft'].forEach(function(id){var b=fd.getElementById(id);if(b&&vis(b))L.push({k:'lgsub',back:function(){b.click();}});});}
    L.push({k:'gear',back:function(){var b=D.getElementById('labGearClose');if(b)b.click();}});}
  var pr=D.getElementById('jwPetRoom');if(pr&&vis(pr))L.push({k:'pet',back:function(){var b=D.getElementById('jwPetClose')||pr.querySelector('button');if(b)b.click();}});
  var vOpen=false;try{var vs=D.querySelector('.jwv-stage');vOpen=!!(W.JWVillageGame&&JWVillageGame.isOpen&&vs&&vis(vs));}catch(e){}
  var s=shadow();
  if(s){var veil=s.getElementById('veil');var sheet=s.querySelector('.sheet');
    if(veil&&vis(veil)&&sheet&&vis(sheet))L.push({k:'sheet',back:function(){var c=s.getElementById('close');if(c)c.click();}});}
  if(vOpen&&!(W.JWTown&&W.JWTown.on()))L.push({k:'village',back:function(){try{JWVillageGame.close();}catch(e){}}});
  else if(!vOpen&&!s&&hasPlayer()&&D.querySelector('#view .screen')){
    L.push({k:'view',back:function(){var b=D.getElementById('jw139SubjectBack');if(b&&vis(b))b.click();else goGameHome();}});}
  return L;}
function goGameHome(){var h=D.getElementById('home');if(h)h.click();else try{menu();}catch(e){}}
function back(){var L=layers();if(L.length)L[0].back();setTimeout(sync,120);}
function home(){var guard=0;(function step(){var L=layers();if(!L.length||guard++>10){if(W.JWVillageGame&&JWVillageGame.isOpen&&guard<=10){guard++;setTimeout(step,250);return;}var s=shadow();if(!s&&hasPlayer())goGameHome();setTimeout(sync,150);return;}
  var t=L[0];if(t.k==='view'){goGameHome();}else t.back();setTimeout(step,180);})();}
/* 모양 (결투 화면 #nav와 같음) */
var css='#jwNav[hidden]{display:none!important}@media (max-width:760px),(max-height:520px){#jwNav{top:6px!important;right:6px!important;gap:6px!important}#jwNav button{width:auto!important;height:42px!important;padding:0 10px!important;border-radius:12px!important;gap:4px!important;box-shadow:0 0 0 2px #150d2a,0 0 0 3px #b8893a,0 3px 8px #0008!important}#jwNav span{font-size:16px!important}#jwNav svg{width:18px!important;height:18px!important}}@media (max-width:380px){#jwNav button{height:38px!important;padding:0 8px!important}#jwNav span{font-size:14px!important}}#jwNav{position:fixed;top:10px;right:16px;z-index:2147483600;display:flex;gap:10px;pointer-events:none}'+
'#jwNav button{pointer-events:auto;width:118px;height:68px;border-radius:16px;border:2px solid #e3bd62;background:radial-gradient(120% 140% at 50% 0%,#4a3478,#150d2a);box-shadow:0 0 0 3px #150d2a,0 0 0 5px #b8893a,0 6px 14px #000a;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;padding:0 8px;touch-action:manipulation;-webkit-tap-highlight-color:transparent}'+
'#jwNav button:active{transform:scale(.95)}#jwNav svg{width:28px;height:28px;flex:none;filter:drop-shadow(0 1px 1px #000)}'+
'#jwNav span{font:900 25px Batang,"Nanum Myeongjo","Noto Serif KR",serif;letter-spacing:1px;background:linear-gradient(#fff3b8,#e8b94a 55%,#b07a1e);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 1px #000)}'+
'@media (max-width:820px),(max-height:520px){#jwNav button{width:96px;height:54px}#jwNav span{font-size:20px}#jwNav svg{width:22px;height:22px}}'+
/* 예전 나가기 버튼은 자리만 남기고 숨김(코드는 그대로 씀) */
'body.jw-nav-on #home,body.jw-nav-on #labGearClose{visibility:hidden!important}';
var G='<defs><linearGradient id="jwNavG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".55" stop-color="#e8b94a"/><stop offset="1" stop-color="#a8701a"/></linearGradient></defs>';
var ICB='<svg viewBox="0 0 32 32" aria-hidden="true">'+G+'<path d="M13 5 L3 14 L13 23 V17 C20 17 25 19 29 26 C28 17 23 11 13 11 Z" fill="url(#jwNavG)" stroke="#4a2c06" stroke-width="1.2" stroke-linejoin="round"/></svg>';
var ICH='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3 L2 15 H6 V29 H13 V21 H19 V29 H26 V15 H30 Z" fill="url(#jwNavG)" stroke="#4a2c06" stroke-width="1.2" stroke-linejoin="round"/></svg>';
var nav;
function build(){if(nav)return;var st=D.createElement('style');st.id='jwNavCss';st.textContent=css;D.head.appendChild(st);
  nav=D.createElement('div');nav.id='jwNav';nav.hidden=true;
  nav.innerHTML='<button type="button" id="jwNavBack" aria-label="뒤로">'+ICB+'<span>뒤로</span></button><button type="button" id="jwNavHome" aria-label="홈">'+ICH+'<span>홈</span></button>';
  D.body.appendChild(nav);D.getElementById('jwNavBack').onclick=back;D.getElementById('jwNavHome').onclick=home;}
var forced=false;
function sync(){if(!nav)return;var L=hasPlayer()&&!forced?layers():[];var duel=L.length&&L[0].k==='duel';var on=L.length>0&&!duel;
  nav.hidden=!on;D.body.classList.toggle('jw-nav-on',on);}
W.JWNav={back:back,home:home,layers:function(){return layers().map(function(x){return x.k;});},hide:function(v){forced=!!v;sync();}};
function start(){build();sync();setInterval(sync,400);}
if(D.readyState==='complete')start();else W.addEventListener('load',start);
})();

/* V236.65: 탐험 시작·도움말·아이템·가방·설정 창이 열려 있으면 홈 아래쪽 버튼(진급 선물·오늘의 모험·마을)을 바로 숨김. 자리 계산이 안 바뀌게 visibility만 바꿈. */
(function(){'use strict';var D=document,root=null;
var s=D.createElement('style');s.textContent='html.jwSheet #jwpBtn,html.jwSheet #jwdBtn,html.jwSheet #jwVillageBtn{visibility:hidden!important}';(D.head||D.documentElement).appendChild(s);
function sync(){var v=root&&root.getElementById('veil');D.documentElement.classList.toggle('jwSheet',!!(v&&!v.hidden&&getComputedStyle(v).display!=='none'))}
function hook(){var h=D.getElementById('jq38ui'),r=h&&h.shadowRoot;if(r&&r!==root){root=r;new MutationObserver(sync).observe(r,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']})}if(root)sync()}
setInterval(hook,800);hook()})();

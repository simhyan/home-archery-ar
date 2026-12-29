/* JW 전투 치비 v2(남자요정·여자기사 추가): 전투 화면 남기사·여요정을 치비 한 장 그림으로(부위로 자르지 않고 통째로 움직임). 끄기: ?battlechibi=0 */
window.JW_BATTLE_CHIBI={"fairy":{"0":{"src":"./art/8d613320025591.webp","w":277,"h":640,"face":"./art/403020ba1a9d1e.webp"},"1":{"src":"./art/01a0bed2020f18.webp","w":245,"h":639,"face":"./art/1f2abe3e3f08c0.webp"},"2":{"src":"./art/cbba76b1725425.webp","w":250,"h":637,"face":"./art/243f49a948296a.webp"},"3":{"src":"./art/13a4e8b138fd22.webp","w":319,"h":653,"face":"./art/f4544f2ebe1e12.webp"},"4":{"src":"./art/737ad3583b1eac.webp","w":308,"h":668,"face":"./art/cdfaed5e4e9893.webp"},"5":{"src":"./art/ee63cb72a7fe59.webp","w":311,"h":663,"face":"./art/f32c37ebee2501.webp"}},"knight":{"0":{"src":"./art/1f4ff752d4a9ff.webp","w":249,"h":640,"face":"./art/abd4df0353f869.webp"},"1":{"src":"./art/7f63c5ce76a5e9.webp","w":224,"h":636,"face":"./art/e0b3aa25043f23.webp"},"2":{"src":"./art/f07b25b4fbbdb6.webp","w":255,"h":642,"face":"./art/79fe01dcd8fa27.webp"},"3":{"src":"./art/7b8c73298d8d8c.webp","w":256,"h":621,"face":"./art/d85f074b0bdf43.webp"},"4":{"src":"./art/77c48ae8f8fec6.webp","w":252,"h":645,"face":"./art/d93ecc959ebb6b.webp"},"5":{"src":"./art/708121fd39fbd0.webp","w":275,"h":636,"face":"./art/726e3beb9698db.webp"}}};
Object.assign(window.JW_BATTLE_CHIBI,{"mfairy":{"0":{"src":"./art/b8eac08d1e73c5.webp","w":265,"h":640,"face":"./art/5daa3f9b8197ac.webp"},"1":{"src":"./art/208ea1ef08fc56.webp","w":259,"h":641,"face":"./art/91e56249ebab55.webp"},"2":{"src":"./art/fdc3d1ed4ee647.webp","w":275,"h":570,"face":"./art/8ff394db6c1fd0.webp"},"3":{"src":"./art/1a6f69108aa5ad.webp","w":275,"h":570,"face":"./art/0b01b56cecf6b6.webp"},"4":{"src":"./art/e63cdbf001a0c9.webp","w":271,"h":570,"face":"./art/e88f59d75666f2.webp"},"5":{"src":"./art/b22208d26b38c9.webp","w":271,"h":567,"face":"./art/246aa02f2b7a3e.webp"}},"fknight":{"0":{"src":"./art/d2dd5b6d9913c4.webp","w":282,"h":640,"face":"./art/f5816459441493.webp"},"1":{"src":"./art/7689c761d9382d.webp","w":284,"h":567,"face":"./art/15e035d8153ac9.webp"},"2":{"src":"./art/d6c78396230310.webp","w":285,"h":568,"face":"./art/a54691220cbb96.webp"},"3":{"src":"./art/ec255190bf49b3.webp","w":285,"h":568,"face":"./art/9f87779ace5572.webp"},"4":{"src":"./art/610b0c5fa6e0b8.webp","w":283,"h":569,"face":"./art/81a8f6665b784b.webp"},"5":{"src":"./art/09d1f64ded1dff.webp","w":284,"h":569,"face":"./art/1942729f58aaf2.webp"}}});
(function(){
'use strict';
var K={0:'knight',1:'mfairy',4:'fknight',5:'fairy'};
if(/[?&]battlechibi=0/.test(location.search))return;
// 1) 부위로 자르는 전투 리그(JW216Rig·JW126Fairy)를 꺼서 치비가 갈라지지 않게 한다.
function wrap(name,fns){
  var cur=window[name];
  function patch(v){
    if(!v||v.__jwChibi)return v;
    fns.forEach(function(p){v[p[0]]=p[1];});
    try{Object.defineProperty(v,'__jwChibi',{value:true});}catch(e){}
    return v;
  }
  if(cur){patch(cur);return;}
  var held;
  Object.defineProperty(window,name,{configurable:true,enumerable:true,get:function(){return held;},set:function(v){held=patch(v);}});
}
var no=function(){},F=function(){return false;};
// V236.56: 치비는 다음 문제로 너무 빨리(0.25초) 넘어가 공격이 안 보였음 → 공격이 끝날 때까지 기다림. '연출 절약'은 예전 그대로.
function lite(){try{return !!(window.JW86Visual&&window.JW86Visual.lite());}catch(e){return false;}}
function delay(defeated){return !lite()&&document.querySelector('.jw71-battle .jw71-hero[data-jw-chibi]')?(defeated?980:680):null;}
wrap('JW216Rig',[['mount',no],['beginContact',F],['answerDelay',delay]]);
wrap('JW126Fairy',[['mount',no],['onContact',F]]);
// 2) 전투에 나오는 .jw71-hero 를 치비 한 장 그림으로 바꾼다.
var CSS='.jw71-hero[data-jw-chibi]{align-items:flex-end!important;justify-content:center!important}'+
'.jw71-hero[data-jw-chibi] img{width:auto!important;height:auto!important;max-width:100%;object-fit:contain;image-rendering:auto;box-shadow:none!important;border:0!important;border-radius:0!important;background:none!important;filter:drop-shadow(0 6px 5px rgba(0,0,0,.35))}'+
'.jw71-hero[data-jw-chibi][data-jw216-active]{animation:none}'+
'@keyframes jwcStrike{0%,100%{transform:none}20%{transform:translate3d(-8%,0,0) rotate(-9deg)}38%{transform:translate3d(30%,-2%,0) rotate(13deg) scale(1.05)}56%{transform:translate3d(22%,0,0) rotate(7deg) scale(1.02)}}'+
'@keyframes jwcHurt{0%,100%{transform:none;filter:none}22%{transform:translate3d(-13%,0,0) rotate(-9deg);filter:brightness(1.5)}48%{transform:translate3d(-7%,0,0) rotate(-4deg)}70%{transform:translate3d(2%,0,0)}}'+
'@keyframes jwcWin{0%,100%{transform:none}35%{transform:translate3d(0,-10%,0) rotate(-3deg) scale(1.04)}70%{transform:translate3d(0,-2%,0)}}'+
'html:not([data-jw86-motion=lite]) .jw71-battle:has(.jw71-hero[data-jw-chibi]){--jw81-contact:230ms}'+
'html:not([data-jw86-motion=lite]) .jw71-battle .jw71-field .jw71-hero[data-jw-chibi][data-jw-chibi]{transform-origin:50% 95%}'+
'html:not([data-jw86-motion=lite]) .jw71-battle.jw71-hit .jw71-field .jw71-hero[data-jw-chibi][data-jw-chibi]{animation:jwcStrike .6s ease-out both!important}'+
'html:not([data-jw86-motion=lite]) .jw71-battle.jw71-hit.jw71-defeat .jw71-field .jw71-hero[data-jw-chibi][data-jw-chibi]{animation:jwcStrike .56s ease-out,jwcWin .38s .56s ease-out!important}'+
'html:not([data-jw86-motion=lite]) .jw71-battle.jw71-miss .jw71-field .jw71-hero[data-jw-chibi][data-jw-chibi]{animation:jwcHurt .55s ease-out both!important}'+
'html:not([data-jw86-motion=lite]) .jw71-battle.jw73-enemy-hit:has(.jw71-hero[data-jw-chibi]) .jw71-field .jw71-enemy{animation-duration:.32s}'+
'html:not([data-jw86-motion=lite]) .jw71-battle.jw71-hit:has(.jw71-hero[data-jw-chibi]) .jw71-field .jw73-fx-run,html:not([data-jw86-motion=lite]) .jw71-battle.jw71-hit:not(.jw71-defeat):has(.jw71-hero[data-jw-chibi]) .jw73-overlay:before,html:not([data-jw86-motion=lite]) .jw71-battle.jw71-hit:not(.jw71-defeat):has(.jw71-hero[data-jw-chibi]) .jw73-overlay:after{animation-duration:.34s}';
var st=document.createElement('style');st.id='jw-battle-chibi-css';st.textContent=CSS;(document.head||document.documentElement).appendChild(st);
function grade(){
  try{var g=window.LabGearBridge.load(),o=(g.eq||{}).outfit;var n=Number(String(o||'').slice(-1));return isFinite(n)&&o?Math.max(0,Math.min(6,n)):0;}catch(e){return 0;}
}
function fix(h){
  if(!h||h.dataset.jwChibi)return;
  var idx=Number(h.dataset.character),kind=K[idx]||null;
  var D=window.JW_BATTLE_CHIBI;if(!kind||!D)return;
  var e=D[kind][String(grade())]||D[kind]['5'];if(!e)return;
  h.dataset.jwChibi='1';h.removeAttribute('data-jw216-active');h.removeAttribute('data-jw126-managed');
  h.innerHTML='';var im=new Image();im.src=e.src;im.alt=h.getAttribute('aria-label')||'';im.draggable=false;
  // 높이: 상자 안에서 한 단계 작게(치비는 키가 작다) 가로 길이도 상자 안에 들어오도록
  var r=e.w/e.h;im.style.height='56%';im.style.maxWidth='100%';h.appendChild(im);
  watch(h.closest('.jw71-battle'));
}
// V236.56: 공격·피격 소리(바로 합성, 파일 없음). '모든 음성 끄기'면 조용히.
var actx=null;
function quiet(){try{var x=loadSettings();if(x.muted||x.mute)return true;}catch(e){}return false;}
function hitSound(kind){
  if(quiet())return;
  try{
    var C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!actx||actx.state==='closed')actx=new C();
    if(actx.state!=='running'){var p=actx.resume();if(p&&p.catch)p.catch(no);}
    var c=actx,t=c.currentTime+.01,hit=t+(lite()?.02:.22),out=c.createGain();out.gain.value=.5;out.connect(c.destination);
    var n=Math.floor(c.sampleRate*.3),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(var i=0;i<n;i++)d[i]=Math.random()*2-1;
    function noise(at,len,f0,f1,v){var s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type='bandpass';f.Q.value=1.1;f.frequency.setValueAtTime(f0,at);f.frequency.exponentialRampToValueAtTime(f1,at+len);g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(v,at+len*.3);g.gain.exponentialRampToValueAtTime(.0001,at+len);s.connect(f);f.connect(g);g.connect(out);s.start(at);s.stop(at+len+.02);}
    function tone(at,len,f0,f1,v,type){var o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,at);o.frequency.exponentialRampToValueAtTime(f1,at+len);g.gain.setValueAtTime(v,at);g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(g);g.connect(out);o.start(at);o.stop(at+len+.02);}
    if(kind==='hit'){noise(t+.04,.2,500,2600,.35);noise(hit,.13,2400,500,.55);tone(hit,.16,260,85,.5,'triangle');tone(hit+.02,.22,1320,1980,.1,'sine');}
    else{noise(hit,.16,900,250,.4);tone(hit,.2,170,70,.4,'triangle');}
    setTimeout(function(){try{out.disconnect();}catch(e){}},1200);
  }catch(e){}
}
function watch(b){
  if(!b||b.__jwcWatch)return;b.__jwcWatch=true;var was='';
  new MutationObserver(function(){var c=b.classList,k=c.contains('jw71-hit')?'hit':c.contains('jw71-miss')?'miss':'';if(k===was)return;was=k;if(k)hitSound(k);}).observe(b,{attributes:true,attributeFilter:['class']});
}
function scan(root){
  if(root.nodeType!==1)return;
  if(root.classList&&root.classList.contains('jw71-hero'))fix(root);
  var q=root.querySelectorAll?root.querySelectorAll('.jw71-hero'):[];for(var i=0;i<q.length;i++)fix(q[i]);
}
new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){for(var j=0;j<ms[i].addedNodes.length;j++)scan(ms[i].addedNodes[j]);}}).observe(document.documentElement,{childList:true,subtree:true});

// 3) 같은 치비를 상단 작은 아이콘·탐험가 선택 카드에도 쓴다(원래는 옛 전신 원화, 신화 착용 땐 신화 원화).
function srcFor(idx,outfitId){
  var D=window.JW_BATTLE_CHIBI,kind=K[idx]||null;if(!kind||!D)return '';
  var n=Number(String(outfitId||'').slice(-1));n=(outfitId&&isFinite(n))?Math.max(0,Math.min(6,n)):0;
  var e=D[kind][String(n)]||D[kind]['5'];return e?e.src:'';
}
function roots(){var out=[document];document.querySelectorAll('*').forEach(function(e){if(e.shadowRoot)out.push(e.shadowRoot);});return out;}
function fixSelect(){
  try{var B=window.LabGearBridge,acc=JSON.parse(localStorage.getItem('little_lab_explorer_accounts_v1')||'[]');
    roots().forEach(function(r){r.querySelectorAll('.profile2[data-profile]').forEach(function(b){var a=acc[Number(b.dataset.profile)],im=b.querySelector('img');if(!a||!im)return;var s=B.equippedPortrait(a.mascot,a.name,a.grade);if(s&&im.src!==s)im.src=s;});});}catch(e){}
}
function hook(){
  var B=window.LabGearBridge;if(!B||B.__jwChibiHook)return !!B;
  var oc=B.character,oe=B.equippedPortrait;
  B.character=function(){var c=oc.apply(B,arguments);try{var s=srcFor(c.index,((B.load()||{}).eq||{}).outfit);if(s)c=Object.assign({},c,{src:s});}catch(e){}return c;};
  B.equippedPortrait=function(idx,name,level){
    if(K[idx]){try{var st=JSON.parse(localStorage.getItem('little_lab_gear8_v1_'+encodeURIComponent(name)+'_'+encodeURIComponent(level))||'{}');var s=srcFor(idx,(st.eq||{}).outfit);if(s)return s;}catch(e){}}
    return oe.apply(B,arguments);
  };
  B.__jwChibiHook=true;fixSelect();return true;
}
if(!hook()){var t=0,iv=setInterval(function(){if(hook()||++t>100)clearInterval(iv);},50);}

// 4) 동행 펫 방 미리보기(iframe 안 DATA.heroes = 옛 신화 원화)도 지금 캐릭터 치비로.
function hookFrame(f){
  if(!f||f.__jwChibiFrame)return;f.__jwChibiFrame=true;
  function go(){
    try{
      var w=f.contentWindow;if(!w||w.eval('typeof DATA')!=='object')return;
      var c=window.LabGearBridge&&window.LabGearBridge.character();if(!c||!K[c.index])return;
      var src=srcFor(c.index,((window.LabGearBridge.load()||{}).eq||{}).outfit);if(!src)return;
      var H=w.eval('DATA.heroes');if(H){Object.keys(H).forEach(function(k){H[k]=src;});}
      var h=w.document.getElementById('hero');if(h&&h.getAttribute('src')!==src)h.src=src;
    }catch(e){}
  }
  f.addEventListener('load',go);go();
}
new MutationObserver(function(ms){for(var i=0;i<ms.length;i++)for(var j=0;j<ms[i].addedNodes.length;j++){var n=ms[i].addedNodes[j];if(n.nodeType!==1)continue;if(n.tagName==='IFRAME')hookFrame(n);else if(n.querySelectorAll)n.querySelectorAll('iframe').forEach(hookFrame);}}).observe(document.documentElement,{childList:true,subtree:true});
// 5) 펫 방 위쪽 카드: 그림이 등급·단계 글자를 가리지 않게 그림을 칸 안에 맞춤.
var st2=document.createElement('style');st2.id='jw-petcard-fix';st2.textContent='#jwPetRanks .jwPetRankPic{display:flex;align-items:center;justify-content:center;height:60px;overflow:hidden}#jwPetRanks .jwPetRankPic img{width:60px!important;height:60px!important;max-width:100%!important;max-height:60px!important;object-fit:contain!important;transform:none!important}';(document.head||document.documentElement).appendChild(st2);

// 6) 문제 화면·결과 화면의 작은 캐릭터 아이콘(.tiny-mascot, 결과 머리 .mascot-hero)도 치비 얼굴/전신으로.
function curEntry(){try{var B=window.LabGearBridge,c=B.character();if(!K[c.index])return null;var D=window.JW_BATTLE_CHIBI,o=((B.load()||{}).eq||{}).outfit,n=Number(String(o||'').slice(-1));n=(o&&isFinite(n))?Math.max(0,Math.min(6,n)):0;return D[K[c.index]][String(n)]||D[K[c.index]]['5'];}catch(e){return null;}}
function setImg(im,src,cls){if(!im||!src)return;if(im.getAttribute('src')!==src)im.src=src;im.classList.add(cls);}
function fixIcons(){
  var e=curEntry();if(!e)return;
  document.querySelectorAll('#view .tiny-mascot').forEach(function(t){if(t.tagName==='IMG')setImg(t,e.face,'jw-chibi-face');else t.querySelectorAll('img').forEach(function(im){setImg(im,e.face,'jw-chibi-face');});});
  document.querySelectorAll('#view .jq39-result-head .mascot-hero').forEach(function(t){if(t.tagName==='IMG')setImg(t,e.src,'jw-chibi-full');else{var ims=t.querySelectorAll('img');ims.forEach(function(im,i){if(i===0)setImg(im,e.src,'jw-chibi-full');else im.style.display='none';});t.querySelectorAll('svg').forEach(function(sv){sv.style.display='none';});}});
}
var st3=document.createElement('style');st3.id='jw-chibi-icon-css';st3.textContent='img.jw-chibi-face,img.jw-chibi-full{object-fit:contain!important;background:transparent!important;border-radius:0!important;filter:none!important}';(document.head||document.documentElement).appendChild(st3);
setInterval(fixIcons,700);
window.JW_BATTLE_CHIBI_FIX=function(){scan(document.body);};
// 새 캐릭터(남자요정 1·여자기사 4) 홈 큰 그림: 입은 옷 등급 치비 한 장
window.JW_CHIBI_HOME=function(idx,eq){if(idx!==1&&idx!==4)return null;var s=srcFor(idx,(eq||{}).outfit);return s?'<img class="jw-chibi4-home" alt="" draggable="false" src="'+s+'">':null;};
var st4=document.createElement('style');st4.id='jw-chibi4-css';st4.textContent='.jw-chibi4-home{display:block;height:100%;max-height:100%;max-width:100%;margin:0 auto;object-fit:contain;filter:drop-shadow(0 8px 8px rgba(0,0,0,.35))}';(document.head||document.documentElement).appendChild(st4);
})();

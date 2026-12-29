/* 천상(6등급) 장비 연결
   - 그림이 커서(영웅마다 따로) 천상 장비를 가진 탐험가에게만 내려받음: jw-celestial-fairy·knight·mfairy(남요정)·fknight(여기사).js
   - 다 받기 전이나 받지 못했을 때는 신화 모습으로 그림(장비·강화는 그대로)
   - 천상 주기: JWCelestial.grant(입히기) — 신화 장비는 그대로 두고, 강화 단계는 같은 부위 신화에서 이어받음(갈아입어도 힘이 줄지 않게)
   jw-equiproom-chibi·jw-knight-room·jw-char4-room 다음에 읽음. */
(function(W){'use strict';
var B=W.LabGearBridge;if(!B||W.JWCelestial)return;
var D=document,SL=['head','neck','wrist','gloves','boots','outfit','back','weapon'];
var ICONS={"head6": "./art/f99e49b45be376.webp", "neck6": "./art/24f11815245cdf.webp", "wrist6": "./art/134bbd3d8c9182.webp", "gloves6": "./art/743b234396b21b.webp", "boots6": "./art/4a738740db0b75.webp", "outfit6": "./art/7bcebe2a35bbe4.webp", "back6": "./art/2289265f1e6afa.webp", "weapon6": "./art/2635b5867ec92c.webp"};
var VER='23681',BASE=(function(){var s=D.currentScript&&D.currentScript.src;return s?s.replace(/[^\/]*$/,''):'./'})();
var art={},wait={};
function idx(){try{return B.character().index}catch(e){return -1}}
function kind(i){i=i===undefined?idx():i;return i===1?'mfairy':i===4?'fknight':i>=5&&i<=7?'fairy':i>=0&&i<=3?'knight':''}
function has(g){try{g=g||B.load();return (g.owned||[]).some(function(id){return /6$/.test(id)})}catch(e){return false}}
function is6(id){return typeof id==='string'&&/^(head|neck|wrist|gloves|boots|outfit|back|weapon)6$/.test(id)}
function icon(id){var i=idx(),a=(i===0||i===1||i===4)&&art[kind(i)]&&art[kind(i)].icons;return a&&a[id]||ICONS[id]||''}
/* ── 그림 받기 ── */
function load(k){k=k||kind();if(!k||art[k])return Promise.resolve(!!art[k]);if(wait[k])return wait[k];
  return wait[k]=new Promise(function(ok){var s=D.createElement('script'),t=setTimeout(function(){ok(false)},25000);s.src=BASE+'jw-celestial-'+k+'.js?v='+VER;
    s.onload=function(){clearTimeout(t);ok(!!art[k])};s.onerror=function(){clearTimeout(t);s.remove();setTimeout(function(){delete wait[k]},8000);ok(false)};D.head.appendChild(s)})}
function ready(){return has()?Promise.race([load(),new Promise(function(r){setTimeout(function(){r(false)},9000)})]):Promise.resolve(false)}
function put(P,a){if(!P)return;var v,s,k;
  for(v in a.views)for(s in a.views[v])if(P.views[v]&&P.views[v][s])P.views[v][s]['6']=a.views[v][s];
  for(v in a.hold.views)for(s in a.hold.views[v])(P.hold.views[v][s]=P.hold.views[v][s]||{})['6']=a.hold.views[v][s];
  ['hand','wristH','fist','ang'].forEach(function(k){for(var v in a.hold[k])P.hold[k][v]['6']=a.hold[k][v]});
  P.weaponHeld['6']=a.weaponHeld;if(a.capeX6)P.capeX6=a.capeX6}
function add(k,a){var P=k==='fairy'?W.JWChibiRoom.parts():k==='knight'?W.JWKnightRoom.parts():W.JWChibi4Room.partsOf(k==='mfairy'?1:4);try{put(P,a);
    if(W.JW_BATTLE_CHIBI)W.JW_BATTLE_CHIBI[k]['6']=a.battle;var x=W.JW_FAIRY_DIR_ART_EXTRA=W.JW_FAIRY_DIR_ART_EXTRA||{};x[k==='fairy'?'6':k+'6']=a.village;
    art[k]=a;setTimeout(refresh,0)}catch(e){console.warn('천상 그림 연결 실패',e)}}
/* 홈·장비실을 새 그림으로 다시 그림(문제 푸는 중에는 건드리지 않음) */
function refresh(){D.querySelectorAll('#labGearOverlay iframe').forEach(function(f){try{var w=f.contentWindow;if(w&&typeof w.draw==='function')w.draw()}catch(e){}});
  try{var h=D.getElementById('jq38ui'),r=h&&h.shadowRoot,x=r&&r.querySelector('[data-action=explore]'),o=D.getElementById('labGearOverlay');if(x&&x.getClientRects().length&&(!o||o.hidden)&&typeof W.menu==='function')W.menu()}catch(e){}}
/* ── 아이콘 ── */
var oE=B.elfThumb,oM=B.mythicThumb,oH=B.elfHTML,oI=B.mythicHTML;
function down(eq){var o={};Object.keys(eq||{}).forEach(function(k){o[k]=is6(eq[k])?eq[k].slice(0,-1)+'5':eq[k]});return o}
function own(){var i=idx();return i===0||i===1||i===4||i===5}
B.elfThumb=function(id){return is6(id)&&icon(id)||oE.apply(this,arguments)};
B.mythicThumb=function(id){return is6(id)&&icon(id)||oM.apply(this,arguments)};
B.elfHTML=function(eq){var a=[].slice.call(arguments);if(!own())a[0]=down(eq);return oH.apply(this,a)};
B.mythicHTML=function(eq){var a=[].slice.call(arguments);if(!own())a[0]=down(eq);return oI.apply(this,a)};
/* ── 천상 주기 ── */
function grant(wear){var g=B.load(),en=Object.assign({},g.enhancements||{}),o=(g.owned||[]).slice(),eq=Object.assign({},g.eq||{});
  SL.forEach(function(s){var id=s+'6';if(o.indexOf(id)<0){o.push(id);en[id]=Math.min(12,Math.max(0,Math.floor(Number(en[s+'5'])||0)))}if(wear)eq[s]=id});
  B.save(Object.assign({},g,{owned:o,enhancements:en,eq:eq}));
  var n=B.load(),ok=SL.every(function(s){return n.owned.indexOf(s+'6')>=0});if(ok)load().then(refresh);return ok}
/* 반짝이는 축하(3초) */
function sparkle(){var d=D.createElement('div');d.setAttribute('aria-hidden','true');d.style.cssText='position:fixed;inset:0;z-index:2147483400;pointer-events:none;overflow:hidden';
  var h='<style>@keyframes jwCeP{0%{transform:translateY(0) rotate(0);opacity:0}15%{opacity:1}100%{transform:translateY(-92vh) rotate(220deg);opacity:0}}@media(prefers-reduced-motion:reduce){.jwCeS{display:none}}</style>';
  for(var i=0;i<44;i++)h+='<span class="jwCeS" style="position:absolute;left:'+(2+i*23%96)+'%;bottom:-24px;font-size:'+(16+i%4*8)+'px;color:'+['#fff','#bfe6ff','#ffc6f0','#ffe9a8'][i%4]+';text-shadow:0 0 8px #fff;animation:jwCeP '+(2+i%5*.35)+'s ease-out '+(i%9*.12)+'s both">'+['✦','★','✧'][i%3]+'</span>';
  d.innerHTML=h;D.body.appendChild(d);setTimeout(function(){d.remove()},4600)}
W.JWCelestial={add:add,load:load,ready:ready,has:has,is6:is6,icon:icon,grant:grant,sparkle:sparkle,kind:kind,slots:SL,loaded:function(k){return !!art[k||kind()]}};
var last='';setInterval(function(){try{var k=kind();if(!k||art[k]||!has())return;if(last!==k||!wait[k]){last=k;load(k)}}catch(e){}},1500);
})(window);

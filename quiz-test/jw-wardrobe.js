/* V236.63 내 옷장 (겉모습만 바꿈: 장비·능력·재료는 건드리지 않음)
   - 부위 8개마다 가진 장비 모습을 골라 섞어 입기, 안 보이게 하기, 색 바꾸기, 코디 저장 3칸, 🎲 섞기.
   - 고른 모습은 "그때 입고 있던 장비"와 함께 저장 → 장비를 새로 바꿔 입으면 그 부위는 새 장비가 보임.
   - 여요정은 크리스마스 옷(등급 키 7)을 날짜와 상관없이 옷장에서 입을 수 있음.
   - 색 2개는 처음부터, 나머지는 물감 방울(처음 1개 + 30문제마다 1개)로 아이가 골라서 엶.
   연결: jw-equiproom-chibi.js / jw-knight-room.js / jw-char4-room.js 의 html()·sig() 가 apply·paint·dsig 를 부름. 이 파일이 없으면 예전 그대로.
   저장: little_lab_wardrobe_v1_<탐험가>(little_lab_ 로 시작해야 백업 파일에 들어감). 끄기: ?wardrobe=0 */
(function(W){'use strict';
if(W.JWWardrobe||/[?&]wardrobe=0\b/.test(location.search))return;
var D=document,SLOTS=['head','outfit','back','weapon','boots','gloves','wrist','neck'];
var SN={head:'머리',outfit:'옷',back:'등',weapon:'무기',boots:'신발',gloves:'장갑',wrist:'팔찌',neck:'목걸이'};
var RN=['일반','고급','희귀','영웅','전설','신화','천상','크리스마스'];
/* 색: [이름, 보이는 색, 색상각, 진하기, 밝기] */
var COL={pink:['분홍','#ff9cc6',335,.82,.74],sky:['하늘','#6cc7f5',200,.8,.66],red:['빨강','#e0334a',353,.76,.5],orange:['주황','#ff8f3a',24,.95,.6],yellow:['노랑','#ffd53d',47,.95,.62],green:['초록','#43b562',134,.5,.48],violet:['보라','#9a63e0',270,.66,.62],white:['하양','#f2f4fb',222,.3,.9],night:['밤하늘','#2c3566',231,.42,.28]};
var FREE=['pink','sky'],PER=30;
var GROUP={outfit:'outfit',neck:'outfit',wrist:'outfit',gloves:'outfit',head:'head',back:'back',boots:'boots',weapon:'weapon'};
/* 반짝이 효과: 구름 탑 수호자 선물. [이름, 그림, 떨어짐(1)/떠오름(-1)/반짝(0)] */
var FX={petal:['꽃잎','🌸',1],bubble:['물방울','🫧',-1],wind:['바람잎','🍃',1],gem:['보석빛','💎',0],snow:['눈송이','❄️',1],star:['별가루','⭐',0],heart:['두근두근 하트','💗',-1],bolt:['번개','⚡',0],moon:['달빛','🌙',1],planet:['행성','🪐',-1]};
function fxHtml(id){var f=FX[id],h='';if(!f)return '';for(var i=0;i<14;i++){var L=i%2,x=L?395+(i*37)%75:10+(i*41)%75,y=f[2]?(f[2]>0?-20:660):40+(i*83)%560,d=(3.4+i%5*.5).toFixed(1),z=20+i%3*8;
    h+='<text x="'+x+'" y="'+y+'" font-size="'+z+'" style="animation:jwFx'+(f[2]>0?'D':f[2]<0?'U':'T')+' '+d+'s '+(f[2]?'linear':'ease-in-out')+' -'+(i*.77).toFixed(2)+'s infinite;transform-box:fill-box;transform-origin:center">'+f[1]+'</text>'}
  return '<style>@keyframes jwFxD{0%{transform:translate(0,0) rotate(0);opacity:0}12%,85%{opacity:.95}100%{transform:translate(14px,660px) rotate(200deg);opacity:0}}@keyframes jwFxU{0%{transform:translate(0,0);opacity:0}12%,80%{opacity:.95}100%{transform:translate(12px,-640px);opacity:0}}@keyframes jwFxT{0%,100%{transform:scale(.3);opacity:.1}50%{transform:scale(1.15);opacity:1}}</style><svg class="jw-fx" viewBox="0 0 480 640" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible">'+h+'</svg>'}
var force=null;
function who(){if(force)return force;var p='';try{p=player}catch(e){}return p||''}
function key(p){return 'little_lab_wardrobe_v1_'+encodeURIComponent(p)}
var memK='',mem=null;
function st(){var p=who();if(!p)return null;var k=key(p);if(k===memK&&mem)return mem;var s=null;try{s=JSON.parse(localStorage.getItem(k)||'null')}catch(e){}
  s=s&&typeof s==='object'?s:{};s.look=s.look||{};s.dye=s.dye||{};s.open=Array.isArray(s.open)?s.open:[];s.codi=Array.isArray(s.codi)?s.codi:[];s.got=Number(s.got)||0;s.bonus=Number(s.bonus)||0;s.fx=Array.isArray(s.fx)?s.fx:[];memK=k;mem=s;return s}
function save(){if(force||!mem)return;try{localStorage.setItem(memK,JSON.stringify(mem))}catch(e){}}
function bridge(){return W.LabGearBridge}
function idx(){try{return bridge().character().index}catch(e){return -1}}
function realEq(){try{return bridge().load().eq||{}}catch(e){return {}}}
function room(i){i=i===undefined?idx():i;return i===5?W.JWChibiRoom:i===0?W.JWKnightRoom:(i===1||i===4)?W.JWChibi4Room:null}
function xc(eq){try{return W.JWXmasCostume&&idx()===5?W.JWXmasCostume.apply(eq||{}):eq}catch(e){return eq}}
/* ── 겉모습 바꾸기 ── */
function apply(eq,fairyRoom){eq=eq||{};if(eq.__jwd)return eq;var base=eq;
  if(fairyRoom)try{base=W.JWXmasCostume&&W.JWXmasCostume.apply?W.JWXmasCostume.apply(eq):eq}catch(e){}
  var s=st(),o={},k;for(k in base)o[k]=base[k];
  if(s)SLOTS.forEach(function(sl){var w=s.look[sl];if(!w||w.was!==(eq[sl]||''))return;if(w.id==='x')delete o[sl];else if(w.id==='real'){if(eq[sl])o[sl]=eq[sl];else delete o[sl]}else if(fairyRoom||!/7$/.test(w.id))o[sl]=w.id});
  Object.defineProperty(o,'__jwd',{value:true});return o}
function dsig(){var s=st();if(!s)return '';var d='';['head','outfit','back','weapon','boots'].forEach(function(k){if(s.dye[k])d+=k[0]+s.dye[k]});if(s.fxOn)d+='F'+s.fxOn;return d?'d'+d:''}
/* ── 색 바꾸기: 그림 조각 → 부위 알아내기 ── */
var maps=new Map(),uidN=0,byUid={};
function reg(P){var m=maps.get(P),c6=!!P.views.front.head['6'];if(m&&m.c6===c6)return m;m=new Map();m.c6=c6;maps.set(P,m);
  function add(e,slot,r){var u=e&&e[e.length-1];if(typeof u!=='string'||m.has(u))return;var id=++uidN;byUid[id]={src:u,slot:slot,r:r};m.set(u,id)}
  function each(o,slot){for(var r in o||{})add(o[r],slot,r)}
  for(var v in P.views)for(var sl in P.views[v])each(P.views[v][sl],sl==='cape'?'back':sl);
  for(var v2 in P.capeX||{})for(var l in P.capeX[v2])add(P.capeX[v2][l],'back','5');for(var v6 in P.capeX6||{})for(var l6 in P.capeX6[v6])add(P.capeX6[v6][l6],'back','6');
  each(P.weaponHeld,'weapon');var H=P.hold;if(H){for(var hv in H.views||{})for(var hs in H.views[hv])each(H.views[hv][hs],hs);
    for(var a in H.wristH||{})each(H.wristH[a],'wrist');for(var b in H.hand||{})each(H.hand[b],'gloves')}
  return m}
var done={},wait={};
function paint(html,P){var s=st();if(!s||!dsig())return html;var m=reg(P);
  return html.replace(/<img([^>]*?)src="(data:[^"]+)"/g,function(all,pre,u){var id=m.get(u);if(!id)return all;var c=s.dye[GROUP[byUid[id].slot]];if(!c||!COL[c])return all;var k=id+'|'+c;
    if(done[k])return '<img'+pre+'src="'+done[k]+'"';dyeReq(k);return '<img'+pre+'data-jwd="'+k+'" src="'+u+'"'})+(s.fxOn?fxHtml(s.fxOn):'')}
function dyeReq(k){if(wait[k])return;wait[k]=1;var q=k.split('|'),b=byUid[q[0]];dyeImg(b.src,b.slot,b.r,q[1]).then(function(u){done[k]=u||b.src;swap(k)})}
function docs(){var r=[D];D.querySelectorAll('*').forEach(function(e){if(e.shadowRoot)r.push(e.shadowRoot)});D.querySelectorAll('#labGearOverlay iframe').forEach(function(f){try{if(f.contentDocument)r.push(f.contentDocument)}catch(e){}});return r}
function swap(k){docs().forEach(function(r){r.querySelectorAll('[data-jwd="'+k+'"]').forEach(function(i){i.src=done[k];i.removeAttribute('data-jwd')})})}
/* 살갗·머리카락·금장식은 빼고 천·가죽·쇠만 칠함 */
function mask(slot,r,h,s,v){r=String(r);var skin=h>=8&&h<=40&&s>.1&&s<.56&&v>.78,warm=h>10&&h<62;
  if(slot==='back'||slot==='weapon'||slot==='boots'){if(v<.16)return 0;if(slot==='boots'&&skin)return 0;
    if(h>=36&&h<=(r==='1'?51:60)&&s>.45&&v>.55&&r!=='4'&&r!=='5')return 0;return 1}
  if(r==='1'&&h>=50&&h<62&&s>.3&&v>.1&&v<.72)return 1;
  if(!warm&&h<330&&h>=62)return s>.16&&v>.1?1:0;
  if(h>=330||h<=10)return s>.52&&v>.2?1:0;
  if(slot==='head')return 0;if(r==='0')return h<34&&s>.35&&v<.6&&v>.18?1:0;
  return 0}
function hsv(R,G,B){var a=Math.max(R,G,B),i=Math.min(R,G,B),d=a-i,h=0;if(d){h=a===R?((G-B)/d)%6:a===G?(B-R)/d+2:(R-G)/d+4;h*=60;if(h<0)h+=360}return [h,a?d/a:0,a/255]}
function dyeImg(src,slot,r,c){return new Promise(function(ok){var im=new Image();im.onerror=function(){ok('')};im.onload=function(){try{
  var w=im.naturalWidth,h=im.naturalHeight,cv=D.createElement('canvas');cv.width=w;cv.height=h;var x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);
  var I=x.getImageData(0,0,w,h),p=I.data,n=w*h,M=new Uint8Array(n),i,t;
  for(i=0;i<n;i++){if(p[i*4+3]<12)continue;t=hsv(p[i*4],p[i*4+1],p[i*4+2]);M[i]=mask(slot,r,t[0],t[1],t[2])}
  if(slot==='head'||(slot==='outfit'&&String(r)==='0'))keepBig(M,w,h,Math.round(n*(slot==='head'?.016:.004)));
  var sl=0,ss=0,cnt=0;for(i=0;i<n;i++)if(M[i]){var a=Math.max(p[i*4],p[i*4+1],p[i*4+2])/255,b=Math.min(p[i*4],p[i*4+1],p[i*4+2])/255;sl+=(a+b)/2;ss+=a?(a-b)/a:0;cnt++}
  if(cnt<n*.004){ok('');return}sl=Math.min(.9,Math.max(.12,sl/cnt));ss=Math.max(.1,ss/cnt);
  var T=COL[c],g=Math.pow(Math.log(T[4])/Math.log(sl),.85);
  for(i=0;i<n;i++)if(M[i]){var R=p[i*4]/255,G=p[i*4+1]/255,B=p[i*4+2]/255,mx=Math.max(R,G,B),mn=Math.min(R,G,B),l=Math.pow((mx+mn)/2,g),sa=T[3]*(.65+.35*Math.min(1,(mx?(mx-mn)/mx:0)/ss));
    var q=l<.5?l*(1+sa):l+sa-l*sa,z=2*l-q,H=T[2]/360;p[i*4]=ch(z,q,H+1/3);p[i*4+1]=ch(z,q,H);p[i*4+2]=ch(z,q,H-1/3)}
  x.putImageData(I,0,0);cv.toBlob(function(bl){ok(bl?URL.createObjectURL(bl):'')},'image/png')}catch(e){ok('')}};im.src=src})}
function ch(p,q,t){if(t<0)t+=1;if(t>1)t-=1;return Math.round(255*(t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p))}
/* 작은 덩어리(눈동자 등)는 칠하지 않음 */
function keepBig(M,w,h,min){var S=new Int32Array(w*h),Z=new Uint8Array(w*h);for(var i=0;i<M.length;i++){if(!M[i]||Z[i])continue;var a=0,b=0;S[b++]=i;Z[i]=1;while(a<b){var c=S[a++],x=c%w;
  if(x&&M[c-1]&&!Z[c-1]){Z[c-1]=1;S[b++]=c-1}if(x<w-1&&M[c+1]&&!Z[c+1]){Z[c+1]=1;S[b++]=c+1}if(c>=w&&M[c-w]&&!Z[c-w]){Z[c-w]=1;S[b++]=c-w}if(c+w<M.length&&M[c+w]&&!Z[c+w]){Z[c+w]=1;S[b++]=c+w}}
  if(b<min)for(a=0;a<b;a++)M[S[a]]=0}}
/* ── 물감 방울 ── */
function earned(){var p=who(),g='';try{g=grade}catch(e){}try{return Math.max(0,Math.floor(Number((JSON.parse(localStorage.getItem('little_lab_growth_v1_'+encodeURIComponent(p)+'_'+encodeURIComponent(g))||'{}')).earned)||0))}catch(e){return 0}}
function count(){var s=st();if(!s||force)return;var n=earned();if(s.last===undefined){s.last=n;save()}else if(n!==s.last){if(n>s.last)s.got+=n-s.last;s.last=n;save()}}
function drops(){var s=st();return s?Math.max(0,Math.min(Object.keys(COL).length-FREE.length,1+s.bonus+Math.floor(s.got/PER))-s.open.length):0}
function isOpen(c){var s=st();return FREE.indexOf(c)>=0||s.open.indexOf(c)>=0}
/* ── 바꾸기 ── */
function owned(slot){var o=[];try{o=(bridge().load().owned||[]).filter(function(id){return id.replace(/\d$/,'')===slot&&/[0-6]$/.test(id)})}catch(e){}
  var now=realEq()[slot];if(now&&o.indexOf(now)<0)o.push(now);o.sort();if(idx()===5&&W.JWXmasCostume)o.push(slot+'7');return o}
function shown(slot){return apply(realEq(),idx()===5)[slot]||'x'}
function setLook(slot,id){st().look[slot]={id:id,was:realEq()[slot]||''};save()}
function refresh(){D.querySelectorAll('#labGearOverlay iframe').forEach(function(f){try{var w=f.contentWindow;if(w&&typeof w.draw==='function')w.draw()}catch(e){}});
  try{var h=D.getElementById('jq38ui'),r=h&&h.shadowRoot,x=r&&r.querySelector('[data-action=explore]'),o=D.getElementById('labGearOverlay');if(x&&x.getClientRects().length&&(!o||o.hidden)&&typeof W.menu==='function')W.menu()}catch(e){}}
/* 크리스마스 버튼을 누르면 옷장에서 고른 모습보다 크리스마스가 먼저 */
function hookXmas(){var X=W.JWXmasCostume;if(!X||X.__jwd)return;X.__jwd=1;var a=X.all,b=X.set;X.all=function(v){var s=st();if(s){s.look={};save()}return a.apply(this,arguments)};X.set=function(sl,v){var s=st();if(s){delete s.look[sl];save()}return b.apply(this,arguments)}}
/* ── 창 ── */
var CSS='#jwWard{position:fixed;inset:0;z-index:2147483600;display:flex;background:linear-gradient(160deg,#3a2a66,#1b1236);color:#fff;font-family:inherit;box-sizing:border-box;padding:12px;gap:12px}#jwWard *{box-sizing:border-box}'+
'#jwWard button{font:inherit;color:inherit;cursor:pointer;margin:0;touch-action:manipulation}'+
'#jwWard .ww-l{flex:0 0 38%;display:flex;flex-direction:column;gap:8px;min-width:0}#jwWard .ww-stage{flex:1;min-height:0;border-radius:24px;background:radial-gradient(circle at 50% 35%,#fff6dc,#cdb7ff 70%);display:flex;align-items:center;justify-content:center;padding:10px;border:3px solid #f3d27a}'+
'#jwWard .ww-row{display:flex;gap:8px}#jwWard .ww-row button{flex:1;min-height:52px;border-radius:16px;border:2px solid #f3d27a;background:#4a3580;font-size:18px;font-weight:800;padding:2px 6px}'+
'#jwWard .ww-r{flex:1;min-width:0;display:flex;flex-direction:column;gap:9px}#jwWard .ww-top{display:flex;align-items:center;gap:8px}#jwWard .ww-top b{flex:1;font-size:26px;color:#ffe9b0}'+
'#jwWard .ww-x{width:54px;height:54px;border-radius:16px;border:2px solid #f3d27a!important;background:#2b2140;font-size:24px}'+
'#jwWard .ww-tabs{display:grid;grid-template-columns:repeat(9,1fr);gap:6px}#jwWard .ww-tabs button{min-height:54px;border-radius:14px;border:2px solid #7c66b8;background:#2d2152;font-size:17px;font-weight:800;padding:2px;white-space:nowrap}#jwWard .ww-tabs button[aria-pressed=true]{background:#ffd978;color:#3a2360;border-color:#fff}'+
'#jwWard .ww-grid{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:minmax(112px,auto);align-content:start;gap:9px;padding:8px}'+
'#jwWard .ww-it{position:relative;border-radius:18px;border:3px solid #b9a5e8;background:#fdf8ff;color:#3a2360;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px;font-size:15px;font-weight:800;height:120px}#jwWard .ww-it img{height:78px;max-width:100%;object-fit:contain}#jwWard .ww-it i{font-style:normal;font-size:48px;line-height:78px}'+
'#jwWard .ww-it[aria-pressed=true]{border-color:#2fa84f;background:#e9ffe9}#jwWard .ww-it[aria-pressed=true]::after{content:"✔";position:absolute;right:-5px;top:-7px;width:30px;height:30px;border-radius:50%;background:#2fa84f;color:#fff;line-height:30px;text-align:center}'+
'#jwWard .ww-dye{border-radius:20px;background:#2a1d4c;border:2px solid #7c66b8;padding:9px 12px}#jwWard .ww-dye p{margin:0 0 7px;font-size:16px;font-weight:700;color:#ffe9b0}#jwWard .ww-cols{display:grid;grid-template-columns:repeat(10,1fr);gap:7px}'+
'#jwWard .ww-c{position:relative;aspect-ratio:1;max-height:56px;width:100%;border-radius:50%;border:3px solid #fff;font-size:20px;padding:0;color:#3a2360}#jwWard .ww-c[aria-pressed=true]{outline:4px solid #ffd978;outline-offset:1px}#jwWard .ww-c[data-lock="1"]{opacity:.62;border-style:dashed}'+
'#jwWard .ww-msg{position:absolute;left:50%;bottom:150px;transform:translateX(-50%);background:#fff;color:#3a2360;border-radius:20px;padding:12px 22px;font-size:20px;font-weight:800;box-shadow:0 6px 20px #0007;max-width:90%}'+
'@media (max-width:760px){#jwWard{flex-direction:column;overflow:auto}#jwWard .ww-l{flex:0 0 44vh}#jwWard .ww-tabs{grid-template-columns:repeat(5,1fr)}#jwWard .ww-cols{grid-template-columns:repeat(5,1fr)}#jwWard .ww-c{justify-self:center;width:52px}#jwWard .ww-grid{flex:none}}'+
'.jwWardBtn{border:2px solid #f3d27a!important;border-radius:14px!important;background:linear-gradient(#7a4fc9,#4b2f8c)!important;color:#fff!important;font-weight:800!important;font-size:16px!important;min-height:44px!important;padding:4px 12px!important;cursor:pointer;white-space:nowrap}'+
'#labGearOverlay>header .jwWardBtn{flex:0 0 auto;margin:0 4px!important}';
function style(){if(D.getElementById('jwWardCss'))return;var s=D.createElement('style');s.id='jwWardCss';s.textContent=CSS;(D.head||D.documentElement).appendChild(s)}
var tab='head',codiMode='',msgT=0;
function thumb(slot,r){if(r==='7'){try{return W.JWXmasCostume.icons[slot]}catch(e){}}if(r==='6'&&W.JWCelestial)return W.JWCelestial.icon(slot+r);var i=idx(),P=room()&&room().parts&&room().parts(),e=null;
  if(i===5&&W.JWChibiRoom.icons[slot+r])return W.JWChibiRoom.icons[slot+r];
  if(P&&/^(head|outfit|back|boots)$/.test(slot))e=(P.views.front[slot]||{})[r];if(P&&slot==='weapon')e=(P.weaponHeld||{})[r];
  if(e)return e[e.length-1];return W.JWChibiRoom&&W.JWChibiRoom.icons[slot+r]||''}
function say(t){var p=D.getElementById('jwWard');if(!p)return;var m=p.querySelector('.ww-msg');if(!m){m=D.createElement('div');m.className='ww-msg';m.setAttribute('role','status');p.appendChild(m)}m.textContent=t;clearTimeout(msgT);msgT=setTimeout(function(){m.remove()},2600)}
function stage(){var b=D.querySelector('#jwWard .ww-stage');if(!b)return;b.innerHTML=room().html(realEq(),'main');b.querySelectorAll('button').forEach(function(x){x.remove()})}
function draw(){var p=D.getElementById('jwWard');if(!p)return;var s=st(),g=GROUP[tab],cur=tab==='fx'?'':shown(tab),dr=drops(),left=PER-s.got%PER,locked=Object.keys(COL).some(function(c){return !isOpen(c)});
  p.querySelectorAll('.ww-tabs button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.s===tab))});
  var isFx=tab==='fx';p.querySelector('.ww-dye').style.display=isFx?'none':'';
  if(isFx)p.querySelector('.ww-grid').innerHTML=Object.keys(FX).map(function(k){var o=s.fx.indexOf(k)>=0;return '<button type="button" class="ww-it" data-fx="'+k+'" aria-pressed="'+(s.fxOn===k)+'"'+(o?'':' style="opacity:.6"')+'><i>'+(o?FX[k][1]:'🔒')+'</i><span>'+FX[k][0]+'</span></button>'}).join('')+'<button type="button" class="ww-it" data-fx="" aria-pressed="'+!s.fxOn+'"><i>🙈</i><span>끄기</span></button>';
  else p.querySelector('.ww-grid').innerHTML=owned(tab).map(function(id){var r=id.slice(-1);return '<button type="button" class="ww-it" data-id="'+id+'" aria-pressed="'+(id===cur)+'"><img alt="" src="'+thumb(tab,r)+'"><span>'+RN[+r]+'</span></button>'}).join('')+
    '<button type="button" class="ww-it" data-id="x" aria-pressed="'+(cur==='x')+'"><i>🙈</i><span>안 보이게</span></button>';
  p.querySelector('.ww-dye p').textContent=(g==='outfit'?'🎨 옷·장갑 색':'🎨 '+SN[tab]+' 색')+(dr?' · 물감 방울 '+dr+'개! 🔒 색을 골라 열어요':locked?' · '+left+'문제 더 풀면 새 물감 방울':'');
  p.querySelector('.ww-cols').innerHTML='<button type="button" class="ww-c" data-c="" aria-label="원래 색" style="background:#fff" aria-pressed="'+!s.dye[g]+'">↺</button>'+Object.keys(COL).map(function(c){var o=isOpen(c);return '<button type="button" class="ww-c" data-c="'+c+'" data-lock="'+(o?0:1)+'" aria-label="'+COL[c][0]+(o?'':' 잠김')+'" aria-pressed="'+(s.dye[g]===c)+'" style="background:'+COL[c][1]+'">'+(o?'':'🔒')+'</button>'}).join('');
  p.querySelectorAll('[data-k]').forEach(function(b){var has=!!s.codi[+b.dataset.k];b.textContent=codiMode==='save'?'여기 저장':(has?'코디 ':'빈칸 ')+(+b.dataset.k+1);b.style.opacity=has||codiMode?'1':'.55'});
  stage()}
function open(t){if(!room()||!who()){return}close();if(t)tab=t;count();style();var p=D.createElement('div');p.id='jwWard';p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');p.setAttribute('aria-label','내 옷장');
  p.innerHTML='<div class="ww-l"><div class="ww-stage"></div><div class="ww-row"><button type="button" data-a="turn">↻ 돌리기</button><button type="button" data-a="mix">🎲 섞기</button><button type="button" data-a="real">장비대로</button></div><div class="ww-row"><button type="button" data-a="save">💾 저장</button><button type="button" data-k="0"></button><button type="button" data-k="1"></button><button type="button" data-k="2"></button></div></div>'+
   '<div class="ww-r"><div class="ww-top"><b>👗 내 옷장</b><button type="button" class="ww-x" data-a="close" aria-label="닫기">✕</button></div><div class="ww-tabs">'+SLOTS.map(function(s){return '<button type="button" data-s="'+s+'">'+SN[s]+'</button>'}).join('')+'<button type="button" data-s="fx">반짝이</button></div><div class="ww-grid"></div><div class="ww-dye"><p></p><div class="ww-cols"></div></div></div>';
  p.addEventListener('click',click);D.body.appendChild(p);codiMode='';draw()}
function close(){var p=D.getElementById('jwWard');if(p){p.remove();refresh()}}
/* 얼굴·머리카락만 있는 모자처럼 칠할 천이 없는 것은 알려 줌 */
function canDye(t,c){var id=shown(t),P=room().parts(),r=id.slice(-1),e;if(id==='x'){say('먼저 보이는 걸 골라요!');return}e=t==='weapon'?(P.weaponHeld||{})[r]:(P.views.front[t]||{})[r];if(!e)return;dyeImg(e[e.length-1],t,r,c).then(function(u){if(u)URL.revokeObjectURL(u);else say('이건 색이 안 바뀌어요. 다른 걸 골라 봐요!')})}
function click(e){var b=e.target.closest('button');if(!b)return;e.stopPropagation();var s=st(),a=b.dataset.a;
  if(b.dataset.s){tab=b.dataset.s;draw();return}
  if(b.dataset.fx!==undefined){var fk=b.dataset.fx;if(fk&&s.fx.indexOf(fk)<0){say('☁️ 구름 탑 수호자를 만나면 받아요!');return}if(fk)s.fxOn=fk;else delete s.fxOn;save();draw();return}
  if(b.dataset.id){var id=b.dataset.id;setLook(tab,id===realEq()[tab]?'real':id);draw();return}
  if(b.dataset.c!==undefined){var c=b.dataset.c,g=GROUP[tab];if(c&&!isOpen(c)){if(!drops()){say('문제를 '+(PER-s.got%PER)+'개 더 풀면 물감 방울이 생겨요!');return}s.open.push(c);say('🎨 '+COL[c][0]+' 물감을 열었어요!')}if(c)s.dye[g]=c;else delete s.dye[g];save();draw();if(c)canDye(tab,c);return}
  if(b.dataset.k!==undefined){var k=+b.dataset.k;if(codiMode==='save'){var o={look:{},dye:Object.assign({},s.dye),fx:s.fxOn||''};SLOTS.forEach(function(x){o.look[x]=shown(x)});for(var z=0;z<3;z++)if(!s.codi[z])s.codi[z]=null;s.codi[k]=o;save();codiMode='';draw();say('코디 '+(k+1)+'에 저장했어요!');return}
    var q=s.codi[k];if(!q){say('아직 비어 있어요. 💾 저장을 먼저 눌러요!');return}SLOTS.forEach(function(x){var v=q.look[x];if(v==='x'||owned(x).indexOf(v)>=0)setLook(x,v)});s.dye=Object.assign({},q.dye);if(q.fx)s.fxOn=q.fx;else delete s.fxOn;save();draw();return}
  if(a==='close')close();else if(a==='turn'){room().turn();stage()}
  else if(a==='save'){codiMode=codiMode?'':'save';draw();if(codiMode)say('어느 칸에 저장할까요?')}
  else if(a==='real'){SLOTS.forEach(function(x){setLook(x,'real')});s.dye={};delete s.fxOn;save();draw()}
  else if(a==='mix'){SLOTS.forEach(function(x){var o=owned(x);if(o.length)setLook(x,o[Math.floor(Math.random()*o.length)])});var cs=Object.keys(COL).filter(isOpen).concat(['']);['head','outfit','back','weapon','boots'].forEach(function(x){var c=cs[Math.floor(Math.random()*cs.length)];if(c)s.dye[x]=c;else delete s.dye[x]});save();draw()}}
/* ── 여는 버튼: 홈 캐릭터 아래, 장비실 위쪽 ── */
function ready(){return !!(who()&&room()&&(earned()>=10||Object.keys(realEq()).length))}
function mk(){var b=D.createElement('button');b.type='button';b.className='jwWardBtn';b.addEventListener('click',function(e){e.stopPropagation();e.preventDefault();open()});return b}
function label(b){var n=drops(),t='👗 내 옷장'+(n?' 🎨'+n:'');if(b.textContent!==t)b.textContent=t}
function buttons(){var ok=ready(),hd=D.querySelector('#labGearOverlay>header'),b=hd&&hd.querySelector('.jwWardBtn');
  if(hd&&ok){if(!b){b=mk();hd.insertBefore(b,hd.querySelector('#labGearClose'))}label(b)}else if(b)b.remove();
  var h=D.getElementById('jq38ui'),r=h&&h.shadowRoot,art=r&&r.querySelector('.equipped-art'),x=r&&r.querySelector('.jwWardBtn');
  if(!art||!ok){if(x)x.remove();return}var box=art.parentElement;if(x&&x.parentElement!==box){x.remove();x=null}
  if(!x){if(!r.getElementById('jwWardCss2')){var s=D.createElement('style');s.id='jwWardCss2';s.textContent=CSS.slice(CSS.indexOf('.jwWardBtn'),CSS.indexOf('#labGearOverlay>header'));r.appendChild(s)}x=mk();x.style.cssText='position:absolute;left:12px;bottom:6px;z-index:5';if(getComputedStyle(box).position==='static')box.style.position='relative';box.appendChild(x)}label(x)}
W.JWWardrobe={addDrop:function(n){var s=st();if(s){s.bonus+=n;save()}},full:function(){return !Object.keys(COL).some(function(c){return !isOpen(c)})},
  giveFx:function(k){var s=st();if(s&&FX[k]&&s.fx.indexOf(k)<0){s.fx.push(k);save()}},apply:apply,paint:paint,dsig:dsig,open:open,close:close,any:function(){var s=st();return !!s&&(Object.keys(s.look).length>0||!!dsig())},
  state:st,drops:drops,dyeImg:dyeImg,colors:COL,
  forPlayer:function(name,fn){var f=force,k=memK,m=mem;force=name;mem=null;try{return fn()}finally{force=f;memK=k;mem=m}},
  stamp:function(name){try{return localStorage.getItem(key(name))||''}catch(e){return ''}}};
D.addEventListener('DOMContentLoaded',function(){style();setInterval(function(){try{hookXmas();if(who()){count();buttons()}}catch(e){}},500)});
})(window);

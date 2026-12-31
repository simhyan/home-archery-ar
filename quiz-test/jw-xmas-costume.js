/* 크리스마스 꾸미기 옷(XMAS01): 여요정 겉모습만 크리스마스로(장비·능력은 그대로). 부위 8개 각각 켜기·끄기.
   장비실 🎄 버튼 → 부위 그림 8개(누르면 켜짐/꺼짐). 🎄 특별판을 끄면(jw-xmas.js) 원래 모습.
   장비실·홈 = jw-equiproom-chibi.js(등급 키 '7'), 전투 = 옷 켜면 크리스마스 한 장 그림, 마을 = 옷 켜면 크리스마스 걷기 그림.
   저장 키 jw_xmas_wear_v1. 끄기: ?xmas=0 */
(function(W){'use strict';
var ICONS={"head": "./art/4e6b36286f5717.webp", "neck": "./art/c840f73ab4d8ac.webp", "wrist": "./art/a1917e84efdcb2.webp", "outfit": "./art/88531eb42b21b0.webp", "gloves": "./art/1252c832b3ae2a.webp", "boots": "./art/efbb6508baee79.webp", "back": "./art/4213fb5d487054.webp", "weapon": "./art/318ea18b625362.webp"},SHEET="./art/351dacb250b9f3.webp",BATTLE={"src": "./art/e388eb28d96c7d.webp", "w": 346, "h": 658, "face": "./art/f3b142c43b98a2.webp"},RUDOLPH="./art/85b4d9d2d036b7.webp";
var SLOTS=['head','neck','wrist','outfit','gloves','boots','back','weapon'];
var NAMES={head:'산타 모자',neck:'체크 목도리',wrist:'금방울 털 팔찌',outfit:'크리스마스 드레스',gloves:'빨간 벙어리장갑',boots:'방울 털 부츠',back:'눈송이 날개',weapon:'사탕 지팡이'};
var KEY='jw_xmas_wear_v1',wear=(function(){try{var o=JSON.parse(localStorage.getItem(KEY)||'null');if(o)return o}catch(e){}var d={};SLOTS.forEach(function(s){d[s]=true});return d})();
(function(){var v=SLOTS.every(function(s){return wear[s]});SLOTS.forEach(function(s){wear[s]=v})})();
function save(){try{localStorage.setItem(KEY,JSON.stringify(wear))}catch(e){}}
function on(){try{if(W.JWXmas&&W.JWXmas.ended())return false;return !W.JWXmas||W.JWXmas.isOn()}catch(e){return true}}
function fairy(){try{return W.LabGearBridge.character().index===5}catch(e){return false}}
function active(){return on()&&fairy()}
var API=W.JWXmasCostume={slots:SLOTS,icons:ICONS,wear:wear,active:active,
  apply:function(eq){if(!active())return eq;var o={},k;for(k in eq)o[k]=eq[k];SLOTS.forEach(function(s){if(wear[s])o[s]=s+'7'});return o},
  dress:function(){return active()&&!!wear.outfit},
  set:function(s,v){wear[s]=!!v;save();refresh()},
  all:function(v){SLOTS.forEach(function(s){wear[s]=!!v});save();refresh()}};
/* 전투: 옷(드레스)을 켜면 여요정 그림을 크리스마스로 */
function wrapBattle(v){if(!v||!v.fairy||v.fairy.__x)return v;var t=v.fairy;
  v.fairy=new Proxy(t,{get:function(o,k){if(k==='__x')return true;if(typeof k==='string'&&/^[0-7]$/.test(k)&&API.dress())return BATTLE;return o[k]}});return v}
(function(){var held=W.JW_BATTLE_CHIBI;try{Object.defineProperty(W,'JW_BATTLE_CHIBI',{configurable:true,enumerable:true,get:function(){return held},set:function(v){held=wrapBattle(v)}})}catch(e){}if(held)wrapBattle(held)})();
/* 마을: 걷기 그림 키 'xmas' */
(function(){var held=W.JW_FAIRY_DIR_ART;function add(v){try{if(v&&v.sheets&&!v.sheets.xmas)v.sheets.xmas=SHEET}catch(e){}return v}
  try{Object.defineProperty(W,'JW_FAIRY_DIR_ART',{configurable:true,enumerable:true,get:function(){return held},set:function(v){held=add(v)}})}catch(e){}if(held)add(held)})();
var lowWrapped=false;
function wrapVillage(){var F=W.JWVillage&&W.JWVillage.Fairy;if(!F||lowWrapped||!F.lowest)return;var lo0=F.lowest;
  F.lowest=function(eq){var r=lo0.apply(this,arguments);if(API.dress()&&r){r=Object.assign({},r,{key:'xmas',name:'크리스마스 옷'})}return r};lowWrapped=true}
/* 장비실 🎄 창 */
var CSS='#jwXmasWearBtn{flex:0 0 40px;min-width:40px;min-height:34px;margin:0 4px!important;border:1px solid #e9c46a!important;border-radius:9px!important;background:#7a1020!important;color:#fff!important;font-size:20px!important;padding:0!important}'+
 '#jwXmasWear{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;background:rgba(10,12,24,.55)}'+
 '#jwXmasWear .box{background:linear-gradient(160deg,#8d1426,#5e0b18);border:3px solid #f3d27a;border-radius:22px;padding:14px 16px 16px;box-shadow:0 10px 30px rgba(0,0,0,.5);max-width:94vw}'+
 '#jwXmasWear .top{display:flex;align-items:center;gap:8px;margin-bottom:10px}#jwXmasWear .top b{flex:1;font-size:26px;color:#fff}'+
 '#jwXmasWear .top button{min-width:48px;min-height:48px;border-radius:14px;border:2px solid #f3d27a;background:#2b2140;color:#ffe9b8;font-size:22px}'+
 '#jwXmasWear .grid{display:grid;grid-template-columns:repeat(4,92px);gap:10px}'+
 '#jwXmasWear .grid button{position:relative;width:92px;height:92px;border-radius:18px;border:3px solid #f3d27a;background:#fff7ea;padding:6px}'+
 '#jwXmasWear .grid button img{width:100%;height:100%;object-fit:contain}'+
 '#jwXmasWear .grid button[aria-pressed=false]{background:#4a3a4a;border-color:#7d6b7d}#jwXmasWear .grid button[aria-pressed=false] img{filter:grayscale(1);opacity:.35}'+
 '#jwXmasWear .grid button::after{content:"✔";position:absolute;right:-6px;top:-8px;width:28px;height:28px;border-radius:50%;background:#2fa84f;color:#fff;font-size:17px;line-height:28px;text-align:center}'+
 '#jwXmasWear .grid button[aria-pressed=false]::after{display:none}';
function style(){if(document.getElementById('jwXmasWearCss'))return;var st=document.createElement('style');st.id='jwXmasWearCss';st.textContent=CSS;document.head.appendChild(st)}
function panel(){var p=document.getElementById('jwXmasWear');if(p){p.remove();return}
  p=document.createElement('div');p.id='jwXmasWear';p.setAttribute('role','dialog');p.setAttribute('aria-label','크리스마스 옷 입기');
  var g=SLOTS.map(function(s){return '<button type="button" data-s="'+s+'" aria-pressed="'+!!wear[s]+'"><img alt="" src="'+ICONS[s]+'"></button>'}).join('');
  p.innerHTML='<div class="box"><div class="top"><button type="button" data-a="back" aria-label="되돌아가기">↩</button><b>🎄</b><button type="button" data-a="all" aria-label="모두 입기 또는 벗기">👗</button><button type="button" data-a="home" aria-label="홈">⌂</button></div><div class="grid">'+g+'</div></div>';
  p.addEventListener('click',function(e){var b=e.target.closest('button');if(e.target===p){p.remove();return}if(!b)return;e.stopPropagation();
    var a=b.getAttribute('data-a');if(a==='back'){p.remove();return}
    if(a==='home'){p.remove();try{var c=document.getElementById('labGearClose');c&&c.click()}catch(x){}try{var h=document.getElementById('home');h&&h.click()}catch(x){}return}
    if(a==='all'){var any=SLOTS.some(function(s){return !wear[s]});API.all(any);p.querySelectorAll('[data-s]').forEach(function(x){x.setAttribute('aria-pressed',String(!!wear[x.getAttribute('data-s')]))});return}
    var s=b.getAttribute('data-s');API.set(s,!wear[s]);try{tiles()}catch(x){}b.setAttribute('aria-pressed',String(!!wear[s]))});
  document.body.appendChild(p)}
function refresh(){try{document.querySelectorAll('#labGearOverlay iframe').forEach(function(f){try{var w=f.contentWindow;if(w&&typeof w.draw==='function')w.draw()}catch(e){}})}catch(e){}
  try{var h=document.getElementById('jq38ui'),r=h&&h.shadowRoot,x=r&&r.querySelector('[data-action=explore]'),o=document.getElementById('labGearOverlay');
    if(x&&x.getClientRects().length&&(!o||o.hidden)&&typeof W.menu==='function')W.menu()}catch(e){}}
function installBtn(){var hd=document.querySelector('#labGearOverlay>header');var b=document.getElementById('jwXmasWearBtn');
  var show=!!hd&&active();if(!show){if(b)b.remove();return}if(b&&b.isConnected)return;
  b=document.createElement('button');b.id='jwXmasWearBtn';b.type='button';b.textContent='🎄';b.setAttribute('aria-label','크리스마스 옷');
  b.addEventListener('click',function(e){e.stopPropagation();panel()});hd.insertBefore(b,hd.querySelector('#labGearClose'))}
/* 장비 목록에 크리스마스 장비(부위마다 1개). 누르면 입기/벗기. 크리스마스가 지나면 사라짐 */
var TCSS='.jwx-item{position:relative;border-color:#e63946!important;background:linear-gradient(160deg,#5a0f1c,#2a1530)!important;--rank:#ff6b6b}.jwx-item .rank{color:#ffd166!important}.jwx-item[aria-pressed=false] img{opacity:.55}';
function worn(){return SLOTS.every(function(s){return wear[s]})}
function tiles(){var f=document.getElementById('labGearFrame'),d;try{d=f&&f.contentDocument}catch(e){}if(!d)return;var list=d.getElementById('items');
  var old=d.querySelectorAll('.jwx-item');if(!list||!active()){old.forEach(function(x){x.remove()});return}
  if(!d.getElementById('jwxCss')){var st=d.createElement('style');st.id='jwxCss';st.textContent=TCSS;d.head.appendChild(st)}
  var t=list.querySelector('.jwx-item');
  if(!t){t=d.createElement('button');t.type='button';t.className='item jwx-item';
    t.innerHTML='<img alt="" src="'+ICONS.outfit+'"><span class="name">크리스마스 의상</span><span class="rank"></span><span class="check" aria-hidden="true">✓</span>';
    t.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();API.all(!worn());paintTile(t)},true);list.insertBefore(t,list.firstChild)}
  paintTile(t)}
function paintTile(t){var w=worn();t.setAttribute('aria-pressed',String(w));t.setAttribute('aria-label','크리스마스 의상, '+(w?'입는 중, 누르면 벗기':'누르면 입기'));
  t.querySelector('.rank').textContent=w?'🎄 벗기':'🎄 입기';var c=t.querySelector('.check');if(c)c.style.display=w?'':'none'}
/* 루돌프(크리스마스 펫 1종, 등급 없음): 동행 펫이 있는 사람만. 켜면 동행 펫 자리에 루돌프가 나옴(성장·정수는 원래 펫 그대로). 12/26 사라짐 */
var RKEY='jw_xmas_rudolph_v1';
function rOn(){try{return localStorage.getItem(RKEY)!=='0'}catch(e){return true}}
function petState(){try{var x=null;try{if(typeof EXTRA_KEY==='function'){var raw=localStorage.getItem(EXTRA_KEY());x=raw?JSON.parse(raw):null}}catch(e){}if(!x&&typeof loadExtra==='function')x=loadExtra();var s=x&&x.petGrowthV12;if(!s||s.equipped===null||s.equipped===undefined)return null;var p=s.pets&&s.pets[s.equipped];return p&&p.stage>=1?s:null}catch(e){return null}}
function xmasOn(){try{return !!W.JWXmas&&W.JWXmas.isOn()&&!W.JWXmas.ended()}catch(e){return false}}
var RUD=W.JWRudolph={src:RUDOLPH,has:function(){return !!petState()},on:function(){return xmasOn()&&rOn()&&!!petState()},
  set:function(v){try{localStorage.setItem(RKEY,v?'1':'0')}catch(e){}paintR();try{var m=W.JW_VILLAGE_REFRESH;}catch(e){}}};
var RCSS='#jwRudolphCard{display:flex;align-items:center;gap:12px;margin:0 0 12px;padding:10px 14px;border-radius:18px;border:3px solid #f3d27a;background:linear-gradient(160deg,#8d1426,#4a0b18);color:#fff;width:100%;text-align:left;font:inherit;min-height:84px;cursor:pointer}'+
 '#jwRudolphCard img{width:72px;height:72px;object-fit:contain;flex:none}#jwRudolphCard b{font-size:20px;display:block}#jwRudolphCard small{font-size:14px;color:#ffe3a3}'+
 '#jwRudolphCard .sw{margin-left:auto;font-size:26px;flex:none}#jwRudolphCard[aria-disabled=true]{filter:grayscale(.8);opacity:.75;cursor:default}';
function paintR(){var c=document.getElementById('jwRudolphCard');if(!c)return;var has=RUD.has(),on=rOn()&&has;
  c.setAttribute('aria-disabled',String(!has));c.setAttribute('aria-pressed',String(on));
  c.querySelector('small').textContent=!has?'🔒 동행 펫이 있어야 함께 다녀요':on?'함께 다니는 중 · 누르면 원래 펫':'누르면 루돌프와 함께';
  c.querySelector('.sw').textContent=!has?'🔒':on?'✅':'⬜';c.setAttribute('aria-label','루돌프, '+c.querySelector('small').textContent)}
function rudolphCard(){var room=document.getElementById('jwPetRoom'),main=room&&room.querySelector('main'),c=document.getElementById('jwRudolphCard');
  if(!main||room.hidden||!xmasOn()){if(c&&!xmasOn())c.remove();return}
  if(!document.getElementById('jwRudolphCss')){var st=document.createElement('style');st.id='jwRudolphCss';st.textContent=RCSS;document.head.appendChild(st)}
  if(!c||!c.isConnected){c=document.createElement('button');c.type='button';c.id='jwRudolphCard';c.innerHTML='<img alt="" src="'+RUDOLPH+'"><span><b>🎄 루돌프</b><small></small></span><span class="sw" aria-hidden="true"></span>';
    c.addEventListener('click',function(e){e.stopPropagation();if(!RUD.has())return;RUD.set(!rOn())});main.insertBefore(c,main.firstChild)}
  paintR()}
W.addEventListener('jwxmas',refresh);
function tick(){style();wrapVillage();try{rudolphCard()}catch(e){}try{tiles()}catch(e){}}
document.addEventListener('DOMContentLoaded',function(){tick();setInterval(tick,300)});
})(window);

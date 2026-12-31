/* 크리스마스 특별판(XMAS01): 캐롤 BGM·마을 눈·🎄 켜기/끄기. index <head>에서 jq-bgm-v27보다 먼저 읽어야 함.
   끄기: 🎄 버튼 또는 주소 ?xmas=0. 저장 키 jw_xmas_v1('0'=끔). 음악 파일 xmas/*.mp3 */
(function(W){'use strict';
const KEY='jw_xmas_v1';
/* 크리스마스 기간: 12월 26일 0시(기기 시각)부터 끝 → 크리스마스 장비·눈·캐롤·🎄 버튼 모두 사라지고 저장도 지움. 시험: ?xmasdate=2026-12-27 */
const END=new Date(2026,11,26,0,0,0);
const NOW=(()=>{try{const v=new URLSearchParams(location.search).get('xmasdate');if(v){const [y,m,d]=v.split('-').map(Number);return new Date(y,m-1,d,12)}}catch(e){}return null})();
const ended=()=>((NOW||new Date())>=END);
const q=(()=>{try{return new URLSearchParams(location.search).get('xmas')}catch(e){return null}})();
let on=ended()?false:q==='0'?false:q==='1'?true:(()=>{try{return localStorage.getItem(KEY)!=='0'}catch(e){return true}})();
/* V236.56: 느리고 무거운 캐롤 → 발랄한 편곡(xmas2_*). 예전 곡은 xmas_* 로 남아 있음 */
const SONG={login:'deckthehalls',village:'jinglebells',quiz:'wewish',finish:'joytotheworld',chests:'joytotheworld',
  gear:'wenceslas',bag:'wenceslas',workshop:'deckthehalls',blueprints:'wenceslas',salvage:'deckthehalls'};
W.JWXmas={ended,end:END,isOn:()=>on&&!ended(),set(v){if(ended())v=false;on=!!v;try{localStorage.setItem(KEY,on?'1':'0')}catch(e){}paint();applyVillage();try{W.dispatchEvent(new CustomEvent('jwxmas',{detail:{on}}))}catch(e){}}};
W.JWXmasSong=k=>on&&!ended()&&SONG[k]?'xmas/xmas2_'+SONG[k]+'.mp3':null;
/* 🎄 버튼(♫ 옆) */
let btn=null,btn2=null;
function paint(){for(const b of [btn,btn2]){if(!b)continue;b.style.opacity=on?'1':'.45';b.setAttribute('aria-pressed',String(on));b.title=on?'크리스마스 끄기':'크리스마스 켜기';b.setAttribute('aria-label',b.title);}document.documentElement.classList.toggle('jw-xmas',on);}
/* 홈 화면(jq38ui 그림자 화면) ♫ 옆에도 🎄 */
function install2(){if(ended())return;const h=document.getElementById('jq38ui'),r=h&&h.shadowRoot,m=r&&r.getElementById('music');if(!m||btn2&&btn2.isConnected&&btn2.parentNode===m.parentNode)return;
  btn2=document.createElement('button');btn2.id='jwXmasToggle2';btn2.type='button';btn2.className='smallbtn';btn2.textContent='🎄';
  btn2.addEventListener('click',e=>{e.stopPropagation();W.JWXmas.set(!on);});m.parentNode.insertBefore(btn2,m);paint();}
function install(){if(ended()){for(const b of [btn,btn2])b&&b.remove();return}const m=document.getElementById('jqBgmToggle');if(!m||btn&&btn.isConnected)return;
  btn=document.createElement('button');btn.id='jwXmasToggle';btn.type='button';btn.className='pill';btn.textContent='🎄';
  btn.style.cssText='min-width:40px;padding:4px 8px;font-size:20px;line-height:1';
  btn.addEventListener('click',e=>{e.stopPropagation();W.JWXmas.set(!on);});m.parentNode.insertBefore(btn,m);paint();}
/* 마을: 크리스마스 동안 늘 눈(시간대는 그대로), 날씨 효과를 꺼 둔 경우는 존중 */
let wrapped=false;
function applyVillage(){const E=W.JWVillage&&W.JWVillage.Env;if(!E)return;
  if(!wrapped){const t0=E.target.bind(E);E.target=function(){const r=t0();if(on&&!ended()&&E.isOn&&E.isOn())return{time:r.time,weather:'snow'};return r;};wrapped=true;}
  E.changed=performance.now();}
/* 눈 쌓인 느낌: 마을 화면 아래쪽 흰 안개 + 큰 눈송이 몇 개(가볍게) */
const css=`html.jw-xmas #jwVillage .jwv-stage::after{content:'';position:absolute;left:0;right:0;bottom:0;height:22%;pointer-events:none;
 background:linear-gradient(to top,rgba(255,255,255,.38),rgba(255,255,255,0));z-index:3}
html.jw-xmas #jwVillage .jwv-stage{position:relative}`;
function style(){if(document.getElementById('jwXmasStyle'))return;const s=document.createElement('style');s.id='jwXmasStyle';s.textContent=css;(document.head||document.documentElement).appendChild(s);}
let swept=false;function sweep(){if(swept||!ended())return;swept=true;on=false;try{localStorage.removeItem(KEY);localStorage.removeItem('jw_xmas_wear_v1');localStorage.removeItem('jw_xmas_rudolph_v1')}catch(e){}document.documentElement.classList.remove('jw-xmas');}
function tick(){sweep();install();try{install2()}catch(e){}applyVillage();}
document.addEventListener('DOMContentLoaded',()=>{style();paint();tick();setInterval(tick,700);});
})(window);

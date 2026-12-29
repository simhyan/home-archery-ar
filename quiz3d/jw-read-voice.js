/* JW 읽기 목소리 조절 v1 (독립 스크립트, 오디오 엔진과 무관). 게임 코드는 건드리지 않고 speechSynthesis.speak 만 감싼다.
 * 높낮이·속도·음량·한국어 음성 선택을 기억(localStorage jw_read_voice_v1). 끄기: ?readvoice=0
 * 음성 엔진 교체·음성 내려받기는 기기 설정에서만 가능(웹에서 불가). */
(function(){
'use strict';
if(window.JWReadVoice||/[?&]readvoice=0/.test(location.search))return;
const ss=window.speechSynthesis;if(!ss||typeof SpeechSynthesisUtterance==='undefined')return;
const KEY='jw_read_voice_v1',DEF={pitch:1,rate:1,volume:1,voice:''};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let S=Object.assign({},DEF);
try{const j=JSON.parse(localStorage.getItem(KEY)||'null');if(j&&typeof j==='object'){for(const k of ['pitch','rate','volume'])if(isFinite(+j[k]))S[k]=+j[k];if(typeof j.voice==='string')S.voice=j.voice}}catch(e){}
S.pitch=clamp(S.pitch,.6,1.8);S.rate=clamp(S.rate,.6,1.4);S.volume=clamp(S.volume,0,1);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const koVoices=()=>{try{return (ss.getVoices()||[]).filter(v=>/^ko/i.test((v.lang||'').replace('_','-')))}catch(e){return []}};
function apply(u){
  if(!u||u.__jwrv)return u;u.__jwrv=1;
  try{u.pitch=clamp((u.pitch==null?1:u.pitch)*S.pitch,0,2);u.rate=clamp((u.rate||1)*S.rate,.3,2.5);u.volume=clamp((u.volume==null?1:u.volume)*S.volume,0,1);
    if(S.voice&&/^ko/i.test(u.lang||'ko')){const v=koVoices().find(x=>x.name===S.voice);if(v)u.voice=v}}catch(e){}
  return u}
const orig=ss.speak;ss.speak=function(u){try{apply(u)}catch(e){}return orig.call(this,u)};
const API=window.JWReadVoice={get:()=>Object.assign({},S),set(k,v){if(!(k in DEF))return;S[k]=k==='voice'?String(v||''):+v;save()},reset(){S=Object.assign({},DEF);save()},
  test(){try{ss.cancel();const u=new SpeechSynthesisUtterance('사과가 세 개 있어요. 두 개를 더 받으면 모두 몇 개일까요?');u.lang='ko-KR';u.rate=.9;ss.speak(u)}catch(e){}}};
/* ---------- 조절창 ---------- */
const PRE=[['보통',1],['낭랑하게',1.2],['아주 낭랑하게',1.4]];
function build(){
  if(document.getElementById('jwRvBtn'))return;
  const st=document.createElement('style');st.textContent=`#jwRvBtn{position:fixed;left:8px;bottom:34px;z-index:2147481990;width:38px;height:38px;border-radius:50%;border:1px solid #8c78b4;background:#2b2740cc;color:#fff;font-size:18px;opacity:.55;padding:0;cursor:pointer}
#jwRvBtn:hover,#jwRvBtn:focus,#jwRvBtn.on{opacity:1}
#jwRvPanel{position:fixed;left:8px;bottom:78px;z-index:2147481991;display:none;width:min(330px,92vw);max-height:72vh;overflow:auto;background:#1d1a30f5;color:#f2eefc;border:1px solid #8c78b4;border-radius:14px;padding:12px 14px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 24px #0008}
#jwRvPanel h4{margin:0 0 8px;font-size:15px;color:#edcc80}#jwRvPanel .r{display:grid;grid-template-columns:64px 1fr 40px;gap:8px;align-items:center;margin:8px 0}#jwRvPanel input[type=range]{width:100%;height:28px}
#jwRvPanel .b{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}#jwRvPanel button{min-height:38px;padding:6px 10px;border-radius:10px;border:1px solid #6b5f95;background:#3b3558;color:#fff;font:inherit;cursor:pointer}
#jwRvPanel button.sel{background:#7a5cc7;border-color:#cdb7ff}#jwRvPanel button.go{background:#2f7d57;border-color:#7fd3a6}#jwRvPanel select{width:100%;min-height:36px;border-radius:8px;background:#2b2740;color:#fff;border:1px solid #6b5f95;font:inherit}
#jwRvPanel small{color:#bdb3d6;display:block;margin-top:6px}`;document.head.appendChild(st);
  const b=document.createElement('button');b.id='jwRvBtn';b.type='button';b.textContent='🗣';b.title='읽기 목소리';b.setAttribute('aria-label','읽기 목소리 조절');
  const p=document.createElement('div');p.id='jwRvPanel';p.setAttribute('role','dialog');p.setAttribute('aria-label','읽기 목소리 조절');
  function place(){const a=document.getElementById('jwAudioBtn');b.style.bottom=a?'80px':'34px';p.style.bottom=a?'124px':'78px'}
  function render(){
    const vs=koVoices();
    p.innerHTML=`<h4>🗣 문제 읽는 목소리</h4>
<div class=b>${PRE.map(([n,v])=>`<button type=button data-pre="${v}" class="${Math.abs(S.pitch-v)<.011?'sel':''}">${n}</button>`).join('')}</div>
<div class=r><span>높낮이</span><input type=range min=.6 max=1.8 step=.05 value="${S.pitch}" data-k=pitch><b>${S.pitch.toFixed(2)}</b></div>
<div class=r><span>빠르기</span><input type=range min=.6 max=1.4 step=.05 value="${S.rate}" data-k=rate><b>${S.rate.toFixed(2)}</b></div>
<div class=r><span>크기</span><input type=range min=0 max=1 step=.05 value="${S.volume}" data-k=volume><b>${Math.round(S.volume*100)}</b></div>
<div><select data-k=voice aria-label="목소리 고르기"><option value="">기기 기본 목소리</option>${vs.map(v=>`<option value="${v.name.replace(/"/g,'&quot;')}" ${v.name===S.voice?'selected':''}>${v.name.replace(/</g,'&lt;')}</option>`).join('')}</select></div>
<div class=b><button type=button class=go data-a=test>▶ 들어 보기</button><button type=button data-a=reset>처음으로</button><button type=button data-a=close>닫기</button></div>
<small>${vs.length>1?'':'이 기기는 한국어 목소리가 하나만 보여요. '}다른 목소리를 받으려면 기기 설정의 "글자 읽어주기"에서 바꿔 주세요.</small>`}
  p.addEventListener('input',e=>{const k=e.target.dataset.k;if(!k||k==='voice')return;API.set(k,e.target.value);e.target.nextElementSibling.textContent=k==='volume'?Math.round(S.volume*100):(+S[k]).toFixed(2);if(k==='pitch')p.querySelectorAll('[data-pre]').forEach(x=>x.classList.toggle('sel',Math.abs(S.pitch-(+x.dataset.pre))<.011))});
  p.addEventListener('change',e=>{if(e.target.dataset.k==='voice'){API.set('voice',e.target.value);API.test()}});
  p.addEventListener('click',e=>{const t=e.target;if(t.dataset.pre){API.set('pitch',t.dataset.pre);render();API.test()}
    else if(t.dataset.a==='test')API.test();else if(t.dataset.a==='reset'){API.reset();render()}else if(t.dataset.a==='close')toggle(false)});
  function toggle(on){const show=on==null?p.style.display!=='block':on;p.style.display=show?'block':'none';b.classList.toggle('on',show);if(show){place();render()}}
  b.addEventListener('click',e=>{e.stopPropagation();toggle()});
  document.body.appendChild(b);document.body.appendChild(p);place();setInterval(place,2000);
  try{ss.addEventListener('voiceschanged',()=>{if(p.style.display==='block')render()})}catch(e){}
  API.open=()=>toggle(true);API.close=()=>toggle(false)}
if(document.body)build();else document.addEventListener('DOMContentLoaded',build);
})();

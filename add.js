// 홈 화면 바로가기: 주소 끝이 ?add=1 이면(QR로 들어오면) 만들기 안내를 띄운다
const u=new URL(location.href),ua=navigator.userAgent;
const app=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
const ios=/iPhone|iPod|iPad/.test(ua)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const kakao=/KAKAOTALK/i.test(ua),inapp=kakao||/NAVER\(|Instagram|FBAN|FBAV|Line\/|; wv\)/i.test(ua),sam=/SamsungBrowser/i.test(ua),phone=ios||/Android/i.test(ua);
if(u.searchParams.has('add')){const full=u.href;u.searchParams.delete('add');if(!inapp)history.replaceState(null,'',u.pathname+u.search+u.hash);if(!app)open(full)}   // 주소를 되돌려 두어야 바로가기가 안내 없이 열린다

function open(full){
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  const st=el('style');st.textContent=`#addHome{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;overflow:auto;background:rgba(4,5,7,.8);touch-action:pan-y;color:#f1ede4;text-align:center;word-break:keep-all}
#addHome>div{width:100%;max-width:380px;padding:24px 20px 20px;background:linear-gradient(#22262c,#111418);border:1px solid #c79a3e;box-shadow:0 0 0 4px #08090b,0 0 0 5px #6b4a14;display:grid;gap:14px;justify-items:center}
#addHome img{width:88px;height:88px;border-radius:20px}#addHome h2{font-size:23px;line-height:1.35;color:#ffe3a0}#addHome p{font-size:16px;line-height:1.55;color:#d3d2ce}
#addHome ol{display:grid;gap:10px;width:100%;padding:0;list-style:none;counter-reset:n;text-align:left}#addHome li{counter-increment:n;display:grid;grid-template-columns:30px 1fr;gap:10px;align-items:center;font-size:17px;line-height:1.45}
#addHome li::before{content:counter(n);display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#a31d1d;box-shadow:inset 0 0 0 1.5px #c79a3e;font-weight:800;color:#fff4dd}
#addHome button{width:100%;min-height:50px;border-radius:6px;font-size:17px;background:#2c3138;color:#f1ede4;box-shadow:inset 0 0 0 1px #4a4f57}#addHome button.go{min-height:58px;font-size:20px;background:linear-gradient(#a31d1d,#5a0d0d);color:#fff4dd;box-shadow:inset 0 0 0 2px #c79a3e}#addHome button:disabled{opacity:.6}
@media(orientation:landscape) and (max-height:480px){#addHome{padding:10px}#addHome>div{max-width:600px;gap:9px;padding:14px 18px}#addHome img{width:52px;height:52px;border-radius:12px}#addHome h2{font-size:20px}#addHome button{min-height:44px}#addHome button.go{min-height:48px}}`;
  const v=el('div'),c=el('div'),i=el('img'),h=el('h2','','홈 화면에 바로가기 만들기'),b=el('div'),go=el('button','go','바로가기 만들기'),no=el('button','','그냥 게임하기');
  v.id='addHome';v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');v.setAttribute('aria-label',h.textContent);i.src='art/icon192.png';i.alt='';b.style.width='100%';b.style.display='grid';
  c.append(i,h,b,go,no);v.append(c);document.head.append(st);document.body.append(v);
  const say=t=>b.replaceChildren(el('p','',t));
  const steps=a=>{const o=el('ol');for(const t of a){const l=el('li');l.append(el('span','',t));o.append(l)}b.replaceChildren(o);go.hidden=true;no.textContent='닫고 게임하기'};
  const made=()=>{h.textContent='만들었습니다';say('잠시 뒤 홈 화면에 우리집게임 아이콘이 생깁니다.');go.hidden=true;no.textContent='닫고 게임하기'};
  const byHand=()=>steps(ios?['공유 단추(네모에 위쪽 화살표)를 누릅니다. 안 보이면 점 세 개 단추 안에 있습니다.','목록을 내려 ‘홈 화면에 추가’를 누릅니다.','오른쪽 위 ‘추가’를 누릅니다.']
    :sam?['아래쪽 메뉴 단추(줄 세 개)를 누릅니다.','‘현재 페이지 추가’를 누릅니다.','‘홈 화면’을 고르고 ‘추가’를 누릅니다.']
    :phone?['오른쪽 위 점 세 개 단추를 누릅니다.','‘홈 화면에 추가’를 누릅니다.','‘설치’나 ‘추가’를 누릅니다.']
    :['휴대폰 카메라로 QR을 찍어 여세요.','컴퓨터에서는 주소창 오른쪽의 설치 단추를 누르면 됩니다.']);
  no.onclick=()=>{v.remove();st.remove()};
  addEventListener('appinstalled',made);
  if(inapp){
    if(ios&&!kakao){steps(['화면의 메뉴 단추를 누릅니다.','‘Safari로 열기’나 ‘브라우저로 열기’를 누릅니다.','다시 이 안내가 나오면 따라 합니다.']);return}
    say('지금 화면에서는 만들 수 없습니다. 인터넷 앱으로 열어 주세요.');go.textContent='인터넷 앱으로 열기';
    go.onclick=()=>{location.href=kakao?'kakaotalk://web/openExternal?url='+encodeURIComponent(full):'intent://'+full.replace(/^https?:\/\//,'')+'#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end'};return}
  if(ios||!('onbeforeinstallprompt'in window)){byHand();return}
  say('단추를 누르면 홈 화면에 아이콘이 생깁니다. 다음부터는 아이콘만 누르면 됩니다.');
  // 브라우저가 준비되면(__addAsk) 바로 묻고, 3초를 기다려도 준비되지 않으면 손으로 하는 법을 보여 준다
  go.onclick=async()=>{go.disabled=true;for(let n=0;n<30&&!window.__addAsk;n++)await new Promise(r=>setTimeout(r,100));const q=window.__addAsk;window.__addAsk=null;
    if(!q){byHand();return}try{await q.prompt();const r=await q.userChoice;if(r.outcome==='accepted'){made();return}}catch{byHand();return}
    go.disabled=false;say('아직 만들지 않았습니다. 만들려면 다시 누르세요.')};
}

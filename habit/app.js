'use strict';
/* 우리 가족 좋은 습관 - 화면. 이름·약속·금액은 모두 저장소에서 받아 옵니다. */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = n => Number(n).toLocaleString('ko-KR') + '원';
const pad = n => String(n).padStart(2, '0');
const app = $('#app');
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('habit.' + k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('habit.' + k) : localStorage.setItem('habit.' + k, JSON.stringify(v)); } catch {} }
};
const demo = window.DEMO;

/* ---------- 연결 ---------- */
/* 주소: #s=저장소&i=초대(한 번 쓰면 사라짐)&p=이 휴대폰의 열쇠
   열쇠를 주소에도 두는 까닭은 아이폰에서 홈 화면에 추가하면 저장된 것이 넘어가지 않기 때문입니다. */
function readLink(text) {
  const p = new URLSearchParams(String(text || '').split('#')[1] || ''), id = p.get('s');
  if (!/^[\w-]{10,}$/.test(id || '')) return null;
  const devs = {}; (p.get('p') || '').split('.').forEach(x => { const [m, k] = x.split(':'); if (m && k) devs[m] = k; });
  return { id, i: p.get('i') || '', devs };
}
const here = demo ? null : readLink(location.href);
let link = demo ? { id: 'demo' } : here ? { id: here.id } : store.get('link');
let invite = here ? here.i : '', devs = demo ? demo.devs : {};
if (link && !demo) {
  const old = store.get('link');
  if (old && old.id !== link.id) ['devs', 'me', 'state'].forEach(k => store.set(k, null));
  store.set('link', link);
  devs = { ...(here ? here.devs : {}), ...store.get('devs') };
  keepDevs();
}
function keepDevs() {
  if (demo || !link) return;
  store.set('devs', devs);
  const p = Object.entries(devs).map(x => x.join(':')).join('.');
  history.replaceState(null, '', location.pathname + '#s=' + link.id + (invite ? '&i=' + invite : '') + (p ? '&p=' + p : ''));
}
const inviteUrl = code => (demo ? 'https://example.com/' : location.origin + location.pathname) + '#s=' + link.id + '&i=' + code;
let me = demo || invite ? null : store.get('me');      // {id, t}
let S = me ? store.get('state') : null, skew = 0, tab = 'today', act = 0, month = null, busy = false;
const now = () => (demo ? demo.now() : Date.now()) + skew;

async function call(a, body = {}, keepalive = false) {
  const q = { m: me && me.id, t: me && me.t, a, ...body };
  let o;
  if (demo) o = await demo.call(q);
  else {
    const c = new AbortController(), timer = setTimeout(() => c.abort(), 90000);
    try {
      const r = await fetch('https://script.google.com/macros/s/' + link.id + '/exec', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(q), signal: c.signal, keepalive });
      o = await r.json();
    } catch { throw new Error('인터넷이 고르지 않아요. 잠시 뒤 다시 해 주세요.'); }
    finally { clearTimeout(timer); }
  }
  if (!o.ok) {
    if (o.err) console.error(o.err);
    const e = new Error(o.say); e.server = true;
    if (o.login) { me = null; S = null; store.set('me', null); store.set('state', null); forget(); closeAll(); gate(); }
    throw e;
  }
  return o.r;
}
/* base는 저장소가 마지막으로 알려 준 것, S는 지금 보이는 것. 늦게 도착한 옛 답은 판 번호(rev)로 가려 버립니다. */
let base = null, jobs = 0, chain = Promise.resolve();
function got(s) { const a = s.rev || 0, b = base && base.me === s.me ? base.rev || 0 : -1; if (a > b || (a === b && s.now >= base.now)) base = s; return base === s; }
function take(s) { base = s; S = structuredClone(s); skew = 0; skew = s.now - now(); month = s.month; if (!demo) store.set('state', s); ahead(); }
/* 이름 고르기나 비밀번호 화면 위에는 덮어 그리지 않습니다. */
function paint() { if (S && me && !$('.gate .pick, form.gate', app)) draw(); }
/* 누르면 화면을 먼저 바꾸고, 저장은 뒤에서 차례로 합니다. 저장하지 못하면 되돌리고 알려 줍니다. */
function later(a, body, change, say) {
  const who = me.id, q = { m: me.id, t: me.t, month, ...body };
  jobs++; change(); closeAll(); draw(); if (say) toast(say);
  chain = chain.then(async () => { let s, e; try { s = await call(a, q, true); } catch (x) { e = x; } settle(s, e, who); });
}
function settle(s, e, who) {
  jobs--;
  if (!me || me.id !== who) return;
  if (s) got(s);
  if (e) toast(e.server ? e.message : '저장하지 못했어요. ' + e.message);
  if (jobs) return;
  if (base && base.me === who && base.month === month) { take(base); paint(); if (e) refresh(true); } else refresh(true);
}
async function refresh(quiet) {
  if (!me || busy || jobs) return;
  const who = me.id, mo = month;
  try { const s = await call('state', { month }); if (me && me.id === who && month === mo && got(s) && !jobs) { take(s); if (!document.querySelector('dialog[open]')) paint(); } }
  catch (e) { if (!quiet || !S) { toast(e.message); if (!S && me) app.innerHTML = `<div class="gate"><h1>불러오지 못했어요</h1><p class="sub">${esc(e.message)}</p><button class="btn" style="margin-top:20px" onclick="location.reload()">다시 열기</button></div>`; } }
}
async function run(btn, fn) {
  if (busy) return;
  busy = true; const old = btn && btn.innerHTML;
  if (btn) { btn.disabled = true; btn.textContent = '잠시만요…'; }
  try { return await fn(); }
  catch (e) { toast(e.message); }
  finally { busy = false; if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = old; } }
}
let toastT;
function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3800); }

/* ---------- 들어오기 ---------- */
async function gate() {
  const lost = `<div class="gate"><h1>초대받은 가족만<br>볼 수 있어요</h1><p class="sub">처음 설치한 사람의 앱에서 벌금 화면 아래 "가족 초대"를 열고, 나온 QR을 이 휴대폰 카메라로 비춰 주세요.</p></div>`;
  if (!link) { app.innerHTML = lost; return; }
  app.innerHTML = `<div class="gate"><h1>불러오는 중…</h1></div>`;
  let r;
  try { r = invite ? await call('peek', { i: invite }) : await call('hello', { devs }); }
  catch (e) {
    const bad = e.server && invite;
    /* 이미 들어와 있는 휴대폰이 쓴 QR을 또 찍었으면 막지 않고 그대로 들여보냅니다. */
    if (bad && Object.keys(devs).length) {
      invite = ''; keepDevs(); me = store.get('me'); S = me ? store.get('state') : null;
      if (!me) return gate();
      if (S) draw(); await refresh(); if (S && me && canInstall()) installSheet();
      return;
    }
    app.innerHTML = `<div class="gate"><h1>${bad ? '이 초대는<br>쓸 수 없어요' : '불러오지 못했어요'}</h1><p class="sub">${esc(e.message)}</p><button class="btn" style="margin-top:20px">${bad ? '처음으로' : '다시 열기'}</button></div>`;
    $('.gate .btn').onclick = () => { if (bad) { invite = ''; keepDevs(); me = store.get('me'); } me ? location.reload() : gate(); };
    return;
  }
  if (!r.members.length) { app.innerHTML = lost; return; }
  if (r.members.length === 1 && invite) return pin(r.members[0]);
  app.innerHTML = `${banner()}<div class="gate"><h1>누구예요?</h1><p class="sub">${r.first ? '지금 들어가는 사람이 가족을 초대하게 돼요.' : '내 이름을 눌러 주세요.'}</p><div class="pick">${r.members.map(m => `<button data-id="${m.id}">${esc(m.name)}</button>`).join('')}</div>
    ${S && me ? '<button class="btn line" id="back" style="margin-top:16px">돌아가기</button>' : ''}</div>`;
  if ($('#back')) $('#back').onclick = draw;
  app.querySelectorAll('.pick button').forEach(b => b.onclick = () => pin(r.members.find(m => m.id === b.dataset.id)));
}
function pin(m) {
  app.innerHTML = `${banner()}<form class="gate"><h1>${esc(m.name)}, ${m.joined ? '비밀번호를<br>넣어 주세요' : '비밀번호를<br>정해 주세요'}</h1>
    <p class="sub">${m.joined ? '숫자 네 자리예요. 잊었으면 엄마 아빠가 벌금 화면에서 지워 줄 수 있어요.' : '숫자 네 자리예요. 다른 가족이 내 이름으로 OK를 누르지 못하게 해 줘요.'}</p>
    <input class="pin" inputmode="numeric" type="password" maxlength="4" autocomplete="off" aria-label="비밀번호 네 자리">
    <button class="btn">들어가기</button>${invite ? '' : '<button type="button" class="btn line" style="margin-top:10px">이름 다시 고르기</button>'}</form>`;
  const f = $('form'), i = $('.pin'); i.focus();
  if ($('.line', f)) $('.line', f).onclick = gate;
  i.oninput = () => { i.value = i.value.replace(/\D/g, ''); };
  f.onsubmit = e => {
    e.preventDefault();
    if (i.value.length !== 4) return toast('숫자 네 자리를 넣어 주세요.');
    run($('.btn', f), async () => {
      const r = invite ? await call('join', { i: invite, m: m.id, pin: i.value }) : await call('login', { m: m.id, key: devs[m.id], pin: i.value });
      if (r.key) { devs[r.id] = r.key; invite = ''; keepDevs(); }
      me = { id: m.id, t: r.t }; if (!demo) store.set('me', me);
      tab = 'today'; act = 0; take(r.state); draw(); resend(); if (canInstall() && (r.key || !store.get('asked'))) installSheet();
    }).then(() => { if (i.isConnected) i.value = ''; });
  };
}
/* 주인이 한 사람에게 보여 주는 QR. 들어오면 저절로 닫힙니다. */
async function showQR(who, btn) {
  const m = mem(who), r = await run(btn, () => call('invite', { who })); if (!r) return;
  const url = inviteUrl(r.code), was = m.joined;
  const d = sheet(`<div class="sheet"><h3>${esc(m.name)} 초대</h3><p class="sub">${esc(m.name)} 휴대폰의 카메라로 비춰 주세요. 30분 안에 한 번만 쓸 수 있어요.</p><canvas class="qr" role="img" aria-label="${esc(m.name)} 초대 QR"></canvas>
    ${demo ? '<p class="sub">체험판 QR은 다른 휴대폰에서 열리지 않아요.</p>' : '<button class="btn line" id="cp">멀리 있으면 링크 복사</button>'}
    ${devs[who] && !demo ? '' : `<button class="btn line" id="here">휴대폰이 없으면 이 휴대폰에서 같이 쓰기</button>`}<button class="btn line" id="x">닫기</button></div>`);
  QR.draw($('.qr', d), url);
  $('#x', d).onclick = () => d.close();
  if ($('#cp', d)) $('#cp', d).onclick = async () => { try { await navigator.clipboard.writeText(url); toast(`복사했어요. ${m.name}에게만 보내 주세요.`); } catch { prompt('이 주소를 복사해 주세요.', url); } };
  if ($('#here', d)) $('#here', d).onclick = () => { d.close(); invite = r.code; gate(); };
  if (was) return;
  const t = setInterval(async () => {
    if (!d.isConnected) return clearInterval(t);
    if (document.hidden || busy) return;
    try { const s = await call('state', { month }); if (!d.isConnected) return; take(s); if (mem(who).joined) { clearInterval(t); d.close(); draw(); toast(`${mem(who).name}, 들어왔어요.`); } } catch {}
  }, 5000);
}
const banner = () => demo ? '<div class="demo">체험판입니다. 창을 닫으면 기록이 사라지고, 벌금도 진짜가 아니에요. 비밀번호는 모두 1234입니다.</div>' : '';

/* ---------- 홈 화면에 앱 넣기 ----------
   안드로이드는 단추로 바로 설치하고, 아이폰은 애플이 막아 두어 공유 단추로 넣는 순서를 보여 줍니다.
   아이폰은 지금 주소(열쇠 포함)가 그대로 아이콘이 되어야 해서 manifest를 붙이지 않습니다. */
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), DROID = /Android/.test(UA);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let bip = null;
const canInstall = () => !demo && !standalone() && (!!bip || ((IOS || DROID) && !store.get('installed')));
/* 아이폰은 시험해 보지 못해 화면 파일 보관을 쓰지 않습니다. */
if (!demo && !IOS && navigator.serviceWorker) navigator.serviceWorker.register('sw.js').catch(() => {});
if (!demo && !IOS) {
  const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'app.webmanifest?v=5'; document.head.append(l);
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); bip = e;
    const d = $('#inst'); if (d) { d.close(); installSheet(); } else if (S && me && !document.querySelector('dialog[open]') && $('.mine')) draw();
  });
  addEventListener('appinstalled', () => { installed(); toast('설치됐어요. 이제 홈 화면의 "가족 습관"을 눌러 여세요.'); });
}
function installed() { bip = null; store.set('installed', 1); const d = $('#inst'); if (d) d.close(); if (S && me && $('.mine')) draw(); }
/* 삼성 인터넷은 메뉴가 숨어 있어 찾기 어렵습니다. 이 휴대폰의 열쇠가 든 주소를 크롬에 그대로 넘겨 거기서 설치합니다. */
const SAM = /SamsungBrowser/.test(UA);
const chromeUrl = () => `intent://${location.host}${location.pathname}${location.hash}#Intent;scheme=https;package=com.android.chrome;end`;
function installSheet(menu) {
  store.set('asked', 1);
  const share = '<svg viewBox="0 0 24 24"><path d="M12 15V3m0 0L8 7m4-4 4 4M7 10H5v11h14V10h-2"/></svg>', plus = '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8m-4-4h8"/></svg>',
    dots = '<svg viewBox="0 0 24 24" class="fill"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>', bars = '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>', ok = '<svg viewBox="0 0 24 24"><path d="m5 13 4.5 4.5L19 7"/></svg>';
  const steps = IOS ? [[share, '<b>공유</b> 단추를 눌러요. 안 보이면 <b>⋯</b>를 먼저 눌러요.'], [plus, '목록을 내려 <b>홈 화면에 추가</b>를 눌러요.'], [ok, '오른쪽 위 <b>추가</b>를 눌러요.']]
    : SAM ? [[bars, '화면을 아래로 살짝 끌면 맨 아래에 나오는 <b>줄 세 개</b>를 눌러요.'], [plus, '<b>현재 페이지 추가</b>를 누르고 <b>홈 화면</b>을 골라요.'], [ok, '<b>추가</b>를 눌러요.']]
    : [[dots, '오른쪽 위 <b>점 세 개</b>를 눌러요.'], [plus, '<b>홈 화면에 추가</b>를 눌러요.'], [ok, '<b>설치</b>나 <b>추가</b>를 눌러요.']];
  const d = sheet(`<div class="sheet"><div class="apphead"><img src="icon.png" alt=""><div><h3>홈 화면에 앱 넣기</h3><p class="sub">다음부터 아이콘만 누르면 열려요.</p></div></div>
    ${bip ? '<button class="btn" id="go">앱 설치하기</button>' : SAM && !menu ? `<a class="btn" id="chrome" href="${esc(chromeUrl())}">크롬에서 설치하기</a>
      <p class="sub" style="margin-top:10px">크롬이 열리면 내 이름과 비밀번호를 한 번 더 넣고 <b>앱 설치하기</b>를 누르세요.</p><button class="btn line" id="menu">크롬이 없으면 다른 방법</button>` : `<ol class="steps">${steps.map(([i, t]) => `<li>${i}<span>${t}</span></li>`).join('')}</ol>${IOS ? '<p class="sub">아이콘으로 처음 열 때 이름과 비밀번호를 한 번 더 넣어요.</p>' : ''}<button class="btn" id="did">넣었어요</button>`}<button class="btn line" id="x">나중에</button></div>`, 'inst');
  $('#x', d).onclick = () => d.close();
  if ($('#did', d)) $('#did', d).onclick = installed;
  if ($('#menu', d)) $('#menu', d).onclick = () => { d.close(); installSheet(true); };
  if ($('#go', d)) $('#go', d).onclick = async () => {
    const e = bip; bip = null; d.close(); if (!e) return;
    try { await e.prompt(); const r = await e.userChoice; if (r.outcome === 'accepted') installed(); else draw(); } catch { draw(); }
  };
}

/* ---------- 말 만들기 ---------- */
const mem = id => S.members.find(m => m.id === id);
const wk = d => '일월화수목금토'[new Date(d + 'T12:00:00+09:00').getUTCDay()];
const dayName = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일 ${wk(d)}요일`;
const ago = d => d === S.today ? '오늘' : dayName(d);
const hm = t => { const x = new Date(t + 9 * 3600000), h = x.getUTCHours(); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${pad(x.getUTCMinutes())}`; };
const clock = s => { let [h, m] = s.split(':').map(Number); return `${h % 12 || 12}시${m ? ' ' + m + '분' : ''}`; };
const mins = c => Math.floor((c.t2 - c.t1) / 60000);
const LABEL = { ok: 'OK', fine: '벌금', wait: '확인<br>기다림', doing: '하는 중', todo: '아직', redo: '다시', rest: '쉬는 날', none: '연습' };
const stamp = st => `<span class="stamp ${st}"><span>${LABEL[st]}</span></span>`;
function line(m, c) {
  switch (c.st) {
    case 'ok': return m.type === 'bed' ? '제때 들어가서 조용히 잤어요' : `${c.act || '약속'} 지켰어요`;
    case 'fine': return m.type === 'bed' ? `확인을 못 받았어요. ${won(m.fine)}` : c.ok === false ? `인정받지 못했어요. ${won(m.fine)}` : `안 올렸어요. ${won(m.fine)}`;
    case 'wait': return '올렸어요. 가족이 볼 차례예요';
    case 'doing': return `${hm(c.t1)}에 시작했어요`;
    case 'redo': return '다시 찍어야 해요';
    case 'rest': return '오늘은 벌금이 없어요';
    case 'none': return '벌금 시작 전이에요';
    default: return m.promise;
  }
}

/* ---------- 화면 ---------- */
function draw() {
  if (!S || !me) return gate();
  const n = S.todo.length;
  app.innerHTML = `${banner()}<header class="top"><h1>${tab === 'today' ? dayName(S.today) : tab === 'log' ? '지난 기록' : '벌금'}</h1><button class="who" id="sw" aria-label="다른 사람으로 바꾸기">${esc(mem(me.id).name)}</button></header>
    ${{ today, log, money }[tab]()}
    <nav>${[['today', '오늘' + (n ? ` ${n}` : '')], ['log', '기록'], ['money', '벌금']].map(([k, t]) => `<button data-tab="${k}" ${tab === k ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</nav>`;
  tick();
}
function today() {
  const m = mem(me.id), d = S.mine, c = (S.days[d] || {})[m.id] || { st: 'todo' };
  const practice = S.today < S.start;
  let body = '';
  const mineUp = pending && pending.who === me.id;
  if (mineUp && sending) body = `${c.st === 'doing' ? `<div class="timer" data-from="${c.t1}"></div><p class="sub" id="left" data-min="${c.min || 0}"></p>` : ''}<p class="sub up">올리는 중이에요. 잠깐만 앱을 닫지 말아 주세요.</p>`;
  else if (mineUp) body = `<p class="sub">찍은 것이 아직 안 올라갔어요. 지우지 말고 다시 올려 주세요.</p><button class="btn" data-do="resend">다시 올리기</button>`;
  else if (c.st === 'todo' || c.st === 'redo') {
    if (c.st === 'redo') body += `<p class="sub red">${esc(mem(c.by)?.name || '가족')}: ${esc(c.note || '이 영상으로는 모르겠어요')}. 오늘 안에 다시 찍으면 벌금이 없어요.</p>`;
    if (m.type === 'bed') body += `<p class="sub">${clock(m.by)}까지 침실에 들어가고 ${clock(m.quiet)} 넘어 조용히 자면 엄마나 아빠가 확인해 줘요.</p>`;
    else body += `<div class="acts">${m.acts.map((a, i) => `<button data-act="${i}" aria-pressed="${i === act}">${esc(a.name)}</button>`).join('')}</div>
      <div class="row"><button class="btn" data-shoot="start">시작 영상</button><button class="btn" data-shoot="startphoto">시작 사진</button></div>${m.photo ? '<button class="btn line" data-shoot="photo">다 했으면 사진 한 장으로 끝내기</button>' : ''}`;
  } else if (c.st === 'doing') body = `<div class="timer" data-from="${c.t1}"></div><p class="sub" id="left" data-min="${c.min || 0}"></p><div class="row"><button class="btn" data-shoot="end">끝 영상</button><button class="btn" data-shoot="endphoto">끝 사진</button></div>`;
  else if (c.st === 'wait') body = `<p class="sub">가족이 보고 OK를 누르면 끝나요.</p>`;
  else body = `<p class="sub">${esc(line(m, c))}</p>`;
  const show = !['todo', 'redo', 'doing'].includes(c.st);
  /* 아이들 것은 부모 화면에서 한 번 눌러 확인합니다. 낮 12시 전에는 어젯밤 것입니다. */
  const beds = m.parent ? S.members.filter(p => { const k = p.type === 'bed' && (S.days[S.bed] || {})[p.id]; return k && k.st !== 'rest' && !(S.bed < S.today && k.st === 'none'); }) : [];
  return `${canInstall() ? '<div class="bill inst"><span class="t"><b>홈 화면에 앱 넣기</b><br><span class="sub">아이콘만 누르면 바로 열려요</span></span><button class="small" data-do="install">설치</button></div>' : ''}<section class="mine"><div class="head"><p class="vow">${esc(m.promise)}</p>${show ? stamp(c.st) : ''}</div>
    ${show || c.st !== 'todo' ? '' : `<p class="sub">${practice ? '오늘은 연습이에요. 벌금은 내일부터 시작해요.' : `오늘 안 올리면 벌금 ${won(m.fine)}`}</p>`}${body}</section>
    ${S.todo.length ? `<h2>확인해 주세요</h2>${S.todo.map(x => { const p = mem(x.m), k = S.days[x.date][x.m]; return `<button class="check" data-open="${x.date}|${x.m}"><span class="t"><b>${esc(p.name)}</b> ${ago(x.date)}<br><span class="sub">${esc(k.act || p.promise)}</span></span><span class="go">보기</span></button>`; }).join('')}` : ''}
    ${beds.length ? `<h2>아이들 ${S.bed === S.today ? '오늘 밤' : '어젯밤'}</h2><p class="sub">${clock(beds[0].by)}에 들어가고 ${clock(beds[0].quiet)} 넘어 조용히 자면 한 번 눌러 주세요. 엄마 아빠 중 한 사람만 누르면 돼요.</p><div class="people">${beds.map(p => { const k = S.days[S.bed][p.id], ok = k.st === 'ok'; return `<div class="bill"><span class="t"><b>${esc(p.name)}</b><br><span class="sub">${k.saving ? '저장하는 중이에요' : ok ? `${esc(mem(k.by)?.name || '')} 확인, 벌금 없음` : `안 누르면 벌금 ${won(p.fine)}`}</span></span><button class="small ${ok ? 'gray' : 'yes'}" data-kid="${p.id}" data-on="${ok ? '' : 1}" ${k.saving ? 'disabled ' : ''}aria-label="${esc(p.name)} ${ok ? '확인 취소' : '확인'}">${ok ? '취소' : '확인'}</button></div>`; }).join('')}</div>` : ''}
    <h2>오늘 우리 가족</h2><div class="people">${S.members.map(p => { const k = S.days[S.today][p.id]; return `<button class="person" data-open="${S.today}|${p.id}">${stamp(k.st)}<span class="t"><b>${esc(p.name)}</b><br><span class="sub">${esc(line(p, k))}</span></span></button>`; }).join('')}</div>`;
}
function log() {
  const ds = Object.keys(S.days).filter(d => d.startsWith(S.month)).sort().reverse();
  const short = (p, c) => c.st === 'fine' ? '−' + p.fine.toLocaleString() : { ok: 'OK', wait: '확인', doing: '하는 중', todo: '아직', redo: '다시', rest: '쉼', none: '연습' }[c.st];
  return `<div class="month"><button data-month="-1" aria-label="지난달">‹</button><b>${+S.month.slice(0, 4)}년 ${+S.month.slice(5)}월</b><button data-month="1" aria-label="다음 달" ${S.month >= S.today.slice(0, 7) ? 'disabled' : ''}>›</button></div>
    ${ds.length ? `<table><thead><tr><th>날짜</th>${S.members.map(m => `<th>${esc(m.name)}</th>`).join('')}</tr></thead><tbody>${ds.map(d => `<tr><td>${+d.slice(8)}일 ${wk(d)}</td>${S.members.map(m => { const c = S.days[d][m.id] || { st: 'none' }; return `<td><button class="cell ${c.st}" data-open="${d}|${m.id}">${short(m, c)}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table>` : '<p class="sub">이 달에는 기록이 없어요.</p>'}`;
}
function money() {
  const par = mem(me.id).parent, all = S.members.reduce((a, m) => a + Math.max(0, S.fines[m.id].left), 0);
  return `<p class="sub" style="margin-top:18px">아직 안 낸 벌금</p><p class="sum">${won(all)}</p>
    <div class="people" style="margin-top:14px">${S.members.map(m => { const f = S.fines[m.id]; return `<div class="bill"><span class="t"><b>${esc(m.name)}</b><br><span class="sub">하루 ${won(m.fine)}, 지금까지 ${f.days}번</span></span><span class="won ${f.left > 0 ? 'red' : ''}">${f.left < 0 ? '미리 낸 돈 ' + won(-f.left) : won(f.left)}</span>${par && f.left > 0 ? `<button class="small" data-pay="${m.id}">냈어요</button>` : ''}</div>`; }).join('')}</div>
    ${S.pays.length ? `<h2>낸 벌금</h2><div class="people">${S.pays.map(p => `<div class="bill"><span class="t">${esc(mem(p.m)?.name)} <span class="sub">${dayName(new Date(p.t + 9 * 3600000).toISOString().slice(0, 10))}</span></span><span class="won">${won(p.won)}</span>${par ? `<button class="small gray" data-unpay="${p.id}">취소</button>` : ''}</div>`).join('')}</div>` : ''}
    ${me.id === S.owner ? `<h2>가족 초대</h2><p class="sub">여기서 초대한 사람만 이 앱을 볼 수 있어요.</p><div class="people">${S.members.map(m => `<div class="bill"><span class="t"><b>${esc(m.name)}</b><br><span class="sub">${m.id === me.id ? '처음 설치한 사람' : m.joined ? '들어와 있어요' : m.parent ? '아직 안 들어왔어요' : '휴대폰이 없으면 초대 안 해도 돼요'}</span></span>${m.joined && m.id !== me.id ? `<button class="small gray" data-remove="${m.id}">내보내기</button>` : ''}<button class="small" data-invite="${m.id}">${m.joined ? '새 휴대폰' : 'QR 보기'}</button></div>`).join('')}</div>` : ''}
    ${par && S.members.some(m => m.id !== me.id && m.joined) ? `<h2>비밀번호를 잊었을 때</h2><p class="sub">이름을 누르면 비밀번호가 사라지고, 그 사람이 새로 정할 수 있어요.</p><div class="acts" style="flex-wrap:wrap">${S.members.filter(m => m.id !== me.id && m.joined).map(m => `<button class="small gray" data-reset="${m.id}">${esc(m.name)}</button>`).join('')}</div>` : ''}`;
}
function tick() {
  const t = $('.timer'); if (!t) return;
  const s = Math.max(0, Math.floor((now() - t.dataset.from) / 1000)), need = +$('#left').dataset.min, h = Math.floor(s / 3600);
  t.textContent = (h ? h + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
  const left = need * 60 - s;
  $('#left').textContent = !need ? '다 했으면 마지막 모습을 찍어요.' : left > 0 ? `${Math.ceil(left / 60)}분 더 하면 돼요.` : `${need}분을 채웠어요. 마지막 모습을 찍어요.`;
}
setInterval(tick, 1000);

app.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (b.id === 'sw') return gate();
  if (d.tab) { tab = d.tab; draw(); scrollTo(0, 0); return; }
  if (d.act) { act = +d.act; return draw(); }
  if (d.do === 'resend') return resend();
  if (d.do === 'install') return installSheet();
  if (d.kid) return later('kidok', { who: d.kid, date: S.bed, on: !!d.on }, () => {
    S.days[S.bed][d.kid] = d.on ? { st: 'ok', ok: true, t1: now(), by: me.id, saving: true } : { st: S.bed < S.today ? 'fine' : 'todo', saving: true };
  }, d.on ? `${mem(d.kid).name}, 확인했어요.` : '확인을 취소했어요.');
  if (d.shoot) {
    if (d.shoot === 'end' || d.shoot === 'endphoto') {
      const c = S.days[S.mine][me.id], left = (c.min || 0) - Math.floor((now() - c.t1) / 60000);
      if (left > 0) return ask(`아직 ${left}분 남았어요`, '지금 끝내면 가족이 시간을 보고 OK를 안 할 수 있어요.', '그래도 내기', () => shoot(d.shoot));
    }
    return shoot(d.shoot);
  }
  if (d.open) { const [dt, m] = d.open.split('|'); return detail(dt, m); }
  if (d.month) { const [y, m] = S.month.split('-').map(Number), x = new Date(Date.UTC(y, m - 1 + +d.month, 1)); return run(b, async () => { take(await call('state', { month: x.toISOString().slice(0, 7) })); draw(); }); }
  if (d.pay) { const f = S.fines[d.pay].left; return ask(`${mem(d.pay).name} ${won(f)}, 받았나요?`, '돈은 직접 주고받고, 여기에는 냈다는 기록만 남아요.', '받았어요', () => act_('pay', { who: d.pay, won: f })); }
  if (d.unpay) return ask('이 기록을 취소할까요?', '취소하면 벌금이 다시 남아요.', '취소하기', () => act_('unpay', { id: d.unpay }));
  if (d.invite) return showQR(d.invite, b);
  if (d.remove) return ask(`${mem(d.remove).name}, 내보낼까요?`, '그 휴대폰에서는 더 볼 수 없어요. 기록과 벌금은 남고, 다시 QR로 초대할 수 있어요.', '내보내기', () => act_('remove', { who: d.remove }));
  if (d.reset) return ask(`${mem(d.reset).name} 비밀번호를 지울까요?`, '다음에 들어올 때 새로 정하게 돼요.', '지우기', () => act_('resetpin', { who: d.reset }));
});
async function act_(a, body, btn, say) {
  await run(btn, async () => { take(await call(a, { month, ...body })); closeAll(); draw(); if (say) toast(say); });
}

/* ---------- 창 ---------- */
/* 다 본 영상은 재생기와 메모리를 바로 비웁니다. */
function freeVideos(el) {
  el.querySelectorAll('video').forEach(v => { const u = v.src; v.pause(); v.srcObject = null; v.removeAttribute('src'); v.load(); if (u) URL.revokeObjectURL(u); });
}
function sheet(html, id) {
  const d = document.createElement('dialog'); if (id) d.id = id;
  d.innerHTML = html; document.body.append(d);
  d.addEventListener('close', () => { freeVideos(d); d.remove(); });
  d.addEventListener('click', e => { if (e.target === d && id !== 'cam') d.close(); });
  d.showModal(); return d;
}
function closeAll() { document.querySelectorAll('dialog').forEach(d => d.close()); }
function ask(title, text, yes, fn) {
  const d = sheet(`<div class="sheet"><h3>${esc(title)}</h3><p class="sub">${esc(text)}</p><div class="row"><button class="btn line">아니요</button><button class="btn">${esc(yes)}</button></div></div>`);
  const [n, y] = d.querySelectorAll('button');
  n.onclick = () => d.close(); y.onclick = () => { d.close(); fn(); };
}
const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
const cache = new Map();
/* 한 번 받은 사진과 영상은 휴대폰에 두고 바로 엽니다. 기록에서 지워지면 휴대폰에서도 지웁니다. */
async function media(date, who, id) {
  if (!cache.has(id)) {
    cache.set(id, (async () => {
      const kept = demo ? null : await idb('readonly', s => s.get(id), 'media'); if (kept) return kept;
      const r = await call('media', { date, who, id }), b = new Blob([bytes(r.data)], { type: r.mime });
      if (!demo) idb('readwrite', s => s.put(b, id), 'media');
      return b;
    })());
    if (cache.size > 24) cache.delete(cache.keys().next().value);
  }
  try { return URL.createObjectURL(await cache.get(id)); } catch (e) { cache.delete(id); throw e; }
}
/* 확인할 것은 누르기 전에 미리 받아 둡니다. */
let fetching = false;
async function ahead() {
  if (fetching || document.hidden || (navigator.connection && navigator.connection.saveData)) return;
  fetching = true;
  try {
    for (const x of [...S.todo].slice(0, 4)) {
      const c = S && S.days[x.date] && S.days[x.date][x.m]; if (!c || !me) break;
      (await Promise.all([...(c.shots || []), ...(c.clips || [])].map(i => media(x.date, x.m, i)))).forEach(u => URL.revokeObjectURL(u));
    }
    if (!demo && S && S.month === S.today.slice(0, 7)) {
      const live = new Set(Object.values(S.days).flatMap(d => Object.values(d)).flatMap(c => [...(c.shots || []), ...(c.clips || [])]));
      const keys = await idb('readonly', s => s.getAllKeys(), 'media') || [], dead = keys.filter(k => !live.has(k));
      if (dead.length) idb('readwrite', s => dead.map(k => s.delete(k))[0], 'media');
      dead.forEach(k => cache.delete(k));
    }
  } catch {} finally { fetching = false; }
}
function forget() { cache.clear(); if (!demo) idb('readwrite', s => s.clear(), 'media'); }
function detail(date, who) {
  const m = mem(who), c = (S.days[date] || {})[who] || { st: 'none' }, my = mem(me.id);
  const can = who !== me.id && (my.parent || m.parent), judge = can && c.st === 'wait';
  const facts = [];
  if (c.t1) {
    if (m.type === 'bed') facts.push(`${hm(c.t1)}에 ${esc(mem(c.by)?.name || '')} 확인`);
    else if (c.photo) facts.push(`${hm(c.t1)}에 사진으로 냄${c.album ? ' (갤러리에서 고름)' : ''}`);
    else if (c.t2) facts.push(`${hm(c.t1)} 시작, ${hm(c.t2)} 끝. <b class="${mins(c) < c.min ? 'red' : ''}">${mins(c)}분 걸림</b>${c.album ? ' (갤러리 사진이 있음)' : ''}`);
    if (c.lag) facts.push('인터넷 때문에 나중에 올라왔어요');
  }
  if (c.by && c.ok !== undefined && m.type !== 'bed') facts.push(`${esc(mem(c.by)?.name)}: ${c.ok ? 'OK' : esc(c.note || '다시 찍기')}`);
  const clips = c.clips || [], shots = c.shots || [];
  const cap = i => !c.photo ? ['시작', '끝'][i] : '사진';
  const d = sheet(`<div class="sheet"><h3>${esc(m.name)}, ${ago(date)}</h3><p class="sub">${esc(c.act || m.promise)}</p><p style="margin-top:6px">${facts.join('<br>') || esc(line(m, c))}</p>
    <div id="med">${(judge && clips.length) || shots.length ? '<p class="sub" style="margin-top:12px">불러오는 중…</p>' : ''}</div>
    ${judge ? `<div class="row"><button class="btn no" id="no" disabled>다시 찍기</button><button class="btn" id="yes" disabled>OK</button></div><p class="sub" style="margin-top:10px">${clips.length ? '누르면 영상은 지워지고 사진만 남아요.' : ''}</p>` : ''}
    ${can && my.parent && !judge && (c.st === 'fine' || c.st === 'todo' || c.st === 'rest') ? `<button class="btn line" id="rest">${c.st === 'rest' ? '쉬는 날 취소하기' : '아프거나 사정이 있어 벌금 빼기'}</button>` : ''}
    <button class="btn line" id="x">닫기</button></div>`);
  $('#x', d).onclick = () => d.close();
  const sent = c.t2 || c.t1, yes = $('#yes', d), no = $('#no', d);
  if (yes) {
    const judged = (ok, note) => later('judge', { date, who, ok, note, sent }, () => {
      Object.assign(S.days[date][who], { ok, note, by: me.id, clips: [], st: ok ? 'ok' : date < S.today ? 'fine' : 'redo' });
      S.todo = S.todo.filter(x => x.date !== date || x.m !== who);
    }, ok ? '약속을 지켰어요. OK!' : '다시 찍어 달라고 남겼어요.');
    yes.onclick = () => judged(true);
    no.onclick = () => {
      const r = sheet(`<div class="sheet"><h3>왜 다시 찍어야 하나요?</h3>${['시간이 모자라요', '얼굴이나 모습이 안 보여요', '오늘 찍은 게 아닌 것 같아요', '약속한 내용이 아니에요'].map(t => `<button class="btn line">${t}</button>`).join('')}</div>`);
      r.querySelectorAll('button').forEach(b => b.onclick = () => judged(false, b.textContent));
    };
  }
  const rest = $('#rest', d); if (rest) rest.onclick = () => act_('rest', { date, who, on: c.st !== 'rest' }, rest);
  (async () => {
    const box = $('#med', d);
    try {
      const vs = judge && clips.length ? await Promise.all(clips.map(i => media(date, who, i))) : [];
      /* 한쪽은 영상, 한쪽은 사진으로 냈으면 순서대로 함께 보여 줍니다. */
      const mix = vs.length === 1 && c.t2, is = vs.length && !mix ? [] : await Promise.all((mix ? [c.sp ? shots[0] : shots[shots.length - 1]] : shots).map(i => media(date, who, i)));
      if (!d.isConnected) return;
      const film = vs.map((u, i) => `${vs.length > 1 || mix ? `<p class="sub" style="margin-top:12px">${mix && c.sp ? '끝' : ['시작', '끝'][i]} 영상</p>` : ''}<video src="${u}" controls playsinline preload="auto"></video>`).join('');
      const still = is.length ? `<div class="shots">${is.map((u, i) => { const n = mix ? (c.sp ? '시작' : '끝') + ' 사진' : cap(i); return `<figure><button class="big" aria-label="${n} 크게 보기"><img src="${u}" alt="${n}"></button><figcaption>${n}</figcaption></figure>`; }).join('')}</div><p class="sub">사진을 누르면 크게 보여요.${judge ? ' 화면의 시간과 칼로리를 보고 확인해 주세요.' : ''}</p>` : '';
      box.innerHTML = c.sp ? still + film : film + still;
      box.querySelectorAll('.big').forEach(b => b.onclick = () => bigger($('img', b)));
      if (yes) yes.disabled = no.disabled = false;
    } catch (e) { box.innerHTML = `<p class="red" style="margin-top:12px">${esc(e.message)}</p>`; }
  })();
}

/* 사진 크게 보기: 누르면 두 배로, 한 번 더 누르면 원래대로 */
function bigger(img) {
  const d = sheet(`<div class="zoom"><img src="${img.src}" alt="${esc(img.alt)}"></div><button class="btn line" id="zx">닫기</button>`, 'zoom'), z = $('.zoom', d), i = $('img', d);
  $('#zx', d).onclick = () => d.close();
  i.onclick = e => {
    const r = i.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (i.classList.toggle('x2')) { z.scrollLeft = x * i.offsetWidth - z.clientWidth / 2; z.scrollTop = y * i.offsetHeight - z.clientHeight / 2; }
  };
}

/* ---------- 카메라 ---------- */
const MAX = 15, MIN = 3;
const HINT = { start: '얼굴과 운동하는 모습이 보이게 찍어요', end: '얼굴과 마지막 모습이 보이게 찍어요', startphoto: '시작하는 내 모습이나 기계 화면을 찍어요', endphoto: '시간이 보이는 화면이나 마지막 모습을 찍어요', photo: '시간이 보이는 화면이나 내 모습을 찍어요' };
const isPhoto = kind => ['photo', 'startphoto', 'endphoto'].includes(kind);
/* 사진은 갤러리를 바로 열고, 영상은 카메라를 엽니다. */
function shoot(kind) { return isPhoto(kind) ? pick(f => camera(kind, f)) : camera(kind); }
function pick(fn) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.hidden = true; i.className = 'pickfile';
  document.querySelectorAll('.pickfile').forEach(x => x.remove()); document.body.append(i);
  i.onchange = () => { const f = i.files[0]; i.remove(); if (f) fn(f); };
  i.click();
}
async function camera(kind, file) {
  let stream, rec, facing = isPhoto(kind) ? 'environment' : 'user', alive = true, url, flipping = false, countT, dark = false;
  const photo = isPhoto(kind), who = me.id, chosen = act;
  const d = sheet(`<div class="in"><div class="bar"><button id="cx">닫기</button><button id="cf">카메라 바꾸기</button></div><div class="view"></div><div class="foot"></div></div>`, 'cam');
  const view = $('.view', d), foot = $('.foot', d);
  const stop = () => { stream && stream.getTracks().forEach(t => t.stop()); stream = null; };
  d.addEventListener('close', () => { alive = false; clearInterval(countT); if (rec && rec.state === 'recording') rec.stop(); stop(); if (url) URL.revokeObjectURL(url); });
  $('#cx', d).onclick = () => d.close();
  $('#cf', d).onclick = async () => { if (flipping || (rec && rec.state === 'recording')) return; flipping = true; facing = facing === 'user' ? 'environment' : 'user'; await open(); flipping = false; };

  function grab(v, w, q) {
    const k = Math.min(1, w / Math.max(v.videoWidth || v.width, v.videoHeight || v.height)), c = document.createElement('canvas');
    c.width = Math.round((v.videoWidth || v.width) * k); c.height = Math.round((v.videoHeight || v.height) * k);
    const x = c.getContext('2d'); x.drawImage(v, 0, 0, c.width, c.height);
    const px = x.getImageData(0, 0, c.width, c.height).data; let sum = 0, n = 0;
    for (let i = 0; i < px.length; i += 404) { sum += px[i] + px[i + 1] + px[i + 2]; n += 3; }
    dark = sum / n < 12;
    return c.toDataURL('image/jpeg', q).split(',')[1];
  }
  async function open() {
    stop(); freeVideos(view); url = null;
    $('#cf', d).style.visibility = '';
    const size = photo ? { width: { ideal: 1280 }, height: { ideal: 960 } } : { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } };
    let s;
    const v0 = { facingMode: { ideal: facing }, ...size };
    try {
      if (!navigator.mediaDevices) throw new Error('none');
      /* 방금 닫은 카메라를 휴대폰이 아직 놓지 않았으면 잠깐 뒤 다시 엽니다. */
      for (let i = 0; !s; i++) {
        try { s = await navigator.mediaDevices.getUserMedia({ video: v0, audio: !photo }); }
        catch (e) {
          console.info('카메라 다시 열기', e.name);
          if (!/NotReadable|Abort|NotFound/.test(e.name) || i >= 4) { if (photo) throw e; s = await navigator.mediaDevices.getUserMedia({ video: v0 }); }
          else await new Promise(r => setTimeout(r, 300 + i * 300));
        }
        if (!alive) return s && s.getTracks().forEach(t => t.stop());
      }
    } catch (e) {
      if (!alive) return;
      const used = /NotReadable|Abort/.test(e.name);
      view.innerHTML = used ? '<p class="msg">다른 앱이 카메라를 쓰고 있어요.<br>그 앱을 닫고 다시 열어 주세요.</p>' : '<p class="msg">카메라를 쓸 수 없어요.<br>휴대폰 설정에서 이 사이트의 카메라를 허용한 뒤 다시 열어 주세요.</p>';
      foot.innerHTML = (photo ? album() : '') + '<button class="btn" id="re" style="margin-top:12px">다시 열기</button>'; bindAlbum(); $('#re', foot).onclick = open; return;
    }
    if (!alive) return s.getTracks().forEach(t => t.stop());
    stream = s;
    view.innerHTML = `<video autoplay playsinline muted class="${facing === 'user' ? 'flip' : ''}"></video>`;
    const v = $('video', view); v.srcObject = s; v.play().catch(() => {});
    foot.innerHTML = `<p class="hint">${HINT[kind]}.<br>${photo ? "흰 단추를 누르면 찍혀요." : `빨간 단추를 누르면 시작, 다시 누르면 끝이에요. (${MAX}초까지)`}</p><button class="shoot ${photo ? 'photo' : ''}" aria-label="${photo ? '사진 찍기' : '찍기 시작'}"><i></i></button>${photo ? album() : ''}`;
    bindAlbum();
    $('.shoot', foot).onclick = () => photo ? (v.videoWidth >= 16 && preview(null, [grab(v, 900, .7)], false)) : record(v);
  }
  const album = () => '<button class="btn line" id="al" style="margin-top:14px">갤러리에서 고르기</button>';
  function bindAlbum() { const b = $('#al', foot); if (b) b.onclick = () => pick(load); }
  function load(f) {
    const i = new Image(), u = URL.createObjectURL(f);
    i.onload = () => { const s = grab(i, 900, .7); URL.revokeObjectURL(u); if (alive) preview(null, [s], true); };
    i.onerror = () => { URL.revokeObjectURL(u); toast('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.'); if (file && !$('img', view)) d.close(); };
    i.src = u;
  }
  function record(v) {
    if (rec && rec.state === 'recording') { if (Date.now() - rec.at >= MIN * 1000) rec.stop(); else toast(`${MIN}초는 찍어야 해요.`); return; }
    if (v.videoWidth < 16) return toast("카메라가 켜지는 중이에요. 잠깐 뒤 다시 눌러 주세요.");
    const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
    if (!type) return toast('이 브라우저에서는 영상을 찍을 수 없어요. 휴대폰을 업데이트하거나 크롬으로 열어 주세요.');
    const parts = []; let first, last;
    try { rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 700000, audioBitsPerSecond: 48000 }); } catch { return toast('영상을 시작하지 못했어요. 다시 눌러 주세요.'); }
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    rec.onstop = () => {
      clearInterval(countT); if (!alive) return;
      last = grab(v, 480, .6); first = first || last;
      const b = new Blob(parts, { type: type.split(';')[0] });
      if (!b.size) { toast('영상이 안 찍혔어요. 다시 찍어 주세요.'); return open(); }
      preview(b, kind === 'start' ? [first] : [last], false);
    };
    rec.start(1000); rec.at = Date.now();
    $('.shoot', foot).classList.add('on'); $('.shoot', foot).setAttribute('aria-label', '그만 찍기'); $('#cf', d).style.visibility = 'hidden';
    view.insertAdjacentHTML('beforeend', '<span class="count">0초</span>');
    countT = setInterval(() => {
      const s = (Date.now() - rec.at) / 1000; $('.count', view).textContent = `${Math.floor(s)}초`;
      if (s >= 1 && !first) first = grab(v, 480, .6);
      if (s >= MAX && rec.state === 'recording') rec.stop();
    }, 200);
  }
  function preview(blob, shots, fromAlbum) {
    const at = Date.now(); stop(); freeVideos(view); $('#cf', d).style.visibility = 'hidden';
    if (blob) { url = URL.createObjectURL(blob); view.innerHTML = `<video src="${url}" controls playsinline autoplay loop></video>`; }
    else view.innerHTML = `<img src="data:image/jpeg;base64,${shots[0]}" alt="찍은 사진">`;
    foot.innerHTML = (dark ? '<p class="hint">화면이 거의 까매요. 불을 켜고 다시 찍으면 좋아요.</p>' : '') + '<div class="row" style="margin-top:12px"><button class="btn line">' + (fromAlbum ? '다른 사진' : '다시 찍기') + '</button><button class="btn">올리기</button></div>' + (fromAlbum ? '<button class="btn line" id="cam2" style="margin-top:12px">카메라로 찍기</button>' : '');
    const [again, up] = foot.querySelectorAll('button');
    again.onclick = fromAlbum ? () => pick(load) : open;
    if ($('#cam2', foot)) $('#cam2', foot).onclick = open;
    up.onclick = () => run(up, async () => {
      pending = { who, kind, act: chosen, blob, shots, album: fromAlbum, at, uid: at + '-' + Math.random().toString(36).slice(2) };
      await keep(pending);
      d.close(); send(kind === 'start' || kind === 'startphoto' ? '시작! 끝나면 마지막 모습을 찍어요.' : '올렸어요. 가족이 보고 OK를 눌러 줘요.');
    });
  }
  if (file) { $('#cf', d).style.visibility = 'hidden'; load(file); } else open();
}

/* ---------- 올리기: 인터넷이 끊겨도 찍은 것을 잃지 않게 휴대폰에 잠깐 둡니다 ---------- */
let pending = null, sending = false;
function idb(mode, fn, name = 'up') {
  return new Promise(res => {
    try {
      const o = indexedDB.open('habit', 2);
      o.onupgradeneeded = () => ['up', 'media'].forEach(n => o.result.objectStoreNames.contains(n) || o.result.createObjectStore(n));
      o.onerror = o.onblocked = () => res(null);
      o.onsuccess = () => { const t = o.result.transaction(name, mode), r = fn(t.objectStore(name)); t.oncomplete = () => { o.result.close(); res(r.result); }; t.onerror = t.onabort = () => res(null); };
    } catch { res(null); }
  });
}
const keep = p => demo ? null : idb('readwrite', s => p ? s.put(p, 'one') : s.delete('one'));
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(blob); });
/* 올리는 동안에도 다른 것을 누를 수 있습니다. 화면에는 올린 것으로 먼저 보여 줍니다. */
async function send(say) {
  const p = pending; if (!p || sending) return;
  const who = me.id, q = { m: me.id, t: me.t, month }, first = p.kind === 'start' || p.kind === 'startphoto', day = S.days[S.mine] = S.days[S.mine] || {}, c = day[who] || {}, a = (mem(who).acts || [])[p.act] || {}, at = p.at + skew;
  sending = true; jobs++;
  day[who] = first ? { st: 'doing', t1: at, act: a.name, min: a.min } : p.kind === 'photo' ? { st: 'wait', t1: at, photo: true, act: a.name } : { ...c, st: 'wait', t2: at, ok: undefined };
  paint();
  let s, e;
  try { s = await call('upload', { ...q, kind: p.kind, act: p.act, mime: p.blob ? p.blob.type : '', data: p.blob ? await b64(p.blob) : '', shots: p.shots, album: p.album, age: Date.now() - p.at, uid: p.uid }); }
  catch (x) { e = x; }
  sending = false;
  /* 저장소가 이유를 말하며 거절한 것만 버립니다. 잠깐 붐빈 경우는 남겨 둡니다. */
  if (!e || (e.server && me && !/붐비|문제가/.test(e.message))) { pending = null; await keep(null); }
  settle(s, e, who); paint();
  if (!e && say && me && me.id === who) toast(say);
}
async function resend() {
  if (sending) return;
  if (!pending) { const p = demo ? null : await idb('readonly', s => s.get('one')); if (!p) return; if (!me || p.who !== me.id || !S) return; if (Date.now() - p.at > 12 * 3600000) return keep(null); pending = p; }
  if (pending.who !== me.id) { pending = null; return; }
  await send('올렸어요.');
}

/* ---------- 시작 ---------- */
if (/KAKAOTALK/i.test(navigator.userAgent) && link) {
  /* 카톡 안 화면에서는 카메라가 막히는 일이 있어 휴대폰 브라우저로 엽니다. */
  location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(true); });
setInterval(() => { if (!document.hidden) refresh(true); }, 60000);
if (link && me) { if (S) draw(); else app.innerHTML = '<div class="gate"><h1>불러오는 중…</h1></div>'; refresh().then(() => resend()); }
else gate();

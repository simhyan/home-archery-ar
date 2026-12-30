"use strict";
/* ───────── 저장 ───────── */
const KEY = "yeongeo-geukjang-v1";
let S = { v: 2, kids: [], cur: 0, custom: [] };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.kids)) {
  if (!s.v) { s.v = 2; s.kids.forEach(k => { if (!k.lv) k.lv = null; }); } // 0.1.0에서는 0이 "테스트 전"이었다
  S = Object.assign(S, s);
  if (S.found && Date.now() - S.found.at > FIND.days * 864e5) S.found = null; // 유튜브에서 받아 온 내용은 30일까지만 둔다
} } catch (e) {}
const save = () => { const t = JSON.stringify(S); try { localStorage.setItem(KEY, t); } catch (e) {}
  try { webkit.messageHandlers.save.postMessage(t); } catch (e) {} }; // 아이폰 앱은 앱 안에도 한 벌 둔다
const kid = () => S.kids[S.cur];
const newKid = name => ({ name, lv: null, hist: [], mem: {}, skip: 0 });

/* ───────── 도우미 ───────── */
const app = document.getElementById("app");
const $ = s => app.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mmss = s => s ? (s < 60 ? `${s}초` : `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ""}`) : "";
const tested = k => k.lv !== null;
const lvName = lv => (lv ? `${lv}단계 ${LEVELS[lv].name}` : LEVELS[0].name);
const REPEAT = 5; // 첫걸음은 한 영상을 닷새 본다
const daysOf = (k, id) => new Set(k.hist.filter(h => h.v === id).map(h => h.d)).size;
// 아이마다 보다 만 자리. t: 멈춘 초, s: 지금까지 본 초(이어진 구간 [처음, 끝]으로 줄여 적음), i: 나중 것이 큼
const posOf = (k, id) => (k.pos && k.pos[id]) || null;
const pack = set => { const a = [...set].sort((x, y) => x - y), out = []; for (const x of a) { const l = out[out.length - 1]; if (l && x === l[1] + 1) l[1] = x; else out.push([x, x]); } return out; };
const unpack = r => { const s = new Set(); for (const [a, b] of r || []) for (let x = a; x <= b; x++) s.add(x); return s; };
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toWord = (r, vid) => ({ w: r[0], ko: r[1], pic: r[2] || "", t: r[3], ex: r[4] || "", exKo: r[5] || "", vid });
const allVideos = () => VIDEOS.concat(S.custom, S.found ? S.found.list : []).map(v => ({ ...v, tp: v.tp || topicsOf(v.en, v.words.map(r => r[0])), words: v.words.map(r => toWord(r, v.id)) }));
const video = id => allVideos().find(v => v.id === id);
const wordsOf = lv => allVideos().filter(v => v.lv === lv).flatMap(v => v.words);
const findWord = (w, vid) => { const v = video(vid); return v && v.words.find(x => x.w === w); };

function thumb(v) {
  const small = `https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg`;
  return `<img class="thumb" alt="" loading="lazy" src="https://i.ytimg.com/vi/${esc(v.id)}/maxresdefault.jpg" data-small="${small}">`;
}
// 큰 그림이 없는 영상은 유튜브가 아주 작은 회색 그림을 준다 → 작은 그림으로 바꿈
function fixThumb(e) {
  const im = e.target;
  if (im.dataset && im.dataset.small && (e.type === "error" || im.naturalWidth <= 120)) { im.src = im.dataset.small; delete im.dataset.small; }
}
app.addEventListener("load", fixThumb, true);
app.addEventListener("error", fixThumb, true);

/* ───────── 영어로 읽어 주기 ───────── */
let voices = [];
const TTS = "speechSynthesis" in window;
const loadVoices = () => { if (TTS) voices = speechSynthesis.getVoices(); };
loadVoices();
if (TTS && speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", loadVoices);
const enVoice = () => {
  const en = voices.filter(v => /^en[-_]/i.test(v.lang)), us = en.filter(v => /US/i.test(v.lang));
  return us.find(v => /natural|samantha|google/i.test(v.name)) || us[0] || en[0];
};
// 목소리 목록이 비어 있으면 아직 모르는 것이라 일단 소리를 내 본다
const canSpeak = () => TTS && (voices.length === 0 || !!enVoice());
function say(text, fail) {
  if (!TTS) return fail && fail();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US"; u.rate = 0.85;
  const v = enVoice(); if (v) u.voice = v;
  if (fail) u.onerror = e => { if (!/interrupted|canceled|not-allowed/.test(e.error)) fail(); };
  speechSynthesis.speak(u);
}
// 아이폰은 손으로 누른 순간에 한 번 소리를 내 두어야 그다음부터 저절로 읽어 준다
if (TTS) document.addEventListener("click", () => { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); }, { once: true, capture: true });

/* ───────── 화면 바꾸기 ───────── */
let acts = {};
function show(html, handlers = {}) {
  stopPlayer(); stopRec();
  if (TTS) speechSynthesis.cancel();
  app.innerHTML = html; acts = handlers; window.scrollTo(0, 0);
}
app.addEventListener("click", e => {
  const b = e.target.closest("[data-do]");
  if (!b || b.disabled) return;
  const f = acts[b.dataset.do] || common[b.dataset.do];
  if (f) f(b.dataset.v, b);
});
const common = {
  home: () => home(),
  say: w => say(w),
  kid: i => { S.cur = +i; save(); tested(kid()) ? home() : beforeTest(); },
  parents: () => gate(),
  shortcut: () => Shortcut.open(),
};
const wordRow = (w, extra = "") => `<button class="word" data-do="say" data-v="${esc(w.w)}" aria-label="${esc(w.w)} 듣기">
  <span aria-hidden="true">${w.pic || "🔊"}</span><span class="en" lang="en">${esc(w.w)}</span><span class="soft">${esc(w.ko)}</span></button>${extra}`;

/* ───────── 처음: 이름 ───────── */
function hello() {
  show(`<form class="panel narrow" id="f">
    <h1>영어극장에 온 걸 환영해요</h1>
    <p>아이 이름이나 별명을 적어 주세요. 이 기기에만 저장돼요.</p>
    <p class="soft">영상은 YouTube에서 재생돼요. 시작하면 ${outLink(TERMS, "YouTube 서비스 약관")}과 ${outLink("privacy.html", "개인정보 처리방침")}에 동의하는 것이 돼요. 엄마 아빠가 읽어 주세요.</p>
    <label>첫째 <input name="a" maxlength="10" required autocomplete="off"></label>
    <label>둘째 (없으면 비워 두세요) <input name="b" maxlength="10" autocomplete="off"></label>
    <button class="btn">시작하기</button></form>`);
  $("#f").onsubmit = e => {
    e.preventDefault();
    const n = [e.target.a.value.trim(), e.target.b.value.trim()].filter(Boolean);
    if (!n.length) return;
    S.kids = n.map(newKid); S.cur = 0; save(); beforeTest();
  };
}

/* ───────── 보기 전 단어 테스트: 수준 정하기 ─────────
   1단계 단어 5개부터. 4개 넘게 알면 2단계 단어로 올라가고, 못 하면 첫걸음 단어로 내려간다.
   아무거나 눌러서 4개를 맞힐 확률은 2%가 안 된다. */
const PASS = 4, ASK = 5;
const allLikes = () => [...new Set(S.kids.flatMap(k => k.like || []))];
// 좋아하는 것 고르기. 하나도 안 골라도 된다.
function likes(next) {
  const k = kid(), on = new Set(k.like || []);
  show(`<div class="panel" style="max-width:760px;margin:0 auto"><h1>${esc(k.name)}, 뭘 좋아해?</h1>
    <p>좋아하는 걸 모두 눌러요. 그런 영상이 먼저 나와요.</p>
    <div class="likes">${Object.entries(TOPICS).map(([id, t]) => `<button class="like" data-do="like" data-v="${id}" aria-pressed="${on.has(id)}"><span aria-hidden="true">${t[1]}</span>${t[0]}</button>`).join("")}</div>
    <button class="btn" data-do="ok">다 골랐어요</button></div>`, {
    like: (id, b) => { on.has(id) ? on.delete(id) : on.add(id); b.setAttribute("aria-pressed", on.has(id)); },
    ok: () => { k.like = [...on]; k.skip = 0; save(); next(); },
  });
}
function beforeTest() {
  if (kid().like === undefined && !tested(kid())) return likes(() => beforeTest());
  show(`<div class="panel narrow">
    <h1>${esc(kid().name)}, 어떤 영상이 딱 맞을까?</h1>
    <p>영어 단어를 ${ASK}개에서 ${ASK * 2}개쯤 물어볼게요. 모르면 "모르겠어요"를 눌러도 괜찮아요.</p>
    <button class="btn" data-do="go">단어 테스트 시작</button>
    ${tested(kid()) ? '<button class="link" data-do="home">그만두기</button>' : ""}</div>`, { go: () => band(1) });
}
function band(lv) {
  const pool = wordsOf(lv).filter(w => VIDEOS.some(v => v.id === w.vid) && (lv || w.pic)), picked = [], used = new Set();
  const k = kid(), asked = new Set(k.asked || []), fresh = pool.filter(w => !asked.has(w.w));
  for (const w of shuffle(fresh)) if (!used.has(w.vid)) { picked.push(w); used.add(w.vid); if (picked.length === ASK) break; } // 영상마다 하나씩
  for (const w of [...shuffle(fresh), ...shuffle(pool)]) { if (picked.length >= ASK) break; if (!picked.some(p => p.w === w.w)) picked.push(w); }
  k.asked = [...picked.map(w => w.w), ...(k.asked || [])].slice(0, 30); save();
  const kinds = shuffle(lv === 0 ? ["listenPic", "pic2word", "listenPic", "pic2word", "listenKo"] : lv === 1 ? ["listenPic", "pic2word", "listenWord", "word2ko", "listenKo"] : ["listenKo", "word2ko", "ko2word", "listenSent", "blank"]);
  runQuiz({
    title: "단어 테스트", placement: true,
    qs: picked.map((w, i) => makeQ(w, kinds[i], pool)),
    stop: r => r.filter(x => !x).length > ASK - PASS, // 이미 통과할 수 없으면 더 묻지 않음
    done: r => {
      const ok = r.filter(Boolean).length >= PASS;
      if (lv === 1) band(ok ? 2 : 0); else placed(ok ? lv + 1 : lv);
    },
  });
}
function placed(lv) {
  const k = kid(); k.lv = lv; k.placed = day(); k.from = k.hist.length; k.skip = 0; save();
  show(`<div class="panel narrow">
    <h1>${esc(k.name)}에게는 ${lv ? `${lv}단계, ` : ""}${LEVELS[lv].name} 영상이 좋아요</h1>
    <p>${LEVELS[lv].desc}. 영상을 잘 알아들으면 다음 단계로 올라가요.</p>
    <button class="btn" data-do="home">영상 고르러 가기</button></div>`);
}

/* ───────── 기억 ─────────
   잊어버릴 때쯤 다시 만나야 오래 남는다. 떠올릴 때마다 다음에 만날 날이 멀어지고, 생각이 안 나면 한 단계만 물러나 내일 다시 만난다.
   k.mem[단어] = { b: 몇 번째 간격, d: 다음에 만날 날, vid: 만난 영상, ko, pic } */
const GAPS = [1, 2, 5, 12, 28, 75]; // 날 수
const KNOWN = 3; // 하루, 이틀, 닷새 뒤에도 떠올렸으면 기억한 말로 친다
const FOCUS = { 0: 3, 1: 3, 2: 4, 3: 4 }, WITH_VIDEO = 5, ONLY = 4; // 영상 하나의 새 단어 수, 영상 뒤에 섞을 단어 수, 따로 만날 때의 단어 수
const later = n => day(new Date(Date.now() + n * 864e5));
const grown = m => (m.b >= KNOWN ? "🌸" : m.b ? "🌱" : "🌰");
function memOf(k) {
  if (!k.mem) { // 예전 판에서 틀린 단어와 본 영상의 단어부터 다시 만난다
    k.mem = {};
    const put = w => { if (w && !k.mem[w.w]) k.mem[w.w] = { b: 0, d: day(), vid: w.vid, ko: w.ko, pic: w.pic }; };
    for (const [w, vid] of Object.entries(k.wrong || {})) put(findWord(w, vid));
    for (const id of new Set(k.hist.map(h => h.v))) { const v = video(id); if (v) v.words.slice(0, FOCUS[v.lv]).forEach(put); }
    delete k.wrong; save();
  }
  return k.mem;
}
function memWord(w, m) { // 영상이 목록에서 빠졌어도 단어는 남는다
  return findWord(w, m.vid) || allVideos().flatMap(v => v.words).find(x => x.w === w) || { w, ko: m.ko, pic: m.pic || "", ex: "", exKo: "", vid: m.vid };
}
const late = m => (Math.round((new Date(day()) - new Date(m.d)) / 864e5) + 1) / GAPS[m.b]; // 간격에 견주어 많이 늦은 단어, 곧 잊기 쉬운 단어부터
const dueWords = k => Object.entries(memOf(k)).filter(([, m]) => m.d <= day()).sort((a, b) => late(b[1]) - late(a[1])).map(([w, m]) => memWord(w, m));
function remember(w, ok) {
  const mem = memOf(kid()), m = mem[w.w];
  if (!m) mem[w.w] = { b: 0, d: later(GAPS[0]), vid: w.vid, ko: w.ko, pic: w.pic };
  else if (!ok) { m.b = Math.max(0, m.b - 1); m.d = later(1); }
  else if (m.d <= day()) { m.b = Math.min(GAPS.length - 1, m.b + 1); m.d = later(GAPS[m.b]); } // 때가 되기 전에 맞힌 것은 간격을 늘리지 않는다
  save();
}
// 다시 만날 단어가 밀려 있으면 새 단어를 줄인다. 많이 만나고 잊는 것보다 적게 만나고 남는 것이 낫다.
const roomFor = lv => { const n = dueWords(kid()).length; return n > 5 ? 2 : n > 3 ? 3 : FOCUS[lv]; };
// 이 영상에서 만날 단어: 다시 만날 때가 된 것, 처음 보는 것, 덜 익은 것 차례. 다시 볼 때마다 새 단어로 바뀐다.
function focusOf(v) {
  const mem = memOf(kid()), rank = w => { const m = mem[w.w]; return !m ? (v.lv < 2 && !w.pic ? 2 : 1) : m.d <= day() ? 0 : 3 + m.b; };
  return v.words.map((w, i) => ({ w, i, r: rank(w) })).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, roomFor(v.lv)).map(x => x.w);
}
// 단어가 나오는 장면. 두 번 넘게 떠올린 단어는 되도록 다른 영상의 장면을 보여 준다.
function sceneOf(w) {
  const all = allVideos().flatMap(v => v.words).filter(x => x.w === w.w && x.t !== undefined && x.t !== null), m = memOf(kid())[w.w];
  return (m && m.b >= 2 && all.find(x => x.vid !== m.vid)) || all.find(x => x.vid === w.vid) || all[0] || null;
}

/* ───────── 영상 골라 주기 ─────────
   지금 단계에서 안 본 것 먼저, 다 봤으면 본 지 오래된 것 먼저. */
function pick() {
  const k = kid(), last = {};
  k.hist.forEach((h, i) => { last[h.v] = { i }; });
  const list = allVideos().filter(v => v.lv === k.lv);
  const mine = v => (S.custom.includes(v) || S.custom.some(c => c.id === v.id) ? 0 : 1);
  const liked = v => (k.like || []).find(t => v.tp.includes(t)), why = v => (liked(v) ? `좋아하는 ${topicName(liked(v))} 영상` : "아직 안 본 영상");
  const half = v => { const p = posOf(k, v.id); return p ? -1e6 - p.i : null; }; // 보다 만 영상이 맨 먼저
  if (k.lv === 0) { // 보던 영상을 닷새 채울 때까지 먼저, 그다음은 적어 둔 차례대로
    const key = (v, i) => { const d = daysOf(k, v.id); return !d ? 1e3 + mine(v) * 100 + i : d < REPEAT ? -last[v.id].i : 1e6 + last[v.id].i; };
    return list.map((v, i) => ({ v, key: half(v) ?? key(v, i), d: daysOf(k, v.id) })).sort((a, b) => a.key - b.key)
      .map(x => ({ ...x.v, days: x.d, why: half(x.v) !== null ? "보다 만 영상" : !x.d ? "아직 안 본 영상" : x.d < REPEAT ? `${x.d}일 본 영상` : "닷새를 다 채운 영상" }));
  }
  return list.map((v, i) => ({ v, key: half(v) ?? (last[v.id] ? 1e6 + last[v.id].i : (mine(v) ? (liked(v) ? 1 : 2) : 0) * 1e4 + i) })) // 직접 넣은 것, 좋아하는 것, 나머지. 그 안에서는 적어 둔 차례대로
    .sort((a, b) => a.key - b.key)
    .map(x => ({ ...x.v, why: half(x.v) !== null ? "보다 만 영상" : !last[x.v.id] ? why(x.v) : "전에 본 영상" }));
}
const topBar = () => `<div class="top"><div class="who">${S.kids.map((k, i) =>
  `<button data-do="kid" data-v="${i}" aria-pressed="${i === S.cur}">${esc(k.name)}</button>`).join("")}</div>
  <button class="link" data-do="parents">엄마 아빠</button></div>`;

const days = n => `<div class="ticket"><span class="t">${n >= REPEAT ? "닷새를 다 채웠어요" : `${REPEAT}일 되풀이`}</span><span class="holes" aria-label="${REPEAT}일 중 ${Math.min(n, REPEAT)}일 봤어요">${Array.from({ length: REPEAT }, (_, i) => `<i class="${i < n ? "hit" : ""}"></i>`).join("")}</span></div>`;

function home() {
  stopPlayer(); // 보던 자리를 먼저 적어 두어야 첫 화면에 맞게 나온다
  const k = kid(); if (!k) return hello(); if (!tested(k)) return beforeTest();
  const list = pick(), n = list.length, at = k.skip % n;
  const v = list[at], others = [1, 2].filter(d => d < n).map(d => list[(at + d) % n]);
  const mem = Object.values(memOf(k)), due = Math.min(ONLY, dueWords(k).length), known = mem.filter(m => m.b >= KNOWN).length, first = k.lv === 0 && v.days < REPEAT;
  const p = posOf(k, v.id);
  const today = k.hist.some(h => h.v === v.id && h.d === day());
  show(`${topBar()}
  <main class="stack">
    <h1>${esc(k.name)}, ${p ? "보던 영상을 이어서 볼까?" : first && v.days ? (today ? "오늘은 다 봤어요. 또 봐도 좋아요" : `${v.days + 1}일째도 같이 볼까?`) : "오늘은 이 영상 어때?"}</h1>
    <div class="now">
      <section class="stage"><div class="awning"></div>
        <button data-do="watch" data-v="${esc(v.id)}" style="display:block;width:100%" aria-label="${esc(v.ko)} 보기">${thumb(v)}</button>
        <div class="stage-in"><h2>${esc(v.ko)}</h2>
          <p class="meta"><span class="en" lang="en">${esc(v.en)}</span><br>${lvName(v.lv)}${v.sec ? ", " + mmss(v.sec) : ""}, ${v.why}</p>${k.lv === 0 ? days(v.days) : ""}
          ${p && v.sec ? `<div class="bar" role="img" aria-label="${mmss(p.t)}까지 봤어요"><i style="width:${Math.min(100, p.t / v.sec * 100)}%"></i></div>` : ""}
          <div class="row"><button class="btn" data-do="watch" data-v="${esc(v.id)}">${!p ? "영상 보기" : v.sec && p.t > v.sec - 6 ? "이어서 하기" : `${mmss(p.t)}부터 이어 보기`}</button>
          ${n > 1 ? '<button class="btn plain" data-do="other">다른 영상</button>' : ""}</div></div>
      </section>
      <section class="side">
        ${others.map(o => `<button class="mini" data-do="watch" data-v="${esc(o.id)}">${thumb(o)}<span><b>${esc(o.ko)}</b><span class="meta">${mmss(o.sec)}</span></span></button>`).join("")}
        ${due ? `<button class="note" data-do="review"><h2>단어 ${due}개를 다시 만나요</h2><span class="soft">잊어버리기 전에 한 번 더 만나요. 영상을 보고 나서도 나와요</span></button>` : ""}
        ${mem.length ? `<button class="note" data-do="words"><h2>내 단어 ${mem.length}개</h2><span class="soft">🌸 기억한 말 ${known}개, 🌱 자라는 말 ${mem.length - known}개</span></button>` : ""}
        <button class="note" data-do="games"><h2>단어 놀이</h2><span class="soft">짝 맞추기, 카드 뒤집기, 문장 만들기</span></button>
        <button class="note" data-do="likes"><h2>좋아하는 것 고르기</h2><span class="soft">${(k.like || []).length ? k.like.map(t => TOPICS[t][1] + " " + topicName(t)).join(", ") : "좋아하는 영상이 먼저 나와요"}</span></button>
        <button class="note" data-do="retest"><h2>내 단계 다시 찾기</h2><span class="soft">지금은 ${lvName(k.lv)}</span></button>
        ${typeof Shortcut !== "undefined" && Shortcut.wanted() ? '<button class="note" data-do="shortcut"><h2>바탕화면에 바로가기 만들기</h2><span class="soft">아이콘만 누르면 바로 열려요</span></button>' : ""}
      </section>
    </div>
    <p class="soft src">영상 출처: YouTube</p>
  </main>`, {
    watch: id => watch(id),
    other: () => { k.skip = (k.skip + 1) % n; save(); home(); },
    review: () => review(),
    words: () => myWords(),
    retest: () => beforeTest(),
    likes: () => likes(() => home()),
    games: () => games(),
  });
}

/* ───────── 영상 보기 ───────── */
let player = null, timer = 0, playToken = 0, keepPos = null;
function stopPlayer() {
  if (keepPos) { keepPos(); keepPos = null; }
  playToken++; clearInterval(timer);
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  if (player) { try { player.destroy(); } catch (e) {} player = null; }
}
addEventListener("pagehide", () => keepPos && keepPos());
document.addEventListener("visibilitychange", () => { if (document.hidden && keepPos) keepPos(); });
let apiReady = null;
function loadApi() {
  return apiReady || (apiReady = new Promise((ok, no) => {
    if (window.YT && YT.Player) return ok();
    window.onYouTubeIframeAPIReady = ok;
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { apiReady = null; s.remove(); no(new Error("api")); };
    document.head.append(s);
    setTimeout(() => { if (!(window.YT && YT.Player)) { apiReady = null; no(new Error("late")); } }, 15000);
  }));
}
function cannotPlay(v, from, back, peek) {
  show(`<div class="panel narrow"><h1>이 영상을 열 수 없어요</h1>
    <p>${location.protocol === "file:" ? "파일을 바로 열면 유튜브가 나오지 않아요. 같은 폴더의 '영어극장 시작.bat'으로 열어 주세요." : "인터넷 연결을 확인하거나 다른 영상을 골라 주세요. 유튜브에서 지워진 영상일 수도 있어요."}</p>${window.ytErr ? `<p class="soft">유튜브가 알려 준 오류 번호: ${+window.ytErr}</p>` : ""}
    <div class="row"><button class="btn" data-do="retry">다시 열기</button><button class="btn plain" data-do="out">${back ? "돌아가기" : "다른 영상 고르기"}</button></div></div>`,
    { retry: () => watch(v.id, from, back, peek, true), out: () => (back ? back() : home()) });
}
// 유튜브가 기기 설정대로 자막을 켜는 일이 있어 시작할 때마다 끈다
function noCaptions(p) {
  for (const m of ["captions", "cc"]) { try { p.setOption(m, "track", {}); } catch (e) {} try { p.unloadModule(m); } catch (e) {} }
}
// back이 있으면 "그 부분만 다시 듣기"로, 끝나면 back으로 돌아간다
// peek: 엄마 아빠가 미리 보는 것이라 아이의 이어 보기에 남기지 않는다
let focusNow = null; // 지금 보는 영상에서 찾을 단어
async function watch(id, from, back, peek, met) {
  const v = video(id); if (!v) return back ? back() : home();
  const clip = from !== undefined && back, k = kid(), old = clip || peek ? null : posOf(k, v.id);
  if (!clip && !peek) {
    if (!focusNow || focusNow.id !== v.id || !met) focusNow = { id: v.id, ws: focusOf(v) };
    if (!old && !met) return meet(v, focusNow.ws);
  }
  const look = clip || peek ? [] : focusNow.ws;
  show(`<div class="top"><h2>${esc(v.ko)}</h2><button class="link" data-do="leave">${clip ? "돌아가기" : "그만 보기"}</button></div>
  <div class="watch"><div class="stack">
      <div class="player"><p>영상을 불러오고 있어요</p><div id="yt"></div></div>
      ${clip ? '<button class="btn" data-do="leave">돌아가기</button>' : `<div class="bar" role="presentation"><i id="bar"></i></div>
      ${peek ? "" : `<button class="btn plain" id="go" data-do="quiz">${v.lv ? "단어 놀이 하기" : "따라 말하기"}</button>`}
      ${old ? '<button class="link" data-do="first">처음부터 보기</button>' : ""}`}</div>
    <section class="wordlist">${look.length ? `<h2>들리면 눌러요</h2>${look.map((w, n) => `<button class="word find" data-do="found" data-v="${n}" aria-pressed="false"><span aria-hidden="true">${w.pic || "👂"}</span><span class="en" lang="en">${esc(w.w)}</span><span class="soft">${esc(w.ko)}</span></button>`).join("")}`
      : `<h2>이 영상의 단어</h2>${v.words.map(w => wordRow(w)).join("")}`}</section>
  </div>`, { leave: () => (clip ? back() : peek ? parents() : home()), quiz: () => after(v), found: (n, b) => { b.setAttribute("aria-pressed", "true"); b.lastElementChild.textContent = "찾았다!"; }, first: () => { if (player && player.seekTo) { player.seekTo(0, true); player.playVideo(); } } });
  const my = playToken;
  if (location.protocol === "file:") return cannotPlay(v, from, back, peek);
  window.ytErr = 0;
  try { await loadApi(); } catch (e) { if (my === playToken) cannotPlay(v, from, back, peek); return; }
  if (my !== playToken) return;
  const seen = unpack(old && old.s); let total = v.sec || 0, opened = false, at = old ? old.t : 0, saved = 0;
  if (!clip && !peek) keepPos = () => {
    if (seen.size < 5) return;
    k.pos = k.pos || {}; k.pos[v.id] = { t: Math.floor(at), s: pack(seen), i: Date.now() }; k.skip = 0; save();
  };
  // 다 본 것을 조건으로 놀이를 잠그지 않는다(유튜브 규칙: 시청을 대가로 삼지 않기). 70%를 보면 단추가 도드라진다.
  const open = () => { if (opened || clip || peek) return; opened = true; $("#go").classList.remove("plain"); };
  // 끝까지 가면 저절로 단어 놀이로
  const finish = () => {
    if (clip) return back();
    if (peek) return parents();
    at = total; after(v);
  };
  let quiet = false, shown = false; // 한 번만 끈다. 그 뒤에 아이나 부모가 직접 켜는 것은 그대로 둔다
  const start = clip ? Math.max(0, from - 2) : old ? Math.max(0, old.t - 3) : 0; // 3초 앞에서 이어 준다
  player = new YT.Player("yt", {
    videoId: v.id, host: "https://www.youtube-nocookie.com", // 시청 기록을 맞춤 추천에 쓰지 않는 재생기
    playerVars: { rel: 0, playsinline: 1, autoplay: 1, hl: "ko", start, origin: location.origin },
    events: {
      onReady: e => { if (my === playToken) { total = e.target.getDuration() || total; e.target.playVideo(); } },
      onError: e => { window.ytErr = e.data; if (my === playToken) cannotPlay(v, from, back, peek); },
      onApiChange: e => { if (my === playToken && !quiet) { quiet = true; noCaptions(e.target); } },
      onStateChange: e => {
        if (my === playToken && e.data === 1 && !shown) { shown = true; for (const t of [0, 1200, 3500]) setTimeout(() => { if (my === playToken) noCaptions(e.target); }, t); } // 늦게 켜지는 기기도 있다
        if (my === playToken && e.data === YT.PlayerState.ENDED) finish();
      },
    },
  });
  let last = start;
  timer = setInterval(() => {
    if (!player || !player.getPlayerState || player.getPlayerState() !== 1) return;
    if (clip) { if (player.getCurrentTime() > start + 14) back(); return; }
    // 실제로 지나간 초만 센다. 같은 곳을 되풀이하거나 건너뛴 곳은 치지 않는다.
    const pos = player.getCurrentTime();
    for (let t = pos >= last && pos - last < 4 ? last : pos; t <= pos; t++) seen.add(Math.floor(t));
    seen.add(Math.floor(pos)); last = at = pos;
    if (keepPos && Date.now() - saved > 5000) { saved = Date.now(); keepPos(); } // 갑자기 꺼져도 자리가 남게
    total = total || player.getDuration();
    const need = total * 0.7; // 노래 앞뒤 화면을 빼고 70%를 보면 단어 놀이가 열림
    $("#bar").style.width = Math.min(100, seen.size / need * 100) + "%";
    if (need && seen.size >= need) open();
    if (total && player.getDuration() - pos < 0.7) finish(); // 끝났다는 신호가 안 오는 기기도 있다
  }, 500);
}

// 영상 전에 단어를 그림과 소리로 먼저 만난다. 다 들려주면 저절로 영상이 시작된다.
function meet(v, ws) {
  show(`<div class="quiz"><div class="ask"><h1>이 말이 나오나 들어 봐!</h1><p class="soft">${esc(v.ko)}</p></div>
    <div class="meet">${ws.map((w, n) => `<button class="card" data-do="say" data-v="${esc(w.w)}" id="m${n}"><span class="pic" aria-hidden="true">${w.pic || "👂"}</span><b class="en" lang="en">${esc(w.w)}</b><span class="soft">${esc(w.ko)}</span></button>`).join("")}</div>
    <button class="btn" data-do="go">영상 보기</button><button class="link" data-do="home">처음으로</button></div>`, { go: () => watch(v.id, undefined, undefined, false, true) });
  const my = playToken; let i = 0;
  const step = () => {
    if (my !== playToken) return;
    ws.forEach((_, n) => $(`#m${n}`).classList.toggle("on", n === i));
    if (i === ws.length) return watch(v.id, undefined, undefined, false, true);
    say(ws[i++].w); setTimeout(step, 2300);
  };
  setTimeout(step, 700);
}

/* ───────── 문제 만들기 ───────── */
function others(w, pool, ok) {
  const out = [];
  const near = shuffle(pool), far = shuffle(allVideos().flatMap(v => v.words));
  for (const c of near.concat(far)) {
    if (out.length === 3) break;
    if (c.w === w.w || c.ko === w.ko || (c.pic && c.pic === w.pic) || !ok(c)) continue;
    if (out.some(o => o.w === c.w || o.ko === c.ko || (o.pic && o.pic === c.pic))) continue;
    out.push(c);
  }
  return out;
}
const plain = w => /^[a-z]{3,9}$/.test(w.w);
const sentence = w => (w.ex ? w.ex.replace("___", w.w) : "");
const parts = w => sentence(w).split(" ");
const canOrder = w => !!w.ex && parts(w).length >= 3 && parts(w).length <= 7;
const inText = (t, x) => new RegExp(`(^|[^a-z])${x.replace(/[^a-z ]/gi, ".")}`, "i").test(t);
function makeQ(w, kind, pool) {
  if (/^listen/.test(kind) && !canSpeak()) kind = { listenPic: "pic2word", listenKo: "word2ko", listenWord: "ko2word", listenSent: "blank" }[kind];
  if (/pic/i.test(kind) && !w.pic) kind = kind === "listenPic" && canSpeak() ? "listenKo" : "word2ko";
  if (/^(blank|listenSent)$/.test(kind) && !w.ex) kind = kind === "listenSent" ? "listenWord" : "ko2word";
  if (kind === "order" && !canOrder(w)) kind = w.ex ? "blank" : "letter";
  if (/^(spell|letter)$/.test(kind) && !plain(w)) kind = "ko2word";
  const q = { w, kind };
  if (kind === "spell" || kind === "order") {
    q.answer = kind === "spell" ? [...w.w] : parts(w);
    let t, n = 0; do t = shuffle(q.answer); while (t.join(" ") === q.answer.join(" ") && n++ < 20);
    q.tiles = t;
  } else if (kind === "letter") {
    q.at = Math.floor(Math.random() * w.w.length); q.right = w.w[q.at];
    const like = /[aeiou]/.test(q.right) ? "aeiou" : "bcdfghklmnprstw"; // 모음 자리에는 모음끼리, 자음 자리에는 자음끼리
    q.opts = shuffle([q.right, ...shuffle([...like].filter(c => c !== q.right)).slice(0, 3)]);
  } else if (kind === "ox") {
    q.right = Math.random() < 0.5; q.shown = q.right ? w : others(w, pool, c => !w.pic || !!c.pic)[0]; q.opts = [true, false];
  } else {
    q.right = w;
    q.opts = shuffle([w, ...others(w, pool, kind === "listenPic" ? c => !!c.pic : kind === "listenSent" ? c => !inText(sentence(w), c.w) : () => true)]);
  }
  return q;
}
// 짝 맞추기: 왼쪽 단어 셋, 오른쪽 뜻 넷(하나는 남는 뜻)
const makeMatch = (ws, pool) => {
  const more = others(ws[0], pool, c => !ws.some(w => w.w === c.w || w.ko === c.ko || (w.pic && w.pic === c.pic)))[0];
  const pics = ws.every(w => w.pic) && more && more.pic && Math.random() < 0.5;
  return { kind: "match", w: ws[0], ws, pics, right: shuffle(more ? [...ws, more] : ws) };
};
const KINDS = {
  0: ["listenPic", "listenPic", "pic2word", "ox", "listenKo"],
  1: ["listenPic", "pic2word", "listenWord", "word2ko", "ox", "letter", "listenKo"],
  2: ["listenKo", "word2ko", "blank", "ko2word", "listenWord", "spell", "listenSent", "order", "letter"],
  3: ["blank", "listenSent", "spell", "order", "word2ko", "listenWord", "ko2word", "blank"],
};
// 볼 때마다 문제 종류와 차례가 달라지게 섞는다
const mixKinds = (lv, n) => { const out = []; while (out.length < n) out.push(...shuffle(KINDS[lv])); return out.slice(0, n); };
const PAIRS = 3;
// 여러 번 떠올린 단어일수록 어렵게 묻는다. 읽기가 서툰 첫걸음과 1단계는 듣기부터.
const LADDER = {
  0: [["listenPic"], ["listenPic", "ox"], ["listenKo", "ox"], ["pic2word", "listenWord"]],
  1: [["listenPic"], ["listenKo", "ox"], ["pic2word", "listenWord"], ["pic2word", "letter"], ["ko2word", "letter"]],
  2: [["listenKo", "listenPic"], ["listenSent", "word2ko"], ["listenWord", "blank"], ["ko2word", "letter"], ["spell", "order"]],
  3: [["listenKo", "word2ko"], ["listenSent", "blank"], ["ko2word", "blank"], ["spell", "order"]],
};
function recallQ(w, pool) {
  const k = kid(), m = memOf(k)[w.w], steps = LADDER[k.lv], l = steps[Math.min(m ? m.b : 0, steps.length - 1)];
  return makeQ(w, l[Math.floor(Math.random() * l.length)], pool);
}
// 새 단어를 떠올리고, 예전 단어를 몇 개 만난 뒤, 새 단어를 한 번 더 떠올린다. 사이가 떨어져야 더 잘 남는다.
function videoQuiz(v, spoke, again) {
  const ws = again || (focusNow && focusNow.id === v.id ? focusNow.ws : focusOf(v));
  const old = dueWords(kid()).filter(w => !ws.some(x => x.w === w.w)).slice(0, WITH_VIDEO);
  const last = v.lv && ws.length >= PAIRS ? [makeMatch(shuffle(ws).slice(0, PAIRS), v.words)] : shuffle(ws).map(w => makeQ(w, "ox", v.words));
  runQuiz({ title: "단어 놀이", qs: [...shuffle(ws).map(w => recallQ(w, v.words)), ...old.map(w => recallQ(w, wordsOf(v.lv))), ...last], done: got => result(v, ws, old, got, spoke) });
}
function review() {
  const words = dueWords(kid()).slice(0, ONLY); if (!words.length) return home();
  runQuiz({
    title: "다시 만난 단어", qs: words.map(w => recallQ(w, wordsOf(kid().lv))),
    done: () => {
      const left = dueWords(kid()).length;
      show(`<div class="panel" style="max-width:760px;margin:0 auto"><h1>단어를 다시 만났어요</h1>${chips(words)}
        <p>며칠 뒤에 또 만나면 더 오래 기억나요.</p>
        <button class="btn" data-do="home">영상 보러 가기</button>${left ? `<button class="btn plain" data-do="more">단어 더 만나기</button>` : ""}</div>`, { more: () => review() });
    },
  });
}
const chips = ws => `<div class="chips">${ws.map(w => { const m = memOf(kid())[w.w]; return `<button class="chip" data-do="say" data-v="${esc(w.w)}"><span aria-hidden="true">${w.pic || "👂"}</span><span><b class="en" lang="en">${esc(w.w)}</b><br><span class="soft">${esc(w.ko)}</span></span><span class="grow" aria-hidden="true">${m ? grown(m) : ""}</span></button>`; }).join("")}</div>`;
function myWords() {
  const all = Object.entries(memOf(kid())).map(([w, m]) => ({ ...memWord(w, m), b: m.b }));
  const part = (t, d, ok) => { const l = all.filter(w => ok(w.b)).reverse(); return l.length ? `<section class="panel"><h2>${t} ${l.length}개</h2><p class="soft">${d}</p>${chips(l)}</section>` : ""; };
  show(`<div class="top"><h1>내 단어</h1><button class="btn plain" data-do="home">나가기</button></div><div class="stack">
    ${part("🌸 기억한 말", "며칠이 지나도 떠올린 말이에요", b => b >= KNOWN)}${part("🌱 자라는 말", "다시 만나서 떠올린 말이에요", b => b > 0 && b < KNOWN)}${part("🌰 처음 만난 말", "내일 다시 만나면 싹이 나요", b => b === 0)}</div>`);
}

/* ───────── 문제 풀기 ───────── */
function runQuiz({ title, qs, done, placement, stop, game }) {
  const res = [], got = new Map(); let i = 0, retry = []; // got: 단어마다 처음 떠올렸는지
  const note = (w, ok) => { if (!placement && !got.has(w.w)) { got.set(w.w, ok); if (!game || memOf(kid())[w.w]) remember(w, ok); } };
  const once = w => { if (!retry.some(q => q.w.w === w.w)) retry.push(makeQ(w, kid().lv < 2 ? "listenPic" : "word2ko", qs.map(x => x.w))); }; // 끝에 한 번만 더
  const label = { listenPic: "잘 듣고 그림을 골라요", listenKo: "잘 듣고 뜻을 골라요", pic2word: "그림에 맞는 단어를 골라요", word2ko: "무슨 뜻일까요?", ko2word: "영어로 무엇일까요?", blank: "빈칸에 들어갈 단어를 골라요", spell: "글자를 차례로 눌러 단어를 만들어요",
    listenWord: "잘 듣고 영어 단어를 골라요", listenSent: "문장에서 들린 단어를 골라요", letter: "빠진 글자를 골라요", ox: "뜻이 맞으면 ○, 틀리면 ✕", order: "차례대로 눌러 문장을 만들어요", match: "뜻이 같은 것끼리 짝을 지어요" };
  const exam = () => (i < qs.length ? qs[i] : retry[i - qs.length]);
  const holes = () => qs.map((_, n) => `<i class="${n < res.length ? "hit" : n === i ? "now" : ""}"></i>`).join("");
  const next = () => {
    i++;
    if (placement && stop && stop(res)) return done(res);
    if (i >= qs.length + retry.length) return done(placement ? res : got);
    draw();
  };
  function draw() {
    const q = exam(), w = q.w, extra = i >= qs.length;
    if (q.kind === "match") return drawMatch(q);
    const listen = /^listen/.test(q.kind), voice = q.kind === "listenSent" ? sentence(w) : w.w;
    const ask = listen ? `<button class="speaker" data-do="say" data-v="${esc(voice)}">🔊 다시 듣기</button><button class="link" data-do="mute">소리가 안 들려요</button>`
      : q.kind === "pic2word" ? `<div class="pic" role="img" aria-label="${esc(w.ko)}">${w.pic}</div>`
      : q.kind === "word2ko" ? `<div class="en big" lang="en">${esc(w.w)}</div><button class="speaker" data-do="say" data-v="${esc(w.w)}">🔊 듣기</button>`
      : q.kind === "ko2word" ? `<div class="big">${esc(w.ko)}</div>`
      : q.kind === "blank" ? `<p class="sentence en" lang="en">${esc(w.ex).replace("___", '<span class="gap">&nbsp;</span>')}</p><p class="soft">${esc(w.exKo)}</p>`
      : q.kind === "letter" ? `<div class="en big" lang="en">${[...w.w].map((c, n) => (n === q.at ? '<span class="gap one">&nbsp;</span>' : c)).join("")}</div><div>${w.pic} ${esc(w.ko)}</div>`
      : q.kind === "ox" ? `<div class="en big" lang="en">${esc(w.w)}</div><div class="${q.shown.pic && w.pic ? "pic" : "big"}">${q.shown.pic && w.pic ? q.shown.pic : esc(q.shown.ko)}</div>`
      : q.kind === "order" ? `<div class="big mid">${esc(w.exKo)}</div>`
      : `<div class="big">${w.pic} ${esc(w.ko)}</div>`;
    const showAs = o => q.kind === "ox" ? [o ? "○" : "✕", "sign", o ? "맞아요" : "틀려요"] : q.kind === "letter" ? [o, "en", ""] : q.kind === "listenPic" ? [o.pic, "pic", `그림 ${q.opts.indexOf(o) + 1}`] : /^(listenKo|word2ko)$/.test(q.kind) ? [esc(o.ko), "", ""] : [esc(o.w), "en", ""];
    const body = q.kind === "order"
      ? `<button class="line en" lang="en" data-do="undo" aria-label="마지막 낱말 지우기"></button>
         <div class="tiles">${q.tiles.map((c, n) => `<button class="tile word-tile en" lang="en" data-do="tile" data-v="${n}">${esc(c)}</button>`).join("")}</div>
         <p class="soft" style="text-align:center">위 칸을 누르면 한 낱말 지워져요</p>`
      : q.kind === "spell"
      ? `<button class="slots" data-do="undo" aria-label="마지막 글자 지우기">${[...w.w].map(() => "<i></i>").join("")}</button>
         <div class="tiles">${q.tiles.map((c, n) => `<button class="tile" data-do="tile" data-v="${n}">${c}</button>`).join("")}</div>
         <p class="soft" style="text-align:center">위 칸을 누르면 한 글자 지워져요</p>`
      : `<div class="choices">${q.opts.map((o, n) => { const [h, c, a] = showAs(o); return `<button class="choice ${c}" data-do="choose" data-v="${n}"${a ? ` aria-label="${a}"` : ""}${c === "en" ? ' lang="en"' : ""}>${h}</button>`; }).join("")}</div>`;
    show(`<div class="quiz">
      <div class="ticket"><span class="t">${extra ? "한 번 더" : title}</span><span class="holes" aria-label="${qs.length}문제 중 ${Math.min(i + 1, qs.length)}번째">${holes()}</span></div>
      <div class="ask"><h2>${label[q.kind]}</h2>${ask}</div>
      ${body}
      <div id="tell">${placement ? '<button class="btn plain" data-do="dunno" style="width:100%">모르겠어요</button>' : ""}</div></div>`,
      { choose, tile, undo, next, dunno: () => settle(false), mute: () => mute() });
    // 소리가 안 나는 기기에서는 같은 보기로 글자 문제로 바꾼다
    const mute = () => { if (locked || exam() !== q || !/^listen/.test(q.kind)) return; q.kind = { listenPic: "pic2word", listenKo: "word2ko", listenWord: "ko2word", listenSent: "blank" }[q.kind]; draw(); };
    if (listen || q.kind === "ox") say(voice, mute); // 맞을까 틀릴까는 글자를 못 읽어도 풀 수 있게

    let typed = [], locked = false;
    function choose(n, b) {
      if (locked) return;
      const ok = q.opts[n] === q.right;
      if (!placement) {
        app.querySelectorAll(".choice").forEach((c, m) => { c.disabled = true; if (q.opts[m] === q.right) c.classList.add("right"); });
        if (!ok) b.classList.add("wrong");
      }
      settle(ok);
    }
    function paint() {
      if ($(".line")) $(".line").textContent = typed.map(x => q.tiles[x]).join(" ");
      app.querySelectorAll(".slots i").forEach((s, n) => { s.textContent = n < typed.length ? q.tiles[typed[n]] : ""; });
      app.querySelectorAll(".tile").forEach((t, n) => { t.disabled = locked || typed.includes(n); });
    }
    function tile(n) {
      if (locked || typed.includes(+n)) return;
      typed.push(+n); paint();
      if (typed.length === q.tiles.length) { settle(typed.map(x => q.tiles[x]).join(" ") === q.answer.join(" ")); paint(); }
    }
    function undo() { if (!locked) { typed.pop(); paint(); } }
    function settle(ok) {
      if (locked) return; locked = true;
      if (!extra) { res.push(ok); note(w, ok); if (!ok && !placement) once(w); }
      if (placement) return next();
      if ($(".holes")) $(".holes").innerHTML = holes();
      say(/^(order|listenSent)$/.test(q.kind) ? sentence(w) : w.w);
      const sc = ok ? null : sceneOf(w); // 생각이 안 나면 그 말이 나온 장면으로
      if (sc) acts.scene = () => watch(sc.vid, sc.t, next);
      $("#tell").innerHTML = `<div class="tell ${ok ? "ok" : "no"}"><span>${ok ? "기억했네요!" : "이 말이에요."} ${w.pic} <span class="en" lang="en">${esc(w.w)}</span> ${esc(w.ko)}${q.kind === "order" ? `<br><span class="en" lang="en">${esc(sentence(w))}</span>` : ""}</span>${sc ? '<button class="btn plain" data-do="scene">영상에서 보기</button>' : ""}<button class="btn" data-do="next">다음</button></div>`;
      const b = $("#tell [data-do=next]"); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" });
    }
  }
  // 짝 맞추기: 처음 골랐을 때 틀린 단어만 틀린 것으로 친다
  function drawMatch(q) {
    const miss = new Set(), ok = new Set(); let on = null;
    show(`<div class="quiz">
      <div class="ticket"><span class="t">${title}</span><span class="holes" aria-label="${qs.length}문제 중 ${i + 1}번째">${holes()}</span></div>
      <div class="ask"><h2>${label.match}</h2></div>
      <div class="pairs"><div>${q.ws.map((w, n) => `<button class="choice en" lang="en" data-do="left" data-v="${n}" aria-pressed="false">${esc(w.w)}</button>`).join("")}</div>
        <div>${q.right.map((w, n) => `<button class="choice ${q.pics ? "pic" : ""}" data-do="right" data-v="${n}"${q.pics ? ` aria-label="그림 ${n + 1}"` : ""}>${q.pics ? w.pic : esc(w.ko)}</button>`).join("")}</div></div>
      <div id="tell"><p class="soft" style="text-align:center">영어를 먼저 누르고 뜻을 눌러요</p></div></div>`, {
      left: n => { on = +n; say(q.ws[on].w); app.querySelectorAll("[data-do=left]").forEach((b, m) => b.setAttribute("aria-pressed", m === on)); },
      right: (n, b) => {
        if (on === null) return;
        const w = q.ws[on], l = app.querySelectorAll("[data-do=left]")[on];
        if (q.right[n] !== w) { miss.add(w); b.classList.add("wrong"); setTimeout(() => b.classList.remove("wrong"), 500); return; }
        ok.add(w); for (const x of [b, l]) { x.disabled = true; x.classList.add("right"); } l.setAttribute("aria-pressed", "false"); on = null;
        if (ok.size < q.ws.length) return;
        res.push(true); for (const x of q.ws) note(x, !miss.has(x)); miss.forEach(once);
        $(".holes").innerHTML = holes();
        $("#tell").innerHTML = `<div class="tell ${miss.size ? "no" : "ok"}"><span>${miss.size ? "모두 찾았어요. 헷갈린 단어는 한 번 더 만나요." : "한 번에 다 찾았어요!"}</span><button class="btn" data-do="next">다음</button></div>`;
        const t = $("#tell .btn"); t.focus({ preventScroll: true }); t.scrollIntoView({ block: "nearest" });
      },
      next,
    });
  }
  draw();
}

/* ───────── 단어 놀이 ─────────
   본 영상의 단어로 논다. 단계에는 영향을 주지 않는다. */
const GAMES = [
  ["match", "🧩", "짝 맞추기", "영어와 뜻을 이어요", () => true],
  ["cards", "🃏", "카드 뒤집기", "같은 뜻의 카드 두 장을 찾아요", () => true],
  ["listen", "👂", "듣고 고르기", "잘 듣고 맞는 것을 골라요", () => true],
  ["letters", "🔤", "글자 맞추기", "빠진 글자를 찾고 단어를 만들어요", plain],
  ["order", "🧱", "문장 만들기", "낱말을 차례대로 놓아요", canOrder],
  ["mix", "🎲", "섞어서 풀기", "여러 문제가 나와요", () => true],
];
function gameWords(ok) {
  const k = kid(), mem = memOf(k), have = new Set(), out = [];
  const all = allVideos(), near = all.filter(v => v.lv === k.lv);
  const mine = { words: Object.entries(mem).map(([w, m]) => memWord(w, m)) };
  for (const list of [[mine], near, all]) { // 만난 단어가 적으면 지금 단계 단어로 채운다
    if (out.length >= 8) break;
    for (const w of shuffle(list.flatMap(v => v.words))) if (ok(w) && !have.has(w.w) && !out.some(o => o.ko === w.ko || (o.pic && o.pic === w.pic))) { have.add(w.w); out.push(w); if (out.length === 24) break; }
  }
  return shuffle(out);
}
function games() {
  show(`<div class="top"><h1>단어 놀이</h1><button class="btn plain" data-do="home">나가기</button></div>
    <div class="grid">${GAMES.map(g => `<button class="card game" data-do="play" data-v="${g[0]}"><span class="pic" aria-hidden="true">${g[1]}</span><span><b>${g[2]}</b><br><span class="soft">${g[3]}</span></span></button>`).join("")}</div>`,
    { play: id => play(id) });
}
function play(id) {
  const g = GAMES.find(x => x[0] === id), k = kid(), all = gameWords(g[4]);
  if (id === "cards") return cards(all.slice(0, 6));
  const n = id === "match" ? 9 : id === "order" ? 5 : 8, words = all.slice(0, n), pool = all;
  const kinds = id === "listen" ? ["listenPic", "listenWord", "listenKo", "listenSent"] : id === "letters" ? ["letter", "spell"] : id === "order" ? ["order"] : null;
  const mixed = kinds ? words.map((_, i) => kinds[i % kinds.length]) : mixKinds(k.lv, words.length);
  const qs = id === "match" ? [0, 3, 6].map(a => makeMatch(words.slice(a, a + 3), pool)) : words.map((w, i) => makeQ(w, mixed[i], pool));
  runQuiz({ title: g[2], qs, game: true, done: got => played("다 했어요!", words.filter(w => got.get(w.w) === false), id) });
}
const played = (h, miss, id) => show(`<div class="panel" style="max-width:760px;margin:0 auto"><h1>${h}</h1>
  ${miss.length ? `<h2>다시 들어 볼 단어</h2>${miss.map(w => wordRow(w)).join("")}` : ""}
  <button class="btn" data-do="again">한 번 더</button><div class="row"><button class="btn plain" data-do="games">다른 놀이</button><button class="btn plain" data-do="home">처음으로</button></div></div>`,
  { again: () => play(id), games: () => games() });
function cards(ws) {
  const deck = shuffle(ws.flatMap(w => [{ w, en: true }, { w, en: false }])), found = new Set(); let open = [], tries = 0, busy = false;
  show(`<div class="quiz wide-quiz"><div class="ticket"><span class="t">카드 뒤집기</span><span id="ct">0쌍 / ${ws.length}쌍</span></div>
    <p class="soft" style="text-align:center">영어 카드와 뜻 카드를 하나씩 뒤집어 짝을 찾아요</p>
    <div class="deck">${deck.map((c, n) => `<button class="flip" data-do="flip" data-v="${n}" aria-label="뒤집힌 카드 ${n + 1}"></button>`).join("")}</div>
    <button class="link" data-do="games">그만하기</button></div>`, {
    games: () => games(),
    flip: (n, b) => {
      const c = deck[n]; if (busy || found.has(c.w) || open.some(o => o.c === c)) return;
      b.classList.add("up"); b.innerHTML = c.en ? `<span class="en" lang="en">${esc(c.w.w)}</span>` : `${c.w.pic ? `<span class="pic">${c.w.pic}</span>` : ""}<span>${esc(c.w.ko)}</span>`;
      b.setAttribute("aria-label", c.en ? c.w.w : c.w.ko); if (c.en) say(c.w.w);
      open.push({ c, b }); if (open.length < 2) return;
      tries++; const [x, y] = open; open = [];
      if (x.c.w === y.c.w) {
        found.add(x.c.w); x.b.classList.add("got"); y.b.classList.add("got"); $("#ct").textContent = `${found.size}쌍 / ${ws.length}쌍`;
        if (found.size === ws.length) { busy = true; const here = x.b; setTimeout(() => { if (here.isConnected) played(`${tries}번 만에 모두 찾았어요!`, [], "cards"); }, 900); }
        return;
      }
      busy = true; setTimeout(() => { busy = false; for (const o of [x, y]) { o.b.classList.remove("up"); o.b.innerHTML = ""; o.b.setAttribute("aria-label", "뒤집힌 카드"); } }, 1100);
    },
  });
}

/* ───────── 듣고 따라 말하기 ─────────
   목소리는 이 기기 안에서만 들려주고 저장하거나 보내지 않는다. 발음을 채점하지도 않는다. */
const sentences = (v, first = []) => v.say
  ? v.say.map(([en, ko]) => ({ en, ko }))
  : [...first, ...shuffle(v.words.filter(w => !first.includes(w)))].slice(0, 4).map(w => (w.ex ? { en: w.ex.replace("___", w.w), ko: w.exKo } : { en: w.w, ko: w.ko }));
function after(v) {
  if (v.lv) return videoQuiz(v);
  speak(v.ko, sentences(v), c => videoQuiz(v, c));
}
let rec = null, recUrl = "", mySound = null;
function stopRec() {
  if (rec) { const r = rec; rec = null; r.off(); }
  if (mySound) { mySound.pause(); mySound = null; }
  if (recUrl) { URL.revokeObjectURL(recUrl); recUrl = ""; }
}
const canRecord = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
let micOff = false; // 마이크를 못 쓰는 기기이거나 허락하지 않았을 때
// 말이 끝나면 저절로 멈춘다. onLevel: 0~1 소리 크기, onEnd: (녹음 주소, 소리가 들렸는지)
async function record(onLevel, onEnd) {
  stopRec();
  const me = rec = { off() {} };
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  if (rec !== me) return stream.getTracks().forEach(t => t.stop()); // 허락을 기다리는 사이 화면이 바뀜
  const Ctx = window.AudioContext || window.webkitAudioContext, ctx = new Ctx(), an = ctx.createAnalyser(), buf = new Uint8Array(1024);
  an.fftSize = 1024; ctx.createMediaStreamSource(stream).connect(an); ctx.resume();
  const mr = new MediaRecorder(stream), parts = [], begin = Date.now();
  let loud = 0, lastLoud = 0, tick = 0;
  const free = () => { clearInterval(tick); stream.getTracks().forEach(t => t.stop()); ctx.close().catch(() => {}); };
  me.off = () => { mr.onstop = null; if (mr.state !== "inactive") mr.stop(); free(); };
  mr.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  mr.onstop = () => {
    free(); if (rec !== me) return; rec = null;
    recUrl = URL.createObjectURL(new Blob(parts, { type: mr.mimeType })); onEnd(recUrl, loud >= 3);
  };
  me.end = () => { if (mr.state !== "inactive") mr.stop(); };
  mr.start();
  tick = setInterval(() => {
    an.getByteTimeDomainData(buf);
    let sum = 0; for (const b of buf) sum += (b - 128) ** 2;
    const vol = Math.sqrt(sum / buf.length) / 128, now = Date.now();
    onLevel(Math.min(1, vol * 6));
    if (vol > 0.025) { loud++; lastLoud = now; }
    if ((loud >= 3 && now - lastLoud > 1100) || now - begin > 7000) me.end();
  }, 60);
}
function speak(title, list, done) {
  let i = 0, count = 0;
  const holes = () => list.map((_, n) => `<i class="${n < i ? "hit" : n === i ? "now" : ""}"></i>`).join("");
  const next = () => { i++; i < list.length ? draw() : done(count); };
  function draw() {
    const p = list[i]; let said = false;
    show(`<div class="quiz">
      <div class="ticket"><span class="t">따라 말하기</span><span class="holes" aria-label="${list.length}개 중 ${i + 1}번째">${holes()}</span></div>
      <div class="ask"><h2>${esc(title)}</h2><div class="en big" lang="en">${esc(p.en)}</div><p class="soft">${esc(p.ko)}</p>
        <button class="speaker" data-do="hear">🔊 듣기</button></div>
      <div id="mic"></div>
      ${i === 0 && !micOff && canRecord() ? '<p class="soft" style="text-align:center">목소리는 저장하지 않고, 들려준 뒤 바로 지워요.</p>' : ""}
      <button class="link" data-do="quit">그만하기</button></div>`,
      { hear: () => { stopRec(); paint(said ? "again" : "ready"); say(p.en); }, go, stop: () => rec && rec.end && rec.end(), mine, next, quit: () => done(count), told: () => { mark(); next(); } });
    const mark = () => { if (!said) { said = true; count++; } };
    const paint = (st, msg = "") => {
      const m = $("#mic"); if (!m) return;
      m.innerHTML = micOff || !canRecord()
        ? `<p style="text-align:center">듣고 나서 큰 소리로 따라 말해요</p><button class="btn wide" data-do="told">말했어요</button>`
        : st === "ready" ? `${msg ? `<p class="tell no">${msg}</p>` : ""}<button class="btn wide" data-do="go">🎤 따라 말하기</button>`
        : st === "wait" ? '<button class="btn wide" disabled>마이크를 켜고 있어요</button>'
        : st === "rec" ? '<button class="btn wide rec" data-do="stop"><i id="lv"></i><span>듣고 있어요. 지금 말해요!</span></button>'
        : `<div class="tell ok"><span>잘 들었어요! 내 목소리와 견주어 봐요.</span></div>
           <div class="row three"><button class="btn plain" data-do="mine"${recUrl ? "" : " disabled"}>내 목소리</button><button class="btn plain" data-do="go">한 번 더</button><button class="btn" data-do="next">다음</button></div>`;
    };
    function mine() { if (!recUrl) return; if (TTS) speechSynthesis.cancel(); if (mySound) mySound.pause(); mySound = new Audio(recUrl); mySound.play().catch(() => {}); }
    async function go() {
      if (TTS) speechSynthesis.cancel(); // 읽어 주는 소리가 함께 녹음되지 않게
      const here = p; paint("wait");
      try {
        const job = record(x => { const l = $("#lv"); if (l) l.style.transform = `scaleX(${x})`; }, (url, heard) => {
          if (list[i] !== here) return;
          if (!heard) return paint("ready", "소리가 작았어요. 조금 더 크게 말해 볼까요?");
          mark(); paint("again"); mine();
        });
        await job; if (rec) paint("rec");
      } catch (e) { stopRec(); micOff = true; paint("ready"); }
    }
    paint("ready"); say(p.en);
  }
  draw();
}

/* ───────── 결과와 단계 조절 ───────── */
function result(v, ws, old, got, spoke) {
  const k = kid(), n = got.size, s = [...got.values()].filter(Boolean).length;
  k.hist.push({ d: day(), v: v.id, ko: v.ko, lv: v.lv, s, n, sp: spoke || 0 }); // 점수는 단계를 맞추는 데만 쓴다
  if (k.pos) delete k.pos[v.id]; // 단어 놀이까지 마쳐야 다 본 것
  k.skip = 0; focusNow = null; save();
  // 지금 단계 영상만 본다. 두 번 이어서 85% 넘으면 올리기, 두 번 이어서 반도 못 떠올리면 내리기.
  // 같은 영상을 이어서 다시 보면 처음 것만 친다.
  const two = k.hist.slice(k.from || 0).filter(h => h.lv === k.lv).filter((h, i, a) => !i || a[i - 1].v !== h.v).slice(-2), rate = h => h.s / h.n;
  // 첫걸음은 닷새를 채운 영상 둘의 마지막 것으로 본다.
  const full = k.hist.slice(k.from || 0).filter(h => h.lv === 0 && daysOf(k, h.v) >= REPEAT), lastOf = Object.values(Object.fromEntries(full.map(h => [h.v, h])));
  const move = v.lv !== k.lv ? 0 : k.lv === 0 ? (lastOf.length > 1 && lastOf.slice(-2).every(h => rate(h) >= 0.85) ? 1 : 0)
    : two.length < 2 ? 0 : k.lv < 3 && two.every(h => rate(h) >= 0.85) ? 1 : k.lv > 0 && two.every(h => rate(h) < 0.5) ? -1 : 0;
  resultScreen(v, ws, old, move, true);
}
// go: 잠시 뒤 다음 영상으로 저절로 넘어간다. 화면을 만지면 멈춘다. 단계를 바꿀지 물을 때는 기다린다.
function resultScreen(v, ws, old, move, go) {
  const k = kid();
  const nx = pick().find(x => x.id !== v.id && !k.hist.some(h => h.v === x.id && h.d === day())); // 오늘 안 본 영상
  show(`<div class="panel" style="max-width:760px;margin:0 auto">
    <h1>오늘 만난 말</h1>${chips(ws)}
    ${old.length ? `<h2>다시 만난 말</h2>${chips(old)}` : ""}
    <p>${v.lv ? "내일 또 만나면 더 오래 기억나요." : daysOf(k, v.id) < REPEAT ? "내일 또 같이 봐요. 되풀이할수록 말이 쉬워져요." : "이 영상은 닷새를 다 채웠어요. 다음 영상으로 가요."}</p>${v.lv ? "" : days(daysOf(k, v.id))}
    ${move ? `<div class="note" style="background:var(--wall)"><h2>${move > 0 ? `잘 알아듣고 있어요. ${k.lv + 1}단계, ${LEVELS[k.lv + 1].name}에 가 볼까요?` : `조금 더 쉬운 ${lvName(k.lv - 1)}부터 볼까요?`}</h2>
      <div class="row" style="margin-top:12px"><button class="btn" data-do="move">좋아요</button></div></div>` : ""}
    ${nx && !move ? `<div class="nextup"><div>${thumb(nx)}</div><div><span class="soft" id="cd">다음 영상</span><b>${esc(nx.ko)}</b><button class="btn" data-do="nextv">다음 영상 보기</button></div></div>` : ""}
    <div class="row">${v.lv ? '<button class="btn plain" data-do="speak">🎤 따라 말하기</button>' : ""}<button class="btn plain" data-do="home">처음으로</button><button class="btn plain" data-do="again">한 번 더 떠올리기</button></div></div>`, {
    move: () => { k.lv += move; k.from = k.hist.length; k.skip = 0; save(); home(); },
    again: () => runQuiz({ title: "단어 놀이", qs: shuffle(ws).map(w => makeQ(w, mixKinds(k.lv, 1)[0], v.words)), done: () => resultScreen(v, ws, old, move, true) }),
    speak: () => speak(v.ko, sentences(v, ws), c => { const h = k.hist[k.hist.length - 1]; if (h && h.v === v.id) h.sp = (h.sp || 0) + c; save(); resultScreen(v, ws, old, move, true); }),
    nextv: () => watch(nx.id),
  });
  if (!go || !nx || move || !autoNext()) return;
  const my = playToken; let left = 8;
  const stop = () => { clearInterval(t); removeEventListener("pointerdown", stop); document.removeEventListener("visibilitychange", stop); if (my === playToken) $("#cd").textContent = "다음 영상"; };
  const tick = () => { if (my !== playToken) return stop(); if (left <= 0) { stop(); return watch(nx.id); } $("#cd").textContent = `${left--}초 뒤에 다음 영상이 나와요. 화면을 누르면 멈춰요`; };
  const t = setInterval(tick, 1000); tick();
  addEventListener("pointerdown", stop); document.addEventListener("visibilitychange", stop);
}

/* ───────── 엄마 아빠 ───────── */
function gate() {
  const a = 6 + Math.floor(Math.random() * 4), b = 12 + Math.floor(Math.random() * 7);
  show(`<form class="panel narrow" id="f"><h1>엄마 아빠만 들어올 수 있어요</h1>
    <label>${a} × ${b} = <input name="x" inputmode="numeric" autocomplete="off" required></label><p class="err" id="e"></p>
    <div class="row"><button class="btn">들어가기</button><button type="button" class="btn plain" data-do="home">돌아가기</button></div></form>`);
  const f = $("#f"); f.x.focus();
  f.onsubmit = e => { e.preventDefault(); if (+f.x.value === a * b) parents(); else { $("#e").textContent = "답이 달라요."; f.x.value = ""; } };
}
const autoNext = () => (S.auto === undefined ? !window.STORE : S.auto); // 스토어 판은 부모가 켜야 저절로 넘어간다
const outLink = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const TERMS = "https://www.youtube.com/t/terms", GPRIV = "https://policies.google.com/privacy", GPERM = "https://security.google.com/settings/security/permissions";
// 모두 지우기는 두 번 눌러야 지워진다
function wipe(b) {
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "정말 지울까요? 되돌릴 수 없어요"; return; }
  S = { v: 2, kids: [], cur: 0, custom: [] }; save(); home();
}
function cutGoogle(b) {
  if (ytToken && window.google && google.accounts) { google.accounts.oauth2.revoke(ytToken, () => {}); ytToken = ""; S.found = null; save(); return parents("구글 연결을 끊고 찾은 영상을 지웠어요."); }
  S.found = null; save(); parents("찾은 영상을 지웠어요. 아래 '구글 계정에서 연결 관리'에서 영어극장 연결도 끊을 수 있어요.");
}
const WHY = {
  gis: "구글 로그인 창을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.", popup: "로그인 창이 막혔어요. 브라우저에서 이 사이트의 팝업을 허용하고 다시 눌러 주세요.",
  denied: "유튜브를 볼 수 있게 허락하지 않아서 찾지 못했어요. 다시 눌러 허락해 주세요.", login: "로그인 시간이 지났어요. 다시 눌러 주세요.",
  quota: "오늘 유튜브에 물어볼 수 있는 횟수를 다 썼어요. 내일 다시 해 주세요.", setup: "구글 쪽 준비가 덜 됐어요. YouTube Data API를 켜야 해요.",
  none: "알맞은 새 영상을 찾지 못했어요.", net: "유튜브에 연결하지 못했어요. 잠시 뒤에 다시 해 주세요.",
};
function finder() {
  if (!CLIENT_ID) return "";
  const f = S.found;
  return `<section class="panel" id="fs"><h2>유튜브에서 자동으로 찾기</h2>
    <p>구글 계정으로 로그인하면 어린이 영어 채널 ${CHANNELS.length}곳에서 길이와 단계가 맞는 영상을 찾아 넣어요. 영상 목록만 읽고, 계정 정보는 저장하지 않아요.</p>
    <p class="soft">${CHANNELS.map(c => esc(c[1])).join(", ")}</p>
    <p>${allLikes().length ? `좋아하는 것: ${allLikes().map(t => TOPICS[t][1] + " " + topicName(t)).join(", ")}. 이런 영상을 더 많이 찾아요.` : "아이 화면에서 좋아하는 것을 고르면 그런 영상을 더 많이 찾아요."}</p>
    ${f && [...(f.like || [])].sort().join() !== allLikes().sort().join() ? "<p><b>좋아하는 것이 바뀌었어요. 다시 찾으면 맞는 영상이 더 들어와요.</b></p>" : ""}
    ${f ? `<p>${esc(day(new Date(f.at)))}에 찾은 영상 ${f.list.length}편이 있어요. ${FIND.days}일이 지나면 사라지니 그 전에 다시 찾아 주세요.</p>` : ""}
    <p class="soft">단어는 영상 소개 글에서 저절로 고른 것이라 영상에 안 나오는 말이 섞일 수 있어요.</p>
    <p class="err" id="fe"></p>
    <div class="row"><button class="btn" data-do="find">${f ? "다시 찾기" : "구글 로그인하고 찾기"}</button>${f ? '<button class="btn plain" data-do="unfind">찾은 영상 모두 빼기</button>' : ""}</div></section>`;
}
async function find() {
  const b = $("[data-do=find]"), er = $("#fe"), word = b.textContent, here = () => b.isConnected; if (b.disabled) return;
  b.disabled = true; er.textContent = ""; b.textContent = "로그인을 기다리고 있어요";
  try {
    if (!(window.google && google.accounts)) await loadGis();
    const token = ytToken = await signIn();
    const known = new Set(VIDEOS.concat(S.custom).map(v => v.id));
    const got = await findVideos(token, known, (n, all, by) => { b.textContent = `${by} 살펴보는 중 (${n + 1}/${all})`; }, allLikes());
    S.found = { at: Date.now(), list: got.list, like: allLikes() }; save();
    if (here()) parents(`영상 ${got.list.length}편을 찾아 넣었어요.${got.part ? " 연결이 안 된 채널은 빠졌어요." : ""}`);
  } catch (e) { if (here()) { b.disabled = false; b.textContent = word; er.textContent = WHY[e.message] || WHY.net; } }
}
function memSum(k) {
  const l = Object.entries(memOf(k)); if (!l.length) return "";
  const list = (t, ok) => { const x = l.filter(([, m]) => ok(m.b)); return x.length ? `<p>${t} ${x.length}개: <span class="en" lang="en">${x.slice(-30).map(([w]) => esc(w)).join(", ")}</span></p>` : ""; };
  return `${list("🌸 기억한 말", b => b >= KNOWN)}${list("🌱 자라는 말", b => b > 0 && b < KNOWN)}${list("🌰 처음 만난 말", b => b === 0)}
    <p class="soft">만난 단어는 1일, 2일, 5일, 12일, 28일 뒤에 다시 나와요. 생각이 안 난 단어는 다음 날 다시 나와요. 닷새 뒤에도 떠올리면 기억한 말로 옮겨요.</p>`;
}
function parents(msg = "") {
  if (CLIENT_ID) loadGis().catch(() => {}); // 미리 불러 두어야 단추를 눌렀을 때 창이 바로 뜬다
  show(`<div class="top"><h1>엄마 아빠</h1><button class="btn plain" data-do="home">나가기</button></div>
  <div class="stack">${msg ? `<p class="note" role="status">${esc(msg)}</p>` : ""}
  ${S.kids.map((k, i) => `<section class="panel"><h2>${esc(k.name)}</h2>
    <div class="row"><label>단계 <select data-lv="${i}">${tested(k) ? "" : '<option value="">테스트 전</option>'}${[0, 1, 2, 3].map(l => `<option value="${l}"${l === k.lv ? " selected" : ""}>${lvName(l)}</option>`).join("")}</select></label></div>
    ${k.hist.length ? `<div class="scroll"><table><tr><th>날짜</th><th>영상</th><th>떠올린 단어</th><th>따라 말하기</th></tr>${k.hist.slice(-10).reverse().map(h => `<tr><td>${esc(h.d)}</td><td>${esc(h.ko)}</td><td>${h.n}개 중 ${h.s}개</td><td>${h.sp ? h.sp + "번" : ""}</td></tr>`).join("")}</table></div>` : '<p class="soft">아직 본 영상이 없어요.</p>'}
    ${memSum(k)}</section>`).join("")}
  ${S.kids.length < 4 ? `<form class="panel" id="kidf"><h2>아이 더하기</h2><div class="row"><label style="flex:1;min-width:180px">이름<input name="n" maxlength="10" required autocomplete="off"></label><button class="btn">더하기</button></div></form>` : ""}
  ${finder()}
  <form class="panel" id="vf"><h2>영상 직접 넣기</h2>
    <label>유튜브 주소<input name="u" required placeholder="https://www.youtube.com/watch?v=..." autocomplete="off"></label>
    <label>아이에게 보일 제목<input name="t" required maxlength="40" autocomplete="off"></label>
    <label>단계<select name="lv">${[0, 1, 2, 3].map(l => `<option value="${l}">${lvName(l)}</option>`).join("")}</select></label>
    <label>익힐 단어 (한 줄에 하나, 3개에서 12개)<textarea name="w" required placeholder="apple = 사과&#10;run = 달리다&#10;happy = 행복한"></textarea></label>
    <p class="err" id="e"></p><button class="btn">넣기</button></form>
  ${S.custom.length ? `<section class="panel"><h2>직접 넣은 영상</h2>${S.custom.map(c => `<div class="row" style="justify-content:space-between"><span>${esc(c.ko)} (${lvName(c.lv)})</span><button class="link" data-do="del" data-v="${esc(c.id)}">빼기</button></div>`).join("")}</section>` : ""}
  <section class="panel"><h2>설정과 안내</h2>
    <label class="check"><input type="checkbox" id="an"${autoNext() ? " checked" : ""}> 단어 놀이가 끝나면 다음 영상을 저절로 보여 주기</label>
    <p>영상은 YouTube에서 재생돼요. 이 앱을 쓰면 ${outLink(TERMS, "YouTube 서비스 약관")}에 동의하는 것이 돼요.</p>
    <p>${outLink("privacy.html", "개인정보 처리방침")} · ${outLink(GPRIV, "Google 개인정보처리방침")}${CLIENT_ID ? ` · ${outLink(GPERM, "구글 계정에서 연결 관리")}` : ""}</p>
    <div class="row">${CLIENT_ID && (S.found || ytToken) ? '<button class="btn plain" data-do="cut">구글 연결 끊기</button>' : ""}<button class="btn plain" data-do="wipe">이 기기의 기록 모두 지우기</button></div></section>
  <section><h2 style="margin:8px 0 12px">모든 영상 ${allVideos().length}편</h2><div class="grid">${allVideos().map(v => `<button class="card" data-do="watch" data-v="${esc(v.id)}">${thumb(v)}<span>${esc(v.ko)}<br><span class="soft">${lvName(v.lv)}${v.sec ? ", " + mmss(v.sec) : ""}, ${esc(v.by || "직접 넣음")}</span></span></button>`).join("")}</div></section></div>`, {
    find, unfind: () => { S.found = null; save(); parents("찾은 영상을 모두 뺐어요."); },
    watch: id => watch(id, undefined, undefined, true),
    wipe: (_, b) => wipe(b), cut: () => cutGoogle(),
    del: id => { S.custom = S.custom.filter(c => c.id !== id); save(); parents("영상을 뺐어요."); },
  });
  app.querySelectorAll("[data-lv]").forEach(s => { s.onchange = () => { const k = S.kids[+s.dataset.lv]; k.lv = s.value === "" ? null : +s.value; k.from = k.hist.length; k.skip = 0; save(); }; });
  $("#an").onchange = e => { S.auto = e.target.checked; save(); };
  if ($("#kidf")) $("#kidf").onsubmit = e => { e.preventDefault(); const n = e.target.n.value.trim(); if (n) { S.kids.push(newKid(n)); save(); parents(`${n} 이름을 더했어요.`); } };
  $("#vf").onsubmit = e => {
    e.preventDefault();
    const f = e.target, m = f.u.value.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/), err = t => { $("#e").textContent = t; };
    if (!m) return err("유튜브 영상 주소가 아니에요. 주소를 다시 붙여 넣어 주세요.");
    if (video(m[1])) return err("이미 있는 영상이에요.");
    const seen = new Set(), words = [], bad = [];
    for (const line of f.w.value.split("\n").map(x => x.trim()).filter(Boolean)) {
      const p = line.split(/\s*[=:,]\s*/), w = (p[0] || "").trim(), ko = p.slice(1).join(", ").trim();
      if (!/^[A-Za-z][A-Za-z' -]*$/.test(w) || !ko) { bad.push(line); continue; }
      if (!seen.has(w.toLowerCase())) { seen.add(w.toLowerCase()); words.push([w, ko, "", null, "", ""]); }
    }
    if (bad.length) return err(`이 줄을 고쳐 주세요: ${bad[0]} (예: apple = 사과)`);
    if (words.length < 3 || words.length > 12) return err("단어를 3개에서 12개까지 적어 주세요.");
    S.custom.push({ id: m[1], lv: +f.lv.value, ko: f.t.value.trim(), en: "", by: "직접 넣음", sec: 0, words });
    save(); parents("영상을 넣었어요. 아이 화면에서 먼저 골라 줘요.");
  };
}

if (S.cur >= S.kids.length) S.cur = 0;
window.addEventListener("DOMContentLoaded", () => home()); // shortcut.js까지 읽은 뒤에

"use strict";
/* ───────── 저장 ───────── */
const KEY = "yeongeo-geukjang-v1";
const blank = () => ({ v: 3, kids: [], cur: 0, custom: [] });
const stored = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
function fromText(t) { // 적힌 글을 기록으로. 알아볼 수 없는 글이면 null
  let s = null; try { s = JSON.parse(t); } catch (e) {} if (!s || !Array.isArray(s.kids)) return null;
  if (!s.v) s.kids.forEach(k => { if (!k.lv) k.lv = null; }); // 0.1.0에서는 0이 "테스트 전"이었다
  s = { ...blank(), ...s, v: 3 };
  s.kids.forEach((k, i) => { if (!k.id) k.id = `${k.name}#${i}`; }); // 어느 창에서 읽어도 같은 아이인지 알 수 있게
  return s;
}
let wrote = stored(), S = fromText(wrote) || blank(), shut = false; // wrote: 이 창이 마지막으로 읽거나 적은 글. shut: 저장이 막힌 기기
function save() {
  const now = shut ? null : stored(); if (now && now !== wrote) mix(fromText(now));
  const t = JSON.stringify(S); try { localStorage.setItem(KEY, t); wrote = t; } catch (e) { shut = true; }
  try { webkit.messageHandlers.save.postMessage(t); } catch (e) {}
}
// 창을 둘 열어 두었을 때(바탕화면 바로가기와 브라우저): 그사이 다른 창이 적은 것 위에 이 창에서 바뀐 것만 얹는다
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function mix(o) {
  if (!o) return;
  const was = fromText(wrote) || blank(), mine = S, me = mine.kids[mine.cur], old = k => was.kids.find(x => x.id === k.id);
  const kids = o.kids.filter(k => !old(k) || mine.kids.some(m => m.id === k.id)).map(k => {
    const m = mine.kids.find(x => x.id === k.id); if (!m) return k;
    const w = old(m) || {}, own = !same(m.fit, w.fit) && !same(k.fit, w.fit); // 수준은 두 창에서 다 바뀌었으면 이 창의 것 한 벌로 둔다
    for (const p of new Set([...Object.keys(m), ...Object.keys(k)])) if (!(own && /^(push|lv)$/.test(p)) && same(m[p], w[p]) && !same(m[p], k[p])) { if (k[p] === undefined) delete m[p]; else m[p] = k[p]; } // 지금 화면이 붙들고 있는 아이라서 속만 바꾼다
    return m;
  }).concat(mine.kids.filter(m => !old(m)));
  for (const p of Object.keys(mine)) if (p !== "kids" && p !== "cur" && !same(mine[p], was[p])) o[p] = mine[p];
  S = { ...o, kids, cur: Math.max(0, kids.indexOf(me)) }; books = null;
  if (me && !kids.includes(me)) setTimeout(() => home(), 0); // 다른 창에서 지운 아이
}
// 다른 창이 적은 것을 그대로 받아들이고 첫 화면으로 간다
function adopt() {
  const t = stored(), s = fromText(t), me = S.kids[S.cur]; if (!s) return;
  keepPos = null; S = s; wrote = t; books = null; S.cur = Math.max(0, s.kids.findIndex(k => (me ? k.id === me.id : k === s.kids[s.cur]))); home();
}
const newKid = (name, age) => ({ id: Math.random().toString(36).slice(2, 10), name, ...(age && { age: { n: age, at: day() } }), lv: null, hist: [], mem: {} });
const kid = () => { const k = S.kids[S.cur]; return k && Fit.setup(k, day()); };

/* ───────── 도우미 ───────── */
const app = document.getElementById("app");
const $ = s => app.querySelector(s), $$ = s => [...app.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mmss = s => s ? (s < 60 ? `${s}초` : `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ""}`) : "";
const tested = k => k.lv !== null && k.lv !== undefined;
const REPEAT = 5; // 첫걸음은 한 영상을 닷새 본다
const daysOf = (k, id) => new Set(k.hist.filter(h => h.v === id && !h.left).map(h => h.d)).size;
// 아이마다 보다 만 자리. t: 멈춘 초, s: 지금까지 본 초(이어진 구간 [처음, 끝]으로 줄여 적음), n: 영상 길이, i: 적은 때, c: 아이가 골라서 본 까닭, x: 다른 영상으로 넘어간 것
const posOf = (k, id) => (k.pos && k.pos[id]) || null;
const secsOf = p => (p.s || []).reduce((n, [a, b]) => n + b - a + 1, 0), lenOf = (v, p) => p.n || v.sec || 0;
const partOf = (v, p) => (lenOf(v, p) ? Math.min(1, secsOf(p) / lenOf(v, p)) : 0.5); // 얼마나 봤나(0~1)
const really = (v, p) => secsOf(p) >= 30 || (lenOf(v, p) > 0 && partOf(v, p) >= 0.25); // 잠깐 열어 본 것이 아니라 정말 본 것
const pack = set => { const a = [...set].sort((x, y) => x - y), out = []; for (const x of a) { const l = out[out.length - 1]; if (l && x === l[1] + 1) l[1] = x; else out.push([x, x]); } return out; };
const unpack = r => { const s = new Set(); for (const [a, b] of r || []) for (let x = a; x <= b; x++) s.add(x); return s; };
function day(d = new Date()) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
const toWord = (r, vid) => ({ w: r[0], ko: r[1], pic: r[2] || "", t: r[3], ex: r[4] || "", exKo: r[5] || "", vid });
let books = null; // 한 번 풀어 둔 영상 목록. 목록이 바뀌면 다시 푼다
function allVideos() {
  if (books) return books; const by = new Map(); // 같은 영상이 두 목록에 있으면 엄마 아빠가 넣은 것, 골라 둔 것, 찾은 것 차례로 믿는다
  for (const v of [...VIDEOS, ...S.custom]) by.set(v.id, v); for (const v of S.found ? S.found.list : []) if (!by.has(v.id)) by.set(v.id, v);
  return books = [...by.values()].map(v => { const o = { ...v, tp: v.tp || topicsOf(v.en, v.words.map(r => r[0])), words: v.words.map(r => toWord(r, v.id)) }; o.d = Fit.videoLevel(o); return o; });
}
const changed = () => { books = null; save(); };
// 유튜브에서 찾아 온 영상은 30일까지만 둔다. 목록에서 사라지면 기록에 남은 제목과 번호도 지운다
function forget(list) {
  const gone = new Set(list.map(v => v.id).filter(id => !video(id))), drop = box => { for (const id of Object.keys(box || {})) if (gone.has(id)) delete box[id]; }; if (!gone.size) return;
  for (const k of S.kids) {
    for (const h of k.hist) if (gone.has(h.v)) { h.v = ""; h.ko = "지난 영상"; }
    for (const m of Object.values(k.mem || {})) if (gone.has(m.vid)) m.vid = "";
    [k.pos, k.fl, k.idle].forEach(drop); for (const p of ["ask", "shown"]) if (k[p] && gone.has(k[p].v)) delete k[p]; if (k.pass) k.pass.ids = k.pass.ids.filter(id => !gone.has(id));
  }
  drop(S.bad); if (S.off) S.off = S.off.filter(id => !gone.has(id));
}
function setFound(found) { const had = S.found ? S.found.list : []; S.found = found; books = null; forget(had); save(); }
const freshFound = () => (S.found ? S.found.list.filter(v => Date.now() - (v.at || S.found.at) < FIND.days * 864e5) : []);
// 유튜브에서 열리지 않은 영상은 두 주 동안 권하지 않는다. 한꺼번에 여럿이 안 열렸으면 인터넷 탓이라 보고 빼지 않는다
const broken = () => { const l = Object.keys(S.bad || {}).filter(id => Math.abs(Fit.daysApart(S.bad[id], day())) < 14); return new Set(l.length > 8 ? [] : l); };
const onShelf = () => { const off = new Set([...(S.off || []), ...broken()]); return allVideos().filter(v => !off.has(v.id)); }; // 엄마 아빠가 뺀 영상은 빼고
const video = id => allVideos().find(v => v.id === id);
const allWords = () => allVideos().flatMap(v => v.words);
const findWord = (w, vid) => { const v = video(vid); return v && v.words.find(x => x.w === w); };
// 뜻에서 괄호 안 풀이를 빼고 쉼표로 나눈다. egg(달걀)와 egg(알)처럼 뜻이 다른 말은 서로 다른 말로 본다
const means = ko => String(ko).replace(/\([^)]*\) ?/g, "").split(",").map(x => x.trim()).filter(Boolean);
const alike = (a, b) => means(a.ko).some(x => means(b.ko).includes(x));
const run = (...l) => Math.max(1, ...l.flatMap(t => String(t).split(/\s+/).map(x => [...x].length))); // 가장 긴 낱말의 글자 수. 긴 말은 칸에 맞게 글자를 줄인다
const icon = n => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;

const thumb = (v, big) => `<img alt="" loading="${big ? "eager" : "lazy"}" width="480" height="270" src="https://i.ytimg.com/vi/${esc(v.id)}/${big ? "maxresdefault" : "hqdefault"}.jpg"${big ? ' data-small="1"' : ""}>`;
// 큰 그림이 없는 영상은 유튜브가 아주 작은 회색 그림을 준다 → 작은 그림으로 바꿈
function fixThumb(e) {
  const im = e.target;
  if (im.dataset && im.dataset.small && (e.type === "error" || im.naturalWidth <= 120)) { delete im.dataset.small; im.src = im.src.replace("maxresdefault", "hqdefault"); }
}
app.addEventListener("load", fixThumb, true);
app.addEventListener("error", fixThumb, true);

/* ───────── 읽어 주기 ───────── */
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
// ko: 한글을 못 읽는 아이에게 무엇을 할지 먼저 말해 준다. after: 영어 뒤에 이어서 읽어 줄 한국어
function say(text, fail, ko, after) {
  if (!TTS) return fail && fail();
  speechSynthesis.cancel();
  const kv = voices.find(v => /^ko/i.test(v.lang)), korean = t => { if (!t || !kv) return; const a = new SpeechSynthesisUtterance(t); a.lang = "ko-KR"; a.voice = kv; a.rate = 1; speechSynthesis.speak(a); };
  korean(ko);
  if (text) {
    const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.rate = 0.85;
    const v = enVoice(); if (v) u.voice = v;
    if (fail) u.onerror = e => { if (!/interrupted|canceled|not-allowed/.test(e.error)) fail(); };
    speechSynthesis.speak(u);
  }
  korean(after);
}
const needsVoice = () => { const k = kid(); return !!k && Fit.hangul(k, day()) < 0.9; };
// 아이폰은 손으로 누른 순간에 한 번 소리를 내 두어야 그다음부터 저절로 읽어 준다
if (TTS) document.addEventListener("click", () => { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); }, { once: true, capture: true });

/* ───────── 화면 바꾸기 ───────── */
let acts = {}, deep = false, drew = "", hop = 0, held = null;
// 저절로 넘어가는 시계. 화면이 꺼져 있으면 멈춰 있다가 다시 켜졌을 때 넘어간다
const calm = () => { clearTimeout(hop); held = null; };
const soon = (f, ms) => { calm(); hop = setTimeout(() => { if (document.hidden) held = f; else f(); }, ms); };
// 빠르게 두 번 누른 것이 방금 나온 단추까지 누르지 않게, 새 화면은 아주 잠깐 눌리지 않는다
let hushed = 0;
const hush = () => { app.classList.add("is-fresh"); clearTimeout(hushed); hushed = setTimeout(() => app.classList.remove("is-fresh"), 350); };
function show(html, handlers = {}, at = "") {
  stopPlayer(); stopRec(); calm(); draft = typed() || draft; // 엄마 아빠가 적던 칸은 다른 화면에 다녀와도 남는다
  if (TTS) speechSynthesis.cancel();
  document.body.dataset.at = at; app.innerHTML = html; acts = handlers; window.scrollTo(0, 0); hush();
  fold(); const h = $("h1"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  if (at !== "home" && !deep) { deep = true; try { history.pushState({ in: 1 }, ""); } catch (e) {} } // 태블릿의 뒤로 단추를 눌러도 앱이 꺼지지 않고 첫 화면으로
}
// 아직 수준을 찾지 않은 아이의 화면에서 뒤로 가면, 보던 아이에게 돌아간다
let from = "";
function goBack() { const l = S.kids, i = Math.max(l.findIndex(k => k.id === from && tested(k)), -1), j = i < 0 ? l.findIndex(tested) : i; if (j >= 0 && !tested(l[S.cur])) S.cur = j; home(); }
addEventListener("popstate", () => { deep = false; if (document.body.dataset.at !== "home" && S.kids.length) goBack(); });

/* 다시 켜졌을 때: 다른 창이 적은 것을 받아들이고, 날이 바뀌었으면 오늘의 영상으로 바꾸고, 엄마 아빠 화면은 오래 두면 닫는다 */
let touched = Date.now();
for (const e of ["pointerdown", "keydown", "wheel"]) addEventListener(e, () => { touched = Date.now(); }, { capture: true, passive: true });
function wake(back) {
  if (document.hidden) return; const at = document.body.dataset.at, now = shut ? null : stored();
  if (now && now !== wrote && (back || /^(home|words|games|topics|hello)$/.test(at))) return adopt();
  if (at === "home" && drew !== day()) home();
  else if (/^(parents|gate)$/.test(at) && !finding && Date.now() - touched > 6e5) home();
}
document.addEventListener("visibilitychange", () => { if (document.hidden) return; wake(true); if (held) { const f = held; held = null; soon(f, 500); } });
addEventListener("pageshow", () => wake(true)); addEventListener("focus", () => wake()); setInterval(() => wake(), 6e4);
app.addEventListener("click", e => {
  const b = e.target.closest("[data-do]");
  if (!b || b.disabled) return;
  const f = acts[b.dataset.do] || common[b.dataset.do];
  if (f) f(b.dataset.v, b);
});
const common = {
  home: () => home(), words: () => myWords(), games: () => games(), topics: () => topics(),
  say: w => say(w),
  kid: i => { S.cur = +i; save(); tested(kid()) ? home() : beforeTest(); },
  parents: () => gate(),
  shortcut: () => Shortcut.open(), swap: () => goBack(),
};
const FACE = ["star", "moon", "sun", "cloud"];
const bar = on => `<header class="bar wrap"><nav class="tabs" aria-label="메뉴">${[["home", "오늘"], ["words", "내 단어"], ["games", "단어 놀이"]].map(([d, t]) => `<button data-do="${d}"${d === on ? ' aria-current="page"' : ""}>${t}</button>`).join("")}</nav>
  <div class="who" role="group" aria-label="누가 볼까?">${S.kids.map((k, i) => `<button data-do="kid" data-v="${i}" aria-pressed="${i === S.cur}">${icon(FACE[i % 4])}<span class="who__name">${esc(k.name)}</span></button>`).join("")}</div>
  <button class="quiet" data-do="parents">엄마 아빠</button></header>`;
const headLine = (left, title = "", right = "") => `<div class="top wrap">${left || "<span></span>"}${title ? `<h1 class="title">${title}</h1>` : "<span></span>"}${right || "<span></span>"}</div>`;
const back = (act = "home", t = "뒤로") => `<button class="quiet" data-do="${act}">${t}</button>`;
const CREDIT = '<p class="credit">영상 출처: YouTube</p>';

// 그림이 없는 말은 뜻을 짐작하게 하는 그림이, 그것도 없으면 첫 글자가 얼굴이 된다. 짐작 그림은 문제의 보기로는 쓰지 않는다
const HINT = Object.fromEntries("arm 💪|arms 💪|boots 👢|beast 👹|bounce ⛹️|build 🏗️|clean up 🧹|dig ⛏️|dive 🤿|drop 💧|eight 8️⃣|engineer 👷|exercise 🤸|fall 🍂|fly 🕊️|friend 👫|glide 🪂|grow 🌱|hair 💇|hungry 🤤|hunt 🏹|hunter 🏹|judge 👩‍⚖️|lift 🏋️|like 👍|mix 🥣|month 📅|nervous 😬|net 🥅|nut 🌰|paint 🎨|palace 🏰|piece 🧩|race 🏁|ring 🪐|run away 🏃|scary 😱|see 👀|shine ✨|shy 😳|sit 🪑|skeleton 💀|sky 🌤️|space suit 👨‍🚀|station 🚉|steam ♨️|stir 🥄|strong 💪|sunlight 🌞|sweat 😓|throw 🤾|tiny 🤏|today 📆|toes 🦶|twinkle 🌟|wait ⏳|wake up ⏰|wash 🚿|weather 🌦️|weigh ⚖️|whistle 😙|winner 🏆|winter ⛄|guess 🤔|great 👏|safe 🦺|knees 🦵|shoulders 🤷|shoulder 🤷|go away 🙅|little 🤏|small 🤏|hop 🐇|jump 🦘|big 🐘|large 🐋|giant 🦕|round 🔄|high 🏔️|ready 🙋|stomp 👣|fast 🐆|slow 🐌|open 📖|shut 📕|draw 🖍️|pink 🌸|under ⬇️|in 📥|chin 🧔|play 🪀|sister 👧|brother 👦|make 🛠️|outside 🏞️|hurry up 💨|circling 🌀|colorful 🌈|seat belt 💺|seatbelt 💺|long 📏|zoo 🦁|swing 🐒|deep 🌊|starfish ⭐|farm 🚜|everywhere 🗺️|grow up 🌳|want 🥺|instrument 🎻|bump 💥|kick ⚽|hit 🏓|out 🚪|share 🤲|golden 🥇|hiding 🙈|hide 🙈|cafeteria 🍱|sailor ⛵|roar 🦁|claws 🐾|friendly 🤗|petting 🐕|stripes 🦓|cub 🐻|calf 🐄|cocoon 🐛|warm 🧣|kind 💝|conductor 🎼|flute 🎶|passenger 🧳|stick 🌿|roll 🎳|stack 📚|help 🤝|prey 🐭|jaws 🦈|brightest 🌟|gas 💨|knight 🛡️|smelly 🤢|puddle 💦|beautiful 🌹|save 🦸|pretend 🎭|catch 🥎|sand 🏖️|favorite ❤️|lost 🔍|flour 🌾|flip 🥞|syrup 🍯|towel 🧖|underwater 🐠|tall 🦒|bakery 🥐|nasty 😈|kitchen 🍳|soft 🧸|sharp ✂️|spikes 🌵|costume 🎃|crawl 🐜|lose 😢|freezer 🧊|sugar 🍬|machine ⚙️|roof 🏠|chimney 🏭|promise 🤙|stranger 👤|visitor 🙋|guest 🙋|apologize 🙇|goose 🦢|daughter 👧|wooden 🌲|wood 🌲|expensive 💎|playing 🎻|lessons 🏫|push 🛒|trunk 🚙|apron 👩‍🍳|boil 🍲|collect 🧺|land 🛬|deliver 🚚|heavy 🏋️|broken 💔|squeeze 🍋|shadow 👥|uniforms 🎽|wet ☔|mattress 🛏️|uncomfortable 😣|corner 📐|carriage 🐎|feast 🍽️|chores 🧽|tap 👆|trap 🕸️|darker 🌑|fluffy 🐑|seed 🌱|reptiles 🦎|roots 🌳|fruit 🍇|copy 🦜|hairy 🦍|glass 🥛|bend 🙇|raincoat 🌧️|protect 🛡️|sting 🐝|hive 🍯|nectar 🌺|pollen 🌼|stretch 🧘|steal 🦝|air 🌬️|breathe 🌬️|vibrate 📳|button 🔘|reach 🤚|crush 👊|curious 🧐|team 🤝|glow 🏮|fossil 🦴|flippers 🐧|armor 🛡️|bright 💡|shape 🔺|change 🦋|orbit 🛰️|shrink 🤏|season 🍁|erupt 🌋|lava 🌋|layer 🍰|marble 🔮|astronomer 🔭|tusk 🐘|extinct 🦖|asteroid ☄️|clue 🔎|skin 🖐️|fur 🐻|huddle 🐧|rocky ⛰️|salty 🧂|chew 🍖|head 🧑|full 😌|I'm hungry. 🤤|Go faster! 💨|Bye-bye! 👋|One more time! 🔁|Yes, I am. 🙂|Yum, yum! 😋|Who's there? 🚪|I'm not scared! 💪|Boo! 👻|How many? 🔢|Let's count again. 🔢|Let's stop. ✋|Wake up! ⏰|It's time to go! 🏃|Are you ready? 🙋|Hold my hand! 🤝|Give me a hug. 🤗|Good night, teddy! 🌙|Touch your toes. 🦶|One, two, three! 3️⃣|Please. 🙏|No, thank you. 🙅|What color is it? 🎨|Look at my picture! 🖼️|Where is it? 🔍|Here it is! 👉|I found it! 🔎|Yes, I can. 💪|No, I can't. 🙅|I can swim. 🏊|Wave goodbye! 👋|Come again! 🙌|Let's go! 🚗|Buckle up! 💺|Blast off! 🚀|See you soon! 👋|Oh no! 😱|It's so pretty. 🤩|What's this? ❓|This is fun! 😆|Bye bye, friends! 👋".split("|").map(e => { const i = e.lastIndexOf(" "); return [e.slice(0, i), e.slice(i + 1)]; }));
const face = w => w.pic || HINT[w.w] || `<i class="face" data-c="${esc(w.w[0])}"></i>`;
const pick = (w, attr = "", cls = "") => `<button class="pick ${cls}" ${attr}><span class="pick__pic" aria-hidden="true">${face(w)}</span><span class="pick__en" lang="en">${esc(w.w)}</span><span class="pick__ko">${esc(w.ko)}${icon("sound")}</span></button>`;
/* 자리: 만난 말이 손님이 되어 앉는다. 다시 떠올린 말은 방석이, 오래 기억하는 말은 등받이까지 붉다 */
const seatOf = b => (b === undefined || b < 1 ? "" : b >= KNOWN ? "is-remembered" : "is-growing");
const guest = w => `<span class="seat__guest" aria-hidden="true">${face(w)}</span>`;
// 끝난 뒤의 자리는 두 가지뿐이다: 방금 떠올렸으면 붉은 방석, 생각이 안 났으면 옅은 방석. 묻지 않은 말은 전에 떠올린 적이 있으면 붉다
const sitNow = (w, got) => ((got.has(w.w) ? got.get(w.w) : (memOf(kid())[w.w] || {}).b > 0) ? "is-growing" : "");
// 긴 말은 글자를 줄여 방석 안에 들어가게 한다. 방석에서는 뜻의 괄호 안 풀이를 뺀다
const enSize = n => (n > 11 ? 1.05 : n > 9 ? 1.25 : n > 7 ? 1.45 : 1.7), koSize = n => (n > 5 ? 1.12 : 1.4); // 아홉 글자가 넘는 뜻은 두 줄로 쓴다
const seat = (w, cls = "", attr = `data-do="say" data-v="${esc(w.w)}"`, en = enSize(w.w.length)) => {
  const ko = means(w.ko)[0] || w.ko; if (ko.length > 8) en = Math.min(en, 1.3);
  return `<li class="seat ${cls}"><button class="seat__in" ${attr}>${guest(w)}<span class="seat__cushion"><b lang="en" style="--n:${en}">${esc(w.w)}</b><span style="--n:${koSize(ko.length)}">${esc(ko)}</span></span></button></li>`;
};
const audience = (ws, cls = w => seatOf((memOf(kid())[w.w] || {}).b)) => { // 한 줄에 앉은 말은 글자 크기를 맞춘다
  const en = Math.min(...ws.map(w => enSize(w.w.length))); return `<ul class="row row--named row--result" style="--n:${ws.length}">${ws.map(w => seat(w, cls(w), undefined, en)).join("")}</ul>`;
};

/* 말이 많으면 세 줄만 보이고 "모두 보기"로 편다 */
const LINES = 3;
function fold() {
  $$(".row[data-fold]").forEach(row => {
    const words = [...row.children], wide = words.length ? words[0].getBoundingClientRect().width : 0; if (!wide) return;
    const line = Math.max(1, Math.floor((row.clientWidth - 2 * parseFloat(getComputedStyle(row).paddingLeft)) / wide + 0.02));
    const block = row.closest(".block"), long = words.length > LINES * line, open = block.classList.contains("is-open");
    words.forEach((s, i) => { s.hidden = long && !open && i >= LINES * line; });
    block.querySelector(".block__more").hidden = !long;
  });
}
addEventListener("resize", fold);

/* ───────── 처음: 이름과 나이 ───────── */
const ageSelect = (name, n) => `<select name="${name}" aria-label="나이"><option value="">나이</option>${Array.from({ length: 10 }, (_, i) => i + 4).map(a => `<option value="${a}"${a === n ? " selected" : ""}>${a}살</option>`).join("")}</select>`;
function hello() {
  show(`<main class="screen sheet"><form class="form" id="f">
    <h1 class="title">영어극장</h1>
    <p class="lead">아이 이름과 나이를 알려 주세요. 나이에 맞는 낱말부터 물어봐요. 이 기기에만 저장돼요.</p>
    <div class="pairline"><label>첫째<input name="a" maxlength="10" required autocomplete="off"></label>${ageSelect("aa")}</div>
    <div class="pairline"><label>둘째 (없으면 비워 두세요)<input name="b" maxlength="10" autocomplete="off"></label>${ageSelect("ba")}</div>
    <button class="btn">시작하기</button>
    <p class="credit">영상은 YouTube에서 재생돼요. 시작하면 ${outLink(TERMS, "YouTube 서비스 약관")}과 ${outLink("privacy.html", "개인정보 처리방침")}에 동의하는 것이 돼요. 엄마 아빠가 읽어 주세요.</p></form></main>`, {}, "hello");
  $("#f").onsubmit = e => {
    e.preventDefault();
    const f = e.target, n = [[f.a.value.trim(), +f.aa.value], [f.b.value.trim(), +f.ba.value]].filter(x => x[0]);
    if (!n.length) return;
    S.kids = n.map(x => newKid(...x)); S.cur = 0; save(); beforeTest();
  };
}

/* ───────── 좋아하는 것 ───────── */
const allLikes = () => [...new Set(S.kids.flatMap(k => k.like || []))];
const topicPick = ([id, t], act, on) => `<li><button class="pick" data-do="${act}" data-v="${id}"${on === undefined ? "" : ` aria-pressed="${on}"`}><span class="pick__pic" aria-hidden="true">${t[1]}</span><span class="pick__ko">${t[0]}</span></button></li>`;
function likes(next) {
  const k = kid(), on = new Set(k.like || []);
  show(`${headLine(S.kids.some(tested) ? back("swap") : "", `${esc(k.name)}, 뭐가 좋아?`)}<main class="screen topics"><ul class="topics__list wrap">${Object.entries(TOPICS).map(t => topicPick(t, "like", on.has(t[0]))).join("")}</ul>
    <div class="foot"><button class="btn" data-do="ok">다 골랐어요</button></div></main>`, {
    like: (id, b) => { on.has(id) ? on.delete(id) : on.add(id); b.setAttribute("aria-pressed", on.has(id)); },
    ok: () => { k.like = [...on]; save(); next(); },
  }, "likes");
  if (needsVoice()) say("", null, "뭐가 좋아? 모두 눌러 봐.");
}

/* ───────── 어떤 영상이 맞을까: 낱말 몇 개 들어 보기 ─────────
   아이의 답에 따라 다음 낱말이 쉬워지거나 어려워진다. 다섯에서 열 개쯤이면 끝난다. 점수는 보여 주지 않는다. */
function beforeTest() {
  const k = kid();
  if (k.like === undefined && !tested(k)) return likes(() => beforeTest());
  show(`${headLine(tested(k) ? back() : S.kids.some(tested) ? back("swap") : "", "", tested(k) ? "" : back("skip", "건너뛰기"))}<main class="screen lobby"><div class="lobby__in">
    <h1 class="title">${esc(k.name)}에게 어떤 영상이 맞을까?</h1>
    <p class="lead">낱말을 몇 개 들려줄게요.<br>모르면 "모르겠어요"를 눌러요.</p>
    <button class="btn" data-do="go">시작하기</button></div></main>`, { go: () => tryWords(), skip: () => { k.lv = Fit.zone(Fit.comfort(k)); save(); home(); } }, "lobby"); // 건너뛰면 나이로 어림한 자리에서 시작한다
}
function tryWords() {
  const real = kid(), k = { ...real, fit: { ...real.fit } }, t = day(), n = Fit.options(k, t), reads = Fit.hangul(k, t) >= 0.9, asked = []; // 끝까지 마쳐야 수준이 바뀌게 베낀 것으로 잰다
  const pool = VIDEOS.flatMap(v => (video(v.id) || { words: [] }).words).filter(w => w.pic || reads);
  Fit.again(k, t); // 어림을 처음으로 돌리고 다시 잰다
  const next = () => {
    const w = Fit.askDone(k, asked.length, t) ? null : Fit.nextAsk(k, pool, asked, t);
    if (!w) return placed();
    askOne(makeQ(w, w.pic ? "listenPic" : "listenKo", pool, n), { seats: asked.map(a => a.word), empty: Math.max(1, (Fit.young(k, t) ? Fit.ASK.young : Fit.ASK.max) - asked.length), first: !asked.length, answer: (ok, ms) => {
      if (ms >= Fit.HASTY || ok === null) Fit.learn(k.fit, Fit.wordLevel(w.w, w.d), !!ok, 1 / n);
      asked.push({ w: w.w, word: w }); next();
    } });
  };
  const placed = () => {
    Object.assign(real, { fit: k.fit, push: k.push, asked: [...asked.map(a => a.w), ...(k.asked || [])].slice(0, 40), lv: Fit.zone(Fit.comfort(k)), placed: t }); save();
    show(`<main class="screen lobby"><div class="lobby__in"><h1 class="title">${esc(k.name)}에게 맞는 영상을 골랐어요</h1>
      ${audience(asked.slice(-3).map(a => a.word), () => "")}
      <button class="btn" data-do="home">보러 가기</button></div></main>`, {}, "lobby");
  };
  next();
}

/* ───────── 기억 ─────────
   잊어버릴 때쯤 다시 만나야 오래 남는다. 떠올릴 때마다 다음에 만날 날이 멀어지고, 생각이 안 나면 한 단계만 물러나 내일 다시 만난다.
   k.mem[단어] = { b: 몇 번째 간격, d: 다음에 만날 날, a: 처음 만난 날, vid: 만난 영상, ko, pic } */
const GAPS = [1, 2, 5, 12, 28, 75]; // 날 수
const KNOWN = 3; // 하루, 이틀, 닷새 뒤에도 떠올렸으면 기억한 말로 친다
const ONLY = 4; // 따로 만날 때의 단어 수
const later = n => day(new Date(Date.now() + n * 864e5));
function memOf(k) {
  if (!k.mem) { // 예전 판에서 틀린 단어와 본 영상의 단어부터 다시 만난다
    k.mem = {};
    const put = w => { if (w && !k.mem[w.w]) k.mem[w.w] = { b: 0, d: day(), vid: w.vid, ko: w.ko, pic: w.pic }; };
    for (const [w, vid] of Object.entries(k.wrong || {})) put(findWord(w, vid));
    for (const id of new Set(k.hist.map(h => h.v))) { const v = video(id); if (v) v.words.slice(0, 3).forEach(put); }
    delete k.wrong; save();
  }
  return k.mem;
}
function memWord(w, m) { // 영상이 목록에서 빠졌어도 단어는 남는다
  return findWord(w, m.vid) || allWords().find(x => x.w === w && (!m.ko || alike(x, m))) || { w, ko: m.ko, pic: m.pic || "", ex: "", exKo: "", vid: m.vid };
}
const late = m => (Fit.daysApart(m.d, day()) + 1) / GAPS[m.b]; // 간격에 견주어 많이 늦은 단어, 곧 잊기 쉬운 단어부터
const dueWords = k => Object.entries(memOf(k)).filter(([, m]) => m.d <= day()).sort((a, b) => late(b[1]) - late(a[1])).map(([w, m]) => memWord(w, m));
const meetNew = (w, b = 0) => { memOf(kid())[w.w] = { b, d: later(GAPS[b]), a: b ? "" : day(), vid: w.vid, ko: w.ko, pic: w.pic }; };
function remember(w, ok) {
  const m = memOf(kid())[w.w];
  if (!m) meetNew(w);
  else if (!ok) { m.b = Math.max(0, m.b - 1); m.d = later(1); }
  else if (m.d <= day()) { m.b = Math.min(GAPS.length - 1, m.b + 1); m.d = later(GAPS[m.b]); } // 때가 되기 전에 맞힌 것은 간격을 늘리지 않는다
  save();
}
// 단어가 나오는 장면. 두 번 넘게 떠올린 단어는 되도록 다른 영상의 장면을 보여 준다.
function sceneOf(w) {
  const k = kid(), m = memOf(k)[w.w], all = onShelf().filter(v => !Fit.isOut(k, v)).flatMap(v => v.words).filter(x => x.w === w.w && x.t !== undefined && x.t !== null && alike(x, w)); // 엄마 아빠가 뺀 영상과 주제의 장면은 보여 주지 않는다
  return (m && m.b >= 2 && all.find(x => x.vid !== m.vid)) || all.find(x => x.vid === w.vid) || all[0] || null;
}
function myWords() {
  const k = kid(); if (!k) return hello();
  const all = Object.entries(memOf(k)).map(([w, m]) => ({ ...memWord(w, m), b: m.b })).reverse();
  const part = (t, ok, cls) => { const l = all.filter(w => ok(w.b)); return !l.length ? "" : `<section class="block wrap"><div class="block__head"><h2 class="block__name">${t} <span class="block__count">${l.length}</span></h2><button class="quiet block__more" data-do="more" aria-expanded="false" hidden>모두 보기</button></div><ul class="row row--named" data-fold>${l.map(w => seat(w, cls)).join("")}</ul></section>`; };
  show(`${bar("words")}<main class="screen words"><h1 class="sr">내 단어</h1>
    ${all.length ? part("기억하는 말", b => b >= KNOWN, "is-remembered") + part("다시 만날 말", b => b > 0 && b < KNOWN, "is-growing") + part("새로 온 말", b => b === 0, "")
      : `<div class="lobby__in"><p class="title">아직 아무도 안 왔어요</p><p class="lead">영상을 보면 만난 말이 여기에 와서 앉아요.</p><button class="btn" data-do="home">영상 고르러 가기</button></div>`}</main>`, {
    more: (_, b) => { const open = b.closest(".block").classList.toggle("is-open"); b.setAttribute("aria-expanded", open); b.textContent = open ? "줄여 보기" : "모두 보기"; fold(); },
  }, "words");
}

/* ───────── 영상 골라 주기 ───────── 셈은 fit.js가 하고, 여기서는 지금 형편을 모아 준다 */
// 보다 만 영상 가운데 가장 가까운 것. 사흘이 지났거나 다른 영상으로 넘어갔거나 잠깐 열어만 본 것은 권하지 않는다(자리는 남아 있다)
const halfOf = k => { const l = Object.entries(k.pos || {}).filter(([id, p]) => { const v = video(id); return v && !p.x && Date.now() - p.i < 3 * 864e5 && really(v, p); }).sort((a, b) => b[1].i - a[1].i)[0]; return l && l[0]; };
function nowOf(k) {
  const mem = memOf(k), t = day(), heard = new Set(k.hist.map(h => h.v)); // heard: 본 영상에 나온 낱말
  return { today: t, heard: new Set(allVideos().filter(v => heard.has(v.id)).flatMap(v => v.words.map(w => w.w))), half: halfOf(k), due: new Set(dueWords(k).map(w => w.w)), known: new Set(Object.keys(mem)), mem, newToday: Object.values(mem).filter(m => m.a === t).length,
    hist: k.hist.map(h => (h.tp === undefined ? { ...h, tp: ((video(h.v) || {}).tp || [])[0] || "" } : h)), mine: new Set(S.custom.map(c => c.id)), pass: new Set(k.pass && k.pass.d === t ? k.pass.ids : []), idle: k.idle || {} };
}
// 영상 한 편에서 알게 된 것을 셈에 넣는다(한 편에 한 번). 스스로 고른 것은 조금이라도 본 뒤에야 좋아하는 것으로 친다
function tell(k, v, { f, feel = "", c, again }) {
  if (c && f >= 0.3) { if (c.t) Fit.liked(k, c.t); else if (c.m && video(c.m)) Fit.chose(k, v, [video(c.m)]); }
  Fit.watched(k, v, { f, feel, chosen: !!c, again }, day());
}
// 본 영상을 적는다. left: 보다 만 것
function jot(k, v, f, { fl = "", left = false, d = day() } = {}) {
  const h = { d, v: v.id, ko: v.ko, lv: v.lv, tp: v.tp[0] || "", f: +f.toFixed(2), s: 0, n: 0, sp: 0, fl, ...(left && { left: 1 }) };
  k.hist.push(h); if (k.pos) delete k.pos[v.id];
  if (k.shown && k.shown.v === v.id) k.shown = null; if (k.idle) delete k.idle[v.id]; // 본 영상은 "권해도 안 본 것"이 아니다
  return h;
}
// 보다 만 영상을 정리한다. 거의 다 본 것은 다 본 것으로, 사흘이 지났거나 다른 영상으로 넘어간 것(but: 지금 보는 영상)은 보다 만 것으로 적는다
function settle(k, but) {
  if (k.ask) { const a = k.ask, v = video(a.v); delete k.ask; if (v) tell(k, v, a); } // "영상 어땠어?"에 답하지 않고 나간 영상
  for (const [id, p] of Object.entries(k.pos || {})) {
    const v = video(id), old = Date.now() - p.i; if (!v || (p.x && old > 30 * 864e5)) { delete k.pos[id]; continue; }
    const f = partOf(v, p), whole = lenOf(v, p) > 0 && f >= 0.9; if (id === but || p.x || (!whole && but === undefined && old < 3 * 864e5)) continue;
    if (!p.felt) tell(k, v, { f, c: p.c, again: daysOf(k, id) > 0 });
    jot(k, v, f, { fl: p.fl, left: !whole, d: day(new Date(p.i)) }); if (!whole) k.pos[id] = { ...p, x: 1 };
  }
}
function chooseFor(k) {
  const x = nowOf(k); let c = Fit.choose(k, onShelf(), x);
  if (x.pass.size && (!c.main || c.main.tooHard)) { k.pass = null; x.pass = new Set(); c = Fit.choose(k, onShelf(), x); } // 알맞은 것을 다 넘겨 봤으면 처음부터
  return c;
}
// 여러 날 권했는데 한 번도 열지 않은 영상은 두 주 물러난다
function offer(k) {
  const t = day(), c = chooseFor(k); for (const id of Object.keys(k.idle || {})) if (Fit.daysApart(k.idle[id], t) >= 14) delete k.idle[id];
  if (!c.main || c.main.why === "half") return c;
  const id = c.main.v.id, s = k.shown && k.shown.v === id ? k.shown : (k.shown = { v: id, d: "", n: 0 }); if (s.d === t) return c;
  s.d = t; if (++s.n <= 3) return c;
  k.idle = { ...k.idle, [id]: t }; k.shown = null; return chooseFor(k);
}
const and = w => ((w.charCodeAt(w.length - 1) - 44032) % 28 ? "을" : "를");
const WHYS = {
  half: () => "보던 영상이에요", series: r => `${r.n}일 봤어요. 5일 동안 같이 봐요`, retry: () => "조금 어려워도 들어 봐요", like: r => `${topicName(r.t)}${and(topicName(r.t))} 좋아해서 골랐어요`,
  mine: () => "엄마 아빠가 골라 준 영상이에요", word: () => "만났던 말이 또 나와요", again: () => "재미있게 본 영상이에요", new: r => (r.t ? `새로운 이야기, ${topicName(r.t)}` : "새로운 영상이에요"), level: () => "잘 들릴 것 같아서 골랐어요",
};
function home() {
  stopPlayer(); // 보던 자리를 먼저 적어 두어야 첫 화면에 맞게 나온다
  if (S.found && freshFound().length < S.found.list.length) setFound(freshFound().length ? { ...S.found, list: freshFound() } : null);
  const k = kid(), t = day(); drew = t; if (!k) return hello(); if (!tested(k)) return beforeTest(); from = k.id;
  Fit.passDays(k, t); settle(k); const c = offer(k); k.lv = Fit.zone(Fit.comfort(k)); save();
  if (!c.main) return show(`${bar("home")}<main class="screen lobby"><div class="lobby__in"><h1 class="title">볼 영상이 없어요</h1><p class="lead">엄마 아빠 화면에서 영상이나 주제를 다시 넣어 주세요.</p></div></main>`, {}, "home");
  const v = c.main.v, p = posOf(k, v.id), due = dueWords(k).slice(0, ONLY);
  show(`${bar("home")}<main class="screen home${due.length ? "" : " is-calm"}"><div class="home__grid wrap">
      <button class="home__film" data-do="watch" data-v="${esc(v.id)}" tabindex="-1" aria-hidden="true">${thumb(v, true)}</button>
      <div class="home__about"><div><h1 class="title">${esc(v.ko)}</h1><p class="facts"><span>${esc(WHYS[c.main.why](c.main))}</span>${v.sec ? `<span>${mmss(v.sec)}</span>` : ""}</p></div>
        <button class="btn" data-do="watch" data-v="${esc(v.id)}">${p && !p.x ? "이어서 보기" : "영상 보기"}</button></div>
      <div class="home__side">${c.side.map(r => `<button class="film" data-do="side" data-v="${esc(r.v.id)}">${thumb(r.v)}<span class="film__name">${esc(r.v.ko)}</span></button>`).join("")}
        <button class="btn btn--soft" data-do="topics">직접 고를래요</button></div>
      <div class="home__credit">${CREDIT}${typeof Shortcut !== "undefined" && Shortcut.wanted() ? '<button class="credit link" data-do="shortcut">바탕화면에 바로가기 만들기</button>' : ""}</div></div>
    ${due.length ? `<button class="due wrap" data-do="review" aria-label="만난 말 ${due.length}개 다시 만나기"><span class="btn btn--soft due__name">다시 만나기</span>
      <span class="row" aria-hidden="true">${due.map(w => `<span class="seat"><span class="seat__in">${guest(w)}<span class="seat__cushion"></span></span></span>`).join("")}</span></button>` : ""}</main>`, {
    watch: id => watch(id), review: () => review(),
    side: id => watch(id, { chosen: { m: v.id } }),
  }, "home");
}

/* ───────── 뭐 볼래? ───────── 주제를 누르면 수준에 맞는 것부터. "골라 줘"를 누르면 지금 세 편을 넘기고 다른 세 편을 권한다 */
function another() {
  const k = kid(), c = chooseFor(k), old = k.pass && k.pass.d === day() ? k.pass.ids : [];
  if (c.main) k.pass = { d: day(), ids: [...new Set([...old, c.main.v.id, ...c.side.map(r => r.v.id)])] }; save(); home();
}
function topics(id) {
  const k = kid(); if (!k) return hello();
  const love = new Set(k.like || []); // 좋아한다고 고른 것이 앞에 온다
  if (!id) return show(`${headLine(back(), "뭐 볼래?")}<main class="screen topics"><ul class="topics__list wrap">${Object.entries(TOPICS).filter(([t]) => !k.no.includes(t)).sort((a, b) => love.has(b[0]) - love.has(a[0])).map(t => topicPick(t, "topic")).join("")}${topicPick(["", ["골라 줘!", "🎁"]], "another")}</ul></main>`, { topic: t => topics(t), another }, "topics");
  const l = Fit.byTopic(k, onShelf(), id, nowOf(k)).slice(0, 12);
  show(`${headLine(back("topics"), topicName(id), l.length ? CREDIT : "")}<main class="screen topics">${l.length ? `<ul class="shelf wrap">${l.map(r => `<li><button class="film" data-do="go" data-v="${esc(r.v.id)}">${thumb(r.v)}<span class="film__name">${esc(r.v.ko)}</span><span class="film__tag">${r.tooHard ? "조금 어려워요" : r.ago !== null ? "본 영상" : mmss(r.v.sec)}</span></button></li>`).join("")}</ul>`
    : '<div class="lobby__in"><p class="title">아직 영상이 없어요</p><button class="btn" data-do="topics">다른 것 고르기</button></div>'}</main>`, {
    go: v => watch(v, { chosen: { t: id }, back: () => topics(id) }),
  }, "topics");
}

/* ───────── 영상 보기 ───────── */
let player = null, timer = 0, playToken = 0, keepPos = null;
function stopPlayer() {
  if (keepPos) { keepPos(); keepPos = null; }
  playToken++; clearInterval(timer);
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  if (player) { try { player.destroy(); } catch (e) {} player = null; }
}
// 화면이 꺼지거나 다른 앱으로 가면 자리를 적고 영상을 멈춘다. 돌아오면 이어서 나온다
let napped = false;
const playing = () => { try { return !!player && player.getPlayerState() === 1; } catch (e) { return false; } };
addEventListener("pagehide", () => keepPos && keepPos());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { if (keepPos) keepPos(); napped = playing(); if (napped) player.pauseVideo(); }
  else if (napped) { napped = false; if (player && player.playVideo) player.playVideo(); }
});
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
function cannotPlay(v, o) {
  const gone = /^(2|100|101|150)$/.test(window.ytErr); // 지워졌거나 다른 곳에서 틀 수 없게 바뀐 영상. 그 밖의 오류는 오늘만 다른 것을 권한다
  if (gone) S.bad = { ...S.bad, [v.id]: day() }; else if (!o.back) { const k = kid(), old = k.pass && k.pass.d === day() ? k.pass.ids : []; k.pass = { d: day(), ids: [...new Set([...old, v.id])] }; }
  save();
  show(`<main class="screen lobby"><div class="lobby__in"><h1 class="title">이 영상을 열 수 없어요</h1>
    <p class="lead">${location.protocol === "file:" ? "파일을 바로 열면 유튜브가 나오지 않아요. 같은 폴더의 '영어극장 시작.bat'으로 열어 주세요." : "인터넷 연결을 확인하거나 다른 영상을 골라 주세요. 유튜브에서 지워진 영상일 수도 있어요."}${window.ytErr ? ` (유튜브 오류 번호 ${+window.ytErr})` : ""}</p>
    <div class="acts"><button class="btn btn--soft" data-do="out">${o.back ? "돌아가기" : "다른 영상 고르기"}</button><button class="btn" data-do="retry">다시 열기</button></div></div></main>`,
    { retry: () => watch(v.id, { ...o, met: true }), out: () => (o.back ? o.back() : home()) }, "lobby");
}
// 유튜브가 기기 설정대로 자막을 켜는 일이 있어 시작할 때마다 끈다
function noCaptions(p) {
  for (const m of ["captions", "cc"]) { try { p.setOption(m, "track", {}); } catch (e) {} try { p.unloadModule(m); } catch (e) {} }
}
let focusNow = null; // 지금 보는 영상. ws: 찾을 단어, chosen: 아이가 고른 까닭, f: 본 만큼, log: 다 보고 적어 둔 기록, told: 셈에 넣었나
const focusOf = v => Fit.wordsFor(kid(), v, nowOf(kid()));
/* o.clip: 그 말이 나온 장면만(초) 다시 보기, 끝나면 o.back으로
   o.peek: 엄마 아빠가 미리 보는 것이라 아이의 기록에 남기지 않는다
   o.met: 낱말을 이미 만났다, o.chosen: 아이가 직접 골랐다({ t: 고른 주제 } 또는 { m: 그때 첫 자리에 있던 영상 }) */
async function watch(id, o = {}) {
  const v = video(id); if (!v) return o.back ? o.back() : home();
  const clip = o.clip !== undefined, kept = !clip && !o.peek, k = kid(), old = kept ? posOf(k, v.id) : null, out = () => (kept ? home() : o.back());
  if (kept) {
    if (!focusNow || focusNow.id !== v.id || !o.met) focusNow = { id: v.id, ws: focusOf(v), chosen: o.chosen || (old && old.c) || 0 };
    if (!old && !o.met) return meet(v, focusNow.ws, o);
  }
  const look = kept ? focusNow.ws : [];
  show(`<main class="screen watch"><div class="player"><p>영상을 불러오고 있어요</p><div id="yt"></div></div>
    <progress class="progress" id="bar" value="0" max="100" aria-label="영상 진행"></progress>
    <div class="watch__strip"><div class="watch__side"><button class="btn btn--soft watch__stop" data-do="leave">${kept ? "그만 보기" : "돌아가기"}</button><h1 class="watch__title">${esc(v.ko)}</h1>${look.length ? '<p class="watch__hint">들리면 눌러요</p>' : ""}</div>
      <ul class="row row--named">${look.map((w, n) => seat(w, "", `data-do="found" data-v="${n}" aria-pressed="false"`)).join("")}</ul>
      <div class="watch__side">${old && old.t > 20 ? '<button class="quiet" data-do="first">처음부터</button>' : ""}${kept ? '<button class="btn btn--soft watch__play" id="go" data-do="quiz">단어 놀이 하기</button>' : ""}</div></div></main>`, {
    leave: out, quiz: () => finish(),
    found: (n, b) => { b.setAttribute("aria-pressed", "true"); b.parentNode.classList.add("is-remembered"); },
    first: (_, b) => { if (player && player.seekTo) { player.seekTo(0, true); player.playVideo(); b.remove(); } },
  }, "watch");
  const my = playToken, seen = unpack(old && old.s), here = new Set(), now = focusNow; let total = v.sec || 0, at = old ? old.t : 0, saved = 0, moved = false;
  // 끝까지 가면 저절로 다음으로. 단추를 먼저 눌러도 된다(유튜브 규칙: 시청을 대가로 삼지 않기)
  const back2 = () => { const p = posOf(k, v.id); if (p && p.x) { for (const q of ["x", "felt", "fl"]) delete p[q]; p.i = Date.now(); } }; // 넘어갔던 영상으로 정말 돌아왔다
  const finish = end => {
    if (!kept) return o.back();
    back2(); const f = total ? Math.min(1, seen.size / total) : end ? 1 : 0, p = posOf(k, v.id) || {};
    Object.assign(now, { f, again: daysOf(k, v.id) > 0, told: !!p.felt });
    if (end || f >= 0.9) { // 다 본 영상은 바로 적는다. 그 뒤에 앱을 꺼도 다시 "이어서 보기"로 나오지 않고, 만난 말도 남는다
      keepPos = null; if (f >= 0.25) settle(k, v.id);
      now.log = jot(k, v, f, { fl: p.fl, left: f < 0.5 }); if (!now.told) k.ask = { v: v.id, f, c: now.chosen, again: now.again };
      const mem = memOf(k); for (const w of now.ws) if (!mem[w.w]) meetNew(w);
      save();
    }
    if (now.told || f < 0.3) after(v); else feel(v, f);
  };
  if (location.protocol === "file:") return cannotPlay(v, o);
  window.ytErr = 0;
  try { await loadApi(); } catch (e) { if (my === playToken) cannotPlay(v, o); return; }
  if (my !== playToken) return;
  if (kept) keepPos = () => {
    const more = here.size; if (more < 5) return; // 이번에 본 초. 처음부터 다시 보는 것도 센다
    k.pos = k.pos || {}; const p = k.pos[v.id] = { ...posOf(k, v.id), t: Math.floor(at), s: pack(seen), n: Math.round(total), i: Date.now(), ...(now.chosen && { c: now.chosen }) };
    const most = lenOf(v, p) > 0 && partOf(v, p) >= 0.9;
    if (!moved && (most || more >= 30 || (total && more / total >= 0.25))) { moved = true; back2(); settle(k, v.id); } // 새 영상을 정말 보기 시작했을 때에야 보던 영상에서 넘어간 것으로 친다
    if (most) for (const w of now.ws) if (!memOf(k)[w.w]) meetNew(w); // 끝나기 조금 전에 나가도 다 본 것이라 만난 말이 남는다
    save();
  };
  let quiet = false, shown = false; // 자막은 한 번만 끈다. 그 뒤에 아이나 부모가 직접 켜는 것은 그대로 둔다
  const start = clip ? Math.max(0, o.clip - 2) : old ? Math.max(0, old.t - 3) : 0; // 3초 앞에서 이어 준다
  player = new YT.Player("yt", {
    videoId: v.id, host: "https://www.youtube-nocookie.com", // 시청 기록을 맞춤 추천에 쓰지 않는 재생기
    playerVars: { rel: 0, playsinline: 1, autoplay: 1, hl: "ko", start, origin: location.origin },
    events: {
      onReady: e => { if (my === playToken) { total = e.target.getDuration() || total; e.target.playVideo(); } },
      onError: e => { window.ytErr = e.data; if (my === playToken) cannotPlay(v, o); },
      onApiChange: e => { if (my === playToken && !quiet) { quiet = true; noCaptions(e.target); } },
      onStateChange: e => {
        if (my === playToken && e.data === 1 && !shown) { shown = true; if (S.bad && S.bad[v.id]) { delete S.bad[v.id]; save(); } for (const t of [0, 1200, 3500]) setTimeout(() => { if (my === playToken) noCaptions(e.target); }, t); } // 늦게 켜지는 기기도 있다
        if (my === playToken && e.data === YT.PlayerState.ENDED) finish(true);
      },
    },
  });
  let last = start;
  timer = setInterval(() => {
    if (!player || !player.getPlayerState || player.getPlayerState() !== 1) return;
    const pos = player.getCurrentTime(); total = total || player.getDuration();
    if (total) $("#bar").value = pos / total * 100;
    if (clip) { if (pos > start + 14) o.back(); return; }
    // 실제로 지나간 초만 센다. 같은 곳을 되풀이하거나 건너뛴 곳은 치지 않는다.
    for (let t = pos >= last && pos - last < 4 ? last : pos; t <= pos; t++) { seen.add(Math.floor(t)); here.add(Math.floor(t)); }
    seen.add(Math.floor(pos)); here.add(Math.floor(pos)); last = at = pos;
    if (keepPos && Date.now() - saved > 5000) { saved = Date.now(); keepPos(); } // 갑자기 꺼져도 자리가 남게
    if (total && seen.size >= total * 0.7 && $("#go")) $("#go").classList.remove("btn--soft"); // 거의 다 보면 단추가 도드라진다
    const all = player.getDuration(); if (all > 0 && all - pos < 0.7) finish(true); // 끝났다는 신호가 안 오는 기기도 있다
  }, 500);
}

// 영상 전에 낱말을 그림과 소리로 먼저 만난다. 다 들려주면 저절로 영상이 시작된다.
function meet(v, ws, o) {
  const go = () => watch(v.id, { ...o, met: true });
  show(`${headLine(back())}<main class="screen lobby"><div class="lobby__in"><h1 class="title">먼저 들어 봐!</h1>
    <ol class="trio n${ws.length}${ws.some(w => run(w.w) > 7) ? " is-long" : ""}" style="--len:${run(...ws.map(w => w.w))}">${ws.map((w, n) => `<li>${pick(w, `data-do="hear" data-v="${n}"`)}</li>`).join("")}</ol>
    <button class="btn" data-do="go">영상 보기</button></div></main>`, { go, hear: n => { calm(); mark(+n); say(ws[n].w); } }, "lobby");
  const mark = i => $$(".trio .pick").forEach((b, n) => b.classList.toggle("is-now", n === i));
  let i = 0;
  const step = () => { mark(i); if (i === ws.length) return go(); say(ws[i++].w); soon(step, 2300); };
  soon(step, 700);
}

/* ───────── 영상 어땠어? ───────── 한 번 누르면 다음 영상이 더 잘 맞는다. 안 눌러도 된다 */
function feel(v, f) {
  const k = kid(), now = focusNow;
  const go = x => {
    delete k.ask; tell(k, v, { f, feel: x, c: now.chosen, again: now.again }); now.told = true;
    const q = now.log || posOf(k, v.id); if (q) { q.fl = x; if (!now.log) q.felt = 1; } save(); after(v);
  };
  show(`<main class="screen lobby"><div class="lobby__in"><h1 class="title">영상 어땠어?</h1>
    <ul class="trio n3">${[["fun", "😄", "재미있어"], ["hard", "🤔", "어려워"], ["dull", "🥱", "심심해"]].map(([d, e, t]) => `<li><button class="pick" data-do="feel" data-v="${d}"><span class="pick__pic" aria-hidden="true">${e}</span><span class="pick__ko">${t}</span></button></li>`).join("")}</ul>
    <button class="quiet" data-do="feel" data-v="">건너뛰기</button></div></main>`, { feel: go }, "lobby");
  if (needsVoice()) say("", null, "영상 어땠어? 재미있어? 어려워? 심심해?");
}
function after(v) {
  if (v.lv || !v.say) return videoQuiz(v);
  speak(v.ko, sentences(v), c => videoQuiz(v, c));
}

/* ───────── 본 뒤 ───────── */
function result(v, ws, old, got, spoke) {
  const k = kid(), now = focusNow && focusNow.id === v.id ? focusNow : {}, f = now.f === undefined ? 1 : now.f, n = ws.filter(w => got.has(w.w)).length, s = ws.filter(w => got.get(w.w)).length;
  if (!now.told) { delete k.ask; tell(k, v, { f, c: now.chosen, again: now.again }); }
  let h = now.log; if (h && !k.hist.includes(h)) h = k.hist.filter(x => x.v === v.id && x.d === h.d).pop() || (k.hist.push(h), h); // 다른 창이 그사이 적었으면 그 줄을 이어 쓴다
  h = h || jot(k, v, f, { fl: (posOf(k, v.id) || {}).fl });
  Fit.recalled(k, s, n, !h.fl && f >= 0.9 && v.d > Fit.comfort(k) - 5);
  delete h.left; Object.assign(h, { s: [...got.values()].filter(Boolean).length, n: got.size, sp: spoke || 0 }); // 단어 놀이까지 했으면 다 본 것
  k.lv = Fit.zone(Fit.comfort(k)); focusNow = null; save();
  resultScreen(v, ws, old, true, got);
}
const five = n => `<span class="five" role="img" aria-label="${REPEAT}일 중 ${Math.min(n, REPEAT)}일 봤어요">${Array.from({ length: REPEAT }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
// go: 잠시 뒤 다음 영상으로 저절로 넘어간다. 화면을 만지면 멈춘다.
function resultScreen(v, ws, old, go, got = new Map()) {
  const k = kid(), t = day(), c = chooseFor(k), seen = r => r.v.id === v.id || k.hist.some(h => h.v === r.v.id && h.d === t);
  const nx = [c.main, ...c.side, ...(c.list || [])].filter(Boolean).find(r => !seen(r)), n = daysOf(k, v.id); // 오늘 안 본 영상
  show(`${headLine(back("home", "처음으로"), "오늘 만난 말", `<div class="acts"><button class="btn btn--soft" data-do="speak">따라 말하기</button><button class="btn btn--soft" data-do="again">한 번 더</button></div>`)}
  <main class="screen result">${audience([...ws, ...old].slice(0, 6), w => sitNow(w, got))}
    ${!v.lv && v.say && (n >= REPEAT || Fit.loops(k, v, n > 1 ? 4 : 0)) ? `<p class="lead days">${five(n)}${n < REPEAT ? "내일 또 같이 봐요" : "5일을 다 채웠어요"}</p>` : ""}
    ${nx ? `<div class="next wrap"><button class="next__film" data-do="nextv" tabindex="-1" aria-hidden="true">${thumb(nx.v)}</button><div><h2 class="next__name">${esc(nx.v.ko)}</h2><button class="btn" data-do="nextv">다음 영상 보기</button><p class="credit" id="cd">영상 출처: YouTube</p></div></div>` : ""}</main>`, {
    again: () => runQuiz({ list: shuffle(ws).map(w => ({ w, pool: v.words })), again: true, done: () => resultScreen(v, ws, old, true, got) }),
    speak: () => speak(v.ko, sentences(v, ws), c2 => { const h = k.hist[k.hist.length - 1]; if (h && h.v === v.id) h.sp = (h.sp || 0) + c2; save(); resultScreen(v, ws, old, true, got); }),
    nextv: () => watch(nx.v.id),
  }, "result");
  if (!go || !nx || !autoNext()) return;
  const my = playToken; let left = 8;
  const stop = () => { clearInterval(tk); removeEventListener("pointerdown", stop); document.removeEventListener("visibilitychange", stop); if (my === playToken) $("#cd").textContent = "영상 출처: YouTube"; };
  const tick = () => { if (my !== playToken) return stop(); if (left <= 0) { stop(); return watch(nx.v.id); } $("#cd").textContent = `${left--}초 뒤에 나와요. 화면을 누르면 멈춰요. 영상 출처: YouTube`; };
  const tk = setInterval(tick, 1000); tick();
  addEventListener("pointerdown", stop); document.addEventListener("visibilitychange", stop);
}
const autoNext = () => (S.auto === undefined ? !window.STORE : S.auto); // 스토어 판은 부모가 켜야 저절로 넘어간다
const outLink = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
const TERMS = "https://www.youtube.com/t/terms", GPRIV = "https://policies.google.com/privacy", GPERM = "https://security.google.com/settings/security/permissions";

if (S.cur >= S.kids.length) S.cur = 0;
window.addEventListener("DOMContentLoaded", () => home()); // 다른 파일까지 읽은 뒤에

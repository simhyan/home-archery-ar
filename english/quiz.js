"use strict";
/* ───────── 문제 만들기 ───────── */
const KINDS = ["listenPic", "ox", "listenKo", "word2ko", "pic2word", "listenWord", "ko2word", "listenSent", "blank", "letter", "spell", "order"];
const READS = /^(pic2word|listenWord|ko2word|blank|listenSent|word2ko|letter|spell|order)$/; // 영어 글자를 읽어야 풀 수 있는 것
const TELL = { listenPic: "잘 듣고 그림을 골라요", listenKo: "잘 듣고 뜻을 골라요", pic2word: "그림에 맞는 말을 골라요", word2ko: "무슨 뜻일까요?", ko2word: "영어로 무엇일까요?", blank: "빈칸에 들어갈 말을 골라요",
  spell: "글자를 차례로 눌러요", listenWord: "잘 듣고 영어를 골라요", listenSent: "문장에서 들린 말을 골라요", letter: "빠진 글자를 골라요", ox: "맞으면 ○, 틀리면 ✕", order: "차례대로 눌러 문장을 만들어요", match: "같은 것끼리 이어요" };
function others(w, pool, ok, many) {
  const out = [];
  const near = shuffle(pool), far = shuffle(allWords());
  for (const c of near.concat(far)) {
    if (out.length === many) break;
    if (c.w === w.w || alike(c, w) || (c.pic && c.pic === w.pic) || !ok(c)) continue;
    if (out.some(o => o.w === c.w || alike(o, c) || (o.pic && o.pic === c.pic))) continue;
    out.push(c);
  }
  return out;
}
// 뜻이나 그림이 같은 말은 한 문제에 함께 내지 않는다
const apart = (ws, n) => { const out = []; for (const w of ws) if (out.length < n && !out.some(o => alike(o, w) || (o.pic && o.pic === w.pic))) out.push(w); return out; };
const plain = w => /^[a-z]{3,9}$/.test(w.w);
const sentence = w => (w.ex ? w.ex.replace("___", w.w) : "");
const parts = w => sentence(w).split(" ");
const canOrder = w => !!w.ex && parts(w).length >= 3 && parts(w).length <= 7;
const inText = (t, x) => new RegExp(`(^|[^a-z])${x.replace(/[^a-z ]/gi, ".")}`, "i").test(t);
const canAsk = (w, q) => (!/pic/i.test(q) || !!w.pic) && (!/^(blank|listenSent)$/.test(q) || !!w.ex) && (q !== "order" || canOrder(w)) && (!/^(spell|letter)$/.test(q) || plain(w)) && (!/^listen/.test(q) || canSpeak());
const QUIET = { listenPic: "pic2word", listenKo: "word2ko", listenWord: "ko2word", listenSent: "blank" }; // 소리가 안 나는 기기에서는 글자 문제로
function makeQ(w, kind, pool, many = 4) {
  if (!canAsk(w, kind)) kind = [QUIET[kind], "listenKo", "word2ko"].find(q => q && canAsk(w, q));
  const q = { w, kind, pool };
  if (kind === "spell" || kind === "order") {
    q.answer = kind === "spell" ? [...w.w] : parts(w);
    let t, n = 0; do t = shuffle(q.answer); while (t.join(" ") === q.answer.join(" ") && n++ < 20);
    q.tiles = t; q.opts = [];
  } else if (kind === "letter") {
    q.at = Math.floor(Math.random() * w.w.length); q.right = w.w[q.at];
    const like = /[aeiou]/.test(q.right) ? "aeiou" : "bcdfghklmnprstw"; // 모음 자리에는 모음끼리, 자음 자리에는 자음끼리
    q.opts = shuffle([q.right, ...shuffle([...like].filter(c => c !== q.right)).slice(0, many - 1)]);
  } else if (kind === "ox") {
    q.right = Math.random() < 0.5; q.shown = q.right ? w : others(w, pool, c => !w.pic || !!c.pic, 1)[0]; q.opts = [true, false];
  } else {
    q.right = w;
    q.opts = shuffle([w, ...others(w, pool, kind === "listenPic" ? c => !!c.pic : kind === "listenSent" ? c => !inText(sentence(w), c.w) : () => true, many - 1)]);
  }
  return q;
}
const guessOf = q => (q.kind === "ox" ? 0.5 : q.opts.length ? 1 / q.opts.length : 0);
// 아이가 그 말을 얼마나 익혔는지, 글자를 얼마나 읽는지에 맞춰 문제 종류를 고른다
function fitQ({ w, pool, probe }, lately, miss, used = new Map()) {
  const k = kid(), t = day(), many = Fit.options(k, t), had = memOf(k)[w.w], m = had && had.a === t ? null : had, wait = m ? Math.max(0, GAPS[m.b] + Fit.daysApart(m.d, t)) : 0; // 오늘 처음 만난 말은 아직 외운 말이 아니다
  const can = KINDS.filter(q => canAsk(w, q) && (Fit.hangul(k, t) >= 0.5 || /^(listenPic|ox)$/.test(q))), other = can.filter(q => !(used.get(w.w) || []).includes(q)); // 같은 말을 또 물을 때는 다른 방법으로
  const kind = probe ? (w.pic ? "listenPic" : "listenKo") : Fit.kindFor(k, other.length ? other : can, Fit.recall(m ? m.b : undefined, wait, GAPS), { today: t, lately, miss, guess: 1 / many });
  lately.unshift(kind); used.set(w.w, [...(used.get(w.w) || []), kind]);
  return Object.assign(makeQ(w, kind, pool, many), { probe });
}
// 짝 맞추기: 왼쪽 단어 셋, 오른쪽 뜻 넷(하나는 남는 뜻)
const makeMatch = (ws, pool, pics) => {
  const more = others(ws[0], pool, c => !ws.some(w => w.w === c.w || w.ko === c.ko || (w.pic && w.pic === c.pic)) && (!pics || !!c.pic), 1)[0];
  return { kind: "match", w: ws[0], ws, pics: ws.every(w => w.pic) && more && !!more.pic && (pics || Math.random() < 0.5), right: shuffle(more ? [...ws, more] : ws) };
};

const PILE = 12; // 다시 만날 말이 이보다 많으면 밀린 것이다
// 새 단어를 떠올리고, 예전 단어를 몇 개 만난 뒤, 새 단어를 한 번 더 떠올린다. 사이가 떨어져야 더 잘 남는다.
function videoQuiz(v, spoke) {
  const k = kid(), t = day(), small = Fit.young(k, t), x = nowOf(k), ws = focusNow && focusNow.id === v.id ? focusNow.ws : focusOf(v);
  const old = dueWords(k).filter(w => !ws.some(o => o.w === w.w)).slice(0, (small ? 2 : 3) + (dueWords(k).length > PILE ? 2 : 0)); // 밀렸으면 두 개 더
  const probe = Fit.surprise(k, allWords().filter(w => !v.words.some(o => o.w === w.w) && !old.some(o => o.w === w.w)), x); // 방금 들은 말은 묻지 않는다
  const near = nearWords(k), list = [...shuffle(ws).map(w => ({ w, pool: v.words })), ...old.map(w => ({ w, pool: near })), ...(probe ? [{ w: probe, pool: near, probe: true }] : [])];
  const trio = apart(shuffle([...ws, ...old]), 3), reads = Fit.reading(k, t) >= 0.45;
  if (probe) k.asked = [probe.w, ...(k.asked || [])].slice(0, 40);
  runQuiz({ list, tail: reads && trio.length === 3 ? [makeMatch(trio, v.words)] : shuffle(ws).map(w => ({ w, pool: v.words })), done: got => result(v, ws, old, got, spoke) });
}
// 지금 아이에게 가까운 수준의 낱말. 보기를 만들고 놀이를 채우는 데 쓴다
const nearWords = k => { const c = Fit.comfort(k); return onShelf().slice().sort((a, b) => Math.abs(a.d - c) - Math.abs(b.d - c)).slice(0, 14).flatMap(v => v.words); };
function review() {
  const k = kid(), words = dueWords(k).slice(0, ONLY), near = nearWords(k); if (!words.length) return home();
  runQuiz({ list: words.map(w => ({ w, pool: near })), done: got => {
    const left = dueWords(k).length;
    show(`${headLine(back("home", "처음으로"), "다시 만난 말")}<main class="screen result">${audience(words, w => sitNow(w, got))}
      <div class="foot">${left ? '<button class="btn btn--soft" data-do="more">더 만나기</button>' : ""}<button class="btn" data-do="home">영상 보러 가기</button></div></main>`, { more: () => review() }, "result");
  } });
}

/* ───────── 문제 보여 주기 ───────── */
const pause = w => w.ex.replace("___", " ... ").trim(); // 빈칸에서는 잠깐 쉬어 읽는다
const voiceOf = q => (q.kind === "listenSent" ? sentence(q.w) : q.kind === "blank" ? pause(q.w) : q.w.w);
const hear = (t, cls = "big") => `<button class="${cls}" style="--len:${run(t)}" lang="en" data-do="say" data-v="${esc(t)}">${esc(t)}${icon("sound")}</button>`;
function thingOf(q) {
  const w = q.w, ko = `<p class="big">${w.pic ? `<span class="emoji">${w.pic}</span> ` : ""}${esc(w.ko)}</p>`;
  return /^listen/.test(q.kind) ? `<button class="btn btn--sound" data-do="say" data-v="${esc(voiceOf(q))}">${icon("sound")}다시 듣기</button>`
    : q.kind === "pic2word" ? `<span class="thing" role="img" aria-label="${esc(w.ko)}">${w.pic}</span>`
    : q.kind === "word2ko" ? hear(w.w)
    : q.kind === "blank" ? `<button class="sentence" lang="en" data-do="say" data-v="${esc(pause(w))}">${esc(w.ex).replace("___", '<span class="gap">&nbsp;</span>')}${canSpeak() ? ` ${icon("sound")}` : ""}</button><p class="lead">${esc(w.exKo)}</p>`
    : q.kind === "letter" ? `<p class="big" lang="en">${[...w.w].map((c, n) => (n === q.at ? '<span class="gap one">&nbsp;</span>' : c)).join("")}</p><p class="lead">${w.pic} ${esc(w.ko)}</p>`
    : q.kind === "ox" ? `<div class="duo">${q.shown.pic && w.pic ? `<span class="thing" role="img" aria-label="${esc(q.shown.ko)}">${q.shown.pic}</span>` : `<p class="big">${esc(q.shown.ko)}</p>`}${hear(w.w)}</div>`
    : q.kind === "order" ? `<p class="big mid">${esc(w.exKo)}</p>` : ko;
}
function bodyOf(q) {
  if (q.kind === "listenPic") return `<ul class="picks n${q.opts.length}">${q.opts.map((o, n) => `<li><button class="pick" data-do="choose" data-v="${n}" aria-label="그림 ${n + 1}"><span class="pick__pic" aria-hidden="true">${o.pic}</span></button></li>`).join("")}</ul>`;
  if (q.kind === "ox") return `<ul class="picks n2 ox">${[["yes", "맞아요"], ["no", "틀려요"]].map(([i, t], n) => `<li><button class="pick" data-do="choose" data-v="${n}" aria-label="${t}"><span class="pick__pic">${icon(i)}</span></button></li>`).join("")}</ul>`;
  if (q.tiles) return `<div class="build">${q.kind === "order" ? '<button class="slots line" lang="en" data-do="undo" aria-label="마지막 말 지우기"></button>' : `<button class="slots" lang="en" data-do="undo" aria-label="마지막 글자 지우기">${q.answer.map(() => "<i></i>").join("")}</button>`}
    <div class="tiles">${q.tiles.map((c, n) => `<button class="tile" lang="en" data-do="tile" data-v="${n}">${esc(c)}</button>`).join("")}</div></div>`;
  const ko = /^(listenKo|word2ko)$/.test(q.kind), long = q.kind === "letter" ? 1 : run(...q.opts.map(o => (ko ? o.ko : o.w)));
  return `<ul class="texts n${q.opts.length}${q.kind === "letter" ? " letters" : ""}" style="--len:${long}">${q.opts.map((o, n) => `<li><button class="text" data-do="choose" data-v="${n}"${ko ? "" : ' lang="en"'}>${esc(q.kind === "letter" ? o : ko ? o.ko : o.w)}</button></li>`).join("")}</ul>`;
}
const seatRow = (sat, all, now) => `<ol class="row row--quiz${all > 6 ? " is-many" : ""}" style="--n:${all}" aria-label="${all}자리 가운데 ${sat.length}자리">${Array.from({ length: all }, (_, n) => (n < sat.length ? `<li class="seat ${sat[n].cls}"><span class="seat__in">${guest(sat[n].w)}<span class="seat__cushion"></span></span></li>` : `<li class="seat ${n === sat.length && now ? "is-now" : "is-empty"}"><span class="seat__in"><span class="seat__cushion"></span></span></li>`)).join("")}</ol>`;
const quizScreen = (q, foot, head = "") => `${headLine(back("home", "그만하기"), head, /^listen/.test(q.kind) ? '<button class="quiet" data-do="mute">소리가 안 들려요</button>' : "")}
  <main class="screen quiz"><div class="quiz__in"><div class="quiz__ask"><${head ? "h2" : "h1"} class="title">${TELL[q.kind]}</${head ? "h2" : "h1"}>${thingOf(q)}</div>${bodyOf(q)}</div>${foot}</main>`;
// 손님이 고른 자리에서 객석으로 걸어가 앉는다
function sit(w, cls, from) {
  const s = $(".row--quiz .is-now"); if (!s) return;
  s.classList.replace("is-now", cls || "is-new"); s.firstElementChild.insertAdjacentHTML("afterbegin", guest(w));
  const g = s.querySelector(".seat__guest"); if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches || !g.animate) return;
  const to = g.getBoundingClientRect(), z = Math.min(8, from.height / to.height || 1);
  g.animate([{ transform: `translate(${from.left + from.width / 2 - to.left - to.width / 2}px,${from.top + from.height / 2 - to.top - to.height / 2}px) scale(${z})` }, { transform: "none" }], { duration: 650, easing: "cubic-bezier(.5,0,.2,1)" });
}
// 맞혔을 때 나는 짧은 두 음
let bell = null;
function ding() {
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; bell = bell || new C(); bell.resume();
    for (const [f, wait] of [[784, 0], [1175, 0.11]]) {
      const o = bell.createOscillator(), g = bell.createGain(), at = bell.currentTime + wait; o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.16, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, at + 0.42);
      o.connect(g); g.connect(bell.destination); o.start(at); o.stop(at + 0.45);
    }
  } catch (e) {}
}
// 처음에 낱말을 들려줄 때: 맞고 틀림을 말하지 않고 다음으로 간다
let told = "";
function askOne(q, o) {
  let over = false;
  show(quizScreen(q, `<div class="quiz__more"><button class="quiet" data-do="dunno">모르겠어요</button></div>${seatRow(o.seats.map(w => ({ w, cls: "" })), o.seats.length + o.empty, true)}`), {
    choose: (n, b) => end(q.opts[n] === q.right, b), dunno: () => end(null), home: () => (tested(kid()) ? home() : beforeTest()),
    mute: () => { if (over || !QUIET[q.kind]) return; q.kind = QUIET[q.kind]; askOne(q, o); }, // 답한 뒤에 늦게 온 소리 오류는 듣지 않는다
  }, "quiz");
  const born = performance.now();
  const end = (ok, b) => { if (over) return; over = true; const ms = performance.now() - born; sit(q.w, "", b && b.getBoundingClientRect()); soon(() => o.answer(ok, ms), 750); };
  if (/^listen/.test(q.kind)) say(voiceOf(q), acts.mute, o.first && needsVoice() ? TELL[q.kind] : null);
}

/* ───────── 문제 풀기 ─────────
   list: 처음 묻는 말(자리가 하나씩 있다), tail: 끝에 한 번 더. 틀려도 틀렸다고 하지 않고, 고른 것이 흐려지면 한 번 더 고른다. */
function runQuiz({ list, tail = [], done, game, again, title = "" }) {
  const k = kid(), t = day(), many = Fit.options(k, t), got = new Map(), used = new Map(), sat = [], lately = [], line = [...list, ...tail], seats = list.length;
  let i = 0, miss = 0;
  const once = q => { if (!line.slice(seats + tail.length).some(x => x.w.w === q.w.w)) line.push(makeQ(q.w, q.w.pic ? "listenPic" : Fit.hangul(k, t) < 0.5 ? "ox" : "listenKo", q.pool || nearWords(k), many)); }; // 끝에 한 번만 더
  function note(q, ok, ms) { // 처음 답만 기억에 남긴다
    const w = q.w, m = memOf(k)[w.w], hasty = ms < Fit.HASTY; if (got.has(w.w) || q.seen) return; q.seen = true; miss = ok ? 0 : miss + 1;
    if (q.probe) { if (!hasty) Fit.learn(k.fit, Fit.wordLevel(w.w, Fit.comfort(k)), ok, guessOf(q), 4); if (dueWords(k).length <= PILE) meetNew(w, ok && !hasty ? 2 : 0); return save(); } // 밀렸을 때는 깜짝 낱말까지 쌓지 않는다
    got.set(w.w, ok); if (again) return;
    if (m && m.b && READS.test(q.kind) && !hasty) Fit.readAnswer(k, ok, guessOf(q), t);
    if ((!game || m) && !(hasty && m)) remember(w, ok);
  }
  const next = () => { calm(); if (++i >= line.length) return done(got); draw(); };
  function draw() {
    if (miss >= 2 && i < seats) { // 두 번 이어 막히면 잘 아는 말부터 만난다
      const sure = x => { const m = memOf(k)[x.w.w]; return x.probe ? -1 : m && m.a !== t ? m.b : 1; }; let j = i; for (let n = i; n < seats; n++) if (sure(line[n]) > sure(line[j])) j = n; [line[i], line[j]] = [line[j], line[i]];
    }
    const q = line[i] = line[i].kind ? line[i] : fitQ(line[i], lately, miss, used), w = q.w, first = i < seats;
    if (q.kind === "match") return drawMatch(q);
    show(quizScreen(q, seatRow(sat, seats, first), title), { choose, tile, undo, next, mute: () => mute() }, "quiz");
    const mute = () => { if (locked || !QUIET[q.kind]) return; q.kind = [QUIET[q.kind], "word2ko"].find(x => canAsk(w, x)); draw(); };
    const listen = /^listen/.test(q.kind), born = performance.now(); let typed = [], locked = false, tries = q.seen ? 1 : 0; // 한 번 골라 본 뒤에 소리를 끄고 다시 그린 문제는 두 번째다
    const mean = q.kind === "ox" && !(q.shown.pic && w.pic) && needsVoice() ? means(q.shown.ko)[0] : ""; // 그림이 없는 뜻은 한글을 못 읽는 아이에게 읽어 준다
    if (mean) acts.say = x => say(x, null, "", mean);
    if (listen || /^(ox|blank)$/.test(q.kind)) say(voiceOf(q), mute, needsVoice() && told !== q.kind ? TELL[q.kind] : null, mean); // 맞을까 틀릴까는 글자를 못 읽어도 풀 수 있게
    told = q.kind;
    function choose(n, b) {
      if (locked) return;
      const ok = q.opts[n] === q.right; if (!tries++) note(q, ok, performance.now() - born);
      if (ok) return end(tries === 1, b, true);
      b.disabled = true; b.classList.add("is-off");
      if (q.kind === "ox" || tries > 1 || q.opts.length - tries < 2) return end(false);
      if (listen) say(voiceOf(q));
    }
    function paint() {
      if ($(".line")) $(".line").textContent = typed.map(x => q.tiles[x]).join(" ");
      $$(".slots i").forEach((s, n) => { s.textContent = n < typed.length ? q.tiles[typed[n]] : ""; });
      $$(".tile").forEach((b, n) => { b.disabled = locked || typed.includes(n); });
    }
    function tile(n) {
      if (locked || typed.includes(+n)) return;
      typed.push(+n); paint(); if (typed.length < q.tiles.length) return;
      const ok = typed.map(x => q.tiles[x]).join(" ") === q.answer.join(" "); if (!tries++) note(q, ok, 9e3);
      if (ok || tries > 1) return end(ok && tries === 1, null, ok);
      $(".slots").classList.add("shake"); soon(() => { typed = []; if ($(".slots")) { $(".slots").classList.remove("shake"); paint(); } }, 700); // 한 번 더 맞춰 본다
    }
    function undo() { if (!locked) { typed.pop(); paint(); } }
    // 답을 보여 준다. 바로 떠올렸으면 잠시 뒤 저절로 다음으로 간다. found: 두 번째에라도 찾았다
    function end(ok, b, found) {
      if (locked) return; locked = true; calm();
      const from = b && b.getBoundingClientRect(), whole = /^(order|listenSent|blank)$/.test(q.kind), sc = ok || again ? null : sceneOf(w); // 생각이 안 나면 그 말이 나온 장면으로
      if (!ok && first) once(q);
      if (sc) acts.scene = () => watch(sc.vid, { clip: sc.t, back: next });
      acts.say = x => { calm(); say(x); }; // 한 번 더 듣는 동안에는 저절로 넘어가지 않는다
      $(".quiz__in").innerHTML = `<div class="answer${found ? " is-found" : ""}"><span class="pick__pic" aria-hidden="true">${face(w)}</span><div><h1 class="answer__say">${ok ? "맞았어요!" : found ? "찾았어요!" : "이 말이에요"}</h1><button class="answer__word" data-do="say" data-v="${esc(whole ? sentence(w) : w.w)}"><span class="pick__en" lang="en" style="--len:${run(w.w)}">${esc(w.w)}</span><span class="pick__ko">${esc(w.ko)}${icon("sound")}</span>${whole ? `<span class="lead" lang="en">${esc(sentence(w))}</span>` : ""}</button>
        <div class="acts">${sc ? '<button class="btn btn--soft" data-do="scene">영상에서 보기</button>' : ""}<button class="btn" data-do="next">다음</button></div></div></div>`; hush();
      if ($("[data-do=mute]")) $("[data-do=mute]").remove();
      if (first) { const cls = again || q.probe ? "" : ok ? "is-growing" : ""; sit(w, cls, from); sat.push({ w, cls }); }
      const here = $(".answer"), tell = () => here.isConnected && say(whole ? sentence(w) : w.w);
      if (found) { ding(); setTimeout(tell, 380); } else tell();
      $(".answer [data-do=next]").focus({ preventScroll: true });
      if (ok) soon(next, whole ? 4200 : 2600);
    }
  }
  // 짝 맞추기: 처음 골랐을 때 틀린 단어만 틀린 것으로 친다
  function drawMatch(q) {
    const wrong = new Set(), ok = new Set(); let on = null, held = null; // 고른 단어와 뜻
    show(`${headLine(back("home", "그만하기"), title)}<main class="screen quiz"><div class="quiz__in"><div class="quiz__ask"><${title ? "h2" : "h1"} class="title">${TELL.match}</${title ? "h2" : "h1"}></div>
      <div class="pairs"><ul style="--len:${run(...q.ws.map(w => w.w))}">${q.ws.map((w, n) => `<li><button class="text" lang="en" data-do="left" data-v="${n}" aria-pressed="false">${esc(w.w)}</button></li>`).join("")}</ul>
        <ul style="--len:${q.pics ? 1 : run(...q.right.map(w => w.ko))}">${q.right.map((w, n) => `<li><button class="text${q.pics ? " emoji" : ""}" data-do="right" data-v="${n}" aria-pressed="false"${q.pics ? ` aria-label="그림 ${n + 1}"` : ""}>${q.pics ? w.pic : esc(w.ko)}</button></li>`).join("")}</ul></div></div>${game ? "" : seatRow(sat, seats, false)}</main>`, {
      left: n => { on = +n; say(q.ws[on].w); press("left", on); if (held !== null) { n = held; held = null; press("right", null); join(n); } },
      right: n => { // 어느 쪽부터 눌러도 된다
        if (ok.size === q.ws.length) return; // 다 이은 뒤 남는 뜻을 누른 것
        if (on === null) { held = held === +n ? null : +n; press("right", held); } else join(+n);
      },
    }, "quiz");
    function press(side, at) { $$(`[data-do=${side}]`).forEach((b, m) => b.setAttribute("aria-pressed", m === at)); }
    function join(n) {
        const w = q.ws[on], l = $$("[data-do=left]")[on], b = $$("[data-do=right]")[n];
        if (q.right[n] !== w) { wrong.add(w); b.classList.add("shake"); setTimeout(() => b.classList.remove("shake"), 500); return say(w.w); }
        ok.add(w); ding(); for (const x of [b, l]) { x.disabled = true; x.classList.add("is-done"); } press("left", on = null);
        if (ok.size < q.ws.length) return;
        for (const x of q.ws) note({ w: x, kind: "match", opts: [1, 2, 3] }, !wrong.has(x), 9e3);
        soon(next, 900);
    }
    if (needsVoice()) say("", null, TELL.match);
  }
  draw();
}

/* ───────── 단어 놀이 ───────── 만난 말로 논다. 수준에는 영향을 주지 않는다. */
const bit = (t, cls = "") => `<i class="${cls}">${t}</i>`; // 놀이마다 그 놀이의 작은 모습을 보여 준다
const GAMES = [
  ["cards", bit(icon("star"), "back") + bit("🐱", "e front"), "카드 뒤집기", w => run(w.w) < 11], // 작은 카드에 들어가는 말만
  ["listen", icon("sound") + bit("🐶", "e"), "듣고 고르기", () => true],
  ["match", bit("cat") + bit("", "tie") + bit("🐱", "e"), "짝 맞추기", () => true],
  ["mix", icon("sound") + bit("a") + icon("yes"), "섞어서 풀기", () => true],
  ["letters", bit("c") + bit("a") + bit("", "gap"), "글자 맞추기", plain], ["order", bit("I") + bit("can") + bit("fly."), "문장 만들기", canOrder],
];
function gameWords(ok) {
  const k = kid(), pics = needsVoice(), have = new Set(), out = [];
  for (const list of [Object.entries(memOf(k)).map(([w, m]) => memWord(w, m)), nearWords(k), allWords()]) { // 만난 말이 적으면 가까운 수준의 말로 채운다
    if (out.length >= 8) break;
    for (const w of shuffle(list)) if (ok(w) && (!pics || w.pic) && !have.has(w.w) && !out.some(o => alike(o, w) || (o.pic && o.pic === w.pic))) { have.add(w.w); out.push(w); if (out.length === 24) break; }
  }
  return shuffle(out);
}
function games() {
  if (!kid()) return hello();
  show(`${bar("games")}<main class="screen topics"><h1 class="sr">단어 놀이</h1><ul class="topics__list games wrap">${GAMES.map(g => `<li><button class="pick" data-do="play" data-v="${g[0]}"><span class="mini mini--${g[0]}" lang="en" aria-hidden="true">${g[1]}</span><span class="pick__ko">${g[2]}</span></button></li>`).join("")}</ul></main>`, { play: id => play(id) }, "games");
}
function play(id) {
  const g = GAMES.find(x => x[0] === id), k = kid(), t = day(), all = gameWords(g[3]), many = Fit.options(k, t), reads = Fit.reading(k, t) >= 0.35;
  if (id === "cards") return cards(all.slice(0, Fit.young(k, t) ? 4 : 6));
  const words = all.slice(0, id === "match" ? 9 : id === "order" ? 5 : 8), kinds = { listen: reads ? ["listenPic", "listenWord", "listenKo", "listenSent"] : needsVoice() ? ["listenPic", "ox"] : ["listenPic", "listenKo"], letters: ["letter", "spell"], order: ["order"] }[id];
  const done = got => played(words.filter(w => got.get(w.w) === false), id);
  if (id === "match") return runQuiz({ title: g[2], list: [], tail: [0, 3, 6].filter(a => words.length >= a + 3).map(a => makeMatch(words.slice(a, a + 3), all, needsVoice())), game: true, done });
  runQuiz({ title: g[2], list: words.map((w, i) => (kinds ? makeQ(w, kinds[i % kinds.length], all, many) : { w, pool: all })), game: true, done });
}
const played = (miss, id) => show(`${headLine(back("games", "다른 놀이"))}<main class="screen lobby"><div class="lobby__in"><h1 class="title">다 했어요!</h1>
  ${miss.length ? `<p class="lead">한 번 더 들어 볼 말</p>${audience(miss.slice(0, 4))}` : '<span class="thing" aria-hidden="true">🎉</span>'}
  <div class="acts"><button class="btn btn--soft" data-do="home">처음으로</button><button class="btn" data-do="again">한 번 더</button></div></div></main>`, { again: () => play(id) }, "lobby");
function cards(ws) {
  const deck = shuffle(ws.flatMap(w => [{ w, en: true }, { w, en: false }])), found = new Set(); let open = [], busy = false;
  show(`${headLine(back("games", "그만하기"), "카드 뒤집기")}<main class="screen quiz"><div class="quiz__in"><ul class="deck n${deck.length}">${deck.map((c, n) => `<li><button class="flip" data-do="flip" data-v="${n}" aria-label="뒤집힌 카드 ${n + 1}">${icon("star")}</button></li>`).join("")}</ul></div></main>`, {
    flip: (n, b) => {
      const c = deck[n]; if (busy || found.has(c.w) || open.some(o => o.c === c)) return;
      b.classList.add("up"); b.innerHTML = c.en ? `<b lang="en" style="--len:${run(c.w.w)}">${esc(c.w.w)}</b>` : `${c.w.pic ? `<span class="emoji">${c.w.pic}</span>` : ""}<span>${esc(c.w.ko)}</span>`;
      b.setAttribute("aria-label", c.en ? c.w.w : c.w.ko); if (c.en) say(c.w.w);
      open.push({ c, b }); if (open.length < 2) return;
      const [x, y] = open; open = [];
      if (x.c.w === y.c.w) {
        found.add(x.c.w); ding(); x.b.classList.add("got"); y.b.classList.add("got");
        if (found.size === ws.length) { busy = true; const here = x.b; setTimeout(() => { if (here.isConnected) played([], "cards"); }, 1100); }
        return;
      }
      busy = true; setTimeout(() => { busy = false; for (const o of [x, y]) { o.b.classList.remove("up"); o.b.innerHTML = icon("star"); o.b.setAttribute("aria-label", `뒤집힌 카드 ${+o.b.dataset.v + 1}`); } }, 1300);
    },
  }, "quiz");
}

/* ───────── 듣고 따라 말하기 ─────────
   목소리는 이 기기 안에서만 들려주고 저장하거나 보내지 않는다. 발음을 채점하지도 않는다. */
const sentences = (v, first = []) => v.say
  ? v.say.map(([en, ko]) => ({ w: v.words.find(w => inText(en, w.w)) || { w: en, ko }, en, ko }))
  : [...first, ...shuffle(v.words.filter(w => !first.includes(w)))].slice(0, 4).map(w => ({ w, ...(w.ex ? { en: sentence(w), ko: w.exKo } : { en: w.w, ko: w.ko }) }));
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
  const mr = new MediaRecorder(stream), chunks = [], begin = Date.now();
  let loud = 0, lastLoud = 0, tick = 0;
  const free = () => { clearInterval(tick); stream.getTracks().forEach(t => t.stop()); ctx.close().catch(() => {}); };
  me.off = () => { mr.onstop = null; if (mr.state !== "inactive") mr.stop(); free(); };
  mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  mr.onstop = () => {
    free(); if (rec !== me) return; rec = null;
    recUrl = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType })); onEnd(recUrl, loud >= 3);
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
  let i = 0; const sat = [];
  const next = () => { calm(); i++; i < list.length ? draw() : done(sat.length); };
  function draw() {
    const p = list[i]; let said = false;
    show(`${headLine(back("quit", "건너뛰기"), "따라 말해 봐요")}
      <main class="screen quiz"><div class="quiz__in"><div class="quiz__ask"><span class="thing" aria-hidden="true">${face(p.w)}</span>${hear(p.en, "big say")}<p class="lead">${esc(p.ko)}</p></div><div id="mic" class="mic"></div></div>${seatRow(sat, list.length, true)}</main>`,
      { say: () => { if (rec) stopRec(); if (mySound) mySound.pause(); paint(said ? "again" : "ready"); say(p.en); }, go, stop: () => rec && rec.end && rec.end(), mine, next, quit: () => done(sat.length), told: () => { if (said) return; mark(); soon(next, 900); } }, "quiz");
    const mark = () => { if (!said) { said = true; sat.push({ w: p.w, cls: "" }); sit(p.w, "", $(".thing").getBoundingClientRect()); } }; // 따라 말한 말이 자리에 앉는다
    const paint = (st, msg = "") => {
      const m = $("#mic"); if (!m) return; hush();
      m.innerHTML = micOff || !canRecord()
        ? '<button class="btn" data-do="told">말했어요</button><p class="lead">듣고 나서 큰 소리로 따라 말해요</p>'
        : st === "ready" ? `<div class="acts"><button class="btn btn--sound" data-do="go">${icon("mic")}말하기</button>${msg ? '<button class="btn btn--soft" data-do="next">다음</button>' : ""}</div><p class="lead">${msg || (i === 0 ? "목소리는 저장하지 않고 바로 지워요" : "")}</p>`
        : st === "wait" ? '<button class="btn btn--sound" disabled>마이크를 켜고 있어요</button><p class="lead"></p>'
        : st === "rec" ? '<button class="btn btn--sound rec" data-do="stop"><i id="lv"></i><span>지금 말해요!</span></button><p class="lead"></p>'
        : `<div class="acts"><button class="btn btn--soft" data-do="mine"${recUrl ? "" : " disabled"}>내 목소리</button><button class="btn btn--soft" data-do="go">한 번 더</button><button class="btn" data-do="next">다음</button></div><p class="lead">${msg}</p>`;
    };
    function mine() { if (!recUrl) return; if (TTS) speechSynthesis.cancel(); if (mySound) mySound.pause(); mySound = new Audio(recUrl); mySound.play().catch(() => {}); }
    async function go() {
      if (TTS) speechSynthesis.cancel(); // 읽어 주는 소리가 함께 녹음되지 않게
      const here = p; paint("wait");
      try {
        const job = record(x => { const l = $("#lv"); if (l) l.style.transform = `scaleX(${x})`; }, (url, heard) => {
          if (list[i] !== here) return;
          if (!heard) { stopRec(); return paint(said ? "again" : "ready", "소리가 작았어요. 조금 더 크게 말해 볼까요?"); }
          mark(); paint("again"); mine();
        });
        await job; if (rec) paint("rec");
      } catch (e) { stopRec(); micOff = true; paint("ready"); }
    }
    paint("ready"); say(p.en, null, i === 0 && needsVoice() ? "듣고 따라 말해 봐" : null);
  }
  draw();
}

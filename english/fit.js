"use strict";
/* ───────── 아이에게 맞추기 ─────────
   자는 하나다(0~100). 낱말의 어려움 d, 영상의 어려움 d, 아이의 듣는 힘 m을 같은 자로 잰다.
   서로 다른 빠르기로 고친다: 실력은 천천히(처음 만난 낱말의 답만), 관심은 적당히(영상 한 편에 한 번), 그날의 어려움은 바로.
   여기에는 화면이 없다. 모두 이 기기 안에서만 셈하고 어디로도 보내지 않는다. */
const Fit = (() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sig = x => 1 / (1 + Math.exp(-x));
  const CENTER = [11, 30, 52, 74], EDGE = [20, 41, 63]; // 첫걸음, 노래, 이야기, 과학의 한가운데와 경계
  const zone = x => (x < EDGE[0] ? 0 : x < EDGE[1] ? 1 : x < EDGE[2] ? 2 : 3);
  const daysApart = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
  // 같은 날에는 같은 값이 나오는 작은 흔들림(0~1). 첫 화면을 다시 열 때마다 추천이 바뀌지 않게 한다
  const wobble = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  /* ── 낱말의 어려움 ── */
  const table = {};
  if (typeof WORD_LEVEL === "string") for (const e of WORD_LEVEL.split("|")) { const i = e.lastIndexOf(" "); table[e.slice(0, i)] = +e.slice(i + 1); }
  // 표에 없는 말(엄마 아빠가 넣은 말)은 길이와 영상 단계로 어림한다
  const wordLevel = (w, d = 40) => { const k = String(w).toLowerCase(); return table[k] !== undefined ? table[k] : clamp(d * 0.6 + 6 + k.length * 2.2, 8, 92); };
  const videoLevel = v => (v.d !== undefined ? v.d : v.words && v.words.length ? CENTER[v.lv] * 0.6 + 0.4 * v.words.reduce((s, r) => s + wordLevel(r.w || r[0], CENTER[v.lv]), 0) / v.words.length : CENTER[v.lv]);

  /* ── 아이 ── */
  const AGE0 = a => (a === undefined ? 24 : a <= 5 ? 10 : a <= 7 ? 18 : a <= 9 ? 28 : 38); // 나이로 어림한 첫 자리. 곧 아이의 답이 이긴다
  const age = (k, today) => (k.age ? k.age.n + Math.floor(daysApart(k.age.at, today) / 365) : undefined);
  const young = (k, today) => { const a = age(k, today); return a === undefined ? k.fit.m < 16 : a <= 6; };
  function setup(k, today) {
    if (k.fit) return k;
    const lv = k.lv === null || k.lv === undefined ? null : k.lv; // 예전 판의 단계가 있으면 거기서 시작
    k.fit = { m: lv === null ? AGE0(age(k, today)) : CENTER[lv], s: lv === null ? 18 : 9, c: 0, at: today };
    k.tp = k.tp || {}; k.fm = k.fm || {}; k.fl = k.fl || {}; k.no = k.no || []; k.rd = k.rd || null; k.len = k.len || 0; k.push = k.push || 0;
    return k;
  }
  const comfort = k => clamp(k.fit.m + k.fit.c + (k.push || 0), 2, 98); // 편하게 볼 수 있는 영상의 자리
  // 아이는 자란다. 날이 지나면 어림한 폭을 조금 넓혀 새 답을 더 믿고,
  // 보면서 오르내린 몫(c)을 듣는 힘(m)으로 조금씩 옮긴다. 편한 자리는 그대로인데 물어볼 말이 새로 생기고 c가 다시 움직일 틈이 난다
  function passDays(k, today) {
    const n = daysApart(k.fit.at, today); if (n === 0) return; k.fit.at = today; if (n < 0) return; // 기기의 날짜를 뒤로 돌린 때
    k.fit.s = Math.min(18, Math.sqrt(k.fit.s ** 2 + 0.6 * n));
    // 낱말을 하나도 묻지 못한 채 느낌만으로 옮길 수 있는 몫(u)은 정해 둔다. 늘 같은 느낌을 누르는 아이가 끝없이 오르내리지 않게
    const u = k.fit.u || 0, move = clamp(k.fit.c * (1 - (1 - T.settle) ** Math.min(n, 3)), -T.trust - u, T.trust - u), m = clamp(k.fit.m + move, 0, 100);
    k.fit.u = u + m - k.fit.m; k.fit.c -= m - k.fit.m; k.fit.m = m;
  }

  /* ── 듣는 힘: 답 하나로 고치기 ──
     맞힐 확률 = 찍어서 맞힐 확률 + 알아서 맞힐 확률. 보기 셋이면 찍기 1/3, 넷이면 1/4 */
  const K = 8, SLIP = 0.04, GRID = Array.from({ length: 61 }, (_, i) => i * 2 - 10);
  const chanceOf = (m, d, guess) => guess + (1 - guess - SLIP) * sig((m - d) / K);
  function learn(f, d, ok, guess, limit = 100) {
    let sum = 0, a = 0, b = 0;
    for (const x of GRID) {
      const p = chanceOf(x, d, guess), g = Math.exp(-((x - f.m) ** 2) / (2 * f.s * f.s)) * (ok ? p : 1 - p);
      sum += g; a += g * x; b += g * x * x;
    }
    const m = a / sum;
    f.s = clamp(Math.sqrt(Math.max(0, b / sum - m * m)), 4, 25);
    f.m = clamp(f.m + clamp(m - f.m, -limit, limit), 0, 100); f.u = 0;
  }
  // 다시 찾기: 나이나 지금 단계로 어림한 첫 자리로 돌아간다. 관심과 기억은 그대로 둔다
  function again(k, today) {
    const a = age(k, today), m = a === undefined ? k.fit.m : k.lv === null || k.lv === undefined ? AGE0(a) : (AGE0(a) + k.fit.m) / 2;
    k.fit = { m, s: 18, c: 0, at: today }; k.push = 0;
  }
  // 엄마 아빠가 수준을 바로 정하면 그 자리의 한가운데에서 시작한다
  function setLevel(k, lv, today) { k.fit = { m: CENTER[lv], s: 9, c: 0, at: today }; k.push = 0; }
  // 엄마 아빠의 "더 쉽게", "더 어렵게": 영상이 있는 자리 안에서만 움직인다. 더 갈 데가 없으면 false
  function nudge(k, by) {
    const raw = k.fit.m + k.fit.c + (k.push || 0), now = comfort(k), to = clamp(now + by, Math.min(LOW, now), Math.max(TOP, now)); if (Math.abs(to - now) < 1) return false;
    k.push = (k.push || 0) + to - raw; return true;
  }
  // 단어 테스트: 지금 어림에서 가장 많이 알려 주면서 너무 어렵지 않은 낱말
  const ASK = { min: 5, max: 10, young: 7, enough: 7.5 };
  function nextAsk(k, pool, asked, today) {
    const f = k.fit, goal = f.m - (asked.length ? 3 : 9), used = new Set(asked.map(a => a.w)), old = new Set(k.asked || []);
    const list = pool.filter(w => !used.has(w.w)).map(w => ({ w, x: Math.abs(wordLevel(w.w) - goal) + (old.has(w.w) ? 6 : 0) + 5 * Math.random() }));
    return list.length ? list.sort((a, b) => a.x - b.x)[0].w : null;
  }
  const askDone = (k, n, today) => n >= (young(k, today) ? ASK.young : ASK.max) || (n >= ASK.min && k.fit.s <= ASK.enough);

  /* ── 영어 글자 읽기 ── 귀로 아는 말을 글자로도 알아보는지. [읽은 셈, 못 읽은 셈] */
  function reading(k, today) {
    if (k.rd) return k.rd[0] / (k.rd[0] + k.rd[1]);
    const a = age(k, today); return clamp((a === undefined ? 0.1 : a <= 6 ? -0.05 : a <= 8 ? 0.12 : 0.3) + k.fit.m / 110, 0.08, 0.9);
  }
  function readAnswer(k, ok, guess, today) {
    const p = reading(k, today); if (!k.rd) k.rd = [p * 4, (1 - p) * 4];
    const really = ok ? p / (p + (1 - p) * guess) : 0; // 찍어서 맞힌 몫은 뺀다
    k.rd[0] += really; k.rd[1] += 1 - really;
    const n = k.rd[0] + k.rd[1]; if (n > 24) { k.rd[0] *= 24 / n; k.rd[1] *= 24 / n; } // 오래된 답은 차츰 잊는다
  }
  const hangul = (k, today) => { const a = age(k, today); return a === undefined ? (k.fit.m < 18 ? 0.7 : 1) : a <= 5 ? 0.2 : a === 6 ? 0.6 : 1; };

  /* ── 관심 ── 고른 것이 출발점이고, 본 영상마다 한 번씩 조금 움직인다. 주제는 -1(싫어함)~1(좋아함) */
  // 처음 생각을 영상 네 편만큼 믿고, 요즘 열 편을 주로 본다
  const start = (k, t) => ((k.like || []).includes(t) ? 0.65 : (k.like || []).length ? -0.05 : 0.05);
  const taste = (k, t) => { const [s, n] = k.tp[t] || [0, 0]; return (start(k, t) * T.hold + s) / (T.hold + n); };
  const seenTopic = (k, t) => (k.tp[t] || [0, 0])[1];
  const formTaste = (k, f) => { const [s, n] = k.fm[f] || [0, 0]; return s / (T.hold + n); };
  function tasteOf(k, v) { // 좋아하는 주제가 하나라도 있으면 그쪽을 더 친다
    const l = v.tp.map(t => taste(k, t)); if (!l.length) return formTaste(k, v.k) * 0.3;
    return 0.8 * (0.65 * Math.max(...l) + 0.35 * l.reduce((a, b) => a + b, 0) / l.length) + 0.2 * formTaste(k, v.k);
  }
  function addTaste(box, key, y, w) { const e = box[key] || (box[key] = [0, 0]); e[0] += y * w; e[1] += w; if (e[1] > T.memory) { e[0] *= T.memory / e[1]; e[1] = T.memory; } }

  // 첫 화면에 나란히 놓인 셋 가운데 옆의 것을 골랐으면, 고른 쪽이 가운데 것보다 더 좋은 것이다
  function chose(k, v, shown) {
    const main = shown[0]; if (!main || main.id === v.id) return;
    v.tp.filter(t => !main.tp.includes(t)).forEach(t => addTaste(k.tp, t, 1, T.pick));
    main.tp.filter(t => !v.tp.includes(t)).forEach(t => addTaste(k.tp, t, -0.8, T.pick * 0.7));
  }

  /* ── 영상 한 편을 보고 나서 ──
     o: { f: 본 만큼(0~1), feel: "fun" | "hard" | "dull" | "", chosen: 아이가 직접 골랐나, again: 다시 본 것인가 } */
  function watched(k, v, o, today) {
    // 서로 다른 주제의 영상 셋이 이어서 심심했으면 주제 탓이 아니라 쉬운 것이다
    const c = comfort(k), D = v.d, two = k.hist.filter(h => h.v !== v.id).slice(-2), bored = o.feel === "dull" && two.length === 2 && two.every(h => h.fl === "dull") && new Set([v.tp[0], ...two.map(h => h.tp)].filter(Boolean)).size === 3;
    const easyDull = o.feel === "dull" && (D < c - 9 || bored), room = clamp(1.25 - k.fit.c / T.roof, 0, 1); // room: 늘 "재미있어"를 누르는 아이가 끝없이 어려운 쪽으로 밀려 올라가지 않게
    // 관심: 느낌을 눌렀으면 그것을 믿고, 아니면 얼마나 봤는지로 약하게 짐작한다. "어려워"는 관심을 깎지 않는다
    let y = o.feel === "fun" ? 1 : o.feel === "dull" ? (easyDull ? -0.4 : -1) : o.feel === "hard" ? 0.1 : o.f >= 0.9 ? 0.4 : o.f >= 0.5 ? 0 : -0.5;
    if (o.feel !== "dull") y = Math.min(1, y + (o.chosen ? 0.15 : 0) + (o.again ? 0.25 : 0));
    const w = o.feel ? 1 : o.f >= 0.9 ? 0.6 : 0.4;
    // 아이마다 "재미있어"를 누르는 버릇이 다르다. 누른 그대로와, 그 아이의 평소보다 더 좋았는지를 함께 본다
    const av = k.av || (k.av = [1.6, 4]), rel = clamp(T.plain * y + (1 - T.plain) * (y - av[0] / av[1]) * T.gain, -1.3, 1.3);
    av[0] += y * w; av[1] += w; if (av[1] > 20) { av[0] *= 20 / av[1]; av[1] = 20; }
    v.tp.forEach(t => addTaste(k.tp, t, rel, w / Math.sqrt(v.tp.length))); if (v.k) addTaste(k.fm, v.k, rel, w * 0.5);
    // 어려움: 어려웠던 영상보다는 쉬운 곳으로, 즐겁게 본 영상까지는 올라간다. 한 번에 조금씩만
    let g = 0;
    if (o.feel === "hard") g = Math.min(-2, (D - 7 - c) * T.down);
    else if (easyDull) g = c < TOP ? 2.5 * (D < c - 9 ? 1 : room) : 0;
    else if (o.feel === "fun" && o.f > 0.8 && D > c - 5) g = Math.max(T.least, (D + 1 - c) * T.up) * room;
    ease(k, clamp(g, -6, 3.5));
    // 편한 길이: 끝까지 본 영상은 그 길이까지 괜찮고, 그만둔 영상은 멈춘 곳까지가 편하다
    const sec = v.sec || 0;
    if (sec) { const now = k.len || lenStart(k, today); if (o.f >= 0.9) k.len = Math.round(now + (sec > now ? 0.25 : 0.04) * (sec - now)); else if (o.f > 0.1 && o.feel !== "dull") k.len = Math.round(now + 0.12 * (Math.max(60, sec * o.f) - now)); }
    if (o.feel) k.fl[v.id] = o.feel;
  }
  // 편한 자리를 조금 옮긴다. 가장 쉬운 자리보다 더 내려간 몫은 쌓아 두지 않는다. 다시 좋아졌을 때 바로 올라오게
  function ease(k, by) { const f = k.fit; f.c = clamp(f.c + by, -20, 20); const under = 2 - (f.m + f.c + (k.push || 0)); if (under > 0 && f.c < 0) f.c = Math.min(0, f.c + under); }
  // 배운 말을 거의 못 떠올렸으면 다음 영상을 조금 쉽게. 느낌을 안 누르는 아이(quiet)는 끝까지 보고 말도 잘 떠올렸으면 조금 어렵게
  function recalled(k, ok, n, quiet) { if (n < 2) return; if (ok / n < 0.5) ease(k, -1.5); else if (quiet && ok / n > 0.75) ease(k, T.least * clamp(1.25 - k.fit.c / T.roof, 0, 1)); }
  // 아이가 스스로 고른 주제는 좋아하는 것이다
  const liked = (k, t) => addTaste(k.tp, t, 1, T.pick * 0.8);
  const lenStart = (k, today) => { const a = age(k, today); return a === undefined ? 170 : a <= 5 ? 120 : a === 6 ? 150 : a <= 8 ? 210 : 260; };

  /* ── 영상 고르기 ── 몫을 더한 점수. 곱하면 하나만 낮아도 좋은 영상이 사라진다 */
  const PART = { level: 0.4, taste: 0.36, word: 0.1, fresh: 0.14, time: 0.06 };
  const TOP = 82, LOW = 6; // 가장 어려운 영상과 가장 쉬운 영상의 언저리. 이 안에서만 움직인다
  const HARD = 17; // 편한 자리보다 이만큼 넘게 어려우면 권하지 않는다
  const T = { peak: -3, over: 8, under: 14, up: 0.2, least: 0.3, down: 0.5, hold: 3, memory: 9, gain: 1.2, plain: 0.5, pick: 1, heard: 6, far: 20, roof: 12, settle: 0.02, trust: 10, rest: 7, tired: 0.2, soon: 0.35, days: 6, love: 0.14, said: 0.15, wide: 0.6 }; // 조절값
  // 첫걸음은 같은 영상을 닷새 되풀이한다. 심심하다고 하면 그만둔다. more: 이미 여러 날 이어 온 것은 수준이 조금 올라도 마저 채운다
  const loops = (k, v, more = 0) => v.lv === 0 && k.fl[v.id] !== "dull" && comfort(k) < 26 + more;
  const levelFit = (k, D) => { const x = D - comfort(k) - T.peak, w = x > 0 ? T.over : T.under; return Math.exp(-(x * x) / (2 * (w * w + k.fit.s ** 2 / 3))); };
  // x: { today, hist, due: 다시 만날 낱말(Set), known: 만난 낱말(Set), mine: 엄마 아빠가 넣은 영상(Set), pass: 오늘 "골라 줘"로 넘긴 것(Set), idle: 여러 날 권해도 안 본 것 {번호: 날} }
  function rate(k, v, x) {
    const mine = x.hist.filter(h => h.v === v.id), last = mine[mine.length - 1], ago = last ? Math.max(0, daysApart(last.d, x.today)) : null, days = new Set(mine.filter(h => !h.left).map(h => h.d)).size;
    const feel = k.fl[v.id], lately = x.hist.slice(-3), main = v.tp[0];
    const due = v.words.filter(w => x.due.has(w.w)).length, c = k.fit.m;
    const reach = v.words.filter(w => !x.known.has(w.w) && wordLevel(w.w, v.d) > c - 14 && wordLevel(w.w, v.d) < c + 18).length;
    // 본 영상은 쉬었다가 다시 권한다. 여러 날 본 것, 어려웠던 것, 보다 만 것은 더 오래, 심심했던 것은 아주 오래 쉰다
    const slow = feel === "dull" ? 6 : feel === "hard" || (last && last.left) ? 3 : clamp(days, 1, 3), tired = ago === null ? 0 : Math.exp(-ago / (T.rest * slow));
    let fresh = 1 - tired; if (ago !== null) fresh = Math.min(0.7, fresh) + (feel === "fun" ? 0.12 : 0);
    const same = lately.filter(h => h.tp && main && h.tp === main).length; fresh -= same * 0.22;
    const series = days > 0 && days < 5 && ago > 0 && ago < 8 && loops(k, v, days > 1 ? 4 : 1);
    const curious = v.tp.length ? v.tp.reduce((s, t) => s + 1 / Math.sqrt(1 + seenTopic(k, t)), 0) / v.tp.length : 0.5; // 아직 잘 모르는 주제에 조금 더 기회를
    const pref = k.len || lenStart(k, x.today), long = v.sec ? Math.exp(-(Math.max(0, Math.log(v.sec / pref)) ** 2) / 0.6) : 0.7;
    const part = {
      level: levelFit(k, v.d), taste: clamp((tasteOf(k, v) + 1) / 2 + 0.1 * curious, 0, 1),
      word: Math.min(1, due / 2) * 0.7 + Math.min(1, reach / 3) * 0.3, fresh: clamp(fresh, -1, 1), time: long,
    };
    let score = Object.keys(PART).reduce((s, p) => s + PART[p] * part[p], 0) + 0.03 * wobble(x.today + v.id + x.hist.length);
    // 좋아하는 주제라면 수준이 조금 어긋나도 앞에 온다. 스스로 좋아한다고 고른 주제는 조금 더 오래 믿는다
    score += T.love * clamp((Math.max(-1, ...v.tp.map(t => taste(k, t) + ((k.like || []).includes(t) ? T.said : 0))) - 0.1) / T.wide, 0, 1);
    // 좋아하는 것을 또 보는 것은 좋지만 날마다 같은 것이 나오지는 않게, 여러 날 본 것일수록 며칠은 확실히 쉰다
    const gap = clamp(days, 1, T.days) + 1; score += series ? 0.35 : -T.tired * tired - (ago !== null && ago < gap ? T.soon * (1 - ago / gap) : 0);
    const wait = x.idle && x.idle[v.id] ? daysApart(x.idle[v.id], x.today) : 99; if (wait < 14) score -= T.tired * (1 - wait / 14); // 며칠 권해도 안 본 것은 두 주 물러난다
    return { v, score, part, due, ago, days, series, feel, idle: wait < 14, gift: !!(x.mine && x.mine.has(v.id)) && ago === null, tooHard: tooHard(k, v), out: isOut(k, v) };
  }
  const tooHard = (k, v) => v.d - comfort(k) > HARD;
  const isOut = (k, v) => v.tp.some(t => k.no.includes(t)); // 엄마 아빠가 뺀 주제의 영상
  // 고른 까닭 하나. 아이 화면에는 짧은 말로 바뀌어 나온다
  function reason(k, r) {
    if (r.gift) return { why: "mine" };
    if (r.series) return { why: "series", n: r.days };
    const t = r.v.tp.slice().sort((a, b) => taste(k, b) - taste(k, a))[0];
    if (t && taste(k, t) > 0.25) return { why: "like", t };
    if (r.due) return { why: "word", n: r.due };
    if (r.ago !== null && r.feel === "fun") return { why: "again" };
    if (t && !seenTopic(k, t)) return { why: "new", t };
    return { why: r.feel === "hard" || r.v.d > comfort(k) + 8 ? "retry" : "level" };
  }
  // 오늘의 영상 하나와 다른 것 둘: 재미있게 본 것 하나, 아직 모르는 주제에서 쉬운 것 하나
  function choose(k, videos, x) {
    const all = videos.map(v => rate(k, v, x)).filter(r => !r.out && !(x.pass && x.pass.has(r.v.id))).sort((a, b) => b.score - a.score);
    const ok = all.filter(r => !r.tooHard), list = ok.length ? ok : all.slice().sort((a, b) => a.v.d - b.v.d);
    const half = x.half && all.find(r => r.v.id === x.half); // 보다 만 영상이 맨 먼저
    const gift = all.find(r => r.gift && !r.tooHard && !r.idle); // 그다음이 엄마 아빠가 넣은 영상
    const main = half || gift || list.find(r => r.ago !== 0) || list[0]; if (!main) return { side: [], list: [] }; // 오늘 본 것은 다른 것이 있으면 다시 권하지 않는다
    const rest = list.filter(r => r !== main && r.ago !== 0), topic = v => v.tp[0];
    // 재미있게 본 지 오래된 것 다섯 편에서 날마다 하나씩 돌아가며. 이제 너무 쉬워진 것은 뺀다
    const loved = rest.filter(r => r.ago !== null && r.feel === "fun" && r.v.d >= comfort(k) - 15).sort((a, b) => b.ago - a.ago || b.score - a.score).slice(0, 5);
    const again = loved[Math.abs(daysApart("2026-01-01", x.today)) % (loved.length || 1)]
      || rest.find(r => topic(r.v) !== topic(main.v));
    const other = rest.filter(r => r !== again && r.ago === null && topic(r.v) !== topic(main.v) && (!again || topic(r.v) !== topic(again.v)));
    const novel = other.filter(r => r.v.d <= comfort(k) + 4).sort((a, b) => (newness(k, b.v) + b.score) - (newness(k, a.v) + a.score))[0] || other[0] || rest.find(r => r !== again);
    const tag = r => (r === half ? { why: "half" } : reason(k, r));
    return { main: { ...main, ...tag(main) }, side: [again, novel].filter(Boolean).map(r => ({ ...r, ...(r === novel && r.ago === null ? (taste(k, topic(r.v) || "") > 0.25 ? tag(r) : { why: "new", t: topic(r.v) }) : tag(r)) })), list };
  }
  const newness = (k, v) => (v.tp.length ? Math.max(...v.tp.map(t => (taste(k, t) < -0.35 ? -1 : 0.5 / (1 + seenTopic(k, t))))) : 0);
  // 아이가 주제를 고르면: 엄마 아빠가 넣은 새 영상, 수준에 맞는 것, 어려운 것 차례로
  const byTopic = (k, videos, t, x) => videos.filter(v => v.tp.includes(t) && !isOut(k, v)).map(v => rate(k, v, x)).sort((a, b) => (b.gift - a.gift) || (a.tooHard - b.tooHard) || (b.part.level * 0.6 + b.part.fresh * 0.4) - (a.part.level * 0.6 + a.part.fresh * 0.4));

  /* ── 이 영상에서 만날 낱말 ── 때가 된 말, 조금 어려운 새 말, 덜 익은 말 차례. 이미 알 것 같은 말은 뒤로 */
  function newRoom(k, x) { // 다시 만날 말이 밀렸거나 오늘 새 말을 많이 만났으면 줄인다
    const small = young(k, x.today), per = small ? 2 : 3, cap = small ? 5 : 8;
    return Math.max(1, Math.min(per, cap - x.newToday) - Math.floor(x.due.size / 4));
  }
  function wordsFor(k, v, x) {
    const room = newRoom(k, x), low = k.fit.m < 34, small = young(k, x.today), mem = x.mem; // 어린아이는 그림이 있는 말부터
    const l = v.words.map((w, i) => {
      const m = mem[w.w], d = wordLevel(w.w, v.d), p = sig((k.fit.m - d) / K);
      if (m) return { w, old: true, r: m.d <= x.today ? 0 : 6 + m.b };
      return { w, old: false, r: 1 + Math.abs(p - 0.45) * 2 + (p > 0.85 ? 2 : 0) + (w.pic ? 0 : small ? 3 : low ? 1.2 : 0) + i * 0.08 };
    }).sort((a, b) => a.r - b.r);
    const out = [], same = (a, b) => a.ko === b.ko || (a.pic && a.pic === b.pic); let fresh = 0; // 뜻이나 그림이 같은 두 말은 한자리에서 가르치지 않는다
    for (const e of l) { if (out.length >= Math.max(2, room, small ? 2 : 3)) break; if ((!e.old && fresh >= room) || out.some(q => same(q, e.w))) continue; if (!e.old) fresh++; out.push(e.w); }
    return out;
  }
  // 깜짝 낱말: 가르치지 않고 하나만 물어본다. 실력이 자랐는지 알고, 이미 아는 말도 찾아낸다.
  // 영상에서 들은 말(x.heard)은 되도록 피하고, 수준에서 먼 말뿐이면 묻지 않는다. 너무 어려운 말을 자꾸 물으면 실력을 낮게 어림하게 된다
  function surprise(k, pool, x) {
    const goal = k.fit.m - 4, side = q => (q > 0 ? 1.8 * q : -q), reads = hangul(k, x.today) >= 0.9, l = pool.filter(w => (w.pic || reads) && !x.known.has(w.w) && !(k.asked || []).slice(0, 12).includes(w.w))
      .map(w => ({ w, r: side(wordLevel(w.w) - goal) + (x.heard && x.heard.has(w.w) ? T.heard : 0) + (w.pic ? 0 : 4) + 7 * Math.random() })).sort((a, b) => a.r - b.r);
    return l.length && l[0].r < T.far ? l[0].w : null;
  }

  /* ── 문제 종류 ── 다섯에 넷은 떠올릴 만한 종류로. 이어서 막히면 더 쉬운 것으로 */
  const NEED = { // [영어 글자 읽기, 한글 읽기, 철자 쓰기, 찍어서 맞힐 확률]
    listenPic: [0, 0, 0, 0.25], ox: [0, 0, 0, 0.5], listenKo: [0, 1, 0, 0.25], word2ko: [0.25, 1, 0, 0.25], pic2word: [1, 0, 0, 0.25], listenWord: [0.9, 0, 0, 0.25],
    ko2word: [1, 0.6, 0.1, 0.25], listenSent: [0.8, 0, 0.1, 0.25], blank: [1, 0.3, 0.2, 0.25], letter: [0.8, 0, 0.4, 0.25], spell: [0.9, 0, 0.7, 0], order: [1, 0.3, 0.5, 0],
  };
  const recall = (b, wait, gaps) => (b === undefined ? 0.9 : Math.pow(0.5, wait / (gaps[Math.min(b, gaps.length - 1)] * 2.6))); // 그날까지 기억하고 있을 확률
  const chance = (k, kind, p, guess, today) => { const [e, h, s, g] = NEED[kind], r = reading(k, today), z = guess === undefined ? g : g ? Math.max(g, guess) : 0; return z + (1 - z) * p * (1 - e * (1 - r)) * (1 - h * (1 - hangul(k, today))) * (1 - s * (1 - r * 0.85)); };
  function kindFor(k, kinds, p, x) { // x: { today, lately: 방금 나온 종류들, miss: 이어서 막힌 수, guess }
    const goal = x.miss >= 2 ? 0.95 : 0.82;
    return kinds.map(q => ({ q, r: Math.abs(chance(k, q, p, x.guess, x.today) - goal) + (x.lately[0] === q ? 0.16 : 0) + (x.lately[1] === q ? 0.07 : 0) + 0.06 * Math.random() })).sort((a, b) => a.r - b.r)[0].q;
  }
  const options = (k, today) => (young(k, today) ? 3 : 4); // 어린아이는 보기 셋
  const HASTY = 700; // 듣기도 전에 누른 답(0.7초)은 실력이나 기억으로 치지 않는다

  return { T, PART, CENTER, EDGE, zone, clamp, wordLevel, videoLevel, age, young, setup, comfort, passDays, learn, nextAsk, askDone, ASK, again, setLevel, nudge, recalled, loops, liked, reading, readAnswer, hangul, taste, seenTopic, chose, watched, levelFit, rate, tooHard, isOut, reason, choose, byTopic, newRoom, wordsFor, surprise, NEED, recall, chance, kindFor, options, HASTY, lenStart, daysApart, wobble };
})();

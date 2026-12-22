// 퀴즈월드 AR 시험판: 카메라에 비친 몸으로 답을 고르는 퀴즈.
// 카메라 영상은 이 기기 안에서만 처리하고 어디에도 보내거나 저장하지 않는다.
import { BANK } from './questions.js?v=1';
import { mountBar } from './gq.js?v=1'; // 모든 게임이 함께 쓰는 전체화면 버튼(이 놀이는 화질을 나누지 않는다)

const Q = new URLSearchParams(location.search);
const SIM = Q.has('sim') ? (Q.get('sim') === '' ? 0.75 : +Q.get('sim')) : null; // ?sim=0.8 : 카메라 없이 가짜 몸으로 시험(숫자는 한 번에 맞힐 확률)
const DEBUG = Q.has('debug');
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const N = 10;          // 한 판 문제 수
const DWELL = 0.7;     // 카드에 손을 대고 있어야 하는 시간(초)
const GRACE = 200;     // 손이 잠깐 벗어나도 봐주는 시간(ms)
const AY = 0.57;       // 어깨 가운데가 놓이는 화면 높이(내린 손의 불빛도 화면 안에 보이는 높이)
const ZMAX = 2.8;      // 카메라 화면을 키우는 한도
const NOTE = '카메라 화면은 이 기기 안에서만 쓰고 어디에도 보내거나 저장하지 않아요.';

const cam = $('#cam'), simCv = $('#sim'), fogC = $('#fog'), fxC = $('#fx'), qbar = $('#qbar'), qmain = $('#qmain'), qpic = $('#qpic'), qtext = $('#qtext'), tori = $('#tori'), kkomi = $('#kkomi'), sayEl = $('#say'), bigEl = $('#big'), friendsEl = $('#friends'), home = $('#home'), hud = $('#hud'), note = $('#note'), goBtn = $('#go'), touchBtn = $('#touch'), sndBtn = $('#snd');
const cards = $$('.card'), fg = fogC.getContext('2d'), fx0C = $('#fx0'), fxTop = fxC.getContext('2d'), fxLow = fx0C.getContext('2d');
let fx = fxTop; // 지금 그리는 층. 날개·무지개처럼 몸에 붙는 마무리 효과는 카드와 글을 가리지 않게 아래 층(fxLow)에 그린다
const IMG = {}; for (const n of ['tori_yay', 'k_fly']) { IMG[n] = new Image(); IMG[n].src = `img/${n}.webp`; }

let state = 'home', flow = 0, round = 0, list = [], qi = 0, cur = null, cleared = 0, wrongs = 0, introDone = false, noCam = false;
let grade = 1; try { if (localStorage.getItem('jqwar_grade') === '0') grade = 0; } catch {}
let finaleOn = false, finaleKind = 'wing', finaleAt = 0, idleT = 0;
const later = (s, f) => { const g = flow; return setTimeout(() => { if (g === flow) f(); }, s * 1000); };
function setState(s) { state = s; flow++; document.body.dataset.state = s; duck(); }

// ───────── 화면 배치 ─────────
const L = { W: 1, H: 1, cards: [], zones: [], UT: 100 }; let fxScale = 1;
function layout() {
  const W = innerWidth, H = innerHeight; L.W = W; L.H = H; document.documentElement.style.setProperty('--h', H / 100 + 'px');
  const SW = Math.min(W, H * 1.72), SX = (W - SW) / 2; L.SW = SW; L.SX = SX;
  const cw = SW * 0.25, ch = H * 0.19, mx = SW * 0.035, inx = SW * 0.045, yU = H * 0.245, yL = H * 0.49;
  // 위 두 장은 팔을 비스듬히 올려야 해서 조금 안쪽에 둔다
  L.cards = [{ x: SX + mx + inx, y: yU }, { x: SX + SW - mx - inx - cw, y: yU }, { x: SX + mx, y: yL }, { x: SX + SW - mx - cw, y: yL }].map((c, i) => ({ ...c, w: cw, h: ch, cx: c.x + cw / 2, cy: c.y + ch / 2, left: i % 2 === 0 }));
  const mid = (yU + ch + yL) / 2, px = cw * 0.08, py = ch * 0.16;
  // 판정은 카드보다 넓게: 바깥쪽은 화면 끝까지, 위 카드는 화면 맨 위까지
  L.zones = L.cards.map((c, i) => ({ x0: c.left ? 0 : c.x - px, x1: c.left ? c.x + c.w + px : W, y0: i < 2 ? 0 : mid, y1: i < 2 ? mid : c.y + c.h + py }));
  L.UT = clamp((W / 2 - (L.cards[2].x + cw + px)) / 1.45, H * 0.17, H * 0.235); // 화면에 보일 어깨너비
  cards.forEach((el, i) => { const c = L.cards[i]; Object.assign(el.style, { left: c.x + 'px', top: c.y + 'px', width: c.w + 'px', height: c.h + 'px' }); });
  Object.assign(qbar.style, { left: SX + SW * 0.025 + 'px', top: H * 0.015 + 'px', width: SW * 0.95 + 'px', height: H * 0.21 + 'px' });
  const hb = Math.max(40, H * 0.062), hi = H * 0.018; // 소리·닫기 단추는 문제 칸 오른쪽 끝에 작게 둔다
  Object.assign(hud.style, { top: H * 0.12 - hb / 2 + 'px', right: W - SX - SW * 0.975 + hi + 'px' }); qbar.style.paddingRight = hb * 2 + H * 0.012 + hi + H * 0.016 + 'px';
  kkomi.style.left = SX + SW * 0.012 + 'px';
  fxScale = Math.min(devicePixelRatio || 1, 2, 1920 / Math.max(W, H)); fxC.width = fx0C.width = Math.round(W * fxScale); fxC.height = fx0C.height = Math.round(H * fxScale);
  fogC.width = Math.ceil(W / 4); fogC.height = Math.ceil(H / 4);
  placeFriends(); if (qbar.classList.contains('on')) fitQ(); cards.forEach((el, i) => { if (cst[i] !== 'hide') setCard(i, el._text || ''); });
}

// ───────── 소리 ─────────
let ac = null, master = null, bgmGain = null, hov = null, hissBuf = null, speaking = 0;
let muted = false; try { muted = localStorage.getItem('jqwar_mute') === '1'; } catch {}
const BGM = 0.13;
function audioInit() {
  if (ac) { ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
  bgmGain = ac.createGain(); bgmGain.gain.value = 0; bgmGain.connect(master);
  fetch('bgm.ogg').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(buf => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(bgmGain); s.start(); duck(); }).catch(() => {}); // 못 읽는 기기에서는 음악 없이
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = 440; g.gain.value = 0; o.connect(g); g.connect(master); o.start(); hov = { o, g };
  hissBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hissBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function duck() { if (ac) bgmGain.gain.setTargetAtTime(state === 'home' ? 0 : speaking ? BGM * 0.32 : BGM, ac.currentTime, 0.25); } // 말할 때는 음악을 줄인다
function tone(f, at, dur, { type = 'sine', vol = 0.2, slide = 0 } = {}) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function hiss(at, dur, vol, f0, f1) {
  if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hissBuf; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
}
const sfx = {
  pop: i => tone(540 + i * 95, 0, 0.11, { type: 'triangle', vol: 0.16, slide: 260 }),
  right() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => { tone(f, i * 0.075, 0.55, { type: 'triangle', vol: 0.2 }); tone(f * 2, i * 0.075, 0.3, { vol: 0.06 }); }); hiss(0.05, 0.9, 0.1, 500, 3600); },
  wrong() { tone(349.2, 0, 0.18, { vol: 0.2, slide: -30 }); tone(261.6, 0.19, 0.3, { vol: 0.2, slide: -30 }); },
  yum() { tone(700, 0, 0.09, { type: 'square', vol: 0.06, slide: 500 }); tone(900, 0.1, 0.1, { type: 'square', vol: 0.06, slide: 400 }); },
  friend() { [660, 880, 1320].forEach((f, i) => tone(f, i * 0.06, 0.2, { type: 'triangle', vol: 0.15 })); },
  fanfare() { [[523.25, 0], [659.25, 0.14], [783.99, 0.28], [1046.5, 0.42], [783.99, 0.62], [1046.5, 0.76], [1318.5, 0.9], [1568, 1.08]].forEach(([f, t]) => { tone(f, t, 0.5, { type: 'triangle', vol: 0.22 }); tone(f / 2, t, 0.5, { vol: 0.1 }); }); hiss(0, 1.8, 0.12, 400, 5000); },
  flap() { hiss(0, 0.28, 0.09, 300, 1400); }
};
function hover(p) { if (!hov) return; const t = ac.currentTime; hov.g.gain.setTargetAtTime(p > 0 ? 0.03 + p * 0.05 : 0, t, 0.04); if (p > 0) hov.o.frequency.setTargetAtTime(392 * Math.pow(2, p), t, 0.03); } // 빛이 차오를수록 높아지는 소리

// ───────── 읽어 주는 목소리 ─────────
const synth = window.speechSynthesis || null; let voice = null, stopSpeak = () => {};
function findVoice() { if (!synth) return; const v = synth.getVoices().filter(x => /^ko/i.test((x.lang || '').replace('_', '-'))); voice = v.find(x => /Google|SunHi|Yuna|Heami/i.test(x.name)) || v[0] || null; }
if (synth) { findVoice(); synth.addEventListener?.('voiceschanged', findVoice); }
const plain = s => s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
const estimate = s => 0.5 + s.length * 0.17;
function speak(text, done) { // 끝나면(또는 목소리가 없어 읽을 시간만큼 기다린 뒤) done
  stopSpeak(); const t = plain(text), t0 = performance.now(), quiet = clamp(estimate(t) * 0.55, 1.2, 3.2) * 1000; let over = false, timer = 0, u = null; // quiet: 소리 없이 눈으로 읽을 시간
  const fin = () => { if (over) return; over = true; clearTimeout(timer); speaking = Math.max(0, speaking - 1); duck(); done && done(); };
  const end = () => { const el = performance.now() - t0; if (over || el >= estimate(t) * 350) return fin(); clearTimeout(timer); timer = setTimeout(fin, Math.max(0, quiet - el)); }; // 소리를 못 내고 바로 끝났다고 하는 기기에서는 읽을 시간만큼 기다린다
  speaking++; duck();
  let can = !!synth && !muted && !!t; if (can && !voice) { findVoice(); try { can = !!voice || !synth.getVoices().length; } catch { can = false; } } // 목소리 목록을 안 알려 주는 기기에서는 한국어로 읽어 달라고만 한다
  if (!can) timer = setTimeout(fin, quiet);
  else {
    u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; if (voice) u.voice = voice; u.rate = 1; u.pitch = 1.12; u.onend = u.onerror = end;
    timer = setTimeout(fin, estimate(t) * 1000 + 3500); // 끝났다는 신호가 안 오는 기기도 있다
    setTimeout(() => { if (!over) try { synth.speak(u); } catch { fin(); } }, 40);
  }
  stopSpeak = () => { if (over) return; over = true; clearTimeout(timer); speaking = Math.max(0, speaking - 1); duck(); if (u) try { synth.cancel(); } catch {} };
}
function tell(text, cb) { const g = flow; speak(text, () => { if (cb && g === flow) cb(); }); }

// ───────── 몸 ─────────
class Euro { // 떨림은 줄이고 빠른 움직임은 그대로 두는 거르개(One-Euro)
  constructor(min = 1.5, beta = 8) { this.min = min; this.beta = beta; this.x = null; this.dx = 0; this.t = 0; }
  reset() { this.x = null; }
  f(x, t) {
    if (this.x === null || t - this.t > 0.4) { this.x = x; this.dx = 0; this.t = t; return x; }
    const dt = Math.max(1e-3, t - this.t), a = c => { const r = 2 * Math.PI * c * dt; return r / (r + 1); }; this.t = t;
    this.dx += ((x - this.x) / dt - this.dx) * a(1); this.x += (x - this.x) * a(this.min + this.beta * Math.abs(this.dx)); return this.x;
  }
}
let A = 16 / 9; // 카메라 화면의 가로세로 비
const body = { have: false, x: 0, y: 0, U: 0.12, raw: null, seen: -1e9, since: 0 };
const palms = [0, 1].map(k => ({ k, x: 0, y: 0, sx: 0, sy: 0, seen: -1e9, on: false, slot: -1, stale: false, staleZ: -1, fx: new Euro(), fy: new Euro(), trail: [] }));
const JI = [0, 11, 12, 13, 14, 15, 16], J = {}; for (const i of JI) J[i] = { x: 0, y: 0, t: -1e9 };
const fresh = j => performance.now() - j.t < 400;
// 몸 인식 결과. 좌표는 거울처럼 뒤집혀 있고 길이 단위는 카메라 화면 높이다.
function onPose(people, cap, aspect) {
  const now = performance.now(); if (aspect) A = aspect;
  let m = null, best = 1e9;
  for (const p of people) { const a = p[11], b = p[12]; if (!a || !b || Math.min(a.v, b.v) < 0.5) continue; const x = (a.x + b.x) / 2, d = body.have ? Math.hypot(x - body.x, (a.y + b.y) / 2 - body.y) : Math.abs(x - A / 2); if (d < best) { best = d; m = p; } }
  if (!m) return;
  const a = m[11], b = m[12], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; let U = Math.hypot(a.x - b.x, a.y - b.y);
  const h1 = m[23], h2 = m[24]; if (h1 && h2 && Math.min(h1.v, h2.v) > 0.6) U = Math.max(U, 0.7 * Math.hypot((h1.x + h2.x) / 2 - x, (h1.y + h2.y) / 2 - y)); // 옆으로 돌아서도 몸통 길이로 크기를 안다
  if (U < 0.02) return;
  // 뒤로 지나가는 사람에게 갑자기 옮겨 가지 않게: 자리나 크기가 확 달라지면 믿지 않는다(원래 몸이 0.6초 안 보이면 새로 잡는다)
  if (body.have && (Math.hypot(x - body.x, y - body.y) > body.U * 2.4 || U > body.U * 1.7 || U < body.U / 1.7)) return;
  body.raw = { x, y, U };
  if (!body.have) { body.have = true; body.since = now; body.x = x; body.y = y; body.U = U; palms.forEach(p => { p.fx.reset(); p.fy.reset(); }); }
  body.seen = now;
  for (let k = 0; k < 2; k++) { // 손바닥은 팔뚝을 조금 더 뻗은 자리
    const w = m[15 + k], e = m[13 + k], p = palms[k]; if (!w || !e || w.v < 0.45 || e.v < 0.3) continue;
    p.x = p.fx.f(w.x + (w.x - e.x) * 0.35, now / 1000); p.y = p.fy.f(w.y + (w.y - e.y) * 0.35, now / 1000); p.seen = now;
  }
  for (const i of JI) { const q = m[i], j = J[i]; if (!q || q.v < 0.3) continue; if (now - j.t > 500) { j.x = q.x; j.y = q.y; } else { j.x += (q.x - j.x) * 0.55; j.y += (q.y - j.y) * 0.55; } j.t = now; }
}
function bodyStep(now, dt) {
  if (body.have && now - body.seen > 600) body.have = false;
  if (body.have && body.raw) { const t = 1 - Math.exp(-dt / 0.12), u = 1 - Math.exp(-dt / 0.4); body.x += (body.raw.x - body.x) * t; body.y += (body.raw.y - body.y) * t; body.U += (body.raw.U - body.U) * u; }
}

// ───────── 카메라 화면을 몸에 맞추기 ─────────
// 아이가 어디에 서 있든 몸이 화면에서 같은 크기로 보이게 카메라 화면을 키우고 옮긴다. 그래야 손이 카드에 닿는다.
const view = { cx: A / 2, cy: 0.5, k: 720, refit: false, bad: 0 };
const toScr = p => ({ x: (p.x - view.cx) * view.k + L.W / 2, y: (p.y - view.cy) * view.k + L.H * AY });
const fromScr = (x, y) => ({ x: (x - L.W / 2) / view.k + view.cx, y: (y - L.H * AY) / view.k + view.cy });
function goal() {
  const W = L.W, H = L.H, k0 = Math.max(H, W / A);
  if (!body.have) return { cx: A / 2, cy: 0.5 + (AY - 0.5) * H / k0, k: k0 }; // 화면에 꽉 찬 그대로
  const k = clamp(L.UT / body.U, k0, k0 * ZMAX), ox = (finaleOn ? 0 : 0.08) * W, oy = (finaleOn ? 0 : 0.07) * H; // 안개가 있을 때는 화면이 영상 밖으로 조금 나가도 된다
  const x0 = (W / 2 - ox) / k, x1 = A - x0, y0 = (AY * H - oy) / k, y1 = 1 - ((1 - AY) * H - oy) / k;
  return { cx: x0 <= x1 ? clamp(body.x, x0, x1) : A / 2, cy: y0 <= y1 ? clamp(body.y, y0, y1) : (y0 + y1) / 2, k };
}
function viewStep(now, dt, hovering) {
  if (noCam) return; const g = goal();
  if (!body.have && state !== 'find') return; // 안 보이면 그대로 둔다
  const ex = (g.cx - view.cx) * view.k, ey = (g.cy - view.cy) * view.k, es = Math.abs(Math.log(g.k / view.k));
  const follow = view.refit || state === 'find' || state === 'practice' || state === 'ready' || state === 'intro' || state === 'finale';
  if (!follow) { // 문제를 푸는 동안은 화면을 붙잡아 둔다. 많이 벗어난 채로 있을 때만 다시 맞춘다
    const bad = !hovering && (Math.abs(ex) > L.UT * 0.55 || Math.abs(ey) > L.UT * 0.5 || es > 0.24); view.bad = bad ? view.bad + dt : 0; if (view.bad > 0.6) { view.refit = true; view.bad = 0; } return;
  }
  const t = 1 - Math.exp(-dt / (view.refit ? 0.2 : 0.3)); view.cx += (g.cx - view.cx) * t; view.cy += (g.cy - view.cy) * t; view.k *= Math.exp(Math.log(g.k / view.k) * t);
  if (view.refit && Math.abs(ex) < L.UT * 0.06 && Math.abs(ey) < L.UT * 0.06 && es < 0.03) view.refit = false;
}
function place() {
  const v = SIM !== null ? simCv : cam, w = v.videoWidth || v.width, h = v.videoHeight || v.height; if (!w || noCam) return;
  const s = view.k / h; v.style.transform = `matrix(${-s},0,0,${s},${(w / h - view.cx) * view.k + L.W / 2},${-view.cy * view.k + L.H * AY})`;
}
const bodyScr = () => body.have && !noCam ? toScr({ x: body.x, y: body.y + body.U * 0.25 }) : { x: L.W / 2, y: L.H * (AY + 0.04) };

// ───────── 손으로 카드 고르기 ─────────
const cst = ['hide', 'hide', 'hide', 'hide']; // 카드 상태: hide 없음, open 고를 수 있음, off 틀려서 꺼짐
const prog = [0, 0, 0, 0], inAt = [0, 0, 0, 0]; let twoT = 0, twoSaid = 0;
function zoneAt(x, y, now) {
  const m = L.H * 0.03, hit = (z, e) => x >= z.x0 - e && x <= z.x1 + e && y >= z.y0 - e && y <= z.y1 + e;
  if (now >= 0 && hit(L.zones[now], m)) return now; // 들어와 있던 칸은 조금 벗어나도 그대로
  for (let i = 0; i < 4; i++) if (hit(L.zones[i], 0)) return i; return -1;
}
function stalePalms() { for (const p of palms) { p.stale = p.on && p.slot >= 0; p.staleZ = p.slot; } } // 카드가 뜰 때 이미 그 자리에 있던 손은 한 번 뺐다가 다시 대야 한다
function hoverStep(now, dt) {
  for (const p of palms) { p.on = !noCam && body.have && now - p.seen < 260; if (p.on) { const s = toScr(p); p.sx = s.x; p.sy = s.y; } else p.slot = -1; }
  let h = -1, who = null;
  if (state === 'pick' || state === 'practice' || state === 'again') {
    const hit = [];
    for (const p of palms) {
      if (!p.on) continue; const z = zoneAt(p.sx, p.sy, p.slot); p.slot = z; if (p.stale && z !== p.staleZ) p.stale = false;
      if (z < 0 || p.stale || cst[z] !== 'open') continue; if (!hit.includes(z)) hit.push(z); if (h < 0) { h = z; who = p; }
    }
    if (hit.length > 1 && state !== 'practice') { h = -1; twoT += dt; if (twoT > 1.3 && now - twoSaid > 8000) { twoSaid = now; hint('한 손만 뻗어 봐요', 2.6); } } else twoT = 0; // 두 손이 서로 다른 카드에 있으면 고르지 않는다
  } else for (const p of palms) if (p.on) p.slot = zoneAt(p.sx, p.sy, p.slot);
  for (let i = 0; i < 4; i++) {
    if (i === h) { prog[i] = Math.min(1, prog[i] + dt / (state === 'again' ? DWELL * (i === 2 ? 2.2 : 1.4) : DWELL)); inAt[i] = now; } else if (prog[i] > 0 && now - inAt[i] > GRACE) prog[i] = Math.max(0, prog[i] - dt / 0.45);
    const el = cards[i]; if (el._p !== prog[i]) { el._p = prog[i]; el.style.setProperty('--p', prog[i].toFixed(3)); } el.classList.toggle('hot', i === h);
  }
  hover(h >= 0 ? prog[h] : 0);
  if (h >= 0 && Math.random() < 0.7) { const c = L.cards[h], d = Math.hypot(c.cx - who.sx, c.cy - who.sy) || 1, v = L.H * 1.5; parts.push({ kind: 'dot', x: who.sx, y: who.sy, vx: (c.cx - who.sx) / d * v + rnd(-1, 1) * L.H * 0.12, vy: (c.cy - who.sy) / d * v + rnd(-1, 1) * L.H * 0.12, g: 0, age: 0, life: Math.min(0.5, d / v), r: rnd(0.006, 0.013) * L.H, hue: 48 }); }
  if (h >= 0 && prog[h] >= 1) { prog.fill(0); palms.forEach(p => { p.stale = true; p.staleZ = p.slot; }); select(h, { x: who.sx, y: who.sy }); }
  return h >= 0;
}

// ───────── 글자 넣기 ─────────
let sayT = 0, reading = false; // reading: 문제나 보기를 이어서 읽어 주는 중
function hint(text, sec) { say(text, sec); if (!speaking && !reading) tell(text); } // 도와주는 말은 아래 한 줄에 쓰고, 다른 말을 하는 중이 아니면 목소리로도 들려준다
function say(text, sec = 3.2) { clearTimeout(sayT); if (!text) { sayEl.classList.remove('on'); return; } sayEl.textContent = text; sayEl.classList.add('on'); if (sec) sayT = setTimeout(() => sayEl.classList.remove('on'), sec * 1000); }
function fitQ() { // 세어 볼 그림이 있으면 그림을 크게, 글은 작게(글은 어차피 읽어 준다)
  let f = qpic.textContent ? 4.2 : 5.6; const max = qbar.clientHeight * 0.94; qtext.style.fontSize = `calc(var(--h)*${f})`;
  while ((qtext.scrollHeight > max || qtext.scrollWidth > qtext.clientWidth + 1) && f > 2.7) { f -= 0.2; qtext.style.fontSize = `calc(var(--h)*${f})`; }
}
const glyphs = s => s.match(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu) || [];
function setQ(text) {
  const ls = text.split('\n'); let pic = ls.slice(0, -1).join(' '); const g = glyphs(pic), two = g.length > 5 && g.join('') === pic.replace(/\s/g, '');
  if (two) pic = g.reduce((s, x, i) => s + (i && i % 5 === 0 ? '\n' : '') + x, ''); // 여섯 개부터는 다섯 개씩 줄을 바꿔 세기 쉽게(글은 그 옆에 둔다)
  qtext.classList.toggle('two', two); qpic.textContent = pic; qmain.textContent = ls[ls.length - 1]; qbar.classList.add('on'); fitQ();
}
function setCard(i, text) { // 글자 수에 맞춰 크게, 넘치면 줄인다
  const el = cards[i], t = el.querySelector('.txt'), [a, b] = text.split('\n'), n = [...(b ?? a)].length; el._text = text;
  if (b === undefined) t.textContent = text; else { const ic = document.createElement('b'); ic.className = 'ico'; ic.textContent = a; t.replaceChildren(ic, b); } // '그림\n낱말'이면 그림을 위에 크게 놓는다
  let f = n <= 2 ? 11 : n <= 4 ? 8.4 : n <= 6 ? 6.8 : 5.8, guard = 0; el.style.fontSize = `calc(var(--h)*${f})`;
  const cs = getComputedStyle(el), maxW = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 0.5, maxH = el.clientHeight * 0.86; // 띄어쓰기가 있으면 두 줄로 나뉘고, 한 낱말이 칸보다 길 때만 줄어든다
  while ((t.offsetWidth > maxW || t.offsetHeight > maxH) && guard++ < 36) { f = Math.round(f * 97) / 100; el.style.fontSize = `calc(var(--h)*${f})`; }
}
function showCard(i, text, delay = 0) { const el = cards[i]; el.className = 'card'; setCard(i, text); cst[i] = 'open'; prog[i] = 0; const g = flow; setTimeout(() => { if (g === flow && cst[i] === 'open') { el.classList.add('on'); sfx.pop(i); } }, delay); }
function hideCards() { cards.forEach((el, i) => { el.classList.remove('on', 'hot', 'read'); cst[i] = 'hide'; prog[i] = 0; }); }
function face(el, name) { const s = `img/${name}.webp`; if (!el.src.endsWith(s)) el.src = s; }
function hop(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
let kkT = 0; function kkomiFace(n, sec) { clearTimeout(kkT); face(kkomi, 'k_' + n); if (n !== 'idle') hop(kkomi, 'hop'); if (sec) kkT = setTimeout(() => face(kkomi, 'k_idle'), sec * 1000); }

// ───────── 안개에서 나오는 친구들 ─────────
let friendOrder = [];
function placeFriends() { [...friendsEl.children].forEach((el, i) => { el.style.right = L.SX + L.SW * 0.02 + i * L.H * 0.21 + 'px'; }); }
function addFriend(k) { const n = friendOrder[k]; if (!n) return; const el = new Image(); el.className = 'friend'; el.alt = ''; el.src = `img/f_${n}_b.webp`; friendsEl.append(el); placeFriends(); sfx.friend(); const r = el.getBoundingClientRect(); burst(r.left + L.H * 0.09, r.top + L.H * 0.1, 14, 0.5); setTimeout(() => { el.src = `img/f_${n}_a.webp`; }, 900); }

// ───────── 문제 고르기 ─────────
const kindOf = r => r[2].replace(/[0-9\s'"‘’“”,.?ㄱ-ㅎㅏ-ㅣ]/g, '').slice(-9); // 비슷한 꼴의 문제(숫자만 다른 것 등)를 한 판에 하나씩만
const seenList = () => { try { return JSON.parse(localStorage.getItem('jqwar_seen') || '[]'); } catch { return []; } };
function markSeen(id) { try { const s = seenList().filter(x => x !== id); s.push(id); localStorage.setItem('jqwar_seen', JSON.stringify(s.slice(-240))); } catch {} }
function choose(n) {
  const old = new Set(seenList()), pool = BANK.filter(r => r[1] === grade), out = [], kinds = new Set();
  const take = s => { const c = shuffle(pool.filter(r => (s < 0 || r[6] === s) && !out.includes(r) && !kinds.has(kindOf(r)))).sort((a, b) => old.has(a[0]) - old.has(b[0])); if (!c.length) return false; out.push(c[0]); kinds.add(kindOf(c[0])); return true; };
  // 과목을 고루: 초1은 수학 3·국어 2·사회 2·생활 2, 유치원은 과학 3·수학 3·논리 2·생활 1·사회 1, 나머지는 아무 과목
  for (const [s, c] of grade ? [[1, 3], [0, 2], [3, 2], [4, 2]] : [[2, 3], [1, 3], [5, 2], [4, 1], [3, 1]]) for (let i = 0; i < c; i++) take(s);
  while (out.length < n && take(-1));
  shuffle(out); const e = out.findIndex(r => r[8] === 1); if (e > 0) [out[0], out[e]] = [out[e], out[0]]; // 첫 문제는 쉬운 것으로
  return out.slice(0, n);
}

// ───────── 놀이 흐름 ─────────
function enterFind() { setState('find'); hideCards(); kkomi.classList.remove('away'); kkomiFace('idle'); face(tori, 'tori_point'); const t = '화면에 몸이 보이게 뒤로 가 볼까요?'; setQ(t); tell(t); }
function enterPractice() { setState('practice'); const t = '손을 쭉 뻗어서 반짝이는 카드를 만져 보세요!'; setQ(t); tell(t); showCard(0, '✋ 여기!'); showCard(1, '여기! ✋', 120); stalePalms(); }
function practiceDone(i, at) {
  setState('ready'); stopSpeak(); hover(0); sfx.right(); cards[i].classList.add('right'); cards[1 - i].classList.add('gone'); const c = L.cards[i]; if (at) beams.push({ x0: at.x, y0: at.y, x1: c.cx, y1: c.cy, age: 0 }); burst(c.cx, c.cy, 30);
  face(tori, 'tori_yay'); hop(tori, 'yay'); say('잘했어요!', 1.5); later(1.4, () => { hideCards(); introDone ? newRound() : intro(); });
}
function intro() { setState('intro'); introDone = true; face(tori, 'tori_point'); const t = '잊음의 안개가 꼈어요! 문제를 맞히면 등불 빛이 안개를 걷어 줘요.'; setQ(t); tell(t, () => later(0.4, newRound)); }
const fogR = n => n >= N ? L.H * 3 : L.H * (0.56 + 0.115 * n); // 맞힐수록 넓어지는 밝은 자리
function newRound() { round++; list = choose(N); qi = 0; cleared = 0; fog.to = fogR(0); friendsEl.textContent = ''; friendOrder = shuffle(['slime', 'fire', 'bat', 'yeti']); finaleOn = false; bigEl.classList.remove('on'); kkomi.classList.remove('away'); ask(); }
function ask() {
  setState('ask'); reading = true; hideCards(); say(''); const q = list[qi], order = shuffle([0, 1, 2, 3]);
  cur = { id: q[0], text: q[2], opts: order.map(o => q[3][o]), right: order.indexOf(q[4]), expl: q[5] }; wrongs = 0;
  face(tori, 'tori_point'); kkomiFace('idle'); view.refit = true; setQ(cur.text); tell(cur.text, () => later(0.15, open)); // 다 읽어 준 다음에 카드를 연다
}
function open() { setState('pick'); cur.opts.forEach((t, i) => showCard(i, t, i * 90)); stalePalms(); if (grade === 0) later(0.6, () => readOpts(0)); else idle(); }
function readOpts(i) { // 유치원은 보기도 하나씩 읽어 준다
  if (i >= 4) { cards.forEach(c => c.classList.remove('read')); idle(); return; } if (cst[i] !== 'open') return readOpts(i + 1);
  cards.forEach((c, j) => c.classList.toggle('read', j === i)); tell(cur.opts[i], () => later(0.12, () => readOpts(i + 1)));
}
function idle() { reading = false; clearTimeout(idleT); idleT = later(15, () => noCam || body.have ? tell(cur.text, idle) : idle()); } // 한참 안 고르면 문제를 다시 읽어 준다(앞에 아무도 없으면 조용히 기다린다)
function select(i, at) {
  if (state === 'practice') return practiceDone(i, at);
  if (state === 'again') { if (cst[i] !== 'open') return; sfx.pop(i); return i === 3 ? newRound() : quit(); }
  if (state !== 'pick' || cst[i] !== 'open') return;
  i === cur.right ? right(i, at) : wrong(i);
}
function right(i, at) {
  const first = wrongs === 0; setState('right'); stopSpeak(); clearTimeout(idleT); hover(0); cleared++; markSeen(cur.id);
  cards.forEach((c, j) => { c.classList.remove('hot', 'read'); c.classList.add(j === i ? 'right' : 'gone'); });
  sfx.right(); const c = L.cards[i]; if (at) beams.push({ x0: at.x, y0: at.y, x1: c.cx, y1: c.cy, age: 0 }); burst(c.cx, c.cy, first ? 46 : 24);
  const b = bodyScr(); rings.push({ x: b.x, y: b.y, age: 0 }); fog.to = fogR(cleared); hiss(0.1, 1, 0.16, 250, 1800); // 등불 빛이 퍼지며 안개가 걷힌다
  face(tori, 'tori_yay'); hop(tori, 'yay');
  const kr = kkomi.getBoundingClientRect(); flyTo(c.cx, c.cy, kr.left + kr.width * 0.66, kr.top + kr.height * 0.36, first ? 7 : 4, () => { kkomiFace('eat', 1.5); sfx.yum(); }); // 반짝이는 꼬미가 냠
  if (cleared % 3 === 0 && cleared < N) later(0.9, () => addFriend(cleared / 3 - 1));
  if (first) later(1.9, next); else later(0.8, () => { say(cur.expl, 0); tell(cur.expl, () => later(0.7, next)); }); // 틀렸다가 맞히면 풀이를 들려준다
}
function wrong(i) {
  wrongs++; cst[i] = 'off'; prog[i] = 0; const el = cards[i]; cards.forEach(c => c.classList.remove('read')); el.classList.remove('hot'); el.classList.add('shake'); setTimeout(() => { el.classList.remove('shake'); if (cst[i] === 'off') el.classList.add('off'); }, 480);
  sfx.wrong(); kkomiFace('sad', 1.4); const t = pick(['괜찮아요! 다시 골라 봐요', '아쉬워요! 한 번 더 골라 봐요', '다른 카드를 골라 볼까요?']); say(t, 2.6); tell(t); idle();
}
function next() { qi++; qi >= list.length ? finale() : ask(); }
function finale() {
  setState('finale'); hideCards(); qbar.classList.remove('on'); say(''); kkomi.classList.add('away'); fog.to = fogR(N); finaleOn = true; fold = 0; finaleKind = round % 2 ? 'wing' : 'rainbow'; finaleAt = performance.now();
  sfx.fanfare(); bigEl.textContent = '안개가 모두 걷혔어요!'; bigEl.classList.add('on'); const b = bodyScr(); rings.push({ x: b.x, y: b.y, age: 0 }); burst(b.x, b.y - L.H * 0.1, 36, 1.3);
  const t = noCam ? '모두 맞혔어요! 정말 잘했어요!' : finaleKind === 'wing' ? '등불 빛으로 날개가 생겼어요! 두 팔을 흔들어 날아 봐요!' : '손끝에서 무지개가 나와요! 두 팔을 크게 흔들어 봐요!';
  later(1.5, () => { say(t, 6); tell(t); }); later(noCam ? 5 : 10.5, again);
}
function again() { // 자주 쓰는 오른손 쪽에 '한 번 더'를 두고, '그만하기'는 더 오래 대고 있어야 골라진다
  setState('again'); reading = true; bigEl.classList.remove('on'); showCard(2, '🏠\n그만하기'); showCard(3, '🔄\n한 번 더', 100); stalePalms();
  const t = noCam ? '한 번 더 할까요?' : round % 2 ? '안개를 또 걷으면 손끝에서 무지개가 나와요!' : '안개를 또 걷으면 빛나는 날개가 생겨요!'; // 다음 판에 생길 마법을 미리 알려 준다
  say(t, 8); tell(t, () => later(0.2, () => readAgain(0)));
}
function readAgain(k) { // 글을 몰라도 고를 수 있게 카드를 하나씩 짚으며 읽어 준다
  const i = [3, 2][k]; cards.forEach((c, j) => c.classList.toggle('read', j === i)); if (k < 2) tell(['한 번 더', '그만하기'][k], () => later(0.15, () => readAgain(k + 1))); else reading = false;
}
function quit() {
  setState('home'); reading = false; stopSpeak(); hover(0); hideCards(); qbar.classList.remove('on'); say(''); bigEl.classList.remove('on'); friendsEl.textContent = ''; kkomi.classList.add('away'); finaleOn = false; parts.length = rings.length = beams.length = 0;
  hud.hidden = true; home.hidden = false; const s = cam.srcObject; if (s) { s.getTracks().forEach(t => t.stop()); cam.srcObject = null; } body.have = false; keepAwake(false); endFull();
}

// ───────── 안개 ─────────
const fog = { R: 1, to: 1, x: 0, y: 0 }; let noiseC = null, fogOff = false;
function mkNoise() { // 이어 붙여도 티가 안 나는 구름 무늬
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), lat = {};
  const val = (o, x, y) => { const k = o + ':' + x + ':' + y; return lat[k] ??= Math.random(); }, sm = t => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0, amp = 0.55; for (const per of [4, 8, 16]) { const fx_ = x / n * per, fy_ = y / n * per, x0 = Math.floor(fx_), y0 = Math.floor(fy_), tx = sm(fx_ - x0), ty = sm(fy_ - y0), w = (a, b) => val(per, a % per, b % per); v += amp * ((w(x0, y0) * (1 - tx) + w(x0 + 1, y0) * tx) * (1 - ty) + (w(x0, y0 + 1) * (1 - tx) + w(x0 + 1, y0 + 1) * tx) * ty); amp *= 0.5; }
    const i = (y * n + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = clamp((v - 0.36) * 2.4, 0, 1) * 255;
  }
  g.putImageData(im, 0, 0); return c;
}
function drawFog(now, dt) {
  const w = fogC.width, h = fogC.height, s = w / L.W, b = bodyScr(), t = 1 - Math.exp(-dt / 0.3);
  fog.x += (b.x - fog.x) * t; fog.y += (b.y - fog.y) * t; fog.R += (fog.to - fog.R) * (1 - Math.exp(-dt / 0.4));
  if (state === 'home' || fog.R > L.H * 2.6) { if (!fogOff) { fg.clearRect(0, 0, w, h); fogOff = true; } return; } fogOff = false;
  fg.globalCompositeOperation = 'source-over'; fg.globalAlpha = 1; fg.clearRect(0, 0, w, h);
  const gr = fg.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(206,203,246,.95)'); gr.addColorStop(1, 'rgba(146,141,220,.95)'); fg.fillStyle = gr; fg.fillRect(0, 0, w, h);
  noiseC ||= mkNoise(); const tile = h * 1.5; // 천천히 흐르는 안개 결 두 겹
  for (const [sp, a, off] of [[14, 0.5, 0], [-9, 0.35, tile * 0.37]]) { fg.globalAlpha = a; const ox = ((now / 1000 * sp * s + off) % tile + tile) % tile - tile; for (let x = ox; x < w; x += tile) for (let y = -off % tile; y < h; y += tile) fg.drawImage(noiseC, x, y, tile, tile); }
  fg.globalAlpha = 1; fg.globalCompositeOperation = 'destination-out'; // 등불 빛이 닿는 곳은 안개를 걷어 낸다
  const hole = (x, y, r, a) => { const g = fg.createRadialGradient(x * s, y * s, r * s * 0.5, x * s, y * s, r * s); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); fg.fillStyle = g; fg.fillRect((x - r) * s, (y - r) * s, r * 2 * s, r * 2 * s); };
  hole(fog.x, fog.y, fog.R, 1); for (const p of palms) if (p.on) hole(p.sx, p.sy, L.H * 0.2, 0.8); // 손에 든 빛
  fg.globalCompositeOperation = 'source-over';
}

// ───────── 반짝이, 빛줄기 ─────────
const parts = [], rings = [], beams = [], HUES = [48, 48, 42, 55, 330, 195, 150];
const GLOW = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,244,190,.95)'); r.addColorStop(0.35, 'rgba(255,200,60,.45)'); r.addColorStop(1, 'rgba(255,183,3,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c; })();
const starC = {}; function starImg(hue) { return starC[hue] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 13 : 29; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = `hsl(${hue},95%,52%)`; g.stroke(); g.fillStyle = `hsl(${hue},100%,68%)`; g.fill(); g.beginPath(); g.arc(-4, -6, 7, 0, 7); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); return c; })(); }
const HAND = (() => { // 손에 든 별. 금빛이 차오른 카드 위에서도 보이게 짙은 테두리를 두른다
  const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'); g.translate(96, 96); g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 32 : 72; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round';
  g.lineWidth = 32; g.strokeStyle = '#3a2a8c'; g.stroke(); g.lineWidth = 10; g.strokeStyle = '#ff9f1c'; g.stroke(); g.fillStyle = '#ffe566'; g.fill(); g.beginPath(); g.arc(-10, -16, 14, 0, 7); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); return c;
})();
function drawStar(x, y, r, rot, hue) { fx.save(); fx.translate(x, y); fx.rotate(rot); fx.drawImage(starImg(hue), -r, -r, r * 2, r * 2); fx.restore(); }
function burst(x, y, n, sp = 1) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(0.25, 1) * L.H * 0.75 * sp; parts.push({ kind: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - L.H * 0.18, g: L.H * 1.0, age: 0, life: rnd(0.6, 1.15), r: rnd(0.012, 0.03) * L.H, rot: rnd(0, 6.28), vr: rnd(-7, 7), hue: pick(HUES) }); } }
function flyTo(x0, y0, x1, y1, n, cb) { for (let i = 0; i < n; i++) parts.push({ kind: 'fly', x0, y0, x1, y1, mx: (x0 + x1) / 2 + rnd(-0.2, 0.2) * L.H, my: Math.min(y0, y1) - rnd(0.1, 0.35) * L.H, age: -i * 0.06, life: rnd(0.6, 0.8), r: rnd(0.016, 0.028) * L.H, rot: rnd(0, 6), vr: rnd(-8, 8), hue: 48, cb: i === 0 ? cb : null }); }
function drawParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.age += dt; if (p.age >= p.life) { p.cb && p.cb(); parts.splice(i, 1); continue; } if (p.age < 0) continue; const t = p.age / p.life;
    if (p.kind === 'fly') { const u = t * t * (3 - 2 * t), a = 1 - u; p.x = a * a * p.x0 + 2 * a * u * p.mx + u * u * p.x1; p.y = a * a * p.y0 + 2 * a * u * p.my + u * u * p.y1; p.rot += p.vr * dt; fx.globalAlpha = 1; drawStar(p.x, p.y, p.r * (1 - u * 0.3), p.rot, p.hue); continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'dot') { fx.globalCompositeOperation = 'lighter'; fx.globalAlpha = 1 - t; fx.drawImage(GLOW, p.x - p.r * 2, p.y - p.r * 2, p.r * 4, p.r * 4); fx.globalCompositeOperation = 'source-over'; continue; }
    p.rot += p.vr * dt; fx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3; drawStar(p.x, p.y, p.r * (0.6 + 0.4 * Math.min(1, t * 6)), p.rot, p.hue);
  }
  fx.globalAlpha = 1;
}
function drawFx(now, dt) {
  fx.setTransform(fxScale, 0, 0, fxScale, 0, 0); fx.clearRect(0, 0, L.W, L.H); if (fx0C.hidden === finaleOn) fx0C.hidden = !finaleOn; if (state === 'home') return;
  if (finaleOn) { fx = fxLow; fx.setTransform(fxScale, 0, 0, fxScale, 0, 0); fx.clearRect(0, 0, L.W, L.H); try { drawFinale(now, dt); } finally { fx = fxTop; } } // 날개·무지개·왕관은 아래 층에
  for (const p of palms) { // 손에 든 등불 빛(카메라가 손을 보고 있다는 표시이기도 하다)
    if (!p.on) continue; const r = L.H * 0.075 * (1 + Math.sin(now / 180 + p.k * 2) * 0.06), a = p.stale && p.slot >= 0 && (state === 'pick' || state === 'practice' || state === 'again') ? 0.45 : 1, m = L.H * 0.05, x = clamp(p.sx, m, L.W - m), y = clamp(p.sy, m, L.H - m); // 손이 화면 밖으로 조금 나가도 별은 화면 가장자리에 남겨 둔다
    fx.globalCompositeOperation = 'lighter'; fx.globalAlpha = 0.9 * a; fx.drawImage(GLOW, x - r * 1.9, y - r * 1.9, r * 3.8, r * 3.8); fx.globalCompositeOperation = 'source-over'; fx.globalAlpha = a; fx.save(); fx.translate(x, y); fx.rotate(now / 900 + p.k * 2); fx.drawImage(HAND, -r * 0.72, -r * 0.72, r * 1.44, r * 1.44); fx.restore(); fx.globalAlpha = 1;
  }
  for (let i = beams.length - 1; i >= 0; i--) { // 손에서 카드로 뻗는 빛줄기
    const b = beams[i]; b.age += dt; const t = b.age / 0.34; if (t >= 1) { beams.splice(i, 1); continue; }
    fx.globalCompositeOperation = 'lighter'; fx.lineCap = 'round'; fx.beginPath(); fx.moveTo(b.x0, b.y0); fx.lineTo(b.x1, b.y1); fx.strokeStyle = `rgba(255,205,90,${1 - t})`; fx.lineWidth = L.H * 0.04 * (1 - t * 0.5); fx.stroke(); fx.strokeStyle = `rgba(255,255,255,${1 - t})`; fx.lineWidth = L.H * 0.014; fx.stroke(); fx.globalCompositeOperation = 'source-over';
  }
  for (let i = rings.length - 1; i >= 0; i--) { // 몸에서 퍼지는 빛 고리
    const r = rings[i]; r.age += dt; const t = r.age / 1.0; if (t >= 1) { rings.splice(i, 1); continue; } const e = 1 - (1 - t) * (1 - t);
    fx.globalCompositeOperation = 'lighter'; fx.beginPath(); fx.arc(r.x, r.y, e * Math.hypot(L.W, L.H) * 0.75, 0, 7);
    for (const [w, a, c] of [[0.11, 0.16, '255,200,90'], [0.06, 0.3, '255,225,140'], [0.016, 0.7, '255,255,235']]) { fx.strokeStyle = `rgba(${c},${(1 - t) * a})`; fx.lineWidth = L.H * w * (1 - t * 0.5); fx.stroke(); } fx.globalCompositeOperation = 'source-over';
  }
  drawParts(dt);
  if (DEBUG) drawDebug();
}

// ───────── 다 맞힌 뒤: 날개 또는 무지개 ─────────
const wing = [{ a: 0, v: 0, at: 0 }, { a: 0, v: 0, at: 0 }]; let fold = 0; // fold: 다시 할지 고를 때는 카드를 가리지 않게 날개를 접는다
function drawWing(x, y, dir, ang, s, open) {
  fx.save(); fx.translate(x, y); fx.scale(dir * s * open, s * open); fx.rotate(-(ang * 0.5 + 0.55));
  fx.beginPath(); fx.moveTo(0, 0); fx.quadraticCurveTo(0.45, -0.75, 1, -0.82); fx.quadraticCurveTo(1.6, -0.95, 2.15, -0.55); fx.quadraticCurveTo(1.75, -0.45, 1.6, -0.05); fx.quadraticCurveTo(1.3, -0.3, 1.05, 0.25); fx.quadraticCurveTo(0.8, -0.05, 0.45, 0.42); fx.quadraticCurveTo(0.3, 0.15, 0, 0); fx.closePath();
  const g = fx.createLinearGradient(0, -0.9, 1.7, 0.4); g.addColorStop(0, '#ffe08a'); g.addColorStop(0.5, '#ffb238'); g.addColorStop(1, '#f77f00'); fx.fillStyle = g; fx.globalAlpha = 0.94; fx.fill(); fx.globalAlpha = 1;
  fx.lineJoin = 'round'; fx.lineCap = 'round'; fx.strokeStyle = '#c85a00'; fx.lineWidth = 0.05; fx.stroke();
  fx.beginPath(); for (const [tx, ty] of [[1.6, -0.05], [1.05, 0.25], [0.45, 0.42]]) { fx.moveTo(1, -0.82); fx.quadraticCurveTo((1 + tx) / 2 + 0.12, (ty - 0.82) / 2 - 0.1, tx, ty); } fx.strokeStyle = '#e36414'; fx.lineWidth = 0.035; fx.stroke();
  fx.beginPath(); fx.moveTo(0, 0); fx.quadraticCurveTo(0.45, -0.75, 1, -0.82); fx.quadraticCurveTo(1.6, -0.95, 2.15, -0.55); fx.strokeStyle = '#fff1c2'; fx.lineWidth = 0.03; fx.stroke();
  fx.restore();
}
function drawFinale(now, dt) {
  const t = (now - finaleAt) / 1000, open = 1 - Math.pow(1 - Math.min(1, t / 0.9), 3); fold += ((state === 'again' ? 1 : 0) - fold) * (1 - Math.exp(-dt / 0.25)); const wo = open * (1 - 0.45 * fold);
  if (Math.random() < dt * 10) parts.push({ kind: 'star', x: rnd(0, L.W), y: -L.H * 0.03, vx: rnd(-0.03, 0.03) * L.H, vy: rnd(0.12, 0.3) * L.H, g: L.H * 0.05, age: 0, life: rnd(2.2, 3.6), r: rnd(0.008, 0.02) * L.H, rot: rnd(0, 6), vr: rnd(-3, 3), hue: pick(HUES) }); // 별가루
  if (noCam || !body.have || !fresh(J[11]) || !fresh(J[12])) return;
  const sh = [toScr(J[11]), toScr(J[12])], U = body.U * view.k, cx = (sh[0].x + sh[1].x) / 2, cy = (sh[0].y + sh[1].y) / 2;
  if (finaleKind === 'wing') {
    for (let k = 0; k < 2; k++) { // 팔을 올리고 내리는 대로 날개가 움직인다
      const w = wing[k], el = fresh(J[13 + k]) ? toScr(J[13 + k]) : { x: sh[k].x + (k ? 1 : -1) * U, y: sh[k].y + U }, ang = Math.atan2(sh[k].y - el.y, Math.abs(el.x - sh[k].x) + 1e-3), prev = w.a;
      w.a += (ang - w.a) * (1 - Math.exp(-dt / 0.07)); w.v = (w.a - prev) / Math.max(dt, 1e-3);
      const rx = sh[k].x + (cx - sh[k].x) * 0.3, ry = sh[k].y - U * 0.1, dir = k ? 1 : -1, s = U * 1.05;
      drawWing(rx, ry, dir, w.a + Math.sin(now / 260 + k) * 0.05, s, wo);
      if (Math.abs(w.v) > 3.2 && now - w.at > 260) { w.at = now; sfx.flap(); const th = w.a * 0.5 + 0.55, tx = rx + dir * s * wo * (2.15 * Math.cos(th) - 0.55 * Math.sin(th)) * 0.9, ty = ry - s * wo * (2.15 * Math.sin(th) + 0.55 * Math.cos(th)) * 0.9; for (let i = 0; i < 5; i++) parts.push({ kind: 'star', x: tx, y: ty, vx: dir * rnd(0.05, 0.4) * L.H, vy: rnd(-0.1, 0.35) * L.H, g: L.H * 0.5, age: 0, life: rnd(0.5, 0.9), r: rnd(0.01, 0.022) * L.H, rot: rnd(0, 6), vr: rnd(-8, 8), hue: pick(HUES) }); }
    }
  } else {
    const cols = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93']; fx.lineCap = 'round';
    for (const p of palms) { // 손이 지나간 길에 무지개 띠
      if (p.on) { const q = p.trail[p.trail.length - 1]; if (!q || Math.hypot(q.x - p.sx, q.y - p.sy) > L.H * 0.012) p.trail.push({ x: p.sx, y: p.sy, t: now }); } while (p.trail.length && now - p.trail[0].t > 900) p.trail.shift();
      for (let c = 0; c < 6; c++) { fx.strokeStyle = cols[c]; for (let i = 1; i < p.trail.length; i++) { const a = p.trail[i - 1], b = p.trail[i], f = 1 - (now - b.t) / 900; fx.globalAlpha = f * 0.9 * (1 - 0.5 * fold); fx.lineWidth = L.H * (0.1 - c * 0.016) * (0.35 + f * 0.65) * (1 - 0.35 * fold); fx.beginPath(); fx.moveTo(a.x, a.y); fx.lineTo(b.x, b.y); fx.stroke(); } }
      fx.globalAlpha = 1;
    }
  }
  if (fresh(J[0])) { const n = toScr(J[0]), hy = n.y - U * 0.82, bob = Math.sin(now / 300) * U * 0.03; fx.globalCompositeOperation = 'lighter'; fx.globalAlpha = 0.7 * open; fx.drawImage(GLOW, n.x - U * 0.7, hy - U * 0.7, U * 1.4, U * 1.4); fx.globalCompositeOperation = 'source-over'; fx.globalAlpha = open; drawStar(n.x - U * 0.36, hy + U * 0.1 + bob, U * 0.13, -0.3, 195); drawStar(n.x + U * 0.36, hy + U * 0.1 - bob, U * 0.13, 0.3, 330); drawStar(n.x, hy - U * 0.04, U * 0.22 * open, Math.sin(now / 500) * 0.2, 48); fx.globalAlpha = 1; } // 머리 위 별 왕관
  // 어깨에 올라탄 토리, 옆을 나는 꼬미
  const ti = IMG.tori_yay, ki = IMG.k_fly, pop = clamp((t - 0.5) / 0.5, 0, 1), e = pop * pop * (3 - 2 * pop);
  if (ti.complete && ti.naturalWidth && e > 0) { const h = U * 1.0 * e, w = h * ti.naturalWidth / ti.naturalHeight, bob = Math.abs(Math.sin(now / 240)) * U * 0.08; fx.drawImage(ti, sh[0].x - U * 0.42 - w / 2, sh[0].y - h * 0.95 - bob, w, h); }
  if (ki.complete && ki.naturalWidth && e > 0) { const h = U * 0.85 * e, w = h * ki.naturalWidth / ki.naturalHeight, ox = sh[1].x + U * 0.85 + Math.cos(now / 520) * U * 0.22, oy = sh[1].y - U * 1.15 + Math.sin(now / 390) * U * 0.16; fx.save(); fx.translate(ox, oy); fx.scale(-1, 1); fx.drawImage(ki, -w / 2, -h / 2, w, h); fx.restore(); }
}
function drawDebug() {
  fx.lineWidth = 1; L.zones.forEach((z, i) => { fx.strokeStyle = cst[i] === 'open' ? '#0f0' : '#f008'; fx.strokeRect(z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0); });
  for (const i of JI) if (fresh(J[i])) { const s = toScr(J[i]); fx.fillStyle = '#0ff'; fx.fillRect(s.x - 3, s.y - 3, 6, 6); }
  fx.fillStyle = '#000a'; fx.fillRect(0, L.H - 22, L.W, 22); fx.fillStyle = '#fff'; fx.font = '13px monospace'; fx.fillText(`${state} q${qi + 1} 맞힘${cleared} 몸${body.have ? 'O' : 'X'} U=${body.U.toFixed(3)} 확대=${(view.k / Math.max(L.H, L.W / A)).toFixed(2)} 손[${palms.map(p => p.on ? p.slot + (p.stale ? 's' : '') : '-')}] 진행[${prog.map(p => p.toFixed(1))}]`, 8, L.H - 6);
}

// ───────── 시작, 끝 ─────────
let wake = null; // 손을 안 대고 하는 놀이라 그냥 두면 화면이 꺼진다
async function keepAwake(on) {
  try { if (on) { if (!wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } else if (wake) { const w = wake; wake = null; await w.release(); } } catch {}
}
const COARSE = matchMedia('(pointer: coarse)').matches; // 태블릿·휴대폰
let autoFull = false;
function goFull() { // 태블릿·휴대폰에서는 시작할 때 화면 가득, 가로로
  const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen; if (!COARSE || !f || document.fullscreenElement || document.webkitFullscreenElement) return;
  try { Promise.resolve(f.call(el)).then(() => { autoFull = true; return screen.orientation?.lock?.('landscape'); }).catch(() => {}); } catch {}
}
function endFull() { // 시작할 때 스스로 키운 화면만 되돌린다(사용자가 전체화면 버튼으로 키운 것은 그대로)
  if (!autoFull) return; autoFull = false; try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (document.webkitFullscreenElement) document.webkitExitFullscreen(); } catch {}
}
let poseMod = null, poseReady = null, tracking = false, busy = false;
async function start(fingers) {
  if (busy) return; busy = true; goBtn.disabled = true; note.classList.remove('err'); goFull(); audioInit(); if (synth) try { synth.cancel(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch {} // 목소리는 누른 순간에 한 번 열어 둬야 한다
  noCam = !!fingers; cam.hidden = noCam || SIM !== null;
  try {
    if (SIM !== null) simInit();
    else if (!noCam) {
      note.textContent = '카메라를 켜고 몸 인식을 준비하고 있어요…';
      poseMod ||= await import('./pose.js?v=1'); poseReady ||= poseMod.loadPose(1).catch(e => { poseReady = null; throw e; }); // 카메라만 실패했을 때는 받아 둔 몸 인식을 그대로 쓴다
      await Promise.all([poseMod.openCamera(cam, { hd: true }), poseReady]);
      cam.style.width = cam.videoWidth + 'px'; cam.style.height = cam.videoHeight + 'px'; A = cam.videoWidth / cam.videoHeight;
      if (!tracking) { tracking = true; poseMod.track(cam, onPose); }
    }
  } catch (e) {
    console.error(e); const s = cam.srcObject; if (s) { s.getTracks().forEach(t => t.stop()); cam.srcObject = null; }
    note.textContent = e.name === 'NotAllowedError' ? '카메라를 쓸 수 없어요. 주소창에서 카메라를 허용한 뒤 다시 눌러 주세요.' : e.name === 'Insecure' ? '이 주소에서는 카메라를 켤 수 없어요. https로 시작하는 주소가 필요해요.' : e.name === 'NotFoundError' || e.name === 'OverconstrainedError' ? '카메라를 찾지 못했어요.' : '준비하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
    note.classList.add('err'); touchBtn.hidden = false; busy = false; goBtn.disabled = false; endFull(); return;
  }
  busy = false; goBtn.disabled = false; note.textContent = NOTE; home.hidden = true; hud.hidden = false; body.have = false; body.seen = -1e9; round = 0; keepAwake(true); hintAt = performance.now() - 14000; lostSaid = false; lostN = 0; lostAt = -1e9; reading = false; fog.to = fog.R = fogR(0); const g = goal(); Object.assign(view, g, { refit: false, bad: 0 });
  if (noCam) { kkomi.classList.remove('away'); introDone ? newRound() : intro(); } else enterFind();
}
goBtn.onclick = () => start(false); touchBtn.onclick = () => start(true); mountBar($('#gqBar'), { pick: false });
$('#quit').onclick = quit;
function setMute(m) { muted = m; sndBtn.classList.toggle('mute', m); try { localStorage.setItem('jqwar_mute', m ? '1' : '0'); } catch {} if (master) master.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, 0.05); if (m && synth) try { synth.cancel(); } catch {} }
sndBtn.onclick = () => setMute(!muted); sndBtn.classList.toggle('mute', muted);
cards.forEach((el, i) => { el.onclick = () => select(i, null); }); // 손가락으로 눌러도 된다
qbar.onclick = () => { if (state !== 'pick') return; cards.forEach(c => c.classList.remove('read')); tell(cur.text, idle); }; // 문제 칸을 누르면 문제를 다시 읽어 준다
const segs = $$('.seg button'), showGrade = () => segs.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.g === grade)));
segs.forEach(b => { b.onclick = () => { grade = +b.dataset.g; try { localStorage.setItem('jqwar_grade', String(grade)); } catch {} showGrade(); }; }); showGrade();
addEventListener('resize', layout);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state !== 'home') keepAwake(true); // 다른 곳에 다녀오면 풀리므로 다시 건다
  if (!ac) return; if (document.hidden) { ac.suspend(); if (synth) try { synth.pause(); } catch {} } else { ac.resume(); if (synth) try { synth.resume(); } catch {} }
});

// ───────── 몸이 안 보일 때 도와주기 ─────────
let lostSaid = false, lostN = 0, lostAt = -1e9, hintAt = 0;
function watchBody(now) {
  if (noCam || state === 'home') return;
  if (state === 'find' && body.have && now - body.since > 700) enterPractice();
  if (state === 'ask' || state === 'pick' || state === 'practice' || state === 'again') {
    if (!body.have && now - body.seen > 2500) { lostSaid = true; if (lostN < 3 && now - lostAt > 9000) { lostN++; lostAt = now; hint('몸이 보이게 화면 앞에 서 주세요', 0); } } // 세 번까지만 말해 준다(자리를 비운 집에서 계속 떠들지 않게)
    else if (lostSaid && body.have) { lostSaid = false; lostN = 0; lostAt = -1e9; say(''); }
  }
  if (body.have && now - hintAt > 20000 && (state === 'practice' || state === 'pick')) { // 너무 가깝거나 멀면 알려 준다
    const k0 = Math.max(L.H, L.W / A), want = L.UT / body.U;
    if (want < k0 * 0.74) { hintAt = now; hint('한 걸음 뒤로 가 볼까요?', 3.5); } else if (want > k0 * ZMAX * 1.25) { hintAt = now; hint('조금만 앞으로 와 볼까요?', 3.5); }
  }
}

// ───────── 가짜 몸(시험용) ─────────
const sim = { t: 0, acc: 0, pos: null, want: -1, key: '', at: 0, choice: -1, t0: 0, forced: null, gone: false, again: Q.has('again'), bg: null };
function simInit() {
  if (sim.bg) return; simCv.hidden = false; simCv.width = 1280; simCv.height = 720; simCv.style.width = '1280px'; simCv.style.height = '720px'; A = 1280 / 720;
  const c = sim.bg = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d');
  let gr = g.createLinearGradient(0, 0, 0, 560); gr.addColorStop(0, '#e9e2d3'); gr.addColorStop(1, '#d8cdb8'); g.fillStyle = gr; g.fillRect(0, 0, 1280, 560);
  gr = g.createLinearGradient(0, 560, 0, 720); gr.addColorStop(0, '#b98f65'); gr.addColorStop(1, '#9c7450'); g.fillStyle = gr; g.fillRect(0, 560, 1280, 160); g.fillStyle = '#f4efe4'; g.fillRect(0, 548, 1280, 14);
  g.fillStyle = '#fff'; g.fillRect(90, 90, 300, 250); g.fillStyle = '#a8d8f0'; g.fillRect(104, 104, 130, 222); g.fillRect(246, 104, 130, 222); g.fillStyle = '#cfeaf7'; g.fillRect(104, 104, 130, 80);
  g.fillStyle = '#7d8fb3'; g.beginPath(); g.roundRect(860, 400, 380, 190, 30); g.fill(); g.fillStyle = '#93a5c7'; g.beginPath(); g.roundRect(880, 350, 340, 120, 30); g.fill(); g.fillStyle = '#f2b5a0'; g.beginPath(); g.roundRect(910, 420, 90, 70, 18); g.fill();
  g.fillStyle = '#8a5a3c'; g.fillRect(560, 120, 150, 110); g.fillStyle = '#f7d488'; g.fillRect(572, 132, 126, 86); g.fillStyle = '#6a994e'; g.beginPath(); g.ellipse(470, 470, 46, 80, 0, 0, 7); g.fill(); g.fillStyle = '#bc6c25'; g.fillRect(445, 520, 50, 60);
}
function simStep(now, dt) {
  sim.t += dt; const U = +Q.get('simu') || 0.12, bx = A / 2 + (+Q.get('simx') || 0) + Math.sin(sim.t / 2.7) * 0.04, by = (+Q.get('simy') || 0.6) + Math.sin(sim.t / 1.9) * 0.006;
  // 어느 카드를 고를지
  if (sim.forced !== null) sim.want = sim.forced;
  else if (state === 'practice') { sim.t0 ||= now; sim.want = now - sim.t0 > 900 ? 1 : -1; }
  else if (state === 'pick') { const key = round + ':' + qi + ':' + wrongs; if (sim.key !== key) { sim.key = key; sim.at = now + rnd(700, 1300); const bad = [0, 1, 2, 3].filter(i => cst[i] === 'open' && i !== cur.right); sim.choice = Math.random() < SIM || !bad.length ? cur.right : pick(bad); sim.want = -1; } if (now > sim.at) sim.want = cst[sim.choice] === 'open' ? sim.choice : -1; }
  else if (state === 'again') { sim.t0 ||= now; sim.want = sim.again && now - sim.t0 > 1500 ? 3 : -1; }
  else { sim.want = -1; sim.t0 = 0; }
  const shd = [[bx - U / 2, by], [bx + U / 2, by]], rest = [[bx - 0.62 * U, by + 1.5 * U], [bx + 0.62 * U, by + 1.5 * U]]; sim.pos ||= rest.map(r => [...r]);
  const lm = Array.from({ length: 33 }, () => ({ x: bx, y: by, v: 0.1 })), put = (i, x, y) => { lm[i] = { x, y, v: 0.98 }; };
  put(0, bx, by - 0.8 * U); put(11, ...shd[0]); put(12, ...shd[1]); put(23, bx - 0.32 * U, by + 1.39 * U); put(24, bx + 0.32 * U, by + 1.39 * U);
  for (let k = 0; k < 2; k++) {
    let tg = rest[k]; if (sim.want >= 0 && sim.want % 2 === k) { const c = L.cards[sim.want], p = fromScr(c.cx, c.cy); tg = [p.x, p.y]; }
    const s = shd[k], dx = tg[0] - s[0], dy = tg[1] - s[1], d = Math.hypot(dx, dy) || 1, max = 1.55 * U, q = d > max ? [s[0] + dx / d * max, s[1] + dy / d * max] : tg, e = 1 - Math.exp(-dt / 0.11); // 팔 길이까지만 닿는다
    sim.pos[k][0] += (q[0] - sim.pos[k][0]) * e; sim.pos[k][1] += (q[1] - sim.pos[k][1]) * e;
    const w = sim.pos[k], a = 0.82 * U, b = 0.75 * U, wx = w[0] - s[0], wy = w[1] - s[1], wd = clamp(Math.hypot(wx, wy), Math.abs(a - b) + 1e-3, a + b - 1e-3), th = Math.atan2(wy, wx) + (k ? 1 : -1) * Math.acos(clamp((a * a + wd * wd - b * b) / (2 * a * wd), -1, 1));
    put(13 + k, s[0] + Math.cos(th) * a, s[1] + Math.sin(th) * a); put(15 + k, w[0], w[1]);
  }
  sim.acc += dt; if (sim.acc >= 1 / 30) { sim.acc = 0; if (!sim.gone) onPose([lm], now, A); }
  // 카메라에 찍힌 것처럼 그린다(뒤집히기 전 모습)
  const g = simCv.getContext('2d'), X = x => (A - x) * 720, Y = y => y * 720, u = U * 720; g.drawImage(sim.bg, 0, 0); if (sim.gone) return;
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#3a4a6b'; g.lineWidth = u * 0.34; g.beginPath(); g.moveTo(X(lm[23].x), Y(lm[23].y)); g.lineTo(X(bx - 0.36 * U), Y(by + 3 * U)); g.moveTo(X(lm[24].x), Y(lm[24].y)); g.lineTo(X(bx + 0.36 * U), Y(by + 3 * U)); g.stroke();
  g.fillStyle = '#ef476f'; g.beginPath(); g.roundRect(X(bx + 0.56 * U), Y(by - 0.16 * U), u * 1.12, u * 1.75, u * 0.3); g.fill();
  for (let k = 0; k < 2; k++) { g.strokeStyle = '#ef476f'; g.lineWidth = u * 0.3; g.beginPath(); g.moveTo(X(lm[11 + k].x), Y(lm[11 + k].y)); g.lineTo(X(lm[13 + k].x), Y(lm[13 + k].y)); g.stroke(); g.strokeStyle = '#f2c9a1'; g.lineWidth = u * 0.24; g.beginPath(); g.moveTo(X(lm[13 + k].x), Y(lm[13 + k].y)); g.lineTo(X(lm[15 + k].x), Y(lm[15 + k].y)); g.stroke(); g.fillStyle = '#f2c9a1'; g.beginPath(); g.arc(X(lm[15 + k].x + (lm[15 + k].x - lm[13 + k].x) * 0.3), Y(lm[15 + k].y + (lm[15 + k].y - lm[13 + k].y) * 0.3), u * 0.17, 0, 7); g.fill(); }
  g.fillStyle = '#f2c9a1'; g.beginPath(); g.arc(X(bx), Y(by - 0.82 * U), u * 0.44, 0, 7); g.fill(); g.fillStyle = '#4a342a'; g.beginPath(); g.arc(X(bx), Y(by - 0.9 * U), u * 0.46, Math.PI, 0); g.fill();
  g.fillStyle = '#2b2b2b'; g.beginPath(); g.arc(X(bx - 0.16 * U), Y(by - 0.8 * U), u * 0.045, 0, 7); g.arc(X(bx + 0.16 * U), Y(by - 0.8 * U), u * 0.045, 0, 7); g.fill(); g.strokeStyle = '#b5524a'; g.lineWidth = u * 0.04; g.beginPath(); g.arc(X(bx), Y(by - 0.7 * U), u * 0.14, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
}

// ───────── 돌리기 ─────────
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; // 1초에 열 장만 그리는 느린 기기에서도 시간이 제대로 흐르게
  if (state !== 'home') { if (SIM !== null) simStep(now, dt); bodyStep(now, dt); watchBody(now); const h = hoverStep(now, dt); viewStep(now, dt, h); place(); }
  drawFog(now, dt); drawFx(now, dt); requestAnimationFrame(frame);
}
layout(); fog.R = fog.to = fogR(0); fog.x = L.W / 2; fog.y = L.H * 0.66; requestAnimationFrame(frame);
window.QZ = { get state() { return state; }, get cur() { return cur; }, get qi() { return qi; }, get cleared() { return cleared; }, get round() { return round; }, get wrongs() { return wrongs; }, get cst() { return [...cst]; }, body, palms, view, sim, L, fog, select, start, finale, next, quit, list: () => list, put(q) { list[qi] = q; ask(); } }; // 시험할 때 쓰는 손잡이

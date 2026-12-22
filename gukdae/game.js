// 메뉴, 조작, 경기 진행, 친구 연결을 묶는다
import { createLook } from './look.js';
import { createMatch, pack, blank, unpack } from './sim.js';
import { TEAMS, teamById, kits, flagUrl, lineup } from './teams.js';
import { CLUBS } from './clubs.js';
import { createNet } from './net.js';
import { createSound } from './snd.js';

const VERSION = '0.3.0', $ = id => document.getElementById(id), hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const opt = Object.assign({ size: touch ? 7 : 11, minutes: 4, diff: 1, quality: 'auto', team: 'KOR', kind: 'nat' }, (() => { try { return JSON.parse(localStorage.getItem('gukdae-opt')) || {}; } catch { return {}; } })());
const save = () => { try { localStorage.setItem('gukdae-opt', JSON.stringify(opt)); } catch { } };
const snd = createSound();
let loaded = 0; const look = await createLook($('cv'), () => { $('loadBar').style.width = Math.min(100, ++loaded * 34) + '%'; });
look.setQuality(opt.quality); $('load').remove(); window.__look = look;

// ---- 화면 바꾸기
const screens = ['home', 'teams', 'lobby', 'paused', 'end'];
function show(id) { for (const s of screens) $(s).classList.toggle('on', s === id); }
for (const seg of document.querySelectorAll('.seg')) { const k = seg.dataset.opt, mark = () => { for (const b of seg.children) b.classList.toggle('on', String(opt[k]) === b.dataset.v); }; mark(); seg.onclick = e => { const v = e.target.dataset.v; if (v === undefined) return; opt[k] = isNaN(v) ? v : +v; save(); mark(); if (k === 'quality') look.setQuality(v); if (k === 'size') demo(); if (k === 'kind') { gridFill(); pickSel = pool().find(t => !(pickStep === 1 && t.id === ids[0])).id; pickDraw(); } }; }
if (touch) $('localBtn').style.display = 'none';

// ---- 경기 상태
let mode = 'solo', match = null, S = null, ids = ['KOR', 'BRA'], me = [0], local = [true, false], running = false, paused = false, acc = 0, evq = [], bannerT = 0, demoOn = false;
const inp = [{ mx: 0, mz: 0, pass: false, shoot: false, run: false, push: false }, { mx: 0, mz: 0, pass: false, shoot: false, run: false, push: false }];
const kitOf = (k, id, i) => ({ k, gk: ['#27c06a', '#f0a020', '#b05ad8', '#22262e'].find(c => far(c, k[0]) > 140 && far(c, kitsNow[1 - i][0]) > 140) || '#22262e', seed: id.charCodeAt(0) + id.charCodeAt(2) });
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), far = (a, b) => { const x = rgb(a), y = rgb(b); return hyp(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
let kitsNow = [], roster = [null, null], whoNow = '';
const pool = () => opt.kind === 'club' ? CLUBS : TEAMS, nameOf = i => i >= 0 && S.P[i] ? roster[S.P[i].team]?.[S.P[i].slot] : null;
function stage(size, len) { // 경기장과 선수 옷을 새로 짓는다
  roster = ids.map(id => lineup(id, S.P.length / 2)); for (const p of S.P) { const r = roster[p.team]?.[p.slot]; if (r) p.num = r[0]; } whoNow = ''; $('who').style.display = 'none';
  kitsNow = kits(ids[0], ids[1]); look.build(S, kitsNow.map((k, i) => kitOf(k, ids[i], i)), ids.map(i => teamById(i).name));
  for (const i of [0, 1]) { $('f' + i).src = flagUrl(ids[i]); $('n' + i).textContent = ids[i]; $('n' + i).className = me.includes(i) && mode !== 'local' ? 'me' : ''; }
  radarCol = kitsNow.map(k => k[0]);
}
function demo() { // 메뉴 뒤에서 컴퓨터끼리 경기를 보여 준다
  { const L = CLUBS.some(t => t.id === opt.team) ? CLUBS : TEAMS; ids = [teamById(opt.team).id, L[(L.findIndex(t => t.id === opt.team) + 2) % L.length].id]; } mode = 'demo'; me = [0]; local = [false, false];
  match = createMatch({ size: opt.size, teams: ids.map(teamById), human: [false, false], minutes: 30, diff: 1, seed: Date.now() % 1e6 }); S = match.S; stage(); running = true; paused = false; demoOn = true; $('hud').classList.remove('on');
}
function start(seed = Date.now() % 1e6) {
  demoOn = false; const human = mode === 'solo' ? [true, false] : [true, true];
  me = mode === 'guest' ? [1] : mode === 'local' ? [0, 1] : [0]; local = mode === 'local' ? [true, true] : mode === 'guest' ? [false, true] : [true, false];
  if (mode === 'guest') { match = null; S = blank(cfg.size, cfg.minutes * 30); snaps.length = 0; }
  else { match = createMatch({ size: cfg.size, teams: ids.map(teamById), human, minutes: cfg.minutes, diff: opt.diff, seed }); S = match.S; }
  stage(); acc = 0; evq = []; running = true; paused = false; show(''); $('hud').classList.add('on'); $('hud').classList.toggle('touch', touch); snd.ambience(true); banner('킥오프', teamById(ids[0]).name + ' : ' + teamById(ids[1]).name, 1.8);
  $('keys').innerHTML = mode === 'local' ? '왼쪽 팀 WASD · F 패스 · G 슛 · 왼쪽 Shift 달리기 · H 몸싸움<br>오른쪽 팀 방향키 · K 패스 · L 슛 · 오른쪽 Shift 달리기 · ; 몸싸움' : '방향키/WASD 이동 · Z 패스 · X 슛<br>Shift 달리기 · C 몸싸움';
  for (const i of inp) i.mx = i.mz = 0, i.pass = i.shoot = i.run = i.push = false; hist.length = 0; rp = null; $('replay').classList.remove('on'); $('hud').classList.remove('rp');
}
let cfg = { size: 11, minutes: 4 };
function banner(t, sub = '', sec = 2) { const b = $('banner'); b.innerHTML = t + (sub ? `<small>${sub}</small>` : ''); b.classList.add('on'); bannerT = sec; }

// ---- 조작: 키보드, 터치, 게임패드
const keys = new Set();
addEventListener('keydown', e => { if (e.repeat) return; keys.add(e.code); if (e.code === 'Escape' && running && !demoOn) pause(); if (running && !demoOn && /^(Arrow|Space)/.test(e.code)) e.preventDefault(); snd.unlock(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const K = (...c) => c.some(k => keys.has(k));
const SET = [{ u: ['KeyW'], d: ['KeyS'], l: ['KeyA'], r: ['KeyD'], p: ['KeyF'], s: ['KeyG'], n: ['ShiftLeft'], b: ['KeyH'] }, { u: ['ArrowUp'], d: ['ArrowDown'], l: ['ArrowLeft'], r: ['ArrowRight'], p: ['KeyK', 'Comma', 'Numpad1'], s: ['KeyL', 'Period', 'Numpad2'], n: ['ShiftRight', 'Numpad0'], b: ['Semicolon', 'Numpad3'] }];
const ALL = { u: ['KeyW', 'ArrowUp'], d: ['KeyS', 'ArrowDown'], l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], p: ['KeyF', 'KeyK', 'KeyZ', 'KeyJ'], s: ['KeyG', 'KeyL', 'KeyX', 'Space'], n: ['ShiftLeft', 'ShiftRight'], b: ['KeyC', 'KeyV', 'KeyH'] };
const stick = { id: -1, x0: 0, y0: 0, mx: 0, mz: 0 }, pad = { pass: false, shoot: false, run: false, push: false };
function readKeys(s, o) { let x = (K(...s.r) ? 1 : 0) - (K(...s.l) ? 1 : 0), z = (K(...s.d) ? 1 : 0) - (K(...s.u) ? 1 : 0); const m = hyp(x, z) || 1; o.mx = x / m; o.mz = z / m; o.pass = K(...s.p); o.shoot = K(...s.s); o.run = K(...s.n); o.push = K(...s.b); }
function readPad(g, o) { if (!g) return; const x = g.axes[0] || 0, z = g.axes[1] || 0, dx = (g.buttons[15]?.pressed ? 1 : 0) - (g.buttons[14]?.pressed ? 1 : 0), dz = (g.buttons[13]?.pressed ? 1 : 0) - (g.buttons[12]?.pressed ? 1 : 0); if (hyp(x, z) > .2) { o.mx = x; o.mz = z; } else if (dx || dz) { o.mx = dx; o.mz = dz; } o.pass = o.pass || !!g.buttons[0]?.pressed; o.shoot = o.shoot || !!(g.buttons[2]?.pressed || g.buttons[1]?.pressed); o.run = o.run || !!(g.buttons[7]?.pressed || g.buttons[5]?.pressed); o.push = o.push || !!(g.buttons[3]?.pressed || g.buttons[6]?.pressed); }
function gather() {
  const pads = [...(navigator.getGamepads?.() || [])].filter(Boolean);
  if (mode === 'local') { readKeys(SET[0], inp[0]); readKeys(SET[1], inp[1]); if (pads.length > 1) { readPad(pads[0], inp[0]); readPad(pads[1], inp[1]); } else readPad(pads[0], inp[1]); return; }
  const o = inp[me[0]]; readKeys(ALL, o); if (stick.id >= 0) { o.mx = stick.mx; o.mz = stick.mz; } o.pass = o.pass || pad.pass; o.shoot = o.shoot || pad.shoot; o.run = o.run || pad.run; o.push = o.push || pad.push; readPad(pads[0], o);
}
{ const z = $('stick'), base = $('base'), knob = $('knob'), R = 56;
  const put = (e) => { const r = z.getBoundingClientRect(); let dx = e.clientX - stick.x0, dy = e.clientY - stick.y0; const m = hyp(dx, dy); if (m > R) { dx *= R / m; dy *= R / m; } knob.style.left = stick.x0 - r.left + dx + 'px'; knob.style.top = stick.y0 - r.top + dy + 'px'; const k = m < R * .14 ? 0 : 1 / R; stick.mx = dx * k; stick.mz = dy * k; };
  z.addEventListener('pointerdown', e => { if (stick.id >= 0) return; snd.unlock(); stick.id = e.pointerId; z.setPointerCapture(e.pointerId); const r = z.getBoundingClientRect(); stick.x0 = e.clientX; stick.y0 = e.clientY; base.style.left = e.clientX - r.left + 'px'; base.style.top = e.clientY - r.top + 'px'; base.style.display = knob.style.display = 'block'; put(e); });
  z.addEventListener('pointermove', e => { if (e.pointerId === stick.id) put(e); });
  const up = e => { if (e.pointerId !== stick.id) return; stick.id = -1; stick.mx = stick.mz = 0; base.style.display = knob.style.display = 'none'; }; z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up);
  for (const [id, k] of [['bPass', 'pass'], ['bShoot', 'shoot'], ['bRun', 'run'], ['bPush', 'push']]) { const b = $(id), dn = e => { e.preventDefault(); snd.unlock(); b.setPointerCapture(e.pointerId); pad[k] = true; b.classList.add('dn'); }, u = () => { pad[k] = false; b.classList.remove('dn'); }; b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('contextmenu', e => e.preventDefault()); } }
addEventListener('pointerdown', () => { snd.unlock(); if (touch && !document.fullscreenElement) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => { })).catch(() => { }); }, { passive: true });

// ---- 경기에서 일어난 일 → 소리와 글자
function events(list, scorer = S.scorer) {
  for (const [n, a] of list) {
    if (demoOn) continue;
    if (n === 'kick') snd.play('kick', clamp(a / 24, .35, 1.1), a > 22 ? .9 : 1.1); else if (n === 'bounce') snd.play('bounce', clamp(a / 10, .2, .7)); else if (n === 'post') { snd.play('post'); snd.play('ooh'); look.bump(.4); }
    else if (n === 'save') { snd.play('save'); snd.play(Math.random() < .5 ? 'ooh' : 'clap', .8); } else if (n === 'whistle') snd.play('whistle', .7); else if (n === 'slide') snd.play('whoosh', .5); else if (n === 'tackle') snd.play('bounce', .6, .8); else if (n === 'push') snd.play('whoosh', .35, 1.3); else if (n === 'shot') snd.play('small', .5);
    else if (n === 'goal') { snd.play('net'); snd.play('roar', 1.2); look.bump(.9); const b = S.ball; look.confetti(clamp(b.x, -40, 40) * .8, b.z, [kitsNow[a][0], '#ffffff', '#ffd94a']); const who = nameOf(scorer); banner('골!', who ? who[2] + ' · ' + teamById(ids[a]).name : teamById(ids[a]).name, 1.9); look.netHit(a ? -1 : 1, b.z, b.y); replayStart(a); }
    else if (n === 'out') { if (a !== 'in') banner('', a === 'corner' ? '코너킥' : '골킥', 1.2); }
    else if (n === 'half') { snd.play('whistle3'); banner('전반 끝', '', 3); } else if (n === 'extra') { snd.play('whistle3'); banner('골든골', '먼저 넣는 팀이 이깁니다', 3); }
    else if (n === 'end') { snd.play('whistle3'); snd.play('cheer'); setTimeout(finish, 1600); }
  }
}
function finish() {
  if (!running || demoOn) return; const [a, b] = S.score, mine = me[0], won = mode === 'local' ? -1 : S.score[mine] > S.score[1 - mine] ? 1 : a === b ? 0 : 2;
  $('endTitle').textContent = mode === 'local' ? (a === b ? '무승부' : teamById(ids[a > b ? 0 : 1]).name + ' 승리') : ['무승부', '이겼습니다', '졌습니다'][won];
  $('res').innerHTML = `<img src="${flagUrl(ids[0])}"><span>${a} : ${b}</span><img src="${flagUrl(ids[1])}">`; $('again').style.display = mode === 'guest' ? 'none' : ''; $('endNote').textContent = mode === 'guest' ? '방을 만든 사람이 다시 시작할 수 있습니다' : '';
  show('end');
}
function pause() { if (mode === 'solo' || mode === 'local') paused = true; show('paused'); }
$('pause').onclick = pause; $('resume').onclick = () => { paused = false; show(''); };
function leave() { net.close(); snd.ambience(false); show('home'); demo(); }
$('quit').onclick = leave; $('toHome').onclick = leave;
$('again').onclick = () => { if (mode === 'host') { const seed = Date.now() % 1e6; net.all({ t: 'start', size: cfg.size, minutes: cfg.minutes, ids, seed }); start(seed); } else start(); };

// ---- 팀 고르기
let pickStep = 0, pickSel = opt.team;
const grid = $('grid'), flags = {}, flagOf = id => flags[id] || (flags[id] = flagUrl(id));
function gridFill() { grid.textContent = ''; grid.classList.toggle('club', opt.kind === 'club'); for (const t of pool()) { const b = document.createElement('button'); b.className = 'team'; b.dataset.id = t.id; b.innerHTML = `<img src="${flagOf(t.id)}" alt=""><span>${t.name}</span>`; grid.append(b); } }
gridFill();
grid.onclick = e => { const b = e.target.closest('.team'); if (!b || b.classList.contains('taken')) return; pickSel = b.dataset.id; pickDraw(); };
function pickDraw() {
  const second = pickStep === 1; $('pickTitle').textContent = mode === 'local' ? (second ? '오른쪽 팀 고르기 (방향키)' : '왼쪽 팀 고르기 (WASD)') : second ? '상대 팀 고르기' : '내 팀 고르기'; $('pickAny').style.display = second && mode === 'solo' ? '' : 'none';
  for (const b of grid.children) { b.classList.toggle('on', b.dataset.id === pickSel); b.classList.toggle('taken', second && b.dataset.id === ids[0]); }
  const t = teamById(pickSel), bar = (n, v) => `<span>${n}</span><i><b style="width:${(v - 70) * 4}%"></b></i>`; $('pickInfo').innerHTML = `<img src="${flagOf(t.id)}"><b style="font-size:20px">${t.name}</b><div class="bars">${bar('공격', t.att)}${bar('수비', t.def)}${bar('속도', t.spd)}</div>`;
  const xi = lineup(t.id, opt.size); $('squad').innerHTML = xi ? xi.map(p => `<span><b>${p[0]}</b> ${p[2]}</span>`).join('') : ''; $('src').style.display = xi ? '' : 'none';
}
function pickOpen(step) { pickStep = step; const k = CLUBS.some(t => t.id === pickSel) ? 'club' : 'nat'; if (k !== opt.kind) { opt.kind = k; for (const b of $('kind').children) b.classList.toggle('on', b.dataset.v === k); gridFill(); } if (step === 1 && pickSel === ids[0]) pickSel = pool().find(t => t.id !== ids[0]).id; pickDraw(); show('teams'); }
$('pickBack').onclick = () => { if (pickStep === 1) { pickSel = ids[0]; pickOpen(0); } else { net.close(); show('home'); } };
$('pickAny').onclick = () => { const l = pool().filter(t => t.id !== ids[0]); pickSel = l[Math.random() * l.length | 0].id; $('pickOk').onclick(); };
$('pickOk').onclick = () => {
  if (pickStep === 0) { ids[0] = pickSel; opt.team = pickSel; save(); if (mode === 'solo' || mode === 'local') return pickOpen(1); if (mode === 'host') return hostOpen(); return guestJoin(); }
  ids[1] = pickSel; cfg = { size: opt.size, minutes: opt.minutes }; start();
};
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => { snd.unlock(); mode = b.dataset.mode; demoOn = true; pickSel = opt.team; if (mode === 'guest') return guestOpen(); pickOpen(0); };

// ---- 친구 연결: 방을 만든 쪽이 경기를 돌리고, 들어온 쪽은 조작만 보낸다
let guestTeam = null, guestId = null, joinCode = '';
const snaps = [];
const net = createNet({
  hello: () => ({ team: ids[0] }),
  onOpen: code => { if (net.isHost) { $('code').textContent = code; $('lobbyNote').textContent = '친구가 이 번호로 들어오기를 기다립니다'; } else $('lobbyNote').textContent = '방에 들어왔습니다. 시작을 기다립니다'; },
  onMsg: (id, m) => {
    if (net.isHost) {
      if (m.t === 'join') { if (guestId && guestId !== id) return net.to(id, { t: 'full' }); guestId = id; guestTeam = teamById(m.team).id; $('lobbyNote').innerHTML = `친구가 들어왔습니다 · <b>${teamById(guestTeam).name}</b>`; $('lobbyGo').style.display = ''; if (running && !demoOn && mode === 'host') net.to(id, { t: 'start', size: cfg.size, minutes: cfg.minutes, ids, seed: 1 }); }
      else if (m.t === 'i' && id === guestId) { const o = inp[1]; o.mx = clamp(+m.x || 0, -1, 1); o.mz = clamp(+m.z || 0, -1, 1); o.pass = !!m.a; o.shoot = !!m.b; o.run = !!m.c; o.push = !!m.d; }
    } else {
      if (m.t === 'start') { ids = m.ids; cfg = { size: m.size, minutes: m.minutes }; mode = 'guest'; start(); }
      else if (m.t === 's') { snaps.push({ at: performance.now(), d: m.d }); if (snaps.length > 30) snaps.shift(); events(m.d.e, m.d.s[9]); }
      else if (m.t === 'full') { net.close(); $('lobbyNote').textContent = '이미 두 사람이 하고 있는 방입니다'; }
    }
  },
  onLeave: id => { if (id === guestId) { guestId = null; Object.assign(inp[1], { mx: 0, mz: 0, pass: false, shoot: false, run: false, push: false }); if (running && !demoOn && mode === 'host') { banner('', '친구가 나갔습니다', 3); } else { $('lobbyNote').textContent = '친구가 나갔습니다. 다시 기다립니다'; $('lobbyGo').style.display = 'none'; } } },
  onFail: msg => { if (mode === 'guest' || mode === 'host') { running = false; snd.ambience(false); $('hud').classList.remove('on'); lobbyShow('연결', msg); demo(); show('lobby'); } },
});
function lobbyShow(title, note) { $('lobbyTitle').textContent = title; $('lobbyNote').textContent = note; $('code').textContent = ''; $('join').style.display = 'none'; $('lobbyGo').style.display = 'none'; show('lobby'); }
function hostOpen() { guestId = guestTeam = null; lobbyShow('방 번호', '방을 만드는 중입니다'); net.open().catch(() => { $('lobbyNote').textContent = '방을 만들지 못했습니다. 인터넷 연결을 확인해 주세요'; }); }
function guestOpen() { lobbyShow('방 번호 넣기', '친구 화면에 보이는 숫자 다섯 자리'); const j = $('join'); j.style.display = ''; j.value = ''; $('lobbyGo').style.display = ''; $('lobbyGo').textContent = '다음'; setTimeout(() => j.focus(), 50); }
function guestJoin() { lobbyShow('들어가는 중', '방 ' + joinCode + ' 에 연결합니다'); net.join(joinCode).catch(() => { $('lobbyNote').textContent = '방을 찾지 못했습니다. 번호를 확인해 주세요'; }); }
$('lobbyGo').onclick = () => {
  if (mode === 'guest') { const c = $('join').value.replace(/\D/g, ''); if (c.length !== 5) { $('lobbyNote').textContent = '숫자 다섯 자리를 넣어 주세요'; return; } joinCode = c; $('lobbyGo').textContent = '시작'; return pickOpen(0); }
  if (!guestId) return; ids[1] = guestTeam; cfg = { size: opt.size, minutes: opt.minutes }; const seed = Date.now() % 1e6; net.all({ t: 'start', size: cfg.size, minutes: cfg.minutes, ids, seed }); start(seed);
};
$('lobbyBack').onclick = () => { net.close(); $('lobbyGo').textContent = '시작'; show('home'); };

// ---- 화면 위 글자와 작은 지도
let radarCol = ['#fff', '#f00']; const rc = $('radar'), rg = rc.getContext('2d');
function hud() {
  $('s0').textContent = S.score[0]; $('s1').textContent = S.score[1]; const m = Math.min(S.half === 3 ? 120 : 90, Math.floor(S.t / (S.len * 2) * 90)); $('clock').textContent = (S.half === 1 ? '전반 ' : S.half === 2 ? '후반 ' : '연장 ') + m + '′';
  const F = S.F, w = rc.width, h = rc.height, sx = w / (F.L + 4), sz = h / (F.W + 4), X = x => (x + F.L / 2 + 2) * sx, Z = z => (z + F.W / 2 + 2) * sz;
  rg.clearRect(0, 0, w, h); rg.fillStyle = 'rgba(12,40,24,.72)'; rg.fillRect(0, 0, w, h); rg.strokeStyle = 'rgba(255,255,255,.55)'; rg.lineWidth = 2; rg.strokeRect(X(-F.L / 2), Z(-F.W / 2), F.L * sx, F.W * sz); rg.beginPath(); rg.moveTo(X(0), Z(-F.W / 2)); rg.lineTo(X(0), Z(F.W / 2)); rg.stroke();
  for (const p of S.P) { rg.fillStyle = radarCol[p.team]; rg.beginPath(); rg.arc(X(p.x), Z(p.z), 6, 0, 7); rg.fill(); rg.lineWidth = 1.5; rg.strokeStyle = S.ctrl[p.team] === p.i && local[p.team] ? '#ffe24a' : 'rgba(0,0,0,.6)'; rg.stroke(); }
  rg.fillStyle = '#fff'; rg.beginPath(); rg.arc(X(S.ball.x), Z(S.ball.z), 4.5, 0, 7); rg.fill(); rg.strokeStyle = '#000'; rg.stroke();
  // 누르고 있는 힘
  const t = me[0], hm = S.hum[t], g = $('gauge'), v = hm.sT >= 0 ? clamp(.3 + hm.sT / .75, .3, 1) : hm.pT >= .22 ? clamp((hm.pT - .22) / .6, .05, 1) : 0, c = S.ctrl[t];
  if (v > 0 && c >= 0) { const [x, y] = look.toScreen(S.P[c].x, 2.6, S.P[c].z); g.style.display = 'block'; g.style.left = x + 'px'; g.style.top = y + 'px'; g.firstChild.style.width = v * 100 + '%'; } else g.style.display = 'none';
  if (mode !== 'local') { const w = nameOf(c), s = w ? w[0] + ' ' + w[2] : ''; const e = $('who'); if (s !== whoNow) { whoNow = s; e.textContent = s; e.style.display = s ? 'block' : 'none'; } if (s) { const [x, y] = look.toScreen(S.P[c].x, 2.75, S.P[c].z); e.style.left = x + 'px'; e.style.top = y + 'px'; } }
  if (touch) { const own = S.ball.owner >= 0 ? S.P[S.ball.owner].team : -1, att = own === t || (own < 0 && S.recv >= 0 && S.P[S.recv].team === t); if (hud.att !== att) { hud.att = att; $('bPass').innerHTML = att ? '패스' : '선수<br>바꾸기'; $('bShoot').textContent = att ? '슛' : '태클'; $('bPush').textContent = S.ball.owner === c ? '버티기' : '몸싸움'; } }
  { const st = hm.st ?? 1, e = $('stam'); if (hud.st !== (st * 50 | 0)) { hud.st = st * 50 | 0; e.firstChild.style.width = st * 100 + '%'; e.style.opacity = st > .98 ? 0 : 1; e.classList.toggle('low', st < .3); } }
}
const rcSize = () => { const h = clamp(innerHeight * .15, 56, 120); rc.style.height = h + 'px'; rc.style.width = h * 1.6 + 'px'; }; addEventListener('resize', rcSize); rcSize();

// ---- 다시 보기: 지나간 장면을 모아 두었다가 골 뒤에 느리게 보여 준다
const hist = [], ACTS = ['', 'kick', 'tackle', 'down', 'stun', 'dive', 'cheer', 'push']; let rp = null, playT = 0;
function record(dt) {
  playT += dt; const n = S.P.length, a = new Float32Array(n * 6 + 5), b = S.ball; a[n * 6] = playT; a[n * 6 + 1] = b.x; a[n * 6 + 2] = b.y; a[n * 6 + 3] = b.z; a[n * 6 + 4] = b.owner;
  for (let i = 0; i < n; i++) { const p = S.P[i], o = i * 6; a[o] = p.x; a[o + 1] = p.z; a[o + 2] = p.dir; a[o + 3] = ACTS.indexOf(p.act); a[o + 4] = p.actT; a[o + 5] = p.side || 0; }
  hist.push(a); while (hist.length && hist[0][n * 6] < playT - 9) hist.shift();
}
function replayStart(team) {
  if (hist.length < 30) return; const n = S.P.length, t1 = playT;
  rp = { frames: null, t: 0, end: 0, goalT: t1, wait: 1.9, i: 0, side: team ? -1 : 1,
    S: { F: S.F, P: S.P.map(p => ({ i: p.i, team: p.team, slot: p.slot, gk: p.gk, num: p.num, x: p.x, z: p.z, dir: p.dir, act: '', actT: 0, side: 0 })), ball: { x: 0, y: .11, z: 0, owner: -1 }, ctrl: [-1, -1], recv: -1, phase: 'replay', scorer: -1, score: S.score, rp: { side: team ? -1 : 1 } } };
}
function replayTick(dt) { // 참을 돌려주면 이번 화면은 다시 보기가 그렸다
  if (rp.wait > 0) { rp.wait -= dt; if (rp.wait <= 0) { const n = S.P.length; rp.frames = hist.slice(); rp.t = Math.max(rp.frames[0][n * 6], rp.goalT - 3.1); rp.end = rp.frames[rp.frames.length - 1][n * 6] - .03; $('replay').classList.add('on'); $('hud').classList.add('rp'); $('banner').classList.remove('on'); look.cut(); } return false; }
  rp.t += dt * .55; const R = rp.S, n = R.P.length, fr = rp.frames; while (rp.i < fr.length - 2 && fr[rp.i + 1][n * 6] < rp.t) rp.i++;
  const A = fr[rp.i], Bf = fr[Math.min(rp.i + 1, fr.length - 1)], u = clamp((rp.t - A[n * 6]) / (Bf[n * 6] - A[n * 6] || 1), 0, 1), mix = (a, b) => a + (b - a) * u;
  for (let i = 0; i < n; i++) { const p = R.P[i], o = i * 6; p.x = mix(A[o], Bf[o]); p.z = mix(A[o + 1], Bf[o + 1]); let d = Bf[o + 2] - A[o + 2]; d = Math.atan2(Math.sin(d), Math.cos(d)); p.dir = A[o + 2] + d * u; p.act = ACTS[A[o + 3]] || ''; p.actT = mix(A[o + 4], A[o + 3] === Bf[o + 3] ? Bf[o + 4] : A[o + 4]); p.side = A[o + 5]; }
  R.ball.x = mix(A[n * 6 + 1], Bf[n * 6 + 1]); R.ball.y = mix(A[n * 6 + 2], Bf[n * 6 + 2]); R.ball.z = mix(A[n * 6 + 3], Bf[n * 6 + 3]); R.ball.owner = A[n * 6 + 4];
  look.frame(R, dt * .55, me, [false, false]);
  const skip = (mode === 'solo' || mode === 'local') && (inp[0].pass || inp[0].shoot || inp[1].pass || inp[1].shoot);
  if (rp.t >= rp.end || skip) { rp = null; $('replay').classList.remove('on'); $('hud').classList.remove('rp'); look.cut(); }
  return true;
}
// ---- 되풀이
let lastT = performance.now(), sendT = 0, tick = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (now - lastT) / 1000); lastT = now; if (!running || !S) return;
  if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').classList.remove('on');
  if (mode === 'guest' && !demoOn) {
    gather(); if (now - sendT > 33) { sendT = now; const o = inp[1]; net.send({ t: 'i', x: +o.mx.toFixed(2), z: +o.mz.toFixed(2), a: o.pass ? 1 : 0, b: o.shoot ? 1 : 0, c: o.run ? 1 : 0, d: o.push ? 1 : 0 }); }
    const rt = now - 90; let i = snaps.length - 1; while (i > 0 && snaps[i - 1].at > rt) i--; if (snaps.length) { const B = snaps[Math.min(i, snaps.length - 1)], A = snaps[Math.max(0, i - 1)], u = B === A ? 1 : clamp((rt - A.at) / (B.at - A.at || 1), 0, 1); unpack(S, A.d, B.d, u); }
    if ((S.phase !== 'goal' || S.phT > 2.8) && S.phase !== 'half') record(dt); if (rp && replayTick(dt)) return;
    look.frame(S, dt, me, local); hud(); return;
  }
  if (!paused) {
    if (!demoOn) gather(); if (rp && !demoOn) { if (replayTick(dt)) return; } else rp = null;
    acc += dt; let n = 0;
    while (acc >= 1 / 60 && n++ < 4) { acc -= 1 / 60; S.ev.length = 0; match.step(1 / 60, inp); if (S.ev.length) { evq.push(...S.ev); events(S.ev); } if (mode === 'host' && !demoOn && ++tick % 2 === 0 && guestId) { const d = pack(S); d.e = evq; net.all({ t: 's', d }); evq = []; } }
    if (mode !== 'host') evq.length = 0;
    if (demoOn && S.phase === 'end') demo();
    if (!demoOn && (S.phase !== 'goal' || S.phT > 2.8) && S.phase !== 'half' && S.phase !== 'end') record(dt);
  }
  look.frame(S, paused ? 0 : dt, me, local); if (!demoOn) hud();
}
show('home'); demo(); requestAnimationFrame(loop);
window.__game = { get S() { return S; }, get match() { return match; }, inp, start, opt, get mode() { return mode; }, set: (m, a, b) => { mode = m; ids = [a, b]; cfg = { size: opt.size, minutes: opt.minutes }; start(); }, VERSION };

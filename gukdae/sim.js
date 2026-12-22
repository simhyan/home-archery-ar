// 경기 규칙과 움직임. 화면과 상관없이 돈다. x는 긴 쪽(0번 팀이 +x로 공격), z는 짧은 쪽, y는 높이. 단위는 미터와 초
export const FORMATS = {
  7: { n: 7, L: 72, W: 48, gw: 5.8, gh: 2.2, boxL: 12, boxW: 26, sixL: 4.5, sixW: 12, spot: 8, circle: 6.5,
    form: [[-.95, 0], [-.6, -.42], [-.6, .42], [-.18, -.68], [-.26, 0], [-.18, .68], [.22, 0]], nums: [1, 4, 5, 7, 6, 11, 9] },
  11: { n: 11, L: 105, W: 68, gw: 7.32, gh: 2.44, boxL: 16.5, boxW: 40.3, sixL: 5.5, sixW: 18.3, spot: 11, circle: 9.15,
    form: [[-.96, 0], [-.6, -.66], [-.68, -.22], [-.68, .22], [-.6, .66], [-.26, -.5], [-.32, 0], [-.26, .5], [.16, -.64], [.26, 0], [.16, .64]], nums: [1, 2, 4, 5, 3, 8, 6, 10, 11, 9, 7] },
};
const G = 14, ROLL = 5, BR = .11, RUN = 7.1;
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sign = Math.sign;
// 굴러가는 공: 처음 빠르기 v로 t초 동안 가는 거리, d만큼 가서 ve로 닿게 하려면 처음에 차야 하는 빠르기
const KR = .12;
function rollDist(v, t) { const u = Math.min(t, Math.log(1 + KR * v / ROLL) / KR); return (v + ROLL / KR) * (1 - Math.exp(-KR * u)) / KR - ROLL / KR * u; }
function kickFor(d, ve) { let lo = ve, hi = 42; for (let i = 0; i < 18; i++) { const v = (lo + hi) / 2; if (rollDist(v, Math.log((ROLL + KR * v) / (ROLL + KR * ve)) / KR) < d) lo = v; else hi = v; } return hi; }
const DIFF = [{ sp: .8, tk: .1, st: .35, err: 1.9, re: .36, th: .5, kre: .3, ksp: 3.3 }, { sp: .89, tk: .28, st: .8, err: 1.25, re: .24, th: .32, kre: .2, ksp: 4.6 }, { sp: .97, tk: .5, st: 1.5, err: .9, re: .16, th: .22, kre: .12, ksp: 5.6 }];

// teams: [{att,def,spd}] 70~95, human: [bool,bool], minutes: 한 판 길이(분), diff: 0~2
export function createMatch({ size = 11, teams, human = [true, false], minutes = 4, diff = 1, seed = 1 }) {
  const F = FORMATS[size], HL = F.L / 2, HW = F.W / 2;
  let rs = seed >>> 0 || 1; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; }, gauss = () => (rnd() + rnd() + rnd() - 1.5) * 1.15;
  const P = [];
  for (let t = 0; t < 2; t++) for (let s = 0; s < F.n; s++) P.push({ i: P.length, team: t, slot: s, gk: s === 0, num: F.nums[s], hx: F.form[s][0], hz: F.form[s][1] * (t ? -1 : 1), x: 0, z: 0, vx: 0, vz: 0, dir: t ? Math.PI : 0, act: '', actT: 0, cd: 0, tcd: 0, think: rnd() * .3, held: 0, tx: 0, tz: 0, side: 0, pcd: 0, run: false, scd: 0, runT: 0, hit: false });
  const S = { F, P, size, human, t: 0, len: minutes * 30, half: 1, phase: 'kickoff', phT: 1.8, score: [0, 0], scorer: -1,
    ball: { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, owner: -1, last: -1, lastTeam: 0, shot: 0 }, ctrl: [-1, -1], recv: -1, land: null, thru: null, ev: [],
    hum: [0, 1].map(() => ({ pT: -1, sT: -1, tT: -1, pass: false, shoot: false, thru: false, mate: false, push: false, shield: false, press: false, att: false, flip: 0, flop: 0, idle: 0, auto: false, st: 1, tired: false, buf: null, sw: 0 })), restart: null, clock: 0 };
  const B = S.ball, sg = t => t ? -1 : 1, k = t => { const r = teams[t]; return { att: (r.att - 70) / 25, def: (r.def - 70) / 25, spd: 1 + (r.spd - 82) * .004 }; }, K = [k(0), k(1)];
  const ai = t => human[t] ? DIFF[1] : DIFF[diff];
  const ev = (n, a) => S.ev.push(a === undefined ? [n] : [n, a]);
  const team = t => P.slice(t * F.n, t * F.n + F.n);
  const drop = () => { S.recv = -1; S.land = null; S.thru = null; };

  function kickoff(kt) {
    for (const p of P) { const s = sg(p.team); p.x = s * Math.min(p.hx * HL * .92, -1.5); p.z = p.hz * HW * .8; p.vx = p.vz = 0; p.dir = s > 0 ? 0 : Math.PI; p.act = ''; p.actT = 0; p.cd = 0; p.held = 0; p.runT = 0; p.scd = 0; if (p.gk) p.x = -s * (HL - 1.2); }
    const T = team(kt).filter(p => !p.gk).sort((a, b) => b.hx - a.hx || Math.abs(a.hz) - Math.abs(b.hz)), a = T[0], b = T[1], s = sg(kt);
    a.x = -s * .7; a.z = 0; b.x = -s * 1.2; b.z = 4.5 * s;
    for (const p of team(1 - kt)) if (!p.gk && hyp(p.x, p.z) < F.circle + .5) p.x = -sg(p.team) * (F.circle + 1);
    Object.assign(B, { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, owner: a.i, last: a.i, lastTeam: kt, shot: 0 }); a.held = 0;
    drop(); S.phase = 'kickoff'; S.phT = 1.8; S.restart = null;
    for (let t = 0; t < 2; t++) if (human[t]) S.ctrl[t] = t === kt ? a.i : nearest(1 - kt === t ? t : t, B.x, B.z, -1).i;
    for (const h of S.hum) { h.buf = null; h.pT = h.sT = h.tT = -1; }
  }
  function nearest(t, x, z, not, noGk = true) { let b = null, bd = 1e9; for (const p of team(t)) { if (p.i === not || (noGk && p.gk)) continue; const d = hyp(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } } return b; }
  const oppNear = (t, x, z) => { let bd = 1e9; for (const p of team(1 - t)) { const d = hyp(p.x - x, p.z - z); if (d < bd) bd = d; } return bd; };
  // 선에서 가장 가까운 상대까지의 거리(패스 길이 막혔는지)
  function lane(t, x0, z0, x1, z1) { const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1; let bd = 1e9; for (const p of team(1 - t)) { const u = clamp(((p.x - x0) * dx + (p.z - z0) * dz) / l2, .08, .95), d = hyp(p.x - x0 - dx * u, p.z - z0 - dz * u); if (d < bd) bd = d; } return bd; }

  function release(p, vx, vy, vz, dirx, dirz) {
    if (B.owner !== p.i) { B.y = Math.max(B.y, BR); } else { B.x = p.x + dirx * .6; B.z = p.z + dirz * .6; B.y = BR; }
    B.owner = -1; B.vx = vx; B.vy = vy; B.vz = vz; B.last = p.i; B.lastTeam = p.team; p.dir = Math.atan2(dirz, dirx); p.cd = .4; p.act = 'kick'; p.actT = .38; p.held = 0; ev('kick', hyp(vx, vz, vy));
  }
  function pickMate(p, dx, dz, lob, free) {
    let best = null, bs = 1e9; const maxA = free ? 1.25 : lob ? .62 : .75;
    for (const m of team(p.team)) {
      if (m === p) continue; const ex = m.x + m.vx * .4 - p.x, ez = m.z + m.vz * .4 - p.z, d = hyp(ex, ez);
      if (d < (lob ? 14 : 3.5) || d > (lob ? 62 : 38)) continue; const a = Math.acos(clamp((ex * dx + ez * dz) / d, -1, 1)); if (a > maxA) continue;
      let sc = a * a * 9 + (lob ? -d * .012 : d * .022) + (m.gk ? 1.2 : 0); if (!lob && lane(p.team, p.x, p.z, m.x, m.z) < 1.3) sc += .6; if (free) sc -= (m.x - p.x) * sg(p.team) * .02;
      if (sc < bs) { bs = sc; best = m; }
    } return best;
  }
  function give(p, m) { S.recv = m.i; if (human[p.team] && !m.gk) S.ctrl[p.team] = m.i; }
  function groundPass(p, dx, dz, free) {
    const m = pickMate(p, dx, dz, false, free); let sp = 17; drop();
    if (m) { let d = hyp(m.x - p.x, m.z - p.z), t = d / 17, tx = m.x + m.vx * t * .8, tz = m.z + m.vz * t * .8; dx = tx - p.x; dz = tz - p.z; d = hyp(dx, dz) || 1; dx /= d; dz /= d; sp = Math.min(29, Math.sqrt(64 + 2 * ROLL * d)); give(p, m); }
    release(p, dx * sp, 0, dz * sp, dx, dz); return m;
  }
  function lobPass(p, dx, dz, pow, free) {
    const m = pickMate(p, dx, dz, true, free); let d = 20 + pow * 26; drop();
    if (m) { d = hyp(m.x - p.x, m.z - p.z); const t = clamp(.55 + d / 24, .9, 2.4), tx = clamp(m.x + m.vx * t * .7, -HL + 2, HL - 2), tz = clamp(m.z + m.vz * t * .7, -HW + 2, HW - 2); dx = tx - p.x; dz = tz - p.z; d = hyp(dx, dz) || 1; dx /= d; dz /= d; give(p, m); S.land = { x: tx, z: tz }; }
    const t = clamp(.55 + d / 24, .9, 2.4); release(p, dx * d / t, G * t / 2, dz * d / t, dx, dz); return m;
  }
  // 스루패스: 동료의 발밑이 아니라 달려갈 앞 빈자리로 찬다. 동료가 상대보다 먼저 닿는 자리를 고른다
  function thruPick(p, dx, dz, lob, free) {
    const s = sg(p.team), spd = RUN * K[p.team].spd; let best = null, bs = -1e9;
    for (const m of team(p.team)) {
      if (m === p || m.gk) continue; const ex = m.x - p.x, ez = m.z - p.z, d = hyp(ex, ez); if (d < 4 || d > (lob ? 58 : 42)) continue;
      const a = Math.acos(clamp((ex * dx + ez * dz) / d, -1, 1)); if (a > (free ? 1.45 : 1)) continue;
      let ux = s + m.vx * .06, uz = clamp(-m.z * .014, -.4, .4) + m.vz * .06; const ul = hyp(ux, uz) || 1; ux /= ul; uz /= ul;
      for (const L of [6, 9, 12, 16]) {
        const x = clamp(m.x + ux * L, -HL + 4, HL - 4), z = clamp(m.z + uz * L, -HW + 3, HW - 3), dm = hyp(x - m.x, z - m.z); if (dm < 4) continue;
        const tm = dm / spd - clamp((m.vx * ux + m.vz * uz) / spd, 0, 1) * .25; let to = 1e9;
        for (const o of team(1 - p.team)) { const od = hyp(o.x - x, o.z - z) / (RUN * K[o.team].spd * (o.gk ? .8 : 1)) + (o.gk ? .15 : 0); if (od < to) to = od; }
        const D = hyp(x - p.x, z - p.z), ln = lob ? 9 : lane(p.team, p.x, p.z, x, z);
        const sc = (to - tm) * 3 + (x - p.x) * s * .035 - a * a * 2 - (ln < 1.3 ? 3 : 0) + (m.runT > 0 ? .7 : 0) - D * .012;
        if (sc > bs) { bs = sc; best = { m, x, z, adv: to - tm, D, lob }; }
      }
    } return best;
  }
  function throughPass(p, dx, dz, pow, free, pick) {
    const lob = pow > 0, c = pick || thruPick(p, dx, dz, lob, free);
    if (!c || (!pick && c.adv < -.5)) return lob ? lobPass(p, dx, dz, pow, free) : groundPass(p, dx, dz, free);   // 빈자리가 없으면 발밑으로
    drop(); ev('thru');
    const mine = B.owner === p.i; let ex = c.x - (mine ? p.x : B.x), ez = c.z - (mine ? p.z : B.z); const d = hyp(ex, ez) || 1; ex /= d; ez /= d; give(p, c.m); c.m.runT = Math.max(c.m.runT, 1.6);
    if (lob) { const t = clamp(.5 + d / 25, .85, 2.3); S.land = { x: c.x, z: c.z }; release(p, ex * d / t, G * t / 2, ez * d / t, ex, ez); }
    else { S.thru = { x: c.x, z: c.z }; const sp = clamp(kickFor(d, 5), 11, 30); release(p, ex * sp, 0, ez * sp, ex, ez); }
    return c.m;
  }
  function shoot(p, aim, pow) {
    const s = sg(p.team), gx = s * HL, fromX = B.owner === p.i ? p.x : B.x, fromZ = B.owner === p.i ? p.z : B.z, dG = hyp(gx - fromX, fromZ);
    const gkp = P[(1 - p.team) * F.n], skill = K[p.team].att, e = (human[p.team] ? 1 : ai(p.team).err) * (1.25 - skill * .5);
    let tz = aim ? sign(aim) * (F.gw / 2 - .75) : (gkp.z > 0 ? -1 : 1) * (F.gw / 2 - 1) * (.55 + rnd() * .45);
    tz += gauss() * (.3 + dG * .032 * (1 + pow * .5)) * e;
    let h = .25 + Math.pow(pow, 2.2) * F.gh + gauss() * (.2 + dG * .012) * e; if (B.owner !== p.i && B.y > .6) h += .5;
    let dx = gx - fromX, dz = tz - fromZ, d = hyp(dx, dz) || 1; dx /= d; dz /= d;
    const sp = 19 + 11 * pow, t = d / sp; let vy = (Math.max(.1, h) - Math.max(BR, B.owner === p.i ? BR : B.y) + .5 * G * t * t) / t; if (dG > HL * .9) vy = Math.min(vy, 12);
    drop(); release(p, dx * sp, vy, dz * sp, dx, dz); B.shot = 1.5; ev('shot');
  }
  function tackle(p) {
    if (p.tcd > 0 || p.act) return; const dx = B.x - p.x, dz = B.z - p.z, d = hyp(dx, dz); if (d < 5 && d > .01) p.dir = Math.atan2(dz, dx);
    p.act = 'tackle'; p.actT = .42; p.tcd = 1; ev('slide');
  }
  // 몸싸움: 어깨로 밀어 공을 떨어뜨린다. 수비력과 상대 공격력으로 이길 확률이 정해진다
  function charge(p) {
    if (p.pcd > 0 || p.act || p.gk) return; let o = null, bd = 1.7;
    for (const q of team(1 - p.team)) { if (q.gk || q.act === 'down') continue; const d = hyp(q.x - p.x, q.z - p.z) - (B.owner === q.i ? .5 : 0); if (d < bd) { bd = d; o = q; } }
    p.act = 'push'; p.actT = .32; p.pcd = .9; ev('push');
    if (!o) { p.vx += Math.cos(p.dir) * 2.5; p.vz += Math.sin(p.dir) * 2.5; return; }
    let dx = o.x - p.x, dz = o.z - p.z; const d = hyp(dx, dz) || 1; dx /= d; dz /= d; p.dir = Math.atan2(dz, dx); p.vx += dx * 3; p.vz += dz * 3;
    const has = B.owner === o.i, sh = has && human[o.team] && S.ctrl[o.team] === o.i && S.hum[o.team].shield;
    const win = .52 + (K[p.team].def - K[o.team].att) * .25 + (has ? 0 : .2) - (sh ? .27 : 0) + (o.run ? .1 : 0);
    if (rnd() < win) { o.act = 'stun'; o.actT = .45; o.cd = .55; o.vx += dx * 3.5; o.vz += dz * 3.5; if (has) { B.owner = -1; B.vx = o.vx * .4 + dx * 2.5 + (rnd() - .5) * 2; B.vz = o.vz * .4 + dz * 2.5 + (rnd() - .5) * 2; B.vy = 0; p.cd = .12; drop(); } ev('tackle'); }
    else { p.act = 'stun'; p.actT = .38; p.vx -= dx * 2.5; p.vz -= dz * 2.5; }
  }
  // 뺏기: 서서 발을 뻗는다. 닿는지는 steals에서 한 번만 판정하고, 헛치면 잠깐 비틀거린다
  function poke(p) {
    if (p.scd > 0 || p.act || p.gk) return; const dx = B.x - p.x, dz = B.z - p.z, d = hyp(dx, dz) || 1;
    p.act = 'poke'; p.actT = .3; p.scd = .75; p.hit = false; ev('poke');
    if (d < 3.4) { p.dir = Math.atan2(dz, dx); p.vx += dx / d * 3.4; p.vz += dz / d * 3.4; }
  }
  // 침투 요청: 앞쪽 동료 한 명이 수비 뒤로 뛰어 들어간다
  function callRun(t, mx, mz) {
    const c = P[S.ctrl[t]], s = sg(t), m = hyp(mx, mz); let best = null, bs = -1e9;
    let going = 0; for (const q of team(t)) if (q.runT > 1) going++; if (going >= 2) return;
    for (const q of team(t)) { if (q.gk || q === c || q.runT > 1 || q.hx < -.35) continue; const ex = q.x - c.x, ez = q.z - c.z, d = hyp(ex, ez) || 1; if (d > 46) continue; const sc = ex * s * .08 + q.hx * 6 - d * .05 + (m > .3 ? (ex * mx + ez * mz) / (d * m) * 4 : 0); if (sc > bs) { bs = sc; best = q; } }
    if (best) { best.runT = 3.2; ev('call'); }
  }
  function switchTo(t) {
    const c = P[S.ctrl[t]], h = S.hum[t]; let m = nearest(t, B.x + B.vx * .3, B.z + B.vz * .3, -1);
    if (m === c) { const o = nearest(t, B.x - sg(t) * 6, B.z, c.i); if (o && hyp(o.x - B.x, o.z - B.z) < 22) m = o; }
    S.ctrl[t] = m.i; h.sw = .7;
  }

  // 사람 손: 누르고 떼는 것을 패스·슛·태클·선수 바꾸기로 옮긴다
  function act(t, kind, pow, mx, mz) {
    const p = P[S.ctrl[t]], h = S.hum[t]; let dx = mx, dz = mz, free = false; const m = hyp(mx, mz);
    if (m < .25) { dx = Math.cos(p.dir); dz = Math.sin(p.dir); free = true; } else { dx /= m; dz /= m; }
    const mine = B.owner === p.i, reach = B.owner < 0 && p.cd <= 0 && !p.act && hyp(B.x - p.x, B.z - p.z) < 1.9 && B.y < 2.1;
    if (S.phase !== 'play') return;
    if (!mine && !reach) { h.buf = { kind, pow, t: .28, mx, mz }; return; }
    if (kind === 'g') groundPass(p, dx, dz, free); else if (kind === 'l') lobPass(p, dx, dz, pow, free); else if (kind === 't' || kind === 'T') throughPass(p, dx, dz, kind === 'T' ? pow : 0, free); else shoot(p, m > .25 && Math.abs(mz) > .3 ? mz : 0, pow);
  }
  function hands(t, I, dt) {
    const h = S.hum[t], mx = I.mx || 0, mz = I.mz || 0, own = B.owner >= 0 ? P[B.owner].team : -1, live = S.phase === 'play';
    // 아무것도 누르지 않으면 조금 뒤부터 인공지능이 대신 뛴다. 누르는 순간 다시 사람 차례
    const busy = hyp(mx, mz) > .12 || I.pass || I.shoot || I.thru || I.push; h.idle = busy ? 0 : h.idle + dt; h.auto = h.idle > .45;   // 달리기·침투·압박만 누르고 있을 때는 컴퓨터가 계속 움직여 준다
    const c0 = P[S.ctrl[t]], dB = hyp(B.x - c0.x, B.z - c0.z), near = own < 0 && dB < 1.9 && B.y < 2.1;
    // 주인 없는 공이 내 선수에게 가장 가까우면(상대보다 먼저 닿으면) 그것도 공격이다: 슛 버튼이 태클이 되지 않게
    let first = false; if (own < 0 && S.recv < 0 && !near && dB < 4.5 && B.y < 2.5) { let od = 1e9; for (const o of team(1 - t)) if (o.act !== 'down') od = Math.min(od, hyp(o.x - B.x, o.z - B.z)); first = od > dB + .6; }
    const attack = own === t || (S.recv >= 0 && P[S.recv].team === t && own < 0) || (own < 0 && B.lastTeam === t && dB < 2.5) || near || first;
    if (live && !attack) { h.pT = h.sT = h.tT = -1; if (own === 1 - t) h.buf = null; }   // 공격이 끝나면 누르던 것은 버리고, 상대가 잡으면 예약한 것도 버린다
    if (attack && !h.att && live) h.flip = .35; else if (h.flip > 0) h.flip -= dt;
    if (!attack && h.att && live) h.flop = .22; else if (h.flop > 0) h.flop -= dt; h.att = attack; const hot = h.flip > 0, far = Math.abs(sg(t) * HL - c0.x) > 32;   // flop: 방금 뺏겼을 때 슛 버튼이 태클이 되지 않게 잠깐 쉰다
    // 공격: 패스 / 슛 / 스루패스 / 침투.  수비: 선수 바꾸기 / 태클 / 뺏기 / 압박
    if (I.pass && !h.pass) { if (attack || !live) h.pT = 0; else { switchTo(t); h.pT = -1; } }
    if (I.shoot && !h.shoot) { if (attack || !live || near) { if (!(hot && far) || near) h.sT = 0; } else { if (!(h.flop > 0)) tackle(P[S.ctrl[t]]); h.sT = -1; } }
    if (I.thru && !h.thru) { if (attack || !live) { if (!hot) h.tT = 0; } else { poke(P[S.ctrl[t]]); h.tT = -1; } }
    if (I.mate && !h.mate && live && attack) callRun(t, mx, mz); h.press = !!I.mate && live && !attack;
    if (h.pT >= 0) { if (I.pass) h.pT += dt; if (!I.pass || h.pT > .95) { act(t, h.pT < .22 ? 'g' : 'l', clamp((h.pT - .22) / .6, 0, 1), mx, mz); h.pT = -1; } }
    if (h.tT >= 0) { if (I.thru) h.tT += dt; if (!I.thru || h.tT > .5) { act(t, h.tT < .22 ? 't' : 'T', clamp((h.tT - .22) / .28, .05, 1), mx, mz); h.tT = -1; } }
    if (h.sT >= 0) { if (I.shoot) h.sT += dt; if (!I.shoot || h.sT > .85) { act(t, 's', clamp(.3 + h.sT / .75, .3, 1), mx, mz); h.sT = -1; } }
    const cp = P[S.ctrl[t]], mine = B.owner === cp.i;
    if (I.push && !h.push && live && !mine && !attack) charge(cp); h.shield = !!I.push && mine;   // 공격 중(패스를 기다릴 때 포함)에는 밀지 않고, 공을 잡는 순간부터 버틴다
    const moving = hyp(mx, mz) > .3, run = !!I.run && moving && !h.tired && !h.shield && live; cp.run = run;
    h.st = clamp(h.st + (run ? -.2 : moving ? .09 : .16) * dt, 0, 1); if (h.st <= 0) h.tired = true; else if (h.st > .3) h.tired = false;
    for (const q of team(t)) if (q !== cp) q.run = false;
    h.pass = !!I.pass; h.shoot = !!I.shoot; h.thru = !!I.thru; h.mate = !!I.mate; h.push = !!I.push; if (h.sw > 0) h.sw -= dt;
    if (h.buf) { h.buf.t -= dt; const p = P[S.ctrl[t]]; if (h.buf.t <= 0) h.buf = null; else if (B.owner === p.i && live) { const b = h.buf, now = hyp(mx, mz) > .25; h.buf = null; act(t, b.kind, b.pow, now ? mx : b.mx, now ? mz : b.mz); } }
  }

  function seek(p, x, z, sp, slow = 1.2) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d < .15) { p.tx = p.tz = 0; return; } const v = sp * Math.min(1, d / slow); p.tx = dx / d * v; p.tz = dz / d * v; }
  const isCtrl = p => human[p.team] && S.ctrl[p.team] === p.i && !S.hum[p.team].auto;
  const maxSp = p => RUN * K[p.team].spd * (human[p.team] ? 1 : ai(p.team).sp) * (B.owner === p.i ? .94 : 1) * (p.gk ? .8 : 1) * (isCtrl(p) ? (p.run ? 1.13 : S.hum[p.team].shield ? .66 : .9) : 1);
  function ballAt(t) { return { x: B.x + B.vx * t, z: B.z + B.vz * t }; }
  // 받을 사람이 뛰어갈 자리: 뜬 공은 떨어질 곳, 스루패스는 앞 빈자리, 굴러오는 공은 가장 빨리 만나는 곳
  function recvSpot(p, sp) {
    if (S.land && B.y > .5) return S.land; const v = hyp(B.vx, B.vz);
    if (S.thru) { if (v < 5 || hyp(B.x - S.thru.x, B.z - S.thru.z) < 3) S.thru = null; else if (hyp(p.x - S.thru.x, p.z - S.thru.z) > 1.2) return S.thru; }
    if (v < .6) return B; const ux = B.vx / v, uz = B.vz / v;
    for (let t = .1; t < 3.5; t += .1) { const d = B.y > .5 ? v * t : rollDist(v, t), x = B.x + ux * d, z = B.z + uz * d; if (hyp(x - p.x, z - p.z) < sp * t + .45) return { x, z }; }
    const d = rollDist(v, 9); return { x: B.x + ux * d, z: B.z + uz * d };
  }

  function brainCarrier(p, dt) {
    const s = sg(p.team), A = ai(p.team), sp = maxSp(p), gx = s * HL, dG = hyp(gx - p.x, p.z);
    // 몰고 가기: 골대 쪽으로, 앞의 상대는 비켜서
    let tx = gx - s * Math.min(8, Math.max(3, Math.abs(gx - p.x) - 2)), tz = p.z * .55; if (dG < 20) tz = sign(p.z || 1) * Math.min(Math.abs(p.z), F.gw * .6);
    let dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz) || 1; dx /= d; dz /= d; let near = 1e9;
    for (const o of team(1 - p.team)) { const ox = o.x - p.x, oz = o.z - p.z, od = hyp(ox, oz); if (od < near && (ox * dx + oz * dz) > -.5) near = od; if (od < 5.5 && od > .01 && (ox * dx + oz * dz) > 0) { const side = sign(dx * oz - dz * ox) || 1, w = (5.5 - od) / 5.5 * 1.3; dx += dz * side * w; dz -= dx * side * w * .3; } }
    if (Math.abs(p.z + dz * 3) > HW - 2) dz = -sign(p.z) * .4; d = hyp(dx, dz) || 1; p.tx = dx / d * sp; p.tz = dz / d * sp;
    p.think -= dt; if (p.think > 0 || p.held < .35 || (human[p.team] && S.ctrl[p.team] === p.i && S.hum[p.team].idle < 1.2)) return; p.think = A.th * (.7 + rnd() * .6);
    const inBox = Math.abs(p.z) < F.boxW / 2 + 1, range = F.L * .21;
    if (dG < range && inBox && (dG < range * .6 || rnd() < .15 || (near < 2.2 && rnd() < .5))) { shoot(p, 0, .5 + rnd() * .38); return; }
    if (!S.restart && dG > range * .7 && rnd() < .32) { let c = thruPick(p, s, 0, false, true); if (!c || c.adv < .3) { const l = thruPick(p, s, 0, true, true); if (l && l.adv > .55 && l.D > 18) c = l; } if (c && c.adv > .3 && (c.x - p.x) * s > 5) { throughPass(p, s, 0, c.lob ? .5 : 0, true, c); return; } }
    if (near < 3.2 || rnd() < .1 || (S.restart && p.held > .8)) {
      let best = null, bs = -1e9, lob = false;
      for (const m of team(p.team)) { if (m === p || (m.gk && near > 2)) continue; const d2 = hyp(m.x - p.x, m.z - p.z); if (d2 < 5 || d2 > 55) continue; const ln = lane(p.team, p.x, p.z, m.x, m.z), open = Math.min(8, oppNear(p.team, m.x, m.z)), fw = (m.x - p.x) * s; const sc = fw * .45 + open * 1.1 - (ln < 1.6 ? (d2 > 16 ? 2 : 7) : 0) - d2 * .05 + rnd() * 2 - (m.gk ? 6 : 0); if (sc > bs) { bs = sc; best = m; lob = ln < 1.6 || d2 > 30; } }
      if (best && (bs > 1 || near < 2.2)) { const ex = best.x - p.x, ez = best.z - p.z, e = hyp(ex, ez); if (lob && e > 15) lobPass(p, ex / e, ez / e, .5); else groundPass(p, ex / e, ez / e); }
    }
  }
  function brainKeeper(p, dt) {
    const s = sg(p.team), gx = -s * HL, A = ai(p.team);
    if (B.owner === p.i) { p.tx = p.tz = 0; p.dir = s > 0 ? 0 : Math.PI; if (p.held > 1.1) { const m = pickMate(p, s, 0, true, true); if (m && rnd() < .7) lobPass(p, s, (m.z - p.z) / 40, .6, true); else { const q = nearest(p.team, p.x + s * 14, p.z + (rnd() - .5) * 30, p.i); const ex = q.x - p.x, ez = q.z - p.z, e = hyp(ex, ez) || 1; if (ex * s > 2) groundPass(p, ex / e, ez / e); else lobPass(p, s, 0, .6, true); }
      for (const o of P) if (o !== p && o.i !== S.recv && hyp(o.x - p.x, o.z - p.z) < 7) o.cd = Math.max(o.cd, .55); } return; }
    const toward = -B.vx * s; let x, z, sp = maxSp(p);
    if (B.owner < 0 && toward > 7) { // 날아오는 슛: 골라인을 지나는 자리로 몸을 던진다
      const t = (gx + s * .9 - B.x) / B.vx, zc = B.z + B.vz * t;
      if (t > 0 && t < 2.5 && Math.abs(zc) < F.gw / 2 + 1.6) { if (p.react === undefined) p.react = A.kre * (1.2 - K[p.team].def * .4); p.react -= dt; if (p.react > 0) { p.tx *= .5; p.tz *= .5; return; } if (Math.abs(zc - p.z) > 1.1 && !p.act && B.shot > 0) { p.act = 'dive'; p.actT = .7; p.side = sign(zc - p.z); } seek(p, gx + s * .9, clamp(zc, -F.gw / 2, F.gw / 2), A.ksp + K[p.team].def * .8, .2); return; }
    }
    p.react = undefined; const dB = hyp(B.x - gx, B.z);
    if (B.owner < 0 && Math.abs(B.x - gx) < F.boxL && Math.abs(B.z) < F.boxW / 2 && hyp(B.vx, B.vz) < 9 && B.y < 2.4 && nearest(p.team, B.x, B.z, -1, false) === p && hyp(B.x - p.x, B.z - p.z) < oppNear(p.team, B.x, B.z) + 2) { seek(p, B.x, B.z, sp * 1.15, .3); return; }
    if (B.owner >= 0 && P[B.owner].team !== p.team && dB < F.sixL + 2.5 && Math.abs(B.z) < F.gw / 2 + 3) { seek(p, B.x, B.z, sp * 1.1, .2); return; }
    const r = clamp(dB * .13, 1.2, F.sixL + .5); x = gx + (B.x - gx) / (dB || 1) * r; z = clamp(B.z / (dB || 1) * r, -F.gw / 2, F.gw / 2); seek(p, x, z, sp);
    if (hyp(p.tx, p.tz) < 1) p.dir = Math.atan2(B.z - p.z, B.x - p.x);
  }
  function brains(dt) {
    const own = B.owner >= 0 ? P[B.owner].team : -1, lead = clamp(hyp(B.vx, B.vz) * .02, 0, .5), bp = ballAt(lead);
    for (let t = 0; t < 2; t++) {
      const s = sg(t), T = team(t), att = own === t || (own < 0 && B.lastTeam === t && S.recv >= 0 && P[S.recv].team === t), bxf = B.x * s, A = ai(t), h = human[t] ? S.hum[t] : null, c = h && !h.auto ? S.ctrl[t] : -1;
      const byBall = T.filter(p => !p.gk && p.i !== c && p.act !== 'down').sort((a, b) => hyp(a.x - bp.x, a.z - bp.z) - hyp(b.x - bp.x, b.z - bp.z));
      const cp = c >= 0 ? P[c] : null, cd = cp ? hyp(cp.x - bp.x, cp.z - bp.z) : 1e9;
      // 사람이 손을 뗀 팀은 공에 가장 가까운 선수가 '나'가 된다(다시 누르면 그 선수를 움직인다)
      if (h && h.auto && !att && S.phase === 'play' && h.sw <= 0 && byBall[0] && S.ctrl[t] !== byBall[0].i && !(own < 0 && S.recv >= 0)) { S.ctrl[t] = byBall[0].i; h.sw = .6; }
      let line = -1e9; for (const o of team(1 - t)) if (!o.gk && o.x * s > line) line = o.x * s;
      for (const p of T) {
        const sp = maxSp(p);
        if (p.gk) { brainKeeper(p, dt); continue; }
        if (p.i === c) continue;
        if (B.owner === p.i) { if (S.phase === 'play' || p.held > .8) brainCarrier(p, dt); else p.tx = p.tz = 0; continue; }
        if (S.phase === 'goal') { p.tx = p.tz = 0; continue; }
        if (S.recv === p.i) { const q = recvSpot(p, sp); seek(p, q.x, q.z, sp, .4); continue; }
        // 자기 자리: 공을 따라 팀 전체가 움직인다
        let fx = p.hx * HL * .78 + bxf * .5 + (att ? HL * .14 : -HL * .1), fz = p.hz * HW * .82 + B.z * .28;
        // 침투: 공격 때 앞쪽 선수가 가끔(또는 부르면) 마지막 수비 뒤로 뛰어 들어간다
        if (own === 1 - t || S.phase !== 'play') p.runT = 0; else if (att && p.runT <= 0 && own === t && S.phase === 'play' && p.hx > -.3 && bxf > -HL * .55 && rnd() < dt * (p.hx > 0 ? .3 : .1)) p.runT = 2 + rnd() * 1.2;
        const going = att && p.runT > 0; if (going) fx = Math.min(HL - 8, Math.max(fx + 10, line + 3)); else if (att && p.hx > 0) fx += Math.sin(S.clock * .8 + p.i * 2.1) * 5 + 3;
        if (att && p.hx > -.4 && p.hx <= 0) fz += Math.sin(S.clock * .5 + p.i) * 4;
        if (!att && p.hx < -.4) fx = Math.min(fx, bxf - 5);
        fx = clamp(fx, -HL + F.sixL, HL - 4); fz = clamp(fz, -HW + 2, HW - 2);
        const rank = byBall.indexOf(p);
        if (!att && S.phase === 'play') {
          if (own < 0 && S.recv < 0) { if (rank === 0 && hyp(p.x - bp.x, p.z - bp.z) < cd + 1) { seek(p, bp.x, bp.z, sp, .3); continue; } }
          else if (rank === 0 && !(B.owner >= 0 && P[B.owner].gk)) {
            if (h && !h.auto && !h.press && cd < 9) { // 사람이 가까이서 직접 막고 있으면 동료는 길만 막는다(압박을 누르면 달려든다)
              const gx = -s * HL, ex = gx - B.x, ez = -B.z, e = hyp(ex, ez) || 1; seek(p, B.x + ex / e * 3.2, B.z + ez / e * 3.2, sp * .93); continue;
            }
            const d = hyp(B.x - p.x, B.z - p.z); seek(p, bp.x, bp.z, sp, .3);
            p.think -= dt; if (d < 1.9 && p.think <= 0 && own >= 0) { p.think = .4; const r = rnd(); if (r < A.tk * .6) tackle(p); else if (d < 1.5 && r < A.tk * 1.5) poke(p); else if (d < 1.4 && r < A.tk * 2.1) charge(p); } continue;
          } else if (rank === 1) { const gx = -s * HL, ex = gx - B.x, ez = -B.z, e = hyp(ex, ez) || 1; seek(p, B.x + ex / e * 7, B.z + ez / e * 7, sp * .9); continue; }
        }
        if (S.restart && S.phase === 'dead' && p.team !== S.restart.team) { const d = hyp(p.x - B.x, p.z - B.z); if (d < 7) { fx = (p.x + (p.x - B.x) / (d || 1) * 4) * s; fz = p.z + (p.z - B.z) / (d || 1) * 4; } }
        seek(p, fx * s, fz, sp * (going ? 1 : hyp(fx * s - p.x, fz - p.z) > 8 ? .95 : .7), going ? 1 : 2.5);
      }
    }
  }

  function movePlayers(dt, inp) {
    for (const p of P) {
      if (p.cd > 0) p.cd -= dt; if (p.tcd > 0) p.tcd -= dt; if (p.pcd > 0) p.pcd -= dt; if (p.scd > 0) p.scd -= dt; if (p.runT > 0) p.runT -= dt; if (B.owner === p.i) p.held += dt;
      const hum = isCtrl(p) && !p.gk, I = hum ? inp[p.team] || {} : null;
      if (hum && S.phase !== 'goal') { const m = hyp(I.mx || 0, I.mz || 0), sp = maxSp(p); if (m > .12) { const k = Math.min(1, m) / m; p.tx = (I.mx || 0) * k * sp; p.tz = (I.mz || 0) * k * sp; } else if (S.recv === p.i && B.owner < 0) { const q = recvSpot(p, sp); seek(p, q.x, q.z, sp, .4); } else p.tx = p.tz = 0; }
      else if (hum) p.tx = p.tz = 0;
      if (p.actT > 0) { p.actT -= dt; if (p.actT <= 0) { if (p.act === 'tackle') { p.act = 'down'; p.actT = .5; } else { p.act = ''; p.actT = 0; } } }
      if (S.phase === 'kickoff') p.tx = p.tz = 0;
      if (p.act === 'tackle') { p.vx = Math.cos(p.dir) * 9.5; p.vz = Math.sin(p.dir) * 9.5; }
      else if (p.act === 'down' || p.act === 'stun') { p.vx *= Math.exp(-7 * dt); p.vz *= Math.exp(-7 * dt); }
      else { const a = Math.min(1, (p.act === 'dive' ? 14 : 8.5) * dt); p.vx += (p.tx - p.vx) * a; p.vz += (p.tz - p.vz) * a; const v = hyp(p.vx, p.vz); if (v > 1 && p.act !== 'dive' && p.act !== 'kick') { let d = Math.atan2(p.vz, p.vx) - p.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); p.dir += d * Math.min(1, 13 * dt); } }
      p.x += p.vx * dt; p.z += p.vz * dt; p.x = clamp(p.x, -HL - 3, HL + 3); p.z = clamp(p.z, -HW - 3, HW + 3);
    }
    for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) { const p = P[a], q = P[b], dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz), foe = p.team !== q.team, pk = p.gk && B.owner === p.i, qk = q.gk && B.owner === q.i, R = (pk || qk) && foe ? 2.4 : .7; if (d < R && d > .001) { const k = (R - d) / d * ((pk || qk) && foe ? .2 : 1), wq = pk ? 1 : qk ? 0 : .5, wp = 1 - wq; p.x -= dx * k * wp; p.z -= dz * k * wp; q.x += dx * k * wq; q.z += dz * k * wq; } }
  }

  function setDead(kind, t, x, z) { // 공이 나갔다: 다시 시작할 자리와 찰 사람
    let taker = kind === 'gk' ? P[t * F.n] : nearest(t, x, z, -1);
    S.restart = { kind, team: t, x, z, taker: taker.i }; S.phase = 'dead'; S.phT = kind === 'in' ? 1.3 : 1.9; drop(); ev('whistle'); ev('out', kind);
    for (const h of S.hum) h.buf = null;
  }
  function goal(t) { S.score[t]++; S.scorer = B.lastTeam === t ? B.last : -1; S.phase = 'goal'; S.phT = 3.6; S.kickTeam = 1 - t; ev('goal', t); for (const p of P) if (p.team === t && !p.gk) { p.act = 'cheer'; p.actT = 5; } }
  function overLine(s, zc, yc) {
    const def = s > 0 ? 1 : 0;
    if (Math.abs(zc) < F.gw / 2 - BR && yc < F.gh - BR) { goal(1 - def); return; }
    if (Math.abs(zc) < F.gw / 2 + .16 && yc < F.gh + .16) { B.x = s * (HL - .05); B.vx *= -.55; B.vz += (Math.abs(zc) > F.gw / 2 - .2 ? sign(zc) : 0) * 3; B.vy = Math.abs(B.vy) * .4 * (yc > F.gh - .3 ? -1 : 1); ev('post'); return; }
    if (B.lastTeam === def) setDead('corner', 1 - def, s * (HL - .4), sign(zc || 1) * (HW - .4)); else setDead('gk', def, s * (HL - F.sixL), sign(zc || 1) * F.sixW * .3);
  }
  function moveBall(dt) {
    if (B.shot > 0) B.shot -= dt;
    if (B.owner >= 0) { const p = P[B.owner], fx = Math.cos(p.dir), fz = Math.sin(p.dir); B.x = p.x + fx * .6; B.z = p.z + fz * .6; B.y = p.gk ? .9 : BR; B.vx = p.vx; B.vz = p.vz; B.vy = 0; B.last = p.i; B.lastTeam = p.team;
      const R = S.restart, grace = R && R.live && R.kind === 'in' && R.taker === p.i && p.held < .7;
      if (grace && Math.abs(p.z) > HW - .6) { p.z -= sign(p.z) * Math.min(Math.abs(p.z) - (HW - .6), 4.5 * dt); B.z = clamp(B.z, -HW + .05, HW - .05); }
      if (S.phase === 'play' && !p.gk && !grace && (Math.abs(B.x) > HL || Math.abs(B.z) > HW)) { B.owner = -1; B.vx += fx * 2; B.vz += fz * 2; if (Math.abs(B.x) > HL) overLine(sign(B.x), B.z, B.y); else setDead('in', 1 - B.lastTeam, clamp(B.x, -HL + 1, HL - 1), sign(B.z) * (HW - .3)); }
      return; }
    const px = B.x, pz = B.z, py = B.y;
    if (B.y > BR + .001 || B.vy > 0) { B.vy -= G * dt; B.y += B.vy * dt; if (B.y < BR) { B.y = BR; S.land = null; if (B.vy < -2) { B.vy *= -.55; B.vx *= .78; B.vz *= .78; ev('bounce', -B.vy); } else B.vy = 0; } }
    else { const v = hyp(B.vx, B.vz); if (v > 0) { const n = Math.max(0, v - (ROLL + v * .12) * dt) / v; B.vx *= n; B.vz *= n; } }
    B.x += B.vx * dt; B.z += B.vz * dt;
    if (S.phase === 'goal') { const s = sign(B.x); if (Math.abs(B.x) > HL + 1.7) { B.x = s * (HL + 1.7); B.vx *= -.1; B.vz *= .3; } if (Math.abs(B.z) > F.gw / 2 - .2) { B.z = sign(B.z) * (F.gw / 2 - .2); B.vz *= -.2; } if (B.y > F.gh - .3) { B.y = F.gh - .3; B.vy = 0; } B.vx *= Math.exp(-3 * dt); B.vz *= Math.exp(-3 * dt); return; }
    if (S.phase !== 'play') return;
    if (Math.abs(B.x) > HL && Math.abs(px) <= HL) { // 골라인을 넘었다
      const s = sign(B.x), u = (s * HL - px) / (B.x - px || 1); overLine(s, pz + (B.z - pz) * u, py + (B.y - py) * u); return;
    }
    if (Math.abs(B.z) > HW) { setDead('in', 1 - B.lastTeam, clamp(B.x, -HL + 1, HL - 1), sign(B.z) * (HW - .3)); return; }
    touch();
  }
  function own(p) {
    const prev = B.owner; B.owner = p.i; p.held = 0; B.vy = 0; B.shot = 0; drop();
    if (human[p.team] && !p.gk) S.ctrl[p.team] = p.i;
    const o = 1 - p.team; if (human[o] && S.hum[o].sw <= 0 && !p.gk) { const c = P[S.ctrl[o]], n = nearest(o, p.x, p.z, -1); if (n !== c && hyp(c.x - p.x, c.z - p.z) > 11) { S.ctrl[o] = n.i; S.hum[o].sw = .8; } }
    return prev;
  }
  function touch() {
    if (B.owner >= 0) return; let best = null, bd = 1e9; const v = hyp(B.vx, B.vz, B.vy);
    for (const p of P) {
      if (p.cd > 0 || p.act === 'down' || p.act === 'stun' || p.act === 'cheer') continue;
      const inBox = p.gk && Math.abs(p.x + sg(p.team) * HL) < F.boxL && Math.abs(p.z) < F.boxW / 2, r = inBox ? (p.act === 'dive' ? 1.5 : 1.1) : p.act === 'tackle' ? 1.3 : p.act === 'poke' ? 1.2 : .95, top = inBox ? 2.6 : 1.5;
      if (B.y > top) continue; const d = hyp(p.x - B.x, p.z - B.z); if (d < r && d < bd) { bd = d; best = p; }
    }
    if (!best) return; const p = best, rel = hyp(B.vx - p.vx, B.vz - p.vz, B.vy);
    if (p.gk && B.lastTeam !== p.team && rel > 14) { // 골키퍼가 막는다
      ev('save'); if (rel > 22 && rnd() < .55) { const s = sg(p.team); B.vx = s * (4 + rnd() * 5); B.vz = (B.z > p.z ? 1 : -1) * (5 + rnd() * 6); B.vy = 3 + rnd() * 4; B.last = p.i; B.lastTeam = p.team; p.cd = .5; B.shot = 0; drop(); return; }
      own(p); return;
    }
    if (rel > 21 && S.recv !== p.i) { B.vx *= -.3; B.vz = B.vz * .3 + (rnd() - .5) * 6; B.vy = Math.abs(B.vy) * .4 + 2; B.last = p.i; B.lastTeam = p.team; p.cd = .35; B.shot = 0; drop(); ev('bounce', 6); return; }
    own(p);
  }
  function steals(dt) {
    if (B.owner < 0 || S.phase !== 'play') return; const o = P[B.owner]; if (o.gk || o.held < .28) return;
    const guard = isCtrl(o) ? (S.hum[o.team].shield ? .3 : o.run ? 1.35 : 1) : 1;
    { const k = P[(1 - o.team) * F.n], d = hyp(k.x - B.x, k.z - B.z); // 골키퍼가 발밑의 공을 덮친다
      if (d < 1.5 && k.cd <= 0 && !k.act && Math.abs(k.x + sg(k.team) * HL) < F.boxL && Math.abs(k.z) < F.boxW / 2 && rnd() < (2.4 + ai(k.team).tk * 5) * dt) { k.act = 'dive'; k.actT = .55; k.side = sign(B.z - k.z) || 1; o.act = 'stun'; o.actT = .45; o.cd = .7; own(k); ev('save'); return; } }
    for (const q of team(1 - o.team)) {
      if (q.cd > 0 || q.act === 'down' || q.act === 'stun' || q.gk) continue; const d = hyp(q.x - B.x, q.z - B.z), tk = q.act === 'tackle', hq = isCtrl(q);
      if (q.act === 'poke') { // 발을 뻗어 뺏기: 닿는 순간 한 번만 판정. 등 뒤에서나 버티는 상대에게는 잘 안 통한다
        if (q.hit || d > 1.5) continue; q.hit = true; const behind = Math.cos(o.dir) * (q.x - o.x) + Math.sin(o.dir) * (q.z - o.z) < -.25;
        const win = (hq ? .74 : .5 + ai(q.team).tk * .3) + (K[q.team].def - K[o.team].att) * .2 - (guard < 1 ? .3 : guard > 1 ? -.1 : 0) - (behind ? .2 : 0);
        if (rnd() < win) { o.act = 'stun'; o.actT = .4; o.cd = .5; own(q); ev('tackle'); return; }
        q.act = 'stun'; q.actT = .3; q.cd = .45; continue;
      }
      if (d > (tk ? 1.1 : .75)) continue;
      if (!tk && rnd() > (hq ? 2.4 : human[q.team] ? 1 : human[o.team] ? ai(q.team).st : 2.3) * guard * dt) continue;
      o.act = 'stun'; o.actT = .5; o.cd = .6; own(q); ev('tackle'); return;
    }
  }
  function restartTick(dt) {
    const R = S.restart, tk = P[R.taker], s = sg(R.team);
    B.owner = -1; B.x = R.x; B.z = R.z; B.y = BR; B.vx = B.vy = B.vz = 0;
    const bx = R.x - (R.kind === 'in' ? 0 : s * .6), bz = R.z + (R.kind === 'in' ? sign(R.z) * .6 : 0), d = hyp(bx - tk.x, bz - tk.z);
    if (d > .1) { const v = Math.min(14, d / dt); tk.x += (bx - tk.x) / d * v * dt; tk.z += (bz - tk.z) / d * v * dt; tk.vx = tk.vz = 0; tk.tx = tk.tz = 0; tk.dir = Math.atan2(R.z - tk.z || -R.z, R.x - tk.x || s); }
    if (S.phT <= 0) { tk.x = bx; tk.z = bz; tk.dir = R.kind === 'in' ? Math.atan2(-sign(R.z), s * .6) : R.kind === 'corner' ? Math.atan2(-sign(R.z), -s * .25) : (s > 0 ? 0 : Math.PI); B.owner = tk.i; tk.held = 0; tk.think = .5; B.last = tk.i; B.lastTeam = R.team; if (human[R.team] && !tk.gk) S.ctrl[R.team] = tk.i; S.phase = 'play'; R.live = true; }
  }

  function step(dt, inp = [{}, {}]) {
    S.clock += dt;
    if (S.phase === 'end') return;
    if (S.phase === 'play' && S.was !== 'play') for (const h of S.hum) h.idle = 0; S.was = S.phase; // 다시 시작할 때는 사람에게 먼저 기회를 준다
    if (S.phase !== 'half') for (let t = 0; t < 2; t++) if (human[t]) hands(t, inp[t] || {}, dt);
    if (S.phase === 'half') { S.phT -= dt; if (S.phT <= 0) kickoff(S.half === 2 ? 1 : (S.score[0] <= S.score[1] ? 0 : 1)); return; }
    brains(dt); movePlayers(dt, inp);
    if (S.phase === 'dead') { S.phT -= dt; restartTick(dt); return; }
    moveBall(dt); if (S.phase === 'dead') return; steals(dt);
    if (S.phase === 'kickoff') { S.phT -= dt; if (S.phT <= 0) { S.phase = 'play'; ev('whistle'); } return; }
    if (S.phase === 'goal') { S.phT -= dt; if (S.phT <= 0) { if (S.half === 3) { S.phase = 'end'; ev('end'); } else kickoff(S.kickTeam); } return; }
    if (S.restart && S.restart.live && B.owner !== S.restart.taker) S.restart = null;
    S.t += dt;
    if (S.t >= S.len * Math.min(S.half, 2) + (S.half === 3 ? S.len * .5 : 0)) {
      if (S.half === 1) { S.half = 2; S.phase = 'half'; S.phT = 3.5; ev('half'); }
      else if (S.half === 2 && S.score[0] === S.score[1]) { S.half = 3; S.phase = 'half'; S.phT = 3.5; ev('extra'); }
      else { S.phase = 'end'; ev('end'); }
    }
  }
  kickoff(0);
  return { S, step, kickoff };
}

// 다른 폰으로 보낼 만큼만 줄인 모습
const ACT = ['', 'kick', 'tackle', 'down', 'stun', 'dive', 'cheer', 'push', 'poke'], PH = ['kickoff', 'play', 'goal', 'dead', 'half', 'end'];
const r2 = v => Math.round(v * 100) / 100;
export function pack(S) {
  const a = []; for (const p of S.P) a.push(r2(p.x), r2(p.z), r2(p.dir), ACT.indexOf(p.act) + (p.side < 0 ? 10 : 0) + (p.runT > .25 ? 20 : 0), r2(p.actT));
  const b = S.ball; return { p: a, b: [r2(b.x), r2(b.y), r2(b.z), b.owner], s: [S.score[0], S.score[1], r2(S.t), S.half, PH.indexOf(S.phase), r2(S.phT), S.ctrl[0], S.ctrl[1], S.recv, S.scorer], h: S.hum.map(h => [r2(h.pT), r2(h.sT), r2(h.st), r2(h.tT), h.att ? 1 : 0, h.auto ? 1 : 0]), e: S.ev.slice() };
}
export function blank(size, len) { const F = FORMATS[size], P = []; for (let t = 0; t < 2; t++) for (let s = 0; s < F.n; s++) P.push({ i: P.length, team: t, slot: s, gk: s === 0, num: F.nums[s], x: 0, z: 0, vx: 0, vz: 0, dir: 0, act: '', actT: 0, side: 0 }); return { F, P, size, len, t: 0, half: 1, phase: 'kickoff', phT: 1, score: [0, 0], scorer: -1, ball: { x: 0, y: .11, z: 0, owner: -1 }, ctrl: [-1, -1], recv: -1, hum: [{ pT: -1, sT: -1, tT: -1, st: 1, att: false, auto: false }, { pT: -1, sT: -1, tT: -1, st: 1, att: false, auto: false }], ev: [], clock: 0 }; }
const mix = (a, b, u) => a + (b - a) * u;
export function unpack(S, A, Bn, u) { // 두 모습 사이를 부드럽게 잇는다
  const n = S.P.length; for (let i = 0; i < n; i++) { const p = S.P[i], o = i * 5, x = mix(A.p[o], Bn.p[o], u), z = mix(A.p[o + 1], Bn.p[o + 1], u); let d = Bn.p[o + 2] - A.p[o + 2]; d = Math.atan2(Math.sin(d), Math.cos(d)); p.x = x; p.z = z; p.dir = A.p[o + 2] + d * u; const c = Bn.p[o + 3]; p.act = ACT[c % 10]; p.side = c % 20 >= 10 ? -1 : 1; p.runT = c >= 20 ? 1 : 0; p.actT = Bn.p[o + 4]; }
  const b = S.ball; b.x = mix(A.b[0], Bn.b[0], u); b.y = mix(A.b[1], Bn.b[1], u); b.z = mix(A.b[2], Bn.b[2], u); b.owner = Bn.b[3];
  const s = Bn.s; S.score[0] = s[0]; S.score[1] = s[1]; S.t = s[2]; S.half = s[3]; S.phase = PH[s[4]]; S.phT = s[5]; S.ctrl[0] = s[6]; S.ctrl[1] = s[7]; S.recv = s[8]; S.scorer = s[9]; for (let t = 0; t < 2; t++) { S.hum[t].pT = Bn.h[t][0]; S.hum[t].sT = Bn.h[t][1]; const h = S.hum[t], q = Bn.h[t]; h.st = q[2] ?? 1; h.tT = q[3] ?? -1; h.att = !!q[4]; h.auto = !!q[5]; }
}

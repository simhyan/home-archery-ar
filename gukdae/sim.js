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
// ---- 뜬 공: 공기 저항, 회전에 휘는 힘(마그누스), 회전이 거의 없을 때 흔들리는 무회전, 잔디에 튈 때 회전과 미끄럼이 주고받는 힘
const AIR = .0085, CURL = .0042;
function fly(b, h) {
  const v = hyp(b.vx, b.vy, b.vz), k = AIR * v, wx = b.wx || 0, wy = b.wy || 0, wz = b.wz || 0;
  let ax = -k * b.vx + CURL * (wy * b.vz - wz * b.vy), ay = -k * b.vy + CURL * (wz * b.vx - wx * b.vz) - G, az = -k * b.vz + CURL * (wx * b.vy - wy * b.vx);
  if (b.kn > 0) { b.kt += h; const g = b.kn * Math.min(1, v / 22), s = Math.sin(b.kt * 6.3 + b.kp), n = hyp(b.vx, b.vz) || 1; ax += -b.vz / n * g * s; az += b.vx / n * g * s; ay += g * .5 * Math.sin(b.kt * 8.1 + b.kp * 2); }
  b.vx += ax * h; b.vy += ay * h; b.vz += az * h; const d = 1 - .25 * h; b.wx = wx * d; b.wy = wy * d; b.wz = wz * d; b.y += b.vy * h;
}
// 잔디에 튐. 앞으로 도는 공은 덜 느려지고 뒤로 도는 공은 확 죽는다. 튄 세기를 돌려준다
function bounce(b) {
  b.y = BR; b.kn = 0; if (b.vy >= -2) { b.vy = 0; return 0; } const hit = -b.vy, ux = b.vx + (b.wz || 0) * BR, uz = b.vz - (b.wx || 0) * BR, u = hyp(ux, uz); b.vy = hit * .55;
  if (u > .01) { const q = Math.min(.34 * 1.55 * hit, u * .4) / u, dx = -ux * q, dz = -uz * q; b.vx += dx; b.vz += dz; b.wx = (b.wx || 0) - 1.5 * dz / BR; b.wz = (b.wz || 0) + 1.5 * dx / BR; } b.wy = (b.wy || 0) * .7; return hit;
}
// 이 회전으로 T초 뒤 (dx, 높이 y1, dz)에 닿게 차는 처음 빠르기. 실제로 굴려 보며 고쳐 나간다
function launch(dx, y0, y1, dz, T, w) {
  let vx = dx / T, vz = dz / T, vy = (y1 - y0 + .5 * G * T * T) / T; const n = Math.max(1, Math.round(T * 60)), h = T / n;
  for (let q = 0; q < 5; q++) { const b = { x: 0, y: y0, z: 0, vx, vy, vz, wx: w[0], wy: w[1], wz: w[2], kn: 0 }; for (let i = 0; i < n; i++) { fly(b, h); b.x += b.vx * h; b.z += b.vz * h; } vx += (dx - b.x) / T; vy += (y1 - b.y) / T; vz += (dz - b.z) / T; }
  return [vx, vy, vz];
}
function kickFor(d, ve) { let lo = ve, hi = 42; for (let i = 0; i < 18; i++) { const v = (lo + hi) / 2; if (rollDist(v, Math.log((ROLL + KR * v) / (ROLL + KR * ve)) / KR) < d) lo = v; else hi = v; } return hi; }
// kre: 골키퍼가 슛을 알아채는 시간(초), kv: 몸을 던지는 힘(m/s), kerr: 공이 올 자리를 잘못 짚는 정도(m)
// ko: 슛할 만한 거리에서 골키퍼가 앞으로 나와 각을 좁히는 정도
// pv: 컴퓨터 패스가 닿을 때 빠르기(느리면 끊기 쉽다), sh: 골문 길이 비었을 때 슛할 확률, pp: 눌리기 전에 앞쪽 빈 동료에게 미리 줄 확률
const DIFF = [{ sp: .8, tk: .14, st: .22, err: 1.9, re: .36, th: .5, kre: .2, kv: 4.6, kerr: .3, pv: 8.3, sh: .14, pp: .25, ko: .2 }, { sp: .88, tk: .25, st: .45, err: 1.4, re: .24, th: .34, kre: .18, kv: 4.9, kerr: .26, pv: 9.3, sh: .24, pp: .4, ko: .22 }, { sp: .95, tk: .42, st: .8, err: 1.05, re: .16, th: .22, kre: .125, kv: 5.6, kerr: .13, pv: 10.5, sh: .42, pp: .6, ko: .26 }];
// 사람 편의 컴퓨터 동료(손을 뗐을 때의 내 선수 포함): 상대 난이도와 상관없이 늘 이 실력
const MATE = { sp: .88, tk: .3, st: .8, err: 1.6, re: .24, th: .3, kre: .11, kv: 5.7, kerr: .15, pv: 11, sh: .2, pp: .45, ko: .28 };
// 사람 편 패스 도움(난이도가 낮을수록 크게). pv: 받는 사람에게 닿을 때 공 빠르기, ic: 상대 컴퓨터가 패스를 끊는 범위(배율), ln: 막힌 길을 피해 받을 사람을 고르는 정도,
// cone: 조준 폭(라디안), wide: 조준한 쪽에 아무도 없을 때 넓혀서 찾는 폭, aim: 조준 없이 찬 슛이 구석으로 가는 정도(1이면 늘 골대 옆 기둥 가까이), rc: 패스를 받는 내 선수가 스틱을 따르는 비율(나머지는 공을 마중 나간다), mk: 상대 수비가 우리 선수에게 붙어 서는 거리(m)
const ASSIST = [{ pv: 12.5, ic: .45, ln: 3, cone: .98, rc: .1, mk: 4.6, wide: 3.2, aim: .86 }, { pv: 11, ic: .85, ln: 1.6, cone: .86, rc: .22, mk: 2.5, wide: 2, aim: .72 }, { pv: 10.5, ic: .95, ln: 1.1, cone: .76, rc: .38, mk: 1.8, wide: 1.3, aim: .55 }];
// 받으러 갈 자리 후보(앞, 옆): 자기 자리 둘레에서 길이 열리고 상대가 먼 곳을 고른다
const SUP = [[0, 0], [6, 0], [-5, 0], [0, 6], [0, -6], [5, 5], [5, -5], [-4, 5], [-4, -5]];
// 골키퍼 동작 길이(초)와 몸 던지기 모양. 화면(look.js)도 같은 것을 써서, 눈에 보이는 손과 실제로 막는 자리가 어긋나지 않는다
export const GK = { up: .85, jump: .6, catch: .34, roll: .66, throw: .74, punt: .84, relRoll: .4, relThrow: .4, relPunt: .5 };
export const diveDur = lv => .64 + .3 * lv;
// side 한 숫자에 던진 쪽(부호), 높이(lv), 급하게 줄인 정도(j)를 함께 담는다: ±(1 + lv + 2j)
export const diveOf = side => { const m = Math.abs(side) - 1, j = Math.floor(m / 2 + 1e-6), lv = clamp(m - 2 * j, 0, 1); return { lv, dT: diveDur(lv) * (1 - .12 * j) }; };
const ease = u => u * u * (3 - 2 * u);
// u: 진행(0~1), lv: 높이(0 바닥 ~ 1 골대 위쪽) → a: 몸이 기운 각(0 서 있음, 90도 누움), ph: 골반 높이, e: 골반에서 손까지 거리. 손이 가장 멀리 가는 때가 u=.42
export function diveShape(u, lv) {
  const k = ease(clamp(u / .42, 0, 1)), dn = ease(clamp((u - .62) / .26, 0, 1)), full = 1.95 - 1.15 * lv, e = .55 + .83 * k;
  const ph = 1.03 - .76 * ease(clamp((u - .08) / .78, 0, 1)) + .87 * lv * Math.sin(Math.PI * clamp(u / .88, 0, 1));
  return { a: Math.min(full * k + (Math.PI / 2 - full) * dn, Math.acos(clamp((.15 - ph) / e, -1, 1))), ph, e };
}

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
  const ai = t => human[t] ? MATE : DIFF[diff];
  const AS = t => human[t] ? ASSIST[human[1 - t] ? 1 : diff] : null;   // 사람 편만 도움을 받는다(사람끼리 하면 보통)
  const ASK = t => human[t] && !S.hum[t].auto ? AS(t) : null;   // 손으로 찬 것만 돕는다. 손을 떼어 컴퓨터가 대신 뛸 때는 돕지 않는다
  const ev = (n, a) => S.ev.push(a === undefined ? [n] : [n, a]);
  const team = t => P.slice(t * F.n, t * F.n + F.n);
  const drop = () => { S.recv = -1; S.land = null; S.thru = null; S.as = null; };

  function kickoff(kt) {
    for (const p of P) { const s = sg(p.team); p.x = s * Math.min(p.hx * HL * .92, -1.5); p.z = p.hz * HW * .8; p.vx = p.vz = 0; p.dir = s > 0 ? 0 : Math.PI; p.act = ''; p.actT = 0; p.cd = 0; p.held = 0; p.runT = 0; p.scd = 0; if (p.gk) { p.x = -s * (HL - 1.2); p.plan = null; p.react = undefined; p.face = undefined; p.hand = false; p.smo = false; } }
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

  const spin = w => { B.wx = w[0]; B.wy = w[1]; B.wz = w[2]; B.kn = 0; B.kt = 0; B.kp = 0; };
  function release(p, vx, vy, vz, dirx, dirz) {
    spin([0, 0, 0]);
    if (B.owner !== p.i) { B.y = Math.max(B.y, BR); } else { B.x = p.x + dirx * .6; B.z = p.z + dirz * .6; B.y = BR; }
    B.owner = -1; B.ovr = undefined; B.vx = vx; B.vy = vy; B.vz = vz; B.last = p.i; B.lastTeam = p.team; p.dir = Math.atan2(dirz, dirx); p.cd = .4; p.act = p.gk ? 'kick' : B.y > 1.3 ? 'head' : B.y > .75 && hyp(vx, vz) > 19 ? 'over' : 'kick'; p.actT = .38; p.held = 0; if (p.act === 'over') p.dir += Math.PI; ev('kick', hyp(vx, vz, vy));
  }
  function pickMate(p, dx, dz, lob, free, wide = 0) {
    let best = null, bs = 1e9; const as = ASK(p.team), maxA = wide || (free ? 1.25 : lob ? .62 : as ? as.cone : .75), aw = wide ? 3 : 9;
    for (const m of team(p.team)) {
      if (m === p) continue; const ex = m.x + m.vx * .4 - p.x, ez = m.z + m.vz * .4 - p.z, d = hyp(ex, ez);
      if (d < (lob ? 14 : 3.5) || d > (lob ? 62 : 38)) continue; const a = Math.acos(clamp((ex * dx + ez * dz) / d, -1, 1)); if (a > maxA) continue;
      let sc = a * a * aw + (lob ? -d * .012 : d * .022) + (m.gk ? 1.2 : 0); if (free) sc -= (m.x - p.x) * sg(p.team) * .02;
      // 길이 막힌 동료, 상대가 붙은 동료는 덜 고른다(도움이 클수록 더)
      if (!lob) { const ln = lane(p.team, p.x, p.z, m.x, m.z); sc += as ? as.ln * (clamp((2.4 - ln) / 2.4, 0, 1) + .12 * clamp(4 - oppNear(p.team, m.x, m.z), 0, 4)) : ln < 1.3 ? .6 : 0; }
      if (sc < bs) { bs = sc; best = m; }
    }
    // 조준한 쪽에 아무도 없으면 폭을 넓혀 다시 고른다(쉬움은 어느 쪽이든, 보통·어려움은 그보다 좁게): 빈 곳으로 차서 공을 내주지 않게
    if (!best && as && !wide && !lob) return pickMate(p, dx, dz, false, free, as.wide);
    return best;
  }
  function give(p, m) { S.recv = m.i; if (human[p.team] && !m.gk) S.ctrl[p.team] = m.i; }
  function groundPass(p, dx, dz, free, to) {
    const m = to || pickMate(p, dx, dz, false, free), as = ASK(p.team), va = as ? as.pv : ai(p.team).pv; let sp = 17; drop();
    if (m) { let d = hyp(m.x - p.x, m.z - p.z); sp = clamp(kickFor(d, va), 12, 30); const t = d / ((sp + va) / 2), tx = m.x + m.vx * t * .8, tz = m.z + m.vz * t * .8; dx = tx - p.x; dz = tz - p.z; d = hyp(dx, dz) || 1; dx /= d; dz /= d; sp = clamp(kickFor(d, va), 12, 30); give(p, m); S.as = as; }
    release(p, dx * sp, 0, dz * sp, dx, dz); return m;
  }
  function lobPass(p, dx, dz, pow, free, to) {
    let m = to || pickMate(p, dx, dz, true, free); if (!m && ASK(p.team)) { m = pickMate(p, dx, dz, false, free); if (m && hyp(m.x - p.x, m.z - p.z) < 16) return groundPass(p, dx, dz, free, m); }   // 멀리 줄 사람이 없으면 가까운 동료에게 땅볼로
    let d = 20 + pow * 26; drop();
    if (m) { d = hyp(m.x - p.x, m.z - p.z); const t = clamp(.55 + d / 24, .9, 2.4), tx = clamp(m.x + m.vx * t * .7, -HL + 2, HL - 2), tz = clamp(m.z + m.vz * t * .7, -HW + 2, HW - 2); dx = tx - p.x; dz = tz - p.z; d = hyp(dx, dz) || 1; dx /= d; dz /= d; give(p, m); S.land = { x: tx, z: tz }; }
    const t = clamp(.55 + d / 24, .9, 2.4); const w = [-dz * 30, 0, dx * 30], L = launch(dx * d, BR, BR, dz * d, t, w); release(p, L[0], L[1], L[2], dx, dz); spin(w); return m;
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
    if (lob) { const t = clamp(.5 + d / 25, .85, 2.3); S.land = { x: c.x, z: c.z }; const w = [-ez * 26, 0, ex * 26], L = launch(ex * d, BR, BR, ez * d, t, w); release(p, L[0], L[1], L[2], ex, ez); spin(w); }
    else { S.thru = { x: c.x, z: c.z }; const sp = clamp(kickFor(d, 5), 11, 30); release(p, ex * sp, 0, ez * sp, ex, ez); }
    return c.m;
  }
  function shoot(p, aim, pow) {
    const s = sg(p.team), gx = s * HL, fromX = B.owner === p.i ? p.x : B.x, fromZ = B.owner === p.i ? p.z : B.z, dG = hyp(gx - fromX, fromZ);
    const gkp = P[(1 - p.team) * F.n], skill = K[p.team].att, e = (human[p.team] ? 1 : ai(p.team).err) * (1.25 - skill * .5);
    const as = ASK(p.team), lo = as ? as.aim : .55; let tz = aim ? sign(aim) * (F.gw / 2 - .75) : (gkp.z > 0 ? -1 : 1) * (F.gw / 2 - (as ? .7 : 1)) * (lo + rnd() * (1 - lo));   // 조준하지 않으면 골키퍼에게서 먼 쪽 구석으로
    tz += gauss() * (.3 + dG * .032 * (1 + pow * .5)) * e;
    let h = .25 + Math.pow(pow, 2.2) * F.gh + gauss() * (.2 + dG * .012) * e; if (B.owner !== p.i && B.y > .6) h += .5;
    let dx = gx - fromX, dz = tz - fromZ, d = hyp(dx, dz) || 1; dx /= d; dz /= d;
    // 발이 공의 어디를 맞히느냐: 몸이 향한 쪽과 차는 쪽이 어긋날수록, 구석을 노릴수록 옆으로 감긴다. 세게 정통으로 때리면 회전이 거의 없어 흔들린다
    const sp = 19 + 11 * pow, t = d / sp, y0 = Math.max(BR, B.owner === p.i ? BR : B.y), foot = B.owner === p.i, off = Math.atan2(Math.sin(p.dir - Math.atan2(dz, dx)), Math.cos(p.dir - Math.atan2(dz, dx))), inw = -sign(tz - fromZ * .5) * s, kn = foot && pow > .72 && dG > 15 && rnd() < .5;
    const wy = !foot || kn ? 0 : clamp(inw * (16 + dG * .9) * (1 - pow * .45) + off * 14, -52, 52), top = kn ? 0 : foot ? (pow > .5 ? 14 : -8) : 22, w = [dz * top, wy, -dx * top], L = launch(d * dx, y0, Math.max(.1, h), d * dz, t, w); let vy = L[1]; if (dG > HL * .9) vy = Math.min(vy, 12);
    drop(); release(p, L[0], vy, L[2], dx, dz); spin(w); if (kn) { B.kn = 7; B.kp = rnd() * 6.28; } B.shot = 1.5; ev('shot', p.i);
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
    const win = .52 + (K[p.team].def - K[o.team].att) * .25 + (has ? 0 : .2) - (sh ? .27 : 0) + (o.run ? .1 : 0) - (!human[p.team] && isCtrl(o) ? .2 - ai(p.team).tk * .4 : 0);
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
    const busy = hyp(mx, mz) > .12 || I.pass || I.shoot || I.thru; h.idle = busy ? 0 : h.idle + dt; h.auto = h.idle > .3;   // 달리기·침투·압박만 누르고 있을 때는 컴퓨터가 계속 움직여 준다
    const c0 = P[S.ctrl[t]], dB = hyp(B.x - c0.x, B.z - c0.z), near = own < 0 && dB < 1.9 && B.y < 2.1;
    // 주인 없는 공이 내 선수에게 가장 가까우면(상대보다 먼저 닿으면) 그것도 공격이다: 슛 버튼이 태클이 되지 않게
    let first = false; if (own < 0 && S.recv < 0 && !near && dB < 4.5 && B.y < 2.5) { let od = 1e9; for (const o of team(1 - t)) if (o.act !== 'down') od = Math.min(od, hyp(o.x - B.x, o.z - B.z)); first = od > dB + .6; }
    const attack = own === t || (S.recv >= 0 && P[S.recv].team === t && own < 0) || (own < 0 && B.lastTeam === t && dB < 2.5) || near || first;
    if (live && !attack) { h.pT = h.sT = h.tT = -1; if (own === 1 - t) h.buf = null; }   // 공격이 끝나면 누르던 것은 버리고, 상대가 잡으면 예약한 것도 버린다
    if (attack && !h.att && live) h.flip = .35; else if (h.flip > 0) h.flip -= dt;
    if (!attack && h.att && live) h.flop = .22; else if (h.flop > 0) h.flop -= dt; h.att = attack; const hot = h.flip > 0, far = Math.abs(sg(t) * HL - c0.x) > 32;   // flop: 방금 뺏겼을 때 슛 버튼이 태클이 되지 않게 잠깐 쉰다
    // 버튼 넷. 공격: 패스 / 슛 / 스루패스 / 달리기.  수비: 선수 바꾸기 / 수비(누르고 있으면 따라붙어 뺏는다) / 태클 / 달리기
    if (I.pass && !h.pass) { if (attack || !live) h.pT = 0; else { switchTo(t); h.pT = -1; } }
    if (I.shoot && !h.shoot) { if (attack || !live || near) { if (!(hot && far) || near) h.sT = 0; } else h.sT = -1; } h.def = !!I.shoot && live && !attack && h.sT < 0;
    if (I.thru && !h.thru) { if (attack || !live) { if (!hot) h.tT = 0; } else { tackle(P[S.ctrl[t]]); h.tT = -1; } }
    if (h.pT >= 0) { if (I.pass) h.pT += dt; if (!I.pass || h.pT > .95) { act(t, h.pT < .22 ? 'g' : 'l', clamp((h.pT - .22) / .6, 0, 1), mx, mz); h.pT = -1; } }
    if (h.tT >= 0) { if (I.thru) h.tT += dt; if (!I.thru || h.tT > .5) { act(t, h.tT < .22 ? 't' : 'T', clamp((h.tT - .22) / .28, .05, 1), mx, mz); h.tT = -1; } }
    if (h.sT >= 0) { if (I.shoot) h.sT += dt; if (!I.shoot || h.sT > .85) { act(t, 's', clamp(.3 + h.sT / .75, .3, 1), mx, mz); h.sT = -1; } }
    const cp = P[S.ctrl[t]], mine = B.owner === cp.i;
    // 버티기·침투는 버튼 없이 저절로: 공을 잡고 천천히 움직일 때 상대가 붙으면 몸으로 지킨다. 침투는 동료가 스스로 판단해 뛴다(brains)
    let od = 9, oc = null; for (const o of team(1 - t)) { if (o.gk || o.act === 'down') continue; const d = hyp(o.x - cp.x, o.z - cp.z); if (d < od) { od = d; oc = o; } }
    h.shield = mine && live && od < (h.shield ? 2.4 : 1.9) && !I.run && hyp(mx, mz) < (h.shield ? .62 : .5); h.press = false;
    // 수비 버튼: 공 쪽으로 저절로 따라붙고(움직임은 아래 step에서), 닿을 만하면 발을 뻗고, 어깨가 붙으면 민다
    if (h.def && !cp.act && !(h.flop > 0)) { const dB2 = hyp(B.x - cp.x, B.z - cp.z), ow = B.owner >= 0 ? P[B.owner] : null; if (ow && ow.team !== t && !ow.gk) { if (dB2 < 1.75 && !(cp.scd > 0)) poke(cp); else if (oc === ow && od < 1.25 && !(cp.pcd > 0) && cp.scd > .3) charge(cp); } }
    const moving = hyp(mx, mz) > .3 || h.def, run = (!!I.run || (h.def && hyp(B.x - cp.x, B.z - cp.z) > 3.5)) && moving && !h.tired && !h.shield && live; cp.run = run;
    h.st = clamp(h.st + (run ? -.2 : moving ? .09 : .16) * dt, 0, 1); if (h.st <= 0) h.tired = true; else if (h.st > .3) h.tired = false;
    for (const q of team(t)) if (q !== cp) q.run = false;
    h.pass = !!I.pass; h.shoot = !!I.shoot; h.thru = !!I.thru; if (h.sw > 0) h.sw -= dt;
    if (h.buf) { h.buf.t -= dt; const p = P[S.ctrl[t]]; if (h.buf.t <= 0) h.buf = null; else if (B.owner === p.i && live) { const b = h.buf, now = hyp(mx, mz) > .25; h.buf = null; act(t, b.kind, b.pow, now ? mx : b.mx, now ? mz : b.mz); } }
  }

  function seek(p, x, z, sp, slow = 1.2) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d < .15) { p.tx = p.tz = 0; return; } const v = sp * Math.min(1, d / slow); p.tx = dx / d * v; p.tz = dz / d * v; }
  const isCtrl = p => human[p.team] && S.ctrl[p.team] === p.i && !S.hum[p.team].auto;
  const maxSp = p => RUN * K[p.team].spd * (human[p.team] ? 1 : ai(p.team).sp) * (B.owner === p.i ? .94 : 1) * (p.gk ? .8 : 1) * (isCtrl(p) ? (p.run ? 1.13 : .9) : 1);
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
    p.think -= dt; if (p.think > 0 || p.held < .35 || (human[p.team] && S.ctrl[p.team] === p.i && S.hum[p.team].idle < .75)) return; p.think = A.th * (.7 + rnd() * .6);
    const inBox = Math.abs(p.z) < F.boxW / 2 + 1, range = F.L * .21, clear = lane(p.team, p.x, p.z, gx, clamp(p.z, -F.gw * .35, F.gw * .35));   // clear: 골문까지 길이 비었나
    if (dG < range && inBox && (dG < range * .6 || (clear > 1.6 && rnd() < A.sh) || rnd() < .12 || (near < 2.2 && rnd() < .5))) { shoot(p, 0, .5 + rnd() * .38); return; }
    if (!S.restart && dG < range * 1.7 && Math.abs(p.z) > F.boxW * .3 && rnd() < .8) { let m = null, md = 1e9; for (const q of team(p.team)) { if (q === p || q.gk) continue; const dq = hyp(gx - q.x, q.z); if (dq < F.boxL + 3 && Math.abs(q.z) < F.boxW * .32 && dq < md) { md = dq; m = q; } } if (m) { lobPass(p, 0, 0, .3, true, m); return; } }   // 측면에서 골문 앞 동료에게 띄워 준다(크로스)
    if (!S.restart && dG > range * .7 && rnd() < .32) { let c = thruPick(p, s, 0, false, true); if (!c || c.adv < .3) { const l = thruPick(p, s, 0, true, true); if (l && l.adv > .55 && l.D > 18) c = l; } if (c && c.adv > .3 && (c.x - p.x) * s > 5) { throughPass(p, s, 0, c.lob ? .5 : 0, true, c); return; } }
    { let best = null, bs = -1e9, lob = false, bf = 0;
      for (const m of team(p.team)) { if (m === p || (m.gk && near > 2)) continue; const d2 = hyp(m.x - p.x, m.z - p.z); if (d2 < 5 || d2 > 55) continue; const ln = lane(p.team, p.x, p.z, m.x, m.z), open = Math.min(8, oppNear(p.team, m.x, m.z)), fw = (m.x - p.x) * s; const sc = fw * .45 + open * 1.1 - (ln < 1.6 ? (d2 > 16 ? 2 : 7) : 0) - d2 * .05 + rnd() * 2 - (m.gk ? 6 : 0); if (sc > bs) { bs = sc; best = m; lob = ln < 1.6 || d2 > 30; bf = fw; } }
      // 눌리면 준다. 눌리지 않아도 앞쪽에 비어 있는 동료가 보이면 미리 준다
      const go = near < 4 ? bs > 1 || near < 2.2 : (bs > 9.5 && bf > 4 && rnd() < A.pp) || (bs > 1 && (rnd() < .06 || (S.restart && p.held > .8)));
      if (best && go) { const ex = best.x - p.x, ez = best.z - p.z, e = hyp(ex, ez); if (lob && e > 15) lobPass(p, ex / e, ez / e, .5, false, best); else groundPass(p, ex / e, ez / e, false, best); }
    }
  }
  // ---- 골키퍼
  const gkIn = p => Math.abs(p.x + sg(p.team) * HL) < F.boxL && Math.abs(p.z) < F.boxW / 2;
  const hush = p => { for (const o of P) if (o !== p && o.i !== S.recv && hyp(o.x - p.x, o.z - p.z) < 7) o.cd = Math.max(o.cd, .55); };
  // 골문 쪽으로 오는 공을 미리 굴려 본다: 골키퍼가 선 줄을 지나는 때(t)와 자리(z, y), 골문 안으로 가는지(on)
  function incoming(p) {
    const s = sg(p.team), gx = -s * HL; if (B.owner >= 0 || -B.vx * s < 6 || (B.x - p.x) * s < .3) return null;
    const b = { x: B.x, y: B.y, z: B.z, vx: B.vx, vy: B.vy, vz: B.vz, wx: B.wx, wy: B.wy, wz: B.wz, kn: 0 }, h = 1 / 60; let t = 0, r = null;   // 무회전으로 흔들리는 것은 골키퍼도 미리 모른다
    while (t < 2.6) {
      if (b.y > BR + .001 || b.vy > 0) { fly(b, h); if (b.y < BR) bounce(b); }
      else { const v = hyp(b.vx, b.vz); if (v < 1.5) break; const n = Math.max(0, v - (ROLL + v * .12) * h) / v; b.vx *= n; b.vz *= n; }
      b.x += b.vx * h; b.z += b.vz * h; t += h;
      if (!r && (b.x - p.x) * s <= 0) r = { t, z: b.z, y: b.y, on: false };
      if ((b.x - gx) * s <= 0) { if (r) r.on = Math.abs(b.z) < F.gw / 2 + .7 && b.y < F.gh + .6; return r; }
    } return r;
  }
  // 몸 던지기: (ddx, ddz) 쪽으로 v의 빠르기로. 한번 던지면 떨어질 때까지 방향을 못 바꾼다. 가슴은 경기장 쪽을 보고 옆으로 눕는다
  function gkDive(p, ddx, ddz, v, lv, j = 0) {
    const left = -ddz * sg(p.team) > 0; p.act = 'dive'; p.dT = p.actT = diveDur(lv) * (1 - .12 * j); p.lv = lv; p.ddx = ddx; p.ddz = ddz; p.vx = ddx * v; p.vz = ddz * v;
    p.face = Math.atan2(ddz, ddx) + (left ? 1 : -1) * Math.PI / 2; p.side = (left ? -1 : 1) * (1 + lv + 2 * j); p.smo = false; p.tx = p.tz = 0; ev('dive');
  }
  // 골키퍼의 손이나 몸이 공에 닿는가. 서 있을 때, 뛰어올랐을 때, 몸을 던졌을 때(골반에서 손까지 이은 선 둘레)가 다르다
  function gkTouch(p) {
    const bx = B.x - p.x, bz = B.z - p.z;
    if (p.act === 'dive') {
      const sh = diveShape(1 - p.actT / p.dT, p.lv), sn = Math.sin(sh.a), cs = Math.cos(sh.a), u = bx * p.ddx + bz * p.ddz, w = bz * p.ddx - bx * p.ddz;
      const x0 = -.5 * sn, y0 = sh.ph - .5 * cs, lx = sh.e * sn - x0, ly = sh.ph + sh.e * cs - y0, q = clamp(((u - x0) * lx + (B.y - y0) * ly) / (lx * lx + ly * ly), 0, 1);
      return hyp(u - x0 - lx * q, B.y - y0 - ly * q, w) < .47;
    }
    const d = hyp(bx, bz); if (p.act === 'up') return d < .6 && B.y < .75;
    const lift = p.act === 'jump' ? .55 * Math.sin(Math.PI * clamp(1 - p.actT / GK.jump, 0, 1)) : 0;
    return B.y < 1.7 + lift ? d < (p.react !== undefined && p.react <= 0 ? .95 : .62) : B.y < 1.95 + lift ? d < .62 : B.y < 2.42 + lift && d < .45;   // 슛을 알아챈 뒤에는 팔다리를 뻗어 한 걸음 옆까지 막는다
  }
  // 공에 닿았다: 약한 공은 잡는다. 센 슛은 서서 받으면 대개 잡고, 몸을 던져 겨우 닿은 공은 옆으로(높은 공은 골대 위로) 쳐낸다
  function keeperGets(p, rel) {
    const s = sg(p.team), dive = p.act === 'dive', lv = dive ? p.lv : 0, grab = () => { own(p); if (!p.act) { p.act = 'catch'; p.actT = GK.catch; } };
    if (!(rel > 13 && (B.lastTeam !== p.team || B.shot > 0))) { grab(); return; }
    const far = hyp(B.x - p.x, B.z - p.z), side = (dive && p.ddz) || sign(B.z - p.z) || (rnd() < .5 ? 1 : -1);
    // 한껏 뻗은 손끝에 맞은 센 슛은 다 못 막고 꺾여 들어가기도 한다
    if (dive && rel > 21 && rnd() < clamp((far - .9) / .5, 0, 1) * clamp((rel - 18) / 22, 0, .5) * Math.sqrt(ai(p.team).kerr / .22) * (1.2 - K[p.team].def * .4)) { B.vx *= .62; B.vz = B.vz * .6 + sign(side) * 2; B.vy = B.vy * .5 + 1.5; B.tip = B.last; B.tipAt = S.t; B.last = p.i; B.lastTeam = p.team; p.cd = .6; ev('tip'); return; }
    ev('save'); if (far < .55 || dive || rel < 19) { if (rel < (dive ? 21 - lv * 3 : 25) + rnd() * 9) { grab(); return; } }   // 서 있을 때 느린 공은 팔을 뻗어서도 잡는다
    else if (!p.act) { const rx = B.x - p.x, rz = B.z - p.z; p.act = 'block'; p.actT = .34; p.side = (sign(rz * Math.cos(p.dir) - rx * Math.sin(p.dir)) || 1) * (1 + clamp(B.y / 1.7, 0, .98)); }   // 서서 팔다리로 쳐낸다
    if (B.y > F.gh - .6 && (dive || p.act === 'jump')) { const d = Math.abs(B.x + s * HL), t = clamp(d / 5, .15, .6); B.vx = -s * d / t; B.vy = (F.gh + .8 - B.y + .5 * G * t * t) / t; B.vz = sign(side) * (1 + rnd() * 2.5); }
    else { B.vx = s * (1 + rnd() * 4.5); B.vz = sign(side) * (5.5 + rnd() * 5.5); B.vy = 2 + rnd() * 3.5; }
    B.last = p.i; B.lastTeam = p.team; p.cd = .5; B.shot = 0; drop();
  }
  // 공을 줄 동료: 가깝고 비어 있으면 굴려 주고, 중간 거리는 던지고, 멀면 찬다
  function gkTarget(p) {
    const s = sg(p.team), far = Math.min(62, F.L * .62); let best = null, bs = -1e9;
    for (const m of team(p.team)) {
      if (m === p) continue; const ex = m.x - p.x, ez = m.z - p.z, d = hyp(ex, ez); if (d < 7 || d > far) continue;
      const open = Math.min(12, oppNear(p.team, m.x, m.z)), ln = lane(p.team, p.x, p.z, m.x, m.z), fw = ex * s; let kind, sc;
      if (d <= 22 && open > 7 && ln > 3.5) { kind = 'roll'; sc = 2.2 + open * .2 + fw * .01; }
      else if (d > 13 && d <= 40 && open > 5.5) { kind = 'throw'; sc = 1.4 + open * .2 + fw * .03; }
      else if (d >= 28 && open > 2.5) { kind = 'punt'; sc = open * .18 + fw * .035 - .8; } else continue;
      sc += rnd() * 1.2; if (sc > bs) { bs = sc; best = { m, kind, ex: ex / d, ez: ez / d }; }
    } return best;
  }
  // 손(차기는 발)에서 공이 떠나는 순간
  function gkRelease(p, pl) {
    const s = sg(p.team), m = pl.m, roll = pl.kind === 'roll', thr = pl.kind === 'throw'; pl.done = true; drop();
    let tx = m ? m.x : p.x + s * 40, tz = m ? m.z : p.z * .4 + (rnd() - .5) * 14, dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz) || 1;
    const t = roll ? d / 13 : thr ? clamp(d / 19, .45, 1.9) : clamp(.55 + d / 24, .9, 2.4), y0 = roll ? BR : thr ? 2 : .45;
    if (m) { tx = clamp(m.x + m.vx * t * .75, -HL + 2, HL - 2); tz = clamp(m.z + m.vz * t * .75, -HW + 2, HW - 2); dx = tx - p.x; dz = tz - p.z; d = hyp(dx, dz) || 1; }
    if (roll) { const sp = clamp(kickFor(d, 6), 9, 21); spin([0, 0, 0]); B.vx = dx / d * sp; B.vz = dz / d * sp; B.vy = 0; } else { const w = [-dz / d * 24, 0, dx / d * 24], L = launch(dx * (1 - .55 / d), y0, BR, dz * (1 - .55 / d), t, w); spin(w); B.vx = L[0]; B.vy = L[1]; B.vz = L[2]; S.land = { x: tx, z: tz }; }
    B.owner = -1; B.x = p.x + dx / d * .55; B.z = p.z + dz / d * .55; B.y = y0; B.last = p.i; B.lastTeam = p.team; B.shot = 0; p.cd = .5; p.held = 0; p.hand = false;
    ev(roll || thr ? 'throw' : 'kick', hyp(B.vx, B.vz, B.vy)); if (m) give(p, m); hush(p);
  }
  function keeperBall(p) {
    const s = sg(p.team), out = s > 0 ? 0 : Math.PI, R = S.restart; p.tx = p.tz = 0; p.face = out;
    if (p.act === 'catch' || p.act === 'kick') return;
    if (p.plan) { const pl = p.plan; p.face = pl.dir; if (!pl.done && p.actT <= GK[pl.kind] - pl.rel) gkRelease(p, pl); return; }
    if (!p.hand) {   // 발밑의 공(골킥이나 구역 밖에서 받은 공)은 발로 찬다
      if (p.held < (R && R.live ? .8 : .45)) return; const c = gkTarget(p);
      if (c && c.kind !== 'punt') groundPass(p, c.ex, c.ez, false, c.m); else if (c) lobPass(p, c.ex, c.ez, .7, false, c.m); else lobPass(p, s, 0, .7, true);
      hush(p); return; }
    if ((-s * (HL - F.boxL + 3.5) - p.x) * s > 0) p.tx = s * 2.3;   // 몇 걸음 앞으로 나오며 줄 곳을 찾는다
    if (p.held < p.wait) return; const c = gkTarget(p), kind = c ? c.kind : 'punt';
    p.plan = { kind, m: c ? c.m : null, rel: kind === 'roll' ? GK.relRoll : kind === 'throw' ? GK.relThrow : GK.relPunt, dir: c ? Math.atan2(c.ez, c.ex) : out, done: false }; p.act = kind; p.actT = GK[kind]; p.tx = 0;
  }
  // 움직이기: 달려갈 때는 가는 쪽을 보고, 자리를 잡을 때는 공을 보며 옆걸음·뒷걸음으로 간다
  function gkGo(p, x, z, sp, running) { seek(p, x, z, sp, running ? .3 : .9); p.face = running && hyp(p.tx, p.tz) > 1.5 ? Math.atan2(p.tz, p.tx) : Math.atan2(B.z - p.z, B.x - p.x); }
  function brainKeeper(p, dt) {
    const s = sg(p.team), gx = -s * HL, A = ai(p.team), sk = K[p.team].def;
    if (p.plan && !p.act) p.plan = null;
    if (p.act === 'dive' || p.act === 'jump' || p.act === 'up') { p.tx = p.tz = 0; if (B.owner === p.i) p.wait = p.held + .7; return; }   // 몸을 던진 뒤에는 떨어져 일어날 때까지 아무것도 못 한다
    if (B.owner === p.i) { p.react = undefined; keeperBall(p); return; }
    if (p.act) { p.tx = p.tz = 0; return; }
    const shuf = 3.4 + sk * .5, run = maxSp(p) * 1.05, inc = incoming(p);
    if (inc && inc.t < 2.4 && (inc.on || Math.abs(inc.z - p.z) < 2.2)) {
      if (p.react === undefined) { p.react = A.kre * (1.25 - sk * .4) * (.9 + rnd() * .2) * clamp(hyp(B.x - p.x, B.z - p.z) / 12, .8, 1); p.ez = gauss() * A.kerr * (1 + Math.abs(inc.z - p.z) * .4); p.ey = gauss() * A.kerr * .6; }   // 알아채는 데 걸리는 시간(코앞의 슛은 미리 읽는다), 잘못 짚는 정도(먼 구석일수록 크다)
      p.react -= dt; p.face = Math.atan2(B.z - p.z, B.x - p.x); if (p.react > 0) { p.tx *= .7; p.tz *= .7; return; }
      const near = clamp(inc.t * 2.5, .45, 1), zt = inc.z + p.ez * near, yt = Math.max(BR, inc.y + p.ey * near), need = Math.abs(zt - p.z), sd = sign(zt - p.z) || 1;
      p.tx = 0; if (need < .5) { if (yt > 2.2 && inc.t < GK.jump * .5 + .03) { p.act = 'jump'; p.actT = GK.jump; } p.tz = clamp((zt - p.z) * 8, -shuf, shuf); return; }   // 몸 정면으로 오는 공
      if (yt < 2.2 && need - .45 <= shuf * Math.max(0, inc.t - .3)) { p.tz = sd * shuf; return; }   // 옆걸음으로 넉넉히 닿는 공
      if (!inc.on && B.shot <= 0) { p.tz = sd * shuf; return; }
      const lv = clamp((yt - .22) / 2.3, 0, .98), dT = diveDur(lv), full = dT * .42, vh = Math.sqrt(Math.max(2.5, A.kv * A.kv * (.86 + sk * .2) - (4.1 * lv) ** 2)), travel = Math.max(0, need - 1.38 * Math.sin(1.95 - 1.15 * lv));
      if (inc.t > full + .02) { p.tz = sd * Math.min(shuf, 2.6); return; }   // 아직 이르다: 한두 걸음 옮기며 기다린다
      // 늦었으면 팔부터 빨리 뻗는 짧은 동작으로 던진다(가장 짧게는 3분의 2 길이)
      gkDive(p, 0, sd, Math.min(vh, travel / Math.max(inc.t, .1)), lv, inc.t >= full ? 0 : Math.min(3, Math.ceil((1 - inc.t / full) / .12))); return;
    }
    p.react = undefined; const dB = hyp(B.x - gx, B.z), bd = hyp(B.x - p.x, B.z - p.z);
    if (B.owner < 0 && S.recv === p.i) { const q = recvSpot(p, run); gkGo(p, q.x, q.z, run, true); return; }
    // 벌칙 구역 안에 흐르는 공: 상대보다 먼저 닿을 수 있으면 나가서 잡는다
    if (B.owner < 0 && Math.abs(B.x - gx) < F.boxL && Math.abs(B.z) < F.boxW / 2 && hyp(B.vx, B.vz) < 9 && B.y < 2.4 && nearest(p.team, B.x, B.z, -1, false) === p && bd < oppNear(p.team, B.x, B.z) + 2) { gkGo(p, B.x, B.z, run, true); return; }
    // 공 가진 상대가 코앞까지 왔다: 달려 나가 각을 좁힌다(덮치기는 steals에서)
    if (B.owner >= 0 && P[B.owner].team !== p.team && dB < F.sixL + 2.5 && Math.abs(B.z) < F.gw / 2 + 3) { gkGo(p, B.x, B.z, run * .95, true); return; }
    // 평소 자리: 공과 골문 가운데를 잇는 줄 위. 공 가진 상대가 슛할 만한 거리로 들어오면 조금 더 나와 각을 좁힌다
    const threat = B.owner >= 0 && P[B.owner].team !== p.team && dB < F.L * .25 && Math.abs(B.z) < F.boxW / 2;
    const r = clamp(dB * (threat ? A.ko : .13), 1.3, threat ? 4 : F.sixL + .5), x = gx + (B.x - gx) / (dB || 1) * r, z = clamp(B.z / (dB || 1) * r, -F.gw / 2 + .3, F.gw / 2 - .3), far = hyp(x - p.x, z - p.z) > 4.5;
    gkGo(p, x, z, far ? run : shuf, far);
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
      const car = own === t ? P[B.owner] : att && S.recv >= 0 ? P[S.recv] : null;   // 공을 가진(받을) 우리 선수
      const mkD = human[t] ? 2.4 : human[1 - t] ? ASSIST[diff].mk : 3, defend = S.phase === 'play' && (own === 1 - t || (own < 0 && S.recv >= 0 && P[S.recv].team !== t));
      const taken = {}; if (defend) for (const q of T) if (q.mk >= 0) taken[q.mk] = q.i;
      const heading = cp ? (cp.vx * (bp.x - cp.x) + cp.vz * (bp.z - cp.z)) / ((hyp(cp.vx, cp.vz) || 1) * (cd || 1)) > .5 && hyp(cp.vx, cp.vz) > 2 : false;   // 사람이 공 쪽으로 가고 있나
      for (const p of T) {
        const sp = maxSp(p);
        if (p.gk) { brainKeeper(p, dt); continue; }
        if (p.i === c) { p.mk = -1; continue; }
        if (B.owner === p.i) { if (S.phase === 'play') brainCarrier(p, dt); else p.tx = p.tz = 0; continue; }   // 시작 휘슬 전에는 차지 않는다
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
        const rank = byBall.indexOf(p); let quick = false; if (rank < 2) p.mk = -1;   // 공으로 가는 둘은 맡던 상대를 놓아 준다
        // 받으러 가기: 공 가진 동료에게서 길이 열리고 상대가 먼 자리로 옮긴다. 가까운 둘은 더 다가가 짧은 패스 길을 만든다
        if (att && car && car !== p && !going && S.phase === 'play') {
          let cx = fx * s, cz = fz; const dc = hyp(cx - car.x, cz - car.z); if (rank < 3 && dc > 13) { const k = (1 - 13 / dc) * .8; cx += (car.x - cx) * k; cz += (car.z - cz) * k; }
          p.supT = (p.supT || 0) - dt;
          if (p.supT <= 0) { p.supT = .3 + rnd() * .25; let bsc = -1e9, bo = SUP[0];
            for (const o of SUP) { const x = clamp(cx + o[0] * s, -HL + 3, HL - 3), z = clamp(cz + o[1], -HW + 2, HW - 2), d = hyp(x - car.x, z - car.z);
              let sc = Math.min(lane(t, car.x, car.z, x, z), 4.5) * 1.1 + Math.min(oppNear(t, x, z), 7) * .55 + o[0] * .07 - (d < 7 ? (7 - d) * .9 : d > 28 ? (d - 28) * .12 : 0) + (o === p.sup ? 1.1 : 0);
              for (const q of T) if (q !== p && q !== car && !q.gk) { const dq = hyp(q.x - x, q.z - z); if (dq < 6) sc -= (6 - dq) * .45; }
              if (sc > bsc) { bsc = sc; bo = o; } }
            p.sup = bo; }
          if (p.sup) { fx = clamp((cx + p.sup[0] * s) * s, -HL + F.sixL, HL - 4); fz = clamp(cz + p.sup[1], -HW + 2, HW - 2); quick = p.sup !== SUP[0] || rank < 3; }
        } else p.sup = null;
        if (!att && S.phase === 'play') {
          if (own < 0 && S.recv < 0) { if (rank === 0 && (hyp(p.x - bp.x, p.z - bp.z) < cd + 5 || !heading)) { seek(p, bp.x, bp.z, sp, .3); continue; } }   // 흐른 공: 사람이 가고 있지 않으면 가까운 동료가 쫓는다
          else if (rank === 0 && !(B.owner >= 0 && P[B.owner].gk)) {
            if (h && !h.auto && !h.press && cd < 3.5) { // 사람이 바로 앞에서 직접 막고 있으면 동료는 길만 막는다(압박을 누르면 달려든다)
              const gx = -s * HL, ex = gx - B.x, ez = -B.z, e = hyp(ex, ez) || 1; seek(p, B.x + ex / e * 3.2, B.z + ez / e * 3.2, sp * .93); continue;
            }
            const d = hyp(B.x - p.x, B.z - p.z), gx = -s * HL, ex = gx - bp.x, ez = -bp.z, e = hyp(ex, ez) || 1, k = Math.min(1.3, d * .22); seek(p, bp.x + ex / e * k, bp.z + ez / e * k, sp, .3);   // 뒤에서 쫓지 않고 골대 쪽으로 돌아 들어간다
            p.think -= dt; if (d < 1.9 && p.think <= 0 && own >= 0) { const hc = B.owner >= 0 && isCtrl(P[B.owner]); p.think = hc ? 1.05 - A.tk * 1.3 : .4; const r = rnd(); if (r < A.tk * (hc ? .35 : .6)) tackle(p);   // 사람이 직접 모는 공에는 난이도가 낮을수록 덜 자주 달려든다
              else if (d < 1.5 && r < A.tk * 1.5) poke(p); else if (d < 1.4 && r < A.tk * 2.1) charge(p); } continue;
          } else if (rank === 1) { const gx = -s * HL, ex = gx - B.x, ez = -B.z, e = hyp(ex, ez) || 1, r = bxf < -HL * .2 ? 3.4 : 7; seek(p, B.x + ex / e * r, B.z + ez / e * r, sp * (r < 5 ? 1 : .9)); continue; }   // 우리 진영에서는 바짝 붙어 받친다
        }
        // 마크: 내 자리 가까이 들어온 상대의 골대 쪽에 붙어 선다(앞쪽 공격수는 남아서 역습을 기다린다)
        if (defend && rank > 1 && p.hx < .12) {
          p.mkT = (p.mkT || 0) - dt;
          if (p.mkT <= 0) { p.mkT = .4 + rnd() * .2; if (p.mk >= 0 && taken[p.mk] === p.i) delete taken[p.mk]; let mk = -1, md = 13;
            for (const o of team(1 - t)) { if (o.gk || o.i === B.owner || o.x * s > HL * .3 || (taken[o.i] !== undefined && taken[o.i] !== p.i)) continue; const dd = hyp(o.x - fx * s, o.z - fz) - (o.i === p.mk ? 2 : 0); if (dd < md) { md = dd; mk = o.i; } }
            p.mk = mk; if (mk >= 0) taken[mk] = p.i; }
          if (p.mk >= 0) { const o = P[p.mk], gx = -s * HL, ex = gx - o.x, ez = -o.z, e = hyp(ex, ez) || 1, bx = B.x - o.x, bz = B.z - o.z, bl = hyp(bx, bz) || 1, w = .8;
            fx += ((o.x + ex / e * mkD + bx / bl * .7) * s - fx) * w; fz += (o.z + ez / e * mkD + bz / bl * .7 - fz) * w; quick = true; }
        } else p.mk = -1;
        if (S.restart && S.phase === 'dead' && p.team !== S.restart.team) { const d = hyp(p.x - B.x, p.z - B.z); if (d < 7) { fx = (p.x + (p.x - B.x) / (d || 1) * 4) * s; fz = p.z + (p.z - B.z) / (d || 1) * 4; } }
        seek(p, fx * s, fz, sp * (going ? 1 : hyp(fx * s - p.x, fz - p.z) > 8 ? .95 : quick ? .88 : .7), going ? 1 : quick ? 1.6 : 2.5);
      }
    }
  }

  // 골이 들어간 뒤: 넣은 선수는 가까운 구석으로 달려가고, 동료는 뒤쫓아 모이고, 먹힌 팀은 터덜터덜 자기 진영으로 돌아간다
  function joy(p) {
    const won = p.team === 1 - S.kickTeam, w = S.scorer >= 0 ? P[S.scorer] : null, wait = 3.6 - S.phT; p.tx = p.tz = 0; if (wait < .12 + (p.i % 5) * .07) return;
    if (!won) { const gx = -sg(p.team) * (4 + p.slot * 2.2) * 1.5 - p.x, gz = p.z * .8 - p.z, m = hyp(gx, gz); if (m > 1.5) { p.tx = gx / m * 1.25; p.tz = gz / m * 1.25; } return; }
    if (!w || w.team !== p.team) return;
    if (p === w) { const s = sign(B.x), z = Math.abs(w.z) > 1 ? sign(w.z) : p.i & 1 ? 1 : -1, dx = s * (HL - 3) - p.x, dz = z * (HW - 3) - p.z, m = hyp(dx, dz); if (m > 1.2) { p.tx = dx / m * 5.6; p.tz = dz / m * 5.6; } return; }
    const a = p.i * 2.4, dx = w.x + Math.cos(a) * 1.3 - p.x, dz = w.z + Math.sin(a) * 1.3 - p.z, m = hyp(dx, dz), v = Math.min(7, m * 2.2); if (m > .4) { p.tx = dx / m * v; p.tz = dz / m * v; }
  }

  function movePlayers(dt, inp) {
    for (const p of P) {
      if (p.cd > 0) p.cd -= dt; if (p.tcd > 0) p.tcd -= dt; if (p.pcd > 0) p.pcd -= dt; if (p.scd > 0) p.scd -= dt; if (p.runT > 0) p.runT -= dt; if (B.owner === p.i) p.held += dt;
      const hum = isCtrl(p) && !p.gk, I = hum ? inp[p.team] || {} : null;
      if (hum && S.phase !== 'goal') { const m = hyp(I.mx || 0, I.mz || 0), sp = maxSp(p);
        if (S.recv === p.i && B.owner < 0) { const q = recvSpot(p, sp); seek(p, q.x, q.z, sp, .4); if (m > .12) { const w = AS(p.team).rc, k = Math.min(1, m) / m; p.tx += ((I.mx || 0) * k * sp - p.tx) * w; p.tz += ((I.mz || 0) * k * sp - p.tz) * w; } }   // 스틱을 다른 쪽으로 밀고 있어도 공을 놓치지 않게
        else if (S.hum[p.team].def && S.phase === 'play') {   // 수비 버튼: 공 가진 상대와 우리 골대 사이로 파고들며 따라붙는다. 방향을 넣으면 그쪽으로 조금 치우친다
          const o = B.owner >= 0 ? P[B.owner] : null, gx = -sg(p.team) * HL; let qx = B.x + B.vx * .2, qz = B.z + B.vz * .2;
          if (o) { const d = hyp(o.x - p.x, o.z - p.z), gd = hyp(gx - o.x, o.z) || 1, k = clamp(d * .22, 0, 1.2); qx = o.x + o.vx * .22 + (gx - o.x) / gd * k; qz = o.z + o.vz * .22 - o.z / gd * k; }
          seek(p, qx, qz, sp, .5); if (m > .12) { const k = Math.min(1, m) / m; p.tx = p.tx * .75 + (I.mx || 0) * k * sp * .25; p.tz = p.tz * .75 + (I.mz || 0) * k * sp * .25; } }
        else if (m > .12) { const k = Math.min(1, m) / m; p.tx = (I.mx || 0) * k * sp; p.tz = (I.mz || 0) * k * sp; } else p.tx = p.tz = 0; }
      else if (hum) p.tx = p.tz = 0;
      if (p.actT > 0) { p.actT -= dt; if (p.actT <= 0) { if (p.act === 'tackle') { p.act = 'down'; p.actT = .5; p.side = 0; } else if (p.act === 'over') { p.act = 'down'; p.actT = 1.2; p.side = 9; } else if (p.act === 'dive') { p.act = 'up'; p.actT = GK.up; } else { p.act = ''; p.actT = 0; } } }
      if (S.phase === 'kickoff') p.tx = p.tz = 0;
      if (S.phase === 'goal' && !p.gk) joy(p);
      if (p.gk) {   // 골키퍼: 순식간에 미끄러지지 않게 가속에 한계를 두고(13m/s²), 몸을 던진 뒤에는 그대로 날아가 떨어진다
        if (p.act === 'dive') { if (p.actT < p.dT * .56) { const f = Math.exp(-5 * dt); p.vx *= f; p.vz *= f; } }
        else if (p.act === 'up' || p.act === 'jump' || p.act === 'block' || p.act === 'stun' || p.act === 'down') { const f = Math.exp(-8 * dt); p.vx *= f; p.vz *= f; }
        else { const k = p.act ? .25 : 1, ax = p.tx * k - p.vx, az = p.tz * k - p.vz, m = hyp(ax, az), q = m > 0 ? Math.min(1, 13 * dt / m) : 0; p.vx += ax * q; p.vz += az * q; }
        if (p.face !== undefined && p.act !== 'kick' && p.act !== 'stun') { let d = p.face - p.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); const w = (p.act === 'dive' ? 12 : 7.5) * dt; p.dir += clamp(d, -w, w); }
      }
      else if (p.act === 'tackle') { p.vx = Math.cos(p.dir) * 9.5; p.vz = Math.sin(p.dir) * 9.5; }
      else if (p.act === 'down' || p.act === 'stun' || p.act === 'over') { p.vx *= Math.exp(-7 * dt); p.vz *= Math.exp(-7 * dt); }
      else { const a = Math.min(1, (p.act === 'dive' ? 14 : 8.5) * dt); p.vx += (p.tx - p.vx) * a; p.vz += (p.tz - p.vz) * a; const v = hyp(p.vx, p.vz); if (v > 1 && p.act !== 'dive' && p.act !== 'kick' && p.act !== 'head') { let d = Math.atan2(p.vz, p.vx) - p.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); p.dir += d * Math.min(1, 13 * dt); } }
      p.x += p.vx * dt; p.z += p.vz * dt; p.x = clamp(p.x, -HL - 3, HL + 3); p.z = clamp(p.z, -HW - 3, HW + 3);
    }
    for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) { const p = P[a], q = P[b], dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz), foe = p.team !== q.team, pk = p.gk && B.owner === p.i, qk = q.gk && B.owner === q.i, R = (pk || qk) && foe ? 2.4 : .7; if (d < R && d > .001) { const k = (R - d) / d * ((pk || qk) && foe ? .2 : 1), wq = pk ? 1 : qk ? 0 : .5, wp = 1 - wq; p.x -= dx * k * wp; p.z -= dz * k * wp; q.x += dx * k * wq; q.z += dz * k * wq; } }
  }

  function setDead(kind, t, x, z) { // 공이 나갔다: 다시 시작할 자리와 찰 사람
    let taker = kind === 'gk' ? P[t * F.n] : nearest(t, x, z, -1);
    S.restart = { kind, team: t, x, z, taker: taker.i }; S.phase = 'dead'; S.phT = kind === 'in' ? 1.3 : 1.9; drop(); ev('whistle'); ev('out', kind);
    for (const h of S.hum) h.buf = null;
  }
  function goal(t) { S.score[t]++; S.scorer = B.lastTeam === t ? B.last : B.tip >= 0 && P[B.tip].team === t && S.t - B.tipAt < 2.5 ? B.tip : -1; S.phase = 'goal'; S.phT = 3.6; S.kickTeam = 1 - t; ev('goal', t); for (const p of P) if (p.team === t && !p.gk) { p.act = 'cheer'; p.actT = 5; } }
  function overLine(s, zc, yc) {
    const def = s > 0 ? 1 : 0;
    if (Math.abs(zc) < F.gw / 2 - BR && yc < F.gh - BR) { goal(1 - def); return; }
    if (Math.abs(zc) < F.gw / 2 + .16 && yc < F.gh + .16) { B.x = s * (HL - .05); B.vx *= -.55; B.vz += (Math.abs(zc) > F.gw / 2 - .2 ? sign(zc) : 0) * 3; B.vy = Math.abs(B.vy) * .4 * (yc > F.gh - .3 ? -1 : 1); ev('post'); return; }
    if (B.lastTeam === def) setDead('corner', 1 - def, s * (HL - .4), sign(zc || 1) * (HW - .4)); else setDead('gk', def, s * (HL - F.sixL), sign(zc || 1) * F.sixW * .3);
  }
  function moveBall(dt) {
    if (B.shot > 0) B.shot -= dt;
    if (B.owner >= 0) { const p = P[B.owner], fx = Math.cos(p.dir), fz = Math.sin(p.dir); B.x = p.x + fx * .6; B.z = p.z + fz * .6; B.y = p.gk && p.hand ? .9 : BR; B.vx = p.vx; B.vz = p.vz; B.vy = 0; B.last = p.i; B.lastTeam = p.team;
      if (p.gk && p.act === 'dive') { const sh = diveShape(1 - p.actT / p.dT, p.lv), r = sh.e * Math.sin(sh.a); B.x = p.x + p.ddx * r; B.z = p.z + p.ddz * r; B.y = Math.max(.2, sh.ph + sh.e * Math.cos(sh.a)); }
      const R = S.restart, grace = R && R.live && R.kind === 'in' && R.taker === p.i && p.held < .7;
      if (grace && Math.abs(p.z) > HW - .6) { p.z -= sign(p.z) * Math.min(Math.abs(p.z) - (HW - .6), 4.5 * dt); B.z = clamp(B.z, -HW + .05, HW - .05); }
      if (S.phase === 'play' && !p.gk && !grace && (Math.abs(B.x) > HL || Math.abs(B.z) > HW)) { B.owner = -1; B.vx += fx * 2; B.vz += fz * 2; if (Math.abs(B.x) > HL) overLine(sign(B.x), B.z, B.y); else setDead('in', 1 - B.lastTeam, clamp(B.x, -HL + 1, HL - 1), sign(B.z) * (HW - .3)); }
      return; }
    const px = B.x, pz = B.z, py = B.y;
    if (B.y > BR + .001 || B.vy > 0) { fly(B, dt); if (B.y < BR) { S.land = null; B.ovr = undefined; const hit = bounce(B); if (hit) ev('bounce', hit); } }
    else { const v = hyp(B.vx, B.vz); if (v > 0) { const n = Math.max(0, v - (ROLL + v * .12) * dt) / v; B.vx *= n; B.vz *= n; B.wx = B.vz / BR; B.wz = -B.vx / BR; B.wy = 0; B.kn = 0; } }
    B.x += B.vx * dt; B.z += B.vz * dt;
    if (S.phase === 'goal') { const s = sign(B.x); const net = HL + F.gh * (.8 + .22 * (1 - clamp(B.y / F.gh, 0, 1))) - .12, pen = Math.abs(B.x) - net; if (pen > 0) { B.vx -= s * pen * 260 * dt; const q = Math.exp(-13 * dt); B.vx *= q; B.vz *= q; if (B.vy > 0) B.vy *= q; B.wx = B.wy = B.wz = 0; if (pen > .75) { B.x = s * (net + .75); B.vx = 0; } } if (Math.abs(B.z) > F.gw / 2 - .2) { B.z = sign(B.z) * (F.gw / 2 - .2); B.vz *= -.2; } if (B.y > F.gh - .3) { B.y = F.gh - .3; B.vy = 0; } { const q = Math.exp(-(B.y < .2 ? 3 : .4) * dt); B.vx *= q; B.vz *= q; } return; }
    if (S.phase !== 'play') return;
    if (Math.abs(B.x) > HL) { // 골라인을 넘었다(선 바로 앞에서 차서 처음부터 선 밖에 놓인 공도 여기서 처리한다)
      const s = sign(B.x), u = Math.abs(px) <= HL ? (s * HL - px) / (B.x - px || 1) : 1; overLine(s, pz + (B.z - pz) * u, py + (B.y - py) * u); return;
    }
    if (Math.abs(B.z) > HW) { setDead('in', 1 - B.lastTeam, clamp(B.x, -HL + 1, HL - 1), sign(B.z) * (HW - .3)); return; }
    touch();
  }
  function own(p) { B.ovr = undefined;
    const prev = B.owner; B.owner = p.i; p.held = 0; B.vy = 0; B.shot = 0; drop(); if (p.gk) { p.hand = gkIn(p); p.wait = .85 + rnd() * .5; p.plan = null; }
    if (human[p.team] && !p.gk) S.ctrl[p.team] = p.i;
    const o = 1 - p.team; if (human[o] && S.hum[o].sw <= 0 && !p.gk) { const c = P[S.ctrl[o]], n = nearest(o, p.x, p.z, -1); if (n !== c && hyp(c.x - p.x, c.z - p.z) > 11) { S.ctrl[o] = n.i; S.hum[o].sw = .8; } }
    return prev;
  }
  // 뜬 공 바로 치기(컴퓨터가 뛰는 선수): 머리 높이로 오는 공은 헤딩으로 골문·동료·앞쪽에 보내고, 골문 앞에서 가슴 높이로 떨어지는 동료의 공은 가끔 오버헤드킥으로 찬다
  function aerial() {
    if (B.y < .8 || B.y > 2.25 || B.vy > 1.5 || S.phase !== 'play') return false; const high = B.y > 1.5; let p = null, bd = 1.05;
    for (const q of P) { if (q.gk || q.cd > 0 || q.act || isCtrl(q)) continue; const d = hyp(q.x - B.x, q.z - B.z); if (d < bd) { bd = d; p = q; } } if (!p) return false;
    for (const q of team(1 - p.team)) if (isCtrl(q) && hyp(q.x - B.x, q.z - B.z) < bd + .3) return false;   // 사람이 조종하는 상대가 더 가깝거나 비슷하면 가로채지 않는다
    const s = sg(p.team), dG = hyp(s * HL - p.x, p.z), front = dG < F.boxL + 3 && Math.abs(p.z) < F.boxW / 2;
    if (!high) { if (!front || B.vy >= 0 || B.last === p.i) return false; if (B.ovr === undefined) { B.ovr = rnd() < .65 ? p.i : -1; } if (B.ovr !== p.i || B.y > 1.22) return false; shoot(p, 0, .55 + rnd() * .25); return true; }
    if (front) { shoot(p, 0, .1 + rnd() * .15); return true; }
    let m = null, md = 1e9; for (const q of team(p.team)) { if (q === p || q.gk) continue; const fx = (q.x - p.x) * s, d = hyp(q.x - p.x, q.z - p.z); if (fx > 2 && d > 5 && d < 24 && d < md && lane(p.team, p.x, p.z, q.x, q.z) > 1.5) { md = d; m = q; } }
    const own3 = -s * p.x > HL * .35, tx = m && !own3 ? m.x - p.x : s * 10, tz = m && !own3 ? m.z - p.z : sign(p.z || 1) * 4, d = hyp(tx, tz), sp = own3 ? 16 : clamp(7 + d * .5, 9, 15), t = d / sp;
    drop(); release(p, tx / d * sp, own3 ? 6 : clamp((.3 - B.y + .5 * G * t * t) / t, -2, 6), tz / d * sp, tx / d, tz / d); if (m && !own3) give(p, m); return true;
  }
  function touch() {
    if (B.owner >= 0) return; if (aerial()) return; let best = null, bd = 1e9; const v = hyp(B.vx, B.vz, B.vy);
    // 사람 편이 찬 패스는 상대 컴퓨터가 끊기 어렵다(난이도가 낮을수록, 공이 빠를수록). 받을 사람은 조금 넉넉하게 받는다
    const as = S.recv >= 0 && B.lastTeam === P[S.recv].team ? S.as : null, cut = as ? .95 * as.ic * (1 - clamp((v - 9) / 26, 0, .3)) : .95;
    for (const p of P) {
      if (p.cd > 0 || p.act === 'down' || p.act === 'stun' || p.act === 'cheer') continue;
      const d = hyp(p.x - B.x, p.z - B.z);
      if (p.gk && gkIn(p)) { if (gkTouch(p) && d < bd) { bd = d; best = p; } continue; }
      if (B.y > 1.5 || (B.ovr === p.i && B.y > .8)) continue; if (d < (p.act === 'tackle' ? 1.3 : p.act === 'poke' ? 1.2 : p.i === S.recv ? 1.15 : as && p.team !== B.lastTeam && !isCtrl(p) ? cut : .95) && d < bd) { bd = d; best = p; }
    }
    if (!best) return; const p = best, rel = hyp(B.vx - p.vx, B.vz - p.vz, B.vy);
    if (p.gk && gkIn(p)) { keeperGets(p, rel); return; }
    if (rel > 21 && S.recv !== p.i) { B.vx *= -.3; B.vz = B.vz * .3 + (rnd() - .5) * 6; B.vy = Math.abs(B.vy) * .4 + 2; B.last = p.i; B.lastTeam = p.team; p.cd = .35; B.shot = 0; drop(); ev('bounce', 6); return; }
    own(p);
  }
  function steals(dt) {
    if (B.owner < 0 || S.phase !== 'play') return; const o = P[B.owner]; if (o.gk || o.held < .28) return;
    const guard = isCtrl(o) ? (S.hum[o.team].shield ? .3 : o.run ? 1.15 : 1) : 1;
    { const k = P[(1 - o.team) * F.n], d = hyp(k.x - B.x, k.z - B.z); // 골키퍼가 발밑의 공을 덮친다: 공이 갈 자리로 몸을 던지고, 손이 닿아야 잡는다
      if (k.act === 'dive') { if (k.smo && k.cd <= 0 && gkIn(k) && gkTouch(k)) { k.smo = false; o.act = 'stun'; o.actT = .45; o.cd = .7; own(k); ev('save'); return; } }
      else if (!k.act && k.cd <= 0 && gkIn(k)) { const A = ai(k.team), th = diveDur(0) * .42, ax = B.x + o.vx * th - k.x, az = B.z + o.vz * th - k.z, ad = hyp(ax, az) || 1;
        if (d < 3.1 && ad < 1.2 + A.kv * th * .9) { if (k.smoT === undefined) k.smoT = .03 + rnd() * (.3 - A.tk * .4); k.smoT -= dt; if (k.smoT <= 0) { k.smoT = undefined; gkDive(k, ax / ad, az / ad, clamp((ad - 1.2) / th, 0, A.kv), 0); k.smo = true; } } else k.smoT = undefined; } }
    for (const q of team(1 - o.team)) {
      if (q.cd > 0 || q.act === 'down' || q.act === 'stun' || q.gk) continue; const d = hyp(q.x - B.x, q.z - B.z), tk = q.act === 'tackle', hq = isCtrl(q);
      if (q.act === 'poke') { // 발을 뻗어 뺏기: 닿는 순간 한 번만 판정. 등 뒤에서나 버티는 상대에게는 잘 안 통한다
        if (q.hit || d > 1.5) continue; q.hit = true; const behind = Math.cos(o.dir) * (q.x - o.x) + Math.sin(o.dir) * (q.z - o.z) < -.25;
        const win = (hq ? .74 : isCtrl(o) ? .3 + ai(q.team).tk * .5 : .5 + ai(q.team).tk * .3) + (K[q.team].def - K[o.team].att) * .2 - (guard < 1 ? .3 : guard > 1 ? -.1 : 0) - (behind ? .2 : 0);
        if (rnd() < win) { o.act = 'stun'; o.actT = .4; o.cd = .5; own(q); ev('tackle'); return; }
        q.act = 'stun'; q.actT = .3; q.cd = .45; continue;
      }
      if (d > (tk ? 1.1 : .75)) continue;
      if (!tk && rnd() > (hq ? 2.4 : human[q.team] ? 1.8 : isCtrl(o) ? ai(q.team).st : human[o.team] ? 1.2 + ai(q.team).st : 2.3) * guard * dt) continue;
      o.act = 'stun'; o.actT = .5; o.cd = .6; own(q); ev('tackle'); return;
    }
  }
  function restartTick(dt) {
    const R = S.restart, tk = P[R.taker], s = sg(R.team);
    B.owner = -1; B.x = R.x; B.z = R.z; B.y = BR; B.vx = B.vy = B.vz = 0;
    const bx = R.x - (R.kind === 'in' ? 0 : s * .6), bz = R.z + (R.kind === 'in' ? sign(R.z) * .6 : 0), d = hyp(bx - tk.x, bz - tk.z);
    // 찰 사람은 뛰어서 간다(순간 이동하지 않게). 도착하면 시작하고, 너무 멀어 2.5초를 넘기면 그때는 바로 시작한다
    const busy = tk.gk && (tk.act === 'dive' || tk.act === 'up' || tk.act === 'jump' || tk.act === 'block');   // 몸을 던진 골키퍼는 일어난 다음에 간다
    if (busy) return; if (d > .1) { const v = Math.min(tk.gk ? 6.2 : 9.5, d / dt); tk.x += (bx - tk.x) / d * v * dt; tk.z += (bz - tk.z) / d * v * dt; tk.vx = tk.vz = 0; tk.tx = tk.tz = 0; tk.dir = Math.atan2(R.z - tk.z || -R.z, R.x - tk.x || s); if (tk.gk) { tk.act = ''; tk.actT = 0; tk.plan = null; tk.face = tk.dir; } }
    if (S.phT <= 0 && (d < .4 || S.phT < -2.5)) { tk.x = bx; tk.z = bz; tk.hand = false; tk.dir = R.kind === 'in' ? Math.atan2(-sign(R.z), s * .6) : R.kind === 'corner' ? Math.atan2(-sign(R.z), -s * .25) : (s > 0 ? 0 : Math.PI); B.owner = tk.i; tk.held = 0; tk.think = .5; B.last = tk.i; B.lastTeam = R.team; if (human[R.team] && !tk.gk) S.ctrl[R.team] = tk.i; S.phase = 'play'; R.live = true; }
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
export const ACT = ['', 'kick', 'tackle', 'down', 'stun', 'dive', 'cheer', 'push', 'poke', 'up', 'jump', 'catch', 'roll', 'throw', 'punt', 'block', 'head', 'over'];
const PH = ['kickoff', 'play', 'goal', 'dead', 'half', 'end'];
const r2 = v => Math.round(v * 100) / 100;
export function pack(S) {
  const a = []; for (const p of S.P) a.push(r2(p.x), r2(p.z), r2(p.dir), ACT.indexOf(p.act) + (p.runT > .25 ? 32 : 0), r2(p.actT), r2(p.side || 0));
  const b = S.ball; return { p: a, b: [r2(b.x), r2(b.y), r2(b.z), b.owner], s: [S.score[0], S.score[1], r2(S.t), S.half, PH.indexOf(S.phase), r2(S.phT), S.ctrl[0], S.ctrl[1], S.recv, S.scorer], h: S.hum.map(h => [r2(h.pT), r2(h.sT), r2(h.st), r2(h.tT), h.att ? 1 : 0, h.auto ? 1 : 0]), e: S.ev.slice() };
}
export function blank(size, len) { const F = FORMATS[size], P = []; for (let t = 0; t < 2; t++) for (let s = 0; s < F.n; s++) P.push({ i: P.length, team: t, slot: s, gk: s === 0, num: F.nums[s], x: 0, z: 0, vx: 0, vz: 0, dir: 0, act: '', actT: 0, side: 0 }); return { F, P, size, len, t: 0, half: 1, phase: 'kickoff', phT: 1, score: [0, 0], scorer: -1, ball: { x: 0, y: .11, z: 0, owner: -1 }, ctrl: [-1, -1], recv: -1, hum: [{ pT: -1, sT: -1, tT: -1, st: 1, att: false, auto: false }, { pT: -1, sT: -1, tT: -1, st: 1, att: false, auto: false }], ev: [], clock: 0 }; }
const mix = (a, b, u) => a + (b - a) * u;
export function unpack(S, A, Bn, u) { // 두 모습 사이를 부드럽게 잇는다
  const n = S.P.length; for (let i = 0; i < n; i++) { const p = S.P[i], o = i * 6, x = mix(A.p[o], Bn.p[o], u), z = mix(A.p[o + 1], Bn.p[o + 1], u); let d = Bn.p[o + 2] - A.p[o + 2]; d = Math.atan2(Math.sin(d), Math.cos(d)); p.x = x; p.z = z; p.dir = A.p[o + 2] + d * u; const c = Bn.p[o + 3]; p.act = ACT[c & 31] || ''; p.runT = c & 32 ? 1 : 0; p.actT = Bn.p[o + 4]; p.side = Bn.p[o + 5] || 1; }
  const b = S.ball; b.x = mix(A.b[0], Bn.b[0], u); b.y = mix(A.b[1], Bn.b[1], u); b.z = mix(A.b[2], Bn.b[2], u); b.owner = Bn.b[3];
  const s = Bn.s; S.score[0] = s[0]; S.score[1] = s[1]; S.t = s[2]; S.half = s[3]; S.phase = PH[s[4]]; S.phT = s[5]; S.ctrl[0] = s[6]; S.ctrl[1] = s[7]; S.recv = s[8]; S.scorer = s[9]; for (let t = 0; t < 2; t++) { S.hum[t].pT = Bn.h[t][0]; S.hum[t].sT = Bn.h[t][1]; const h = S.hum[t], q = Bn.h[t]; h.st = q[2] ?? 1; h.tT = q[3] ?? -1; h.att = !!q[4]; h.auto = !!q[5]; }
}

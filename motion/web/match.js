// 몸의 관절만 본다. 케틀벨·블록 같은 물건은 있든 없든 점수에 넣지 않는다(사용자 결정).
// 관절 위치 → 옆모습 각도 → 기준 동작과 비교, 횟수와 점수. 화면과 상관없는 계산만 있다.
var Match = (() => {
  const D = 180 / Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), avg = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
  // 점수: 차이가 ok도 이하면 1, zero도 이상이면 0
  const sc = (e, ok, zero) => clamp(1 - (Math.abs(e) - ok) / (zero - ok), 0, 1);
  const LINES = {
    shallow: '조금 더 숙여 내려가세요', deep: '조금 덜 내려가세요', top: '끝까지 일어서서 엉덩이를 펴세요',
    knee: '무릎은 덜 굽히고 엉덩이를 뒤로 보내세요', hinge: '무릎을 조금 더 굽히고 몸통을 세우세요', shin: '무릎이 앞으로 덜 나가게 하세요', good: '좋아요. 이대로 하세요'
  };
  class Matcher {
    constructor(ref) {
      this.r = ref; this.n = ref.trunk.length; this.flex = ref.trunk.map((x, i) => x + ref.thigh[i]); this.top = this.flex.indexOf(Math.min(...this.flex));
      this.bottomFlex = Math.max(...this.flex); this.topFlex = Math.min(...this.flex); this.reset();
    }
    reset() { this.s = null; this.side = 0; this.vis = [0, 0]; this.dir = 0; this.wide = 0; this.state = 'find'; this.down = false; this.cur = []; this.reps = []; this.idx = this.top; this.way = 1; this.len = 0; this.seen = 0; this.peak = null; this.lostAt = null; }
    // p: 33개 {x,y,v}, x와 y는 같은 단위(화면 높이 = 1). t: ms
    step(p, t) {
      const ev = []; if (!p) return this.lost(t, ev);
      this.vis = [0, 1].map(k => this.vis[k] * .9 + .1 * avg([11, 23, 25, 27].map(i => p[i + k].v))); if (Math.abs(this.vis[0] - this.vis[1]) > .04) this.side = this.vis[0] > this.vis[1] ? 0 : 1;
      const k = this.side, q = i => p[i + k], S = q(11), H = q(23), K = q(25), A = q(27), W = q(15);
      const inside = [S, H, K, A].every(a => a.v > .45) && A.y < 1.01 && p[0].y > -.02; if (!inside) return this.lost(t, ev, true);
      const d = q(31).x - q(29).x + .6 * (p[0].x - (p[7].x + p[8].x) / 2); this.dir = this.dir * .92 + .08 * Math.sign(d); const f = this.dir < 0 ? -1 : 1;
      const torso = Math.hypot(S.x - H.x, S.y - H.y); this.wide = this.wide * .9 + .1 * Math.abs(p[11].x - p[12].x) / (torso || 1);
      const raw = { trunk: D * Math.atan2(f * (S.x - H.x), H.y - S.y), thigh: D * Math.atan2(f * (K.x - H.x), K.y - H.y), shin: D * Math.atan2(f * (K.x - A.x), A.y - K.y), arm: D * Math.atan2(f * (W.x - S.x), W.y - S.y) };
      const gap = this.s ? t - this.s.t : 999, a = gap > 400 ? 1 : 1 - Math.exp(-gap / 55); const s = { t }; for (const n in raw) s[n] = this.s ? this.s[n] + (raw[n] - this.s[n]) * a : raw[n];
      s.flex = s.trunk + s.thigh; s.knee = s.thigh + s.shin; s.v = this.s ? (this.s.v ?? 0) * .7 + .3 * (s.flex - this.s.flex) / Math.max(5, gap) * 1000 : 0; this.s = s;
      const L = torso + Math.hypot(H.x - K.x, H.y - K.y) + Math.hypot(K.x - A.x, K.y - A.y); this.len = this.len ? this.len * .96 + .04 * L : L; this.f = f; this.pts = { S, H, K, A, W };
      if (this.lostAt !== null) { this.lostAt = null; ev.push({ type: 'back' }); }
      if (this.wide > .62) { this.state = 'turn'; this.seen = 0; return ev; }
      this.seen++; if (this.state !== 'go') { if (this.seen < 8) { this.state = 'find'; return ev; } this.state = 'go'; ev.push({ type: 'ready' }); }
      // 기준에서 같은 만큼 숙인 순간 찾기: 올라올 때와 내려갈 때를 나눠 봄
      if (s.v < -12) this.way = 1; else if (s.v > 12) this.way = -1;
      const [i0, i1] = this.way > 0 ? [0, this.top] : [this.top, this.n - 1]; let best = i0, bd = 1e9; for (let i = i0; i <= i1; i++) { const e = Math.abs(this.flex[i] - s.flex); if (e < bd - 1e-6) { bd = e; best = i; } }
      this.idx = best; const R = n => this.r[n][best], rf = { trunk: R('trunk'), thigh: R('thigh'), shin: R('shin'), arm: R('arm') }; this.ref = rf;
      this.err = { trunk: s.trunk - rf.trunk, thigh: s.thigh - rf.thigh, shin: s.shin - rf.shin, knee: s.knee - rf.thigh - rf.shin, flex: s.flex - this.flex[best] };
      this.live = Math.round(100 * (.4 * sc(this.err.trunk, 4, 24) + .3 * sc(this.err.thigh, 4, 24) + .3 * sc(this.err.shin, 4, 24)));
      this.cur.push({ t, flex: s.flex, live: this.live, e: this.err, s: { ...s } }); if (this.cur.length > 900) this.cur.shift();
      // 한 회: 충분히 숙였다가(45도 넘게) 일어서면 끝. 가장 곧게 선 순간까지 조금 기다렸다가 점수를 낸다
      if (!this.down && s.flex > 45) { this.down = true; this.peak = this.dip = null; } if (s.v > 0 && this.dip && s.flex > this.dip.flex + 25) this.dip = null;
      if (this.down && s.flex < 24) { if (!this.peak || s.flex < this.peak.flex - .5) this.peak = { flex: s.flex, t }; if (t - this.peak.t > 180 || s.v > 14) { ev.push(this.finish(t)); } }
      else if (this.down && this.peak && s.flex > 30) ev.push(this.finish(t));
      else if (this.down) { // 끝까지 안 서고 다시 내려가는 경우
        if (!this.dip || s.flex < this.dip.flex) this.dip = { flex: s.flex, t }; const deep = this.cur.reduce((a, b) => Math.max(a, b.flex), 0);
        if (this.dip.flex < Math.min(65, deep - 30) && s.flex > this.dip.flex + 14) { this.peak = this.dip; ev.push(this.finish(t)); this.down = s.flex > 45; }
      }
      return ev;
    }
    lost(t, ev, edge) { if (this.lostAt === null) { this.lostAt = t; this.edge = !!edge; } if (t - this.lostAt > 700 && this.state !== 'find') { this.state = 'find'; this.seen = 0; this.down = false; this.cur = []; this.peak = null; ev.push({ type: 'lost', edge }); } return ev; }
    finish() {
      const c = this.cur, low = c.reduce((a, b) => b.flex > a.flex ? b : a), mv = c.filter(a => a.flex > 20), hi = this.peak.flex;
      const m = k => avg(mv.map(a => a.e[k])), ab = k => avg(mv.map(a => Math.abs(a.e[k]))), dB = low.flex - this.bottomFlex, dT = hi - this.topFlex;
      const part = { path: Math.round(avg(mv.map(a => a.live))), bottom: Math.round(100 * sc(dB, 6, 45)), top: Math.round(100 * sc(Math.max(0, dT), 10, 34)) }, score = Math.round(.6 * part.path + .25 * part.bottom + .15 * part.top);
      const start = c.find(a => a.flex > 30)?.t ?? c[0].t, sec = Math.round((this.peak.t - start) / 100) / 10, w = [];
      if (dB < -14) w.push(['shallow', -dB]); if (dB > 14) w.push(['deep', dB]); if (dT > 14) w.push(['top', dT * 1.4]);
      const kn = m('knee'), sh = m('shin'); if (kn > 11) w.push([sh > 11 ? 'shin' : 'knee', kn * 1.3]); if (kn < -11) w.push(['hinge', -kn * 1.3]);
      w.sort((a, b) => b[1] - a[1]); const cue = w[0]?.[0] ?? 'good';
      const r = { type: 'rep', n: this.reps.length + 1, score, part, cue, text: LINES[cue], sec, low: { flex: low.flex, t: low.t, trunk: low.s.trunk, knee: low.s.knee, shin: low.s.shin }, hi, diff: { trunk: ab('trunk'), knee: ab('knee') } };
      this.reps.push(r); this.down = false; this.peak = this.dip = null; this.cur = this.cur.slice(-3); return r;
    }
  }
  return { Matcher, LINES, sc };
})();
if (typeof module !== 'undefined') module.exports = Match;

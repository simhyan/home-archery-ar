// 휴대폰에서 끊기는 까닭을 찾는 작은 기록: 빠르기 숫자만 이 기기에 남긴다(카메라 화면과 몸 자리는 남기지 않는다). 첫 화면 제목을 2초 누르면 보인다
const KEY = 'jqwar_log', STEP = 5000; let rows = [], gaps = [], t0 = 0, at = 0, a = null, lastV = 0, d = 0, v = 0, worst = 0, info = {};
const snap = s => ({ g: s.gn || 0, p: s.pf || 0 });
export function begin(s, i) { rows = []; gaps = []; info = i; t0 = at = performance.now(); a = snap(s); lastV = d = v = worst = 0; }
export function tick(now, fresh, s, x) { // 그릴 때마다 부른다. fresh: 새 영상 장면을 그렸나
  if (!t0) return; d++; if (s.kick !== s.mk) { s.mk = s.kick; s.mp = s.kick ? s.pf : NaN; } /* 카메라가 멎어 같은 장면을 다시 뜬 것은 새 영상으로 세지 않는다 */ if (fresh && s.pf !== s.mp) { v++; if (lastV) { const g = now - lastV; if (g > worst) worst = g; if (g > 250) { gaps.push([Math.round(g), x.world, x.state, Math.round((now - t0) / 1000)]); gaps.sort((p, q) => q[0] - p[0]); gaps.length = Math.min(gaps.length, 5); } } lastV = now; }
  const T = now - at; if (T < STEP) return; { const b = snap(s), f = n => Math.round(n * 1e4 / T) / 10; rows.push([Math.round((now - t0) / 1000), x.world, x.state, f(v), f(b.g - a.g), f(b.p - a.p), f(d), Math.round(s.ms || 0), Math.round(s.sg || 0), Math.round(s.cut || 0), Math.round(s.lag || 0), Math.round(worst), x.lv, s.rows || 0]); if (rows.length > 240) rows.splice(20, 1); } /* 다른 앱에 다녀온 사이는 셈하지 않는다 */
  at = now; a = snap(s); d = v = worst = 0; if (rows.length < 3 || rows.length % 3 === 0) save(s);
}
let hid = 0; export function skip(s, h) { if (!t0) return; const n = performance.now(); if (h) hid = n; else if (hid > t0) { t0 += n - hid; hid = 0; } lastV = 0; at = n; if (s) a = snap(s); d = v = worst = 0; } // 다른 앱에 가 있던 시간은 빼고 구간을 새로 시작한다
export function save(s) { if (!t0 || !rows.length) return; if (s) Object.assign(info, { cam: s.cam, dg: s.dg, model: s.model }); try { localStorage.setItem(KEY, JSON.stringify({ info, rows, gaps })); } catch {} }
export function end(s) { save(s); t0 = 0; }
const KO = { dino: '공룡', sea: '바다', space: '우주', animal: '동물', magic: '마법', find: '몸 찾기', practice: '연습', ready: '준비', intro: '시작', ask: '문제', pick: '고르기', join: '함께', right: '맞힘', wrong: '틀림', bonus: '놀이', finale: '마무리', again: '다음 고르기', travel: '이동' }, ko = k => KO[k] || k;
const mid = L => L.length ? [...L].sort((p, q) => p - q)[L.length >> 1] : 0;
export function card() {
  let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch {} if (!o?.rows?.length) return '아직 기록이 없어요. 카메라로 한 판 하고 다시 눌러 주세요.';
  const R = o.rows, line = (n, L) => `${n}  영상 ${mid(L.map(r => r[3]))}장 · 인식 ${mid(L.map(r => r[4]))} · 카메라 ${mid(L.map(r => r[5]))} · 그리기 ${mid(L.map(r => r[6]))}\n　　인식 ${mid(L.map(r => r[7]))}ms(옆 사람 ${mid(L.map(r => r[8]))}) · 떠내기 ${mid(L.map(r => r[9]))} · 늦음 ${mid(L.map(r => r[10]))} · 단계 ${Math.max(...L.map(r => r[12]))} · ${mid(L.map(r => r[13]))}줄 · 가장 긴 틈 ${mid(L.map(r => r[11]))}ms`;
  return [`${o.info.ver} · ${o.info.when} · ${Math.round(R[R.length - 1][0] / 60)}분`, `화면 ${o.info.scr} · 코어 ${o.info.core} · 메모리 ${o.info.mem} · 카메라 ${o.info.cam || '?'} · 몸 인식 ${o.info.model || '?'} ${o.info.dg || '?'}`, line('처음', R.slice(0, 12)), line('끝　', R.slice(-12)), ...[...new Set(R.map(r => r[1]))].map(w => `${ko(w)}  영상 ${mid(R.filter(r => r[1] === w).map(r => r[3]))}장`), '긴 멈춤  ' + (o.gaps.map(q => `${(q[0] / 1000).toFixed(1)}초(${ko(q[1])} ${ko(q[2])}, ${q[3]}초 때)`).join(', ') || '없음')].join('\n');
}

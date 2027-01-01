'use strict';
/* QR 그리기. 초대 내용이 밖으로 나가지 않게 이 안에서 직접 만듭니다. (바이트 방식, 오류 복원 M, 버전 1~15) */
const QR = (() => {
  const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24], BLK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10];
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  const raw = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v > 6) r -= 36; } return r; };
  const words = v => Math.floor(raw(v) / 8) - ECC[v] * BLK[v];
  function gen(n) { const g = Array(n).fill(0); g[n - 1] = 1; let r = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { g[j] = mul(g[j], r); if (j + 1 < n) g[j] ^= g[j + 1]; } r = mul(r, 2); } return g; }
  function rest(d, g) { const r = g.map(() => 0); for (const b of d) { const f = b ^ r.shift(); r.push(0); g.forEach((c, i) => { r[i] ^= mul(c, f); }); } return r; }
  function make(text) {
    const data = [...new TextEncoder().encode(text)];
    let v = 1; while (v <= 15 && words(v) * 8 < 4 + (v < 10 ? 8 : 16) + data.length * 8) v++;
    if (v > 15) throw new Error('QR에 담기에는 너무 길어요');
    const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); }, cap = words(v) * 8;
    put(4, 4); put(data.length, v < 10 ? 8 : 16); data.forEach(b => put(b, 8));
    put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for (let p = 0xec; bits.length < cap; p ^= 0xfd) put(p, 8);
    const by = []; for (let i = 0; i < bits.length; i += 8) by.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    const nb = BLK[v], ne = ECC[v], total = Math.floor(raw(v) / 8), short = nb - total % nb, len = Math.floor(total / nb) - ne, g = gen(ne), ds = [], es = [];
    for (let i = 0, k = 0; i < nb; i++) { const d = by.slice(k, k += len + (i < short ? 0 : 1)); ds.push(d); es.push(rest(d, g)); }
    const out = []; for (let i = 0; i <= len; i++) ds.forEach(d => i < d.length && out.push(d[i])); for (let i = 0; i < ne; i++) es.forEach(e => out.push(e[i]));
    const n = v * 4 + 17, m = Array.from({ length: n }, () => Array(n).fill(0)), fn = Array.from({ length: n }, () => Array(n).fill(0));
    const set = (x, y, b) => { m[y][x] = b ? 1 : 0; fn[y][x] = 1; };
    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const q = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, q !== 2 && q !== 4); }
    const al = []; if (v > 1) { const a = Math.floor(v / 7) + 2, step = Math.floor((v * 8 + a * 3 + 5) / (a * 4 - 4)) * 2; for (let i = 0, p = n - 7; i < a - 1; i++, p -= step) al.unshift(p); al.unshift(6); }
    al.forEach((x, i) => al.forEach((y, j) => { const z = al.length - 1; if ((i === 0 && j === 0) || (i === 0 && j === z) || (i === z && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const format = mask => {
      let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const f = (mask << 10 | r) ^ 0x5412, b = i => (f >>> i) & 1;
      for (let i = 0; i <= 5; i++) set(8, i, b(i)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, b(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, b(i)); set(8, n - 8, 1);
    };
    format(0);
    if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const f = v << 12 | r; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, b = Math.floor(i / 3); set(a, b, (f >>> i) & 1); set(b, a, (f >>> i) & 1); } }
    let k = 0;
    for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let t = 0; t < n; t++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - t : t; if (!fn[y][x] && k < out.length * 8) { m[y][x] = (out[k >>> 3] >>> (7 - (k & 7))) & 1; k++; } } }
    const M = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
    const flip = q => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fn[y][x] && M[q](x, y) === 0) m[y][x] ^= 1; };
    const score = () => { let s = 0; for (let a = 0; a < n; a++) for (const at of [i => m[a][i], i => m[i][a]]) { let run = 1; for (let i = 1; i <= n; i++) { if (i < n && at(i) === at(i - 1)) run++; else { if (run >= 5) s += run - 2; run = 1; } } } for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3; return s; };
    let best = 0, low = Infinity; for (let q = 0; q < 8; q++) { flip(q); format(q); const s = score(); if (s < low) { low = s; best = q; } flip(q); }
    flip(best); format(best); return m;
  }
  function draw(cv, text) {
    const m = make(text), c = 8, q = 4, s = (m.length + q * 2) * c; cv.width = cv.height = s;
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, s, s); x.fillStyle = '#000';
    m.forEach((r, i) => r.forEach((b, j) => b && x.fillRect((j + q) * c, (i + q) * c, c, c)));
  }
  return { make, draw };
})();

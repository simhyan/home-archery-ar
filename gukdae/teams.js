import { CLUBS } from './clubs.js?v=0.5.0';
// 국가대표 팀: 이름, 유니폼 색, 능력치(공격·수비·속도), 국기 그리기
// kit: [윗옷, 무늬색, 바지, 양말, 무늬(0 민무늬, 1 세로줄, 2 바둑판, 3 가로띠)]
export const TEAMS = [
  { id: 'KOR', name: '대한민국', att: 84, def: 82, spd: 88, home: ['#d81f2f', '#101a3a', '#14151c', '#d81f2f', 0], away: ['#f4f5f7', '#d81f2f', '#f4f5f7', '#f4f5f7', 0] },
  { id: 'JPN', name: '일본', att: 84, def: 83, spd: 87, home: ['#1b3f97', '#f4f5f7', '#1b3f97', '#1b3f97', 0], away: ['#f4f5f7', '#1b3f97', '#f4f5f7', '#f4f5f7', 0] },
  { id: 'BRA', name: '브라질', att: 93, def: 86, spd: 90, home: ['#f8d417', '#12924a', '#1b4aa5', '#f4f5f7', 0], away: ['#1b4aa5', '#f8d417', '#f4f5f7', '#1b4aa5', 0] },
  { id: 'ARG', name: '아르헨티나', att: 93, def: 87, spd: 87, home: ['#f4f5f7', '#6fb1e4', '#14151c', '#f4f5f7', 1], away: ['#22264d', '#6fb1e4', '#22264d', '#22264d', 0] },
  { id: 'FRA', name: '프랑스', att: 93, def: 88, spd: 91, home: ['#1c2a5e', '#f4f5f7', '#f4f5f7', '#c8202f', 0], away: ['#f4f5f7', '#1c2a5e', '#1c2a5e', '#f4f5f7', 0] },
  { id: 'ENG', name: '잉글랜드', att: 91, def: 87, spd: 88, home: ['#f4f5f7', '#1c2a5e', '#1c2a5e', '#f4f5f7', 0], away: ['#c8202f', '#f4f5f7', '#c8202f', '#c8202f', 0] },
  { id: 'ESP', name: '스페인', att: 91, def: 88, spd: 86, home: ['#c4101f', '#f5c518', '#1c2a5e', '#c4101f', 0], away: ['#f1e6a6', '#c4101f', '#f1e6a6', '#f1e6a6', 0] },
  { id: 'GER', name: '독일', att: 89, def: 87, spd: 86, home: ['#f4f5f7', '#14151c', '#14151c', '#f4f5f7', 3], away: ['#14151c', '#c8202f', '#14151c', '#14151c', 0] },
  { id: 'POR', name: '포르투갈', att: 90, def: 86, spd: 88, home: ['#b3121d', '#0d6b3a', '#0d6b3a', '#b3121d', 0], away: ['#f4f5f7', '#b3121d', '#f4f5f7', '#f4f5f7', 0] },
  { id: 'NED', name: '네덜란드', att: 88, def: 87, spd: 87, home: ['#f26a1b', '#14151c', '#f26a1b', '#f26a1b', 0], away: ['#1c2a5e', '#f26a1b', '#1c2a5e', '#1c2a5e', 0] },
  { id: 'ITA', name: '이탈리아', att: 87, def: 89, spd: 85, home: ['#1a5fc0', '#f4f5f7', '#f4f5f7', '#1a5fc0', 0], away: ['#f4f5f7', '#1a5fc0', '#1a5fc0', '#f4f5f7', 0] },
  { id: 'BEL', name: '벨기에', att: 87, def: 84, spd: 86, home: ['#c8102e', '#f5c518', '#14151c', '#c8102e', 0], away: ['#f4f5f7', '#c8102e', '#f4f5f7', '#f4f5f7', 0] },
  { id: 'CRO', name: '크로아티아', att: 85, def: 85, spd: 84, home: ['#f4f5f7', '#d81f2f', '#f4f5f7', '#1b3f97', 2], away: ['#1c2a5e', '#d81f2f', '#1c2a5e', '#1c2a5e', 0] },
  { id: 'URU', name: '우루과이', att: 86, def: 86, spd: 85, home: ['#69aee6', '#f4f5f7', '#14151c', '#14151c', 0], away: ['#f4f5f7', '#69aee6', '#f4f5f7', '#f4f5f7', 0] },
  { id: 'COL', name: '콜롬비아', att: 85, def: 83, spd: 87, home: ['#f8d417', '#1c2a5e', '#1c2a5e', '#c8202f', 0], away: ['#1c2a5e', '#f8d417', '#1c2a5e', '#1c2a5e', 0] },
  { id: 'MEX', name: '멕시코', att: 83, def: 82, spd: 85, home: ['#0b6b45', '#f4f5f7', '#f4f5f7', '#c8202f', 0], away: ['#f4f5f7', '#0b6b45', '#f4f5f7', '#f4f5f7', 0] },
  { id: 'USA', name: '미국', att: 82, def: 82, spd: 87, home: ['#f4f5f7', '#c8202f', '#1c2a5e', '#f4f5f7', 3], away: ['#1c2a5e', '#c8202f', '#1c2a5e', '#1c2a5e', 0] },
  { id: 'MAR', name: '모로코', att: 84, def: 86, spd: 87, home: ['#c1272d', '#0b6b45', '#c1272d', '#c1272d', 0], away: ['#f4f5f7', '#c1272d', '#f4f5f7', '#f4f5f7', 0] },
  { id: 'SEN', name: '세네갈', att: 83, def: 83, spd: 89, home: ['#f4f5f7', '#0b8a4a', '#f4f5f7', '#f4f5f7', 0], away: ['#0b8a4a', '#f8d417', '#0b8a4a', '#0b8a4a', 0] },
  { id: 'NGA', name: '나이지리아', att: 83, def: 80, spd: 90, home: ['#0b8a4a', '#f4f5f7', '#0b8a4a', '#0b8a4a', 0], away: ['#f4f5f7', '#0b8a4a', '#f4f5f7', '#f4f5f7', 0] },
  { id: 'AUS', name: '호주', att: 80, def: 81, spd: 85, home: ['#f7c81a', '#0b5a3c', '#0b5a3c', '#f7c81a', 0], away: ['#16284d', '#f7c81a', '#16284d', '#16284d', 0] },
  { id: 'IRN', name: '이란', att: 81, def: 82, spd: 84, home: ['#f4f5f7', '#c8202f', '#f4f5f7', '#f4f5f7', 0], away: ['#c8202f', '#f4f5f7', '#c8202f', '#c8202f', 0] },
  { id: 'KSA', name: '사우디', att: 79, def: 79, spd: 84, home: ['#0b7a48', '#f4f5f7', '#0b7a48', '#0b7a48', 0], away: ['#f4f5f7', '#0b7a48', '#f4f5f7', '#f4f5f7', 0] },
  { id: 'DEN', name: '덴마크', att: 84, def: 85, spd: 85, home: ['#c8102e', '#f4f5f7', '#f4f5f7', '#c8102e', 0], away: ['#f4f5f7', '#c8102e', '#c8102e', '#f4f5f7', 0] },
];
export const ALL = [...TEAMS, ...CLUBS];
export const teamById = id => ALL.find(t => t.id === id) || TEAMS[0];
// 클럽의 선발 명단: 자리마다 [등번호, 자리, 이름]. 국가대표는 실명이 없어 null
// 실제 선발 기록이 아니라, 이름난 선수 먼저·번호 낮은 순으로 고른 어림이다
export function lineup(id, n) {
  const c = CLUBS.find(t => t.id === id); if (!c) return null;
  const need = n === 7 ? [0, 1, 1, 2, 2, 2, 3] : [0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3], used = new Set(), by = [...c.squad].sort((a, b) => b[3] - a[3] || a[0] - b[0]);
  return need.map(pos => { const p = by.find(q => q[1] === pos && !used.has(q)) || by.find(q => q[1] !== 0 && !used.has(q)); used.add(p); return p; });
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const far = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
// 두 팀 옷 색이 비슷하면 뒤 팀이 원정 옷을 입는다
export function kits(a, b) { const A = teamById(a), B = teamById(b); return [A.home, far(A.home[0], B.home[0]) < 120 ? (far(A.home[0], B.away[0]) < 120 ? ['#14151c', '#f4f5f7', '#14151c', '#14151c', 0] : B.away) : B.home]; }

const W = '#fff', R = '#ce1126', K = '#111', Bl = '#0b3d91', Gn = '#007a3d', Y = '#fcd116';
const hs = (g, w, h, c, r) => { let y = 0; const s = (r || c.map(() => 1)).reduce((a, b) => a + b, 0); c.forEach((k, i) => { const d = h * (r ? r[i] : 1) / s; g.fillStyle = k; g.fillRect(0, y, w, d + 1); y += d; }); };
const vs = (g, w, h, c, r) => { let x = 0; const s = (r || c.map(() => 1)).reduce((a, b) => a + b, 0); c.forEach((k, i) => { const d = w * (r ? r[i] : 1) / s; g.fillStyle = k; g.fillRect(x, 0, d + 1, h); x += d; }); };
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const star = (g, x, y, r, c, n = 5, k = .4) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
const cross = (g, w, h, c, t, cx = .5) => { g.fillStyle = c; g.fillRect(w * cx - t / 2, 0, t, h); g.fillRect(0, h / 2 - t / 2, w, t); };
const FLAG = {
  KOR(g, w, h) { g.fillStyle = W; g.fillRect(0, 0, w, h); const r = h * .25, x = w / 2, y = h / 2; g.save(); g.translate(x, y); g.rotate(Math.atan2(h, w) * .62); g.fillStyle = '#cd2e3a'; g.beginPath(); g.arc(0, 0, r, Math.PI, 0); g.fill(); g.fillStyle = '#0047a0'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI); g.fill(); disc(g, -r / 2, 0, r / 2, '#cd2e3a'); disc(g, r / 2, 0, r / 2, '#0047a0'); g.restore();
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.save(); g.translate(x + sx * w * .31, y + sy * h * .29); g.rotate(Math.atan2(sy * h, sx * w) + Math.PI / 2); g.fillStyle = K; for (let i = -1; i <= 1; i++) g.fillRect(-h * .11, i * h * .055 - h * .018, h * .22, h * .036); g.restore(); } },
  JPN(g, w, h) { g.fillStyle = W; g.fillRect(0, 0, w, h); disc(g, w / 2, h / 2, h * .3, '#bc002d'); },
  BRA(g, w, h) { g.fillStyle = '#009b3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fedf00'; g.beginPath(); g.moveTo(w * .08, h / 2); g.lineTo(w / 2, h * .1); g.lineTo(w * .92, h / 2); g.lineTo(w / 2, h * .9); g.fill(); disc(g, w / 2, h / 2, h * .23, '#002776'); },
  ARG(g, w, h) { hs(g, w, h, ['#74acdf', W, '#74acdf']); star(g, w / 2, h / 2, h * .12, '#f6b40e', 12, .6); },
  FRA(g, w, h) { vs(g, w, h, ['#0055a4', W, '#ef4135']); },
  ENG(g, w, h) { g.fillStyle = W; g.fillRect(0, 0, w, h); cross(g, w, h, R, h * .2); },
  ESP(g, w, h) { hs(g, w, h, ['#aa151b', '#f1bf00', '#aa151b'], [1, 2, 1]); },
  GER(g, w, h) { hs(g, w, h, [K, '#dd0000', '#ffce00']); },
  POR(g, w, h) { vs(g, w, h, ['#006600', '#ff0000'], [2, 3]); disc(g, w * .4, h / 2, h * .2, '#ffe000'); disc(g, w * .4, h / 2, h * .11, '#ff0000'); },
  NED(g, w, h) { hs(g, w, h, ['#ae1c28', W, '#21468b']); },
  ITA(g, w, h) { vs(g, w, h, ['#009246', W, '#ce2b37']); },
  BEL(g, w, h) { vs(g, w, h, [K, '#fae042', '#ed2939']); },
  CRO(g, w, h) { hs(g, w, h, ['#ff0000', W, '#171796']); const s = h * .09, x0 = w / 2 - s * 2.5, y0 = h / 2 - s * 2.2; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.fillStyle = (i + j) % 2 ? W : '#ff0000'; g.fillRect(x0 + i * s, y0 + j * s, s + .5, s + .5); } },
  URU(g, w, h) { g.fillStyle = W; g.fillRect(0, 0, w, h); g.fillStyle = '#0038a8'; for (let i = 0; i < 4; i++) g.fillRect(0, h * (2 * i + 1) / 9, w, h / 9 + .5); g.fillStyle = W; g.fillRect(0, 0, w * .36, h * 5 / 9); star(g, w * .18, h * .28, h * .17, '#fcd116', 12, .6); },
  COL(g, w, h) { hs(g, w, h, [Y, '#003893', R], [2, 1, 1]); },
  MEX(g, w, h) { vs(g, w, h, ['#006847', W, '#ce1126']); disc(g, w / 2, h / 2, h * .12, '#8a5a2b'); },
  USA(g, w, h) { g.fillStyle = W; g.fillRect(0, 0, w, h); g.fillStyle = '#b22234'; for (let i = 0; i < 13; i += 2) g.fillRect(0, h * i / 13, w, h / 13 + .5); g.fillStyle = '#3c3b6e'; g.fillRect(0, 0, w * .42, h * 7 / 13); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) star(g, w * (.045 + j * .082), h * (.07 + i * .13), h * .03, W); },
  MAR(g, w, h) { g.fillStyle = '#c1272d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#006233'; g.lineWidth = h * .035; g.beginPath(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI * .8; g.lineTo(w / 2 + Math.cos(a) * h * .24, h / 2 + Math.sin(a) * h * .24); } g.stroke(); },
  SEN(g, w, h) { vs(g, w, h, ['#00853f', '#fdef42', '#e31b23']); star(g, w / 2, h / 2, h * .16, '#00853f'); },
  NGA(g, w, h) { vs(g, w, h, ['#008751', W, '#008751']); },
  AUS(g, w, h) { g.fillStyle = '#00247d'; g.fillRect(0, 0, w, h); g.fillStyle = W; g.fillRect(0, h * .21, w * .46, h * .08); g.fillRect(w * .19, 0, w * .08, h * .5); g.fillStyle = R; g.fillRect(0, h * .23, w * .46, h * .04); g.fillRect(w * .21, 0, w * .04, h * .5); star(g, w * .23, h * .76, h * .13, W, 7, .5); for (const [x, y] of [[.75, .2], [.63, .45], [.86, .42], [.75, .8]]) star(g, w * x, h * y, h * .06, W, 7, .5); },
  IRN(g, w, h) { hs(g, w, h, ['#239f40', W, '#da0000']); disc(g, w / 2, h / 2, h * .09, '#da0000'); },
  KSA(g, w, h) { g.fillStyle = '#006c35'; g.fillRect(0, 0, w, h); g.fillStyle = W; g.fillRect(w * .28, h * .66, w * .44, h * .05); g.fillRect(w * .3, h * .3, w * .4, h * .06); g.fillRect(w * .34, h * .42, w * .32, h * .06); },
  DEN(g, w, h) { g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, h); cross(g, w, h, W, h * .14, .36); },
};
// 클럽은 실제 문장 대신 옷 색과 약자로 만든 표지
function badge(g, c, w, h) {
  const [a, b, , , pat] = c.home; g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b;
  if (pat === 1) for (let i = 0; i < 6; i += 2) g.fillRect(w * (i + 1) / 7, 0, w / 7, h); else if (pat === 3) g.fillRect(0, h * .36, w, h * .28); else g.fillRect(0, h * .84, w, h * .16);
  const dark = rgb(a).reduce((x, y) => x + y) < 380; g.font = `900 ${h * .5}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = h * .1; g.strokeStyle = dark ? '#0c1220' : '#ffffff'; g.fillStyle = dark ? '#ffffff' : '#12151c';
  g.strokeText(c.id, w / 2, h * .46, w * .86); g.fillText(c.id, w / 2, h * .46, w * .86);
}
export function drawFlag(g, id, w, h) { g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); const c = CLUBS.find(t => t.id === id); if (c) badge(g, c, w, h); else (FLAG[id] || FLAG.KOR)(g, w, h); g.restore(); }
export function flagUrl(id, w = 180, h = 120) { const c = document.createElement('canvas'); c.width = w; c.height = h; drawFlag(c.getContext('2d'), id, w, h); return c.toDataURL(); }

// 모험 0.2.0 — 세계 지도. 칸 하나가 1m, x는 오른쪽(동), y는 아래(남).
// 땅: T 나무, . 풀, , 길, ~ 물, # 바위, W 돌벽, _ 돌바닥, s 모래, = 다리
export const W = 80, H = 60;

export function buildWorld() {
  const t = []; for (let y = 0; y < H; y++) t.push(new Array(W).fill('T'));
  const objs = [], foes = [];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fill = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t[y][x] = c; };
  const room = (x0, y0, x1, y1) => { fill(x0, y0, x1, y1, 'W'); };
  const set = (x, y, c) => { t[y][x] = c; };
  const O = (k, x, y, p = {}) => { const o = { k, x, y, id: k + x + '_' + y, ...p }; objs.push(o); return o; };
  const F = (type, x, y, room = null) => foes.push({ type, x, y, room });
  const taken = (x, y) => objs.some(o => o.x === x && o.y === y) || foes.some(f => f.x === x && f.y === y);
  const scatter = (x0, y0, x1, y1, n, k, on) => {
    for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
      const x = x0 + Math.floor(rnd() * (x1 - x0 + 1)), y = y0 + Math.floor(rnd() * (y1 - y0 + 1));
      if (t[y][x] !== on || taken(x, y)) continue;
      if (k === '#') set(x, y, '#'); else O(k, x, y); i++;
    }
  };

  // ── 마을 (시작)
  fill(33, 42, 47, 53, '.'); fill(39, 42, 41, 53, ','); fill(33, 47, 47, 49, ',');
  O('house', 36, 44); O('house', 44, 45); O('house', 36, 52);
  O('npc', 42, 46, { who: 'elder' }); O('npc', 35, 49, { who: 'kid' }); O('sign', 42, 50, { say: 'village' });
  O('statue', 45, 50);
  O('chest', 47, 42, { item: 'hp' }); O('bush', 46, 42); O('bush', 46, 43); O('bush', 47, 43);   // 하트 조각 1
  set(40, 54, '.'); fill(39, 55, 41, 56, '.'); O('rock', 40, 54); O('chest', 40, 56, { item: 'hp' });   // 하트 조각 2
  O('pot', 33, 42); O('pot', 34, 42); O('pot', 47, 53);
  // 서쪽 굴: 검
  fill(29, 47, 32, 49, ','); room(21, 43, 28, 52); fill(22, 44, 27, 51, '_'); set(28, 48, '_');
  O('chest', 23, 48, { item: 'sword' }); O('pot', 22, 44); O('pot', 27, 44); O('pot', 22, 51); O('pot', 27, 51);
  // 북쪽 길: 덤불로 막힘
  fill(39, 38, 41, 41, ',');
  for (const y of [39, 40]) for (const x of [39, 40, 41]) O('bush', x, y);

  // ── 들판 (가운데)
  fill(28, 25, 52, 37, '.'); fill(39, 25, 41, 37, ','); fill(28, 30, 52, 32, ',');
  fill(44, 26, 50, 28, '~'); fill(46, 27, 48, 27, '.'); O('eye', 46, 27, { id: 'pond', bridge: [[47, 28]] });
  O('chest', 48, 27, { item: 'hp' });                                                               // 하트 조각 3 (섬 위에 보인다)
  O('npc', 31, 27, { who: 'merchant' }); O('statue', 37, 34); O('sign', 42, 33, { say: 'cross' });
  F('slime', 33, 35); F('slime', 47, 35); F('slime', 34, 27); F('slime', 50, 34); F('slime', 30, 34);
  scatter(28, 25, 52, 37, 34, 'bush', '.');
  fill(24, 30, 27, 32, ','); fill(53, 30, 54, 32, ','); fill(39, 21, 41, 24, ',');

  // ── 숲 (서쪽)
  fill(18, 30, 23, 32, '.'); fill(18, 30, 20, 38, '.'); fill(7, 36, 20, 38, '.'); fill(7, 23, 9, 38, '.');
  fill(7, 23, 17, 25, '.'); fill(15, 20, 17, 25, '.');
  fill(11, 27, 15, 33, '.'); fill(10, 29, 10, 31, '.');
  O('chest', 14, 28, { item: 'coins', n: 20 }); scatter(11, 27, 15, 33, 8, 'bush', '.');
  fill(21, 37, 22, 37, '.'); set(23, 37, '.'); O('rock', 23, 37); fill(24, 36, 26, 38, '.'); O('chest', 26, 37, { item: 'hp' });   // 하트 조각 4
  O('sign', 18, 29, { say: 'forest' });
  F('bat', 13, 30); F('bat', 8, 33); F('bat', 12, 24); F('bat', 19, 35); F('gob', 8, 27); F('gob', 16, 23); F('gob', 13, 37);
  scatter(7, 23, 20, 38, 10, 'bush', '.');
  // 숲의 사당: 블록 퍼즐 → 활 → 눈 → 보석 1
  room(6, 5, 26, 19); fill(7, 13, 25, 18, '_'); fill(7, 6, 25, 11, '_'); set(16, 19, '_');
  set(16, 12, '_'); O('bars', 16, 12, { cond: 'plates:shr' });
  O('plate', 13, 16, { g: 'shr' }); O('plate', 20, 14, { g: 'shr' }); O('block', 10, 16); O('block', 20, 17);
  F('slime', 11, 14, 'shr'); F('slime', 23, 16, 'shr');
  fill(18, 6, 19, 11, '~'); O('chest', 11, 8, { item: 'bow' });
  O('eye', 22, 7, { id: 'shr', bridge: [[18, 9], [19, 9]] }); O('gem', 23, 9, { n: 0 });
  O('pot', 7, 6); O('pot', 8, 6); O('pot', 7, 11);

  // ── 호수 (동쪽)
  fill(55, 20, 76, 40, '.'); fill(58, 23, 74, 37, '~'); fill(64, 28, 68, 32, '.'); fill(58, 31, 60, 31, '.');
  O('eye', 64, 29, { id: 'lake', bridge: [[61, 31], [62, 31], [63, 31]] });
  O('chest', 66, 30, { item: 'bomb' }); O('statue', 56, 27);
  for (let x = 63; x <= 67; x++) O('pot', x, 21, x === 65 ? { item: 'hp' } : {});                    // 하트 조각 6
  F('bat', 62, 26); F('bat', 70, 34); F('slime', 60, 39); F('slime', 70, 39); F('slime', 75, 25);
  scatter(55, 20, 76, 40, 12, 'bush', '.');
  set(77, 30, '.'); O('rock', 77, 30); set(78, 30, '.'); O('chest', 78, 30, { item: 'hp' });            // 하트 조각 5
  // 남쪽 기슭 굴: 보석 2
  fill(55, 41, 76, 41, '#'); room(59, 41, 71, 50); fill(60, 42, 70, 49, '_'); set(65, 41, '_'); O('rock', 65, 41);
  fill(63, 45, 67, 49, 'W'); fill(64, 46, 66, 48, '_'); set(65, 45, '_'); O('bars', 65, 45, { cond: 'clear:g2' });
  O('gem', 65, 47, { n: 1 });
  F('gob', 61, 44, 'g2'); F('gob', 69, 44, 'g2'); F('slime', 61, 48, 'g2'); F('slime', 69, 48, 'g2'); F('bat', 65, 43, 'g2');

  // ── 산 (북쪽)
  fill(30, 13, 50, 20, 's'); fill(39, 13, 41, 20, ',');
  scatter(30, 14, 37, 20, 7, '#', 's'); scatter(43, 13, 49, 20, 6, '#', 's');
  set(48, 16, 's'); set(49, 16, 's'); set(50, 16, 's');
  O('statue', 43, 18); O('sign', 37, 14, { say: 'gate' });
  F('gob', 34, 16); F('gob', 46, 14); F('bat', 36, 19); F('bat', 45, 19);
  set(47, 21, 's'); fill(46, 22, 49, 23, '.'); O('chest', 49, 22, { item: 'coins', n: 30 });           // 나무 사이 숨은 길
  // 광산: 폭탄으로 입구 → 열쇠 → 잠긴 문 → 보석 3
  room(52, 3, 75, 19);
  fill(54, 13, 62, 18, '_'); set(52, 16, '_'); set(53, 16, '_'); set(51, 16, 's'); O('rock', 51, 16); O('rock', 52, 16);
  set(58, 12, '_'); set(58, 11, '_'); fill(54, 5, 62, 10, '_');
  O('chest', 55, 6, { item: 'key' }); F('slime', 57, 8); F('slime', 60, 6); F('bat', 59, 9);
  set(63, 7, '_'); O('block', 63, 7); fill(64, 5, 67, 9, '_'); O('chest', 67, 5, { item: 'hp' });       // 하트 조각 7
  F('knight', 58, 15); F('knight', 60, 17);
  set(63, 15, '_'); O('lock', 63, 15); fill(64, 12, 73, 18, '_');
  fill(70, 13, 73, 17, 'W'); fill(71, 14, 72, 16, '_'); set(70, 15, '_'); O('bars', 70, 15, { cond: 'clear:g3' });
  O('gem', 72, 15, { n: 2 });
  F('knight', 66, 14, 'g3'); F('knight', 67, 17, 'g3'); F('gob', 68, 13, 'g3');
  O('pot', 54, 13); O('pot', 54, 18); O('pot', 64, 12); O('pot', 64, 18);

  // ── 성: 보석 세 개로 문을 연다
  room(30, 1, 50, 12); fill(31, 2, 49, 11, '_'); fill(39, 12, 41, 12, '_'); O('gate', 40, 12);
  F('golem', 40, 5, 'boss'); O('chest', 40, 3, { item: 'crown', hidden: 'boss' });
  O('pot', 31, 11); O('pot', 49, 11); O('pot', 31, 2); O('pot', 49, 2);

  return { t, objs, foes, start: { x: 40, y: 48 } };
}

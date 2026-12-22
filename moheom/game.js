// 모험 0.2.0 — 걸어 다니며 찾고, 도구를 얻어 막힌 길을 여는 작은 세계
import * as THREE from 'three';
import { capPR, onQuality, mountBar } from './gq.js';
mountBar(document.getElementById('gqBar'), { max: '1080' });
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as M from './models.js';
import * as N from './models2.js';
import { W, H, buildWorld } from './world.js';

const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const SAVE = 'moheom-save-2';

// ───────── 그리기 바탕
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
let pixelRatio = Math.min(devicePixelRatio, 2, capPR());   // 고른 화질만큼만 그린다
renderer.setPixelRatio(pixelRatio);
onQuality(() => { pixelRatio = Math.min(devicePixelRatio, 2, capPR()); renderer.setPixelRatio(pixelRatio); resize(); });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x16210f);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(38, 1, 1, 80);
const hemi = new THREE.HemisphereLight(0xdfeeff, 0x5a6a3a, .75); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0015; sun.shadow.normalBias = .04;
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 50 });
scene.add(sun, sun.target);
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect > 1 ? 38 : 56; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const noiseTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const v = 200 + Math.random() * 55 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; const s = 2 + Math.random() * 7; g.fillRect(Math.random() * w, Math.random() * h, s, s * .6); }
});
const stoneTex = canvasTex(64, 64, (g) => {
  g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
  g.strokeRect(1, 1, 62, 30); g.strokeRect(-31, 33, 62, 30); g.strokeRect(33, 33, 62, 30);
  for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .08})`; g.fillRect(Math.random() * 64, Math.random() * 64, 4, 3); }
});
const dotTex = canvasTex(32, 32, (g) => {
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
});
const bangTex = canvasTex(64, 64, (g) => {
  g.fillStyle = '#ffd86b'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.strokeStyle = '#5a3a08'; g.lineWidth = 4; g.stroke();
  g.fillStyle = '#3a2405'; g.font = '900 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 32, 35);
});

// ───────── 가루 효과
const PN = 360, pPos = new Float32Array(PN * 3).fill(-99), pCol = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN);
let pI = 0;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const points = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .22, map: dotTex, vertexColors: true, transparent: true, depthWrite: false }));
points.frustumCulled = false; scene.add(points);
const tmpC = new THREE.Color();
function burst(x, y, z, color, n = 10, spd = 2.5, up = 2) {
  tmpC.set(color);
  for (let k = 0; k < n; k++) {
    const i = pI = (pI + 1) % PN;
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
    pVel[i * 3] = rand(-1, 1) * spd; pVel[i * 3 + 1] = rand(0, 1) * spd + up; pVel[i * 3 + 2] = rand(-1, 1) * spd;
    const s = rand(.75, 1.1); pCol[i * 3] = tmpC.r * s; pCol[i * 3 + 1] = tmpC.g * s; pCol[i * 3 + 2] = tmpC.b * s;
    pLife[i] = rand(.35, .8);
  }
}
function updParticles(dt) {
  for (let i = 0; i < PN; i++) {
    if (pLife[i] <= 0) continue;
    pLife[i] -= dt; if (pLife[i] <= 0) { pPos[i * 3 + 1] = -99; continue; }
    pVel[i * 3 + 1] -= 9 * dt;
    pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}

// ───────── 소리 (직접 합성)
let AC = null, master = null, muted = false, noiseBuf = null;
function audioOn() {
  if (AC) { AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = .9; master.connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { AC = null; }
}
function tone(f, dur, type = 'sine', vol = .2, to = null, delay = 0) {
  if (!AC || muted) return;
  const t = AC.currentTime + Math.max(0, delay), o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + .05);
}
function noise(dur, vol, f0, f1, q = 1, delay = 0) {
  if (!AC || muted) return;
  const t = AC.currentTime + Math.max(0, delay), s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; s.loop = true; b.type = 'bandpass'; b.Q.value = q;
  b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(b).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur + .05);
}
const sfx = {
  swing() { noise(.16, .3, 1200, 4200, 1.2); },
  spin() { noise(.4, .4, 700, 4500, 1); tone(500, .35, 'triangle', .1, 1100); },
  hit() { noise(.1, .5, 500, 150, .8); tone(190, .1, 'square', .12, 80); },
  clang() { tone(1250, .2, 'square', .07, 900); tone(1870, .25, 'triangle', .09, 1500); },
  cut() { noise(.14, .3, 2500, 900, .8); },
  pot() { noise(.2, .4, 1800, 400, .7); tone(700, .08, 'square', .06, 300); },
  twang() { tone(210, .2, 'sawtooth', .11, 90); noise(.15, .18, 2500, 800, 1.5); },
  thunk() { noise(.08, .45, 300, 120, 1); },
  hurt() { tone(300, .3, 'sawtooth', .2, 90); noise(.2, .3, 400, 150, .7); },
  poof() { noise(.28, .3, 700, 150, .6); },
  coin() { tone(1320, .07, 'square', .06); tone(1760, .16, 'square', .06, null, .06); },
  heart() { tone(660, .1, 'triangle', .15); tone(990, .2, 'triangle', .15, null, .09); },
  chest() { [392, 494, 587, 784].forEach((f, i) => tone(f, .26, 'triangle', .16, null, i * .13)); tone(1175, .7, 'triangle', .14, null, .55); },
  big() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, .3, 'triangle', .16, null, i * .14)); tone(1319, 1, 'triangle', .14, null, .75); },
  secret() { [659, 622, 523, 392, 415, 554, 698, 831].forEach((f, i) => tone(f, .16, 'square', .07, null, i * .11)); },
  door() { noise(.9, .45, 90, 60, 1.5); tone(55, .9, 'sawtooth', .1, 40); },
  bad() { tone(160, .3, 'sawtooth', .14, 110); },
  boom() { noise(.6, .9, 220, 40, .5); tone(70, .45, 'sine', .5, 30); },
  roar() { tone(95, 1.0, 'sawtooth', .25, 45); noise(1.0, .35, 300, 90, .6); },
  talk() { tone(rand(380, 520), .06, 'square', .05); },
  push() { noise(.3, .35, 140, 90, 1.2); },
  step() { noise(.05, .05, 500, 300, 1); },
  save() { [523, 659, 784].forEach((f, i) => tone(f, .4, 'sine', .14, null, i * .1)); },
  buy() { tone(880, .08, 'square', .08); tone(1320, .2, 'square', .08, null, .08); },
  charge() { tone(700, .25, 'sine', .1, 1400); },
};
const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } };
const MUS = { next: 0, step: 0 };
const SCF = [262, 294, 330, 392, 440, 523, 587, 659], PATF = [0, 2, 3, 5, 4, 3, 2, 3, 0, 2, 4, 6, 5, 4, 3, 1];
const SCD = [220, 247, 262, 294, 330, 349, 415], PATD = [0, 2, 4, 2, 5, 4, 2, 1, 0, 3, 4, 3, 6, 4, 3, 1];
function musicTick() {
  if (!AC || muted || G.mode !== 'play') return;
  if (MUS.next < AC.currentTime) MUS.next = AC.currentTime + .05;
  while (MUS.next < AC.currentTime + .25) {
    const d = MUS.next - AC.currentTime, dun = G.indoor > .5, boss = G.bossOn;
    const f = dun ? SCD[PATD[MUS.step % 16]] * (boss ? .5 : 1) : SCF[PATF[MUS.step % 16]];
    tone(f, .45, 'triangle', .028, null, d);
    if (MUS.step % 4 === 0) tone((dun ? SCD[0] : SCF[0]) / 2, 1.2, 'sine', .045, null, d);
    if (!dun && MUS.step % 8 === 4) tone(SCF[3] / 2, 1.0, 'sine', .035, null, d);
    MUS.step++; MUS.next += boss ? .25 : dun ? .46 : .36;
  }
}

// ───────── 세계
let world, T, grid, plates, objs, foes, bushMesh, bushList;
const worldG = new THREE.Group(); scene.add(worldG);
const SOLID_T = { T: 1, '#': 1, W: 1, '~': 1 };
const tileAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 'T' : T[y][x];
const gAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? null : grid[y * W + x];
const solid = (x, y) => !!SOLID_T[tileAt(x, y)] || !!(gAt(x, y) && gAt(x, y).solid);
const walkT = c => c === '.' || c === ',' || c === '_' || c === 's' || c === '=';
let hitObj = null;
function blocked(x, z, r, fly) {
  const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(z - r), y1 = Math.floor(z + r);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (fly) { const c = tileAt(tx, ty); if (c === 'W' || c === '#' || tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) return true; continue; }
    if (solid(tx, ty)) { hitObj = gAt(tx, ty); return true; }
  }
  return false;
}
function moveBy(e, dx, dz, r, fly) {
  let hit = false; hitObj = null;
  if (dx && !blocked(e.x + dx, e.z, r, fly)) e.x += dx; else if (dx) hit = true;
  if (dz && !blocked(e.x, e.z + dz, r, fly)) e.z += dz; else if (dz) hit = true;
  return hit;
}
const shadowAll = (m, cast = true) => { m.traverse(o => { if (o.isMesh) { o.castShadow = cast; } }); return m; };
const sc = (m, s) => { m.scale.setScalar(s); return shadowAll(m); };
const TCOL = { '.': 0x74b24a, ',': 0xcfae7c, s: 0xb9a888, _: 0x8f8c98, '~': 0x2f6a94, '=': 0x2f6a94, T: 0x3d7a32, '#': 0x8d8676, W: 0x5d5a66 };

function buildScene() {
  worldG.clear();
  world = buildWorld(); T = world.t; grid = new Array(W * H).fill(null); plates = []; objs = [];
  // 땅: 꼭짓점 색을 섞어 부드럽게 이어지게
  const pos = [], col = [], uv = [], idx = [], c = new THREE.Color(), c2 = new THREE.Color();
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    let r = 0, g = 0, b = 0, wet = 0, k = 0;
    for (const [ox, oy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) if (tileAt(x + ox, y + oy) === '~' || tileAt(x + ox, y + oy) === '=') wet++;
    for (const [ox, oy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const t = tileAt(x + ox, y + oy), w = t === '~' || t === '='; if (wet < 4 && w) continue; c2.set(TCOL[t]); r += c2.r; g += c2.g; b += c2.b; k++; }
    const n = (.9 + Math.random() * .18) / k; c.setRGB(r * n, g * n, b * n);
    pos.push(x, wet === 4 ? -.45 : 0, y); col.push(c.r, c.g, c.b); uv.push(x / 5, y / 5);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = y * (W + 1) + x, b = a + 1, d = a + W + 1, e = d + 1; idx.push(a, d, b, b, d, e); }
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, map: noiseTex, roughness: 1, metalness: 0, envMapIntensity: .2 }));
  ground.receiveShadow = true; worldG.add(ground);
  const wt = noiseTex.clone(); wt.repeat.set(16, 12); wt.needsUpdate = true;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x49a9e0, map: wt, transparent: true, opacity: .85, roughness: .65, metalness: 0, envMapIntensity: .3 }));
  water.position.set(W / 2, -.16, H / 2); worldG.add(water); G.waterTex = wt;

  // 바위·벽·나무는 한 번에 그린다
  const cnt = { '#': 0, W: 0, T: 0 };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (cnt[T[y][x]] !== undefined) cnt[T[y][x]]++;
  const wallGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
  const rockM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.72, 0).translate(0, .42, 0), new THREE.MeshStandardMaterial({ map: noiseTex, roughness: 1, flatShading: true, envMapIntensity: .2 }), cnt['#']);
  const wallM = new THREE.InstancedMesh(wallGeo, new THREE.MeshStandardMaterial({ map: stoneTex, roughness: .9 }), cnt.W);
  const trunkM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.1, .16, .8, 6).translate(0, .4, 0), new THREE.MeshStandardMaterial({ color: 0x6b4526, roughness: 1 }), cnt.T);
  const leafGeo = new THREE.IcosahedronGeometry(.62, 1); leafGeo.translate(0, 1.2, 0);
  const leafM = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true, envMapIntensity: .15 }), cnt.T * 2);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), e3 = new THREE.Euler();
  let ir = 0, iw = 0, it = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = T[y][x], low = walkT(tileAt(x, y - 1)) || tileAt(x, y - 1) === '~';   // 북쪽이 길이면 낮게 (주인공을 가리지 않게)
    if (t === '#') { m4.compose(p3.set(x + .5, 0, y + .5), q.setFromEuler(e3.set(rand(-.3, .3), rand(0, 6), rand(-.3, .3))), s3.set(rand(.95, 1.1), low ? rand(.8, 1) : rand(1.1, 1.5), rand(.95, 1.1))); rockM.setMatrixAt(ir, m4); c.setHSL(.09, .12, rand(.34, .44)); rockM.setColorAt(ir++, c); }
    else if (t === 'W') { m4.compose(p3.set(x + .5, 0, y + .5), q.set(0, 0, 0, 1), s3.set(1, low ? .7 : 1.5, 1)); wallM.setMatrixAt(iw, m4); c.setHSL(.72, .08, rand(.38, .44)); wallM.setColorAt(iw++, c); }
    else if (t === 'T') {
      const sz = (low ? .72 : 1) * rand(.85, 1.2), ox = rand(-.15, .15), oz = rand(-.15, .15);
      m4.compose(p3.set(x + .5 + ox, 0, y + .5 + oz), q.identity(), s3.set(sz, sz, sz)); trunkM.setMatrixAt(it, m4);
      m4.compose(p3.set(x + .5 + ox, 0, y + .5 + oz), q.setFromEuler(e3.set(0, rand(0, 6), 0)), s3.set(sz, sz * 1.15, sz)); leafM.setMatrixAt(it * 2, m4);
      c.setHSL(rand(.27, .34), rand(.45, .6), rand(.26, .36)); leafM.setColorAt(it * 2, c);
      m4.compose(p3.set(x + .5 + ox + rand(-.25, .25), sz * .55, y + .5 + oz + rand(-.2, .2)), q, s3.set(sz * .62, sz * .62, sz * .62)); leafM.setMatrixAt(it * 2 + 1, m4);
      c.setHSL(rand(.25, .32), rand(.5, .65), rand(.34, .42)); leafM.setColorAt(it * 2 + 1, c); it++;
    }
  }
  for (const m of [rockM, wallM, trunkM, leafM]) { m.castShadow = true; m.receiveShadow = true; worldG.add(m); }
  // 풀밭의 꽃
  const fl = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (T[y][x] === '.' && Math.random() < .3) fl.push([x + Math.random(), y + Math.random()]);
  const flM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07, 0), new THREE.MeshStandardMaterial({ roughness: .6 }), fl.length);
  fl.forEach((f, i) => { m4.compose(p3.set(f[0], .07, f[1]), q.identity(), s3.set(1, 1, 1)); flM.setMatrixAt(i, m4); flM.setColorAt(i, c.set([0xffffff, 0xffe066, 0xff9ac1, 0xbfe3ff][i % 4])); });
  worldG.add(flM);

  // 물건들
  bushList = world.objs.filter(o => o.k === 'bush');
  bushMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.46, 1).scale(1, .8, 1).translate(0, .34, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true, envMapIntensity: .15 }), bushList.length);
  bushMesh.castShadow = true; bushMesh.receiveShadow = true; worldG.add(bushMesh);
  bushList.forEach((o, i) => { o.i = i; o.solid = true; grid[o.y * W + o.x] = o; setBush(o, 1); bushMesh.setColorAt(i, c.setHSL(rand(.28, .33), .6, rand(.36, .44))); });
  for (const o of world.objs) if (o.k !== 'bush') addObj(o);
}
const bm = new THREE.Matrix4(), bq = new THREE.Quaternion(), bp = new THREE.Vector3(), bs = new THREE.Vector3();
function setBush(o, s) { bm.compose(bp.set(o.x + .5, 0, o.y + .5), bq, bs.set(s, s, s)); bushMesh.setMatrixAt(o.i, bm); bushMesh.instanceMatrix.needsUpdate = true; }

function put(mesh, o, y = 0) { mesh.position.set(o.x + .5, y, o.y + .5); worldG.add(mesh); o.mesh = mesh; return mesh; }
function addObj(o) {
  const F = G.flags, gi = o.y * W + o.x;
  o.ud = {};
  const reg = (isSolid = true) => { o.solid = isSolid; grid[gi] = o; objs.push(o); };
  switch (o.k) {
    case 'house': put(shadowAll(N.makeHouse()), o); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) grid[(o.y + dy) * W + o.x + dx] = { k: 'houseP', solid: true }; break;
    case 'npc': put(shadowAll(o.who === 'elder' ? N.makeElder() : o.who === 'kid' ? N.makeKid() : N.makeMerchant()), o); o.act = true; reg(); break;
    case 'sign': put(shadowAll(N.makeSign()), o); o.act = true; reg(); break;
    case 'statue': put(shadowAll(N.makeStatue()), o); o.ud = o.mesh.userData; o.act = true; reg(); break;
    case 'pot': put(shadowAll(N.makePot()), o); reg(); break;
    case 'rock': if (F[o.id]) return; put(shadowAll(N.makeCrackedRock()), o); reg(); break;
    case 'block': put(shadowAll(N.makePushBlock()), o); o.x0 = o.x; o.y0 = o.y; reg(); break;
    case 'plate': put(N.makePlate(), o, .01); o.ud = o.mesh.userData; plates.push(o); objs.push(o); break;
    case 'eye': put(shadowAll(N.makeEyeSwitch()), o); o.ud = o.mesh.userData; reg(); if (F[o.id]) shutEye(o, true); break;
    case 'gem': if (F[o.id]) return; put(N.makeGem([0x3fe07a, 0x4ab4ff, 0xff6a4a][o.n]), o); objs.push(o); break;
    case 'chest':
      if (o.hidden && !F['clear:' + o.hidden]) { o.wait = true; objs.push(o); return; }
      makeChest(o); break;
    case 'bars': case 'lock': {
      const m = put(shadowAll(o.k === 'bars' ? N.makeBars() : N.makeLockedDoor()), o); o.ud = m.userData;
      if (tileAt(o.x, o.y - 1) === 'W' && tileAt(o.x, o.y + 1) === 'W') m.rotation.y = Math.PI / 2;
      o.act = o.k === 'lock'; reg(); if (F[o.id]) openDoor(o, true); break;
    }
    case 'gate': {
      const m = put(shadowAll(N.makeGate()), o); o.ud = m.userData; o.act = true; o.solid = true; objs.push(o);
      for (let dx = -1; dx <= 1; dx++) grid[o.y * W + o.x + dx] = o;
      if (F[o.id]) openDoor(o, true); break;
    }
  }
}
function makeChest(o) {
  o.wait = false; if (hero.mesh && Math.abs(o.x + .5 - hero.x) < .9 && Math.abs(o.y + .5 - hero.z) < .9) hero.z = o.y + 1.85;   // 상자가 주인공 위에 생기지 않게
  const m = put(shadowAll(M.makeChest()), o); o.ud = m.userData; o.act = !G.flags[o.id]; o.solid = true; grid[o.y * W + o.x] = o;
  if (!objs.includes(o)) objs.push(o);
  if (G.flags[o.id] && o.ud.lid) o.ud.lid.rotation.x = -1.9;
}
function openDoor(o, instant) {
  o.open = true; o.solid = false; o.act = false; o.sink = instant ? 1 : 0;
  if (o.k === 'gate') for (let dx = -1; dx <= 1; dx++) grid[o.y * W + o.x + dx] = null;
  if (!instant) { sfx.door(); G.shake = .25; setFlag(o.id); }
}
function shutEye(o, instant) {
  o.shut = true; if (o.ud.lid) o.ud.lid.visible = true; if (o.ud.eye) o.ud.eye.visible = false;
  for (const [x, y] of o.bridge || []) {
    T[y][x] = '=';
    const m = new THREE.Mesh(new THREE.BoxGeometry(.98, .14, .98), new THREE.MeshStandardMaterial({ color: 0x9a6a3a, map: stoneTex, roughness: .9 }));
    m.position.set(x + .5, -.06, y + .5); m.receiveShadow = true; m.castShadow = true; worldG.add(m);
    if (!instant) burst(x + .5, .2, y + .5, 0xbfe3ff, 14, 2);
  }
  if (!instant) { setFlag(o.id); sfx.secret(); G.shake = .2; }
}
function setFlag(id) { G.flags[id] = 1; save(); }

// ───────── 상태
const G = {
  mode: 'menu', flags: {}, items: { sword: false, bow: false, bomb: false }, sel: 'bow', keys: 0, coins: 0, gems: [0, 0, 0], pieces: 0, maxHp: 6, hp: 6,
  shop: {}, spawn: null, time: 0, shake: 0, freeze: 0, indoor: 0, bossOn: false, lock: 0, playT: 0, explored: new Uint8Array(W * H),
};
const hero = { x: 0, z: 0, face: 0, r: .3, vx: 0, vz: 0, inv: 0, swing: -1, spin: -1, hold: -1, charged: false, cd: 0, itemCd: 0, walk: 0, pushT: 0, buffer: 0, mesh: null, ud: {} };
const shots = [], bombs = [], pickups = [], boulders = [];
const timers = []; const later = (sec, fn) => timers.push({ t: sec, fn });
let time = 0;

function save() {
  if (G.mode === 'menu') return;
  let ex = ''; for (let i = 0; i < W * H; i += 6) { let v = 0; for (let k = 0; k < 6; k++) v |= (G.explored[i + k] ? 1 : 0) << k; ex += String.fromCharCode(48 + v); }
  try { localStorage.setItem(SAVE, JSON.stringify({ flags: G.flags, items: G.items, sel: G.sel, keys: G.keys, coins: G.coins, gems: G.gems, pieces: G.pieces, maxHp: G.maxHp, shop: G.shop, spawn: G.spawn, playT: G.playT, ex })); } catch (e) { }
}
function load() { try { return JSON.parse(localStorage.getItem(SAVE)); } catch (e) { return null; } }

// ───────── 주인공
const slash = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.5, 24, 1, -1.2, 2.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
const spinRing = new THREE.Mesh(new THREE.RingGeometry(.9, 1.95, 40).rotateX(-Math.PI / 2), slash.material.clone());
const chargeRing = new THREE.Mesh(new THREE.RingGeometry(.5, .6, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8fe3ff, transparent: true, opacity: 0, depthWrite: false }));
const bang = new THREE.Sprite(new THREE.SpriteMaterial({ map: bangTex, depthTest: false })); bang.scale.setScalar(.6); bang.visible = false; bang.renderOrder = 9;
const holdItem = new THREE.Group();
function makeHero() {
  hero.mesh = shadowAll(N.makeHero()); hero.mesh.scale.setScalar(1.25); hero.ud = hero.mesh.userData; scene.add(hero.mesh);
  scene.add(slash, spinRing, chargeRing, bang, holdItem);
}
const dirOf = a => [Math.sin(a), Math.cos(a)];
const playing = () => G.mode === 'play' && G.lock <= 0 && G.hp > 0 && !dlg.on;

function hurt(n, fx, fz) {
  if (hero.inv > 0 || G.hp <= 0 || G.mode !== 'play') return;
  G.hp = Math.max(0, G.hp - n); hero.inv = 1.2; G.shake = .2; sfx.hurt(); vib(120);
  const d = Math.hypot(hero.x - fx, hero.z - fz) || 1; hero.vx = (hero.x - fx) / d * 7; hero.vz = (hero.z - fz) / d * 7;
  $('#flash').style.transition = 'none'; $('#flash').style.opacity = 1;
  requestAnimationFrame(() => { $('#flash').style.transition = 'opacity .5s'; $('#flash').style.opacity = 0; });
  hero.hold = -1; hero.charged = false;
  if (G.hp <= 0) { G.lock = 9; later(.5, () => $('#fade').classList.add('on')); later(1.3, respawn); }
}
function respawn() {
  G.hp = G.maxHp; hero.x = G.spawn.x; hero.z = G.spawn.z; hero.vx = hero.vz = 0; hero.inv = 2; G.lock = 0;
  for (const l of [shots, bombs, pickups, boulders]) { for (const o of l) { scene.remove(o.mesh); if (o.ring) scene.remove(o.ring); } l.length = 0; }
  spawnFoes(); resetBlocks(true); G.bossOn = false; $('#bossBar').hidden = true;
  camSnap(); $('#fade').classList.remove('on');
}

function swordStart() {
  if (!G.items.sword || hero.swing >= 0 || hero.spin >= 0) { hero.buffer = .18; return; }
  if (hero.cd > 0) { hero.buffer = .18; return; }
  // 가까운 적 쪽으로 살짝 맞춰 주고 반 걸음 내딛는다
  let best = null, bd = .75;
  for (const e of foes) { if (!e.alive) continue; const d = Math.hypot(e.x - hero.x, e.z - hero.z); if (d > 2.3 + e.F.r) continue; const a = Math.abs(wrap(Math.atan2(e.x - hero.x, e.z - hero.z) - hero.face)); if (a < bd) { bd = a; best = e; } }
  if (best) hero.face = Math.atan2(best.x - hero.x, best.z - hero.z);
  const [dx, dz] = dirOf(hero.face); moveBy(hero, dx * .25, dz * .25, hero.r);
  hero.swing = 0; hero.hitDone = false; hero.cd = .3; sfx.swing();
}
function swordHits(spin) {
  const reach = spin ? 2.0 : 1.55, arc = spin ? 4 : 1.25; let any = false;
  const inArc = (x, z, extra = 0) => { const d = Math.hypot(x - hero.x, z - hero.z); return d < reach + extra && (d < .5 || Math.abs(wrap(Math.atan2(x - hero.x, z - hero.z) - hero.face)) < arc); };
  for (const e of foes) if (e.alive && inArc(e.x, e.z, e.F.r)) { if (hitFoe(e, spin ? 'spin' : 'sword', spin ? 2 : 1)) any = true; }
  for (const s of shots) if (s.kind === 'rock' && !s.dead && inArc(s.x, s.z, .2)) { s.dead = true; burst(s.x, .8, s.z, 0xcfc8b8, 8); sfx.clang(); any = true; }
  const x0 = Math.floor(hero.x - reach), x1 = Math.floor(hero.x + reach), y0 = Math.floor(hero.z - reach), y1 = Math.floor(hero.z + reach);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const o = gAt(x, y); if (!o || !inArc(x + .5, y + .5, .15)) continue;
    if (o.k === 'bush') cutBush(o); else if (o.k === 'pot') breakPot(o);
    else if (o.k === 'rock' || o.k === 'block' || o.k === 'eye') { if (!any) { sfx.clang(); burst(x + .5, .7, y + .5, 0xfff2c0, 4, 1.5, 1); } }
  }
  if (any) { G.freeze = .055; G.shake = Math.max(G.shake, .1); vib(20); }
}
function cutBush(o) {
  grid[o.y * W + o.x] = null; o.cut = true; setBush(o, 0); sfx.cut(); burst(o.x + .5, .4, o.y + .5, 0x6fbf4a, 10, 2.2);
  const r = Math.random(); if (r < .22) drop('coin', o.x + .5, o.y + .5); else if (r < .32 && G.hp < G.maxHp) drop('heart', o.x + .5, o.y + .5);
}
function breakPot(o) {
  grid[o.y * W + o.x] = null; worldG.remove(o.mesh); sfx.pot(); burst(o.x + .5, .4, o.y + .5, 0xc98a5a, 12, 2.5);
  if (o.item === 'hp' && !G.flags[o.id]) { setFlag(o.id); give('hp'); return; }
  const r = Math.random(); if (r < .5) { drop('coin', o.x + .5, o.y + .5); if (r < .2) drop('coin', o.x + .5, o.y + .5); } else if (r < .7 && G.hp < G.maxHp) drop('heart', o.x + .5, o.y + .5);
}
function useItem() {
  if (!playing() || hero.itemCd > 0) return;
  const it = G.sel;
  if (it === 'bow' && G.items.bow) {
    hero.itemCd = .45; let a = hero.face, bd = .6;
    const cand = []; for (const e of foes) if (e.alive) cand.push(e.type === 'golem' ? [e.x, e.z] : [e.x, e.z]);
    for (const o of objs) if (o.k === 'eye' && !o.shut) cand.push([o.x + .5, o.y + .5]);
    for (const [x, z] of cand) { const d = Math.hypot(x - hero.x, z - hero.z); if (d > 11 || d < .3) continue; const da = Math.abs(wrap(Math.atan2(x - hero.x, z - hero.z) - hero.face)); if (da < bd) { bd = da; a = Math.atan2(x - hero.x, z - hero.z); } }
    hero.face = a; const [dx, dz] = dirOf(a), mesh = M.makeArrow(); mesh.scale.setScalar(1.3); scene.add(mesh);
    shots.push({ kind: 'arrow', x: hero.x + dx * .5, z: hero.z + dz * .5, vx: dx * 15, vz: dz * 15, life: .8, mesh }); mesh.rotation.y = a + Math.PI;
    hero.bowT = .35; sfx.twang();
  } else if (it === 'bomb' && G.items.bomb) {
    hero.itemCd = 1.2; const [dx, dz] = dirOf(hero.face); let tx = hero.x + dx * 1.3, tz = hero.z + dz * 1.3;
    if (SOLID_T[tileAt(Math.floor(tx), Math.floor(tz))]) { tx = hero.x + dx * .5; tz = hero.z + dz * .5; }
    const mesh = M.makeBomb(); mesh.scale.setScalar(1.7); scene.add(mesh);
    bombs.push({ x: hero.x, z: hero.z, tx, tz, t: 0, mesh }); sfx.swing();
  }
}
// 말 걸기·열기
function findAct() {
  let best = null, bd = 1.45;
  for (const o of objs) {
    if (!o.act || o.wait) continue;
    const ox = o.x + .5, oz = o.y + .5, d = Math.hypot(ox - hero.x, oz - hero.z) - (o.k === 'gate' ? 1 : 0);
    if (d < bd && Math.abs(wrap(Math.atan2(ox - hero.x, oz - hero.z) - hero.face)) < 1.5) { bd = d; best = o; }
  }
  return best;
}
const SAY = {
  elder: ['성문에 보석 셋이 빠졌구나.\n들판 너머 세 땅을 살펴보렴.', '빈손으로는 위험하단다.\n마을을 먼저 둘러보거라.'],
  elder2: ['검을 찾았구나!\n이제 덤불쯤은 문제없겠어.'],
  kid: ['서쪽 바위 구멍에서 빛이 나!\n무서워서 난 못 들어가겠어.'],
  kid2: ['우와, 진짜 검이다!\n풀을 베면 뭐가 나온대.'],
  merchant: ['풀숲과 슬라임이 동전을 줘.\n모아 오면 좋은 걸 팔게!'],
  village: ['← 서쪽 굴   ↑ 들판\n덤불이 길목을 막고 있다.'],
  cross: ['← 숲   ↑ 산   → 호수\n석등 앞에서 쉬어 가세요.'],
  forest: ['깊은 숲. 길을 잃지 말 것.\n북쪽 끝에 옛 사당이 있다.'],
  gate: ['세 보석이 성문을 연다.\n숲·호수·산에 잠들어 있다.'],
};
function interact(o) {
  if (o.k === 'npc') {
    const k = o.who + (G.items.sword && SAY[o.who + '2'] ? '2' : '');
    say(o.who === 'elder' ? '촌장' : o.who === 'kid' ? '마을 아이' : '떠돌이 상인', SAY[k], o.who === 'merchant' ? openShop : null);
  } else if (o.k === 'sign') say('표지판', SAY[o.say]);
  else if (o.k === 'statue') {
    G.spawn = { x: o.x + .5, z: o.y + 1.5 }; G.hp = G.maxHp; if (o.ud.light) o.ud.light.intensity = 4; o.lit = 1;
    sfx.save(); burst(o.x + .5, 1.3, o.y + .5, 0x8fd0ff, 20, 1.5, 2); toast('기록했어요', '쓰러지면 여기서 다시 시작해요'); save();
  }
  else if (o.k === 'chest') openChest(o);
  else if (o.k === 'lock') { if (G.keys > 0) { G.keys--; openDoor(o); } else { sfx.bad(); o.wob = .4; } }
  else if (o.k === 'gate') {
    const n = G.gems.reduce((a, b) => a + b, 0);
    if (n >= 3) { openDoor(o); sfx.big(); } else { sfx.bad(); o.wob = .4; }
  }
}
const ITEM = {
  sword: { name: '검', how: '오른쪽 큰 단추로 베요. 길게 누르면 회전베기', mk: M.makeSword, s: .9 },
  bow: { name: '활', how: '도구 단추로 쏴요. 멀리 있는 것도 맞혀요', mk: M.makeBow, s: .9 },
  bomb: { name: '폭탄', how: '도구 단추로 던져요. 금 간 바위를 부숴요', mk: M.makeBomb, s: 2.2 },
  key: { name: '작은 열쇠', how: '', mk: M.makeKey, s: 1.3 },
  hp: { name: '하트 조각', how: '', mk: N.makeHeartPiece, s: 1.6 },
  coins: { name: '금화', how: '', mk: M.makeCoin, s: 3 },
  crown: { name: '빛의 왕관', how: '', mk: M.makeCrown, s: 1.5 },
  gem: { name: '보석', how: '', mk: null, s: 1 },
};
function openChest(o) {
  o.act = false; o.opening = 0; G.flags[o.id] = 1; sfx.chest();
  give(o.item, o.n);   // 열린 표시와 물건을 한꺼번에 저장한다
}
function give(item, n, gemN) {
  const it = ITEM[item]; let name = it.name, how = it.how;
  if (item === 'sword') { G.items.sword = true; }
  else if (item === 'bow') { G.items.bow = true; G.sel = 'bow'; }
  else if (item === 'bomb') { G.items.bomb = true; G.sel = 'bomb'; }
  else if (item === 'key') G.keys++;
  else if (item === 'coins') { G.coins += n; name = `금화 ${n}개`; }
  else if (item === 'hp') {
    G.pieces++; how = `${(G.pieces - 1) % 4 + 1} / 4`;
    if (G.pieces % 4 === 0) { G.maxHp += 2; G.hp = G.maxHp; how = '하트가 한 칸 늘었어요!'; }
  }
  else if (item === 'gem') { G.gems[gemN] = 1; G.hp = G.maxHp; name = ['숲의 보석', '호수의 보석', '산의 보석'][gemN]; how = `${G.gems.reduce((a, b) => a + b, 0)} / 3`; }
  else if (item === 'crown') { later(2.6, ending); }
  // 머리 위로 들어 올린다
  holdItem.clear(); const m = item === 'gem' ? N.makeGem([0x3fe07a, 0x4ab4ff, 0xff6a4a][gemN]) : it.mk(); m.scale.setScalar(it.s * .6); if (item === 'gem') m.position.y = -.3; holdItem.add(m);
  holdItem.visible = true; G.lock = 1.5; hero.holdT = 1.5; hero.face = 0;
  if (item === 'gem' || item === 'crown' || item === 'sword' || item === 'bow' || item === 'bomb') sfx.big(); else sfx.chest();
  toast(name, how); refreshHud(); save();
}
function pickGem(o) { setFlag(o.id); worldG.remove(o.mesh); objs.splice(objs.indexOf(o), 1); give('gem', 0, o.n); }

// ───────── 적
const FOE = {
  slime: { hp: 2, r: .36, col: 0x59b6ff, mk: () => { const m = sc(M.makeSlime(), .68); m.traverse(o => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.material.color.offsetHSL(.24, 0, 0); if (o.material.emissive) o.material.emissive.offsetHSL(.24, 0, 0); } }); return m; } },
  bat: { hp: 1, r: .3, col: 0x8a5ac8, fly: true, mk: () => sc(M.makeBat(), 1.2) },
  gob: { hp: 2, r: .34, col: 0x9fb24a, mk: () => sc(M.makeGoblin(), .85) },
  knight: { hp: 4, r: .42, col: 0x9aa4b8, mk: () => sc(M.makeKnight(), .7) },
  golem: { hp: 14, r: 1.4, col: 0xb0a890, mk: () => sc(M.makeGolem(), 1.2) },
};
function spawnFoes() {
  if (foes) for (const e of foes) { scene.remove(e.mesh); if (e.ring) scene.remove(e.ring); }
  foes = [];
  for (const f of world.foes) {
    if (f.room && G.flags['clear:' + f.room]) continue;
    const F = FOE[f.type], inner = F.mk(), mesh = new THREE.Group(); mesh.add(inner); scene.add(mesh);
    const e = { type: f.type, F, x: f.x + .5, z: f.y + .5, hx: f.x + .5, hz: f.y + .5, y: 0, hp: F.hp, alive: true, state: 'idle', t: rand(0, 2), ph: rand(0, 6), face: 0, vx: 0, vz: 0, room: f.room, mesh, inner, ud: inner.userData, flash: 0, cd: rand(1, 2.5), wx: 0, wz: 0 };
    if (f.type === 'golem') { e.open = 0; e.tilt = 0; e.pl = e.ud.plateL ? e.ud.plateL.position.x : 0; e.pr = e.ud.plateR ? e.ud.plateR.position.x : 0; e.state = 'sleep'; }
    mesh.position.set(e.x, 0, e.z); foes.push(e);
  }
}
function hitFoe(e, src, dmg) {
  const front = Math.abs(wrap(Math.atan2(hero.x - e.x, hero.z - e.z) - e.face)) < 1.3;
  if (e.type === 'knight' && src !== 'bomb' && e.state !== 'recover' && front) {
    sfx.clang(); burst(e.x, 1, e.z, 0xfff2c0, 6, 1.5, 1);
    if (src === 'spin') { e.state = 'recover'; e.t = -.6; burst(e.x, 1.2, e.z, 0x8fe3ff, 12); }   // 회전베기는 방패를 튕겨 낸다
    else if (src === 'sword') { hero.vx = (hero.x - e.x) * 3; hero.vz = (hero.z - e.z) * 3; }
    return false;
  }
  if (e.type === 'golem') {
    if (e.state === 'sleep') return false;
    if (e.state === 'open' && (src === 'arrow' || src === 'bomb')) { e.state = 'down'; e.t = 0; e.downDmg = 0; sfx.roar(); G.shake = .4; }
    else if (e.state !== 'down') { sfx.clang(); burst(e.x, 1.4, e.z, 0xcfc8b8, 5, 1.5, 1); if (src !== 'arrow') { hero.vx = (hero.x - e.x) * 3; hero.vz = (hero.z - e.z) * 3; } return false; }
    else { if (e.downDmg >= 5) return false; e.downDmg += dmg; }
  }
  e.hp -= dmg; e.flash = .18; sfx.hit(); burst(e.x, .7 + e.y, e.z, e.F.col, 8);
  const d = Math.hypot(e.x - hero.x, e.z - hero.z) || 1, kb = e.type === 'knight' || e.type === 'golem' ? 2 : 7;
  e.vx = (e.x - hero.x) / d * kb; e.vz = (e.z - hero.z) / d * kb;
  if (e.hp <= 0) killFoe(e); else if (e.type !== 'golem' && e.type !== 'knight') { e.state = 'stun'; e.t = 0; }
  return true;
}
function killFoe(e) {
  e.alive = false; e.dying = .3; sfx.poof(); const boss = e.type === 'golem';
  burst(e.x, .7, e.z, 0xf2f2f2, boss ? 70 : 16, boss ? 6 : 3); burst(e.x, .7, e.z, e.F.col, boss ? 40 : 8, 3);
  const n = boss ? 20 : e.type === 'knight' ? 4 : 1 + (Math.random() < .5);
  for (let i = 0; i < n; i++) drop('coin', e.x, e.z);
  if (!boss && G.hp < G.maxHp && Math.random() < (G.hp <= 2 ? .8 : .28)) drop('heart', e.x, e.z);
  if (e.room && foes.every(o => o.room !== e.room || !o.alive)) {
    setFlag('clear:' + e.room);
    if (boss) { sfx.boom(); G.shake = .7; G.bossOn = false; $('#bossBar').hidden = true; for (const b of boulders) { scene.remove(b.mesh); scene.remove(b.ring); } boulders.length = 0; }
    for (const o of objs) if (o.k === 'chest' && o.wait && o.hidden === e.room) { makeChest(o); burst(o.x + .5, .5, o.y + .5, 0xffe9a8, 30, 2.5); sfx.secret(); }
  }
}
function foeShoot(e) {
  const d = Math.hypot(hero.x - e.x, hero.z - e.z) || 1, mesh = M.makeRock(.2); mesh.castShadow = true; scene.add(mesh);
  shots.push({ kind: 'rock', x: e.x, z: e.z, vx: (hero.x - e.x) / d * 6.5, vz: (hero.z - e.z) / d * 6.5, life: 2.2, mesh }); noise(.2, .2, 300, 900, 1);
}
const ringMat = new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: .55, depthWrite: false });
const ringGeo = new THREE.RingGeometry(.86, 1, 36).rotateX(-Math.PI / 2), discGeo = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2);
function updFoe(e, dt) {
  if (!e.alive) { if (e.dying > 0) { e.dying -= dt; e.mesh.scale.setScalar(Math.max(.001, e.dying / .3)); if (e.dying <= 0) scene.remove(e.mesh); } return; }
  const dx = hero.x - e.x, dz = hero.z - e.z, dist = Math.hypot(dx, dz);
  if (dist > 18) return;
  const F = e.F, ud = e.ud; e.t += dt; e.ph += dt; e.flash = Math.max(0, e.flash - dt);
  // 밀려나기
  if (e.vx || e.vz) { moveBy(e, e.vx * dt, e.vz * dt, F.r, F.fly); const k = Math.exp(-dt * 8); e.vx *= k; e.vz *= k; if (Math.abs(e.vx) + Math.abs(e.vz) < .1) e.vx = e.vz = 0; }
  const toward = (sp) => { if (dist > .01) moveBy(e, dx / dist * sp * dt, dz / dist * sp * dt, F.r, F.fly); e.face = Math.atan2(dx, dz); };
  const touch = (dmg, rr) => { if (dist < rr + hero.r && G.hp > 0) hurt(dmg, e.x, e.z); };
  const aware = dist < 7 && G.hp > 0;
  if (e.state === 'stun') { if (e.t > .35) { e.state = 'idle'; e.t = 0; } }
  else if (e.type === 'slime') {
    const hop = Math.abs(Math.sin(e.ph * 5)); e.y = hop * .22;
    if (ud.body) ud.body.scale.y = (ud.body.userData.sy ??= ud.body.scale.y) * (1 + Math.sin(e.ph * 10) * .1);
    if (aware) toward(1.5 * (.4 + hop));
    else { if (e.t > 2) { e.t = 0; const a = rand(0, 6.28); e.wx = Math.sin(a); e.wz = Math.cos(a); if (Math.hypot(e.x - e.hx, e.z - e.hz) > 3) { e.wx = (e.hx - e.x) / 3; e.wz = (e.hz - e.z) / 3; } } if (e.t < 1) { moveBy(e, e.wx * .7 * dt, e.wz * .7 * dt, F.r); e.face = Math.atan2(e.wx, e.wz); } }
    touch(1, F.r + .1);
  }
  else if (e.type === 'bat') {
    const f = Math.sin(e.ph * 22) * .7; if (ud.wingL) ud.wingL.rotation.z = f; if (ud.wingR) ud.wingR.rotation.z = -f;
    e.y = 1.0 + Math.sin(e.ph * 3) * .15;
    if (e.state === 'away') { moveBy(e, -dx / dist * 3 * dt, -dz / dist * 3 * dt, F.r, true); if (e.t > .9) { e.state = 'idle'; e.t = 0; } }
    else if (aware) { const w = Math.sin(e.ph * 4) * 1.6, px = -dz / dist, pz = dx / dist; moveBy(e, (dx / dist * 2.6 + px * w) * dt, (dz / dist * 2.6 + pz * w) * dt, F.r, true); e.face = Math.atan2(dx, dz); if (dist < F.r + hero.r + .1) { hurt(1, e.x, e.z); e.state = 'away'; e.t = 0; } }
    else { const hx = e.hx - e.x, hz = e.hz - e.z, hd = Math.hypot(hx, hz); if (hd > .5) moveBy(e, hx / hd * 1.5 * dt, hz / hd * 1.5 * dt, F.r, true); }
  }
  else if (e.type === 'gob') {
    e.y = 0;
    if (e.state === 'wind') { e.face = Math.atan2(dx, dz); if (ud.arm) ud.arm.rotation.x = lerp(0, -2.6, clamp(e.t / .45, 0, 1)); if (ud.rock) ud.rock.visible = true; if (e.t > .65) { foeShoot(e); if (ud.rock) ud.rock.visible = false; if (ud.arm) ud.arm.rotation.x = 0; e.state = 'idle'; e.t = 0; e.cd = rand(2, 3); } }
    else if (aware) {
      e.face = Math.atan2(dx, dz);
      if (dist < 3) { moveBy(e, -dx / dist * 2 * dt, -dz / dist * 2 * dt, F.r); e.y = Math.abs(Math.sin(e.ph * 9)) * .08; }
      else if (dist > 6) toward(1.3);
      if (e.t > e.cd && dist < 8) { e.state = 'wind'; e.t = 0; }
    }
    touch(1, F.r);
  }
  else if (e.type === 'knight') {
    const sa = ud.swordArm, ha = ud.shieldArm;
    if (e.state === 'wind') { if (sa) sa.rotation.x = lerp(0, -2.7, clamp(e.t / .45, 0, 1)); if (e.t > .75) { if (sa) sa.rotation.x = .9; if (dist < 1.9 && Math.abs(wrap(Math.atan2(dx, dz) - e.face)) < 1.1) hurt(2, e.x, e.z); sfx.swing(); e.state = 'recover'; e.t = 0; } }
    else if (e.state === 'recover') { e.inner.rotation.x = .14; if (ha) ha.rotation.y = 1.1; if (e.t > 1.4) { e.state = 'idle'; e.t = 0; e.inner.rotation.x = 0; if (ha) ha.rotation.y = 0; if (sa) sa.rotation.x = 0; } }
    else if (aware) {
      const want = Math.atan2(dx, dz); e.face += clamp(wrap(want - e.face), -3 * dt, 3 * dt);
      if (dist > 1.5) { moveBy(e, Math.sin(e.face) * 1.5 * dt, Math.cos(e.face) * 1.5 * dt, F.r); e.y = Math.abs(Math.sin(e.ph * 6)) * .05; }
      else if (e.t > .5) { e.state = 'wind'; e.t = 0; tone(700, .15, 'square', .06, 900); }
    }
    touch(1, F.r - .05);
  }
  else if (e.type === 'golem') updGolem(e, dt, dx, dz, dist);
  e.mesh.position.set(e.x, e.y, e.z); e.mesh.rotation.y = e.face;
  e.mesh.scale.setScalar(1 + e.flash * 1.4);
}
function updGolem(e, dt, dx, dz, dist) {
  const ud = e.ud, rage = e.hp <= 7;
  if (e.state === 'sleep') { if (hero.z < 11.3 && hero.x > 31 && hero.x < 49) { e.state = 'walk'; e.t = 0; sfx.roar(); G.shake = .5; G.bossOn = true; $('#bossBar').hidden = false; } return; }
  let openT = 0, tiltT = 0, arm = 0;
  if (e.state === 'walk') {
    e.face += clamp(wrap(Math.atan2(dx, dz) - e.face), -2 * dt, 2 * dt);
    if (dist > 2.2) moveBy(e, Math.sin(e.face) * (rage ? 1.7 : 1.2) * dt, Math.cos(e.face) * (rage ? 1.7 : 1.2) * dt, e.F.r);
    e.inner.position.y = Math.abs(Math.sin(e.ph * 4)) * .08;
    if (dist < e.F.r + hero.r) hurt(1, e.x, e.z);
    if (e.t > 3) { e.t = 0; if (dist < 3.6) { e.state = 'slam'; e.ring = new THREE.Mesh(discGeo, ringMat); e.ring.position.set(e.x, .05, e.z); scene.add(e.ring); } else { e.state = 'throw'; e.left = rage ? 5 : 3; e.thr = 0; } }
  }
  else if (e.state === 'slam') {
    arm = clamp(e.t / 1.0, 0, 1) * .5; e.ring.scale.setScalar(.2 + 3.3 * clamp(e.t / 1.0, 0, 1));
    if (e.t > 1.05) { scene.remove(e.ring); e.ring = null; sfx.boom(); G.shake = .5; burst(e.x, .2, e.z, 0xcfc8b8, 40, 5, 2); if (dist < 3.6) hurt(2, e.x, e.z); e.state = 'open'; e.t = 0; }
  }
  else if (e.state === 'throw') {
    arm = clamp((e.t - e.thr) / .4, 0, 1) * .5;
    if (e.t - e.thr > .5 && e.left > 0) {
      e.left--; e.thr += .7;
      const mesh = M.makeRock(.5); mesh.castShadow = true; scene.add(mesh); const ring = new THREE.Mesh(ringGeo, ringMat); ring.position.set(hero.x, .05, hero.z); ring.scale.setScalar(1.1); scene.add(ring);
      boulders.push({ x: hero.x, z: hero.z, t: 0, mesh, ring }); noise(.3, .3, 200, 600, 1);
    }
    if (e.left <= 0 && e.t - e.thr > 0) { e.state = 'open'; e.t = 0; tone(440, .5, 'sine', .15, 880); }
  }
  else if (e.state === 'open') { openT = 1; e.face += clamp(wrap(Math.atan2(dx, dz) - e.face), -.6 * dt, .6 * dt); if (e.t > 4.5) { e.state = 'walk'; e.t = 0; } }
  else if (e.state === 'down') { openT = 1; tiltT = 1; if (e.t > 5 || e.downDmg >= 5) { e.state = 'rise'; e.t = 0; } }
  else if (e.state === 'rise') { if (e.t > 1) { e.state = 'walk'; e.t = 0; } }
  e.open = lerp(e.open, openT, 1 - Math.exp(-dt * 7)); e.tilt = lerp(e.tilt, tiltT, 1 - Math.exp(-dt * 6));
  if (ud.plateL) ud.plateL.position.x = e.pl - e.open * .5; if (ud.plateR) ud.plateR.position.x = e.pr + e.open * .5;
  if (ud.core && ud.core.material) ud.core.material.emissiveIntensity = .4 + e.open * (2.4 + Math.sin(time * 12) * .8);
  if (ud.armR) ud.armR.rotation.x = lerp(ud.armR.rotation.x, -2.5 * Math.sin(arm * Math.PI), dt * 14);
  e.inner.rotation.x = e.tilt * 1.2;
  $('#bossBar').firstElementChild.style.width = Math.max(0, e.hp / e.F.hp * 100) + '%';
}

// ───────── 날아다니는 것·줍는 것
function updShots(dt) {
  for (const s of shots) {
    if (s.dead) continue;
    s.life -= dt; s.x += s.vx * dt; s.z += s.vz * dt; s.mesh.position.set(s.x, s.kind === 'arrow' ? .7 : .8, s.z);
    if (s.kind === 'rock') { s.mesh.rotation.x += dt * 8; if (Math.hypot(s.x - hero.x, s.z - hero.z) < .5) { s.dead = true; hurt(1, s.x, s.z); } }
    const tx = Math.floor(s.x), ty = Math.floor(s.z), c = tileAt(tx, ty), o = gAt(tx, ty);
    if (s.kind === 'arrow') {
      for (const e of foes) if (e.alive && Math.hypot(e.x - s.x, e.z - s.z) < e.F.r + .25) {
        if (e.type === 'golem' && e.state !== 'open' && e.state !== 'down') { sfx.clang(); burst(s.x, 1, s.z, 0xcfc8b8, 5, 1.5, 1); }
        else if (hitFoe(e, 'arrow', 1)) sfx.thunk();
        s.dead = true; break;
      }
      if (!s.dead && o) {
        if (o.k === 'eye' && !o.shut) { shutEye(o); s.dead = true; }
        else if (o.k === 'pot') { breakPot(o); s.dead = true; }
        else if (o.solid) { s.dead = true; sfx.thunk(); }
      }
    }
    if (!s.dead && (c === 'T' || c === '#' || c === 'W' || (s.kind === 'rock' && o && o.solid))) { s.dead = true; sfx.thunk(); burst(s.x, .7, s.z, 0xcfc8b8, 4, 1.5, 1); }
    if (s.life <= 0) s.dead = true;
  }
  for (let i = shots.length - 1; i >= 0; i--) if (shots[i].dead) { scene.remove(shots[i].mesh); shots.splice(i, 1); }
  for (const b of boulders) {
    b.t += dt; const u = Math.min(1, b.t / 1.1); b.mesh.position.set(b.x, lerp(9, .4, u * u), b.z); b.mesh.rotation.x += dt * 5;
    if (u >= 1) { b.dead = true; sfx.boom(); G.shake = Math.max(G.shake, .25); burst(b.x, .3, b.z, 0xb0a890, 18, 3.5, 2); if (Math.hypot(hero.x - b.x, hero.z - b.z) < 1.25) hurt(1, b.x, b.z); }
  }
  for (let i = boulders.length - 1; i >= 0; i--) if (boulders[i].dead) { scene.remove(boulders[i].mesh); scene.remove(boulders[i].ring); boulders.splice(i, 1); }
}
function updBombs(dt) {
  for (const b of bombs) {
    b.t += dt; const u = Math.min(1, b.t / .35);
    b.mesh.position.set(lerp(b.x, b.tx, u), .18 + Math.sin(u * Math.PI) * .7, lerp(b.z, b.tz, u));
    b.mesh.scale.setScalar(1.7 * (1 + (b.t > .8 ? Math.sin(b.t * 30) * .12 : 0)));
    if (b.t > 1.5) {
      b.dead = true; const x = b.tx, z = b.tz; sfx.boom(); vib(70); G.shake = Math.max(G.shake, .35);
      burst(x, .5, z, 0xffb347, 34, 5, 3); burst(x, .5, z, 0x555555, 20, 3, 3);
      for (const e of foes) if (e.alive && Math.hypot(e.x - x, e.z - z) < 2.1 + e.F.r) hitFoe(e, 'bomb', 2);
      for (let ty = Math.floor(z - 2); ty <= Math.floor(z + 2); ty++) for (let tx = Math.floor(x - 2); tx <= Math.floor(x + 2); tx++) {
        const o = gAt(tx, ty); if (!o || Math.hypot(tx + .5 - x, ty + .5 - z) > 1.9) continue;
        if (o.k === 'rock') { grid[ty * W + tx] = null; worldG.remove(o.mesh); objs.splice(objs.indexOf(o), 1); setFlag(o.id); burst(tx + .5, .6, ty + .5, 0x8d8676, 40, 5, 3); sfx.secret(); }
        else if (o.k === 'bush') cutBush(o); else if (o.k === 'pot') breakPot(o);
      }
    }
  }
  for (let i = bombs.length - 1; i >= 0; i--) if (bombs[i].dead) { scene.remove(bombs[i].mesh); bombs.splice(i, 1); }
}
function drop(kind, x, z) {
  const mesh = kind === 'coin' ? M.makeCoin() : M.makeHeart(); mesh.scale.setScalar(kind === 'coin' ? 1.8 : 1.4); scene.add(mesh);
  pickups.push({ kind, mesh, x, z, y: .5, vx: rand(-1.5, 1.5), vz: rand(-1.5, 1.5), vy: rand(3, 5), t: 0 });
}
function updPickups(dt) {
  for (const p of pickups) {
    p.t += dt; p.mesh.rotation.y += dt * 5;
    const d = Math.hypot(hero.x - p.x, hero.z - p.z);
    if (p.t < .5) { p.vy -= 14 * dt; p.y = Math.max(.3, p.y + p.vy * dt); const o = { x: p.x, z: p.z }; moveBy(o, p.vx * dt, p.vz * dt, .15); p.x = o.x; p.z = o.z; }
    else if (d < 2) { p.x += (hero.x - p.x) / d * 7 * dt; p.z += (hero.z - p.z) / d * 7 * dt; }
    p.mesh.position.set(p.x, p.y + Math.sin(p.t * 4) * .05, p.z);
    if (p.t > .3 && d < .55) { p.dead = true; if (p.kind === 'coin') { G.coins++; sfx.coin(); } else { G.hp = Math.min(G.maxHp, G.hp + 2); sfx.heart(); } }
    if (p.t > 12) p.dead = true;
  }
  for (let i = pickups.length - 1; i >= 0; i--) if (pickups[i].dead) { scene.remove(pickups[i].mesh); pickups.splice(i, 1); }
}

// ───────── 장치들
function resetBlocks(force) {
  for (const o of objs) if (o.k === 'block' && (o.x !== o.x0 || o.y !== o.y0) && (force || Math.hypot(o.x - hero.x, o.y - hero.z) > 14)) {
    const done = objs.some(b => b.k === 'bars' && b.open && Math.hypot(b.x - o.x, b.y - o.y) < 12);
    if (done || gAt(o.x0, o.y0) || Math.hypot(o.x0 + .5 - hero.x, o.y0 + .5 - hero.z) < 1.3) continue;
    grid[o.y * W + o.x] = null; o.x = o.x0; o.y = o.y0; grid[o.y * W + o.x] = o; o.mesh.position.set(o.x + .5, 0, o.y + .5);
  }
}
function pushBlock(o, dx, dy) {
  if (plates.some(p => p.x === o.x && p.y === o.y)) return;   // 발판에 올라가면 그 자리에 고정
  const nx = o.x + dx, ny = o.y + dy, c = tileAt(nx, ny);
  if (!(c === '_' || c === '.' || c === 's' || c === ',') || gAt(nx, ny)) { return; }
  if (foes.some(e => e.alive && Math.floor(e.x) === nx && Math.floor(e.z) === ny)) return;
  grid[o.y * W + o.x] = null; o.x = nx; o.y = ny; grid[ny * W + nx] = o; sfx.push(); vib(15);
}
function updObjs(dt) {
  for (const o of objs) {
    if (o.wait) continue;
    const near = Math.abs(o.x - hero.x) < 16 && Math.abs(o.y - hero.z) < 14;
    if (!near && o.k !== 'bars') continue;
    if (o.k === 'block') { o.mesh.position.x = lerp(o.mesh.position.x, o.x + .5, 1 - Math.exp(-dt * 14)); o.mesh.position.z = lerp(o.mesh.position.z, o.y + .5, 1 - Math.exp(-dt * 14)); }
    else if (o.k === 'plate') { const g = gAt(o.x, o.y); o.on = !!(g && g.k === 'block'); if (o.ud.top) { o.ud.top.position.y = lerp(o.ud.top.position.y, o.on ? .01 : .044, dt * 10); o.ud.top.material.emissive.setHex(o.on ? 0x2a8a3a : 0); } if (o.on && !o.was) { sfx.thunk(); tone(660, .2, 'sine', .12); } o.was = o.on; }
    else if (o.k === 'bars' && !o.open) {
      const [kind, id] = o.cond.split(':');
      if (kind === 'plates') { const ps = plates.filter(p => p.g === id); if (ps.length && ps.every(p => p.on)) { openDoor(o); sfx.secret(); } }
      else if (G.flags[o.cond]) { openDoor(o); sfx.secret(); }
    }
    else if (o.k === 'gem') { o.mesh.rotation.y += dt * 1.5; o.mesh.position.y = Math.sin(time * 2) * .08; if (Math.random() < .2) burst(o.x + .5, .8, o.y + .5, 0xffffff, 1, .5, .6); if (playing() && Math.hypot(o.x + .5 - hero.x, o.y + .5 - hero.z) < .7) { pickGem(o); break; } }
    else if (o.k === 'chest' && o.opening !== undefined && o.opening < 1) { o.opening = Math.min(1, o.opening + dt * 2); if (o.ud.lid) o.ud.lid.rotation.x = -1.9 * o.opening; if (o.ud.glow) o.ud.glow.intensity = 4 * (1 - o.opening * .7); }
    else if (o.k === 'statue' && o.ud.flame) { o.ud.flame.rotation.y += dt * 2; }
    else if (o.k === 'gate' && o.ud.sockets) o.ud.sockets.forEach((s, i) => { if (s.material && s.material.emissive) { s.material.emissive.setHex(G.gems[i] ? [0x3fe07a, 0x4ab4ff, 0xff6a4a][i] : 0); s.material.emissiveIntensity = 2; } });
    if (o.open && o.sink < 1) { o.sink = Math.min(1, o.sink + dt * 1.2); }
    if (o.open) { const part = o.ud.doors || o.ud.door || o.mesh; part.position.y = -o.sink * 2.6; }
    if (o.wob > 0) { o.wob -= dt; o.mesh.rotation.z = Math.sin(o.wob * 50) * .04 * (o.wob / .4); }
  }
}

// ───────── 조작
const keys = {}; const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
const stickEl = $('#stick');
canvas.addEventListener('pointerdown', e => {
  if (dlg.on) { dlgNext(); return; }
  if (G.mode !== 'play' || stick.id !== null || e.clientX > innerWidth * .6) return;
  $('#guide').hidden = true;
  stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0;
  stickEl.style.display = 'block'; stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px'; stickEl.firstElementChild.style.transform = '';
});
addEventListener('pointermove', e => {
  if (e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const d = Math.hypot(dx, dy), m = 48;
  if (d > m) { dx *= m / d; dy *= m / d; }
  stick.x = dx / m; stick.y = dy / m; stickEl.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
});
const stickEnd = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; stickEl.style.display = 'none'; } };
addEventListener('pointerup', stickEnd); addEventListener('pointercancel', stickEnd);
function hold(btn, down, up) {
  let id = null;
  btn.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { btn.setPointerCapture(id); } catch (_) { } btn.classList.add('down'); down(); });
  const end = e => { if (e.pointerId !== id) return; id = null; btn.classList.remove('down'); up && up(); };
  btn.addEventListener('pointerup', end); btn.addEventListener('pointercancel', end); btn.addEventListener('contextmenu', e => e.preventDefault());
}
function swordDown() {
  if (dlg.on) { dlgNext(); return; }
  if (!playing()) return;
  const o = findAct(); if (o) { interact(o); return; }
  if (!G.items.sword) return;
  swordStart(); hero.hold = 0;
}
function swordUp() {
  if (hero.charged && playing() && hero.swing < 0) { hero.spin = 0; hero.hitDone = false; hero.cd = .5; sfx.spin(); }
  hero.hold = -1; hero.charged = false;
}
function swapItem() { if (G.items.bow && G.items.bomb) { G.sel = G.sel === 'bow' ? 'bomb' : 'bow'; sfx.talk(); refreshHud(); } }
hold($('#btnSword'), swordDown, swordUp);
hold($('#btnItem'), useItem);
hold($('#btnSwap'), swapItem);
addEventListener('keydown', e => {
  if (e.repeat) return; keys[e.code] = true;
  if (e.code === 'KeyJ' || e.code === 'Space') swordDown(); else if (e.code === 'KeyK') useItem(); else if (e.code === 'KeyL') swapItem();
  else if (e.code === 'KeyM' || e.code === 'Escape') { if (G.mode === 'play') openPause(); else if (G.mode === 'pause') closePause(); }
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyJ' || e.code === 'Space') swordUp(); });

function updHero(dt) {
  hero.inv = Math.max(0, hero.inv - dt); hero.cd = Math.max(0, hero.cd - dt); hero.itemCd = Math.max(0, hero.itemCd - dt);
  if (hero.buffer > 0) { hero.buffer -= dt; if (hero.cd <= 0 && hero.swing < 0 && hero.spin < 0 && playing() && G.items.sword) { hero.buffer = 0; swordStart(); } }
  let jx = stick.x + ((keys.ArrowRight || keys.KeyD) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA) ? 1 : 0);
  let jz = stick.y + ((keys.ArrowDown || keys.KeyS) ? 1 : 0) - ((keys.ArrowUp || keys.KeyW) ? 1 : 0);
  if (G.auto) { jx = G.auto[0]; jz = G.auto[1]; }
  let jm = Math.hypot(jx, jz); if (jm > 1) { jx /= jm; jz /= jm; jm = 1; }
  if (!playing() || jm < .15) { jx = jz = 0; jm = 0; }
  const slow = hero.swing >= 0 ? .35 : hero.hold > .25 ? .55 : 1, sp = 4.3 * slow;
  if (jm) {
    if (hero.swing < 0 && hero.spin < 0) hero.face += clamp(wrap(Math.atan2(jx, jz) - hero.face), -16 * dt, 16 * dt);
    const px = hero.x, pz = hero.z, hit = moveBy(hero, jx * sp * dt, jz * sp * dt, hero.r);
    // 좁은 문 앞에서는 가운데로 살짝 밀어 준다
    if (hit && !(hitObj && hitObj.k === 'block')) {
      const cx = Math.floor(hero.x) + .5, cz = Math.floor(hero.z) + .5;
      if (Math.abs(jx) > .5 && hero.x === px && !blocked(hero.x + Math.sign(jx) * .2, cz, hero.r)) hero.z += clamp(cz - hero.z, -sp * dt, sp * dt);
      else if (Math.abs(jz) > .5 && hero.z === pz && !blocked(cx, hero.z + Math.sign(jz) * .2, hero.r)) hero.x += clamp(cx - hero.x, -sp * dt, sp * dt);
    }
    hero.walk += dt * 11 * jm; if (Math.sin(hero.walk) > .98 && !hero.stepped) { sfx.step(); hero.stepped = true; burst(hero.x, .05, hero.z, 0xd8c8a0, 1, .4, .6); } else if (Math.sin(hero.walk) < 0) hero.stepped = false;
    // 블록 밀기
    if (hit && hitObj && hitObj.k === 'block') { hero.pushT += dt; if (hero.pushT > .32) { hero.pushT = 0; if (Math.abs(jx) > Math.abs(jz)) pushBlock(hitObj, Math.sign(jx), 0); else pushBlock(hitObj, 0, Math.sign(jz)); } } else hero.pushT = 0;
  } else hero.pushT = 0;
  if (hero.vx || hero.vz) { moveBy(hero, hero.vx * dt, hero.vz * dt, hero.r); const k = Math.exp(-dt * 9); hero.vx *= k; hero.vz *= k; if (Math.abs(hero.vx) + Math.abs(hero.vz) < .1) hero.vx = hero.vz = 0; }
  // 검
  if (hero.swing >= 0) { hero.swing += dt; if (!hero.hitDone && hero.swing > .06) { hero.hitDone = true; swordHits(false); } if (hero.swing > .22) hero.swing = -1; }
  if (hero.spin >= 0) { hero.spin += dt; if (!hero.hitDone && hero.spin > .1) { hero.hitDone = true; swordHits(true); } if (hero.spin > .4) hero.spin = -1; }
  if (hero.hold >= 0 && playing()) { hero.hold += dt; const need = G.shop.charm ? .32 : .6; if (!hero.charged && hero.hold > need) { hero.charged = true; sfx.charge(); vib(15); } }
  // 모습
  const m = hero.mesh, ud = hero.ud, sw = Math.sin(hero.walk) * (jm ? .7 : 0);
  m.position.set(hero.x, 0, hero.z); m.rotation.y = hero.face + (hero.spin >= 0 ? hero.spin / .4 * Math.PI * 2 : 0);
  m.visible = hero.inv <= 0 || Math.floor(time * 20) % 2 === 0;
  if (ud.legL) ud.legL.rotation.x = sw; if (ud.legR) ud.legR.rotation.x = -sw;
  if (ud.body) ud.body.position.y = (ud.body.userData.y0 ??= ud.body.position.y) + (jm ? Math.abs(Math.sin(hero.walk)) * .03 : Math.sin(time * 2) * .008);
  let ar = -sw * .8, al = sw * .8;
  if (hero.swing >= 0) ar = lerp(-2.6, .5, clamp(hero.swing / .16, 0, 1)); else if (hero.spin >= 0 || hero.charged) ar = -1.5; else if (hero.hold > .25) ar = -1.0;
  if (hero.bowT > 0) { hero.bowT -= dt; al = -1.5; }
  if (hero.holdT > 0) { hero.holdT -= dt; ar = al = -3.0; if (hero.holdT <= 0) holdItem.visible = false; }
  if (ud.armR) ud.armR.rotation.x = ar; if (ud.armL) ud.armL.rotation.x = al;
  if (ud.sword) ud.sword.visible = G.items.sword && !(hero.holdT > 0); if (ud.shield) ud.shield.visible = G.items.sword && !(hero.bowT > 0);
  if (ud.bow) ud.bow.visible = hero.bowT > 0;
  holdItem.position.set(hero.x, 1.75, hero.z); holdItem.rotation.y += dt * 2;
  slash.position.set(hero.x, .6, hero.z); slash.rotation.y = hero.face - Math.PI / 2 + (hero.swing >= 0 ? lerp(.9, -.9, hero.swing / .22) : 0);
  slash.material.opacity = hero.swing >= 0 ? Math.sin(hero.swing / .22 * Math.PI) * .8 : 0;
  spinRing.position.set(hero.x, .6, hero.z); spinRing.material.opacity = hero.spin >= 0 ? Math.sin(hero.spin / .4 * Math.PI) * .8 : 0;
  chargeRing.position.set(hero.x, .06, hero.z); const ch = hero.hold > .2 ? clamp(hero.hold / (G.shop.charm ? .32 : .6), 0, 1) : 0;
  chargeRing.material.opacity = ch * .9; chargeRing.scale.setScalar(hero.charged ? 1.5 + Math.sin(time * 20) * .1 : 2.4 - ch * .9); chargeRing.material.color.setHex(hero.charged ? 0xffffff : 0x8fe3ff);
  // 말 걸 수 있는 것
  const o = playing() ? findAct() : null; G.act = o;
  bang.visible = !!o; if (o) bang.position.set(o.x + .5, o.k === 'gate' ? 2.9 : o.k === 'npc' ? 1.75 : 1.5, o.y + .5);
  $('#btnSword').style.visibility = (G.items.sword || o || dlg.on) ? 'visible' : 'hidden';
  $('#btnSword').classList.toggle('hand', !!o); $('#btnSword').classList.toggle('charged', hero.charged);
  // 지도 밝히기·실내 느낌
  const hx = Math.floor(hero.x), hy = Math.floor(hero.z);
  if (hx !== hero.lx || hy !== hero.ly) { hero.lx = hx; hero.ly = hy; for (let y = hy - 7; y <= hy + 7; y++) for (let x = hx - 9; x <= hx + 9; x++) if (x >= 0 && y >= 0 && x < W && y < H) G.explored[y * W + x] = 1; }
  G.indoor = lerp(G.indoor, tileAt(hx, hy) === '_' ? 1 : 0, 1 - Math.exp(-dt * 3));
}

// ───────── 화면 글씨
const HEART = f => `<svg viewBox="0 0 24 24"><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0110-1.500A5 5 0 0122 8c0 4-3 7.500-10 13z" fill="#2a1418" stroke="#fff" stroke-width="1.6"/>${f ? `<path d="M12 21C5 15.500 2 12 2 8a5 5 0 0110-1.500A5 5 0 0122 8c0 4-3 7.500-10 13z" fill="#e8283c" ${f === 1 ? 'style="clip-path:inset(0 50% 0 0)"' : ''}/>` : ''}</svg>`;
const ICON = {
  bow: '<svg viewBox="0 0 48 48"><path d="M14 5c16 6 16 32 0 38" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M14 5v38" stroke="currentColor" stroke-width="1.5"/><path d="M8 24h32M40 24l-7-5M40 24l-7 5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  bomb: '<svg viewBox="0 0 48 48"><circle cx="22" cy="29" r="13" fill="currentColor"/><path d="M29 18l5-6" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M37 6l1 4 4 1-4 1-1 4-1-4-4-1 4-1z" fill="#ffb347"/></svg>',
};
let hudKey = '';
function refreshHud() { hudKey = ''; }
function updHud() {
  const k = [G.hp, G.maxHp, G.coins, G.keys, G.gems.join(''), G.sel, G.items.bow, G.items.bomb, G.items.sword].join('/');
  if (k === hudKey) return; hudKey = k;
  let h = ''; for (let i = 0; i < G.maxHp / 2; i++) h += HEART(clamp(G.hp - i * 2, 0, 2));
  $('#hearts').innerHTML = h; $('#coinN').textContent = G.coins; $('#keys').hidden = G.keys <= 0; $('#keyN').textContent = G.keys;
  document.querySelectorAll('#gems i').forEach((e, i) => e.classList.toggle('on', !!G.gems[i]));
  const has = G.items.bow || G.items.bomb; if (!G.items[G.sel]) G.sel = G.items.bow ? 'bow' : 'bomb';
  $('#btnItem').hidden = !has; if (has) $('#btnItem').innerHTML = ICON[G.sel]; $('#btnSwap').hidden = !(G.items.bow && G.items.bomb);

}
function toast(name, how) { $('#toastName').textContent = name; $('#toastHow').textContent = how || ''; $('#toast').hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => $('#toast').hidden = true, 2800); }
const dlg = { on: false, lines: [], i: 0, after: null };
function say(who, lines, after) { dlg.on = true; dlg.lines = lines; dlg.i = 0; dlg.after = after || null; $('#dlgWho').textContent = who; $('#dlgText').textContent = lines[0]; $('#dialog').hidden = false; sfx.talk(); stick.x = stick.y = 0; }
function dlgNext() {
  dlg.i++; sfx.talk();
  if (dlg.i < dlg.lines.length) { $('#dlgText').textContent = dlg.lines[dlg.i]; return; }
  dlg.on = false; $('#dialog').hidden = true; hero.cd = .25; if (dlg.after) dlg.after();
}
$('#dialog').addEventListener('pointerdown', e => { e.stopPropagation(); dlgNext(); });
const SHOP = [
  { id: 'pie', name: '사과 파이', how: '하트를 모두 채워요', price: 15, again: true },
  { id: 'charm', name: '바람의 부적', how: '회전베기를 더 빨리 모아요', price: 30 },
  { id: 'hp', name: '하트 조각', how: '네 개를 모으면 하트 한 칸', price: 45 },
];
function openShop() {
  G.mode = 'shop'; const box = $('#shopList'); box.innerHTML = '';
  for (const s of SHOP) {
    const sold = !s.again && G.shop[s.id], b = document.createElement('button'); b.className = 'big ghost';
    b.innerHTML = `<span>${s.name}<small>${s.how}</small></span><b>${sold ? '샀어요' : '금화 ' + s.price}</b>`; b.disabled = sold || G.coins < s.price;
    b.onclick = () => {
      G.coins -= s.price; sfx.buy(); if (!s.again) G.shop[s.id] = 1;
      if (s.id === 'pie') { G.hp = G.maxHp; sfx.heart(); } else if (s.id === 'hp') { closeShop(); give('hp'); return; }
      save(); openShop();
    };
    box.appendChild(b);
  }
  $('#shop').hidden = false;
}
function closeShop() { $('#shop').hidden = true; G.mode = 'play'; refreshHud(); }
$('#btnShopClose').onclick = closeShop;

const MAPC = { '.': '#74b24a', ',': '#cfae7c', s: '#b9a888', _: '#8f8c98', '~': '#3f8fc8', '=': '#9a6a3a', T: '#2f5f28', '#': '#6d675b', W: '#45424d' };
function drawMap() {
  const c = $('#map'), g = c.getContext('2d'), s = 6; g.fillStyle = '#0a0f07'; g.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (G.explored[y * W + x]) { g.fillStyle = MAPC[T[y][x]]; g.fillRect(x * s, y * s, s, s); }
  for (const o of objs) { if (!G.explored[o.y * W + o.x] || o.wait) continue; if (o.k === 'statue') { g.fillStyle = '#8fd0ff'; g.fillRect(o.x * s - 1, o.y * s - 1, s + 2, s + 2); } else if (o.k === 'chest' && o.act) { g.fillStyle = '#ffd86b'; g.fillRect(o.x * s, o.y * s, s, s); } else if (o.k === 'gem') { g.fillStyle = '#fff'; g.fillRect(o.x * s - 1, o.y * s - 1, s + 2, s + 2); } }
  g.fillStyle = '#ff3a2a'; g.beginPath(); g.arc(hero.x * s, hero.z * s, 5, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
}
function openPause() { G.mode = 'pause'; drawMap(); $('#stat').textContent = `하트 조각 ${G.pieces} / 8 · 보석 ${G.gems.reduce((a, b) => a + b, 0)} / 3`; $('#pause').hidden = false; }
function closePause() { G.mode = 'play'; $('#pause').hidden = true; }
$('#btnPause').onclick = openPause; $('#btnResume').onclick = closePause;
$('#btnSound').onclick = e => { muted = !muted; e.target.textContent = muted ? '소리 켜기' : '소리 끄기'; };
function ending() {
  G.mode = 'end'; G.flags.ended = 1; const s = Math.round(G.playT);
  $('#endStat').textContent = `걸린 시간 ${Math.floor(s / 60)}분 ${s % 60}초 · 하트 조각 ${G.pieces} / 8 · 금화 ${G.coins}개`;
  $('#end').hidden = false; save();
}
$('#btnKeep').onclick = () => { $('#end').hidden = true; G.mode = 'play'; };

// ───────── 시작
async function start(cont) {
  audioOn();
  if (matchMedia('(pointer:coarse)').matches) { try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch (e) { } }
  const sv = cont ? load() : null;
  Object.assign(G, { flags: sv ? sv.flags : {}, items: sv ? sv.items : { sword: false, bow: false, bomb: false }, sel: sv ? sv.sel : 'bow', keys: sv ? sv.keys : 0, coins: sv ? sv.coins : 0, gems: sv ? sv.gems : [0, 0, 0], pieces: sv ? sv.pieces : 0, maxHp: sv ? sv.maxHp : 6, shop: sv ? sv.shop : {}, playT: sv ? sv.playT : 0, lock: 0, bossOn: false });
  G.explored.fill(0);
  if (sv && sv.ex) for (let i = 0; i < W * H; i++) G.explored[i] = (sv.ex.charCodeAt(i / 6 | 0) - 48) >> (i % 6) & 1;
  for (const l of [shots, bombs, pickups, boulders]) { for (const o of l) { scene.remove(o.mesh); if (o.ring) scene.remove(o.ring); } l.length = 0; }
  buildScene(); if (!hero.mesh) makeHero();
  G.spawn = sv && sv.spawn ? sv.spawn : { x: world.start.x + .5, z: world.start.y + .5 };
  G.hp = G.maxHp; hero.x = G.spawn.x; hero.z = G.spawn.z; hero.face = 0; hero.vx = hero.vz = 0; hero.lx = -1; hero.swing = hero.spin = -1; hero.inv = 1; hero.hold = -1; hero.charged = false; hero.cd = hero.itemCd = 0;
  timers.length = 0; $('#fade').classList.remove('on');
  spawnFoes(); G.mode = 'play'; refreshHud(); camSnap(); $('#guide').hidden = !!cont;
  if (G.flags.chest40_3 && !G.flags.ended) later(1.2, ending);
  for (const id of ['#menu', '#end', '#pause', '#shop']) $(id).hidden = true; $('#hud').hidden = false; $('#bossBar').hidden = true;
  if (!cont) save();
}
function toMenu() { save(); timers.length = 0; $('#fade').classList.remove('on'); G.mode = 'menu'; for (const id of ['#end', '#pause', '#shop', '#dialog']) $(id).hidden = true; dlg.on = false; $('#hud').hidden = true; $('#menu').hidden = false; $('#btnCont').hidden = !load(); }
$('#btnStart').onclick = () => start(false); $('#btnCont').onclick = () => start(true);
$('#btnQuit').onclick = toMenu; $('#btnEndQuit').onclick = toMenu;
$('#btnCont').hidden = !load();
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') { save(); openPause(); } });

// ───────── 카메라와 한 장면
const camT = new THREE.Vector3();
function camSnap() { camT.set(hero.x, 0, hero.z); }
function updCamera(dt) {
  camT.x = lerp(camT.x, hero.x, 1 - Math.exp(-dt * 7)); camT.z = lerp(camT.z, hero.z, 1 - Math.exp(-dt * 7));
  const sh = G.shake * .25, far = camera.aspect > 1 ? 1 : 1.25;
  camera.position.set(camT.x + rand(-1, 1) * sh, 12.4 * far, camT.z + 9.4 * far + rand(-1, 1) * sh);
  camera.lookAt(camT.x, .5, camT.z - .4);
  sun.position.set(camT.x + 7, 16, camT.z + 6); sun.target.position.set(camT.x, 0, camT.z);
  hemi.intensity = lerp(.75, .45, G.indoor); $('#vig').style.opacity = G.indoor; sun.intensity = lerp(2.2, 1.0, G.indoor);
}
let slowT = 0, slowN = 0;
function tick(dt) {
  if (G.mode === 'play') {
    time += dt; G.shake = Math.max(0, G.shake - dt);
    if (G.freeze > 0) { G.freeze -= dt; }
    else {
      G.playT += dt; if (G.lock > 0) G.lock -= dt;
      for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); } }
      updHero(dt);
      if (!dlg.on) { for (const e of foes) updFoe(e, dt); updShots(dt); updBombs(dt); }
      updPickups(dt); updObjs(dt);
      G.resetT = (G.resetT || 0) + dt; if (G.resetT > 2) { G.resetT = 0; resetBlocks(false); }
    }
    for (const o of objs) if (o.k === 'statue' && o.lit) { /* 불빛 유지 */ }
    if (G.waterTex) { G.waterTex.offset.x = time * .02; G.waterTex.offset.y = Math.sin(time * .5) * .02; }
    updHud(); musicTick();
  }
  updParticles(dt); updCamera(dt);
}
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now;
  if (hero.mesh) tick(dt);
  renderer.render(scene, camera);
  // 폰이 버거워하면 그림자와 해상도를 낮춘다
  if (G.mode === 'play' && raw < .2) { slowT += raw; slowN++; if (slowN >= 90) { const avg = slowT / slowN; slowT = slowN = 0; if (avg > .03) { if (pixelRatio > 1) { pixelRatio = Math.max(Math.min(1, capPR()), pixelRatio - .5); renderer.setPixelRatio(pixelRatio); resize(); } else if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; sun.castShadow = false; } } } }
}
requestAnimationFrame(frame);
setInterval(() => { if (G.mode === 'play') save(); }, 15000);

window.DBG = { G, hero, get foes() { return foes; }, get objs() { return objs; }, get T() { return T; }, gAt, solid, step: (sec) => { for (let i = 0; i < sec * 60; i++) tick(1 / 60); renderer.render(scene, camera); }, swordDown, swordUp, useItem, give, interact, findAct, hitFoe, killFoe, camSnap, start, W, H };

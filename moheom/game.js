// 모험 0.1.0 — 제자리에서 몸을 돌려 둘러보며 검·활·방패로 다섯 방을 지나는 AR 모험
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as M from './models.js';

const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const EYE = 1.25;
const SAVE = 'moheom-save-1';
const polar = (a, d, y = 0, out = new THREE.Vector3()) => out.set(Math.sin(a) * d, y, -Math.cos(a) * d);

// ───────── 그리기 바탕
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 80);
camera.position.set(0, EYE, 0);
scene.add(camera);
scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x4a3a24, 0.9));
const sun = new THREE.DirectionalLight(0xfff1d6, 1.5);
sun.position.set(2, 6, 3);
scene.add(sun);
const rim = new THREE.DirectionalLight(0x9fc4ff, 1.1); rim.position.set(-2, 5, -10); scene.add(rim);

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // 가로로 약 72도가 보이게 맞춘다(폰 카메라와 비슷하게)
  camera.fov = clamp(2 * Math.atan(Math.tan(36 * Math.PI / 180) / camera.aspect) * 180 / Math.PI, 38, 75);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const stoneTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#4b4a47'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const v = 70 + Math.random() * 40 | 0;
    g.fillStyle = `rgb(${v},${v - 3},${v - 9})`;
    g.fillRect(c * 86 + (r % 2 ? 43 : 0) - 43 + 3, r * 64 + 3, 80, 58);
    g.fillRect(c * 86 + (r % 2 ? 43 : 0) + 215 + 3, r * 64 + 3, 80, 58);
  }
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? 0 : 255},${Math.random() * 255 | 0},200,.05)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
});
const dotTex = canvasTex(32, 32, (g) => {
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
});
const shadowTex = canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
const mkShadow = s => { const m = new THREE.Mesh(shadowGeo, shadowMat); m.scale.setScalar(s); m.renderOrder = -1; return m; };

// 카메라 없이 할 때의 돌방
const bg = new THREE.Group();
{
  const ft = stoneTex.clone(); ft.repeat.set(10, 10); ft.needsUpdate = true;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ft, roughness: .95, color: 0x8a8578 }));
  const wt = stoneTex.clone(); wt.repeat.set(16, 2); wt.needsUpdate = true;
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 8, 48, 1, true), new THREE.MeshStandardMaterial({ map: wt, roughness: 1, color: 0x6f6a60, side: THREE.BackSide }));
  wall.position.y = 4;
  const top = new THREE.Mesh(new THREE.CircleGeometry(11, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x07080c }));
  top.position.y = 8;
  bg.add(floor, wall, top);
}
scene.add(bg);

// ───────── 반짝이 가루
const PN = 320, pPos = new Float32Array(PN * 3).fill(-99), pCol = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN);
let pI = 0;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const points = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: .13, map: dotTex, vertexColors: true, transparent: true, depthWrite: false }));
points.frustumCulled = false; scene.add(points);
const tmpC = new THREE.Color();
function burst(pos, color, n = 10, spd = 2.5, up = 1.5) {
  tmpC.set(color);
  for (let k = 0; k < n; k++) {
    const i = pI = (pI + 1) % PN;
    pPos[i * 3] = pos.x; pPos[i * 3 + 1] = pos.y; pPos[i * 3 + 2] = pos.z;
    pVel[i * 3] = rand(-1, 1) * spd; pVel[i * 3 + 1] = rand(-.3, 1) * spd + up; pVel[i * 3 + 2] = rand(-1, 1) * spd;
    const s = rand(.7, 1.1); pCol[i * 3] = tmpC.r * s; pCol[i * 3 + 1] = tmpC.g * s; pCol[i * 3 + 2] = tmpC.b * s;
    pLife[i] = rand(.35, .8);
  }
}
function updParticles(dt) {
  for (let i = 0; i < PN; i++) {
    if (pLife[i] <= 0) continue;
    pLife[i] -= dt;
    if (pLife[i] <= 0) { pPos[i * 3 + 1] = -99; continue; }
    pVel[i * 3 + 1] -= 6 * dt;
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
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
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
  swing() { noise(.2, .35, 900, 3600, 1.2); },
  hit() { noise(.12, .5, 500, 150, .8); tone(180, .12, 'square', .12, 70); },
  clang() { tone(1250, .25, 'square', .08, 900); tone(1870, .3, 'triangle', .1, 1500); noise(.06, .3, 4000, 2500, 2); },
  twang() { tone(210, .22, 'sawtooth', .12, 90); noise(.18, .2, 2500, 800, 1.5); },
  thunk() { noise(.08, .5, 300, 120, 1); tone(120, .1, 'sine', .25, 60); },
  hurt() { tone(300, .3, 'sawtooth', .2, 90); noise(.2, .3, 400, 150, .7); },
  poof() { noise(.3, .35, 700, 150, .6); },
  coin() { tone(1320, .08, 'square', .07); tone(1760, .18, 'square', .07, null, .07); },
  heart() { tone(660, .1, 'triangle', .15); tone(990, .2, 'triangle', .15, null, .09); },
  chest() { [392, 494, 587, 784].forEach((f, i) => tone(f, .28, 'triangle', .16, null, i * .13)); tone(1175, .7, 'triangle', .14, null, .55); },
  door() { noise(1.1, .5, 90, 60, 1.5); tone(55, 1.1, 'sawtooth', .12, 40); },
  open() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .2, 'sine', .14, null, i * .09)); },
  bad() { tone(160, .35, 'sawtooth', .16, 110); },
  boom() { noise(.7, .9, 220, 40, .5); tone(70, .5, 'sine', .5, 30); },
  roar() { tone(95, 1.0, 'sawtooth', .25, 45); noise(1.0, .35, 300, 90, .6); },
  note(i) { tone([392, 494, 587, 698][i % 4], .4, 'triangle', .2); },
  draw() { noise(.35, .08, 500, 1500, 4); },
  step() { for (let i = 0; i < 3; i++) noise(.12, .3, 220, 120, 1, i * .17); },
};
const vib = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } };
const MUS = { next: 0, step: 0 };
const SC = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
const PAT = [0, 2, 4, 2, 5, 4, 2, 1, 0, 3, 4, 3, 6, 4, 3, 1];
function musicTick() {
  if (!AC || muted || S.mode !== 'play') return;
  if (MUS.next < AC.currentTime) MUS.next = AC.currentTime + .05;
  while (MUS.next < AC.currentTime + .25) {
    const boss = R.i === 4, d = MUS.next - AC.currentTime;
    tone(SC[PAT[MUS.step % 16]] * (boss ? .5 : 1), .5, 'triangle', .03, null, d);
    if (MUS.step % 4 === 0) tone(SC[0] / 2, 1.3, 'sine', .05, null, d);
    MUS.step++; MUS.next += boss ? .27 : .44;
  }
}

// ───────── 상태
const S = {
  mode: 'menu', cam: false, hp: 6, maxHp: 6, coins: 0, items: { bow: false, bomb: false, key: false },
  inv: 0, block: false, swingT: -1, swingCd: 0, drawing: false, charge: 0, bombCd: 0, shake: 0, busy: false, t0: 0, focus: null,
};
const R = { i: 0, phase: 0, t: 0, door: null, chest: null, wall: null, crystals: [], targets: [], g: new THREE.Group() };
scene.add(R.g);
const enemies = [], shots = [], arrows = [], bombs = [], pickups = [];
let time = 0;

// ───────── 둘러보기 (자이로 → 없으면 끌기)
let yaw = 0, pitch = 0, gyro = null, yawOff = 0;
const D2R = Math.PI / 180, zee = new THREE.Vector3(0, 0, 1), upV = new THREE.Vector3(0, 1, 0);
const eul = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.sqrt(.5), 0, 0, Math.sqrt(.5)), qy = new THREE.Quaternion(), rawQ = new THREE.Quaternion();
const fwd = new THREE.Vector3(0, 0, -1); let camYaw = 0;
addEventListener('deviceorientation', e => { if (e.alpha == null || e.beta == null) return; gyro = { a: e.alpha, b: e.beta, g: e.gamma }; });
function rawGyroQ() {
  const o = ((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) * D2R;
  eul.set(gyro.b * D2R, gyro.a * D2R, -gyro.g * D2R, 'YXZ');
  return rawQ.setFromEuler(eul).multiply(q1).multiply(q0.setFromAxisAngle(zee, -o));
}
function applyLook() {
  if (gyro) { camera.quaternion.copy(rawGyroQ()).premultiply(qy.setFromAxisAngle(upV, yawOff)); }
  else { eul.set(pitch, -yaw, 0, 'YXZ'); camera.quaternion.setFromEuler(eul); }
  camera.getWorldDirection(fwd);
  camYaw = Math.atan2(fwd.x, -fwd.z);
}
function recenter() {
  if (gyro) { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(rawGyroQ()); yawOff = Math.atan2(f.x, -f.z); }
  yaw = 0; pitch = 0;
}
let dragId = null, lx = 0, ly = 0;
canvas.addEventListener('pointerdown', e => { dragId = e.pointerId; lx = e.clientX; ly = e.clientY; });
addEventListener('pointermove', e => {
  if (e.pointerId !== dragId || gyro) return;
  yaw += (e.clientX - lx) * -.0045; pitch = clamp(pitch + (e.clientY - ly) * .0045, -1.2, 1.2); lx = e.clientX; ly = e.clientY;
});
addEventListener('pointerup', e => { if (e.pointerId === dragId) dragId = null; });
addEventListener('pointercancel', e => { if (e.pointerId === dragId) dragId = null; });

const tv = new THREE.Vector3();
const angTo = p => fwd.angleTo(tv.copy(p).sub(camera.position));
const yawTo = p => Math.abs(wrap(Math.atan2(p.x, -p.z) - camYaw));

// ───────── 손에 든 것
const vm = { sword: M.makeSword(), shield: M.makeShield(), bow: M.makeBow() };
vm.sword.scale.setScalar(.75); vm.shield.scale.setScalar(.8); vm.bow.scale.setScalar(.6);
camera.add(vm.sword, vm.shield, vm.bow);
const slash = new THREE.Mesh(new THREE.RingGeometry(.6, .68, 28, 1, -1, 2), new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, side: THREE.DoubleSide }));
slash.position.set(0, -.05, -1.1); slash.scale.set(1.3, .5, 1); camera.add(slash);
const bowArrowZ = vm.bow.userData.arrow ? vm.bow.userData.arrow.position.z : 0;
let shieldUp = 0;
function updViewModel(dt) {
  const bob = Math.sin(time * 2) * .008;
  // 검
  let u = S.swingT >= 0 ? clamp(S.swingT / .26, 0, 1) : -1;
  const hide = S.drawing ? 1 : 0;
  if (u >= 0) {
    const e = 1 - (1 - u) * (1 - u);
    vm.sword.position.set(lerp(.5, -.25, e), lerp(-.1, -.42, e) + bob, -.62);
    vm.sword.rotation.set(-1.05, 0, lerp(-1.3, 1.5, e));
    slash.material.opacity = Math.sin(u * Math.PI) * .45;
  } else {
    vm.sword.position.set(.3, -.5 - hide * .5 + bob, -.62);
    vm.sword.rotation.set(-.6, 0, -.5);
    slash.material.opacity = 0;
  }
  // 방패
  shieldUp = lerp(shieldUp, S.block ? 1 : 0, 1 - Math.exp(-dt * 18));
  vm.shield.position.set(lerp(-.3, -.14, shieldUp), lerp(-.52, -.14, shieldUp) + bob, -.55);
  vm.shield.rotation.set(0, lerp(.5, .15, shieldUp), .12);
  // 활
  vm.bow.visible = S.drawing;
  if (S.drawing) {
    vm.bow.position.set(.24, -.08, -.75); vm.bow.rotation.set(0, -.12, -.12);
    if (vm.bow.userData.arrow) vm.bow.userData.arrow.position.z = bowArrowZ + S.charge * .14;
  }
}

// ───────── 화면 글씨·단추
const el = { hearts: $('#hearts'), coin: $('#coinN'), hint: $('#hint'), cross: $('#cross'), arrL: $('#arrL'), arrR: $('#arrR'), flash: $('#flash'), fade: $('#fade'), banner: $('#banner'), toast: $('#toast'), boss: $('#bossBar') };
const HEART = f => `<svg viewBox="0 0 24 24"><defs><clipPath id="hh"><rect x="0" y="0" width="12" height="24"/></clipPath></defs><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0110-1.500A5 5 0 0122 8c0 4-3 7.500-10 13z" fill="#2a1418" stroke="#fff" stroke-width="1.6"/>${f ? `<path d="M12 21C5 15.500 2 12 2 8a5 5 0 0110-1.500A5 5 0 0122 8c0 4-3 7.500-10 13z" fill="#e8283c" ${f === 1 ? 'clip-path="url(#hh)"' : ''}/>` : ''}</svg>`;
let hudKey = '';
function updHud() {
  const k = S.hp + '/' + S.maxHp + '/' + S.coins;
  if (k === hudKey) return; hudKey = k;
  let h = ''; for (let i = 0; i < S.maxHp / 2; i++) h += HEART(clamp(S.hp - i * 2, 0, 2));
  el.hearts.innerHTML = h; el.coin.textContent = S.coins;
}
let hintT = 0, hintWait = 0, hintNext = null;
function hint(t, sec = 5) { if (hintWait > 0) { hintNext = [t, sec]; return; } el.hint.textContent = t; el.hint.classList.add('on'); hintT = sec; }
function banner(t) { el.banner.textContent = t; el.banner.classList.add('on'); el.hint.classList.remove('on'); hintWait = 2; hintNext = null; setTimeout(() => el.banner.classList.remove('on'), 1800); }
function toast(name, how) { $('#toastName').textContent = name; $('#toastHow').textContent = how || ''; el.toast.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.toast.hidden = true, 3200); }
function showItems() { $('#btnBow').hidden = !S.items.bow; $('#btnBomb').hidden = !S.items.bomb; }

function hold(btn, down, up) {
  let id = null;
  btn.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { btn.setPointerCapture(id); } catch (_) { } btn.classList.add('down'); down(); });
  const end = e => { if (e.pointerId !== id) return; id = null; btn.classList.remove('down'); up && up(); };
  btn.addEventListener('pointerup', end); btn.addEventListener('pointercancel', end);
  btn.addEventListener('contextmenu', e => e.preventDefault());
}
hold($('#btnShield'), () => { S.block = true; cancelDraw(); }, () => S.block = false);
hold($('#btnSword'), () => swordPress());
hold($('#btnBow'), () => startDraw(), () => releaseDraw());
hold($('#btnBomb'), () => throwBomb());
addEventListener('keydown', e => {
  if (e.repeat || S.mode !== 'play') return;
  if (e.code === 'Space') swordPress(); else if (e.code === 'KeyF') startDraw(); else if (e.code === 'KeyG') throwBomb();
  else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { S.block = true; cancelDraw(); }
  else if (e.code === 'KeyC') recenter();
});
addEventListener('keyup', e => { if (e.code === 'KeyF') releaseDraw(); else if (e.code.startsWith('Shift')) S.block = false; });

// ───────── 주인공 행동
const playing = () => S.mode === 'play' && !S.busy && S.hp > 0;
function swordPress() {
  if (!playing()) return;
  if (S.focus) { S.focus.act(); return; }
  if (S.block || S.drawing || S.swingCd > 0) return;
  S.swingT = 0; S.swingCd = .36; S.hitDone = false; sfx.swing();
}
function swordHit() {
  let any = false;
  for (const e of enemies) {
    if (!e.alive) continue;
    const c = center(e);
    if (Math.hypot(c.x, c.z) > 4.2 || yawTo(c) > .6) continue;
    hitEnemy(e, 'sword', 1); any = true;
  }
  for (const s of shots) {
    if (s.dead) continue;
    if (s.mesh.position.distanceTo(camera.position) < 3.4 && yawTo(s.mesh.position) < .65) { s.dead = true; burst(s.mesh.position, 0xcfc8b8, 12); sfx.clang(); any = true; }
  }
  if (any) { vib(25); S.shake = Math.max(S.shake, .12); }
}
function startDraw() { if (!playing() || !S.items.bow || S.block || S.swingT >= 0) return; S.drawing = true; S.charge = 0; sfx.draw(); }
function cancelDraw() { S.drawing = false; S.charge = 0; }
function releaseDraw() {
  if (!S.drawing) return;
  const c = S.charge; cancelDraw();
  if (!playing() || c < .22) return;
  shootArrow(c);
}
function assistTargets() {
  const list = [];
  for (const e of enemies) if (e.alive) list.push(e.type === 'golem' && e.state === 'open' ? corePos(e) : center(e).clone());
  for (const t of R.targets) if (t.on()) list.push(t.pos);
  return list;
}
function shootArrow(c) {
  const speed = 16 + 16 * c, dir = fwd.clone();
  let best = null, bd = .1;   // 약 6도 안이면 살짝 끌어 준다
  for (const p of assistTargets()) { const a = angTo(p); if (a < bd) { bd = a; best = p; } }
  const start = camera.position.clone().addScaledVector(fwd, .4); start.y -= .12;
  if (best) dir.copy(best).sub(start).normalize();
  const dist = best ? best.distanceTo(start) : 8, t = dist / speed;
  const vel = dir.multiplyScalar(speed); vel.y += .5 * 5 * t;
  const mesh = M.makeArrow(); mesh.position.copy(start); scene.add(mesh);
  arrows.push({ mesh, vel, life: 2.5, dmg: c > .92 ? 2 : 1 });
  sfx.twang(); vib(15);
}
function throwBomb() {
  if (!playing() || !S.items.bomb || S.bombCd > 0 || S.block) return;
  S.bombCd = 1.8;
  let land = null, bd = .16;
  for (const p of assistTargets()) { const a = angTo(p); if (a < bd) { bd = a; land = p.clone(); } }
  if (!land) {
    const dist = fwd.y < -.02 ? clamp(EYE / -fwd.y * Math.hypot(fwd.x, fwd.z), 2, 7.5) : 6.5;
    land = polar(camYaw, dist, 0);
  }
  const from = camera.position.clone().addScaledVector(fwd, .4); from.y -= .25;
  const mesh = M.makeBomb(); mesh.position.copy(from); scene.add(mesh);
  bombs.push({ mesh, from, to: land, t: 0 });
  sfx.swing();
}
function hurt(n) {
  if (S.inv > 0 || S.hp <= 0) return;
  S.hp = Math.max(0, S.hp - n); S.inv = 1.2; S.shake = .1; sfx.hurt(); vib(140);
  el.flash.style.transition = 'none'; el.flash.style.opacity = 1;
  requestAnimationFrame(() => { el.flash.style.transition = 'opacity .6s'; el.flash.style.opacity = 0; });
  if (S.hp <= 0) setTimeout(() => { S.mode = 'dead'; $('#dead').hidden = false; }, 500);
}
function blocked(srcPos) {
  if (!S.block || yawTo(srcPos) > 1.15) return false;
  sfx.clang(); vib(30); S.shake = Math.max(S.shake, .1);
  burst(camera.position.clone().addScaledVector(fwd, .8), 0xffe9a8, 8, 1.5, .5);
  return true;
}

// ───────── 적
const TYPES = {
  slime: { hp: 2, r: .45, cy: .3, sh: .9, mk: () => { const m = M.makeSlime(); m.scale.setScalar(.7); return m; }, col: 0x59d67c },
  bat: { hp: 1, r: .42, cy: 0, sh: .6, mk: M.makeBat, col: 0x8a5ac8 },
  gob: { hp: 2, r: .5, cy: .6, sh: 1, mk: M.makeGoblin, col: 0x9fb24a },
  knight: { hp: 4, r: .65, cy: 1.05, sh: 1.5, mk: M.makeKnight, col: 0x9aa4b8 },
  golem: { hp: 12, r: 1.3, cy: 1.8, sh: 3.6, mk: M.makeGolem, col: 0xb0a890 },
};
function spawn(type, a, d, delay = 0) {
  const T = TYPES[type], inner = T.mk(), mesh = new THREE.Group();
  mesh.add(inner); mesh.scale.setScalar(.001); mesh.visible = false; scene.add(mesh);
  const sh = mkShadow(T.sh); scene.add(sh);
  const e = { type, T, a, a0: a, d, y: type === 'bat' ? 2.1 : 0, hp: T.hp, alive: true, state: 'spawn', t: -delay, ph: rand(0, 6), mesh, inner, ud: inner.userData, sh, flash: 0, kb: 0, cd: rand(1.2, 2.4), born: 0 };
  if (type === 'golem') { e.open = 0; e.tilt = 0; e.pl = e.ud.plateL ? e.ud.plateL.position.x : 0; e.pr = e.ud.plateR ? e.ud.plateR.position.x : 0; }
  enemies.push(e); return e;
}
const wave = list => list.forEach((w, i) => spawn(w[0], w[1], w[2], w[3] ?? i * .5));
let atkT = -9;
const canAtk = () => { if (time - atkT < .8) return false; atkT = time; return true; };
const allDead = () => enemies.every(e => !e.alive);
const cv = new THREE.Vector3();
function center(e) {
  if (e.type === 'golem' && e.tilt > .5) return polar(e.a, e.d - 1.8, .7, cv);
  return polar(e.a, e.d, e.y + e.T.cy, cv);
}
function corePos(e) { const v = new THREE.Vector3(); (e.ud.core || e.mesh).getWorldPosition(v); return v; }
function strike(e, dmg) {
  if (blocked(center(e))) return false;
  if (yawTo(center(e)) < 3.2) hurt(dmg);
  return true;
}
function hitEnemy(e, src, dmg) {
  const c = center(e).clone();
  if (e.state === 'spawn') return false;
  if (e.type === 'knight' && src !== 'bomb' && e.state !== 'windup' && e.state !== 'recover') {
    sfx.clang(); burst(c, 0xfff2c0, 6, 1.5, .5); if (src === 'sword') e.d = Math.min(e.d + .2, 4); return false;
  }
  if (e.type === 'golem') {
    if (e.state === 'open' && src !== 'sword') { e.state = 'down'; e.t = 0; e.downHits = 0; sfx.roar(); hint('쓰러졌다! 검으로!', 4); }
    else if (e.state !== 'down' || (src === 'sword' && e.tilt < .6)) { sfx.clang(); burst(src === 'sword' ? c : corePos(e), 0xcfc8b8, 5, 1.5, .5); return false; }
    else e.downHits++;
  }
  e.hp -= dmg; e.flash = .16; sfx.hit(); burst(c, e.T.col, 9);
  if (e.hp <= 0) kill(e);
  else if (e.type === 'slime' || e.type === 'gob' || e.type === 'bat') { e.state = 'stagger'; e.t = 0; e.kb = e.type === 'gob' ? 0 : 3.5; }
  return true;
}
function kill(e) {
  e.alive = false; e.dying = .3; sfx.poof();
  const c = center(e).clone(), boss = e.type === 'golem';
  burst(c, 0xf2f2f2, boss ? 60 : 18, boss ? 5 : 3); burst(c, e.T.col, boss ? 40 : 10, 3);
  const n = boss ? 12 : e.type === 'knight' ? 4 : 1 + (Math.random() < .5);
  for (let i = 0; i < n; i++) drop('coin', c);
  if (!boss && S.hp < S.maxHp && Math.random() < (S.hp <= 3 ? 1 : .3)) drop('heart', c);
  if (boss) { sfx.boom(); S.shake = .6; el.boss.hidden = true; for (const o of enemies) if (o.alive) kill(o); for (const s of shots) s.dead = true; }
}
function throwRock(e, big) {
  const from = center(e).clone(); from.y += big ? .9 : .5;
  const mesh = M.makeRock(big ? .32 : .16); mesh.position.copy(from); scene.add(mesh);
  shots.push({ mesh, from, t: 0, dur: big ? 1.6 : 1.55, dmg: 1 });
  noise(.25, .25, 300, 900, 1);
}
function updEnemy(e, dt) {
  const T = e.T, ud = e.ud;
  if (!e.alive) {
    e.dying -= dt; e.mesh.scale.setScalar(Math.max(.001, e.dying / .3));
    if (e.dying <= 0) { scene.remove(e.mesh); scene.remove(e.sh); e.gone = true; }
    return;
  }
  e.t += dt; e.ph += dt; e.flash = Math.max(0, e.flash - dt);
  let sc = 1;
  if (e.state === 'spawn') {
    if (e.t < 0) return;
    if (!e.mesh.visible) { e.mesh.visible = true; burst(center(e), 0xbfa8ff, 10, 1.5, 1); if (e.type === 'golem') sfx.roar(); }
    sc = clamp(e.t / .4, .001, 1);
    if (e.t >= .4) { e.state = e.type === 'bat' ? 'fly' : e.type === 'golem' ? 'idle' : 'approach'; e.t = 0; }
  }
  else if (e.type === 'slime') {
    const b = ud.body;
    if (e.state === 'approach') {
      e.d -= 1.0 * dt; e.y = Math.abs(Math.sin(e.ph * 5)) * .22;
      if (b) b.scale.y = (b.userData.sy ??= b.scale.y) * (1 + Math.sin(e.ph * 10) * .1);
      if (e.d <= 3.0) { e.d = 3.0; if (canAtk()) { e.state = 'windup'; e.t = 0; } }
    } else if (e.state === 'windup') {
      e.y = lerp(e.y, .35, dt * 6); sc = 1 + e.t * .5;
      if (e.t >= 1.0) { strike(e, 1); e.state = 'recover'; e.t = 0; }
    } else if (e.state === 'recover') {
      e.y = Math.max(0, e.y - dt * 2); e.d = Math.min(e.d + dt * 1.6, 4);
      if (e.t > 1.3) e.state = 'approach';
    } else { e.d = Math.min(e.d + e.kb * dt, 7); e.kb *= Math.exp(-dt * 6); e.y = Math.max(0, e.y - dt * 2); if (e.t > .45) e.state = 'approach'; }
  }
  else if (e.type === 'bat') {
    const f = Math.sin(e.ph * 22) * .7;
    if (ud.wingL) ud.wingL.rotation.z = f; if (ud.wingR) ud.wingR.rotation.z = -f;
    if (e.state === 'fly') {
      e.a = e.a0 + Math.sin(e.ph * 1.3) * .3; e.y = 2.0 + Math.sin(e.ph * 2.1) * .3;
      e.d = Math.max(3.6, e.d - 1.6 * dt);
      if (e.d <= 3.65 && e.t > e.cd && canAtk()) { e.state = 'swoop'; e.t = 0; e.d0 = e.d; e.y0 = e.y; noise(.5, .12, 2500, 5000, 6); }
    } else if (e.state === 'swoop') {
      const u = clamp(e.t / 1.0, 0, 1); e.d = lerp(e.d0, 1.3, u * u); e.y = lerp(e.y0, EYE, u);
      if (u >= 1) { strike(e, 1); e.state = 'stagger'; e.t = 0; }
    } else { e.d = Math.min(e.d + 3.2 * dt, 5); e.y = lerp(e.y, 2.2, dt * 3); if (e.d >= 4.8) { e.state = 'fly'; e.t = 0; e.cd = rand(1.4, 2.8); e.a0 = e.a; } }
  }
  else if (e.type === 'gob') {
    if (e.state === 'approach') { e.d -= 1.6 * dt; e.y = Math.abs(Math.sin(e.ph * 7)) * .1; if (e.d <= 5.2) { e.state = 'idle'; e.t = 0; } }
    else if (e.state === 'idle') {
      e.a = e.a0 + Math.sin(e.ph * .7) * .12; e.y = 0;
      if (ud.arm) ud.arm.rotation.x = lerp(ud.arm.rotation.x, 0, dt * 8); if (ud.rock) ud.rock.visible = e.t > e.cd - .9;
      if (e.t > e.cd && canAtk()) { e.state = 'windup'; e.t = 0; }
    } else if (e.state === 'windup') {
      if (ud.arm) ud.arm.rotation.x = lerp(0, -2.6, clamp(e.t / .5, 0, 1));
      if (e.t >= .7) { throwRock(e, false); if (ud.rock) ud.rock.visible = false; e.state = 'idle'; e.t = 0; e.cd = rand(2.6, 3.8); }
    } else { if (e.t > .5) { e.state = 'idle'; e.t = 0; } }
  }
  else if (e.type === 'knight') {
    const sa = ud.swordArm, ha = ud.shieldArm;
    if (e.state === 'approach') {
      e.d -= .8 * dt; e.y = Math.abs(Math.sin(e.ph * 4)) * .05;
      if (sa) sa.rotation.x = lerp(sa.rotation.x, 0, dt * 6); if (ha) ha.rotation.y = lerp(ha.rotation.y, 0, dt * 6);
      if (e.d <= 3.4) { e.d = 3.4; if (canAtk()) { e.state = 'windup'; e.t = 0; tone(700, .15, 'square', .06, 900); } }
    } else if (e.state === 'windup') {
      if (sa) sa.rotation.x = lerp(0, -2.7, clamp(e.t / .6, 0, 1)); if (ha) ha.rotation.y = lerp(0, 1.1, clamp(e.t / .4, 0, 1));
      if (e.t >= 1.2) { e.wasBlocked = !strike(e, 1); if (sa) sa.rotation.x = .9; e.state = 'recover'; e.t = 0; }
    } else if (e.state === 'recover') {
      e.inner.rotation.x = e.wasBlocked ? Math.sin(e.t * 9) * .06 + .12 : 0;
      if (e.t > (e.wasBlocked ? 2.2 : 1.0)) { e.inner.rotation.x = 0; e.state = 'back'; e.t = 0; }
    } else { e.d = Math.min(e.d + 1.2 * dt, 4.4); if (e.t > 1.0) e.state = 'approach'; }
  }
  else if (e.type === 'golem') {
    const rage = e.hp <= 4, mid = e.hp <= 8;
    if (e.state !== 'down' && e.state !== 'rise') e.a = Math.sin(e.ph * .3) * .3;
    let openT = 0, tiltT = 0, arm = 0;
    if (e.state === 'idle') { if (e.t > 1.6) { e.state = 'throw'; e.t = 0; e.left = rage ? 4 : mid ? 3 : 2; e.thr = 0; } }
    else if (e.state === 'throw') {
      const gap = rage ? .85 : 1.1; arm = clamp((e.t - e.thr) / .5, 0, 1);
      if (e.t - e.thr >= .6 && e.left > 0) { throwRock(e, true); e.left--; e.thr += gap; }
      if (e.left <= 0 && e.t - e.thr > -.2) { e.state = 'open'; e.t = 0; tone(440, .5, 'sine', .15, 880); }
    }
    else if (e.state === 'open') { openT = 1; if (e.t > 4.5) { e.state = 'idle'; e.t = 0; if (mid && enemies.filter(o => o.alive && o.type === 'bat').length < 2) wave([['bat', -.5, 7], ['bat', .5, 8]]); } }
    else if (e.state === 'down') { openT = 1; tiltT = 1; e.d = lerp(e.d, 4.8, dt * 4); if (e.t > 5.5 || e.downHits >= 4) { e.state = 'rise'; e.t = 0; } }
    else if (e.state === 'rise') { e.d = lerp(e.d, 6.6, dt * 3); if (e.t > 1.1) { e.state = 'idle'; e.t = 0; } }
    e.open = lerp(e.open, openT, 1 - Math.exp(-dt * 7)); e.tilt = lerp(e.tilt, tiltT, 1 - Math.exp(-dt * 6));
    if (ud.plateL) ud.plateL.position.x = e.pl - e.open * .5; if (ud.plateR) ud.plateR.position.x = e.pr + e.open * .5;
    if (ud.core && ud.core.material) ud.core.material.emissiveIntensity = .4 + e.open * (2.2 + Math.sin(time * 12) * .8);
    if (ud.armR) ud.armR.rotation.x = lerp(ud.armR.rotation.x, -2.5 * Math.sin(arm * Math.PI), dt * 14);
    e.inner.rotation.x = e.tilt * 1.25; e.inner.position.y = Math.sin(e.ph * 1.5) * .03;
    el.boss.firstElementChild.style.width = (e.hp / T.hp * 100) + '%';
  }
  polar(e.a, e.d, e.y, e.mesh.position);
  e.mesh.lookAt(0, e.mesh.position.y, 0);
  e.mesh.scale.setScalar(sc * (1 + e.flash * 1.6));
  e.sh.position.set(e.mesh.position.x, .02, e.mesh.position.z);
}

// ───────── 날아다니는 것
function updShots(dt) {
  for (const s of shots) {
    if (s.dead) continue;
    s.t += dt; const u = s.t / s.dur;
    s.mesh.position.lerpVectors(s.from, tv.set(0, EYE - .1, 0), u); s.mesh.position.y += Math.sin(u * Math.PI) * .7;
    s.mesh.rotation.x += dt * 6; s.mesh.rotation.y += dt * 4;
    if (u >= .96) { s.dead = true; if (blocked(s.from)) burst(s.mesh.position, 0xcfc8b8, 10); else hurt(s.dmg); }
  }
  for (let i = shots.length - 1; i >= 0; i--) if (shots[i].dead) { scene.remove(shots[i].mesh); shots.splice(i, 1); }
}
const seg = new THREE.Vector3();
function updArrows(dt) {
  for (const a of arrows) {
    a.life -= dt; if (a.stuck) { if (a.life <= 0) a.dead = true; continue; }
    for (let k = 0; k < 4 && !a.stuck && !a.dead; k++) {
      a.vel.y -= 5 * dt / 4; a.mesh.position.addScaledVector(a.vel, dt / 4);
      const p = a.mesh.position;
      for (const e of enemies) {
        if (!e.alive || e.state === 'spawn') continue;
        const open = e.type === 'golem' && e.state === 'open';
        if (open ? p.distanceTo(corePos(e)) < .75 : p.distanceTo(center(e)) < e.T.r + .12) {
          if (e.type === 'golem' && !open && e.state !== 'down') { sfx.clang(); a.dead = true; burst(p, 0xcfc8b8, 5, 1.5, .5); }
          else { if (hitEnemy(e, 'arrow', a.dmg)) sfx.thunk(); a.dead = true; }
          break;
        }
      }
      if (a.dead) break;
      for (const t of R.targets) if (t.on() && p.distanceTo(t.pos) < t.r) { if (t.hit('arrow')) { a.dead = true; sfx.thunk(); break; } }
      if (p.y < .03) { a.stuck = true; a.life = 1.2; sfx.thunk(); }
      if (p.length() > 14 || a.life <= 0) a.dead = true;
    }
    if (!a.stuck) a.mesh.lookAt(seg.copy(a.mesh.position).sub(a.vel));   // 화살 모형은 -Z가 앞
  }
  for (let i = arrows.length - 1; i >= 0; i--) if (arrows[i].dead) { scene.remove(arrows[i].mesh); arrows.splice(i, 1); }
}
function updBombs(dt) {
  for (const b of bombs) {
    b.t += dt / .85; const u = Math.min(b.t, 1);
    b.mesh.position.lerpVectors(b.from, b.to, u); b.mesh.position.y += Math.sin(u * Math.PI) * 1.3; b.mesh.rotation.x += dt * 8;
    if (b.mesh.userData.spark) b.mesh.userData.spark.scale.setScalar(1 + Math.sin(time * 40) * .5);
    if (u >= 1) {
      b.dead = true; const p = b.mesh.position; sfx.boom(); vib(80); S.shake = Math.max(S.shake, .3);
      burst(p, 0xffb347, 30, 5, 2); burst(p, 0x555555, 20, 3, 2);
      for (const e of enemies) if (e.alive && center(e).distanceTo(p) < 2.2 + e.T.r) hitEnemy(e, 'bomb', 2);
      for (const t of R.targets) if (t.on() && p.distanceTo(t.pos) < 2.6) t.hit('bomb');
    }
  }
  for (let i = bombs.length - 1; i >= 0; i--) if (bombs[i].dead) { scene.remove(bombs[i].mesh); bombs.splice(i, 1); }
}
function drop(kind, pos) {
  const mesh = kind === 'coin' ? M.makeCoin() : M.makeHeart(); mesh.position.copy(pos); scene.add(mesh);
  pickups.push({ kind, mesh, vel: new THREE.Vector3(rand(-1, 1), rand(2, 3.5), rand(-1, 1)), t: 0 });
}
function updPickups(dt) {
  for (const p of pickups) {
    p.t += dt; p.mesh.rotation.y += dt * 6;
    if (p.t < .7) { p.vel.y -= 8 * dt; p.mesh.position.addScaledVector(p.vel, dt); if (p.mesh.position.y < .2) { p.mesh.position.y = .2; p.vel.y *= -.4; } }
    else {
      tv.set(0, EYE - .25, 0).sub(p.mesh.position); const d = tv.length();
      p.mesh.position.addScaledVector(tv.normalize(), Math.min(d, (4 + p.t * 6) * dt));
      if (d < .35) { p.dead = true; if (p.kind === 'coin') { S.coins++; sfx.coin(); } else { S.hp = Math.min(S.maxHp, S.hp + 2); sfx.heart(); } }
    }
  }
  for (let i = pickups.length - 1; i >= 0; i--) if (pickups[i].dead) { scene.remove(pickups[i].mesh); pickups.splice(i, 1); }
}

// ───────── 방의 물건들
function place(obj, a, d, y = 0, sh = 0) {
  polar(a, d, y, obj.position); obj.lookAt(0, y, 0); R.g.add(obj);
  if (sh) { const m = mkShadow(sh); polar(a, d, .015, m.position); R.g.add(m); }
  return obj;
}
const glowMat = c => new THREE.SpriteMaterial({ map: dotTex, color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
function addDoor(lock) {
  const mesh = place(M.makeDoor(), 0, 6.8, 0, 4), ud = mesh.userData;
  const door = R.door = { mesh, ud, lock, open: false, o: 0, pos: polar(0, 6.8, 1.5), xl: ud.slabL ? ud.slabL.position.x : 0, xr: ud.slabR ? ud.slabR.position.x : 0 };
  if (ud.lock) ud.lock.visible = lock === 'key';
  if (ud.portal) ud.portal.visible = false;
  if (ud.eye) ud.eye.visible = lock === 'eye';
  return door;
}
function openDoor() {
  const d = R.door; if (!d || d.open) return;
  d.open = true; if (d.ud.lock) d.ud.lock.visible = false; if (d.ud.portal) d.ud.portal.visible = true;
  sfx.door(); setTimeout(() => sfx.open(), 700); S.shake = Math.max(S.shake, .2); hint('문으로 들어가요', 5);
}
function addChest(a, d, content) {
  const mesh = place(M.makeChest(), a, d, 0, 1.4); burst(polar(a, d, .4), 0xffe9a8, 24, 2, 2); sfx.open();
  R.chest = { mesh, ud: mesh.userData, content, opened: false, granted: false, t: 0, pos: polar(a, d, .35), item: null };
  hint('상자를 열어요', 4);
}
function addTarget(pos, r, hit, on = () => true) { const t = { pos, r, hit, on }; R.targets.push(t); return t; }
const ITEM = {
  bow: { name: '활', how: '오래 누르고 떼면 쏴요', mk: M.makeBow },
  heart: { name: '하트 한 칸', how: '체력이 늘었어요', mk: M.makeHeart, s: 1.6 },
  bomb: { name: '폭탄', how: '보는 곳으로 던져요', mk: M.makeBomb, s: 1.5 },
  key: { name: '큰 열쇠', how: '잠긴 문을 열어요', mk: M.makeKey },
  crown: { name: '빛의 왕관', how: '', mk: M.makeCrown, s: 1.4 },
};
function openChest() {
  const c = R.chest; if (!c || c.opened) return;
  c.opened = true; c.t = 0; sfx.chest(); vib(40);
  const it = ITEM[c.content]; c.item = it.mk(); c.item.scale.setScalar((it.s || 1) * .8);
  c.item.position.copy(c.pos); R.g.add(c.item);
}
function grant(content) {
  const it = ITEM[content]; toast(it.name, it.how);
  if (content === 'bow') S.items.bow = true;
  else if (content === 'bomb') S.items.bomb = true;
  else if (content === 'key') { S.items.key = true; S.hp = S.maxHp; }
  else if (content === 'heart') { S.maxHp += 2; S.hp = S.maxHp; }
  else if (content === 'crown') setTimeout(ending, 2600);
  showItems();
}
function updRoomObjs(dt) {
  const d = R.door;
  if (d) {
    d.o = lerp(d.o, d.open ? 1 : 0, 1 - Math.exp(-dt * 2.5));
    if (d.ud.slabL) d.ud.slabL.position.x = d.xl - d.o * .9; if (d.ud.slabR) d.ud.slabR.position.x = d.xr + d.o * .9;
    if (d.ud.eye && d.ud.eye.visible) d.ud.eye.scale.setScalar(d.eyeOn ? 1 + Math.sin(time * 5) * .08 : 1);
  }
  const c = R.chest;
  if (c && c.opened) {
    c.t += dt;
    if (c.ud.lid) c.ud.lid.rotation.x = -1.9 * clamp(c.t / .5, 0, 1);
    if (c.ud.glow) c.ud.glow.intensity = 5 * clamp(c.t / .5, 0, 1) * (c.granted ? Math.max(0, 1 - (c.t - 2) / 2) : 1);
    if (c.item) {
      c.item.position.y = c.pos.y + .25 + clamp(c.t / 1.0, 0, 1) * .75; c.item.rotation.y += dt * 2.5;
      if (c.t > 1.0 && Math.random() < .5) burst(c.item.position, 0xffe9a8, 1, .6, .4);
      if (c.t > 2.6 && c.content !== 'crown') { R.g.remove(c.item); c.item = null; }
    }
    if (!c.granted && c.t > 1.2) { c.granted = true; grant(c.content); }
  }
  for (const k of R.crystals) {
    k.glow = lerp(k.glow, k.lit ? 1 : 0, 1 - Math.exp(-dt * 12));
    if (k.halo) k.halo.material.opacity = k.glow * .9;
    if (k.ud.gem) { k.ud.gem.material.emissiveIntensity = .12 + k.glow * 2.6; k.ud.gem.rotation.y += dt * (.6 + k.glow * 3); }
  }
  if (R.secret) { R.secret.rotation.y += dt * 2; if (Math.random() < .15) burst(R.secret.position, 0xffe9a8, 1, .5, .3); }
  for (const p of R.torches) { const f = 1 + Math.sin(time * 17 + p.s) * .12 + Math.sin(time * 31 + p.s) * .07; if (p.ud.flame) p.ud.flame.scale.set(f, 1 + (f - 1) * 2, f); if (p.ud.light) p.ud.light.intensity = 6 * f; }
}
function updFocus() {
  let f = null; const c = R.chest, d = R.door;
  if (c && !c.opened && angTo(c.pos) < .26) f = { act: openChest };
  else if (d && d.open && d.o > .8 && angTo(d.pos) < .3) f = { act: goNext };
  else if (d && !d.open && d.lock === 'key' && S.items.key && angTo(d.pos) < .3) f = { act: openDoor };
  S.focus = playing() ? f : null;
  el.cross.classList.toggle('focus', !!S.focus); $('#btnSword').classList.toggle('hand', !!S.focus);
}

// ───────── 다섯 방
const CRY = [0xff5a4a, 0xffd23c, 0x4ade80, 0x4aa8ff];
const ROOMS = [
  { name: '입구',
    init() { addDoor('eye'); wave([['slime', -.3, 6.5], ['slime', .35, 7.2]]); hint('검으로 베어요'); },
    tick() {
      if (R.phase === 0 && allDead()) { wave([['slime', -.6, 6.5], ['slime', 0, 7.4], ['slime', .55, 6.9]]); R.phase = 1; }
      else if (R.phase === 1 && allDead()) { addChest(.5, 3, 'bow'); R.phase = 2; }
      else if (R.phase === 2 && R.chest.granted && R.chest.t > 3) {
        const d = R.door, p = new THREE.Vector3(); d.eyeOn = true; (d.ud.eye || d.mesh).getWorldPosition(p);
        if (d.ud.eye && d.ud.eye.material && d.ud.eye.material.emissive) d.ud.eye.material.emissiveIntensity = 2;
        addTarget(p, .55, () => { burst(p, 0x9fe8ff, 20); if (d.ud.eye) d.ud.eye.visible = false; openDoor(); R.phase = 4; return true; }, () => !d.open);
        hint('문 위의 눈을 활로 쏴요', 7); R.phase = 3;
      }
    } },
  { name: '수정의 방',
    init() {
      addDoor('puzzle');
      [-.72, -.32, .32, .72].forEach((a, i) => {
        const mesh = place(M.makeCrystal(CRY[i]), a, 5.6, 0, 1.2), k = { mesh, ud: mesh.userData, lit: false, glow: 0, i };
        k.halo = new THREE.Sprite(glowMat(CRY[i])); k.halo.position.set(0, 1.4, 0); k.halo.scale.setScalar(2.2); mesh.add(k.halo);
        R.crystals.push(k);
        addTarget(polar(a, 5.6, 1.4), .6, () => { crystalHit(k); return true; }, () => R.phase === 2);
      });
      wave([['bat', -.5, 7], ['bat', .1, 8], ['bat', .6, 9]]); hint('박쥐는 활이 좋아요');
    },
    tick(dt) {
      if (R.phase === 0 && allDead()) { R.seq = [0, 1, 2, 3].sort(() => Math.random() - .5); R.phase = 1; R.t = -1; R.n = 0; hint('빛나는 순서를 봐요', 4); }
      else if (R.phase === 1) {
        const k = Math.floor(R.t / .8);
        R.crystals.forEach(c => c.lit = false);
        if (R.t >= 0 && k < 4) { if (R.t - k * .8 < .55) R.crystals[R.seq[k]].lit = true; if (R.shown !== k) { R.shown = k; sfx.note(R.seq[k]); } }
        if (k >= 4) { R.phase = 2; R.n = 0; R.shown = -1; hint('같은 순서로 활을 쏴요', 5); }
      }
    } },
  { name: '돌 던지는 방',
    init() {
      addDoor('wall');
      const mesh = place(M.makeRockWall(), 0, 5.4); R.wall = { mesh, broken: false };
      addTarget(polar(0, 5.4, 1.2), 1.5, (src) => {
        if (src !== 'bomb') { sfx.clang(); return true; }
        R.wall.broken = true; R.g.remove(mesh); burst(polar(0, 5.4, 1.3), 0x8a8578, 60, 5, 3); S.shake = .5; openDoor(); return true;
      }, () => !R.wall.broken && S.items.bomb);
      wave([['gob', -.6, 8], ['gob', .6, 8.5], ['slime', -.2, 7, 2.5], ['slime', .3, 7.5, 4]]); hint('방패로 막아요');
    },
    tick() {
      if (R.phase === 0 && allDead()) { addChest(-.5, 3, 'bomb'); R.phase = 1; }
      else if (R.phase === 1 && R.chest.granted && R.chest.t > 3) { hint('금 간 바위에 폭탄을', 7); R.phase = 2; }
    } },
  { name: '기사의 방',
    init() { addDoor('key'); wave([['knight', 0, 7], ['bat', -.6, 8, 3], ['bat', .6, 9, 5]]); hint('막은 다음 베어요', 7); },
    tick() {
      if (R.phase === 0 && allDead()) { wave([['gob', -.65, 8], ['gob', .65, 8.5], ['slime', -.25, 7, 1.5], ['slime', .25, 7.5, 3], ['knight', 0, 8, 6]]); R.phase = 1; }
      else if (R.phase === 1 && allDead()) { addChest(.5, 3, 'key'); R.phase = 2; }
      else if (R.phase === 2 && R.chest.granted && R.chest.t > 3) { hint('열쇠로 문을 열어요', 6); R.phase = 3; }
    } },
  { name: '바위 수호자',
    init() { spawn('golem', 0, 6.6, .8); el.boss.hidden = false; hint('가슴이 열리면 활로 쏴요', 7); },
    tick() { if (R.phase === 0 && allDead()) { addChest(0, 3, 'crown'); R.phase = 1; } } },
];
function crystalHit(k) {
  if (k.i === R.seq[R.n]) {
    k.lit = true; sfx.note(k.i); R.n++;
    if (R.n >= 4) { R.phase = 3; sfx.open(); addChest(0, 3.2, 'heart'); openDoor(); }
  } else { sfx.bad(); R.crystals.forEach(c => c.lit = false); R.phase = 1; R.t = -1.2; R.shown = -1; hint('다시 봐요', 3); }
}
function clearRoom() {
  for (const e of enemies) { scene.remove(e.mesh); scene.remove(e.sh); }
  for (const l of [shots, arrows, bombs, pickups]) { for (const o of l) scene.remove(o.mesh); l.length = 0; }
  enemies.length = 0; R.g.clear(); R.targets.length = 0; R.crystals.length = 0;
  R.door = R.chest = R.wall = R.secret = null; R.phase = 0; R.t = 0; R.shown = -1; el.boss.hidden = true;
}
function loadRoom(i) {
  clearRoom(); R.i = i; R.torches = [];
  for (const a of [-1.2, 1.2]) { const mesh = place(M.makePillarTorch(), a, 6.2, 0, 1.6); R.torches.push({ ud: mesh.userData, s: a * 9 }); }
  banner(ROOMS[i].name); ROOMS[i].init();
  if (i > 0 && i < 4) {   // 둘러보면 보이는 숨은 금화 주머니
    const a = (Math.random() < .5 ? -1 : 1) * rand(.95, 1.25), pos = polar(a, 6, 3.4), mesh = M.makeCoin();
    mesh.scale.setScalar(3); mesh.position.copy(pos); R.g.add(mesh); R.secret = mesh;
    addTarget(pos, .6, () => { R.g.remove(mesh); R.secret = null; burst(pos, 0xffd86b, 26, 3); sfx.open(); for (let k = 0; k < 5; k++) drop('coin', pos); if (S.hp < S.maxHp) drop('heart', pos); return true; }, () => R.secret === mesh);
  }
  S.hp = Math.max(S.hp, Math.min(S.maxHp, 4)); S.inv = 1.5; S.block = false; cancelDraw(); showItems();
  try { localStorage.setItem(SAVE, JSON.stringify({ room: i, maxHp: S.maxHp, items: S.items, coins: S.coins })); } catch (e) { }
}
function goNext() {
  if (S.busy) return; S.busy = true; sfx.step(); el.fade.classList.add('on');
  setTimeout(() => { loadRoom(R.i + 1); recenter(); el.fade.classList.remove('on'); S.busy = false; }, 650);
}
function recenterSoft() { if (!gyro) { yaw = 0; pitch = 0; } }
function ending() {
  S.mode = 'end'; const s = Math.round((performance.now() - S.t0) / 1000);
  $('#endStat').textContent = `걸린 시간 ${Math.floor(s / 60)}분 ${s % 60}초 · 금화 ${S.coins}개`;
  $('#end').hidden = false; $('#hud').hidden = true; sfx.chest();
  try { localStorage.removeItem(SAVE); } catch (e) { }
}

// ───────── 시작·멈춤
async function start(cont) {
  audioOn();
  try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch (e) { }
  const touch = matchMedia('(pointer:coarse)').matches;
  if (touch) { try { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } catch (e) { } }
  S.cam = false;
  if ($('#optCam').checked && navigator.mediaDevices) {
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
      const v = $('#cam'); v.srcObject = st; v.style.display = 'block'; await v.play().catch(() => { }); S.cam = true;
    } catch (e) { }
  }
  bg.visible = !S.cam; scene.fog = S.cam ? null : new THREE.Fog(0x0b0c11, 7, 17);
  let sv = null; if (cont) { try { sv = JSON.parse(localStorage.getItem(SAVE)); } catch (e) { } }
  S.maxHp = sv ? sv.maxHp : 6; S.hp = S.maxHp; S.coins = sv ? sv.coins : 0;
  S.items = sv ? sv.items : { bow: false, bomb: false, key: false };
  S.t0 = performance.now(); S.mode = 'play'; S.busy = false; hudKey = '';
  $('#menu').hidden = true; $('#end').hidden = true; $('#dead').hidden = true; $('#hud').hidden = false;
  recenter(); loadRoom(sv ? sv.room : 0);
  setTimeout(recenter, 400);
}
function stopCam() { const v = $('#cam'); if (v.srcObject) { v.srcObject.getTracks().forEach(t => t.stop()); v.srcObject = null; } v.style.display = 'none'; }
function toMenu() {
  S.mode = 'menu'; clearRoom(); stopCam(); bg.visible = true;
  for (const id of ['#pause', '#dead', '#end']) $(id).hidden = true;
  $('#hud').hidden = true; $('#menu').hidden = false;
  let has = false; try { has = !!localStorage.getItem(SAVE); } catch (e) { } $('#btnCont').hidden = !has;
}
$('#btnStart').onclick = () => start(false);
$('#btnCont').onclick = () => start(true);
$('#btnPause').onclick = () => { if (S.mode === 'play') { S.mode = 'pause'; $('#pause').hidden = false; } };
$('#btnResume').onclick = () => { S.mode = 'play'; $('#pause').hidden = true; };
$('#btnCenter').onclick = () => { recenter(); S.mode = 'play'; $('#pause').hidden = true; };
$('#btnSound').onclick = e => { muted = !muted; e.target.textContent = muted ? '소리 켜기' : '소리 끄기'; };
$('#btnQuit').onclick = toMenu;
$('#btnAgain').onclick = toMenu;
$('#btnRetry').onclick = () => { $('#dead').hidden = true; S.hp = S.maxHp; S.mode = 'play'; loadRoom(R.i); };
document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'play') $('#btnPause').onclick(); });
try { $('#btnCont').hidden = !localStorage.getItem(SAVE); } catch (e) { }

// ───────── 한 장면씩
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  tick(dt);
  renderer.render(scene, camera);
}
function tick(dt) {
  applyLook();
  if (S.mode === 'play') {
    time += dt; R.t += dt;
    S.inv = Math.max(0, S.inv - dt); S.swingCd = Math.max(0, S.swingCd - dt); S.bombCd = Math.max(0, S.bombCd - dt);
    if (S.swingT >= 0) { S.swingT += dt; if (!S.hitDone && S.swingT > .09) { S.hitDone = true; swordHit(); } if (S.swingT > .26) S.swingT = -1; }
    if (S.drawing) S.charge = Math.min(1, S.charge + dt / .75);
    if (S.hp > 0) {
      for (const e of enemies) updEnemy(e, dt);
      for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].gone) enemies.splice(i, 1);
      updShots(dt); ROOMS[R.i].tick(dt);
    }
    updArrows(dt); updBombs(dt); updPickups(dt); updRoomObjs(dt); updFocus();
    // 화면 밖에서 오는 위험
    let L = false, Rr = false;
    const chk = p => { const dy = wrap(Math.atan2(p.x, -p.z) - camYaw); if (dy > .55) Rr = true; else if (dy < -.55) L = true; };
    for (const e of enemies) if (e.alive && (e.state === 'windup' || e.state === 'swoop')) chk(center(e));
    for (const s of shots) chk(s.from);
    el.arrL.classList.toggle('on', L); el.arrR.classList.toggle('on', Rr);
    el.cross.classList.toggle('draw', S.drawing); el.cross.style.transform = S.drawing ? `scale(${1.5 - S.charge * .9})` : '';
    $('#btnBomb').classList.toggle('cool', S.bombCd > 0);
    $('#btnShield').classList.toggle('pulse', !S.block && (shots.length > 0 || enemies.some(e => e.alive && (e.state === 'windup' || e.state === 'swoop'))));
    $('#btnBow').classList.toggle('pulse', !S.drawing && ((R.door && R.door.eyeOn && !R.door.open) || R.phase === 2 && R.i === 1 || enemies.some(e => e.alive && e.type === 'golem' && e.state === 'open')));
    if (hintWait > 0) { hintWait -= dt; if (hintWait <= 0 && hintNext) { hint(hintNext[0], hintNext[1]); hintNext = null; } }
    if (hintT > 0) { hintT -= dt; if (hintT <= 0) el.hint.classList.remove('on'); }
    updHud(); musicTick();
  }
  updViewModel(dt); updParticles(dt);
  S.shake = Math.max(0, S.shake - dt);
  camera.position.set(rand(-1, 1) * S.shake * .08, EYE + rand(-1, 1) * S.shake * .08, 0);
}
requestAnimationFrame(frame);

window.G = { step: (sec) => { for (let i = 0; i < sec * 60; i++) tick(1 / 60); renderer.render(scene, camera); }, S, R, enemies, shots, arrows, loadRoom, hitEnemy, kill, openChest, openDoor, goNext, swordPress, shootArrow, throwBomb, look: (y, p) => { yaw = y; pitch = p; }, THREE, camera, scene };

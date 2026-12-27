// 눈에 보이는 것: 경기장, 선수, 공, 카메라. 경기 규칙(sim.js)의 좌표를 그대로 쓴다
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { loadMen } from './men.js?v=0.35.0';
import { GK, diveOf, diveShape } from './sim.js?v=0.35.0';
import { makeEnv, makeBlades, makeBits, makeNet, makeReferees, makeScreens, makePost } from './stage.js?v=0.35.0';
import { image, json, bytes } from './load.js?v=0.35.0';
import { makeSky, makeStadium, grassMat, SUN } from './stadium.js?v=0.35.0';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, AX = new V3(1, 0, 0), AY = new V3(0, 1, 0), AZ = new V3(0, 0, 1);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, hyp = Math.hypot;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const clD = new THREE.Quaternion(), clU = new THREE.Quaternion();
const BONES = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'L_Clavicle', 'L_UpperArm', 'L_Forearm', 'R_Clavicle', 'R_UpperArm', 'R_Forearm', 'L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot'];
const BI = Object.fromEntries(BONES.map((n, i) => [n, i]));

export async function createLook(cv, onLoad = () => { }) {
  // 손으로 누르는 기기(폰·태블릿)는 뜨거워지지 않게 덜 그린다: 가장자리 다듬기(MSAA)를 끄고, 아래 fit()에서 그리는 점의 수도 줄인다
  const phone = matchMedia('(pointer:coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: phone ? 'default' : 'high-performance' });
  if (phone) THREE.ShaderChunk.tonemapping_fragment = '#if defined( TONE_MAPPING )\n{ vec3 tc = gl_FragColor.rgb; gl_FragColor.rgb = toneMapping( max( mix( vec3( dot( tc, vec3( .2126, .7152, .0722 ) ) ), tc, .90 ), 0. ) * 1.07 ); }\n#endif';   // 휴대폰은 뒤처리가 없으므로 색 보정(채도 낮추기)을 칠할 때 함께 한다
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.13;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // 내장 그래픽이면 자동 화질에서 가볍게 그린다
  const weak = (() => { try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); return (/intel|iris|uhd|swiftshader|basic render|vega \d|radeon\(tm\) graphics|radeon graphics/i.test(n) && !/arc/i.test(n)); } catch { return false; } })();
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 16 / 9, 1, 600), maxAni = Math.min(renderer.capabilities.getMaxAnisotropy(), phone ? 4 : 16);
  const tl = new THREE.TextureLoader(), tex = async (u, rep) => { const t = await image(tl, u, Infinity, true); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAni; if (rep) t.colorSpace = THREE.SRGBColorSpace; onLoad(); return t; }, step = v => (onLoad(), v);
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), [skyI, lounge, roofJ, roofB, grassC, grassN, fans, fansM, men, moves] = await Promise.all([tex('a/st/sky.webp?v=0.35.0', 1), tex('a/st/lounge.webp?v=0.35.0', 1), json('a/st/roof.json?v=0.35.0', Infinity, true).then(step), bytes('a/st/roof.bin?v=0.35.0', Infinity, true).then(step), tex('a/grass2_c.webp', 1), tex('a/grass2_n.webp'), tex('a/fans.webp?v=0.35.0', 1), tex('a/fans_m.webp?v=0.35.0'), loadMen({ gltf, tex, step, phone, maxAni }), json('a/moves.json?v=0.35.0', Infinity, true).then(step)]);

  // 하늘과 빛: 해 하나가 왼쪽 앞에서 낮고 따뜻하게, 그늘은 하늘빛으로 푸르게
  const hemi = new THREE.HemisphereLight(0xc3d6f5, 0x7a7058, 1), KEY = SUN.clone(); scene.add(hemi); let sky = null, env = null, night = false, wantNight = false;
  const sun = new THREE.DirectionalLight(0xffe3bd, 3.3); sun.castShadow = true; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xbfd4ff, .45); fill.position.set(50, 60, -40); scene.add(fill);
  const towers = [[1, 1], [-1, -1], [1, -1]].map(([x, z]) => { const l = new THREE.DirectionalLight(0xeaf2ff, 0); l.position.set(x * 70, 58, z * 55); scene.add(l); return l; });   // 밤: 조명탑 네 귀퉁이 가운데 셋(나머지 하나가 그림자를 만드는 큰 빛)
  // 낮과 밤: 하늘, 큰 빛, 둘레 빛을 함께 바꾼다
  function setSky() {
    night = wantNight; if (sky) { scene.remove(sky.m); sky.m.geometry.dispose(); sky.m.material.dispose(); sky.t.dispose(); env.dispose(); }
    sky = makeSky(scene, night, skyI.image, phone); env = makeEnv(renderer, sky.t, night); scene.environment = env.texture; scene.environmentIntensity = night ? .40 : .62;
    KEY.copy(night ? new V3(-.55, .72, .5).normalize() : SUN); men.uSun.value.copy(KEY); sun.position.copy(KEY).multiplyScalar(170); sun.color.set(night ? 0xf1f5ff : 0xffe3bd); sun.intensity = night ? 1.5 : 3.5; hemi.intensity = night ? .44 : 1.0; for (const t of towers) { t.intensity = night ? .9 : 0; t.visible = night; } fill.visible = !night;
  }

  const dark = c => { const k = new THREE.Color(c); return k.r * .3 + k.g * .59 + k.b * .11 < .4; };
  const uT = men.uT; setSky();   // 옷이 펄럭이는 때(모든 선수가 함께 쓴다)
  function makePlayer(kit, num, gk, team, i) {
    const g = new THREE.Group(), tilt = new THREE.Group(), M = men.make(kit, num, gk, team, i), { man, mats, U } = M; g.add(tilt); tilt.add(man); g.scale.setScalar(1.15 * M.tall);
    const root = man.getObjectByName('Bip01'), rig = { g, tilt, man, mats, U, fine: M.near, face: M.face, tall: M.tall, head: M.head, blink: M.blink, lid: M.lid, wet: .1, mud: 0, uV: U.uV, bones: [], rest: [], par: [], base: root.quaternion.clone(), cq: BONES.map(() => new Q4()), mq: BONES.map(() => new Q4()), pq: BONES.map(() => new Q4()), my: 0, pw: 0, tr: 0, lk: 0, fresh: true, ph: Math.random() * 6, v: 0, px: 0, pz: 0, kickU: 1 };
    man.traverse(o => { const m = /^Bip01_([LR])_Finger(\d)(\d?)$/.exec(o.name); if (!m) return; const f = +m[2], seg = m[3] ? +m[3] : 0; o.rotateZ(f ? [.42, .52, .34][seg] + (f - 2) * .09 + (M.blink % 1) * .16 : [.10, .22, .25][seg]); if (f && !seg) o.rotateY((f - 2.4) * .05); });   // 손가락을 살짝 말아 쥔다(펴진 손은 인형 같다)
    for (const n of BONES) { const b = man.getObjectByName('Bip01_' + n); rig.bones.push(b); rig.rest.push(b.quaternion.clone()); rig.par.push(b.parent === root ? -1 : BI[b.parent.name.replace('Bip01_', '')]); }
    rig.hands = [man.getObjectByName('Bip01_L_Hand'), man.getObjectByName('Bip01_R_Hand')]; rig.arms = ['L', 'R'].map(s => [man.getObjectByName('Bip01_' + s + '_UpperArm'), man.getObjectByName('Bip01_' + s + '_Forearm')]);
    return rig;
  }
  const R = BONES.map(() => new Q4()), use = BONES.map(() => false), q1 = new Q4(), q2 = new Q4(), q3 = new Q4();
  const set = (n, x = 0, z = 0, y = 0) => { const i = BI[n]; use[i] = true; R[i].setFromAxisAngle(AX, x); if (z) R[i].premultiply(q1.setFromAxisAngle(AZ, z)); if (y) R[i].premultiply(q1.setFromAxisAngle(AY, y)); };
  const bendX = (n, x) => { const i = BI[n]; if (use[i]) R[i].premultiply(q1.setFromAxisAngle(AX, x)); else set(n, x); };   // 이미 준 돌림에 앞뒤 굽힘을 더한다
  const setArm = (n, lower, swing, out = 0) => { const i = BI[n]; use[i] = true; R[i].setFromAxisAngle(AZ, lower); R[i].premultiply(q1.setFromAxisAngle(AX, swing)); if (out) R[i].premultiply(q1.setFromAxisAngle(AY, out)); };
  const addArm = (n, lower, swing) => { const i = BI[n]; if (!use[i]) { setArm(n, lower, swing); return; } R[i].premultiply(q1.setFromAxisAngle(AZ, lower)).premultiply(q1.setFromAxisAngle(AX, swing)); };   // 이미 준 팔 돌림을 지우지 않고 더한다
  function applyPose(rig, from = rig.rest) {
    for (let i = 0; i < BONES.length; i++) { const par = rig.par[i] < 0 ? rig.base : rig.cq[rig.par[i]]; q2.copy(par).multiply(from[i]); if (use[i]) q2.premultiply(R[i]); rig.cq[i].copy(q2); rig.bones[i].quaternion.copy(q3.copy(par).invert()).multiply(q2); use[i] = false; }
  }
  // ---- 녹화한 사람 동작(걷기·조깅·전력 질주·슬라이딩·맞고 비틀거리기·춤). 뼈마다 돌림값을 1/30초 간격으로 담아 두었다
  const NB = BONES.length, MV = {}; for (const k in moves.clips) { const c = moves.clips[k]; MV[k] = { d: c.d, n: c.n, loop: c.loop, hit: c.hit, st: c.st * (k === 'sprint' ? 1.5 : 1.15), q: Float32Array.from(c.q), y: c.y.map(v => v * (k === 'jog' ? .5 : k === 'sprint' ? .7 : 1)) }; }
  const TQ = BONES.map(() => new Q4()), TB = BONES.map(() => new Q4()), qa = new Q4();
  // u: 0~1(되풀이 동작은 넘으면 처음으로). out에 뼈 돌림값을 채우고 골반 높이 차를 돌려준다
  function samp(c, u, out) {
    const f = c.loop ? (u - Math.floor(u)) * c.n : clamp(u, 0, 1) * (c.n - 1), i0 = Math.min(c.n - 1, Math.floor(f)), i1 = c.loop ? (i0 + 1) % c.n : Math.min(i0 + 1, c.n - 1), t = f - i0;
    for (let b = 0; b < NB; b++) { out[b].fromArray(c.q, (i0 * NB + b) * 4); qa.fromArray(c.q, (i1 * NB + b) * 4); out[b].slerp(qa, t); }
    return lerp(c.y[i0], c.y[i1], t);
  }
  // 보폭 맞추기: 섞은 비율마다 재어 둔 한 걸음(두 발) 길이와, 다리 벌림을 줄이고 늘릴 때 쓰는 허벅지 평균 자세
  const STEP = [[1.35, 1.95, 2.92, 3.8, 4.61, 5.23], [5.23, 5.29, 5.43, 5.46, 5.4, 5.2]], stepOf = (T, t) => { const f = clamp(t, 0, 1) * 5, i = Math.min(4, f | 0); return lerp(T[i], T[i + 1], f - i); }, LEG = ['L_Thigh', 'R_Thigh'].map(n => BI[n]);
  for (const k of ['idle', 'walk', 'jog', 'sprint']) { const c = MV[k]; c.leg = LEG.map(b => { const m = [0, 0, 0, 0]; for (let i = 0; i < c.n; i++) { const o = (i * NB + b) * 4, sg = c.q[o] * c.q[b * 4] + c.q[o + 1] * c.q[b * 4 + 1] + c.q[o + 2] * c.q[b * 4 + 2] + c.q[o + 3] * c.q[b * 4 + 3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) m[j] += sg * c.q[o + j]; } return new Q4(...m).normalize(); }); }
  // 관절이 1초에 돌 수 있는 한계(라디안): 동작이 바뀌는 순간 팔다리가 순간 이동하듯 튀지 않게 한다
  const TURN = BONES.map(n => /Thigh|Calf|Foot/.test(n) ? 24 : /Arm|Forearm/.test(n) ? 15 : 9), qm = new Q4();
  const sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  // 한 선수의 동작: 빠르기에 맞춰 걷기·조깅·질주를 섞고, 차기·뺏기·밀기는 손으로 만든 동작을 얹는다. 머리는 공을 본다
  // 잔디에서 미끄러지는 동안: 몸이 잔디에 튀며 떨리고, 뒤로 짚은 팔이 흔들리고, 앞다리는 끝까지 뻗는다
  function slide(p, w, time) { if (w <= 0) return; const t = time * 27 + p.i, a = Math.sin(t), b = Math.sin(t * .63 + 1); set('Spine1', (.030 * a - .05) * w, .035 * b * w); set('Head', -.07 * a * w); set('L_UpperArm', .10 * b * w, .13 * a * w); set('R_UpperArm', -.08 * a * w, .13 * b * w); set('L_Forearm', .12 * a * w); set('R_Forearm', .12 * b * w); set('L_Calf', .06 * b * w); set('R_Calf', .06 * a * w); }
  function animate(rig, p, dt, hasBall, time, B, wind = -1) {
    const h = Math.max(dt, .001), mvd = hyp(p.x - rig.px, p.z - rig.pz), jumped = mvd > 2.5 || rig.tp, v = jumped ? rig.v : mvd / h; rig.px = p.x; rig.pz = p.z; if (jumped) { rig.fresh = true; rig.pd = p.dir; rig.pw = 0; rig.tp = false; } const v0 = rig.v; rig.v += (Math.min(v, 11) - rig.v) * Math.min(1, 10 * dt); rig.ac = (rig.ac || 0) + (clamp((rig.v - v0) / h, -14, 14) - (rig.ac || 0)) * Math.min(1, 6 * dt);
    let dd = p.dir - (rig.pd === undefined ? p.dir : rig.pd); dd = Math.atan2(Math.sin(dd), Math.cos(dd)); rig.pd = p.dir; rig.tr += (clamp(dd / h, -5, 5) - rig.tr) * Math.min(1, 5 * dt);
    // 보이는 몸 방향: 찰 때 규칙 속 방향은 한순간에 바뀌므로, 몸은 빠르게 돌아가는 것으로 보이게 한다
    if (rig.yaw === undefined || jumped) rig.yaw = p.dir; else { let a = p.dir - rig.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); const kick = p.act === 'kick' || p.act === 'head' || p.act === 'over'; rig.yaw += clamp(a * Math.min(1, (kick ? 26 : 20) * dt), -(kick ? 20 : 13) * dt, (kick ? 20 : 13) * dt); }
    const act = p.act, sp = rig.v; let yM = 0, low = false, fast = false, flip = false, hop = 0;
    if (act === 'tackle') { const u = clamp(1 - p.actT / .42, 0, 1); yM = samp(MV.slideA, u * .74, TQ); slide(p, ez(u * 1.6 - .5), time); low = true; }   // 녹화 동작의 끝 3분의 1은 거의 멈춰 있어, 미끄러지는 내내 조금씩 움직이게 나눠 쓴다
    else if (act === 'over') { const u = clamp(1 - p.actT / .38, 0, 1); yM = samp(MV.knock, .1 + .3 * u, TQ) + .62 * Math.sin(Math.PI * (.35 + .65 * u)); set('R_Thigh', -1.5 * (1 - u) - .2); set('R_Calf', .15); set('L_Thigh', .5 * (1 - u)); set('L_Calf', .9 * (1 - u)); low = true; fast = true; }   // 오버헤드킥: 뒤로 넘어지는 녹화 동작을 공중에 띄우고 차는 다리를 머리 위로 올린다
    else if (act === 'down' && p.side === 9) { const t = 1.2 - p.actT; yM = t < .22 ? samp(MV.knock, .4 + .6 * t / .22, TQ) : samp(MV.getup, (t - .22) / .98, TQ); low = true; }   // 등으로 떨어졌다가 일어난다
    else if (act === 'down') { const u = clamp(1 - p.actT / .5, 0, 1); yM = u < .2 ? samp(MV.slideA, .74 + .26 * u / .2, TQ) : samp(MV.slideC, (u - .2) / .8, TQ); if (u < .5) slide(p, 1 - ez(u / .5), time); low = true; }
    else if (act === 'stun') yM = samp(MV.hit, clamp(1 - p.actT / .45, 0, 1), TQ);
    else if (act === 'cheer' && (p.i & 1) && sp < 1.7) yM = samp(MV.dance, time / MV.dance.d + p.i * .37, TQ);
    else {
      let a, b, t, ua; if (sp < 1.7) { a = MV.idle; b = MV.walk; t = sm(sp / 1.7); } else if (sp < 4.2) { a = MV.walk; b = MV.jog; t = sm((sp - 1.7) / 2.5); } else { a = MV.jog; b = MV.sprint; t = sm((sp - 4.2) / 2.4); }
      const run = b !== MV.walk, st = !run ? 1.35 : stepOf(STEP[b === MV.jog ? 0 : 1], t), cd = !run ? sp / st : 1.26 + .1 * (sp - 1.7), open = run ? clamp(sp / cd / st * 1.2, .4, 1.6) : 1;   // cd: 1초에 걷는 걸음(두 발), open: 다리 벌림
      if (sp > .25) rig.ph += dt * 6.283 * cd; const u = rig.ph / 6.283; ua = a === MV.idle ? time / a.d + p.i * .13 : a === MV.jog ? u - .12 : u;
      const ya = samp(a, ua, TQ), yb = samp(b, b === MV.jog ? u - .12 : u, TB); for (let i = 0; i < NB; i++) TQ[i].slerp(TB[i], t); yM = lerp(ya, yb, t);
      if (open !== 1) for (let j = 0; j < 2; j++) { qm.copy(a.leg[j]).slerp(b.leg[j], t); TQ[LEG[j]].copy(qm.slerp(TQ[LEG[j]], open)); }
      // 차기: 녹화한 사람의 차는 동작. 공은 누르는 순간 나가므로 발이 닿는 때부터 틀고, 슛을 모으는 동안에는 다리를 뒤로 뺀다
      const kc = MV.kick11_01; let kw = 0, kt = 0;
      if (act === 'kick' && lastB) { if (!rig.kOn) { rig.kOn = true; const bs = B && isFinite(B.vx) ? hyp(B.vx, B.vz) : 16; rig.kW = clamp(.5 + (bs - 8) / 20, .5, 1); } kw = rig.kW * sm(p.actT / .1); kt = kc.hit * kc.d - .03 + (.38 - p.actT); fast = true; }
      else { rig.kOn = false; if (wind >= 0) { kw = Math.min(1, wind / .14) * .9; kt = kc.hit * kc.d - .3 + Math.min(wind, .21); } }
      // 헤딩: 뜬 공이 가까이 오면 미리 뛰어오르며 몸을 젖히고, 맞히는 순간 이마를 앞으로 내민다
      const near = B && !p.gk && B.owner < 0 && lastB.y > 1.45 && lastB.y < 3.4 && B.vy < 1.5 && !(rig.trT > 0) && hyp(B.x - p.x, B.z - p.z) < 1.8 ? 1 : 0; rig.hj = (rig.hj || 0) + ((act === 'head' || (near && !(rig.hl >= 0)) ? 1 : 0) - (rig.hj || 0)) * Math.min(1, (act === 'head' ? 30 : near ? 7 : rig.hl >= 0 ? 8 : 5) * dt);
      if (rig.hj < .06 && act !== 'head') rig.hl = -1;   // 헤딩하고 내려오는 자세를 땅에 닿을 때까지 이어 간다
      if (rig.hj > .02) { const w = rig.hj, snap = act === 'head' ? Math.sin(Math.PI * clamp((1 - p.actT / .38) * 1.6, 0, 1)) : 0, yj = samp(MV.jumpA, .42, TB); for (let i = 0; i < NB; i++) TQ[i].slerp(TB[i], w); yM = lerp(yM, yj, w); 
        if (act === 'head') rig.hl = clamp(1 - p.actT / .38, 0, 1); else if (rig.hl >= 0) rig.hl = 1; const hu = rig.hl ?? -1, fall = hu < 0 ? 0 : ez((hu - .30) / .70), arch = hu < 0 ? 1 : 1 - ez(hu / .3);   // arch: 뜨며 젖힌 정도, fall: 내려오는 정도
        hop = w * .42 * (1 - .86 * fall * fall); { const tk = snap * .42 + arch * -.18, ex = 1 - fall; set('L_Thigh', (-tk + .22 * fall) * w); set('R_Thigh', (-tk * .7 - .10 * fall) * w); set('L_Calf', (arch * .55 - .75 * fall) * w * (.4 + .6 * ex)); set('R_Calf', (arch * .35 - .35 * fall) * w); setArm('L_UpperArm', (.25 * arch - .75 * fall) * w, (.75 * snap - .35 * arch) * w); setArm('R_UpperArm', (-.25 * arch + .75 * fall) * w, (.75 * snap - .35 * arch) * w); set('L_Forearm', -.45 * snap * w); set('R_Forearm', -.45 * snap * w); }
        set('Spine1', (snap * .75 - (1 - snap) * .28 * (1 - .7 * fall)) * w); set('Neck', snap * .35 * w); set('Head', (snap * .5 - .15) * w); fast = act === 'head'; }
      // 가슴 트래핑: 뜬 공을 받는 순간 가슴을 뒤로 젖히고 두 팔을 벌려 죽인다
      if (hasBall && !rig.had && lastB.y > .75 && !p.gk) rig.trT = .42; rig.had = hasBall; if (rig.trT > 0) { rig.trT -= dt; const w = Math.sin(Math.PI * clamp(rig.trT / .42, 0, 1)); set('Spine1', -.5 * w); set('Spine', -.2 * w); setArm('L_UpperArm', -.8 * w, .4 * w); setArm('R_UpperArm', .8 * w, -.4 * w); hop = Math.max(hop, .05 * w); }
      if (kw > 0) { const yk = samp(kc, kt / kc.d, TB); for (let i = 0; i < NB; i++) TQ[i].slerp(TB[i], kw); yM = lerp(yM, yk, kw); }
    }
    if (!low && !(rig.trT > 0) && !(rig.hj > .02) && act !== 'kick') { const br = .012 + .03 * (rig.pant || 0) * (1 - clamp(sp / 7, 0, 1)); set('Spine2', -br * Math.sin(time * (2.2 + 3.4 * (rig.pant || 0)) + rig.blink * 3)); }
    if (!low && !act && !p.gk && sp > 1.5 && !(rig.hj > .02) && !(rig.trT > 0)) { const q = rig.blink * 2.7, a = Math.min(1, sp / 5); set('L_Forearm', Math.sin(q) * .24 * a); set('R_Forearm', Math.sin(q * 1.7 + 1) * .24 * a); set('L_Clavicle', 0, Math.sin(q * 2.3) * .07 * a); set('R_Clavicle', 0, Math.sin(q * 3.1) * .07 * a); if (!(hasBall && lastB.y > .75)) set('Spine1', Math.sin(q * 1.3 + 2) * .07 * a); }   // 뛰는 버릇이 저마다 조금씩 다르다
    if (!low && !act && !p.gk) { clD.setFromAxisAngle(AY, .03 + .11 * clamp(sp / 4, 0, 1)); clU.copy(clD).invert(); TQ[BI.L_Clavicle].multiply(clD); TQ[BI.R_Clavicle].multiply(clU); TQ[BI.L_UpperArm].premultiply(clU); TQ[BI.R_UpperArm].premultiply(clD); }   // 달릴 때 으쓱 올라간 어깨를 내려 목이 드러나게 한다. 팔이 벌어진 정도는 그대로 둔다
    const k = rig.fresh ? 1 : 1 - Math.exp(-(low || fast ? 34 : 20) * dt); rig.fresh = false; { const lim = k === 1 ? 9 : act === 'over' || act === 'head' ? 1.6 : 1; for (let i = 0; i < NB; i++) { const an = rig.mq[i].angleTo(TQ[i]); if (k === 1) rig.mq[i].copy(TQ[i]); else rig.mq[i].slerp(TQ[i], an > .01 ? Math.min(k, TURN[i] * lim * dt / an) : k); } } rig.my += (yM + hop / 1.15 - rig.my) * k; rig.fl = (rig.fl || 0) + ((flip ? 1 : 0) - (rig.fl || 0)) * Math.min(1, (flip ? 26 : 9) * dt);
    // 차기·뺏기·밀기·두 팔 든 환호는 손으로 만든 동작: 잠깐 섞어 넣었다가 뺀다
    const wantP = act === 'poke' || act === 'push' || (act === 'cheer' && !(p.i & 1) && sp < 1.7) ? 1 : 0; rig.pw += (wantP - rig.pw) * Math.min(1, (wantP ? 15 : act ? 22 : 12) * dt); let yP = rig.yp || 0;
    if (wantP) {   // 끝난 뒤에는 마지막 손동작 자세에서 녹화 동작으로 스르르 넘어간다
    const A = Math.min(1, sp / 6.5);
    const s = Math.sin(rig.ph), c = Math.cos(rig.ph); let thL = A * (.85 * s - .12), thR = A * (-.85 * s - .12), knL = A * (.25 + 1.15 * Math.max(0, -c)), knR = A * (.25 + 1.15 * Math.max(0, c));
    let aL = -A * .8 * s, aR = A * .8 * s, lowL = -.6, lowR = .6, el = -(.22 + 1.05 * A), lean = .04 + .17 * A, tz = 0, tw = 0, y = .035 * A * Math.abs(c), head = 0;
    if (act === 'kick') { const u = clamp(1 - p.actT / .38, 0, 1); if (u < .28) { thR = lerp(thR, .95, u / .28); knR = lerp(knR, 1.35, u / .28); } else if (u < .52) { const w = (u - .28) / .24; thR = lerp(.95, -1.35, w); knR = lerp(1.35, .08, w); } else { const w = (u - .52) / .48; thR = lerp(-1.35, thR, w); knR = lerp(.1, knR, w); } thL *= .3; knL = .25; aL = .7; aR = -.5; lowL = -.1; lean = -.1; }
    else if (act === 'push') { const k = Math.sin(clamp(1 - p.actT / .32, 0, 1) * Math.PI); lean = .1 + .45 * k; tz = .28 * k; aL = .5 * k; aR = -.9 * k; lowR = lerp(lowR, .15, k); el = -1.3; }
    else if (act === 'poke') { const k = Math.sin(clamp(1 - p.actT / .3, 0, 1) * Math.PI); thR = lerp(thR, -1.15, k); knR = lerp(knR, .05, k); thL = lerp(thL, .3, k); knL = lerp(knL, .6, k); lean = lerp(lean, .2, k); aL = lerp(aL, .7, k); aR = lerp(aR, -.5, k); y -= .05 * k; }
    else if (act === 'cheer') { const j = Math.abs(Math.sin(time * 5 + rig.ph)); y = j * .28; lowL = 1.55; lowR = -1.55; aL = aR = -.2; el = -.5 - .3 * j; thL = -.1; thR = -.1; knL = knR = .3 * (1 - j); lean = -.08; }
    else if (hasBall && p.gk) { aL = aR = -.9; el = -1.5; lowL = -.75; lowR = .75; }
    set('Spine1', lean, tz * .5); set('Spine', 0, 0, tw); set('Head', -lean * .7 + head);
    setArm('L_UpperArm', lowL, aL); setArm('R_UpperArm', lowR, aR); set('L_Forearm', el); set('R_Forearm', el);
    set('L_Thigh', thL); set('R_Thigh', thR); set('L_Calf', knL); set('R_Calf', knR); set('L_Foot', -.15 * A * Math.max(0, s)); set('R_Foot', -.15 * A * Math.max(0, -s));
    applyPose(rig); for (let i = 0; i < NB; i++) rig.pq[i].copy(rig.bones[i].quaternion); yP = rig.yp = y * 1.15;
    }
    // 머리와 목이 공을 따라 돈다(달릴 때는 조금만)
    let lk = 0; if (B && !low && act !== 'cheer' && !hasBall) { const a = Math.atan2(B.z - p.z, B.x - p.x) - rig.yaw; lk = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.15, 1.15) * (sp > 5 ? .45 : .9); }
    rig.lk += (lk - rig.lk) * Math.min(1, 6 * dt); { const w = low || (act && act !== 'cheer') || p.gk || rig.trT > 0 || rig.hj > .05 ? 0 : 1; rig.upr = (rig.upr || 0) + (w * (.10 * sm((sp - 1) / 2.5) + .16 * sm((sp - 2.6) / 2.2) + .08 * sm((sp - 5) / 2)) - (rig.upr || 0)) * Math.min(1, 9 * dt); }   // 녹화 동작은 달릴 때 몸을 28~36도나 숙인다. 사람처럼 12~18도로 세우고 고개는 앞을 보게 둔다
    const ur = rig.upr, tl = Math.abs(rig.lk) > .02 ? rig.lk : 0; if (tl) set('Spine2', 0, 0, -tl * .15); if (ur > .004) { bendX('Spine', -ur * .42); bendX('Spine1', -ur * .34); bendX('Spine2', -ur * .24); addArm('L_UpperArm', -ur * .62, -ur * .5); addArm('R_UpperArm', ur * .62, -ur * .5); } rig.fly = (rig.fly || 0) + ((act === 'cheer' && sp > 1.7 ? 1 : 0) - (rig.fly || 0)) * Math.min(1, (act === 'cheer' ? 6 : 14) * dt);
      // 팔은 옆으로 덜 벌리고 조금 앞에서 흔든다 if (tl || ur > .004) { set('Neck', -ur * .35, 0, -tl * .3); set('Head', ur * (hasBall ? 1.75 : 1.3), 0, -tl * .5); }
    applyPose(rig, rig.mq); if (rig.pw > .01) for (let i = 0; i < NB; i++) rig.bones[i].quaternion.slerp(rig.pq[i], rig.pw);
    rig.g.position.set(p.x, lerp(rig.my * 1.15, yP, rig.pw), p.z); rig.g.rotation.y = Math.PI / 2 - rig.yaw + Math.PI * (rig.fl || 0); rig.tilt.rotation.x = low || jumped ? 0 : clamp(rig.ac * .022, -.16, .2); rig.tilt.rotation.z = low ? 0 : clamp(rig.tr * sp * .022, -.3, .3); if (p.gk) rig.tilt.position.set(0, 0, 0);
  }

  // ---- 골키퍼 동작: 준비 자세·옆걸음·몸 던지기·일어나기·잡기·굴리기·던지기·차기.
  //      자세를 숫자 묶음으로 만든 다음 뼈에 입힌다. 동작이 바뀌는 순간에는 0.12초 동안 앞 자세에서 이어 붙인다.
  //      몸 던지기의 기울기·높이는 경기 계산(sim.js)과 같은 식(diveShape)을 써서 보이는 손과 실제로 막는 자리가 같다
  const HIP = .895, SC = 1.15, KP = ['thL', 'thR', 'knL', 'knR', 'abL', 'abR', 'lowL', 'lowR', 'aL', 'aR', 'elL', 'elR', 'lean', 'bend', 'twist', 'head', 'roll', 'ph', 'ftL', 'ftR'];
  const ez = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  // 시간표: kf(u, 때0, 값0, 때1, 값1, ...)
  const kf = (u, ...k) => { if (u <= k[0]) return k[1]; for (let i = 2; i < k.length; i += 2) if (u <= k[i]) return lerp(k[i - 1], k[i + 1], ez((u - k[i - 2]) / (k[i] - k[i - 2]))); return k[k.length - 1]; };
  const FIELD = { kick: 1, cheer: 1, stun: 1, down: 1, tackle: 1, push: 1, poke: 1 };
  // ---- 팔을 손목 목표에 맞춘다(뼈 두 개). 공을 든 손, 땅 짚는 손에 쓴다
  const ikS = new V3(), ikE = new V3(), ikW = new V3(), ikD = new V3(), ikN = new V3(), ikA = new V3(), ikB = new V3(), ikC = new V3(), ikT = new V3(), ikPole = new V3(), ikQ = new Q4(), ikP = new Q4(), ikU0 = new Q4(), ikF0 = new Q4();
  function aim(bone, child, target) {   // 뼈가 child를 보던 방향을 target 쪽으로 돌린다
    bone.getWorldPosition(ikA); child.getWorldPosition(ikB); ikB.sub(ikA).normalize(); ikC.subVectors(target, ikA).normalize();
    ikQ.setFromUnitVectors(ikB, ikC); bone.getWorldQuaternion(ikP); ikQ.multiply(ikP); bone.parent.getWorldQuaternion(ikP); bone.quaternion.copy(ikP.invert().multiply(ikQ)); bone.updateMatrixWorld(true);
  }
  function armIK(rig, k, T, pole, w) {
    const up = rig.arms[k][0], fo = rig.arms[k][1], hand = rig.hands[k]; ikU0.copy(up.quaternion); ikF0.copy(fo.quaternion);
    up.getWorldPosition(ikS); if (!rig.L1) { fo.getWorldPosition(ikE); hand.getWorldPosition(ikW); rig.L1 = ikS.distanceTo(ikE); rig.L2 = ikE.distanceTo(ikW); }
    const L1 = rig.L1, L2 = rig.L2; ikD.subVectors(T, ikS); const d = clamp(ikD.length(), Math.abs(L1 - L2) + .02, (L1 + L2) * .995); ikD.normalize();
    const ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
    ikN.copy(pole).addScaledVector(ikD, -pole.dot(ikD)); if (ikN.lengthSq() < 1e-6) ikN.set(0, -1, 0); ikN.normalize();
    ikE.copy(ikS).addScaledVector(ikD, L1 * ca).addScaledVector(ikN, L1 * sa); ikW.copy(ikS).addScaledVector(ikD, d);
    aim(up, fo, ikE); aim(fo, hand, ikW);
    if (w < 1) { up.quaternion.slerpQuaternions(ikU0, ikQ.copy(up.quaternion), w); fo.quaternion.slerpQuaternions(ikF0, ikP.copy(fo.quaternion), w); up.updateMatrixWorld(true); }
  }
  // 골 넣고 달릴 때: 두 팔을 비행기처럼 펴거나, 한 팔을 치켜든다(손끝이 갈 자리를 정하고 팔을 맞춘다)
  const jT = new V3(), jP = new V3();
  function joyArms(rig, p, time) {
    const f = ez(clamp(rig.fly, 0, 1)), c = Math.cos(rig.yaw), n = Math.sin(rig.yaw), one = p.i % 3 === 1, sw = Math.sin(time * 9 + p.i); rig.g.updateMatrixWorld(true);
    for (let k = 0; k < 2; k++) { const up = rig.arms[k][0]; up.getWorldPosition(jT); const m = k ? -1 : 1, lx = n * m, lz = -c * m; let o, h, w;   // o: 옆, h: 위, w: 앞
      if (one) { if (!k) continue; o = .10; h = .50 + .05 * sw; w = .10; jP.set(lx + c * .3, 0, lz + n * .3); }
      else { o = .49; h = .07 + .05 * sw * m; w = -.05; jP.set(-c * .6, -1, -n * .6); }
      jT.x += lx * o + c * w; jT.y += h; jT.z += lz * o + n * w; armIK(rig, k, jT, jP, f); }
  }
  // ---- 디딤발: 땅에 닿은 발은 뗄 때까지 그 자리에 붙잡고, 땅속으로 들어간 발은 들어 올린다(다리 뼈 두 개를 거꾸로 맞춘다)
  const toe0 = men.src.getObjectByName('Bip01_L_Toe0').getWorldPosition(new V3()).y, ank0 = men.src.getObjectByName('Bip01_L_Foot').getWorldPosition(new V3()).y, fT = new V3(), fA = new V3(), fQ = new Q4(), fP = new Q4(), fQ2 = new Q4(), toeS = (() => { const a = men.src.getObjectByName('Bip01_L_Foot').getWorldPosition(new V3()), t = men.src.getObjectByName('Bip01_L_Toe0').getWorldPosition(new V3()); return Math.atan2(a.y - t.y, hyp(t.x - a.x, t.z - a.z)); })();
  function legIK(L, T, fx, fz) {
    L.hip.getWorldPosition(ikS); if (!L.l1) { L.knee.getWorldPosition(ikE); L.ank.getWorldPosition(ikW); L.l1 = ikS.distanceTo(ikE); L.l2 = ikE.distanceTo(ikW); }
    ikD.subVectors(T, ikS); const d = clamp(ikD.length(), Math.abs(L.l1 - L.l2) + .02, (L.l1 + L.l2) * .998); ikD.normalize(); const ca = clamp((L.l1 * L.l1 + d * d - L.l2 * L.l2) / (2 * L.l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
    L.knee.getWorldPosition(ikE); ikN.subVectors(ikE, ikS); ikN.x += fx * .25; ikN.z += fz * .25; ikN.addScaledVector(ikD, -ikN.dot(ikD)); if (ikN.lengthSq() < 1e-6) return; ikN.normalize();
    L.ank.getWorldQuaternion(fQ); ikE.copy(ikS).addScaledVector(ikD, L.l1 * ca).addScaledVector(ikN, L.l1 * sa); ikW.copy(ikS).addScaledVector(ikD, d); aim(L.hip, L.knee, ikE); aim(L.knee, L.ank, ikW);
    L.knee.getWorldQuaternion(fP); L.ank.quaternion.copy(fP.invert().multiply(fQ)); L.ank.updateMatrixWorld(true);
  }
  function feet(rig, p, dt) {
    const F = rig.ft || (rig.ft = ['L', 'R'].map(s => ({ hip: rig.man.getObjectByName('Bip01_' + s + '_Thigh'), knee: rig.man.getObjectByName('Bip01_' + s + '_Calf'), ank: rig.man.getObjectByName('Bip01_' + s + '_Foot'), toe: rig.man.getObjectByName('Bip01_' + s + '_Toe0'), on: false, x: 0, z: 0, ox: 0, oz: 0, oy: 0, rx: 0, rz: 0, t: new V3() })));
    const lying = p.act === 'tackle' || p.act === 'down' || p.act === 'over' || p.act === 'dive' || p.act === 'up', hop = p.act === 'jump' || p.act === 'head' || (rig.hj || 0) > .1, sc = 1.15 * rig.tall, fx = Math.cos(rig.yaw), fz = Math.sin(rig.yaw); rig.g.updateMatrixWorld(true);
    { let m = 9; for (const L of F) { L.toe.getWorldPosition(fT); m = Math.min(m, fT.y - toe0 * sc); } const w = lying || hop || (p.gk && p.act) ? 0 : Math.max(0, m - .035) * .62; rig.sink = (rig.sink || 0) + (w - (rig.sink || 0)) * Math.min(1, 30 * dt); if (rig.sink > .002) { rig.g.position.y -= rig.sink; rig.g.updateMatrixWorld(true); } }   // 두 발이 다 뜨는 순간 너무 높이 솟지 않게 몸을 낮춘다
    for (const L of F) { L.toe.getWorldPosition(fT); const sp = hyp(fT.x - L.rx, fT.z - L.rz) / Math.max(dt, .002), tele = sp > 40; L.rx = fT.x; L.rz = fT.z; const h = fT.y - toe0 * sc;
      if (tele || lying || hop || dt <= 0) { if (dt > 0) L.on = false; }
      else if (!L.on) { if (h < .05 && sp < Math.max(2.2, rig.v * .62)) { L.on = true; L.x = fT.x + L.ox; L.z = fT.z + L.oz; if (api.onStep && rig.v > 1.5) api.onStep(p, rig.v); } }
      else if (h > .095 || hyp(fT.x - L.x, fT.z - L.z) > .34) L.on = false;
      if (tele) L.ox = L.oz = L.oy = 0;
      const q = L.on ? 1 : Math.min(1, 13 * dt), tx = L.on ? L.x - fT.x : 0, tz = L.on ? L.z - fT.z : 0; L.ox += (tx - L.ox) * q; L.oz += (tz - L.oz) * q; L.ank.getWorldPosition(fA);
      const up = lying ? 0 : Math.max(0, -h, ank0 * sc * .92 - fA.y), dn = L.on && !hop && h > .004 ? -Math.min(h, .05) : 0; L.oy += (up + (up > 0 ? 0 : dn) - L.oy) * Math.min(1, 26 * dt);
      if (Math.abs(L.ox) + Math.abs(L.oz) + Math.abs(L.oy) > .003) { fA.x += L.ox; fA.z += L.oz; fA.y += L.oy; legIK(L, fA, fx, fz); } L.toe.getWorldPosition(L.t); L.h = h;
      if (!rig.dim) {   // 뒤꿈치가 들리면 앞코는 땅에 남아 신발이 발볼에서 휜다
        if (!L.q0) { L.q0 = L.toe.quaternion.clone(); L.tb = 0; } L.ank.getWorldPosition(fA); const hx = L.t.x - fA.x, hz = L.t.z - fA.z, hh = hyp(hx, hz), pit = Math.atan2(fA.y - L.t.y, hh) - toeS, near = clamp((.10 - (L.t.y - toe0 * sc)) / .07, 0, 1), want = lying || hh < .02 ? 0 : clamp(pit, 0, .80) * near;
        L.tb += (want - L.tb) * (dt > 0 ? Math.min(1, 28 * dt) : 0); if (L.tb > .01 || L.tw) { L.toe.quaternion.copy(L.q0); L.tw = L.tb > .01; if (L.tw) { L.ank.getWorldQuaternion(fQ); fT.set(-hz / (hh || 1), 0, hx / (hh || 1)); fP.setFromAxisAngle(fT, L.tb); L.toe.quaternion.premultiply(fP.premultiply(fQ2.copy(fQ).invert()).multiply(fQ)); } L.toe.updateMatrixWorld(true); } } }
  }
  // 표정과 몸 상태: 깜빡임, 가쁜 숨, 힘주는 얼굴, 웃음. 뛴 만큼 땀이 배고 넘어지면 흙이 묻는다
  function living(rig, p, dt, time) {
    const U = rig.U, run = clamp((rig.v - 2) / 6, 0, 1); rig.wet = Math.min(1, rig.wet + dt * (.0012 + run * .009)); if ((p.act === 'tackle' || p.act === 'down' || p.act === 'dive' || p.act === 'over') && rig.wa !== p.act) rig.mud = Math.min(1, rig.mud + (p.act === 'down' ? .06 : .2)); rig.wa = p.act; U.uWet.value = rig.wet; U.uMud.value = rig.mud;
    { const l = rig.bones[BI.L_Calf].matrixWorld.elements, r = rig.bones[BI.R_Calf].matrixWorld.elements, v = clamp(((l[12] - r[12]) * Math.cos(p.dir) + (l[14] - r[14]) * Math.sin(p.dir)) / .55, -1, 1); U.uRun.value.y += (v - U.uRun.value.y) * Math.min(1, dt * 14); }
    const f = rig.ft; if (f) U.uLeg.value.set(f[0].on ? 1 : .15, f[1].on ? 1 : .15).multiplyScalar(run * .8 + .2);
    if (rig.face && rig.dim) rig.face.morphTargetInfluences.fill(0); else if (rig.face) { const I = rig.face.morphTargetInfluences, bp = 2.6 + rig.blink * .7, b = (((time + rig.blink) % bp) + bp) % bp, k = Math.min(1, 9 * dt); rig.pant = (rig.pant || 0) + (run - (rig.pant || 0)) * Math.min(1, .4 * dt); { const lid = rig.lid + .012 * Math.sin(rig.blink * 7.3); I[0] = b < .16 ? lid + (1 - lid) * Math.sin(b / .16 * Math.PI) : lid; }   /* 눈꺼풀이 눈동자 위를 살짝 덮는다(부릅뜬 눈 막기) */ I[1] += (clamp(.12 + rig.pant * .75 + .22 * Math.sin(time * (3.2 + rig.pant * 3) + rig.blink * 3) * (.3 + rig.pant), 0, 1) - I[1]) * k; I[2] += ((p.act === 'cheer' ? 1 : 0) - I[2]) * k; I[3] += ((p.act === 'kick' || p.act === 'tackle' || p.act === 'push' || p.act === 'head' || p.act === 'dive' || p.act === 'over' ? 1 : run * .25) - I[3]) * k; }
  }
  const legPh = (th, kn) => (HIP - .399 * (1 - Math.cos(th)) - .397 * (1 - Math.cos(th + kn))) * SC;   // 무릎을 굽힌 만큼 낮아진 골반 높이
  // 몸을 던질 때의 두 손: 몸이 뻗은 끝에 나란히 모으고, 공이 손 닿는 곳에 오면 공을 따라간다. 막았는지는 sim.js가 정하고 여기는 보이는 팔만 맞춘다
  const dA = new V3(), dL = new V3(), dT = new V3(), dH = new V3(), dP = new V3();
  function diveArms(rig, p, dt, inHand, B, ph, roll) {
    const K = rig.k, D = diveOf(p.side), sg = p.side < 0 ? -1 : 1, u = clamp(1 - p.actT / D.dT, 0, 1), a = Math.abs(roll), c = Math.cos(p.dir), n = Math.sin(p.dir), dx = -n * sg, dz = c * sg, w = ez((u - .06) / .26) * (inHand ? 1 : 1 - ez((u - .84) / .16)); if (w <= 0) return;
    dA.set(dx * Math.sin(a), Math.cos(a), dz * Math.sin(a)); dL.set(dx * Math.cos(a), -Math.sin(a), dz * Math.cos(a));   // dA: 몸이 뻗은 방향, dL: 아래쪽 팔이 있는 옆
    dT.set(c * .16, 0, n * .16).addScaledVector(dA, 1.30);
    if (!inHand) { dH.set(B.x - p.x, B.y - ph, B.z - p.z); const up = dH.dot(dA), k = ez((1.95 - dH.length()) / .75) * ez((up - .1) / .4); if (k > 0) dT.lerp(dH, k); }
    if (!K.dv) K.dv = new V3().copy(dT); else K.dv.lerp(dT, 1 - Math.exp(-20 * dt));
    rig.g.updateMatrixWorld(true); const low = sg > 0 ? 1 : 0; dP.set(c * .25, 0, n * .25);
    for (let k = 0; k < 2; k++) { const m = k === low ? 1 : -1; ikT.set(p.x, ph, p.z).add(K.dv).addScaledVector(dL, m * .115); ikT.y = Math.max(.08, ikT.y); ikPole.copy(dL).multiplyScalar(m).add(dP); armIK(rig, k, ikT, ikPole, w); }
  }
  function animateKeeper(rig, p, dt, inHand, time, B) {
    const K = rig.k || (rig.k = { vx: 0, vz: 0, sh: 0, act: null, t: 1, prev: {}, cur: {}, out: null, d: 1 }), o = K.cur, h = Math.max(dt, .001);
    const ivx = (p.x - rig.px) / h, ivz = (p.z - rig.pz) / h, q = Math.min(1, 12 * dt); rig.px = p.x; rig.pz = p.z; if (hyp(ivx, ivz) < 14) { K.vx += (ivx - K.vx) * q; K.vz += (ivz - K.vz) * q; }
    const cs = Math.cos(p.dir), sn = Math.sin(p.dir), vf = K.vx * cs + K.vz * sn, vr = K.vz * cs - K.vx * sn, v = hyp(vf, vr), act = p.act; rig.v = v;
    if (inHand && !K.held) K.cy = lastB.y;
    const dB = hyp(B.x - p.x, B.z - p.z); K.d += ((inHand ? .1 : clamp(1.3 - dB / 38, .45, 1)) - K.d) * Math.min(1, 4 * dt); const d = K.d;   // d: 공이 가까울수록 깊이 앉는다
    rig.yaw = p.dir; K.sh += dt * 6.283 * (Math.abs(vr) * 1.05 + Math.abs(vf) * .85); rig.ph += dt * 6.283 * (1.15 + .17 * v) * (v > .25 ? 1 : 0);
    // 기본: 무릎을 굽힌 준비 자세에 옆걸음·잔걸음
    const sS = Math.sin(K.sh), cS = Math.cos(K.sh), side = clamp(Math.abs(vr) / 2.4, 0, 1), fw = clamp(Math.abs(vf) / 2.6, 0, 1), th0 = -.5 * d, w = .2 * d + side * .2 * sS;
    o.thL = th0 + fw * .32 * sS; o.thR = th0 - fw * .32 * sS; o.knL = -2 * th0 + fw * .4 * Math.max(0, -cS); o.knR = -2 * th0 + fw * .4 * Math.max(0, cS); o.abL = w; o.abR = -w;
    { const a = side * .45 * Math.max(0, cS), b = side * .45 * Math.max(0, -cS); if (vr > 0) { o.knR += a; o.knL += b; } else { o.knL += a; o.knR += b; } }   // 가는 쪽 발은 벌릴 때, 따라가는 발은 모을 때 살짝 든다
    o.lowL = -.5 - .12 * d; o.lowR = -o.lowL; o.aL = o.aR = -.42 * d; o.elL = o.elR = -.35 - .8 * d; o.lean = .08 + .26 * d; o.bend = o.twist = o.roll = 0; o.head = -o.lean * .7;
    o.ph = (HIP - .796 * (1 - Math.cos(th0)) - .8 * (1 - Math.cos(w))) * SC + (d > .8 ? Math.sin(time * 9 + rig.ph) * .016 : 0) + side * .012 * Math.abs(sS);
    if (inHand) { o.lowL = -.75; o.lowR = .75; o.aL = o.aR = -.15; o.elL = o.elR = -1.2; }   // 공은 배 앞에 든다
    const run = act ? 0 : ez((vf - 2.8) / 1.6);   // 달려 나갈 때는 보통 달리기로
    if (run > 0) { const A = Math.min(1, v / 6.5), s = Math.sin(rig.ph), c = Math.cos(rig.ph), m = (k, x) => { o[k] = lerp(o[k], x, run); };
      m('thL', A * (.85 * s - .12)); m('thR', A * (-.85 * s - .12)); m('knL', A * (.25 + 1.15 * Math.max(0, -c))); m('knR', A * (.25 + 1.15 * Math.max(0, c))); m('abL', 0); m('abR', 0); m('lean', .04 + .17 * A); m('ph', (HIP + .035 * A * Math.abs(c)) * SC);
      if (!inHand) { m('lowL', -.6); m('lowR', .6); m('aL', -A * .8 * s); m('aR', A * .8 * s); m('elL', -(.22 + 1.05 * A)); m('elR', -(.22 + 1.05 * A)); } }
    let point = 0;
    if (act === 'dive') {   // 몸 던지기: 던진 쪽 다리로 차고 나가며 골반을 축으로 눕고, 두 팔을 몸의 축을 따라 머리 위로 뻗는다
      const D = diveOf(p.side), sg = p.side < 0 ? -1 : 1, u = clamp(1 - p.actT / D.dT, 0, 1), sh = diveShape(u, D.lv), k = ez(u / .42), dn = ez((u - .62) / .26), rB = lerp(-.62, 2.46, ez(u / .34)), rT = lerp(-.62, 2.2, k);
      o.roll = sg * sh.a; o.ph = sh.ph - (1 - k) * .13; if (sg > 0) { o.lowR = -rB; o.lowL = rT; } else { o.lowL = rB; o.lowR = -rT; }
      o.aL = o.aR = lerp(-.42, -.1, k); o.elL = o.elR = lerp(-1.15, .12, k); o.lean = lerp(.34, -.08, k); o.bend = sg * .2 * k * (1 - dn); o.head = lerp(-.2, .1, k);
      const push = lerp(-.5, .12, k), pk = lerp(1, .22, k), drive = lerp(-.5, -.95, k) + dn * .35, dk = lerp(1, 1.35, k) - dn * .3;
      if (sg > 0) { o.thR = push; o.knR = pk; o.thL = drive; o.knL = dk; o.abR = -.06; o.abL = .2 + .25 * k; } else { o.thL = push; o.knL = pk; o.thR = drive; o.knR = dk; o.abL = .06; o.abR = -.2 - .25 * k; }
      point = k;
    } else if (act === 'up') {   // 일어나기: 옆으로 누운 데서 무릎을 끌어당겨 웅크렸다가 선다
      const sg = p.side < 0 ? -1 : 1, u = clamp(1 - p.actT / GK.up, 0, 1), a = Math.PI / 2 * (1 - ez((u - .14) / .5)), t = u < .45 ? lerp(.35, 1.3, ez(u / .45)) : lerp(1.3, .5, ez((u - .45) / .55));
      o.roll = sg * a; o.thL = o.thR = -t; o.knL = o.knR = 1.9 * t; o.abL = .12; o.abR = -.12; o.ph = Math.max(.27, .13 + .915 * Math.cos(t) * Math.cos(a)); o.lean = lerp(-.05, .34, ez(u)); o.head = lerp(.1, -.2, u);
      if (!inHand) { const b = lerp(2.3, -.62, ez(u / .4)), c = lerp(2.1, -.62, ez(u / .4)); if (sg > 0) { o.lowR = -b; o.lowL = c; } else { o.lowL = b; o.lowR = -c; } o.aL = o.aR = kf(u, 0, -.1, .3, -1.15, .6, -.9, 1, -.42); o.elL = o.elR = kf(u, 0, .12, .3, -1.2, 1, -1.15); }   // 팔은 몸 앞으로 내려 땅을 짚는다
      point = 1 - ez(u / .4);
    } else if (act === 'jump') {   // 머리 위로 오는 공: 제자리에서 뛰어 두 손을 뻗는다
      const u = clamp(1 - p.actT / GK.jump, 0, 1), k = ez(u / .3), dn = ez((u - .72) / .28), t = lerp(-.5, .06, k) - dn * .3;
      o.lowL = -.55; o.lowR = .55; o.aL = o.aR = lerp(-.42, -2.95, k); o.elL = o.elR = lerp(-1.15, .1, k); o.thL = o.thR = t;   // 팔은 몸 앞으로 들어 올린다 o.knL = o.knR = -2 * Math.min(0, t) + .12; o.abL = .08; o.abR = -.08; o.lean = lerp(.34, -.1, k);
      o.ph = (HIP - .796 * (1 - Math.cos(t))) * SC + .55 * Math.sin(Math.PI * u); point = Math.sin(Math.PI * u);
    } else if (act === 'catch') {   // 잡기: 내민 두 손을 배 앞으로 당긴다
      const u = clamp(1 - p.actT / GK.catch, 0, 1), k = ez(u / .6), low = clamp((.95 - (K.cy ?? 1)) / .8, 0, 1) * Math.sin(Math.PI * clamp(u * 1.15, 0, 1)), th = lerp(th0, -1.2, low), kn = lerp(-2 * th0, 2.1, low);   // low: 낮은 공은 앉으며 주워 올린다
      o.lowL = lerp(-.62, -.75, k); o.lowR = -o.lowL; o.aL = o.aR = lerp(-.75, -.15, k); o.elL = o.elR = lerp(-.8, -1.2, k); o.lean = lerp(lerp(.3, .12, k), 1, low); o.thL = o.thR = th; o.knL = o.knR = kn; if (low > 0) o.ph = Math.min(o.ph, legPh(th, kn));
    } else if (act === 'block') {   // 서서 쳐내기: 공 쪽 팔(낮은 공은 다리도)을 뻗는다
      const sg = p.side < 0 ? -1 : 1, lv = clamp(Math.abs(p.side) - 1, 0, 1), u = clamp(1 - p.actT / .34, 0, 1), k = u < .3 ? ez(u / .3) : 1 - ez((u - .5) / .5), r = lerp(-.62, lerp(-.25, 1.5, lv), k), leg = k * clamp(1 - lv / .45, 0, 1);
      o.roll = sg * .24 * k;
      if (sg > 0) { o.lowR = -r; o.elR = lerp(o.elR, -.15, k); o.aR = lerp(o.aR, -.2, k); o.abR -= .5 * leg; o.knR = lerp(o.knR, .25, leg); o.thR = lerp(o.thR, -.1, leg); } else { o.lowL = r; o.elL = lerp(o.elL, -.15, k); o.aL = lerp(o.aL, -.2, k); o.abL += .5 * leg; o.knL = lerp(o.knL, .25, leg); o.thL = lerp(o.thL, -.1, leg); }
    } else if (act === 'roll') {   // 굴려 주기: 한 발 내딛고 낮게 앉으며 팔을 뒤에서 앞으로
      const u = clamp(1 - p.actT / GK.roll, 0, 1);
      o.thL = kf(u, 0, 0, .35, -1, .62, -1.1, 1, -.25); o.knL = kf(u, 0, .1, .35, 1.3, .62, 1.5, 1, .4); o.thR = kf(u, 0, 0, .35, .35, .62, .6, 1, .1); o.knR = kf(u, 0, .1, .35, 1.1, .62, 1.3, 1, .35); o.abL = .06; o.abR = -.06;
      o.ph = kf(u, 0, 1.01, .35, .82, .62, .75, 1, .98); o.lean = kf(u, 0, .1, .35, .5, .62, .78, 1, .2); o.head = -.35;
      o.lowR = .78; o.aR = kf(u, 0, -.15, .32, 1.05, .61, -.85, .85, -1.5, 1, -.5); o.elR = kf(u, 0, -1.2, .3, -.15, .62, -.08, 1, -.6); o.lowL = -.55; o.aL = kf(u, 0, -.15, .4, -.4, 1, -.3); o.elL = kf(u, 0, -1.2, .4, -.9, 1, -.7);
    } else if (act === 'throw') {   // 던지기: 몸을 뒤로 틀며 팔을 젖혔다가 머리 위로 넘긴다
      const u = clamp(1 - p.actT / GK.throw, 0, 1);
      o.lowR = -kf(u, 0, -.75, .3, 1.5, .54, 2.05, .8, -.2, 1, -.6); o.aR = kf(u, 0, -.15, .3, .95, .54, -.35, .8, -1.2, 1, -.4); o.elR = kf(u, 0, -1.2, .3, -.8, .54, .1, .8, -.3, 1, -.6);
      o.lowL = kf(u, 0, -.75, .3, -.2, .6, -.55, 1, -.6); o.aL = kf(u, 0, -.15, .3, -1.25, .54, -.3, .8, .35, 1, 0); o.elL = kf(u, 0, -1.2, .3, -.35, 1, -.6);
      o.twist = kf(u, 0, 0, .3, -.55, .54, .3, .8, .5, 1, 0); o.lean = kf(u, 0, .1, .3, -.12, .54, .25, .8, .42, 1, .1);
      o.thL = kf(u, 0, 0, .3, -.55, .6, -.4, 1, -.1); o.knL = kf(u, 0, .1, .3, .5, .6, .55, 1, .2); o.thR = kf(u, 0, 0, .3, .15, .6, .5, 1, .1); o.knR = kf(u, 0, .1, .3, .3, .6, .75, 1, .2); o.abL = .05; o.abR = -.05; o.ph = kf(u, 0, 1.01, .3, .97, .6, .93, 1, 1);
    } else if (act === 'punt') {   // 차기: 두 손으로 앞에 들었다가 떨어뜨리고, 한 발 딛고 크게 찬다
      const u = clamp(1 - p.actT / GK.punt, 0, 1), hold = 1 - ez((u - .3) / .15);
      o.thL = kf(u, 0, 0, .3, -.4, .5, -.1, .7, .15, 1, 0); o.knL = kf(u, 0, .1, .3, .5, .5, .3, .7, .2, 1, .15);
      o.thR = kf(u, 0, 0, .25, .3, .45, .95, .6, -1.25, .75, -1.75, 1, -.1); o.knR = kf(u, 0, .1, .45, 1.5, .57, .5, .62, .08, .75, .15, 1, .2); o.abL = .04; o.abR = -.04;
      o.lean = kf(u, 0, .1, .45, .2, .6, -.2, .75, -.3, 1, .05); o.ph = kf(u, 0, 1.01, .6, 1, .75, 1.09, 1, 1.01);
      o.lowL = lerp(.35, -.8, hold); o.lowR = lerp(.9, .8, hold); o.aL = lerp(.1, -1.2, hold); o.aR = lerp(.7, -1.2, hold); o.elL = lerp(-.3, -.5, hold); o.elR = lerp(-.4, -.5, hold); point = u > .45 && u < .8 ? 1 : 0;
    }
    // 발바닥: 종아리가 기운 만큼 되돌려 땅에 붙인다(몸을 던지거나 찰 때는 발끝을 편다)
    o.ftL = -(o.thL + o.knL) * .85 * (1 - point) + .45 * point; o.ftR = -(o.thR + o.knR) * .85 * (1 - point) + .45 * point;
    if (K.act !== act) { K.act = act; K.t = 0; for (const k of KP) K.prev[k] = K.out ? K.out[k] : o[k]; }
    K.t += dt; const out = K.out || (K.out = {}), b = ez(K.t / .12); for (const k of KP) out[k] = b >= 1 ? o[k] : lerp(K.prev[k], o[k], b);
    set('Spine1', out.lean, out.bend, out.twist); set('Head', out.head);
    setArm('L_UpperArm', out.lowL, out.aL); setArm('R_UpperArm', out.lowR, out.aR); set('L_Forearm', out.elL); set('R_Forearm', out.elR);
    set('L_Thigh', out.thL, out.abL); set('R_Thigh', out.thR, out.abR); set('L_Calf', out.knL); set('R_Calf', out.knR); set('L_Foot', out.ftL); set('R_Foot', out.ftR);
    applyPose(rig);
    // 골반을 축으로 눕힌다(발이 아니라): 기울인 만큼 자리를 옮겨 골반이 제자리에 있게 한다
    const a = out.roll; rig.tilt.rotation.set(0, 0, a); rig.tilt.position.set(HIP * Math.sin(a), HIP * (1 - Math.cos(a)), 0);
    rig.g.position.set(p.x, out.ph - HIP * SC, p.z); rig.g.rotation.y = Math.PI / 2 - p.dir;
    // ---- 손: 든 공은 자리를 먼저 정하고 두 손을 거기에 맞춘다. 공 없이 일어날 때는 두 손으로 땅을 짚는다
    if (act === 'dive') diveArms(rig, p, dt, inHand, B, out.ph, out.roll); else K.dv = null;
    rig.ball = null; const upU = act === 'up' ? clamp(1 - p.actT / GK.up, 0, 1) : 0, plant = act === 'up' && !inHand ? ez(upU / .18) * (1 - ez((upU - .42) / .2)) : 0;
    if (!inHand && plant <= 0) { K.held = false; return; }
    rig.g.updateMatrixWorld(true); const rx = -sn, rz = cs;   // (rx, rz): 골키퍼의 오른쪽
    if (!inHand) {
      const sg = p.side < 0 ? -1 : 1, dvx = rx * sg, dvz = rz * sg, top = sg > 0 ? 0 : 1;
      ikT.set(p.x + dvx * .32 + cs * .4, .07, p.z + dvz * .32 + sn * .4); ikPole.set(-cs * .5, 1, -sn * .5); armIK(rig, top, ikT, ikPole, plant);
      ikT.set(p.x + dvx * .98 + cs * .2, .07, p.z + dvz * .98 + sn * .2); ikPole.set(-cs, .4, -sn); armIK(rig, 1 - top, ikT, ikPole, plant);
      K.held = false; return;
    }
    const hb = K.hb || (K.hb = new V3()), u = act && GK[act] ? clamp(1 - p.actT / GK[act], 0, 1) : 0, toLocal = v => { const dx = v.x - p.x, dz = v.z - p.z; hb.set(dx * rx + dz * rz, v.y, dx * cs + dz * sn); };   // hb: 공 자리(오른쪽, 높이, 앞)
    let wL = 1, wR = 1, ty = out.ph + .2 * Math.cos(a), tf = .36, tr = Math.sin(a) * .42;
    if (act === 'jump' && u < .62) { ty = out.ph + 1.34; tf = .1; } else if (act === 'punt') { ty = out.ph + .3; tf = .5; }
    if (act === 'dive') { palm(rig.hands[0], hv1); palm(rig.hands[1], hv2); toLocal(hv1.add(hv2).multiplyScalar(.5)); wL = wR = 0; }
    else {
      if (!K.held) toLocal(lastB);   // 잡는 순간: 공이 있던 자리에서 시작해 몸 쪽으로 끌어온다
      if (act === 'punt' && u > .32) { const f = clamp((u - .32) / (GK.relPunt / GK.punt - .32), 0, 1), h0 = K.h0 || hb; hb.set(lerp(h0.x, 0, f), lerp(h0.y, .42, f * f), lerp(h0.z, .62, f)); wL = wR = 1 - ez((u - .32) / .1); }
      else { const q = 1 - Math.exp(-(act === 'catch' || act === 'jump' ? 9 : 12) * dt); hb.x += (tr - hb.x) * q; hb.y += (ty - hb.y) * q; hb.z += (tf - hb.z) * q; (K.h0 || (K.h0 = new V3())).copy(hb); }
    }
    K.held = true; const bw = K.bw || (K.bw = new V3()); bw.set(p.x + rx * hb.x + cs * hb.z, hb.y, p.z + rz * hb.x + sn * hb.z);
    if (act === 'roll' || act === 'throw') { const s = ez(u / .22); palm(rig.hands[1], hv2); bw.lerp(hv2, s); wL = wR = 1 - s; }   // 한 손으로 옮겨 쥔다
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let k = 0; k < 2; k++) { const w = k ? wR : wL, sd = k ? 1 : -1; if (w <= .01) continue;
      ikT.set(bw.x + rx * sd * ca * .2 - cs * .08, bw.y - sd * sa * .2 - .02, bw.z + rz * sd * ca * .2 - sn * .08);
      ikPole.set(rx * sd - cs * .4, rig.arms[k][0].getWorldPosition(ikS).y < bw.y - .1 ? .15 : -.8, rz * sd - sn * .4); armIK(rig, k, ikT, ikPole, w); }
    rig.ball = bw;
  }

  // ---- 공(실제 반지름 .11, 멀리서도 보이게 조금 크게 그린다)
  const BR0 = .135, BUP = BR0 - .11;
  const ball = (() => {
    const [c, g] = canvas(1024, 512), [c2, g2] = canvas(1024, 512), d = g.createImageData(1024, 512), bm = g2.createImageData(1024, 512), t = (1 + Math.sqrt(5)) / 2, vs = []; for (const [a, b] of [[1, t], [-1, t], [1, -t], [-1, -t]]) vs.push([0, a, b], [a, b, 0], [b, 0, a]); const n = Math.hypot(1, t);
    for (let y = 0; y < 512; y++) for (let x = 0; x < 1024; x++) { const th = x / 1024 * 6.2832, ph = y / 512 * Math.PI, px = Math.sin(ph) * Math.cos(th), py = Math.cos(ph), pz = Math.sin(ph) * Math.sin(th); let m = 0, m2 = 0; for (const v of vs) { const q = (px * v[0] + py * v[1] + pz * v[2]) / n; if (q > m) { m2 = m; m = q; } else if (q > m2) m2 = q; } const seam = m - m2 < .010, sw = Math.sin(px * 5 + py * 3.1) + Math.sin(pz * 5.3 - px * 2.2), band = Math.abs(sw) < .16, k = 238, i = (y * 1024 + x) * 4; const c3 = seam ? [120, 122, 126] : band ? (sw > .0 ? [24, 60, 150] : [214, 52, 40]) : [k, k, k - 3]; d.data[i] = c3[0]; d.data[i + 1] = c3[1]; d.data[i + 2] = c3[2]; d.data[i + 3] = 255; bm.data[i] = bm.data[i + 1] = bm.data[i + 2] = Math.min(255, clamp((m - m2) / .03, 0, 1) * 200 + ((x * 7 + (y & 1) * 4) % 8 < 3 && y % 3 === 0 ? 0 : 26)); bm.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); g2.putImageData(bm, 0, 0); const bt2 = new THREE.CanvasTexture(c2); bt2.anisotropy = maxAni; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = maxAni;
    const m = new THREE.Mesh(new THREE.SphereGeometry(BR0, 48, 32), new THREE.MeshPhysicalMaterial({ map: tx, bumpMap: bt2, bumpScale: 1.1, roughness: .46, clearcoat: .35, clearcoatRoughness: .4 })); m.castShadow = true; scene.add(m); return m;
  })();
  const blobT = (() => { const [c, g] = canvas(64, 64), q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(0,0,0,.75)'); q.addColorStop(.6, 'rgba(0,0,0,.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const flat = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; return m; };
  // 밤: 조명탑 넷이 만드는 네 갈래 그림자 가운데 옅은 셋(가장 진한 하나는 진짜 그림자)
  const blobN = (() => { const [c, g] = canvas(256, 256); for (const [x, y, a] of [[-1, -1, .50], [-1, 1, .42], [1, 1, .46]]) { g.save(); g.translate(128, 128); g.rotate(Math.atan2(y * .82, x)); g.filter = 'blur(3px)'; const q = g.createLinearGradient(0, 0, 118, 0); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(.6, `rgba(0,0,0,${a * .62})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(40, -13, 84, -11); g.quadraticCurveTo(116, -7, 118, 0); g.quadraticCurveTo(116, 7, 84, 11); g.quadraticCurveTo(40, 13, 0, 5); g.fill(); g.restore(); } g.filter = 'none'; const r = g.createRadialGradient(128, 128, 2, 128, 128, 34); r.addColorStop(0, 'rgba(0,0,0,.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  // 모든 선수의 발밑 그늘을 한 번에 그린다(자리만 든 빈 물체를 돌려주고, 그릴 때 모아 넣는다)
  const blobL = []; let blobM = null; const blobX = new THREE.Matrix4(), mkBlob = () => { const b = new THREE.Object3D(); b.position.y = .025; blobL.push(b); return b; };
  function blobMake() { const w = night ? 4.1 : 1.5, g = keep(new THREE.PlaneGeometry(w, w)); g.rotateX(-Math.PI / 2); blobM = new THREE.InstancedMesh(g, keep(new THREE.MeshBasicMaterial({ map: night ? blobN : blobT, transparent: true, depthWrite: false, opacity: night ? 1 : .72 })), Math.max(1, blobL.length)); blobM.frustumCulled = false; blobM.renderOrder = 3; blobM.raycast = () => { }; field.add(blobM); }
  function blobTick() { if (!blobM) return; let n = 0; for (const b of blobL) if (b.visible) blobM.setMatrixAt(n++, blobX.makeTranslation(b.position.x, b.position.y, b.position.z)); blobM.count = n; blobM.instanceMatrix.needsUpdate = true; }
  const bshadow = flat(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); bshadow.position.y = .03; scene.add(bshadow);
  const ringMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .95, depthWrite: false, toneMapped: false });
  // 발밑 고리: 가장자리가 매끈한 가는 고리와 안쪽으로 옅게 번지는 빛. r 은 고리 반지름(바깥 테두리를 1로 본 비율), w 는 굵기
  const ringT = (r, w, glow) => { const [c, g] = canvas(256, 256), d = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const q = Math.hypot(x - 127.5, y - 127.5) / 128, i = (y * 256 + x) * 4, line = clamp((w / 2 - Math.abs(q - r)) * 60 + .5, 0, 1), gl = q < r ? glow * Math.pow(q / r, 5) : glow * .8 * clamp(1 - (q - r) / (.97 - r), 0, 1) ** 2; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * Math.max(line, gl); } g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = maxAni; return t; };
  const ringA = ringT(.80, .105, .34), rings = [0, 1].map(i => { const m = flat(new THREE.PlaneGeometry(1.54, 1.54), ringMat(i ? 0x52d6ff : 0xffe24a)); m.material.map = ringA; m.position.y = .04; m.visible = false; scene.add(m); return m; });
  const recvRing = flat(new THREE.RingGeometry(.4, .47, 32), ringMat(0xffffff)); recvRing.position.y = .04; recvRing.visible = false; scene.add(recvRing);
  // 머리 위 세모: 늘 화면을 보는, 모서리가 둥근 작은 표시
  const arrow = (() => { const [c, g] = canvas(128, 128); g.lineJoin = 'round'; g.beginPath(); g.moveTo(28, 38); g.lineTo(100, 38); g.lineTo(64, 92); g.closePath(); g.strokeStyle = 'rgba(20,22,10,.55)'; g.lineWidth = 34; g.stroke(); g.strokeStyle = g.fillStyle = '#ffe24a'; g.lineWidth = 22; g.stroke(); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: .95, depthWrite: false, toneMapped: false })); s.scale.setScalar(.46); s.renderOrder = 4; s.raycast = () => { }; scene.add(s); return s; })();
  // 발바닥이 땅에 닿는 자리의 진한 그늘. 모든 발을 한 번에 그리고, 발이 뜨면 옅어진다. w = 진하기
  const FN = 60, soleA = new Float32Array(FN * 4), soleG = new THREE.InstancedBufferGeometry(); { const q = new THREE.PlaneGeometry(1, 1); soleG.index = q.index; soleG.setAttribute('position', q.attributes.position); soleG.setAttribute('iS', new THREE.InstancedBufferAttribute(soleA, 4).setUsage(THREE.DynamicDrawUsage)); soleG.instanceCount = 0; }
  const soles = new THREE.Mesh(soleG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute vec4 iS;varying vec2 vP;varying float vA;void main(){ vP=position.xy*2.; vA=iS.w; float c=cos(iS.z),n=sin(iS.z); vec2 q=vec2(position.x*.46-.07,position.y*.25); gl_Position=projectionMatrix*viewMatrix*vec4(iS.x+q.x*c-q.y*n,.034,iS.y+q.x*n+q.y*c,1.); }', fragmentShader: 'varying vec2 vP;varying float vA;void main(){ float d=1.-smoothstep(.15,1.,length(vP)); gl_FragColor=vec4(.004,.010,.002,d*vA); }' }));
  soles.frustumCulled = false; soles.renderOrder = 3; soles.raycast = () => { }; scene.add(soles);
  function soleTick(all) { let n = 0; for (const r of all) { if (!r.ft || !r.near || !r.g.visible) continue; for (const L of r.ft) { if (n >= FN) break; const a = .80 * clamp(1 - (L.t.y - .05) / .16, 0, 1); if (a < .02) continue; soleA[n * 4] = L.t.x; soleA[n * 4 + 1] = L.t.z; soleA[n * 4 + 2] = r.yaw; soleA[n * 4 + 3] = a; n++; } } soleG.instanceCount = n; soles.visible = n > 0; soleG.attributes.iS.needsUpdate = true; }
  // 수비 뒤로 뛰어 들어가는 동료 발밑의 흰 고리(스루패스 줄 곳이 보이게)
  const runs = [0, 1, 2, 3].map(() => { const m = flat(new THREE.RingGeometry(.3, .4, 28), ringMat(0xffffff)); m.material.opacity = .7; m.position.y = .04; m.visible = false; scene.add(m); return m; });
  // 골 넣었을 때 꽃가루
  const CN = 700, conf = (() => { const g = new THREE.BufferGeometry(), pos = new Float32Array(CN * 3), col = new Float32Array(CN * 3); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size: .22, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); m.frustumCulled = false; m.visible = false; scene.add(m); return { m, pos, col, vel: new Float32Array(CN * 3), t: 0 }; })();
  function confetti(x, z, colors) { const k = colors.map(c => new THREE.Color(c)); for (let i = 0; i < CN; i++) { conf.pos.set([x + (Math.random() - .5) * 26, 9 + Math.random() * 12, z + (Math.random() - .5) * 20], i * 3); conf.vel.set([(Math.random() - .5) * 2, -2.2 - Math.random() * 2.5, (Math.random() - .5) * 2], i * 3); const c = k[i % k.length]; conf.col.set([c.r, c.g, c.b], i * 3); } conf.m.geometry.attributes.color.needsUpdate = true; conf.t = 6; conf.m.visible = true; }

  // ---- 경기장: 경기 크기가 바뀔 때마다 새로 짓는다
  let field = null, F = null, HL = 0, HW = 0, rigs = [], trash = [], nets = [], leds = [], stad = null, pitchU = null, screens = null, blades = null, refs = null, refJump = true, lineT = null, lineM = 3, post = null, camCut = false; const bits = makeBits(scene), feetL = [];
  const sign = Math.sign;
  // 골이 들어가면 그물이 공 맞은 자리에서 뒤로 불룩해졌다가 잦아든다
  function netHit(side, z, y) { const n = nets.find(q => q.s === side); if (n) n.cloth.hit(clamp(z, -n.w, n.w), clamp(y, .2, n.h)); }
  function netTick(dt) { for (const n of nets) n.cloth.tick(dt, ball.position.x * n.s - HL, ball.position.y, ball.position.z, BR0); }
  const keep = o => (trash.push(o), o);
  function linesTex() {
    const M = 3, k = 4096 / (F.L + M * 2), w = 4096, h = Math.round((F.W + M * 2) * k), [c, g] = canvas(w, h), X = x => (x + HL + M) * k, Z = z => (z + HW + M) * k;
    g.strokeStyle = 'rgba(255,255,255,.93)'; g.fillStyle = 'rgba(255,255,255,.93)'; g.lineWidth = .13 * k; g.lineCap = 'butt';
    g.strokeRect(X(-HL), Z(-HW), F.L * k, F.W * k); g.beginPath(); g.moveTo(X(0), Z(-HW)); g.lineTo(X(0), Z(HW)); g.stroke(); g.beginPath(); g.arc(X(0), Z(0), F.circle * k, 0, 7); g.stroke(); g.beginPath(); g.arc(X(0), Z(0), .14 * k, 0, 7); g.fill();
    for (const s of [-1, 1]) { const x0 = X(s * HL), bx = X(s * (HL - F.boxL)), sx = X(s * (HL - F.sixL)); g.strokeRect(Math.min(x0, bx), Z(-F.boxW / 2), Math.abs(bx - x0), F.boxW * k); g.strokeRect(Math.min(x0, sx), Z(-F.sixW / 2), Math.abs(sx - x0), F.sixW * k); const px = X(s * (HL - F.spot)); g.beginPath(); g.arc(px, Z(0), .12 * k, 0, 7); g.fill(); const a = Math.acos(clamp((F.boxL - F.spot) / F.circle, -1, 1)); g.beginPath(); if (s > 0) g.arc(px, Z(0), F.circle * k, Math.PI - a, Math.PI + a); else g.arc(px, Z(0), F.circle * k, -a, a); g.stroke();
      for (const t of [-1, 1]) { g.beginPath(); const a0 = s > 0 ? (t > 0 ? Math.PI : Math.PI / 2) : (t > 0 ? -Math.PI / 2 : 0); g.arc(x0, Z(t * HW), 1 * k, a0, a0 + Math.PI / 2); g.stroke(); } }
    const t = keep(new THREE.CanvasTexture(c)); t.anisotropy = maxAni; t.colorSpace = THREE.SRGBColorSpace; return { t, M };
  }
  function boardTex(words, colors) {
    const [c, g] = canvas(4096, 64); let x = 0, i = 0; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = '900 44px Arial, "Malgun Gothic", sans-serif';
    while (x < 4096) { const w = 512, bg = colors[i % colors.length]; g.fillStyle = bg; g.fillRect(x, 0, w, 64); g.fillStyle = dark(bg) ? '#fff' : '#12151c'; g.fillText(words[i % words.length], x + w / 2, 34, w - 40); x += w; i++; }
    const t = keep(new THREE.CanvasTexture(c)); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAni; return t;
  }
  // 준비: 첫 장면을 보이기 전에 숨은 것까지 모두 한 번 그려 셰이더를 다 만들어 둔다(경기 도중 처음 나타나는 것 때문에 멈추지 않게). 만든 것은 다음 경기에도 다시 쓴다
  let warm = false; const heldP = new Set();
  function warmUp(draw) {
    warm = false; const O = [], ms = new Map(); scene.traverse(o => { if (o.isLight) return; O.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; for (const m of [].concat(o.material || [])) if (!ms.has(m)) { ms.set(m, m.visible); m.visible = true; } });
    renderer.shadowMap.needsUpdate = true; try { draw(); } finally { for (const [o, v, f] of O) { o.visible = v; o.frustumCulled = f; } for (const [m, v] of ms) m.visible = v; }
    for (const m of ms.keys()) if (m.isShaderMaterial) { const k = m.vertexShader + m.fragmentShader; if (!heldP.has(k)) { heldP.add(k); m.dispose = () => { }; } }   // 직접 쓴 셰이더는 재질을 하나 남겨 두어야 다시 만들지 않는다
    for (const q of renderer.info.programs) if (!heldP.has(q)) { heldP.add(q); q.usedTimes++; } renderer.shadowMap.needsUpdate = true;
  }
  function build(S, kit, names) { warm = true;
    if (field) { scene.remove(field); field.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) o.geometry.dispose(); }); for (const t of trash) t.dispose(); trash = []; for (const r of [...rigs, ...(refs ? refs.L.map(q => q.r) : [])]) for (const m of r.mats) m.dispose(); } if (night !== wantNight) setSky();
    F = S.F; HL = F.L / 2; HW = F.W / 2; field = new THREE.Group(); scene.add(field); const add = m => (field.add(m), m), mat = o => keep(new THREE.MeshStandardMaterial(o));
    const bt = boardTex([names[0], '국대축구', names[1], 'FAIR PLAY', '2026', '우리집게임'], [kit[0].k[0], '#0e1320', kit[1].k[0], '#f2f3f5', '#1f6feb', '#0e1320']);
    // 잔디
    { const ex = 14, g = new THREE.PlaneGeometry(F.L + ex * 2, F.W + ex * 2), a = g.attributes.uv; g.rotateX(-Math.PI / 2); for (let i = 0; i < 4; i++) a.setXY(i, g.attributes.position.getX(i) / 5, g.attributes.position.getZ(i) / 5);
      const gm = grassMat(keep, F, grassC, grassN, bt, night); pitchU = gm.userData.u; { const q = add(new THREE.Mesh(g, gm)); q.receiveShadow = true; q.renderOrder = .4; }   // 선수와 관중석을 먼저 그리고 가려진 잔디는 건너뛴다
      const L = linesTex(), ln = add(new THREE.Mesh(new THREE.PlaneGeometry(F.L + L.M * 2, F.W + L.M * 2), (() => { const m = keep(new THREE.MeshLambertMaterial({ map: L.t, color: 0xe9ebe2, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.customProgramCacheKey = () => 'line12';   // 칠한 선 사이로 풀잎이 비친다
        m.onBeforeCompile = s => { s.uniforms.uGr = { value: grassC }; s.vertexShader = 'varying vec2 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xz/5.;'); s.fragmentShader = 'varying vec2 vG;uniform sampler2D uGr;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif(diffuseColor.a<.004) discard; float gb=texture2D(uGr,vG*1.7).g, gw=texture2D(uGr,vG*.06,4.).g; diffuseColor.a*=(.62+.38*smoothstep(.10,.34,gb))*clamp(.55+gw*1.5,.7,1.); diffuseColor.rgb*=.80+.5*gb;'); }; return m; })())); ln.rotation.x = -Math.PI / 2; ln.position.y = .012; ln.receiveShadow = true; ln.renderOrder = 1; lineT = L.t; lineM = L.M;
      const outer = add(new THREE.Mesh(new THREE.PlaneGeometry(500, 500), keep(new THREE.MeshLambertMaterial({ color: 0x2c3138 })))); outer.renderOrder = .5; outer.rotation.x = -Math.PI / 2; outer.position.y = -.05; }
    // 골대와 그물: 흰 기둥, 위가 얕고 아래가 깊은 상자형 그물, 뒤 받침 기둥
    { const [c, g] = canvas(256, 256); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 0, 128, 128); g.strokeRect(0, 128, 128, 128); g.strokeRect(128, 128, 128, 128);
      const nt = keep(new THREE.CanvasTexture(c)); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.anisotropy = maxAni;
      const pm = mat({ color: 0xf4f5f6, roughness: .32, metalness: .35 }), dm = mat({ color: 0x9aa0a8, roughness: .5 }), nm = keep(new THREE.MeshBasicMaterial({ color: 0xf4f6f8, alphaMap: nt, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 1, alphaTest: .02 })); nm.customProgramCacheKey = () => 'net11';   // 가까이서는 가는 줄과 매듭, 멀어지면 한 화소 굵기를 지키며 옅어진다
      nm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', `
        { vec2 q=vAlphaMapUv*2., fw=max(fwidth(q),vec2(1e-4)), d=abs(fract(q+.5)-.5); const float hw=.024; vec2 w=max(vec2(hw),fw*.62), cov=min(vec2(1.),vec2(hw)*1.9/w); vec2 l=(1.-smoothstep(w-fw*.55,w+fw*.55,d))*cov;
          float far=smoothstep(.28,.62,max(fw.x,fw.y)), a=max(l.x,l.y); a=mix(max(a,(1.-smoothstep(.045,.045+max(fw.x,fw.y),length(d)))*.95),.17,far); diffuseColor.a*=a*.94; float tw=.80+.20*cos((q.x+q.y)*42.); diffuseColor.rgb*=mix(tw,.92,smoothstep(.01,.03,max(fw.x,fw.y))); }`); };
      // 네 꼭짓점으로 그물 한 면을 만든다(칸 크기 12cm에 맞춰 무늬를 편다)
      const quad = (p0, p1, p2, p3, nu = 1, nv = 1) => { const pos = [], uv = [], idx = [], P0 = new V3(...p0), P1 = new V3(...p1), P2 = new V3(...p2), P3 = new V3(...p3), lu = P0.distanceTo(P1) / .24, lv = P0.distanceTo(P3) / .24, A = new V3(), Bv = new V3();
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; A.lerpVectors(P0, P1, u); Bv.lerpVectors(P3, P2, u); A.lerp(Bv, v); pos.push(A.x, A.y, A.z); uv.push(u * lu, v * lv); }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = j * (nu + 1) + i; idx.push(o, o + 1, o + nu + 2, o, o + nu + 2, o + nu + 1); }
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); const m = new THREE.Mesh(q, nm); m.renderOrder = 2; return m; };
      const tube = (a, b, r, m) => { const A = new V3(...a), Bv = new V3(...b), t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(Bv), 14), m); t.position.copy(A).add(Bv).multiplyScalar(.5); t.quaternion.setFromUnitVectors(new V3(0, 1, 0), Bv.clone().sub(A).normalize()); t.castShadow = true; return t; };
      nets = [];
      for (const s of [-1, 1]) { const G = new THREE.Group(); G.position.x = s * HL; G.scale.x = s; add(G); const w = F.gw / 2, h = F.gh, dt = F.gh * .8, db = F.gh * 1.02, r = .062, px = db + .75, ph = h + .6;
        G.add(tube([0, 0, -w], [0, h + r, -w], r, pm), tube([0, 0, w], [0, h + r, w], r, pm), tube([0, h, -w - r], [0, h, w + r], r, pm));
        for (const z of [-w, w]) G.add(tube([0, h, z], [dt, h, z], .014, pm), tube([dt, h, z], [db, 0, z], .014, pm), tube([0, .035, z], [db, .035, z], .035, pm)); G.add(tube([db, .035, -w], [db, .035, w], .035, pm), tube([dt, h, -w], [dt, h, w], .014, pm));
        // 뒤 받침 기둥 둘, 기둥 사이 줄, 그물 윗변을 뒤로 당기는 줄
        for (const z of [-w - .45, w + .45]) G.add(tube([px, 0, z], [px, ph, z], .032, pm), tube([px, ph, z], [dt, h, sign(z) * w], .007, pm)); G.add(tube([px, ph, -w - .45], [px, ph, w + .45], .007, pm));
        for (let i = 1; i < 6; i++) { const z = -w + i * w / 3; G.add(tube([dt, h, z], [px, ph, z], .006, pm)); }
        const cloth = makeNet(w, h, dt, db, nm); G.add(cloth.mesh);
        for (const z of [-w, w]) G.add(quad([0, h, z], [dt, h, z], [db, 0, z], [0, 0, z]));
        nets.push({ s, cloth, w, h }); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = add(new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.5, 6), pm)); p.position.set(sx * HL, .75, sz * HW); const f = add(new THREE.Mesh(new THREE.PlaneGeometry(.4, .28), keep(new THREE.MeshBasicMaterial({ color: 0xffd21a, side: THREE.DoubleSide })))); f.position.set(sx * HL - sx * .2, 1.35, sz * HW); } }
    // 광고판
    { leds = []; const ledM = (t, len) => { const m = keep(new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color().setScalar(phone ? 1 : night ? 1.45 : 1.12), toneMapped: false })); m.customProgramCacheKey = () => 'led10';   // 가까이서는 LED 점이, 가장자리에는 틀과 칸 이음매가 보인다
      m.onBeforeCompile = s => { s.uniforms.uLen = { value: len }; s.vertexShader = 'varying vec2 vB;uniform float uLen;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=vec2((position.x/uLen+.5)*uLen,position.y/.95+.5);'); s.fragmentShader = 'varying vec2 vB;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        vec2 q=vec2(vB.x,vB.y*.95)/.02, fw=fwidth(q), d=abs(fract(q)-.5); float w=max(fw.x,fw.y), dot0=1.-smoothstep(.25,.48,length(d)), k=1.-smoothstep(.25,.7,w);
        diffuseColor.rgb=(diffuseColor.rgb*.94+.012)*mix(1.,.35+1.15*dot0,k); float e=min(vB.y,1.-vB.y), se=abs(fract(vB.x/2.+.5)-.5)*2.;
        diffuseColor.rgb=mix(vec3(.018,.02,.024),diffuseColor.rgb,smoothstep(.045,.06,e)*smoothstep(.006,.006+fwidth(vB.x)*1.2,se)*.6+.4*step(.05,e));`); }; return m; };
      const board = (len, x, z, ry) => { const t = bt.clone(); keep(t); t.repeat.set(len / 64, 1); t.needsUpdate = true; leds.push(t); const m = add(new THREE.Mesh(new THREE.BoxGeometry(len, .95, .15), ledM(t, len))); m.position.set(x, .5, z); m.rotation.y = ry; };
      board(F.L + 8, 0, -HW - 4.5, 0); board(F.W * .36, -HL - 5, -HW * .58, Math.PI / 2); board(F.W * .36, -HL - 5, HW * .58, Math.PI / 2); board(F.W * .36, HL + 5, -HW * .58, -Math.PI / 2); board(F.W * .36, HL + 5, HW * .58, -Math.PI / 2);
      // 골문 바로 뒤: 흰 그물과 공이 잘 보이게 어두운 천 현수막으로 잇는다(빛나지 않는다)
      const len = F.W * .22 + .1, [c, g] = canvas(1024, 64), q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#1d2a44'); q.addColorStop(1, '#121b2e'); g.fillStyle = q; g.fillRect(0, 0, 1024, 64); g.fillStyle = 'rgba(120,150,205,.10)'; for (let i = -1; i < 16; i++) { g.beginPath(); g.moveTo(i * 70, 64); g.lineTo(i * 70 + 34, 64); g.lineTo(i * 70 + 70, 0); g.lineTo(i * 70 + 36, 0); g.fill(); }
      g.fillStyle = '#5b6e94'; g.font = '900 34px Arial, "Malgun Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [170, 512, 854]) g.fillText('국대축구', x, 34); g.fillStyle = '#c9a53a'; g.fillRect(0, 0, 1024, 3); g.fillRect(0, 61, 1024, 3);
      const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAni; const G = keep(new THREE.BoxGeometry(len, .95, .12)), M = keep(new THREE.MeshLambertMaterial({ map: t })); for (const s of [-1, 1]) { const m = add(new THREE.Mesh(G, M)); m.position.set(s * (HL + 5), .5, 0); m.rotation.y = -s * Math.PI / 2; m.receiveShadow = true; } }
    stad = makeStadium({ field, keep, F, kit, names, fans, fansM, phone, maxAni, night, lounge, roofJ, roofB }); screens = makeScreens(field, keep, F, kit, names); if (blades) blades.dispose(); blades = makeBlades(scene, F, lineT, lineM, phone);
    // 선수
    men.reset(); blobL.length = 0; rigs = S.P.map(p => { const r = makePlayer(kit[p.team], p.num, p.gk, p.team, p.i); r.px = p.x; r.pz = p.z; field.add(r.g); const b = mkBlob(); field.add(b); r.blob = b; return r; });
    refs = phone && quality === 'low' ? null : makeReferees(F, makePlayer, field, kit, mkBlob); blobMake(); refJump = true;
    const sc = sun.shadow.camera; sc.left = -HL - 8; sc.right = HL + 8; sc.top = HW + 8; sc.bottom = -HW - 8; sc.near = 20; sc.far = 330; sc.updateProjectionMatrix(); sun.target.position.set(0, 0, 0);
    camPos.set(0, 30, HW + 45); camAt.set(0, 0, 0); zoom = 0; conf.m.visible = false; conf.t = 0; shade(true);
  }

  // ---- 화질. 자동: 폰은 긴 변 1440점까지(가장자리 다듬기를 켠 대신 조금 줄였다. PC는 화면 그대로), 느리면 스스로 더 낮춘다. 4K: 3840점까지(폰은 화면 그대로). 절약: 1280점, 그림자는 발밑 둥근 것만
  let api = null, quality = 'auto', drop = 1, slow = 0, fast = 0, cssW = 1, cssH = 1;
  const light = () => quality === 'mid' || (quality === 'auto' && weak);
  let fitW = 0, fitH = 0, fitP = 0, lowCam = false;
  function fit() {
    cssW = cv.clientWidth || innerWidth; cssH = cv.clientHeight || innerHeight; const dpr = Math.max(devicePixelRatio || 1, 1), long = Math.max(cssW, cssH * 16 / 9), cap = 3840 / long;
    let pr = quality === '4k' ? (phone ? Math.min(dpr, cap) : cap) : quality === 'low' ? Math.min(dpr, 1280 / long) : quality === 'mid' ? Math.min(dpr, 1920 / long) : Math.min(dpr, phone ? 1440 / long : weak ? 1600 / long : cap); pr = Math.max(.35, pr * drop * (lowCam ? .9 : 1));
    if (cssW !== fitW || cssH !== fitH || pr !== fitP) { fitW = cssW; fitH = cssH; fitP = pr; renderer.setPixelRatio(pr); renderer.setSize(cssW, cssH, false); cam.aspect = cssW / cssH; cam.updateProjectionMatrix(); }
    const sm = (quality === '4k' || (!phone && !light())) && drop >= .7 ? 4096 : 2048;
    if (quality !== 'low' && sun.shadow.mapSize.x !== sm) { sun.shadow.mapSize.set(sm, sm); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  }
  // 절약: 그림자를 그리지도 받지도 않는다. 해의 castShadow를 끄면 모든 재질을 새로 만드느라 몇 초씩 멈추므로, 받기만 끈다(재질은 그대로)
  let flatOn = false; function shade(all) { const f = quality === 'low'; if (f === flatOn && !all) return; flatOn = f; scene.traverse(o => { if (!o.isMesh) return; if (f) { if (o.receiveShadow) { o.userData.rs = 1; o.receiveShadow = false; } } else if (o.userData.rs) { o.userData.rs = 0; o.receiveShadow = true; } }); if (f && !sun.shadow.map) renderer.shadowMap.needsUpdate = true; }
  function setQuality(q) { quality = q; drop = 1; slow = fast = 0; locked = false; check = 0; fit(); shade(); }
  // 낮춰도 빨라지지 않으면(화면이 원래 느린 기기) 도로 올리고 더 낮추지 않는다
  let avg = .016, before = 0, check = 0, locked = false;
  function pace(dt, want = 1 / 60) { if (quality !== 'auto' || locked || dt <= 0 || want > .02) return; avg += (dt - avg) * .05;
    if (check > 0) { if (--check === 0 && avg > before * .85) { drop = Math.min(1, drop / .8); locked = true; fit(); } return; }
    if (dt > Math.max(.024, want * 1.45)) { if (++slow > 50 && drop > .5) { before = avg; drop = Math.max(.5, drop * .8); slow = 0; check = 90; fit(); } } else slow = Math.max(0, slow - 2); }

  // ---- 카메라: 옆줄 위 중계 화면
  const camPos = new V3(0, 30, 60), camAt = new V3(), want = new V3(), wantAt = new V3(), tmp = new V3(); let zoom = 0, shake = 0, time = 0, spin = 0, jump = false, faceOn = false, rpZ = 0, rpF = 0, view = 'mid'; const rpB = new V3();
  // 시점: 멀리(경기장 넓게) · 중간 · 가깝게(선수 크게). 가까울수록 공을 더 바짝 따라간다
  const VIEW = { far: [1.12, .66, .60, .72], mid: [.86, .53, .72, .82], near: [.60, .37, .84, .9] };   // 0.8.0: 위에서 내려다보던 것을 실제 중계석 높이로 낮췄다
  let goalT = 0;   // 골이 들어간 뒤 지난 시간(다시 보기가 끝나면 다시 중계 화면으로)
  // 메뉴 뒤: 우리 팀 선수 곁을 낮게 따라가며 5초마다 다른 선수로 넘어간다. 선수는 화면 오른쪽에 세워 단추와 덜 겹치게 한다
  let dmT = 9, dmN = -1, dmP = 0; const dmA = new V3();
  function showCam(S, dt) {
    dmT += dt; if (dmN < 0 || dmT > 5.5) { dmT = 0; dmN = (dmN + 1) % 1000; const B = S.ball; let bv = 1e9; for (const p of S.P) { if (p.team || p.gk || (p.i === dmP && dmN)) continue; const d = hyp(p.x - B.x, p.z - B.z) + (hyp(p.vx, p.vz) < 1.5 ? 12 : 0) + (p.act ? 20 : 0); if (d < bv) { bv = d; dmP = p.i; } } camCut = true; const p = S.P[dmP], yw = rigs[dmP].yaw ?? p.dir; dmA.set(p.x, yw + (Math.sin(Math.atan2(SUN.z, SUN.x) - yw) < 0 ? -1 : 1) * (dmN % 2 ? .75 : .5), p.z); }
    const p = S.P[dmP], k = Math.min(1, 11 * dt), a = dmA.y, d = (dmN % 3 === 1 ? 5.6 : 3.7) - dmT * .12, y = dmN % 3 === 1 ? .7 : 1.45, asp = clamp(cam.aspect, .5, 2.2), sx = asp > 1.2 ? (asp > 1.9 ? .44 : .36) * asp * d * .52 : 0; dmA.x += (p.x - dmA.x) * k; dmA.z += (p.z - dmA.z) * k; if (hyp(p.x - dmA.x, p.z - dmA.z) > 3) { dmA.x = p.x; dmA.z = p.z; }
    if (Math.abs(cam.fov - 32) > .01) { cam.fov = 32; cam.updateProjectionMatrix(); } fill.intensity = 1.5; const ox = -Math.sin(a) * sx, oz = Math.cos(a) * sx; cam.position.set(clamp(dmA.x + Math.cos(a) * d + ox, -HL - 3.4, HL + 3.4), y, clamp(dmA.z + Math.sin(a) * d + oz, -HW - 3.4, HW + 3.4)); cam.lookAt(dmA.x + ox, dmN % 3 === 1 ? 1.05 : 1.42, dmA.z + oz); focal.set(dmA.x, 1.5, dmA.z);
  }
  function camera(S, dt, me) {
    if (S.rp) goalT = 9; else if (S.phase === 'goal') goalT += dt; else goalT = 0;
    const B = S.ball, k7 = F.L < 90, V = VIEW[view] || VIEW.mid, back = (k7 ? 40 : 49) * Math.max(1, 1.55 / cam.aspect) * V[0], hgt = (k7 ? 25.5 : 31.5) * Math.max(1, 1.55 / cam.aspect) * V[1]; let fov = 27;
    const face = !S.rp && S.phase === 'goal' && S.scorer >= 0 && goalT > .55 && goalT < 2.5;   // 골망이 흔들리는 것을 잠깐 보여 준 뒤 골 넣은 선수 앞으로 넘어간다
    if (face !== faceOn) { faceOn = face; jump = true; }
    fill.intensity += ((face || S.rp ? 1.7 : .45) - fill.intensity) * Math.min(1, jump ? 1 : 6 * dt);   // 가까이 볼 때는 그늘진 얼굴도 보이게 보조 빛을 올린다
    if (S.rp && S.rp.cam) {   // 두 번째 다시 보기: 골망 뒤에서 차는 선수와 날아오는 공을 마주 본다
      const s = S.rp.side, u = clamp(1 - Math.abs(HL - s * B.x) / 16, 0, 1); if (jump) rpZ = B.z > 0 ? -1 : 1; want.set(s * (HL + 3.7), 1.55 - .35 * u, rpZ * (1.7 - .5 * u)); wantAt.set(lerp(B.x, s * (HL - 3), .25), .9 + Math.max(0, B.y - .6) * .55, B.z * .85); fov = 35 - 5 * u; }
    else if (S.rp) { const s = S.rp.side, gx = s * HL; if (jump) { rpZ = (B.z > 0 ? -1 : 1) * (F.gw * .5 + 10); } const sg = rpZ > 0 ? 1 : -1, bs = jump ? 0 : hyp(B.x - rpB.x, B.z - rpB.z) / Math.max(dt, .004); rpB.set(B.x, 0, B.z); rpF += ((bs > 10 ? 1 : 0) - rpF) * Math.min(1, (bs > 10 ? 30 : 1.2) * dt); if (jump) rpF = 0; if (rpF < .5) want.set(clamp(B.x + s * 2.2, -HL + 2, HL - 5), 1.1, B.z + sg * 7); wantAt.set(B.x, .95 + Math.max(0, B.y - .9) * .6, B.z); fov = 27; }
    else
    if (face) { const p = S.P[S.scorer], q = clamp((goalT - .55) / 1.5, 0, 1), e = q * q * (3 - 2 * q), yw = rigs[p.i].yaw ?? p.dir, a = yw + (Math.sin(Math.atan2(SUN.z, SUN.x) - yw) < 0 ? -1 : 1) * lerp(1.15, .42, e), d = lerp(6.8, 4.1, e); wantAt.set(p.x, 1.5 + .16 * e, p.z); want.set(p.x + Math.cos(a) * d, lerp(.8, 1.5, e), p.z + Math.sin(a) * d); fov = 30 - 4 * e; }
    else { spin = 0; let lead = 0, lz = 0; if (B.owner >= 0) lead = (S.P[B.owner].team ? -1 : 1) * 4 * V[0]; else if (S.recv >= 0) { const r = S.P[S.recv], w = .5 * (1 - V[0]) + .12; lead = clamp((r.x - B.x) * w, -9, 9); lz = clamp((r.z - B.z) * w, -6, 6); } const tx = clamp(B.x * .9 + lead, -HL + 7, HL - 7), tz = clamp((B.z + lz) * V[2], -HW * (V[2] + .05), HW * (V[2] - .05)); wantAt.set(tx, Math.max(0, B.y - 2) * (1 - V[0]) * .9, tz - 1); want.set(tx * V[3], hgt, tz + back);
      const inBox = Math.abs(B.x) > HL - F.boxL - 4; zoom += ((inBox ? 1 : 0) - zoom) * Math.min(1, 2 * dt); fov = 27 - 2.7 * zoom; }
    const a = jump ? 1 : 1 - Math.exp(-(S.phase === 'goal' ? 2.2 : S.rp ? 6 : 4.5) * dt); camPos.lerp(want, face && !jump ? 1 - Math.exp(-9 * dt) : S.rp && !jump ? 1 - Math.exp(-(S.rp.cam ? 5 : 2.4) * dt) : a); camAt.lerp(wantAt, (S.rp || face) && !jump ? 1 - Math.exp(-16 * dt) : a); if (jump) { cam.fov = fov; cam.updateProjectionMatrix(); jump = false; camCut = true; }
    if (Math.abs(cam.fov - fov) > .01) { cam.fov += (fov - cam.fov) * Math.min(1, 3 * dt); cam.updateProjectionMatrix(); }
    cam.position.copy(camPos); if (!face && !S.rp) { cam.position.x += Math.sin(time * .53) * .05; cam.position.y += Math.sin(time * .41 + 1) * .04; } if (shake > 0) { shake -= dt; cam.position.x += (Math.random() - .5) * shake * .8; cam.position.y += (Math.random() - .5) * shake * .8; } cam.lookAt(camAt); if (face) focal.set(S.P[S.scorer].x, 1.6, S.P[S.scorer].z); else focal.copy(camAt);
  }
  const brot = new Q4(), bax = new V3(), hv1 = new V3(), hv2 = new V3(), bo = new V3(), lastB = new V3(); let lbx = 0, lbz = 0, shN = 0, wasHeld = false;
  const palm = (hand, v) => v.set(.1, 0, 0).applyMatrix4(hand.matrixWorld);   // 손목에서 손바닥 가운데까지
  // 화면 밖 선수는 그리지 않는다(그림자가 화면 안으로 드리울 수 있어 3m쯤 여유를 둔다)
  const tmpF = [], focal = new V3();
  const seen = new THREE.Frustum(), seenM = new THREE.Matrix4(), seenS = new THREE.Sphere(new V3(), 3.4);
  function cull(S) { cam.updateMatrixWorld(); seenM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); seen.setFromProjectionMatrix(seenM); const k = Math.tan(cam.fov * .00873); for (const p of S.P) { seenS.center.set(p.x, 1, p.z); const r = rigs[p.i], v = r.g.visible = seen.intersectsSphere(seenS); if (v) { const d = hyp(cam.position.x - p.x, cam.position.y, cam.position.z - p.z) * k; r.fine(d); r.dim = d > (phone ? 5 : 9); /* 멀면 표정은 계산하지 않는다 */ } } }
  function frame(S, dt, me = [0], local = [true, false]) {
    dt = Math.max(0, dt); time += dt; uT.value = time % 600; const B = S.ball;
    for (const p of S.P) { const r = rigs[p.i]; if (p.gk && !FIELD[p.act]) animateKeeper(r, p, dt, B.owner === p.i && (B.y > .5 || p.act === 'dive'), time, B); else { r.ball = null; const hm = S.hum && S.hum[p.team]; animate(r, p, dt, B.owner === p.i, time, B, hm && S.ctrl[p.team] === p.i && B.owner === p.i && hm.sT >= 0 ? hm.sT : -1); if (r.fly > .02) joyArms(r, p, time); } { const cd = hyp(cam.position.x - p.x, cam.position.y, cam.position.z - p.z); r.near = cd < (phone ? 34 : 75) && (quality !== 'low' || cd < 16); if (r.near && r.g.visible) { feet(r, p, dt); living(r, p, dt, time); if (!phone && dt > 0) { const c = Math.cos(p.dir), n = Math.sin(p.dir), y = .02; if ((p.act === 'kick' || p.act === 'tackle' || p.act === 'dive') && r.ea !== p.act) bits.emit(p.x + c * .45, y, p.z + n * .45, c, n, p.act === 'kick' ? .9 : 1.3, p.act === 'kick' ? 14 : 40); else if (p.act === 'tackle' && Math.random() < .5) bits.emit(p.x + c * .6, y, p.z + n * .6, c, n, 1.1, 5); else if (Math.abs(r.ac) > 9 && r.v > 3 && Math.random() < .12) bits.emit(p.x, y, p.z, -c, -n, .7, 4); r.ea = p.act; } } else { if (r.ft) for (const L of r.ft) L.on = false; r.wet = Math.min(1, r.wet + dt * .006); } } r.blob.position.x = p.x; r.blob.position.z = p.z; r.uV.value = clamp(r.v / 8, .05, 1); }
    let bx = B.x, bz = B.z, by = B.y, held = false;
    if (B.owner >= 0) { const p = S.P[B.owner], r = rigs[p.i];
      if (r.ball) { held = true; bx = r.ball.x; bz = r.ball.z; by = Math.max(.11, r.ball.y - .045); }   // 골키퍼가 손에 든 공
      else { const o = .12 * Math.min(1, r.v / 4) * (1 + Math.sin(r.ph * 2)); bx += Math.cos(p.dir) * o; bz += Math.sin(p.dir) * o; } }
    // 손을 떠나는 순간 공이 튀어 보이지 않게 잠깐 이어 붙인다(잡는 순간은 골키퍼 손이 공 자리에서부터 끌어온다)
    if (held !== wasHeld) { wasHeld = held; if (!held) { bo.set(lastB.x - bx, lastB.y - BUP - by, lastB.z - bz); if (bo.length() > 2.5) bo.set(0, 0, 0); } }
    bo.multiplyScalar(Math.exp(-16 * dt)); bx += bo.x; by += bo.y; bz += bo.z; lastB.set(bx, by + BUP, bz);
    const dx = bx - lbx, dz = bz - lbz, d = hyp(dx, dz); if (d > .0005 && d < 3) { bax.set(dz, 0, -dx).normalize(); ball.quaternion.premultiply(brot.setFromAxisAngle(bax, d / BR0)); } lbx = bx; lbz = bz;
    ball.position.set(bx, by + BUP, bz); bshadow.position.x = bx; bshadow.position.z = bz; const hs = clamp(1 - by / 9, .25, 1); bshadow.scale.setScalar(.8 + by * .12); bshadow.material.opacity = hs * .8;
    for (let t = 0; t < 2; t++) { const c = S.ctrl[t], show = c >= 0 && local[t] && S.phase !== 'goal'; rings[t].visible = show; if (show) { rings[t].position.x = S.P[c].x; rings[t].position.z = S.P[c].z; rings[t].material.opacity = arrow.material.opacity = .42 + .53 * clamp((cam.position.distanceTo(rings[t].position) - 9) / 12, 0, 1); rings[t].material.color.set(me.includes(t) && me[0] === t ? 0xffe24a : 0x52d6ff); } }
    { let k = 0; if (S.phase === 'play') for (const p of S.P) { if (k >= runs.length) break; if (local[p.team] && p.runT > .25 && S.ctrl[p.team] !== p.i) { const m = runs[k++]; m.visible = true; m.position.x = p.x; m.position.z = p.z; m.scale.setScalar(1 + Math.sin(time * 9) * .12); } } for (; k < runs.length; k++) runs[k].visible = false; }
    const mc = S.ctrl[me[0]]; arrow.visible = mc >= 0 && S.phase !== 'goal' && S.phase !== 'end'; if (arrow.visible) { arrow.position.set(S.P[mc].x, 2.25 + Math.sin(time * 6) * .06, S.P[mc].z); arrow.rotation.y = time * 2; }
    recvRing.visible = S.recv >= 0 && B.owner < 0 && local[S.P[S.recv].team]; if (recvRing.visible) { recvRing.position.x = S.P[S.recv].x; recvRing.position.z = S.P[S.recv].z; }
    if (conf.t > 0) { conf.t -= dt; for (let i = 0; i < CN; i++) { const o = i * 3; conf.pos[o] += (conf.vel[o] + Math.sin(time * 3 + i) * .8) * dt; conf.pos[o + 1] += conf.vel[o + 1] * dt; conf.pos[o + 2] += conf.vel[o + 2] * dt; if (conf.pos[o + 1] < .05) conf.pos[o + 1] = .05; } conf.m.geometry.attributes.position.needsUpdate = true; conf.m.material.opacity = Math.min(1, conf.t); if (conf.t <= 0) conf.m.visible = false; } if (conf.t > 0) conf.m.visible = !S.rp;
    netTick(dt); for (const t of leds) t.offset.x += dt * .012; if (leds[0]) pitchU.uOff.value = leds[0].offset.x; stad.tick(dt, S.phase === 'goal' || !!S.rp, S.rp ? (S.rp.side > 0 ? 1 : 2) : ball.position.x > 0 ? 1 : 2); screens.tick(S); stad.near.visible = !(cam.position.y > 7 && cam.position.z > HW + 2); { const dn = cam.getWorldDirection(tmp).y, hide = cam.position.y < 23 && Math.asin(-dn) * 57.3 > cam.fov / 2 + .5; for (const q of stad.roofs) q.visible = !hide; }   /* 화면 위끝이 수평보다 아래면 지붕은 보일 수 없다 */ bits.tick(dt); if (refs) { refs.tick(S, dt, refJump, (r, p, d) => { animate(r, p, d, false, time, B); r.near = hyp(cam.position.x - p.x, cam.position.y, cam.position.z - p.z) < 60 && !phone; if (r.near) { feet(r, p, d); living(r, p, d, time); } }); refJump = false; }
    if (api.free) api.free(cam, S); else if (api.show) showCam(S, dt); else { if (dmN >= 0) { dmN = -1; jump = true; } camera(S, dt, me); } cull(S);
    blobTick(); soleTick(refs ? [...rigs, ...refs.L.map(q => q.r)] : rigs);
    if (phone && quality === 'auto') { const h = cam.position.y, L = lowCam ? h < 7 : h < 5; if (L !== lowCam) { lowCam = L; fit(); } } else if (lowCam) { lowCam = false; fit(); }   // 휴대폰: 다시 보기와 골 장면은 그릴 것이 많아 점을 조금 줄여 열을 덜 낸다
    if (blades && phone && quality === 'low') blades.mesh.visible = false; else if (blades) { feetL.length = 0; for (const p of S.P) { const r = rigs[p.i]; if (r.ft && r.near && r.g.visible) for (const L of r.ft) { const v = tmpF[feetL.length] || (tmpF[feetL.length] = new V3()); v.set(L.t.x, L.t.y - .05, L.t.z); feetL.push(v); } } blades.tick(cam, dt, feetL, ball.position); }
    const lazy = phone && quality === 'auto'; renderer.shadowMap.autoUpdate = !lazy && quality !== 'low'; if (lazy && (++shN & 1)) renderer.shadowMap.needsUpdate = true;
    // PC에서는 넓은 밝기로 그린 뒤 마지막에 다듬는다. 폰은 바로 그린다. 절약은 같은 길로 그리되 그늘·번짐·흐림을 뺀다(길을 바꾸면 재질을 새로 만들어 멈춘다)
    if (!phone && api.post) { if (!post) post = makePost(renderer, scene, cam); { const L = light() || flatOn; post.O.ao = flatOn ? 0 : 1; post.O.ms = L ? 2 : 4; post.O.bloom = L ? 0 : 1; blades.few(L); } if (warm) warmUp(() => post.render(0, 4, 1, .5, true)); const close = cam.position.y < 6, f = close ? hyp(cam.position.x - focal.x, cam.position.y - focal.y, cam.position.z - focal.z) : 40; post.render(dt, f, close && !flatOn ? (S.rp ? .75 : 1) : 0, dt > 0 && !flatOn ? (S.rp ? .5 : .32) : 0, camCut); camCut = false; }
    else { if (post) { post.drop(); post = null; } if (warm) warmUp(() => renderer.render(scene, cam)); renderer.render(scene, cam); }
  }
  // 화면 위 점(게이지를 선수 머리 위에 띄울 때)
  function toScreen(x, y, z) { tmp.set(x, y, z).project(cam); return [(tmp.x * .5 + .5) * cssW, (-tmp.y * .5 + .5) * cssH]; }
  addEventListener('resize', fit); fit();
  api = { onStep: null, build, frame, fit, pace, setQuality, setView: v => { view = VIEW[v] ? v : 'mid'; }, toScreen, get quality() { return quality; }, get phone() { return phone; }, post: true, get fx() { return post; }, dbg: { scene, sun, hemi, get refs() { return refs; }, get stad() { return stad; } }, setNight: v => { wantNight = !!v; }, react: k => stad && stad.react(k), get focal() { return focal; }, confetti, netHit, cut: () => { jump = true; refJump = true; for (const r of rigs) if (r) r.tp = true; }, bump: (v = .5) => { shake = v; }, get rigs() { return rigs; }, get pixels() { const s = renderer.getDrawingBufferSize(new THREE.Vector2()); return [s.x, s.y]; }, renderer, free: null };
  return api;
}

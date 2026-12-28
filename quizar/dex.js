// 도감: 문제를 맞히며 만난 친구를 이 기기에만 이름표(id)로 적어 두고, 고르면 3D로 돌려 보며 짧은 사실을 듣는다.
// 카메라 사진·얼굴·몸 움직임은 여기에 들어오지 않는다. 저장하는 것은 아래 id 목록뿐이다.
import { T, V3, renderer, clamp, damp } from './ar.js';
import { Contact } from './look.js';
import { glb, dropGlb, fx, Dino, Ptera } from './actors.js';
import { Swimmer } from './sea.js';
import { Astro, Rover, Shuttle, planet, boxOf, prep } from './space.js';
import { Beast, KATFUR } from './animal.js'; import { fur } from './fur.js';
import { Unicorn, Drake, bigCrystal } from './magic.js';

let L_ = null; const nop = () => {}, raw = (n, o = {}) => async () => { // 움직임이 없거나 스스로 도는 모형
  const g = await glb(n), r = new T.Group(); r.add(g.scene); if (o.tilt) g.scene.rotation.x = o.tilt; if (o.only) { const L = []; g.scene.traverse(m => { if (m.isMesh && !o.only.test(m.name + m.parent.name)) L.push(m); }); L.forEach(m => m.removeFromParent()); } prep(g.scene, o.env || 1.1); g.scene.traverse(m => { if (m.isMesh) { m.material.metalness = Math.min(m.material.metalness, o.metal ?? 0.1); o.fix?.(m); } }); o.end?.(); let mix = null; if (g.animations[0] && !o.still) { mix = new T.AnimationMixer(g.scene); mix.clipAction(g.animations[0]).play(); mix.update(0.01); } return { root: r, mix, sk: !!mix };
}, cls = (C, kind) => async () => { const d = await C.make(kind, nop); d.sk = true; return d; };
// [이름표, 이름, 읽어 줄 사실, 받을 파일, 만드는 법, { yaw 처음 방향, fly 띄우기, big 크기 }]
export const DEX = {
  dino: [
    ['trex', '티라노사우루스', '큰 이빨은 바나나만큼 길었어요.', ['trex'], cls(Dino, 'trex')], ['tri', '트리케라톱스', '이름은 얼굴에 뿔이 셋이라는 뜻이에요.', ['tri'], cls(Dino, 'tri')],
    ['ptera', '케찰코아틀루스', '공룡이 아니라 하늘을 날던 파충류예요.', ['ptera'], cls(Ptera), { fly: 1 }], ['sauro', '마멘키사우루스', '목이 몸길이의 절반쯤 됐어요.', ['sauro'], cls(Dino, 'sauro'), { sink: 0.19 }],
    ['fern', '고사리', '고사리 무리는 공룡보다 먼저 지구에 나타났어요.', ['fern'], raw('fern', { only: /_b/ })], ['egg', '공룡 알', '공룡 아기는 알을 깨고 태어났어요.', [], null, { sink: 0.05 }]],
  sea: [
    ['dolphin', '돌고래', '물 위로 올라와 숨을 쉬어요. 물고기가 아니에요.', ['dolphin'], cls(Swimmer, 'dolphin'), { fly: 1 }], ['turtle', '바다거북', '엄마 거북은 바닷가 모래에 알을 낳아요.', ['turtle'], cls(Swimmer, 'turtle'), { fly: 1 }],
    ['whale', '혹등고래', '물속에서 노래하듯 긴 소리를 내요.', ['whale'], cls(Swimmer, 'whale'), { fly: 1 }], ['clown', '흰동가리', '말미잘의 촉수 사이에 숨어 살아요.', ['clown'], raw('clown'), { fly: 1 }],
    ['horse', '해마', '아빠가 배 주머니에 알을 품어요.', ['horse'], raw('horse', { fix: m => m.material.color.set('#ffe08a') }), { fly: 1 }], ['starfish', '불가사리', '떨어진 팔이 다시 자라기도 해요.', ['starfish'], raw('starfish')]],
  space: [
    ['astro', '우주비행사', '우주복이 숨 쉴 산소를 줘요.', ['astro'], cls(Astro)], ['rover', '화성 탐사차', '화성을 돌아다니며 돌을 조사해요.', ['rover'], cls(Rover)],
    ['shuttle', '우주왕복선', '로켓처럼 올라가서 비행기처럼 내려앉았어요.', ['shuttle'], cls(Shuttle), { fly: 1 }], ['saturn', '토성', '고리는 수많은 얼음과 돌 조각이에요.', [], async () => ({ root: planet('saturn') }), { fly: 1 }],
    ['jupiter', '목성', '태양계에서 가장 큰 행성이에요.', [], async () => ({ root: planet('jupiter') }), { fly: 1, big: 0.8 }], ['earth', '지구', '겉은 절반이 넘게 바다로 덮여 있어요.', [], async () => ({ root: planet('earth') }), { fly: 1, big: 0.8 }]],
  animal: [
    ['elephant', '코끼리', '코로 물을 빨아올려 입에 넣어 마셔요.', ['elephant'], cls(Beast, 'elephant')], ['giraffe', '기린', '목뼈는 사람과 똑같이 일곱 개예요.', ['giraffe'], cls(Beast, 'giraffe')],
    ['meerkat', '미어캣', '두 발로 서서 적이 오는지 살펴요.', ['meerkat'], raw('meerkat', { fix: m => { if (m.name === 'fur') return; m.material.emissive.set(0); m.material.color.setRGB(0.92, 0.79, 0.6); L_ = [...(L_ || []), m]; }, end: () => { L_?.forEach(m => m.children.some(c => c.name === 'fur') || fur(m, KATFUR)); L_ = null; } })], ['butterfly', '나비', '발로 맛을 느껴요.', ['butterfly'], raw('butterfly', { tilt: 0.95, fix: m => { m.material.side = T.DoubleSide; } }), { fly: 1, big: 0.8 }]],
  magic: [
    ['unicorn', '유니콘', '뿔이 하나 달린 상상 속의 말이에요.', [], cls(Unicorn)], ['dragon', '아기 용', '옛이야기에 나오는 상상 속 동물이에요.', ['dragon'], cls(Drake), { fly: 1, big: 1.35 }],
    ['mush', '버섯', '버섯은 식물이 아니라 곰팡이와 한 무리예요.', ['mush'], raw('mush'), { sink: 0.035 }],
    ['crystal', '수정', '땅속에서 만들어진 반짝이는 돌이에요.', ['crystal'], async () => { const g = await glb('crystal'); let c = null; g.scene.updateMatrixWorld(true); g.scene.traverse(m => { if (m.isMesh) c = m; }); return { root: bigCrystal(c) }; }], ['stump', '나무 그루터기', '나이테를 세면 나무의 나이를 짐작할 수 있어요.', ['stump'], raw('stump')]],
};
export const DEXN = Object.values(DEX).flat().length, byId = Object.fromEntries(Object.entries(DEX).flatMap(([w, L]) => L.map(e => [e[0], { w, id: e[0], name: e[1], fact: e[2], files: e[3], make: e[4], o: e[5] || {} }])));
const KEY = 'jqwar_dex'; let got = null; export const have = () => { if (!got) { try { got = new Set(JSON.parse(localStorage.getItem(KEY) || '[]').filter(i => byId[i])); } catch { got = new Set(); } } return got; };
export function collect(w) { const e = DEX[w].find(x => !have().has(x[0])); if (!e) return null; got.add(e[0]); try { localStorage.setItem(KEY, JSON.stringify([...got])); } catch {} return byId[e[0]]; } // 이 세계에서 아직 못 만난 다음 친구

// ───────── 돌려 보는 무대 ─────────
// 세계마다: 배경 사진, 지평선 자리, 해가 오는 쪽과 빛깔, 뒤에서 드는 빛, 둘레 빛 세기
const SET = {
  dino: { f: 'pl_jun', hy: 0.47, sun: [-2.7, 3.7, 0.5], c: 0xffeccb, i: 4.2, rim: [2.4, 2.4, -3, 0xcfe6b0, 1.6], env: 0.95 },
  sea: { f: 'pl_sea2', hy: 0.42, sun: [-1.2, 4.4, 0.9], c: 0xc9f4ff, i: 3.0, rim: [2.2, 2.6, -3, 0x7fe0ff, 1.8], env: 1.0 },
  space: { f: 'pl_moon3', hy: 0.385, sun: [3.4, 2.7, 0.9], c: 0xfff6ea, i: 6.0, rim: [-2.6, 1.6, -3, 0x6d95ff, 0.9], env: 0.35 },
  animal: { f: 'pl_sav', hy: 0.388, sun: [-3.0, 3.6, 0.3], c: 0xffe2b4, i: 4.6, rim: [2.6, 2.2, -3, 0xffd6a0, 1.4], env: 0.85 },
  magic: { f: 'pl_mag', hy: 0.45, sun: [-2.4, 3.9, -0.1], c: 0xfff0c8, i: 3.6, rim: [2.4, 2.4, -3, 0xd8ffd0, 1.6], env: 0.95 },
}, KD = 0.80;
// 배경 사진을 땅에 맞춰 펴고, 동물이 선 자리만 또렷하게 두고 멀수록 흐리게(가까이서 찍은 사진처럼). 글이 놓이는 왼쪽과 아래쪽은 조금 어둡다
const BGF = `varying vec2 s; uniform sampler2D plt; uniform vec4 cm; uniform vec2 of; uniform float hy,moon,hh,ready; const float K=${KD.toFixed(2)};
  float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  vec4 bl(vec2 u,float r){ if(r<.0006) return textureLod(plt,u,0.); float l=log2(max(r*1344./2.4,1.)); vec4 c=textureLod(plt,u,l)*2.; for(int i=0;i<10;i++){ float a=float(i)*2.39996, q=r*sqrt((float(i)+.5)/10.); c+=textureLod(plt,u+vec2(cos(a),sin(a)*1.778)*q,l); } return c/12.; }
  void main(){ vec2 n=(s*2.-1.-of)*cm.x*vec2(cm.y,1.); float cp=cos(cm.z),sp=sin(cm.z); vec3 d=vec3(n.x,n.y*cp-sp,-n.y*sp-cp); float A=max(-d.z,.05), ax=d.x/A, sl=d.y/A, t=sl<-.001?cm.w/-sl:60.; float r=clamp(abs(1./t-1./hh)-.018,0.,.22)*.055;
    vec4 c=bl(vec2(.5+ax*K,1.-hy+sl*K*1.7778),r); if(moon>.5){ vec2 g=vec2(ax,sl)*150., i=floor(g), f=fract(g)-.5; float h=h2(i); vec2 o=(vec2(h2(i+3.1),h2(i+8.7))-.5)*.6; vec3 st=vec3(.008,.010,.022)+vec3(.9,.95,1.)*exp(-dot(f-o,f-o)*26.)*step(.93,h)*(h-.93)*9.; c.rgb=mix(st,c.rgb/max(c.a,.02),c.a); }
    vec2 v=s-vec2(.58,.5); c.rgb*=mix(1.,.62,smoothstep(.18,.75,dot(v,v)*1.7)); c.rgb*=mix(.42,1.,smoothstep(.02,.40,s.x+.10*(s.y-.5)))*mix(.62,1.,smoothstep(.0,.30,s.y)); gl_FragColor=vec4(c.rgb*ready,1.); }`;
function envOf(img, hy) { // 배경 사진을 하늘과 땅으로 둘러 반사와 둘레 빛을 만든다
  const c = document.createElement('canvas'); c.width = 64; c.height = 36; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.fillStyle = '#05070e'; x.fillRect(0, 0, 64, 36); x.drawImage(img, 0, 0, 64, 36); const p = x.getImageData(0, 0, 64, 36).data, W = 128, H = 64, D = new Float32Array(W * H * 4); let m = 0;
  for (let y = 0; y < H; y++) for (let k = 0; k < W; k++) { const el = (0.5 - (y + 0.5) / H) * Math.PI, u = Math.abs(((k + 0.5) / W * 4 + 0.5) % 2 - 1), v = clamp(hy - Math.tan(clamp(el, -1.2, 1.2)) * 0.62, 0, 0.999), j = ((v * 36 | 0) * 64 + Math.min(63, u * 64 | 0)) * 4, i = ((H - 1 - y) * W + k) * 4; let l = 0; for (let n = 0; n < 3; n++) { const q = (p[j + n] / 255) ** 2.2; D[i + n] = q * (1 + 2.5 * clamp((q - 0.6) / 0.4, 0, 1)); l += q * [0.3, 0.6, 0.1][n]; } D[i + 3] = 1; m += l * Math.cos(el); }
  m /= W * H * 0.6366; for (let i = 0; i < D.length; i++) if (i % 4 < 3) D[i] *= 0.34 / Math.max(m, 0.05); const t = new T.DataTexture(D, W, H, T.RGBAFormat, T.FloatType); t.mapping = T.EquirectangularReflectionMapping; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; const g = new T.PMREMGenerator(renderer), r = g.fromEquirectangular(t); g.dispose(); t.dispose(); return r;
}
export class Stage {
  constructor(hooks) {
    this.h = hooks; const s = this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(28, 1.6, 0.1, 60); this.cam.layers.enableAll(); this.spin = new T.Group(); s.add(this.spin); this.pit = 0; this.yaw = 0; this.vy = 0; this.no = 0; this.pop = 0;
    this.look = {}; const U = this.U = { plt: { value: null }, cm: { value: new T.Vector4(0.25, 1.78, 0, 1) }, of: { value: new T.Vector2(0.16, 0.23) }, hy: { value: 0.4 }, moon: { value: 0 }, hh: { value: 4.6 }, ready: { value: 0 } };
    const q = this.bgq = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 s; void main(){ s=uv; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: BGF })); q.renderOrder = -100; q.frustumCulled = false; s.add(q);
    const k = this.key = new T.DirectionalLight(0xffffff, 4); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 12 }); k.shadow.bias = -0.0005; k.shadow.normalBias = 0.012; k.shadow.radius = 4; const r = this.rim = new T.DirectionalLight(0xffffff, 1.5); s.add(k, r); k.layers.enableAll(); r.layers.enableAll();
    this.base = new T.Mesh(new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.62, color: 0x0c0805 })); this.base.receiveShadow = true; this.base.renderOrder = -5; s.add(this.base); this.con = new Contact(s, { wx: 4, wz: 2.5, lo: 0.06, hi: 0.7, near: 0.7, wide: 0.55, flat: 1 });
  }
  tint(w) { const S = this.S = SET[w], L = this.look[w] ||= (() => { const l = { ok: 0 }; l.t = new T.TextureLoader().load(`a/tex/${S.f}.webp`, t => { l.env = envOf(t.image, S.hy); l.ok = 1; this.w === w && this.dress(w); }); l.t.colorSpace = T.NoColorSpace; l.t.wrapS = l.t.wrapT = T.MirroredRepeatWrapping; l.t.generateMipmaps = true; l.t.minFilter = T.LinearMipmapLinearFilter; return l; })(); this.w = w; this.U.ready.value = L.ok ? 1 : 0; this.dress(w); }
  dress(w) { const S = SET[w], L = this.look[w], U = this.U; U.plt.value = L.t; U.hy.value = S.hy; U.moon.value = w === 'space' ? 1 : 0; this.fade = 1; this.key.position.set(...S.sun); this.key.color.set(S.c); this.key.intensity = S.i; this.rim.position.set(S.rim[0], S.rim[1], S.rim[2]); this.rim.color.set(S.rim[3]); this.rim.intensity = S.rim[4]; if (L.env) this.s.environment = L.env.texture; this.s.environmentIntensity = S.env; }
  async show(id) { // 한 번에 하나만 올려 두고, 앞의 것은 그래픽 메모리에서 내린다
    const no = ++this.no, e = byId[id]; this.clear(); this.tint(e.w);
    const d = await this.h.load(async () => { if (no !== this.no) return null; e.files.forEach(dropGlb); const x = e.make ? await e.make() : { root: this.h.egg() }; e.files.forEach(dropGlb); return x; }); if (!d) return; if (no !== this.no) { this.h.drop(); return; }
    this.d = d; this.e = e; this.y0 = 0; if (d.look !== undefined) d.look = null; if (d.put) d.put(0, 0, 0); if (d instanceof Swimmer) d.hover = () => d.root.position.y; /* 제자리에서 수평으로 떠 있게 */ d.root.visible = true; d.root.position.set(0, 0, 0); this.hold = new T.Group(); this.hold.add(d.root); d.root.traverse(m => { m.layers.set(0); if (m.isMesh) m.frustumCulled = false; }); for (let i = 0; i < 8; i++) this.act(0.04);
    this.hold.updateMatrixWorld(true); const b = boxOf(d.root, d.sk && !!d.root.getObjectByProperty('isSkinnedMesh', true)), z = b.getSize(V3()), c = b.getCenter(V3()), low = d instanceof Dino ? Math.min(...d.feet.map(f => f.getWorldPosition(V3()).y)) - d.footY : d.sk && !e.o.fly && e.make !== null && !d.mix ? 0 : b.min.y, k = 1.62 * (e.o.big || 1) / Math.max(z.y * 1.5, Math.hypot(z.x, z.z) * 0.66); this.k = k; this.y0 = d.root.position.y; const y = e.o.fly ? 0.12 + Math.max(0, 0.56 - z.y * k / 2) : 0; this.hold.position.set(-c.x * k, y - low * k - (d instanceof Dino ? 0 : e.o.sink || 0), -c.z * k); this.hold.scale.setScalar(k); this.spin.add(this.hold); /* 크기는 돌림판에 올리기 전에 잰다 */ d.root.traverse(m => { for (const u of m.isMesh ? [].concat(m.material).map(x => x?.userData?.U) : []) if (u?.cT) { u.cT = this.U.plt; u.cM = { value: new T.Vector4(0.5, 1 - this.S.hy, KD, KD * 1.7778) }; u.cH = { value: V3(0, 0, 3) }; u.cO = { value: 0.8 }; } }); this.yaw = -0.6; this.pit = 0.055; this.vy = 0.45; this.pop = 0; this.base.visible = !d.root.ball; this.con.t = 9; this.con.n = 0;
  }
  act(dt) { const d = this.d; if (!d) return; const p = d.root.position, F = [fx.glow, fx.bub, fx.dust]; F.forEach(f => { f.add = nop; }); if (d.mix) d.mix.update(dt); else if (d instanceof Ptera) d.mixer.update(dt); else d.update?.(dt); F.forEach(f => { delete f.add; }); p.x = p.z = 0; if (this.e.id !== 'dragon') p.y = this.y0 || 0; for (const q of [d.shade, d.under, ...(d.blobs || [])]) if (q) q.visible = false; if (d.root.ball) d.root.ball.rotation.y += dt * 0.12; }
  drag(dx, dy) { this.yaw += dx * 0.009; this.vy = clamp(dx * 0.4, -6, 6); this.pit = clamp(this.pit + dy * 0.005, -0.15, 0.7); this.held = 1; }
  draw(dt) {
    this.act(dt); this.held = Math.max(0, (this.held || 0) - dt * 4); if (!this.held) this.yaw += this.vy * dt; this.vy += (0.45 - this.vy) * damp(dt, 0.6); this.pop = Math.min(1, this.pop + dt / 0.45); const u = 1 - (1 - this.pop) ** 3; this.spin.rotation.y = this.yaw; this.spin.scale.setScalar(Math.max(0.001, u)); if (this.look[this.w]?.ok) this.U.ready.value = Math.min(1, this.U.ready.value + dt * 3);
    if (this.d instanceof Dino && this.pop === 1) { this.spin.updateMatrixWorld(true); this.hold.position.y += (this.d.footY * this.k - (this.e.o.sink || 0) - Math.min(...this.d.feet.map(f => f.getWorldPosition(V3()).y))) * damp(dt, 0.12); } // 발바닥을 받침에 붙인다
    const c = this.cam, W = innerWidth, H = innerHeight; c.aspect = W / H; c.setViewOffset(W, H, -W * 0.08, H * 0.115, W, H); c.position.set(0, 0.62 + Math.sin(this.pit) * 4.6, Math.cos(this.pit) * 4.6); c.lookAt(0, 0.62, 0); c.updateProjectionMatrix(); this.U.cm.value.set(Math.tan(c.fov * Math.PI / 360), c.aspect, this.pit, c.position.y); this.U.hh.value = Math.cos(this.pit) * 4.6; this.con.step(dt, 0, this.base.visible, 0.002); renderer.shadowMap.needsUpdate = true; renderer.clear(); renderer.render(this.s, c);
  }
  clear() { if (this.hold) { this.hold.removeFromParent(); this.hold = null; } if (this.d) { this.d.mixer?.stopAllAction(); this.d = null; this.h.drop(); } }
  close() { this.no++; this.clear(); }
}

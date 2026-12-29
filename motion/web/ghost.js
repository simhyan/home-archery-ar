// 사람 위에 겹치는 마네킹. 좌표는 영상 높이 = 1
var Ghost = (() => {
  const T = THREE, V3 = T.Vector3; let R, S, cam, g, B, mix, act, kb, block, holder, ready = false, dur = 3;
  const LEN = 1.39; // 마네킹 몸통+허벅지+정강이 길이 m
  async function init(cv) {
    R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.02; S = new T.Scene(); cam = new T.OrthographicCamera(0, 1, 0, -1, -10, 10);
    const e = new T.Scene(); e.background = new T.Color(0x14161a); const p = (x, y, z, w, h, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 1.2, 0); e.add(m); };
    p(-3, 3, 3.6, 2.4, 2.4, 0xfff6ee, 6); p(4, 1.6, 3, 2.6, 3, 0xe9f0ff, 2.4); p(0, 5, 0, 4, 4, 0xffffff, 1.6); p(0, -1.5, 0, 9, 9, 0x3a3c40, .5); S.environment = new T.PMREMGenerator(R).fromScene(e, .03).texture;
    const l = new T.DirectionalLight(0xfff6ee, 2.2); l.position.set(-1, 2, 3); S.add(l);
    const im = new Image; im.src = IDS[1]; await im.decode(); const x = new T.Texture(im); x.flipY = false; x.minFilter = x.magFilter = T.NearestFilter; x.generateMipmaps = false; x.needsUpdate = true;
    const lv = new Array(32).fill(0); MUSCLE.help.forEach(i => lv[i] = .5); MUSCLE.main.forEach(i => lv[i] = 1);
    const buf = Uint8Array.from(atob(MODELS.LOD1), c => c.charCodeAt(0)).buffer; MODELS.LOD1 = null; const m = await new Promise((a, b) => new GLTFLoader().parse(buf, '', a, b)); g = m.scene; B = {};
    g.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isMesh) { o.frustumCulled = false; const q = o.material, n = new T.MeshPhysicalMaterial({ map: q.map, normalMap: q.normalMap, roughnessMap: q.roughnessMap, roughness: .95, metalness: 0 });
      n.onBeforeCompile = s => { Object.assign(s.uniforms, { idT: { value: x }, lv: { value: lv } }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D idT;uniform float lv[32];').replace('#include <map_fragment>', `#include <map_fragment>
vec4 mt=texture2D(idT,vMapUv);int mi=int(mt.r*255./8.+.5);float ma=lv[mi]*mt.g;float fl=clamp(diffuseColor.g/.36,.0,1.5);vec3 mc=mix(vec3(.86,.27,.03),vec3(.66,.022,.016),smoothstep(.55,.95,lv[mi]));diffuseColor.rgb=mix(diffuseColor.rgb,mc*(.35+.65*fl),clamp(ma*1.7,0.,1.)*.94);`); }; o.material = n; } });
    const iron = new T.MeshStandardMaterial({ color: 0x26292d, roughness: .42, metalness: .3 }); kb = new T.Group(); const b = new T.Mesh(new T.SphereGeometry(.098, 32, 22), iron); b.scale.y = .95; b.position.y = -.17;
    const h = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-.066, -.10], [-.078, -.045], [-.052, -.004], [0, 0], [.052, -.004], [.078, -.045], [.066, -.10]].map(p => new V3(p[0], p[1], 0))), 32, .0155, 12), iron), f = new T.Mesh(new T.CylinderGeometry(.06, .06, .02, 32), iron); f.position.y = -.262; kb.add(b, h, f); kb.scale.setScalar(1.1);
    block = new T.Mesh(new T.BoxGeometry(.23, .14, .14), new T.MeshStandardMaterial({ color: 0x5d656d, roughness: .85 })); block.position.set(0, .07, .066);
    holder = new T.Group(); holder.add(g, kb, block); S.add(holder); mix = new T.AnimationMixer(g); const c = m.animations.find(a => a.name === 'kettlebell_deadlift'); act = mix.clipAction(c); act.play(); dur = c.duration; ready = true;
  }
  const w = n => B[n].getWorldPosition(new V3);
  // o: {W,H 픽셀, a 가로세로비, idx 기준 순번, x,y 발목 자리, len 몸 길이, f 보는 쪽(-1 왼쪽), turn 살짝 돌리기}
  function draw(o) {
    if (!ready) return; if (R.domElement.width !== o.W || R.domElement.height !== o.H) R.setSize(o.W, o.H, false); cam.right = o.a; cam.updateProjectionMatrix(); if (o.hide) { R.clear(); return; }
    act.time = Math.min(dur - 1e-3, (o.idx + 1) / 30); mix.update(0); const s = o.len / LEN; holder.scale.setScalar(s); holder.rotation.y = (o.f < 0 ? -Math.PI / 2 : Math.PI / 2) + (o.turn || 0); holder.position.set(0, 0, 0); holder.updateMatrixWorld(true);
    { const c = new V3; for (const k of 'lr') for (const n of ['middle_01_', 'middle_02_', 'middle_03_']) c.add(w(n + k)); kb.position.copy(holder.worldToLocal(c.multiplyScalar(1 / 6))); } // 마네킹이 든 케틀벨. 점수와는 상관없음
    const a = w(o.f < 0 ? 'foot_l' : 'foot_r'); holder.position.set(o.x - a.x, -o.y - a.y, 0); holder.updateMatrixWorld(true); R.render(S, cam);
  }
  return { init, draw, get ready() { return ready; }, joint: n => { const v = w(n); return [v.x, -v.y]; } };
})();

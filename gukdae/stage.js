// 실제 중계처럼 보이게 하는 것들(0.8.0): 둘레 빛, 입체 잔디, 튀는 풀과 흙, 천처럼 늘어나는 그물, 심판, 전광판, 마지막 화면 다듬기
import * as THREE from 'three';
const V3 = THREE.Vector3, clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// ---- 둘레 빛: 하늘, 관중석, 잔디에서 되비치는 빛을 작은 장면으로 만들어 모든 재질에 비춘다
export function makeEnv(renderer, skyTex, night) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), B = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, color: new THREE.Color().setScalar(night ? 1 : 1.5) })));
  const g = new THREE.Mesh(new THREE.CircleGeometry(60, 32), B(0x58603c, night ? .55 : .75)); g.rotation.x = -Math.PI / 2; g.position.y = -2; s.add(g);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(62, 50, 24, 32, 1, true), B(0x5b5a60, night ? .5 : .55)); st.position.y = 9; s.add(st);
  if (night) for (const a of [.6, 2.5, 3.75, 5.7]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), B(0xf2f7ff, 26)); l.position.set(Math.cos(a) * 55, 36, Math.sin(a) * 55); l.lookAt(0, 0, 0); s.add(l); }
  const rt = pm.fromScene(s, .02, .5, 200); pm.dispose(); return rt;
}

// ---- 입체 잔디: 카메라가 낮게 내려왔을 때만 앞쪽 바닥에 한 올씩 심는다. 줄무늬와 흰 선 색을 바닥과 똑같이 따른다
export function makeBlades(scene, F, lines, M, phone) {   // 폰: 다시 보기처럼 카메라가 낮을 때만, 가까운 곳에만 심는다
  const N = phone ? 11000 : 78000, R = phone ? 4.6 : 9.5, K = 7, pos = [], up = [], idx = []; let sd = 99; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < K; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * .062, x = Math.cos(a) * r, z = Math.sin(a) * r, b = rnd() * 6.283, w = .0032 + rnd() * .002, h = .026 + rnd() * .018, lx = Math.cos(b + 1.3) * .014, lz = Math.sin(b + 1.3) * .014, o = pos.length / 3, cx = Math.cos(b) * w, cz = Math.sin(b) * w;
    pos.push(x - cx, 0, z - cz, x + cx, 0, z + cz, x - cx * .8 + lx * .35, h * .6, z - cz * .8 + lz * .35, x + cx * .8 + lx * .35, h * .6, z + cz * .8 + lz * .35, x + lx, h, z + lz); up.push(0, 0, .6, .6, 1); idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(up, 1)); g.setIndex(idx);
  const o = new Float32Array(N * 4); for (let i = 0; i < N; i++) { o[i * 4] = rnd() * R * 2; o[i * 4 + 1] = rnd() * R * 2; o[i * 4 + 2] = rnd() * 6.283; o[i * 4 + 3] = rnd(); } g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = N;
  const U = { uC: { value: new THREE.Vector2() }, uR: { value: R }, uTm: { value: 0 }, uHL: { value: F.L / 2 }, uHW: { value: F.W / 2 }, uLn: { value: lines }, uLM: { value: M }, uFt: { value: Array.from({ length: 12 }, () => new V3(0, -9, 0)) } };
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = `attribute vec4 aO;attribute float aU;uniform vec2 uC;uniform float uR,uTm,uHL,uHW,uLM;uniform sampler2D uLn;uniform vec3 uFt[12];varying vec4 vH;varying float vL;\n` + s.vertexShader.replace('#include <begin_vertex>', `
      vec2 w=uC-uR+mod(aO.xy-uC+uR,2.*uR); float c=cos(aO.z),n=sin(aO.z); vec3 q=position; q.xz=mat2(c,n,-n,c)*q.xz; float d=distance(w,uC)/uR;
      float st=sign(sin(w.x/uHL*floor(uHL/2.9+.5)*3.14159)), grow=smoothstep(1.,.62,d)*(.72+.56*aO.w); q.y*=grow; q.x+=st*.012*aU*aU+sin(uTm*2.1+w.x*1.7+w.y)*.003*aU;   /* 깎은 방향으로 누운 결 + 바람 */
      vec4 cq=projectionMatrix*modelViewMatrix*vec4(w.x,.02,w.y,1.); bool see=d<1.&&cq.w>0.&&abs(cq.x)<cq.w*1.05+.12&&abs(cq.y)<cq.w*1.05+.12;   /* 키가 0이거나 화면 밖인 풀은 계산하지 않고 접는다 */
      float pr=0.; if(see) for(int i=0;i<12;i++){ vec2 e=w-uFt[i].xz; float k=smoothstep(.17,.05,length(e))*smoothstep(.10,.0,uFt[i].y); pr=max(pr,k); q.xz+=e*k*.35*aU; } q.y*=1.-.86*pr;   /* 발과 공에 눌린 자리 */
      vec3 transformed=see?vec3(w.x+q.x,q.y+.004,w.y+q.z):vec3(w.x,-3.,w.y); vH=vec4(aU,aO.w,st,pr); vL=!see?0.:textureLod(uLn,vec2((w.x+uHL+uLM)/(2.*(uHL+uLM)),1.-(w.y+uHW+uLM)/(2.*(uHW+uLM))),0.).a;`);
    s.fragmentShader = 'varying vec4 vH;varying float vL;\n' + s.fragmentShader.replace('#include <color_fragment>', `
      vec4 vG=clamp(vH,vec4(0.,0.,-1.,0.),vec4(1.)); vec3 g=mix(vec3(.044,.100,.018),mix(vec3(.105,.205,.040),vec3(.165,.235,.060),vG.y*vG.y),vG.x); g*=1.+vG.z*.10; if(vG.y>.97) g=mix(g,vec3(.20,.20,.07),.4); g=mix(g,vec3(.78),step(.5,vL)*smoothstep(.1,.5,vG.x)); diffuseColor.rgb=g*(1.-.25*vG.w)*${phone ? '.80' : '1.'};`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'); };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh); const dir = new V3();
  return { mesh, few: v => { g.instanceCount = v ? N * .5 | 0 : N; }, tick(cam, dt, feet, ball) { const h = cam.position.y; mesh.visible = h < 5.5; if (!mesh.visible) return; cam.getWorldDirection(dir); const l = hyp(dir.x, dir.z) || 1, a = clamp(R * .78 + (phone ? .6 : 0), 0, 9); U.uC.value.set(cam.position.x + dir.x / l * a, cam.position.z + dir.z / l * a); U.uTm.value = (U.uTm.value + dt) % 600; let i = 0; for (const f of feet) { if (i >= 11) break; if (hyp(f.x - U.uC.value.x, f.z - U.uC.value.y) < R) U.uFt.value[i++].copy(f); } while (i < 11) U.uFt.value[i++].set(0, -9, 0); U.uFt.value[11].set(ball.x, ball.y - .12, ball.z); for (const v of U.uFt.value) if (v.y === -9) v.y = 9; },
    dispose() { scene.remove(mesh); g.dispose(); m.dispose(); } };
}

// ---- 튀는 풀과 흙, 물방울
export function makeBits(scene) {
  const N = 420, pos = new Float32Array(N * 3).fill(-9), col = new Float32Array(N * 3), v = new Float32Array(N * 3), life = new Float32Array(N), g = new THREE.BufferGeometry(); let n = 0, live = 0;
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size: .032, vertexColors: true, transparent: true, opacity: .95 })); m.frustumCulled = false; m.visible = false; scene.add(m);
  return { emit(x, y, z, dx, dz, k, count) { for (let i = 0; i < count; i++) { const j = n++ % N, a = Math.random() * 6.283, r = Math.random(), e = Math.random(); pos.set([x + Math.cos(a) * .1 * r, y + .02, z + Math.sin(a) * .1 * r], j * 3); v.set([dx * k * (.3 + r * .7) + Math.cos(a) * .9 * k * r, (1 + 2.4 * Math.random()) * k, dz * k * (.3 + r * .7) + Math.sin(a) * .9 * k * r], j * 3); col.set(e < .66 ? [.06 + .06 * r, .15 + .09 * r, .02] : e < .86 ? [.11, .07, .03] : [.5, .55, .5], j * 3); life[j] = .9; } live = 1; g.attributes.color.needsUpdate = true; },
    tick(dt) { if (live <= 0) { m.visible = false; return; } live = 0; m.visible = true; for (let j = 0; j < N; j++) { if (life[j] <= 0) continue; life[j] -= dt; const o = j * 3; v[o + 1] -= 9.8 * dt; for (let q = 0; q < 3; q++) pos[o + q] += v[o + q] * dt; if (pos[o + 1] < .02) { pos[o + 1] = .02; v[o] = v[o + 2] = v[o + 1] = 0; } if (life[j] <= 0) pos[o + 1] = -9; else live = 1; } g.attributes.position.needsUpdate = true; } };
}

// ---- 천처럼 움직이는 그물: 윗면과 뒷면을 한 장으로 잇고, 매듭마다 옆 매듭과의 길이를 지키게 한다. 공이 닿으면 밀려나며 늘어난다
export function makeNet(w, h, dt0, db, mat) {
  const C = 40, A = 8, Bn = 15, Rn = A + Bn, n = (C + 1) * (Rn + 1), p = new Float32Array(n * 3), q = new Float32Array(n * 3), b0 = new Float32Array(n * 3), uv = [], idx = [], pin = new Uint8Array(n), cell = .24; const sl = hyp(db - dt0, h);
  for (let r = 0; r <= Rn; r++) for (let c = 0; c <= C; c++) { const i = r * (C + 1) + c, u = c / C * 2 - 1, t = r <= A ? r / A : (r - A) / Bn, top = r <= A, sag = top ? Math.sin(t * Math.PI) * .10 * (1 - u ** 8) : Math.sin(t * Math.PI) * .07 * (1 - u ** 8); b0.set([top ? dt0 * t : dt0 + (db - dt0) * t + sag, top ? h - sag : h * (1 - t), u * w], i * 3); uv.push((u + 1) * w / cell, (top ? dt0 * t : dt0 + sl * t) / cell); pin[i] = c === 0 || c === C || r === 0 || r === Rn || (r === A && c % 8 === 0) ? 1 : 0; }
  for (let r = 0; r < Rn; r++) for (let c = 0; c < C; c++) { const o = r * (C + 1) + c; idx.push(o, o + 1, o + C + 2, o, o + C + 2, o + C + 1); }
  p.set(b0); q.set(b0); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 2; mesh.frustumCulled = false;
  const E = []; for (let r = 0; r <= Rn; r++) for (let c = 0; c <= C; c++) { const i = r * (C + 1) + c; for (const j of [c < C ? i + 1 : -1, r < Rn ? i + C + 1 : -1]) if (j >= 0 && !(pin[i] && pin[j])) E.push(i, j, hyp(b0[i * 3] - b0[j * 3], b0[i * 3 + 1] - b0[j * 3 + 1], b0[i * 3 + 2] - b0[j * 3 + 2]) * 1.015); }
  let awake = 0;
  return { mesh, hit(z, y, k = 1) { awake = 3.5; for (let i = 0; i < n; i++) if (!pin[i]) { const d2 = (b0[i * 3 + 2] - z) ** 2 + (b0[i * 3 + 1] - y) ** 2; q[i * 3] -= .05 * k * Math.exp(-d2 / .5); } },
    tick(dt, bx, by, bz, R) { const near = bx > .1 && bx < db + 1.2 && Math.abs(bz) < w + .3 && by < h + .4 && (bx > dt0 - .5 || by > h - .5); if (near) awake = Math.max(awake, 1.5); if (awake <= 0 || dt <= 0) return; awake -= dt; const S = 2, hh = Math.min(dt, .033) / S;
      for (let s = 0; s < S; s++) {
        for (let i = 0; i < n; i++) { if (pin[i]) continue; const o = i * 3; for (let k = 0; k < 3; k++) { const v = (p[o + k] - q[o + k]) * .984; q[o + k] = p[o + k]; p[o + k] += v + (b0[o + k] - p[o + k]) * 26 * hh * hh * 1.6; } p[o + 1] -= 2.2 * hh * hh; }
        for (let it = 0; it < 4; it++) { for (let e = 0; e < E.length; e += 3) { const a = E[e] * 3, b = E[e + 1] * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; if (L <= E[e + 2]) continue; const f = (L - E[e + 2]) / L * .62, wa = pin[E[e]] ? 0 : pin[E[e + 1]] ? 1 : .5, wb = pin[E[e + 1]] ? 0 : 1 - wa; p[a] += dx * f * wa; p[a + 1] += dy * f * wa; p[a + 2] += dz * f * wa; p[b] -= dx * f * wb; p[b + 1] -= dy * f * wb; p[b + 2] -= dz * f * wb; }
          if (near) for (let i = 0; i < n; i++) { if (pin[i]) continue; const o = i * 3, dx = p[o] - bx, dy = p[o + 1] - by, dz = p[o + 2] - bz, rr = R * 1.7, d2 = dx * dx + dy * dy + dz * dz; if (d2 < rr * rr) { const top = i < A * (C + 1); if (top) p[o + 1] = Math.max(p[o + 1], by + Math.sqrt(Math.max(0, rr * rr - dx * dx - dz * dz))); else p[o] = Math.max(p[o], bx + Math.sqrt(Math.max(0, rr * rr - dy * dy - dz * dz))); } else if (i >= A * (C + 1) && dx < 0 && dx > -.9 && hyp(dy, dz) < rr) p[o] = bx + R; } } }
      g.attributes.position.needsUpdate = true; } };
}

// ---- 심판 셋: 주심은 공을 대각선으로 따라다니고 부심 둘은 옆줄에서 마지막 수비수를 맞춘다. 경기 규칙에는 끼어들지 않는다
let flagT = null;
export function makeReferees(F, makePlayer, field, kits, blob) {
  const HL = F.L / 2, HW = F.W / 2, far = (a, b) => { const x = new THREE.Color(a), y = new THREE.Color(b); return hyp(x.r - y.r, x.g - y.g, x.b - y.b); }, used = kits.flatMap(k => [k.k[0], k.gk]);
  const c = ['#15171c', '#d9e021', '#19b5c9', '#e2479b'].sort((a, b) => Math.min(...used.map(u => far(u, b))) - Math.min(...used.map(u => far(u, a))))[0], kit = { id: 'REF', k: [c, '#0c0d10', '#101216', '#101216', 0], gk: c, seed: 5 };
  /* 부심 깃발: 노랑과 주황 바둑판, 달리면 물결친다 */
  if (!flagT) { const [fc, fg] = canvas(128, 128); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { fg.fillStyle = (a + b) & 1 ? '#e8391c' : '#f4d21a'; fg.fillRect(a * 32, b * 32, 32, 32); } fg.fillStyle = 'rgba(20,20,24,.55)'; fg.fillRect(0, 0, 5, 128); flagT = new THREE.CanvasTexture(fc); flagT.colorSpace = THREE.SRGBColorSpace; flagT.anisotropy = 4; }
  const L = [0, 1, 2].map(i => { const r = makePlayer(kit, 100, false, 9, 90 + i), p = { i: 90 + i, num: 100, team: 0, gk: false, x: i ? (i === 1 ? -HL / 2 : HL / 2) : 4, z: i ? (i === 1 ? -1 : 1) * (HW + 1.1) : 9, vx: 0, vz: 0, dir: i === 1 ? Math.PI / 2 : -Math.PI / 2, act: '', actT: 0 }; r.g.position.set(p.x, 0, p.z); field.add(r.g); const b = blob(); field.add(b);
    if (i) { const s = new THREE.Group(), st = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .5, 6), new THREE.MeshStandardMaterial({ color: 0x111111 })), fl = new THREE.Mesh(new THREE.PlaneGeometry(.36, .30, 10, 4).translate(.18, 0, 0), new THREE.MeshStandardMaterial({ map: flagT, side: THREE.DoubleSide, roughness: .75 })), gr = new THREE.Mesh(new THREE.CylinderGeometry(.014, .012, .12, 8), new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: .9 })); st.position.y = -.2; gr.position.y = -.02; fl.position.set(.008, -.30, 0); s.add(st, gr, fl); p.flag = { g: fl.geometry, b: fl.geometry.attributes.position.array.slice(), t: i * 2 }; r.hands[1].add(s); s.position.x = .09; s.scale.setScalar(1 / r.hands[1].getWorldScale(new V3()).x); }
    return { r, p, b }; });
  return { L, tick(S, dt, jump, anim) { const B = S.ball;
    for (let i = 0; i < 3; i++) { const { r, p, b } = L[i]; let tx, tz, mx = 5.6;
      if (!i) { const sd = B.z > 2 ? -1 : B.z < -2 ? 1 : (p.z > B.z ? 1 : -1); tx = clamp(B.x * .86 - Math.sign(B.vx || 1) * (S.rp ? 9 : 6), -HL + 9, HL - 9); tz = clamp(B.z + sd * (S.rp ? 16 : 11), -HW + 5, HW - 5); mx = 6.4; for (const q of S.P) { const dx = p.x - q.x, dz = p.z - q.z, d = hyp(dx, dz); if (d < 3 && d > .01) { const k = (3 - d) * 1.6; tx += dx / d * k; tz += dz / d * k; if (d < 1) { p.x += dx / d * (1 - d) * .3; p.z += dz / d * (1 - d) * .3; } } } }
      else { const s = i === 1 ? -1 : 1, T = s < 0 ? 0 : 1, xs = S.P.filter(q => q.team === T).map(q => q.x * s).sort((a, b) => b - a); tx = s * clamp(Math.max(xs[1] ?? 0, B.x * s, 0), 0, HL); tz = i === 1 ? -(HW + 1.1) : HW + 1.1; }
      if (jump) { p.x = tx; p.z = tz; p.vx = p.vz = 0; r.tp = true; }
      const ex = tx - p.x, ez = tz - p.z, d = hyp(ex, ez), v = d < .7 ? 0 : Math.min(mx, d * .75), a = Math.min(1, 2.6 * dt); p.vx += ((d ? ex / d : 0) * v - p.vx) * a; p.vz += ((d ? ez / d : 0) * v - p.vz) * a; p.x += p.vx * dt; p.z += p.vz * dt;
      const sp = hyp(p.vx, p.vz), aim = sp > 1.2 ? Math.atan2(p.vz, p.vx) : Math.atan2(B.z - p.z, B.x - p.x), da = Math.atan2(Math.sin(aim - p.dir), Math.cos(aim - p.dir)); p.dir += da * Math.min(1, 6 * dt); anim(r, p, dt); if (p.flag) { const f = p.flag, A = f.g.attributes.position, k = Math.min(1, .35 + sp * .14); f.t += dt * (3 + sp * 1.6); for (let n = 0; n < A.count; n++) { const x = f.b[n * 3], y = f.b[n * 3 + 1], u = x / .36; A.setXYZ(n, x * (1 - .10 * k * u), y - .05 * (1 - k * .6) * u * u, Math.sin(u * 5.2 - f.t * 2.2 + y * 4) * .045 * k * u); } A.needsUpdate = true; f.g.computeVertexNormals(); } b.position.x = p.x; b.position.z = p.z; } } };
}

// ---- 전광판 두 대: 양쪽 골대 뒤 지붕 아래
export function makeScreens(field, keep, F, kit, names) {
  const [c, g] = canvas(1024, 384), t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = keep(new THREE.MeshBasicMaterial({ map: t, toneMapped: false })), fr = keep(new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: .6 })); let last = '';
  for (const s of [-1, 1]) { const G = new THREE.Group(); G.position.set(s * (F.L / 2 + 14.5), 21.5, 0); G.rotation.y = -s * Math.PI / 2; const b = new THREE.Mesh(new THREE.BoxGeometry(16.6, 6.6, .5), fr), f = new THREE.Mesh(new THREE.PlaneGeometry(16, 6), m); f.position.z = .27; G.add(b, f); field.add(G); }
  return { tick(S) { const mm = Math.floor(S.shown ?? 0), key = S.score.join(':') + mm + (S.phase === 'goal'); if (key === last) return; last = key; g.fillStyle = '#070b14'; g.fillRect(0, 0, 1024, 384); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (S.phase === 'goal') { g.fillStyle = kit[S.score[0] >= S.score[1] ? 0 : 1].k[0]; }
    for (const i of [0, 1]) { g.fillStyle = kit[i].k[0]; g.fillRect(i ? 964 : 0, 0, 60, 384); g.fillStyle = '#fff'; g.font = '800 64px "Malgun Gothic", Arial, sans-serif'; g.fillText(names[i], i ? 770 : 254, 84, 360); }
    g.fillStyle = '#fff'; g.font = '900 210px Arial, sans-serif'; g.fillText(S.score[0], 254, 240); g.fillText(S.score[1], 770, 240); g.fillStyle = '#ffd94a'; g.fillText(':', 512, 226); t.needsUpdate = true; } };
}

// ---- 마지막 화면: 틈새 그늘(AO), 빛 번짐, 앞뒤 흐림, 카메라 움직임 흐림, 색 보정. PC에서만 쓴다
export function makePost(renderer, scene, cam) {
  const O = { ms: 4, ao: 1, bloom: 1 }, white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); white.needsUpdate = black.needsUpdate = true;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), QS = new THREE.Scene(), QC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; QS.add(quad); let ms = 0, W = 0, H = 0, main = null, ao = null, ab = null, bl = [], prev = new THREE.Matrix4(), has = false, dof = 0;
  const VS = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = (fragmentShader, uniforms, tm = false) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: tm });
  const DEP = 'uniform sampler2D tD;uniform vec2 uNF;float lin(vec2 u){float z=textureLod(tD,u,0.).r*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}\n';
  const aoM = mk(DEP + `uniform vec2 uP,uPx;varying vec2 vU;vec3 vp(vec2 u){float z=lin(u);return vec3((u*2.-1.)*uP*z,-z);}
    void main(){ float z=lin(vU); if(z>90.){gl_FragColor=vec4(1.);return;} vec3 p=vp(vU),dx=vp(vU+vec2(uPx.x,0.))-p,dx2=p-vp(vU-vec2(uPx.x,0.)),dy=vp(vU+vec2(0.,uPx.y))-p,dy2=p-vp(vU-vec2(0.,uPx.y)); if(abs(dx2.z)<abs(dx.z))dx=dx2; if(abs(dy2.z)<abs(dy.z))dy=dy2; vec3 n=normalize(cross(dx,dy));
      float r=clamp(.42/(uP.y*z)*.5,2.*uPx.y,.09),a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,o=0.; for(int i=0;i<10;i++){ float k=(float(i)+.5)/10.,t=a+float(i)*2.4; vec2 d=vec2(cos(t)*uP.y/uP.x,sin(t))*r*sqrt(k); vec3 q=vp(vU+d)-p; float l=length(q)+1e-4; o+=max(0.,dot(q/l,n)-.08)*smoothstep(.75,.12,l); } gl_FragColor=vec4(vec3(clamp(1.-o/10.*2.3,0.,1.)),1.); }`, { tD: { value: null }, uNF: { value: new THREE.Vector2() }, uP: { value: new THREE.Vector2() }, uPx: { value: new THREE.Vector2() } });
  const blurA = mk('uniform sampler2D tA;uniform vec2 uS;varying vec2 vU;void main(){float s=0.;for(int x=-1;x<=2;x++)for(int y=-1;y<=2;y++)s+=texture2D(tA,vU+(vec2(x,y)-.5)*uS).r;gl_FragColor=vec4(vec3(s/16.),1.);}', { tA: { value: null }, uS: { value: new THREE.Vector2() } });
  const down = mk('uniform sampler2D tA;uniform vec2 uS;uniform float uT;varying vec2 vU;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 s=min(texture2D(tA,vU+(vec2(i&1,i>>1)*2.-1.)*uS).rgb,vec3(12.));if(uT>0.)s*=smoothstep(uT,uT*2.,max(s.r,max(s.g,s.b)));c+=s;}gl_FragColor=vec4(c*.25,1.);}', { tA: { value: null }, uS: { value: new THREE.Vector2() }, uT: { value: 0 } });
  const fin = mk(DEP + `uniform sampler2D tC,tA,tB1,tB2,tB3;uniform vec2 uPx;uniform float uDof,uFoc,uMb,uTm,uSat;uniform mat4 uInv,uPrev;varying vec2 vU;
    void main(){ float z=lin(vU); vec3 c; vec2 mv=vec2(0.); if(uMb>0.){ vec4 w=uInv*vec4(vU*2.-1.,texture2D(tD,vU).r*2.-1.,1.); w/=w.w; vec4 q=uPrev*w; mv=(vU-(q.xy/q.w*.5+.5))*uMb; float l=length(mv/uPx),mxx=uPx.y>0.?.012/uPx.y:0.; if(l>mxx) mv*=mxx/l; if(l<1.) mv=vec2(0.); }
      float coc=uDof*clamp(abs(z-uFoc)/max(uFoc,1.)-.18,0.,1.); if(coc>.02){ vec3 s=vec3(0.); float n=0.,a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283; for(int i=0;i<18;i++){ float k=sqrt((float(i)+.5)/18.),t=a+float(i)*2.4; vec2 u=vU+vec2(cos(t)*uPx.x,sin(t)*uPx.y)*k*coc*.0085/uPx.y; float zz=lin(u),w=zz>uFoc*1.1||zz>z-.5?1.:.05; s+=clamp(textureLod(tC,u,0.).rgb,0.,6.)*w; n+=w; } c=s/n; }
      else if(mv!=vec2(0.)){ c=vec3(0.); for(int i=0;i<7;i++) c+=textureLod(tC,vU-mv*(float(i)/6.-.5),0.).rgb; c/=7.; } else c=texture2D(tC,vU).rgb;
      c*=mix(1.,texture2D(tA,vU).r,.82*(1.-coc)); c+=texture2D(tB1,vU).rgb*.05+texture2D(tB2,vU).rgb*.05+texture2D(tB3,vU).rgb*.05;
      c=max(c,vec3(0.))*1.14; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uSat); vec2 e=vU-.5; c*=1.-dot(e,e)*.38; gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      float gr=fract(sin(dot(gl_FragCoord.xy+uTm*61.,vec2(12.9898,78.233)))*43758.5453)-.5; gl_FragColor.rgb+=gr*.014; }`, { tD: { value: null }, uNF: { value: new THREE.Vector2() }, tC: { value: null }, tA: { value: null }, tB1: { value: null }, tB2: { value: null }, tB3: { value: null }, uPx: { value: new THREE.Vector2() }, uDof: { value: 0 }, uFoc: { value: 10 }, uMb: { value: 0 }, uTm: { value: 0 }, uSat: { value: .91 }, uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() } }, true);
  const RT = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o }), sz = new THREE.Vector2();
  function size() { renderer.getDrawingBufferSize(sz); if (sz.x === W && sz.y === H && ms === O.ms) return; ms = O.ms; W = sz.x; H = sz.y; drop(); main = RT(W, H, { depthBuffer: true, samples: O.ms }); main.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); const A = Math.min(1, 1100 / H) * .75; ao = RT(W * A, H * A, { type: THREE.UnsignedByteType }); ab = RT(W * A, H * A, { type: THREE.UnsignedByteType }); bl = [4, 8, 16, 32].map(k => RT(W / k, H / k)); has = false; }
  function drop() { for (const r of [main, ao, ab, ...bl]) if (r) { r.depthTexture?.dispose(); r.dispose(); } main = ao = ab = null; bl = []; }
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(QS, QC); }, vp = new THREE.Matrix4();
  return { O, drop: () => { drop(); W = H = 0; }, render(dt, foc, wantDof, mb, cut) { size(); renderer.setRenderTarget(main); renderer.render(scene, cam); const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; const t = Math.tan(cam.fov * Math.PI / 360);
      if (O.ao) { aoM.uniforms.tD.value = main.depthTexture; aoM.uniforms.uNF.value.set(cam.near, cam.far); aoM.uniforms.uP.value.set(t * cam.aspect, t); aoM.uniforms.uPx.value.set(1 / ao.width, 1 / ao.height); run(aoM, ao); blurA.uniforms.tA.value = ao.texture; blurA.uniforms.uS.value.set(1 / ao.width, 1 / ao.height); run(blurA, ab); }
      if (O.bloom) { let src = main.texture, sw = W, sh = H; bl.forEach((r, i) => { down.uniforms.tA.value = src; down.uniforms.uS.value.set(1 / sw, 1 / sh); down.uniforms.uT.value = i ? 0 : 1.15; run(down, r); src = r.texture; sw = r.width; sh = r.height; }); }
      vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (!has || cut) prev.copy(vp); has = true; dof = cut ? wantDof : dof + (wantDof - dof) * Math.min(1, 5 * dt); const u = fin.uniforms; u.tD.value = main.depthTexture; u.uNF.value.set(cam.near, cam.far); u.tC.value = main.texture; u.tA.value = O.ao ? ab.texture : white; u.tB1.value = O.bloom ? bl[1].texture : black; u.tB2.value = O.bloom ? bl[2].texture : black; u.tB3.value = O.bloom ? bl[3].texture : black; u.uPx.value.set(1 / W, 1 / H); u.uDof.value = dof; u.uFoc.value = foc; u.uMb.value = mb; u.uTm.value = (u.uTm.value + .37) % 7; u.uInv.value.copy(vp).invert(); u.uPrev.value.copy(prev); prev.copy(vp); run(fin, null); renderer.shadowMap.autoUpdate = au; } };
}

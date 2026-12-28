// 몸 인식 일꾼: 화면을 그리는 일과 따로 돈다. 받은 영상은 이 기기 안에서만 쓰고 저장하거나 보내지 않는다.
// 일꾼(Worker)이 안 되는 기기에서는 같은 파일을 화면 쪽에서 그대로 불러 쓴다(self.QWT).
(() => {
  const MODEL = m => `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_${m}/float16/1/pose_landmarker_${m}.task`;
  let V, files, lm, name = 'full', cost = [], swapping = false, small, sg, tiny, tg, grid, gg, last = 0, nth = 0, lightAt = -1e9, peer = null, seg = null, box = null, miss = 0, nextLook = 0, side = 0, mate = null, asking = 0, reply = null, pv, pg, mv, mg, mi, cut, cg, cp, cq;
  const mk = (w, h) => typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  // 사람 영역 그림 읽기: 기기에 따라 실수 그림을 바로 못 읽는 그래픽 칩이 있어(전부 0이 나온다) 네 점씩 묶은 보통 색 그림으로 옮겨 그린 뒤 읽는다
  let gc, dg = ''; const RS = new Map();
  function readMask(m, cv) {
    const gl = cv.getContext('webgl2'); let R = RS.get(gl); if (!gl || !m.hasWebGLTexture()) throw new Error('그림 없음'); const w = m.width, h = m.height, W = w >> 2;
    if (!R) { const sh = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(a*2.-1.,0.,1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform highp sampler2D t; out vec4 o; void main(){ ivec2 q=ivec2(gl_FragCoord.xy); q.x*=4; o=vec4(texelFetch(t,q,0).r,texelFetch(t,q+ivec2(1,0),0).r,texelFetch(t,q+ivec2(2,0),0).r,texelFetch(t,q+ivec2(3,0),0).r); }')); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); R = { gl, p, u: gl.getUniformLocation(p, 't'), f: gl.createFramebuffer(), v: gl.createVertexArray(), t: null, w: 0, h: 0 }; RS.set(gl, R); }
    const G = k => gl.getParameter(k), old = { p: G(gl.CURRENT_PROGRAM), f: G(gl.FRAMEBUFFER_BINDING), v: G(gl.VERTEX_ARRAY_BINDING), a: G(gl.ACTIVE_TEXTURE), vp: G(gl.VIEWPORT), pb: G(gl.PIXEL_PACK_BUFFER_BINDING) }, tex = m.getAsWebGLTexture(); gl.activeTexture(gl.TEXTURE0); old.t = G(gl.TEXTURE_BINDING_2D); const off = [gl.BLEND, gl.SCISSOR_TEST, gl.DEPTH_TEST, gl.CULL_FACE, gl.STENCIL_TEST].filter(k => gl.isEnabled(k)); off.forEach(k => gl.disable(k));
    if (R.w !== W || R.h !== h) { gl.deleteTexture(R.t); R.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, R.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, h); R.w = W; R.h = h; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, R.t, 0); gl.viewport(0, 0, W, h); gl.useProgram(R.p); gl.uniform1i(R.u, 0); gl.bindVertexArray(R.v); gl.bindTexture(gl.TEXTURE_2D, tex); const a = gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER), b = gl.getTexParameter(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.drawArrays(gl.TRIANGLES, 0, 3); const d = new Uint8Array(W * 4 * h); if (old.pb) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.readPixels(0, 0, W, h, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, a); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, b);
    if (old.pb) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, old.pb); gl.bindTexture(gl.TEXTURE_2D, old.t); gl.activeTexture(old.a); gl.useProgram(old.p); gl.bindVertexArray(old.v); gl.bindFramebuffer(gl.FRAMEBUFFER, old.f); gl.viewport(...old.vp); off.forEach(k => gl.enable(k)); return { d, w: W * 4, h };
  }
  function maskOf(m) { if (gc) try { return readMask(m, gc); } catch (e) { console.warn('사람 영역을 다른 방법으로 읽습니다', e); gc = null; } const f = m.getAsFloat32Array(), d = new Uint8Array(f.length); for (let i = 0; i < f.length; i++) d[i] = f[i] * 255; return { d, w: m.width, h: m.height }; }
  async function make() {
    let c; const one = delegate => V.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL(name), delegate }, canvas: (c = mk(64, 64)), runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5, outputSegmentationMasks: true });
    try { const l = await one('GPU'); gc = c; dg = 'GPU'; return l; } catch (e) { console.warn('GPU 안 됨', e); const l = await one('CPU'); gc = null; dg = 'CPU'; return l; }
  }
  async function init(lib, lite) { if (lite) name = 'lite'; V = await import(lib + '/vision_bundle.mjs'); files = await V.FilesetResolver.forVisionTasks(lib + '/wasm'); lm = await make(); pi = peerInit(lib); }
  let warmMs = 0, pi = null; function heat() { if (nth) return; try { const c = mk(512, 288), g = c.getContext('2d'), t = performance.now(); g.fillStyle = '#888'; g.fillRect(0, 0, 512, 288); lm.detectForVideo(c, ++last, r => r.segmentationMasks?.forEach(m => m.close())); warmMs = performance.now() - t; } catch (e) { console.warn('미리 돌려 보기는 건너뜁니다', e); } } // 처음 한 번은 셰이더를 번역하느라 몇 초가 걸리고 그동안 화면도 끊긴다. 첫 화면에서 빈 그림으로 미리 치른다
  function run(src, w, h, ts) { // 작은 그림에서 몸과 사람 영역을 찾는다
    const mw = 512, mh = Math.round(512 * h / w / 2) * 2, t0 = performance.now();
    if (!small || small.height !== mh) { small = mk(mw, mh); sg = small.getContext('2d', { alpha: false }); tiny = mk(32, 18); tg = tiny.getContext('2d', { alpha: false, willReadFrequently: true }); grid = mk(96, 54); gg = grid.getContext('2d', { alpha: false, willReadFrequently: true }); }
    sg.drawImage(src, 0, 0, mw, mh); last = Math.max(last + 1, ts); const out = {}; if (t0 - lightAt > 700) { lightAt = t0; tg.drawImage(small, 0, 0, 32, 18); out.light = tg.getImageData(0, 0, 32, 18).data; } /* 빛은 1.6초에 한 번만 쓴다 */
    if (nth++ % 12 === 0) { gg.drawImage(small, 0, 0, 96, 54); out.grid = gg.getImageData(0, 0, 96, 54).data; } // 바닥이 어디까지인지 볼 작은 그림
    lm.detectForVideo(small, last, r => {
      const p = r.landmarks?.[0], q = r.worldLandmarks?.[0]; if (!p) return;
      out.lm = p.map(a => [a.x, a.y, a.visibility ?? 1]); out.wl = q.map(a => [a.x, a.y, a.z]);
      const m = r.segmentationMasks?.[0]; if (m) { const k = maskOf(m); out.mask = k.d; out.mw = k.w; out.mh = k.h; m.close(); }
    });
    const t1 = performance.now(); if (out.mask) others(out, src); out.n = box ? 1 : 0; out.sg = performance.now() - t1;
    out.ms = performance.now() - t0; out.model = name; out.dg = dg; out.wm = warmMs; watch(out.ms); return out;
  }
  // 옆에 있는 다른 사람: 문제를 푸는 사람을 지운 그림에서 두 번째 몸 인식으로 자리와 손발을 가끔 찾고(peer), 그 사람만 바짝 오려 가벼운 윤곽 모형에 매번 보여 준다(seg).
  // 혼자일 때는 1초에 한 번만 살핀다. 안 되면 조용히 건너뛴다(한 사람만 남는다).
  async function makePeer() {
  peer = await V.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL('lite'), delegate: 'CPU' }, canvas: mk(64, 64), runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.6, minPosePresenceConfidence: 0.6, minTrackingConfidence: 0.6 });
  }
  // 두 번째 몸 인식은 60ms쯤 걸린다. 주인공의 손이 그동안 멈추지 않게 일꾼을 하나 더 두고, 답은 오는 대로 받는다
  function friend(lib) { return new Promise((ok, no) => { const w = new Worker(self.location.href), to = setTimeout(() => { w.terminate(); no(new Error('늦음')); }, 40000); w.onerror = e => { clearTimeout(to); w.terminate(); no(e); }; w.onmessage = e => { clearTimeout(to); if (e.data.fail) { w.terminate(); return no(new Error(e.data.fail)); } w.onerror = () => { asking = 0; }; w.onmessage = m => { asking = 0; reply = m.data; }; ok(w); }; w.postMessage({ friend: lib }); }); }
  async function peerInit(lib) {
    try {
      seg = await V.ImageSegmenter.createFromOptions(files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/latest/selfie_segmenter_landscape.tflite', delegate: 'CPU' }, canvas: mk(64, 64), runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
      if (typeof document === 'undefined' && typeof Worker !== 'undefined') try { mate = await friend(lib); } catch (e) { mate = null; console.warn('친구 찾는 일꾼을 따로 못 둡니다', e); }
      if (!mate) await makePeer();
    } catch (e) { peer = null; console.warn('옆 사람 찾기는 건너뜁니다', e); }
  }
  function others(o, src) {
    if (!peer && !mate) return; const now = performance.now(), look = mate ? !asking && now > nextLook : box ? nth % 3 === 0 : now > nextLook; if (!look && !box && (!reply || !reply.p)) { if (reply) { o.pc = reply.ms; reply = null; } return; } const M = o.mask, W = o.mw, H = o.mh, iw = small.width, ih = small.height;
    if (!cp || cp.height !== ih) { cp = mk(iw, ih); cq = cp.getContext('2d', { alpha: false, willReadFrequently: true }); } cq.drawImage(small, 0, 0); src = cp; const pw = 320, ph = Math.round(pw * ih / iw / 2) * 2; if (!pv || pv.height !== ph) { pv = mk(pw, ph); pg = pv.getContext('2d', { alpha: false, willReadFrequently: true }); cut = mk(256, 144); cg = cut.getContext('2d', { alpha: false, willReadFrequently: true }); } const sw = W >> 2, sh = H >> 2; if (!mv || mv.width !== sw || mv.height !== sh) { mv = mk(sw, sh); mg = mv.getContext('2d', { willReadFrequently: true }); mi = mg.createImageData(sw, sh); for (let i = 0; i < mi.data.length; i++) mi.data[i] = 128; }
    const D = mi.data, on = (x, y) => x >= 0 && y >= 0 && x < sw && y < sh && M[(y * 4 + 2) * W + x * 4 + 2] > 40; for (let y = 0, i = 3; y < sh; y++) for (let x = 0; x < sw; x++, i += 4) D[i] = on(x, y) || on(x - 2, y) || on(x + 2, y) || on(x, y - 2) || on(x, y + 2) || on(x - 1, y - 1) || on(x + 1, y - 1) || on(x - 1, y + 1) || on(x + 1, y + 1) ? 255 : 0; mg.putImageData(mi, 0, 0); // 조금 넓게 지운다
    if (look) {
      nextLook = now + (mate && box ? 80 : 650); const col = new Uint8Array(sw), k = pw / sw; let top = 0; for (let x = 0; x < sw; x++) { for (let y = 0; y < sh; y++) if (D[(y * sw + x) * 4 + 3]) col[x]++; top = Math.max(top, col[x]); } let a = 0, b = sw - 1; while (a < sw && col[a] < top * 0.4) a++; while (b > a && col[b] < top * 0.4) b--; // 주인공의 몸통이 선 세로 줄
      // 지운 자리가 사람 모양으로 남으면 그것을 사람으로 알아본다. 그래서 찾을 때는 한쪽 옆만, 따라갈 때는 그 사람 둘레만 보여 준다
      const bs = box && box.s * 0.75, R = box ? [(box.x - bs) / iw * pw, (box.y - bs) / iw * pw, bs * 2 / iw * pw, bs * 2 / iw * pw] : (side ^= 1) ? [0, 0, a * k, ph] : [(b + 1) * k, 0, pw - (b + 1) * k, ph]; pg.fillStyle = '#808080'; pg.fillRect(0, 0, pw, ph); if (!box && R[2] < pw * 0.1) { o.pc = 0; if (!box) return; }
      pg.save(); pg.beginPath(); pg.rect(...R); pg.clip(); pg.drawImage(src, 0, 0, pw, ph); pg.drawImage(mv, 0, 0, pw, ph); pg.fillStyle = '#808080'; pg.fillRect(a * k, 0, (b + 1 - a) * k, ph); pg.restore(); if (mate) { const im = pg.getImageData(0, 0, pw, ph); asking = 1; mate.postMessage({ im, ts: last }, [im.data.buffer]); } else reply = { p: peer.detectForVideo(pv, last).landmarks?.[0], ts: last, ms: performance.now() - now };
    }
    if (reply) {
      const { p, ts, ms } = reply; let ok = false; reply = null; o.pc = ms;
      if (p) { const at = (x, y) => M[Math.min(H - 1, Math.max(0, y * H | 0)) * W + Math.min(W - 1, Math.max(0, x * W | 0))] > 90, big = Math.hypot((p[11].x + p[12].x - p[23].x - p[24].x) / 2 * iw / ih, (p[11].y + p[12].y - p[23].y - p[24].y) / 2), same = [11, 12, 23, 24].filter(i => at(p[i].x, p[i].y)).length > 2 || Math.abs(p[11].x + p[12].x + p[23].x + p[24].x - o.lm[11][0] - o.lm[12][0] - o.lm[23][0] - o.lm[24][0]) / 4 < big * 0.35; ok = !same && Math.min(p[11].visibility, p[12].visibility) > 0.6 && big > 0.07;
        if (ok) { miss = 0; o.l2 = p.map(a => [a.x, a.y, a.visibility ?? 1]); o.t2 = ts; const X = p.map(a => a.x * iw), Y = p.map(a => a.y * ih), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), cx = (X[11] + X[12] + X[23] + X[24]) / 4, sz = Math.max(big * ih * 3.6, (y1 - y0) * 1.24, Math.max(x1 - cx, cx - x0) * 1.3), t = { x: cx, y: (y0 + y1) / 2 - (y1 - y0) * 0.03, s: sz }; box = box ? { x: t.x, y: box.y + (t.y - box.y) * 0.5, s: box.s + (t.s - box.s) * 0.5 } : t; } }
      if (!ok && box && ++miss > 3) box = null;
    }
    if (!box) return; const s = box.s, sx = s * 16 / 9, bx = box.x - sx / 2, by = box.y - s / 2, u = 144 / s; cg.fillStyle = '#808080'; cg.fillRect(0, 0, 256, 144); for (const q of [src, mv]) cg.drawImage(q, -bx * u, -by * u, iw * u, ih * u);
    seg.segment(cut, r => {
      const m = r.confidenceMasks?.[0]; if (!m) return; const f = m.getAsFloat32Array(), w = m.width, h = m.height, kx = w / sx * iw / W, ky = h / s * ih / H, X0 = Math.max(0, Math.ceil(bx * W / iw)), X1 = Math.min(W, Math.floor((bx + sx) * W / iw)), Y0 = Math.max(0, Math.ceil(by * H / ih)), Y1 = Math.min(H, Math.floor((by + s) * H / ih));
      for (let y = Y0; y < Y1; y++) { const fy = Math.min(h - 1.001, Math.max(0, (y + 0.5) * ky - by * h / s - 0.5)), a0 = fy | 0, ty = fy - a0; for (let x = X0; x < X1; x++) { const fx = Math.min(w - 1.001, Math.max(0, (x + 0.5) * kx - bx * w / sx - 0.5)), b0 = fx | 0, tx = fx - b0, i = a0 * w + b0, v = ((f[i] * (1 - tx) + f[i + 1] * tx) * (1 - ty) + (f[i + w] * (1 - tx) + f[i + w + 1] * tx) * ty - 0.25) * 510, k = y * W + x; if (v > M[k]) M[k] = v > 255 ? 255 : v; } } m.close(); });
  }
  async function watch(ms) { // 느린 기기에서는 가벼운 모형으로 바꾼다
    if (name !== 'full' || swapping) return; cost.push(ms); if (cost.length < 40) return; const m = cost.slice(10).sort((a, b) => a - b)[15]; cost = []; if (m < 60) return;
    swapping = true; name = 'lite'; try { const old = lm; lm = await make(); old.close(); } catch (e) { name = 'full'; } swapping = false;
  }
  self.QWT = { init, run };
  if (typeof document === 'undefined') self.onmessage = async e => {
    const d = e.data;
    if (d.friend) { try { V = await import(d.friend + '/vision_bundle.mjs'); files = await V.FilesetResolver.forVisionTasks(d.friend + '/wasm'); await makePeer(); postMessage({ ready: true }); } catch (x) { postMessage({ fail: String(x) }); } return; }
    if (d.im) { const t = performance.now(); let p = null; try { p = peer.detectForVideo(d.im, d.ts).landmarks?.[0]?.map(a => ({ x: a.x, y: a.y, visibility: a.visibility ?? 1 })); } catch {} postMessage({ p, ts: d.ts, ms: performance.now() - t }); return; }
    if (d.lib) { try { await init(d.lib, d.lite); postMessage({ ready: true }); Promise.resolve(pi).finally(heat); /* 옆 사람 찾기 준비가 뒤로 밀리지 않게 그다음에 */ } catch (x) { postMessage({ fail: String(x) }); } return; }
    let o = {}; try { o = run(d.bmp, d.w, d.h, d.ts); } catch (x) { o.err = String(x); } o.bmp = d.bmp; o.ts = d.ts; o.cap = d.cap; postMessage(o, [d.bmp, ...(o.mask ? [o.mask.buffer] : [])]);
  };
})();

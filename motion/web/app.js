const $ = s => document.querySelector(s), vid = $('#vid'), gl = $('#gl'), ov = $('#ov'), cx = ov.getContext('2d'), page = id => ['home', 'work', 'end'].forEach(a => $('#' + a).hidden = a !== id);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, PHONE = /Android|iPhone|iPad/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform);
const set = { reps: 10, back: 0, voice: 1, ...load('matchSet', {}) }, REP = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열하나', '열둘', '열셋', '열넷', '열다섯'];
const seg = () => { document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', set[b.parentNode.dataset.k] === +b.dataset.v)); try { localStorage.setItem('matchSet', JSON.stringify(set)); } catch {} };
document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { set[b.parentNode.dataset.k] = +b.dataset.v; seg(); }); seg(); $('#camrow').hidden = !PHONE;

// ---- 목소리
let voice = null; const pv = () => { const v = speechSynthesis.getVoices().filter(v => /^ko/i.test(v.lang)); voice = v.find(v => /natural|online|google/i.test(v.name)) || v[0] || null; };
if (window.speechSynthesis) { pv(); speechSynthesis.addEventListener?.('voiceschanged', pv); }
const said = []; let keep; function say(t) { said.push(t); if (!set.voice || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = keep = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; if (voice) u.voice = voice; u.rate = 1.08; setTimeout(() => speechSynthesis.speak(u), 30); }

// ---- 몸 인식 (이 기기 안에서만)
const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21', MODEL = m => `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_${m}/float16/1/pose_landmarker_${m}.task`;
let lm = null, mdl = load('matchModel', 'full'), cost = [], swapping = false, lastTs = 0;
async function make() { const { FilesetResolver, PoseLandmarker } = await import(LIB + '/vision_bundle.mjs'), f = await FilesetResolver.forVisionTasks(LIB + '/wasm'), one = d => PoseLandmarker.createFromOptions(f, { baseOptions: { modelAssetPath: MODEL(mdl), delegate: d }, runningMode: 'VIDEO', numPoses: 1 }); try { return await one('GPU'); } catch (e) { console.warn(e); return one('CPU'); } }
async function slow(ms) { cost.push(ms); if (cost.length > 60) cost.shift(); if (mdl !== 'full' || swapping || cost.length < 45 || [...cost].sort((a, b) => a - b)[22] < 55) return; swapping = true; mdl = 'lite'; try { const o = lm, n = await make(); lm = n; o.close(); localStorage.setItem('matchModel', '"lite"'); } catch (e) { console.error(e); } cost = []; swapping = false; }

// ---- 진행
const M = new Match.Matcher(REF); let on = false, run = 0, mirror = false, file = false, side = false, ghostOff = false, body = null, foot = null, idx = 0, way = 1, note = ['', 0, ''], shotNow = null, lock = null, url = null, rvfc = 0, noBody = 0;
const msg = (t, k = '') => { const m = $('#msg'); if (m.textContent !== t) m.textContent = t; if (m.className !== 'hud ' + k) m.className = 'hud ' + k; };
function layout() { const a = (vid.videoWidth || 16) / (vid.videoHeight || 9), W = innerWidth, H = innerHeight, h = Math.min(H, W / a), s = $('#stage').style; s.width = h * a + 'px'; s.height = h + 'px'; s.left = (W - h * a) / 2 + 'px'; s.top = (H - h) / 2 + 'px'; }
addEventListener('resize', layout); vid.addEventListener('loadedmetadata', layout); vid.addEventListener('resize', layout);
function detect(t) {
  if (!on || !lm || swapping || vid.readyState < 2) return; const w = vid.videoWidth, h = vid.videoHeight, ts = lastTs = Math.max(lastTs + 1, Math.round(performance.now())), t0 = performance.now(); let r; try { r = lm.detectForVideo(vid, ts); } catch (e) { console.error(e); return; } slow(performance.now() - t0);
  const p = r.landmarks?.[0]; body = p ? p.map(a => ({ x: (mirror ? 1 - a.x : a.x) * w / h, y: a.y, v: a.visibility ?? 1 })) : null; for (const e of M.step(body, t)) event(e);
  if (M.state === 'go' && M.pts) { const A = M.pts.A; foot = foot ? { x: foot.x + (A.x - foot.x) * .15, y: foot.y + (A.y - foot.y) * .15 } : { x: A.x, y: A.y }; let d = M.idx - idx; idx += d * .5; if (M.way !== way) { if (way < 0 && M.way > 0 && M.down) { idx = 0; shotNow = 1; } way = M.way; } } else foot = null;
  draw(); if (shotNow === 1) shotNow = snap(); if (M.reps.length) { const q = M.reps.at(-1); if (!('img' in q)) { q.img = typeof shotNow === 'string' ? shotNow : null; shotNow = null; } }
}
function event(e) {
  if (e.type === 'ready' && !M.reps.length) { say('좋아요. 시작하세요.'); }
  if (e.type === 'lost') { note = ['', 0]; }
  if (e.type === 'rep') { if (e.score >= 90) e.cue = 'good', e.text = Match.LINES.good || ''; const good = e.cue === 'good', end = e.n >= set.reps && !file; say(REP[e.n] ? REP[e.n] + (good ? e.score >= 90 ? '. 좋아요.' : '' : '. ' + e.text) : e.n + (good ? '' : '. ' + e.text)); note = [good ? `${e.score}점, 좋아요` : e.text, performance.now() + 2600, good ? 'good' : 'warn']; if (end) setTimeout(finish, 2400, run); }
}
const col = e => { e = Math.abs(e); return e < 9 ? '#4ade80' : e < 18 ? '#fbbf24' : '#f87171'; };
function draw() {
  const st = $('#stage'), r = Math.min(2, devicePixelRatio || 1), W = Math.round(st.clientWidth * r), H = Math.round(st.clientHeight * r), a = W / H; if (!W) return; if (ov.width !== W || ov.height !== H) { ov.width = W; ov.height = H; } cx.clearRect(0, 0, W, H);
  const go = M.state === 'go' && M.pts && M.lostAt === null && foot, L = M.len; gl.className = side ? 'side' : '';
  Ghost.draw(go && !ghostOff ? { W, H, a, idx, x: side ? Math.max(.24, Math.min(a - .24, foot.x + (foot.x > a / 2 ? -1 : 1) * Math.min(.62, L * .95))) : foot.x, y: foot.y, len: L, f: M.f } : { W, H, a, hide: 1 });
  if (go) { const p = M.pts, P = q => [q.x * H, q.y * H], ln = (u, v, c) => { cx.lineCap = 'round'; cx.strokeStyle = '#0009'; cx.lineWidth = H * .013; cx.beginPath(); cx.moveTo(...P(u)); cx.lineTo(...P(v)); cx.stroke(); cx.strokeStyle = c; cx.lineWidth = H * .008; cx.stroke(); }; ln(p.S, p.H, col(M.err.trunk)); ln(p.H, p.K, col(M.err.thigh)); ln(p.K, p.A, col(M.err.shin)); cx.fillStyle = '#fff'; for (const q of [p.S, p.H, p.K, p.A]) { cx.beginPath(); cx.arc(...P(q), H * .009, 0, 7); cx.fill(); } }
}
function snap() { const h = 720, w = Math.round(h * vid.videoWidth / vid.videoHeight), c = document.createElement('canvas'), k = c.getContext('2d'); c.width = w; c.height = h; k.save(); if (mirror) { k.translate(w, 0); k.scale(-1, 1); } k.drawImage(vid, 0, 0, w, h); k.restore(); k.globalAlpha = side ? 1 : .62; k.drawImage(gl, 0, 0, w, h); k.globalAlpha = 1; k.drawImage(ov, 0, 0, w, h); return c.toDataURL('image/jpeg', .85); }
function hud(now) {
  $('#cnt b').textContent = M.reps.length; $('#cnt span').textContent = file ? '회' : `/ ${set.reps}회`; const go = M.state === 'go' && M.lostAt === null; $('#live b').textContent = go ? M.live + '%' : '–'; $('#live b').style.color = go ? M.live >= 80 ? '#4ade80' : M.live >= 55 ? '#fbbf24' : '#f87171' : '';
  if (note[1] > now) return msg(note[0], note[2]); if (M.state === 'turn') return msg('옆모습이 보이게 돌아서 주세요', 'warn'); if (!go) return msg('머리부터 발끝까지 보이게 서 주세요', 'warn'); if (!M.reps.length && !M.down) return msg('천천히 시작하세요', 'good'); msg('');
}
function loopVideo(my) { const f = (n, m) => { if (my !== run) return; detect(file ? m.mediaTime * 1000 : n); vid.requestVideoFrameCallback(f); }; if (vid.requestVideoFrameCallback) return vid.requestVideoFrameCallback(f); let t = -1; const g = n => { if (my !== run) return; if (vid.currentTime !== t) { t = vid.currentTime; detect(file ? t * 1000 : n); } requestAnimationFrame(g); }; g(performance.now()); }
const WHY = { NotAllowedError: '카메라를 쓸 수 있게 허용해 주세요.', NotFoundError: '카메라를 찾지 못했어요. 찍어 둔 영상으로 확인할 수 있어요.', NotReadableError: '다른 프로그램이 카메라를 쓰고 있어요. 닫고 다시 눌러 주세요.', Insecure: '이 주소에서는 카메라를 쓸 수 없어요. 찍어 둔 영상으로 확인해 주세요.', Video: '이 영상은 열 수 없어요. 다른 영상을 골라 주세요.' };
async function begin(f) {
  const my = ++run, b = f ? $('#pick') : $('#start'), old = b.textContent; b.textContent = '준비하고 있어요'; $('#start').disabled = $('#pick').disabled = true; $('#err').hidden = true; file = !!f; say(f ? '영상을 확인할게요.' : '옆모습이 보이게 서 주세요.');
  try {
    if (f) { stop(); mirror = false; vid.srcObject = null; vid.src = url = URL.createObjectURL(f); await new Promise((a, e) => { vid.onloadeddata = a; vid.onerror = () => e(Object.assign(Error(), { name: 'Video' })); }); }
    else { if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(Error(), { name: 'Insecure' }); stop(); mirror = !(PHONE && set.back); vid.srcObject = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: mirror ? 'user' : 'environment', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } }); }
    vid.classList.toggle('m', mirror); lm ||= await make(); await ghostReady; if (my !== run) return stop();
    M.reset(); foot = null; idx = 0; way = 1; note = ['', 0]; shotNow = null; page('work'); layout(); if (file) try { lm.detectForVideo(vid, lastTs = Math.max(lastTs + 1, Math.round(performance.now()))); } catch (e) { console.error(e); } // 첫 인식은 오래 걸려서 미리 한 번
    on = true; loopVideo(my); await vid.play(); navigator.wakeLock?.request('screen').then(l => lock = l).catch(() => {});
    vid.onended = () => file && setTimeout(finish, 600, my);
  } catch (e) { console.error(e); stop(); on = false; $('#err').hidden = false; $('#err').textContent = WHY[e.name] || '준비하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'; }
  b.textContent = old; $('#start').disabled = $('#pick').disabled = false;
}
function stop() { vid.pause(); vid.srcObject?.getTracks().forEach(t => t.stop()); vid.srcObject = null; vid.onended = vid.onerror = null; if (url) { vid.removeAttribute('src'); vid.load(); URL.revokeObjectURL(url); url = null; } lock?.release().catch(() => {}); lock = null; }
function finish(my) {
  if (my !== undefined && my !== run) return; run++; on = false; const R = M.reps, avg = f => Math.round(R.reduce((s, r) => s + f(r), 0) / (R.length || 1)); stop(); page('end'); scrollTo(0, 0); $('.two').hidden = !R.length;
  if (!R.length) { $('#tot').innerHTML = '0<small>회</small>'; $('#best').textContent = '한 회도 세지 못했어요. 옆모습이 머리부터 발끝까지 나오게 다시 찍어 주세요.'; return; }
  const s = avg(r => r.score); $('#tot').innerHTML = `${s}<small>점, ${R.length}회</small>`; const c = {}; R.forEach(r => r.cue !== 'good' && (c[r.cue] = (c[r.cue] || 0) + 1)); const k = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; $('#best').textContent = k && k[1] * 3 >= R.length ? Match.LINES[k[0]] : '선생님 동작과 잘 맞아요';
  $('#parts').innerHTML = [['움직이는 길', 'path'], ['숙이는 깊이', 'bottom'], ['끝까지 서기', 'top']].map(([n, q]) => { const v = avg(r => r.part[q]); return `<div class="pt"><span>${n}</span><i style="--v:${v}%;--c:${v >= 80 ? '#4ade80' : v >= 55 ? '#fbbf24' : '#f87171'}"></i><b>${v}</b></div>`; }).join('');
  $('#reps').innerHTML = R.map(r => `<tr><td>${r.n}</td><td>${r.score}</td><td>${r.cue === 'good' ? '좋아요' : r.text}</td><td>${r.sec}초</td></tr>`).join(''); const w = R.filter(r => r.img).sort((a, b) => a.score - b.score)[0]; $('figure').hidden = !w; if (w) { $('#shot').src = w.img; $('figcaption').textContent = `${w.n}회째, 가장 숙였을 때 (${w.score}점)`; } say(`${R.length}회, 평균 ${s}점이에요. ` + $('#best').textContent);
}
$('#start').onclick = () => begin(); $('#pick').onclick = () => $('#file').click(); $('#file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) begin(f); }; $('#quit').onclick = () => finish(); $('#again').onclick = () => { page('home'); };
$('#mode').onclick = () => { side = !side; $('#mode').textContent = side ? '겹쳐 보기' : '옆에 세우기'; }; $('#hide').onclick = () => { ghostOff = !ghostOff; $('#hide').textContent = ghostOff ? '마네킹 보기' : '마네킹 숨기기'; };
document.addEventListener('visibilitychange', () => { if (!document.hidden && on && !file) navigator.wakeLock?.request('screen').then(l => lock = l).catch(() => {}); });

// ---- 첫 화면 시범과 반복
const demo = $('#demo'), dx = demo.getContext('2d'), ghostReady = Ghost.init(gl); let fr = 0, ft = performance.now(); window.STAT = { fps: 0 };
function frame(n) {
  requestAnimationFrame(frame); fr++; if (n - ft > 1000) { STAT.fps = Math.round(fr * 1000 / (n - ft)); fr = 0; ft = n; }
  if (!$('#work').hidden) return hud(performance.now()); if ($('#home').hidden || !Ghost.ready || document.hidden) return; const r = Math.min(2, devicePixelRatio || 1), W = Math.round(demo.clientWidth * r), H = Math.round(demo.clientHeight * r); if (!W || !H) return;
  if (demo.width !== W || demo.height !== H) { demo.width = W; demo.height = H; } const a = W / H; Ghost.draw({ W, H, a, idx: n / 1000 * 30 % 90, x: a / 2 + .06, y: .9, len: .69, f: -1, turn: .55 }); dx.clearRect(0, 0, W, H); dx.drawImage(gl, 0, 0);
}
requestAnimationFrame(frame); window.DBG = { M, set, said, cost, get mdl() { return mdl; }, get on() { return on; } };

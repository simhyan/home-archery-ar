// 소리: 실제로 녹음한 관중 함성과 공 차는 소리를 한 파일에서 잘라 쓴다(우리집게임에서 가져옴)
const AT = { kick0: [5.5, .8], kick1: [6.4, .8], save: [7.3, .8], post: [8.2, 1.6], net: [9.9, 1.1], whistle: [11.1, 1], whistle3: [12.2, 2], bounce0: [14.3, .5], bounce1: [14.9, .5], whoosh: [4.1, .6] };
const CROWD = { roar: [[.1, 9.69], [9.95, 8.49], [18.6, 8.69]], cheer: [[27.45, 5.49], [33.1, 5.79], [39.05, 5.39]], small: [[44.6, 3.29], [48.05, 3.79], [52, 3.24]], ooh: [[55.4, 3.49]], clap: [[59.05, 4.09], [63.3, 5.59]] };
export function createSound() {
  let ac = null, fx = null, ch = null, mu = null, out = null, hum = null, last = {}, raw = null;
  const get = n => fetch(`a/${n}.m4a`).then(r => r.arrayBuffer());
  function unlock() {
    prime(); if (ac) { if (ac.state !== 'running') ac.resume().catch(() => { }); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    out = ac.createDynamicsCompressor(); out.threshold.value = -12; out.ratio.value = 6; out.connect(ac.destination);
    raw = Promise.all([get('sport'), get('cheers'), get('crowd')]).then(l => Promise.all(l.map(b => ac.decodeAudioData(b)))).then(l => { [fx, ch, mu] = l; if (hum === 'want') ambience(true); }).catch(() => { });
  }
  function play(k, gain = 1, rate = 1) {
    if (!ac) return; const now = ac.currentTime;
    if (CROWD[k]) { if (!ch) return; const l = CROWD[k], [a, d] = l[Math.random() * l.length | 0], s = ac.createBufferSource(), g = ac.createGain(); s.buffer = ch; g.gain.value = gain; s.connect(g).connect(out); s.start(now, a, d); if (hum && hum.g) { hum.g.gain.setTargetAtTime(k === 'roar' ? 1.5 : 1.1, now, .2); hum.g.gain.setTargetAtTime(.55, now + 4, 1.5); } return; }
    if (!fx) return; if (now - (last[k] || -9) < .06) return; last[k] = now; const a = AT[k] || AT[k + (Math.random() * 2 | 0)]; if (!a) return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = fx; s.playbackRate.value = rate * (.95 + Math.random() * .1); g.gain.value = gain; s.connect(g).connect(out); s.start(now, a[0], a[1]);
  }
  function ambience(on) { // 관중 웅성거림을 되풀이한다
    if (!on) { if (hum && hum.s) { hum.g.gain.setTargetAtTime(0, ac.currentTime, .3); hum.s.stop(ac.currentTime + 1.5); } hum = null; return; }
    if (!ac || !mu) { hum = 'want'; return; } if (hum && hum.s) return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = mu; s.loop = true; s.loopStart = .1; s.loopEnd = 18.1; g.gain.value = 0; s.connect(g).connect(out); s.start(ac.currentTime, .2); g.gain.setTargetAtTime(.55, ac.currentTime, .6); hum = { s, g };
  }
  // ---- 음악·해설: a/sound.json 에 파일 이름을 적으면 켜진다. 파일은 a/music, a/voice 에 넣는다
  // 음악은 차례 없이 골라 이어 틀고, 해설은 한 번에 하나만 말한다. 더 중요한 말(골)이 오면 하던 말을 끊는다
  let cfg = null, want = '', mKind = '', mEl = null, vEl = null, vPri = 0, vAt = 0; const on = { music: true, voice: true }, lastPick = {};
  const ready = fetch('a/sound.json').then(r => r.ok ? r.json() : null).catch(() => null).then(j => { cfg = j; return has(); });
  const SP = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined' ? speechSynthesis : null; let ko = null, sU = null, sW = 0, primed = false, mG = null;
  function mWire(el) { mG = null; if (!ac) return; try { const g = ac.createGain(); ac.createMediaElementSource(el).connect(g).connect(ac.destination); mG = g; } catch { mG = null; } }
  function mVol(k) { const v = vol('music') * k; if (mG) mG.gain.setTargetAtTime(v, ac.currentTime, .08); else if (mEl) mEl.volume = v; }
  const voices = () => { if (!SP) return; const l = SP.getVoices().filter(v => /^ko/i.test(v.lang)); ko = l.find(v => /natural|neural|enhanced|premium/i.test(v.name)) || l.find(v => v.localService) || l[0] || null; };
  if (SP) { voices(); try { SP.addEventListener('voiceschanged', voices); } catch { } }
  function prime() { if (!SP || primed) return; try { const u = new SpeechSynthesisUtterance('아'); u.lang = 'ko-KR'; u.volume = 0; u.onstart = u.onend = () => { primed = true; }; SP.speak(u); } catch { } }
  function speak(key, pri, t) {   // 목소리 파일이 없으면 기기에 들어 있는 한국어 목소리로 읽는다
    const l = list('speech', key); if (!SP || !l.length) return false; const now = performance.now();
    let cut = false; if (sU && (SP.speaking || SP.pending)) { if (pri <= vPri) return false; try { SP.cancel(); } catch { } cut = true; } else if ((pri < 2 && now - vAt < (pri ? 3500 : 7000)) || (!pri && Math.random() < .45)) return false;
    const u = sU = new SpeechSynthesisUtterance(pick('s' + key, l).replace(/\{t\}/g, t || '')); u.lang = 'ko-KR'; if (ko) u.voice = ko; u.rate = pri >= 3 ? 1.05 : 1.12; u.pitch = pri >= 3 ? 1.08 : 1; u.volume = vol('voice');
    vPri = pri; vAt = now; if (mEl) mVol(.45); u.onend = u.onerror = () => { if (sU === u) { sU = null; vPri = 0; vAt = performance.now(); mVol(1); } };
    clearTimeout(sW); sW = setTimeout(() => { if (sU === u) { try { SP.cancel(); } catch { } sU = null; vPri = 0; mVol(1); } }, 9000);
    const go = () => { if (sU !== u) return; try { SP.speak(u); } catch { sU = null; vPri = 0; mVol(1); } }; if (cut) setTimeout(go, 90); else go(); return true;
  }
  const list = (kind, k) => { const l = cfg && cfg[kind] && cfg[kind][k]; return Array.isArray(l) ? l : []; };
  const has = () => ({ music: !!cfg && Object.values(cfg.music || {}).some(l => l.length), voice: !!cfg && (Object.values(cfg.voice || {}).some(l => l.length) || (!!SP && Object.values(cfg.speech || {}).some(l => l.length))) });
  const pick = (id, l) => { let i = Math.random() * l.length | 0; if (l.length > 1 && i === lastPick[id]) i = (i + 1) % l.length; lastPick[id] = i; return l[i]; };
  const vol = k => (cfg && cfg.volume && cfg.volume[k] != null ? +cfg.volume[k] : k === 'music' ? .35 : 1);
  function music(kind) {   // 'menu' | 'match' | ''
    want = kind || ''; const l = on.music && want ? list('music', want) : [];
    if (!l.length) { if (mEl) { mEl.pause(); mEl = null; } mKind = ''; return; } if (mKind === want && mEl) { if (mEl.paused) mEl.play().catch(() => { }); return; }
    if (mEl) mEl.pause(); mKind = want; const el = mEl = new Audio('a/music/' + pick('m' + want, l)); mWire(el); mVol(vEl || sU ? .45 : 1); el.onended = () => { if (mEl === el) { mEl = null; mKind = ''; music(want); } }; el.play().catch(() => { });
  }
  function say(key, pri = 1, t = '') {
    if (!on.voice) return false; const l = list('voice', key); if (!l.length) return speak(key, pri, t); const now = performance.now();
    if (vEl && !vEl.ended && !vEl.paused) { if (pri <= vPri) return false; vEl.pause(); } else if (pri < 2 && now - vAt < 2500) return false;
    const el = vEl = new Audio('a/voice/' + pick('v' + key, l)); vPri = pri; vAt = now; el.volume = vol('voice'); if (mEl) mVol(.45);
    el.onended = el.onerror = () => { if (vEl === el) { vEl = null; vPri = 0; vAt = performance.now(); mVol(1); } }; el.play().catch(() => { if (vEl === el) { vEl = null; vPri = 0; mVol(1); } }); return true;
  }
  function hush() { if (SP && sU) { sU = null; vPri = 0; try { SP.cancel(); } catch { } } if (vEl) { vEl.pause(); vEl = null; vPri = 0; } mVol(1); }
  function set(k, v) { on[k] = !!v; if (k === 'music') music(want); else if (!v) hush(); }
  return { unlock, play, ambience, music, say, set, hush, ready };
}

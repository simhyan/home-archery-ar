// 소리와 읽어 주는 목소리(0.2.0에서 쓰던 것을 그대로 옮기고 공룡 소리를 더함)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const S = { on: false }; // 놀이 중일 때만 음악
// ───────── 소리 ─────────
let ac = null, master = null, bgmGain = null, hov = null, hissBuf = null, speaking = 0;
let muted = false; try { muted = localStorage.getItem('jqwar_mute') === '1'; } catch {}
const BGM = 0.13;
function audioInit() {
  if (ac) { ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
  bgmGain = ac.createGain(); bgmGain.gain.value = 0; bgmGain.connect(master);
  fetch('bgm.ogg').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(buf => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(bgmGain); s.start(); duck(); }).catch(() => {}); // 못 읽는 기기에서는 음악 없이
  const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = 440; g.gain.value = 0; o.connect(g); g.connect(master); o.start(); hov = { o, g };
  hissBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = hissBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function duck() { if (ac) bgmGain.gain.setTargetAtTime(!S.on ? 0 : speaking ? BGM * 0.32 : BGM, ac.currentTime, 0.25); } // 말할 때는 음악을 줄인다
function tone(f, at, dur, { type = 'sine', vol = 0.2, slide = 0 } = {}) {
  if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
let bank = null, bankAt = 0; function rec([a, d], v) { // 실제 말 소리(BigSoundBank, CC0)
  if (!ac) return; if (!bank) { if (!bankAt) { bankAt = 1; fetch('a/neigh.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { bank = b; rec([a, d], v); }).catch(() => {}); } return; }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bank; g.gain.value = v; s.connect(g); g.connect(master); s.start(ac.currentTime, a, d);
}
function hiss(at, dur, vol, f0, f1) {
  if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hissBuf; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
}
const sfx = {
  pop: i => tone(540 + i * 95, 0, 0.11, { type: 'triangle', vol: 0.16, slide: 260 }),
  right() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => { tone(f, i * 0.075, 0.55, { type: 'triangle', vol: 0.2 }); tone(f * 2, i * 0.075, 0.3, { vol: 0.06 }); }); hiss(0.05, 0.9, 0.1, 500, 3600); },
  wrong() { tone(349.2, 0, 0.18, { vol: 0.2, slide: -30 }); tone(261.6, 0.19, 0.3, { vol: 0.2, slide: -30 }); },
  yum() { tone(700, 0, 0.09, { type: 'square', vol: 0.06, slide: 500 }); tone(900, 0.1, 0.1, { type: 'square', vol: 0.06, slide: 400 }); },
  friend() { [660, 880, 1320].forEach((f, i) => tone(f, i * 0.06, 0.2, { type: 'triangle', vol: 0.15 })); },
  fanfare() { [[523.25, 0], [659.25, 0.14], [783.99, 0.28], [1046.5, 0.42], [783.99, 0.62], [1046.5, 0.76], [1318.5, 0.9], [1568, 1.08]].forEach(([f, t]) => { tone(f, t, 0.5, { type: 'triangle', vol: 0.22 }); tone(f / 2, t, 0.5, { vol: 0.1 }); }); hiss(0, 1.8, 0.12, 400, 5000); },
  flap() { hiss(0, 0.28, 0.09, 300, 1400); },
  charge() { [392, 523.25, 783.99].forEach((f, i) => tone(f, i * 0.07, 0.22, { type: 'triangle', vol: 0.13, slide: 120 })); },
  wind() { tone(500, 0, 0.3, { type: 'triangle', vol: 0.09, slide: 420 }); },
  toss() { hiss(0, 0.42, 0.24, 500, 3200); tone(420, 0, 0.36, { type: 'triangle', vol: 0.1, slide: 760 }); },
  hit(n) { const f = [523.25, 659.25, 783.99, 1046.5][n - 1] || 1046.5; tone(f, 0, 0.5, { type: 'triangle', vol: 0.24 }); tone(f * 1.5, 0.05, 0.4, { vol: 0.12 }); tone(f * 2, 0.1, 0.35, { vol: 0.08 }); hiss(0, 0.3, 0.16, 1800, 500); }
};
function hover(p) { if (!hov) return; const t = ac.currentTime; hov.g.gain.setTargetAtTime(p > 0 ? 0.03 + p * 0.05 : 0, t, 0.04); if (p > 0) hov.o.frequency.setTargetAtTime(392 * Math.pow(2, p), t, 0.03); } // 빛이 차오를수록 높아지는 소리

// ───────── 읽어 주는 목소리 ─────────
/* 식과 단위를 우리말로 읽는다: 3/4 → 4분의 3, 7×8 → 7 곱하기 8, 5cm → 5 센티미터 */
const UNIT = { mm: '밀리미터', cm: '센티미터', km: '킬로미터', m: '미터', mL: '밀리리터', L: '리터', kg: '킬로그램', g: '그램', t: '톤' };
export const aloud = t => String(t).replace(/(\d+)\/(\d+)/g, '$2분의 $1').replace(/(^|[^A-Za-z\s])\s*(mm|cm|km|mL|kg|m|L|g|t)(?![A-Za-z])/g, (_, n, u) => n + ' ' + UNIT[u]).replace(/=\s*\?/g, '?').replace(/\s*×\s*/g, ' 곱하기 ').replace(/\s*÷\s*/g, ' 나누기 ').replace(/\s*\+\s*/g, ' 더하기 ').replace(/([\d)□])\s*[-−–]\s*(?=[\d(□])/g, '$1 빼기 ').replace(/(\S)\s*=\s*/g, (_, c) => c + (/[013678]/.test(c) ? '은 ' : '는 ')).replace(/□(?=[\d○△□])/g, ' 네모 ').replace(/□/g, ' 네모').replace(/○/g, ' 동그라미').replace(/△/g, ' 세모').replace(/\(\s*\)/g, '빈칸').replace(/→/g, ' ').replace(/([가-힣ㄱ-ㅎ])-(?=[가-힣ㄱ-ㅎ])/g, '$1, ').replace(/^\s*>\s*$/, '크다').replace(/^\s*<\s*$/, '작다');
const synth = window.speechSynthesis || null; let voice = null, stopSpeak = () => {};
function findVoice() { if (!synth) return; const v = synth.getVoices().filter(x => /^ko/i.test((x.lang || '').replace('_', '-'))); voice = v.find(x => /Google|SunHi|Yuna|Heami/i.test(x.name)) || v[0] || null; }
if (synth) { findVoice(); synth.addEventListener?.('voiceschanged', findVoice); }
const plain = s => s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
const estimate = s => 0.5 + s.length * 0.17;
function speak(text, done) { // 끝나면(또는 목소리가 없어 읽을 시간만큼 기다린 뒤) done
  stopSpeak(); const t = plain(aloud(text)), t0 = performance.now(), quiet = clamp(estimate(t) * 0.55, 1.2, 3.2) * 1000; let over = false, timer = 0, u = null; // quiet: 소리 없이 눈으로 읽을 시간
  const fin = () => { if (over) return; over = true; clearTimeout(timer); speaking = Math.max(0, speaking - 1); duck(); done && done(); };
  const end = () => { const el = performance.now() - t0; if (over || el >= estimate(t) * 350) return fin(); clearTimeout(timer); timer = setTimeout(fin, Math.max(0, quiet - el)); }; // 소리를 못 내고 바로 끝났다고 하는 기기에서는 읽을 시간만큼 기다린다
  speaking++; duck();
  let can = !!synth && !muted && !!t; if (can && !voice) { findVoice(); try { can = !!voice || !synth.getVoices().length; } catch { can = false; } } // 목소리 목록을 안 알려 주는 기기에서는 한국어로 읽어 달라고만 한다
  if (!can) timer = setTimeout(fin, quiet);
  else {
    u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; if (voice) u.voice = voice; u.rate = 1; u.pitch = 1.12; u.onend = u.onerror = end;
    timer = setTimeout(fin, estimate(t) * 1000 + 3500); // 끝났다는 신호가 안 오는 기기도 있다
    setTimeout(() => { if (!over) try { synth.speak(u); } catch { fin(); } }, 40);
  }
  stopSpeak = () => { if (over) return; over = true; clearTimeout(timer); speaking = Math.max(0, speaking - 1); duck(); if (u) try { synth.cancel(); } catch {} };
}


const rnd_ = (a, b) => a + Math.random() * (b - a);
Object.assign(sfx, {
  thump(k = 1) { tone(62, 0, 0.22, { vol: 0.34 * k, slide: -22 }); hiss(0, 0.16, 0.08 * k, 220, 90); }, // 묵직한 발소리
  stone() { hiss(0, 0.09, 0.2, 2600, 700); tone(210, 0, 0.09, { type: 'triangle', vol: 0.12, slide: -60 }); },
  bubble() { for (let i = 0; i < 6; i++) tone(rnd_(320, 900), i * 0.07 + Math.random() * 0.05, 0.09, { vol: 0.07, slide: 520 }); },
  gate() { hiss(0, 3, 0.2, 140, 2400); [130.8, 196, 261.6, 392, 523.3, 784].forEach((f, i) => tone(f, 0.25 + i * 0.36, 2.2, { type: 'triangle', vol: 0.1, slide: f * 0.02 })); }, // 벽이 열리며 우주가 보이는 소리
  radio() { hiss(0, 0.09, 0.07, 1800, 2600); [880, 1174.7].forEach((f, i) => tone(f, 0.1 + i * 0.13, 0.12, { vol: 0.09 })); hiss(0.4, 0.08, 0.05, 2600, 1800); }, // 우주비행사 무전
  trumpet() { [0, 0.03].forEach((d, i) => tone(196 * (1 + i * 0.503), d, 1.15, { type: 'sawtooth', vol: 0.075, slide: 210 })); tone(415, 0.32, 0.7, { type: 'triangle', vol: 0.12, slide: 60 }); hiss(0.05, 0.9, 0.05, 700, 2600); }, // 코끼리
  note(i) { const f = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7][i % 7]; tone(f, 0, 1.1, { type: 'sine', vol: 0.2 }); tone(f * 2.76, 0, 0.5, { type: 'sine', vol: 0.05 }); tone(f * 2, 0, 0.7, { type: 'triangle', vol: 0.05 }); }, // 빛버섯: 유리 종
  neigh(k = 0) { rec(k ? [7.70, 1.26] : [1.83, 0.95], 0.5); }, // 실제 말 녹음
  magic() { [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.06, 0.6, { type: 'sine', vol: 0.07 })); hiss(0, 0.9, 0.03, 3000, 8000); },
  puffs() { tone(240, 0, 0.35, { type: 'triangle', vol: 0.12, slide: 190 }); hiss(0.12, 1.0, 0.1, 500, 2600); [1568, 1975, 2349].forEach((f, i) => tone(f, 0.25 + i * 0.09, 0.4, { vol: 0.05 })); }, // 아기 용
  phoenix() { [0, 0.42].forEach((d, i) => { tone(1244 + i * 230, d, 0.5, { type: 'triangle', vol: 0.09, slide: 620 }); tone(1868 + i * 340, d + 0.04, 0.45, { vol: 0.04, slide: 700 }); }); },
  spray() { hiss(0, 1.7, 0.1, 1800, 5200); },
  squeak(v = 1) { [1480, 1860, 1620].forEach((f, i) => tone(f, i * 0.085, 0.07, { type: 'triangle', vol: 0.09 * v, slide: 320 })); }, // 미어캣
  flutter() { [1318.5, 1760, 2093].forEach((f, i) => tone(f, i * 0.07, 0.3, { type: 'sine', vol: 0.08 })); },
  beep() { [1046.5, 1568, 1318.5].forEach((f, i) => tone(f, i * 0.1, 0.08, { type: 'triangle', vol: 0.11 })); }, // 탐사차
  rocket() { hiss(0, 5.5, 0.2, 90, 260); hiss(0.3, 5, 0.09, 300, 700); tone(58, 0, 5, { vol: 0.12, slide: 26 }); }, // 우주왕복선
  planet(i) { const f = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5][i % 8]; tone(f, 0, 0.7, { type: 'triangle', vol: 0.13 }); tone(f * 2, 0.02, 0.5, { vol: 0.05 }); }, // 행성마다 다른 음
  flood() { hiss(0, 3.6, 0.3, 180, 900); hiss(0.4, 3.2, 0.16, 900, 260); for (let i = 0; i < 26; i++) tone(rnd_(260, 900), 0.4 + i * 0.12, 0.09, { vol: 0.05, slide: 480 }); }, // 물이 차오르는 소리
  dolphin() { [[1900, 1500, 0], [2300, 1100, 0.2], [2100, 1700, 0.42]].forEach(([f, s, t]) => tone(f, t, 0.17, { vol: 0.075, slide: s })); for (let i = 0; i < 9; i++) tone(2700, 0.66 + i * 0.032, 0.014, { type: 'square', vol: 0.03 }); },
  whale() { [[150, 130, 0, 1.7], [240, -120, 1.5, 1.9], [120, 60, 3.3, 1.6]].forEach(([f, s, t, d]) => { tone(f, t, d, { vol: 0.16, slide: s }); tone(f * 2.01, t, d, { vol: 0.05, slide: s * 2 }); }); },
  whoosh() { hiss(0, 0.5, 0.2, 300, 2200); }, coin() { tone(1318, 0, 0.12, { type: 'triangle', vol: 0.13 }); tone(1976, 0.07, 0.3, { type: 'triangle', vol: 0.12 }); },
  boom() { hiss(0, 0.5, 0.12, 900, 200); tone(120, 0, 0.3, { vol: 0.12, slide: -60 }); }, tick() { tone(880, 0, 0.05, { vol: 0.06 }); },
  roar(k = 1) { // 낮게 울리는 공룡 목소리(무섭지 않게 짧고 둥글게)
    if (!ac) return; const t = ac.currentTime, g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(900, t + 0.35); f.frequency.exponentialRampToValueAtTime(220, t + 1.5); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32 * k, t + 0.16); g.gain.setValueAtTime(0.3 * k, t + 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6); f.connect(g); g.connect(master);
    for (const [q, d] of [[68, 0], [91, 7], [137, -9]]) { const o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(q, t); o.frequency.linearRampToValueAtTime(q * 1.5, t + 0.4); o.frequency.exponentialRampToValueAtTime(q * 0.75, t + 1.6); o.detune.value = d; l.frequency.value = 23 + d / 3; lg.gain.value = q * 0.16; l.connect(lg); lg.connect(o.frequency); o.connect(f); o.start(t); l.start(t); o.stop(t + 1.7); l.stop(t + 1.7); }
    const n = ac.createBufferSource(), ng = ac.createGain(); n.buffer = hissBuf; ng.gain.value = 0.35; n.connect(ng); ng.connect(f); n.start(t); n.stop(t + 1.7);
  }
});
export const isMuted = () => muted;
export function setMute(m) { muted = m; try { localStorage.setItem('jqwar_mute', m ? '1' : '0'); } catch {} if (master) master.gain.setTargetAtTime(m ? 0 : 1, ac.currentTime, 0.05); if (m && synth) try { synth.cancel(); } catch {} }
export function unlockVoice() { if (synth) try { synth.cancel(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch {} } // 목소리는 누른 순간에 한 번 열어 둬야 한다
export const hush = () => stopSpeak(), talking = () => speaking > 0;
export function pause(p) { if (!ac) return; if (p) { ac.suspend(); try { synth?.pause(); } catch {} } else { ac.resume(); try { synth?.resume(); } catch {} } }
export { audioInit, duck, sfx, hover, speak };

// 소리: 실제로 녹음한 관중 함성과 공 차는 소리를 한 파일에서 잘라 쓴다(우리집게임에서 가져옴)
const AT = { kick0: [5.5, .8], kick1: [6.4, .8], save: [7.3, .8], post: [8.2, 1.6], net: [9.9, 1.1], whistle: [11.1, 1], whistle3: [12.2, 2], bounce0: [14.3, .5], bounce1: [14.9, .5], whoosh: [4.1, .6] };
const CROWD = { roar: [[.1, 9.69], [9.95, 8.49], [18.6, 8.69]], cheer: [[27.45, 5.49], [33.1, 5.79], [39.05, 5.39]], small: [[44.6, 3.29], [48.05, 3.79], [52, 3.24]], ooh: [[55.4, 3.49]], clap: [[59.05, 4.09], [63.3, 5.59]] };
export function createSound() {
  let ac = null, fx = null, ch = null, mu = null, out = null, hum = null, last = {}, raw = null;
  const get = n => fetch(`a/${n}.m4a`).then(r => r.arrayBuffer());
  function unlock() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => { }); return; }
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
  return { unlock, play, ambience };
}

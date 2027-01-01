// 의자에서 일어나는 그림: 앉기 → 숙이기 → 서기 세 자세 사이를 이어 그린다
const $ = id => document.getElementById(id), rad = d => d * Math.PI / 180;
// [정강이, 허벅지, 몸통] 각도. 위쪽이 0, 앞(오른쪽)이 +
const poses = [[4, -86, 2], [20, -72, 44], [2, -2, 1]];
function draw(t) {
  const s = t * 2, i = Math.min(1, Math.floor(s)), k = s - i, e = k * k * (3 - 2 * k);
  const [a, b, c] = poses[i].map((v, n) => v + (poses[i + 1][n] - v) * e);
  const go = (p, len, d) => [p[0] + len * Math.sin(rad(d)), p[1] - len * Math.cos(rad(d))];
  const foot = [290, 430], knee = go(foot, 112, a), hip = go(knee, 118, b), neck = go(hip, 138, c), head = go(neck, 46, c);
  const sh = go(hip, 122, c), el = go(sh, 58, c + 142), hand = go(el, 46, c + 12);
  const P = (...p) => 'M' + p.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L');
  $('body').setAttribute('d', P([foot[0] + 42, 430], foot, knee, hip, neck));
  $('arm').setAttribute('d', P(sh, el, hand));
  $('head').setAttribute('cx', head[0]); $('head').setAttribute('cy', head[1]);
}
const rise = $('rise');
let touched = false;
rise.addEventListener('input', () => { touched = true; draw(rise.value / 100); });
draw(0);
// 처음 보일 때 한 번만 일어났다가 앉는다
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    seen.disconnect();
    const start = performance.now();
    (function step(now) {
      if (touched) return;
      const p = Math.max(0, Math.min(1, (now - start) / 4200)), t = Math.min(1, 1.25 * (1 - Math.abs(2 * p - 1)));
      rise.value = t * 100; draw(t);
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }, { threshold: .6 });
  seen.observe(document.querySelector('.figure'));
}
const boxes = [...document.querySelectorAll('.try input[type=checkbox]')], base = $('answer').textContent;
boxes.forEach(b => b.addEventListener('change', () => {
  const on = boxes.filter(x => x.checked).map(x => '‘' + x.value + '’');
  $('answer').textContent = on.length ? base + ' 첫날 오시면 ' + on.join(', ') + '라고 말씀해 주세요. 그 움직임부터 같이 보겠습니다.' : base;
}));

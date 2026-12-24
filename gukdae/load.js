// 파일 받기: 못 받거나(서버 오류, 끊김) 받다가 멈추면 잠깐 쉬었다가 다시 받는다. 첫 화면에 알리는 일은 index.html의 LOAD가 한다
const UI = window.LOAD || { bad() { }, good() { }, beat() { } }, live = new Set(); let idle = 0, clock = 0;
// 20초 동안 어느 파일도 한 바이트도 안 오면 멈춘 것으로 보고 끊는다. 하나라도 오고 있으면 느린 것이지 멈춘 것이 아니므로 기다린다
const beat = () => { idle = 0; UI.beat(); }, guard = () => { if (!clock) { idle = 0; clock = setInterval(() => { if (!live.size) { clearInterval(clock); clock = 0; } else if (++idle >= 20) { idle = 0; for (const c of live) c.abort(); } }, 1000); } };
const rest = ms => new Promise(ok => { const go = () => { clearTimeout(t); removeEventListener('online', go); ok(); }, t = setTimeout(go, ms); addEventListener('online', go); });

// 될 때까지 되풀이한다. max: 몇 번까지(안 쓰면 끝없이), main: 없으면 시작할 수 없는 파일인지
export async function keep(name, job, max = Infinity, main = false) {
  for (let n = 0; ; n++) try { const v = await job(n); if (main) UI.good(name); return v; }
  catch (e) { console.warn('못 받음', name, n + 1); if (main) UI.bad(name); if (n + 1 >= max) throw e; await rest(Math.min(6000, 500 * 2 ** n) * (.8 + Math.random() * .4)); }
}
// 한 번 받기. 두 번째부터는 저장된 것을 믿지 않고 새로 받는다
export async function pull(u, n = 0) {
  const c = new AbortController(); live.add(c); guard();
  try {
    const r = await fetch(u, { signal: c.signal, cache: n ? 'reload' : 'default' }); if (!r.ok) throw new Error(r.status + ' ' + u); beat();
    if (!r.body || !r.body.getReader) return await r.blob();
    const rd = r.body.getReader(), l = []; for (; ;) { const { done, value } = await rd.read(); if (done) break; l.push(value); beat(); }
    return new Blob(l, { type: r.headers.get('content-type') || '' });
  } finally { live.delete(c); }
}
export const json = (u, max, main) => keep(u, async n => JSON.parse(await (await pull(u, n)).text()), max, main);
export const bytes = (u, max, main) => keep(u, async n => (await pull(u, n)).arrayBuffer(), max, main);
// 그림: 받아서 열리는 것까지 봐야 받은 것이다
export const image = (tl, u, max, main) => keep(u, async n => { const o = URL.createObjectURL(await pull(u, n)); try { return await tl.loadAsync(o); } finally { URL.revokeObjectURL(o); } }, max, main);

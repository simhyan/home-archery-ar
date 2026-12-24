// 한 번 받은 자료를 이 기기에 보관한다. 카메라 화면은 다루지 않는다(그런 요청 자체가 없다).
// a/ 안의 파일을 같은 이름으로 바꾸면 아래 숫자를 올릴 것
const BIG = 'qzar-big-11', CODE = 'qzar-code-1';
const isBig = u => u.origin === location.origin && /\/(a|lib)\/|bgm\.ogg$/.test(u.pathname) || u.host === 'cdn.jsdelivr.net' || u.host === 'storage.googleapis.com' && u.pathname.startsWith('/mediapipe-models/');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith('qzar-') && k !== BIG && k !== CODE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = async (name, req, res) => { if (res.status === 200 && res.type !== 'opaque') try { await (await caches.open(name)).put(req, res.clone()); } catch {} return res; };
// 다른 곳의 스크립트·글꼴은 그냥 받으면 속을 볼 수 없는 응답이라 보관하지 못한다. 보관할 수 있는 방식으로 먼저 받는다
const get = r => r.mode === 'no-cors' && !r.url.startsWith(location.origin) ? fetch(r.url, { mode: 'cors', credentials: 'omit' }).catch(() => fetch(r)) : fetch(r);
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || r.headers.has('range')) return;
  if (isBig(u)) e.respondWith(caches.open(BIG).then(c => c.match(r)).catch(() => null).then(m => m || get(r).then(x => keep(BIG, r, x)))); // 큰 자료: 가진 것을 먼저
  else if (u.origin === location.origin) e.respondWith(fetch(r, { cache: 'no-cache' }).then(x => keep(CODE, r, x)).catch(async x => { const m = await (await caches.open(CODE)).match(r, { ignoreSearch: r.mode === 'navigate' }); return m || fetch(r); })); // 놀이 코드: 새것을 먼저, 끊겼을 때만 가진 것
});

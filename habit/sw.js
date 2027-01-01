/* 화면 파일만 휴대폰에 두어 빨리 엽니다. 기록과 사진, 저장소와 주고받는 것은 건드리지 않습니다.
   파일 이름 뒤 번호(?v=)가 바뀌면 새로 받습니다. 첫 화면은 늘 새것을 먼저 찾고, 1초 안에 안 오면 둔 것을 씁니다. */
const BOX = 'habit-page';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    const key = u.origin + u.pathname;
    const fresh = fetch(e.request).then(async r => { if (r.ok && !r.redirected) await (await caches.open(BOX)).put(key, r.clone()); return r; });
    e.waitUntil(fresh.catch(() => {}));
    e.respondWith(Promise.race([fresh.catch(() => null), new Promise(r => setTimeout(r, 1000))]).then(async r => r || await caches.match(key) || fresh));
  } else if (u.searchParams.has('v')) {
    e.respondWith((async () => {
      const box = await caches.open(BOX), old = await box.match(e.request); if (old) return old;
      const r = await fetch(e.request);
      if (r.ok) { for (const k of await box.keys()) { const x = new URL(k.url); if (x.pathname === u.pathname && x.search !== u.search) await box.delete(k); } await box.put(e.request, r.clone()); }
      return r;
    })());
  }
});

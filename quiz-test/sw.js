/* 주니어퀴즈월드: 한 번 켠 뒤에는 인터넷 없이도 되게 (이 폴더 안에서만 일함)
   - 첫 화면 문서는 늘 새 것을 먼저 받고(3.5초 안에 못 받으면 간직한 것), 새 문서에 적힌 파일을 다 받은 뒤에만 바꿔 간직함 → 반쯤 바뀐 게임이 안 됨
   - ?v= 가 붙은 파일은 바뀌지 않으므로 간직한 것 먼저, 나머지는 간직한 것을 보여 주고 뒤에서 새로 받음 */
const C='jwqwtest-2',F='jwqwtest-font',ROOT=new URL('./',self.location).href,IDX=ROOT+'index.html';
const files=t=>[...new Set([...t.matchAll(/<script[^>]*\ssrc="(\.\/[^"]+)"/g)].map(m=>new URL(m[1],ROOT).href))];
const good=r=>r&&r.status===200&&r.type!=='opaque';
async function keepDoc(r){const c=await caches.open(C),t=await r.clone().text();if(!t.includes('jw-3d.js'))return;
  const l=files(t);for(const u of l)if(!await c.match(u)){const q=await fetch(u);if(!good(q))throw 0;await c.put(u,q)}
  await c.put(IDX,new Response(t,{headers:{'Content-Type':'text/html; charset=utf-8'}}));
  const want=new Set(l),path=new Set(l.map(u=>u.split('?')[0]));for(const k of await c.keys())if(path.has(k.url.split('?')[0])&&!want.has(k.url))await c.delete(k)}
self.addEventListener('install',e=>e.waitUntil(fetch(IDX,{cache:'no-cache'}).then(r=>good(r)?keepDoc(r):0).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('jwqwtest-')&&n!==C&&n!==F).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{const l=e.data&&e.data.keep;if(!Array.isArray(l))return;e.waitUntil((async()=>{const c=await caches.open(C);for(const p of l){const u=new URL(p,ROOT).href;if(!u.startsWith(ROOT)||await c.match(u))continue;try{const r=await fetch(u);if(good(r))await c.put(u,r)}catch(x){return}}})())});
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(caches.open(F).then(async c=>{const h=await c.match(q.url);if(h)return h;const r=await fetch(q);if(r.ok||r.type==='opaque')c.put(q.url,r.clone()).catch(()=>{});return r}));return}
  if(!q.url.startsWith(ROOT)||q.headers.has('range'))return;
  if(q.mode==='navigate'){if(u.pathname!==new URL(ROOT).pathname&&u.pathname!==new URL(IDX).pathname)return;
    const net=fetch(IDX,{cache:'no-cache'});e.waitUntil(net.then(r=>good(r)?keepDoc(r.clone()):0).catch(()=>{}));
    e.respondWith((async()=>{const old=await(await caches.open(C)).match(IDX);if(!old)return net;const r=await Promise.race([net.catch(()=>0),new Promise(f=>setTimeout(f,3500))]);return good(r)?r:old})());return}
  e.respondWith((async()=>{const c=await caches.open(C),h=await c.match(q.url),get=()=>fetch(q).then(r=>{if(good(r))c.put(q.url,r.clone()).catch(()=>{});return r});
    if(h){if(!u.searchParams.has('v'))e.waitUntil(get().catch(()=>{}));return h}return get()})())});

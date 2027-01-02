// 새 내용을 먼저 받고, 인터넷이 없으면 저장해 둔 것을 연다
const V='name-c195461c66',L=["./","icon-180.png","icon-192.png","icon-512.png","img/hero.jpg","index.html","js/front.js","js/ji.js","js/lunar.js","js/places.js","js/read.js","js/saju.js","manifest.webmanifest","mask-512.png"];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(L.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('name-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;e.respondWith(fetch(q,{cache:'no-cache'}).catch(()=>caches.match(q,{ignoreSearch:true}).then(r=>r||(q.mode==='navigate'?caches.match('./'):Response.error()))))});

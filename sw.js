// Офлайн-кэш: приложение открывается и считает без интернета.
// Всегда сначала берём свежие файлы из сети (в обход кэша браузера), без интернета — из кэша.
const CACHE='sokol-v1.7.0';
const FILES=['./','index.html','app.css','art.js','app.js','manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/apple-touch-icon.png','vendor/html2canvas.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const same=new URL(e.request.url).origin===location.origin;
  e.respondWith(fetch(same?new Request(e.request,{cache:'no-store'}):e.request).then(r=>{
    if(r.ok&&(same||e.request.url.includes('fonts.g'))){const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}
    return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});

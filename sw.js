// Service worker con versión: se incrementa V en CADA subida al repositorio.
const V='downfall-v072';
const CORE=['./','index.html','style.css','app.js','engine.js','manifest.json','rules.txt','ai_weights.json','assets.json','icon-192.png','icon-512.png','apple-touch-icon.png','map/l0.jpg','img/Soviet 1Tk.png','img/OKH 1Pz.png','img/OKW 5Pz.png','img/West BR 8.png'];
self.addEventListener('install',e=>{self.skipWaiting();
  // instalación atómica del núcleo: si falla un fichero, no se activa a medias
  e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='downfall-offline').map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.ok&&new URL(e.request.url).origin===location.origin){const c=res.clone();caches.open(V).then(ch=>ch.put(e.request,c));}return res;}).catch(()=>caches.match('index.html'))));});

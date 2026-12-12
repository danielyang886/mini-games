const base=self.registration.scope
const prefix='foldscape-'+base+'-'
const cacheName=prefix+'6d6ae3d4ee08c359'
const urls=["app.webmanifest","art/day.svg","art/dune.svg","art/dusk.svg","art/night.svg","art/reef.svg","art/tide.svg","assets/dm-sans-latin-ext-wght-normal-BOFOeGcA.woff2","assets/dm-sans-latin-wght-normal-Xz1IZZA0.woff2","assets/es-BnSMT-4V.js","assets/index-BeVt7sxz.css","assets/index-Dy2nvSR3.js","icon-192.png","icon-512.png","index.html","mark.svg"].map(file=>new URL(file,base).href)
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(urls)))
})
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==cacheName).map(key=>caches.delete(key)))).then(()=>self.clients.claim()))
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET')return
  const url=new URL(request.url)
  if(request.mode==='navigate')url.search=''
  const key=url.href===base?new URL('index.html',base).href:url.href
  if(!urls.includes(key))return
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(key)).then(hit=>hit||fetch(request)))
})
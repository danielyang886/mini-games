const base=self.registration.scope
const prefix='mini-games-'+base+'-'
const cacheName=prefix+'3c0d7eb55c14cbbb'
const urls=["assets/arcade-Cguu-xIV.css","assets/arcade-yj__YYRr.js","assets/baloo-2-latin-800-normal-BbF3Etk1.woff2","assets/dm-sans-latin-ext-wght-normal-BOFOeGcA.woff2","assets/dm-sans-latin-wght-normal-Xz1IZZA0.woff2","assets/index-BgEoeVoz.js","assets/index-BgjJKVpg.css","assets/index-CBI9rdD8.js","assets/index-CEOHuH2m.css","assets/index-CGCcB6ey.js","assets/index-CJkHml76.js","assets/index-CXUAPQPx.js","assets/index-ComvG6Lk.js","assets/index-CxF-_9OQ.js","assets/index-DDlm9gm7.js","assets/index-D_edJyTR.css","assets/index-Dnfv4okc.js","assets/index-tx6lACXi.js","assets/modulepreload-polyfill-P2Xu9kJm.js","comet.svg","games/comet/index.html","games/echo/index.html","games/fishing/index.html","games/grid-duel/index.html","games/halfies/index.html","games/picnic/index.html","games/reef/index.html","games/rooftop/index.html","games/starlit/index.html","halfies.jpg","index.html","mark.svg","picnic.svg","reef.svg","rooftop.svg","starlit.svg"].map(file=>new URL(file,base).href)
self.addEventListener('install',event=>{ self.skipWaiting()
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(urls.map(url=>new Request(url,{cache:"reload"})))))
})
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==cacheName).map(key=>caches.delete(key)))).then(()=>self.clients.claim()))
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET')return
  const url=new URL(request.url)
  if(request.mode==='navigate')url.search=''
  const key=url.pathname.endsWith('/')?new URL('index.html',url).href:url.href
  if(!urls.includes(key))return
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(key)).then(hit=>hit||fetch(request)))
})
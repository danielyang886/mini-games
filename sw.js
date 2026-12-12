const base=self.registration.scope
const prefix='mini-games-'+base+'-'
const cacheName=prefix+'dc840e92bf009396'
const urls=["assets/arcade--787G-vC.js","assets/arcade-DleRNsm_.css","assets/baloo-2-latin-800-normal-BbF3Etk1.woff2","assets/dm-sans-latin-ext-wght-normal-BOFOeGcA.woff2","assets/dm-sans-latin-wght-normal-Xz1IZZA0.woff2","assets/index-BA6X-faU.js","assets/index-BL69LXXk.js","assets/index-BgjJKVpg.css","assets/index-BorWu-mZ.js","assets/index-C5MYyoQg.js","assets/index-CEOHuH2m.css","assets/index-Cd-MuYHh.js","assets/index-CfnjKV9P.js","assets/index-ChSNqHFl.js","assets/index-D_edJyTR.css","assets/index-GCkgy15Y.js","assets/index-K454kVYb.js","assets/index-sis-wv--.js","assets/language-CQWG7UNI.js","comet.svg","games/comet/index.html","games/echo/index.html","games/fishing/index.html","games/grid-duel/index.html","games/halfies/index.html","games/picnic/index.html","games/reef/index.html","games/rooftop/index.html","games/starlit/index.html","halfies.jpg","index.html","mark.svg","picnic.svg","reef.svg","rooftop.svg","starlit.svg"].map(file=>new URL(file,base).href)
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
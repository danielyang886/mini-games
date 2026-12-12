import { readFile, writeFile, readdir, copyFile } from "node:fs/promises";
import { createHash } from "node:crypto";

// 只缓存本次构建生成的静态资源。同一域名下不同部署路径相互隔离。
const root = new URL("../dist/", import.meta.url);
await copyFile(
  new URL(".vite/license.md", root),
  new URL("THIRD-PARTY.md", root),
);
await copyFile(
  new URL(
    "../node_modules/@fontsource-variable/dm-sans/LICENSE",
    import.meta.url,
  ),
  new URL("FONT-LICENSE.txt", root),
);
const files = (await readdir(root, { recursive: true, withFileTypes: false }))
  .map((f) => f.replaceAll("\\", "/"))
  .filter(
    (f) =>
      /\.(css|jpg|js|woff2|html|svg|png|webmanifest)$/.test(f) && f !== "sw.js",
  )
  .sort();
const hash = createHash("sha256");
for (const file of files)
  hash.update(file).update(await readFile(new URL(file, root)));
const version = hash.digest("hex").slice(0, 16);
await writeFile(
  new URL("sw.js", root),
  `const base=self.registration.scope
const prefix='mini-games-'+base+'-'
const cacheName=prefix+'${version}'
const urls=${JSON.stringify(files)}.map(file=>new URL(file,base).href)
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
})`,
);
console.log("离线清单", version, files.length, "个静态资源");
await copyFile(
  new URL("../node_modules/@fontsource/baloo-2/LICENSE", import.meta.url),
  new URL("BALOO-LICENSE.txt", root),
);

const version='chem-shell-1fbef3db640f', images='chem-images-01'
const scope=self.registration.scope
const files=['index.html','privacy.html',"assets/study.js","assets/study.css","appearance.js",'theme.css','fonts.css','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png']
for(const subset of ['latin','latin-ext'])for(const weight of [400,500,600,700])files.push('fonts/figtree-'+subset+'-'+weight+'-normal.woff2')
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(files.map(path=>new Request(scope+path,{cache:'reload'})))
 // Keep an active exercise in memory. New navigations use the complete new shell.
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('chem-shell-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(scope))return
 const path=req.url.slice(scope.length).split('?')[0]||'index.html'
 const image=/^img\/[\w-]+\.webp$/.test(path)
 if(!image&&!files.includes(path))return
 e.respondWith((async()=>{
  const cache=await caches.open(image?images:version)
  const hit=await cache.match(scope+path)
  if(hit)return hit
  const res=await fetch(req)
  if(image&&res.ok)await cache.put(scope+path,res.clone()).catch(()=>{})
  return res
 })())
})

const version='coloros-lab-v3'
const files=['./','./index.html','./lab.css','./lab.js','./manifest.webmanifest','./icon-192.png','./icon-512.png']
self.addEventListener('install',event=>event.waitUntil(
  caches.open(version).then(cache=>cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'}))))
))
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>/^coloros-lab-v\d+$/.test(k)&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim())
))
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return
  event.respondWith(caches.open(version).then(async cache=>
    await cache.match(request,{ignoreSearch:true}) || (request.mode==='navigate'?cache.match('./index.html'):fetch(request))))
})

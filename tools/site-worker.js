'use strict'
const base=self.registration.scope
const prefix='move-note:'+base+':'
const cacheName=prefix+version
const urls=new Set(files.map(file=>new URL(file,base).href))
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files.map(path=>new Request(new URL(path,base),{cache:'reload'})))))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys()
    await Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==cacheName).map(key=>caches.delete(key)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET')return
  let href=request.url.split('#',1)[0].split('?',1)[0]
  if(href===base&&!urls.has(base))href=new URL('index.html',base).href
  if(urls.has(base)&&href===new URL('index.html',base).href)href=base
  if(urls.has(base)&&href===new URL('anatomy.html',base).href)href=new URL('anatomy',base).href
  if(urls.has(base)&&href===new URL('motions.html',base).href)href=new URL('motions',base).href
  if(!urls.has(href)&&href===new URL('principles.html',base).href)href=new URL('principles',base).href
  if(!urls.has(href))return
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(href)).then(hit=>hit||fetch(request)))
})

'use strict';

importScripts('./sw-assets.js');
const prefix='tongban-weiguang:';
const version=prefix+self.TONGBAN_VERSION;
const indexes=new Set(self.TONGBAN_ASSETS.map(file=>new URL(file,self.registration.scope).href));

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).then(cache=>cache.addAll([...indexes])));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==version).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

async function audioRange(response, header) {
  const match=/^bytes=(\d+)-(\d*)$/.exec(header);
  if(!match) return response;
  const bytes=await response.arrayBuffer();
  const size=bytes.byteLength;
  const start=Number(match[1]);
  const end=match[2] ? Math.min(Number(match[2]),size-1) : size-1;
  if(start>=size||end<start) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{
    'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+size,'Accept-Ranges':'bytes'
  }});
}
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope)) return;
  const isPage=request.mode==='navigate';
  if(!isPage&&!indexes.has(request.url)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    const file=isPage?new URL('index.html',self.registration.scope):request.url;
    const response=await cache.match(file);
    if(!response) return fetch(request);
    const range=request.headers.get('range');
    return !isPage&&range&&request.url.endsWith('.mp3')?audioRange(response,range):response;
  })());
});

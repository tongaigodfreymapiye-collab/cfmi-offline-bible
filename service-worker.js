const CACHE_NAME="cfmi-offline-bible-v24";
const FILES=["./","./index.html","./styles.css?v=15","./app.js","./app-core.js?v=11","./assets/reading-plan.js","./manifest.webmanifest","./assets/kjv-loader.js","./assets/resource-manager.js?v=11","./assets/ebook-reader.js?v=11","./projector.html","./projector.css?v=10","./projector.js?v=10","./projector-controller.js?v=13","./assets/kjv.json","./assets/cfmi-logo.png","./assets/backgrounds/cross-sunrise.svg","./assets/backgrounds/mountain-dawn.svg","./assets/backgrounds/ocean-peace.svg","./assets/backgrounds/forest-light.svg"];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  const results=await Promise.allSettled(FILES.map(async path=>{
   const url=new URL(path,self.registration.scope);
   const response=await fetch(url,{cache:"reload"});
   if(!response.ok)throw new Error(`${path}: HTTP ${response.status}`);
   await cache.put(url,response);
  }));
  const failed=results.map((r,i)=>r.status==="rejected"?FILES[i]:null).filter(Boolean);
  await self.skipWaiting();
  const clients=await self.clients.matchAll({includeUncontrolled:true,type:"window"});
  clients.forEach(client=>client.postMessage({type:"CFMI_CACHE_RESULT",failed}));
 })());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith("cfmi-offline-bible-")&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET")return;
 const requestUrl=new URL(event.request.url);
 if(requestUrl.origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  const cached=await cache.match(event.request,{ignoreSearch:true});
  if(cached)return cached;
  try{
   const response=await fetch(event.request);
   if(response&&response.ok)cache.put(event.request,response.clone()).catch(()=>{});
   return response;
  }catch(error){
   if(event.request.mode==="navigate"){
    const shell=await cache.match(new URL("./index.html",self.registration.scope));
    if(shell)return shell;
   }
   throw error;
  }
 })());
});

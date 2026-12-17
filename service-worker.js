const CACHE_NAME="cfmi-offline-bible-v76";
const FILES=["./","./index.html","./styles.css?v=43","./app.js","./app-core.js?v=28","./assets/reading-plan.js","./manifest.webmanifest","./assets/kjv-loader.js","./assets/resource-manager.js?v=15","./assets/ebook-reader.js?v=11","./projector.html","./projector.css?v=15","./projector.js?v=18","./projector-controller.js?v=26","./assets/kjv.json","./assets/analytics-config.js","./assets/donation-ui.js?v=1","./assets/leadership-training-promo.js?v=1","./assets/leadership-certificate-promo.png","./assets/study-workspace.js?v=11","./assets/cfmi-bot.js?v=10","./assets/update-manager.js?v=3","./assets/install-manager.js?v=3","./assets/audio-bible.js?v=2","./assets/cfmi-app-icon-192.png","./assets/cfmi-app-icon-512.png","./assets/cfmi-app-icon-maskable-512.png","./assets/apple-touch-icon.png","./version.json","./assets/ecocash-ussd-qr.png","./assets/ecocash-donation-guide.jpg","./assets/shona-attribution.txt","./assets/cfmi-logo.png","./assets/cfmi-welcome-scroll-banner.png","./assets/welcome-sermon-extract.mp3","./assets/backgrounds/cross-sunrise.svg","./assets/backgrounds/mountain-dawn.svg","./assets/backgrounds/ocean-peace.svg","./assets/backgrounds/forest-light.svg","./assets/pre-service/cfmi-banner-1.jpg","./assets/pre-service/cfmi-banner-2.jpg","./assets/pre-service/mountain-dawn-1.jpg","./assets/pre-service/mountain-dawn-2.jpg","./assets/pre-service/ocean-sunset-1.jpg","./assets/pre-service/ocean-sunset-2.jpg","./assets/pre-service/ocean-sunset-3.jpg","./assets/pre-service/amazon-scarlet-macaw.jpg","./assets/pre-service/amazon-toucan.jpg","./assets/pre-service/amazon-harpy.jpg","./assets/pre-service/amazon-hummingbird.jpg","./assets/pre-service/amazon-quetzal.jpg"];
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

self.addEventListener("message",event=>{if(event.data?.type==="CFMI_SKIP_WAITING"){self.skipWaiting();}});

// The last service worker at the old address: it replaces the app's own one, so an installed app opens the "new address" page.
// It waits until update.js in the old app says that nobody is disturbed (the same messages as the app's own sw.js).
const VERSION = "azul-moved";
const PREFIX="{{prefix}}",CACHE=PREFIX+VERSION,SHELL=["./index.html","./moved.js","./icon.png"];
self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);for(const u of SHELL){const r=await fetch(new Request(u+"?v="+VERSION,{cache:"reload"}));if(!r.ok)throw new Error(u);await c.put(u,r)}})()));
self.addEventListener("message",e=>{if(e.data==="skipWaiting")e.waitUntil(self.skipWaiting());if(e.data==="alive"&&e.ports[0])e.ports[0].postMessage(true)});
// only saved program files go; what people saved themselves (localStorage, databases) is never touched
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).catch(async()=>{const c=await caches.open(CACHE);return await c.match(e.request,{ignoreSearch:true})||e.request.mode==="navigate"&&await c.match("./index.html")||new Response("Offline",{status:503})}))});

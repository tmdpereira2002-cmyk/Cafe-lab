// Café Lab service worker: keeps the app on the phone so it opens without internet.
// Pages: network first (so fixes arrive straight away), falling back to the saved copy when offline or slow.
// Other files: saved copy first, refreshed in the background.
const VERSION = "secure-7";
const CACHE="bica-"+VERSION;
const SHELL=["./","./index.html","./rescue.js","./app.js","./native.js","./pwa.js","./compat.js","./chips.js","./dots.js","./knowledge.js","./milk.js","./ui-kit.js","./config.js","./fonts.css","./manifest.webmanifest","./icon-v5-192.png","./icon-v5-512.png","./icon-v5-maskable-512.png","./apple-touch-icon-v5.png","./favicon-v5-48.png","./fonts/fraunces-latin-500-normal.woff2","./fonts/fraunces-latin-700-normal.woff2","./fonts/work-sans-latin-400-normal.woff2","./fonts/work-sans-latin-500-normal.woff2","./fonts/work-sans-latin-600-normal.woff2","./fonts/ibm-plex-mono-latin-500-normal.woff2","./privacy.html","./terms.html","./contact.html","./licenses.html"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("bica-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const late=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error("slow")),ms))]);
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.includes("/business/"))return; // Firebase and links go straight to the network
  if(e.request.mode==="navigate"){
    const scope=new URL(self.registration.scope).pathname,isApp=u.pathname===scope||u.pathname===scope+"index.html";
    const key=isApp?"./index.html":e.request;
    e.respondWith(caches.open(CACHE).then(async c=>{
      const net=fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok)c.put(key,r.clone());return r});
      try{return await late(net,2500)}
      catch{e.waitUntil(net.catch(()=>null));const hit=await c.match(key,{ignoreSearch:true});
        if(hit)return hit;try{return await net}catch{return (isApp?null:await c.match("./index.html"))||new Response("Offline",{status:503})}}}));
    return}
  e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(e.request,{ignoreSearch:true});
    const net=fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}return (await net)||new Response("Offline",{status:503})}))});
self.addEventListener("message",e=>{if(e.data==="skipWaiting")self.skipWaiting()});

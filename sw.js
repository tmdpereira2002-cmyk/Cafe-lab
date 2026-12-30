// Café Lab service worker: keeps the app on the phone so it opens without internet.
// Pages: network first (so fixes arrive straight away), falling back to the saved copy when offline or slow.
// Other files: saved copy first, refreshed in the background.
const VERSION = "azul-56";
const CACHE="bica-"+VERSION;
// The photo reader (13 MB) is fetched only when it is wanted (read-bag.js) and stays when the app is updated. New files in reader/ need a new number here and there.
const READER="bica-reader-1",SCAN="bica-scan-1"; // SCAN: the barcode files (scan.js), kept the same way
const SHELL=["./","./index.html","./start.js","./rescue.js","./art.js","./dialin.js","./grind.js","./cups.js","./chart.js","./brewers.js","./pourover.js","./more-brewers.js","./beep.js","./app.js","./capsule.js","./guided.js","./setups.js","./read-bag.js","./scan.js","./find-coffee.js","./effects.js","./globe.js","./school.js","./listen.js","./native.js","./pwa.js","./compat.js","./keyboard.js","./chips.js","./dots.js","./icons.js","./ground.js","./knowledge.js","./library.js","./lib/trad.js","./lib/methods.js","./lib/history.js","./lib/decaf.js","./lib/preground.js","./lib/learn.js","./lib/words.js","./lib/plant.js","./lib/craft.js","./lib/short.js","./lib/origins.js","./lib/pics.js","./lib/world.js","./milk.js","./ui-kit.js","./config.js","./fonts.css","./theme.css","./logo.svg","./manifest.webmanifest","./icon-v6-192.png","./icon-v6-512.png","./icon-v6-maskable-512.png","./apple-touch-icon-v6.png","./favicon-v6-48.png","./fonts/bricolage-grotesque-latin-ext-wdth-normal.woff2","./fonts/bricolage-grotesque-latin-wdth-normal.woff2","./fonts/bricolage-grotesque-vietnamese-wdth-normal.woff2","./fonts/geist-mono-latin-ext-wght-normal.woff2","./fonts/geist-mono-latin-wght-normal.woff2","./fonts/instrument-sans-latin-ext-wght-normal.woff2","./fonts/instrument-sans-latin-wght-normal.woff2","./privacy.html","./terms.html","./contact.html","./licenses.html"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("bica-")&&k!==CACHE&&k!==READER&&k!==SCAN).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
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
  if(/\/(reader|scan)\//.test(u.pathname)){e.respondWith(caches.open(u.pathname.includes("/scan/")?SCAN:READER).then(c=>c.match(e.request,{ignoreSearch:true})).then(hit=>hit||fetch(e.request)));return}
  e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(e.request,{ignoreSearch:true});
    const net=fetch(e.request,{cache:"no-cache"}).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}return (await net)||new Response("Offline",{status:503})}))});
self.addEventListener("message",e=>{if(e.data==="skipWaiting")self.skipWaiting()});

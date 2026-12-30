// Barcodes and QR codes on coffee bags, read on this device: nothing is sent anywhere, and a link in a QR code is never opened.
// scan/worker.js finds the codes (zxing-cpp); scan/off.json says which barcode is which coffee (Open Food Facts, a separate
// open database: see licenses.html). find-coffee.js decides what to do with them. gtin() and understand() are tested in tests/scan.test.mjs.
(root=>{"use strict";
const CACHE="bica-scan-1",FILES=["worker.js","zxing.js","zxing.wasm.gz","off.json"].map(f=>"scan/"+f); // same name in sw.js
// One way of writing for each product number: 8 or 13 digits (or 14 for a box), with a check digit that adds up.
// Numbers that start with 2 or 02 are made up by a shop itself (weighed goods), so they say nothing.
function gtin(t){let d=typeof t==="string"?t.trim():"";if(!/^\d{8}$|^\d{12,14}$/.test(d))return "";if(d.length===12)d="0"+d;if(d.length===14&&d[0]==="0")d=d.slice(1);
  const s=[...d].reverse().reduce((a,x,i)=>a+x*(i%2?3:1),0);if(s%10||/^0+$/.test(d)||d.length===13&&/^(2|02)/.test(d)||d.length===8&&/^[02]/.test(d))return "";return d}
const NOISE=new Set("www com net org shop store winkel loja products producten product produkt produto produtos producto productos collections collection all en nl pt es de fr it uk eu html php htm index pages page item items coffee cafe koffie coffees qr code scan info http https p c".split(" "));
// What a code says: a product number, words that may name the coffee, or nothing useful. Everything after ? or # in a link is left
// out: it is tracking, not coffee.
function understand(c){const t=c&&typeof c.text==="string"?c.text.slice(0,600).trim():"";if(!t)return null;
  if(!/qr|matrix/i.test(String(c.format))){const g=gtin(t);return g?{gtin:g}:null}
  const gs=/(?:^|\/)(?:01|gtin)\/(\d{8,14})(?=$|[/?#])/i.exec(t)||/^\]?(?:Q3|d2)?\(?01\)?(\d{14})/.exec(t),g=gs&&gtin(gs[1])||gtin(t);if(g)return {gtin:g};
  let u=null;if(/^https?:\/\//i.test(t))try{u=new URL(t)}catch{return null}else if(/^[a-z][a-z0-9+.-]*:/i.test(t))return null; // wifi:, tel:, mailto:, javascript: and so on
  const split=s=>s.split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>1&&w.length<25&&!NOISE.has(w.toLowerCase())&&!/^\d+$/.test(w)&&!(/\d/.test(w)&&w.length>6)); // long mixes of letters and digits are ids
  let path="";if(u)try{path=decodeURIComponent(u.pathname)}catch{path=u.pathname}
  const site=u?split(u.hostname.split(".").slice(0,-1).join(" ")):[],what=split(u?path:t.length<=120?t:"");
  return {product:/\/(?:products?|produtos?|productos?|producten|shop|store|winkel|loja|coffees?|cafes?|koffie|beans?)\/./i.test(path),site:site.slice(0,3),words:[...new Set(what)].slice(0,8)}}

// ---------- The files: about 0.7 MB, fetched once and kept for use without internet ----------
const native=()=>!!(root.Capacitor&&root.Capacitor.isNativePlatform&&root.Capacitor.isNativePlatform());
async function have(){if(native())return true;try{const c=await caches.open(CACHE);return (await Promise.all(FILES.map(f=>c.match(f)))).every(Boolean)}catch{return false}}
let getting=null;const get=()=>getting||=(async()=>{if(!await have()){const c=await caches.open(CACHE);await c.addAll(FILES)}await open()})().finally(()=>{getting=null});
let book=null;
const line=(r,c)=>({gtin:c[0],roaster:r,name:c[1],form:/g/.test(c[2]||"")?"ground":/w/.test(c[2]||"")?"whole":null,decaf:/d/.test(c[2]||"")});
async function open(){if(book)return;const c=native()?null:await caches.open(CACHE).then(x=>x.match("scan/off.json")),j=await (c||await fetch("scan/off.json")).json(),m=new Map();
  for(const b of j.brands)for(const x of b[1])m.set(x[0],[b[0],x]);book=m}
const find=g=>{const x=book&&book.get(g);return x?line(...x):null};
// every coffee in the list for which test(brand, name) says yes
function search(score,n){if(!book)return [];const out=[];for(const [r,c] of book.values()){const s=score(r,c[1]);if(s>0)out.push([s,r,c])}return out.sort((a,b)=>b[0]-a[0]).slice(0,n).map(x=>line(x[1],x[2]))}

let worker=null,n=0,idle=0,trouble="";const waiting=new Map();
function quit(){clearTimeout(idle);if(worker)worker.terminate();worker=null;for(const ok of waiting.values())ok([]);waiting.clear()}
// a picture (ImageData) in, codes out. A failure is the same as no code: the photo still works.
function read(image,wait=8000){clearTimeout(idle);
  if(!worker){try{worker=new Worker("scan/worker.js",{type:"module"})}catch{return Promise.resolve([])}worker.onerror=e=>{trouble="start: "+(e&&e.message);quit()};
    worker.onmessage=e=>{if(e.data.error)trouble=String(e.data.error);const ok=waiting.get(e.data.id);if(ok){waiting.delete(e.data.id);ok(Array.isArray(e.data.codes)?e.data.codes.slice(0,8):[])}}}
  return new Promise(ok=>{const id=++n,t=setTimeout(()=>{trouble="slow";waiting.delete(id);ok([])},wait);waiting.set(id,x=>{clearTimeout(t);clearTimeout(idle);idle=setTimeout(quit,60000);ok(x)});worker.postMessage({id,w:image.width,h:image.height,b:image.data.buffer},[image.data.buffer])})}
root.BagCodes={error:()=>trouble,gtin,understand,have,get,open,find,search,read,ready:()=>!!book,stop:quit};
})(typeof window==="undefined"?globalThis:window);

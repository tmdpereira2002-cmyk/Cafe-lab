// Turns the words that reader/worker.js reads on a photo into a bag: roaster, name, roast, robusta, whole or ground.
// Everything happens on the device. BagReader.understand(lines, coffees) has no side effects, so tests/read-bag.test.mjs can check it.
(root=>{"use strict";
const CACHE="bica-reader-1",FILES=["worker.js","ort.min.js","ort.wasm.gz","find.onnx.gz","read.onnx.gz","chars.json"].map(f=>"reader/"+f); // same name in sw.js
const plain=t=>String(t||"").toLowerCase().replace(/ø/g,"o").replace(/ß/g,"ss").replace(/ł/g,"l").normalize("NFKD").replace(/[\u0300-\u036f]/g,"");
const flat=t=>plain(t).replace(/[^a-z0-9]+/g," ").trim(),tight=t=>flat(t).replace(/ /g,"");
// one letter read wrong is fine in a longer word
function near(a,b){if(a===b)return true;if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(i+1)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||a.slice(i)===b.slice(i+1)}

// ---------- Words on coffee bags: English, Portuguese, Dutch, and some Spanish, French, Italian and German ----------
const LEVEL={"medium-dark":"mediumdark|mediaescura|mediadark|middeldonker|mediumdonker|mediooscuro|mediofuerte|mittelkraftig",light:"light|clara|claro|licht|blonde?|chiara|helle?|legere|suave",dark:"dark|escura|escuro|donkere?|oscuro|scura|dunkle?|foncee?|intenso",medium:"medium|media|medio|moyenne|mittlere?|middel"};
const ROASTING="(?:roast(?:ed)?|torra(?:do|da)?|torrefacao|tueste|tostado|tostatura|branding|gebrande?|torrefaction|rostung)";
const FORM={whole:/wholebean|graointeiro|emgrao|helebonen|koffiebonen|engrano|granoentero|ingrani|engrains|ganzebohnen|bohnenkaffee/,ground:/groundcoffee|preground|(^|[^a-z])ground([^a-z]|$)|moido|gemalen|molido|macinato|moulu|gemahlen|snelfilter|maling|moagem/};
const GRIND=[["xfine",/extrafin|extrafijn|turkish|turks|cafeturco|turkkahve/],["coarse",/coarse|grofgemalen|grovemaling|moagemgrossa|moliendagruesa|frenchpressgrind|cafetieregrind/],["fine",/finegrind|finelyground|fijngemalen|fijnemaling|moagemfina|moidofino|moliendafina|espressomaling|espressogrind|espressoground/],["medium",/filtergrind|mediumgrind|snelfilter|filtermaling|moagemmedia|moliendamedia|filterfein/]];
const DECAF=/decaf|descaf|cafeinevrij|sincafeina|semcafeina|entkoffeiniert|entcoffeiniert|caffeinefree/;
const ROASTED=/roastedon|roastdate|dateroasted|gebrandop|branddatum|torradoem|torradoa|datadetorra|datadatorra|fechadetueste|tostadoel|tostatoil|geröstetam|gerostetam/;
const PLACES=["Ethiopia|Etiopia|Ethiopie|Ethiopië","Kenya|Quenia|Kenia","Colombia","Brazil|Brasil|Brazilie","Guatemala","Honduras","Costa Rica","Nicaragua","El Salvador","Peru","Mexico","Panama","Bolivia","Ecuador|Equador","Rwanda|Ruanda","Burundi","Uganda|Oeganda","Tanzania","Congo","Angola","Timor","India","Indonesia|Indonesie","Sumatra","Java","Vietnam|Vietna","Yemen|Jemen|Iemen","Jamaica","Cuba","Papua New Guinea|Papoea"].map(p=>p.split("|"));
const PLACE_NAMES=PLACES.map(p=>p.map(flat));
// words that say what it is, not what it is called
const COMMON=new Set("coffee cafe cafes koffie caffe kaffee kaffe cafea the de di da do e en y and of in com with ground beans bean whole roast roasted roastery roasters torrado torra moido em grao graos gemalen bonen koffiebonen molido grano ground filterkoffie snelfiltermaling snelfilter grind universal universele maling moagem pack bag peso liquido neto net weight wt netto gewicht conteudo g gr kg oz lb ml arabica robusta blend specialty especialidade speciality quality premium original new novo nieuw since desde sinds est family tradition tradicao tradicion fresh vers fresco product produto producto made best before ten minste houdbaar tot consumir antes validade lot lote batch".split(" "));
const JUNK=/@|www|https?|\.(com|nl|pt|es|de|fr)\b|^(tel|reg|fax|ean)\b|^e ?-?mai|^(lote?|batch|l)\b[^a-z]*\d|best ?before|houdbaar|consumir|validade|\bnet ?wt|\bpeso|netto|\d ?(g|gr|kg|ml|oz|lb)\b/;

const nice=t=>{t=t.replace(/ā/g,"ã").replace(/ō/g,"õ").replace(/ē/g,"ê").replace(/[*_|~^\\{}[\]<>"=@#]+/g," ").replace(/\s+/g," ").replace(/^[\s.,:;·•\-–]+|[\s.,:;·•\-–]+$/g,"");
  return /[a-zà-ÿ]/.test(t)?t:t.toLowerCase().replace(/(^|[\s&\-/.])([a-zà-ÿ])/g,(m,a,b)=>a+b.toUpperCase())};
const pct=t=>plain(t).replace(/[^a-z0-9%/&]+/g,"");

function roastOf(k){for(const [lv,ws] of Object.entries(LEVEL))if(new RegExp(`(?:${ws})(?:${ROASTING})`).test(k)||new RegExp(`(?:${ROASTING})(?:level|degree)?(?:${ws})`).test(k))return lv;return ""}
// "02-12-2026", day first; only a day in the past two years can be a roast date
function dateIn(t,now){const m=/(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})/.exec(t),n=/(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})(?!\d)/.exec(t);if(!m&&!n)return "";
  let [y,mo,d]=m?[+m[1],+m[2],+m[3]]:[+n[3]<100?2000+ +n[3]:+n[3],+n[2],+n[1]];if(mo>12&&d<=12)[mo,d]=[d,mo];const x=new Date(Date.UTC(y,mo-1,d));
  return x.getUTCMonth()===mo-1&&x.getUTCDate()===d&&x<=now&&now-x<63e9?x.toISOString().slice(0,10):""}

function understandOne(lines,coffees,now){
  const L=lines.map(l=>({...l,f:flat(l.t),k:tight(l.t),p:pct(l.t)})).filter(l=>l.f),b={roaster:"",name:"",roast:"",robusta:null,withRobusta:false,decaf:false,form:null,gsize:"",roastDate:"",notes:""},how={};
  const fact=new Set(),set=(f,v,l)=>{b[f]=v;how[f]="read";if(l)fact.add(l)};
  let whole=null,ground=null;
  for(const [i,l] of L.entries()){
    const r=roastOf(l.k);if(r&&!b.roast)set("roast",r,l);
    const g=GRIND.find(([,rx])=>rx.test(l.k));if(g&&!b.gsize){b.gsize=g[0];how.gsize="read";ground=l;fact.add(l)}
    if(FORM.ground.test(l.k)||FORM.ground.test(l.f)||l.f.split(" ").some(w=>["molido","moido"].some(x=>near(w.replace(/0/g,"o").replace(/1/g,"l"),x)))){ground=ground||l;fact.add(l)}
    if(FORM.whole.test(l.k)){whole=l;fact.add(l)}
    if(DECAF.test(l.k)){set("decaf",true);if(l.k.length<22)fact.add(l)}
    let m;if((m=/(\d{1,3})%?robusta/.exec(l.p))||(m=/robusta(\d{1,3})%/.exec(l.p))){if(+m[1]>0&&+m[1]<=100)set("robusta",+m[1],l)}
    else if((m=/(\d{2,3})%?arabi[ck]a/.exec(l.p))||(m=/arabi[ck]a(\d{2,3})%/.exec(l.p))){if(+m[1]>=20&&+m[1]<=100&&b.robusta===null)set("robusta",100-+m[1],l)} // "0%" is a cut-off "100%": skip it
    if(/robusta/.test(l.k)){b.withRobusta=true;fact.add(l)}if(/arabi[ck]a/.test(l.k)&&l.f.split(" ").length<6)fact.add(l);
    if(ROASTED.test(l.k)&&!b.roastDate){const d=dateIn(l.t,now)||(L[i+1]?dateIn(L[i+1].t,now):"");if(d)set("roastDate",d,l)}
    m=/^(?:tasting ?notes?|notes?|notas?(?: de prova| de cata)?|smaak(?:notities)?|sabor(?:es)?|aromas?)\s*[:：]\s*(.{3,})/i.exec(l.t);if(m){b.notes=nice(m[1]);fact.add(l)}
  }
  if(b.robusta!==null)b.withRobusta=b.robusta>0;
  if(whole&&!ground)set("form","whole");else if(ground&&!whole)set("form","ground"); // both on the bag: tick boxes, so the person says which
  if(b.form!=="ground")b.gsize="";
  const words=new Set(L.flatMap(l=>l.f.split(" "))),has=w=>words.has(w)||w.length>4&&[...words].some(x=>near(x,w));
  const places=PLACE_NAMES.map((ns,i)=>ns.some(n=>n.split(" ").every(w=>words.has(w)))?PLACES[i][0]:"").filter(Boolean);

  // ---------- Whose coffee is it? ----------
  const big=Math.max(...L.map(l=>l.h),1),brands=new Map();for(const c of coffees)if(c.roaster&&!brands.has(c.roaster))brands.set(c.roaster,flat(c.roaster).split(" ").filter(w=>!COMMON.has(w)));
  let brand="",best=0;const brandLines=new Set();
  for(const [name,ws] of brands){const key=ws.join("");if(key.length<3)continue;
    const hit=L.filter(l=>key.length<5?l.f.split(" ").includes(key):l.f.split(" ").some(w=>near(w,key))||l.k===key||ws.length>1&&ws.every(w=>l.f.split(" ").some(x=>near(x,w)))||key.length>7&&l.k.includes(key));
    if(!hit.length)continue;const h=Math.max(...hit.map(l=>l.h)),s=h/big+key.length/100;if(h>big*.3&&s>best){best=s;brand=name;brandLines.clear();hit.forEach(l=>brandLines.add(l))}}
  // large lines that are left are the names; lines of the same size under each other belong together
  const rest=L.filter(l=>!fact.has(l)&&!JUNK.test(plain(l.t))&&(l.k.match(/[a-z]/g)||[]).length>2&&!l.f.split(" ").every(w=>COMMON.has(w)||/^\d+$/.test(w))).sort((a,c)=>a.y-c.y),blocks=[];
  for(const l of rest){if(brandLines.has(l)){const left=l.f.split(" ").filter(w=>!brands.get(brand).some(x=>near(w,x))&&!COMMON.has(w));if(!left.length)continue;blocks.push({t:l.t.split(/\s+/).filter(w=>!brands.get(brand).some(x=>near(flat(w),x))&&!["cafes","cafe","koffie","coffee","caffe"].includes(flat(w))).join(" "),h:l.h,y:l.y});continue}
    const p=blocks.at(-1);if(p&&p.last&&!p.t.includes(" ")&&!l.t.trim().includes(" ")&&!brandLines.has(p.last)&&Math.abs(p.h-l.h)<.3*Math.max(p.h,l.h)&&l.y-p.y<1.7*Math.max(p.h,l.h)&&Math.abs(p.last.x-l.x)<3*l.h){p.t+=" "+l.t;p.y=l.y;p.last=l}else blocks.push({t:l.t,h:l.h,y:l.y,last:l})}
  const top=blocks.map(x=>({...x,t:nice(x.t)})).filter(x=>x.t.length>2&&x.h>big*.28).sort((a,c)=>c.h-a.h).slice(0,brand?1:2);
  if(brand){b.roaster=brand;how.roaster="read";if(top[0]){b.name=top[0].t;how.name="guess"}}
  else if(top.length>1){const [r,n]=top.sort((a,c)=>a.y-c.y);b.roaster=r.t;b.name=n.t;how.roaster=how.name="guess"}
  else if(top.length){b.name=top[0].t;how.name="guess"}
  b.roaster=b.roaster.slice(0,60);b.name=b.name.slice(0,90);if(places.length)b.notes=[places.join(", "),b.notes].filter(Boolean).join(". ");

  // ---------- Is it one the app already knows? ----------
  let same=[];
  if(brand){const own=new Set(brands.get(brand));
    same=coffees.filter(c=>c.roaster===brand).map(c=>{const ws=flat(c.name.replace(/\([^)]*\)/g," ").replace(/,.*$/,"")).split(" ").filter(w=>w&&!own.has(w)&&!COMMON.has(w)&&!/^espresso$/.test(w));
      return {c,n:ws.length&&ws.every(has)?ws.join("").length:0}}).filter(x=>x.n);
    const top=Math.max(0,...same.map(x=>x.n)),fits=c=>b.form===null||!!c.ground===(b.form==="ground"),dec=c=>!!c.decaf===b.decaf;
    same=same.filter(x=>x.n===top).map(x=>x.c);for(const f of [dec,fits]){const y=same.filter(f);if(y.length)same=y}same=same.slice(0,3)}
  return {bag:b,how,same,words:[...new Set(L.map(l=>nice(l.t)).filter(t=>t.length>2&&/[a-z]{2}/i.test(t)))].slice(0,14)}}

// Two bags next to each other: split where no line of text crosses, if both sides have enough to read
function sides(lines){const s=lines.map(l=>({l,a:l.x-l.t.length*l.h*.2,b:l.x+l.t.length*l.h*.2})).sort((p,q)=>p.l.x-q.l.x);let cut=0,gap=0;
  for(let i=3;i<=s.length-3;i++){const g=Math.min(...s.slice(i).map(x=>x.a))-Math.max(...s.slice(0,i).map(x=>x.b));if(g>gap){gap=g;cut=i}}
  const by=xs=>xs.map(x=>x.l).sort((p,q)=>p.y-q.y);return cut?[by(s.slice(0,cut)),by(s.slice(cut))]:[lines]}
const understand=(lines,coffees,now=Date.now())=>sides(lines).map(x=>understandOne(x,coffees,now)).filter(r=>r.words.length);

// ---------- The reader itself: about 13 MB, fetched once and then kept for use without internet ----------
const native=()=>!!(root.Capacitor&&root.Capacitor.isNativePlatform&&root.Capacitor.isNativePlatform()); // the iPhone app has the files inside
async function have(){if(native())return true;try{const c=await caches.open(CACHE);return (await Promise.all(FILES.map(f=>c.match(f)))).every(Boolean)}catch{return false}}
let getting=null;
const get=()=>getting||=(async()=>{if(await have())return;const c=await caches.open(CACHE);await c.addAll(FILES)})().finally(()=>{getting=null});
let worker=null,n=0,idle=0;const waiting=new Map();
function quit(why){clearTimeout(idle);if(worker)worker.terminate();worker=null;for(const w of waiting.values())w.no(new Error(why));waiting.clear()}
function read(jpeg){clearTimeout(idle);
  if(!worker){try{worker=new Worker("reader/worker.js",{type:"module"})}catch{return Promise.reject(new Error("reader-start"))}
    worker.onerror=()=>quit("reader-start");worker.onmessage=e=>{const w=waiting.get(e.data.id);if(!w)return;waiting.delete(e.data.id);if(e.data.error)w.no(new Error(e.data.error));else w.ok(e.data);
      clearTimeout(idle);idle=setTimeout(()=>quit("idle"),60000)}} // give the memory back
  return new Promise((ok,no)=>{const id=++n,t=setTimeout(()=>quit("reader-slow"),90000),end=f=>v=>{clearTimeout(t);f(v)};waiting.set(id,{ok:end(ok),no:end(no)});worker.postMessage({id,photo:jpeg})})}
root.BagReader={understand,have,get,read,stop:()=>quit("stopped"),CACHE,FILES};
})(typeof window==="undefined"?globalThis:window);

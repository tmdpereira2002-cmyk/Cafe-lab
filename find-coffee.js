// Find your coffee. Typing searches the coffees inside the app, so it works without internet. With internet (and an
// account) a photo or a web search asks our own Cloud Function (functions/), which asks Claude: no key in the app.
// What comes back is only a suggestion: it is cleaned, shown to be checked, and saved as a normal bag, which is all
// the dial-in needs. When the photo can't be sent (no internet, no account, limit reached, a failure), read-bag.js reads
// the words on the bag on the device itself. Loaded after app.js and read-bag.js.
(()=>{
if(window.cafeLabReady!==true)return; // app.js did not start: rescue.js takes over
const CFG=isObj(window.CAFE_FIND)?window.CAFE_FIND:{},out=$("fcOut"),box=$("fcQ");
const canAsk=()=>CFG.on===true&&!!CFG.url,online=()=>navigator.onLine!==false;
const ROASTS=["light","medium","medium-dark","dark"],CAP={light:"Light",medium:"Medium","medium-dark":"Medium-dark",dark:"Dark"};
let items=[],goal=null,picked=null,back=null,busy=null,again=null,shot=""; // shot: the last photo, only in memory. goal: the coffee list on a brew page that asked for a photo; picked: what that photo chose; back: the same for someone who went to the Beans page to look; again: what to do after the first-time question

// ---------- Search inside the app ----------
const flat=t=>String(t||"").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const SKIP=new Set(["coffee","cafe","koffie","caffe","the","de","of"]);
// one typing mistake is fine in a longer word
function near(a,b){if(a.length<5||Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;
  const r=(x,y)=>a.slice(i+x)===b.slice(i+y);return r(1,1)||r(1,0)||r(0,1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&r(2,2))}
function local(q){const all=flat(q).split(" ").filter(Boolean),ws=all.filter(w=>!SKIP.has(w)),need=ws.length?ws:all;if(!need.length||flat(q).length<2)return [];
  const score=(r,n)=>{const hay=flat(`${r||""} ${n}`),hw=hay.split(" ");
    let s=0;for(const w of need){const x=hw.includes(w)?3:hw.some(h=>h.startsWith(w))?2:hay.includes(w)?1.5:hw.some(h=>near(w,h))?1:0;if(!x)return 0;s+=x}return s-hw.length*.02};
  const own=known().map(b=>({b,s:score(b.roaster,b.name)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,6).map(x=>x.b),got=new Set(own.map(b=>flat(title(b))));
  // few coffees of our own fit: also look through the names in the barcode list
  if(own.length<3&&need.join("").length>3)for(const e of BagCodes.search(score,12)){const b=fromCode(e).b,k=flat(title(b));if(own.length<6&&!got.has(k)){got.add(k);b.brief=true;own.push(b)}}
  return own}

// ---------- The shared coffee list ----------
// Coffees that someone found online and kept (functions/find.js): facts from a source page, never who found them. A copy
// stays on the device, so it works without internet and makes most online searches unnecessary.
let pool={got:0,at:0,list:{}};
const idOk=k=>/^[0-9a-f]{24}$/.test(k),timeOk=n=>Number.isSafeInteger(n)&&n>0;
function poolIn(xs){for(const x of Array.isArray(xs)?xs:[]){if(!isObj(x)||typeof x.id!=="string"||!idOk(x.id))continue;
  const b=x.gone===true?null:toItem(x);if(b&&b.source&&b.roaster&&b.name){b.id="s"+x.id;b.sure=b.shared=true;delete b.share;pool.list[x.id]={raw:x,b}}else delete pool.list[x.id]}}
function poolLoad(){try{const p=scrub(JSON.parse(localStorage.getItem("fcShared")||"{}"));if(isObj(p)&&Array.isArray(p.list)){pool={got:timeOk(p.got)?p.got:0,at:timeOk(p.at)?p.at:0,list:{}};poolIn(p.list)}}catch{/* damaged: it comes back by itself */}}
let asking=false;
// Only for people with an account: a guest's device contacts no server of ours, so nobody even sees its internet address.
async function poolGet(){if(!who||asking||!canAsk()||!online()||Math.abs(Date.now()-pool.got)<864e5)return;asking=true;
  try{const j=await post({list:pool.at},null,AbortSignal.timeout?AbortSignal.timeout(20000):undefined),x=scrub(j.result);if(!isObj(x)||!Array.isArray(x.coffees)||!timeOk(x.at))return;poolIn(x.coffees);pool.at=x.at;pool.got=Date.now();
    localStorage.setItem("fcShared",JSON.stringify({got:pool.got,at:pool.at,list:Object.values(pool.list).map(e=>e.raw)}))}
  catch{/* next time */}finally{asking=false}}
// everything this device can recognise by itself: your own coffees first, then the app's, then the shared list
function known(){const ids=new Set(),names=new Set(),key=b=>`${flat(title(b))}|${!!b.ground}`;
  const app=[...beans.filter(b=>b.id!=="mybeans"),...GROUND,...LIBRARY].filter(b=>!ids.has(b.id)&&ids.add(b.id)&&names.add(key(b)));
  return [...app,...Object.values(pool.list).filter(e=>!names.has(key(e.b))).map(e=>({...e.b}))]}

// ---------- Cards ----------
const title=fullName;
const formOf=b=>b.ground?(hasKey(PACKS,b.gsize)?b.gsize:"ground"):b.form===null?"":"whole";
function facts(b){const xs=[];if(b.roast)xs.push(hasKey(CAP,b.roast)?`${CAP[b.roast]} roast`:b.roast);else xs.push("Roast not known");
  if(b.robusta===0)xs.push("100% arabica");else if(typeof b.robusta==="number")xs.push(`${b.robusta}% robusta`);else if(b.withRobusta)xs.push("Some robusta");
  if(b.decaf)xs.push("decaf");xs.push(b.ground?"Already ground":b.form===null?"":"Whole beans");
  return xs.filter(Boolean).map(x=>`<span>${escH(x)}</span>`).join(" · ")}
const opts=(xs,v)=>xs.map(([k,t])=>`<option value="${k}"${k===v?" selected":""}>${t}</option>`).join("");
const HELP={roast:"Not on the bag? Look at the beans: light brown is light, dark and shiny is dark. Not sure is fine too.",robusta:"Often not on the bag. 100% arabica means 0. Leave it empty if you don't know.",form:"Whole beans still need a grinder. Ground coffee: fine is like fine sand, medium like table salt, coarse like sea salt."};
function edit(b){const ask=!b.brief&&(b.how||!b.roast||b.form===null),how=b.how||{};
  const tip=(f,k=f)=>!b.how?"":how[k]==="read"?`<small class="fcRead">Read from the bag</small>`:how[k]==="code"?`<small class="fcRead">From the barcode</small>`:how[k]==="guess"?`<small class="fcGuess">My guess, please check</small>`:HELP[f]?`<small>${HELP[f]}</small>`:"";
  return `<details${ask?" open":""}><summary>Check the details</summary>
  ${ask?`<p class="hint">Fill in what you can read on the bag. Leave the rest.</p>`:""}
  <div class="grid"><label class="field"><span>Roaster</span><input data-f="roaster" maxlength="60" value="${escH(b.roaster)}">${tip("roaster")}</label><label class="field"><span>Blend name</span><input data-f="name" maxlength="90" value="${escH(b.name)}">${tip("name")}</label>
  <label class="field"><span>Roast</span><select data-f="roast">${opts([["","Not sure"],...ROASTS.map(r=>[r,CAP[r]])],b.roast||"")}</select>${tip("roast")}</label>
  <label class="field"><span>Robusta %</span><input data-f="robusta" inputmode="numeric" placeholder="unknown" class="num" value="${typeof b.robusta==="number"?b.robusta:""}">${tip("robusta")}</label>
  <label class="field"><span>Whole or ground?</span><select data-f="form">${opts([["","Not sure"],["whole","Whole beans"],["ground","Ground, size not known"],...PACK_ORDER.map(p=>[p,`Ground: ${PACKS[p].name.toLowerCase()}`])],formOf(b))}</select>${tip("form")}</label>
  ${b.how?`<label class="field"><span>Roast date</span><input data-f="roastDate" type="date" value="${escH(b.roastDate)}">${tip("roastDate")}</label>`:""}</div>
  ${b.words&&b.words.length?`<p class="hint">Is the name wrong? Tap the right words:</p><div class="kchips fcWords">${b.words.map(w=>`<button type="button" class="kchip" data-word="${escH(w)}">${escH(w)}</button>`).join("")}</div>`:""}</details>`}
// chosen for a brew: one clear button
const card=(b,i)=>`<div class="fcCard" data-i="${i}"><b>${escH(title(b))}</b><span class="hint">${facts(b)}</span>${b.notes?`<span class="hint">${escH(b.notes)}</span>`:""}
  ${b.ai&&b.source?`<span class="hint">Source: <a href="${escH(b.source)}" target="_blank" rel="noopener noreferrer">${escH(new URL(b.source).hostname.replace(/^www\./,""))}</a></span>`:""}
  ${b.ai&&!b.sure?`<span class="hint">Not certain this is the right one.</span>`:""}${b.ai?edit(b):""}
  <div class="row">${goal?`<button type="button" data-fc="have">Brew with this one</button>`:`<button type="button" data-fc="have">I have this</button><button type="button" class="ghost" data-fc="past">I had it before</button>`}</div></div>`;
const more=q=>`<div class="row">${canAsk()&&online()&&q?`<button type="button" class="ghost" data-fc="web">Search online</button>`:""}<button type="button" class="linkBtn" data-fc="self">Describe it yourself</button></div>`;
// sure: the one coffee that this surely is. For a brew it is chosen straight away, without another question.
function draw(html,sure){out.innerHTML=html;if(goal){if(sure)take(sure);else openSheet()}}
// one of these is meant: your own bag when you have it, otherwise the only one
const only=xs=>{const own=xs.filter(x=>beans.some(b=>b.id===x.id));return own.length===1?own[0]:xs.length===1?xs[0]:null};
const link=navigator.connection;let has=false; // the photo reader is on this device
function hint(){$("fcHint").textContent=online()?"Type the name, scan the barcode, or take a photo of the front of the bag.":has?"No internet: type the name, or take a photo. Your phone reads the bag itself.":"No internet: you can still search by name. Reading photos needs internet the first time.";
  $("fcGet").hidden=has||!online()}
const checkReader=()=>BagReader.have().then(x=>{has=x;hint()});
function typed(){stop();fromPhoto=false;into="";const q=box.value.trim();if(q.length<2){items=[];draw("");return}
  items=local(q);draw((items.length?items.map(card).join("")+(items.some(b=>b.off)?CREDIT:""):`<p class="hint">That one isn't in the app yet.</p>`)+more(q))}

// ---------- Search online ----------
const SAY={"day-limit":"That was your last online search for today. Tomorrow you can search again.","busy-today":"Online search is very busy today. Tomorrow it works again. Searching by name inside the app still works.","month-limit":"Online search has reached its limit for this month. Searching by name inside the app still works.",
  "bad-photo":"That photo can't be used. Try another one.",offline:"No internet: you can still search by name. Photos work again when you are online.",none:"No coffee found. Try a sharper photo of the front of the bag, or type the full name.",
  blank:"I can't read any words on this photo. Try again closer to the bag, with more light and no shine.",old:"This phone can't read photos by itself. Update your browser, or describe the coffee yourself.",first:"Reading photos needs internet the first time, for a download of 13 MB. After that it works without."};
const problem=(m,btn="",code="")=>draw(`<p role="alert">${m}</p>${code?`<p class="hint"><span>Code:</span> <span class="num">${escH(code)}</span></p>`:""}<div class="row">${btn}<button type="button" class="linkBtn" data-fc="self">Describe it yourself</button></div>`);
function stop(){if(busy){busy.abort();busy=null}}
function consent(go,photo=false){again=go;draw(`<div class="fcCard"><b>Before the first online search</b><p>Your photo or search text goes to Claude, an AI service made by Anthropic, to find the coffee. Your name and email are not sent. Photograph only the bag, not people.</p><p class="hint">AI can make mistakes, so check the result. For people aged 18 and over. <a href="privacy.html">Privacy</a></p><div class="row"><button type="button" data-fc="ok">Agree and search</button>${photo?`<button type="button" class="ghost" data-fc="here">No, read it on this device</button>`:`<button type="button" class="ghost" data-fc="no">Not now</button>`}</div></div>`)}
// ---------- Read the photo on this device ----------
// note: why the online search did not do it
// first: before an online search. Only a coffee the app surely knows is shown; otherwise the search goes on online.
let seen={photo:"",lines:null}; // one photo is read only once
const exact=x=>x.learned||x.same.length>0&&x.same.every(c=>(x.bag.form===null||!!c.ground===(x.bag.form==="ground"))&&!!c.decaf===x.bag.decaf);
async function readHere(note="",code="",first=false){stop();const me=busy=new AbortController(),mine=()=>busy===me;
  const why=note?`<p role="status">${note}</p>${code?`<p class="hint"><span>Code:</span> <span class="num">${escH(code)}</span></p>`:""}`:"";
  const wait=t=>draw(`${why}<p class="fcBusy" role="status">${t}</p><div class="row"><button type="button" class="ghost" data-fc="stop">Cancel</button></div>`);
  const slow=first?setTimeout(()=>{if(mine())sendPhoto()},20000):0;
  const fail=t=>first?sendPhoto():draw(`${why}<p role="alert">${t}</p><div class="row"><button type="button" data-fc="shoot">Take another photo</button><button type="button" class="linkBtn" data-fc="self">Describe it yourself</button></div>`);
  try{if(!has){if(!online()){fail(SAY.first);return}wait("Getting the photo reader (13 MB, only once)…");try{await BagReader.get()}catch{if(mine())fail(SAY.first);return}has=true;hint();if(!mine())return}
    wait("Reading the words on the bag on this device…");
    const photo=shot;if(seen.photo!==photo||!seen.lines){const bytes=Uint8Array.from(atob(photo),c=>c.charCodeAt(0)),r=await BagReader.read(bytes.buffer);if(!mine())return;seen={photo,lines:scrub(r.lines)}}
    const bags=BagReader.understand(seen.lines,known());reads=bags.map(x=>x.bag.name?flat(title(x.bag)):"");for(const x of bags)learned(x);
    if(first){if(!bags.length||!bags.every(exact)){sendPhoto();return}
      items=bags.flatMap(x=>x.same);draw(`<p class="hint">Your phone knows this one, so no online search was needed.</p>${items.map(card).join("")}<div class="row"><button type="button" class="ghost" data-fc="more">Not this one? Search online</button><button type="button" class="ghost" data-fc="shoot">Take another photo</button></div>`,bags.length===1&&only(items));return}
    items=[];let html="";for(const x of bags){const from=items.length;items.push(...x.same);
      if(items.length>from)html+=`<p class="hint">This looks like one the app already knows:</p>`+items.slice(from).map((b,i)=>card(b,from+i)).join("")+`<p class="hint">Is it a different one? This is what I read:</p>`;
      const b={...x.bag,ai:true,sure:true,source:"",ground:x.bag.form==="ground",how:x.how,words:x.words};if(!b.gsize)delete b.gsize;if(b.ground)b.how.form="read";items.push(b);html+=card(b,items.length-1)}
    if(!items.length){fail(SAY.blank);return}
    draw(`${why}<p class="hint">Read from your photo, on this device. The photo was not sent anywhere for this.</p>${html}<div class="row">${canAsk()&&online()&&!note?`<button type="button" class="ghost" data-fc="more">Look it up online too</button>`:""}<button type="button" class="ghost" data-fc="shoot">Take another photo</button></div>`,!note&&bags.length===1&&exact(bags[0])&&only(bags[0].same))}
  catch(e){if(mine())fail(e&&e.message==="reader-start"?SAY.old:SAY.blank)}
  finally{clearTimeout(slow);if(busy===me)busy=null}}
// A new photo: this device looks first, because a coffee it knows needs no paid search. Then online if that can work right
// away, otherwise on this device only. Nothing is sent before the person agrees.
async function gotPhoto(photo){stop();shot=photo;reads=[];fromPhoto=true;into="";if(BagCodes.ready()&&await codeOnPhoto(photo))return;
  if(!canAsk()||!online()||!who||has){readHere("","",canAsk()&&online()&&!!who);return}
  sendPhoto();if(!(link&&(link.saveData||link.type==="cellular")))BagReader.get().then(checkReader,()=>{})} // so the next photo can be read here
const sendPhoto=()=>ask(async()=>({photo:shot}),"Reading your photo…",true);

// ---------- What comes back ----------
const told=b=>JSON.stringify([b.roaster,b.name,b.roast,b.robusta,b.form,b.gsize||""]);
// kept as it was found: the facts may join the shared list. Corrected by hand: they stay on this device.
async function share(b){if(!b.share||told(b)!==b.was||!canAsk()||!online())return;const id=b.share;b.share="";
  try{await ensureDB();const tok=await window.cafeSync.token();if(tok)await post({keep:id},tok)}catch{/* an extra, never in the way */}}
async function post(data,tok,signal){const r=await fetch(CFG.url,{method:"POST",headers:{"Content-Type":"application/json",...(tok?{Authorization:`Bearer ${tok}`}:{})},body:JSON.stringify({data}),signal,referrerPolicy:"no-referrer"}),j=await r.json();
  if(!isObj(j))throw new Error("no-answer");if(isObj(j.error)){const x=new Error(j.error.message),w=isObj(j.error.details)?j.error.details.why:"";x.why=typeof w==="string"&&/^[a-z0-9-]{1,30}$/.test(w)?w:`server-${r.status}`;throw x}return j}
// only clean, known fields; anything unknown stays empty so the dial-in makes no change for it
// A source must be an https address the browser can read: an odd one (such as https://[x) would stop the whole list from showing.
const srcLink=u=>{u=safeUrl(u);try{return u&&new URL(u).hostname?u:""}catch{return ""}};
function toItem(c){if(!isObj(c))return null;const s=(v,n)=>typeof v==="string"?v.slice(0,n):"",form=c.form==="whole"||c.form==="ground"?c.form:null;
  const b={ai:true,roaster:s(c.roaster,60),name:s(c.name,90),roast:ROASTS.includes(c.roast)?c.roast:"",robusta:typeof c.robusta==="number"&&c.robusta>=0&&c.robusta<=100?c.robusta:null,
    withRobusta:c.withRobusta===true,decaf:c.decaf===true,form,ground:form==="ground",notes:[s(c.origin,120),s(c.notes,200)].filter(Boolean).join(". "),source:srcLink(c.source),sure:c.sure===true};
  if(typeof c.share==="string"&&idOk(c.share))b.share=c.share;if(b.ground&&hasKey(PACKS,c.grind))b.gsize=c.grind;b.was=told(b);return b.name||b.roaster?b:null}
// internet, the one-time agreement and an account come first, so nobody takes a photo for nothing
function allowed(go,photo=false){if(!online()){problem(SAY.offline);return false}if(!setup.aiOk){consent(go,photo);return false}
  if(!who){problem("Online search needs a free account, so nobody can misuse it.",`<button type="button" data-fc="sign">Sign in</button>`);return false}return true}
async function ask(what,wait,photo=false){if(!allowed(()=>ask(what,wait,photo),photo))return;
  stop();const me=busy=new AbortController(),t=setTimeout(()=>me.abort(),170000);
  draw(`<p class="fcBusy" role="status">${wait}</p><p class="hint">This can take up to a minute.</p><div class="row">${photo?`<button type="button" class="ghost" data-fc="here">Read it on this device instead</button>`:""}<button type="button" class="ghost" data-fc="stop">Cancel</button></div>`);
  try{const body=await what();await ensureDB();const tok=await window.cafeSync.token();if(!tok)throw new Error("sign-in");
    const j=await post({...body,lang:setup.lang||"en"},tok,me.signal);
    const found=scrub(isObj(j.result)&&Array.isArray(j.result.coffees)?j.result.coffees.slice(0,6):[]);if(busy!==me)return;
    items=found.map(toItem).filter(Boolean);
    if(photo&&items.length>1)code=null;if(!items.length){if(photo)readHere("The online search didn't find this coffee.");else problem(SAY.none);return}
    draw(`<p class="hint">Found with AI. Check it against your bag.</p>${items.some(b=>b.share)?`<p class="hint">If you keep it, these facts help the next person too. Never your photo or who you are.</p>`:""}`+items.map(card).join("")+(items.length>1&&!goal?`<button type="button" class="ghost" data-fc="all">Add them all to my coffees</button>`:""))}
  catch(e){if(busy!==me)return;const m=e&&e.message;
    if(m==="sign-in")problem("Online search needs a free account, so nobody can misuse it.",`<button type="button" data-fc="sign">Sign in</button>`);
    else if(m==="unverified")problem("Confirm your email first: tap the link we sent you, then try again.",`<button type="button" class="ghost" data-fc="mail">Send the link again</button>`);
    else if(hasKey(SAY,m)&&(!photo||m==="bad-photo"))problem(SAY[m]);
    else if(photo)readHere(hasKey(SAY,m)&&m!=="offline"?SAY[m]:m==="offline"||!online()?"":"Online search doesn't work right now.",hasKey(SAY,m)||!online()?"":e&&e.why||(me.signal.aborted?"too-slow":"no-connection"));
    else problem("Online search doesn't work right now. Try again later.","",e&&e.why||(me.signal.aborted?"too-slow":"no-connection"))}
  finally{clearTimeout(t);if(busy===me)busy=null}}
// The photo is made smaller on the device. Drawing it again also removes hidden data, such as where it was taken.
function jpeg(src,w,h){const f=Math.min(1,2000/Math.max(w,h)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(w*f));c.height=Math.max(1,Math.round(h*f));
  const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(src,0,0,c.width,c.height);return c.toDataURL("image/jpeg",.84).split(",")[1]}
async function shrink(file){const url=URL.createObjectURL(file);
  try{const img=new Image();img.src=url;await img.decode();return jpeg(img,img.naturalWidth,img.naturalHeight)}
  catch{throw new Error("bad-photo")}finally{URL.revokeObjectURL(url)}}

// ---------- Barcodes and QR codes (scan.js) ----------
// Free and without internet. The order: a bag you scanned before, then the barcode list, then a photo of the front.
// A link in a QR code is only read for a product number or a coffee name. It is never opened.
let code=null,into="",fromPhoto=false,reads=[]; // code: a new barcode, waiting for the bag it belongs to. into: the bag that is being looked up later. reads: how the reader read the names on the last photo
const CREDIT=`<p class="hint">Contains information from <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener noreferrer">Open Food Facts</a>, made available under the <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">Open Database License</a>.</p>`;
const codesGet=()=>{if(online()&&!BagCodes.ready())BagCodes.get().catch(()=>{/* the photo still works */})};
const asLines=xs=>xs.filter(Boolean).map((t,i)=>({t,x:0,y:i*90,h:60}));
// a line from the barcode list as a card, with the coffees of the app that it may be
function fromCode(e,look=false){const r=BagReader.understand(asLines([e.roaster,e.name]),look?known():[])[0]||{bag:{},same:[]},x=r.bag;
  const cut=e.roaster?e.name.replace(new RegExp(`^${e.roaster.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}[\\s,:-]+`,"i"),""):e.name,form=e.form||x.form||null;
  const how={roaster:"code",name:"code"};if(x.roast)how.roast="code";if(typeof x.robusta==="number")how.robusta="code";if(form)how.form="code";
  const b={ai:true,off:true,sure:true,source:"",roaster:e.roaster,name:cut||e.name,roast:x.roast||"",robusta:x.robusta??null,withRobusta:!!x.withRobusta,decaf:e.decaf||!!x.decaf,form,ground:form==="ground",notes:x.notes||"",code:e.gtin,how};
  if(b.ground&&x.gsize)b.gsize=x.gsize;return {b,same:r.same,bag:{form,decaf:b.decaf}}}
// what this phone can say about a barcode, or null
function knows(g){const own=beans.find(b=>(b.codes||[]).includes(g));if(own)return {own};const e=BagCodes.find(g);return e?fromCode(e,true):null}
function gotCode(g,asked=false){stop();fromPhoto=false;into="";const x=knows(g);
  if(!x){code={g,at:Date.now()};items=[];draw(`<p role="status">This barcode is new to me. Take a photo of the front of the bag, or type the name. Next time I'll know it.</p><div class="row"><button type="button" data-fc="shoot">Take a photo</button></div>`);return}
  code={g,at:Date.now(),known:true};
  if(x.own){items=[x.own];draw(`<p class="hint">You have had this one before.</p>${card(x.own,0)}<div class="row" data-i="0"><button type="button" class="linkBtn" data-fc="wrong" data-code="${escH(g)}">Not this one?</button></div>`,!asked&&x.own);return}
  items=[...x.same,x.b];box.value=title(x.b).slice(0,box.maxLength>0?box.maxLength:100);
  draw((x.same.length?`<p class="hint">Your phone knows this one, so no online search was needed.</p>${x.same.map(card).join("")}<p class="hint">Is it a different one? This is what the barcode says:</p>`:`<p class="hint">Found by its barcode. No online search was needed.</p>`)
    +card(x.b,items.length-1)+CREDIT+`<div class="row">${canAsk()&&online()?`<button type="button" class="ghost" data-fc="web">Look it up online too</button>`:""}<button type="button" class="ghost" data-fc="shoot">Take a photo of the front</button></div>`,!asked&&(x.same.length?exact(x)&&only(x.same):x.b))}
// a QR code helps when it names a coffee that this phone knows, or when its link is a product page
function gotQr(q){const r=BagReader.understand(asLines([q.site.join(" "),q.words.join(" ")]),known())[0];
  if(r&&r.same.length){stop();fromPhoto=false;items=r.same;box.value="";draw(`<p class="hint">Your phone knows this one, so no online search was needed.</p>${items.map(card).join("")}<div class="row"><button type="button" class="ghost" data-fc="shoot">Take another photo</button></div>`,exact(r)&&only(items));return true}
  if(q.product&&q.words.length){box.value=[...new Set([...q.site,...q.words])].join(" ").slice(0,100);typed();return true}return false}
function pixels(src,w,h,max){const f=Math.min(1,max/Math.max(w,h)),c=document.createElement("canvas");c.width=Math.round(w*f);c.height=Math.round(h*f);const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(src,0,0,c.width,c.height);return x.getImageData(0,0,c.width,c.height)}
// a barcode in a photo: enough when it is in the list; otherwise it is remembered with the bag
async function codeOnPhoto(photo){const me=busy=new AbortController();draw(`<p class="fcBusy" role="status">Reading your photo…</p>`);
  try{const img=new Image();img.src="data:image/jpeg;base64,"+photo;await img.decode();const gs=[...new Set((await BagCodes.read(pixels(img,img.naturalWidth,img.naturalHeight,2000),4000)).map(BagCodes.understand).filter(x=>x&&x.gtin).map(x=>x.gtin))];
    if(busy!==me)return true;if(gs.length!==1)return false;if(knows(gs[0])){gotCode(gs[0]);return true}code={g:gs[0],at:Date.now()};return false}
  catch{return busy!==me}finally{if(busy===me)busy=null}}
// looks for a code while the camera is open
async function watch(me){const told=new Set();while(me===opening&&stream){
  if(BagCodes.ready()&&video.videoWidth){for(const c of await BagCodes.read(pixels(video,video.videoWidth,video.videoHeight,1280))){if(me!==opening)return;const u=BagCodes.understand(c);if(!u||told.has(c.text))continue;told.add(c.text);
      if(u.gtin){if(code&&code.g===u.gtin)continue;if(knows(u.gtin)){done();gotCode(u.gtin);return}code={g:u.gtin,at:Date.now()};$("camTip").textContent="New barcode. Now photograph the front of the bag, and next time I'll know it."}
      else{if(gotQr(u)){done();return}$("camTip").textContent="This QR code doesn't say which coffee it is. Photograph the front of the bag."}}}
  await new Promise(ok=>setTimeout(ok,300))}}
const done=()=>{camClose();try{navigator.vibrate&&navigator.vibrate(40)}catch{/* no matter */}};
// ---------- A photo where you choose the coffee for a brew ----------
// The answer comes in a small window over the brew page, so nobody loses their place. A coffee that this phone surely knows is
// chosen straight away; anything else takes one tap. "Not this one?" takes it back, and shows the other possibilities.
const sheet=document.createElement("dialog");sheet.id="bagDlg";sheet.setAttribute("aria-labelledby","bagTitle");let byHand=-1;
sheet.innerHTML=`<div class="camTop"><h2 id="bagTitle">Photo of your coffee</h2><button type="button" class="close" id="bagClose" aria-label="Close"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div id="bagBox"></div>`;
document.body.append(sheet);
function openSheet(){if(sheet.open)return;$("bagBox").append(out);try{sheet.showModal()}catch{sheet.setAttribute("open","")}}
// the results go back to the Beans page
function leave(){stop();goal=null;items=[];out.replaceChildren();later.before(out)}
function shut(){leave();if(sheet.open)sheet.close()}
sheet.addEventListener("close",()=>{if(out.parentNode===$("bagBox"))leave()});$("bagClose").onclick=shut;sheet.addEventListener("click",e=>{if(e.target===sheet)shut()});
function bagPhoto(sel){goal={sel,k:sel==="bean"?"espresso":sm};code=null;reads=[];items=[];out.replaceChildren();camera()}
window.UIKIT_PHOTO=s=>bagPhoto(s.id);
document.addEventListener("click",e=>{const t=e.target.closest("[data-bagphoto]");if(t){e.preventDefault();bagPhoto(t.dataset.bagphoto)}else if(e.target.closest("[data-notthis]")){e.preventDefault();notThis()}});
function take(b){const g=goal,all=JSON.stringify(beans),was={bean:$(g.sel).value,ground:setup.ground},back={nodes:[...out.childNodes],items,reads,code,fromPhoto};
  const id=keep(b,false),old=JSON.parse(all).find(x=>x.id===id)||null;
  picked={g,id,old,was,back,off:!!b.off,own:!!(back.code&&old&&(old.codes||[]).includes(back.code.g))};shut();choose(g,id);if(g.sel!=="bean")toast(old&&!old.archived?"Chosen from your bags":"Added to your bags and chosen")}
function choose(g,id){const b=beans.find(x=>x.id===id);if(!b)return;
  if(g.sel==="bean"){back=null;box.value="";items=[];draw("");if(page!=="log")show("log");$("bean").value=id;$("bean").dispatchEvent(new Event("change",{bubbles:true}))}
  else if(page==="recipe"&&sm===g.k&&$("sBean")){keepFields();setup.ground=b.ground?"pre":"whole";if(String(mset(sm).bean||"")!==String(id)){mset(sm).bean=id;dialBag(sm)}saveSetup();renderRecipe()}
  else brewWith(g.k,id);
  paintPicked();setTimeout(()=>{const el=$(g.sel);if(el&&!document.querySelector("dialog[open]"))goTo(el.closest("details,label"))},150)} // the page can grow above the choice, so show it
function paintPicked(){for(const el of document.querySelectorAll("[data-picked]")){const s=$(el.dataset.picked),on=picked&&s&&picked.g.sel===s.id&&(s.id==="bean"||picked.g.k===sm)&&s.value===String(picked.id);
  el.innerHTML=on?`<span class="hint">Chosen from your photo.</span> <button type="button" class="linkBtn" data-notthis>Not this one?</button>${picked.off?CREDIT:""}`:""}}
const _rr=renderRecipe;renderRecipe=function(){_rr();paintPicked()};
document.addEventListener("change",e=>{if(e.target.id==="bean"||e.target.id==="sBean")setTimeout(paintPicked)},true);
function notThis(){const p=picked;picked=null;if(!p)return;const i=beans.findIndex(x=>x.id===p.id),used=shots.some(s=>s.bean==p.id);
  // a bag that this photo added goes away again, unless a cup was already logged with it
  if(i>=0){if(p.old)beans[i]={...p.old,upd:Date.now()};else if(!used)beans.splice(i,1)}
  if(p.own&&i>=0){const x=beans[i];x.codes=(x.codes||[]).filter(c=>c!==p.back.code.g)}
  save();fillBeans();
  if(p.g.sel==="bean"){if([...$("bean").options].some(o=>o.value===p.was.bean)){$("bean").value=p.was.bean;$("bean").dispatchEvent(new Event("change",{bubbles:true}))}}
  else{setup.ground=p.was.ground;mset(sm).bean=p.was.bean;dialBag(sm);saveSetup();renderRecipe()}
  paintPicked();goal=p.g;if(p.own){gotCode(p.back.code.g,true);return}
  ({items,reads,code,fromPhoto}=p.back);out.replaceChildren(...p.back.nodes);openSheet()}
// typed in by hand after a photo that didn't work: straight back to the brew with it
$("addBean").addEventListener("click",()=>{if(back&&byHand>=0&&beans.length>byHand){const g=back;byHand=-1;choose(g,beans[beans.length-1].id)}});
const _sh=show;show=function(k,how){if(k!=="beans"){back=null;byHand=-1}_sh(k,how)};
// ---------- What this phone learned from your corrections ----------
function alike(a,b){const x=a.split(" "),y=b.split(" "),hit=(p,q)=>p.filter(w=>q.some(v=>v===w||near(w,v))).length;return hit(x,y)+hit(y,x)>=.8*(x.length+y.length)}
function learned(x){if(!x.bag.name)return;const k=flat(title(x.bag)),b=beans.find(b=>(b.reads||[]).some(r=>alike(r,k)));if(b){x.same=[b];x.learned=true}}
// ---------- Saved without internet: look it up when there is internet again ----------
const later=document.createElement("div");later.id="fcLater";out.after(later); // below the results: what appears by itself must never move a button that someone is about to tap
function waiting(){const b=online()&&canAsk()?beans.find(x=>x.later===true):null;later.innerHTML=b?`<div class="fcCard"><span class="hint">You saved this one without internet. Look up the rest?</span><b>${escH(title(b))}</b><div class="row"><button type="button" class="ghost" data-later="${escH(b.id)}">Look it up now</button><button type="button" class="linkBtn" data-later="${escH(b.id)}" data-no>No need</button></div></div>`:""}

// ---------- Camera inside the app ----------
// The picture stays on the device until the shutter is tapped. The camera stops as soon as this window closes or the app goes to the background.
const cam=document.createElement("dialog");cam.id="camDlg";cam.setAttribute("aria-labelledby","camTitle");
cam.innerHTML=`<div class="camTop"><h2 id="camTitle">Photo of your coffee</h2><button type="button" class="close" id="camClose" aria-label="Close"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
  <div class="camView"><video id="camVideo" playsinline muted autoplay aria-label="Camera picture"></video><i id="camRing" hidden></i><p id="camSay" role="status"></p><button type="button" id="camLens" hidden>Other lens</button></div>
  <p class="hint" id="camTip">Show the barcode, or fill the picture with the front of the bag and take a photo. Tap the picture to focus.</p>
  <button type="button" id="camShot" aria-label="Take the photo" disabled><span></span></button>
  <div class="camMore"><button type="button" class="linkBtn" id="camFile">Choose a photo you already have</button><button type="button" class="linkBtn" id="camOwn">Use the phone's own camera</button></div><input type="file" id="camSnap" accept="image/*" capture="environment" hidden>`;
document.body.append(cam);
const video=$("camVideo");let stream=null,opening=0;
const camSay=t=>{$("camSay").textContent=t;$("camSay").hidden=!t};
// ---- lens and focus. What a web page may set differs per phone, so every step is optional. ----
const caps=()=>{const t=stream&&stream.getVideoTracks()[0];try{return t&&t.getCapabilities?t.getCapabilities():{}}catch{return {}}};
const set=o=>{const t=stream&&stream.getVideoTracks()[0];return t?t.applyConstraints({advanced:[o]}).then(()=>true,()=>false):Promise.resolve(false)};
const savedLens=()=>{try{return localStorage.getItem("camLens")||""}catch{return ""}};
// the cameras on the back, the normal (1x) one first. Android numbers them and the main one has the lowest number; iPhones name them.
async function lenses(){let ds=[];try{ds=await navigator.mediaDevices.enumerateDevices()}catch{return []}
  const num=l=>{const m=/camera2? (\d+)/i.exec(l);return m?+m[1]:50},odd=l=>/ultra|tele|0[.,]5|macro|depth/i.test(l)?100:0;
  return ds.filter(d=>d.kind==="videoinput"&&d.deviceId&&/back|rear|environment|achter|tras|arri[eè]re|r[uü]ck/i.test(d.label)).sort((a,b)=>odd(a.label)+num(a.label)-odd(b.label)-num(b.label))}
const nowLens=()=>{const t=stream&&stream.getVideoTracks()[0];return t&&t.getSettings?t.getSettings().deviceId:""};
async function tune(){const c=caps(),z=c.zoom;if(z&&z.min<1&&z.max>=1)await set({zoom:1});if(Array.isArray(c.focusMode)&&c.focusMode.includes("continuous"))await set({focusMode:"continuous"})}
let refocus=0;
async function focusAt(e){if(!stream||!video.videoWidth)return;const r=video.getBoundingClientRect(),k=Math.min(r.width/video.videoWidth,r.height/video.videoHeight),w=video.videoWidth*k,h=video.videoHeight*k;
  const x=(e.clientX-r.left-(r.width-w)/2)/w,y=(e.clientY-r.top-(r.height-h)/2)/h;if(x<0||x>1||y<0||y>1)return;
  const ring=$("camRing"),v=ring.parentNode.getBoundingClientRect();ring.style.left=e.clientX-v.left+"px";ring.style.top=e.clientY-v.top+"px";ring.hidden=true;void ring.offsetWidth;ring.hidden=false;
  const modes=caps().focusMode||[],me=opening;clearTimeout(refocus);let ok=false;
  if(modes.includes("single-shot"))ok=await set({pointsOfInterest:[{x,y}],focusMode:"single-shot"})||await set({focusMode:"single-shot"});
  else if(modes.includes("continuous")){if(modes.includes("manual"))await set({focusMode:"manual"});ok=await set({pointsOfInterest:[{x,y}],focusMode:"continuous"})||await set({focusMode:"continuous"})}
  if(me!==opening)return;ring.classList.toggle("ok",ok);setTimeout(()=>{ring.hidden=true;ring.classList.remove("ok")},900);
  if(ok)refocus=setTimeout(()=>{if(me===opening&&modes.includes("continuous"))set({focusMode:"continuous"})},8000);
  else $("camTip").textContent="This phone focuses by itself here. Still blurry? Hold the bag a bit further away, or use the phone's own camera."}
// four pictures in a third of a second: keep the sharpest, so a shaking hand matters less
const small=document.createElement("canvas");small.width=320;small.height=240;
function sharp(src,w,h){const x=small.getContext("2d",{willReadFrequently:true}),c=Math.min(w,h*4/3)*.6;x.drawImage(src,(w-c)/2,(h-c*.75)/2,c,c*.75,0,0,320,240);const d=x.getImageData(0,0,320,240).data;let s=0;
  for(let y=1;y<239;y+=2)for(let i=(y*320+1)*4;i<(y*320+319)*4;i+=8){const v=4*d[i+1]-d[i-3]-d[i+5]-d[i-1279]-d[i+1281];s+=v*v}return s}
async function best(w,h){const keep=document.createElement("canvas");keep.width=w;keep.height=h;let top=-1;const me=opening;
  for(let i=0;i<4;i++){if(i)await new Promise(ok=>setTimeout(ok,110));if(me!==opening)return null;const s=sharp(video,w,h);if(s>top){top=s;keep.getContext("2d").drawImage(video,0,0,w,h)}}return keep}
function camStop(){opening++;clearTimeout(refocus);$("camLens").hidden=true;$("camRing").hidden=true;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}video.srcObject=null;$("camShot").disabled=true}
const camClose=()=>{camStop();if(cam.open||cam.hasAttribute("open"))cam.close()};
async function camera(){autoGet();codesGet();const media=navigator.mediaDevices;if(!media||!media.getUserMedia){$("fcFile").click();return}
  camStop();const me=opening;camSay("Allow the camera, so you can photograph your coffee here.");if(!cam.open)try{cam.showModal()}catch{cam.setAttribute("open","")}
  const size={width:{ideal:2560},height:{ideal:1440}},use=async want=>{const s=await media.getUserMedia({audio:false,video:{...want,...size}});
    if(me!==opening){s.getTracks().forEach(t=>t.stop());return false} // closed while the phone was still asking
    stream=s;s.getVideoTracks()[0].addEventListener("ended",()=>{if(stream===s){camStop();camSay("The camera stopped. Close this and tap Photo again.")}});return true};
  try{if(!await use({facingMode:{ideal:"environment"}}))return;
    // phones often start on the wide 0.6x lens: change to the normal one, or to the one chosen last time
    const all=await lenses();if(me!==opening)return;const want=all.find(d=>d.deviceId===savedLens())||all[0];
    if(want&&nowLens()&&want.deviceId!==nowLens()){const old=nowLens();stream.getTracks().forEach(t=>t.stop());stream=null;
      try{if(!await use({deviceId:{exact:want.deviceId}}))return}catch{if(me!==opening||!await use({deviceId:{ideal:old}}))return}}
    video.srcObject=stream;await video.play();if(me!==opening)return;await tune();if(me!==opening)return;setTimeout(()=>{if(me===opening)tune()},700);$("camLens").hidden=all.length<2;camSay("");$("camShot").disabled=false;$("camShot").focus({preventScroll:true});watch(me)}
  catch(e){if(me!==opening)return;camStop();const n=e&&e.name;
    camSay(n==="NotAllowedError"||n==="SecurityError"?"The camera is blocked. Allow it for Café Lab in the settings of your phone or browser, or choose a photo below.":n==="NotReadableError"?"Another app is using the camera. Close that app and try again, or choose a photo below.":"No camera found. Choose a photo below.")}}
$("camShot").onclick=async()=>{const w=video.videoWidth,h=video.videoHeight;if(!w||!h)return;$("camShot").disabled=true;let photo;const me=opening;try{const c=await best(w,h);photo=c&&jpeg(c,w,h)}catch{photo=null}if(me!==opening)return;
  camClose();if(!photo){problem(SAY["bad-photo"]);return}gotPhoto(photo)};
$("camFile").onclick=()=>{camClose();$("fcFile").click()};
$("camOwn").onclick=()=>{camClose();$("camSnap").click()};
$("camLens").onclick=async()=>{const all=await lenses(),i=all.findIndex(d=>d.deviceId===nowLens());if(all.length<2)return;try{localStorage.setItem("camLens",all[(i+1)%all.length].deviceId)}catch{return}camera()};
video.addEventListener("click",focusAt);
$("camClose").onclick=camClose;cam.addEventListener("close",camStop);cam.addEventListener("click",e=>{if(e.target===cam)camClose()});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&(cam.open||stream))camClose()});addEventListener("pagehide",camStop);

// ---------- Save ----------
// what the person changed in the card wins
function readCard(el,b){if(!b.ai)return;for(const f of el.querySelectorAll("[data-f]")){const v=f.value.trim();
  if(f.dataset.f==="robusta"){const n=v===""?null:Number(v.replace(",",".").replace("%",""));b.robusta=n!==null&&n>=0&&n<=100?n:null;if(b.robusta!==null)b.withRobusta=b.robusta>0}
  else if(f.dataset.f==="roastDate")b.roastDate=/^\d{4}-\d\d-\d\d$/.test(v)?v:"";
  else if(f.dataset.f==="form"){b.form=v===""?null:v==="whole"?"whole":"ground";b.ground=b.form==="ground";if(hasKey(PACKS,v))b.gsize=v;else delete b.gsize}
  else b[f.dataset.f]=v}}
let count=0;
// a name is handy, not required
function freeName(){const base=(trText("My coffee")||"My coffee");let n=base,i=1;while(beans.some(x=>flat(title(x))===flat(n)))n=`${base} ${++i}`;return n}
// the same coffee, also when one of the two says "Cafés" or "Coffee Roasters" and the other doesn't: never two bags of it
const PLAIN=new Set([...SKIP,"cafes","coffees","roaster","roasters","roastery","koffiebranderij","branderij"]);
const core=b=>{const ws=[...new Set(flat(title(b)).split(" "))],x=ws.filter(w=>!PLAIN.has(w));return (x.length?x:ws).sort().join(" ")};
const twin=b=>{const xs=beans.filter(x=>x.id!=="mybeans"&&!!x.ground===!!b.ground),t=flat(title(b)),c=core(b);return xs.find(x=>flat(title(x))===t)||xs.find(x=>core(x)===c&&!!x.decaf===!!b.decaf)};
function keep(b,past){let id=b.id;
  if(b.ai){const same=into&&beans.find(x=>x.id===into)||twin(b);
    const bag={roaster:b.roaster,name:b.name||b.roaster,roast:b.roast||"medium",robusta:b.robusta,startTemp:T0[b.roast]??92,notes:[b.roast?"":"Roast not stated.",b.notes].filter(Boolean).join(" ")};
    if(b.ground){bag.ground=true;if(b.gsize)bag.gsize=b.gsize}if(b.withRobusta&&b.robusta===null)bag.withRobusta=true;if(b.decaf)bag.decaf=true;if(b.roastDate)bag.roastDate=b.roastDate;if(b.source)bag.src=[[new URL(b.source).hostname.replace(/^www\./,""),b.source]];
    if(!b.name)bag.roaster="";
    if(same){id=same.id;if(!b.roast){delete bag.roast;delete bag.startTemp;delete bag.notes}if(b.robusta===null)delete bag.robusta;Object.assign(same,bag)}else{id=`b${Date.now()}${++count}`;beans.push({id,...bag})}}
  else if(!beans.some(x=>x.id===id)){const same=twin(b);if(same)id=same.id;else beans.push({...b})}
  const bag=beans.find(x=>x.id===id);bag.upd=Date.now();
  // what this phone learns from it: the barcode, and how the reader (mis)read the name. So next time it is recognised, also after a correction.
  const add=(k,v,n)=>{if(v&&!(bag[k]||[]).includes(v))bag[k]=[...(bag[k]||[]),v].slice(-n)};
  if(b.code)add("codes",b.code,8);if(code&&Date.now()-code.at<6e5)add("codes",code.g,8);code=null;
  if(fromPhoto&&reads.length===1&&reads[0].length>5&&reads[0]!==flat(title(bag)))add("reads",reads[0],5);
  if(b.ai&&b.how&&!b.source&&!online()&&canAsk()&&b.name)bag.later=true;else delete bag.later;into="";setTimeout(waiting);
  if(past&&beans.some(x=>x!==bag&&!x.archived))bag.archived=true;else bag.archived=false;
  save();fillBeans();return id}
// open a brewer with this bag chosen; the dial-in does the rest
function brewWith(k,id){const b=beans.find(x=>x.id===id);if(!b||!hasKey(METHODS,k))return;back=null;box.value="";items=[];draw("");
  pickMethod(k);if(run&&run.m===k)return;setup.ground=b.ground?"pre":"whole";mset(k).bean=id;dialBag(k);saveSetup();renderRecipe()}
const brewers=id=>`<b>How do you brew it?</b><div class="packs">${Object.entries(METHODS).filter(([k])=>isCommon(k)||k===mainBrewer()).map(([k,m])=>`<button type="button" class="kchip" data-brew="${k}" data-bag="${escH(id)}">${m.name}</button>`).join("")}</div>`;

out.addEventListener("click",async e=>{const t=e.target.closest("button");if(!t)return;const el=t.closest("[data-i]"),b=el&&items[+el.dataset.i],a=t.dataset.fc;
  if(t.dataset.brew){brewWith(t.dataset.brew,t.dataset.bag);return}
  if(el&&!b&&(a==="have"||a==="past"||a==="wrong")){out.replaceChildren();return} // an old answer whose coffees are gone
  if(a==="have"||a==="past"){readCard(el,b);if(!title(b))b.name=freeName();if(goal){take(b);share(b);return}const id=keep(b,a==="past");share(b);
    if(a==="past"){el.innerHTML=`<b>${escH(title(b))}</b><span class="hint">Saved with your past coffees.</span>`;toast("Bag added");return}
    if(back){choose(back,id);return}
    el.innerHTML=`<b>${escH(title(b))}</b><span class="hint">Saved with your coffees.</span>${brewers(id)}`;toast("Bag added");return}
  if(a==="wrong"){const x=beans.find(x=>x.id===(b&&b.id)),g=t.dataset.code;if(x&&x.codes){x.codes=x.codes.filter(c=>c!==g);x.upd=Date.now();save()}gotCode(g,true);return}
  if(a==="all"){code=null;reads=[];out.querySelectorAll("[data-i]").forEach(c=>{const x=items[+c.dataset.i];if(!c.querySelector("[data-fc]"))return;readCard(c,x);if(title(x)){keep(x,false);share(x);c.innerHTML=`<b>${escH(title(x))}</b><span class="hint">Saved with your coffees.</span>`}});t.remove();toast("Bags added");return}
  if(a==="web"){const q=box.value.trim();ask(async()=>({q}),"Looking for your coffee…");return}
  if(t.dataset.word!=null){const f=el.querySelector("[data-f=name]");f.value=t.classList.contains("on")?f.value.replace(t.dataset.word,"").replace(/\s+/g," ").trim():(el.querySelector(".fcWords .on")?`${f.value} ${t.dataset.word}`:t.dataset.word).slice(0,90);t.classList.toggle("on");t.setAttribute("aria-pressed",t.classList.contains("on"));return}
  if(a==="here"){again=null;readHere();return}
  if(a==="shoot"){camera();return}
  if(a==="more"){sendPhoto();return}
  if(a==="ok"){setup.aiOk=new Date().toISOString().slice(0,10);saveSetup();const go=again;again=null;if(go)go();return}
  if(a==="no"||a==="stop"){stop();again=null;if(goal)shut();else typed();return}
  if(a==="sign"){openWho(true);return}
  if(a==="mail"){t.disabled=true;try{await window.cafeSync.sendConfirmation();toast("Link sent. Check your inbox.")}catch{t.disabled=false;toast("Not sent. Try again later.",0,1)}return}
  if(a==="self"){if(goal){const g=goal;shut();show("beans");back=g;byHand=beans.length}const p=$("addBag");p.hidden=false;p.open=true;if(box.value.trim())$("nbName").value=box.value.trim();goTo($("nbName"));$("nbName").focus({preventScroll:true})}});
box.addEventListener("input",()=>{goal=null;if(code&&code.known)code=null;typed()});
$("fcPhoto").onclick=()=>{goal=null;code=null;camera()};
$("fcLater").addEventListener("click",e=>{const t=e.target.closest("[data-later]"),b=t&&beans.find(x=>x.id===t.dataset.later);if(!b)return;
  if(t.dataset.no!=null){delete b.later;b.upd=Date.now();save();waiting();return}
  goal=null;box.value=title(b);typed();into=b.id;ask(async()=>({q:title(b).slice(0,100)}),"Looking for your coffee…")});
for(const el of [$("fcFile"),$("camSnap")])el.addEventListener("change",()=>{const f=el.files[0];el.value="";if(!f)return;stop();items=[];draw(`<p class="fcBusy" role="status">Reading your photo…</p>`);shrink(f).then(gotPhoto,()=>problem(SAY["bad-photo"]))});
// "Not in the list? Find your coffee" on a recipe page (dialin.js): come back to that brewer afterwards
document.addEventListener("click",e=>{if(!e.target.closest("[data-find]"))return;show("beans");back={k:sm,sel:"sBean"};box.focus({preventScroll:true});goTo($("findBox"))});
$("nbPhoto").onclick=()=>{$("findBox").scrollIntoView({behavior:"instant"});goal=null;code=null;camera()}; // at once: the camera window keeps the page where it is
// The reader is 13 MB. On Wi-Fi it comes by itself when someone looks at their coffees; otherwise after a tap, or with the first photo.
const free=()=>!!link&&!link.saveData&&(link.type==="wifi"||link.type==="ethernet");
let asked=false;function autoGet(){if(has||asked||!online()||!free())return;asked=true;BagReader.get().then(checkReader,()=>{asked=false})}
$("fcGet").onclick=async()=>{const b=$("fcGet");b.disabled=true;b.setAttribute("aria-busy","true");try{await BagReader.get();await checkReader();toast("Done. Your phone can now read bags without internet.")}catch{toast("That didn't work. Try again later.",0,1)}finally{b.disabled=false;b.removeAttribute("aria-busy")}};
new IntersectionObserver((es,o)=>{if(es.some(e=>e.isIntersecting)){o.disconnect();setTimeout(autoGet,3000);poolGet();if(!(link&&(link.saveData||link.type==="cellular")))codesGet()}}).observe($("findBox"));
addEventListener("online",()=>{hint();waiting()});addEventListener("offline",()=>{hint();waiting()});
waiting();BagCodes.have().then(x=>{if(x)BagCodes.open().catch(()=>{})});
hint();checkReader();poolLoad();

// ---------- Portuguese and Dutch ----------
const TX=[["Take a photo of your bag","Tira uma foto ao teu pacote","Maak een foto van je zak"],
["Brew with this one","Fazer com este","Hiermee zetten"],["Chosen from your photo.","Escolhido pela tua foto.","Gekozen met je foto."],["Chosen from your bags","Escolhido dos teus pacotes","Gekozen uit je zakken"],["Added to your bags and chosen","Juntado aos teus pacotes e escolhido","Toegevoegd aan je zakken en gekozen"],
["From the barcode","Do código de barras","Van de streepjescode"],["Contains information from","Contém informação do","Bevat informatie van"],[", made available under the",", disponibilizada ao abrigo da",", beschikbaar onder de"],
["This barcode is new to me. Take a photo of the front of the bag, or type the name. Next time I'll know it.","Este código de barras é novo para mim. Tira uma foto à frente do pacote ou escreve o nome. Da próxima vez já o conheço.","Deze streepjescode is nieuw voor mij. Maak een foto van de voorkant van de zak of typ de naam. De volgende keer ken ik hem."],
["Take a photo","Tirar uma foto","Maak een foto"],["Take a photo of the front","Tirar uma foto à frente","Maak een foto van de voorkant"],["You have had this one before.","Já tiveste este.","Deze heb je al eens gehad."],["Not this one?","Não é este?","Niet deze?"],
["Is it a different one? This is what the barcode says:","É outro? Isto é o que diz o código de barras:","Is het een andere? Dit zegt de streepjescode:"],["Found by its barcode. No online search was needed.","Encontrado pelo código de barras. Não foi preciso procurar na internet.","Gevonden met de streepjescode. Online zoeken was niet nodig."],
["New barcode. Now photograph the front of the bag, and next time I'll know it.","Código de barras novo. Fotografa agora a frente do pacote e da próxima vez já o conheço.","Nieuwe streepjescode. Fotografeer nu de voorkant van de zak, dan ken ik hem de volgende keer."],
["This QR code doesn't say which coffee it is. Photograph the front of the bag.","Este código QR não diz que café é. Fotografa a frente do pacote.","Deze QR-code zegt niet welke koffie het is. Fotografeer de voorkant van de zak."],
["You saved this one without internet. Look up the rest?","Guardaste este sem internet. Procurar o resto?","Deze bewaarde je zonder internet. De rest opzoeken?"],["Look it up now","Procurar agora","Nu opzoeken"],["No need","Não é preciso","Niet nodig"],
["Your phone knows this one, so no online search was needed.","O teu telemóvel conhece este, por isso não foi preciso procurar na internet.","Je telefoon kent deze al, dus online zoeken was niet nodig."],["Not this one? Search online","Não é este? Procurar na internet","Niet deze? Online zoeken"],
["If you keep it, these facts help the next person too. Never your photo or who you are.","Se o guardares, estes dados também ajudam a próxima pessoa. Nunca a tua foto nem quem és.","Bewaar je hem, dan helpen deze gegevens ook de volgende. Nooit je foto of wie je bent."],
["Photo of your coffee","Foto do teu café","Foto van je koffie"],["My coffee","O meu café","Mijn koffie"],["Read from the bag","Lido no pacote","Gelezen op de zak"],["My guess, please check","O meu palpite, confirma","Mijn gok, controleer dit"],
["Not on the bag? Look at the beans: light brown is light, dark and shiny is dark. Not sure is fine too.","Não está no pacote? Olha para o grão: castanho-claro é clara, escuro e brilhante é escura. Também podes deixar Não sei.","Staat het niet op de zak? Kijk naar de bonen: lichtbruin is licht, donker en glanzend is donker. Weet ik niet mag ook."],
["Often not on the bag. 100% arabica means 0. Leave it empty if you don't know.","Muitas vezes não está no pacote. 100% arábica quer dizer 0. Deixa vazio se não souberes.","Staat vaak niet op de zak. 100% arabica betekent 0. Laat het leeg als je het niet weet."],
["Whole beans still need a grinder. Ground coffee: fine is like fine sand, medium like table salt, coarse like sea salt.","O café em grão ainda precisa de moinho. Café moído: fino é como areia fina, médio como sal de mesa, grosso como sal marinho.","Hele bonen moet je nog malen. Gemalen koffie: fijn is als fijn zand, medium als tafelzout, grof als zeezout."],
["Is the name wrong? Tap the right words:","O nome está errado? Toca nas palavras certas:","Klopt de naam niet? Tik op de juiste woorden:"],
["Type the name, scan the barcode, or take a photo of the front of the bag.","Escreve o nome, lê o código de barras ou tira uma foto à frente do pacote.","Typ de naam, scan de streepjescode of maak een foto van de voorkant van de zak."],
["No internet: type the name, or take a photo. Your phone reads the bag itself.","Sem internet: escreve o nome ou tira uma foto. O telemóvel lê o pacote sozinho.","Geen internet: typ de naam of maak een foto. Je telefoon leest de zak zelf."],
["No internet: you can still search by name. Reading photos needs internet the first time.","Sem internet: podes procurar pelo nome. Para ler fotos é preciso internet na primeira vez.","Geen internet: zoeken op naam werkt nog. Voor het lezen van foto's is de eerste keer internet nodig."],
["I can't read any words on this photo. Try again closer to the bag, with more light and no shine.","Não consigo ler palavras nesta foto. Tenta mais perto do pacote, com mais luz e sem reflexos.","Ik kan op deze foto geen woorden lezen. Probeer het dichter bij de zak, met meer licht en zonder glans."],
["This phone can't read photos by itself. Update your browser, or describe the coffee yourself.","Este telemóvel não consegue ler fotos sozinho. Atualiza o navegador ou descreve tu o café.","Deze telefoon kan foto's niet zelf lezen. Werk je browser bij of beschrijf de koffie zelf."],
["Reading photos needs internet the first time, for a download of 13 MB. After that it works without.","Ler fotos precisa de internet na primeira vez, para descarregar 13 MB. Depois funciona sem internet.","Voor het lezen van foto's is de eerste keer internet nodig, voor een download van 13 MB. Daarna werkt het zonder."],
["Take another photo","Tirar outra foto","Nog een foto maken"],["Getting the photo reader (13 MB, only once)…","A descarregar o leitor de fotos (13 MB, só uma vez)…","De fotolezer ophalen (13 MB, eenmalig)…"],["Reading the words on the bag on this device…","A ler as palavras do pacote neste aparelho…","De woorden op de zak lezen op dit apparaat…"],
["This looks like one the app already knows:","Parece ser um que a app já conhece:","Deze lijkt op een koffie die de app al kent:"],["Is it a different one? This is what I read:","É outro? Isto é o que eu li:","Is het een andere? Dit heb ik gelezen:"],
["Read from your photo, on this device. The photo was not sent anywhere for this.","Lido na tua foto, neste aparelho. Para isto a foto não foi enviada para lado nenhum.","Gelezen van je foto, op dit apparaat. De foto is hiervoor nergens naartoe gestuurd."],
["Look it up online too","Procurar também na internet","Ook online opzoeken"],["No, read it on this device","Não, ler neste aparelho","Nee, lees hem op dit apparaat"],["Read it on this device instead","Ler antes neste aparelho","Lees hem liever op dit apparaat"],
["The online search didn't find this coffee.","A pesquisa na internet não encontrou este café.","Online zoeken heeft deze koffie niet gevonden."],["Online search doesn't work right now.","A pesquisa na internet não está a funcionar agora.","Online zoeken werkt nu niet."],
["Read bags without internet (13 MB)","Ler pacotes sem internet (13 MB)","Zakken lezen zonder internet (13 MB)"],["Done. Your phone can now read bags without internet.","Feito. O telemóvel já lê pacotes sem internet.","Klaar. Je telefoon kan nu zakken lezen zonder internet."],["That didn't work. Try again later.","Não funcionou. Tenta mais tarde.","Dat lukte niet. Probeer het later opnieuw."],
["Fill this in with a photo","Preencher com uma foto","Vul dit in met een foto"],["Only fill in what you know. The app works with blanks too.","Preenche só o que sabes. A app também funciona com espaços vazios.","Vul alleen in wat je weet. De app werkt ook met lege vakken."],
["Camera picture","Imagem da câmara","Camerabeeld"],["Take the photo","Tirar a foto","Foto maken"],["Choose a photo you already have","Escolher uma foto que já tens","Een foto kiezen die je al hebt"],["Code:","Código:","Code:"],
["Show the barcode, or fill the picture with the front of the bag and take a photo. Tap the picture to focus.","Mostra o código de barras, ou enche a imagem com a frente do pacote e tira uma foto. Toca na imagem para focar.","Laat de streepjescode zien, of vul het beeld met de voorkant van de zak en maak een foto. Tik op het beeld om scherp te stellen."],["Other lens","Outra lente","Andere lens"],["Use the phone's own camera","Usar a câmara do telemóvel","Gebruik de camera van je telefoon"],
["This phone focuses by itself here. Still blurry? Hold the bag a bit further away, or use the phone's own camera.","Aqui este telemóvel foca sozinho. Ainda desfocado? Afasta um pouco o pacote, ou usa a câmara do telemóvel.","Deze telefoon stelt hier zelf scherp. Nog wazig? Houd de zak iets verder weg, of gebruik de camera van je telefoon."],
["Allow the camera, so you can photograph your coffee here.","Autoriza a câmara, para poderes fotografar o teu café aqui.","Sta de camera toe, zodat je hier je koffie kunt fotograferen."],
["The camera stopped. Close this and tap Photo again.","A câmara parou. Fecha isto e toca outra vez em Foto.","De camera is gestopt. Sluit dit en tik opnieuw op Foto."],
["The camera is blocked. Allow it for Café Lab in the settings of your phone or browser, or choose a photo below.","A câmara está bloqueada. Autoriza-a para o Café Lab nas definições do telemóvel ou do navegador, ou escolhe uma foto em baixo.","De camera is geblokkeerd. Sta hem toe voor Café Lab in de instellingen van je telefoon of browser, of kies hieronder een foto."],
["Another app is using the camera. Close that app and try again, or choose a photo below.","Outra app está a usar a câmara. Fecha essa app e tenta de novo, ou escolhe uma foto em baixo.","Een andere app gebruikt de camera. Sluit die app en probeer het opnieuw, of kies hieronder een foto."],
["No camera found. Choose a photo below.","Nenhuma câmara encontrada. Escolhe uma foto em baixo.","Geen camera gevonden. Kies hieronder een foto."],
["Find your coffee","Encontra o teu café","Vind je koffie"],["Not in the list? Find your coffee","Não está na lista? Encontra o teu café","Staat hij er niet bij? Vind je koffie"],["Name of the coffee","Nome do café","Naam van de koffie"],["Photo of the bag","Foto do pacote","Foto van de zak"],["Photo","Foto","Foto"],
["Type the name on the bag. This works without internet.","Escreve o nome que está no pacote. Funciona sem internet.","Typ de naam die op de zak staat. Dit werkt zonder internet."],
["Type the name, or take a photo of one or more bags.","Escreve o nome ou tira uma foto a um ou mais pacotes.","Typ de naam of maak een foto van een of meer zakken."],
["No internet: you can still search by name. Photos work again when you are online.","Sem internet: podes procurar pelo nome. As fotos voltam a funcionar quando tiveres internet.","Geen internet: zoeken op naam werkt nog. Foto's werken weer als je online bent."],
["Not sure","Não sei","Weet ik niet"],["Roast not known","Torra desconhecida","Branding onbekend"],["Roast not stated.","Torra não indicada.","Branding niet vermeld."],["100% arabica","100% arábica","100% arabica"],["Some robusta","Algum robusta","Wat robusta"],["Light roast","Torra clara","Lichte branding"],["Medium roast","Torra média","Medium branding"],["Medium-dark roast","Torra média-escura","Middeldonkere branding"],["Dark roast","Torra escura","Donkere branding"],
["Light","Clara","Licht"],["Medium-dark","Média-escura","Middeldonker"],["Dark","Escura","Donker"],["Whole beans","Em grão","Hele bonen"],["Already ground","Já moído","Al gemalen"],["Ground, size not known","Moído, moagem desconhecida","Gemalen, maling onbekend"],["Ground: extra fine","Moído: extrafino","Gemalen: extra fijn"],["Ground: fine","Moído: fino","Gemalen: fijn"],["Ground: medium","Moído: médio","Gemalen: medium"],["Ground: coarse","Moído: grosso","Gemalen: grof"],
["Check the details","Confirma os detalhes","Controleer de gegevens"],["Fill in what you can read on the bag. Leave the rest.","Preenche o que consegues ler no pacote. Deixa o resto.","Vul in wat je op de zak kunt lezen. Laat de rest leeg."],["Not certain this is the right one.","Não é certo que seja este.","Niet zeker of dit de juiste is."],["Source:","Fonte:","Bron:"],
["I have this","Tenho este","Deze heb ik"],["I had it before","Já tive este","Deze had ik eerder"],["Search online","Procurar na internet","Online zoeken"],["Describe it yourself","Descreve-o tu","Zelf beschrijven"],["That one isn't in the app yet.","Esse ainda não está na app.","Die staat nog niet in de app."],
["Online search is very busy today. Tomorrow it works again. Searching by name inside the app still works.","A pesquisa na internet teve muita procura hoje. Amanhã volta a funcionar. A pesquisa por nome dentro da app continua a funcionar.","Online zoeken is vandaag erg druk. Morgen werkt het weer. Zoeken op naam in de app werkt nog."],["That was your last online search for today. Tomorrow you can search again.","Foi a tua última pesquisa na internet de hoje. Amanhã podes voltar a procurar.","Dat was je laatste online zoekopdracht van vandaag. Morgen kun je weer zoeken."],["Online search has reached its limit for this month. Searching by name inside the app still works.","A pesquisa na internet chegou ao limite deste mês. A pesquisa por nome dentro da app continua a funcionar.","Online zoeken heeft de limiet van deze maand bereikt. Zoeken op naam in de app werkt nog."],
["That photo can't be used. Try another one.","Essa foto não dá para usar. Tenta outra.","Die foto is niet bruikbaar. Probeer een andere."],["No coffee found. Try a sharper photo of the front of the bag, or type the full name.","Nenhum café encontrado. Tenta uma foto mais nítida da frente do pacote ou escreve o nome completo.","Geen koffie gevonden. Probeer een scherpere foto van de voorkant van de zak, of typ de volledige naam."],
["Before the first online search","Antes da primeira pesquisa na internet","Voor je eerste online zoekopdracht"],["Your photo or search text goes to Claude, an AI service made by Anthropic, to find the coffee. Your name and email are not sent. Photograph only the bag, not people.","A tua foto ou o texto da pesquisa vai para o Claude, um serviço de IA da Anthropic, para encontrar o café. O teu nome e email não são enviados. Fotografa só o pacote, não pessoas.","Je foto of zoektekst gaat naar Claude, een AI-dienst van Anthropic, om de koffie te vinden. Je naam en e-mailadres worden niet verstuurd. Fotografeer alleen de zak, geen mensen."],
["AI can make mistakes, so check the result. For people aged 18 and over.","A IA pode enganar-se, por isso confirma o resultado. Para maiores de 18 anos.","AI kan fouten maken, dus controleer het resultaat. Voor mensen van 18 jaar en ouder."],["Agree and search","Aceitar e procurar","Akkoord en zoeken"],["Not now","Agora não","Niet nu"],
["Online search needs a free account, so nobody can misuse it.","A pesquisa na internet precisa de uma conta gratuita, para ninguém abusar dela.","Voor online zoeken heb je een gratis account nodig, zodat niemand er misbruik van maakt."],["This can take up to a minute.","Pode demorar até um minuto.","Dit kan tot een minuut duren."],["Found with AI. Check it against your bag.","Encontrado com IA. Compara com o teu pacote.","Gevonden met AI. Vergelijk het met je zak."],["Add them all to my coffees","Juntar todos aos meus cafés","Voeg ze allemaal toe aan mijn koffies"],
["Confirm your email first: tap the link we sent you, then try again.","Confirma primeiro o teu email: toca no link que te enviámos e tenta de novo.","Bevestig eerst je e-mailadres: tik op de link die we je stuurden en probeer het opnieuw."],["Send the link again","Enviar o link outra vez","Stuur de link opnieuw"],["Link sent. Check your inbox.","Link enviado. Vê o teu email.","Link verstuurd. Kijk in je inbox."],["Not sent. Try again later.","Não foi enviado. Tenta mais tarde.","Niet verstuurd. Probeer het later opnieuw."],["Online search doesn't work right now. Try again later.","A pesquisa na internet não está a funcionar agora. Tenta mais tarde.","Online zoeken werkt nu niet. Probeer het later opnieuw."],
["Saved with your past coffees.","Guardado nos cafés que já tiveste.","Bewaard bij je eerdere koffies."],["Saved with your coffees.","Guardado nos teus cafés.","Bewaard bij je koffies."],["How do you brew it?","Como o vais preparar?","Hoe zet je hem?"],["Bags added","Pacotes juntados","Zakken toegevoegd"],["Looking for your coffee…","A procurar o teu café…","Je koffie zoeken…"],["Reading your photo…","A ler a tua foto…","Je foto lezen…"]];
for(const [en,pt,nl] of TX){if(!(en in PT))PT[en]=pt;if(!(en in NL))NL[en]=nl}
trTree($("findBox"));trTree(cam);trTree(sheet);document.querySelectorAll("[data-bagphoto]").forEach(b=>trTree(b.parentNode));trTree($("addBag"));
})();

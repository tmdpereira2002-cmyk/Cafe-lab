// Find your coffee. Typing searches the coffees inside the app, so it works without internet. With internet (and an
// account) a photo or a web search asks our own Cloud Function (functions/), which asks Claude: no key in the app.
// What comes back is only a suggestion: it is cleaned, shown to be checked, and saved as a normal bag, which is all
// the dial-in needs. Loaded after app.js.
(()=>{
if(window.cafeLabReady!==true)return; // app.js did not start: rescue.js takes over
const CFG=isObj(window.CAFE_FIND)?window.CAFE_FIND:{},out=$("fcOut"),box=$("fcQ");
const canAsk=()=>CFG.on===true&&!!CFG.url,online=()=>navigator.onLine!==false;
const ROASTS=["light","medium","medium-dark","dark"],CAP={light:"Light",medium:"Medium","medium-dark":"Medium-dark",dark:"Dark"};
let items=[],back=null,busy=null,again=null; // back: the brewer that asked for a coffee; again: what to do after the first-time question

// ---------- Search inside the app ----------
const flat=t=>String(t||"").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const SKIP=new Set(["coffee","cafe","koffie","caffe","the","de","of"]);
// one typing mistake is fine in a longer word
function near(a,b){if(a.length<5||Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;
  const r=(x,y)=>a.slice(i+x)===b.slice(i+y);return r(1,1)||r(1,0)||r(0,1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&r(2,2))}
function local(q){const all=flat(q).split(" ").filter(Boolean),ws=all.filter(w=>!SKIP.has(w)),need=ws.length?ws:all;if(!need.length||flat(q).length<2)return [];
  const seen=new Set(),mine=beans.filter(b=>b.id!=="mybeans");
  return [...mine,...GROUND,...LIBRARY].filter(b=>!seen.has(b.id)&&seen.add(b.id)).map(b=>{const hay=flat(`${b.roaster||""} ${b.name}`),hw=hay.split(" ");
    let s=0;for(const w of need)s+=hw.includes(w)?3:hw.some(h=>h.startsWith(w))?2:hay.includes(w)?1.5:hw.some(h=>near(w,h))?1:-9;return {b,s:s-hw.length*.02}})
    .filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,6).map(x=>x.b)}

// ---------- Cards ----------
const title=b=>`${b.roaster||""} ${b.name}`.trim();
const formOf=b=>b.ground?(hasKey(PACKS,b.gsize)?b.gsize:"ground"):b.form===null?"":"whole";
function facts(b){const xs=[];if(b.roast)xs.push(hasKey(CAP,b.roast)?`${CAP[b.roast]} roast`:b.roast);else xs.push("Roast not known");
  if(b.robusta===0)xs.push("100% arabica");else if(typeof b.robusta==="number")xs.push(`${b.robusta}% robusta`);else if(b.withRobusta)xs.push("Some robusta");
  if(b.decaf)xs.push("decaf");xs.push(b.ground?"Already ground":b.form===null?"":"Whole beans");
  return xs.filter(Boolean).map(x=>`<span>${escH(x)}</span>`).join(" · ")}
const opts=(xs,v)=>xs.map(([k,t])=>`<option value="${k}"${k===v?" selected":""}>${t}</option>`).join("");
function edit(b,i){const ask=!b.roast||b.form===null;return `<details${ask?" open":""}><summary>Check the details</summary>
  ${ask?`<p class="hint">Fill in what you can read on the bag. Leave the rest.</p>`:""}
  <div class="grid"><label class="field"><span>Roaster</span><input data-f="roaster" maxlength="60" value="${escH(b.roaster)}"></label><label class="field"><span>Blend name</span><input data-f="name" maxlength="90" value="${escH(b.name)}"></label>
  <label class="field"><span>Roast</span><select data-f="roast">${opts([["","Not sure"],...ROASTS.map(r=>[r,CAP[r]])],b.roast||"")}</select></label>
  <label class="field"><span>Robusta %</span><input data-f="robusta" inputmode="numeric" placeholder="unknown" class="num" value="${typeof b.robusta==="number"?b.robusta:""}"></label>
  <label class="field"><span>Whole or ground?</span><select data-f="form">${opts([["","Not sure"],["whole","Whole beans"],["ground","Ground, size not known"],...PACK_ORDER.map(p=>[p,`Ground: ${PACKS[p].name.toLowerCase()}`])],formOf(b))}</select></label></div></details>`}
const card=(b,i)=>`<div class="fcCard" data-i="${i}"><b>${escH(title(b))}</b><span class="hint">${facts(b)}</span>${b.notes?`<span class="hint">${escH(b.notes)}</span>`:""}
  ${b.ai&&b.source?`<span class="hint">Source: <a href="${escH(b.source)}" target="_blank" rel="noopener noreferrer">${escH(new URL(b.source).hostname.replace(/^www\./,""))}</a></span>`:""}
  ${b.ai&&!b.sure?`<span class="hint">Not certain this is the right one.</span>`:""}${b.ai?edit(b,i):""}
  <div class="row"><button type="button" data-fc="have">I have this</button><button type="button" class="ghost" data-fc="past">I had it before</button></div></div>`;
const more=q=>`<div class="row">${canAsk()&&online()&&q?`<button type="button" class="ghost" data-fc="web">Search online</button>`:""}<button type="button" class="linkBtn" data-fc="self">Describe it yourself</button></div>`;
function draw(html){out.innerHTML=html}
function hint(){$("fcPhoto").hidden=!canAsk();
  $("fcHint").textContent=!canAsk()?"Type the name on the bag. This works without internet.":online()?"Type the name, or take a photo of one or more bags.":"No internet: you can still search by name. Photos work again when you are online."}
function typed(){stop();const q=box.value.trim();if(q.length<2){items=[];draw("");return}
  items=local(q);draw((items.length?items.map(card).join(""):`<p class="hint">That one isn't in the app yet.</p>`)+more(q))}

// ---------- Search online ----------
const SAY={"day-limit":"That was your last online search for today. Tomorrow you can search again.","month-limit":"Online search has reached its limit for this month. Searching by name inside the app still works.",
  "bad-photo":"That photo can't be used. Try another one.",offline:"No internet: you can still search by name. Photos work again when you are online.",none:"No coffee found. Try a sharper photo of the front of the bag, or type the full name."};
const problem=(m,btn="",code="")=>draw(`<p role="alert">${m}</p>${code?`<p class="hint"><span>Code:</span> <span class="num">${escH(code)}</span></p>`:""}<div class="row">${btn}<button type="button" class="linkBtn" data-fc="self">Describe it yourself</button></div>`);
function stop(){if(busy){busy.abort();busy=null}}
function consent(go){again=go;draw(`<div class="fcCard"><b>Before the first online search</b><p>Your photo or search text goes to Claude, an AI service made by Anthropic, to find the coffee. Your name and email are not sent. Photograph only the bag, not people.</p><p class="hint">AI can make mistakes, so check the result. For people aged 18 and over. <a href="privacy.html">Privacy</a></p><div class="row"><button type="button" data-fc="ok">Agree and search</button><button type="button" class="ghost" data-fc="no">Not now</button></div></div>`)}
// only clean, known fields; anything unknown stays empty so the dial-in makes no change for it
function toItem(c){if(!isObj(c))return null;const s=(v,n)=>typeof v==="string"?v.slice(0,n):"",form=c.form==="whole"||c.form==="ground"?c.form:null;
  const b={ai:true,roaster:s(c.roaster,60),name:s(c.name,90),roast:ROASTS.includes(c.roast)?c.roast:"",robusta:typeof c.robusta==="number"&&c.robusta>=0&&c.robusta<=100?c.robusta:null,
    withRobusta:c.withRobusta===true,decaf:c.decaf===true,form,ground:form==="ground",notes:[s(c.origin,120),s(c.notes,200)].filter(Boolean).join(". "),source:safeUrl(c.source),sure:c.sure===true};
  if(b.ground&&hasKey(PACKS,c.grind))b.gsize=c.grind;return b.name||b.roaster?b:null}
// internet, the one-time agreement and an account come first, so nobody takes a photo for nothing
function allowed(go){if(!online()){problem(SAY.offline);return false}if(!setup.aiOk){consent(go);return false}
  if(!who){problem("Online search needs a free account, so nobody can misuse it.",`<button type="button" data-fc="sign">Sign in</button>`);return false}return true}
async function ask(what,wait){if(!allowed(()=>ask(what,wait)))return;
  stop();const me=busy=new AbortController(),t=setTimeout(()=>me.abort(),170000);
  draw(`<p class="fcBusy" role="status">${wait}</p><p class="hint">This can take up to a minute.</p><div class="row"><button type="button" class="ghost" data-fc="stop">Cancel</button></div>`);
  try{const body=await what();await ensureDB();const tok=await window.cafeSync.token();if(!tok)throw new Error("sign-in");
    const r=await fetch(CFG.url,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${tok}`},body:JSON.stringify({data:{...body,lang:setup.lang||"en"}}),signal:me.signal,referrerPolicy:"no-referrer"});
    const j=await r.json();if(isObj(j)&&isObj(j.error)){const x=new Error(j.error.message),w=isObj(j.error.details)?j.error.details.why:"";x.why=typeof w==="string"&&/^[a-z0-9-]{1,30}$/.test(w)?w:`server-${r.status}`;throw x}
    const found=scrub(isObj(j)&&isObj(j.result)&&Array.isArray(j.result.coffees)?j.result.coffees.slice(0,6):[]);if(busy!==me)return;
    items=found.map(toItem).filter(Boolean);
    if(!items.length){problem(SAY.none);return}
    draw(`<p class="hint">Found with AI. Check it against your bag.</p>`+items.map(card).join("")+(items.length>1?`<button type="button" class="ghost" data-fc="all">Add them all to my coffees</button>`:""))}
  catch(e){if(busy!==me)return;const m=e&&e.message;
    if(m==="sign-in")problem("Online search needs a free account, so nobody can misuse it.",`<button type="button" data-fc="sign">Sign in</button>`);
    else if(m==="unverified")problem("Confirm your email first: tap the link we sent you, then try again.",`<button type="button" class="ghost" data-fc="mail">Send the link again</button>`);
    else if(hasKey(SAY,m))problem(SAY[m]);
    else problem("Online search doesn't work right now. Try again later.","",e&&e.why||(me.signal.aborted?"too-slow":"no-connection"))}
  finally{clearTimeout(t);if(busy===me)busy=null}}
// The photo is made smaller on the device. Drawing it again also removes hidden data, such as where it was taken.
function jpeg(src,w,h){const f=Math.min(1,2000/Math.max(w,h)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(w*f));c.height=Math.max(1,Math.round(h*f));
  const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(src,0,0,c.width,c.height);return c.toDataURL("image/jpeg",.84).split(",")[1]}
async function shrink(file){const url=URL.createObjectURL(file);
  try{const img=new Image();img.src=url;await img.decode();return jpeg(img,img.naturalWidth,img.naturalHeight)}
  catch{throw new Error("bad-photo")}finally{URL.revokeObjectURL(url)}}

// ---------- Camera inside the app ----------
// The picture stays on the device until the shutter is tapped. The camera stops as soon as this window closes or the app goes to the background.
const cam=document.createElement("dialog");cam.id="camDlg";cam.setAttribute("aria-labelledby","camTitle");
cam.innerHTML=`<div class="camTop"><h2 id="camTitle">Photo of your coffee</h2><button type="button" class="close" id="camClose" aria-label="Close"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
  <div class="camView"><video id="camVideo" playsinline muted autoplay aria-label="Camera picture"></video><p id="camSay" role="status"></p></div>
  <p class="hint">Hold the front of the bag in the picture, close enough to read. Several bags at once is fine.</p>
  <button type="button" id="camShot" aria-label="Take the photo" disabled><span></span></button>
  <button type="button" class="linkBtn" id="camFile">Choose a photo you already have</button>`;
document.body.append(cam);
const video=$("camVideo");let stream=null,opening=0;
const camSay=t=>{$("camSay").textContent=t;$("camSay").hidden=!t};
function camStop(){opening++;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}video.srcObject=null;$("camShot").disabled=true}
const camClose=()=>{camStop();if(cam.open||cam.hasAttribute("open"))cam.close()};
async function camera(){if(!allowed(camera))return;
  const media=navigator.mediaDevices;if(!media||!media.getUserMedia){$("fcFile").click();return}
  camStop();const me=opening;camSay("Allow the camera, so you can photograph your coffee here.");if(!cam.open)try{cam.showModal()}catch{cam.setAttribute("open","")}
  try{const s=await media.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:2560},height:{ideal:1440}}});
    if(me!==opening){s.getTracks().forEach(t=>t.stop());return} // closed while the phone was still asking
    stream=s;video.srcObject=s;s.getVideoTracks()[0].addEventListener("ended",()=>{if(stream===s){camStop();camSay("The camera stopped. Close this and tap Photo again.")}});
    await video.play();if(me!==opening)return;camSay("");$("camShot").disabled=false;$("camShot").focus({preventScroll:true})}
  catch(e){if(me!==opening)return;camStop();const n=e&&e.name;
    camSay(n==="NotAllowedError"||n==="SecurityError"?"The camera is blocked. Allow it for Café Lab in the settings of your phone or browser, or choose a photo below.":n==="NotReadableError"?"Another app is using the camera. Close that app and try again, or choose a photo below.":"No camera found. Choose a photo below.")}}
$("camShot").onclick=()=>{const w=video.videoWidth,h=video.videoHeight;if(!w||!h)return;let photo;try{photo=jpeg(video,w,h)}catch{photo=null}
  camClose();if(!photo){problem(SAY["bad-photo"]);return}ask(async()=>({photo}),"Reading your photo…")};
$("camFile").onclick=()=>{camClose();$("fcFile").click()};
$("camClose").onclick=camClose;cam.addEventListener("close",camStop);cam.addEventListener("click",e=>{if(e.target===cam)camClose()});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&(cam.open||stream))camClose()});addEventListener("pagehide",camStop);

// ---------- Save ----------
// what the person changed in the card wins
function readCard(el,b){if(!b.ai)return;for(const f of el.querySelectorAll("[data-f]")){const v=f.value.trim();
  if(f.dataset.f==="robusta"){const n=v===""?null:Number(v.replace(",",".").replace("%",""));b.robusta=n!==null&&n>=0&&n<=100?n:null;if(b.robusta!==null)b.withRobusta=b.robusta>0}
  else if(f.dataset.f==="form"){b.form=v===""?null:v==="whole"?"whole":"ground";b.ground=b.form==="ground";if(hasKey(PACKS,v))b.gsize=v;else delete b.gsize}
  else b[f.dataset.f]=v}}
let count=0;
function keep(b,past){let id=b.id;
  if(b.ai){const same=beans.find(x=>x.id!=="mybeans"&&flat(title(x))===flat(title(b))&&!!x.ground===b.ground);
    const bag={roaster:b.roaster,name:b.name||b.roaster,roast:b.roast||"medium",robusta:b.robusta,startTemp:T0[b.roast]??92,notes:[b.roast?"":"Roast not stated.",b.notes].filter(Boolean).join(" ")};
    if(b.ground){bag.ground=true;if(b.gsize)bag.gsize=b.gsize}if(b.withRobusta&&b.robusta===null)bag.withRobusta=true;if(b.decaf)bag.decaf=true;if(b.source)bag.src=[[new URL(b.source).hostname.replace(/^www\./,""),b.source]];
    if(!b.name)bag.roaster="";
    if(same){id=same.id;Object.assign(same,bag)}else{id=`b${Date.now()}${++count}`;beans.push({id,...bag})}}
  else if(!beans.some(x=>x.id===id))beans.push({...b});
  const bag=beans.find(x=>x.id===id);bag.upd=Date.now();
  if(past&&beans.some(x=>x!==bag&&!x.archived))bag.archived=true;else bag.archived=false;
  save();fillBeans();return id}
// open a brewer with this bag chosen; the dial-in does the rest
function brewWith(k,id){const b=beans.find(x=>x.id===id);if(!b||!hasKey(METHODS,k))return;back=null;box.value="";items=[];draw("");
  pickMethod(k);if(run&&run.m===k)return;setup.ground=b.ground?"pre":"whole";mset(k).bean=id;dialBag(k);saveSetup();renderRecipe()}
const brewers=id=>`<b>How do you brew it?</b><div class="packs">${Object.entries(METHODS).filter(([k,m])=>!m.world||k==="iced").map(([k,m])=>`<button type="button" class="kchip" data-brew="${k}" data-bag="${escH(id)}">${m.name}</button>`).join("")}</div>`;

out.addEventListener("click",async e=>{const t=e.target.closest("button");if(!t)return;const el=t.closest("[data-i]"),b=el&&items[+el.dataset.i],a=t.dataset.fc;
  if(t.dataset.brew){brewWith(t.dataset.brew,t.dataset.bag);return}
  if(a==="have"||a==="past"){readCard(el,b);if(!title(b)){toast("Give the bag a name first");return}const id=keep(b,a==="past");
    if(a==="past"){el.innerHTML=`<b>${escH(title(b))}</b><span class="hint">Saved with your past coffees.</span>`;toast("Bag added");return}
    if(back){brewWith(back,id);return}
    el.innerHTML=`<b>${escH(title(b))}</b><span class="hint">Saved with your coffees.</span>${brewers(id)}`;toast("Bag added");return}
  if(a==="all"){out.querySelectorAll("[data-i]").forEach(c=>{const x=items[+c.dataset.i];if(!c.querySelector("[data-fc]"))return;readCard(c,x);if(title(x)){keep(x,false);c.innerHTML=`<b>${escH(title(x))}</b><span class="hint">Saved with your coffees.</span>`}});t.remove();toast("Bags added");return}
  if(a==="web"){const q=box.value.trim();ask(async()=>({q}),"Looking for your coffee…");return}
  if(a==="ok"){setup.aiOk=new Date().toISOString().slice(0,10);saveSetup();const go=again;again=null;if(go)go();return}
  if(a==="no"||a==="stop"){stop();again=null;typed();return}
  if(a==="sign"){openWho();return}
  if(a==="mail"){t.disabled=true;try{await window.cafeSync.sendConfirmation();toast("Link sent. Check your inbox.")}catch{t.disabled=false;toast("Not sent. Try again later.",0,1)}return}
  if(a==="self"){const p=$("addBag");p.hidden=false;p.open=true;if(box.value.trim())$("nbName").value=box.value.trim();goTo($("nbName"));$("nbName").focus({preventScroll:true})}});
box.addEventListener("input",typed);
$("fcPhoto").onclick=camera;
$("fcFile").addEventListener("change",()=>{const f=$("fcFile").files[0];$("fcFile").value="";if(f)ask(async()=>({photo:await shrink(f)}),"Reading your photo…")});
// "Not in the list? Find your coffee" on a recipe page (dialin.js): come back to that brewer afterwards
document.addEventListener("click",e=>{if(!e.target.closest("[data-find]"))return;back=sm;show("beans");box.focus({preventScroll:true});goTo($("findBox"))});
addEventListener("online",hint);addEventListener("offline",hint);
hint();

// ---------- Portuguese and Dutch ----------
const TX=[["Photo of your coffee","Foto do teu café","Foto van je koffie"],["Camera picture","Imagem da câmara","Camerabeeld"],["Take the photo","Tirar a foto","Foto maken"],["Choose a photo you already have","Escolher uma foto que já tens","Een foto kiezen die je al hebt"],["Code:","Código:","Code:"],
["Hold the front of the bag in the picture, close enough to read. Several bags at once is fine.","Põe a frente do pacote na imagem, perto o suficiente para se ler. Podem ser vários pacotes ao mesmo tempo.","Houd de voorkant van de zak in beeld, dichtbij genoeg om te lezen. Meerdere zakken tegelijk mag ook."],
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
["That was your last online search for today. Tomorrow you can search again.","Foi a tua última pesquisa na internet de hoje. Amanhã podes voltar a procurar.","Dat was je laatste online zoekopdracht van vandaag. Morgen kun je weer zoeken."],["Online search has reached its limit for this month. Searching by name inside the app still works.","A pesquisa na internet chegou ao limite deste mês. A pesquisa por nome dentro da app continua a funcionar.","Online zoeken heeft de limiet van deze maand bereikt. Zoeken op naam in de app werkt nog."],
["That photo can't be used. Try another one.","Essa foto não dá para usar. Tenta outra.","Die foto is niet bruikbaar. Probeer een andere."],["No coffee found. Try a sharper photo of the front of the bag, or type the full name.","Nenhum café encontrado. Tenta uma foto mais nítida da frente do pacote ou escreve o nome completo.","Geen koffie gevonden. Probeer een scherpere foto van de voorkant van de zak, of typ de volledige naam."],
["Before the first online search","Antes da primeira pesquisa na internet","Voor je eerste online zoekopdracht"],["Your photo or search text goes to Claude, an AI service made by Anthropic, to find the coffee. Your name and email are not sent. Photograph only the bag, not people.","A tua foto ou o texto da pesquisa vai para o Claude, um serviço de IA da Anthropic, para encontrar o café. O teu nome e email não são enviados. Fotografa só o pacote, não pessoas.","Je foto of zoektekst gaat naar Claude, een AI-dienst van Anthropic, om de koffie te vinden. Je naam en e-mailadres worden niet verstuurd. Fotografeer alleen de zak, geen mensen."],
["AI can make mistakes, so check the result. For people aged 18 and over.","A IA pode enganar-se, por isso confirma o resultado. Para maiores de 18 anos.","AI kan fouten maken, dus controleer het resultaat. Voor mensen van 18 jaar en ouder."],["Agree and search","Aceitar e procurar","Akkoord en zoeken"],["Not now","Agora não","Niet nu"],
["Online search needs a free account, so nobody can misuse it.","A pesquisa na internet precisa de uma conta gratuita, para ninguém abusar dela.","Voor online zoeken heb je een gratis account nodig, zodat niemand er misbruik van maakt."],["This can take up to a minute.","Pode demorar até um minuto.","Dit kan tot een minuut duren."],["Found with AI. Check it against your bag.","Encontrado com IA. Compara com o teu pacote.","Gevonden met AI. Vergelijk het met je zak."],["Add them all to my coffees","Juntar todos aos meus cafés","Voeg ze allemaal toe aan mijn koffies"],
["Confirm your email first: tap the link we sent you, then try again.","Confirma primeiro o teu email: toca no link que te enviámos e tenta de novo.","Bevestig eerst je e-mailadres: tik op de link die we je stuurden en probeer het opnieuw."],["Send the link again","Enviar o link outra vez","Stuur de link opnieuw"],["Link sent. Check your inbox.","Link enviado. Vê o teu email.","Link verstuurd. Kijk in je inbox."],["Not sent. Try again later.","Não foi enviado. Tenta mais tarde.","Niet verstuurd. Probeer het later opnieuw."],["Online search doesn't work right now. Try again later.","A pesquisa na internet não está a funcionar agora. Tenta mais tarde.","Online zoeken werkt nu niet. Probeer het later opnieuw."],
["Saved with your past coffees.","Guardado nos cafés que já tiveste.","Bewaard bij je eerdere koffies."],["Saved with your coffees.","Guardado nos teus cafés.","Bewaard bij je koffies."],["How do you brew it?","Como o vais preparar?","Hoe zet je hem?"],["Bags added","Pacotes juntados","Zakken toegevoegd"],["Looking for your coffee…","A procurar o teu café…","Je koffie zoeken…"],["Reading your photo…","A ler a tua foto…","Je foto lezen…"]];
for(const [en,pt,nl] of TX){if(!(en in PT))PT[en]=pt;if(!(en in NL))NL[en]=nl}
trTree($("findBox"));trTree(cam);
})();

// Café Lab in the iPhone app (Capacitor). On the web this file does nothing.
// Inside the app it adds: haptics for the shot timer and saved shots, the share sheet for backups
// (save to Files or iCloud Drive), a status bar that follows the light or dark theme, legal pages in
// an in-app Safari sheet, and no "install" hints (the app is installed).
// Other websites need nothing here: Capacitor opens every link that leaves the app in Safari.
(()=>{"use strict";
const C=window.Capacitor;
if(!C||typeof C.isNativePlatform!=="function"||!C.isNativePlatform())return;
const P=C.Plugins||{};
// The published web app: same pages, used for the legal pages (they always open with a Done button).
const SITE="https://tmdpereira2002-cmyk.github.io/Cafe-lab/";
const has=(plugin,method)=>!!(P[plugin]&&typeof P[plugin][method]==="function");
// Every native call is optional: if a plugin is missing or fails, the web behaviour stays.
const call=(plugin,method,arg)=>{try{return has(plugin,method)?Promise.resolve(P[plugin][method](arg)):Promise.reject(new Error(plugin+"."+method+" is not available"))}catch(e){return Promise.reject(e)}};
const quiet=p=>{p.catch(()=>{})};
const say=m=>{try{toast(m)}catch{}};

// ---------- Texts (Portuguese and Dutch, same dictionaries as app.js) ----------
const ARTICLE=["phone","Keep your log safe","Where your shots are saved, and how to keep a copy.",[
  "Café Lab works without internet. Your shots, bags and settings are saved on this device.",
  "If you delete the app, the data on this device goes with it.",
  "To keep a copy, tap Download backup on the History tab, then choose Save to Files.",
  "A free account also keeps your log in sync between your devices. Only you can see it."]];
try{
  Object.assign(PT,{
    "Done. You can restore it from this file in History.":"Feito. Podes restaurar a partir deste ficheiro no Histórico.",
    "Couldn't open the share sheet. Use Copy backup instead.":"Não foi possível abrir a partilha. Usa antes Copiar cópia de segurança.",
    "Keep your log safe":"Guarda o teu registo em segurança",
    "Where your shots are saved, and how to keep a copy.":"Onde ficam as tuas extrações e como guardar uma cópia.",
    "Café Lab works without internet. Your shots, bags and settings are saved on this device.":"O Café Lab funciona sem internet. As tuas extrações, sacos e definições ficam guardados neste aparelho.",
    "If you delete the app, the data on this device goes with it.":"Se apagares a app, os dados deste aparelho vão com ela.",
    "To keep a copy, tap Download backup on the History tab, then choose Save to Files.":"Para guardar uma cópia, toca em Descarregar cópia no separador Histórico e escolhe Guardar em Ficheiros.",
    "A free account also keeps your log in sync between your devices. Only you can see it.":"Uma conta gratuita também mantém o teu registo sincronizado entre os teus aparelhos. Só tu o vês."});
  Object.assign(NL,{
    "Done. You can restore it from this file in History.":"Klaar. Je kunt het vanuit dit bestand terugzetten bij Geschiedenis.",
    "Couldn't open the share sheet. Use Copy backup instead.":"Het deelmenu kon niet openen. Gebruik in plaats daarvan Back-up kopiëren.",
    "Keep your log safe":"Bewaar je logboek veilig",
    "Where your shots are saved, and how to keep a copy.":"Waar je shots worden bewaard en hoe je een kopie maakt.",
    "Café Lab works without internet. Your shots, bags and settings are saved on this device.":"Café Lab werkt zonder internet. Je shots, zakken en instellingen worden op dit apparaat bewaard.",
    "If you delete the app, the data on this device goes with it.":"Als je de app verwijdert, verdwijnen de gegevens op dit apparaat ook.",
    "To keep a copy, tap Download backup on the History tab, then choose Save to Files.":"Tik voor een kopie op Back-up downloaden in het tabblad Geschiedenis en kies Bewaar in Bestanden.",
    "A free account also keeps your log in sync between your devices. Only you can see it.":"Een gratis account houdt je logboek ook gelijk tussen je apparaten. Alleen jij kunt het zien."});
}catch{}

// ---------- No install hints: this is the installed app ----------
// pwa.js skips its own hints here; the "Install the Café Lab app" link in Setup is shown by app.js off github.io.
document.querySelectorAll(".appLink").forEach(e=>{e.hidden=true});
// The "Use it like an app" lesson explains Add to Home Screen; here it explains where data lives instead.
try{const i=LEARN.findIndex(l=>l[0]==="phone");if(i>=0){LEARN[i]=ARTICLE;renderLearn()}}catch{}

// ---------- Status bar: dark text on the light theme, light text on the dark theme ----------
// The app fills the whole screen, so the page starts below the status bar, and a strip in the page
// colour sits behind the clock so scrolled content never shows through it. (A home-screen web app
// gets this from iOS; here the page has to do it.)
document.head.append(Object.assign(document.createElement("style"),{id:"nativeBar",textContent:
  "html body{padding-top:calc(20px + env(safe-area-inset-top,0px))}"+
  "html body::before{content:'';position:fixed;top:0;left:0;right:0;height:env(safe-area-inset-top,0px);background:var(--bg);z-index:38;pointer-events:none}"}));
const darkMQ=matchMedia("(prefers-color-scheme: dark)");
const isDark=()=>{const t=document.documentElement.getAttribute("data-theme");return t==="dark"||(t!=="light"&&darkMQ.matches)};
let barStyle="";
const paintBar=()=>{const s=isDark()?"DARK":"LIGHT";if(s===barStyle)return;barStyle=s;quiet(call("SystemBars","setStyle",{style:s}))};
paintBar();
darkMQ.addEventListener("change",paintBar);
new MutationObserver(paintBar).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});

// ---------- Haptics ----------
const tap=(method,arg)=>quiet(call("Haptics",method,arg));
// Shot timer: app.js handles the click first, so the button's "run" class already shows the new state.
// composedPath() still holds the button when app.js has just replaced its icon.
document.addEventListener("click",e=>{
  const b=e.composedPath().find(n=>n&&n.id==="timerBtn");if(!b)return;
  if(b.classList.contains("run"))tap("impact",{style:"MEDIUM"});else tap("notification",{type:"SUCCESS"})});
// A saved shot: app.js marks the Save button "saved" while it confirms.
document.addEventListener("submit",e=>{
  if(e.target&&e.target.id==="shotForm"&&document.getElementById("saveBtn")?.classList.contains("saved"))tap("impact",{style:"LIGHT"})});

// ---------- Backups: the share sheet instead of a browser download ----------
// app.js calls cafeNative.saveFile(name, text) from "Download backup" and "Download my data";
// returning true means the app handles it.
async function shareFile(name,text){
  let written=false;
  try{
    const {uri}=await call("Filesystem","writeFile",{path:name,data:text,directory:"CACHE",encoding:"utf8"});written=true;
    await call("Share","share",{title:name,files:[uri]});
    say("Done. You can restore it from this file in History.");
  }catch(e){
    if(!/cancel/i.test(String(e&&e.message||e)))say("Couldn't open the share sheet. Use Copy backup instead.");
  }finally{
    if(written)quiet(call("Filesystem","deleteFile",{path:name,directory:"CACHE"}));
  }
}
window.cafeNative=Object.freeze({
  saveFile(name,text){
    if(!has("Filesystem","writeFile")||!has("Share","share"))return false;
    name=String(name).replace(/[^\w.-]/g,"_").slice(0,80)||"cafe-lab-data.json";
    shareFile(name,String(text));return true}
});

// ---------- Legal pages: an in-app Safari sheet with a Done button ----------
// privacy.html and friends open from the published site over the app, so the app keeps its place
// (a running timer, an open form). Offline, the copy inside the app opens instead (its "← Café Lab"
// link comes back). Every other link that leaves the app already opens in Safari.
const hasLocal=page=>fetch(page,{method:"HEAD",cache:"no-store"}).then(r=>r.ok,()=>false);
document.addEventListener("click",e=>{
  if(e.defaultPrevented||e.button>0)return;
  const a=e.target&&e.target.closest&&e.target.closest("a[href]");if(!a)return;
  let u;try{u=new URL(a.getAttribute("href"),location.href)}catch{return}
  if(u.protocol!==location.protocol||u.host!==location.host)return;
  const page=u.pathname.replace(/^\/+/,"");
  if(!/^[a-z0-9-]+\.html$/i.test(page)||page==="index.html")return;
  e.preventDefault();
  const url=SITE+page+u.hash,web=()=>call("Browser","open",{url}).catch(()=>window.open(url,"_blank"));
  if(navigator.onLine)web();else hasLocal(page).then(ok=>{if(ok)location.href=page+u.hash;else web()});
},true);

console.info("Café Lab native: "+Object.keys(P).filter(k=>/^(Haptics|Share|Filesystem|Browser|SystemBars)$/.test(k)).sort().join(", "));
})();

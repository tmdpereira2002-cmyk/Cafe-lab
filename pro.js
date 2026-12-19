// Café Lab Pro in the iPhone app: Apple in-app purchase through @capgo/native-purchases (StoreKit 2).
// On the web, or when the plugin is missing, this file does nothing.
//
// What it does today: shows the Pro plans in Settings (prices come from the App Store, so they are
// always right for the buyer's country, VAT included), buys, restores, and opens Apple's subscription
// page. window.cafePro.active() tells the app whether Pro is on. No feature is locked yet: everything
// that is free today stays free (terms.html promises that). New Pro features check cafePro.active().
//
// Nothing is sent to us or any other server: Apple handles payment, and the entitlement is read from
// StoreKit's signed transactions on the device. The copy in localStorage is only a hint for a fast start
// and is replaced by StoreKit's answer every launch.
//
// Testing without real money: Xcode, with ios/App/CafeLabPro.storekit as the scheme's StoreKit
// configuration, or a Sandbox tester on a device / TestFlight. See README "In-app purchases".
(()=>{"use strict";
const C=window.Capacitor;
const off=()=>{window.cafePro=Object.freeze({active:()=>false,available:false,onChange(){}})};
if(!C||typeof C.isNativePlatform!=="function"||!C.isNativePlatform()){off();return}
const NP=(C.Plugins||{}).NativePurchases;
if(!NP||typeof NP.getPurchases!=="function"){off();return}

// Product ids: the same ids must be made in App Store Connect (and in CafeLabPro.storekit).
const SUBS=["cafelab.pro.monthly","cafelab.pro.yearly"],LIFE="cafelab.pro.lifetime",IDS=[...SUBS,LIFE];
const KEY="cafeLabPro";
const say=m=>{try{toast(m)}catch{}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);

// ---------- Texts ----------
try{
  Object.assign(PT,{
    "Café Lab Pro":"Café Lab Pro",
    "Extra features for keen home baristas. Everything that is free today stays free.":"Funções extra para quem leva o café a sério. Tudo o que hoje é grátis continua grátis.",
    "Pro is on. Thank you for supporting Café Lab!":"O Pro está ativo. Obrigado por apoiares o Café Lab!",
    "Renews on":"Renova a","Ends on":"Termina a","For life":"Para sempre",
    "Monthly":"Mensal","Yearly":"Anual","Lifetime":"Vitalício","a month":"por mês","a year":"por ano","once":"uma vez",
    "Restore purchases":"Restaurar compras","Manage subscription":"Gerir subscrição",
    "Loading prices…":"A carregar preços…",
    "Prices aren't available right now. Check your connection and try again.":"Os preços não estão disponíveis agora. Verifica a ligação e tenta de novo.",
    "Try again":"Tentar de novo",
    "Payment through your Apple ID. Subscriptions renew automatically unless you turn them off at least 24 hours before the end of the period, in your Apple ID settings. Lifetime is a single purchase.":"Pagamento pelo teu ID Apple. As subscrições renovam-se automaticamente, a não ser que as desligues pelo menos 24 horas antes do fim do período, nas definições do teu ID Apple. O vitalício é uma compra única.",
    "Terms of use":"Termos de utilização","Privacy":"Privacidade",
    "Pro is on.":"O Pro está ativo.","Nothing to restore on this Apple ID.":"Nada para restaurar neste ID Apple.",
    "The purchase didn't go through.":"A compra não foi concluída.","Purchases are restored.":"As compras foram restauradas."});
  Object.assign(NL,{
    "Extra features for keen home baristas. Everything that is free today stays free.":"Extra functies voor fanatieke thuisbarista's. Alles wat nu gratis is, blijft gratis.",
    "Pro is on. Thank you for supporting Café Lab!":"Pro staat aan. Bedankt voor je steun aan Café Lab!",
    "Renews on":"Verlengt op","Ends on":"Stopt op","For life":"Voor altijd",
    "Monthly":"Maandelijks","Yearly":"Jaarlijks","Lifetime":"Levenslang","a month":"per maand","a year":"per jaar","once":"eenmalig",
    "Restore purchases":"Aankopen herstellen","Manage subscription":"Abonnement beheren",
    "Loading prices…":"Prijzen laden…",
    "Prices aren't available right now. Check your connection and try again.":"De prijzen zijn nu niet beschikbaar. Controleer je verbinding en probeer het opnieuw.",
    "Try again":"Opnieuw proberen",
    "Payment through your Apple ID. Subscriptions renew automatically unless you turn them off at least 24 hours before the end of the period, in your Apple ID settings. Lifetime is a single purchase.":"Betaling via je Apple ID. Abonnementen verlengen automatisch, tenzij je ze minstens 24 uur voor het einde van de periode uitzet in je Apple ID-instellingen. Levenslang is een eenmalige aankoop.",
    "Terms of use":"Gebruiksvoorwaarden","Privacy":"Privacy",
    "Pro is on.":"Pro staat aan.","Nothing to restore on this Apple ID.":"Niets te herstellen op deze Apple ID.",
    "The purchase didn't go through.":"De aankoop is niet gelukt.","Purchases are restored.":"Aankopen zijn hersteld."});
}catch{}

// ---------- Entitlement ----------
let state=(()=>{try{const s=JSON.parse(localStorage.getItem(KEY)||"null");return s&&typeof s==="object"&&s.active===true?{active:true,product:IDS.includes(s.product)?s.product:"",until:typeof s.until==="number"?s.until:0,renews:s.renews===true}:{active:false}}catch{return {active:false}}})();
const listeners=new Set();
function setState(s){const was=JSON.stringify(state);state=s;try{localStorage.setItem(KEY,JSON.stringify({...s,at:Date.now()}))}catch{}
  if(JSON.stringify(state)!==was)listeners.forEach(f=>{try{f(state.active)}catch{}});draw()}
const ms=v=>{const t=typeof v==="number"?v:Date.parse(v);return Number.isFinite(t)?t:0};
// StoreKit's current entitlements: a lifetime purchase, or a subscription that hasn't expired or been revoked
function entitled(list){const now=Date.now();let best={active:false};
  for(const t of Array.isArray(list)?list:[]){
    if(!t||!IDS.includes(t.productIdentifier)||t.revocationDate)continue;
    if(t.productIdentifier===LIFE)return {active:true,product:LIFE,until:0,renews:false};
    const exp=ms(t.expirationDate),on=t.isActive===true||exp>now||t.subscriptionState==="subscribed"||t.subscriptionState==="inGracePeriod";
    if(on&&exp>=(best.until||0))best={active:true,product:t.productIdentifier,until:exp,renews:t.willCancel!==true}}
  return best}
async function refresh(){try{const r=await NP.getPurchases({onlyCurrentEntitlements:true});setState(entitled(r&&r.purchases))}catch{/* offline: keep the last known state */}}
NP.addListener&&NP.addListener("transactionUpdated",()=>refresh()).catch?.(()=>{});

window.cafePro=Object.freeze({
  available:true,
  active:()=>state.active===true,
  onChange(fn){if(typeof fn==="function")listeners.add(fn)}
});

// ---------- Settings: the Pro box ----------
let products=null,loading=false,failed=false,busy=false;
async function loadProducts(){if(loading||products)return;loading=true;failed=false;draw();
  try{
    const [s,l]=await Promise.all([NP.getProducts({productIdentifiers:SUBS,productType:"subs"}),NP.getProducts({productIdentifiers:[LIFE],productType:"inapp"})]);
    products=[...((s&&s.products)||[]),...((l&&l.products)||[])].filter(p=>p&&IDS.includes(p.identifier)).sort((a,b)=>IDS.indexOf(a.identifier)-IDS.indexOf(b.identifier));
    if(!products.length){products=null;failed=true}
  }catch{failed=true}
  loading=false;draw()}
const label=id=>id===LIFE?["Lifetime","once"]:id.endsWith("yearly")?["Yearly","a year"]:["Monthly","a month"];
function dateText(t){try{return new Date(t).toLocaleDateString(document.documentElement.lang||"en",{day:"numeric",month:"short",year:"numeric"})}catch{return ""}}
function html(){
  const head=`<h3>Café Lab Pro</h3>`;
  if(state.active){
    const when=state.product===LIFE?`<p class="hint"><span>For life</span></p>`:state.until?`<p class="hint"><span>${state.renews?"Renews on":"Ends on"}</span> ${esc(dateText(state.until))}</p>`:"";
    return `${head}<p>Pro is on. Thank you for supporting Café Lab!</p>${when}${state.product!==LIFE?`<button type="button" class="ghost" data-pro="manage">Manage subscription</button>`:""}`}
  const list=loading?`<p class="hint">Loading prices…</p>`:failed?`<p class="hint">Prices aren't available right now. Check your connection and try again.</p><button type="button" class="ghost" data-pro="retry">Try again</button>`
    :(products||[]).map(p=>{const [name,per]=label(p.identifier);return `<button type="button" class="ghost proBuy" data-pro="buy" data-id="${esc(p.identifier)}"${busy?" disabled":""}><b>${name}</b> <span>${esc(p.priceString)}</span> <span>${per}</span></button>`}).join("");
  return `${head}<p class="hint">Extra features for keen home baristas. Everything that is free today stays free.</p>${list}
  <button type="button" class="linkBtn" data-pro="restore"${busy?" disabled":""}>Restore purchases</button>
  <p class="hint">Payment through your Apple ID. Subscriptions renew automatically unless you turn them off at least 24 hours before the end of the period, in your Apple ID settings. Lifetime is a single purchase.</p>
  <p class="hint legalLinks"><a href="terms.html">Terms of use</a> · <a href="privacy.html">Privacy</a></p>`}
function box(){let b=document.getElementById("proBox");if(b)return b;
  const legal=document.querySelector("#setupForm .legalBox");if(!legal)return null;
  b=document.createElement("div");b.id="proBox";b.className="legalBox proBox";legal.before(b);return b}
function draw(){const b=box();if(b)b.innerHTML=html()}
async function buy(id){if(busy)return;busy=true;draw();
  try{await NP.purchaseProduct({productIdentifier:id,productType:id===LIFE?"inapp":"subs",quantity:1});await refresh();if(state.active)say("Pro is on.")}
  catch(e){if(!/cancel/i.test(String(e&&(e.code||e.message)||e)))say("The purchase didn't go through.")}
  busy=false;draw()}
async function restore(){if(busy)return;busy=true;draw();
  try{await NP.restorePurchases();await refresh();say(state.active?"Purchases are restored.":"Nothing to restore on this Apple ID.")}catch{say("The purchase didn't go through.")}
  busy=false;draw()}
document.addEventListener("click",e=>{
  const t=e.target&&e.target.closest&&e.target.closest("#proBox [data-pro]");if(!t)return;
  const a=t.dataset.pro;
  if(a==="buy")buy(t.dataset.id);else if(a==="restore")restore();else if(a==="retry"){products=null;loadProducts()}
  else if(a==="manage")Promise.resolve(NP.manageSubscriptions&&NP.manageSubscriptions()).catch(()=>{})});
// prices load the first time Settings opens, not at launch
const dlg=document.getElementById("setupDlg");
if(dlg)new MutationObserver(()=>{if(dlg.open){draw();if(!state.active)loadProducts()}}).observe(dlg,{attributes:true,attributeFilter:["open"]});
draw();
refresh();
})();

// Data from the old web address. A browser keeps what a guest saved per address, so a new address starts empty.
// The page at the old address (old-address/moved.js) opens this app in a new tab and hands the data over inside the browser,
// from tab to tab: it never goes over the internet. This file only listens to our own old addresses, cleans what it gets
// like a backup, and asks before it saves anything. When the app gets its own domain: add today's address to OLD.
(()=>{"use strict";
const OLD=["https://tmdpereira2002-cmyk.github.io"],TAG="#from-old-address",KEEP="bringIn";
if(window.Capacitor?.isNativePlatform?.())return;
const say=(en,pt,nl,it)=>({pt,nl,it})[setup.lang]||en;
const box={get(){try{return sessionStorage.getItem(KEEP)}catch{return null}},set(v){try{sessionStorage.setItem(KEEP,v)}catch{}},del(){try{sessionStorage.removeItem(KEEP)}catch{}}};
const clean=()=>{if(location.hash===TAG)history.replaceState(history.state,"",location.pathname+location.search)};
const mine=()=>shots.filter(s=>!s.example),plainBag=b=>b.id==="mybeans"&&!b.roaster&&b.name==="My beans"&&b.roast==="medium";
function read(txt){let d;try{d=scrub(JSON.parse(txt))}catch{return null}
  if(!isObj(d)||d.app!=="bica-lab")return null;
  const o={shots:saneShots(d.shots).filter(s=>!s.example),beans:saneBeans(d.beans)||[],setup:isObj(d.setup)?d.setup:null,path:isObj(d.path)?d.path:null};
  return o.shots.length||o.beans.some(b=>!plainBag(b))||o.setup?.done||o.path&&Object.keys(o.path).length?o:null}
function add(d){const fresh=!mine().length&&!setup.done&&beans.every(plainBag);
  if(fresh)applyState({setup:d.setup||setup,setupRev:Date.now(),beans:d.beans,shots:d.shots,path:d.path||{},pathRev:Date.now()});
  else{stampLocal();if(d.beans.some(b=>b.id==="mybeans"&&!plainBag(b)))beans=beans.filter(b=>!plainBag(b)); // an untouched first bag must not hide the real one
    mergeIn({shots:d.shots,beans:d.beans,path:d.path?{...d.path,...pathDone}:null,pathRev:Date.now()});persistLocal()}
  try{localStorage.setItem("tourDone","2")}catch{}syncSoon()}
function ask(txt){const d=read(txt);if(!d){box.del();return}
  const bags=d.beans.filter(b=>!plainBag(b)).length,n=d.shots.length,dlg=document.createElement("dialog");dlg.id="bringDlg";dlg.setAttribute("translate","no");dlg.setAttribute("aria-labelledby","bringT");
  dlg.innerHTML=`<div class="sheetBody"><h2 id="bringT" style="margin:0">${say("Bring your data to the new address?","Trazer os teus dados para o novo endereço?","Je gegevens meenemen naar het nieuwe adres?","Portare i tuoi dati al nuovo indirizzo?")}</h2>
    <p>${say("Found at the old address:","Encontrado no endereço antigo:","Gevonden op het oude adres:","Trovato al vecchio indirizzo:")} <b>${say(`cups ${n}, bags ${bags}`,`cafés ${n}, pacotes ${bags}`,`kopjes ${n}, zakken ${bags}`,`caffè ${n}, confezioni ${bags}`)}</b>${d.setup?.done?say(", and your gear",", e o teu equipamento",", en je apparatuur",", e la tua attrezzatura"):""}.</p>
    <p class="hint">${say("It is added to what is already here. It goes from tab to tab inside your browser, not over the internet. The copy at the old address stays there.","Junta-se ao que já está aqui. Passa de um separador para o outro dentro do teu navegador, não pela internet. A cópia no endereço antigo fica lá.","Het komt bij wat hier al staat. Het gaat van tabblad naar tabblad in je browser, niet over het internet. De kopie op het oude adres blijft daar staan.","Si aggiunge a quello che c'è già qui. Passa da una scheda all'altra nel tuo browser, non su internet. La copia al vecchio indirizzo resta lì.")}</p>
    <button type="button" id="bringYes">${say("Bring it over","Trazer","Meenemen","Porta qui")}</button><button type="button" class="ghost" id="bringNo">${say("Not now","Agora não","Nu niet","Non ora")}</button></div>`;
  document.body.append(dlg);const shut=()=>{box.del();dlg.close();dlg.remove()};
  dlg.querySelector("#bringNo").onclick=shut;dlg.addEventListener("cancel",()=>box.del());
  dlg.querySelector("#bringYes").onclick=()=>{add(d);shut();try{sessionStorage.setItem("bringDone","1")}catch{}location.reload()};
  document.querySelectorAll("dialog[open]").forEach(x=>x.close());try{dlg.showModal()}catch{dlg.setAttribute("open","")}}

try{if(sessionStorage.getItem("bringDone")){sessionStorage.removeItem("bringDone");toast(say("Your data is here now.","Os teus dados já estão aqui.","Je gegevens staan nu hier.","I tuoi dati ora sono qui."))}}catch{}
const waiting=box.get();if(waiting){clean();ask(waiting);return} // an update reloaded the page before the answer
if(location.hash!==TAG)return;
if(!window.opener){clean();return}
let got=false;
const call=m=>{for(const o of OLD)try{window.opener.postMessage(m,o)}catch{}};
addEventListener("message",e=>{if(got||!OLD.includes(e.origin)||e.source!==window.opener||typeof e.data?.cafeLab!=="string")return;
  got=true;clean();call({cafeLab:"got"});box.set(e.data.cafeLab);ask(e.data.cafeLab)});
let n=0;const t=setInterval(()=>{if(got||++n>40){clearInterval(t);clean();return}call({cafeLab:"ready"})},250);call({cafeLab:"ready"});
})();

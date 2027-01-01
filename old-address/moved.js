/* The old web address (GitHub Pages): says that the app has moved and sends people on. Used by both apps.
   Nothing that is saved here is ever deleted. Somebody without saved data is sent on at once.
   Café Lab: what a guest saved is handed to the new address from tab to tab (bring.js there), or by copy and paste.
   Café Lab Business: everything is in the account, so signing in once more is enough. */
(function(){"use strict";
var me=document.currentScript.dataset,HOME=me.kind==="home",NEW=me.to,ORIGIN=new URL(NEW).origin,NAME=me.app,$=function(id){return document.getElementById(id)};
var all={},setup={},shots=[],beans=[],path=null,broken=false;
function parse(k){try{var s=localStorage.getItem(k);return s?JSON.parse(s):null}catch(e){broken=true;return null}}
try{Object.keys(localStorage).forEach(function(k){if(/^(cafeWork|clb|cafeLabBusiness)/.test(k)!==HOME)all[k]=localStorage.getItem(k)})}catch(e){/* storage blocked */}
var lang="";
if(HOME){setup=parse("setup")||{};shots=parse("shots")||[];beans=parse("beans")||[];path=parse("path");
 if(!Array.isArray(shots)||!Array.isArray(beans)||typeof setup!=="object"){broken=true;if(!Array.isArray(shots))shots=[];if(!Array.isArray(beans))beans=[]}
 shots=shots.filter(function(s){return s&&!s.example});lang=setup.langSet?setup.lang:""}
else try{lang=(JSON.parse(localStorage.getItem("cafeWork:"+(localStorage.getItem("clbActive")||"guest"))||"{}")||{}).lang}catch(e){/* damaged */}
if(["en","nl","pt","it"].indexOf(lang)<0){lang=String(navigator.language||"en").slice(0,2).toLowerCase();if(["nl","pt","it"].indexOf(lang)<0)lang="en"}
function say(en,pt,nl,it){return {en:en,pt:pt,nl:nl,it:it}[lang]}
var bags=beans.filter(function(b){return b&&!(b.id==="mybeans"&&!b.roaster&&b.name==="My beans"&&b.roast==="medium")}).length;
var account=!!(HOME?all.acctUid:all.clbActive);
var has=HOME?broken||shots.length||bags||setup.done||path&&Object.keys(path).length||account:Object.keys(all).some(function(k){return /^(cafeWork|clbOwn)/.test(k)});
if(!has&&navigator.onLine!==false){location.replace(NEW+location.search+location.hash);return}

document.documentElement.lang=lang==="pt"?"pt-PT":lang;
var standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true,ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1;
function put(id,t){var e=$(id);e.textContent=t;e.hidden=!t}
function backup(){return JSON.stringify({app:"bica-lab",v:1,at:new Date().toISOString(),setup:setup,beans:beans,shots:shots,path:path||{}})}
function file(txt){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"application/json"}));a.download="cafe-lab-"+(HOME?"":"business-")+"data-"+new Date().toISOString().slice(0,10)+".json";document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000)}

put("t",say(NAME+" has a new address",NAME+" tem um novo endereço",NAME+" heeft een nieuw adres",NAME+" ha un nuovo indirizzo"));
put("addr",ORIGIN.replace("https://",""));$("addr").href=NEW;
var carry=HOME&&!broken&&(shots.length||bags||setup.done||path&&Object.keys(path).length);
if(HOME)put("p",carry?say("Your cups ("+shots.length+"), bags ("+bags+") and gear are saved in this browser, and can come along.","Os teus cafés ("+shots.length+"), pacotes ("+bags+") e equipamento estão guardados neste navegador e podem ir contigo.","Je kopjes ("+shots.length+"), zakken ("+bags+") en apparatuur staan in deze browser en kunnen mee.","I tuoi caffè ("+shots.length+"), le confezioni ("+bags+") e l'attrezzatura sono salvati in questo browser e possono venire con te."):"");
else put("p",say("Your café is safe in your account. Sign in once more at the new address, with the same login.","O teu café está seguro na tua conta. Entra mais uma vez no novo endereço, com o mesmo login.","Je café staat veilig in je account. Log op het nieuwe adres nog één keer in, met dezelfde login.","Il tuo bar è al sicuro nel tuo account. Accedi ancora una volta al nuovo indirizzo, con lo stesso login."));
put("acct",HOME&&account?say("You use an account: sign in once more at the new address.","Usas uma conta: entra mais uma vez no novo endereço.","Je gebruikt een account: log op het nieuwe adres nog één keer in.","Usi un account: accedi ancora una volta al nuovo indirizzo."):"");
put("icon",standalone?say("This home screen icon is still the old one. After moving, delete it and add the app again from the new address.","Este ícone no ecrã principal ainda é o antigo. Depois da mudança, apaga-o e volta a adicionar a app a partir do novo endereço.","Dit pictogram op je beginscherm is nog het oude. Verwijder het na de overstap en zet de app opnieuw op je beginscherm vanaf het nieuwe adres.","Questa icona nella schermata Home è ancora quella vecchia. Dopo il passaggio, eliminala e aggiungi di nuovo l'app dal nuovo indirizzo."):"");
put("go",carry?say("Move my data and open","Levar os meus dados e abrir","Mijn gegevens meenemen en openen","Porta i miei dati e apri"):say("Open "+NAME,"Abrir "+NAME,NAME+" openen","Apri "+NAME));
$("go").href=NEW;
put("save",say("Save a copy of my data","Guardar uma cópia dos meus dados","Bewaar een kopie van mijn gegevens","Salva una copia dei miei dati"));
$("save").onclick=function(){file(HOME&&!broken?backup():JSON.stringify({app:HOME?"bica-lab-rescue":"cafe-lab-business-rescue",at:new Date().toISOString(),localStorage:all},null,1))};
put("note",say("Nothing is deleted here. Your data stays in this browser too.","Aqui nada é apagado. Os teus dados também ficam neste navegador.","Hier wordt niets gewist. Je gegevens blijven ook in deze browser staan.","Qui non viene cancellato nulla. I tuoi dati restano anche in questo browser."));
put("off",navigator.onLine===false?say("You are offline. Connect to the internet once to open the new address.","Estás sem internet. Liga-te uma vez para abrires o novo endereço.","Je bent offline. Maak één keer verbinding om het nieuwe adres te openen.","Sei offline. Connettiti una volta per aprire il nuovo indirizzo."):"");

// by hand: for an iPhone home screen app, which keeps its data apart from Safari, and for browsers that don't let the two tabs talk
function byHand(){if(!carry)return;$("hand").hidden=false;
 put("h1",ios?say("1. Tap the button below to copy your data.","1. Toca no botão abaixo para copiar os teus dados.","1. Tik op de knop hieronder om je gegevens te kopiëren.","1. Tocca il pulsante qui sotto per copiare i tuoi dati."):say("1. Copy your data with the button below.","1. Copia os teus dados com o botão abaixo.","1. Kopieer je gegevens met de knop hieronder.","1. Copia i tuoi dati con il pulsante qui sotto."));
 put("h2",ios&&standalone?say("2. Open Safari, go to the new address above, tap Share, then Add to Home Screen. Open the new icon.","2. Abre o Safari, vai ao novo endereço acima, toca em Partilhar e depois em Adicionar ao ecrã principal. Abre o novo ícone.","2. Open Safari, ga naar het nieuwe adres hierboven, tik op Deel en dan op Zet op beginscherm. Open het nieuwe pictogram.","2. Apri Safari, vai al nuovo indirizzo qui sopra, tocca Condividi e poi Aggiungi alla schermata Home. Apri la nuova icona."):say("2. Open the new address above.","2. Abre o novo endereço acima.","2. Open het nieuwe adres hierboven.","2. Apri il nuovo indirizzo qui sopra."));
 put("h3",say("3. There, go to You, Backup and restore, Paste a backup instead. Paste, and tap Check backup.","3. Lá, vai a Tu, Cópia de segurança, Colar uma cópia. Cola e toca em Verificar cópia.","3. Ga daar naar Jij, Back-up en herstel, Of plak een back-up. Plak en tik op Back-up controleren.","3. Lì, vai su Tu, Backup e ripristino, Oppure incolla un backup. Incolla e tocca Controlla il backup."));
 put("copy",say("Copy my data","Copiar os meus dados","Mijn gegevens kopiëren","Copia i miei dati"))}
$("copy").onclick=function(){var b=$("copy"),txt=backup();Promise.resolve().then(function(){return navigator.clipboard.writeText(txt)}).then(function(){b.textContent=say("Copied","Copiado","Gekopieerd","Copiato")},function(){var o=$("out");o.hidden=false;o.value=txt;o.focus();o.select()})};
if(ios&&standalone&&carry){byHand();$("go").hidden=true}

var tab=null,sent=false;
if(carry)$("go").onclick=function(e){e.preventDefault();sent=false;tab=window.open(NEW+"#from-old-address","_blank");if(!tab){byHand();return}
 setTimeout(function(){if(!sent)byHand()},12000)};
addEventListener("message",function(e){if(e.origin!==ORIGIN||!tab||e.source!==tab||!e.data)return;
 if(e.data.cafeLab==="ready"&&!sent)tab.postMessage({cafeLab:backup()},ORIGIN);
 if(e.data.cafeLab==="got"){sent=true;put("p",say("Done: your data is in the new tab. Answer the question there, and use the new address from now on.","Feito: os teus dados estão no novo separador. Responde lá à pergunta e usa o novo endereço a partir de agora.","Klaar: je gegevens staan in het nieuwe tabblad. Beantwoord daar de vraag en gebruik voortaan het nieuwe adres.","Fatto: i tuoi dati sono nella nuova scheda. Rispondi lì alla domanda e usa il nuovo indirizzo da ora in poi."))}});
document.body.hidden=false;
})();

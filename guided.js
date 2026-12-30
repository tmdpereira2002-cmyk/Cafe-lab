// The guided parts of the home app: one espresso page (settings, start button, taste), two questions the first time,
// care reminders, the journal search and the currency. Loaded after app.js; the texts use X() from brewers.js.
(function(){
if(window.cafeLabReady!==true)return; // app.js did not start: rescue.js takes over
const E=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const PLAY='<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z"/></svg>',STOP='<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2.2"/></svg>';

// ---------- One espresso shot in three steps ----------
// 1 your settings (big numbers, the boxes fold open), 2 one big start button, 3 how it tasted (appears when you stop).
const form=$("shotForm"),heads=form.querySelectorAll(".stepHead"),[h1,h2]=heads;
h1.querySelector("h3").textContent=X("Your settings","As tuas definições","Je instellingen");
const fields=E("div","gsFields");fields.id="gsFields";
const sum=E("div","gsSum");sum.id="gsSum";
const edit=E("button","ghost");edit.type="button";edit.id="gsEdit";edit.setAttribute("aria-controls","gsFields");
h1.after(sum,edit,fields);
fields.append($("copyLast").parentElement,form.querySelector(".grid"),$("grindPred"),$("tempField"));
const go=E("div","gsGo",`<div class="stepHead"><span class="stepNo">2</span><h3>${X("Make it","Faz o café","Zet hem")}</h3></div><p class="hint" id="gsTip"></p>`);go.id="gsGo";
fields.after(go);
const after=E("div","gsAfter");after.id="gsAfter";after.hidden=true;
const have=E("button","linkBtn",X("I already made it: fill in the time","Já o fiz: escrever o tempo","Al gezet: vul de tijd in"));have.type="button";have.id="gsHave";
const tb=$("timerBtn");tb.className="big-btn gsStart";go.append(tb,have);go.insertAdjacentHTML("beforeend",BEEP.html());
go.after(after);
h2.querySelector(".stepNo").textContent="3";h2.querySelector("h3").textContent=X("How was it?","Como ficou?","Hoe was hij?");
after.append(h2);
for(let n=after.nextElementSibling;n;){const x=n;n=n.nextElementSibling;after.append(x)}
const fieldsOpen=v=>{fields.hidden=!v;edit.setAttribute("aria-expanded",String(v));edit.textContent=v?X("Done changing","Pronto","Klaar met wijzigen"):X("Change","Alterar","Wijzigen")};
function plan(){const s=readForm(),brew=isBrew(STYLES[s.style]),m=EM(s.style),n=(v,t)=>`<span><b class="num">${escH(v)}</b> <span>${t}</span></span>`,bag=s.bean?beanName(s.bean):"";
  sum.innerHTML=`${bag&&bag!=="Deleted bag"?`<b class="gsBag">${escH(bag)}</b>`:""}${G().none?"":n(s.grind||"–",X("grind","moagem","maling"))}${n(`${s.dose||"–"} g`,"of coffee")}${n(`${s.yield||"–"} g`,brew?"of water":"in the cup")}${m.temp?`<span><b class="num">${escH(fmtT(s.temp))}</b></span>`:""}`;
  if(!timer)$("gsTip").textContent=brew?X("Tap start with the first pour, and stop when it's done.","Toca em começar no primeiro vazamento e pára quando acabar.","Tik op start bij de eerste schenking en stop als hij klaar is."):X("Tap start and press the machine's button at the same moment.","Toca em começar e carrega no botão da máquina ao mesmo tempo.","Tik op start en druk tegelijk op de knop van de machine.")}
const _live=live;live=function(){_live();plan()};
form.addEventListener("input",plan);form.addEventListener("change",()=>setTimeout(plan,0));
// a time nobody measured must not look like a real one
const noTime=()=>{if(!timer)$("time").value=""};
$("style").addEventListener("change",()=>{noTime();live()});
PT_RX.unshift([/^Stop when the cup weighs (\S+) g\.$/,"Pára quando a chávena pesar $1 g."]);NL_RX.unshift([/^Stop when the cup weighs (\S+) g\.$/,"Stop als het kopje $1 g weegt."]);
function stage(v){tb.classList.toggle("again",v==="taste");after.hidden=v!=="taste";have.hidden=v!=="plan";if(v==="plan")paintStart(false)}
function paintStart(run){tb.classList.toggle("run",run);tb.setAttribute("aria-label",run?"Stop shot timer":"Start shot timer");
  tb.innerHTML=run?`${STOP}<span>${X("Stop","Parar","Stop")}</span><b class="num" id="gsSec">0.0 s</b>`:`${PLAY}<span>${after.hidden?X("Start","Começar","Start"):X("Time it again","Cronometrar de novo","Opnieuw timen")}</span>`}
// when this drink is usually ready: the middle of the target for espresso, the recipe's own time for other brewers
function readyAt(k){if(k==="cold")return 0;if(isBrew(STYLES[k])){const m=Object.keys(METHODS).find(x=>METHODS[x].style===k);return m?timed(METHODS[m].steps(1,1)):0}
  const b=chBox(k);return Math.round((b.tLo+b.tHi)/2)||0}
tb.onclick=()=>{
  if(timer){clearInterval(timer.h);const t=(Date.now()-timer.t0)/1000;try{timer.lock?.release()}catch{}timer=null;$("time").value=Math.round(t);stage("taste");paintStart(false);live();goTo(h2);toast(`Shot time ${$("time").value} s`);return}
  const ready=readyAt($("style").value),t0=Date.now(),me=timer={t0,h:setInterval(()=>{const t=((Date.now()-t0)/1000).toFixed(1);$("time").value=t;const s=$("gsSec");if(s)s.textContent=t+" s";BEEP.shot(me,ready)},100)};stage("run");paintStart(true);const y=$("yield").value,brew=isBrew(STYLES[$("style").value]);$("gsTip").textContent=!brew&&+y>0?`Stop when the cup weighs ${y} g.`:X("Stop when it's done.","Pára quando acabar.","Stop als hij klaar is.");
  navigator.wakeLock?.request("screen").then(l=>{if(timer===me)me.lock=l;else l.release()}).catch(()=>{})};
have.onclick=()=>{stage("taste");paintStart(false);goTo(h2);$("time").focus({preventScroll:true})};
edit.onclick=()=>fieldsOpen(fields.hidden);
const reset=()=>{if(timer)return;stage("plan");noTime();live()};
const _fill=fillFrom;fillFrom=function(s,quiet){_fill(s,quiet);stage("plan");if(s)fieldsOpen(false);plan()};
// saved: the next visit starts with step 1 again
new MutationObserver(()=>{if($("saveBtn").classList.contains("saved"))setTimeout(reset,600)}).observe($("saveBtn"),{attributes:true,attributeFilter:["class"]});

// ---------- One espresso page: simple, all details, next shot ----------
const nav=$("subnav");nav.classList.add("seg3");
nav.innerHTML=[["recipe",X("Simple","Simples","Eenvoudig")],["log",X("All details","Tudo","Alle details")],["dial","Next shot"]].map(([k,l])=>`<button type="button" data-k="${k}" aria-pressed="false">${l}</button>`).join("");
const setEspMode=m=>{if(setup.mode===m)return;setup.mode=m;saveSetup();document.body.classList.toggle("simple",m==="simple")};
nav.onclick=e=>{const b=e.target.closest("button[data-k]");if(!b||b.getAttribute("aria-pressed")==="true")return;
  if(b.dataset.k==="recipe"){setEspMode("simple");pickMethod("espresso");return}
  if(page==="recipe"&&!timer){ // take what you filled in with you
    const {c,w}=amounts("espresso",cups),bag=mset("espresso").bean;$("dose").value=c;$("yield").value=w;if(bag&&[...$("bean").options].some(o=>o.value==bag))$("bean").value=bag;reset()}
  setEspMode("pro");show(b.dataset.k)};
function paintNav(){const esp=page==="recipe"&&sm==="espresso"&&!$("recipe").hidden;nav.hidden=!(esp||isShots(page));nav.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.k===page)))}
const _show=show;show=function(k,how){_show(k,how);paintNav()};
const _step=recipeStep;recipeStep=function(v){_step(v);paintNav()};
openEspresso=function(){if(setup.mode!=="pro"){pickMethod("espresso");return}
  show(!timer&&after.hidden&&shots.some(s=>!s.simple&&!s.example)?"dial":"log")};
{const last=espShots().filter(s=>!s.simple).pop();if(last)fillFrom(last,true)} // your last settings, not made-up ones
fieldsOpen(!shots.some(s=>!s.example&&!s.simple));stage("plan");noTime();live();

// ---------- The first time: two questions ----------
const ask=E("div","panel ask2");ask.id="ask2";ask.hidden=true;$("s-brew").prepend(ask);
let pick=null;
const newHere=()=>!setup.done&&setup.asked!==true&&!shots.some(s=>!s.example);
function paintAsk(){ask.hidden=!newHere();$("s-brew").classList.toggle("asking",!ask.hidden);if(ask.hidden)return;
  const main=mainFirst(Object.keys(METHODS).filter(k=>!METHODS[k].world)).slice(0,6);
  ask.innerHTML=pick?`<h2>${X("Do you grind your own beans?","Moes o teu próprio café?","Maal je je eigen bonen?")}</h2><div class="askTwo"><button type="button" class="ghost" data-a2="whole">${X("Yes, I have a grinder","Sim, tenho moinho","Ja, ik heb een molen")}</button><button type="button" class="ghost" data-a2="pre">${X("No, I buy it ground","Não, compro já moído","Nee, ik koop het gemalen")}</button></div><div class="row spread"><button type="button" class="linkBtn" data-a2="back">Back</button><span class="hint">${X("2 of 2","2 de 2","2 van 2")}</span></div>`
   :`<h2>${X("What do you brew with most?","Com que fazes café mais vezes?","Waarmee zet je het vaakst koffie?")}</h2><p class="hint">${X("Two quick questions, so the amounts fit you. You can change this later under You.","Duas perguntas rápidas, para as quantidades baterem certo. Podes mudar depois em Tu.","Twee korte vragen, zodat de hoeveelheden kloppen. Je kunt dit later wijzigen bij Jij.")}</p>${who?"":`<p class="hint" id="askGuest">No account needed. What you save stays on this device.</p>`}<div class="askGrid">${main.map(k=>`<button type="button" class="ghost" data-a1="${k}">${window.CLART.brewer(k)}<span>${METHODS[k].name}</span></button>`).join("")}</div><div class="row spread"><button type="button" class="linkBtn" data-a2="skip">${X("Skip","Saltar","Overslaan")}</button><span class="hint">${X("1 of 2","1 de 2","1 van 2")}</span></div>`}
// kept as the lowest version, so the settings of an account you sign in to later always win over these two answers
function keepFirst(){const r=setupRev;saveSetup();if(!who)setupRev=r}
ask.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.a1){if(hasKey(METHODS,b.dataset.a1)){pick=b.dataset.a1;paintAsk();ask.querySelector("button").focus({preventScroll:true})}return}
  const a=b.dataset.a2;if(a==="back"){pick=null;paintAsk();return}
  setup.asked=true;if(a==="skip"){keepFirst();renderHome();return}
  const k=pick;pick=null;setup.usual=k;setup.ground=a;if(k!=="espresso"&&hasKey(MACHINES,"none"))setup.machine="none";keepFirst();refreshSetup();renderHome();
  if(k==="espresso"&&a==="whole"){openSetup();toast(X("Last step: pick your grinder and machine","Último passo: escolhe o teu moinho e a tua máquina","Laatste stap: kies je molen en machine"))}
  else toast(X("Ready. Tap a brewer to start.","Pronto. Toca num método para começar.","Klaar. Tik op een zetmethode om te beginnen."))});

// ---------- Care reminders ----------
// Counted in days, not cups: not everyone logs every cup. Kept in setup.care: {clean:{at,every},descale:{at,every}}.
const DAY=864e5,CARE={clean:{def:7,opts:[7,14,30],n:X("Clean the machine","Limpar a máquina","Maak de machine schoon"),how:X("Soak the basket and portafilter in hot water with espresso cleaner, and wipe the shower screen.","Põe o filtro e o porta-filtro de molho em água quente com detergente de espresso e limpa o chuveiro.","Laat het filterbakje en de filterhouder weken in heet water met espressoreiniger en veeg het douchezeefje schoon."),les:"clean"},
 descale:{def:60,opts:[30,60,90],n:X("Descale the machine","Descalcificar a máquina","Ontkalk de machine"),how:X("Follow your machine's manual and use a descaler made for coffee machines.","Segue o manual da máquina e usa um descalcificante próprio para máquinas de café.","Volg de handleiding en gebruik een ontkalker voor koffiemachines."),les:"water"}};
const careOf=k=>{const c=isObj(setup.care)&&isObj(setup.care[k])?setup.care[k]:{},now=Date.now(),t=v=>Number.isFinite(v)&&v>0&&v<=now?v:0;return {at:t(c.at),from:t(c.from),later:Number.isFinite(c.later)&&c.later<now+8*DAY?c.later:0,every:c.every===0||CARE[k].opts.includes(c.every)?c.every:CARE[k].def}};
function setCare(k,v){const all={};for(const x of Object.keys(CARE))all[x]=careOf(x);Object.assign(all[k],v);setup.care=all;saveSetup()}
const careOn=()=>hasMachine()&&(setup.done||shots.some(s=>!s.example));
function careDue(k){const c=careOf(k);if(!c.every||c.later>Date.now())return false;const from=c.at||c.from;return !!from&&Date.now()-from>=c.every*DAY}
const daysAgo=t=>{const n=Math.max(0,Math.round((new Date().setHours(12,0,0,0)-new Date(t).setHours(12,0,0,0))/DAY));return n===0?"Today":n===1?"Yesterday":`${n} days ago`};
X("Today","Hoje","Vandaag");X("Yesterday","Ontem","Gisteren");PT_RX.unshift([/^(\d+) days ago$/,"há $1 dias"],[/^Every (\d+) days$/,"A cada $1 dias"]);NL_RX.unshift([/^(\d+) days ago$/,"$1 dagen geleden"],[/^Every (\d+) days$/,"Elke $1 dagen"]);
const careCard=E("div","panel careDue");careCard.id="careDue";careCard.hidden=true;$("nextCup").after(careCard);
function paintCareCard(){const k=careOn()&&Object.keys(CARE).find(careDue);careCard.hidden=!k;if(!k)return;const C=CARE[k],c=careOf(k);
  careCard.innerHTML=`<h3>${C.n}</h3><p class="hint">${C.how}</p>${c.at?`<p class="hint"><span>${X("Last time:","Última vez:","Laatste keer:")}</span> <span>${daysAgo(c.at)}</span></p>`:""}<div class="row"><button type="button" data-care="${k}" data-do="done">${X("Done","Feito","Gedaan")}</button><button type="button" class="ghost" data-care="${k}" data-do="later">${X("Remind me in 3 days","Lembrar daqui a 3 dias","Over 3 dagen")}</button><button type="button" class="linkBtn" data-learn="${C.les}">${X("How?","Como?","Hoe?")}</button></div>`}
const careBox=E("details","panel fold");careBox.id="careBox";careBox.innerHTML=`<summary><h2>${X("Care reminders","Lembretes de manutenção","Onderhoudsherinneringen")}</h2></summary><div id="careRows"></div>`;$("backupPanel").before(careBox);
function paintCareBox(){careBox.hidden=!hasMachine();if(careBox.hidden)return;
  $("careRows").innerHTML=`<p class="hint">${X("A card on the Brew page tells you when it's time. It counts days, so you don't have to log every cup.","Um cartão na página Café avisa quando chega a altura. Conta dias, por isso não precisas de registar todos os cafés.","Een kaart op de koffiepagina zegt wanneer het tijd is. Hij telt dagen, dus je hoeft niet elk kopje te loggen.")}</p>`+Object.entries(CARE).map(([k,C])=>{const c=careOf(k);return `<div class="careRow"><div><b>${C.n}</b><br><span class="hint">${c.at?daysAgo(c.at):X("Not ticked yet","Ainda não marcado","Nog niet afgevinkt")}</span></div><label class="field"><span>${X("Remind me","Lembrar","Herinner mij")}</span><select data-careev="${k}">${C.opts.map(n=>`<option value="${n}"${n===c.every?" selected":""}>Every ${n} days</option>`).join("")}<option value="0"${c.every?"":" selected"}>${X("Never","Nunca","Nooit")}</option></select></label><button type="button" class="ghost" data-care="${k}" data-do="done">${X("Done today","Feito hoje","Vandaag gedaan")}</button></div>`}).join("")}
document.addEventListener("click",e=>{const b=e.target.closest("[data-care]");if(!b||!hasKey(CARE,b.dataset.care))return;const k=b.dataset.care,old=careOf(k);
  if(b.dataset.do==="done"){setCare(k,{at:Date.now(),later:0});toast(X("Noted. Next reminder is set.","Anotado. O próximo lembrete está marcado.","Genoteerd. De volgende herinnering staat klaar."),()=>{setCare(k,old);paintCareCard();paintCareBox()})}else setCare(k,{later:Date.now()+3*DAY});
  paintCareCard();paintCareBox()});
careBox.addEventListener("change",e=>{const k=e.target.dataset.careev;if(hasKey(CARE,k)){setCare(k,{every:+e.target.value,from:careOf(k).from||Date.now()});paintCareCard();paintCareBox()}});
// the count starts the first day you use the app with a machine
function careStart(){if(!careOn()||Object.keys(CARE).every(k=>careOf(k).from||careOf(k).at))return;const all={};for(const k of Object.keys(CARE)){all[k]=careOf(k);all[k].from=all[k].from||Date.now()}setup.care=all;keepFirst()}

// ---------- Journal: find a cup ----------
let jq="";const jBox=E("div","lfind");jBox.hidden=true;jBox.innerHTML=`<input id="jSearch" type="search" autocomplete="off" maxlength="60" placeholder="${X("Search: coffee, brewer or note","Procurar: café, método ou nota","Zoek: koffie, zetmethode of notitie")}" aria-label="${X("Search your journal","Procurar no diário","Zoek in je dagboek")}">`;$("jKinds").before(jBox);
const plainT=t=>String(t??"").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"");
jFind=s=>{if(!jq)return true;const n=brewName(s),t=plainT([n,trText(n)||"",s.bean!=null&&s.bean!==""?beanName(s.bean):"",s.notes,...(Array.isArray(s.flavours)?s.flavours:[])].join(" "));return jq.split(/\s+/).every(w=>t.includes(w))};
$("jSearch").addEventListener("input",()=>{jq=plainT($("jSearch").value).trim();jShow=20;renderJournal()});
const _jr=renderJournal;renderJournal=function(){jBox.hidden=shots.length<8;if(jBox.hidden&&jq){jq="";$("jSearch").value=""}_jr();
  if(jq&&!$("journal").querySelector(".jrow"))$("journal").innerHTML=`<div class="panel"><h3>${X("No cups found","Nenhum café encontrado","Geen koffie gevonden")}</h3><p class="hint">${X("Try fewer letters, or the name of the coffee.","Tenta menos letras, ou o nome do café.","Probeer minder letters, of de naam van de koffie.")}</p></div>`};

X("Browse all brands","Ver todas as marcas","Alle merken bekijken");X("Type in a bag yourself","Escrever um pacote à mão","Zelf een zak invullen");

// ---------- Currency in the cost calculator ----------
const cur=E("label","field",`<span>${X("Currency","Moeda","Valuta")}</span><select id="tcCur">${Object.keys(CURS).map(c=>`<option value="${c}">${c}</option>`).join("")}</select>`);
$("tcPrice").closest(".grid").append(cur);$("tcCur").value=curOf();
$("tcCur").onchange=()=>{setup.cur=$("tcCur").value;saveSetup();tools()};tools();

const _home=renderHome;renderHome=function(){_home();careStart();paintAsk();if(newHere())$("askHint").hidden=true;paintCareCard()};
const _you=renderYou;renderYou=function(){_you();paintCareBox();$("tcCur").value=curOf()};
paintNav();if(page==="brew")renderHome();
if(LANGS[setup.lang])["browseLib","addBag"].forEach(id=>trTree($(id))); // these texts were on the page before X() knew them
})();

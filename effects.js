// Café Lab: two interactive teaching pictures for Learn, in plain SVG and CSS (no libraries, no network).
// 1. Exploded views: tap to take a portafilter or a moka pot apart and see what each part does.
// 2. Before/after sliders: drag to compare a fast shot's crema with a good one, and channelling with an even flow.
// Every text here is a fixed string from this file; app.js translates it (PT/NL below) as it reaches the page.
// Reduced motion: no animation, the exploded view simply starts taken apart.
(function(){
"use strict";
const still=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const S='stroke="var(--ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const COFFEE="#6b4029",COFFEE_TOP="#7d4c30";
const holes=(x0,x1,y,step,r)=>{let h="";for(let x=x0;x<=x1;x+=step)h+=`<circle cx="${x}" cy="${y}" r="${r}"/>`;return h};

// ---------- exploded views ----------
// Each part: its drawing, where it sits put together (a) and taken apart (e), in SVG units down the page.
const EXPLODE={
 porta:{view:"0 0 320 280",label:"A portafilter, taken apart",parts:[
  {a:60,e:0,b:38,svg:`<g ${S}><rect x="60" y="18" width="140" height="40" rx="8" fill="var(--surface)"/><path d="M84 30h92" stroke-width="1.5" opacity=".45"/><rect x="78" y="56" width="104" height="8" rx="3" fill="var(--ink)"/></g>`,
   n:"Group head and gasket",d:"The machine's outlet. The rubber gasket seals the portafilter: replace it when it gets hard or the portafilter leaks."},
  {a:60,e:26,b:66,svg:`<g ${S}><rect x="82" y="64" width="96" height="5" rx="2" fill="var(--sunk)"/></g><g fill="var(--ink)" opacity=".55">${holes(88,172,66.5,7,1)}</g>`,
   n:"Shower screen",d:"Spreads the hot water evenly over the coffee. Brush it after use and soak it now and then."},
  {a:60,e:58,b:78,svg:`<g ${S}><path d="M88 71h84v14H88z" fill="${COFFEE}"/><path d="M88 71h84" stroke="${COFFEE_TOP}" stroke-width="3"/></g><g fill="#a87650" opacity=".7"><circle cx="100" cy="78" r="1.2"/><circle cx="118" cy="81" r="1"/><circle cx="137" cy="76" r="1.2"/><circle cx="156" cy="80" r="1"/></g>`,
   n:"Coffee puck",d:"Ground coffee, spread evenly and tamped flat and level. Most shot problems start here."},
  {a:60,e:96,b:82,svg:`<g ${S}><path d="M84 68h92l-4 22a6 6 0 0 1-6 5H94a6 6 0 0 1-6-5z" fill="none"/><path d="M82 68h96" stroke-width="3"/></g><g fill="var(--ink)" opacity=".6">${holes(98,162,92.5,6,.9)}</g>`,
   n:"Basket",d:"Hundreds of tiny holes hold the coffee back and let the espresso through. A pressurized (dual-wall) basket has only one hole underneath."},
  {a:60,e:136,b:86,svg:`<g ${S}><path d="M74 66h112v14c0 14-10 22-24 22h-64c-14 0-24-8-24-22z" fill="var(--surface)"/><path d="M186 76h22l82 6v10l-82 4h-22" fill="var(--espresso)"/><path d="M116 102v8h28v-8" fill="var(--surface)"/><path d="M120 110l-4 10M140 110l4 10" stroke-width="3"/></g>`,
   n:"Portafilter and spouts",d:"Holds the basket and locks into the group head. Rinse and wipe it after every shot."}],
  tips:["Lock the portafilter in firmly: a loose fit leaks and can spray hot water.","The group head and the portafilter get very hot: hold the handle only."]},
 moka:{view:"0 0 300 300",label:"A moka pot, taken apart",parts:[
  {a:40,e:0,b:56,svg:`<g ${S}><path d="M104 20h72l-4 6h-64z" fill="var(--sunk)"/><path d="M98 26h84l-8 60h-68z" fill="var(--surface)"/><path d="M98 26l-14 10 8 4" fill="var(--surface)"/><path d="M182 34h16a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6h-20" fill="none" stroke-width="7" stroke="var(--espresso)"/><path d="M140 40v40" stroke-width="5" stroke="var(--muted)"/><path d="M114 30v52M166 30v52" stroke-width="1.5" opacity=".35"/></g>`,
   n:"Upper chamber",d:"The coffee rises up the central column and collects here. Open the lid now and then to watch it come."},
  {a:40,e:18,b:89,svg:`<g ${S}><rect x="104" y="86" width="72" height="5" rx="2" fill="var(--ink)"/><rect x="106" y="91" width="68" height="3" rx="1" fill="var(--sunk)"/></g>`,
   n:"Gasket and filter plate",d:"Seal the pot and keep grounds out of the cup. Replace the rubber gasket when it hardens or the pot leaks."},
  {a:40,e:44,b:110,svg:`<g ${S}><path d="M108 96h64l-4 24h-56z" fill="var(--surface)"/><path d="M110 98h60l-1 6h-58z" fill="${COFFEE}" stroke="none"/><path d="M106 96h68" stroke-width="3"/><path d="M134 120h12v30h-12z" fill="var(--surface)"/></g>`,
   n:"Funnel basket",d:"Fill it with coffee and level it off. Don't press it down."},
  {a:40,e:104,b:140,svg:`<g ${S}><path d="M102 100h76l10 70H92z" fill="var(--surface)"/><path d="M98 132h84" stroke="#7fb3cf" stroke-width="2" stroke-dasharray="5 4"/><circle cx="182" cy="124" r="5" fill="var(--gold)"/><path d="M118 104v62M162 104v62" stroke-width="1.5" opacity=".35"/></g>`,
   n:"Boiler",d:"Fill it with water to just under the safety valve, never over it."}],
  tips:["Use a medium-fine moka grind and medium-low heat with the lid open. Take it off the heat as soon as it starts to gurgle.","Never block the safety valve, and let the pot cool before you open it: the base is under pressure and very hot."]}
};
// moka: the boiler is drawn last so it hides the funnel's stem when the pot is put together
const tr=t=>(typeof trText==="function"&&trText(t))||t;
function explodeSVG(key,open){const x=EXPLODE[key];return `<svg viewBox="${x.view}" class="fxEx${open?" open":""}" role="img" aria-label="${tr(x.label)}">${x.parts.map((p,i)=>{
  const mid=p.b;
  return `<g class="fxPart" style="--a:${p.a}px;--e:${p.e}px;--i:${i}">${p.svg}<g class="fxNum"><circle cx="34" cy="${mid}" r="10" fill="var(--crema)"/><text x="34" y="${mid+4}" text-anchor="middle" fill="var(--on-crema)">${i+1}</text></g></g>`}).join("")}</svg>`}
function explodeHTML(key){const x=EXPLODE[key],open=still();
  return `<div class="fxBox" data-fx="${key}"><div class="fxStage">${explodeSVG(key,open)}</div>
  <button type="button" class="ghost fxToggle" aria-pressed="${open}">${open?"Put it together":"Take it apart"}</button>
  <ol class="fxLegend">${x.parts.map(p=>`<li><b>${p.n}</b> ${p.d}</li>`).join("")}</ol></div>`}

// ---------- before/after sliders ----------
const cup=(id,crema,extra)=>`<svg viewBox="0 0 300 190" aria-hidden="true"><defs><radialGradient id="${id}" cx=".45" cy=".42" r=".6">${crema}</radialGradient></defs>
  <ellipse cx="150" cy="100" rx="132" ry="80" fill="var(--surface)" stroke="var(--ink)" stroke-width="2"/><ellipse cx="150" cy="100" rx="108" ry="64" fill="var(--sunk)" opacity=".7"/>
  <path d="M232 76c26-6 40 4 38 18s-20 20-40 14" fill="none" stroke="var(--ink)" stroke-width="9" stroke-linecap="round"/><path d="M232 76c26-6 40 4 38 18s-20 20-40 14" fill="none" stroke="var(--surface)" stroke-width="5" stroke-linecap="round"/>
  <circle cx="150" cy="92" r="66" fill="var(--surface)" stroke="var(--ink)" stroke-width="2"/><circle cx="150" cy="92" r="58" fill="url(#${id})"/>${extra}</svg>`;
const bubbles=(n,seed,rMin,rMax,fill,op)=>{let s=seed,out="";const rnd=()=>(s=(s*9301+49297)%233280)/233280;for(let i=0;i<n;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*50,r=rMin+rnd()*(rMax-rMin);out+=`<circle cx="${(150+Math.cos(a)*d).toFixed(1)}" cy="${(92+Math.sin(a)*d).toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" opacity="${op}"/>`}return out};
const COMPARE={
 crema:{label:"Crema of a fast shot next to a good one",
  a:cup("fxCa",`<stop offset="0" stop-color="#d9b98a"/><stop offset=".75" stop-color="#cfa877"/><stop offset="1" stop-color="#8a5a34"/>`,
     `<path d="M118 70c10-8 24-6 30 2s-4 20-16 18-20-12-14-20z" fill="#3a2416" opacity=".85"/><path d="M168 104c8-4 16 0 16 8s-10 12-16 8-6-12 0-16z" fill="#3a2416" opacity=".8"/>${bubbles(26,7,2.5,6,"#f1e2c6",.75)}`),
  b:cup("fxCb",`<stop offset="0" stop-color="#c98a4b"/><stop offset=".6" stop-color="#a0612f"/><stop offset="1" stop-color="#6b3a1c"/>`,
     `${bubbles(90,3,.6,1.6,"#5a2e14",.55)}${bubbles(40,11,.5,1.1,"#e0ad74",.6)}<path d="M112 84c14-10 30-12 46-4" fill="none" stroke="#e0ad74" stroke-width="3" stroke-linecap="round" opacity=".45"/>`),
  la:"Fast shot: pale, thin, big bubbles",lb:"Good shot: hazelnut, fine, lasting",
  cap:"Pale, thin crema that breaks up fast often means a fast, under-extracted shot or old beans. Taste still comes first."},
 channel:{label:"A shot seen from below: channelling next to an even flow",
  a:`<svg viewBox="0 0 300 190" aria-hidden="true"><g stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"><path d="M70 30h160l-8 36a10 10 0 0 1-10 8H88a10 10 0 0 1-10-8z" fill="var(--surface)"/><path d="M84 62h132" stroke="#c9a06a" stroke-width="9"/><path d="M96 62h20M170 62h28" stroke="#e8cf9e" stroke-width="9"/></g>
     <g stroke="#b0763f" stroke-width="2.5" stroke-linecap="round" fill="none"><path d="M120 74c-6 30-30 60-58 80"/><path d="M186 74c10 24 34 44 62 54"/><path d="M150 76v100" stroke-width="4" stroke="#6b3a1c"/></g>
     <g fill="#b0763f">${[[80,120],[70,140],[226,112],[240,124],[60,160],[252,140],[96,104]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.5"/>`).join("")}</g></svg>`,
  b:`<svg viewBox="0 0 300 190" aria-hidden="true"><g stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"><path d="M70 30h160l-8 36a10 10 0 0 1-10 8H88a10 10 0 0 1-10-8z" fill="var(--surface)"/><path d="M84 62h132" stroke="#8a4a22" stroke-width="9"/></g>
     <path d="M110 74c12 10 24 18 30 34h20c6-16 18-24 30-34z" fill="#a0612f" opacity=".9"/><path d="M144 106c2 30 2 50 0 74h12c-2-24-2-44 0-74z" fill="#7a431f"/><path d="M147 108v68" stroke="#d6a46a" stroke-width="1.5" opacity=".7"/></svg>`,
  la:"Channelling: spurts and pale spots",lb:"Even: one steady stream",
  cap:"Seen from below with a bottomless portafilter. Spurts and pale patches mean the water found a shortcut through the puck: improve your puck prep."}
};
function compareHTML(key){const c=COMPARE[key];
  return `<figure class="fxCmp" data-cmp="${key}" style="--p:50%"><div class="fxCmpStage" role="img" aria-label="${tr(c.label)}"><div class="fxCmpB">${c.b}</div><div class="fxCmpA">${c.a}</div>
  <div class="fxCmpLine" aria-hidden="true"><span></span></div><span class="fxTag l">${c.la}</span><span class="fxTag r">${c.lb}</span></div>
  <input type="range" min="0" max="100" value="50" class="fxRange" aria-label="${tr("Compare the two pictures")}">
  <figcaption class="hint">${c.cap}</figcaption></figure>`}

// ---------- wiring ----------
function wireExplode(box){const svg=box.querySelector("svg"),btn=box.querySelector(".fxToggle");
  const set=open=>{svg.classList.toggle("open",open);btn.setAttribute("aria-pressed",String(open));btn.textContent=open?"Put it together":"Take it apart"};
  btn.addEventListener("click",()=>set(!svg.classList.contains("open")));
  svg.addEventListener("click",()=>set(!svg.classList.contains("open")));
  if(!still())setTimeout(()=>{if(box.isConnected&&!svg.classList.contains("open"))set(true)},650)}
function wireCompare(fig){const stage=fig.querySelector(".fxCmpStage"),range=fig.querySelector(".fxRange");
  const put=v=>{v=Math.max(0,Math.min(100,v));fig.style.setProperty("--p",v+"%");range.value=String(Math.round(v))};
  range.addEventListener("input",()=>put(+range.value));
  let drag=false;const at=e=>{const r=stage.getBoundingClientRect();put((e.clientX-r.left)/r.width*100)};
  stage.addEventListener("pointerdown",e=>{drag=true;try{stage.setPointerCapture(e.pointerId)}catch{}at(e)});
  stage.addEventListener("pointermove",e=>{if(drag)at(e)});
  const stop=()=>{drag=false};stage.addEventListener("pointerup",stop);stage.addEventListener("pointercancel",stop);
  // a short hint that it moves: 50 → 25 → 75 → 50, once
  if(!still()){fig.classList.add("glide");const seq=[25,75,50];let i=0;const step=()=>{if(drag||!fig.isConnected||i>=seq.length){fig.classList.remove("glide");return}put(seq[i++]);setTimeout(step,700)};setTimeout(step,500)}}

// The lessons. They join the Gear and Tasting lists in Learn, and the moka pot also the Guides list.
const LESSONS=[
 ["parts-porta","What's inside a portafilter","Tap to take it apart.",EXPLODE.porta.tips,"explode","porta"],
 ["parts-moka","What's inside a moka pot","Tap to take it apart.",EXPLODE.moka.tips,"explode","moka"]];
function install(){
  if(typeof LEARN==="undefined"||typeof ART==="undefined")return;
  for(const [id,t,sub,tips,kind,key] of LESSONS){if(LEARN.some(l=>l[0]===id))continue;
    ART[id]=explodeSVG(key,true).replace(/<g class="fxNum">.*?<\/text><\/g>/g,"").replace(/ role="img" aria-label="[^"]*"/,' aria-hidden="true"');LEARN.push([id,t,sub,tips]);}
  const g=typeof LGROUPS!=="undefined"&&LGROUPS.find(x=>x[0]==="Gear");if(g)for(const id of ["parts-porta","parts-moka"])if(!g[1].includes(id))g[1].unshift(id);
  if(typeof S_LEARN!=="undefined"&&!S_LEARN.includes("parts-moka")){const i=S_LEARN.indexOf("methods");S_LEARN.splice(i<0?S_LEARN.length:i+1,0,"parts-moka")}
  try{if(typeof renderLearn==="function")renderLearn()}catch(e){}
  try{if(typeof renderGuides==="function"&&document.getElementById("s-guides")&&!document.getElementById("s-guides").hidden)renderGuides()}catch(e){}}
// app.js calls this after it opens a lesson: add the moving picture that belongs to it
function mount(art,body){if(!body)return;const sa=document.getElementById("sheetArt");
  const ls=LESSONS.find(l=>l[0]===art);
  if(ls){if(sa){sa.hidden=true;sa.innerHTML=""}body.insertAdjacentHTML("afterbegin",explodeHTML(ls[5]));
    const h=body.querySelector("#sheetTitle");const box=body.querySelector(".fxBox");if(h&&box)h.after(box);wireExplode(box);return}
  if(COMPARE[art]){const ul=body.querySelector("ul");(ul||body.lastElementChild||body).insertAdjacentHTML(ul?"beforebegin":"beforeend",compareHTML(art));wireCompare(body.querySelector(".fxCmp"))}}
window.FX={mount,explodeHTML,compareHTML};

// ---------- Portuguese and Dutch ----------
const add=(D,o)=>{if(!D)return;for(const k in o)if(!Object.prototype.hasOwnProperty.call(D,k))D[k]=o[k]};
try{
add(PT,{"What's inside a portafilter":"O que há dentro de um porta-filtro","What's inside a moka pot":"O que há dentro de uma cafeteira moka","Tap to take it apart.":"Toca para a desmontar.","Take it apart":"Desmontar","Put it together":"Montar",
 "Group head and gasket":"Grupo e borracha","The machine's outlet. The rubber gasket seals the portafilter: replace it when it gets hard or the portafilter leaks.":"A saída da máquina. A borracha veda o porta-filtro: troca-a quando endurecer ou o porta-filtro começar a pingar.",
 "Shower screen":"Chuveiro","Spreads the hot water evenly over the coffee. Brush it after use and soak it now and then.":"Espalha a água quente por igual sobre o café. Escova-o depois de usar e põe-no de molho de vez em quando.",
 "Coffee puck":"Pastilha de café","Ground coffee, spread evenly and tamped flat and level. Most shot problems start here.":"Café moído, distribuído por igual e calcado plano e nivelado. A maioria dos problemas começa aqui.",
 "Basket":"Filtro","Hundreds of tiny holes hold the coffee back and let the espresso through. A pressurized (dual-wall) basket has only one hole underneath.":"Centenas de furinhos seguram o café e deixam passar o espresso. Um filtro pressurizado (parede dupla) tem só um furo por baixo.",
 "Portafilter and spouts":"Porta-filtro e bicos","Holds the basket and locks into the group head. Rinse and wipe it after every shot.":"Segura o filtro e encaixa no grupo. Passa-o por água e limpa-o depois de cada café.",
 "Lock the portafilter in firmly: a loose fit leaks and can spray hot water.":"Encaixa bem o porta-filtro: se ficar folgado, pinga e pode salpicar água quente.","The group head and the portafilter get very hot: hold the handle only.":"O grupo e o porta-filtro ficam muito quentes: pega só pelo cabo.",
 "Upper chamber":"Depósito de cima","The coffee rises up the central column and collects here. Open the lid now and then to watch it come.":"O café sobe pela coluna central e junta-se aqui. Abre a tampa de vez em quando para o ver chegar.",
 "Gasket and filter plate":"Borracha e placa filtrante","Seal the pot and keep grounds out of the cup. Replace the rubber gasket when it hardens or the pot leaks.":"Vedam a cafeteira e seguram as borras. Troca a borracha quando endurecer ou a cafeteira verter.",
 "Funnel basket":"Funil","Fill it with coffee and level it off. Don't press it down.":"Enche-o de café e nivela. Não calques.",
 "Boiler":"Depósito de baixo","Fill it with water to just under the safety valve, never over it.":"Enche-o de água até logo abaixo da válvula de segurança, nunca acima.",
 "Use a medium-fine moka grind and medium-low heat with the lid open. Take it off the heat as soon as it starts to gurgle.":"Usa moagem para moka e lume médio-baixo com a tampa aberta. Tira do lume mal comece a borbulhar.",
 "Never block the safety valve, and let the pot cool before you open it: the base is under pressure and very hot.":"Nunca tapes a válvula de segurança e deixa a cafeteira arrefecer antes de a abrir: a base está sob pressão e muito quente.",
 "Fast shot: pale, thin, big bubbles":"Café rápido: claro, fino, bolhas grandes","Good shot: hazelnut, fine, lasting":"Bom café: avelã, fino, duradouro",
 "Pale, thin crema that breaks up fast often means a fast, under-extracted shot or old beans. Taste still comes first.":"Crema clara e fina que desaparece depressa costuma indicar um café rápido, pouco extraído, ou grão velho. O sabor vem sempre primeiro.",
 "Channelling: spurts and pale spots":"Canalização: esguichos e manchas claras","Even: one steady stream":"Por igual: um fio constante",
 "Seen from below with a bottomless portafilter. Spurts and pale patches mean the water found a shortcut through the puck: improve your puck prep.":"Visto por baixo com um porta-filtro sem fundo. Esguichos e manchas claras mostram que a água encontrou um atalho pela pastilha: melhora a preparação.",
 "Compare the two pictures":"Comparar as duas imagens","A portafilter, taken apart":"Um porta-filtro desmontado","A moka pot, taken apart":"Uma cafeteira moka desmontada","Crema of a fast shot next to a good one":"A crema de um café rápido ao lado de um bom","A shot seen from below: channelling next to an even flow":"Um café visto por baixo: canalização ao lado de um fluxo por igual"});
add(NL,{"What's inside a portafilter":"Wat zit er in een portafilter","What's inside a moka pot":"Wat zit er in een mokapot","Tap to take it apart.":"Tik om hem uit elkaar te halen.","Take it apart":"Uit elkaar halen","Put it together":"In elkaar zetten",
 "Group head and gasket":"Zetgroep en rubber","The machine's outlet. The rubber gasket seals the portafilter: replace it when it gets hard or the portafilter leaks.":"De uitloop van de machine. Het rubber sluit de portafilter af: vervang het als het hard wordt of de portafilter lekt.",
 "Shower screen":"Douchezeefje","Spreads the hot water evenly over the coffee. Brush it after use and soak it now and then.":"Verdeelt het hete water gelijkmatig over de koffie. Borstel het na gebruik en laat het af en toe weken.",
 "Coffee puck":"Koffiepuck","Ground coffee, spread evenly and tamped flat and level. Most shot problems start here.":"Gemalen koffie, gelijk verdeeld en vlak aangedrukt. De meeste shotproblemen beginnen hier.",
 "Basket":"Filtermandje","Hundreds of tiny holes hold the coffee back and let the espresso through. A pressurized (dual-wall) basket has only one hole underneath.":"Honderden gaatjes houden de koffie tegen en laten de espresso door. Een drukfilter (dubbelwandig) heeft maar één gaatje aan de onderkant.",
 "Portafilter and spouts":"Portafilter en uitloop","Holds the basket and locks into the group head. Rinse and wipe it after every shot.":"Houdt het mandje vast en klikt in de zetgroep. Spoel en veeg hem na elke shot schoon.",
 "Lock the portafilter in firmly: a loose fit leaks and can spray hot water.":"Draai de portafilter stevig vast: los zit hij lek en kan hij heet water spuiten.","The group head and the portafilter get very hot: hold the handle only.":"De zetgroep en de portafilter worden erg heet: pak alleen het handvat vast.",
 "Upper chamber":"Bovenste kan","The coffee rises up the central column and collects here. Open the lid now and then to watch it come.":"De koffie stijgt door de middelste buis en verzamelt zich hier. Open het deksel af en toe om te kijken.",
 "Gasket and filter plate":"Rubber en filterplaatje","Seal the pot and keep grounds out of the cup. Replace the rubber gasket when it hardens or the pot leaks.":"Sluiten de pot af en houden het koffiedik uit je kopje. Vervang het rubber als het hard wordt of de pot lekt.",
 "Funnel basket":"Trechter","Fill it with coffee and level it off. Don't press it down.":"Vul hem met koffie en strijk hem vlak. Niet aandrukken.",
 "Boiler":"Waterreservoir","Fill it with water to just under the safety valve, never over it.":"Vul het met water tot net onder het veiligheidsventiel, nooit erboven.",
 "Use a medium-fine moka grind and medium-low heat with the lid open. Take it off the heat as soon as it starts to gurgle.":"Gebruik een mokamaling en laag tot middelhoog vuur met het deksel open. Haal hem van het vuur zodra hij begint te pruttelen.",
 "Never block the safety valve, and let the pot cool before you open it: the base is under pressure and very hot.":"Blokkeer nooit het veiligheidsventiel en laat de pot afkoelen voor je hem openmaakt: de onderkant staat onder druk en is erg heet.",
 "Fast shot: pale, thin, big bubbles":"Snelle shot: licht, dun, grote bellen","Good shot: hazelnut, fine, lasting":"Goede shot: hazelnootbruin, fijn, blijvend",
 "Pale, thin crema that breaks up fast often means a fast, under-extracted shot or old beans. Taste still comes first.":"Lichte, dunne crema die snel verdwijnt wijst vaak op een snelle, onderge-extraheerde shot of oude bonen. Smaak gaat altijd voor.",
 "Channelling: spurts and pale spots":"Channeling: spuiten en lichte plekken","Even: one steady stream":"Gelijkmatig: één rustige straal",
 "Seen from below with a bottomless portafilter. Spurts and pale patches mean the water found a shortcut through the puck: improve your puck prep.":"Van onderen gezien met een bodemloze portafilter. Spuiten en lichte plekken betekenen dat het water een kortere weg door de puck vond: verbeter je puckvoorbereiding.",
 "Compare the two pictures":"Vergelijk de twee afbeeldingen","A portafilter, taken apart":"Een portafilter uit elkaar gehaald","A moka pot, taken apart":"Een mokapot uit elkaar gehaald","Crema of a fast shot next to a good one":"Crema van een snelle shot naast die van een goede","A shot seen from below: channelling next to an even flow":"Een shot van onderen gezien: channeling naast een gelijkmatige stroom"});
}catch(e){}
install();
})();

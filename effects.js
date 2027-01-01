// Café Lab: two interactive teaching pictures for Learn, in plain SVG and CSS (no libraries, no network).
// 1. Exploded views: tap to take a portafilter or a moka pot apart and see what each part does.
// 2. Before/after sliders: drag to compare a fast shot's crema with a good one, and channelling with an even flow.
// Every text here is a fixed string from this file; app.js translates it (PT/NL below) as it reaches the page.
// Reduced motion: no animation, the exploded view simply starts taken apart.
(function(){
"use strict";
const still=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
// The materials and shapes come from art.js, so these pictures match all the others.
const K=window.CLART&&window.CLART.kit;if(!K)return;
const {m,el,ci,re,pa,ln,fr,cyl,sh,dots,cupTop,GRAIN}=K;
const ring=(cx,cy,rx,ry,r)=>{let h="";const n=Math.round(rx/2.6);for(let i=0;i<n;i++){const a=i/n*6.283;h+=ci(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry,r,"#4A525C")}return h};

// ---------- exploded views ----------
// Each part: its drawing, where it sits put together (a) and taken apart (e), in SVG units down the page.
// You look slightly from above, so lower parts are drawn first. "front" is the near wall of the last part: it hides
// what sits inside it once everything is put together.
const EXPLODE={
 porta:{view:"0 0 320 280",label:"A portafilter, taken apart",parts:[
  {a:74,e:4,b:36,svg:`${cyl(130,52,50,61,"#17191C","#2C3138",.12)}${cyl(130,20,68,46,m("Steel"),m("SteelV"),.12)}${fr(130,46,68,53,58,m("Steel"),.12)}${el(130,20,40,4.6,"#8E98A4",'opacity=".45"')}${ln("M64 28A68 8.2 0 0 0 196 28","#fff",1.4,'opacity=".6"')}`,
   n:"Group head and gasket",d:"The machine's outlet. The rubber gasket seals the portafilter: replace it when it gets hard or the portafilter leaks."},
  {a:52,e:28,b:66,svg:`${cyl(130,64,48,68,m("Steel"),m("SteelV"),.13)}<g opacity=".7">${ring(130,64,41,5.1,.95)}${ring(130,64,30,3.7,.9)}${ring(130,64,18,2.2,.85)}${ci(130,64,1.6,"#4A525C")}</g>`,
   n:"Shower screen",d:"Spreads the hot water evenly over the coffee. Brush it after use and soak it now and then."},
  {a:58,e:57,b:79,svg:`${cyl(130,73,42,88,m("Ground"),m("GroundTop"),.13)}${dots(60,21,130,82,40,8,.4,.9,GRAIN,.55)}${dots(40,8,130,73,38,4.4,.35,.8,GRAIN,.7)}`,
   n:"Coffee puck",d:"Ground coffee, spread evenly and tamped flat and level. Most shot problems start here."},
  {a:58,e:94,b:82,svg:`${fr(130,70,46,94,41,m("Steel"),.13)}<g opacity=".6">${[0,1,2,3,4,5,6,7,8,9,10,11,12].map(i=>{const t=(i-6)/6*38;return ci(130+t,93+4.6*Math.sqrt(1-Math.pow(t/41,2)),.9,"#3A414A")}).join("")}</g>${el(130,70,50,6.6,m("SteelV"))}${el(130,70.6,44,5.4,m("SteelIn"))}`,
   n:"Basket",d:"Hundreds of tiny holes hold the coffee back and let the espresso through. A pressurized (dual-wall) basket has only one hole underneath."},
  {a:60,e:138,b:86,svg:`${el(130,68,57,7.6,m("SteelV"))}${el(130,68.8,51,6.4,m("SteelIn"))}`,
   front:`${ln("M126 104c0 9-12 8-13 17M134 104c0 9 12 8 13 17","#7F8894",9)}${ln("M126 104c0 9-12 8-13 17M134 104c0 9 12 8 13 17","#D5DAE0",5.6)}${re(178,75,26,9,3,m("SteelV"))}${pa("M200 73.5c10-4 48-4 82-1.6a9.5 9.5 0 0 1 0 19c-30 2-62 1.6-82-3.4z",m("DarkV"))}${ln("M210 76.5c20-2 44-1.6 66-.4","#fff",2,'opacity=".28"')}${pa("M73 82C76 96 92 107 112 107H148C168 107 184 96 187 82Z",m("Steel"))}<path d="M73 68A57 7.6 0 0 0 187 68V83A57 7.6 0 0 1 73 83Z" fill="${m("Steel")}"/>${ln("M73 83.4A57 7.6 0 0 0 187 83.4","#6F7884",1.2,'opacity=".6"')}<path d="M73 68A57 7.6 0 0 0 187 68L181 68.8A51 6.4 0 0 1 79 68.8Z" fill="${m("SteelV")}"/>${re(70,74,8,6,2,m("SteelV"))}`,
   n:"Portafilter and spouts",d:"Holds the basket and locks into the group head. Rinse and wipe it after every shot."}],
  tips:["Lock the portafilter in firmly: a loose fit leaks and can spray hot water.","The group head and the portafilter get very hot: hold the handle only."]},
 moka:{view:"0 0 300 300",label:"A moka pot, taken apart",parts:[
  {a:58,e:4,b:54,svg:`${pa("M174 32h22c10 0 13 5 11 13l-7 28c-1.4 5-9 4-8-1l5.4-24h-22z",m("DarkV"))}${ln("M180 36h15c5 0 7 2 6.4 6","#fff",1.6,'opacity=".25"')}${pa("M102 34L82 26l18 24z",m("SteelV"))}
   ${pa("M98 30H182L174 84H106Z","#AEB7C1")}${pa("M98 30H116L120 84H106Z","#C6CED6")}${pa("M116 30H140V84H120Z","#F1F4F6")}${pa("M140 30H164L160 84H140Z","#D2D8DE")}${pa("M164 30H182L174 84H160Z","#8E98A4")}${pa("M106 84H174L176 90H104Z",m("Steel"))}
   ${pa("M98 30L112 16H168L182 30Z","#DDE2E7")}${pa("M116 30L124 16H140V30Z","#F7F9FA")}${pa("M164 30L156 16H168L182 30Z","#9BA5B0")}${re(133,3,14,14,4.5,m("Dark"))}${ln("M98 30.4H182","#7F8894",1.2,'opacity=".6"')}`,
   n:"Upper chamber",d:"The coffee rises up the central column and collects here. Open the lid now and then to watch it come."},
  {a:44,e:26,b:90,svg:`${cyl(140,90,34,95,"#2A2E34","#454C56",.14)}${el(140,90,25,3.3,m("SteelV"))}<g opacity=".7">${ring(140,90,19,2.4,.9)}${ring(140,90,10,1.3,.85)}</g>`,
   n:"Gasket and filter plate",d:"Seal the pot and keep grounds out of the cup. Replace the rubber gasket when it hardens or the pot leaks."},
  {a:40,e:52,b:112,svg:`${cyl(140,122,5.5,152,m("Steel"),0,.3)}${pa("M112 116C116 124 130 126 133 128H147C150 126 164 124 168 116Z",m("Steel"))}${fr(140,100,33,117,28.5,m("Steel"),.14)}${el(140,100,36,5.2,m("SteelV"))}${el(140,100.4,31,4.2,m("GroundTop"))}${dots(34,13,140,100.4,28,3.4,.35,.85,GRAIN,.7)}`,
   n:"Funnel basket",d:"Fill it with coffee and level it off. Don't press it down."},
  {a:40,e:112,b:142,svg:`${el(140,102,37,5.4,m("SteelV"))}${el(140,102.6,33,4.4,"#5F6873")}`,
   front:`${pa("M103 102A37 5.4 0 0 0 177 102V110H103Z",m("Steel"))}${pa("M101 110H179L190 172H90Z","#AEB7C1")}${pa("M101 110H118L114 172H90Z","#BFC7D0")}${pa("M118 110H141V172H114Z","#EEF1F4")}${pa("M141 110H163L167 172H141Z","#CDD4DB")}${pa("M163 110H179L190 172H167Z","#87919D")}${re(99,107,82,6,2.5,m("SteelV"))}${ln("M97 136H183","#4E9CC9",2,'stroke-dasharray="5 5" opacity=".9"')}${ci(178,128,5.6,"#8A5121")}${ci(177.4,127.2,4.4,"#D99A5B")}${ci(176.6,126.4,1.5,"#F6D9B4")}`,
   n:"Boiler",d:"Fill it with water to just under the safety valve, never over it."}],
  tips:["Use a medium-fine moka grind and medium-low heat with the lid open. Take it off the heat as soon as it starts to gurgle.","Never block the safety valve, and let the pot cool before you open it: the base is under pressure and very hot."]}
};
const tr=t=>(typeof trText==="function"&&trText(t))||t;
function explodeSVG(key,open){const x=EXPLODE[key],last=x.parts.length-1,g=(p,i,inner)=>`<g class="fxPart" style="--a:${p.a}px;--e:${p.e}px;--i:${i}">${inner}</g>`;
 const num=(p,i)=>`<g class="fxNum"><circle cx="34" cy="${p.b}" r="10" fill="var(--crema)"/><text x="34" y="${p.b+4}" text-anchor="middle" fill="var(--on-crema)">${i+1}</text></g>`;
 const P=x.parts,back=P.map((p,i)=>g(p,i,p.svg+num(p,i)));
 return `<svg viewBox="${x.view}" class="fxEx${open?" open":""}" role="img" aria-label="${tr(x.label)}">${back[last]}${back.slice(1,last).reverse().join("")}${g(P[last],last,P[last].front)}${back[0]}</svg>`}
function explodeHTML(key){const x=EXPLODE[key],open=still();
  return `<div class="fxBox" data-fx="${key}"><div class="fxStage">${explodeSVG(key,open)}</div>
  <button type="button" class="ghost fxToggle" aria-pressed="${open}">${open?"Put it together":"Take it apart"}</button>
  <ol class="fxLegend">${x.parts.map(p=>`<li><b>${p.n}</b> ${p.d}</li>`).join("")}</ol></div>`}

// ---------- before/after sliders ----------
const cup=(top,extra)=>`<svg viewBox="-22 -36 344 218" aria-hidden="true">${sh(154,106,102,98)}${ci(150,95,86,m("Plate"))}${ci(150,95,85,"none",'stroke="#fff" stroke-width="2"')}${ci(150,95,60,"#C3CBD4",'opacity=".5"')}
  ${ln("M206 108c14 5 26 12 36 22","#AEB7C1",14)}${ln("M206 107c14 5 26 12 36 22","#FBFCFD",10)}${cupTop(150,92,68,ci(150,92,52,m(top))+`<g>${extra}</g>`)}</svg>`;
const bubbles=(n,seed,rMin,rMax,fill,op)=>{let s=seed,out="";const rnd=()=>(s=(s*9301+49297)%233280)/233280;for(let i=0;i<n;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*46,r=rMin+rnd()*(rMax-rMin),x=150+Math.cos(a)*d,y=92+Math.sin(a)*d;out+=ci(x,y,r,fill,`opacity="${op}"`)+(r>2?ci(x-r*.32,y-r*.32,r*.3,"#fff",'opacity=".9"'):"")}return out};
// a bottomless portafilter from the side: the bottom of the basket is open, so you see the coffee come out
const naked=(under,spots,flow)=>`<svg viewBox="-22 -36 344 218" aria-hidden="true">${flow}${re(214,34,24,9,3,m("SteelV"))}${pa("M234 32c14-4 54-4 96-2.6v20c-40 1.4-80 .8-96-4.4z",m("DarkV"))}${ln("M244 35c20-1.6 44-1.6 74-.8","#fff",2,'opacity=".28"')}
  ${pa("M84 40L92 66A58 9 0 0 0 208 66L216 40Z",m("Steel"))}<path d="M80 26A70 9 0 0 0 220 26V41A70 9 0 0 1 80 41Z" fill="${m("Steel")}"/>${el(150,26,70,9,m("SteelV"))}${el(150,26.8,63,7.6,m("GroundTop"))}${dots(60,17,150,26.8,58,6,.4,1,GRAIN,.6)}
  ${el(150,67,57,8,m("SteelV"))}${el(150,67.6,52,6.6,under)}${spots}</svg>`;
const COMPARE={
 crema:{label:"Crema of a fast shot next to a good one",
  a:cup("CremaPale",`${pa("M122 74c10-9 25-7 31 2s-4 21-17 19-20-13-14-21z",m("CoffeeTop"),'opacity=".88"')}${pa("M168 104c9-5 17 0 17 8s-11 13-17 9-6-13 0-17z",m("CoffeeTop"),'opacity=".85"')}${pa("M131 116c6-3 12-1 12 4s-8 8-12 5-4-7 0-9z",m("CoffeeTop"),'opacity=".75"')}${bubbles(24,7,1.8,5.2,"#F8EBD0",.8)}`),
  b:cup("Crema",`${ln("M108 82c16-14 34 4 50-8s24-4 34 4","#EBBE86",6,'opacity=".55"')}${ln("M104 104c14-10 28 8 44-4s28 0 46 6M118 124c14-8 26 2 44-4","#7E4519",3.6,'opacity=".42"')}${ln("M112 94c12-7 24 5 38-3s22-3 36 1","#F3CF9F",2.2,'opacity=".6"')}${bubbles(80,3,.4,1.1,"#7E4519",.5)}${bubbles(40,11,.4,.9,"#F3CF9F",.7)}`),
  la:"Fast shot: pale, thin, big bubbles",lb:"Good shot: hazelnut, fine, lasting",
  cap:"Pale, thin crema that breaks up fast often means a fast, under-extracted shot or old beans. Taste still comes first."},
 channel:{label:"Channelling next to an even flow",
  a:naked(m("Crema"),`${el(124,67.6,12,2.6,"#F2DDB4")}${el(184,67.2,14,2.8,"#F2DDB4")}${el(152,69,7,1.8,"#F2DDB4")}`,
   `${sh(150,180,40,4)}${ln("M122 70C112 100 90 124 62 142","#C07C3B",3)}${ln("M186 70C196 98 218 118 250 130","#C07C3B",3)}${ln("M150 72C149 110 151 150 150 178","#6E4023",4)}${ln("M149.4 76C148.4 110 150.4 150 149.4 174","#DDA566",1.2,'opacity=".8"')}${[[96,116,3.2],[78,132,2.6],[54,150,3],[44,158,2],[108,98,2.2],[214,112,3],[234,124,2.4],[262,138,3.2],[274,146,2],[202,100,2]].map(([x,y,r])=>ci(x,y,r,m("Crema"))).join("")}`),
  b:naked(m("CremaDark"),`${ln("M112 66c14 4 24 5 38 5s24-1 38-5","#DDA566",1.6,'opacity=".7"')}`,
   `${sh(150,180,40,4)}${pa("M104 68C122 86 140 92 144.5 112C146 134 145.5 158 146 179Q150 181 154 179C154.5 158 154 134 155.5 112C160 92 178 86 196 68Z",m("Crema"))}${pa("M118 74C132 88 144 94 147 114C148 136 147.4 158 147.8 178H150.4C150 158 150 136 149.6 114C149 98 142 86 130 74Z","#6E4023",'opacity=".55"')}${ln("M168 78C158 90 153.4 98 152.8 114C152.4 136 152.8 158 152.4 176","#F3CF9F",1.4,'opacity=".75"')}`),
  la:"Channelling: spurts and pale spots",lb:"Even: one steady stream",
  cap:"A bottomless portafilter, seen from the side. Spurts and pale patches mean the water found a shortcut through the puck: improve your puck prep."}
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
add(PT,{"What's inside a portafilter":"O que há dentro de um porta-filtro","What's inside a moka pot":"O que há dentro de uma cafeteira moka","Tap to take it apart.":"Toca para desmontar.","Take it apart":"Desmontar","Put it together":"Montar",
 "Group head and gasket":"Grupo e borracha","The machine's outlet. The rubber gasket seals the portafilter: replace it when it gets hard or the portafilter leaks.":"A saída da máquina. A borracha veda o porta-filtro: troca-a quando endurecer ou o porta-filtro começar a pingar.",
 "Shower screen":"Chuveiro","Spreads the hot water evenly over the coffee. Brush it after use and soak it now and then.":"Espalha a água quente por igual sobre o café. Escova-o depois de usar e põe-no de molho de vez em quando.",
 "Coffee puck":"Bolacha de café","Ground coffee, spread evenly and tamped flat and level. Most shot problems start here.":"Café moído, distribuído por igual e calcado plano e nivelado. A maioria dos problemas começa aqui.",
 "Basket":"Filtro","Hundreds of tiny holes hold the coffee back and let the espresso through. A pressurized (dual-wall) basket has only one hole underneath.":"Centenas de furinhos seguram o café e deixam passar o espresso. Um filtro pressurizado (parede dupla) tem só um furo por baixo.",
 "Portafilter and spouts":"Porta-filtro e bicos","Holds the basket and locks into the group head. Rinse and wipe it after every shot.":"Segura o filtro e encaixa no grupo. Passa-o por água e limpa-o depois de cada café.",
 "Lock the portafilter in firmly: a loose fit leaks and can spray hot water.":"Encaixa bem o porta-filtro: se ficar folgado, pinga e pode salpicar água quente.","The group head and the portafilter get very hot: hold the handle only.":"O grupo e o porta-filtro ficam muito quentes: pega só pelo cabo.",
 "Upper chamber":"Depósito de cima","The coffee rises up the central column and collects here. Open the lid now and then to watch it come.":"O café sobe pela coluna central e junta-se aqui. Abre a tampa de vez em quando para o ver chegar.",
 "Gasket and filter plate":"Borracha e placa filtrante","Seal the pot and keep grounds out of the cup. Replace the rubber gasket when it hardens or the pot leaks.":"Vedam a cafeteira e seguram as borras. Troca a borracha quando endurecer ou a cafeteira verter.",
 "Funnel basket":"Funil","Fill it with coffee and level it off. Don't press it down.":"Enche-o de café e nivela. Não calques.",
 "Boiler":"Depósito de baixo","Fill it with water to just under the safety valve, never over it.":"Enche-o de água até logo abaixo da válvula de segurança, nunca acima.",
 "Use a medium-fine moka grind and medium-low heat with the lid open. Take it off the heat as soon as it starts to gurgle.":"Usa uma moagem média-fina, para moka, e lume médio-baixo com a tampa aberta. Tira do lume mal comece a borbulhar.",
 "Never block the safety valve, and let the pot cool before you open it: the base is under pressure and very hot.":"Nunca tapes a válvula de segurança e deixa a cafeteira arrefecer antes de a abrir: a base está sob pressão e muito quente.",
 "Fast shot: pale, thin, big bubbles":"Café rápido: claro, fino, bolhas grandes","Good shot: hazelnut, fine, lasting":"Bom café: avelã, fino, duradouro",
 "Pale, thin crema that breaks up fast often means a fast, under-extracted shot or old beans. Taste still comes first.":"Uma crema clara e fina que desaparece depressa costuma indicar um café rápido, pouco extraído, ou grão velho. O sabor vem sempre primeiro.",
 "Channelling: spurts and pale spots":"Canalização: esguichos e manchas claras","Even: one steady stream":"Por igual: um fio constante",
 "A bottomless portafilter, seen from the side. Spurts and pale patches mean the water found a shortcut through the puck: improve your puck prep.":"Um porta-filtro sem fundo, visto de lado. Esguichos e manchas claras mostram que a água encontrou um atalho pela bolacha: melhora a preparação.",
 "Compare the two pictures":"Comparar as duas imagens","A portafilter, taken apart":"Um porta-filtro desmontado","A moka pot, taken apart":"Uma cafeteira moka desmontada","Crema of a fast shot next to a good one":"A crema de um café rápido ao lado de um bom","Channelling next to an even flow":"Canalização ao lado de um fluxo por igual"});
add(NL,{"What's inside a portafilter":"Wat zit er in een filterhouder","What's inside a moka pot":"Wat zit er in een mokapot","Tap to take it apart.":"Tik om hem uit elkaar te halen.","Take it apart":"Uit elkaar halen","Put it together":"In elkaar zetten",
 "Group head and gasket":"Zetgroep en rubber","The machine's outlet. The rubber gasket seals the portafilter: replace it when it gets hard or the portafilter leaks.":"De uitloop van de machine. Het rubber sluit de filterhouder af: vervang het als het hard wordt of de filterhouder lekt.",
 "Shower screen":"Douchezeefje","Spreads the hot water evenly over the coffee. Brush it after use and soak it now and then.":"Verdeelt het hete water gelijkmatig over de koffie. Borstel het na gebruik en laat het af en toe weken.",
 "Coffee puck":"Koffiepuck","Ground coffee, spread evenly and tamped flat and level. Most shot problems start here.":"Gemalen koffie, gelijk verdeeld en vlak aangedrukt. De meeste shotproblemen beginnen hier.",
 "Basket":"Filtermandje","Hundreds of tiny holes hold the coffee back and let the espresso through. A pressurized (dual-wall) basket has only one hole underneath.":"Honderden gaatjes houden de koffie tegen en laten de espresso door. Een drukfilter (dubbelwandig) heeft maar één gaatje aan de onderkant.",
 "Portafilter and spouts":"Filterhouder en uitloop","Holds the basket and locks into the group head. Rinse and wipe it after every shot.":"Houdt het mandje vast en klikt in de zetgroep. Spoel en veeg hem na elke shot schoon.",
 "Lock the portafilter in firmly: a loose fit leaks and can spray hot water.":"Draai de filterhouder stevig vast: zit hij los, dan lekt hij en kan er heet water uit spuiten.","The group head and the portafilter get very hot: hold the handle only.":"De zetgroep en de filterhouder worden erg heet: pak alleen het handvat vast.",
 "Upper chamber":"Bovenste kan","The coffee rises up the central column and collects here. Open the lid now and then to watch it come.":"De koffie stijgt door de middelste buis en verzamelt zich hier. Open het deksel af en toe om te kijken.",
 "Gasket and filter plate":"Rubber en filterplaatje","Seal the pot and keep grounds out of the cup. Replace the rubber gasket when it hardens or the pot leaks.":"Sluiten de pot af en houden het koffiedik uit je kopje. Vervang het rubber als het hard wordt of de pot lekt.",
 "Funnel basket":"Trechter","Fill it with coffee and level it off. Don't press it down.":"Vul hem met koffie en strijk hem vlak. Niet aandrukken.",
 "Boiler":"Waterreservoir","Fill it with water to just under the safety valve, never over it.":"Vul het met water tot net onder het veiligheidsventiel, nooit erboven.",
 "Use a medium-fine moka grind and medium-low heat with the lid open. Take it off the heat as soon as it starts to gurgle.":"Gebruik een middelfijne mokamaling en laag tot middelhoog vuur met het deksel open. Haal hem van het vuur zodra hij begint te pruttelen.",
 "Never block the safety valve, and let the pot cool before you open it: the base is under pressure and very hot.":"Blokkeer nooit het veiligheidsventiel en laat de pot afkoelen voor je hem openmaakt: de onderkant staat onder druk en is erg heet.",
 "Fast shot: pale, thin, big bubbles":"Snelle shot: licht, dun, grote bellen","Good shot: hazelnut, fine, lasting":"Goede shot: hazelnootbruin, fijn, blijvend",
 "Pale, thin crema that breaks up fast often means a fast, under-extracted shot or old beans. Taste still comes first.":"Lichte, dunne crema die snel verdwijnt wijst vaak op een snelle, ondergeëxtraheerde shot of oude bonen. Smaak gaat altijd voor.",
 "Channelling: spurts and pale spots":"Channeling: spuiten en lichte plekken","Even: one steady stream":"Gelijkmatig: één rustige straal",
 "A bottomless portafilter, seen from the side. Spurts and pale patches mean the water found a shortcut through the puck: improve your puck prep.":"Een bodemloze filterhouder, van opzij gezien. Spuiten en lichte plekken betekenen dat het water een kortere weg door de puck vond: verbeter je puckvoorbereiding.",
 "Compare the two pictures":"Vergelijk de twee afbeeldingen","A portafilter, taken apart":"Een filterhouder uit elkaar gehaald","A moka pot, taken apart":"Een mokapot uit elkaar gehaald","Crema of a fast shot next to a good one":"Crema van een snelle shot naast die van een goede","Channelling next to an even flow":"Channeling naast een gelijkmatige stroom"});
}catch(e){}
install();
})();

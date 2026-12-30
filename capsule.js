// Better capsule coffee: a short lesson in Learn, with a picker that shows how much coffee is in a capsule and where to stop.
// Loaded after app.js (it adds itself to LEARN); X() from brewers.js registers each text in English, Portuguese and Dutch.
// Grams and cup sizes: Nespresso's own support pages and manuals (Essenza Mini, Vertuo), checked December 2026.
// "Stop at" is Café Lab's own starting tip, about a quarter less than the machine gives. Nothing is stored or sent.
(function(){
"use strict";
try{if(!LEARN||!LGROUPS||!ART||!CHEV)return}catch{return} // app.js did not start: the rescue screen takes over, stay quiet
// group, name, grams in the capsule, ml the machine gives, ml to try
const CAPS=[
 ["Original","Espresso",5,40,30],
 ["Original","Lungo",6,110,80],
 ["Vertuo","Espresso",7,40,30],
 ["Vertuo","Double Espresso",10,80,60],
 ["Vertuo","Gran Lungo",10,150,110],
 ["Vertuo",X("Mug","Caneca","Mok"),12.5,230,170]
];
const OTHER=X("Another brand","Outra marca","Een ander merk");
const TIPS=[
 X("A capsule always holds the same small amount of coffee, often 5–6 g. A double espresso uses about 18 g. So what you control is the water: how much runs through that coffee.","Uma cápsula leva sempre a mesma pequena quantidade de café, muitas vezes 5–6 g. Um espresso duplo leva cerca de 18 g. Por isso, o que controlas é a água: quanta passa por esse café.","Een capsule bevat altijd dezelfde kleine hoeveelheid koffie, vaak 5–6 g. Een dubbele espresso gebruikt ongeveer 18 g. Wat jij regelt is dus het water: hoeveel er door die koffie loopt."),
 X("Stop a little early. The sweet, full flavour comes first; the last part is mostly thin and bitter. On most machines you press the button again to stop.","Para um pouco mais cedo. O sabor doce e cheio sai primeiro; a parte final é sobretudo aguada e amarga. Na maioria das máquinas, carregas outra vez no botão para parar.","Stop iets eerder. De zoete, volle smaak komt eerst; het laatste deel is vooral dun en bitter. Bij de meeste machines druk je nog een keer op de knop om te stoppen."),
 X("Press the button briefly. On many machines, holding it down saves a new cup size. That's handy once you know what you like: the manual shows how.","Carrega no botão só por um instante. Em muitas máquinas, mantê-lo premido grava um novo tamanho de chávena. Dá jeito quando já sabes do que gostas: o manual explica como.","Druk kort op de knop. Bij veel machines sla je een nieuwe kopgrootte op als je hem ingedrukt houdt. Handig als je weet wat je lekker vindt: in de handleiding staat hoe."),
 X("Want a bigger cup? Stop at the same point and add hot water. Don't run more water through the capsule, and don't use a capsule twice.","Queres uma chávena maior? Para no mesmo ponto e junta água quente. Não passes mais água pela cápsula nem a uses duas vezes.","Wil je een grotere kop? Stop op hetzelfde punt en doe er heet water bij. Laat niet meer water door de capsule lopen en gebruik een capsule niet twee keer."),
 X("Warm the cup with hot water first. A small coffee cools fast in a cold cup.","Aquece primeiro a chávena com água quente. Um café pequeno arrefece depressa numa chávena fria.","Warm het kopje eerst op met heet water. Een klein kopje koffie koelt snel af in koud servies."),
 X("Bitter or watery? Stop earlier next time. Sour or too strong? Let it run a little longer, or add a splash of hot water.","Amargo ou aguado? Da próxima vez para mais cedo. Ácido ou forte demais? Deixa correr um pouco mais, ou junta um pouco de água quente.","Bitter of waterig? Stop de volgende keer eerder. Zuur of te sterk? Laat hem iets langer lopen, of doe er een scheutje heet water bij."),
 X("Use fresh water every day and descale when the machine asks for it. Scale makes the coffee cooler and slower.","Usa água fresca todos os dias e descalcifica quando a máquina pedir. O calcário deixa o café mais frio e mais lento.","Gebruik elke dag vers water en ontkalk als de machine erom vraagt. Door kalk wordt de koffie minder heet en loopt hij trager."),
 X("Never open the machine while coffee is running: the water is hot and under pressure.","Nunca abras a máquina enquanto o café está a sair: a água está quente e sob pressão.","Open de machine nooit terwijl de koffie loopt: het water is heet en staat onder druk.")
];
const LESSON=["capsule",X("Better capsule coffee","Melhor café de cápsula","Betere koffie uit capsules"),X("Nespresso and similar: know when to stop.","Nespresso e semelhantes: saber quando parar.","Nespresso en vergelijkbaar: weten wanneer je stopt."),TIPS];
const T={
 pick:X("Which capsule do you have?","Que cápsula tens?","Welke capsule heb je?"),
 in:X("Coffee inside","Café na cápsula","Koffie erin"),
 full:X("Machine gives","A máquina dá","Machine geeft"),
 stop:X("Try stopping at","Experimenta parar aos","Probeer te stoppen bij"),
 how:X("Put the cup on a scale: 1 ml is about 1 g. No scale? Stop when the cup is about a quarter less full than usual.","Põe a chávena numa balança: 1 ml é cerca de 1 g. Não tens balança? Para quando a chávena tiver cerca de um quarto a menos do que o habitual.","Zet het kopje op een weegschaal: 1 ml is ongeveer 1 g. Geen weegschaal? Stop als het kopje ongeveer een kwart minder vol is dan normaal."),
 other:X("Look at the box: divide the net weight by the number of capsules. 50 g with 10 capsules is 5 g of coffee in each. Then stop about a quarter before the size on the box, and adjust by taste. Capsules with milk or sugar inside don't work this way: use the size on the box.","Vê a caixa: divide o peso líquido pelo número de cápsulas. 50 g com 10 cápsulas são 5 g de café em cada uma. Depois para cerca de um quarto antes do tamanho indicado na caixa e ajusta ao teu gosto. Com cápsulas que já têm leite ou açúcar isto não funciona: usa o tamanho da caixa.","Kijk op de doos: deel het nettogewicht door het aantal capsules. 50 g met 10 capsules is 5 g koffie per stuk. Stop dan ongeveer een kwart vóór de maat op de doos en pas aan op smaak. Voor capsules met melk of suiker erin werkt dit niet: gebruik de maat op de doos."),
 src:X("Coffee weights and cup sizes come from Nespresso and are rounded; some capsules differ. Where to stop is our own starting tip. Café Lab is not connected to Nespresso.","Os pesos de café e os tamanhos vêm da Nespresso e são arredondados; algumas cápsulas são diferentes. O ponto onde parar é a nossa sugestão para começar. A Café Lab não tem ligação à Nespresso.","De koffiegewichten en kopmaten komen van Nespresso en zijn afgerond; sommige capsules wijken af. Waar je stopt is onze eigen starttip. Café Lab heeft geen band met Nespresso.")
};
const num=n=>setup.lang==="en"?String(n):String(n).replace(".",",");
let on=0; // the capsule picked last, until the app closes
const chip=(i,t)=>`<button type="button" class="kchip" data-cap="${i}" aria-pressed="${i===on}">${t}</button>`;
function box(){const c=CAPS[on],row=g=>`<div class="capRow"><span class="hint">Nespresso ${g}</span><div>${CAPS.map((x,i)=>x[0]===g?chip(i,x[1]):"").join("")}</div></div>`;
  return `<h3>${T.pick}</h3>${row("Original")}${row("Vertuo")}<div class="capRow"><div>${chip(CAPS.length,OTHER)}</div></div>
  <div class="capOut" aria-live="polite">${c?`<dl><div><dt>${T.in}</dt><dd class="num">${num(c[2])} g</dd></div><div><dt>${T.full}</dt><dd class="num">${c[3]} ml</dd></div><div class="go"><dt>${T.stop}</dt><dd class="num">${c[4]} ml</dd></div></dl><p>${T.how}</p>`:`<p>${T.other}</p>`}</div>`}
// app.js calls this after it opens the lesson
window.capsuleMount=body=>{const ul=body.querySelector("ul");if(!ul)return;const d=document.createElement("div");d.className="capBox";d.innerHTML=box();ul.before(d);
  ul.insertAdjacentHTML("afterend",`<p class="hint">${T.src}</p>`);
  d.addEventListener("click",e=>{const b=e.target.closest("[data-cap]");if(!b)return;on=+b.dataset.cap;d.innerHTML=box();d.querySelector(`[data-cap="${on}"]`).focus({preventScroll:true})})};
LEARN.push(LESSON);
LGROUPS.find(g=>g[0]==="Gear")[1].push("capsule");
$("capLink").innerHTML=`<span class="lthumb">${ART.capsule}</span><span class="ltxt"><b>${LESSON[1]}</b><span>${LESSON[2]}</span></span>${CHEV}`; // written here, after the translations are known
renderLearn();
})();

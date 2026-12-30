// Measuring without a scale, and comparing one cup with the next. Loaded after dialin.js and grind.js, before app.js;
// the functions use app.js's helpers when they are called.
// ---------- Spoons instead of grams ----------
// Amounts are always kept in grams. A level tablespoon (15 ml) of ground coffee is about 5 g, a teaspoon a third of that.
// It is an estimate: dark roasts weigh a little less and coarse grounds a little more.
const SPOON={tbsp:{g:5,one:"tablespoon"},tsp:{g:5/3,one:"teaspoon"}};
const spoonOf=()=>SPOON[setup.spoon==="tsp"?"tsp":"tbsp"];
const spoonN=g=>Math.max(.5,Math.round(g/spoonOf().g*2)/2),spoonG=n=>Math.round(n*spoonOf().g*10)/10;
const spoons=g=>{const n=spoonN(g);return `${n} ${spoonOf().one}${n===1?"":"s"}`};
// the standard recipe in whole and half spoons, so the water fits what really goes in
const snapC=c=>setup.noScale?spoonG(spoonN(c)):c;
const coffeeQ=g=>setup.noScale?spoons(g):`${g} g`,waterQ=g=>setup.noScale?`${g} ml`:`${g} g`;
const amtLine=s=>{const w=kOfShot(s)!=="espresso";return s.simple&&setup.noScale?`<span>${escH(coffeeQ(+s.dose||0))}</span>, <span>${escH(waterQ(+s.yield||0))}</span>`:`<span>${escH(s.dose??"–")} g ${w?"coffee":"in"}, ${escH(s.yield??"–")} g ${w?"water":"out"}</span>`};
DIAL_TR.rx.push([/^(\S+) g in, (\S+) g out$/,"$1 g de café, $2 g na chávena","$1 g erin, $2 g eruit"],[/^(\S+) g coffee, (\S+) g water$/,"$1 g de café, $2 g de água","$1 g koffie, $2 g water"],[/^grind (\S+)$/,"moagem $1","maling $1"]);
// the currency of the cost calculator: how the sign goes with the amount
const CURS={"€":n=>"€"+n,"£":n=>"£"+n,"$":n=>"$"+n,"R$":n=>"R$ "+n,"CHF":n=>"CHF "+n,"kr":n=>n+" kr"};
const curOf=()=>typeof setup.cur==="string"&&Object.prototype.hasOwnProperty.call(CURS,setup.cur)?setup.cur:"€",money=n=>CURS[curOf()](n.toFixed(2));
const coffeeLabel=()=>setup.noScale?`Coffee (${spoonOf().one}s)`:"Coffee (g)";
const waterLabel=k=>k==="espresso"?(setup.noScale?"In the cup (ml)":"In the cup (g)"):setup.noScale?"Water (ml)":"Water (g)";
// tips are written in grams: say them in the unit this person uses
const inUnits=t=>!setup.noScale?t:/of water|in the cup|-cup pots hold/.test(t)?t.replace(/(\d) g\b/g,"$1 ml"):/of coffee|basket usually/.test(t)?t.replace(/(\d+(?:\.\d+)?) g\b/g,(m,g)=>spoons(+g)):t;
// half a gram less can be the same number of spoons: then there is nothing to change
function unitHeads(x,c){if(!setup.noScale)return x;x.heads=x.heads.map(inUnits).filter(h=>{const m=/^Use (.+) of coffee instead of (.+)$/.exec(h);if(!m||m[1]!==m[2])return true;x.c=c;return false});
  if(!x.heads.length)x.heads.push("Change one thing");return x}
const measureNow=()=>!setup.noScale?"scale":setup.spoon==="tsp"?"tsp":"tbsp";
function measureSeg(){const m=measureNow(),b=(v,l)=>`<button type="button" data-msr="${v}" aria-pressed="${m===v}">${l}</button>`;
  return `<div class="seg seg3" role="group" aria-label="How do you measure?">${b("scale","Scale")}${b("tbsp","Tablespoon")}${b("tsp","Teaspoon")}</div><p class="hint">${m==="scale"?"Type how many grams you use. The rest is worked out for you.":"Count level spoons, not heaped. No measuring jug? A normal mug holds about 250 ml."}</p>`}
// only the unit changes here, never the amount: looking at spoons and going back gives the same grams
function setMeasure(v){setup.noScale=v!=="scale";setup.spoon=v==="tsp"?"tsp":"tbsp";saveSetup();renderRecipe()}

// ---------- One cup next to another ----------
const offBy=s=>Math.abs(halfStep(s.taste))+Math.abs(halfStep(s.strength));
// did the last change help?
function verdict(k,s){const p=cupBefore(k,s);if(!p)return "";const a=offBy(p),b=offBy(s);
  return `<p class="cmpSay">${b<a?"Better than the cup before. You're getting closer.":b>a?"Further off than the cup before. The next recipe goes back the other way.":b?"About as good as the cup before.":"Two good cups in a row. This recipe is yours."}</p>`}
// cols = [heading, cup]; what changed from one cup to the next is marked
function cupTable(k,cols){const pre=s=>s.grind==="pre-ground",time=s=>!s.time?"":s.time>=3600?`${Math.round(s.time/3600)} h`:k==="espresso"?`${s.time} s`:mmss(s.time);
  const rows=[[coffeeLabel(),s=>setup.noScale?spoonN(s.dose):s.dose],[waterLabel(k),s=>s.yield],["Grind",s=>pre(s)?(hasKey(PACKS,s.gsize)?PACKS[s.gsize].name:""):s.grind||""],["Temperature",s=>s.temp==null?"":fmtT(s.temp)],
    ["Water in the base",s=>k!=="moka"||!s.wt?"":s.wt==="cold"?"Cold":"Hot"],["Time",time],["Taste",s=>s.goal?"":tasteWord(s)],["Strength",s=>s.goal?"":strengthWord(s)||"Just right"]];
  // a few seconds are not a change
  const same=(l,a,b,x,y)=>a===b||(l==="Time"&&Math.abs((x.time||0)-(y.time||0))<(k==="espresso"?3:15));
  return `<table class="cmp"><thead><tr><td></td>${cols.map(([h])=>`<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(([l,f])=>{const v=cols.map(([,s])=>String(f(s)??""));if(v.every(x=>!x))return "";
    return `<tr><th scope="row">${l}</th>${v.map((x,i)=>`<td${i&&x&&v[i-1]&&!same(l,x,v[i-1],cols[i][1],cols[i-1][1])?' class="chg"':""}>${x?escH(x):"–"}</td>`).join("")}</tr>`}).join("")}</tbody></table>`}
// what the recipe above will make, as a cup
function planCup(k){const {c,w}=amounts(k);return {goal:true,dose:c,yield:w,temp:tempOf(k),time:k==="cold"||k==="kyoto"?hrsOf(k)*3600:timed(brewSteps(k)),grind:isPre()?"pre-ground":grindNow(k),gsize:packOf(k),wt:k==="moka"?wtOf():undefined}}
// on the recipe page: the cup before, the last cup and the next one. It follows every change you make above.
function paintCmp(k){const el=$("cmpBox");if(!el)return;const xs=dialSeries(k).slice(-2),last=xs[xs.length-1];if(!last)return;
  const cup=s=>forCups(k,s,cups),h=(xs[1]?verdict(k,last):"")+cupTable(k,[...(xs[1]?[["Before",cup(xs[0])]]:[]),["Last cup",cup(last)],["Next cup",planCup(k)]]);
  if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}}
// on a cup in the journal
function cupVsBefore(k,s){const p=cupBefore(k,s);return p?`<div class="cmpWrap"><b>Compared with the cup before</b>${verdict(k,s)}${cupTable(k,[["Before",p],["This cup",s]])}</div>`:""}

// ---------- Translations, added to dialin.js's ----------
Object.assign(DIAL_TR.pt,{"How do you measure?":"Como medes?","Scale":"Balança","Tablespoon":"Colher de sopa","Teaspoon":"Colher de chá","Coffee (tablespoons)":"Café (colheres de sopa)","Coffee (teaspoons)":"Café (colheres de chá)","Water (ml)":"Água (ml)","In the cup (ml)":"Na chávena (ml)",
"Count level spoons, not heaped. No measuring jug? A normal mug holds about 250 ml.":"Conta colheres rasas, não cheias. Não tens copo medidor? Uma caneca normal leva cerca de 250 ml.",
"Better than the cup before. You're getting closer.":"Melhor do que o café anterior. Estás a chegar lá.","Further off than the cup before. The next recipe goes back the other way.":"Mais longe do que o café anterior. A próxima receita volta para o outro lado.","About as good as the cup before.":"Mais ou menos como o café anterior.","Two good cups in a row. This recipe is yours.":"Dois bons cafés seguidos. Esta receita é tua.",
"Compare your cups":"Compara os teus cafés","Compared with the cup before":"Comparado com o café anterior","Before":"Anterior","Last cup":"Último","Next cup":"Próximo","This cup":"Este","Hot":"Quente","Cold":"Fria",
"Learned from your cups":"Aprendido com os teus cafés","This starts from cups you liked before, so the first try should be closer.":"Isto parte de cafés de que gostaste antes, por isso a primeira tentativa deve ficar mais perto.",
"You had a cup on each side of good, so go in between.":"Já tiveste um café de cada lado do ideal, por isso fica a meio.",
"The water is already as hot as it should be, so use more of it: more water brings out more.":"A água já está tão quente como deve estar, por isso usa mais: mais água extrai mais.","You already found the best grind, time and heat, so change the water: more water brings out more.":"Já encontraste a melhor moagem, tempo e temperatura, por isso muda a água: mais água extrai mais.","You already found the best grind, time and heat, so change the water: less water brings out less.":"Já encontraste a melhor moagem, tempo e temperatura, por isso muda a água: menos água extrai menos.",
"No fridge? At room temperature about 8 hours is enough. Drink it the same day.":"Sem frigorífico? À temperatura ambiente bastam cerca de 8 horas. Bebe no próprio dia.",
"Light roast, so a longer shot: it needs more water to taste sweet.":"Torra clara, por isso um café mais longo: precisa de mais água para ficar doce.","Dark roast, so a shorter shot: that keeps the bitterness out.":"Torra escura, por isso um café mais curto: assim fica menos amargo.",
"No thermometer? Pour as soon as the kettle has boiled.":"Sem termómetro? Verte assim que a água ferver.",
"Wait about 5 more minutes so the grounds sink. The cup gets cleaner, not bitter. In a hurry? Go on after a minute.":"Espera mais uns 5 minutos para as borras assentarem. O café fica mais limpo, não amargo. Com pressa? Avança ao fim de um minuto.",
"Push the plunger down until it is just under the surface, then pour slowly. Leave the last sip: that's the grounds.":"Baixa o êmbolo só até ficar mesmo abaixo da superfície e serve devagar. Deixa o último gole: são as borras."});
Object.assign(DIAL_TR.nl,{"How do you measure?":"Hoe meet je?","Scale":"Weegschaal","Tablespoon":"Eetlepel","Teaspoon":"Theelepel","Coffee (tablespoons)":"Koffie (eetlepels)","Coffee (teaspoons)":"Koffie (theelepels)","Water (ml)":"Water (ml)","In the cup (ml)":"In het kopje (ml)",
"Count level spoons, not heaped. No measuring jug? A normal mug holds about 250 ml.":"Tel afgestreken lepels, geen volle. Geen maatbeker? In een gewone mok past ongeveer 250 ml.",
"Better than the cup before. You're getting closer.":"Beter dan het kopje ervoor. Je komt in de buurt.","Further off than the cup before. The next recipe goes back the other way.":"Verder weg dan het kopje ervoor. Het volgende recept gaat weer de andere kant op.","About as good as the cup before.":"Ongeveer even goed als het kopje ervoor.","Two good cups in a row. This recipe is yours.":"Twee goede kopjes op rij. Dit is jouw recept.",
"Compare your cups":"Vergelijk je kopjes","Compared with the cup before":"Vergeleken met het kopje ervoor","Before":"Ervoor","Last cup":"Vorige","Next cup":"Volgende","This cup":"Dit kopje","Hot":"Heet","Cold":"Koud",
"Learned from your cups":"Geleerd van je kopjes","This starts from cups you liked before, so the first try should be closer.":"Dit begint bij kopjes die je eerder lekker vond, dus de eerste poging zit er dichterbij.",
"You had a cup on each side of good, so go in between.":"Je had aan beide kanten van goed een kopje, dus ga ertussenin zitten.",
"The water is already as hot as it should be, so use more of it: more water brings out more.":"Het water is al zo heet als het moet zijn, dus gebruik er meer van: meer water haalt er meer uit.","You already found the best grind, time and heat, so change the water: more water brings out more.":"Je hebt de beste maling, tijd en temperatuur al gevonden, dus verander het water: meer water haalt er meer uit.","You already found the best grind, time and heat, so change the water: less water brings out less.":"Je hebt de beste maling, tijd en temperatuur al gevonden, dus verander het water: minder water haalt er minder uit.",
"No fridge? At room temperature about 8 hours is enough. Drink it the same day.":"Geen koelkast? Op kamertemperatuur is ongeveer 8 uur genoeg. Drink het dezelfde dag op.",
"Light roast, so a longer shot: it needs more water to taste sweet.":"Lichte branding, dus een langere shot: er is meer water nodig voor een zoete smaak.","Dark roast, so a shorter shot: that keeps the bitterness out.":"Donkere branding, dus een kortere shot: zo blijft de bittere smaak eruit.",
"No thermometer? Pour as soon as the kettle has boiled.":"Geen thermometer? Schenk zodra het water heeft gekookt.",
"Wait about 5 more minutes so the grounds sink. The cup gets cleaner, not bitter. In a hurry? Go on after a minute.":"Wacht nog ongeveer 5 minuten zodat het koffiedik zakt. De koffie wordt helderder, niet bitter. Haast? Ga na een minuut verder.",
"Push the plunger down until it is just under the surface, then pour slowly. Leave the last sip: that's the grounds.":"Duw de zeef tot net onder het oppervlak en schenk langzaam. Laat de laatste slok staan: dat is koffiedik."});

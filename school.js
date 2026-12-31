// Learn: chapters from the plant to the cup. Every lesson opens with a short version; "Go deeper" shows the whole story.
// The texts live in lib/plant.js, lib/craft.js and lib/learn.js (short versions of the last one: lib/short.js).
(function(){
"use strict";
if(typeof pathDone==="undefined"||!window.LIB_NEED)return;
const lang=()=>LANGS[setup.lang]?setup.lang:"en";
const L=x=>x==null?"":typeof x==="object"?(x[lang()]||XL.tx(lang(),x.en)||""):String(x);
const t=x=>escH(L(x));
const U=(en,pt,nl)=>({pt,nl})[lang()]||XL.tx(lang(),en);
const T=window.CLART.topics;
const K=window.CLART.kit;
const FARM=()=>`<svg viewBox="0 0 96 96" class="kpic" aria-hidden="true">${K.ci(70,24,10,"#F2BE4A")}<path d="M4 62C20 40 34 38 48 50C60 40 76 38 92 56V84H4Z" fill="#8DB57A"/><path d="M4 84V68C28 54 62 54 92 70V84Z" fill="#5F9159"/>${[[14,70],[32,65],[51,64],[70,68]].map(([x,y])=>`<path d="M${x} ${y+13}v-5" stroke="#6B4A2C" stroke-width="2.4" stroke-linecap="round"/>${K.el(x,y,8,9,K.m("Leaf"))}${K.ci(x-3,y+1,1.7,"#C8322B")}${K.ci(x+3,y-2,1.7,"#C8322B")}${K.ci(x+1,y+4,1.7,"#C8322B")}`).join("")}</svg>`;
// chapters: [id, picture, name, one line, lessons as "file:id"]
const CH=[
 ["plant",()=>T[1],["The plant","A planta","De plant"],["Seeds, flowers, species, varieties","Sementes, flores, espécies, variedades","Zaad, bloem, soorten, variëteiten"],["plant:tree-life","plant:cherry","learn:coffee-plant","plant:varieties","plant:species","plant:why-caffeine","plant:grow-home"]],
 ["farm",()=>FARM(),["The farm","A quinta","De boerderij"],["Where and how coffee grows","Onde e como cresce o café","Waar en hoe koffie groeit"],["plant:farm-care","learn:terroir-altitude","learn:harvest","plant:pests","learn:climate-coffee"]],
 ["bean",()=>T[2],["From cherry to bean","Da cereja ao grão","Van bes tot boon"],["Washing, drying, fermenting","Lavar, secar, fermentar","Wassen, drogen, fermenteren"],["learn:processing","plant:fermentation","learn:drying-milling-grading","learn:decaf-processes","plant:byproducts"]],
 ["trade",()=>T[7],["Trade and price","Comércio e preço","Handel en prijs"],["Who earns what, and what labels mean","Quem ganha o quê e o que dizem os selos","Wie verdient wat, en wat keurmerken zeggen"],["plant:trade-journey","learn:price-value","learn:certifications","learn:buying-beans"]],
 ["roast",()=>T[3],["Roasting","A torra","Branden"],["What heat does to a bean","O que o calor faz ao grão","Wat hitte met een boon doet"],["craft:roast-levels","learn:roast-chemistry","craft:roast-faults","craft:blends","learn:resting-degassing","learn:storage-freezing","craft:instant","learn:home-roasting"]],
 ["taste",()=>T[4],["Taste and aroma","Sabor e aroma","Smaak en aroma"],["Train your nose and your tongue","Treina o nariz e a língua","Train je neus en je tong"],["craft:how-we-taste","craft:cup-chemistry","learn:lexicon","craft:off-flavours","learn:cupping-home","learn:triangle-test","learn:cupping-sca"]],
 ["espresso",()=>window.CLART.lessons.crema,["Espresso","Espresso","Espresso"],["Pressure, crema, machines","Pressão, crema, máquinas","Druk, crema, machines"],["craft:espresso-how","craft:crema","craft:machine-inside","learn:espresso-recipes","learn:espresso-profiling"]],
 ["brew",()=>T[5],["Brewing science","A ciência da preparação","De wetenschap van zetten"],["Extraction, grind, water, pouring","Extração, moagem, água, técnica","Extractie, maling, water, schenken"],["craft:extraction-science","learn:grind-distribution","learn:water-chemistry","learn:brewing-chart","craft:immersion-percolation","craft:pour-technique","learn:cold-brew-science","learn:pre-ground","learn:travel-brewing"]],
 ["milk",()=>window.CLART.lessons.milk,["Milk","Leite","Melk"],["Foam and latte art","Espuma e latte art","Schuim en latte art"],["learn:milk-science","learn:latte-art-patterns"]],
 ["body",()=>T[6],["Coffee and your body","O café e o teu corpo","Koffie en je lichaam"],["Caffeine, sleep, health","Cafeína, sono, saúde","Cafeïne, slaap, gezondheid"],["craft:coffee-body","learn:caffeine-health","learn:coffee-cholesterol-acrylamide"]]];
const ALL=CH.flatMap(c=>c[4]),FILES=["plant","craft","short","learn","pics"];
const nm=a=>escH(U(a[0],a[1],a[2]));
const chOf=ref=>CH.find(c=>c[4].includes(ref));
const chBy=k=>CH.find(c=>"ch:"+c[0]===k);

// ---------- what you have read (kept with the learning path, so it follows your account)
const key=ref=>"l:"+ref.split(":")[1];
const read=ref=>pathDone[key(ref)]===true;
const nRead=refs=>refs.filter(read).length;
function markRead(ref){if(read(ref)||!ALL.includes(ref))return;pathDone[key(ref)]=true;try{localStorage.setItem("path",JSON.stringify(pathDone));pathRev=Date.now();syncSoon()}catch{}refresh()}

// ---------- texts
let ready=false,loading=null;
const load=()=>loading||(loading=Promise.all(FILES.map(LIB_NEED)).then(()=>{ready=true},e=>{loading=null;throw e}));
const item=ref=>{const [f,id]=String(ref).split(":");return ALL.includes(ref)?(window.LIB?.[f]?.items||[]).find(x=>x.id===id):null};
const short=ref=>item(ref)?.short||(window.LIB?.short||{})[ref.split(":")[1]]||[];
const failed=()=>`<p class="hint">${escH(U("This part could not be loaded. Check your connection and try again.","Não foi possível carregar esta parte. Verifica a ligação e tenta outra vez.","Dit deel kon niet laden. Controleer je verbinding en probeer opnieuw."))}</p>`;

// ---------- pictures for two lessons
const PIC={
"plant:cherry":()=>{const xs=[["Skin","Pele","Schil"],["Pulp and sticky layer","Polpa e camada pegajosa","Vruchtvlees en plakkerig laagje"],["Parchment","Pergaminho","Perkament"],["Silver skin","Película prateada","Zilvervlies"],["The bean: two seeds","O grão: duas sementes","De boon: twee zaden"]];
 const n=(i,x,y,tx,ty)=>`<path d="M${tx} ${ty}L${x} ${y}" stroke="var(--ink)" stroke-opacity=".45" stroke-width="1.4"/><circle cx="${tx}" cy="${ty}" r="2.4" fill="var(--ink)" fill-opacity=".6"/><circle cx="${x}" cy="${y}" r="12" fill="var(--crema)"/><text x="${x}" y="${y+4.6}" text-anchor="middle" style="font:700 13px var(--body);fill:var(--on-crema)">${i}</text>`;
 return `<figure class="schFig"><svg viewBox="0 0 320 210" aria-hidden="true"><defs><radialGradient id="scSkin" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#E4574A"/><stop offset="1" stop-color="#99201F"/></radialGradient><radialGradient id="scPulp" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#FBDDB0"/><stop offset="1" stop-color="#EDB377"/></radialGradient><linearGradient id="scBean" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#CBD3A0"/><stop offset="1" stop-color="#8F9D66"/></linearGradient></defs>
 <path d="M160 26C160 14 168 8 178 4" stroke="#5E7E3A" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="160" cy="110" r="86" fill="url(#scSkin)"/><circle cx="160" cy="110" r="78" fill="url(#scPulp)"/>
 ${[-1,1].map(d=>`<g transform="translate(160 110) scale(${d} 1)"><path d="M5 -56C40 -56 60 -30 60 0S40 56 5 56Z" fill="#E9D3A0"/><path d="M8 -51C38 -51 55 -28 55 0S38 51 8 51Z" fill="#F4F1E6"/><path d="M11 -47C36 -47 51 -26 51 0S36 47 11 47Z" fill="url(#scBean)"/><path d="M15 -40C26 -22 20 -6 25 8S22 30 15 40" stroke="#6E7B4A" stroke-width="2.4" stroke-linecap="round" fill="none"/></g>`).join("")}
 ${n(1,26,60,79,83)}${n(2,26,150,92,133)}${n(3,294,52,214,90)}${n(4,294,108,213,109)}${n(5,294,164,196,124)}</svg><ol>${xs.map(x=>`<li>${nm(x)}</li>`).join("")}</ol></figure>`},
"plant:tree-life":()=>{const st=[["Seed","Semente","Zaad","0"],["Seedling","Plantinha","Plantje",["2 months","2 meses","2 maanden"]],["Young tree","Árvore jovem","Jonge plant",["1 year","1 ano","1 jaar"]],["Flowers","Flores","Bloemen",["2–3 years","2–3 anos","2–3 jaar"]],["Ripe cherries","Cerejas maduras","Rijpe bessen",["+6–8 months","+6–8 meses","+6–8 maanden"]]];
 const leaf=(x,y,r,s)=>`<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0C6 -9 18 -10 26 0C18 8 6 8 0 0Z" fill="url(#scLeaf)"/>`,tree=(h,w,dots)=>{let o=`<path d="M30 78V${78-h}" stroke="#7A5638" stroke-width="3" stroke-linecap="round"/>`;for(let y=78-h,i=0;y<68;y+=11,i++){const s=w*(.55+i*.14);o+=leaf(30,y+3,-12,s)+leaf(30,y+3,192,s);if(dots)o+=[-1,1].map(d=>`<circle cx="${30+d*(6+i*2)}" cy="${y+5}" r="${dots==="f"?3:3.4}" fill="${dots==="f"?"#FFFDF6":"#C8322B"}" ${dots==="f"?'stroke="#D9CFB8" stroke-width=".8"':""}/>`).join("")}return o};
 const pics=[`<ellipse cx="30" cy="72" rx="11" ry="7" fill="url(#scBean2)"/><path d="M21 72C27 69 33 75 39 72" stroke="#6E7B4A" stroke-width="1.6" fill="none"/>`,`<path d="M30 78V52" stroke="#7E9A4E" stroke-width="3" stroke-linecap="round"/>${leaf(30,54,-24,.7)}${leaf(30,54,204,.7)}`,tree(38,.75),tree(56,.95,"f"),tree(56,.95,"c")];
 return `<figure class="schFig schSteps"><svg width="0" height="0" aria-hidden="true"><defs><linearGradient id="scLeaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7FB069"/><stop offset="1" stop-color="#3F7A45"/></linearGradient><linearGradient id="scBean2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#CBD3A0"/><stop offset="1" stop-color="#8F9D66"/></linearGradient></defs></svg><ol>${st.map((s,i)=>`<li><svg viewBox="0 0 60 88" aria-hidden="true"><ellipse cx="30" cy="80" rx="20" ry="4" fill="#8A5A34" opacity=".35"/>${pics[i]}</svg><b>${nm(s)}</b><small>${Array.isArray(s[3])?nm(s[3]):escH(U("Start","Início","Begin"))}</small></li>`).join("")}</ol></figure>`}};

// all the others are in lib/pics.js
const pic=ref=>{const P=window.LIB?.pics;return PIC[ref]?PIC[ref]():P&&Object.prototype.hasOwnProperty.call(P,ref)?P[ref](U,escH):""};

// ---------- one lesson
function lessonHTML(ref){const it=item(ref),c=chOf(ref),i=c[4].indexOf(ref),nx=c[4].slice(i+1).find(r=>!read(r)),pts=short(ref);
 return `<div class="lb lbArt sch" data-lesson-ref="${escH(ref)}"><p class="lbMeta">${nm(c[2])} · ${i+1}/${c[4].length}</p><h2 id="sheetTitle" class="lbTitle">${t(it.title)}</h2><p class="lbLead">${t(it.sub)}</p>${pic(ref)}
 <div class="schShort"><h3>${escH(U("In short","Em resumo","In het kort"))}</h3><ul>${pts.map(p=>`<li>${t(p)}</li>`).join("")}</ul></div>
 <button type="button" class="schDeepBtn" data-deep aria-expanded="false" aria-controls="schDeep">${escH(U("Go deeper","Saber mais","Meer weten"))}<small>${escH(U("The whole story, a try-it and a quick quiz","A história toda, uma experiência e um miniteste","Het hele verhaal, een proefje en een korte quiz"))}</small></button>
 <div id="schDeep" class="schDeep" hidden tabindex="-1">${LIB_REST(lang(),it)}</div>
 <button type="button" class="schDone ghost" data-got="${escH(ref)}">${nx&&item(nx)?`${escH(U("Got it. Next:","Percebi. A seguir:","Snap ik. Volgende:"))} ${t(item(nx).title)}`:escH(U("Got it","Percebi","Snap ik"))}</button></div>`}
let wanted="";
function open(ref){if(!ALL.includes(ref))return;wanted=ref;return load().then(()=>{if(wanted!==ref||!item(ref))return;wanted="";libOpen(lessonHTML(ref))},()=>{if(wanted===ref)toast(L({en:"This part could not be loaded. Check your connection and try again.",pt:"Não foi possível carregar esta parte. Verifica a ligação e tenta outra vez.",nl:"Dit deel kon niet laden. Controleer je verbinding en probeer opnieuw."}))})}

// ---------- the Learn page
const day=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
function today(){const left=ALL.filter(r=>!read(r));return left.length?left[day()%left.length]:""}
function hero(){const el=$("schHero");if(!el)return;const n=nRead(ALL),ref=today(),it=ready&&ref?item(ref):null,pct=Math.round(n/ALL.length*100);
 el.innerHTML=`<div class="schHero">${ref?`<span class="kick">${escH(U("Today's lesson","A lição de hoje","De les van vandaag"))}</span><b class="schT">${it?t(it.title):nm(chOf(ref)[2])}</b><p>${it?t(it.sub):""}</p><button type="button" data-lesson-open="${escH(ref)}">${escH(U("Read it","Ler","Lezen"))}</button>`:`<span class="kick">${escH(U("All lessons read","Todas as lições lidas","Alle lessen gelezen"))}</span><b class="schT">${escH(U("You know your coffee.","Tu percebes de café.","Jij kent je koffie."))}</b><p>${escH(U("Open any chapter to read a lesson again.","Abre um capítulo para reler uma lição.","Open een hoofdstuk om een les nog eens te lezen."))}</p>`}
 <div class="schProg"><div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="${ALL.length}" aria-valuenow="${n}" aria-label="${escH(U("Lessons read","Lições lidas","Gelezen lessen"))}"><i style="width:${pct}%"></i></div><span class="num">${n}/${ALL.length}</span></div></div>`}
const GLB=()=>`<svg viewBox="0 0 96 96" aria-hidden="true"><defs><clipPath id="scGl"><circle cx="48" cy="48" r="42"/></clipPath></defs><circle cx="48" cy="48" r="42" fill="#5E8FE0"/><g clip-path="url(#scGl)"><path d="M0 34h96v28H0Z" fill="#FFECBE" opacity=".28"/><path d="M20 12C34 6 44 14 42 22C38 28 30 28 30 34C34 40 44 38 48 46C52 56 42 62 40 74C36 84 30 78 30 68C30 58 22 54 22 46C18 38 10 34 12 24Z" fill="#F3EBDD"/><path d="M34 42C44 38 50 46 49 52C46 60 40 64 34 56Z" fill="#C98B48"/><path d="M64 26C76 20 88 26 94 34V70C84 74 80 68 78 60C68 58 60 50 62 40Z" fill="#F3EBDD"/><path d="M80 44C88 42 92 48 90 56C84 58 78 52 80 44Z" fill="#C98B48"/></g><circle cx="48" cy="48" r="42" fill="url(#clBall)"/><g stroke="#fff" stroke-width="2.4"><circle cx="42" cy="51" r="6" fill="#D93A2B"/><circle cx="85" cy="50" r="4.4" fill="#D93A2B"/><circle cx="25" cy="36" r="4" fill="#7A4520"/></g></svg>`;
const ofN=(a,b)=>a?U(`${a} of ${b} read`,`${a} de ${b} lidas`,`${a} van ${b} gelezen`):U(`${b} lessons`,`${b} lições`,`${b} lessen`);
function home(){const el=$("schChapters");if(!el)return;hero();
 el.innerHTML=(window.GLOBE?`<button type="button" class="schGlobe" data-topic="ch:world"><span><b>${escH(WORLD())}</b><span>${escH(U("Turn the globe and tap a country","Roda o globo e toca num país","Draai de wereldbol en tik op een land"))}</span></span>${GLB()}</button>`:"")+`<div class="secHead"><h2>${escH(U("From plant to cup","Da planta à chávena","Van plant tot kopje"))}</h2></div><div class="topics">${CH.map(c=>{const n=nRead(c[4]),all=n===c[4].length;return `<button type="button" class="card" data-topic="ch:${c[0]}"><span class="art">${c[1]()}</span><span class="txt"><h3>${nm(c[2])}</h3><p>${nm(c[3])}</p><small class="schN${all?" all":""}">${all?"✓ ":""}${escH(ofN(n,c[4].length))}</small></span></button>`}).join("")}</div>`;
 $("schLib").innerHTML=`<div class="secHead"><h2>${escH(U("More to explore","Mais para explorar","Meer ontdekken"))}</h2></div><div class="lb">${LIB_HUB(lang())}</div>`;
 $("schMake").textContent=U("Make better coffee","Faz melhor café","Zet betere koffie");
 if(!ready)load().then(()=>{hero()},()=>{})}
function brewCard(){const b=$("schBrew");if(!b)return;const n=nRead(ALL);
 b.innerHTML=`<span class="schBi" aria-hidden="true">${T[1]}</span><span class="ltxt"><b>${escH(U("Learn about coffee","Aprende sobre café","Leer over koffie"))}</b><span>${escH(U("From the plant to your cup","Da planta à tua chávena","Van de plant tot je kopje"))} · ${escH(ofN(n,ALL.length))}</span></span>${CHEV}`}

// ---------- a chapter page
const row=(attr,pic,a,b,done)=>`<button type="button" class="lrow${done?" isRead":""}" ${attr}><span class="lthumb">${pic}</span><span class="ltxt"><b>${a}</b><span>${b}</span></span>${done?`<span class="schOk" role="img" aria-label="${escH(U("Read","Lida","Gelezen"))}">✓</span>`:CHEV}</button>`;
function chapter(k,host){if(k==="ch:world"&&window.GLOBE)return GLOBE.mount(host);window.GLOBE?.stop();const c=chBy(k);if(!c)return false;
 const draw=()=>{host.innerHTML=`<p class="lbLead">${nm(c[3])}</p>${window.LISTEN?`<button type="button" class="ghost lsCh" data-listen-ch="${k}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>${escH(U("Listen to this chapter","Ouvir este capítulo","Luister naar dit hoofdstuk"))}</button>`:""}`+c[4].map((r,i)=>{const it=item(r);return row(`data-lesson-open="${r}"`,`<span class="schNo">${i+1}</span>`,it?t(it.title):"…",it?t(it.sub):"",read(r))}).join("")};
 draw();if(!ready)load().then(()=>{if(learnTopic===k)draw()},()=>{if(learnTopic===k)host.innerHTML=failed()});return true}
const WORLD=()=>U("Coffee around the world","O café pelo mundo","Koffie over de hele wereld");
const title=k=>{if(k==="ch:world")return window.GLOBE?WORLD():"";const c=chBy(k);return c?U(c[2][0],c[2][1],c[2][2]):""};
function refresh(){brewCard();if(page==="learn")home();else if(page==="topic"&&title(learnTopic)){$("pageTitle").textContent=title(learnTopic);chapter(learnTopic,$("topicCards"))}}

// ---------- search through every lesson, country, tradition and word
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const text=x=>x==null?"":typeof x!=="object"?"":typeof x.en==="string"?L(x)+" "+x.en:Object.values(x).map(text).join(" ");
let idx=null,idxLang="";
function index(){if(idx&&idxLang===lang())return idx;idxLang=lang();const D=window.LIB||{};
 return idx=[...ALL.map(r=>({k:"l",r,it:item(r)})),...(D.origins?.items||[]).map(it=>({k:"o",r:"origins:"+it.id,it})),...(D.trad?.items||[]).map(it=>({k:"t",r:"trad:"+it.id,it})),...(D.words?.terms||[]).map(it=>({k:"w",it}))].filter(x=>x.it).map(x=>({...x,a:norm(text(x.it.title||x.it.w)),b:norm(text({s:x.it.sub,g:x.it.country})+" "+(x.it.where||"")+" "+(x.k==="l"?text(short(x.r)):text(x.it.d))),c:norm(text(x.it.blocks||x.it.story||""))}))}
let findQ="";
const FIND=["origins","trad","words"];
function find(q,host,others){findQ=q;load().then(()=>Promise.all(FIND.map(LIB_NEED))).then(()=>{
  if(findQ!==q||!host.isConnected||host.hidden)return;const n=norm(q);
  const hit=index().map(x=>({x,s:x.a.startsWith(n)?4:x.a.includes(n)?3:x.b.includes(n)?2:n.length>2&&x.c.includes(n)?1:0})).filter(h=>h.s).sort((a,b)=>b.s-a.s),of=(k,m)=>hit.filter(h=>h.x.k===k).slice(0,m).map(h=>h.x);
  const les=of("l",12),ori=of("o",8),tr=of("t",6),w=of("w",5),sec=(h,b)=>b?`<section class="lgroup"><h3>${escH(h)}</h3>${b}</section>`:"";
  const top=sec(U("Coffee lessons","Lições de café","Koffielessen"),les.map(x=>row(`data-lesson-open="${x.r}"`,chOf(x.r)[1](),t(x.it.title),t(x.it.sub),read(x.r))).join(""));
  const rest=sec(U("Growing countries","Países produtores","Koffielanden"),ori.map(x=>row(`data-libart="${escH(x.r)}"`,`<span class="lbFlag">${escH(x.it.f)}</span>`,t(x.it.title),t(x.it.sub))).join(""))+sec(U("Coffee traditions","Tradições do café","Koffietradities"),tr.map(x=>row(`data-libart="${escH(x.r)}"`,`<span class="lbFlag">${escH(x.it.flag||"")}</span>`,t(x.it.title),t(x.it.country))).join(""))+sec(U("Words","Palavras","Woorden"),w.length?`<dl class="lbTerms">${w.map(x=>`<div><dt>${t(x.it.w)}</dt><dd>${t(x.it.d)}</dd></div>`).join("")}</dl>`:"");
  host.querySelectorAll(".schFound").forEach(e=>e.remove());
  host.insertAdjacentHTML("afterbegin",`<div class="schFound">${top}</div>`);host.insertAdjacentHTML("beforeend",`<div class="schFound">${rest||(!top&&!others?`<p class="hint">${escH(U(`Nothing found for “${q}”. Try another word.`,`Nada encontrado para «${q}». Tenta outra palavra.`,`Niets gevonden voor ‘${q}’. Probeer een ander woord.`))}</p>`:"")}</div>`)},()=>{if(findQ===q&&!others)host.innerHTML=failed()})}

// ---------- the short practical lessons link to the deep one
const MORE={water:"learn:water-chemistry",burr:"learn:grind-distribution",grind:"learn:grind-distribution",extraction:"craft:extraction-science",sour:"craft:extraction-science",bitter:"craft:cup-chemistry",roast:"craft:roast-levels",fresh:"learn:resting-degassing",caffeine:"craft:coffee-body",decaf:"learn:decaf-processes",crema:"craft:crema",beans:"plant:species",ratio:"learn:espresso-recipes",dose:"craft:espresso-how",wheel:"learn:lexicon",sip:"craft:how-we-taste",mouth:"craft:how-we-taste",label:"learn:buying-beans",methods:"craft:immersion-percolation",bloom:"craft:pour-technique",pre:"learn:espresso-profiling",temp:"learn:brewing-chart",channel:"craft:espresso-how",channel2:"craft:espresso-how",humid:"learn:grind-distribution",h10a:"craft:machine-inside",sette:"learn:grind-distribution"};
function more(art,body){const ref=Object.prototype.hasOwnProperty.call(MORE,art)?MORE[art]:"";if(!ref||!body)return;
 body.insertAdjacentHTML("beforeend",`<button type="button" class="schDeepBtn" data-lesson-open="${ref}">${escH(U("Go deeper","Saber mais","Meer weten"))}<small></small></button>`);const s=body.lastElementChild.lastElementChild;
 load().then(()=>{const it=item(ref);if(it&&s.isConnected)s.textContent=L(it.title)},()=>{})}
if(window.FX){const mount=FX.mount;FX.mount=(a,b)=>{mount(a,b);more(a,b)}}

document.addEventListener("click",e=>{const b=e.target.closest("[data-lesson-open],[data-deep],[data-got],#schLib [data-sec]");if(!b)return;const d=b.dataset;
 if(d.lessonOpen){open(d.lessonOpen);return}
 if("deep" in d){const box=b.parentNode.querySelector(".schDeep");box.hidden=false;b.hidden=true;b.setAttribute("aria-expanded","true");box.focus({preventScroll:true});box.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});return}
 if(d.got){const c=chOf(d.got),nx=c[4].slice(c[4].indexOf(d.got)+1).find(r=>!read(r));markRead(d.got);if(nx)open(nx);else $("sheet").close();return}
 if(d.sec){show("know");renderLibrary($("knowSimple"),lang(),libOpen,d.sec)}});

const oldLearn=renderLearn;renderLearn=function(){oldLearn();home()};
window.SCHOOL={chapter,title,refresh,find,open,all:ALL,done:markRead,
 refs:k=>{const c=chBy(k);if(!c)return [];const left=c[4].filter(r=>!read(r));return left.length?left:c[4]},
 page:ref=>load().then(()=>item(ref)?lessonHTML(ref):"")};
refresh();
})();

// Whole beans: a starting number on YOUR grinder for every brewer, and where that number comes from.
// Loaded after dialin.js and before app.js: everything from app.js (METHODS, G, parseGrind, shots…) is used at call time.
// How it works: each brewer wants a grain size (in microns). A grinder's scale is close to a straight line, so two known
// points (its espresso range, or published filter and French press settings) give the number for every other brewer.
// These are starting points. The cups you rate move them.
const GRIND_UM={cezve:130,espresso:280,moka:480,phin:480,aeropress:500,iced:500,v60:550,buna:550,drip:650,olla:850,kok:900,french:995,cold:1000};
// published settings, as [microns, setting]: Baratza's own starting points, makers' ranges, and the middle of the
// ranges on honestcoffeeguide.com (checked December 2026)
// Rommelsbacher EKM 500: filter 15, French press 35 (manual, via Coffeeness). Tchibo grinder: filter 6–16, French press 16–26 (Coffeeness).
const GRIND_AT={rommelsekm500:[[650,15],[995,35]],tchibogrinder:[[650,11],[995,21]],encore:[[550,15],[995,28]],virtuosoplus:[[550,15],[995,28]],encoreesp:[[280,8],[550,20],[995,32]],encoreesppro:[[280,8],[550,20],[995,32]],
  sette30:[[280,9],[550,17]],sette270:[[280,"9E"],[550,"16E"]],sette270wi:[[280,"9E"],[550,"16E"]],varioplus:[[280,"2Q"],[550,"5M"]],forteap:[[280,"2Q"],[550,"5M"]],
  variowplus:[[550,"4M"],[995,"9M"]],fortebg:[[550,"4M"],[995,"9M"]],niche:[[280,18],[550,44]],bsgp:[[280,10],[550,34],[995,60]],sagedcpro:[[280,10],[550,34],[995,60]],
  comandante:[[280,9],[550,21],[995,30]],k6:[[280,42],[550,100],[995,140]],kultra:[[280,41],[550,84]],x1zzp6:[[550,35],[995,70]],
  fellowopus:[[280,1.5],[550,4.5],[995,8.5]],fellowode:[[550,1.66],[995,5.66]],fellowode2:[[550,3.64],[995,8.59]],
  haskertonpro:[[550,2],[995,6]],haslimplus:[[550,6],[995,13]],pomini2:[[280,5],[550,10],[995,17]],potall2:[[280,5],[550,10],[995,17]],
  wilfauniform:[[280,5],[550,18],[995,33]],dlkg79:[[550,3],[995,11]],krupsgvx2:[[550,6],[995,14]]};
// "Other grinder" with its scale never filled in: a number would mean nothing
const plainCustom=g=>g.id==="custom"&&["min","max","step","start"].every(x=>String(g[x])===String(GRINDERS.custom[x]));
const ESP_RANGE=/spresso is about ([\d.]+[A-Z]?)(?: \([^)]*\))?–([\d.]+[A-Z]?)/;
// the known points of this grinder, as [microns, step on its scale], and if they are only a rough guess
function grindPoints(g){
  const at=v=>parseGrind(String(v),g),ok=xs=>xs&&xs.every(p=>p[1]!=null)&&xs[0][1]!==xs[1][1]?xs:null;
  const known=hasKey(GRIND_AT,g.id)&&ok(GRIND_AT[g.id].map(([um,v])=>[um,at(v)]));if(known)return {pts:known,rough:false};
  // blade grinders: the setting is seconds of grinding. Published times: about 5–10 s gives a coarse French press grind
  // (Tasting Table, 2025); 14–21 s a drip grind (KitchenAid's BCG111 chart, by amount); 10–20 s (Hamilton Beach manual).
  if(g.fam==="blade"){const pts=[[650,at(15)],[995,at(8)]];return pts.every(p=>p[1]!=null)?{pts,rough:true}:null}
  if(g.id==="hand"||plainCustom(g)||/Made for filter/.test(g.how||""))return null;
  const m=ESP_RANGE.exec(g.how||""),r=m&&ok([[180,Math.min(at(m[1])??NaN,at(m[2])??NaN)],[380,Math.max(at(m[1])??NaN,at(m[2])??NaN)]]);
  if(r&&r.every(p=>p[1]>=0))return {pts:r,rough:r[1][1]-r[0][1]<4};
  const s=at(g.start);return s>0?{pts:[[0,0],[280,s]],rough:true}:null}
function stepAt(pts,um){let i=0;while(i<pts.length-2&&um>pts[i+1][0])i++;const [a,b]=[pts[i],pts[i+1]];return a[1]+(um-a[0])*(b[1]-a[1])/(b[0]-a[0])}
const goodCup=s=>!s.example&&!(+s.taste)&&!(+s.strength)&&s.grind!=="pre-ground";
// {v: the setting, from: known | rough | yours | over | under}, or {v:"",from:"none"|"ask"} when there is no number to give
function startGrind(k,g=G()){const max=maxIdx(g),um=GRIND_UM[k]+pourUm(k)+(k==="espresso"?0:({2:-30,"-1":15,"-3":30}[roastTemp(bagRoast(mset(k).bean))]||0));
  if(g.none)return {v:"",from:"ask"};
  const mine=[...shots].reverse().filter(s=>goodCup(s)&&(s.grinder||setup.grinder)===g.id&&parseGrind(s.grind,g)!=null),kOf=s=>s.simple?methodOf(s):espShot(s)?"espresso":null;
  const same=mine.find(s=>kOf(s)===k&&sameBrewer(k,s));if(same)return {v:fmtGrind(parseGrind(same.grind,g),g),from:"yours"};
  const P=grindPoints(g);if(!P)return {v:"",from:plainCustom(g)||g.id==="hand"?"ask":"none"};
  if(k==="espresso"&&/doesn't grind fine enough/.test(g.how||""))return {v:fmtGrind(0,g),from:"under"};
  let i=k==="espresso"&&parseGrind(g.start,g)!=null?parseGrind(g.start,g):stepAt(P.pts,um),from=P.rough&&k!=="espresso"?"rough":"known";
  // a cup you liked with another brewer shows how far your grinder is off the usual numbers
  const other=mine.find(s=>GRIND_UM[kOf(s)]);if(other){i+=between(parseGrind(other.grind,g)-stepAt(P.pts,GRIND_UM[kOf(other)]+pourUm(kOf(other),other)),-max*.2,max*.2);from="yours"}
  if(i>max*1.08+.5)return {v:fmtGrind(max,g),from:"over"};if(i<(k==="cezve"?max*.06:-.5-max*.02))return {v:fmtGrind(0,g),from:"under"};
  return {v:fmtGrind(Math.round(i),g),from}}
// your own setting counts only for the grinder it was made with
const ownGrind=k=>{const q=mset(k);return q.grind&&(!q.gr||q.gr===setup.grinder)?String(q.grind):""};
const grindNow=k=>ownGrind(k)||startGrind(k).v;
function setGrind(k,v){const q=mset(k);v=String(v||"").trim().toUpperCase();q.grind=v===startGrind(k).v?"":v;q.gr=setup.grinder}
function grindFrom(k){const g=G(),s=startGrind(k),n=escH(g.short);
  if(s.from==="ask")return `Choose your grinder and you get a number to start with.`;
  if(ownGrind(k))return dialSeries(k).length?"This follows from your last cup.":"Your own setting.";
  return {none:"No numbers are published for your grinder. Match the size above, and write your number here.",
    known:`Starting point for your ${n}. Sour? Go finer. Bitter? Go coarser.`,rough:`A rough guess for your ${n}. Check that it looks like the size above.`,
    yours:"Worked out from a cup you liked with this grinder.",over:"Your grinder may not go coarse enough for this. Start at its coarsest setting.",under:"Your grinder may not go fine enough for this. Start at its finest setting."}[s.from]}
// the grind row in the formula: − is finer, + is coarser
function grindRow(k){const g=G(),v=grindNow(k),num=!g.none&&parseGrind(v,g)!=null,btn=(d,l,t)=>`<button type="button" class="tempBtn" data-gstep="${d}" aria-label="${l}" ${num?"":"disabled"}>${t}</button>`,s=startGrind(k).from;
  return `<div class="amtRow"><div><span>Grind</span><small>${METHODS[k].grind}</small></div><div class="amtCtl">${btn(-1,"Finer","−")}<span class="amtIn"><input id="sGrind" value="${escH(v)}" maxlength="12" autocomplete="off" aria-label="Your grinder setting" placeholder="?"></span>${btn(1,"Coarser","+")}</div></div>
   <p class="hint ${s==="over"||s==="under"?"noGo":""}" id="grindFrom">${grindFrom(k)}</p><button type="button" class="linkBtn" id="pickGrinder">${s==="ask"?"Choose your grinder":"Change grinder"}</button>`}
document.getElementById("recipe").addEventListener("click",e=>{const b=e.target.closest("[data-gstep],#pickGrinder");if(!b)return;if(b.id==="pickGrinder"){openSetup();return}
  const g=G(),i=parseGrind($("sGrind").value,g);if(i==null)return;$("sGrind").value=fmtGrind(i+ +b.dataset.gstep,g);setGrind(sm,$("sGrind").value);saveSetup();$("grindFrom").innerHTML=grindFrom(sm);paintAmts();applyLang()});
document.getElementById("recipe").addEventListener("change",e=>{if(e.target.id!=="sGrind")return;setGrind(sm,e.target.value);saveSetup();renderRecipe()});
// ---------- Translations, added to dialin.js's ----------
Object.assign(DIAL_TR.pt,{"Already ground":"Já moído","I grind my own":"Eu moo o meu","Your beans (optional)":"Os teus grãos (opcional)","Finer":"Mais fina","Coarser":"Mais grossa","Change grinder":"Mudar de moinho","Choose your grinder":"Escolher o teu moinho","Grind your beans":"Moer os grãos",
  "Choose your grinder and you get a number to start with.":"Escolhe o teu moinho e recebes um número para começar.","This follows from your last cup.":"Isto vem do teu último café.","Your own setting.":"A tua própria posição.",
  "No numbers are published for your grinder. Match the size above, and write your number here.":"Não há números publicados para o teu moinho. Procura o tamanho indicado em cima e escreve aqui o teu número.",
  "Worked out from a cup you liked with this grinder.":"Calculado a partir de um café de que gostaste com este moinho.",
  "Your grinder may not go coarse enough for this. Start at its coarsest setting.":"O teu moinho pode não moer grosso o suficiente para isto. Começa na posição mais grossa.",
  "Your grinder may not go fine enough for this. Start at its finest setting.":"O teu moinho pode não moer fino o suficiente para isto. Começa na posição mais fina."});
Object.assign(DIAL_TR.nl,{"Already ground":"Al gemalen","I grind my own":"Ik maal zelf","Your beans (optional)":"Je bonen (optioneel)","Finer":"Fijner","Coarser":"Grover","Change grinder":"Andere molen","Choose your grinder":"Kies je molen","Grind your beans":"Maal je bonen",
  "Choose your grinder and you get a number to start with.":"Kies je molen en je krijgt een getal om mee te beginnen.","This follows from your last cup.":"Dit volgt uit je laatste kopje.","Your own setting.":"Je eigen stand.",
  "No numbers are published for your grinder. Match the size above, and write your number here.":"Voor jouw molen zijn geen getallen gepubliceerd. Zoek de grofte die hierboven staat en schrijf je getal hier.",
  "Worked out from a cup you liked with this grinder.":"Berekend uit een kopje dat je lekker vond met deze molen.",
  "Your grinder may not go coarse enough for this. Start at its coarsest setting.":"Je molen maalt hier misschien niet grof genoeg voor. Begin op de grofste stand.",
  "Your grinder may not go fine enough for this. Start at its finest setting.":"Je molen maalt hier misschien niet fijn genoeg voor. Begin op de fijnste stand."});
DIAL_TR.rx.push([/^Starting point for your (.+)\. Sour\? Go finer\. Bitter\? Go coarser\.$/,"Ponto de partida para o teu $1. Azedo? Mói mais fino. Amargo? Mói mais grosso.","Beginpunt voor je $1. Zuur? Maal fijner. Bitter? Maal grover."],
  [/^A rough guess for your (.+)\. Check that it looks like the size above\.$/,"Uma estimativa para o teu $1. Confirma que se parece com o tamanho indicado em cima.","Een ruwe schatting voor je $1. Kijk of het lijkt op de grofte hierboven."],
  [/^Grind (.+) of beans at (.+), then use it straight away\.$/,(m,a,b)=>`Mói ${ptQ(a)} de grãos na posição ${b} e usa logo.`,(m,a,b)=>`Maal ${nlQ(a)} bonen op stand ${b} en gebruik het meteen.`],
  [/^Grind (.+) of beans to the size on the recipe, then use it straight away\.$/,(m,a)=>`Mói ${ptQ(a)} de grãos no tamanho da receita e usa logo.`,(m,a)=>`Maal ${nlQ(a)} bonen zo fijn als in het recept staat en gebruik het meteen.`]);

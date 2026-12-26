// The chart in the journal: every cup as a dot, by brew time and ratio, for every drink and every way of making it.
// Loaded before app.js; the functions use app.js's helpers when they are called.
// Per way of making it: the target box, as grams of water per gram of coffee and seconds on the brew timer.
// It surrounds the recipe in METHODS; espresso drinks use their own numbers in STYLES.
const CHART_BOX={v60:[15,17.5,150,210],drip:[15,17.5,240,480],french:[14,17.5,240,600],aeropress:[13,17,90,210],moka:[8,11,180,390],cold:[7,9,28800,64800],
  cezve:[9,11,150,270],phin:[4,6,240,360],buna:[12,15,360,540],olla:[17,23,240,420],kok:[14,17,270,400],iced:[7,9,110,200]};
const chSel={style:"",bean:""};
const CH_ESP=["espresso","ristretto","lungo","two"],CH_ALL="all";
const chStyleOf=s=>STYLES[s.style]?s.style:"espresso",chBrew=k=>hasKey(CHART_BOX,k);
function chBox(k){if(chBrew(k)){const [lo,hi,tLo,tHi]=CHART_BOX[k];return {lo,hi,tLo,tHi}}const s=STYLES[k]||STYLES.espresso;return {lo:s.lo,hi:s.hi,tLo:s.tLo,tHi:s.tHi}}
const chTime=(k,t)=>!chBrew(k)?`${Math.round(t)}s`:k==="cold"?`${Math.round(t/3600)} h`:mmss(t);
// about five round numbers between two values
function chTicks(a,b,steps){const st=steps.find(x=>(b-a)/x<=6)||steps[steps.length-1],o=[];for(let v=Math.ceil(a/st)*st;v<=b+1e-9;v+=st)o.push(+v.toFixed(2));return o}
// how far the axes reach: the box in the middle, wider when cups lie outside it, but never so wide that the box gets tiny
function chView(k,xs){
  if(k===CH_ALL)return {x:[-3,3],y:[-3,3],box:[-1,1,-1,1],L:128,xt:[[-2,"shorter"],[0,"on target"],[2,"longer"]],yt:[[2,"weaker"],[0,"on target"],[-2,"stronger"]],
    fx:s=>{const b=chBox(chStyleOf(s));return (s.time-(b.tLo+b.tHi)/2)/((b.tHi-b.tLo)/2)},fy:s=>{const b=chBox(chStyleOf(s));return (s.yield/s.dose-(b.lo+b.hi)/2)/((b.hi-b.lo)/2)}};
  const b=chBox(k),tw=b.tHi-b.tLo,rw=b.hi-b.lo,ts=xs.filter(s=>s.time>0).map(s=>s.time),rs=xs.map(s=>s.yield/s.dose);
  const x=chBrew(k)?[Math.max(0,Math.min(b.tLo-tw*.8,Math.max(b.tLo-tw*3,Math.min(...ts,b.tLo)))),Math.max(b.tHi+tw*.8,Math.min(b.tHi+tw*3,Math.max(...ts,b.tHi)*1.03))]:[10,50];
  const y=chBrew(k)?[Math.max(0,Math.min(b.lo-rw,Math.max(b.lo-rw*3,Math.min(...rs,b.lo)))),Math.max(b.hi+rw,Math.min(b.hi+rw*3,Math.max(...rs,b.hi)*1.02))]:[1,Math.max(3,Math.ceil(b.hi+1.3))];
  return {x,y,box:[b.tLo,b.tHi,b.lo,b.hi],L:72,xt:chTicks(...x,chBrew(k)?[30,60,120,180,300,3600,7200,14400,21600,28800]:[10]).map(t=>[t,chTime(k,t)]),yt:chTicks(...y,[1,2,5,10]).map(r=>[r,`1:${r}`]),fx:s=>s.time,fy:s=>s.yield/s.dose}}
// three good cups make a sweet spot. Espresso needs the same coffee and grinder; other brews use the cups on the chart.
function chSweet(k,xs){if(k===CH_ALL)return null;const ok=chBrew(k)?xs.filter(s=>s.time>0&&!s.example&&Math.abs(+s.taste||0)<=.5&&Math.abs(+s.strength||0)<=.5).slice(-3):chSel.bean?sweetSpot({bean:chSel.bean,style:k,grinder:setup.grinder}).last:null;
  if(!ok)return null;const t=ok.map(s=>+s.time).sort((a,b)=>a-b),r=ok.map(s=>s.yield/s.dose),tol=chBrew(k)?Math.max(chBox(k).tHi>3600?1800:10,Math.ceil((t[2]-t[0])/2)):Math.min(3,Math.max(1,Math.ceil((t[2]-t[0])/2)));
  return {n:ok.length,ids:ok.map(s=>s.id),c:chBrew(k)?(t[0]+t[2])/2:Math.round(t[1]),tol,r0:Math.min(...r),r1:Math.max(...r)}}
function chHint(k,xs,sw){if(!xs.length)return "";if(k===CH_ALL)return "Every cup against the target of its own recipe. Pick one way of making coffee to see real times and ratios.";
  if(!sw)return "Pick a coffee to see its sweet spot.";
  if(sw.n>=3)return chBrew(k)?"Dashed box: your sweet spot, from your last 3 good cups (ringed).":"Dashed box: your sweet spot from the last 3 balanced shots (ringed).";
  return chBrew(k)?`${sw.n} of 3 good cups so far. Your sweet spot appears at 3.`:`${sw.n} of 3 balanced shots with this coffee so far. The sweet spot appears at 3.`}
function renderHist(){
  const pts=shots.filter(s=>s.dose>0&&s.yield>0),brews=Object.keys(METHODS).filter(k=>k!=="espresso").map(k=>METHODS[k].style).filter(chBrew);
  const esp=[...new Set([...CH_ESP,...pts.map(chStyleOf).filter(k=>!chBrew(k))])],all=[CH_ALL,...esp,...brews];
  if(!all.includes(chSel.style))chSel.style=pts.length?chStyleOf(pts[pts.length-1]):"espresso";if(!all.includes(chSel.style))chSel.style="espresso";
  const k=chSel.style,name=x=>METHODS[Object.keys(METHODS).find(m=>METHODS[m].style===x)].name,o=(v,l)=>`<option value="${escH(v)}">${escH(l)}</option>`;
  $("chStyle").innerHTML=o(CH_ALL,"Everything together")+esp.map(x=>o(x,STYLES[x].name)).join("")+brews.map(x=>o(x,name(x))).join("");$("chStyle").value=k;
  // every coffee in your bags, and the ones you logged before
  const has=b=>b!=null&&b!=="",bids=[...new Map([...beans.filter(b=>!b.archived).map(b=>b.id),...pts.map(s=>s.bean).filter(has)].map(b=>[String(b),b])).values()];
  if(chSel.bean&&!bids.some(b=>b==chSel.bean))chSel.bean="";
  $("chBean").innerHTML=o("","All coffees")+bids.map(b=>o(b,beanName(b))).join("");$("chBean").value=chSel.bean;
  const xs=pts.filter(s=>(k===CH_ALL||chStyleOf(s)===k)&&(!chSel.bean||s.bean==chSel.bean)),V=chView(k,xs),sw=chSweet(k,xs),untimed=xs.some(s=>!(s.time>0));
  const W=600,H=380,R=24,T=16,B=48,gap=untimed?70:0,L=V.L,clamp=(v,[a,b])=>Math.max(a,Math.min(b,v)),x=v=>L+gap+(clamp(v,V.x)-V.x[0])/(V.x[1]-V.x[0])*(W-L-gap-R),y=v=>T+(1-(clamp(v,V.y)-V.y[0])/(V.y[1]-V.y[0]))*(H-T-B),[t0,t1,r0,r1]=V.box;
  let g=`<rect x="${x(t0)}" y="${y(r1)}" width="${x(t1)-x(t0)}" height="${y(r0)-y(r1)}" fill="var(--crema-soft)" stroke="var(--crema)"/>`;
  V.xt.forEach(([v,l])=>g+=`<line x1="${x(v)}" x2="${x(v)}" y1="${T}" y2="${H-B}" stroke="var(--line)"/><text x="${x(v)}" y="${H-B+30}" text-anchor="middle">${l}</text>`);
  V.yt.forEach(([v,l])=>g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-10}" y="${y(v)+7}" text-anchor="end">${l}</text>`);
  if(untimed)g+=`<line x1="${L+gap-14}" x2="${L+gap-14}" y1="${T}" y2="${H-B}" stroke="var(--muted)" stroke-dasharray="3 5"/><text x="${L+22}" y="${H-B+30}" text-anchor="middle">–</text>`;
  if(sw&&sw.n>=3){const p=10,a=x(sw.c-sw.tol)-p,b=x(sw.c+sw.tol)+p,c=y(sw.r1)-p,d=y(sw.r0)+p,over=c>T+30;g+=`<rect x="${a}" y="${c}" width="${b-a}" height="${d-c}" rx="12" fill="color-mix(in srgb,var(--good) 14%,transparent)" stroke="var(--good)" stroke-width="2.5" stroke-dasharray="7 5"/><text x="${between((a+b)/2,L+100,W-R-90)}" y="${over?c-10:d+26}" text-anchor="middle" class="chSweet">Sweet spot</text>`}
  xs.forEach((s,i)=>{const cx=s.time>0?x(V.fx(s)):L+22,cy=y(V.fy(s)),hit=sw&&sw.n>=3&&sw.ids.includes(s.id);
    g+=`<g data-j="${escH(s.id)}"><circle cx="${cx}" cy="${cy}" r="${hit?12:10}" fill="${tasteColor(+s.taste||0)}" stroke="${hit?"var(--ink)":"var(--surface)"}" stroke-width="${hit?3:2}" style="animation-delay:${Math.min(i,20)*40}ms"/><circle class="chTap" cx="${cx}" cy="${cy}" r="26" fill="transparent"/></g>`});
  $("chart").innerHTML=g;$("chart").classList.toggle("chEmpty",!xs.length);
  $("chartBox").textContent=k===CH_ALL?"":`Target: 1:${r0}–${r1}, ${chTime(k,t0).replace(/ ?[a-z]$/,"")}–${chTime(k,t1)}`;
  $("chHint").textContent=chHint(k,xs,sw);$("chNoTime").hidden=!untimed;$("chTapHint").hidden=!xs.length;
  $("chNone").hidden=!!xs.length;$("chNone").innerHTML=xs.length?"":`<b>No cups here yet</b><p class="hint">${chSel.bean?"You haven't logged this coffee made this way.":"Make one and say how it tasted. It then shows up as a dot. Aim for the shaded box."}</p><button type="button" class="go" data-chmake="${escH(k)}">Make this coffee</button>`}
document.getElementById("tab-hist").addEventListener("click",e=>{const d=e.target.closest("[data-j]"),m=e.target.closest("[data-chmake]");if(d)openShot(d.dataset.j);
  if(m){const k=Object.keys(METHODS).find(x=>METHODS[x].style===m.dataset.chmake);if(m.dataset.chmake===CH_ALL)show("brew");else if(k&&k!=="espresso"){const b=beans.find(x=>x.id==chSel.bean);pickMethod(k);if(b&&!!b.ground===isPre()){mset(k).bean=b.id;dialBag(k);saveSetup();renderRecipe()}}else openEspresso()}});

// ---------- Translations, added to dialin.js's ----------
Object.assign(DIAL_TR.pt,{"Coffee chart":"Gráfico dos cafés","See your cups side by side and find your sweet spot.":"Compara os teus cafés e encontra o teu ponto ideal.","How you made it":"Como o fizeste","Everything together":"Tudo junto","shorter":"mais curto","longer":"mais longo","on target":"no alvo","weaker":"mais fraco","stronger":"mais forte",
"Every cup against the target of its own recipe. Pick one way of making coffee to see real times and ratios.":"Cada café comparado com o alvo da sua receita. Escolhe uma forma de fazer café para veres tempos e rácios reais.","Dashed box: your sweet spot, from your last 3 good cups (ringed).":"Caixa tracejada: o teu ponto ideal, dos teus últimos 3 bons cafés (com anel).",
"Tap a dot to see that cup.":"Toca num ponto para veres esse café.","Dots on the left, above the dash, have no time.":"Os pontos à esquerda, por cima do traço, não têm tempo.","No cups here yet":"Ainda não há cafés aqui","You haven't logged this coffee made this way.":"Ainda não registaste este café feito desta forma.","Make one and say how it tasted. It then shows up as a dot. Aim for the shaded box.":"Faz um e diz a que soube. Depois aparece como um ponto. Aponta para a caixa sombreada.","Make this coffee":"Fazer este café","Sweet spot":"Ponto ideal","Cups plotted by time and ratio":"Cafés por tempo e rácio"});
Object.assign(DIAL_TR.nl,{"Coffee chart":"Koffiegrafiek","See your cups side by side and find your sweet spot.":"Vergelijk je kopjes en vind je beste punt.","How you made it":"Hoe je het zette","Everything together":"Alles samen","shorter":"korter","longer":"langer","on target":"op doel","weaker":"slapper","stronger":"sterker",
"Every cup against the target of its own recipe. Pick one way of making coffee to see real times and ratios.":"Elk kopje vergeleken met het doel van zijn eigen recept. Kies één zetmethode om echte tijden en verhoudingen te zien.","Dashed box: your sweet spot, from your last 3 good cups (ringed).":"Gestreept vak: je beste punt, uit je laatste 3 goede kopjes (met ring).",
"Tap a dot to see that cup.":"Tik op een stip om dat kopje te zien.","Dots on the left, above the dash, have no time.":"Stippen links, boven het streepje, hebben geen tijd.","No cups here yet":"Hier staan nog geen kopjes","You haven't logged this coffee made this way.":"Je hebt deze koffie nog niet zo gezet en genoteerd.","Make one and say how it tasted. It then shows up as a dot. Aim for the shaded box.":"Zet er een en zeg hoe het smaakte. Daarna verschijnt het als een stip. Mik op het gekleurde vak.","Make this coffee":"Maak deze koffie","Sweet spot":"Beste punt","Cups plotted by time and ratio":"Kopjes naar tijd en verhouding"});
DIAL_TR.rx.push([/^Target: (.+)$/,"Alvo: $1","Doel: $1"],[/^(\d) of 3 good cups so far\. Your sweet spot appears at 3\.$/,"$1 de 3 bons cafés até agora. O teu ponto ideal aparece aos 3.","$1 van 3 goede kopjes tot nu toe. Je beste punt verschijnt bij 3."]);

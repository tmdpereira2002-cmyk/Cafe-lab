// Café Lab illustrations: one hand for every picture in the app. Soft light from the upper left, real materials
// (steel, glass, porcelain, wood, coffee), no outlines, one contact shadow, nothing that doesn't explain something.
// All drawings are fixed strings from this file (no user data). The gradients live once, in a hidden <svg> at the top of
// the page, so every copy of a drawing can use them. Classes such as "bob" or "tamp" are animated in index.html.
(function(){
"use strict";
// ---------- materials ----------
const stops=a=>a.map(([o,c,op])=>`<stop offset="${o}" stop-color="${c}"${op!=null?` stop-opacity="${op}"`:""}/>`).join("");
const H=(id,...s)=>`<linearGradient id="cl${id}">${stops(s)}</linearGradient>`;
const V=(id,...s)=>`<linearGradient id="cl${id}" x1="0" y1="0" x2="0" y2="1">${stops(s)}</linearGradient>`;
const R=(id,cx,cy,r,...s)=>`<radialGradient id="cl${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`;
const DEFS=[
 H("Steel",[0,"#7F8894"],[.14,"#C9D0D7"],[.32,"#FAFBFC"],[.52,"#CDD3DA"],[.8,"#8B95A1"],[1,"#AEB6C0"]),
 V("SteelV",[0,"#F7F9FA"],[.5,"#C8CFD6"],[1,"#8E98A4"]),
 V("SteelIn",[0,"#7C8591"],[.6,"#B9C1CA"],[1,"#D8DDE2"]),
 H("Dark",[0,"#1C1F24"],[.26,"#545C67"],[.55,"#2C3036"],[1,"#15171A"]),
 V("DarkV",[0,"#59616C"],[.4,"#30353B"],[1,"#17191C"]),
 H("Wood",[0,"#7A4726"],[.3,"#CB935F"],[.6,"#A66B3E"],[1,"#66391D"]),
 V("WoodV",[0,"#CB935F"],[.45,"#A66B3E"],[1,"#6B3D20"]),
 H("Cup",[0,"#D3D9E0"],[.26,"#FFFFFF"],[.62,"#F4F6F8"],[1,"#C3CBD4"]),
 V("CupIn",[0,"#C6CDD6"],[1,"#F3F5F7"]),
 R("Plate",.42,.35,.75,[0,"#FFFFFF"],[.7,"#EEF1F4"],[1,"#CBD2DA"]),
 H("Glass",[0,"#FFFFFF",.75],[.1,"#FFFFFF",.18],[.5,"#FFFFFF",.05],[.88,"#FFFFFF",.16],[1,"#FFFFFF",.6]),
 V("Coffee",[0,"#6E4226"],[.35,"#472818"],[1,"#28150C"]),
 R("CoffeeTop",.4,.35,.75,[0,"#6B4127"],[.6,"#3E2214"],[1,"#26130A"]),
 R("Crema",.4,.36,.72,[0,"#DDA566"],[.55,"#C07C3B"],[1,"#8A5121"]),
 R("CremaPale",.42,.38,.7,[0,"#EBD3A6"],[.65,"#D9B87F"],[1,"#AD8246"]),
 R("CremaDark",.42,.38,.7,[0,"#6E4023"],[.6,"#472514"],[1,"#26120A"]),
 V("Milk",[0,"#FFFBF3"],[1,"#E9D7BC"]),
 V("Latte",[0,"#EBCFA9"],[1,"#D3AC7F"]),
 V("Foam",[0,"#FFFFFF"],[1,"#F6EDDF"]),
 R("FoamTop",.4,.3,.8,[0,"#FFFFFF"],[.7,"#FBF4E9"],[1,"#E6D6BE"]),
 V("Long",[0,"#9A6238"],[1,"#5E3419"]),
 V("Choc",[0,"#6A3A22"],[1,"#3A1D10"]),
 V("Cream",[0,"#FFF8E8"],[1,"#EED9AE"]),
 V("Ice",[0,"#F4FBFE"],[1,"#BFDCE8"]),
 V("Water",[0,"#CFE8F5",.95],[1,"#7FB6D8",.95]),
 R("WaterDrop",.36,.62,.75,[0,"#D9F0FB"],[.5,"#8CC4E4"],[1,"#3F86B8"]),
 V("Tea",[0,"#B5652A"],[1,"#7A3712"]),
 V("Lemonade",[0,"#FBF0B4"],[1,"#EBCF67"]),
 V("Ground",[0,"#7B4E31"],[1,"#3E2415"]),
 R("GroundTop",.4,.35,.75,[0,"#8F5F3D"],[.6,"#6A4128"],[1,"#452818"]),
 H("Blue",[0,"#16278A"],[.28,"#5D7BF5"],[.55,"#2E4BD6"],[1,"#141F70"]),
 V("BlueV",[0,"#5874F0"],[1,"#1F37B4"]),
 H("Bag",[0,"#22304F"],[.2,"#3E5180"],[.55,"#2B3A60"],[1,"#18223B"]),
 H("Kraft",[0,"#9C6E42"],[.25,"#D9AE7E"],[.6,"#C0915F"],[1,"#8A5E36"]),
 V("Paper",[0,"#FFFDF8"],[1,"#EFE6D8"]),
 H("Clay",[0,"#7C3B22"],[.28,"#CF7C54"],[.6,"#A8552F"],[1,"#662C17"]),
 H("Copper",[0,"#8A4522"],[.24,"#F1B48A"],[.5,"#C7733F"],[1,"#7A3A1A"]),
 V("Heat",[0,"#F0A24B"],[1,"#C8391F"]),
 R("Shade",.5,.5,.5,[0,"#1A0F08",.34],[.6,"#1A0F08",.14],[1,"#1A0F08",0]),
 R("BeanA",.35,.28,.85,[0,"#C08A5B"],[.45,"#87522F"],[1,"#40210F"]),
 R("BeanR",.35,.28,.85,[0,"#946342"],[.45,"#5F3820"],[1,"#281308"]),
 R("Bean1",.35,.28,.85,[0,"#EBD0A4"],[.5,"#C9A06B"],[1,"#8C6538"]),
 R("Bean2",.35,.28,.85,[0,"#CF9862"],[.5,"#9B6334"],[1,"#5C3518"]),
 R("Bean3",.35,.28,.85,[0,"#99643D"],[.5,"#663A1D"],[1,"#301709"]),
 R("Bean4",.35,.28,.85,[0,"#6C4730"],[.5,"#3A2114"],[1,"#120804"]),
 R("BeanG",.35,.28,.85,[0,"#B7BF8B"],[.5,"#8C9760"],[1,"#566038"]),
 R("BeanD",.35,.28,.85,[0,"#B79676"],[.5,"#7F604A"],[1,"#42301F"]),
 R("Cherry",.35,.28,.8,[0,"#F28B72"],[.45,"#CB3B2B"],[1,"#7A1712"]),
 V("Leaf",[0,"#8DB568"],[1,"#47702F"]),
 R("Sea",.36,.3,.8,[0,"#BFE3F3"],[.55,"#6FAFD3"],[1,"#2F6C98"]),
 R("Ball",.34,.28,.85,[0,"#FFFFFF",.4],[.5,"#FFFFFF",0],[1,"#0B1B2B",.34]),
 R("Rind",.4,.35,.75,[0,"#FFE98A"],[.7,"#F4CE3C"],[1,"#D3A113"]),
 `<linearGradient id="clTemp"><stop offset="0" stop-color="#F0C878"/><stop offset=".5" stop-color="#E8914A"/><stop offset="1" stop-color="#C9402A"/></linearGradient>`
].join("");
function putDefs(){if(document.getElementById("clDefs")||!document.body)return;
 document.body.insertAdjacentHTML("afterbegin",`<svg id="clDefs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>${DEFS}</defs></svg>`)}
putDefs();if(!document.body)document.addEventListener("DOMContentLoaded",putDefs);

// ---------- building blocks ----------
const m=id=>`url(#cl${id})`,n=x=>Math.round(x*100)/100;
let uid=0;const nid=()=>"ca"+(++uid)+Math.random().toString(36).slice(2,5);
const at=(x,y,s,inner)=>`<g transform="translate(${x} ${y})${s!==1?` scale(${s})`:""}">${inner}</g>`;
const sh=(cx,cy,rx,ry)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry||n(rx*.13)}" fill="${m("Shade")}"/>`;
const el=(cx,cy,rx,ry,fill,ex)=>`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${ex?" "+ex:""}/>`;
const ci=(cx,cy,r,fill,ex)=>`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}"${ex?" "+ex:""}/>`;
const re=(x,y,w,h,r,fill,ex)=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${fill}"${ex?" "+ex:""}/>`;
const pa=(d,fill,ex)=>`<path d="${d}" fill="${fill}"${ex?" "+ex:""}/>`;
const ln=(d,col,w,ex)=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${ex?" "+ex:""}/>`;
const tx=(x,y,t,ex)=>`<text x="${x}" y="${y}" text-anchor="middle"${ex?" "+ex:""}>${t}</text>`;
// a turned body: top radius r1 at y1, bottom radius r2 at y2; k flattens the ellipses
const fr=(cx,y1,r1,y2,r2,fill,k=.18)=>pa(`M${n(cx-r1)} ${n(y1)}L${n(cx-r2)} ${n(y2)}A${n(r2)} ${n(r2*k)} 0 0 0 ${n(cx+r2)} ${n(y2)}L${n(cx+r1)} ${n(y1)}A${n(r1)} ${n(r1*k)} 0 0 1 ${n(cx-r1)} ${n(y1)}Z`,fill);
const cyl=(cx,y1,r,y2,fill,top,k=.18)=>fr(cx,y1,r,y2,r,fill,k)+(top?el(cx,y1,r,r*k,top):"");
const rng=seed=>{let s=seed;return ()=>(s=(s*9301+49297)%233280)/233280};
const dots=(count,seed,cx,cy,rx,ry,r0,r1,cols,op)=>{const q=rng(seed);let o="";for(let i=0;i<count;i++){const a=q()*6.283,d=Math.sqrt(q()),r=r0+q()*(r1-r0);o+=ci(cx+Math.cos(a)*d*rx,cy+Math.sin(a)*d*ry,r,cols[Math.floor(q()*cols.length)],op?`opacity="${op}"`:"")}return o};
const GRAIN=["#4A2B19","#8A5B3A","#5E3822","#A27249","#3A2011"];
const steam=(x,y,h=14)=>`<g class="st" fill="none" stroke="var(--muted)" stroke-width="2.4" stroke-linecap="round" opacity=".32"><path d="M${x-6} ${y}c-4-${n(h*.36)} 4-${n(h*.6)} 0-${h}"/><path d="M${x+6} ${y+1}c-4-${n(h*.36)} 4-${n(h*.6)} 0-${h}"/></g>`;
const drop=(x,y,s,ex)=>`<path d="M${x} ${n(y-s)}C${n(x+s*.42)} ${n(y-s*.3)} ${n(x+s*.66)} ${n(y+s*.05)} ${n(x+s*.66)} ${n(y+s*.4)}A${n(s*.66)} ${n(s*.62)} 0 0 1 ${n(x-s*.66)} ${n(y+s*.4)}C${n(x-s*.66)} ${n(y+s*.05)} ${n(x-s*.42)} ${n(y-s*.3)} ${x} ${n(y-s)}Z" fill="${m("WaterDrop")}"${ex?" "+ex:""}/>`+pa(`M${n(x-s*.4)} ${n(y+s*.36)}a${n(s*.42)} ${n(s*.42)} 0 0 0 ${n(s*.3)} ${n(s*.36)}`,"none",`stroke="#fff" stroke-width="${n(Math.max(1,s*.1))}" stroke-linecap="round" opacity=".85"`);

// a coffee bean: "a" is long with an S-shaped crease, "r" is rounder with a straight one; h is half its length
function bean(kind,mat,h){const w=kind==="r"?h*.82:h*.63;
 const body=`M0 ${n(-h)}C${n(w*1.02)} ${n(-h)} ${n(w*1.08)} ${n(h*.5)} ${n(w*.1)} ${n(h)}C${n(-w*.95)} ${n(h*1.02)} ${n(-w*1.06)} ${n(-h*.55)} 0 ${n(-h)}Z`;
 const c=kind==="r"?`M${n(w*.05)} ${n(-h*.86)}C${n(-w*.12)} ${n(-h*.3)} ${n(w*.14)} ${n(h*.3)} ${n(w*.03)} ${n(h*.88)}`:`M${n(w*.12)} ${n(-h*.88)}C${n(-w*.5)} ${n(-h*.4)} ${n(w*.52)} ${n(h*.12)} ${n(-w*.02)} ${n(h*.9)}`;
 return pa(body,m(mat))+ln(c,"#fff",n(w*.17),`opacity=".2" transform="translate(${n(w*.1)} 0)"`)+ln(c,"#1C0D05",n(w*.13),'opacity=".78"')+
  el(-w*.4,-h*.36,w*.15,h*.24,"#fff",`opacity=".26" transform="rotate(-12 ${n(-w*.4)} ${n(-h*.36)})"`)}
const beanAt=(x,y,rot,kind,mat,h,cls)=>`<g transform="translate(${x} ${y}) rotate(${rot})">${cls?`<g class="${cls}">`:""}${bean(kind,mat,h)}${cls?"</g>":""}</g>`;

// porcelain cup, slightly from above; "top" is what you see inside
function cup(cx,y,r,h,top,o={}){const k=o.k||.2,b=y+h,hx=cx+r*.9,ho=`M${n(hx)} ${n(y+h*.2)}c${n(r*.62)} ${n(-h*.12)} ${n(r*.62)} ${n(h*.56)} ${n(-r*.12)} ${n(h*.5)}`;
 return (o.saucer===0?sh(cx,b+1,r*1.05):sh(cx,b+4,r*1.95,r*.24)+el(cx,b+2.6,r*1.72,r*.24,"#B9C2CC")+el(cx,b+1.4,r*1.72,r*.23,m("Plate"))+el(cx,b+1,r*.95,r*.12,"#B7BFC9",'opacity=".5"'))+
  ln(ho,"#AEB7C1",n(r*.24))+ln(ho,"#FBFCFD",n(r*.17))+
  pa(`M${n(cx-r)} ${n(y)}C${n(cx-r)} ${n(y+h*.62)} ${n(cx-r*.72)} ${n(b)} ${n(cx-r*.42)} ${n(b)}A${n(r*.42)} ${n(r*.07)} 0 0 0 ${n(cx+r*.42)} ${n(b)}C${n(cx+r*.72)} ${n(b)} ${n(cx+r)} ${n(y+h*.62)} ${n(cx+r)} ${n(y)}Z`,m("Cup"))+
  el(cx,y,r,r*k,"#FFFFFF")+el(cx,y+.5,r*.91,r*k*.87,m("CupIn"))+(top?`<g>${el(cx,y+r*k*.24,r*.83,r*k*.7,top)}</g>`:"")}
// cup from straight above
const cupTop=(cx,cy,r,inner)=>sh(cx+1,cy+3,r*1.18,r*1.14)+ci(cx,cy,r,m("Plate"))+ci(cx,cy,r*.985,"none",`stroke="#fff" stroke-width="${n(r*.05)}"`)+ci(cx,cy,r*.8,"#B9C2CC")+ci(cx,cy+r*.012,r*.76,m("CupIn"))+inner;

// anything poured into a clear vessel. shape: [top radius, y top, bottom radius, y bottom, bowl?]
function vessel(cx,s,layers,o={}){const [r1,y1,r2,y2,bowl]=s,k=o.k||.15,wall=o.wall||2,h=y2-y1,rad=(t)=>bowl?r2+(r1-r2)*Math.sqrt(Math.max(0,1-Math.pow(t,2.4))):r1+(r2-r1)*t;
 const outline=(off,yb)=>{let l="",r="";const N=16;for(let i=0;i<=N;i++){const y=y1+(yb-y1)*i/N,q=rad(Math.min(1,(y-y1)/h))-off;l+=`${i?"L":"M"}${n(cx-q)} ${n(y)}`;r=`L${n(cx+q)} ${n(y)}`+r}const qb=rad(Math.min(1,(yb-y1)/h))-off;return `${l}A${n(qb)} ${n(qb*k)} 0 0 0 ${n(cx+qb)} ${n(yb)}${r}Z`};
 const id=nid(),yb=y2-(o.base||3),fill0=y1+h*(o.head!=null?o.head:.12),H=yb-fill0;let y=yb,parts=[];
 layers.forEach(([f,mat,surf])=>{const a=y-H*f;parts.push([a,mat,surf]);y=a});
 const q=yy=>rad(Math.min(1,Math.max(0,(yy-y1)/h)))-wall;
 let g="";for(let i=parts.length-1;i>=0;i--){const [a,mat]=parts[i],w=q(a);
  g+=pa(`M${n(cx-w-3)} ${n(a)}H${n(cx-w)}A${n(w)} ${n(w*k)} 0 0 0 ${n(cx+w)} ${n(a)}H${n(cx+w+3)}V${n(y2+8)}H${n(cx-w-3)}Z`,m(mat));
  if(i<parts.length-1)g+=pa(`M${n(cx-w-3)} ${n(a-1.6)}H${n(cx-w)}A${n(w)} ${n(w*k)} 0 0 0 ${n(cx+w)} ${n(a-1.6)}H${n(cx+w+3)}V${n(a)}H${n(cx+w)}A${n(w)} ${n(w*k)} 0 0 1 ${n(cx-w)} ${n(a)}H${n(cx-w-3)}Z`,m(mat),'opacity=".38"')}
 const last=parts[parts.length-1],ws=last?q(last[0]):0;
 const handle=o.handle?`<g>${ln(o.handle,"#8FA2B1",5.4,'opacity=".75"')}${ln(o.handle,"#EEF4F8",3.8)}${ln(o.handle,"#fff",1.2,'transform="translate(-.8 -.8)"')}</g>`:"";
 return `${o.shadow===0?"":sh(cx,y2+(o.sy!=null?o.sy:2),r2*1.7,o.shy||r2*.24)}${o.saucer||""}${handle}<defs><clipPath id="${id}"><path d="${outline(wall,yb)}"/></clipPath></defs>
  ${pa(outline(0,y2),"#EAF2F7",'opacity=".42"')}<g clip-path="url(#${id})">${g}${o.inside||""}</g>${last?el(cx,last[0],ws,ws*k,last[2]):""}${o.over||""}
  ${pa(outline(0,y2),m("Glass"),'stroke="#8FA2B1" stroke-opacity=".55" stroke-width=".9"')}
  ${ln(`M${n(cx-rad(.12)+4.4)} ${n(y1+h*.14)}L${n(cx-rad(bowl?.52:.8)+4.8)} ${n(y1+h*(bowl?.52:.8))}`,"#fff",2.2,'opacity=".6"')}${el(cx,y1,r1-.4,(r1-.4)*k,"none",'stroke="#fff" stroke-width="1.7" opacity=".9"')}${el(cx,y1,r1,r1*k,"none",'stroke="#8FA2B1" stroke-width=".7" opacity=".6"')}`}

// portafilter from the side; (cx,y) is the middle of its rim
function porta(cx,y,o={}){const L=o.len||46,top=o.top===undefined?m("GroundTop"):o.top;
 return `${re(cx+26,y+3.4,16,5.6,2,m("SteelV"))}${pa(`M${cx+39} ${y+2}c6-2.4 ${n(L*.5)}-1.8 ${L-6}-.4a5.6 5.6 0 0 1 0 11.2c-${n(L*.4)} 1.2-${n(L*.7)}.6-${L-6}-1.4z`,m(o.wood?"WoodV":"DarkV"))}${ln(`M${cx+45} ${y+3.6}h${L-16}`,"#fff",1.3,'opacity=".28"')}
 ${o.spout===0?"":`${ln(`M${cx-3} ${y+24}c0 6-7 5-8 11M${cx+3} ${y+24}c0 6 7 5 8 11`,"#7F8894",5.2)}${ln(`M${cx-3} ${y+24}c0 6-7 5-8 11M${cx+3} ${y+24}c0 6 7 5 8 11`,"#D5DAE0",3)}`}
 ${pa(`M${cx-27} ${y+8}C${cx-25} ${y+19} ${cx-16} ${y+25} ${cx-9} ${y+25}H${cx+9}C${cx+16} ${y+25} ${cx+25} ${y+19} ${cx+27} ${y+8}Z`,m("Steel"))}${fr(cx,y,30,y+8.5,29.5,m("Steel"),.16)}${ln(`M${cx-29.5} ${y+8.8}A29.5 4.7 0 0 0 ${cx+29.5} ${y+8.8}`,"#6F7884",.9,'opacity=".6"')}
 ${el(cx,y,30,4.8,m("SteelV"))}${top?el(cx,y+.3,26.6,3.9,top):el(cx,y+.3,26.6,3.9,m("SteelIn"))}`}
// tamper; (cx,y) is the middle of its flat base
const tamper=(cx,y,mat)=>`${pa(`M${cx-5.5} ${y-13}C${cx-13} ${y-22} ${cx-14} ${y-40} ${cx} ${y-41}C${cx+14} ${y-40} ${cx+13} ${y-22} ${cx+5.5} ${y-13}Z`,m(mat||"Wood"))}${el(cx-4,y-34,3.4,4,"#fff",'opacity=".22"')}${fr(cx,y-14,5.6,y-6.5,8,m("Steel"),.2)}${cyl(cx,y-7,25,y,m("Steel"),m("SteelV"),.15)}${fr(cx,y-13.5,5.6,y-7.5,8,m("Steel"),.2)}`;
// kitchen scale; (cx,y) is the middle of its plate, w the width
const scale=(cx,y,w,txt)=>`${sh(cx,y+16,w*.62,4.6)}${pa(`M${cx-w/2+7} ${y-4}H${cx+w/2-7}L${cx+w/2} ${y+4}H${cx-w/2}Z`,m("SteelV"))}${re(cx-w/2,y+3.6,w,12,3,m("DarkV"))}${re(cx-19,y+5.4,38,8.4,2,"#0D1114")}<text x="${cx}" y="${n(y+12.4)}" text-anchor="middle" style="font:600 7.5px var(--mono,monospace);fill:#BFE3FF">${txt}</text>`;
// open steel basket or dosing cup with ground coffee in it
const basket=(cx,y,r,h,o={})=>`${fr(cx,y,r,y+h,r*(o.t||.82),m("Steel"),.17)}${el(cx,y,r*1.07,r*.185,m("SteelV"))}${el(cx,y+.4,r*.93,r*.15,o.top||m("GroundTop"))}${o.grain===0?"":dots(12,5,cx,y+.4,r*.8,r*.11,.4,.8,GRAIN,.7)}`;
// coffee bag, 60 wide and 84 high, standing on (cx, y); "face" is what is printed on it
const bag=(cx,y,mat,face)=>`${sh(cx,y,40,5)}${pa(`M${cx-27} ${y-80}H${cx+27}L${cx+31} ${y-2}Q${cx+31} ${y+1} ${cx+28} ${y+1}H${cx-28}Q${cx-31} ${y+1} ${cx-31} ${y-2}Z`,m(mat))}${pa(`M${cx-27} ${y-80}L${cx-20} ${y-70}V${y+1}H${cx-28}Q${cx-31} ${y+1} ${cx-31} ${y-2}Z`,"#000",'opacity=".12"')}${pa(`M${cx+27} ${y-80}L${cx+20} ${y-70}V${y+1}H${cx+28}Q${cx+31} ${y+1} ${cx+31} ${y-2}Z`,"#000",'opacity=".18"')}${re(cx-28,y-86,56,9,1.8,m(mat))}${re(cx-28,y-86,56,3,1.5,"#fff",'opacity=".16"')}${ln(`M${cx-26} ${y-76.5}h52`,"#000",.8,'opacity=".25"')}${face||""}`;

// ---------- brewers: each stands on (0,0), about 70 units high ----------
const B={
 v60:()=>`${sh(0,0,27,3.6)}${vesselAt([19,-27,20,-1],[[.62,"Coffee",m("CoffeeTop")]],{wall:1.6,head:.1,shadow:0})}${ln("M19 -22c10-1 10 15 1 15","#9DB0BE",3.4)}${ln("M19 -22c10-1 10 15 1 15","#F3F8FA",2)}
  ${fr(0,-35,11,-29,9,m("Cup"),.2)}${el(0,-35,21,3.8,"#C9D0D8")}${el(0,-36,21,3.8,m("Plate"))}${ln("M27 -58c12-1 11 17-5 15","#B4BDC7",5)}${ln("M27 -58c12-1 11 17-5 15","#FBFCFD",3.4)}${fr(0,-66,33,-37,9,m("Cup"),.17)}
  ${ln("M-20 -56C-15 -46-10 -41-6 -38M-4 -60C-3 -50-1 -44 0 -39M14 -58C12 -48 8 -42 5 -39","#AEB8C3",1.1,'opacity=".55"')}${el(0,-66,33,5.7,"#fff")}${el(0,-65.8,30.6,5,m("Paper"))}${el(0,-64.6,26,3.7,m("GroundTop"))}`,
 drip:()=>`${sh(2,0,34,4)}${re(-31,-68,62,20,5,m("DarkV"))}${re(8,-52,22,50,4,m("Dark"))}${re(-31,-7,62,7,3,m("DarkV"))}${re(-27,-65,54,2,1,"#fff",'opacity=".18"')}${pa("M-24 -48H8L3 -36H-19Z","#2B3036")}${pa("M-24 -48H8L7 -45H-23Z","#fff",'opacity=".1"')}
  ${ci(20,-58,3.4,"#0D1114")}${ci(20,-58,1.5,"#7FD48F")}${vesselAt([13,-31,16,-8],[[.7,"Coffee",m("CoffeeTop")]],{wall:1.4,head:.08,shadow:0,cx:-8})}${re(-22,-34,28,4,2,"#23272C")}${ln("M-23 -31c-9 1-9 17-2 17","#23272C",3.2)}`,
 french:()=>`${sh(0,0,27,3.6)}${ln("M17 -47c15-3 15 33 1 32","#1E2125",5.4)}${ln("M18 -46c12-2 12 29 1 29","#59616C",1.3,'opacity=".7"')}${vesselAt([18,-54,18,-2],[[.66,"Coffee",m("CoffeeTop")]],{wall:1.6,head:.08,shadow:0})}${re(-1,-72,2,24,1,m("Steel"))}${fr(0,-31,16,-28,16,m("Steel"),.16)}${el(0,-31,16,2.5,m("SteelV"))}
  ${re(-19.5,-24,39,2.2,1,m("Steel"))}${re(-19.5,-6,39,4,1.8,m("Steel"))}${fr(0,-59,17,-53,19.5,m("Steel"),.16)}${el(0,-59,17,2.6,m("SteelV"))}${re(-1.1,-73,2.2,14,1,m("Steel"))}${ci(0,-75,4.2,m("Dark"))}${ci(-1.3,-76.4,1.1,"#fff",'opacity=".5"')}`,
 aeropress:()=>`${sh(0,0,25,3.4)}${cup(0,-17,16,16,m("CoffeeTop"),{saucer:0,k:.18})}${fr(0,-25,20,-21,18,m("Dark"),.16)}${el(0,-25,20,3.2,"#4A515A")}${fr(0,-29,11,-25,11,m("Dark"),.18)}${fr(0,-62,12.5,-29,12.5,"#8E9BA6",.16)}${fr(0,-62,12.5,-29,12.5,m("Glass"),.16)}${fr(0,-46,11.2,-30,11.2,m("Coffee"),.16)}${el(0,-46,11.2,1.8,"#7B4C2D")}${fr(0,-52,11.4,-48,11.4,m("Dark"),.16)}${el(0,-52,11.4,1.8,"#444B54")}
  ${ln("M-6 -58v26","#fff",1.8,'opacity=".5"')}${fr(0,-64,17,-61,17,m("Dark"),.16)}${el(0,-64,17,2.7,"#4A515A")}${fr(0,-82,9.5,-63,9.5,"#7A8792",.16)}${fr(0,-82,9.5,-63,9.5,m("Glass"),.16)}${fr(0,-85,13,-82,13,m("Dark"),.16)}${el(0,-85,13,2.1,"#59616C")}`,
 moka:()=>`${sh(0,0,27,3.6)}${pa("M16 -61h9c6 0 7 3 6 8l-3 17c-.6 3-5 3-4.6 0l2.6-15h-10z",m("DarkV"))}
  ${pa("M-15 -31L-21 -1H21L15 -31Z",m("Steel"))}${pa("M-15 -31L-21 -1H-11L-7.5 -31Z","#5E6772",'opacity=".28"')}${pa("M7.5 -31L11 -1H21L15 -31Z","#3F4752",'opacity=".34"')}${el(0,-1,21,1.2,"#6F7884",'opacity=".5"')}${ci(12.5,-17,2.2,m("Copper"))}
  ${re(-16.5,-36,33,6,1.6,m("Steel"))}${re(-16.5,-32.6,33,1,0,"#3F4752",'opacity=".35"')}${pa("M-14.5 -36L-19 -62H19L14.5 -36Z",m("Steel"))}${pa("M-14.5 -36L-19 -62H-9.5L-7 -36Z","#5E6772",'opacity=".26"')}${pa("M7 -36L9.5 -62H19L14.5 -36Z","#3F4752",'opacity=".3"')}${pa("M-18.7 -60L-27 -63-17.3 -51Z",m("SteelV"))}
  ${pa("M-19.5 -62L-12 -69H12L19.5 -62Z",m("SteelV"))}${re(-19.5,-63,39,2,1,"#8B95A1")}${pa("M-3.5 -69c-2-4-1.5-8 3.5-8s5.5 4 3.5 8z",m("Dark"))}`,
 espresso:()=>`${sh(0,0,31,4)}${steam(0,-36,14)}${cup(0,-26,17,23,m("Crema"))}`,
 cold:()=>`${sh(0,0,24,3.4)}${vesselAt([18,-60,18,-1],[[.8,"Coffee",m("CoffeeTop")]],{wall:1.8,head:.08,shadow:0,inside:ice([[-7,-36,14],[6,-31,-12],[-3,-21,24]])})}${fr(0,-67,19,-60,19,m("Steel"),.16)}${el(0,-67,19,3,m("SteelV"))}`,
 cezve:()=>`${sh(-4,0,24,3.2)}${pa("M15 -36L44 -49c4-1.6 5.6 3 2 4.6L17 -30Z",m("WoodV"))}${re(11,-38,7,8,1.5,m("Copper"))}${pa("M-17 -38C-13 -30-20 -24-21 -10C-21.5 -3-17 0-12 0H8C13 0 17.5 -3 17 -10C16 -24 9 -30 13 -38Z",m("Copper"))}${pa("M-17 -38L-23 -42-15 -33Z",m("Copper"))}${el(-2,-38,15.6,2.9,"#F3C7A2")}${el(-2,-37.7,13.6,2.3,m("Crema"))}${ln("M-13 -14C-12 -8-11 -5-9 -3","#fff",2,'opacity=".4"')}${steam(-2,-44,12)}`,
 phin:()=>`${sh(0,0,23,3.2)}${vesselAt([16,-33,14,-1],[[.34,"Milk","#F6EBDA"],[.36,"Coffee",m("CoffeeTop")]],{wall:1.6,head:.06,shadow:0})}${ln("M0 -36v14","#4A2A18",1.3)}${el(0,-35,24,3.6,"#9AA3AE")}${el(0,-36.2,24,3.6,m("SteelV"))}${fr(0,-55,14,-37,13,m("Steel"),.17)}${fr(0,-59,15.5,-55,15.5,m("Steel"),.17)}${el(0,-59,15.5,2.6,m("SteelV"))}${fr(0,-64,3,-59.5,4,m("Steel"),.3)}${ci(0,-65,3,m("SteelV"))}`,
 buna:()=>`${sh(0,0,25,3.4)}${ln("M16 -30c15-4 14-26-7-31","#5D2814",4.6)}${ln("M16 -31c12-4 12-23-7-28","#B5633C",1.7)}${pa("M-14 -23C-24 -28-27 -36-29 -44L-24 -45C-21 -37-16 -33-10 -31Z",m("Clay"))}${pa("M-4.5 -66H4.5L5.5 -41C16 -37 22 -28 22 -18C22 -6 13 0 0 0S-22 -6-22 -18C-22 -28-16 -37-5.5 -41Z",m("Clay"))}${el(0,-66,6,1.7,"#D98F69")}${pa("M-3.5 -66c0-5 7-5 7 0z","#E8D7BE")}${ln("M-20.5 -22A21 5 0 0 0 20.5 -22","#F0C9A8",1,'opacity=".45"')}`,
 olla:()=>`${sh(0,0,27,3.6)}${ln("M-18 -42c-11-1-11 14-2 15M18 -42c11-1 11 14 2 15","#7E3B21",4.4)}${pa("M-17 -47C-19 -42-25 -34-25 -21C-25 -7-15 0 0 0S25 -7 25 -21C25 -34 19 -42 17 -47Z",m("Clay"))}${el(0,-47,17.5,3.6,"#D98F69")}${el(0,-46.6,15,2.8,m("CoffeeTop"))}${ln("M-23.5 -28A24 5.5 0 0 0 23.5 -28","#F5DDBF",1.3,'opacity=".55" stroke-dasharray="1 4"')}${ln("M-24.6 -23A24.6 5.6 0 0 0 24.6 -23","#F5DDBF",1.1,'opacity=".4"')}<g transform="rotate(24 6 -50)">${re(3,-62,4.6,18,2,m("Wood"))}</g>${steam(-4,-54,12)}`,
 kok:()=>`${sh(0,0,28,3.6)}${ln("M18 -40c15-2 15 27 2 27","#1F3FA8",4.6)}${pa("M-18 -23L-34 -40-29.5 -42.5-16 -34Z",m("Blue"))}${pa("M-15 -46L-21 -3Q-21 0-18 0H18Q21 0 21 -3L15 -46Z",m("Blue"))}${el(0,-46,15.5,2.8,"#22336F")}${pa("M-15.5 -46.5C-13 -55 13 -55 15.5 -46.5A15.5 2.6 0 0 1-15.5 -46.5Z",m("Blue"))}${ci(0,-55,3,m("Dark"))}${ln("M-12 -38L-15.5 -8","#fff",2.2,'opacity=".35"')}`,
 iced:()=>`${sh(0,0,21,3)}${vesselAt([18,-61,14,-1],[[.88,"Long","#B47A4B"]],{wall:1.7,head:.08,shadow:0,inside:ice([[-6,-42,12],[6,-38,-16],[-5,-29,28],[5,-21,8]])})}`
};
function vesselAt(s,layers,o){return vessel(o.cx||0,s,layers,Object.assign({k:.16},o))}
function ice(list,sz=11){return list.map(([x,y,r])=>`<g transform="translate(${x} ${y}) rotate(${r})">${re(-sz/2,-sz/2,sz,sz,2.4,m("Ice"),'opacity=".82"')}${ln(`M${-sz/2+2.4} ${sz/2-3}V${-sz/2+2.4}H${sz/2-3}`,"#fff",1.2,'opacity=".9"')}</g>`).join("")}

// ---------- drinks ----------
const LAY={esp:["Coffee",m("Crema")],milk:["Latte","#F0DABB"],foam:["Foam",m("FoamTop")],water:["Long","#A9713F"],choc:["Choc","#5A3120"],ice:["Ice","#E6F4FA"],cream:["Cream","#FFF6E2"]};
const SHAPE={demi:[21,56,12,90,1],small:[27,49,15,91,1],cup:[36,45,18,93,1],mug:[27,30,25,97],glass:[25,42,20,97],tall:[20,16,15.5,99]};
const HAND={demi:"M119 62c12-2 12 16-2 16",small:"M125 57c14-2 14 21-3 21",cup:"M134 53c16-2 15 25-5 25",mug:"M127 42c17-2 17 36-1 36"};
function drink(d){const s=SHAPE[d.cup]||SHAPE.cup,cold=/^Affogato/.test(d.n)||d.L.some(l=>l[2]==="ice"),sau=["demi","small","cup"].includes(d.cup),b=s[3],rx=s[0]*1.75;
 const L=d.L.filter(l=>l[2]!=="ice").map(([,f,c])=>[f,LAY[c][0],LAY[c][1]]),iced=d.L.some(l=>l[2]==="ice");
 if(iced){const tot=L.reduce((a,l)=>a+l[0],0);L.forEach(l=>l[0]/=tot)}
 const saucer=sau?sh(100,b+6,rx*1.12,6)+el(100,b+3.8,rx,rx*.125,"#B4BDC7")+el(100,b+2.4,rx,rx*.12,m("Plate"))+el(100,b+1.8,s[2]*1.5,s[2]*.17,"#AEB7C1",'opacity=".45"'):"";
 const o={handle:HAND[d.cup],saucer,shadow:sau?0:1,sy:2,k:.15,head:cold?.1:.11};
 if(iced)o.inside=ice([[93,36,14],[107,41,-14],[94,52,30],[107,58,6]]);
 if(/^Affogato/.test(d.n))return `<svg class="cupS" viewBox="32 6 136 102" aria-hidden="true">${vessel(100,s,[[.46,"Coffee",m("Crema")]],{...o,over:`${ci(100,54,18.5,m("Cream"))}${pa("M81 60c3-3 5 1 8-1s5 2 8 0 5 2 8 0 5 2 8 0 5-1 6 1c0 6-6 12-19 12S81 66 81 60Z","#F3E2BC")}${ci(94,46,4.5,"#fff",'opacity=".55"')}${pa("M85 48C87 34 113 34 115 48C115 54 111.5 53 110.5 50C109 47 107 56 104 56C100.5 56 102.5 49.5 98.5 49.5C95 49.5 96 59 92.5 58C89.5 57 91 50 88.5 50C86.5 50 85 52 85 48Z",m("Coffee"),'opacity=".9"')}${ln("M91 42C94 39 98 38 102 38","#B07A4E",1.6,'opacity=".8"')}`})}</svg>`;
 const top=d.L[d.L.length-1],puffy=top[2]==="foam"&&top[1]>=.3||top[2]==="cream";
 if(puffy){const y=s[1]+(s[3]-3-s[1])*.02+3,r=s[0]-3;o.over=pa(`M${100-r} ${n(y+3)}C${100-r} ${n(y-7)} ${100+r} ${n(y-7)} ${100+r} ${n(y+3)}A${r} ${n(r*.15)} 0 0 1 ${100-r} ${n(y+3)}Z`,m("FoamTop"))}
 return `<svg class="cupS" viewBox="32 6 136 102" aria-hidden="true">${vessel(100,s,L,o)}${cold?"":steam(100,s[1]-7,s[1]<24?9:14)}</svg>`}

// ---------- lessons (200 × 120) ----------
const svg=(k,inner)=>`<svg class="ia ia-${k}" viewBox="0 0 200 120">${inner}</svg>`;
// the ground coffee and particles for "how fine"
const pile=(cx,by,w,h,count,r0,r1,seed)=>{const q=rng(seed);let o=pa(`M${cx-w} ${by}C${cx-w*.55} ${by-h*.2} ${cx-w*.3} ${by-h} ${cx} ${by-h}S${n(cx+w*.55)} ${n(by-h*.2)} ${cx+w} ${by}A${w} ${n(w*.16)} 0 0 1 ${cx-w} ${by}Z`,m("Ground"));
 for(let i=0;i<count;i++){const u=q()*2-1,v=q(),half=h*Math.pow(1-Math.abs(u),1.25),y=by+w*.1-v*(half+w*.1),r=r0+q()*(r1-r0);o+=ci(cx+u*w*.94,y,r,GRAIN[Math.floor(q()*GRAIN.length)],'opacity=".92"')}return sh(cx,by+w*.08,w*1.15,w*.2)+o};
// equirectangular land (longitude, latitude) for the globe
const LAND=["-17,15 -16,21 -10,29 -6,35 10,37 11,33 20,31 32,31 35,27 43,12 51,12 44,2 40,-5 40,-15 35,-24 28,-33 18,-34 15,-27 12,-17 13,-8 9,0 9,4 -4,5 -9,5 -13,9","-77,8 -72,12 -62,10 -51,4 -50,0 -35,-6 -39,-15 -41,-22 -48,-27 -57,-37 -65,-42 -69,-51 -72,-53 -74,-45 -71,-30 -70,-18 -76,-14 -81,-5 -78,2","-165,65 -156,71 -128,70 -95,72 -82,68 -94,60 -82,54 -78,60 -65,59 -56,52 -66,45 -70,42 -76,36 -81,30 -80,25 -84,30 -95,29 -97,22 -90,21 -88,16 -83,10 -80,8 -92,15 -105,20 -110,24 -117,33 -124,42 -125,49 -135,58 -150,60 -160,56","-55,82 -25,82 -20,73 -42,60 -52,65 -60,76","-9,43 -9,37 -2,37 3,43 9,44 16,39 19,41 23,37 28,37 36,37 35,31 43,13 52,17 58,22 50,30 57,26 67,25 73,19 77,8 80,15 87,21 92,22 95,16 99,10 103,2 101,13 106,10 109,14 107,20 115,23 121,30 122,37 127,37 129,42 137,50 142,58 155,60 162,57 162,62 179,65 178,70 140,73 110,76 80,73 60,69 42,67 30,71 14,67 5,61 8,58 12,57 20,60 21,56 10,54 3,51 -4,48 -1,44","114,-22 114,-34 124,-33 131,-31 138,-35 147,-38 153,-28 146,-19 142,-11 137,-16 131,-12 122,-18","95,5 105,-6 102,0","109,1 114,5 118,1 115,-4","131,-1 141,-3 150,-10 138,-8","44,-16 50,-15 46,-25","-5,50 -1,51 -3,58 -6,57","131,32 140,36 142,43 139,38"];
const globe=()=>{const px=(lo,la)=>[n(56+(lo+180)/360*176),n(60-la/90*48)],one=LAND.map(s=>{const p=s.split(" ").map(q=>px(...q.split(",").map(Number)));let d="";p.forEach((a,i)=>{const b=p[(i+1)%p.length],c=[n((a[0]+b[0])/2),n((a[1]+b[1])/2)];d+=i?`Q${a[0]} ${a[1]} ${c[0]} ${c[1]}`:`M${c[0]} ${c[1]}`});const a=p[0],b=p[1];return d+`Q${a[0]} ${a[1]} ${n((a[0]+b[0])/2)} ${n((a[1]+b[1])/2)}Z`}).join("");
 const id=nid();return `<defs><clipPath id="${id}"><circle cx="100" cy="60" r="44"/></clipPath></defs>${sh(100,110,34,4)}${ci(100,60,44,m("Sea"))}<g clip-path="url(#${id})"><g class="spinx"><path d="${one}" fill="#7FA65A"/><path d="${one}" fill="#7FA65A" transform="translate(176 0)"/></g><rect x="56" y="46.7" width="88" height="26.6" fill="#FFD9A0" opacity=".34"/></g>${ci(100,60,44,m("Ball"))}`};
const star=(x,y,s)=>`<path d="M${x} ${y-s}l${n(s*.26)} ${n(s*.74)} ${n(s*.74)} ${n(s*.26)}-${n(s*.74)} ${n(s*.26)}-${n(s*.26)} ${n(s*.74)}-${n(s*.26)}-${n(s*.74)}-${n(s*.74)}-${n(s*.26)} ${n(s*.74)}-${n(s*.26)}z" fill="var(--gold,#B8742A)"/>`;
// milk jug seen from outside, spout on the left; stands on (cx, y)
const pitcher=(cx,y)=>`${sh(cx,y,30,4)}${ln(`M${cx+19} ${y-44}c19-3 18 34 2 33`,"#78818C",6)}${ln(`M${cx+19} ${y-44}c19-3 18 34 2 33`,"#E3E7EB",3.6)}${pa(`M${cx-18} ${y-54}C${cx-19} ${y-38} ${cx-25} ${y-30} ${cx-25} ${y-12}C${cx-25} ${y-3} ${cx-22} ${y} ${cx-17} ${y}H${cx+17}C${cx+22} ${y} ${cx+25} ${y-3} ${cx+25} ${y-12}C${cx+25} ${y-30} ${cx+20} ${y-38} ${cx+19} ${y-54}Z`,m("Steel"))}${pa(`M${cx-17} ${y-56}L${cx-30} ${y-62}C${cx-26} ${y-50} ${cx-22} ${y-42} ${cx-18.5} ${y-36}Z`,m("SteelV"))}`;
const ART={
 start:()=>`${scale(82,76,96,"18.0 g")}${basket(82,52,19,24)}${sh(159,99,20,3)}${re(156,44,6,8,1.5,m("Steel"))}${re(153.5,41,11,4,1.5,m("SteelV"))}${ci(159,74,23,m("SteelV"))}${ci(159,74,19,"#FDFDFC")}${[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>`<path d="M159 ${i%3?58.2:58.2}v${i%3?2:3.6}" transform="rotate(${i*30} 159 74)" stroke="#59616C" stroke-width="${i%3?.9:1.5}" stroke-linecap="round"/>`).join("")}<g class="hand"><path d="M159 78V61" stroke="#C8391F" stroke-width="1.7" stroke-linecap="round"/></g>${ci(159,74,2.2,"#30353B")}`,
 bloom:()=>`${at(108,112,1.18,`${sh(0,0,27,3.6)}${vesselAt([19,-27,20,-1],[[.3,"Coffee",m("CoffeeTop")]],{wall:1.6,head:.1,shadow:0})}${fr(0,-35,11,-29,9,m("Cup"),.2)}${el(0,-35,21,3.8,"#C9D0D8")}${el(0,-36,21,3.8,m("Plate"))}${fr(0,-64,33,-37,9,m("Cup"),.17)}${ln("M-20 -54C-15 -46-10 -41-6 -38M-4 -58C-3 -50-1 -44 0 -39M14 -56C12 -48 8 -42 5 -39","#AEB8C3",1.1,'opacity=".55"')}${el(0,-64,33,5.7,"#fff")}${el(0,-63.8,30.6,5,m("Paper"))}`)}
  <g class="puff">${pa("M79 37.5C84 27 132 27 137 37.5A29 4.6 0 0 1 79 37.5Z",m("GroundTop"))}${[[92,33,2.6],[101,31.5,1.8],[108,34,3],[117,32.5,2],[124,35,2.4],[112,30.5,1.3],[98,36,1.5]].map(([x,y,r])=>ci(x,y,r,"#C99560")+ci(x-r*.3,y-r*.3,r*.35,"#fff",'opacity=".7"')).join("")}</g>
  ${ln("M8 50C30 50 26 15 54 14C66 13.5 74 15 80 20","#78818C",8)}${ln("M8 50C30 50 26 15 54 14C66 13.5 74 15 80 20","#DDE2E7",5.4)}${ln("M9 48.5C28 48.5 25 13.5 54 12.5C64 12 71 13 76 16","#fff",1.4,'opacity=".8"')}<path class="pour" d="M80 20C86 23 89 27 90.5 33" fill="none" stroke="#8CC4E4" stroke-width="2.6" stroke-linecap="round"/>`,
 decaf:()=>`${sh(84,100,30,4.5)}${beanAt(84,64,-18,"a","BeanD",35)}<g class="drops">${drop(52,30,9)}${drop(74,17,7)}${drop(112,24,8)}</g><g class="mol">${ln("M146 44l13-7.5 13 7.5v15l-13 7.5-13-7.5z","#8E98A4",2.6)}${ln("M172 44l12-6M159 66.5V79","#8E98A4",2.6)}${[[146,44],[159,36.5],[172,44],[172,59],[159,66.5],[146,59]].map(([x,y],i)=>ci(x,y,4.4,i%3===1?m("BlueV"):"#59616C")+ci(x-1.4,y-1.4,1.2,"#fff",'opacity=".6"')).join("")}${ci(184,38,3.6,m("Heat"))}${ci(159,79,3.6,m("Heat"))}</g>${ln("M139 80L183 26","#C8391F",3.4,'opacity=".9"')}`,
 wheel:()=>`${sh(100,111,40,5)}<g class="spin"><g transform="translate(100 60)">${["#D9553D","#C97BA6","#E3A548","#9A6A48","#B9563A","#6B4631","#D0AF3C","#7FA65A"].map((c,i)=>{const p=(a,r)=>`${n(r*Math.sin(a*Math.PI/180))} ${n(-r*Math.cos(a*Math.PI/180))}`,a=i*45+1.2,b=(i+1)*45-1.2;return `<path d="M${p(a,23)}L${p(a,50)}A50 50 0 0 1 ${p(b,50)}L${p(b,23)}A23 23 0 0 0 ${p(a,23)}Z" fill="${c}"/><path d="M${p(a,23)}L${p(a,35)}A35 35 0 0 1 ${p(b,35)}L${p(b,23)}A23 23 0 0 0 ${p(a,23)}Z" fill="#fff" opacity=".22"/>`}).join("")}</g></g>${ci(100,60,20,m("Plate"))}${ci(100,60,15.5,"#B9C2CC")}${ci(100,60,14.6,m("Crema"))}`,
 water:()=>`${el(100,98,56,11,m("Water"),'opacity=".3"')}${el(100,98,38,7.4,m("Water"),'opacity=".45"')}${el(100,98,20,3.9,m("Water"),'opacity=".8"')}<g class="bob">${drop(100,48,36)}</g>`,
 clean:()=>`${sh(84,97,44,5)}${porta(76,58,{len:58,top:null})}<g class="brush"><g transform="translate(88 50) rotate(32)">${re(-4,-44,8,34,4,m("Blue"))}${re(-6,-14,12,6,1.5,m("Steel"))}${pa("M-6 -8H6L8 7C4 9-4 9-8 7Z","#EDE3D0")}${ln("M-4 -6L-5 6M0 -6V7M4 -6L5 6","#C6B594",1)}</g></g><g class="spark">${star(150,30,9)}${star(168,48,5.5)}${star(40,34,6)}</g>`,
 caffeine:()=>`${sh(58,87,17,3)}${sh(142,85,18,3)}${beanAt(58,52,-14,"a","BeanA",32,"bob")}${beanAt(142,54,14,"r","BeanR",28,"bob b2")}${tx(58,110,"arabica 1×")}${tx(142,110,"robusta 2×")}`,
 label:()=>bag(100,108,"Bag",`<g class="valve">${ci(100,46,4.6,"#18223B")}${ci(100,46,4.6,"none",'stroke="#7F91BD" stroke-width=".9"')}${ci(100,46,1.3,"#7F91BD")}</g>${re(78,55,44,42,2.5,m("Paper"))}<g transform="translate(100 64) rotate(-24)">${bean("a","BeanA",6)}</g>${re(84,74,32,3,1.5,"#5B514A")}${re(88,80,24,2.2,1.1,"#B9AFA3")}<rect class="stamp" x="86" y="86" width="28" height="7" rx="2" fill="var(--crema)"/>`),
 world:globe,
 phone:()=>`${sh(100,114,30,3.6)}${re(73,6,54,106,11,m("Dark"))}${re(75.5,8.5,49,101,9,"#F3F5F8")}${re(75.5,8.5,49,101,9,m("Sea"),'opacity=".35"')}${re(92,11.5,16,4,2,"#15171A")}${[[81,24],[96,24],[111,24],[81,40],[111,40],[81,56],[96,56],[111,56]].map(([x,y],i)=>re(x,y,10.5,10.5,3,["#fff","#DDE6EE","#fff","#E9EEF3","#fff","#fff","#DDE6EE","#fff"][i],'opacity=".95"')).join("")}<g class="a-glow">${re(94,37.5,15,15,4.2,m("BlueV"))}<g fill="#fff">${[45,135,225,315].map(a=>`<ellipse cx="101.5" cy="41.4" rx="1.7" ry="2.9" transform="rotate(${a} 101.5 45)"/>`).join("")}</g></g>${re(86,102,28,2.2,1.1,"#30353B",'opacity=".6"')}`,
 channel2:()=>`${sh(94,97,42,5)}${porta(86,58,{len:52})}<g class="tamp">${tamper(86,43)}</g>${tx(100,113,"level, even, then tamp")}`,
 tamp:()=>`${sh(94,97,42,5)}${porta(86,58,{len:52})}${tamper(86,59)}<g class="a-press" fill="none" stroke="var(--crema)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M44 18v20M38.5 32.5l5.5 6 5.5-6M128 18v20M122.5 32.5l5.5 6 5.5-6"/></g>${tx(100,113,"level, firm, the same")}`,
 milk:()=>`${pitcher(96,100)}${el(97,45.5,19.5,4,"#E3E7EB")}${el(97,45.8,17.4,3.3,m("FoamTop"))}<g class="a-sway">${ln("M130 6C124 18 112 30 106 47","#6B7480",6)}${ln("M130 6C124 18 112 30 106 47","#E3E7EB",3.8)}</g>${pa("M86 45.8a11 1.9 0 0 0 17 1","none",'stroke="#D9C6A6" stroke-width="1.1" stroke-linecap="round"')}${tx(100,116,"stretch, then spin")}`,
 sour:()=>`${at(64,92,1.15,`${steam(0,-40,12)}${cup(0,-28,19,25,m("CremaPale"))}`)}<g class="lemon">${sh(145,91,24,3.6)}${ci(145,64,26,m("Rind"))}${ci(145,64,23,"#FFFBE6")}${[0,1,2,3,4,5,6,7].map(i=>`<path d="M145 62C140 55 138.5 49 140 44.5Q145 41.8 150 44.5C151.5 49 150 55 145 62Z" fill="#F6D94F" transform="rotate(${i*45} 145 64)"/><path d="M145 59C143 54 142.5 50 143 47" fill="none" stroke="#FFF3B0" stroke-width="1" stroke-linecap="round" transform="rotate(${i*45} 145 64)"/>`).join("")}${ci(145,64,2,"#FFFBE6")}</g>${tx(100,114,"sharp, early, thin")}`,
 bitter:()=>`${at(64,92,1.15,`${steam(0,-40,12)}${cup(0,-28,19,25,m("CremaDark"))}`)}<g class="choc">${sh(146,92,26,3.6)}<g transform="rotate(-7 146 62)">${re(124,36,44,54,3,"#2C150B")}${[0,1,2].flatMap(c=>[0,1,2].map(r=>{const x=125.5+c*14,y=37.5+r*17.3;return re(x,y,13,16.3,1.6,"#4E2A18")+re(x+2,y+2,9,12.3,1.2,"#5F3520")+ln(`M${x+2.6} ${y+13}V${y+2.6}H${x+10}`,"#8A5738",.9,'opacity=".7"')})).join("")}</g></g>${tx(100,114,"harsh, late, drying")}`,
 beans:()=>`${sh(64,89,19,3.2)}${sh(140,86,19,3.2)}${beanAt(64,52,-16,"a","BeanA",36,"bob")}${beanAt(140,55,15,"r","BeanR",30,"bob b2")}${tx(64,112,"arabica")}${tx(140,112,"robusta")}`,
 roast:()=>[1,2,3,4].map((k,i)=>`${sh(32+i*45.5,80,13,2.4)}<g transform="translate(${32+i*45.5} 53) rotate(${i%2?12:-12})"><g class="rb" style="animation-delay:${n(i*-1.7)}s">${bean("a","Bean"+k,25)}</g></g>`).join("")+tx(32,106,"light")+tx(169,106,"dark"),
 burr:()=>`${sh(40,92,24,3)}${sh(100,92,24,3)}${sh(162,92,22,3)}
  <g class="feed">${`<ellipse cx="35" cy="17" rx="3" ry="4" fill="#6A3C1C"/><ellipse cx="45" cy="13" rx="3" ry="4" fill="#7E4B27"/>`}</g>${fr(40,34,23,72,19,m("Steel"),.2)}${el(40,34,23,4.8,m("SteelV"))}${el(40,34.5,18,3.6,"#59616C")}${pa("M29 36C31 27 37 22 40 22S49 27 51 36A11 2.2 0 0 1 29 36Z",m("Steel"))}<g class="teeth">${ln("M33 35C34 30 36 26 38 24M40 36.5C40 31 41 27 41 23.5M47 35C46.5 31 45 27 43.5 25","#59616C",1.1)}</g>${ln("M24 44l6 22M34 46l3 23M46 46l-3 23M56 44l-6 22","#59616C",1,'opacity=".4"')}<g class="fall" fill="#6A4128"><circle cx="36" cy="80" r="1.5"/><circle cx="42" cy="84" r="1.2"/><circle cx="39" cy="88" r="1.5"/></g>
  ${cyl(100,66,25,76,m("Steel"),m("SteelV"),.22)}${Array.from({length:18},(_,i)=>{const a=i*20*Math.PI/180;return `M${n(100+Math.cos(a)*10)} ${n(66+Math.sin(a)*2.2)}L${n(100+Math.cos(a+.25)*22.5)} ${n(66+Math.sin(a+.25)*4.9)}`}).join("").replace(/^(.*)$/,(d=>ln(d,"#6F7884",.9)))}${el(100,66,9,2,"#4A515B")}${cyl(100,34,25,45,m("Steel"),m("SteelV"),.22)}${el(100,34,9,2,"#4A515B")}${ln("M76 47A25 5.5 0 0 0 124 47","#59616C",1.8,'stroke-dasharray="1.5 2.5" opacity=".7"')}<g class="fling" fill="#6A4128"><circle cx="74" cy="55" r="1.8"/><circle cx="127" cy="55" r="1.8"/><circle cx="71" cy="60" r="1.3"/><circle cx="130" cy="60" r="1.3"/></g>
  ${fr(162,40,22,86,18,m("Dark"),.2)}${el(162,40,22,4.6,"#8E98A4")}${el(162,40.5,19.5,3.8,"#30353B")}<g class="blade">${pa("M143.5 42C150 38 156 39 162 41C168 43 174 44 180.5 40C176 47 168 45.5 162 43C156 40.5 149 41 143.5 42Z",m("SteelV"))}</g>${ci(162,41.8,2.2,"#DDE2E7")}
  ${tx(40,112,"conical")}${tx(100,112,"flat")}${tx(162,112,"blade")}`,
 grind:()=>`${pile(38,82,25,24,170,.45,.85,3)}${pile(100,82,26,24,90,1.1,1.9,8)}${pile(163,82,27,24,46,2.1,3.4,21)}${tx(38,108,"fine")}${tx(100,108,"medium")}${tx(163,108,"coarse")}`,
 ratio:()=>`${sh(44,84,26,3.6)}${basket(44,52,23,30,{t:.9})}${ln("M80 62h22M95 55.5l7.5 6.5-7.5 6.5","var(--crema)",2.8)}${vessel(148,[24,34,19,84],[[.86,"Coffee",m("Crema")]],{head:.1})}${tx(44,106,"18 g")}${tx(148,106,"36 g")}`,
 fresh:()=>`${at(0,0,1,bag(100,98,"Kraft",`<g>${ci(100,58,18,"#FFFDF8")}${ci(100,58,18,"none",'stroke="#8A5E36" stroke-width="1.2" opacity=".5"')}${[0,1,2,3].map(i=>`<path d="M100 43.5v3" transform="rotate(${i*90} 100 58)" stroke="#6B4A2C" stroke-width="1.5" stroke-linecap="round"/>`).join("")}<g class="hand2"><path d="M100 58V48" stroke="#C8391F" stroke-width="1.8" stroke-linecap="round"/></g><path d="M100 58l7 4" stroke="#40352C" stroke-width="2.2" stroke-linecap="round"/>${ci(100,58,1.8,"#40352C")}</g>`))}${tx(100,115,"best 1–4 weeks after roast")}`,
 methods:()=>`${at(34,94,.96,B.moka())}${at(96,94,.88,B.v60())}${at(163,94,.96,B.french())}${tx(34,115,"moka")}${tx(98,115,"pour-over")}${tx(161,115,"press")}`,
 pre:()=>{const id=nid();return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3D5BE8" stop-opacity=".34"/><stop offset="1" stop-color="#3D5BE8" stop-opacity=".03"/></linearGradient></defs>${[36,54,72].map(y=>ln(`M22 ${y}H184`,"var(--line)",1)).join("")}${pa("M22 84H58C66 84 68 36 78 36H184V92H22Z",`url(#${id})`)}<path class="a-draw" d="M22 84H58C66 84 68 36 78 36H184" fill="none" stroke="var(--crema)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>${ln("M22 92H184","var(--muted)",1.4)}${ci(22,84,3.6,"var(--crema)")}${ci(184,36,3.6,"var(--crema)")}${tx(40,110,"soak")}${tx(132,26,"full pressure")}`},
 channel:()=>{const id=nid();return `<defs><clipPath id="${id}"><path d="M56 34H144L139 74Q138 79 133 79H67Q62 79 61 74Z"/></clipPath></defs>${sh(100,109,36,3.6)}${pa("M50 28H150L144 77Q143 84 136 84H64Q57 84 56 77Z",m("Steel"))}<g clip-path="url(#${id})">${re(50,30,100,54,0,m("Ground"))}${re(50,30,100,9,0,m("Water"))}${dots(110,9,100,60,44,20,.5,1.2,GRAIN,.7)}${pa("M101 38C98 46 107 52 102 60S108 72 104 82H112C115 72 108 67 111 60S105 46 109 38Z","#E9C48E")}${pa("M103.5 38C101 46 109 52 104.5 60S110 72 107 82H109.5C112 72 105.5 67 108.5 60S103 46 106 38Z","#CFE8F5",'opacity=".8"')}</g>${el(100,28,50,3.6,"none",'stroke="#fff" stroke-width="1.4" opacity=".7"')}${ln("M74 88v5M86 88v7M128 88v5","#8A5121",2,'opacity=".55"')}<path class="a-flow" d="M108 86C109 94 107 99 108 106" fill="none" stroke="#C99560" stroke-width="5" stroke-linecap="round"/>${ln("M107 88C107.5 95 106 99 106.8 104","#F1DBB4",1.5)}`},
 temp:()=>`${re(18,45,164,20,10,"#fff",'opacity=".7"')}${re(18,45,164,20,10,"none",'stroke="#8FA2B1" stroke-width="1" opacity=".5"')}<g class="a-glow">${re(22,49,156,12,6,m("Temp"))}</g>${re(28,50.5,144,2.6,1.3,"#fff",'opacity=".5"')}${[40,60,80,100,120,140,160].map((x,i)=>ln(`M${x} 41v${i%3?-4:-8}`,"var(--muted)",i%3?1.2:2)).join("")}${tx(40,26,"85°")}${tx(100,26,"90°")}${tx(160,26,"95°")}${tx(46,86,"tames bitter")}${tx(156,86,"fixes sour")}${tx(100,110,"dark roasts start low")}`,
 sip:()=>`<g class="a-hill">${pa("M22 62C34 62 34 30 46 30S60 62 74 62Z","var(--sour)",'opacity=".78"')}</g><g class="a-hill h2">${pa("M106 62C126 62 126 24 146 24S166 62 182 62Z","var(--bitter)",'opacity=".72"')}</g>${re(18,61,164,3,1.5,"var(--muted)",'opacity=".5"')}${[20,100,180].map(x=>ci(x,62.5,5,"var(--surface)")+ci(x,62.5,3.2,"var(--ink)")).join("")}${tx(24,86,"sip")}${tx(100,86,"mid")}${tx(176,86,"finish")}${tx(46,110,"sour: early")}${tx(146,110,"bitter: late")}`,
 mouth:()=>`${vessel(56,[22,24,17,86],[[.84,"Lemonade","#FDF4C4"]],{head:.12,over:""})}${sh(142,90,30,3.6)}${cup(142,52,25,34,m("Tea"),{k:.2})}<g class="bag">${ln("M150 14C151 28 149 40 148 53","#CFC5B6",1.2)}${re(142.5,5,15,12,2,m("BlueV"))}${ci(150,11,2.2,"#fff",'opacity=".85"')}</g>${tx(56,110,"thin")}${tx(142,112,"dry")}`,
 crema:()=>`${cupTop(37,52,28,ci(37,52,20,m("CremaPale"))+`<g class="swirl">${[[29,46,3.4],[43,48,2.5],[34,60,3],[46,60,1.9],[26,56,1.7],[38,42,1.5]].map(([x,y,r])=>ci(x,y,r,"#FBEFD2",'opacity=".7"')+ci(x-r*.3,y-r*.3,r*.3,"#fff")).join("")}</g>`)}${cupTop(100,52,28,ci(100,52,20,m("Crema"))+`<g class="swirl">${ln("M86 48c6-6 14 2 20-4s7-2 9 0","#EBBE86",2.6,'opacity=".8"')}${ln("M84 57c6-4 12 4 18-2s9 0 13 2M92 65c5-3 9 1 14-1","#7E4519",1.7,'opacity=".6"')}${dots(26,4,100,52,16,16,.35,.8,["#7E4519","#F0CB98"],.7)}</g>`)}${cupTop(163,52,28,ci(163,52,20,m("CremaDark"))+`<g class="swirl">${ci(163,52,14.5,"none",'stroke="#8A5838" stroke-width="1.2" opacity=".5"')}${[[156,48,2.2],[169,55,1.7],[161,60,1.4]].map(([x,y,r])=>ci(x,y,r,"#8A5838",'opacity=".8"')).join("")}</g>`)}${tx(37,106,"pale")}${tx(100,106,"hazel")}${tx(163,106,"dark")}`,
 capsule:()=>`${sh(52,94,27,3.6)}${pa("M40 40Q41 34 47 34H57Q63 34 64 40L73 86H31Z",m("Blue"))}${ln("M48 41L43 80","#fff",2.4,'opacity=".35"')}${re(25,85,54,6,3,m("SteelV"))}${ln("M88 62h18M100 55.5l6.5 6.5-6.5 6.5","var(--crema)",2.8)}${sh(144,94,27,3.6)}${cup(144,52,25,38,m("Crema"),{k:.2})}${tx(52,112,"5 g")}${tx(144,112,"30 ml")}`,
 dose:()=>`${scale(100,74,122,"18.0 g")}${fr(100,42,33,72,28,m("Steel"),.13)}${el(100,42,35,4.9,m("SteelV"))}${el(100,42.3,31,3.9,m("SteelIn"))}${pa("M70 45.5A31 3.9 0 0 0 130 45.5L129.5 47A30.5 3 0 0 1 70.5 47Z",m("GroundTop"))}${el(100,44.2,29.6,3,m("GroundTop"))}${ln("M64 30H136","var(--crema)",1.8,'stroke-dasharray="1 4.5"')}${ln("M143 31v11M140.5 33l2.5-2.5 2.5 2.5M140.5 40l2.5 2.5 2.5-2.5","var(--crema)",1.5)}${tx(100,22,"headspace")}${tx(100,110,"weigh every dose")}`,
 dialorder:()=>`${ln("M30 40H172","var(--line)",2.4)}${[30,77,124,171].map((x,i)=>sh(x,64,17,2.6)+ci(x,40,20,"var(--surface)")+[at(x,33,.5,basket(0,0,24,24)),at(x,52,.34,cup(0,-30,30,32,m("Crema"))),at(x,48,.52,pile(0,0,26,24,40,1.1,2,4)),at(x,40,.95,`${re(-3.4,-14,6.8,20,3.4,"#fff",'stroke="#8E98A4" stroke-width=".9"')}${re(-1.5,-6,3,14,1.5,m("Heat"))}${ci(0,8.5,5.4,m("Heat"))}${ci(-1.6,7,1.4,"#fff",'opacity=".6"')}`)][i]+ci(x-14,24,7,"var(--crema)")+`<text x="${x-14}" y="27.4" text-anchor="middle" style="font:700 9.5px var(--body);fill:var(--on-crema,#fff)">${i+1}</text>`).join("")}${["dose","ratio","grind","temp."].map((t,i)=>tx(30+i*47,81,t)).join("")}${tx(100,108,"taste after every shot")}`,
 extraction:()=>{const id=nid();return `<defs><linearGradient id="${id}"><stop offset="0" stop-color="var(--sour)" stop-opacity=".5"/><stop offset=".36" stop-color="var(--sour)" stop-opacity=".08"/><stop offset=".64" stop-color="var(--bitter)" stop-opacity=".08"/><stop offset="1" stop-color="var(--bitter)" stop-opacity=".5"/></linearGradient></defs>${re(34,12,156,76,8,`url(#${id})`)}${re(82,24,62,54,9,"var(--good)",'opacity=".2"')}${re(82,24,62,54,9,"none",'stroke="var(--good)" stroke-width="1.8"')}${ln("M66 49H102M124 49H160","var(--muted)",1.6,'stroke-dasharray="1 5"')}${ci(58,49,5.5,"var(--sour)")}${ci(113,49,6.5,"var(--good)")}${ln("M110 49l2.3 2.4 4-4.6","#fff",1.7)}${ci(168,49,5.5,"var(--bitter)")}${ln("M30 10V92H192","var(--muted)",1.6)}${tx(58,70,"sour",'style="fill:var(--ink)"')}${tx(113,68,"18–22%",'style="fill:var(--ink)"')}${tx(168,70,"bitter",'style="fill:var(--ink)"')}${tx(111,110,"extraction yield →")}<text x="18" y="52" text-anchor="middle" transform="rotate(-90 18 52)">strength →</text>`},
 humid:()=>`${drop(28,44,22)}${drop(50,60,13)}${sh(100,92,24,3.2)}${pa("M82 14H118L111 34H89Z","#DCE8EF",'opacity=".8"')}${pa("M85.5 22H114.5L111 34H89Z",m("Ground"))}${pa("M82 14H118L111 34H89Z",m("Glass"),'stroke="#8FA2B1" stroke-width=".9" stroke-opacity=".6"')}${re(85,33,30,46,5,m("Dark"))}${ci(100,49,8,m("SteelV"))}${ln("M100 49V43","#30353B",2)}${re(89,64,22,26,3,"#59616C")}${re(89,64,22,26,3,m("Glass"))}${re(90.5,76,19,12.5,2,m("Ground"))}${re(162,16,12,56,6,"#fff",'stroke="#8E98A4" stroke-width="1"')}${re(166,40,4,40,2,m("Heat"))}${ci(168,80,10,"#fff",'stroke="#8E98A4" stroke-width="1"')}${ci(168,80,7.6,m("Heat"))}${ci(165.5,77.5,2,"#fff",'opacity=".6"')}${ln("M178 26h5M178 36h3.5M178 46h5M178 56h3.5","var(--muted)",1.3)}${tx(35,112,"humidity",'style="font-size:12px"')}${tx(98,112,"grinder",'style="font-size:12px"')}${tx(163,112,"temperature",'style="font-size:12px"')}`
};
const lessons={};for(const k of Object.keys(ART))Object.defineProperty(lessons,k,{enumerable:true,configurable:true,get:()=>svg(k,ART[k]())});

// ---------- machines and grinders (160 × 120) ----------
const eq=(inner,label)=>`<svg class="eqArt" viewBox="0 0 160 120" role="img" aria-label="${label||""}">${inner}</svg>`;
const hopper=(cx,y1,r1,y2,r2)=>`${pa(`M${cx-r1} ${y1}H${cx+r1}L${cx+r2} ${y2}H${cx-r2}Z`,"#DCE8EF",'opacity=".75"')}${pa(`M${n(cx-r1+(r1-r2)*.42)} ${n(y1+(y2-y1)*.42)}H${n(cx+r1-(r1-r2)*.42)}L${cx+r2} ${y2}H${cx-r2}Z`,m("BeanR"))}${dots(16,cx+y1,cx,y1+(y2-y1)*.68,r2*.86,(y2-y1)*.2,1.5,2.2,["#8A5A3A","#4A2A17","#6F4428"],.95)}${pa(`M${cx-r1} ${y1}H${cx+r1}L${cx+r2} ${y2}H${cx-r2}Z`,m("Glass"),'stroke="#8FA2B1" stroke-width=".8" stroke-opacity=".6"')}${re(cx-r1-2,y1-4,r1*2+4,5,2.5,m("DarkV"))}`;
const minicup=(cx,y)=>at(cx,y,.5,cup(0,-20,15,19,m("Crema"),{saucer:0}));
const group=(cx,y,L=24)=>`${re(cx-12,y-8,24,9,2.5,m("Steel"))}${re(cx+9,y+2.6,L,4.6,2.3,m("DarkV"))}${pa(`M${cx-12} ${y}H${cx+12}L${cx+9} ${y+7}H${cx-9}Z`,m("Steel"))}${re(cx-5,y+6.5,2.6,5,1,"#8E98A4")}${re(cx+2.4,y+6.5,2.6,5,1,"#8E98A4")}`;
const stick=(x,y,d=1)=>`${ln(`M${x} ${y}c${4*d} 6 ${6*d} 20 ${3*d} 33`,"#78818C",3.8)}${ln(`M${x} ${y}c${4*d} 6 ${6*d} 20 ${3*d} 33`,"#EDF0F2",2)}${ci(x,y,3,m("Dark"))}`;
const dial=(cx,cy,r)=>`${ci(cx,cy,r,m("SteelV"))}${ci(cx,cy,r*.8,"#FDFDFC")}${ln(`M${cx} ${cy}l${n(r*.42)} ${n(-r*.36)}`,"#C8391F",1.2)}${ci(cx,cy,r*.14,"#30353B")}`;
const grille=(x,y,w)=>`${re(x,y,w,7,2.5,m("DarkV"))}${re(x+2,y,w-4,2.4,1.2,m("SteelV"))}`;
const cone=(front)=>`${sh(80,111,32,4)}${hopper(80,12,23,38,16)}${re(60,37,40,72,7,m("Dark"))}${re(64,41,3,60,1.5,"#fff",'opacity=".12"')}${front}${re(65,78,30,26,3,"#A9B6C0",'opacity=".7"')}${re(66.5,90,27,12.5,2,m("Ground"))}${re(65,78,30,26,3,m("Glass"),'stroke="#8FA2B1" stroke-width=".7" stroke-opacity=".7"')}`;
const EQ={
 cone:()=>eq(cone(`${ci(80,57,10.5,m("SteelV"))}${ci(80,57,8,m("Dark"))}${ln("M80 57V51","#EDF0F2",1.8)}`)),
 cone_d:()=>eq(cone(`${re(66,46,28,14,3,"#0D1114")}<text x="80" y="56.5" text-anchor="middle" style="font:600 10px ui-monospace,monospace;fill:#BFE3FF">10</text>${ci(73,68,2.6,m("SteelV"))}${ci(80,68,2.6,m("BlueV"))}${ci(87,68,2.6,m("SteelV"))}`)),
 sette:()=>eq(`${sh(82,111,30,4)}${hopper(80,10,21,32,14)}${re(98,34,10,74,4,m("DarkV"))}${re(60,32,42,24,6,m("Dark"))}${re(64,38,14,4,2,"#fff",'opacity=".18"')}${re(56,104,52,6,3,m("DarkV"))}${pa("M66 56H94L88 68H72Z",m("Steel"))}${group(80,80,30)}${el(80,79.5,11.5,1.9,m("GroundTop"))}${ln("M80 69v8","#6A4128",2.4,'stroke-dasharray="1 3"')}`),
 vario:()=>eq(`${sh(80,111,36,4)}${hopper(80,14,29,31,24)}${re(50,30,60,79,7,m("Dark"))}${re(57,37,30,13,2.5,"#0D1114")}${re(60,41.5,14,2,1,"#BFE3FF")}${re(60,45,9,1.6,.8,"#7F91A3")}${ci(98,43.5,4.5,m("SteelV"))}${re(109,40,9,5,2.5,m("Steel"))}${re(109,58,9,5,2.5,m("Steel"))}${re(60,68,40,34,3,"#A9B6C0",'opacity=".7"')}${re(61.5,86,37,14.5,2,m("Ground"))}${re(60,68,40,34,3,m("Glass"),'stroke="#8FA2B1" stroke-width=".7" stroke-opacity=".7"')}`),
 single:()=>eq(`${sh(80,111,32,4)}${cyl(80,18,24,28,m("Wood"),"#D9A877",.2)}${el(80,18,17,3.2,"#4A2C18")}${pa("M54 29H106V70C106 80 98 88 88 88H72C62 88 54 80 54 70Z",m("Cup"))}${el(80,29,26,3.4,"#fff",'opacity=".6"')}${ln("M61 46H99","#AEB7C1",1.2)}${ci(80,60,6,m("SteelV"))}${ci(80,60,2,"#C8391F")}${pa("M72 88H88L85 94H75Z",m("Steel"))}${re(52,105,56,5,2.5,m("Wood"))}${basket(80,97,10,9,{grain:0})}`),
 hand:()=>eq(`${sh(80,111,20,3.4)}${ln("M80 18V11H112","#78818C",4.2)}${ln("M80 17V10.4H112","#EDF0F2",2)}${ci(116,11,7,m("Wood"))}${ci(114,8.6,1.8,"#fff",'opacity=".4"')}${cyl(80,22,14,66,m("Steel"),m("SteelV"),.18)}${re(78,16,4,6,1.5,m("Steel"))}${fr(80,42,14.3,52,14.3,m("Dark"),.18)}${ln("M68 45v7M73 46v7.5M80 46.5v7.5M87 46v7.5M92 45v7","#6B7480",.8)}${cyl(80,67,14,106,m("Wood"),"#D9A877",.18)}${ln("M66 68A14 2.5 0 0 0 94 68","#4A2C18",.9,'opacity=".5"')}`),
 blade:()=>eq(`${sh(80,111,26,4)}${pa("M58 40C58 22 102 22 102 40Z",m("Glass"),'stroke="#8FA2B1" stroke-width=".8" stroke-opacity=".7"')}${re(56,38,48,6,3,m("DarkV"))}${ln("M68 34L92 30M70 30L90 35","#AEB7C1",1.6)}${pa("M57 44H103L99 104H61Z",m("Dark"))}${re(62,48,3,50,1.5,"#fff",'opacity=".12"')}${re(74,62,12,7,3,m("SteelV"))}${re(54,103,52,5,2.5,m("DarkV"))}`),
 compact:()=>eq(`${sh(80,111,34,4)}${re(56,12,46,94,8,m("Steel"))}${re(62,17,34,7,3,"#fff",'opacity=".55"')}${[69,79,89].map((x,i)=>ci(x,33,3.4,m("DarkV"))+ci(x,33,1.3,i<2?"#BFE3FF":"#6B7480")).join("")}${re(62,46,34,56,4,"#1C1F24")}${group(79,54,28)}${minicup(79,99)}${grille(52,102,56)}${stick(103,30)}`),
 grinderin:()=>eq(`${sh(80,111,64,4)}${hopper(44,9,17,27,13)}${re(20,27,120,80,7,m("Steel"))}${re(20,27,120,15,7,"#fff",'opacity=".28"')}${dial(94,36,7)}${ci(66,36,3.2,m("DarkV"))}${ci(118,36,3.2,m("DarkV"))}${ci(127,36,3.2,m("DarkV"))}${re(27,47,106,56,4,"#1C1F24")}${ci(44,56,6.5,m("SteelV"))}${pa("M37 66H51L48.5 74H39.5Z",m("Steel"))}${group(96,56,26)}${minicup(96,99)}${grille(16,103,128)}${stick(133,46)}`),
 box:()=>eq(`${sh(80,111,46,4)}${re(46,8,68,4,2,m("Steel"))}${re(50,10,2.6,6,1,"#8E98A4")}${re(107.5,10,2.6,6,1,"#8E98A4")}${re(40,15,80,92,5,m("Steel"))}${re(40,15,80,8,4,"#fff",'opacity=".45"')}${[52,64,76].map(x=>re(x-4,29,9,8,2,m("DarkV"))+re(x-2,31,5,1.6,.8,"#7F91A3")).join("")}${ci(105,33,5.5,m("Dark"))}${re(47,44,66,59,4,"#1C1F24")}${group(80,53,30)}${minicup(80,99)}${grille(36,103,88)}${stick(121,32)}`),
 e61:()=>eq(`${sh(80,111,52,4)}${ln("M40 11H120","#8E98A4",2)}${re(34,16,92,91,5,m("Steel"))}${re(34,16,92,7,4,"#fff",'opacity=".5"')}${dial(50,35,8)}${dial(110,35,8)}${re(42,48,76,55,4,"#252A30")}${ln("M85 27L98 13","#59616C",4)}${ci(99,12,4,m("Dark"))}${pa("M69 24H91L95 38H65Z",m("SteelV"))}${cyl(80,38,15.5,48,m("Steel"),m("SteelV"),.18)}${group(80,55,30)}${minicup(80,99)}${grille(30,103,100)}${stick(127,34)}${stick(33,34,-1)}`),
 b2c:()=>eq(`${sh(80,111,42,4)}${re(44,8,72,100,10,m("Dark"))}${re(50,11,60,2,1,"#fff",'opacity=".18"')}${re(53,18,54,20,4,"#0D1114")}${[62,75,88].map((x,i)=>re(x,22.5,10,10,2.5,i===0?m("BlueV"):"#2C3239")+ci(x+5,27.5,2,"#DCE8EF")).join("")}${re(57,45,46,54,5,"#0D1114")}${re(70,45,20,13,3,m("Steel"))}${re(74.5,58,2.6,5,1,"#8E98A4")}${re(83,58,2.6,5,1,"#8E98A4")}${ln("M76 64v13M84.3 64v13","#7B4C2D",1.3)}${at(80,97,.62,cup(0,-24,17,23,m("Crema"),{saucer:0}))}${grille(52,99,56)}`),
 lever:()=>eq(`${sh(80,111,38,4)}${re(54,28,5,76,2.5,m("Steel"))}${re(101,28,5,76,2.5,m("Steel"))}${re(46,103,68,6,3,m("DarkV"))}${ln("M80 31L42 11M80 31L118 11","#59616C",5)}${ln("M80 30L42 10M80 30L118 10","#C8CFD6",1.8)}${re(30,5.5,17,7.5,3.7,m("WoodV"),'transform="rotate(27 38 9)"')}${re(113,5.5,17,7.5,3.7,m("WoodV"),'transform="rotate(-27 122 9)"')}${re(52,26,56,9,4,m("DarkV"))}${re(77,34,6,10,1,m("Steel"))}${cyl(80,42,12,58,m("Steel"),m("SteelV"),.18)}${pa("M67 59H93L89 67H71Z",m("Steel"))}${ln("M80 68v14","#7B4C2D",1.5)}${minicup(80,103)}`),
 cafe:(k=2)=>{k=Math.max(1,Math.min(4,k|0||2));const w=44+k*28,x0=80-w/2;let g="";for(let i=0;i<k;i++){const cx=x0+22+14+i*28;g+=group(cx,56,0)+minicup(cx,88)}
  return eq(`${sh(80,111,w*.56,4)}${ln(`M${x0+4} 13H${x0+w-4}`,"#8E98A4",2)}${re(x0,18,w,90,7,m("SteelV"))}${re(x0,18,w,20,7,m("BlueV"))}${re(x0,34,w,8,0,m("SteelV"))}${re(x0+4,20,w-8,2,1,"#fff",'opacity=".35"')}${re(x0+7,44,w-14,45,3,"#252A30")}${g}${dial(80,28,5.5)}${grille(x0+4,88,w-8)}${re(x0+7,97,w-14,7,2,"#8E98A4",'opacity=".5"')}${stick(x0+w-1,36)}${stick(x0+1,36,-1)}`)},
 super:()=>eq(`${sh(80,111,42,4)}${hopper(62,8,13,20,10)}${hopper(98,8,13,20,10)}${re(44,19,72,89,7,m("Steel"))}${re(53,26,54,23,3.5,"#0D1114")}${[60,74,88].map((x,i)=>re(x,31.5,11,11,2.5,i===1?m("BlueV"):"#2C3239")+ci(x+5.5,37,2.2,"#DCE8EF")).join("")}${re(53,55,54,44,4,"#1C1F24")}${re(69,55,22,11,3,m("SteelV"))}${ln("M76 67v11M84 67v11","#7B4C2D",1.3)}${at(80,97,.58,cup(0,-24,17,23,m("Crema"),{saucer:0}))}${grille(49,99,62)}${stick(116,56)}`),
 ondemand:()=>eq(`${sh(80,111,32,4)}${hopper(80,8,27,36,16)}${re(59,35,42,69,6,m("Dark"))}${re(65,42,30,14,2.5,"#0D1114")}<text x="80" y="52" text-anchor="middle" style="font:600 8.5px ui-monospace,monospace;fill:#BFE3FF">18.0g</text>${pa("M72 61H88L85 70H75Z",m("Steel"))}${group(80,79,28)}${el(80,78.5,11,1.8,m("GroundTop"))}${grille(52,103,56)}`),
 shop:()=>eq(`${sh(80,111,34,4)}${hopper(80,7,30,33,17)}${re(55,32,50,60,6,m("SteelV"))}${re(55,32,50,60,6,m("Glass"))}${ci(80,51,11.5,m("Dark"))}${ci(80,51,8,m("SteelV"))}${ln("M80 51V44.5","#30353B",2)}${pa("M70 68H90L86 77H74Z",m("Steel"))}${re(46,99,68,9,3,m("DarkV"))}${pa("M68 78H92L95 102H65Z",m("Kraft"))}${re(68,76,24,4,1,m("Kraft"))}`)
};

// ---------- small square pictures: brewers (Brew page) and library topics ----------
const pic=(inner,cls)=>`<svg class="mpic${cls?" "+cls:""}" viewBox="0 0 96 96" aria-hidden="true">${inner}</svg>`;
const FIT={v60:[45,87,1.08],drip:[48,86,1.05],french:[45,88,1.03],aeropress:[48,89,.94],moka:[46,87,1.08],espresso:[46,78,1.32],cold:[48,86,1.14],cezve:[40,82,1.15],phin:[48,86,1.16],buna:[50,86,1.12],olla:[48,84,1.15],kok:[51,85,1.22],iced:[48,87,1.18]};
const brewer=(k,cls)=>{const f=FIT[k];return f&&B[k]?pic(at(f[0],f[1],f[2],B[k]()),cls):""};
const TOPIC=[
 ()=>`<g transform="translate(-47 -9.5) scale(.95)">${globe()}</g>`,
 ()=>`${ln("M14 82C30 66 50 44 82 14","#6B4A2C",3.4)}${pa("M40 56C22 54 12 42 12 26C30 26 42 38 40 56Z",m("Leaf"))}${ln("M16 30C24 36 34 44 39 54","#D6E6B8",1.1,'opacity=".7"')}${pa("M60 36C62 18 72 8 90 8C90 26 80 38 60 36Z",m("Leaf"))}${ln("M86 12C78 20 70 26 62 34","#D6E6B8",1.1,'opacity=".7"')}${ci(50,62,9.5,m("Cherry"))}${ci(66,54,9,m("Cherry"))}${ci(62,71,8.5,m("Cherry"))}${ci(47,58.5,2,"#fff",'opacity=".6"')}${ci(63,50.5,2,"#fff",'opacity=".6"')}${ci(59,68,1.8,"#fff",'opacity=".6"')}`,
 ()=>`${sh(26,74,17,3)}${sh(68,76,20,3)}${ci(26,56,16,m("Cherry"))}${ci(20.5,50,3.2,"#fff",'opacity=".55"')}${ln("M26 40c0-6 3-9 7-10","#5E7E3A",2.6)}${ln("M45 54h10M51 49.5l5 4.5-5 4.5","var(--crema)",2.4)}${beanAt(74,54,12,"a","BeanG",21)}`,
 ()=>`${sh(48,86,30,3.6)}${pa("M36 88C26 78 34 72 34 64C40 68 41 72 42 75C47 70 46 62 52 56C53 66 62 70 60 80C60 85 57 88 54 88Z",m("Heat"))}${pa("M41 88C37 82 43 78 44 74C48 77 53 80 51 88Z","#FFD978",'opacity=".9"')}${pa("M12 34H84C83 52 70 58 48 58S13 52 12 34Z",m("Dark"))}${re(82,34,12,5,2.5,m("WoodV"))}${el(48,34,36,8,"#454C55")}${[[28,33,20],[40,36,-24],[52,32,60],[63,36,10],[46,30,-50],[72,33,-30]].map(([x,y,r],i)=>beanAt(x,y,r,"a",i%2?"Bean3":"Bean2",6.5)).join("")}`,
 ()=>`${at(38,80,1.15,cup(0,-30,19,28,m("CoffeeTop"),{saucer:0}))}<g transform="translate(74 48) rotate(16)">${re(-1.8,-2,3.6,40,1.8,m("Steel"))}${el(0,-14,9,13,m("SteelV"))}${el(0,-13,6.5,9.5,m("CoffeeTop"))}</g>`,
 ()=>at(46,87,1.1,B.v60()),
 ()=>`${sh(48,84,26,3.6)}${pa("M48 80C20 62 12 48 14 34C16 20 34 14 48 30C62 14 80 20 82 34C84 48 76 62 48 80Z",m("Cherry"))}${el(30,34,6,9,"#fff",'opacity=".3" transform="rotate(28 30 34)"')}${ln("M16 48H34L40 36L49 60L56 44L60 48H80","#fff",3)}`,
 ()=>`${sh(48,84,32,4)}${ci(62,56,24,"#A8741F")}${ci(62,54,24,m("Rind"))}${ci(62,54,18.5,"none",'stroke="#B98312" stroke-width="1.6"')}<text x="62" y="63" text-anchor="middle" style="font:700 25px var(--body);fill:#8F6209">€</text>${beanAt(26,60,-16,"a","BeanA",22)}`
];
const bagPic=()=>`<svg class="bagIco" viewBox="0 0 34 42" aria-hidden="true"><g transform="translate(-29 -3.5) scale(.46)">${bag(100,96,"Bag",`${re(82,50,36,32,2,m("Paper"))}<g transform="translate(100 66) rotate(-24)">${bean("a","BeanA",9)}</g>`)}</g></svg>`;

window.CLART={lessons,drink,EQ,brewer,topics:TOPIC.map(f=>pic(f(),"kpic")),bagPic,
 // for effects.js: the same materials and parts
 kit:{m,el,ci,re,pa,ln,fr,cyl,sh,dots,cupTop,GRAIN,at,nid}};
})();

// The coffee globe in Learn: turn it, tap a country, move through the harvest year, or see how each country drinks its coffee.
// Everything is drawn on the phone from lib/world.js (Natural Earth, public domain); no map service is contacted.
(function(){
"use strict";
if(typeof setup==="undefined"||!window.LIB_NEED)return;
const lang=()=>LANGS[setup.lang]?setup.lang:"en";
const L=x=>x==null?"":typeof x==="object"?(x[lang()]||XL.tx(lang(),x.en)||""):String(x);
const U=(en,pt,nl)=>({pt,nl})[lang()]||XL.tx(lang(),en);
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const still=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
// where the pin stands: [longitude, latitude], in the coffee area where there is one
const GROW={brazil:[-46,-20],colombia:[-75.5,4.5],ethiopia:[37.5,7],kenya:[37.2,-.5],rwanda:[29.6,-2],burundi:[29.9,-3.4],uganda:[32.5,1.2],tanzania:[36,-6],yemen:[44,15],guatemala:[-90.6,15.2],"costa-rica":[-84,9.8],honduras:[-87,14.8],"el-salvador":[-89.1,13.7],nicaragua:[-85.8,13],panama:[-81.5,8.5],mexico:[-95,17.8],peru:[-75.5,-9],jamaica:[-77,18.1],hawaii:[-155.8,19.6],vietnam:[108.2,13],indonesia:[107.5,-6.8],india:[76,12.5],png:[144.5,-6],china:[100.8,23.5]};
const DRINK={"armenia-soorj":[45,40.2],"austria-wiener-kaffeehaus":[15.5,47.8],"belgium-liegeois":[4.6,50.6],"bosnia-kafa":[17.8,44.2],"finland-kahvi":[26,62.5],"france-cafe":[2.4,46.8],"germany-filterkaffee":[10.4,51.2],"greece-ellinikos":[22.6,39],"ireland-irish-coffee":[-8,53.3],"italy-espresso-moka":[12.5,42.5],"netherlands-koffie":[5.6,52.6],"norway-kokekaffe":[9,61.5],"poland-kawa-parzona":[19.3,52],"portugal-bica":[-8.4,39.6],"russia-raf":[38,56],"serbia-domaca":[20.8,44],"spain-cafe":[-3.7,40.2],"sweden-fika":[15.5,60.5],"switzerland-cafe-creme":[8,46.7],"uk-coffeehouse":[-1.6,52.8],"jordan-sada":[36.4,31],"lebanon-syria-ahweh":[36.2,34],"saudi-gahwa":[45.5,24.5],"turkiye-kahve":[33,39.2],"yemen-qishr-bunn":[44.6,15.4],"egypt-ahwa":[30.5,27.5],"eritrea-bun":[38.8,15.6],"ethiopia-buna":[39,8.5],"kenya-kahawa-chungu":[39.4,-3.6],"morocco-nousnous":[-6.5,32.5],"senegal-touba":[-15,14.6],"china-hainan-yunnan":[104,31],"hongkong-yuenyeung":[114.2,22.4],"india-filter-kaapi":[77.5,12.8],"indonesia-tubruk-joss":[110.4,-7.4],"japan-kissaten":[138,36],"malaysia-singapore-kopi":[102.8,3],"philippines-barako":[121.3,14.4],"korea-coffee-mix":[127.8,36.6],"taiwan-coffee":[121,23.8],"thailand-oliang":[101,15.2],"vietnam-phin":[107,15],"argentina-cortado":[-62,-34.5],"brazil-cafezinho":[-47.5,-17],"canada-double-double":[-84,49.5],"colombia-tinto":[-74,4.7],"costarica-chorreador":[-84,9.9],"cuba-cafecito":[-79,22],"dominican-greca":[-70.5,18.9],"jamaica-blue-mountain":[-77,18.1],"mexico-olla":[-99.5,19.6],"peru-pasado":[-75.5,-10.5],"puertorico-colao":[-66.4,18.2],"usa-drip":[-97,39],"venezuela-guayoyo":[-66.5,8.2],"australia-nz-flatwhite":[146.5,-35.5],"hawaii-kona":[-155.8,19.6]};
const PINS={grow:GROW,drink:DRINK},FILE={grow:"origins",drink:"trad"};
const itemsOf=k=>(window.LIB?.[FILE[k]]?.items||[]).filter(x=>has(PINS[k],x.id));
const inMonth=(o,m)=>(o.hv||[]).some(([a,b])=>a<=b?m>=a&&m<=b:m>=a||m<=b);
const month=(n,w)=>{const s=new Intl.DateTimeFormat(lang(),{month:w||"long",timeZone:"UTC"}).format(new Date(Date.UTC(2026,n-1,15)));return s};

// ---------- the shapes, as points on a ball
const D2R=Math.PI/180,vec=(lon,lat)=>{const c=Math.cos(lat*D2R);return [c*Math.cos(lon*D2R),c*Math.sin(lon*D2R),Math.sin(lat*D2R)]};
let SH=null;
function shapes(){if(SH)return SH;const W=window.LIB?.world;if(!W)return null;
 const ring=r=>{let x=0,y=0;const ll=[],v=new Float32Array(r.length/2*3);for(let i=0;i<r.length;i+=2){x+=r[i];y+=r[i+1];ll.push([x/10,y/10]);v.set(vec(x/10,y/10),i/2*3)}return {v,ll}};
 return SH={rest:W.rest.map(ring),c:Object.fromEntries(Object.entries(W.c).map(([k,rs])=>[k,rs.map(ring)]))}}
// a ring as seen from (lon0, lat0); what lies behind the ball is pushed to its edge
function trace(v,cam,put){let seen=false;const n=v.length/3,xy=new Array(n*2);
 for(let i=0;i<n;i++){const x=v[i*3],y=v[i*3+1],z=v[i*3+2],a=x*cam.cl+y*cam.sl;let sx=y*cam.cl-x*cam.sl,sy=z*cam.cp-a*cam.sp;if(a*cam.cp+z*cam.sp<0){const d=Math.hypot(sx,sy)||1;sx/=d;sy/=d}else seen=true;xy[i*2]=sx;xy[i*2+1]=sy}
 if(seen)for(let i=0;i<n;i++)put(xy[i*2],xy[i*2+1],i);return seen}
const camera=(lon,lat)=>({lon,lat,cl:Math.cos(lon*D2R),sl:Math.sin(lon*D2R),cp:Math.cos(lat*D2R),sp:Math.sin(lat*D2R)});
const inside=(ll,x,y)=>{let c=false;for(let i=0,j=ll.length-1;i<ll.length;j=i++){const [a,b]=ll[i],[p,q]=ll[j];if((b>y)!==(q>y)&&x<(p-a)*(y-b)/(q-b)+a)c=!c}return c};

// ---------- a small still globe for a country page
function mini(id){const S=shapes();if(!S||!has(S.c,id)||!has(GROW,id))return "";const [lon,lat]=GROW[id],cam=camera(lon,lat*.8),R=74,n=x=>Math.round(x*10)/10;
 const d=rs=>{let o="";rs.forEach(r=>{let s="";if(trace(r.v,cam,(x,y,i)=>{s+=(i?"L":"M")+n(80+x*R)+" "+n(80-y*R)}))o+=s+"Z"});return o};
 const [px,py]=project(vec(lon,lat),cam);
 return `<svg class="glMini" viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="${R}" class="glSea"/><path d="${d([...S.rest,...Object.values(S.c).flat()])}" class="glLand"/><path d="${d(S.c[id])}" class="glOn"/><circle cx="80" cy="80" r="${R}" fill="url(#clBall)"/><circle cx="${n(80+px*R)}" cy="${n(80-py*R)}" r="11" class="glRing"/><circle cx="${n(80+px*R)}" cy="${n(80-py*R)}" r="4.5" class="glDot"/></svg>`}
function project([x,y,z],cam){const a=x*cam.cl+y*cam.sl;return [y*cam.cl-x*cam.sl,z*cam.cp-a*cam.sp,a*cam.cp+z*cam.sp]}

// ---------- the big one
let live=null,kind="grow",mon=0,sel="";
function mount(host){if(live)live.stop();if(!mon)mon=new Date().getMonth()+1;
 const seg=(k,s)=>`<button type="button" data-gl-kind="${k}" aria-pressed="${kind===k}">${escH(s)}</button>`,btn=(k,s,a)=>`<button type="button" class="glB" data-gl="${k}" aria-label="${escH(a)}">${s}</button>`;
 host.innerHTML=`<div class="gl"><p class="lbLead">${escH(U("Turn the globe and tap a dot.","Roda o globo e toca num ponto.","Draai de wereldbol en tik op een stip."))}</p>
 <div class="glSeg" role="group">${seg("grow",U("Where it grows","Onde cresce","Waar het groeit"))}${seg("drink",U("How people drink it","Como se bebe","Hoe men het drinkt"))}</div>
 <div class="glBox"><canvas role="img" aria-label="${escH(U("Globe with coffee countries. The same countries are in the list below.","Globo com os países do café. Os mesmos países estão na lista em baixo.","Wereldbol met koffielanden. Dezelfde landen staan in de lijst hieronder."))}"></canvas><div class="glBs">${btn("in","+",U("Zoom in","Aproximar","Inzoomen"))}${btn("out","−",U("Zoom out","Afastar","Uitzoomen"))}${btn("spin","",U("Turn by itself","Rodar sozinho","Vanzelf draaien"))}</div></div>
 <div class="glCard" aria-live="polite"></div><div class="glYear"></div><div class="glList"></div></div>`;
 const cv=host.querySelector("canvas"),g=cv.getContext("2d"),$q=s=>host.querySelector(s);
 let lon=-30,lat=8,zoom=1,vLon=0,fly=null,spin=!still(),raf=0,last=0,on=true,size=0,dpr=1,col=null,drag=null,play=0,dead=false;
 const colours=()=>{const s=getComputedStyle(document.documentElement),v=k=>s.getPropertyValue(k).trim(),dark=v("--bg").toUpperCase()==="#0F0D0B";col=dark?{sea:["#274B8F","#152A5C","#0B1636"],land:"#5B6270",edge:"#3B4252",grow:"#D39A55",pick:"#F0604A",line:"rgba(255,255,255,.13)",belt:"rgba(255,214,140,.10)",pin:"#FFF4DF",ring:"#2A1508"}:{sea:["#A9CDF6","#5E8FE0","#2A4FC4"],land:"#F3EBDD",edge:"#CDBFA6",grow:"#C98B48",pick:"#D93A2B",line:"rgba(255,255,255,.3)",belt:"rgba(255,236,190,.22)",pin:"#FFF8EA",ring:"#3A2011"}};
 const fit=()=>{const w=Math.min(480,cv.parentNode.clientWidth);if(!w)return;dpr=Math.min(2,devicePixelRatio||1);if(w!==size||cv.width!==Math.round(w*dpr)){size=w;cv.style.width=cv.style.height=w+"px";cv.width=cv.height=Math.round(w*dpr)}};
 const list=()=>itemsOf(kind),R=()=>size*.46*zoom;
 function draw(now){const S=shapes();if(!S||!size)return;if(!col)colours();const c=size/2,r=R(),cam=camera(lon,lat);g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,size,size);
  g.save();g.beginPath();g.arc(c,c,r,0,7);const o=g.createRadialGradient(c-r*.35,c-r*.4,r*.1,c,c,r);col.sea.forEach((x,i)=>o.addColorStop(i/2,x));g.fillStyle=o;g.fill();g.clip();
  const path=rs=>{g.beginPath();for(const q of rs)if(trace(q.v,cam,(x,y,i)=>i?g.lineTo(c+x*r,c-y*r):g.moveTo(c+x*r,c-y*r)))g.closePath()};
  path(S.rest);g.fillStyle=col.land;g.fill();g.strokeStyle=col.edge;g.lineWidth=.7;g.stroke();
  for(const it of Object.keys(S.c)){const oi=kind==="grow"&&list().find(x=>x.id===it),pick=oi&&inMonth(oi,mon);path(S.c[it]);g.fillStyle=kind==="grow"?(pick?col.pick:col.grow):col.land;g.fill();g.strokeStyle=kind==="grow"&&sel===it?"#fff":col.edge;g.lineWidth=kind==="grow"&&sel===it?2.2:.7;g.stroke()}
  if(kind==="grow"){ // the coffee belt, between the tropics
   const at=(a,b)=>{let [x,y,z]=project(vec(a,b),cam);if(z<0){const d=Math.hypot(x,y)||1;x/=d;y/=d}return [c+x*r,c-y*r]};g.beginPath();for(let a=-95;a<=95;a+=5)g[a===-95?"moveTo":"lineTo"](...at(lon+a,23.4));for(let a=95;a>=-95;a-=5)g.lineTo(...at(lon+a,-23.4));g.closePath();g.fillStyle=col.belt;g.fill();
   g.setLineDash([5,5]);g.strokeStyle=col.line;g.lineWidth=1.2;for(const b of [23.4,-23.4]){g.beginPath();for(let a=-95;a<=95;a+=5)g[a===-95?"moveTo":"lineTo"](...at(lon+a,b));g.stroke()}g.setLineDash([])}
  const lg=g.createRadialGradient(c-r*.35,c-r*.42,r*.1,c,c,r);lg.addColorStop(0,"rgba(255,255,255,.22)");lg.addColorStop(.55,"rgba(255,255,255,0)");lg.addColorStop(1,"rgba(8,14,40,.42)");g.fillStyle=lg;g.fillRect(0,0,size,size);
  for(const it of list()){const [x,y,z]=project(vec(...PINS[kind][it.id]),cam);if(z<.04)continue;const px=c+x*r,py=c-y*r,pick=kind==="grow"&&inMonth(it,mon),s=(kind==="grow"?3.4+Math.sqrt(it.bags||0)*.8:3.8)*Math.min(1.35,.8+zoom*.2);
   if((pick||sel===it.id)&&!still()){const p=(now/1500+px*.003)%1;g.beginPath();g.arc(px,py,s+p*12,0,7);g.strokeStyle=sel===it.id?"#fff":col.pick;g.globalAlpha=(1-p)*.8;g.lineWidth=2;g.stroke();g.globalAlpha=1}
   g.beginPath();g.arc(px,py,s+(sel===it.id?3:0),0,7);g.fillStyle=kind==="drink"?"#8A4B22":pick?col.pick:"#7A4520";g.fill();g.strokeStyle=col.pin;g.lineWidth=sel===it.id?3:1.6;g.stroke()}
  g.restore()}
 const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
 function step(now){raf=0;if(dead)return;if(!cv.isConnected){stop();return}const dt=Math.min(60,now-last||16);last=now;
  if(fly){const t=Math.min(1,(now-fly.t0)/fly.ms),e=ease(t);lon=fly.a[0]+(fly.b[0]-fly.a[0])*e;lat=fly.a[1]+(fly.b[1]-fly.a[1])*e;zoom=fly.a[2]+(fly.b[2]-fly.a[2])*e-Math.sin(Math.PI*t)*fly.dip;if(t>=1)fly=null}
  else if(!drag){if(Math.abs(vLon)>.002){lon+=vLon*dt;vLon*=Math.pow(.996,dt)}else if(spin)lon+=dt*.007}
  draw(now);tick()}
 const busy=()=>fly||drag||Math.abs(vLon)>.002||spin||!still();
 function tick(){if(!raf&&!dead&&on&&!document.hidden&&busy())raf=requestAnimationFrame(step)}
 const paint=()=>{if(dead)return;if(busy()&&on)tick();else draw(performance.now())};
 function go(a,b,z){spin=false;spinB();vLon=0;let d=((a-lon)%360+540)%360-180;b=Math.max(-55,Math.min(65,b));if(still()){lon+=d;lat=b;zoom=z;paint();return}const far=Math.hypot(d,b-lat);fly={a:[lon,lat,zoom],b:[lon+d,b,z],t0:performance.now(),ms:500+Math.min(900,far*9),dip:Math.min(.45,far/220)*Math.min(zoom,z)*.6};tick()}
 const spinB=()=>{const b=$q('[data-gl="spin"]');if(b){b.textContent=spin?"❚❚":"↻";b.setAttribute("aria-pressed",spin)}};
 function choose(id,noFly){const it=list().find(x=>x.id===id);sel=it?id:"";card();if(it&&!noFly){const p=PINS[kind][id];go(p[0],p[1],Math.max(zoom,kind==="drink"?2:1.55))}else paint();host.querySelectorAll("[data-gl-id]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.glId===sel))}
 function card(){const el=$q(".glCard"),it=list().find(x=>x.id===sel);if(!it){el.innerHTML="";return}
  const to=U("to","a","tot"),hv=(it.hv||[]).map(([a,b])=>`${month(a)} ${to} ${month(b)}`).join(", ");
  el.innerHTML=`<div class="glC"><span class="glF" aria-hidden="true">${escH(kind==="grow"?it.f:it.flag||"")}</span><div><b>${escH(L(kind==="grow"?it.title:it.country))}</b>${kind==="grow"?`<p>${escH(L(it.sub))}</p>${hv?`<p class="hint">${escH(U("Harvest:","Colheita:","Oogst:"))} ${escH(hv)}</p>`:""}`:`<p><strong>${escH(L(it.title))}</strong></p><p>${escH(L(it.sub))}</p>`}</div></div><div class="glA"><button type="button" data-libart="${escH(FILE[kind]+":"+it.id)}">${escH(U("Read more","Ler mais","Lees meer"))}</button><button type="button" class="ghost" data-gl="next">${escH(U("Next country","País seguinte","Volgend land"))}</button></div>`}
 function year(){const el=$q(".glYear");if(kind!=="grow"){el.innerHTML="";return}
  el.innerHTML=`<div class="glM"><button type="button" class="glB" data-gl="play"></button><label><span></span><input type="range" min="1" max="12" step="1" value="${mon}" data-gl-month></label></div><div class="glLg"><span><i class="p"></i>${escH(U("Being picked","Em colheita","Wordt geplukt"))}</span><span><i></i>${escH(U("Grows coffee","Produz café","Teelt koffie"))}</span><span>${escH(U("Bigger dot: more coffee","Ponto maior: mais café","Grotere stip: meer koffie"))}</span></div>`;yearT()}
 function yearT(){const n=list().filter(x=>inMonth(x,mon)).length,m=month(mon),el=$q(".glM label span"),b=$q('[data-gl="play"]');if(!el)return;el.textContent=U(`${m}: picked in ${n} countries`,`${m}: colheita em ${n} países`,`${m}: oogst in ${n} landen`);b.textContent=play?"❚❚":"▶";b.setAttribute("aria-label",play?U("Pause","Pausa","Pauze"):U("Play the harvest year","Ver o ano das colheitas","Speel het oogstjaar af"));const i=$q("[data-gl-month]");i.value=mon;i.setAttribute("aria-valuetext",m)}
 function names(){const el=$q(".glList");el.innerHTML=`<h3>${escH(kind==="grow"?U("All countries","Todos os países","Alle landen"):U("All traditions","Todas as tradições","Alle tradities"))}</h3><div class="kchips">${[...list()].sort((a,b)=>L(kind==="grow"?a.title:a.country).localeCompare(L(kind==="grow"?b.title:b.country),lang())).map(x=>`<button type="button" class="kchip" data-gl-id="${escH(x.id)}" aria-pressed="${sel===x.id}">${escH((kind==="grow"?x.f:x.flag||"")+" "+L(kind==="grow"?x.title:x.country))}</button>`).join("")}</div>`}
 const pause=()=>{clearInterval(play);play=0;yearT()};
 // ---------- fingers, mouse, buttons
 const xy=e=>{const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
 cv.addEventListener("pointerdown",e=>{if(e.button)return;const [x,y]=xy(e);drag={x,y,x0:x,y0:y,t:e.timeStamp,move:false,mouse:e.pointerType==="mouse"};vLon=0;fly=null});
 cv.addEventListener("pointermove",e=>{if(!drag)return;const [x,y]=xy(e),k=57.3/R();if(!drag.move&&Math.hypot(x-drag.x0,y-drag.y0)<6)return;if(!drag.move){drag.move=true;spin=false;spinB();try{cv.setPointerCapture(e.pointerId)}catch{}}
  const dx=x-drag.x,dy=y-drag.y,dt=Math.max(1,e.timeStamp-drag.t);lon-=dx*k;lat=Math.max(-65,Math.min(70,lat+dy*k));vLon=vLon*.6-dx*k/dt*.4;Object.assign(drag,{x,y,t:e.timeStamp});paint()});
 const up=e=>{if(!drag)return;const d=drag;drag=null;if(e.type==="pointercancel"){vLon=0;paint();return}if(d.move){if(e.timeStamp-d.t>80||still())vLon=0;vLon=Math.max(-.4,Math.min(.4,vLon));paint();return}tap(...xy(e))};
 cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
 function tap(x,y){const c=size/2,r=R(),cam=camera(lon,lat);let best="",bd=24;for(const it of list()){const [a,b,z]=project(vec(...PINS[kind][it.id]),cam);if(z<.04)continue;const d=Math.hypot(c+a*r-x,c-b*r-y);if(d<bd){bd=d;best=it.id}}
  const X=(x-c)/r,Y=(c-y)/r,q=X*X+Y*Y;if(q>1)return;const Z=Math.sqrt(1-q),a=Z*cam.cp-Y*cam.sp,sz=Y*cam.cp+Z*cam.sp,px=a*cam.cl-X*cam.sl,py=X*cam.cl+a*cam.sl,lo=Math.atan2(py,px)/D2R,la=Math.asin(Math.max(-1,Math.min(1,sz)))/D2R;
  if(!best&&kind==="grow"){const S=shapes();best=Object.keys(S.c).find(k=>S.c[k].reduce((n,q)=>n^(inside(q.ll,lo,la)?1:0),0))||""}
  if(best)choose(best);else go(lo,la,zoom)}
 const click=e=>{const b=e.target.closest("button");if(!b||!host.contains(b))return;const d=b.dataset;
  if(d.glKind){if(kind===d.glKind)return;kind=d.glKind;sel="";pause();host.querySelectorAll("[data-gl-kind]").forEach(x=>x.setAttribute("aria-pressed",x===b));all();paint();return}
  if(d.glId){choose(d.glId);const r=$q(".glBox").getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)$q(".glBox").scrollIntoView({block:"start",behavior:still()?"auto":"smooth"});return}
  if(d.gl==="in"||d.gl==="out")go(lon,lat,Math.max(1,Math.min(4,zoom*(d.gl==="in"?1.5:1/1.5))));
  if(d.gl==="spin"){spin=!spin;spinB();paint()}
  if(d.gl==="next"){const xs=list(),i=xs.findIndex(x=>x.id===sel);choose(xs[(i+1)%xs.length].id)}
  if(d.gl==="play"){if(play)pause();else{play=setInterval(()=>{if(!cv.isConnected){pause();return}mon=mon%12+1;yearT();paint()},1100);yearT()}}};
 const input=e=>{if(!e.target.matches("[data-gl-month]"))return;mon=Math.max(1,Math.min(12,+e.target.value||1));pause();paint()};
 const box=host.firstElementChild;box.addEventListener("click",click);box.addEventListener("input",input);
 const io=new IntersectionObserver(es=>{on=es[es.length-1].isIntersecting;tick()}),ro=new ResizeObserver(()=>{fit();paint()});io.observe(cv);ro.observe(cv.parentNode);
 const vis=()=>tick(),dark=matchMedia("(prefers-color-scheme: dark)"),mo=new MutationObserver(()=>{col=null;paint()}),re=()=>{col=null;paint()};document.addEventListener("visibilitychange",vis);dark.addEventListener("change",re);mo.observe(document.documentElement,{attributes:true});
 function stop(){dead=true;clearInterval(play);cancelAnimationFrame(raf);io.disconnect();ro.disconnect();mo.disconnect();document.removeEventListener("visibilitychange",vis);dark.removeEventListener("change",re);if(live===me)live=null}
 const all=()=>{year();card();names()};spinB();
 Promise.all(["world","origins","trad"].map(LIB_NEED)).then(()=>{if(dead||!cv.isConnected)return;all();fit();if(sel)choose(sel);else paint();host.firstElementChild.dataset.ready="1"},()=>{if(!dead&&cv.isConnected){stop();host.innerHTML=`<p class="hint">${escH(U("This part could not be loaded. Check your connection and try again.","Não foi possível carregar esta parte. Verifica a ligação e tenta outra vez.","Dit deel kon niet laden. Controleer je verbinding en probeer opnieuw."))}</p>`}});
 const me=live={stop,at:()=>({lon,lat,zoom,sel,kind,mon,size}),where:id=>{const p=project(vec(...PINS[kind][id]),camera(lon,lat));return [size/2+p[0]*R(),size/2-p[1]*R(),p[2]]}};return true}
window.GLOBE={mount,mini,stop:()=>live&&live.stop(),state:()=>live&&live.at(),where:id=>live&&live.where(id),pins:PINS};
})();

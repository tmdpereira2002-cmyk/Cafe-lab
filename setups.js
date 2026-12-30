// More than one setup: each one keeps its own brewer, grinder and recipe. Tapping a brewer switches to its setup by itself,
// so nobody has to change the grinder by hand. Loaded after guided.js. Kept in setup.kits, with setup.kit = the one in use
// ("" = none); app.js cleans them (saneKits) and copies later changes into the one in use (syncKit).
(function(){
if(window.cafeLabReady!==true)return; // app.js did not start: rescue.js takes over
const MAX=12,dlg=$("setupDlg"),form=$("setupForm");
const T={title:X("Your setups","Os teus equipamentos","Je opstellingen"),add:X("Add a setup","Adicionar equipamento","Opstelling toevoegen"),
 why:X("Tap a brewer and Café Lab picks the right grinder and recipe by itself.","Toca num método e o Café Lab escolhe sozinho o moinho e a receita certos.","Tik op een zetmethode en Café Lab kiest zelf de juiste molen en het juiste recept."),
 first:X("Another grinder or brewer, like a V60? Save it as its own setup. You never have to switch by hand.","Outro moinho ou método, como um V60? Guarda-o como equipamento próprio. Nunca tens de trocar à mão.","Nog een molen of zetmethode, zoals een V60? Bewaar die als eigen opstelling. Je hoeft nooit zelf te wisselen."),
 own:X("Another grinder for this one? Save it as its own setup","Outro moinho para este? Guarda como equipamento próprio","Andere molen hiervoor? Bewaar als eigen opstelling"),
 neu:X("New setup","Novo equipamento","Nieuwe opstelling"),brewer:X("Brewer","Método","Zetmethode"),name:X("Name (optional)","Nome (opcional)","Naam (optioneel)"),del:X("Remove this setup","Remover este equipamento","Deze opstelling verwijderen"),
 gone:X("Setup removed. Your cups are kept.","Equipamento removido. Os teus cafés ficam guardados.","Opstelling verwijderd. Je kopjes blijven bewaard."),full:X("You have reached the most setups the app can keep.","Já tens o máximo de equipamentos que a app guarda.","Je hebt het maximale aantal opstellingen bereikt."),
 saved:X("Saved. This grinder now comes with that brewer.","Guardado. Este moinho passa a vir com esse método.","Opgeslagen. Deze molen hoort nu bij die zetmethode."),
 intro:X("Pick the brewer and the grinder you use for it.","Escolhe o método e o moinho que usas com ele.","Kies de zetmethode en de molen die je ervoor gebruikt.")};
const kits=()=>Array.isArray(setup.kits)?setup.kits.filter(k=>hasKey(METHODS,k.m)):[],cur=()=>kits().find(k=>k.id===setup.kit)||null;
const newest=xs=>xs.reduce((a,k)=>!a||k.at>a.at?k:a,null),best=m=>newest(kits().filter(k=>k.m===m)),copy=v=>JSON.parse(JSON.stringify(v));
const store=save=>{if(save===false){try{localStorage.setItem("setup",JSON.stringify(setup))}catch{}}else saveSetup()};
// the espresso page's grind box belongs to the espresso setup
function park(){const c=cur();if(c&&c.m==="espresso"&&!G().none&&parseGrind($("grind").value)!=null)c.eg=$("grind").value}
function leave(save){park();if(!setup.kit)return;setup.kit="";store(save)}
// Start using a setup. Two setups with the same brewer (two V60s, say) each keep their own recipe: rec holds the one that is not in use.
function enter(k,save){if(setup.kit===k.id)return;park();const m=k.m,wasG=setup.grinder,wasPre=setup.ground,last=best(m);
  let fresh=false;if(last&&last!==k&&!last.rec)last.rec=copy(mset(m));
  if(isObj(k.rec)){setup.simple[m]=k.rec;delete k.rec}else if(last&&last!==k){setup.simple[m]={mult:1,grind:"",cups:mset(m).cups||1,bean:mset(m).bean||""};fresh=true}
  setup.kit=k.id;k.at=Math.max(Date.now(),...kits().map(x=>x.at+1));
  setup.grinder=hasKey(GRINDERS,k.grinder)||hasKey(setup.myG,k.grinder)?k.grinder:"custom";setup.ground=k.ground==="pre"?"pre":"whole";
  if(m==="espresso")setup.machine=hasKey(MACHINES,k.machine)||hasKey(setup.myM,k.machine)?k.machine:"custom";
  if(k.model&&BREWERS[m])mset(m).model=k.model;
  if(setup.ground!==wasPre){const q=mset(m),b=q.bean,o=b&&(beans.find(x=>x.id==b)||groundById(b));if(b&&!!(o&&o.ground)!==isPre()){q.bean="";fresh=true}}
  if(fresh){const was=cups;cups=METHODS[m].sizes&&!METHODS[m].sizes.includes(mset(m).cups)?3:between(+mset(m).cups||1,1,maxCups(m));try{refit(m)}catch{}cups=was}
  if(m==="espresso"&&!G().none){if(k.eg&&parseGrind(k.eg)!=null)$("grind").value=k.eg;else if(setup.grinder!==wasG){const s=[...shots].reverse().find(s=>espShot(s)&&!s.example&&s.grinder===setup.grinder&&parseGrind(s.grind)!=null);$("grind").value=s?s.grind:G().start}}
  store(save);if(setup.ground!==wasPre)fillBeans();refreshSetup()}
// opening a brewer: its own setup if it has one. Other brewers go without, and prefer a grinder that is not the espresso one.
function forBrewer(m,save){if(!kits().length)return;const c=cur();if(c&&c.m===m)return;const k=best(m);if(k){enter(k,save);return}if(!c)return;
  leave(save);const f=m!=="espresso"&&c.m==="espresso"&&newest(kits().filter(x=>x.m!=="espresso"));if(f&&f.grinder!==setup.grinder){setup.grinder=f.grinder;setup.ground=f.ground;store(save);refreshSetup()}}
const _pick=pickMethod;pickMethod=function(k,fresh){forBrewer(k);_pick(k,fresh)};
const _back=backToRun;backToRun=function(){if(run)forBrewer(run.m);_back()};
const _show=show;show=function(k,how){if(isShots(k)&&k!=="hist")forBrewer("espresso");_show(k,how)};
// a shot pulled with a grinder from one of your setups: use that setup
const _fill=fillFrom;fillFrom=function(s,quiet){if(s&&s.grinder&&s.grind!=="pre-ground"&&s.grinder!==setup.grinder){const k=newest(kits().filter(k=>k.grinder===s.grinder&&k.m==="espresso"));if(k)enter(k)}_fill(s,quiet)};
// changes from another device must not swap the grinder under the brewer that is open here
const _re=rerender;rerender=function(x){_re(x);if(page==="recipe"&&sm){forBrewer(sm,false);if(!$("recipe").hidden)renderRecipe()}else if(isShots(page)&&page!=="hist")forBrewer("espresso",false)};

// ---------- On the pages ----------
const nameOf=k=>k.name?escH(k.name):escH(METHODS[k.m].name),modelOf=k=>{const B=BREWERS[k.m],x=B&&k.model&&B.models.find(x=>x.id===k.model);return x&&x.id!=="other"?`${x.brand} ${x.name}`.trim():""};
// "C40" alone says little: put the brand in front
const full=g=>g.brand&&!/^(Other|No) |^Your/.test(g.brand)&&!g.short.toLowerCase().startsWith(g.brand.toLowerCase())?`${g.brand} ${g.short}`:g.short;
const grinderOf=k=>k.ground==="pre"&&k.m!=="espresso"?X("Already ground","Já moído","Al gemalen"):full(G(k.grinder));
const partsOf=k=>[grinderOf(k),k.m==="espresso"?full(M(k.machine)):modelOf(k)].filter(Boolean).map(x=>`<span>${escH(x)}</span>`).join(" · ");
const grArt=k=>{if(k.ground==="pre"&&k.m!=="espresso"||G(k.grinder).none)return "";const f=eqFamOf("suGrinder",k.grinder);return (EQART[f[0]]||EQART.cone)()};
const plus='<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
function paintKits(){const ks=kits(),strip=$("kitStrip");$("setupBtn").hidden=ks.length>0;
  $("kitList").innerHTML=(ks.length?`<div class="secHead"><h2>${T.title}</h2></div><p class="hint">${T.why}</p>`:"")+ks.map(k=>`<button type="button" class="panel gearCard" data-kitedit="${escH(k.id)}"><span class="gearPics" aria-hidden="true">${[grArt(k),window.CLART.brewer(k.m)].filter(Boolean).map(x=>`<span>${x}</span>`).join("")}</span><span class="gearTx"><b>${nameOf(k)}</b><span class="hint">${partsOf(k)}</span></span><span class="gearGo">Change</span></button>`).join("")
    +(ks.length?"":`<p class="hint">${T.first}</p>`)+`<button type="button" class="ghost" data-kitnew>${plus}<span>${T.add}</span></button>`;
  strip.hidden=ks.length<2;strip.innerHTML=ks.length<2?"":`<div class="secHead"><h2>${T.title}</h2></div><div class="kitRow">${ks.map(k=>`<button type="button" class="ghost" data-kit="${escH(k.id)}"><span aria-hidden="true">${window.CLART.brewer(k.m)}</span><span class="gearTx"><b>${nameOf(k)}</b><span class="hint">${partsOf(k)}</span></span></button>`).join("")}</div>`}
const _ref=refreshSetup;refreshSetup=function(){_ref();paintKits()};
const _home=renderHome;renderHome=function(){_home();paintKits()};
// on a recipe: which setup this is, the others with the same brewer, or a way to make one
window.kitLine=m=>{const ks=kits(),same=ks.filter(k=>k.m===m),c=cur();
  if(same.length>1)return `<div class="kchips" role="group" aria-label="${T.title}">${same.map(k=>`<button type="button" class="kchip" data-kit="${escH(k.id)}" aria-pressed="${k===c}"><span>${k.name?escH(k.name):escH(grinderOf(k))}</span></button>`).join("")}</div>`;
  if(same.length)return `<p class="hint kitNow"><b>${nameOf(same[0])}</b> <span>${partsOf(same[0])}</span></p>`;
  return !isPre()&&(ks.length||(setup.done&&m!=="espresso"))?`<button type="button" class="linkBtn" data-kitnew="${m}">${T.own}</button>`:""};
document.addEventListener("click",e=>{const b=e.target.closest("[data-kit],[data-kitedit],[data-kitnew]");if(!b)return;const d=b.dataset;
  if(d.kitnew!=null){openKit(null,d.kitnew);return}
  const k=kits().find(k=>k.id===(d.kit||d.kitedit));if(!k)return;if(d.kitedit){openKit(k);return}
  enter(k);if(k.m==="espresso")openEspresso();else if(page==="recipe"&&sm===k.m&&!$("recipe").hidden)_pick(k.m);else pickMethod(k.m)});

// ---------- Make or change one: the gear window, with the brewer and a name on top ----------
let editing=null; // {id} = change that one, {id:null} = a new one, null = the plain window
const brewerOpts=m=>mainFirst().map(k=>`<option value="${k}"${k===m?" selected":""}>${METHODS[k].name}</option>`).join("");
function paintModels(m,on){const B=BREWERS[m];$("kitModelF").hidden=!B;if(B)$("kitModel").innerHTML=B.models.map(x=>`<option value="${x.id}"${x.id===on?" selected":""}>${x.id==="other"?x.name:`${x.brand} ${x.name}`}</option>`).join("");
  dlg.classList.toggle("kitFilter",m!=="espresso")}
function dress(k,m){const on=!!editing;dlg.classList.toggle("kitOn",on);dlg.classList.toggle("kitNew",on&&!editing.id);dlg.classList.remove("kitFilter");$("suKit").hidden=!on;$("kitDel").hidden=!(on&&editing.id);$("kitDel").textContent=T.del;
  $("setupTitle").textContent=on&&!editing.id?T.neu:"Your setup";$("suIntro").textContent=on?T.intro:"Pick your gear. The grind settings, tips and recipes change to match what you have.";
  if(!on){$("suKit").innerHTML="";return}
  $("suKit").innerHTML=`<label class="field"><span>${T.brewer}</span><select id="kitM">${brewerOpts(m)}</select></label><label class="field" id="kitModelF"><span>Model</span><select id="kitModel"></select></label><label class="field"><span>${T.name}</span><input id="kitName" maxlength="40" autocomplete="off" value="${escH(k?k.name:"")}"></label>`;
  paintModels(m,k?k.model:mset(m).model);$("kitM").onchange=()=>paintModels($("kitM").value,mset($("kitM").value).model)}
X("Model","Modelo","Model");
const _open=openSetup;
openSetup=function(){const c=cur();editing=c?{id:c.id}:null;dress(c,c&&c.m);_open()};
$("setupBtn").onclick=$("welcomeBtn").onclick=()=>openSetup();
function openKit(k,m){if(k){enter(k);openSetup();return}if(kits().length>=MAX){toast(T.full);return}
  editing={id:null};dress(null,hasKey(METHODS,m)?m:kits().some(k=>k.m==="v60")||usualOf()==="v60"?"espresso":"v60");_open()}
// what you had before the first extra setup becomes a setup too, so nothing is lost
function keepFirstKit(){if(kits().length||!(setup.done||shots.some(s=>!s.example)))return;const m=usualOf()||(hasMachine()?"espresso":mainBrewer());
  setup.kits=[{id:newId(),name:"",m,grinder:setup.grinder,machine:setup.machine,ground:setup.ground==="pre"&&m!=="espresso"?"pre":"whole",at:Date.now()-1,...(BREWERS[m]?{model:brewerOf(m).id}:{})}];setup.kit=setup.kits[0].id}
let idN=0;const newId=()=>"k"+Date.now().toString(36)+(idN++).toString(36)+Math.floor(Math.random()*1296).toString(36);
const snap=()=>copy({kits:setup.kits||[],kit:setup.kit||"",grinder:setup.grinder,machine:setup.machine,ground:setup.ground,simple:setup.simple});
const putBack=s=>{Object.assign(setup,copy(s))};
const _submit=form.onsubmit;
form.onsubmit=e=>{if(!editing){_submit(e);return}
  const was=snap(),eg=$("grind").value,m=$("kitM").value,name=$("kitName").value.trim().slice(0,40),model=BREWERS[m]?$("kitModel").value:"",gs=$("suGrinder").value,ms=$("suMachine").value;
  if(!hasKey(METHODS,m))return;
  if(!editing.id){keepFirstKit();const k={id:newId(),name,m,grinder:gs,machine:ms,ground:G(gs).none?"pre":"whole",at:0};if(model)k.model=model;if(!Array.isArray(setup.kits))setup.kits=[];setup.kits.push(k);enter(k,false)}
  else{const k=kits().find(k=>k.id===editing.id);if(!k){editing=null;_submit(e);return}k.name=name;
    if(k.m!==m){k.m=m;k.grinder=gs;k.machine=ms;delete k.rec;delete k.eg;k.at=0;setup.kit="";if(model)k.model=model;else delete k.model;enter(k,false)}
    else if(model&&mset(m).model!==model){mset(m).model=k.model=model;if(m==="v60"){mset(m).grind="";cups=between(+mset(m).cups||1,1,maxCups(m));refit(m)}}
    if(k.grinder!==gs&&!G(gs).none&&G(k.grinder).none)setup.ground=k.ground="whole"}
  _submit(e);
  if(dlg.open){putBack(was);$("grind").value=eg;store(false);return} // a number was wrong: nothing changes until it is right
  editing=null;toast(T.saved);if(page==="recipe"&&!$("recipe").hidden&&sm)pickMethod(sm);else paintKits()};
$("kitDel").onclick=()=>{const id=editing&&editing.id,was=snap();if(!id)return;setup.kits=setup.kits.filter(k=>k.id!==id);setup.kit="";editing=null;dlg.close();
  const next=best("espresso")||newest(kits());if(next)enter(next);else saveSetup();refreshSetup();if(page==="recipe"&&sm&&!$("recipe").hidden)pickMethod(sm);
  toast(T.gone,()=>{putBack(was);saveSetup();fillBeans();refreshSetup();if(page==="recipe"&&sm&&!$("recipe").hidden)pickMethod(sm)})};

// espresso first: the app opens with the espresso setup ready, whatever was used last (nothing is saved for this)
if(!run&&cur()&&cur().m!=="espresso"&&best("espresso")){enter(best("espresso"),false);const s=[...shots].reverse().find(s=>!s.simple&&!s.example&&espShot(s)&&s.grinder===setup.grinder);if(s){_fill(s,true);$("time").value="";live()}}
paintKits();
})();

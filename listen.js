// Audio lessons: reads any lesson or article in Learn aloud with a voice that is already on the device.
// Only voices that work on the device itself are used (localService), so no text ever goes to a voice service.
(function(){
"use strict";
const S=window.speechSynthesis;
if(typeof setup==="undefined"||typeof libOpen!=="function"||!S||typeof SpeechSynthesisUtterance!=="function")return;
const lang=()=>LANGS[setup.lang]?setup.lang:"en";
const U=(en,pt,nl)=>({pt,nl})[lang()]||XL.tx(lang(),en);
const IC={play:'<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',pause:'<path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/>',next:'<path d="M5 5.5v13l9-6.5zM15.5 5H19v14h-3.5z" fill="currentColor"/>',x:'<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'};
const ic=k=>`<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">${IC[k]}</svg>`;

// ---------- voices on this device
const WANT={en:["en-gb","en-us"],pt:["pt-pt","pt-br"],nl:["nl-nl","nl-be"],it:["it-it","it-ch"]};
const code=v=>String(v.lang||"").replace("_","-").toLowerCase();
const BAD=/\b(albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|kathy|ralph|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const rank=(v,l)=>{const i=WANT[l].indexOf(code(v));return (i<0?0:20-i*8)+(/premium|enhanced|natural|neural|siri/i.test(v.name)?6:0)+(v.default?1:0)-(BAD.test(v.name)?30:0)};
const voices=l=>{let a=[];try{a=[...S.getVoices()]}catch{}return a.filter(v=>v.localService&&code(v).split("-")[0]===l).sort((a,b)=>rank(b,l)-rank(a,l))};
const ready=l=>{const v=voices(l);if(v.length)return Promise.resolve(v);return new Promise(ok=>{const end=()=>{clearTimeout(h);S.removeEventListener?.("voiceschanged",try_);ok(voices(l))},try_=()=>{if(voices(l).length)end()},h=setTimeout(end,1500);S.addEventListener?.("voiceschanged",try_)})};
try{S.getVoices()}catch{}
const picked={};let rate=1,whole=false;

// ---------- what to read: the text of an article, piece by piece
const pieces=(root,all)=>[...root.querySelectorAll(".lbTitle,.lbLead,h3,p,li,dt,dd,.lbPair,.ksay")].filter(e=>!e.closest(".lbQuiz,.lbSrc,.lbMeta,.lbTags,.lsBox,figure,button")&&!(e.parentElement.closest("li,.lbPair,.ksay,p,dd"))&&(all||!e.closest(".schDeep"))&&!(e.matches("h3")&&/^(lbQuiz)$/.test(e.nextElementSibling?.className||""))&&e.textContent.trim());
const say=e=>{let s="";const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);while(w.nextNode()){const x=w.currentNode;s+=(s&&/^(B|SPAN|DIV|I)$/.test(x.parentNode.nodeName)&&!/\s$/.test(s)?" ":"")+x.data}return s.replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu,"").replace(/(\d)\s?[–-]\s?(\d)/g,(m,a,b)=>a+U(" to "," a "," tot ")+b).replace(/\s+/g," ").trim()};
const split=s=>{const out=[];for(const x of s.match(/[^.!?:;]+[.!?:;]*(?:\s|$)|\S+/g)||[]){let y=x;while(y.length>220){let i=y.lastIndexOf(" ",220);if(i<60)i=220;out.push(y.slice(0,i));y=y.slice(i)}const l=out[out.length-1];if(l!=null&&(l.length+y.length<90||/\d[.:]$/.test(l)))out[out.length-1]=l+y;else out.push(y)}return out.map(x=>x.trim()).filter(Boolean)};
const textOf=(root,all)=>pieces(root,all).flatMap((e,i)=>split(say(e)).map(s=>({s,i})));

// ---------- the player: one thing at a time
let now=null; // {key,ref,title,parts,at,on,lang,queue}
let turn=0;
const root=()=>document.querySelector("#sheetBody .lbArt");
const keyOf=r=>r?(r.dataset.lessonRef||r.querySelector(".lbTitle")?.textContent||""):"";
const here=()=>!!now&&$("sheet").open&&keyOf(root())===now.key;
function mark(){document.querySelectorAll(".isSaid").forEach(e=>e.classList.remove("isSaid"));if(!now||!now.on||!here())return;const p=now.parts[now.at],e=p&&pieces(root(),now.all)[p.i];if(!e||e.closest("[hidden]"))return;e.classList.add("isSaid");const b=e.getBoundingClientRect();if(b.bottom>innerHeight-20||b.top<60)e.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}
function speak(){const me=++turn;if(S.speaking||S.pending)S.cancel();if(!now||!now.on)return;const n=now,p=n.parts[n.at];if(!p){finish();return}
 const u=new SpeechSynthesisUtterance(p.s),v=voices(n.lang),w=v.find(x=>x.voiceURI===picked[n.lang])||v[0];if(!w){n.on=false;paint();return}u.voice=w;u.lang=w.lang;u.rate=rate;
 u.onend=()=>{if(me!==turn||now!==n||!n.on)return;n.at++;speak()};
 u.onerror=e=>{if(me!==turn||now!==n)return;if(e.error==="interrupted"||e.error==="canceled")return;n.on=false;paint()};
 n.u=u;S.speak(u);paint();mark()}
function finish(){const n=now;if(n.ref&&window.SCHOOL)SCHOOL.done(n.ref);const q=n.queue||[];if(q.length&&window.SCHOOL){lesson(q[0],q.slice(1),here());return}stop()}
function stop(){turn++;now=null;S.cancel();paint();mark()}
function toggle(){if(!now)return;now.on=!now.on;if(now.on)speak();else{turn++;S.cancel();paint();mark()}}
function begin(r,queue){const all=whole||!r.classList.contains("sch"),parts=textOf(r,all);if(!parts.length)return;now={key:keyOf(r),ref:r.dataset.lessonRef||"",title:r.querySelector(".lbTitle")?.textContent||"",parts,at:0,on:true,lang:lang(),all,queue};if(all)r.querySelector("[data-deep]:not([hidden])")?.click();speak()}
// a lesson from a list: its page is made off screen, or opened if the window is open
function lesson(ref,queue,show){return SCHOOL.page(ref).then(async h=>{if(!h)return;if(show){libOpen(h)}const d=document.createElement("div");d.innerHTML=h;begin(show?root():d.firstElementChild,queue)},()=>stop())}
async function start(ref,queue){const l=lang();if(!voices(l).length&&!(await ready(l)).length){noVoice();return false}if(ref)await lesson(ref,queue,false);else{const r=root();if(r)begin(r)}return true}
const NO=()=>U("This device has no English voice that works offline. You can add one in the settings of your phone or computer, under text-to-speech.","Este aparelho não tem uma voz em português que funcione sem internet. Podes juntar uma nas definições do telemóvel ou computador, em «texto para voz».","Dit apparaat heeft geen Nederlandse stem die zonder internet werkt. Je kunt er een toevoegen bij de instellingen van je telefoon of computer, onder ‘tekst naar spraak’.");
function noVoice(){const b=document.querySelector("#sheet[open] .lsBox")||document.querySelector("[data-listen-ch]");if(!b)return;document.querySelectorAll(".lsNo").forEach(e=>e.remove());b.insertAdjacentHTML("afterend",`<p class="hint lsNo" role="status">${escH(NO())}</p>`)}

// ---------- buttons in the article, and the small bar that stays when you leave it
const RATES=[.85,1,1.2];
function box(){const r=root();if(!r)return;let b=r.querySelector(".lsBox");if(!b){const a=r.querySelector(".lbLead")||r.querySelector(".lbTitle");if(!a)return;b=document.createElement("div");b.className="lsBox";a.after(b)}
 const on=here()&&now.on,mid=here(),vs=voices(lang()),lbl=on?U("Pause","Pausa","Pauze"):mid?U("Continue","Continuar","Verder"):U("Listen","Ouvir","Luister");
 b.innerHTML=`<button type="button" class="lsGo" data-ls="go">${ic(on?"pause":"play")}<span>${escH(lbl)}</span></button>${r.classList.contains("sch")?`<button type="button" class="ghost" data-ls="whole" aria-pressed="${whole}">${escH(whole?U("Whole lesson","Lição toda","Hele les"):U("Short version","Versão curta","Korte versie"))}</button>`:""}<button type="button" class="ghost" data-ls="rate" aria-label="${escH(U("Speed","Velocidade","Snelheid"))} ${rate}">${new Intl.NumberFormat(lang()).format(rate)}×</button>${vs.length>1?`<select data-ls-voice aria-label="${escH(U("Voice","Voz","Stem"))}">${vs.slice(0,12).map(v=>`<option value="${escH(v.voiceURI)}"${(picked[lang()]||vs[0].voiceURI)===v.voiceURI?" selected":""}>${escH(v.name.replace(/^(Microsoft|Google)\s+/,"").slice(0,40))}</option>`).join("")}</select>`:""}`}
const bar=document.createElement("div");bar.className="lsBar";bar.hidden=true;bar.setAttribute("role","group");document.body.appendChild(bar);
function paint(){if($("sheet").open)box();bar.hidden=!now;if(!now)return;bar.setAttribute("aria-label",U("Audio lesson","Lição em áudio","Audioles"));const b=(k,i,a)=>`<button type="button" data-ls="${k}" aria-label="${escH(a)}">${ic(i)}</button>`,more=(now.queue||[]).length;
 const html=b("bar",now.on?"pause":"play",now.on?U("Pause","Pausa","Pauze"):U("Continue","Continuar","Verder"))+`<span class="lsT"><b>${escH(now.title)}</b><i><i style="width:${Math.round(now.at/now.parts.length*100)}%"></i></i></span>`+(more?b("next","next",U("Next lesson","Lição seguinte","Volgende les")):"")+b("stop","x",U("Stop","Parar","Stop"));
 if(bar.innerHTML!==html){const f=bar.contains(document.activeElement)&&document.activeElement.dataset.ls;bar.innerHTML=html;if(f)bar.querySelector(`[data-ls="${f}"]`)?.focus()}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-ls],[data-listen-ch]");if(!b)return;const k=b.dataset.ls;
 if(b.dataset.listenCh){const refs=SCHOOL.refs(b.dataset.listenCh);if(refs.length)start(refs[0],refs.slice(1));return}
 if(k==="go"){if(here())toggle();else start()}
 if(k==="bar")toggle();if(k==="stop")stop();
 if(k==="next"&&now?.queue?.length)lesson(now.queue[0],now.queue.slice(1),false);
 if(k==="rate"){rate=RATES[(RATES.indexOf(rate)+1)%RATES.length];if(now?.on)speak();paint()}
 if(k==="whole"){whole=!whole;const h=here(),on=h&&now.on,q=h&&now.queue;if(h){stop();if(on)begin(root(),q)}paint()}
 if((k==="go"||k==="whole"||k==="rate")&&$("sheet").open&&!root()?.contains(document.activeElement))root()?.querySelector(`[data-ls="${k}"]`)?.focus({preventScroll:true})});
document.addEventListener("change",e=>{if(!e.target.matches("[data-ls-voice]"))return;picked[lang()]=e.target.value;if(now?.on)speak()});
addEventListener("pagehide",()=>{turn++;S.cancel()});
const old=libOpen;libOpen=function(h){old(h);box();if(here())mark()};
window.LISTEN={start,stop,state:()=>now&&{ref:now.ref,at:now.at,n:now.parts.length,on:now.on,left:(now.queue||[]).length,lang:now.lang}};
if(S.addEventListener)S.addEventListener("voiceschanged",()=>{if($("sheet").open&&root()&&!document.activeElement?.matches?.("[data-ls-voice]"))box()});
})();

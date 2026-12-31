// Every language: no screen shows a text in another language, every text has a translation, and switching works.
// It walks through all screens, lessons and drinks in English, Portuguese, Dutch and Italian. Run: npm run test:lang   (nothing leaves this computer)
// LANG_LIST=1 prints every text that is the same as in English (names are fine there).
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname, TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "application/octet-stream" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(0, "127.0.0.1", r)); const port = server.address().port;
const b = await pw[process.env.E2E_BROWSER || "chromium"].launch(), errs = [], SEEN = {};
const missing = [];
async function run(lang){const ctx=await b.newContext({viewport:{width:390,height:5000},serviceWorkers:"block",reducedMotion:"reduce"}),p=await ctx.newPage();p.on("pageerror",e=>errs.push(lang+": "+e.message));
 await p.route("**/*",r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
 await p.addInitScript(lang=>{localStorage.setItem("tourDone","2");localStorage.setItem("setup",JSON.stringify({grinder:"encore",machine:"bambino",drink:"espresso",dose:18,done:true,mode:"pro",units:"C",lang,langSet:true,ground:"whole"}));localStorage.setItem("beans",JSON.stringify([{id:"mine",roaster:"",name:"Xq",roast:"medium",robusta:null,startTemp:92}]))},lang);
 await p.goto(`http://127.0.0.1:${port}/index.html`);await p.waitForFunction(()=>window.cafeLabReady===true);
 const seen={};const grab=async w=>{await p.waitForTimeout(70);for(const t of await p.evaluate(()=>{const out=new Set(),top=[...document.querySelectorAll("dialog[open]")].pop()||document.body;
   for(const w=document.createTreeWalker(top,4);w.nextNode();){const e=w.currentNode.parentElement,t=w.currentNode.data.trim();if(!/\p{L}{2}/u.test(t)||/^(script|style)$/i.test(e.tagName)||e.closest('body [translate=no]'))continue;if(e.tagName!=="OPTION"&&!e.checkVisibility())continue;out.add(t)}
   for(const e of top.querySelectorAll("[aria-label],[placeholder],[title]"))for(const a of["aria-label","placeholder","title"]){const v=e.getAttribute(a);if(v&&/\p{L}{2}/u.test(v)&&e.checkVisibility())out.add("@"+v)}return[...out]}))seen[t]??=w};
 const shut=()=>p.evaluate(()=>document.querySelectorAll("dialog[open]").forEach(d=>d.close()));
 for(const k of["brew","drinks","tools","beans","journal","hist","learn","taste","know","you","log","dial"]){await p.evaluate(k=>{show(k);document.querySelectorAll("main details").forEach(d=>{d.open=d.checkVisibility()&&!d.closest("#libBrowse")})},k);await grab(k)}
 for(const m of await p.evaluate(()=>Object.keys(METHODS))){await p.evaluate(m=>{pickMethod(m);document.querySelectorAll("main details").forEach(d=>{d.open=d.checkVisibility()})},m);await grab("recipe "+m);await p.evaluate(()=>show("dial"));await grab("dial "+m);await p.evaluate(()=>show("brew"))}
 for(const t of await p.evaluate(()=>LGROUPS.map(g=>g[0]))){await p.evaluate(t=>{learnTopic=t;show("topic")},t);await grab("topic "+t)}
 for(const t of await p.evaluate(()=>{show("learn");return[...document.querySelectorAll("#schChapters [data-topic]")].map(b=>b.dataset.topic)})){await p.evaluate(t=>{learnTopic=t;show("topic")},t);await p.waitForTimeout(150);await grab("chapter "+t);
  for(const l of await p.evaluate(()=>[...document.querySelectorAll("#topicCards [data-lesson-open]")].map(b=>b.dataset.lessonOpen))){await p.evaluate(l=>document.querySelector(`#topicCards [data-lesson-open="${l}"]`).click(),l);await p.waitForSelector("#sheet[open]");await grab("lesson "+l);await p.evaluate(()=>document.querySelector("#sheet .schDeepBtn")?.click());await grab("lesson "+l);await shut()}}
 for(const[i,l]of await p.evaluate(()=>allLearn().map((l,i)=>[i,l[0]]))){await p.evaluate(i=>openLearn(i),i);if(/^parts-/.test(l))await p.waitForTimeout(1200);await grab("learn "+l);await shut()}
 for(let i=0;i<await p.evaluate(()=>DRINKS.length);i++){await p.evaluate(i=>{const b=document.createElement("button");b.dataset.open="drink:"+i;document.body.append(b);b.click();b.remove()},i);await grab("drink "+i);await shut()}
 for(let i=0;i<await p.evaluate(()=>TASTE_CARDS.length);i++){await p.evaluate(i=>{const b=document.createElement("button");b.dataset.open="taste:"+i;document.body.append(b);b.click();b.remove()},i);await grab("taste "+i);await shut()}
 // coffee facts
 for(const s of await p.evaluate(()=>{show("know");return[...document.querySelectorAll("main [data-lbsec],main [data-sec]")].filter(e=>e.checkVisibility()).map(e=>[e.hasAttribute("data-lbsec")?"data-lbsec":"data-sec",e.getAttribute("data-lbsec")||e.dataset.sec])})){await p.evaluate(([a,v])=>document.querySelector(`main [${a}="${v}"]`)?.click(),s);await p.waitForTimeout(300);await grab("know "+s[1])}
 await p.evaluate(()=>openSetup());await grab("setup");await shut();await p.evaluate(()=>document.getElementById("whoBtn").click());await grab("account");await shut();

 // Italian has every text of the other lists and the lessons, with the same blanks to fill in
 if (lang === "it") missing.push(...await p.evaluate(() => { const out = [], ph = s => (String(s).match(/\{\d/g) || []).sort().join(), all = new Set([...Object.keys(LANGS.pt.D), ...Object.keys(LANGS.nl.D)]);
   for (const en of all) if (XL.tx("it", en) === en) out.push("it: " + en);
   for (const en in XL.packs.it.D) if (ph(en) !== ph(XL.packs.it.D[en])) out.push("it blanks: " + en);
   const lib = (o, w) => { if (!o || typeof o !== "object") return; if (typeof o.en === "string") { for (const l of ["pt", "nl"]) if (!o[l]) out.push(l + " " + w + ": " + o.en); if (o.pt !== o.en && o.nl !== o.en && XL.tx("it", o.en) === o.en) out.push("it " + w + ": " + o.en); return; } for (const k in o) lib(o[k], w); };
   for (const k in window.LIB) lib(window.LIB[k], k); return out; }));
 if (lang === "en") { // switching while the app is open, and back
   for (const l of ["it", "nl", "pt", "en"]) { await p.evaluate(l => setLang(l), l); await p.waitForFunction(l => document.documentElement.lang.slice(0, 2) === l, l); await p.evaluate(() => show("brew")); await p.waitForTimeout(80);
     const t = await p.evaluate(() => document.querySelector("nav").innerText); if (!t.includes({ it: "Prepara", nl: "Zetten", pt: "Preparar", en: "Brew" }[l])) errs.push(`switching to ${l}: the tabs say ${t.replace(/\s+/g, " ")}`); } }
 SEEN[lang] = seen; await ctx.close()}
await Promise.all(["en", "pt", "nl", "it"].map(run));

// ---------- what language is a text in? By small words that only that language has.
const WORDS = {
  en: "the|and|with|your|you|for|from|are|how|what|not|this|that|when|every|after|than|about|by|it|its|to|be|can|which|has|have|will|too|if",
  nl: "het|een|van|voor|niet|met|je|zijn|wordt|naar|ook|meer|dan|op|de|bij|zonder|als|maar|deze|geen|nog",
  pt: "não|uma|um|com|para|mais|são|os|dos|das|teu|sem|muito|já|isto|ao|à|às|também|se",
  it: "il|che|di|della|dell|del|più|sono|gli|tuo|con|nel|senza|lo|è|dal|alla|questo|anche|ogni|dopo" };
const SHARED = { nl: ["de"], pt: ["se", "com"], it: ["di", "con"] };   // also in names from other countries: they never count alone
for (const l in WORDS) WORDS[l] = new RegExp(`(?<![\\p{L}'’-])(${WORDS[l]})(?![\\p{L}-])`, "giu");
const count = (l, t) => (t.match(WORDS[l]) || []).filter(w => !(SHARED[l] || []).includes(w.toLowerCase())).length;
const wrong = (l, t) => { const own = count(l, t); for (const x in WORDS) if (x !== l) { const n = count(x, t); if (n > own && (n > 1 || (x === "en" && t in SEEN.en && t.split(/\s+/).length > 3))) return x; } return ""; };
// the test itself: planted mistakes must be found
for (const [l, t] of [["it", "Grind a bit finer and keep the dose the same."], ["it", "Macina più fine e keep the dose the same."], ["pt", "Maal iets fijner, maar niet te veel van het goede."], ["nl", "Mói um pouco mais fino e mantém a dose, para não ficar ácido."], ["pt", "Macina un po' più fine con il macinacaffè, senza cambiare la dose."], ["en", "Laat het water even met rust, niet roeren."]]) assert.ok(wrong(l, t), "not found: " + t);

const NAME = /^Van Het Huis|uma bica \/ um café|"een koffie"|^(it: )?Kimbo for De'Longhi|^it: The Original$/;   // names, and foreign words that a text is about
const bad = [];
for (const l of ["pt", "nl", "it", "en"]) for (const [t, where] of Object.entries(SEEN[l])) {
  if (l !== "en" && ["en", "pt", "nl", "it"].every(x => t in SEEN[x]) || NAME.test(t)) continue;   // the same in all four: a name
  const x = wrong(l, t); if (x) bad.push(`${l}, ${where}: looks ${x}: ${t.slice(0, 160)}`);
  else if (process.env.LANG_LIST && l !== "en" && t in SEEN.en) console.log("same as English", l, where, "|", t.slice(0, 120));
}
await b.close(); server.close();
assert.deepEqual(bad, [], "texts in the wrong language");
assert.deepEqual(missing.filter(m => !NAME.test(m) && (!m.startsWith("it") || /blanks/.test(m) || count("en", m.replace(/^it/, "")))), [], "texts without a translation");
assert.deepEqual([...new Set(errs)], [], "no errors on the page");
for (const l in SEEN) { assert.ok(Object.keys(SEEN[l]).length > 4500, l + ": enough texts seen"); console.log("ok", l, Object.keys(SEEN[l]).length, "texts"); }
console.log("ok   every text is in its own language");

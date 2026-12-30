// Learn: every lesson has a short and a deep version in three languages, lessons come before tools, search, progress, hostile data.
// Run: npm run test:learn   (nothing leaves this computer)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname;

// ---------- the texts
globalThis.window = {};
for (const f of ["plant", "craft", "short", "learn", "origins"]) (0, eval)(readFileSync(join(root, "lib", f + ".js"), "utf8"));
const LIB = globalThis.window.LIB, three = (x, where) => { for (const l of ["en", "pt", "nl"]) assert.ok(typeof x?.[l] === "string" && x[l].trim(), `${where}: no ${l} text`); };
const deepThree = (x, where) => { if (!x || typeof x !== "object") return; if ("en" in x) return three(x, where); for (const k in x) deepThree(x[k], where + "." + k); };
const lessons = [["plant", LIB.plant], ["craft", LIB.craft], ["learn", LIB.learn]].flatMap(([f, x]) => x.items.map(i => [f + ":" + i.id, i]));
assert.equal(new Set(lessons.map(([r]) => r.split(":")[1])).size, lessons.length, "lesson ids are unique: progress is kept by id");
for (const [ref, it] of lessons) {
  const short = it.short || LIB.short[it.id]; assert.equal(short?.length, 3, `${ref}: three short points`);
  short.forEach(p => { three(p, ref + " short"); for (const l of ["en", "pt", "nl"]) assert.ok(p[l].length < 170, `${ref}: short point too long (${l}, ${p[l].length})`); });
  three(it.title, ref); three(it.sub, ref); deepThree(it.blocks, ref); three(it.try, ref); assert.ok(it.blocks.length >= 2 && it.quiz?.length, `${ref}: a deep version with a quiz`);
  for (const q of it.quiz) { deepThree(q, ref + " quiz"); assert.ok(q.a[q.ok], `${ref}: the quiz has a right answer`); }
}
for (const o of LIB.origins.items) { for (const k of ["title", "kind", "sub", "story", "look"]) three(o[k], o.id + " " + k); assert.ok((o.hv || []).flat().every(m => m >= 1 && m <= 12), o.id + " harvest months"); }
// ---------- pins on the globe
for (const f of ["trad", "world"]) (0, eval)(readFileSync(join(root, "lib", f + ".js"), "utf8"));
assert.deepEqual(LIB.origins.items.map(o => o.id).filter(id => !LIB.world.c[id]), [], "every growing country has a shape");

for (const [ref, it] of [...lessons, ...LIB.origins.items.map(o => ["origins:" + o.id, o])]) { assert.ok(it.src?.length, ref + ": sources"); for (const [n, u] of it.src) assert.ok(n && /^https:\/\//.test(u), `${ref}: source ${u}`); }

// ---------- the app
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(0, "127.0.0.1", r));
const URL0 = `http://127.0.0.1:${server.address().port}/index.html`, browser = await pw[process.env.E2E_BROWSER || "chromium"].launch(), problems = [];
async function open(lang, path, width = 390, extra) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, serviceWorkers: "block", reducedMotion: "reduce" }), page = await ctx.newPage();
  page.on("pageerror", e => problems.push(e.message));
  if (extra) await page.addInitScript(...extra);
  await page.addInitScript(([lang, path]) => { window.__csp = []; document.addEventListener("securitypolicyviolation", e => __csp.push(e.blockedURI)); if (localStorage.getItem("setup")) return;
    localStorage.setItem("tourDone", "2"); if (path) localStorage.setItem("path", path); localStorage.setItem("setup", JSON.stringify({ grinder: "encore", machine: "bambino", drink: "espresso", dose: 18, done: true, mode: "simple", units: "C", lang, langSet: true, ground: "whole" })); }, [lang, path]);
  await page.goto(URL0); await page.waitForFunction(() => window.cafeLabReady === true);
  return { page, done: async () => { problems.push(...await page.evaluate(() => __csp)); await ctx.close(); } };
}
const before = (p, a, b) => p.evaluate(([a, b]) => !!(document.querySelector(a).compareDocumentPosition(document.querySelector(b)) & Node.DOCUMENT_POSITION_FOLLOWING), [a, b]);
{ const { page: p, done } = await open("en");
  // learning comes before the calculators and the fixing tools
  assert.ok(await before(p, "#schBrew", "#toolRow"), "Brew: learning above the calculators"); await p.click("#schBrew");
  assert.ok(await before(p, "#schChapters", "#fixIt"), "Learn: lessons before the fixing tools");
  assert.deepEqual([...await p.evaluate(() => SCHOOL.all)].sort(), lessons.map(([r]) => r).sort(), "every lesson is in a chapter");
  // chapter, short version, then the deep one, then the next lesson
  await p.click('[data-topic="ch:plant"]'); assert.equal(await p.textContent("#pageTitle"), "The plant"); await p.click('[data-lesson-open="plant:tree-life"]'); await p.waitForSelector("#sheet[open] .schShort li");
  assert.equal(await p.isVisible(".schDeep"), false, "the short version comes first"); await p.click("[data-deep]"); assert.ok(await p.isVisible(".schDeep .lbSrc a")); assert.equal(await p.isVisible("[data-deep]"), false);
  await p.click('.schDeep [data-lq="1"]'); assert.ok(await p.isVisible(".schDeep .lbWhy")); await p.click("[data-got]"); await p.waitForFunction(() => /Inside the coffee cherry/.test(document.getElementById("sheetTitle").textContent));
  await p.keyboard.press("Escape"); assert.equal(await p.locator("#topicCards .isRead").count(), 1, "the read lesson has a tick"); await p.waitForFunction(() => !document.documentElement.classList.contains("locked"));
  await p.goBack(); assert.match(await p.textContent('[data-topic="ch:plant"]'), /1 of 7 read/); await p.reload(); await p.waitForFunction(() => window.cafeLabReady === true); assert.match(await p.textContent("#schBrew"), /1 of 55 read/, "progress is kept");
  // the last lesson of a chapter closes the window; the learning path keeps its own ticks
  await p.evaluate(() => { show("learn"); return SCHOOL.open("learn:latte-art-patterns"); }); await p.click("[data-got]"); assert.equal(await p.evaluate(() => $("sheet").open), false); assert.match(await p.textContent("#pathCount"), /^0/);
  // practical lessons lead to the deep one
  await p.evaluate(() => openLearn(allLearn().findIndex(l => l[0] === "crema"))); await p.click('#sheetBody [data-lesson-open="craft:crema"]'); await p.waitForSelector("#sheet[open] .schShort"); await p.keyboard.press("Escape");
  // library tiles, countries
  await p.click('#schLib [data-sec="origins"]'); await p.waitForSelector('[data-art="origins:brazil"]'); assert.equal(await p.locator('[data-art^="origins:"]').count(), LIB.origins.items.length); await p.click('[data-art="origins:colombia"]'); assert.match(await p.textContent("#sheetBody"), /September to January, April to June/); await p.keyboard.press("Escape");
  // an unknown lesson does nothing
  await p.evaluate(() => { SCHOOL.open("plant:nope"); SCHOOL.open("__proto__:x"); }); assert.equal(await p.evaluate(() => $("sheet").open), false); await done(); }
{ // search finds the deep text, countries and words, in each language, without accents
  for (const [lang, q, want] of [["en", "borer", "Rust, borers"], ["pt", "etiopia", "Etiópia"], ["nl", "roest", "Roest, boorkevers"], ["en", "crema", "Crema: beautiful"]]) { const { page: p, done } = await open(lang);
    await p.evaluate(() => show("learn")); await p.fill("#learnSearch", q); await p.waitForFunction(w => [...document.querySelectorAll(".schFound b")].some(b => b.textContent.startsWith(w)), want);
    await p.fill("#learnSearch", '<img src=x onerror="window.hacked=1">zz'); await p.waitForSelector(".schFound .hint"); assert.equal(await p.evaluate(() => window.hacked || document.querySelectorAll("#learnCards img").length), 0); assert.equal(await p.evaluate(() => /No lesson matches|Nothing found/.test($("learnCards").innerText)), lang === "en");
    await p.fill("#learnSearch", ""); assert.ok(await p.isVisible("#schHero")); await done(); } }
for (const lang of ["pt", "nl"]) { // no English left on the new pages, also after switching language; nothing sticks out on a small phone
  const { page: p, done } = await open(lang, null, 320); await p.evaluate(() => show("learn")); await p.waitForTimeout(300);
  const en = /\b(lessons|Today|Read it|From plant|explore|Make better|Got it|Go deeper|In short)\b/, wide = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.doesNotMatch(await p.innerText("#learnHome"), en); assert.ok(await wide() <= 0, "Learn fits"); await p.click('[data-topic="ch:brew"]'); await p.waitForTimeout(100); assert.ok(await wide() <= 0);
  for (const r of await p.evaluate(() => SCHOOL.all)) { await p.evaluate(r => SCHOOL.open(r), r); await p.evaluate(() => document.querySelector("[data-deep]").click()); assert.doesNotMatch(await p.innerText("#sheetBody"), en, r); assert.ok(await p.evaluate(() => $("sheetBody").scrollWidth - $("sheetBody").clientWidth) <= 0, `${r} fits (${lang})`); }
  await p.keyboard.press("Escape"); await p.evaluate(() => { setLang("en"); }); assert.equal(await p.textContent("#pageTitle"), "Brewing science"); assert.match(await p.innerText("#topicCards"), /Water chemistry/); await done(); }
{ // damaged or hostile saved progress never breaks Learn or counts as read
  const { page: p, done } = await open("en", JSON.stringify({ "l:cherry": "<img src=x onerror=window.hacked=1>", "l:nope": true, "l:crema": true, 0: true })); await p.evaluate(() => show("learn"));
  assert.match(await p.textContent("#schHero"), /1\/55/); assert.match(await p.textContent("#pathCount"), /^1/); assert.equal(await p.evaluate(() => window.hacked), undefined); await done(); }
{ // every lesson has a drawing whose words fit, in three languages, on a small phone
  for (const lang of ["en", "pt", "nl"]) { const { page: p, done } = await open(lang, null, 320);
    const bad = await p.evaluate(async () => { const out = [], seen = {}; for (const r of SCHOOL.all) { await SCHOOL.open(r); const f = [...document.querySelectorAll("#sheetBody .schFig")]; if (!f.length) out.push(r + ": no drawing"); (seen[r] = f.map(x => x.textContent).join("|"));
      if (/undefined|NaN/.test(f.map(x => x.outerHTML).join(""))) out.push(r + ": broken drawing");
      for (const s of f.flatMap(x => [...x.querySelectorAll("svg")])) { const b = s.getBoundingClientRect(); for (const t of s.querySelectorAll("text")) { const q = t.getBoundingClientRect(); if (q.left < b.left - 1 || q.right > b.right + 1) out.push(r + ": " + t.textContent); } } if ($("sheetBody").scrollWidth > $("sheetBody").clientWidth) out.push(r + ": too wide"); } return out; });
    assert.deepEqual(bad, [], lang); await done(); } }
{ // the globe: tap, list, year, traditions, and the page still scrolls
  const { page: p, done } = await open("en"); await p.evaluate(() => show("learn")); await p.click('[data-topic="ch:world"]'); assert.equal(await p.textContent("#pageTitle"), "Coffee around the world"); await p.waitForSelector(".gl[data-ready]");
  assert.deepEqual(await p.evaluate(() => Object.entries({ grow: "origins", drink: "trad" }).flatMap(([k, f]) => { const a = Object.keys(GLOBE.pins[k]), b = LIB[f].items.map(x => x.id); return [...a.filter(x => !b.includes(x)), ...b.filter(x => !a.includes(x))]; })), [], "a pin for every country and tradition");
  const tap = async id => { const [x, y] = await p.evaluate(id => GLOBE.where(id), id), b = await p.locator(".glBox canvas").boundingBox(); await p.mouse.click(b.x + x, b.y + y); };
  await tap("brazil"); assert.equal(await p.evaluate(() => GLOBE.state().sel), "brazil"); assert.match(await p.textContent(".glCard"), /Brazil[^]*Harvest: May to September/);
  const b = await p.locator(".glBox canvas").boundingBox(), was = await p.evaluate(() => GLOBE.state().lon); await p.mouse.move(b.x + 200, b.y + 150); await p.mouse.down(); await p.mouse.move(b.x + 100, b.y + 150, { steps: 5 }); await p.mouse.up(); assert.ok(await p.evaluate(() => GLOBE.state().lon) > was + 10, "dragging turns it");
  for (const id of ["kenya", "hawaii", "vietnam"]) { await p.click(`[data-gl-id="${id}"]`); assert.equal(await p.evaluate(() => GLOBE.state().sel), id); assert.ok((await p.evaluate(id => GLOBE.where(id), id))[2] > .9, id + " in view"); }
  await p.fill("[data-gl-month]", "6"); assert.match(await p.textContent(".glM"), /June: picked in \d+ countries/); await p.click(".glCard [data-libart]"); await p.waitForSelector("#sheet[open] .glMini"); await p.keyboard.press("Escape");
  await p.click('[data-gl-kind="drink"]'); await p.click('[data-gl-id="portugal-bica"]'); assert.match(await p.textContent(".glCard"), /Portugal/); await p.click(".glCard [data-libart]"); await p.waitForSelector("#sheet[open] .lbArt"); await p.keyboard.press("Escape");
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector(".glBox canvas")).touchAction), "pan-y pinch-zoom", "a swipe up still scrolls the page"); await p.goBack(); assert.equal(await p.evaluate(() => page), "learn"); await done(); }
for (const lang of ["pt", "nl"]) { const { page: p, done } = await open(lang, null, 320); await p.evaluate(() => show("learn")); await p.click('[data-topic="ch:world"]'); await p.waitForSelector(".gl[data-ready]"); await p.click('[data-gl-id="colombia"]');
  assert.doesNotMatch(await p.innerText("#topicCards"), /\b(Harvest|Read more|Next country|picked|Turn the|Where it|Bigger|All countries)\b/); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0); await done(); }
{ // audio: only voices on the device, whole chapters, pause goes on where it stopped, finished lessons get a tick
  const fake = local => { window.__said = []; window.__hold = false; const mk = (name, lang, localService) => ({ name, lang, localService, voiceURI: name, default: false }); class Ut { constructor(t) { this.text = t; } } let cur = null;
    const S = { getVoices: () => [mk("Cloud", "en-GB", false), ...(local ? [mk('Kate <img src=x onerror="window.hacked=1">', "en-GB", true), mk("Joana", "pt_PT", true), mk("Xander", "nl-NL", true)] : [])], speak(u) { __said.push([u.voice.name, u.text]); cur = u; if (!window.__hold) setTimeout(() => cur === u && u.onend({}), 0); }, cancel() { cur = null; }, addEventListener() {}, removeEventListener() {} };
    Object.defineProperty(window, "speechSynthesis", { value: S }); Object.defineProperty(window, "SpeechSynthesisUtterance", { value: Ut }); };
  { const { page: p, done } = await open("en", null, 390, [fake, true]); await p.evaluate(() => { __hold = true; return SCHOOL.open("craft:crema"); }); await p.click('[data-ls="go"]'); let s = await p.evaluate(() => [LISTEN.state(), __said, document.querySelectorAll(".isSaid").length]);
    assert.equal(s[0].on, true); assert.equal(s[1].length, 1); assert.match(s[1][0][0], /^Kate/); assert.match(s[1][0][1], /^Crema/); assert.equal(s[2], 1, "the words being read are marked"); assert.equal(await p.evaluate(() => window.hacked), undefined);
    await p.click('[data-ls="go"]'); assert.equal(await p.evaluate(() => LISTEN.state().on), false); await p.click('[data-ls="go"]'); assert.equal(await p.evaluate(() => LISTEN.state().at), 0); await p.keyboard.press("Escape"); assert.ok(await p.isVisible(".lsBar"), "it goes on when you leave the lesson");
    await p.evaluate(() => { __hold = false; }); await p.click('.lsBar [data-ls="bar"]'); await p.click('.lsBar [data-ls="bar"]'); await p.waitForFunction(() => !LISTEN.state()); assert.equal(await p.isVisible(".lsBar"), false); assert.equal(await p.evaluate(() => pathDone["l:crema"]), true);
    const said = (await p.evaluate(() => __said)).map(x => x[1]).join(" "); assert.doesNotMatch(said, /Go deeper|Sources|Got it/); assert.match(said, /Stir before you drink/);
    await p.evaluate(() => { __said = []; learnTopic = "ch:milk"; show("topic"); }); await p.click("[data-listen-ch]"); await p.waitForFunction(() => pathDone["l:milk-science"] && pathDone["l:latte-art-patterns"] && !LISTEN.state()); await done(); }
  { const { page: p, done } = await open("pt", null, 390, [fake, true]); await p.evaluate(() => { __hold = true; return SCHOOL.open("plant:cherry"); }); await p.click('[data-ls="whole"]'); await p.click('[data-ls="go"]'); assert.equal((await p.evaluate(() => __said))[0][0], "Joana"); assert.ok(await p.isVisible(".schDeep")); assert.doesNotMatch(await p.innerText(".lsBox"), /Listen|Pause|Whole/); await done(); }
  { const { page: p, done } = await open("en", null, 390, [fake, false]); await p.evaluate(() => SCHOOL.open("craft:crema")); await p.click('[data-ls="go"]'); await p.waitForSelector(".lsNo"); assert.equal((await p.evaluate(() => __said)).length, 0, "never a voice from the internet"); await done(); } }
assert.deepEqual(problems, []); await browser.close(); server.close(); console.log(`learn: ok (${lessons.length} lessons, ${LIB.origins.items.length} countries)`);

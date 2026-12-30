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
for (const [ref, it] of [...lessons, ...LIB.origins.items.map(o => ["origins:" + o.id, o])]) { assert.ok(it.src?.length, ref + ": sources"); for (const [n, u] of it.src) assert.ok(n && /^https:\/\//.test(u), `${ref}: source ${u}`); }

// ---------- the app
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(0, "127.0.0.1", r));
const URL0 = `http://127.0.0.1:${server.address().port}/index.html`, browser = await pw[process.env.E2E_BROWSER || "chromium"].launch(), problems = [];
async function open(lang, path, width = 390) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, serviceWorkers: "block", reducedMotion: "reduce" }), page = await ctx.newPage();
  page.on("pageerror", e => problems.push(e.message));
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
assert.deepEqual(problems, []); await browser.close(); server.close(); console.log(`learn: ok (${lessons.length} lessons, ${LIB.origins.items.length} countries)`);

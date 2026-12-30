// The guided parts of the home app (guided.js): the espresso shot in steps, the first questions, care reminders, journal search.
// Run: npm run test:guided   (nothing leaves this computer)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname;
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(8773, "127.0.0.1", r));
const browser = await pw[process.env.E2E_BROWSER || "chromium"].launch(), problems = [];
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\s/g, " ");
const D = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 16);
const shot = (id, o) => ({ id, at: D(20 - id), bean: "mine", style: "espresso", grinder: "encore", machine: "bambino", grind: "12", dose: 18, yield: 36, time: 26, temp: 93, taste: 0, strength: 0, ...o });
const SETUP = { grinder: "encore", machine: "bambino", drink: "espresso", dose: 18, done: true, mode: "pro", units: "C", lang: "en", langSet: true, ground: "whole" };
async function open({ setup = SETUP, shots = [] } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", reducedMotion: "reduce" }), page = await ctx.newPage();
  page.on("pageerror", e => problems.push(e.message)); await page.route("**/*.cloudfunctions.net/**", r => r.abort());
  await page.addInitScript(([s, sh]) => { window.__csp = []; document.addEventListener("securitypolicyviolation", e => __csp.push(e.blockedURI)); if (localStorage.getItem("tourDone")) return; localStorage.setItem("tourDone", "2");
    if (s) localStorage.setItem("setup", JSON.stringify(s)); if (sh.length) localStorage.setItem("shots", JSON.stringify(sh)); localStorage.setItem("beans", JSON.stringify([{ id: "mine", roaster: "", name: "My beans", roast: "medium", robusta: null, startTemp: 92 }])); }, [setup, shots]);
  await page.goto("http://127.0.0.1:8773/index.html"); await page.waitForFunction(() => window.cafeLabReady === true);
  return { p: page, done: async () => { problems.push(...await page.evaluate(() => __csp)); await ctx.close(); } };
}
{ // a shot in three steps
  const { p, done } = await open({ shots: [shot(1)] });
  assert.equal(await p.inputValue("#grind"), "12", "starts from your last settings");
  await p.click("[data-make]"); assert.equal(await p.isVisible("#time"), false, "taste comes after the shot"); assert.equal(await p.isVisible("#gsFields"), false);
  assert.match(await p.innerText("#gsSum"), /12[\s\S]*18 g[\s\S]*36 g/);
  await p.click("#gsEdit"); await p.fill("#dose", "18.5"); assert.match(await p.innerText("#gsSum"), /18\.5 g/);
  await p.click("#timerBtn"); await p.waitForTimeout(1300); assert.match(await p.innerText("#gsSec"), /^1\.\d s$/); assert.match(await p.innerText("#gsTip"), /weighs \d+ g/);
  await p.click("#timerBtn"); assert.equal(await p.isVisible("#saveBtn"), true); assert.equal(await p.inputValue("#time"), "1");
  await p.fill("#time", "27"); await p.click("#saveBtn"); await p.waitForTimeout(1300); assert.deepEqual(await p.evaluate(() => [shots.length, shots.at(-1).time, shots.at(-1).dose, page]), [2, 27, 18.5, "dial"]);
  await p.click('#subnav [data-k="log"]'); assert.equal(await p.isVisible("#saveBtn"), false, "the next shot starts at step 1"); assert.equal(await p.inputValue("#time"), "", "no made-up time");
  await p.click("#gsHave"); assert.equal(await p.isVisible("#time"), true);
  await p.click('#subnav [data-k="recipe"]'); assert.equal(await p.evaluate(() => page + sm + setup.mode), "recipeespressosimple");
  await p.click('#subnav [data-k="log"]'); assert.equal(await p.evaluate(() => page + setup.mode), "logpro"); await done();
}
{ // a style change must not leave a time nobody measured
  const { p, done } = await open({ shots: [shot(1)] }); await p.evaluate(() => show("log")); await p.click("#gsEdit"); await p.evaluate(() => { const s = document.getElementById("style"); s.value = [...s.options].find(o => o.value !== "espresso").value; s.dispatchEvent(new Event("change", { bubbles: true })); });
  assert.equal(await p.inputValue("#time"), ""); await done();
}
{ // the first time: two questions, once
  const { p, done } = await open({ setup: null }); await p.click('[data-a1="moka"]'); await p.click('[data-a2="pre"]');
  assert.deepEqual(await p.evaluate(() => [setup.usual, setup.ground, setup.machine, setupRev]), ["moka", "pre", "none", 0], "an account you sign in to later still wins"); assert.equal(await p.isVisible("#ask2"), false);
  await p.reload(); await p.waitForFunction(() => window.cafeLabReady === true); assert.equal(await p.isVisible("#ask2"), false); assert.equal(await p.isVisible("#methods"), true); await done();
  const b = await open({ setup: null }); await b.p.click('[data-a1="espresso"]'); await b.p.click('[data-a2="whole"]'); assert.equal(await b.p.evaluate(() => document.getElementById("setupDlg").open), true, "espresso with a grinder asks for the gear"); await b.done();
  const c = await open({ shots: [shot(1)] }); assert.equal(await c.p.isVisible("#ask2"), false, "people who already use the app are not asked"); await c.done();
}
{ // care reminders count days
  const day = 864e5, care = (c, more = {}) => open({ setup: { ...SETUP, care: c, ...more }, shots: [shot(1)] });
  let t = await care({ clean: { from: Date.now() - 6 * day }, descale: { from: Date.now() - 6 * day } }); assert.equal(await t.p.isVisible("#careDue"), false); await t.done();
  t = await care({ clean: { from: Date.now() - 8 * day }, descale: { from: Date.now() - 8 * day } }); assert.match(await t.p.innerText("#careDue"), /Clean the machine/); await t.p.click('#careDue [data-do="done"]'); assert.equal(await t.p.isVisible("#careDue"), false);
  await t.p.reload(); await t.p.waitForFunction(() => window.cafeLabReady === true); assert.equal(await t.p.isVisible("#careDue"), false); await t.done();
  t = await care({ clean: { at: Date.now() - 90 * day, every: 0 }, descale: { from: Date.now() } }); assert.equal(await t.p.isVisible("#careDue"), false, "switched off"); await t.done();
  t = await care({ clean: { at: Date.now() - 90 * day } }, { machine: "none" }); assert.equal(await t.p.isVisible("#careDue"), false, "no machine, no reminder"); await t.done();
  for (const bad of ["x", [], 7, { clean: 5, descale: { at: "<img src=x onerror=alert(1)>", every: "x", later: 1e300 } }, { constructor: {}, clean: { at: -1e308, from: {}, every: 1 } }]) { t = await care(bad); for (const k of ["brew", "you"]) await t.p.evaluate(k => { show(k); document.querySelectorAll("details").forEach(d => { d.open = true; }); }, k); assert.equal(await t.p.locator('img[src="x"]').count(), 0); await t.done(); }
}
{ // the journal search, plain words and hostile text; euro signs
  const { p, done } = await open({ shots: Array.from({ length: 9 }, (_, i) => shot(i + 1, i === 4 ? { style: "v60", yield: 250, time: 180, notes: "Peachy café" } : {})) });
  await p.evaluate(() => show("journal")); assert.match((await p.locator("#journal .jrow").first().innerText()).replace(/\s/g, " "), /18 g in, 36 g out · grind 12/);
  await p.fill("#jSearch", "peachy cafe"); assert.equal(await p.locator("#journal .jrow").count(), 1); await p.fill("#jSearch", "<img src=x>"); assert.equal(await p.locator("#journal .jrow").count(), 0); assert.equal(await p.locator('img[src="x"]').count(), 0);
  await p.evaluate(() => show("tools")); assert.match(await txt(p, "#tcCost"), /^€0\.22 per cup · 55 cups per bag · €12\.96 a month$/); await p.selectOption("#tcCur", "kr"); assert.match(await txt(p, "#tcCost"), /^0\.22 kr per cup/); await done();
  for (const cur of ["constructor", 7, "<b>"]) { const t = await open({ setup: { ...SETUP, cur } }); await t.p.evaluate(() => show("tools")); assert.match(await txt(t.p, "#tcCost"), /^€/); await t.done(); }
}
{ // beeps when the time is up, and a button to silence them
  const { p, done } = await open({ shots: [shot(1)] });
  await p.evaluate(() => { window.__b = []; const s = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (t) { __b.push(t); return s.call(this, t); }; });
  const beeps = () => p.evaluate(() => __b.splice(0).length), back = s => p.evaluate(s => { run.stepT0 -= s * 1000; }, s), wait = () => p.waitForTimeout(700);
  // every brewer with a timed step: the end of the last wait gives the three beeps twice, once
  for (const m of await p.evaluate(() => Object.keys(METHODS).filter(m => METHODS[m].steps(20, 300).some(s => s[2])))) {
    await p.evaluate(m => { stopRun(); pickMethod(m); }, m); await p.click("#startBrew"); await p.waitForFunction(() => !!run);
    const sec = await p.evaluate(() => { const i = run.steps.reduce((a, s, i) => s[2] ? i : a, -1); goStep(i); return run.steps[i][2]; });
    await wait(); assert.equal(await beeps(), 0, m + ": not before the time"); await back(sec - .3); await wait(); assert.equal(await beeps(), 6, m); await wait(); assert.equal(await beeps(), 0, m + ": only once");
  }
  // a short step in between gives one beep; going on by hand gives none; long after the time, none
  const v60 = async i => { await p.evaluate(() => { stopRun(); pickMethod("v60"); }); await p.click("#startBrew"); await p.waitForFunction(() => !!run); return p.evaluate(() => { const i = run.steps.findIndex(s => s[2]); goStep(i); return run.steps[i][2]; }); };
  let s = await v60(); await back(s - .2); await wait(); assert.equal(await beeps(), 1); await p.click("#gNext"); await wait(); assert.equal(await beeps(), 0);
  s = await v60(); await back(s + 8); await wait(); assert.equal(await beeps(), 0, "seen on the screen already");
  // silenced, also after a reload; switching it on again lets you hear it
  s = await v60(); await p.click("#guide [data-beep]"); assert.match(await txt(p, "#guide [data-beep]"), /off$/); await back(s - .2); await wait(); assert.equal(await beeps(), 0);
  await p.reload(); await p.waitForFunction(() => window.cafeLabReady === true); assert.equal(await p.evaluate(() => BEEP.on()), false);
  await p.evaluate(() => { window.__b = []; const s = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (t) { __b.push(t); return s.call(this, t); }; stopRun(); show("log"); });
  await p.click("#gsGo [data-beep]"); await p.waitForTimeout(300); assert.match(await txt(p, "#gsGo [data-beep]"), /on$/); assert.equal(await beeps(), 1);
  // the shot stopwatch
  await p.click("#timerBtn"); await p.waitForTimeout(300); assert.equal(await beeps(), 0); await p.evaluate(() => { timer.t0 -= 27400; }); await wait(); assert.equal(await beeps(), 6, "espresso: the middle of its target"); await p.click("#timerBtn"); await done();
}
for (const lang of ["pt", "nl"]) { // nothing new stays in English
  const EN = /\b(your settings|make it|start|tap start|already made|all details|remind|care|every|search|browse|type in|grind|in the cup|of coffee|currency|days ago|not ticked)\b/i;
  const snap = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${lang}-${n}.png`, fullPage: false }); };
  const { p, done } = await open({ setup: { ...SETUP, lang, care: { clean: { at: Date.now() - 30 * 864e5 }, descale: { from: Date.now() } } }, shots: Array.from({ length: 9 }, (_, i) => shot(i + 1)) });
  const see = async (k, sel) => { await p.evaluate(k => { show(k); document.querySelectorAll("main details").forEach(d => { if (d.id === "careBox") d.open = true; }); }, k); await p.waitForTimeout(80); if (process.env.SHOTS) await p.locator(sel).first().scrollIntoViewIfNeeded(); await snap(p, k); const t = await p.innerText(sel); assert.ok(!EN.test(t.replace(/\bstart\b/gi, lang === "nl" ? "" : "start")), `${lang} ${k}: ${t}`); };
  await see("brew", "#careDue"); await p.emulateMedia({ colorScheme: "dark" }); await see("log", "#shotForm"); await see("you", "#careBox"); await see("journal", "#journal"); assert.ok(!/search/i.test(await p.getAttribute("#jSearch", "placeholder"))); await p.evaluate(() => show("beans")); const bt = await p.innerText("#browseLib summary") + " / " + await p.innerText("#addBag"); assert.ok(!EN.test(bt), bt); await done();
  const t = await open({ setup: { lang, langSet: true } }); await snap(t.p, "ask"); assert.ok(!/brew with most|Skip/.test(await t.p.innerText("#ask2"))); await t.done();
}
assert.deepEqual(problems, []); await browser.close(); server.close(); console.log("guided: all good");

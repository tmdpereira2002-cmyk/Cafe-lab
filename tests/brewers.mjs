// Every screen for every brewer: drinks without a machine, fixes, bags, ratios, hostile saved data, translations.
// Run: npm run test:brewers   (nothing leaves this computer)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname;
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(8767, "127.0.0.1", r));
const browser = await pw[process.env.E2E_BROWSER || "chromium"].launch();
const problems = [];
const shot = (id, style, o) => ({ id, at: `2026-12-0${id}T09:00`, bean: "mine", style, grinder: "encore", machine: "none", grind: "15", dose: 15, yield: 250, time: 180, temp: 93, taste: 0, strength: 0, simple: true, cups: 1, ...o });
const SHOTS = [shot(1, "v60", { taste: -1 }), shot(2, "v60"), shot(3, "french"), shot(4, "moka", { dose: 18, yield: 185, temp: null })];
async function open({ lang = "en", setup = {}, bean = {}, shots = SHOTS } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", reducedMotion: "reduce" }), page = await ctx.newPage();
  await page.route("**/*.cloudfunctions.net/**", r => r.abort()); // never the live server
  page.on("pageerror", e => problems.push(e.message));
  await page.addInitScript(([s, b, sh]) => { window.__csp = []; document.addEventListener("securitypolicyviolation", e => __csp.push(e.blockedURI)); if (localStorage.getItem("setup")) return;
    localStorage.setItem("tourDone", "2"); localStorage.setItem("setup", JSON.stringify(s)); localStorage.setItem("shots", JSON.stringify(sh)); localStorage.setItem("beans", JSON.stringify([b])); },
  [{ grinder: "encore", machine: "none", usual: "v60", drink: "espresso", dose: 18, done: true, mode: "simple", units: "C", lang, langSet: true, ground: "whole", ...setup }, { id: "mine", roaster: "", name: "My beans", roast: "medium", robusta: null, startTemp: 92, ...bean }, shots]);
  await page.goto("http://127.0.0.1:8767/index.html"); await page.waitForFunction(() => window.cafeLabReady === true);
  return { page, done: async () => { problems.push(...await page.evaluate(() => __csp)); await ctx.close(); } };
}
{ // no espresso machine: drinks, fixes, ratios and bags all work
  const { page: p, done } = await open();
  await p.evaluate(() => show("drinks")); await p.click('#drinkKinds [data-dk="no"]'); assert.ok(await p.locator("#drinkCards .card").count() >= 10, "drinks without an espresso machine");
  assert.deepEqual(await p.evaluate(() => Object.keys(METHODS).filter(k => { troubleK = k; renderTrouble(); return !document.querySelectorAll("#trouble details").length; })), [], "every brewer has problems and fixes");
  assert.deepEqual(await p.evaluate(() => Object.keys(METHODS).filter(k => { setRatio(k); return !/\d g out/.test(document.getElementById("tcOut").textContent); })), [], "every brewer has a ratio");
  await p.evaluate(() => setRatio("v60")); assert.match(await p.textContent("#tcOut"), /250 g/);
  // the calculators share one coffee amount and one drink weight
  const calc = () => p.evaluate(() => ["#tcDose", "#tcCupDose", "#tcCafDose", '#eyTool [data-ey="dose"]', '#eyTool [data-ey="out"]', "#tcRatio"].map(q => document.querySelector(q).value).join());
  await p.evaluate(() => { show("tools"); setRatio("espresso"); }); assert.equal(await calc(), "18,18,18,18,36,2");
  await p.fill("#tcDose", "14"); assert.equal(await calc(), "14,14,14,14,28,2"); assert.match(await p.textContent("#tcCost"), /71 cups/);
  await p.fill("#tcCafDose", "20"); assert.equal(await calc(), "20,20,20,20,40,2"); await p.fill('#eyTool [data-ey="out"]', "50"); assert.equal(await calc(), "20,20,20,20,50,2.5");
  await p.evaluate(() => { const s = document.getElementById("tcBrewer"); s.value = "french"; s.dispatchEvent(new Event("change")); }); assert.equal(await calc(), "20,20,20,20,293,16.67", "the amount you typed stays"); await p.fill("#tcCupDose", ""); assert.equal(await calc(), ",,,,,16.67");
  await p.evaluate(() => show("beans")); await p.evaluate(() => { document.querySelector("#beanList details").open = true; }); assert.equal(await p.locator("[data-bagcup]").count(), 3, "one best cup per brewer");
  await p.click('[data-bagbrew="french"]'); assert.equal(await p.evaluate(() => page + sm + document.getElementById("sBean").value), "recipefrenchmine");
  await p.evaluate(() => openSetup()); await p.selectOption("#suDrink", "m:moka"); await p.evaluate(() => document.getElementById("setupForm").requestSubmit()); await p.reload(); await p.waitForFunction(() => window.cafeLabReady === true);
  assert.equal(await p.evaluate(() => [setup.usual, ...[...document.querySelectorAll("#methods .mtile")].slice(0, 2).map(b => b.dataset.m)].join()), "moka,espresso,moka", "the usual brewer is saved and comes right after espresso"); await done();
}
{ // an espresso app first: espresso leads every list and is the starting choice, also when the last cup was another brewer
  const { page: p, done } = await open({ setup: { machine: "custom", usual: undefined }, shots: [shot(1, "espresso", { simple: undefined, dose: 18, yield: 36, time: 27 }), shot(2, "v60"), shot(3, "moka", { dose: 18, yield: 185, temp: null })] });
  const r = await p.evaluate(() => { for (const k of ["drinks", "tools", "beans", "journal", "taste", "hist", "learn"]) show(k); document.querySelectorAll("#beanList details").forEach(d => { d.open = true; }); document.querySelector('#fixIt [data-learn="sour"]').click();
    const first = q => document.querySelector(q).textContent, on = q => document.querySelector(q + '[aria-pressed="true"]').textContent;
    return [document.querySelector("#methods .mtile b").textContent, first("#drinkShelf .card b, #drinkShelf .card h3"), first("#tcBrewer option"), document.getElementById("tcBrewer").value, on("#troubleK .kchip"), first("#jKinds [data-jk]:not([data-jk=all])"), first(".fixBox .kchip"), on(".fixBox .kchip"), first("[data-bagcup] b"), first("[data-bagbrew]"), document.getElementById("chStyle").value]; });
  assert.deepEqual([...new Set(r.map(x => x.toLowerCase()))], ["espresso"], r.join()); await done();
}
for (const usual of ["constructor", "__proto__", 7, { x: 1 }, `"><img src=x onerror="window.__pwned=1">`]) { // damaged or hostile saved data
  const X = `"><img src=x onerror="window.__pwned=1">`, { page: p, done } = await open({ setup: { usual }, bean: { name: X }, shots: [...SHOTS, shot(5, "constructor"), shot(6, X, { grind: X }), shot(7, "v60", { grind: X, dose: X })] });
  for (const k of ["brew", "drinks", "tools", "beans", "journal", "hist", "learn", "taste", "you"]) await p.evaluate(k => { show(k); document.querySelectorAll("details").forEach(d => { d.open = true; }); }, k);
  await p.evaluate(() => openSetup()); await p.waitForTimeout(150);
  assert.equal(await p.evaluate(() => window.__pwned || document.querySelectorAll('img[src="x"]').length), 0, "saved text never runs"); await done();
}
for (const lang of ["pt", "nl"]) { // every new text has a translation, also the ones added while the app runs
  const { page: p, done } = await open({ lang });
  assert.deepEqual(await p.evaluate(() => { const out = []; for (const d of [...MORE_DRINKS]) for (const t of [d.sub, ...d.amt, ...d.steps, ...d.L.map(l => l[0])]) if (/[a-z]{3}/i.test(t) && trText(t) == null && !/^(espresso|cold brew)$/i.test(t)) out.push(t); return out; }), []);
  await p.evaluate(() => { show("learn"); document.querySelector('#fixIt [data-fix="weak"]').click(); }); await p.waitForTimeout(100);
  assert.doesNotMatch(await p.innerText("#sheet"), /\b(your|the|with)\b/i); await done();
}
for (const lang of ["en", "pt", "nl"]) { // the capsule guide opens from Brew and Learn, every capsule gives sensible numbers, all texts are translated
  const { page: p, done } = await open({ lang });
  await p.evaluate(() => show("brew")); if (lang !== "en") assert.doesNotMatch(await p.innerText("#capLink"), /better|know when/i); await p.click("#capLink");
  const n = await p.locator("[data-cap]").count(); assert.equal(n, 7);
  for (let i = 0; i < n; i++) { await p.click(`[data-cap="${i}"]`); assert.equal(await p.locator('[data-cap][aria-pressed="true"]').count(), 1);
    if (i < n - 1) { const [g, full, stop] = (await p.locator(".capOut dd").allTextContents()).map(t => parseFloat(t.replace(",", "."))); assert.ok(g >= 5 && g <= 13 && stop < full && stop / full >= .7 && stop / full <= .8, `${g} ${full} ${stop}`); }
    if (lang !== "en") { await p.waitForTimeout(60); assert.doesNotMatch(await p.innerText("#sheet"), /\b(the|your|with|coffee|stop at)\b/i); } }
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && $("sheet").scrollWidth <= $("sheet").clientWidth), "no sideways scrolling");
  await p.click("#closeSheet"); await p.evaluate(() => show("learn")); await p.fill("#learnSearch", "nespresso"); assert.ok(await p.locator("#learnCards .lrow").count() >= 1, "found in Learn"); await done();
}
assert.deepEqual(problems, []); await browser.close(); server.close(); console.log("brewers: all good");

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
  const n = await p.locator("[data-cap]").count(); assert.equal(n, 8);
  for (let i = 0; i < n; i++) { await p.click(`[data-cap="${i}"]`); assert.equal(await p.locator('[data-cap][aria-pressed="true"]').count(), 1);
    if (i < n - 2) { const [g, full, stop] = (await p.locator(".capOut dd").allTextContents()).map(t => parseFloat(t.replace(",", "."))); assert.ok(g >= 5 && g <= 13 && stop < full && stop / full >= .7 && stop / full <= .8, `${g} ${full} ${stop}`); }
    if (lang !== "en") { await p.waitForTimeout(60); assert.doesNotMatch(await p.innerText("#sheet"), /\b(the|your|with|coffee|stop at)\b/i); } }
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && $("sheet").scrollWidth <= $("sheet").clientWidth), "no sideways scrolling");
  await p.click("#closeSheet"); await p.evaluate(() => show("learn")); await p.fill("#learnSearch", "nespresso"); assert.ok(await p.locator("#learnCards .lrow").count() >= 1, "found in Learn"); await done();
}
{ // the Brew page: espresso, moka and filter first, the usual brewer right after espresso, the rarer ones one tap away in two groups
  const { page: p, done } = await open({ setup: { usual: "nel" } });
  const names = () => p.locator("#methods [data-m]").evaluateAll(b => b.map(x => x.dataset.m));
  assert.equal(await p.evaluate(() => Object.keys(METHODS).join()), await p.evaluate(() => METHOD_ORDER.join()), "one order for every list");
  await p.evaluate(() => { setup.usual = "espresso"; show("brew"); renderMethods(); }); assert.deepEqual(await names(), ["espresso", "moka", "drip", "v60", "french", "cold", "aeropress"]);
  await p.evaluate(() => { setup.usual = "nel"; renderMethods(); }); assert.deepEqual((await names()).slice(0, 3), ["espresso", "nel", "moka"], "a rare brewer that is your usual one stays on top");
  await p.click("#moreWorld"); const all = await names(); assert.equal(new Set(all).size, all.length); assert.equal(all.length, await p.evaluate(() => Object.keys(METHODS).length), "every brewer is there");
  assert.deepEqual(await p.locator("#methods h3").allTextContents(), ["More brewers", "Around the world"]); assert.ok(await p.evaluate(() => [...document.querySelectorAll("#methods [data-m] svg")].every(s => s.children.length) && document.querySelectorAll("#methods [data-m] svg").length === Object.keys(METHODS).length), "every brewer has a picture"); await done();
}
await Promise.all(["en", "pt", "nl"].map(async lang => { // every recipe, at its smallest and largest size: safe numbers, whole texts, all translated
  const { page: p, done } = await open({ lang });
  const bad = await p.evaluate(async lang => { const out = [], wait = () => new Promise(r => setTimeout(r, 25));
    for (const k of Object.keys(METHODS).filter(k => k !== "espresso")) for (const model of k === "switch" ? ["half", "full"] : [null]) { if (model) { setup.simple.switch = { ...mset("switch"), model }; } 
      for (const cups of [1, METHODS[k].max || 1]) { setup.simple[k] = { ...mset(k), cups }; pickMethod(k); document.querySelectorAll("#recipe details").forEach(d => { d.open = true; }); await wait(); const t = document.getElementById("recipe").innerText;
        if (t.length < 200) out.push(`${k}: empty`); if (/undefined|NaN|\[object|\{\}/.test(t)) out.push(`${k} ${cups}: ${t.match(/.{0,30}(undefined|NaN|\[object|\{\}).{0,20}/)[0]}`);
        if (lang !== "en") for (const l of t.split("\n")) if (/\b(the|your|with|about|water and|hours|then|until|pour)\b/i.test(l)) out.push(`${k}: ${l.slice(0, 90)}`); } }
    // every step in grams and in spoons, and the advice after every kind of cup
    const lines = new Set(), box = document.createElement("div"); document.getElementById("recipe").after(box);
    for (const k of Object.keys(METHODS).filter(k => k !== "espresso")) { pickMethod(k);
      for (const model of k === "switch" ? ["half", "full"] : [null]) { if (model) setup.simple.switch = { ...mset("switch"), model };
        for (const u of ["scale", "tbsp", "tsp"]) { setMeasure(u); for (const s of brewSteps(k)) { if (!s[0] || !s[1]) out.push(`${k}: empty step`); lines.add(s[0]); lines.add(s[1]); } } setMeasure("scale"); }
      const { c, w } = amounts(k); for (const taste of [-1, -.5, 0, .5, 1]) for (const strength of [-1, 0, 1]) for (const grind of ["15", "pre-ground"]) {
        const x = dialNext(k, { id: 1, simple: true, style: METHODS[k].style, grinder: "encore", dose: c, yield: w, time: 180, temp: tempOf(k), taste, strength, grind, gsize: "medium", cups: 1 }); for (const t of [...x.heads, x.why, ...x.tips]) if (t) lines.add(t); } }
    box.innerHTML = [...lines].map(t => `<p>${escH(t)}</p>`).join(""); await new Promise(r => setTimeout(r, 300));
    for (const [i, e] of [...box.children].entries()) { const t = e.textContent; if (/undefined|NaN|\{\}/.test(t)) out.push(t); if (lang !== "en" && ((t === [...lines][i] && t !== "Bloom") || /\b(the|your|with|about|then|until|pour|use|it)\b/i.test(t))) out.push(`${[...lines][i]} | ${t}`); } box.remove();
    return [...new Set(out)]; }, lang);
  assert.deepEqual(bad, [], lang); await done();
}));
{ // rate a cup of every newer brewer by hand: it is saved, it can be opened again, and the next cup changes
  const { page: p, done } = await open({ shots: [] });
  for (const k of ["chemex", "percolator", "switch", "kalita", "siphon", "cowboy", "napoletana", "nel", "kyoto"]) {
    await p.evaluate(k => { pickMethod(k); document.getElementById("logBrew").click(); }, k);
    if (k === "kyoto") assert.equal(await p.inputValue('[data-rf="hrs"]'), "5");
    await p.click('#rate [data-q="taste"] [data-v="1"]'); await p.click('#rate [data-q="strength"] [data-v="0"]'); await p.click("#saveRate");
    assert.ok((await p.textContent("#tip")).length > 60, `${k}: a tip after rating`);
    const s = await p.evaluate(() => shots.at(-1)); assert.equal(s.style, await p.evaluate(k => METHODS[k].style, k)); if (k === "kyoto") assert.equal(s.time, 18000);
  }
  const n = await p.evaluate(() => { saveSetup(); return shots.length; }); assert.equal(n, 9); await p.reload(); await p.waitForFunction(() => window.cafeLabReady === true); assert.equal(await p.evaluate(() => shots.length), n, "kept after a reload");
  await p.evaluate(() => show("journal")); const j = await p.innerText("#journal"); for (const w of ["Chemex", "Percolator", "Siphon", "Cowboy"]) assert.ok(j.includes(w), `${w} is in the journal`); assert.doesNotMatch(j, /undefined|NaN/); await done();
}
assert.deepEqual(problems, []); await browser.close(); server.close(); console.log("brewers: all good");

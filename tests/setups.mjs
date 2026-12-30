// Several setups that switch by themselves (setups.js), and the pour-over brewers with their dial-in (pourover.js).
// Run: npm run test:setups   (nothing leaves this computer)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname;
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(8779, "127.0.0.1", r));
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
  await page.goto("http://127.0.0.1:8779/index.html"); await page.waitForFunction(() => window.cafeLabReady === true);
  return { p: page, done: async () => { problems.push(...await page.evaluate(() => __csp)); await ctx.close(); } };
}
const now = p => p.evaluate(() => [setup.grinder, (setup.kits || []).find(k => k.id === setup.kit)?.m || ""].join());
const pour = (id, o) => shot(id, { style: "v60", simple: true, cups: 1, grinder: "comandante", grind: "24", dose: 15, yield: 250, time: 180, model: "v60", ...o });
const reload = async p => { await p.reload(); await p.waitForFunction(() => window.cafeLabReady === true); };
async function add(p, { m, model, grinder, name = "" }) { await p.evaluate(() => show("you")); await p.click("#kitList [data-kitnew]"); await p.selectOption("#kitM", m); if (model) await p.selectOption("#kitModel", model); await p.fill("#kitName", name);
  await p.evaluate(g => { const s = document.getElementById("suGrinder"); s.value = g; s.dispatchEvent(new Event("change", { bubbles: true })); }, grinder); await p.click('#setupForm button[type="submit"]'); }
const snap = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); };
{ // espresso with one grinder, a pour-over with another: tapping a brewer is enough
  const { p, done } = await open({ shots: [shot(1, { grind: "11" })] });
  await p.evaluate(() => show("you")); assert.equal(await p.isVisible("#setupBtn"), true); await p.click("#kitList [data-kitnew]"); assert.equal(await p.isVisible("#suMachine + *, .suM .pkBtn"), false, "no machine for a pour-over"); await snap(p, "new"); await p.click("#closeSetup");
  await add(p, { m: "v60", model: "bloom", grinder: "comandante" });
  assert.deepEqual(await p.evaluate(() => setup.kits.map(k => [k.m, k.grinder, k.machine, k.model || ""].join())), ["espresso,encore,bambino,", "v60,comandante,bambino,bloom"]);
  assert.equal(await p.locator("#kitList [data-kitedit]").count(), 2); assert.equal(await p.isVisible("#setupBtn"), false); await snap(p, "you");
  await p.evaluate(() => show("brew")); assert.equal(await p.locator("#kitStrip [data-kit]").count(), 2); await snap(p, "brew");
  await p.evaluate(() => pickMethod("espresso")); assert.equal(await now(p), "encore,espresso");
  await p.evaluate(() => pickMethod("v60")); assert.equal(await now(p), "comandante,v60"); assert.match(await txt(p, "#recipe"), /Comandante/); assert.match(await txt(p, "#recipe"), /96 °C/); await snap(p, "recipe");
  await p.locator("#pourHelp summary").click(); await p.locator("#pourHelp").scrollIntoViewIfNeeded(); await snap(p, "help");
  assert.deepEqual(await p.evaluate(() => brewSteps("v60").map(s => s[2])), [0, 0, 0, 45, 25, 25, 40], "the Bloom's own steps");
  await p.evaluate(() => show("dial")); assert.equal(await now(p), "encore,espresso"); assert.equal(await p.inputValue("#grind"), "11", "the espresso grind is still there");
  await p.evaluate(() => { document.getElementById("grind").value = "10"; }); await p.evaluate(() => { pickMethod("v60"); show("log"); }); assert.equal(await p.inputValue("#grind"), "10");
  // a cup is saved with its own grinder and brewer
  await p.evaluate(() => { pickMethod("v60"); startRate(130); }); await p.click('[data-q="taste"] [data-v="-1"]'); await p.click('[data-q="strength"] [data-v="0"]'); await p.click("#saveRate");
  assert.deepEqual(await p.evaluate(() => { const s = shots.at(-1); return [s.grinder, s.model, s.style]; }), ["comandante", "bloom", "v60"]);
  // a pour-over still running, and a look at espresso in between
  await p.evaluate(() => { pickMethod("v60"); return startGuide(); }); await p.evaluate(() => pickMethod("espresso")); assert.equal(await now(p), "encore,espresso"); await p.evaluate(() => backToRun()); assert.equal(await now(p), "comandante,v60"); await p.evaluate(() => stopRun());
  // a brewer without a setup keeps the setups as they are
  await p.evaluate(() => pickMethod("french")); assert.equal(await now(p), "comandante,"); await p.click('[data-ground="pre"]'); assert.deepEqual(await p.evaluate(() => setup.kits.map(k => k.ground)), ["whole", "whole"]);
  await p.evaluate(() => pickMethod("v60")); assert.equal(await p.evaluate(() => setup.ground), "whole");
  await reload(p); assert.equal(await now(p), "encore,espresso", "espresso first when the app opens"); assert.equal(await p.inputValue("#time"), ""); 
  // another device changed something while the pour-over is open here
  await p.evaluate(() => { pickMethod("v60"); const r = JSON.parse(JSON.stringify(setup)); r.kit = r.kits[0].id; r.grinder = "encore"; if (mergeIn({ setup: r, setupRev: Date.now() + 9999, shots: [], beans: [] })) rerender(); }); assert.equal(await now(p), "comandante,v60");
  // change, remove, undo
  await p.evaluate(() => show("you")); await p.click('#kitList [data-kitedit] >> nth=1'); await p.fill("#kitName", "<img src=x onerror=1>"); await p.click('#setupForm button[type="submit"]'); assert.equal(await p.locator('img[src="x"]').count(), 0); assert.match(await p.innerText("#kitList"), /img src=x/);
  await p.click('#kitList [data-kitedit] >> nth=1'); await p.click("#kitDel"); assert.equal(await p.evaluate(() => setup.kits.length), 1); assert.equal(await now(p), "encore,espresso"); await p.click("#undoBtn"); assert.equal(await p.evaluate(() => setup.kits.length), 2);
  await done();
}
{ // two setups with the same brewer keep their own recipe
  const { p, done } = await open({ shots: [shot(1)] }); await add(p, { m: "v60", model: "v60", grinder: "comandante", name: "Home" }); await p.evaluate(() => { pickMethod("v60"); setGrind("v60", "22"); setOwn("v60", 1, 20, 320); saveSetup(); });
  await add(p, { m: "v60", model: "v60", grinder: "k6", name: "Travel" }); await p.evaluate(() => pickMethod("v60")); assert.equal(await now(p), "k6,v60"); assert.notEqual(await p.evaluate(() => amounts("v60").c), 20);
  await p.click('#recipe [data-kit] >> nth=0'); assert.deepEqual(await p.evaluate(() => [setup.grinder, amounts("v60").c, amounts("v60").w, grindNow("v60")]), ["comandante", 20, 320, "22"]);
  await p.click('#recipe [data-kit] >> nth=1'); assert.equal(await p.evaluate(() => setup.grinder + (amounts("v60").c === 20)), "k6false"); await p.click('#recipe [data-kit] >> nth=0'); assert.equal(await p.evaluate(() => amounts("v60").w), 320); await done();
}
{ // a wrong number in the window changes nothing
  const { p, done } = await open({ shots: [shot(1)] }); await p.evaluate(() => show("you")); await p.click("#kitList [data-kitnew]"); await p.evaluate(() => { const s = document.getElementById("suGrinder"); s.value = "custom"; s.dispatchEvent(new Event("change", { bubbles: true })); }); await p.fill("#cgMin", "9"); await p.fill("#cgMax", "2"); await p.click('#setupForm button[type="submit"]');
  assert.deepEqual(await p.evaluate(() => [(setup.kits || []).length, setup.grinder, document.getElementById("setupDlg").open]), [0, "encore", true]); await p.fill("#cgMax", "40"); await p.click('#setupForm button[type="submit"]'); assert.equal(await p.evaluate(() => setup.kits.length), 2); await done();
}
{ // pour-over advice listens to the clock as well
  const { p, done } = await open({ shots: [shot(1)] }), next = o => p.evaluate(s => { const x = dialNext("v60", s); return x.heads.join() + " | " + x.tips.join(" "); }, pour(9, o));
  assert.match(await next({ taste: -1, time: 110 }), /^Grind at .*ran through fast/); assert.match(await next({ taste: 1, time: 300 }), /^Grind at .*ran slowly/);
  assert.match(await next({ taste: -1, time: 300 }), /^Use water at 95.*in small circles/); assert.match(await next({ taste: 1, time: 100 }), /^Use water at 91.*not on the paper/);
  assert.doesNotMatch(await next({ taste: -1, time: 130, model: "bloom" }), /fast|slowly/, "2:10 is normal for a Bloom"); assert.match(await next({ taste: 0, time: 300 }), /^Keep everything/);
  const g = await p.evaluate(() => { setup.grinder = "comandante"; mset("v60").model = "v60"; const a = +startGrind("v60").v; mset("v60").model = "bloom"; return [a, +startGrind("v60").v]; }); assert.ok(g[1] < g[0], "a Bloom starts finer: " + g); await done();
}
for (const [kits, kit] of [["x", 1], [[null, 5, { id: "__proto__", m: "v60" }, { id: "k1", m: "constructor" }, { id: "k2", m: "v60", grinder: "constructor", machine: {}, rec: "x", name: { a: 1 }, at: "z", model: "toString" }, { id: "k2", m: "v60" }, { id: "k3", m: "espresso", rec: { own: 7, off: "x", cups: "y" }, eg: "<b>" }, { id: "k4", m: "v60", rec: [] }], "k2"], [{ length: 3 }, "constructor"]]) { // damaged or hostile data
  const { p, done } = await open({ setup: { ...SETUP, kits, kit }, shots: [shot(1)] }); for (const k of ["you", "brew", "log", "dial", "hist"]) await p.evaluate(k => show(k), k); for (const m of ["v60", "espresso", "french", "v60"]) await p.evaluate(m => pickMethod(m), m); await p.evaluate(() => { document.querySelectorAll("[data-kit]").forEach(b => b.click()); }); await reload(p); await done();
}
{ // looking at the coffee in spoons and going back never changes the grams, for every brewer
  const { p, done } = await open(); const keys = await p.evaluate(() => Object.keys(METHODS)), see = () => p.evaluate(() => [amounts(sm).c, amounts(sm).w, cups]);
  for (const k of keys) { await p.evaluate(k => pickMethod(k), k);
    for (const g of [null, "14", "16.3"]) { if (g) { await p.fill("#amtC", g); await p.locator("#amtC").blur(); } const before = await see(); if (g) assert.equal(before[0], +g);
      for (const u of ["tsp", "tbsp", "tsp", "scale"]) await p.click(`[data-msr=${u}]`);
      assert.deepEqual(await see(), before, `${k} ${g}`); assert.equal(await p.inputValue("#amtC"), String(before[0])); } }
  await p.evaluate(() => pickMethod("moka")); await p.fill("#amtC", "14"); await p.locator("#amtC").blur(); await p.click("[data-msr=tbsp]"); assert.equal(await p.textContent("#amtC"), "3"); await reload(p); await p.evaluate(() => pickMethod("moka")); await p.click("[data-msr=scale]"); assert.equal(await p.inputValue("#amtC"), "14", "also after a restart");
  // changing only the water in spoons leaves the coffee alone, and the water is what was typed
  for (const k of ["v60", "moka"]) { await p.evaluate(k => pickMethod(k), k); await p.fill("#amtC", "14"); await p.locator("#amtC").blur(); await p.click("[data-msr=tbsp]"); const w = (await see())[1]; await p.click("[data-amt=w][data-dir='1']"); assert.equal((await see())[1], w + (w <= 80 ? 1 : 5)); await p.click("[data-msr=scale]"); assert.equal((await see())[0], 14, k); }
  // a real change in spoons does count
  await p.evaluate(() => pickMethod("moka")); await p.click("[data-msr=tbsp]"); await p.click("[data-amt=c][data-dir='1']"); await p.click("[data-msr=scale]"); assert.equal((await see())[0], 17.5); await done();
}
for (const lang of ["pt", "nl"]) { // nothing new stays in English
  const { p, done } = await open({ setup: { ...SETUP, lang }, shots: [shot(1)] }), EN = /\b(your setups|add a setup|another grinder|new setup|pick the|optional|remove this|how to dial|brew it|let it cool|grind finer|change one|the first small|sources|your pour|holds about|stir it)\b/i, ok = async (sel, n) => { await p.waitForTimeout(60); await snap(p, `${lang}-${n}`); const t = await p.innerText(sel); assert.ok(!EN.test(t), `${lang} ${n}: ${EN.exec(t)}`); };
  await p.evaluate(() => show("you")); await ok("#kitList", "first"); await p.click("#kitList [data-kitnew]"); await ok("#setupForm", "new"); await p.click("#closeSetup"); await add(p, { m: "v60", model: "bloom", grinder: "comandante" }); await ok("#kitList", "you"); await p.click('#kitList [data-kitedit] >> nth=1'); await ok("#suKit", "edit"); assert.ok(!/Remove this/.test(await p.innerText("#kitDel"))); await p.click("#closeSetup");
  await p.emulateMedia({ colorScheme: "dark" }); await p.evaluate(() => { pickMethod("v60"); document.getElementById("pourHelp").open = true; }); await ok("#recipe", "recipe"); const left = await p.evaluate(() => brewSteps("v60").flatMap(s => [s[0], s[1]]).filter(t => trText(t) == null && t !== "Bloom")); assert.deepEqual(left, []); await done();
}
assert.deepEqual(problems, []); await browser.close(); server.close(); console.log("setups: all good");

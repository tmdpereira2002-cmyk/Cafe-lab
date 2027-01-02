// Things that once made the app feel stuck or jumpy, on a phone-sized touch screen.
// Run: npm run test:glitches   (nothing leaves this computer)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname;
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(8768, "127.0.0.1", r));
const KIND = process.env.E2E_BROWSER || "chromium", browser = await pw[KIND].launch(KIND === "chromium" ? { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } : {});
const problems = [];
async function open(setup = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: "block", reducedMotion: "reduce" }), page = await ctx.newPage();
  page.on("pageerror", e => problems.push(e.message));
  await page.route("**/*.cloudfunctions.net/**", r => r.abort()); // never the live server
  await page.addInitScript(s => { if (localStorage.getItem("setup")) return; localStorage.setItem("tourDone", "2"); localStorage.setItem("setup", JSON.stringify(s)); localStorage.setItem("beans", JSON.stringify([{ id: "mine", roaster: "", name: "My beans", roast: "medium", robusta: null, startTemp: 92 }])); },
    { grinder: "encore", machine: "bambino", drink: "espresso", dose: 18, done: true, mode: "simple", units: "C", lang: "en", langSet: true, ground: "whole", ...setup });
  await page.goto("http://127.0.0.1:8768/index.html"); await page.waitForFunction(() => window.cafeLabReady === true);
  return { p: page, done: () => ctx.close() };
}
// with no window open, the page must scroll again
async function free(p, what) {
  await p.waitForFunction(() => !document.querySelector("dialog[open]")); await p.waitForTimeout(100);
  const r = await p.evaluate(() => { scrollTo({ top: 0, behavior: "instant" }); scrollTo({ top: 150, behavior: "instant" }); return { y: scrollY === Math.min(150, Math.floor(document.documentElement.scrollHeight - innerHeight)) && scrollY > 40 ? 150 : scrollY, body: document.body.style.position, html: document.documentElement.style.overflow }; });
  assert.deepEqual(r, { y: 150, body: "", html: "" }, `the page is stuck after: ${what}`);
}
const WAYS = { "the back button": p => p.evaluate(() => history.back()), Escape: p => p.keyboard.press("Escape"), "closed by the browser": p => p.evaluate(() => [...document.querySelectorAll("dialog[open]")].pop().close()) };

for (const [way, close] of Object.entries(WAYS)) { // every kind of window, every way to close it
  const { p, done } = await open();
  await p.evaluate(() => { show("brew"); show("tools"); }); await p.tap("#toolRatio .pkBtn"); await p.waitForSelector("dialog.pkWrap[open]"); await close(p); await free(p, `a choice list, ${way}`);
  assert.equal(await p.locator(".pkWrap").count(), 0, "nothing of the list is left behind");
  await p.evaluate(() => show("drinks")); await p.locator("#drinkCards .card").first().tap(); await p.waitForSelector("#sheet[open]"); await close(p); await free(p, `a drink, ${way}`);
  await p.evaluate(() => { show("beans"); openSetup(); }); await p.locator("#setupDlg .pkBtn").first().tap(); await p.waitForSelector("dialog.pkWrap[open]"); await close(p); await p.waitForFunction(() => !document.querySelector(".pkWrap"));
  assert.equal(await p.evaluate(() => document.getElementById("setupDlg").open), true, `only the list on top closes, ${way}`); await close(p); await free(p, `setup, ${way}`);
  if (KIND === "chromium") { await p.evaluate(() => show("beans")); await p.tap("#fcPhoto"); await p.waitForSelector("#camShot:enabled"); await close(p); await free(p, `the camera, ${way}`); }
  await done();
}
{ // adding and changing bags keeps your place
  const { p, done } = await open(), lib = () => p.evaluate(() => ({ open: document.querySelectorAll("#libBrowse details[open]").length, top: Math.round(document.getElementById("libBrowse").getBoundingClientRect().top) }));
  await p.evaluate(() => { show("beans"); document.getElementById("browseLib").open = document.getElementById("addBag").open = true; const d = document.querySelectorAll("#libBrowse details"); d[4].open = d[5].open = true; document.getElementById("libBrowse").scrollIntoView({ behavior: "instant" }); });
  const before = await lib(); assert.equal(before.open, 2); await p.evaluate(() => document.querySelector("#libBrowse details[open] [data-lib]:enabled").click()); await p.waitForTimeout(150); const after = await lib(); assert.equal(after.open, 2); if (KIND === "chromium") assert.ok(Math.abs(after.top - before.top) < 5, "adding a bag keeps the library where it was");
  await p.evaluate(() => { document.querySelector("#beanList details").open = true; const d = document.querySelector("[data-rd]"); d.value = "2026-12-01"; d.dispatchEvent(new Event("change", { bubbles: true })); }); assert.equal(await p.evaluate(() => document.querySelector("#beanList details").open), true, "a bag stays open after a change");
  const n = await p.evaluate(() => beans.length); await p.fill("#nbName", "Twice"); await p.fill("#nbRoaster", "Example"); await p.evaluate(() => { const b = document.getElementById("addBean"); b.click(); b.click(); });
  assert.equal(await p.evaluate(() => beans.length), n + 1, "a double tap adds one bag"); assert.equal(await p.inputValue("#nbRoaster"), "", "the next bag starts empty");
  await p.fill("#fcQ", "<img src=x>"); assert.equal(await p.locator("#fcOut img").count(), 0, "a search is shown as plain text"); await done();
}
{ // a double tap saves one shot
  const { p, done } = await open({ mode: "pro" });
  assert.equal(await p.evaluate(() => { show("log"); const n = shots.length, $ = id => document.getElementById(id); $("grind").value = "10"; $("dose").value = 18; $("time").value = 28; $("yield").value = 36; $("saveBtn").click(); $("saveBtn").click(); return shots.length - n; }), 1); await done();
}
{ // a running timer goes on after Android closed the app or the page reloaded
  const { p, done } = await open(), again = async (change = () => {}) => { await p.evaluate(change); await p.reload(); await p.waitForFunction(() => window.cafeLabReady === true); };
  await p.evaluate(() => { pickMethod("french"); cups = 2; renderRecipe(); }); await p.tap("#startBrew"); await p.waitForSelector("#gNext");
  while (!(await p.evaluate(() => run.steps[run.i][2]))) await p.tap("#gNext"); const was = await p.evaluate(() => ({ i: run.i, n: run.cups, t0: run.t0, b0: run.b0 }));
  await again(); assert.equal(await p.isVisible("#runBar"), true, "the bar leads back to the brew"); assert.deepEqual(await p.evaluate(() => ({ i: run.i, n: run.cups, t0: run.t0, b0: run.b0 })), was);
  await p.tap("#runBar"); assert.equal(await p.isVisible("#gLeft"), true); assert.equal(await p.evaluate(() => page + sm + cups), "recipefrench2");
  await again(() => { const r = JSON.parse(localStorage.brewRun); r.stepT0 -= 3e6; r.t0 -= 3e6; localStorage.brewRun = JSON.stringify(r); }); assert.ok(await p.evaluate(() => run.i) > was.i, "steps that ran out meanwhile are skipped");
  await p.tap("#runBar"); await p.tap("#gStop"); await again(); assert.equal(await p.evaluate(() => !run && localStorage.getItem("brewRun")), null, "a stopped brew stays stopped");
  for (const bad of ["{", "null", "[]", "5", '{"m":"constructor"}', '{"m":"french","cups":1,"i":"x","t0":1,"stepT0":1,"n":5}', '{"m":"french","cups":1e9,"i":0,"t0":1,"stepT0":1,"n":5}', '{"m":"french","cups":1,"i":0,"t0":1000,"stepT0":1000,"n":' + await p.evaluate(() => brewSteps("french").length) + "}"]) {
    await p.evaluate(b => localStorage.setItem("brewRun", b), bad); await again(); assert.equal(await p.evaluate(() => !!run), false, `damaged or old: ${bad}`); }
  await done();
}
{ // a swipe always moves the page: no list inside a page scrolls by itself, and every step of adding a coffee can be swiped
  const { p, done } = await open(), traps = () => p.evaluate(() => [...document.querySelectorAll("main *")].filter(e => e.checkVisibility() && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4).map(e => e.id || e.className));
  for (const k of ["brew", "drinks", "tools", "beans", "journal", "hist", "learn", "taste", "know", "you", "log", "dial"]) { await p.evaluate(k => { show(k); if (k === "beans") document.getElementById("addBag").hidden = false; document.querySelectorAll("main details").forEach(d => { d.open = d.checkVisibility(); }); }, k); await p.waitForTimeout(60); assert.deepEqual(await traps(), [], `a list catches the swipe on ${k}`); }
  if (KIND === "chromium") { const cdp = await p.context().newCDPSession(p), at = () => p.evaluate(() => scrollY);
    const swipe = async (what, y = 420) => { await p.waitForTimeout(250); const mv = async d => { const a = await at(), t = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints }); await t("touchStart", [{ x: 195, y }]); for (let i = 1; i <= 5; i++) await t("touchMove", [{ x: 195, y: y + d * 40 * i }]); await t("touchEnd", []); await p.waitForTimeout(150); return Math.abs(await at() - a); }; assert.ok(await mv(-1) > 40 || await mv(1) > 40, `a swipe does nothing: ${what}`); };
    await p.reload(); await p.waitForFunction(() => window.cafeLabReady === true); await p.tap('nav [data-g="beans"]'); await p.tap("#fcPhoto"); await p.waitForSelector("#camShot:enabled"); await p.tap("#camClose"); await swipe("after the camera");
    await p.fill("#fcQ", "lavazza rossa"); await swipe("coffee found"); await p.locator("[data-fc=have]").first().tap(); await swipe("how do you brew it"); await p.tap("#fcOut [data-brew=moka]"); await swipe("the recipe"); await p.evaluate(() => history.back()); await swipe("back on Beans");
    await p.fill("#fcQ", "zzqqxx"); await p.tap("[data-fc=self]"); await p.waitForTimeout(700); for (const y of [150, 420, 650]) await swipe("the new bag form, at " + y, y); await p.tap("#addBean"); await swipe("bag added"); }
  await done();
}
{ // a field still in use when the recipe is drawn again (the browser then tells the app half-way that the field is gone)
  const { p, done } = await open({ mode: "pro" }); await p.evaluate(() => pickMethod("espresso"));
  for (const id of await p.evaluate(() => [...document.querySelectorAll("#recipe input")].filter(e => e.checkVisibility() && !/checkbox|radio/.test(e.type)).map(e => e.id).filter(Boolean))) { const f = p.locator("#" + id); if (!(await f.count()) || !(await f.isVisible())) continue;
    await f.focus(); await p.keyboard.press("End"); await p.keyboard.type("1"); await p.evaluate(() => renderRecipe()); assert.ok(await p.evaluate(() => !!document.querySelector("#recipe #startBrew,#recipe button")), `the recipe is whole after typing in ${id}`); }
  await done();
}
{ // the bar of a running brew never lies over the last button of a page, and the list of countries fits
  const { p, done } = await open({ mode: "pro" }); await p.evaluate(() => pickMethod("french")); await p.tap("#startBrew");
  for (const k of ["brew", "tools", "beans", "journal", "hist", "learn", "you"]) { const r = await p.evaluate(k => { show(k); scrollTo({ top: 1e6, behavior: "instant" }); const last = [...document.querySelectorAll("main button,main a,main summary")].filter(e => e.checkVisibility()).map(e => e.getBoundingClientRect().bottom), b = document.getElementById("runBar"); return b.hidden ? null : [Math.round(Math.max(...last)), Math.round(b.getBoundingClientRect().top)]; }, k); if (r) assert.ok(r[0] <= r[1], `${k}: the last button is under the bar of the running brew (${r})`); }
  await done();
}
{ // the menu at the bottom is always on top and can be pressed, on every page, also during the tour and on a small phone
  const { p, done } = await open({ mode: "pro" }); await p.setViewportSize({ width: 320, height: 568 });
  const hidden = () => p.evaluate(() => [0, .3, .6, 1].flatMap(f => { scrollTo({ top: f * document.documentElement.scrollHeight, behavior: "instant" }); return [...document.querySelectorAll("nav#nav button")].filter(e => { const q = e.getBoundingClientRect(), h = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return !e.contains(h); }).map(e => e.innerText); }));
  for (const k of ["brew", "drinks", "tools", "beans", "journal", "hist", "learn", "taste", "know", "you", "log", "dial"]) { await p.evaluate(k => show(k), k); await p.waitForTimeout(60); assert.deepEqual(await hidden(), [], `menu on ${k}`); }
  await p.evaluate(() => { show("you"); document.querySelector("#langBtn").click(); }); assert.deepEqual(await hidden(), [], "menu while the languages are open"); await p.keyboard.press("Escape");
  await p.tap("#tourRow"); await p.waitForTimeout(400); assert.deepEqual(await hidden(), [], "menu during the tour");
  await done();
}
{ // "make it again" works for every kind of cup in the journal, also the ones an older version saved
  const { p, done } = await open({ mode: "pro" });
  for (const k of await p.evaluate(() => Object.keys(STYLES))) for (const simple of [true, false]) { const r = await p.evaluate(async ([k, simple]) => { shots = [{ id: 1, at: localAt(), bean: "", style: k, drink: k, grind: "10", dose: 18, yield: isBrew(STYLES[k]) ? 250 : 36, time: 30, taste: 0, flavours: [], notes: "", ...(simple ? { simple } : {}) }]; show("brew"); renderHome(); const b = document.querySelector("#nextCup .go"); if (!b) return "no card"; b.click(); await new Promise(r => setTimeout(r, 20)); return page === "recipe" || page === "log" && document.querySelector("#style").value !== "" ? "" : page; }, [k, simple]); assert.equal(r, "", `${k} ${simple}`); }
  await done();
}
{ // the picture of a cup that people share: in their own language, with the colour of the taste, and the text beside it too
  for (const lang of ["pt", "nl", "it"]) { const { p, done } = await open({ mode: "pro", lang }); await p.waitForFunction(() => trText("Taste"));
    const r = await p.evaluate(() => { const said = new Set(), P = CanvasRenderingContext2D.prototype, f = P.fillText; P.fillText = function (t, ...a) { said.add(String(t)); return f.call(this, t, ...a); };
      const colours = new Set(); for (const style of Object.keys(STYLES)) for (const simple of [true, false]) for (const taste of [-2, -1, 0, 1, 2]) { const c = drawCard({ id: 1, at: localAt(), bean: "", style, simple, taste, strength: taste / 2, dose: 18, yield: 36.5, time: 28, temp: 93, grind: "pre-ground", flavours: ["Fruity"] }); colours.add([...c.getContext("2d").getImageData(900, 1000, 1, 1).data].join()); }
      P.fillText = f; return { said: [...said], colours: colours.size }; });
    assert.equal(r.colours, 3, "sour, right and bitter have their own colour"); assert.deepEqual(r.said.filter(t => /\b(taste|time|out|ratio|grind|sour|balanced|machine|single|weak|strong|with|by|fruity|pre-ground|\d\.\d)\b/i.test(t)), [], `shared picture in ${lang}`); await done(); }
}
{ // a bag whose cups were saved by an older version, without a grind setting: nothing says "undefined"
  const { p, done } = await open({ mode: "pro" });
  for (const taste of [0, 2]) assert.doesNotMatch(await p.evaluate(taste => { beans = [{ id: "o", name: "Old", roast: "medium", robusta: null }]; shots = [{ id: 1, at: localAt(), bean: "o", style: "espresso", drink: "espresso", dose: 18, yield: 36, time: 28, taste }]; show("beans"); fillBeans(); return $("beanList").innerText; }, taste), /undefined|NaN|null/);
  await done();
}
{ // your own grinder with a very long name: the gear window stays as wide as the phone
  const { p, done } = await open({ mode: "pro", grinder: "cmyg", myG: { cmyg: { name: "a".repeat(200), brand: "", short: "aaa", type: "num", min: 1, max: 20, step: 1, start: 9 } } });
  await p.evaluate(() => openSetup()); await p.waitForTimeout(300); assert.ok(await p.evaluate(() => $("suGrinder").value === "cmyg" && $("setupDlg").scrollWidth <= $("setupDlg").clientWidth), "gear window too wide");
  await done();
}
{ // from the drinks back to Brew: the page never gets wider than the phone while it slides in
  const { p, done } = await open({ mode: "simple" });
  await p.evaluate(() => show("drinks")); await p.waitForTimeout(500);
  const wide = await p.evaluate(() => new Promise(res => { let m = 0; const t = performance.now(); show("brew"); const f = () => { m = Math.max(m, document.documentElement.scrollWidth - innerWidth); performance.now() - t < 700 ? requestAnimationFrame(f) : res(m); }; f(); })); assert.ok(wide <= 0, `the page is ${wide} px too wide on the way from the drinks to Brew`);
  await done();
}
assert.deepEqual(problems, []); await browser.close(); server.close(); console.log("glitches: all good");

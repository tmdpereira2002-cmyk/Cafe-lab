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
  await page.addInitScript(s => { if (localStorage.getItem("setup")) return; localStorage.setItem("tourDone", "2"); localStorage.setItem("setup", JSON.stringify(s)); localStorage.setItem("beans", JSON.stringify([{ id: "mine", roaster: "", name: "My beans", roast: "medium", robusta: null, startTemp: 92 }])); },
    { grinder: "encore", machine: "bambino", drink: "espresso", dose: 18, done: true, mode: "simple", units: "C", lang: "en", langSet: true, ground: "whole", ...setup });
  await page.goto("http://127.0.0.1:8768/index.html"); await page.waitForFunction(() => window.cafeLabReady === true);
  return { p: page, done: () => ctx.close() };
}
// with no window open, the page must scroll again
async function free(p, what) {
  await p.waitForFunction(() => !document.querySelector("dialog[open]")); await p.waitForTimeout(100);
  const r = await p.evaluate(() => { scrollTo({ top: 0, behavior: "instant" }); scrollTo({ top: 150, behavior: "instant" }); return { y: scrollY, body: document.body.style.position, html: document.documentElement.style.overflow }; });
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
  const { p, done } = await open(), lib = () => p.evaluate(() => ({ open: document.querySelectorAll("#libBrowse details[open]").length, y: document.getElementById("libBrowse").scrollTop }));
  await p.evaluate(() => { show("beans"); document.getElementById("addBag").hidden = false; document.getElementById("addBag").open = true; const d = document.querySelectorAll("#libBrowse details"); d[4].open = d[5].open = true; document.getElementById("libBrowse").scrollTop = 200; });
  const before = await lib(); assert.deepEqual(before, { open: 2, y: 200 }); await p.evaluate(() => document.querySelector("#libBrowse details[open] [data-lib]:enabled").click()); assert.deepEqual(await lib(), before, "adding a bag keeps the library where it was");
  await p.evaluate(() => { document.querySelector("#beanList details").open = true; const d = document.querySelector("[data-rd]"); d.value = "2026-12-01"; d.dispatchEvent(new Event("change", { bubbles: true })); }); assert.equal(await p.evaluate(() => document.querySelector("#beanList details").open), true, "a bag stays open after a change");
  const n = await p.evaluate(() => beans.length); await p.fill("#nbName", "Twice"); await p.fill("#nbRoaster", "Example"); await p.evaluate(() => { const b = document.getElementById("addBean"); b.click(); b.click(); });
  assert.equal(await p.evaluate(() => beans.length), n + 1, "a double tap adds one bag"); assert.equal(await p.inputValue("#nbRoaster"), "", "the next bag starts empty");
  await p.fill("#libSearch", "<img src=x>"); assert.equal(await p.locator("#libBrowse img").count(), 0, "a search is shown as plain text"); await done();
}
{ // a double tap saves one shot
  const { p, done } = await open({ mode: "pro" });
  assert.equal(await p.evaluate(() => { show("log"); const n = shots.length, $ = id => document.getElementById(id); $("grind").value = "10"; $("dose").value = 18; $("time").value = 28; $("yield").value = 36; $("saveBtn").click(); $("saveBtn").click(); return shots.length - n; }), 1); await done();
}
assert.deepEqual(problems, []); await browser.close(); server.close(); console.log("glitches: all good");

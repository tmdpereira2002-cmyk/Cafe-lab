// Updating from an older version: the first visit must not end on "Café Lab couldn't start", and data stays.
// An older version is imitated: same files, but with an app.js that clashes with the new page. Run: npm run test:update
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname, TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
let old = true, broken = false;
const server = createServer((q, s) => {
  const name = new URL(q.url, "http://x").pathname.replace(/^\/$/, "/index.html"), f = join(root, name); if (!existsSync(f) || (old && name === "/start.js")) { s.writeHead(404); return s.end(); }
  let b = readFileSync(f);
  if (old && name === "/sw.js") b = String(b).replace(/const VERSION = "[^"]+"/, 'const VERSION = "azul-1"').replace('"./start.js",', "").replace('"./read-bag.js",', "");
  if (old && name === "/index.html") b = String(b).replace('<script src="start.js"></script>', "").replace('<script src="read-bag.js"></script>', "");
  if (old && name === "/app.js") b = b + "\nif(document.querySelector('script[src=\"start.js\"]')){window.cafeLabReady=false;throw new Error('older app.js on a new page')}";
  if (!old && broken && name === "/app.js") b = "throw new Error('broken')";
  s.writeHead(200, { "content-type": TYPE[extname(f)] || "application/octet-stream" }); s.end(b);
});
await new Promise(r => server.listen(8767, "127.0.0.1", r));
const browser = await pw[process.env.E2E_BROWSER || "chromium"].launch(), url = "http://127.0.0.1:8767/";
async function visit(isBroken) {
  old = true; broken = isBroken; const ctx = await browser.newContext(), p = await ctx.newPage(); let loads = 0;
  await p.goto(url); await p.waitForFunction(() => window.cafeLabReady === true); await p.evaluate(async () => { await navigator.serviceWorker.ready; localStorage.setItem("keepMe", "1"); }); await p.waitForTimeout(500);
  old = false; p.on("load", () => loads++); await p.goto(url); return { ctx, p, loads: () => loads };
}
{ const { ctx, p, loads } = await visit(false); await p.waitForFunction(() => window.cafeLabReady === true && !document.getElementById("rescue"), null, { timeout: 30000 });
  for (let i = 0; i < 100 && loads() < 2; i++) await p.waitForTimeout(100); await p.waitForTimeout(500); // the app is ready before the page's load event: on a slow computer that comes later
  assert.equal(loads(), 2, "opened again once"); assert.equal(await p.evaluate(() => localStorage.getItem("keepMe") + sessionStorage.getItem("startAgain")), "1null"); await ctx.close(); }
{ // a version that really is broken: one more try, then the rescue screen, no endless loop
  const { ctx, p, loads } = await visit(true); await p.waitForFunction(() => document.getElementById("rescue") && !document.querySelector("body>[role=status][style*='10000']"), null, { timeout: 30000 }); await p.waitForTimeout(3000); assert.equal(loads(), 2); await ctx.close(); }
await browser.close(); server.close(); console.log("update: all good");

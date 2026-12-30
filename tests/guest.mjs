// A guest (no account) gives nothing away: every screen works, and the device talks to nobody but the app's own website.
// Run: npm run test:guest   (nothing leaves this computer; add SHOTS=<folder> for pictures)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname, SHOTS = process.env.SHOTS, HOST = "http://127.0.0.1:8779";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(8779, "127.0.0.1", r));
const browser = await pw[process.env.E2E_BROWSER || "chromium"].launch(), problems = [];
for (const lang of ["en", "pt", "nl"]) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: "block", reducedMotion: "reduce" }), p = await ctx.newPage(), seen = [];
  p.on("pageerror", e => problems.push(e.message));
  await ctx.route(u => u.origin !== HOST && /^http/.test(u.protocol), r => { seen.push(r.request().url()); return r.abort(); });
  p.on("request", r => { if (/fb\.js/.test(r.url()) || r.method() !== "GET") seen.push(r.method() + " " + r.url()); });
  await p.addInitScript(() => { localStorage.setItem("tourDone", "2"); window.__csp = []; document.addEventListener("securitypolicyviolation", e => __csp.push(e.blockedURI)); });
  const start = async () => { await p.goto(HOST + "/index.html"); await p.waitForFunction(() => window.cafeLabReady === true); }, snap = n => SHOTS && p.screenshot({ path: join(SHOTS, `${lang}-${n}.png`) });
  await start(); await p.evaluate(l => { setup.lang = l; setup.langSet = true; saveSetup(); }, lang); await start();
  // the first screen says that nothing is asked
  assert.match(await p.innerText("#askGuest"), { en: /No account needed/, pt: /Não precisas de conta/, nl: /Geen account nodig/ }[lang]); await snap("first");
  await p.click('[data-a1="moka"]'); await p.click('[data-a2="pre"]');
  // save something, then see every page; the shared coffee list would be asked for as soon as Beans is in view
  await p.evaluate(() => { shots.push({ id: 1, at: "2026-12-20T09:00", bean: "", style: "espresso", dose: 18, yield: 36, time: 27, temp: 93, grind: "12", taste: 0, notes: "" }); save(); });
  for (const k of ["brew", "beans", "journal", "learn", "you", "tools", "drinks"]) { await p.evaluate(k => show(k), k); await p.waitForTimeout(150); }
  await p.evaluate(() => { show("beans"); document.getElementById("findBox").scrollIntoView(); }); await p.waitForTimeout(3500);
  await p.evaluate(() => show("you")); await snap("you"); await p.click("#whoBtn");
  assert.equal(await p.isVisible("#acctEmail"), false, "a guest sees no form"); assert.equal(await p.locator("#whoBody li").count(), 3);
  const body = await p.innerText("#whoDlg"); if (lang !== "en") assert.doesNotMatch(body, /\b(You|Your|the|guest|account keeps|Stay)\b/, `everything is translated (${lang})`); await snap("guest");
  const w = await p.evaluate(() => { const d = document.getElementById("whoBody"); return d.scrollWidth - d.clientWidth; }); assert.ok(w <= 1, "nothing sticks out");
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#guestBackup")]), copy = JSON.parse(readFileSync(await dl.path(), "utf8")); assert.equal(copy.account, null); assert.equal(copy.shots.length, 1);
  await p.click("#guestStay"); assert.equal(await p.evaluate(() => document.getElementById("whoDlg").open), false);
  await p.evaluate(() => openWho(true)); assert.equal(await p.isVisible("#acctEmail"), true, "asked for by the coffee finder: the form is open"); await p.click("#closeWho");
  assert.deepEqual(seen, [], "a guest's device contacts nobody else");
  assert.deepEqual(await p.evaluate(async () => [Object.keys(localStorage).filter(k => /^acct|mail/i.test(k)), ((await indexedDB.databases?.()) || []).map(d => d.name).filter(n => /fire/i.test(n)), document.cookie]), [[], [], ""]);
  // one tap wipes it all
  await p.click("#whoBtn"); p.once("dialog", d => d.accept()); await Promise.all([p.waitForEvent("load"), p.click("#guestErase")]); await p.waitForFunction(() => window.cafeLabReady === true);
  assert.deepEqual(await p.evaluate(() => [shots.length, !!setup.usual, document.getElementById("askGuest") !== null]), [0, false, true]);
  problems.push(...await p.evaluate(() => __csp)); await ctx.close();
}
assert.deepEqual(problems, []);
await browser.close(); server.close(); console.log("✔ a guest gives nothing away and can use every screen (EN, PT, NL)");

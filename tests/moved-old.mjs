// The move to a new web address: old links and installed apps end up at the new address, and what a guest saved comes along.
// Run: npm run test:moved   (nothing leaves this computer; SHOTS=<folder> for pictures)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync, mkdtempSync, rmSync } from "node:fs";
import { join, extname } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname, SHOTS = process.env.SHOTS, tmp = mkdtempSync(join(tmpdir(), "moved-"));
const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };
const serve = async get => { const s = createServer((q, r) => { const f = get(decodeURIComponent(new URL(q.url, "http://x").pathname)); if (f === null) return q.socket.destroy(); let [file, code] = Array.isArray(f) ? f : [f, 200];
  if (!file || !existsSync(file) || statSync(file).isDirectory()) { r.writeHead(404); return r.end(); } let b = readFileSync(file); if (file.endsWith("/bring.js")) b = String(b).replace("https://tmdpereira2002-cmyk.github.io", OLD);
  r.writeHead(code, { "content-type": TYPE[extname(file)] || "application/octet-stream" }); r.end(b); }); await new Promise(ok => s.listen(0, "127.0.0.1", ok)); return s; };
const page = p => p.endsWith("/") ? p + "index.html" : p;
let moved = false, down = false;
const oldS = await serve(p => down ? null : moved ? (existsSync(join(tmp, page(p))) ? join(tmp, page(p)) : [join(tmp, "404.html"), 404]) : p.startsWith("/Cafe-lab/") ? join(root, page(p).slice(9)) : null);
const newS = await serve(p => join(root, page(p))), bizS = await serve(() => join(root, "contact.html")), evilS = await serve(() => join(root, "contact.html"));
// three different origins: localhost and 127.0.0.1 are not the same, and neither are two ports
const OLD = `http://127.0.0.1:${oldS.address().port}`, NEW = `http://localhost:${newS.address().port}/`, BIZ = `http://localhost:${bizS.address().port}/`, EVIL = `http://127.0.0.1:${evilS.address().port}/`;
execFileSync(process.execPath, [join(root, "scripts/build-old-address.mjs"), tmp], { env: { ...process.env, NEW_HOME: NEW, NEW_BIZ: BIZ } });
const b = await pw[process.env.E2E_BROWSER || "chromium"].launch(), errs = [];
const ctx0 = async (o = {}) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", deviceScaleFactor: SHOTS ? 2 : 1, ...o }); c.setDefaultTimeout(20000); c.on("page", p => p.on("pageerror", e => errs.push(e.message)));
  await c.route(u => !/^(localhost|127\.0\.0\.1)$/.test(u.hostname), r => r.abort()); return c; };
const DATA = { setup: { grinder: "encore", machine: "bambino", drink: "espresso", dose: 18, done: true, mode: "simple", units: "C", lang: "en", langSet: true },
  beans: [{ id: "mine", roaster: "Test", name: "My <b>bag</b>", roast: "dark", robusta: null, startTemp: 90 }], path: { l1: true },
  shots: [{ id: 1, at: "2026-12-20T09:00", bean: "mine", style: "espresso", dose: 18, yield: 36, time: 27, temp: 93, grind: "12", taste: 0, notes: "" }, { id: 2, at: "2026-12-21T09:00", bean: "mine", style: "espresso", dose: 18, yield: 40, time: 30, temp: 93, grind: "11", taste: 1, notes: "" }] };
const fillIn = (p, d) => p.evaluate(d => { for (const k in d) localStorage.setItem(k, JSON.stringify(d[k])); localStorage.setItem("tourDone", "2"); localStorage.setItem("cafeLabInstallHide", "1"); }, d);
const ready = p => p.waitForFunction(() => window.cafeLabReady === true);
const snap = (p, n) => SHOTS && p.screenshot({ path: join(SHOTS, n + ".png") });
const state = p => p.evaluate(() => ({ shots: shots.map(s => s.id), beans: beans.map(b => b.name), done: !!setup.done, grinder: setup.grinder, path: Object.keys(pathDone) }));

// 1. nobody's data: old links go straight on, also to a legal page in the right language, and unknown addresses
{ moved = true; const c = await ctx0(), p = await c.newPage();
  for (const [from, to] of [["/Cafe-lab/", NEW], ["/cafe-lab/", NEW], ["/", NEW], ["/Cafe-lab/privacy.html#nl", NEW + "privacy.html#nl"], ["/Cafe-lab/nothing-here", NEW], ["/cafe-lab-business/", BIZ], ["/Cafe-lab/business/", BIZ], ["/cafe-lab-business/terms.html", BIZ + "terms.html"]]) {
    await p.goto(OLD + from).catch(() => {}); await p.waitForURL(to, { waitUntil: "commit" }); }
  await c.close(); moved = false; }

// 2. an installed app with a guest's data: the old app switches by itself, and the data arrives complete at the new address
{ const c = await ctx0(); let p = await c.newPage(); await p.goto(OLD + "/Cafe-lab/"); await ready(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); await fillIn(p, DATA);
  await p.close(); p = await c.newPage(); await p.goto(OLD + "/Cafe-lab/"); await ready(p); assert.equal(await p.evaluate(() => document.documentElement.dataset.release !== undefined), true, "opened from the phone");
  await p.close(); moved = true; p = await c.newPage(); await p.goto(OLD + "/Cafe-lab/"); await p.waitForSelector("#go:visible", { timeout: 60000 }); await snap(p, "old-address");
  assert.match(await p.innerText("#p"), /\(2\).*\(1\)/); const before = await p.evaluate(() => JSON.stringify(localStorage));
  down = true; await p.reload(); await p.waitForSelector("#go:visible"); down = false; // without internet the page still opens
  const [n] = await Promise.all([c.waitForEvent("page"), p.click("#go")]); await n.waitForSelector("#bringDlg[open]"); await snap(n, "new-address-question");
  assert.equal(new URL(n.url()).hash, "", "the address is clean again"); assert.match(await n.innerText("#bringDlg"), /cups 2, bags 1/); assert.deepEqual((await state(n)).shots, [], "nothing is saved before the answer");
  await p.waitForFunction(() => /^Done/.test(document.getElementById("p").textContent));
  await n.reload().catch(async e => { console.log("HANG", await Promise.race([n.evaluate(() => JSON.stringify({ rs: document.readyState, ready: window.cafeLabReady, dlg: !!document.querySelector("#bringDlg[open]"), ctl: !!navigator.serviceWorker.controller, res: performance.getEntriesByType("resource").length, bad: [...document.images].filter(i => !i.complete).map(i => i.src), fonts: document.fonts.status, late: performance.getEntriesByType("resource").filter(r => r.duration > 3000).map(r => [r.name, r.duration]) })), new Promise(r => setTimeout(r, 5000, "no answer"))])); throw e; }); await n.waitForSelector("#bringDlg[open]"); // a reload before the answer loses nothing
  await Promise.all([n.waitForEvent("load"), n.click("#bringYes")]); await ready(n); const s = await state(n);
  assert.deepEqual(s, { shots: [1, 2], beans: [s.beans[0]], done: true, grinder: "encore", path: ["l1"] }); assert.match(s.beans[0], /My/); assert.doesNotMatch(s.beans[0], /<b>/, "cleaned like a backup");
  await n.evaluate(() => show("journal")); await snap(n, "new-address-after");
  assert.equal(await p.evaluate(() => JSON.stringify(localStorage)), before, "the old address keeps its copy"); assert.deepEqual(await p.evaluate(() => caches.keys()), ["bica-azul-moved"]);
  // again, with something new at the new address: added, never doubled or replaced
  await n.evaluate(() => { shots.push({ id: 9, at: "2026-12-25T09:00", bean: "mine", style: "espresso", dose: 18, yield: 36, time: 25, temp: 93, grind: "12", taste: 0, notes: "" }); setup.grinder = "niche"; save(); saveSetup(); });
  const [m] = await Promise.all([c.waitForEvent("page"), p.click("#go")]); await m.waitForSelector("#bringDlg[open]"); await Promise.all([m.waitForEvent("load"), m.click("#bringYes")]); await ready(m); const t = await state(m);
  assert.deepEqual([t.shots, t.beans.length, t.grinder], [[1, 2, 9], 1, "niche"]); await c.close(); }

// 3. another website can't put data into the app, and without an opener nothing happens
{ const c = await ctx0(), p = await c.newPage(); await p.goto(EVIL); const [n] = await Promise.all([c.waitForEvent("page"), p.evaluate(([u, d]) => { const w = open(u + "#from-old-address", "_blank"); window.heard = 0; addEventListener("message", () => heard++); setInterval(() => w.postMessage({ cafeLab: d }, "*"), 100); }, [NEW, JSON.stringify({ app: "bica-lab", ...DATA })])]);
  await ready(n); await n.waitForTimeout(2500); assert.equal(await n.locator("#bringDlg").count(), 0); assert.equal(await p.evaluate(() => heard), 0); assert.deepEqual((await state(n)).shots, []);
  const q = await c.newPage(); await q.goto(NEW + "#from-old-address"); await ready(q); await q.waitForTimeout(300); assert.equal(await q.locator("#bringDlg").count(), 0); assert.equal(new URL(q.url()).hash, ""); await c.close(); }

// 4. an iPhone home screen app can't hand over by itself: copy and paste, in every language
for (const lang of ["en", "nl", "pt", "it"]) { const c = await ctx0({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148" }); await c.addInitScript(() => { Object.defineProperty(navigator, "standalone", { value: true }); window.copied = ""; Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { copied = t; } } }); });
  const p = await c.newPage(); await p.goto(OLD + "/go.js"); await fillIn(p, { ...DATA, setup: { ...DATA.setup, lang } }); await p.goto(OLD + "/Cafe-lab/"); await p.waitForSelector("#hand:visible"); assert.equal(await p.isVisible("#go"), false); await p.click("#copy"); await p.waitForFunction(() => copied); if (lang === "en" || lang === "nl") await snap(p, "iphone-" + lang);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nothing sticks out");
  const txt = await p.evaluate(() => copied), n = await c.newPage(); await n.goto(NEW); await ready(n); await n.evaluate(t => { checkBackup(t); document.getElementById("restoreYes").click(); }, txt); const s = await state(n); assert.deepEqual([s.shots, s.path, s.done], [[1, 2], ["l1"], true]);
  // the button names in the steps are the ones in the app
  await n.evaluate(l => setLang(l), lang); await n.waitForFunction(l => document.documentElement.lang.slice(0, 2) === l, lang); await n.evaluate(() => { show("you"); document.querySelectorAll("#backupPanel,#backupPanel details").forEach(d => { d.open = true; }); });
  const said = await p.innerText("#h3"), names = await n.evaluate(() => [document.querySelector('nav [data-g="you"]').innerText.trim(), document.querySelector("#backupPanel h2").innerText.trim(), document.querySelector("#backupPanel details summary").innerText.trim(), document.getElementById("restorePaste").innerText.trim()]);
  for (const w of names) assert.ok(said.includes(w), `${lang}: "${w}" is not in "${said}"`); await c.close(); }

// 5. Business: signed in at the old address; damaged data at the home app's old address still offers a copy
{ const c = await ctx0(), p = await c.newPage(); await p.goto(OLD + "/go.js"); await p.evaluate(() => { localStorage.setItem("clbActive", "u1"); localStorage.setItem("cafeWork:u1", JSON.stringify({ lang: "nl", cafes: {} })); localStorage.setItem("shots", "{damaged"); });
  await p.goto(OLD + "/cafe-lab-business/"); await p.waitForSelector("#go:visible"); assert.match(await p.innerText("#p"), /account/); await snap(p, "business"); const [d] = await Promise.all([p.waitForEvent("download"), p.click("#save")]), f = JSON.parse(readFileSync(await d.path(), "utf8")); assert.deepEqual(Object.keys(f.localStorage).sort(), ["cafeWork:u1", "clbActive"]);
  await p.click("#go"); await p.waitForURL(BIZ);
  await p.goto(OLD + "/Cafe-lab/"); await p.waitForSelector("#go:visible"); const [e] = await Promise.all([p.waitForEvent("download"), p.click("#save")]); assert.equal(JSON.parse(readFileSync(await e.path(), "utf8")).localStorage.shots, "{damaged"); await c.close(); }

await b.close(); for (const s of [oldS, newS, bizS, evilS]) { s.closeAllConnections(); s.close(); } rmSync(tmp, { recursive: true, force: true });
assert.deepEqual(errs, []); console.log("moved: all good");

// "Find your coffee" in a browser: search without internet, one photo of two bags, hostile answers, limits.
// Run: npm run test:find-ui   (the function and the account are stand-ins; nothing leaves this computer)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname, SHOTS = process.env.SHOTS;
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(8766, "127.0.0.1", r));
const KIND = process.env.E2E_BROWSER || "chromium", browser = await pw[KIND].launch(KIND === "chromium" ? { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] } : {});
const FN = "https://europe-west1-cafe-lab-6fd23.cloudfunctions.net/findCoffee", CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
const problems = [];
async function open({ on = true, signedIn = true, lang = "en" } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: "block" }), page = await ctx.newPage(), sent = [], kept = [], shared = { at: 1, coffees: [] };
  await ctx.addInitScript(() => { document.addEventListener("DOMContentLoaded", () => { document.documentElement.style.scrollBehavior = "auto"; }); }); // the page glides to a button; a test would press while it still moves, and the tap lands beside it
  let answer = { result: { coffees: [] } };
  await page.route("**/config.js", r => r.fulfill({ contentType: "text/javascript", body: `window.BICA_FIREBASE={projectId:"demo"};window.CAFE_FIND={on:${on},url:"${FN}"}` }));
  await page.route("**/fb.js", r => r.fulfill({ contentType: "text/javascript", body: `window.cafeSync={configured:true,start:async()=>true,user:async()=>({uid:"u1",email:"ana@example.com",verified:true}),token:async()=>"tok",sendConfirmation:async()=>{},doc:()=>({get:async()=>({exists:false,data:()=>({})}),set:async()=>{},onSnapshot:()=>()=>{}}),cleanupLegacy:async()=>{}}` }));
  await page.route(FN, r => { if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS }); const d = JSON.parse(r.request().postData()).data; if ("list" in d) { if (r.request().headers().authorization) problems.push("the list was asked with an account"); return r.fulfill({ json: { result: shared }, headers: CORS }); } if ("keep" in d) { kept.push(d.keep); return r.fulfill({ json: { result: { ok: true } }, headers: CORS }); } sent.push({ auth: r.request().headers().authorization, ...JSON.parse(r.request().postData()).data }); return r.fulfill({ json: answer, headers: CORS }); });
  await page.addInitScript(([s, l]) => { window.__csp = []; document.addEventListener("securitypolicyviolation", e => __csp.push(e.blockedURI)); if (localStorage.getItem("setup")) return; localStorage.setItem("tourDone", "1"); if (s) { localStorage.setItem("acctUid", "u1"); localStorage.setItem("acctEmail", "ana@example.com"); }
    localStorage.setItem("setup", JSON.stringify({ grinder: "custom", machine: "custom", drink: "espresso", dose: 18, done: true, mode: "simple", units: "C", lang: l, langSet: true, cg: {}, cm: {}, sec: {}, simple: {}, myG: {}, myM: {}, ground: "pre" })); }, [signedIn, lang]);
  // WebKit reports a download that stops because the page reloads or closes as an "access control" error. The scan files are fetched by themselves, so a test can close in the middle of that; the scans below prove that they do load.
  page.on("pageerror", e => { if (!(KIND === "webkit" && /127\.0\.0\.1:8766\/scan\/[\w.]+ due to access control checks\.$/.test(e.message))) problems.push(e.message); });
  await page.goto("http://127.0.0.1:8766/index.html"); await page.waitForFunction(() => window.cafeLabReady === true);
  await page.evaluate(() => show("beans"));
  return { ctx, page, sent, kept, shared, reply: a => { answer = a; }, snap: n => SHOTS && page.screenshot({ path: join(SHOTS, n + ".png") }), done: async () => { problems.push(...await page.evaluate(() => __csp)); await ctx.close(); } };
}
const photo = page => page.evaluate(() => { const c = document.createElement("canvas"); c.width = 3000; c.height = 2000; c.getContext("2d").fillRect(5, 5, 900, 900); return c.toDataURL("image/png").split(",")[1]; }).then(b => ({ name: "bag.png", mimeType: "image/png", buffer: Buffer.from(b, "base64") }));
const bean = page => page.evaluate(() => beans[beans.length - 1]);

{ // switched off, or no internet: names inside the app only
  const t = await open({ on: false, signedIn: false }), p = t.page;
  await t.ctx.setOffline(true);
  await p.fill("#fcQ", "lavaza rossa"); // one typing mistake
  assert.match(await p.innerText("#fcOut"), /Lavazza.*Rossa/i); assert.equal(await p.locator("[data-fc=web]").count(), 0);
  await t.snap("1-offline");
  await p.click("[data-fc=have] >> nth=0"); await p.click("[data-brew=moka]");
  const r = await p.evaluate(() => ({ page, sm, bean: setup.simple.moka.bean, sel: $("sBean").value })); assert.equal(r.page, "recipe"); assert.equal(r.sm, "moka"); assert.equal(r.sel, r.bean);
  await p.evaluate(() => show("beans")); await p.fill("#fcQ", "zzqqxx"); await p.click("[data-fc=self]"); assert.equal(await p.inputValue("#nbName"), "zzqqxx");
  assert.equal(t.sent.length, 0); await t.done();
}
const A = { roaster: "Example Roasters", name: "Morning", roast: "light", robusta: 0, withRobusta: false, decaf: false, form: "whole", grind: null, origin: "Ethiopia", notes: "Peach", source: "https://example.com/m", sure: true };
const B = { roaster: "Example Roasters", name: "Night", roast: null, robusta: null, withRobusta: true, decaf: null, form: "ground", grind: "fine", origin: "", notes: "", source: null, sure: false };
{ // one photo, two bags
  const t = await open(), p = t.page; t.reply({ result: { coffees: [A, B] } });
  await t.snap("2-start");
  await p.setInputFiles("#fcFile", await photo(p)); await p.waitForSelector("[data-fc=ok]"); assert.equal(t.sent.length, 0, "nothing is sent before the person agrees");
  await t.snap("3-first-time"); await p.click("[data-fc=ok]"); await p.waitForSelector("[data-i='1']");
  assert.equal(t.sent[0].auth, "Bearer tok"); const jpg = Buffer.from(t.sent[0].photo, "base64"); assert.equal(jpg.readUInt16BE(0), 0xffd8); assert.ok(jpg.length < 2e6);
  assert.ok(!JSON.stringify(t.sent[0]).includes("ana@")); await t.snap("4-found");
  await p.selectOption("[data-i='1'] [data-f=roast]", "dark"); await p.click("[data-i='1'] [data-fc=past]");
  let b = await bean(p); assert.deepEqual([b.name, b.roast, b.robusta, b.withRobusta, b.ground, b.gsize, b.archived], ["Night", "dark", null, true, true, "fine", true]);
  await p.click("[data-i='0'] [data-fc=have]"); b = await bean(p); assert.deepEqual([b.name, b.roast, b.robusta, !!b.ground, b.archived, b.src[0][1]], ["Morning", "light", 0, false, false, "https://example.com/m"]);
  await p.click("[data-brew=v60]"); assert.match(await p.innerText("#recipe"), /Light roast/i); assert.equal(await p.evaluate(() => setup.ground), "whole");
  await t.snap("5-recipe");
  // the same photo again updates the bags instead of doubling them, and the choice survives a restart
  const n = await p.evaluate(() => { show("beans"); return beans.length; }); await p.setInputFiles("#fcFile", await photo(p)); await p.click("[data-fc=all]"); assert.equal(await p.evaluate(() => beans.length), n);
  await p.reload(); await p.waitForFunction(() => window.cafeLabReady === true); assert.equal(await p.evaluate(() => beans.length), n);
  // from a recipe page: back to that brewer with the new coffee
  await p.evaluate(() => { pickMethod("french"); const x = document.createElement("button"); x.dataset.find = ""; x.id = "tFind"; $("recipe").append(x); }); await p.click("#tFind"); await p.fill("#fcQ", "delta"); await p.click("[data-fc=have] >> nth=0");
  await p.waitForFunction(() => page + sm === "recipefrench", null, { timeout: 5000 }).catch(() => {}); // the browser goes there a moment after the tap
  assert.equal(await p.evaluate(() => page + sm), "recipefrench"); await t.done();
}
{ // hostile answers and refusals
  const t = await open({ lang: "nl" }), p = t.page, X = `"'><img src=x onerror="window.__pwned=1">`;
  t.reply({ result: { coffees: [null, 5, { ...A, roaster: X, name: X, notes: X, origin: X, roast: X, robusta: X, grind: "constructor", form: X, source: "javascript:alert(1)" }, { ...A, name: "Odd link", source: "https://[x" }] } });
  await p.evaluate(() => { setup.aiOk = "2026-12-24"; }); await p.fill("#fcQ", "zzqqxx"); await p.click("[data-fc=web]"); await p.waitForSelector("[data-fc=have]");
  assert.equal(await p.locator("[data-fc=have]").count(), 2, "an odd source address does not stop the list"); await p.click("[data-fc=have]"); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => window.__pwned || document.querySelectorAll("#fcOut img").length), 0); assert.equal(t.sent[0].lang, "nl");
  for (const [m, rx] of [["day-limit", /laatste online/], ["busy-today", /vandaag erg druk/], ["unverified", /Bevestig/], ["constructor", /werkt nu niet/]]) { t.reply({ error: { message: m, status: "X" } }); await p.fill("#fcQ", "zzqqxx"); await p.click("[data-fc=web]"); await p.waitForSelector("[role=alert]"); assert.match(await p.innerText("#fcOut"), rx); }
  // every text of this screen has a Dutch version
  assert.doesNotMatch(await p.innerText("#findBox"), /\b(your|the|with)\b/i); await t.done();
}
if (KIND === "chromium") { // the camera inside the app: one tap, agreement before sending, nothing left running (only Chromium has a stand-in camera)
  const t = await open(), p = t.page; t.reply({ result: { coffees: [A] } });
  await p.evaluate(() => { const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__cams = []; navigator.mediaDevices.getUserMedia = async o => { const s = await g(o); __cams.push(s); return s; }; });
  const live = () => p.evaluate(() => __cams.filter(s => s.getTracks().some(x => x.readyState === "live")).length);
  await p.click("#fcPhoto"); await p.waitForSelector("#camShot:enabled"); assert.equal(await live(), 1); await t.snap("6-camera");
  await p.click("#camShot"); await p.waitForSelector("[data-fc=ok]"); assert.equal(t.sent.length, 0, "no photo is sent before the person agrees"); await p.click("[data-fc=ok]"); await p.waitForSelector("[data-fc=have]"); assert.equal(await live(), 0, "the camera stops after the photo"); assert.equal(await p.evaluate(() => $("camDlg").open), false);
  assert.equal(Buffer.from(t.sent[0].photo, "base64").readUInt16BE(0), 0xffd8);
  // the page scrolls again after the camera, wherever it was opened and however it was closed
  const scrolls = async why => { await p.waitForFunction(() => !document.documentElement.classList.contains("locked") && document.body.style.position === "", null, { timeout: 3000 }).catch(() => assert.fail("page stuck " + why)); await p.mouse.move(195, 400); await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await p.mouse.wheel(0, 500); await p.waitForFunction(() => scrollY > 200, null, { timeout: 3000 }).catch(() => assert.fail("no scrolling " + why)); };
  await scrolls("after a photo"); await p.click("[data-fc=have]"); await scrolls("after saving the coffee");
  await p.click("#fcPhoto"); await p.waitForSelector("#camShot:enabled"); await p.keyboard.press("Escape"); await scrolls("after Escape");
  await p.evaluate(() => { $("addBag").hidden = false; $("addBag").open = true; }); await p.click("#nbPhoto"); await p.waitForSelector("#camShot:enabled"); await p.click("#camShot"); await p.waitForSelector("[data-fc=have]"); await p.waitForTimeout(800);
  assert.ok(await p.evaluate(() => { const r = $("fcOut").getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), "the result is on the screen"); await scrolls("after a photo from the form"); t.sent.length = 1;
  await p.click("#fcPhoto"); await p.waitForSelector("#camShot:enabled"); await p.click("#camClose"); assert.equal(await live(), 0, "closing stops the camera"); assert.equal(t.sent.length, 1);
  await p.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("no", "NotAllowedError"); }; });
  await p.click("#fcPhoto"); await p.waitForFunction(() => /blocked/.test($("camSay").textContent)); assert.equal(await p.isDisabled("#camShot"), true); await t.snap("7-blocked");
  const [pick] = await Promise.all([p.waitForEvent("filechooser"), p.click("#camFile")]); await pick.setFiles(await photo(p)); await p.waitForSelector("[data-fc=have]"); assert.equal(t.sent.length, 2, "a photo from the gallery still works");
  t.reply({ error: { message: "try-later", status: "UNAVAILABLE", details: { why: "claude-credit" } } }); await p.fill("#fcQ", "zzqqxx"); await p.click("[data-fc=web]"); await p.waitForSelector("#fcOut [role=alert]"); assert.match(await p.innerText("#fcOut"), /claude-credit/);
  await p.evaluate(() => { setup.lang = "nl"; applyLang(); }); await p.click("#fcPhoto"); await p.waitForFunction(() => /geblokkeerd/.test($("camSay").textContent)); assert.doesNotMatch(await p.innerText("#camDlg"), /\b(your|the|with)\b/i);
  await t.done();
}
if (KIND === "chromium") { // a phone with several lenses that starts on the wide one: change to the normal lens, focus where tapped, remember another choice
  const t = await open(), p = t.page; t.reply({ result: { coffees: [A] } });
  await p.evaluate(() => { setup.aiOk = "x"; window.__log = []; const m = navigator.mediaDevices, g = m.getUserMedia.bind(m), names = { w: "camera2 2, facing back", n: "camera2 0, facing back", f: "camera2 1, facing front" }; window.__live = [];
    m.enumerateDevices = async () => Object.entries(names).map(([deviceId, label]) => ({ kind: "videoinput", deviceId, label }));
    m.getUserMedia = async o => { const id = o.video.deviceId ? o.video.deviceId.exact : "w", s = await g({ video: true }), x = s.getVideoTracks()[0]; __log.push(id); __live.push(x); x.getSettings = () => ({ deviceId: id }); x.getCapabilities = () => ({ zoom: { min: 0.6, max: 8 }, focusMode: ["continuous", "single-shot", "manual"] }); x.applyConstraints = async c => { __log.push(JSON.stringify(c.advanced[0])); }; return s; }; });
  await p.click("#fcPhoto"); await p.waitForSelector("#camShot:enabled"); assert.deepEqual(await p.evaluate(() => __log.slice(0, 4)), ["w", "n", '{"zoom":1}', '{"focusMode":"continuous"}']); assert.equal(await p.evaluate(() => __live.filter(x => x.readyState === "live").length), 1, "only one lens stays on");
  await p.click("#camVideo", { position: { x: 60, y: 60 } }); await p.waitForFunction(() => __log.some(x => /single-shot/.test(x))); const f = await p.evaluate(() => JSON.parse(__log.find(x => /single-shot/.test(x)))); assert.ok(f.pointsOfInterest[0].x > 0 && f.pointsOfInterest[0].x < 0.5 && f.pointsOfInterest[0].y < 0.5); await t.snap("11-focus");
  await p.click("#camLens"); await p.waitForFunction(() => localStorage.getItem("camLens") === "w"); await p.waitForSelector("#camShot:enabled"); await p.click("#camClose"); await p.evaluate(() => { __log.length = 0; }); await p.click("#fcPhoto"); await p.waitForSelector("#camShot:enabled"); assert.deepEqual(await p.evaluate(() => __log.filter(x => x.length === 1)), ["w"], "the chosen lens is remembered");
  await p.click("#camShot"); await p.waitForSelector("[data-fc=have]"); assert.equal(await p.evaluate(() => __live.filter(x => x.readyState === "live").length), 0);
  await p.click("#fcPhoto"); await p.waitForSelector("#camShot:enabled"); const [pick] = await Promise.all([p.waitForEvent("filechooser"), p.click("#camOwn")]); await pick.setFiles(await photo(p)); await p.waitForSelector("[data-fc=have]"); await t.done();
}
{ const t = await open({ signedIn: false }), p = t.page; await p.evaluate(() => { setup.aiOk = "x"; }); await p.fill("#fcQ", "zzqqxx"); await p.click("[data-fc=web]"); await p.waitForSelector("[data-fc=sign]"); assert.equal(t.sent.length, 0); await t.done(); }
// ---------- Photos read on the device ----------
const bag = (page, lines) => page.evaluate(ls => { const c = document.createElement("canvas"); c.width = 1200; c.height = 1600; const x = c.getContext("2d"); x.fillStyle = "#6b1420"; x.fillRect(0, 0, 1200, 1600); x.fillStyle = "#f7ecd8"; x.textAlign = "center"; ls.forEach(([t, h, y]) => { x.font = `700 ${h}px sans-serif`; x.fillText(t, 600, y); }); return c.toDataURL("image/png").split(",")[1]; }, lines).then(b => ({ name: "bag.png", mimeType: "image/png", buffer: Buffer.from(b, "base64") }));
const DELTA = [["DELTA", 170, 350], ["Roast Portugal", 90, 520], ["Café torrado moído", 52, 800], ["Torra média", 52, 900]], KALDI = [["Kaldi Koffie", 130, 350], ["Huisblend Donker", 90, 520], ["Hele bonen", 54, 800], ["70% arabica / 30% robusta", 50, 900], ["Donkere branding", 54, 1000]];
// wait for what was read; if it doesn't come, say what the screen shows and what the reader itself says
const readIt = async p => { const from = Date.now(); await p.waitForSelector("[data-fc=have]", { timeout: 60000 }).catch(async () => { const see = await p.innerText("#fcOut"), b = (await bag(p, DELTA)).buffer.toString("base64");
  const says = await p.evaluate(async b64 => { const t = Date.now(), files = (await (await caches.open("bica-reader-1")).keys()).length; const r = await Promise.race([BagReader.read(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer).then(x => `${x.lines.length} lines`, String), new Promise(ok => setTimeout(() => ok("no answer"), 40000))]); return `${files} files, ${r}, ${Date.now() - t} ms`; }, b); assert.fail(`nothing read after ${Date.now() - from} ms. Screen: ${see} Reader: ${says}`); }); };
const vals = p => p.evaluate(() => Object.fromEntries([...document.querySelectorAll("#fcOut [data-f]")].map(x => [x.dataset.f, x.value])));
{ // no account: nothing is sent, the known coffee comes first, and blanks can stay blank
  const t = await open({ signedIn: false, lang: "nl" }), p = t.page;
  await p.setInputFiles("#fcFile", await bag(p, KALDI)); await readIt(p);
  assert.deepEqual(await vals(p), { roaster: "Kaldi Koffie", name: "Huisblend Donker", roast: "dark", robusta: "30", form: "whole", roastDate: "" });
  assert.equal(await p.locator("#fcOut .fcGuess").count(), 2); assert.doesNotMatch(await p.innerText("#fcOut"), /\b(your|the|with|bag)\b/i); await t.snap("8-read-nl");
  await p.click("[data-word='Hele bonen']"); assert.equal((await vals(p)).name, "Hele bonen"); await p.fill("[data-f=roaster]", ""); await p.fill("[data-f=name]", ""); await p.selectOption("[data-f=roast]", ""); await p.click("[data-fc=have]");
  let b = await bean(p); assert.deepEqual([b.name, b.robusta, b.startTemp], ["Mijn koffie", 30, 92]);
  await p.evaluate(() => show("beans")); await p.setInputFiles("#fcFile", await photo(p)); await p.waitForSelector("#fcOut [role=alert]"); assert.match(await p.innerText("#fcOut"), /geen woorden/);
  await p.evaluate(() => { $("addBag").hidden = false; $("addBag").open = true; }); await p.click("#addBean"); b = await bean(p); assert.deepEqual([b.name, b.roast, b.notes], ["Mijn koffie 2", "medium", "Roast not stated."]);
  assert.equal(t.sent.length, 0); await t.done();
}
{ // the online search fails: the same photo is read on the device, and the reason stays visible
  const t = await open(), p = t.page; await p.evaluate(() => { setup.aiOk = "x"; }); t.reply({ error: { message: "try-later", status: "UNAVAILABLE", details: { why: "claude-401" } } });
  await p.setInputFiles("#fcFile", await bag(p, DELTA)); await readIt(p); assert.equal(t.sent.length, 1); assert.match(await p.innerText("#fcOut"), /claude-401/); await t.snap("9-fallback");
  assert.match(await p.innerText("[data-i='0']"), /Delta Cafés Roast Portugal/); assert.equal((await vals(p)).roast, "medium"); await p.click("[data-i='0'] [data-fc=have]"); assert.equal((await bean(p)).id, "g-delta-universal"); await t.done();
}
{ // "No" to sending still reads the photo here
  const t = await open(), p = t.page; await p.setInputFiles("#fcFile", await bag(p, DELTA)); await p.click("[data-fc=here]"); await readIt(p); assert.equal(t.sent.length, 0); assert.equal(await p.evaluate(() => !!setup.aiOk), false); await t.done();
}
{ // the photo reader arriving, or a reminder appearing, doesn't move the buttons someone is about to tap
  const t = await open(), p = t.page; await p.evaluate(() => { $("fcGet").hidden = false; }); await p.setInputFiles("#fcFile", await photo(p)); await p.waitForSelector("[data-fc=here]"); const top = () => p.evaluate(() => Math.round(document.querySelector("[data-fc=here]").getBoundingClientRect().top + scrollY)), a = await top();
  await p.evaluate(() => { $("fcGet").hidden = !$("fcGet").hidden; $("fcLater").innerHTML = "<p>x</p>"; }); assert.equal(await top(), a); await t.done();
}
{ // the phone looks first: a coffee it knows costs no online search, and "not this one" still searches
  const t = await open(), p = t.page; await p.evaluate(() => { setup.aiOk = "x"; });
  // the first photo goes online and brings the reader along, so the next one can be read here
  t.reply({ result: { coffees: [A] } }); await p.setInputFiles("#fcFile", await photo(p)); await p.waitForSelector("[data-fc=have]"); assert.equal(t.sent.length, 1); t.sent.length = 0;
  await p.waitForFunction(() => $("fcGet").hidden).catch(async () => assert.fail("no reader: " + await p.evaluate(async () => JSON.stringify([await caches.keys(), (await (await caches.open("bica-reader-1")).keys()).map(r => r.url), await BagReader.have(), await BagReader.get().then(() => "ok", String)]))));
  const S = "ab".repeat(12); t.reply({ result: { coffees: [{ ...A, share: S }, { ...B, share: "constructor" }] } });
  await p.setInputFiles("#fcFile", await bag(p, DELTA)); await readIt(p); assert.equal(t.sent.length, 0, "no paid search for a known coffee"); assert.match(await p.innerText("#fcOut"), /Delta Cafés Roast Portugal[^]*Not this one\?/); await t.snap("10-known");
  await p.click("[data-fc=more]"); await p.waitForSelector("[data-i='1']"); assert.equal(t.sent.length, 1);
  // kept as found: the shared list hears its number and nothing else. Changed by hand: it stays here.
  await p.click("[data-i='0'] [data-fc=have]"); await p.waitForFunction(() => /Saved/.test($("fcOut").innerText)); await p.click("[data-i='1'] [data-fc=have]"); await p.waitForTimeout(300); assert.deepEqual(t.kept, [S]);
  await p.setInputFiles("#fcFile", await bag(p, KALDI)); await p.waitForSelector("[data-i='1']", { timeout: 60000 }); assert.equal(t.sent.length, 2, "an unknown coffee is searched online by itself");
  await p.click("[data-i='0'] summary"); await p.fill("[data-i='0'] [data-f=name]", "Something else"); await p.click("[data-i='0'] [data-fc=have]"); await p.waitForTimeout(300); assert.equal(t.kept.length, 1); await t.done();
}
{ // the shared list: cleaned, kept on the device, found without internet, and entries can be taken out
  const X = `"'><img src=x onerror="window.__pwned=1">`, fact = (id, o) => ({ ...A, notes: undefined, origin: undefined, id: id.repeat(24), at: 5, ...o });
  const t = await open(), p = t.page;
  Object.assign(t.shared, { at: 5, coffees: [fact("a", { roaster: "Kaldi Koffie", name: "Huisblend Donker", roast: "dark", robusta: 30 }), fact("b", { name: "Zebrano" }), fact("c", { name: X, roaster: X }), fact("d", { source: "javascript:alert(1)", name: "Zebrano bad" }), { ...fact("e"), id: "__proto__" }, null] });
  await p.evaluate(() => localStorage.removeItem("fcShared")); await p.reload(); await p.waitForFunction(() => window.cafeLabReady === true); await p.evaluate(() => { setup.aiOk = "x"; show("beans"); }); await p.waitForFunction(() => /Zebrano/.test(localStorage.getItem("fcShared"))); await t.ctx.setOffline(true);
  await p.fill("#fcQ", "zebrano"); assert.equal(await p.locator("#fcOut .fcCard").count(), 1); assert.match(await p.innerText("#fcOut"), /example\.com/); await p.fill("#fcQ", "onerror"); assert.equal(await p.evaluate(() => window.__pwned || document.querySelectorAll("#fcOut img").length), 0);
  await t.ctx.setOffline(false); await p.click("#fcGet"); await p.waitForFunction(() => $("fcGet").hidden); await p.setInputFiles("#fcFile", await bag(p, KALDI)); await readIt(p); assert.match(await p.innerText("#fcOut"), /Kaldi Koffie Huisblend Donker[^]*Not this one/); assert.equal(t.sent.length, 0);
  await p.click("[data-fc=have]"); assert.deepEqual(await p.evaluate(() => { const b = beans.at(-1); return [b.roaster, b.name, b.roast, b.robusta, !!b.ground]; }), ["Kaldi Koffie", "Huisblend Donker", "dark", 30, false]); assert.deepEqual(t.kept, []);
  t.shared.coffees = [{ id: "b".repeat(24), at: 9, gone: true }]; await p.evaluate(() => { const x = JSON.parse(localStorage.getItem("fcShared")); x.got = 1; localStorage.setItem("fcShared", JSON.stringify(x)); }); await p.reload(); await p.waitForFunction(() => window.cafeLabReady === true); await p.evaluate(() => show("beans")); await p.waitForFunction(() => !/Zebrano"/.test(localStorage.getItem("fcShared"))); await p.fill("#fcQ", "zebrano"); assert.equal(await p.locator("#fcOut .fcCard").count(), 0);
  await t.done();
}
// ---------- Barcodes, corrections, and looking up later ----------
// a photo with an EAN-13 barcode, drawn here
const barcode = (page, ean) => page.evaluate(n => { const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"], P = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][n[0]], R = L.map(x => x.replace(/./g, b => 1 - b)), G = R.map(x => [...x].reverse().join(""));
  const bits = "101" + [...n.slice(1, 7)].map((d, i) => (P[i] === "L" ? L : G)[d]).join("") + "01010" + [...n.slice(7)].map(d => R[d]).join("") + "101", c = document.createElement("canvas"); c.width = 900; c.height = 700; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 900, 700); x.fillStyle = "#000"; [...bits].forEach((b, i) => b === "1" && x.fillRect(160 + i * 6, 200, 6, 280)); return c.toDataURL("image/png").split(",")[1]; }, ean).then(b => ({ name: "code.png", mimeType: "image/png", buffer: Buffer.from(b, "base64") }));
const LIST = JSON.parse(readFileSync(join(root, "scan/off.json"), "utf8")).brands, KNOWN = LIST.find(b => b[0] === "Destination Bio")[1].find(x => /^Éthiopie moka/.test(x[1]))[0], NEW = "5601234567892";
// what the camera and the scanner see, for when a scan fails
const look = p => p.evaluate(async () => { const v = $("camVideo"), c = document.createElement("canvas"); c.width = 900; c.height = 700; const x = c.getContext("2d"); x.drawImage(v, 0, 0); const d = x.getImageData(0, 0, 900, 700); let sum = 0; for (let i = 0; i < d.data.length; i += 400) sum += d.data[i]; return JSON.stringify([$("camDlg").open, v.videoWidth, v.currentTime, v.paused, sum, await BagCodes.read(d), BagCodes.error(), $("camTip").textContent, $("camSay").textContent, $("fcOut").innerText]); });
{ // in the list: found without a search or internet. New: remembered with the bag. Both also when the camera sees it.
  const t = await open(), p = t.page; await p.evaluate(() => { setup.aiOk = "x"; }); await p.evaluate(() => BagCodes.get().then(() => BagCodes.read(new ImageData(20, 20)))); const off = () => t.ctx.setOffline(true); if (KIND === "chromium") await off(); // read once first: there is no service worker here to give the files offline. WebKit's pretend offline also blocks opening a chosen file, so there it goes offline after the photo
  await p.setInputFiles("#fcFile", await barcode(p, KNOWN)); await p.waitForSelector("[data-fc=have]").catch(async () => assert.fail("barcode not read. Screen: " + await p.innerText("#fcOut") + " Scanner: " + await p.evaluate(async b => { const i = new Image(); i.src = "data:image/png;base64," + b; await i.decode(); const c = document.createElement("canvas"); c.width = 900; c.height = 700; const x = c.getContext("2d"); x.drawImage(i, 0, 0); const r = await BagCodes.read(x.getImageData(0, 0, 900, 700)); return JSON.stringify([BagCodes.ready(), r, BagCodes.error()]); }, (await barcode(p, KNOWN)).buffer.toString("base64")))); assert.match(await p.innerText("#fcOut"), /Destination Bio[^]*Open Food Facts/); assert.equal(t.sent.length, 0); await off(); await t.snap("12-barcode"); await p.selectOption("[data-i] [data-f=roast]", "medium"); await p.click("[data-fc=have]");
  let b = await bean(p); assert.deepEqual([b.roaster, b.name, b.roast, b.codes, b.later], ["Destination Bio", "Éthiopie moka pur arabica", "medium", [KNOWN], true]);
  await p.fill("#fcQ", "destination ethiopie"); assert.match(await p.innerText("#fcOut"), /Éthiopie moka/);
  // looked up later, into the same bag; what the person knew stays when the search doesn't know it
  const n = await p.evaluate(() => beans.length); await t.ctx.setOffline(false); await p.waitForSelector("[data-later]"); await t.snap("13-later"); t.reply({ result: { coffees: [{ ...A, roaster: "Destination Bio", name: "Éthiopie Moka 250", roast: null, robusta: 0 }] } });
  await p.click("[data-later] >> nth=0"); await p.waitForFunction(() => /example\.com/.test($("fcOut").innerText)); assert.equal(t.sent.length, 1); assert.equal(t.sent[0].q, "Destination Bio Éthiopie moka pur arabica"); await p.click("[data-fc=have]");
  b = await bean(p); assert.deepEqual([await p.evaluate(() => beans.length), b.name, b.roast, b.robusta, b.later, b.codes], [n, "Éthiopie Moka 250", "medium", 0, undefined, [KNOWN]]); await p.waitForFunction(() => !document.querySelector("[data-later]"));
  // a new barcode in the camera: the photo that follows belongs to it
  await p.evaluate(() => { show("beans"); const m = window.__media = MediaDevices.prototype; m.enumerateDevices = async () => []; m.getUserMedia = async () => { const __pic = document.createElement("canvas"); __pic.width = 900; __pic.height = 700; const s = __pic.captureStream(10), x = __pic.getContext("2d"); clearInterval(window.__tick); window.__tick = setInterval(() => { if (window.__img) x.drawImage(__img, 0, 0); else x.fillRect(0, 0, 900, 700); }, 80); return s; }; window.__show = async b => { const i = new Image(); i.src = "data:image/png;base64," + b; await i.decode(); window.__img = i; }; });
  // WebKit doesn't reliably play a picture made by a canvas, so there the pictures reach the app without the video in between
  if (KIND === "webkit") await p.evaluate(() => { const V = $("camVideo"), draw = CanvasRenderingContext2D.prototype.drawImage; V.play = async () => {}; Object.defineProperty(V, "videoWidth", { get: () => 900 }); Object.defineProperty(V, "videoHeight", { get: () => 700 }); const dark = document.createElement("canvas"); dark.width = 900; dark.height = 700; dark.getContext("2d").fillRect(0, 0, 900, 700); CanvasRenderingContext2D.prototype.drawImage = function (s, ...a) { return draw.call(this, s === V ? window.__img || dark : s, ...a); }; });
  await p.evaluate(b => __show(b), (await barcode(p, NEW)).buffer.toString("base64")); t.reply({ result: { coffees: [A] } }); await p.click("#fcPhoto"); await p.waitForFunction(() => /New barcode/.test($("camTip").textContent)).catch(async () => assert.fail("first scan: " + await look(p))); await t.snap("14-new-code");
  await p.evaluate(() => { window.__img = null; }); await p.waitForTimeout(300); await p.click("#camShot"); await p.waitForFunction(() => /Morning/.test($("fcOut").innerText)); await p.click("[data-fc=have]"); assert.deepEqual((await bean(p)).codes, [NEW]);
  await p.evaluate(b => { show("beans"); return __show(b); }, (await barcode(p, NEW)).buffer.toString("base64")); t.sent.length = 0; await p.click("#fcPhoto"); await p.waitForFunction(() => /had this one before[^]*Morning/.test($("fcOut").innerText)).catch(async () => assert.fail("second scan: " + await look(p))); assert.equal(await p.evaluate(() => $("camDlg").open), false); assert.equal(t.sent.length, 0);
  await p.click("[data-fc=wrong]"); await p.waitForFunction(() => /new to me/.test($("fcOut").innerText)); assert.deepEqual((await bean(p)).codes, []); await p.evaluate(() => clearInterval(__tick));
  // a QR code: only words, never opened
  const opened = []; t.ctx.on("page", x => opened.push(x.url())); await p.evaluate(() => { __img = null; const read = BagCodes.read; BagCodes.read = async () => { BagCodes.read = read; return [{ format: "QRCode", text: `https://kaldi.example/products/<img src=x onerror=__pwned=1>-zebrano?mail=ana` }]; }; }); await p.click("#fcPhoto"); await p.waitForFunction(() => /zebrano/.test($("fcQ").value)); assert.doesNotMatch(await p.inputValue("#fcQ"), /ana|[<>?]/); assert.equal(opened.length, 0); assert.equal(await p.evaluate(() => window.__pwned), undefined);
  await t.done();
}
{ // a name the reader got wrong and the person corrected is recognised the next time
  const t = await open({ signedIn: false }), p = t.page, ODD = [["Brvmelaar", 150, 350], ["Zondaqskoffie", 100, 520], ["Hele bonen", 54, 800]];
  await p.setInputFiles("#fcFile", await bag(p, ODD)); await readIt(p); await p.fill("[data-f=roaster]", "Brumelaar"); await p.fill("[data-f=name]", "Sunday"); await p.click("[data-fc=have]"); const b = await bean(p); assert.equal(b.reads.length, 1);
  await p.reload(); await p.waitForFunction(() => window.cafeLabReady === true); await p.evaluate(() => show("beans")); await p.setInputFiles("#fcFile", await bag(p, ODD)); await readIt(p); assert.match(await p.innerText("#fcOut [data-i='0']"), /Brumelaar Sunday/); await t.done();
}
// ---------- A photo where you choose the coffee for a brew ----------
const camOff = p => p.evaluate(() => { MediaDevices.prototype.getUserMedia = undefined; Object.defineProperty(navigator, "mediaDevices", { value: undefined, configurable: true }); }); // no camera: the button opens the phone's own photo picker
const shoot = async (p, tap, file) => { const [c] = await Promise.all([p.waitForEvent("filechooser"), tap()]); await c.setFiles(file); };
const chosen = p => p.evaluate(() => ({ page, sm, sel: $("sBean") && $("sBean").value, ground: setup.ground, n: beans.length, open: !!document.querySelector("dialog[open]"), last: beans.at(-1).id }));
const freeAgain = async p => { await p.waitForFunction(() => !document.documentElement.classList.contains("locked"), null, { timeout: 3000 }).catch(() => assert.fail("page stuck")); };
{ // a guest: a known bag is chosen for the brew without a question, added once, and "Not this one?" takes it back
  const t = await open({ signedIn: false }), p = t.page; await camOff(p); const n = await p.evaluate(() => beans.length);
  for (const k of await p.evaluate(() => Object.keys(METHODS))) { await p.evaluate(k => pickMethod(k), k); assert.equal(await p.locator("#recipe [data-bagphoto]").count(), 1, `photo button for ${k}`); }
  await p.evaluate(() => { setup.ground = "whole"; pickMethod("moka"); }); await p.locator("[data-bagphoto=sBean]").scrollIntoViewIfNeeded(); await t.snap("20-button");
  const D = await bag(p, DELTA), want = { page: "recipe", sm: "moka", sel: "g-delta-universal", ground: "pre", n: n + 1, open: false, last: "g-delta-universal" };
  await shoot(p, () => p.click("[data-bagphoto=sBean]"), D); await p.waitForFunction(() => $("sBean").value === "g-delta-universal" && !$("bagDlg").open, null, { timeout: 60000 }).catch(async () => assert.fail("not chosen: " + await p.innerText("#fcOut")));
  assert.deepEqual(await chosen(p), want); await freeAgain(p); await p.waitForTimeout(900); assert.ok(await p.evaluate(() => { const r = document.querySelector("[data-notthis]").getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }), "the choice is on the screen"); await t.snap("21-chosen");
  // another brewer, through the list itself: the same bag, not a second one
  await p.evaluate(() => pickMethod("v60")); await p.click("#sBean + .pkBtn"); await t.snap("22-list"); await shoot(p, () => p.click(".pkPhoto"), D); await p.waitForFunction(() => $("sBean").value === "g-delta-universal"); assert.deepEqual(await chosen(p), { ...want, sm: "v60" });
  await p.click("[data-notthis]"); await p.waitForSelector("#bagDlg [data-fc=have]"); let c = await chosen(p); assert.deepEqual([c.sel, c.n, c.open], ["", n + 1, true], "the bag was already there, so it stays"); await t.snap("23-not-this");
  assert.equal(await p.locator("#bagDlg [data-fc=past]").count(), 0); await p.click("#bagDlg [data-fc=have] >> nth=1"); c = await chosen(p); assert.deepEqual([c.sm, c.sel, c.n, c.open], ["v60", c.last, n + 2, false], "what was read, with one tap"); await freeAgain(p);
  await p.click("[data-notthis]"); await p.click("#bagClose"); await freeAgain(p); c = await chosen(p); assert.deepEqual([c.sel, c.n], ["", n + 1], "taken back: the added bag is gone"); assert.equal(await p.locator("[data-notthis]").count(), 0);
  assert.equal(await p.evaluate(() => $("fcOut").parentNode.id), "findBox"); assert.equal(await p.innerText("#fcOut"), "");
  // nothing readable, then typed in by hand: back in the brew with it
  await shoot(p, () => p.click("[data-bagphoto=sBean]"), await photo(p)); await p.waitForSelector("#bagDlg [data-fc=self]"); await p.waitForSelector("#bagDlg [role=alert]"); await p.click("#bagDlg [data-fc=self]"); await p.fill("#nbName", "Typed Bag"); await p.click("#addBean"); await p.waitForFunction(() => page === "recipe"); c = await chosen(p); assert.deepEqual([c.sm, c.sel], ["v60", c.last]);
  // the list with all espresso details
  await p.evaluate(() => { setup.mode = "pro"; show("log"); $("gsFields").hidden = false; }); await p.locator("[data-bagphoto=bean]").scrollIntoViewIfNeeded(); await t.snap("24-log"); await shoot(p, () => p.click("[data-bagphoto=bean]"), D); await p.waitForFunction(() => $("bean").value === "g-delta-universal"); assert.equal(await p.evaluate(() => page), "log"); assert.equal(await p.isVisible("#shotForm [data-notthis]"), true);
  assert.equal(t.sent.length, 0); await t.done();
}
{ // with an account, a coffee nobody here knows: found online, one tap, straight into the brew; the same coffee written a bit differently stays one bag
  const t = await open({ lang: "nl" }), p = t.page; await camOff(p); await p.evaluate(() => { setup.aiOk = "x"; pickMethod("french"); beans.push({ id: "own1", roaster: "Example", name: "Morning", roast: "light", ground: false }); save(); }); const n = await p.evaluate(() => beans.length); t.reply({ result: { coffees: [A] } });
  await shoot(p, () => p.click("[data-bagphoto=sBean]"), await photo(p)); await p.waitForSelector("#bagDlg [data-fc=have]"); assert.equal(await p.locator("#bagDlg [data-fc=have]").innerText(), "Hiermee zetten"); assert.doesNotMatch(await p.innerText("#bagDlg"), /\b(your|the|with)\b/i); await t.snap("25-online-nl");
  await p.click("#bagDlg [data-fc=have]"); const c = await chosen(p); assert.deepEqual([c.sm, c.sel, c.n, c.ground], ["french", "own1", n, "whole"]); assert.doesNotMatch(await p.innerText("#recipe .sBeanCol"), /\b(your|the|this)\b/i); await freeAgain(p); await t.done();
}
assert.deepEqual(problems, []); await browser.close(); server.close(); console.log("find-ui: all good");

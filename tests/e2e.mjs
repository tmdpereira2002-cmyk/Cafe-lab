// End-to-end test of Café Lab with the Auth + Firestore emulators.
// Run: npm run e2e   (starts the emulators, serves a test copy of the app, drives Chromium with Playwright)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright"); // preinstalled globally or via npm i -D playwright
// E2E_BROWSER=webkit runs the same test in Safari's engine on an emulated iPhone.
const BROWSER = process.env.E2E_BROWSER || "chromium";
const { defaultBrowserType, ...PHONE } = pw.devices["iPhone 15"];
const engine = pw[BROWSER];
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const root = new URL("..", import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), "cafelab-e2e-"));
cpSync(root, dir, { recursive: true, filter: s => !/node_modules|\.git(\/|$)|tests/.test(s) });
writeFileSync(join(dir, "config.js"), `window.BICA_FIREBASE={apiKey:"demo-key",authDomain:"demo-cafelab.firebaseapp.com",projectId:"demo-cafelab",appId:"demo",emulator:{host:"127.0.0.1",fsPort:8282,authPort:9299}};`);
const html = readFileSync(join(dir, "index.html"), "utf8").replace("https://securetoken.googleapis.com;", "https://securetoken.googleapis.com http://127.0.0.1:8282 http://127.0.0.1:9299 ws://127.0.0.1:8282;");
writeFileSync(join(dir, "index.html"), html);
const server = spawn("python3", ["-m", "http.server", "8765", "--bind", "127.0.0.1"], { cwd: dir, stdio: "ignore" });
await new Promise(r => setTimeout(r, 800));
const URL0 = "http://127.0.0.1:8765/index.html";
const PAYLOAD = `"'><img src=x onerror="window.__pwned=(window.__pwned||0)+1">`;

// the You page, once its cards have slid into place: a tap on a card that still moves lands beside it
const openYou = page => page.evaluate(() => { show("you"); return Promise.all(document.getAnimations().filter(a => Number.isFinite(a.effect.getComputedTiming().endTime)).map(a => a.finished.catch(() => 0))).then(() => 0); });
const problems = [], open = [];
async function device(name, seed, prep) {
  const ctx = await engine.launchPersistentContext("", { serviceWorkers: "block", ...(BROWSER === "webkit" ? PHONE : {}) });
  open.push(ctx);
  if (prep) await prep(ctx);
  await ctx.addInitScript(s => {
    window.__csp = [];
    document.addEventListener("DOMContentLoaded", () => { document.documentElement.style.scrollBehavior = "auto"; }); // the page glides to a button; a test would press while it still moves, and the tap lands beside it
    document.addEventListener("securitypolicyviolation", e => window.__csp.push(e.violatedDirective + " " + e.blockedURI));
    // seed once per tab (sessionStorage survives reloads, and "Erase this device" doesn't touch it)
    if (!sessionStorage.getItem("__seeded")) {
      sessionStorage.setItem("__seeded", "1");
      localStorage.setItem("tourDone", "1");
      for (const [k, v] of Object.entries(s || {})) localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
    }
  }, seed);
  const page = await ctx.newPage(); await page.route("**/*.cloudfunctions.net/**", r => r.abort()); // never the live server
  page.on("pageerror", e => {
    if (/test crash/.test(e.message)) return; // step 9 breaks app.js on purpose
    // Safari reports the open sync connection that a reload cuts off as "... due to access control checks"
    if (page.__reloading && /Firestore\/(Listen|Write)\/channel.*due to access control checks/.test(e.message)) return;
    problems.push(`${name} pageerror: ${e.message}`);
  });
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_|WebChannel|Firestore \(/.test(m.text())) problems.push(`${name} console: ${m.text()}`); });
  const requests = [];
  page.on("request", r => requests.push(r.url()));
  await page.goto(URL0);
  await page.waitForTimeout(1200);
  return { ctx, page, requests };
}
const setup = { grinder: "custom", machine: "custom", drink: "espresso", dose: 18, done: true, mode: "pro", units: "C", lang: "en", cg: {}, cm: {}, sec: {}, simple: {},
  // your-own gear with hostile names and a hostile key (they reach option lists and chips)
  myG: { u_evil: { brand: PAYLOAD, name: PAYLOAD, short: PAYLOAD, hand: false, min: 1, max: 30, step: 1, start: "10" }, ['u_x"><b id=inj>']: { brand: "B", name: "K", short: "K", min: 1, max: 9, step: 1 } },
  myM: { u_m: { brand: PAYLOAD, name: PAYLOAD, short: PAYLOAD, kind: "boiler", temp: true, tmin: 90, tmax: 94 } } };
const evil = {
  setup,
  beans: [{ id: "b1", roaster: PAYLOAD, name: PAYLOAD, roast: "medium", notes: PAYLOAD, blend: PAYLOAD, robusta: null, startTemp: 92, src: [["evil", "javascript:window.__pwned=99"], ["ok", "https://example.com/coffee"]] }],
  shots: [{ id: 1, at: "2026-12-10T08:00", bean: "b1", style: "espresso", dose: PAYLOAD, yield: 36, time: PAYLOAD, temp: 93, grind: PAYLOAD, taste: 0, notes: PAYLOAD }]
};
// Valid JSON with the wrong types and names that clash with built-in object properties. Earlier versions crashed
// on every launch with data like this, from a backup file, from sync or from storage.
const damagedSetup = { ...setup, drink: "constructor", lang: "pt", grinder: "__proto__", machine: "constructor", mode: "constructor", units: "toString", cg: [], sec: "x", dose: 1e308, myG: "x", myM: [1] };
const damaged = {
  setup: damagedSetup,
  beans: [null, "x", { id: "b1", name: "valueOf", roaster: 5, src: "see website", fits: "abc", robusta: null, startTemp: 92 }, { id: {} }],
  shots: [{ id: 1, at: 12345, bean: { x: 1 }, style: "constructor", dose: 18, yield: 36, time: 28, temp: 93, grind: {}, taste: 0 }, { id: {}, at: {} }, "x", null],
  path: "x"
};
const reload = async (page, ms) => { page.__reloading = true; await page.reload(); await page.waitForTimeout(ms); page.__reloading = false; };
const appWorks = async (page, label) => {
  const r = await page.evaluate(() => {
    const bad = [];
    if (window.cafeLabReady !== true) bad.push("did not finish starting");
    if (document.getElementById("rescue")) bad.push("rescue screen shown");
    for (const t of ["hist", "dial", "log", "journal", "you"]) { try { show(t) } catch (e) { bad.push(t + ": " + e.message) } }
    try { show("log") } catch (e) {}
    return bad;
  });
  assert.deepEqual(r, [], `${label}: the app works`);
};
// Reads every IndexedDB database the page can see: names, sign-in keys, and whether any store holds the marker text.
const scanIDB = page => page.evaluate(async marker => {
  const out = { dbs: [], hits: [], authKeys: [] };
  for (const d of (await indexedDB.databases?.()) || []) {
    out.dbs.push(d.name);
    await new Promise(res => {
      const rq = indexedDB.open(d.name);
      rq.onerror = () => res();
      rq.onupgradeneeded = () => { rq.transaction.abort(); res(); };
      rq.onsuccess = () => {
        const db = rq.result, stores = [...db.objectStoreNames]; let n = stores.length;
        const end = () => { clearTimeout(t); db.close(); res(); };
        const t = setTimeout(end, 3000);
        if (!n) return end();
        for (const s of stores) {
          const g = db.transaction(s).objectStore(s).getAll();
          g.onsuccess = () => {
            if (JSON.stringify(g.result).includes(marker)) out.hits.push(d.name + " / " + s);
            if (d.name === "firebaseLocalStorageDb") out.authKeys.push(...g.result.map(x => x.fbase_key));
            if (--n === 0) end();
          };
          g.onerror = () => { if (--n === 0) end(); };
        }
      };
    });
  }
  return out;
}, "MARKER-4242");
try {
  // 1. A device with hostile data stored locally: nothing executes, nothing is sent anywhere
  const A = await device("A", evil);
  for (const tab of ["hist", "dial", "log"]) { await A.page.evaluate(t => { try { show(t) } catch (e) {} }, tab); await A.page.waitForTimeout(300); }
  await A.page.evaluate(() => { try { setMode("simple"); show("journal") } catch (e) {} });
  await A.page.waitForTimeout(300);
  await A.page.evaluate(() => { try { setMode("pro") } catch (e) {} });
  await A.page.evaluate(() => { try { $("setupDlg").showModal(); fillSetupForm(true); $("setupDlg").close() } catch (e) {} });
  await A.page.waitForTimeout(300);
  assert.equal(await A.page.evaluate(() => window.__pwned || 0), 0, "stored HTML must not execute");
  assert.equal(await A.page.evaluate(() => !!document.getElementById("inj")), false, "hostile object keys are dropped");
  assert.equal(await A.page.evaluate(() => document.querySelectorAll("img[onerror]").length), 0, "no injected elements");
  assert.equal(await A.page.evaluate(() => document.querySelectorAll('a[href^="javascript:"]').length), 0, "no javascript: links");
  assert.ok(!A.requests.some(u => /:9299|:8282|googleapis|fb\.js/.test(u)), "no sync traffic or sync library without an account");
  console.log("✔ hostile local data is inert; no network use without an account");

  // 2. Create an account on device A
  await openYou(A.page); await A.page.click("#whoBtn");
  assert.equal(await A.page.isVisible("#acctEmail"), false, "a guest is not asked for anything"); await A.page.click("#guestSync summary");
  await A.page.fill("#acctEmail", "barista@example.com");
  await A.page.fill("#acctPw", "short");
  await A.page.click("#acctGo");
  assert.match(await A.page.textContent("#acctErr"), /at least 8/);
  await A.page.fill("#acctPw", "a long enough password");
  await A.page.click("#acctGo");
  await A.page.waitForFunction(() => localStorage.getItem("acctUid"), null, { timeout: 15000 });
  await A.page.waitForTimeout(1500);
  const uid = await A.page.evaluate(() => localStorage.getItem("acctUid"));
  assert.ok(uid);
  console.log("✔ account created; weak password refused");

  // 3. Device B signs in and receives A's data
  const B = await device("B", { setup });
  await openYou(B.page); await B.page.click("#whoBtn");
  await B.page.click("#guestSync summary"); await B.page.click("#acctIn");
  await B.page.fill("#acctEmail", "barista@example.com");
  await B.page.fill("#acctPw", "wrong password!!");
  await B.page.click("#acctGo");
  await B.page.waitForFunction(() => !document.getElementById("acctErr").hidden, null, { timeout: 10000 });
  assert.match(await B.page.textContent("#acctErr"), /Wrong email or password/);
  await B.page.fill("#acctPw", "a long enough password");
  await B.page.click("#acctGo");
  await B.page.waitForFunction(() => JSON.parse(localStorage.getItem("shots") || "[]").length === 1, null, { timeout: 15000 });
  assert.equal(await B.page.evaluate(() => window.__pwned || 0), 0, "synced data must not execute");
  const bShot = await B.page.evaluate(() => JSON.parse(localStorage.getItem("shots"))[0]);
  assert.ok(!/[<>"']/.test(bShot.grind), "synced strings arrive cleaned");
  console.log("✔ second device signs in and gets the data; wrong password is refused");

  // 4. Live sync B -> A
  await B.page.evaluate(() => { shots.push({ id: Date.now(), at: "2026-12-11T09:00", bean: "b1", style: "espresso", dose: 18, yield: 38, time: 28, temp: 93, grind: "12", taste: 0, notes: "MARKER-4242" }); save(); });
  await A.page.waitForFunction(() => JSON.parse(localStorage.getItem("shots") || "[]").length === 2, null, { timeout: 15000 });
  console.log("✔ a shot logged on B appears on A");
  await B.page.evaluate(() => { show("dial"); renderDial(shots.at(-1).id, { edit: true }); const f = document.getElementById("editForm"); f.querySelector('[data-e="yield"]').value = "41"; f.requestSubmit(); });
  await A.page.waitForFunction(() => JSON.parse(localStorage.getItem("shots") || "[]").at(-1).yield === 41, null, { timeout: 15000 });
  console.log("✔ a shot changed on B changes on A");

  // 5. "Erase this device" on B removes everything Café Lab keeps there (storage, offline sync copy, sign-in),
  //    and leaves Café Lab Business's data alone (both apps can share one web address)
  await B.page.waitForTimeout(1500);
  const before = await scanIDB(B.page);
  assert.ok(before.hits.length > 0, "the offline sync copy holds the shot before erasing");
  assert.ok(before.authKeys.some(k => String(k).endsWith(":[DEFAULT]")), "B is signed in before erasing");
  await B.page.evaluate(() => new Promise(r => {
    localStorage.setItem("cafeWorkTest", "keep");
    const o = indexedDB.open("firebaseLocalStorageDb");
    o.onsuccess = () => { const t = o.result.transaction("firebaseLocalStorage", "readwrite"); t.objectStore("firebaseLocalStorage").put({ fbase_key: "firebase:authUser:demo-key:clb", value: { uid: "business" } }); t.oncomplete = () => { o.result.close(); r(); }; };
  }));
  B.page.once("dialog", d => d.accept());
  await Promise.all([B.page.waitForEvent("load", { timeout: 30000 }), B.page.evaluate(() => document.getElementById("eraseDevice").click())]);
  await B.page.waitForTimeout(1500);
  const after = await scanIDB(B.page);
  assert.deepEqual(after.hits, [], "no shot data left in any database");
  assert.ok(!after.dbs.some(n => String(n).startsWith("firestore/[DEFAULT]/")), "the offline sync copy is deleted");
  assert.ok(!after.authKeys.some(k => String(k).endsWith(":[DEFAULT]")), "Café Lab's sign-in is removed");
  assert.ok(after.authKeys.includes("firebase:authUser:demo-key:clb"), "Café Lab Business's sign-in is kept");
  assert.deepEqual(await B.page.evaluate(() => [localStorage.getItem("cafeWorkTest"), localStorage.getItem("acctUid"), JSON.parse(localStorage.getItem("shots") || "[]").length]), ["keep", null, 0]);
  await appWorks(B.page, "after erasing");
  console.log("✔ erasing a device removes all its Café Lab data, offline copy and sign-in, and keeps Business data");

  // 6. Account screen, download, then delete the account from A
  await openYou(A.page); await A.page.click("#whoBtn");
  const [dl] = await Promise.all([A.page.waitForEvent("download"), A.page.click("#acctDownload")]);
  const exported = JSON.parse(readFileSync(await dl.path(), "utf8"));
  assert.equal(exported.shots.length, 2);
  await A.page.click(".acctDanger summary");
  await A.page.fill("#acctDelPw", "a long enough password");
  await A.page.click("#acctDel");
  await A.page.waitForFunction(() => !localStorage.getItem("acctUid"), null, { timeout: 15000 });
  const r = await fetch(`http://127.0.0.1:8282/v1/projects/demo-cafelab/databases/(default)/documents/users/${uid}`, { headers: { Authorization: "Bearer owner" } });
  assert.equal(r.status, 404, "synced document is gone");
  const login = await fetch("http://127.0.0.1:9299/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "barista@example.com", password: "a long enough password", returnSecureToken: true }) });
  assert.equal(login.status, 400, "login is gone");
  assert.equal(await A.page.evaluate(() => JSON.parse(localStorage.getItem("shots")).length), 2, "device keeps its copy");
  console.log("✔ export works; account deletion removes the data and the login, device keeps its copy");

  // 7. A device from the name-only era is moved over and its anonymous login removed
  const C = await device("C", { setup, who: "ana", whoName: "Ana" });
  await C.page.waitForTimeout(1500);
  assert.equal(await C.page.evaluate(() => localStorage.getItem("who")), null);
  await openYou(C.page); await C.page.click("#whoBtn");
  await C.page.waitForFunction(() => document.getElementById("whoBody").textContent.trim(), null, { timeout: 15000 }); // drawn once the account code has loaded
  assert.match(await C.page.textContent("#whoBody"), /Signing in with just a name has ended/);
  console.log("✔ old name-only devices see the move notice");

  // 8. Damaged data in storage, in a backup file and in the synced copy can't stop the app
  const D = await device("D", damaged);
  await appWorks(D.page, "damaged local data");
  await reload(D.page, 1200);
  await appWorks(D.page, "damaged local data, reopened");
  const bad = join(dir, "damaged-backup.json");
  writeFileSync(bad, JSON.stringify({ app: "bica-lab", v: 1, at: 5, setup: { drink: "toString", lang: "constructor", myG: [1] },
    shots: [{ id: 7, at: {}, bean: "b1", style: "constructor", dose: 18, yield: 36, time: 28, temp: 93, grind: "12", taste: 0 }],
    beans: [{ id: "b1", roaster: "R", name: "hasOwnProperty", roast: "medium", src: "see website", robusta: null, startTemp: 92 }, null] }));
  await openYou(D.page);
  await D.page.evaluate(() => { $("backupPanel").open = true; });
  await D.page.setInputFiles("#restoreFile", bad);
  await D.page.waitForTimeout(400);
  await D.page.click("#restoreYes");
  await D.page.waitForTimeout(500);
  await reload(D.page, 1200);
  await appWorks(D.page, "after restoring a damaged backup");
  const su = await (await fetch("http://127.0.0.1:9299/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "damaged@example.com", password: "a long enough password", returnSecureToken: true }) })).json();
  const json = JSON.stringify({ setup: { drink: "toString", lang: "nl", grinder: "constructor", myG: "x", myM: [1], cg: "x" }, setupRev: 1, beans: { a: 1 }, shots: { a: 1 }, path: [true], gone: "x", dev: "x", updatedAt: "2026-12-12T00:00:00.000Z" });
  const put = await fetch(`http://127.0.0.1:8282/v1/projects/demo-cafelab/databases/(default)/documents/users/${su.localId}`, { method: "PATCH", headers: { Authorization: "Bearer owner", "content-type": "application/json" },
    body: JSON.stringify({ fields: { v: { integerValue: "1" }, name: { stringValue: "" }, updatedAt: { stringValue: "2026-12-12T00:00:00.000Z" }, json: { stringValue: json } } }) });
  assert.equal(put.status, 200);
  const E = await device("E", { setup });
  await openYou(E.page); await E.page.click("#whoBtn");
  await E.page.click("#guestSync summary"); await E.page.click("#acctIn");
  await E.page.fill("#acctEmail", "damaged@example.com");
  await E.page.fill("#acctPw", "a long enough password");
  await E.page.click("#acctGo");
  await E.page.waitForFunction(() => localStorage.getItem("acctUid"), null, { timeout: 15000 });
  await E.page.waitForTimeout(2500);
  await E.page.evaluate(() => { try { $("whoDlg").close() } catch (e) {} });
  await appWorks(E.page, "damaged synced data");
  await reload(E.page, 2500);
  await appWorks(E.page, "damaged synced data, reopened");
  console.log("✔ damaged data from storage, a backup file or sync can't stop the app");

  // 9. If the app ever fails to start anyway, the rescue screen lets people save their data and start fresh
  const F = await device("F", { setup, shots: [{ id: 1, at: "2026-12-10T08:00", bean: "b1", style: "espresso", dose: 18, yield: 36, time: 28, temp: 93, grind: "12", taste: 0 }], cafeWorkTest: "keep" },
    ctx => ctx.route("**/app.js", r => r.fulfill({ contentType: "text/javascript", body: "throw new Error('test crash')" })));
  await F.page.waitForSelector("#rescue", { timeout: 5000 });
  const [rdl] = await Promise.all([F.page.waitForEvent("download"), F.page.click("#rescue button >> nth=0")]);
  const rescued = JSON.parse(readFileSync(await rdl.path(), "utf8"));
  assert.equal(rescued.app, "bica-lab-rescue");
  assert.equal(JSON.parse(rescued.localStorage.shots).length, 1, "the saved copy has the shots");
  assert.equal(rescued.localStorage.cafeWorkTest, undefined, "the saved copy leaves out Business data");
  F.page.once("dialog", d => d.accept());
  await Promise.all([F.page.waitForEvent("load", { timeout: 15000 }), F.page.click("#rescue button >> nth=1")]);
  await F.page.waitForTimeout(800);
  assert.deepEqual(await F.page.evaluate(() => [localStorage.getItem("shots"), localStorage.getItem("cafeWorkTest")]), [null, "keep"], "start fresh clears Café Lab data only");
  console.log("✔ the rescue screen saves a copy of the data and starts fresh");

  // 10. Finding your way: five tabs, the phone's back button, one journal with undo, and a brew you can walk away from
  const G = await device("G", { setup: { ...setup, myG: {}, myM: {}, langSet: true }, shots: [
    { id: 1, at: "2026-12-10T09:00", bean: "b1", style: "espresso", dose: 18, yield: 36, time: 28, temp: 93, grind: "12", taste: 0, notes: "" },
    { id: 2, at: "2026-12-11T09:00", bean: "b1", style: "espresso", dose: 18, yield: 40, time: 24, temp: 93, grind: "12", taste: -1, notes: "" }] });
  const at = () => G.page.evaluate(() => [page, [...document.querySelectorAll("nav button")].findIndex(b => b.getAttribute("aria-current") === "true")]);
  assert.equal(await G.page.locator("nav button").count(), 5);
  for (const [i, k] of ["brew", "beans", "journal", "learn", "you"].entries()) { await G.page.click(`nav button >> nth=${i}`); assert.deepEqual(await at(), [k, i]); }
  assert.ok(await G.page.isVisible("#whoBtn"), "signing in is on the You page");
  await G.page.goBack(); await G.page.waitForTimeout(200);
  assert.deepEqual(await at(), ["brew", 0], "back from any tab goes to Brew");
  await G.page.click('#methods [data-m="espresso"]'); await G.page.waitForTimeout(400);
  assert.deepEqual(await at(), ["dial", 0], "with shots logged, Espresso opens on the next shot");
  assert.ok(await G.page.isVisible("#backBtn"));
  await G.page.click("#subnav [data-k=log]");
  assert.deepEqual(await at(), ["log", 0]);
  await G.page.goBack(); await G.page.waitForTimeout(200);
  assert.deepEqual(await at(), ["brew", 0], "the two halves of Espresso count as one step");
  await G.page.click("nav button >> nth=2");
  assert.equal(await G.page.locator("#s-journal .jrow").count(), 2);
  await G.page.click("#s-journal .jrow >> nth=0");
  assert.ok(await G.page.evaluate(() => $("sheet").open));
  await G.page.goBack(); await G.page.waitForTimeout(300);
  assert.deepEqual([await G.page.evaluate(() => $("sheet").open), (await at())[0]], [false, "journal"], "back closes the open sheet first");
  await G.page.click("#s-journal .jrow >> nth=0");
  await G.page.click("#sheetBody [data-del]");
  assert.deepEqual(await G.page.evaluate(() => shots.map(s => s.id)), [1]);
  await G.page.click("#toast button");
  assert.deepEqual(await G.page.evaluate(() => shots.map(s => s.id)), [1, 2], "a deleted shot can be brought back");
  await G.page.click("nav button >> nth=0");
  await G.page.click('#methods [data-m="v60"]'); await G.page.waitForTimeout(400);
  assert.deepEqual(await at(), ["recipe", 0]);
  await G.page.click("#startBrew");
  await G.page.waitForTimeout(400);
  await G.page.click("nav button >> nth=1");
  assert.ok(await G.page.isVisible("#runBar"), "a brew in progress stays in reach");
  await G.page.click("#runBar");
  assert.equal((await at())[0], "recipe");
  console.log("✔ tabs, back button, journal undo and the brew in progress");

  // 10b. Real phones: the brew timer is right after the phone was locked, a failed save says so, nothing sticks out on a small screen
  await G.page.evaluate(() => { pickMethod("french"); stopRun(); sm = "v60"; startGuide(); });
  await G.page.waitForFunction(() => run && run.lock !== undefined && !$("guide").hidden);
  const late = await G.page.evaluate(() => {
    goStep(run.steps.findIndex(s => s[2])); const first = run.i, wait = run.steps[first][2] + 5;
    run.t0 -= wait * 1000; run.stepT0 -= wait * 1000; // as if the phone slept past the end of this step
    document.dispatchEvent(new Event("visibilitychange"));
    return { moved: run.i - first, left: $("gLeft").textContent, full: run.steps[run.i][2] };
  });
  assert.equal(late.moved, 1, "the guide moves on to the step it should be at");
  const [mm, ss] = late.left.split(":").map(Number);
  assert.ok(Math.abs(mm * 60 + ss - (late.full - 5)) <= 1, `the next step is already 5 s in (${late.left} of ${late.full} s left)`);
  await G.page.evaluate(() => { stopRun(); recipeStep("recipe"); show("brew"); });
  await G.page.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); }; save(); Storage.prototype.setItem = set; });
  await G.page.waitForTimeout(100);
  assert.match(await G.page.textContent("#toast"), /Not saved/, "a full phone doesn't pretend the coffee was saved");
  await G.page.setViewportSize({ width: 320, height: 568 });
  for (const lang of ["en", "nl", "pt"]) {
    const wide = await G.page.evaluate(async lang => {
      setup.lang = lang; const out = [];
      for (const m of Object.keys(METHODS)) {
        sm = m; cups = 1; recipeStep("recipe"); show("recipe"); applyLang();
        // measure what people see: the picker is in place and the page has finished sliding in
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        for (const a of document.getAnimations()) if (a.effect.getComputedTiming().endTime < Infinity) a.finish();
        const w = document.documentElement.scrollWidth;
        if (w > innerWidth) out.push(`${m} ${w}>${innerWidth}: ` + [...document.querySelectorAll("body *")].filter(e => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 4).map(e => `${e.tagName}#${e.id}.${e.getAttribute("class")} ${Math.round(e.getBoundingClientRect().right)}`).join(", "));
      }
      return out;
    }, lang);
    assert.equal(wide.join("\n"), "", `${lang}: every recipe fits a 320 px wide phone\n${wide.join("\n")}`);
  }
  assert.deepEqual(await G.page.evaluate(() => ["Delete bag", "Italy, 20 bags", "medium, 40% robusta"].filter(t => trText(t) == null)), [], "translated texts");
  console.log("✔ brew timer after a locked phone, full storage, small screens");

  // 10c. Dial-in for every brewer: your own numbers are kept, and drive the next cup
  await G.page.setViewportSize({ width: 390, height: 800 });
  await G.page.evaluate(() => { setup.lang = "en"; setup.ground = "pre"; setup.simple = {}; applyLang(); pickMethod("moka"); cups = 6; mset("moka").cups = 6; renderRecipe(); });
  assert.deepEqual(await G.page.evaluate(() => amounts("moka")), { c: 28, w: 300 }, "a 6-cup moka pot gets what fits its basket");
  // what fits below the valve differs per pot: your number is kept for that size, the coffee follows, and typed coffee stays
  assert.deepEqual(await G.page.evaluate(() => { const o = [], put = v => { $("amtW").value = v; $("amtW").dispatchEvent(new Event("input", { bubbles: true })); $("amtW").dispatchEvent(new Event("change", { bubbles: true })); return amounts("moka"); }, keep = setup.simple;
    setup.simple = {}; cups = 3; renderRecipe(); o.push(amounts("moka")); for (const v of ["2", "22", "225"]) { $("amtW").value = v; $("amtW").dispatchEvent(new Event("input", { bubbles: true })); } o.push(amounts("moka"), /more than most 3-cup pots/.test($("planNotes").textContent), put("2250"));
    cups = 4; o.push(amounts("moka")); cups = 3; setCoffee("moka", 20); o.push(put("230")); resetDial("moka"); o.push(amounts("moka").w); if (!/safety valve/.test($("recipe").textContent) || !/safety valve/.test(brewSteps("moka")[0][1])) o.push("no valve");
    for (const l of ["pt", "nl"]) for (const ns of [false, true]) { setup.lang = "en"; setup.noScale = ns; renderRecipe(); const ts = [...document.querySelectorAll(".valveHint b,.valveHint .hint,#planNotes li")].map(e => e.textContent); setup.lang = l; for (const t of ts) if (trText(t) == null) o.push([l, t]); }
    setup.lang = "en"; setup.noScale = false; setup.simple = keep; cups = 6; renderRecipe(); return o; }), [{ c: 15, w: 150 }, { c: 22.5, w: 225 }, true, { c: 22.5, w: 225 }, { c: 20, w: 220 }, { c: 20, w: 230 }, 230], "a moka pot's own water");
  const heat = () => G.page.evaluate(() => { const s = brewSteps("moka"); return [/hot water/.test(s[0][1]), /cold water/.test(s[0][1]), s[3][2], s[3][3], /Medium heat/.test(s[3][1])]; });
  assert.deepEqual(await heat(), [true, false, 75, true, false], "hot water: coffee after about a minute, and the step waits for you");
  await G.page.click("[data-wt=cold]"); assert.deepEqual(await heat(), [false, true, 300, true, true], "cold water takes longer to start");
  assert.deepEqual(await G.page.evaluate(() => { startGuide(); goStep(3); run.stepT0 -= 9e6; catchUp(); const i = run.i; stopRun(); recipeStep("recipe"); return [i, Object.keys(METHODS).filter(k => k !== "espresso" && !waterIn(k))]; }), [3, []], "the heat step waits, and every recipe says hot or cold");
  // the clock goes on past the estimate and says what to do; tapping when coffee shows teaches the app this stove's pace
  assert.deepEqual(await G.page.evaluate(() => { const o = [], txt = () => $("gLate").textContent.slice(0, 13), at = s => { run.stepT0 = Date.now() - s * 1000; tick(); };
    startGuide(); goStep(3); at(100); o.push($("gLeft").textContent, txt()); at(330); o.push($("gLeft").textContent, txt()); at(700); o.push(txt()); at(1000); o.push(txt());
    at(420); $("gNext").click(); o.push(run.i, mset("moka").pace.cold, $("gNext").textContent); at(2); $("gNext").click(); o.push(mset("moka").pace.flow === undefined); stopRun(); recipeStep("recipe");
    const s = brewSteps("moka")[3]; o.push(s[2], /On your stove the coffee starts after about 7 min/.test(s[1])); mset("moka").pace = { cold: "x", hot: 99, flow: null }; o.push(brewSteps("moka")[3][2]); mset("moka").pace = [1]; o.push(brewSteps("moka")[3][2]); delete mset("moka").pace; return o; }),
    ["3:20", "", "+0:30", "No coffee yet", "Still nothing", "This takes to", 4, 1.41, "It gurgles: stop", true, 380, true, 300, 300], "moka: past the estimate, and your own stove");
  assert.deepEqual(await G.page.evaluate(() => { const o = []; for (const l of ["pt", "nl"]) { setup.lang = l; for (const wt of ["hot", "cold"]) { mset("moka").wt = wt; for (const k in METHODS) for (const own of [null, { cold: 1.3, hot: 1.3 }]) { mset("moka").pace = own; for (const s of brewSteps(k)) for (const t of [s[0], s[1], ...(s[4] ? [s[4].next, ...s[4].late.map(x => x[1])] : [])]) if (trText(t) == null) o.push(l + t); } for (const taste of [-1, 1]) { const x = dialNext("moka", { style: "moka", dose: 25, yield: 250, cups: 6, grind: "pre-ground", taste, strength: 0, wt }); for (const h of [x.heads[0], x.why]) if (trText(h) == null) o.push(l + h); } } } setup.lang = "en"; return o; }), [], "steps and water advice are translated");
  await G.page.evaluate(() => { mset("moka").wt = "hot"; renderRecipe(); });
  await G.page.click("[data-pack=fine]"); await G.page.fill("#amtC", "23"); // then straight on: the first tap must count
  await G.page.click("#logBrew");
  assert.equal(await G.page.inputValue("[data-rf=c]"), "23");
  await G.page.fill("[data-rf=c]", "24"); await G.page.fill("[data-rf=time]", "4:30");
  assert.deepEqual(await G.page.evaluate(() => { const s = document.querySelector("[data-q=strength] [data-v='0']"); document.querySelector("[data-q=taste] [data-v='1']").click(); const kept = s.isConnected; s.click(); return [kept, $("saveRate").disabled]; }), [true, false], "two quick taps both count");
  await G.page.click("#saveRate");
  assert.deepEqual(await G.page.evaluate(() => { const s = shots.at(-1); return [s.style, s.dose, s.yield, s.time, s.gsize, s.cups]; }), ["moka", 24, 300, 270, "fine", 6]);
  assert.match(await G.page.textContent("#tip"), /lower heat/);
  await G.page.click("#again");
  assert.equal(await G.page.inputValue("#amtC"), "24", "the next recipe starts from what you really used");
  assert.match(await G.page.textContent(".dialNote"), /bitter/);
  await G.page.evaluate(() => openShot(shots.at(-1).id)); await G.page.click("[data-editbrew]");
  await G.page.fill("[data-rf=c]", "25"); await G.page.click("#saveRate");
  assert.deepEqual(await G.page.evaluate(() => [shots.at(-1).dose, amounts("moka").c]), [25, 25], "a brew can be corrected afterwards");
  const advice = await G.page.evaluate(() => {
    const bad = [];
    for (const pre of [true, false]) for (const k in METHODS) for (const gsize of PACK_ORDER) for (const taste of [-1, -.5, 0, .5, 1]) for (const strength of [-1, -.5, 0, .5, 1]) {
      const n = METHODS[k].sizes ? 6 : 1, a = stdAmounts(k, n), s = { style: METHODS[k].style, simple: true, dose: a.c, yield: a.w, cups: n, time: k === "cold" ? 50400 : k === "espresso" ? 28 : 240, temp: METHODS[k].temp, grind: pre ? "pre-ground" : "20", gsize: pre ? gsize : undefined, grinder: "encore", machine: setup.machine, taste, strength };
      const x = dialNext(k, s), same = !taste && !strength;
      if (!x.heads.length || !x.why || (x.heads[0] === "Keep everything the same") !== same || !(x.c > 0 && x.w > 0)) bad.push([k, pre, taste, strength, x.heads]);
      for (const lang of ["pt", "nl"]) { setup.lang = lang; for (const t of [...x.heads, x.why, ...x.tips]) if (trText(t) == null) bad.push([lang, t]); }
      setup.lang = "en";
    }
    return bad.slice(0, 5);
  });
  assert.deepEqual(advice, [], "every brewer gives one change for every taste, in three languages");
  // whole beans: a number on your own grinder, moved by every cup
  assert.deepEqual(await G.page.evaluate(() => {
    const keep = [shots, setup.grinder, setup.simple], bad = []; shots = []; setup.ground = "whole"; const order = ["espresso", "moka", "v60", "drip", "french"];
    for (const id in GRINDERS) { setup.grinder = id; setup.simple = {}; const g = G(), at = order.map(k => startGrind(k).v).map(v => v === "" ? null : parseGrind(v, g));
      if (at.some((x, i) => i && x != null && (x < at[i - 1] || x > maxIdx(g))) || (at.includes(null) && at.some(x => x != null) && !/filter/i.test(g.how))) bad.push([id, at]); }
    for (const l of ["pt", "nl"]) { setup.lang = l; for (const id of ["encore", "bpro", "jurbi7", "none", "wilfasvartaroma"]) for (const k in METHODS) { setup.grinder = id; setup.simple = {}; for (const t of [grindFrom(k), ...brewSteps(k).map(s => s[1])]) if (trText(t) == null) bad.push([l, t]); } }
    [shots, setup.grinder, setup.simple] = keep; setup.lang = "en"; return bad.slice(0, 5);
  }), [], "every grinder goes from fine to coarse, in three languages");
  await G.page.evaluate(() => { globalThis.keepG = [shots, setup.simple]; shots = []; setup.simple = {}; setup.grinder = "encore"; setup.ground = "pre"; pickMethod("v60"); });
  await G.page.click("[data-ground=whole]");
  assert.equal(await G.page.inputValue("#sGrind"), "15", "a starting number for this grinder");
  await G.page.click("#logBrew"); assert.equal(await G.page.inputValue("[data-rf=grind]"), "15");
  await G.page.click("[data-q=taste] [data-v='-1']"); await G.page.click("[data-q=strength] [data-v='0']"); await G.page.click("#saveRate");
  assert.match(await G.page.textContent("#tip"), /Grind at 14 instead of 15/); await G.page.click("#again");
  assert.equal(await G.page.inputValue("#sGrind"), "14", "the next cup uses the finer setting");
  await G.page.fill("#sGrind", '"><img src=x onerror=alert(1)>'.slice(0, 12)); await G.page.press("#sGrind", "Tab");
  assert.equal(await G.page.evaluate(() => { const n = document.querySelectorAll("#recipe img").length; startGuide(); const m = document.querySelectorAll("#guide img").length; stopRun(); recipeStep("recipe"); return n + m; }), 0, "a typed setting stays text");
  await G.page.evaluate(() => { [shots, setup.simple] = globalThis.keepG; setup.ground = "pre"; save(); saveSetup(); });
  await G.page.evaluate(() => { shots.push({ id: 77, at: "2026-12-01T10:00", simple: true, style: "cold", grind: "pre-ground", dose: 20, yield: 160, time: 50400, taste: 0, strength: 0, cups: 1 }); save(); });
  await G.page.reload(); await G.page.waitForFunction(() => window.cafeLabReady);
  assert.equal(await G.page.evaluate(() => shots.find(s => s.id === 77).style), "cold", "a cold brew is still a cold brew after a restart");
  // the formula: type grams, the rest follows
  assert.deepEqual(await G.page.evaluate(() => {
    shots = []; setup.simple = {}; setup.ground = "pre"; const bad = [];
    for (const k in METHODS) for (const pack of PACK_ORDER) for (const mul of [1, 2]) {
      pickMethod(k); mset(k).pack = pack; const c = round(METHODS[k].c * mul, .5), std = METHODS[k]; setCoffee(k, c); renderRecipe();
      const a = amounts(k), steps = brewSteps(k), t = tempOf(k);
      if (a.c !== c || (!std.sizes && Math.abs(a.w / a.c - std.w / std.c) > .06 * std.w / std.c)) bad.push([k, pack, a]);
      if (steps.some(s => s[2] < 0) || (t != null && (t < 80 || t > 96)) || $("amtC").value !== String(c)) bad.push([k, pack, t, steps.map(s => s[2])]);
      for (const l of ["pt", "nl"]) { setup.lang = l; for (const x of [grindNote(k).t, ...planNotes(k), takes(k), planState(k), ...steps.flatMap(s => [s[0], s[1]])]) if (trText(x) == null) bad.push([l, x]); } setup.lang = "en";
    }
    return bad.slice(0, 5);
  }), [], "every brewer turns grams into a full recipe, in three languages");
  await G.page.evaluate(() => { setup.simple = {}; shots = []; pickMethod("v60"); });
  await G.page.click("[data-pack=medium]"); await G.page.fill("#amtC", "18");
  assert.deepEqual(await G.page.evaluate(() => [$("amtC").value, $("amtW").value, tempOf("v60")]), ["18", "300", 93], "water follows the grams");
  await G.page.click("[data-pack=fine]");
  assert.deepEqual(await G.page.evaluate(() => [$("amtC").value, $("amtW").value, tempOf("v60")]), ["18", "300", 91], "a finer pack keeps the grams and cools the water");
  assert.deepEqual(await G.page.evaluate(() => { // the bag's robusta counts: "some" adds a note, 30% or more also cools the water
    const q = mset("v60"), o = [q.bean, q.pack], r = []; q.pack = "medium";
    for (const b of ["g-delta-universal", "chavena", "g-illy-espresso"]) { q.bean = b; r.push([tempOf("v60"), planNotes("v60").filter(t => /robusta/.test(t)).length]);
      for (const l of ["pt", "nl"]) { setup.lang = l; for (const t of planNotes("v60")) if (trText(t) == null) r.push([l, t]); } setup.lang = "en"; }
    [q.bean, q.pack] = o; return r;
  }), [[90, 1], [89, 1], [93, 0]], "a dark robusta blend gets cooler water and a robusta note, in three languages");
  await G.page.click("[data-pack=xfine]"); assert.match(await G.page.textContent("#packHint.noGo"), /clogs/);
  assert.deepEqual(await G.page.evaluate(() => {
    mset("v60").pack = "medium"; refit("v60"); const out = []; let id = 9000;
    for (const [taste, strength] of [[-1, 0], [1, 0], [0, 1], [0, -1], [0, 0]]) { const a = amounts("v60"), s = { id: id++, at: "2026-12-24T10:00", simple: true, style: "v60", grind: "pre-ground", gsize: "medium", dose: a.c, yield: a.w, cups, time: 180, temp: tempOf("v60"), dt: 0, taste, strength }; shots.push(s); applyNext("v60", s, a.c); out.push([amounts("v60").c, amounts("v60").w, tempOf("v60")]); }
    return [...out, planState("v60")];
  }), [[18, 300, 95], [18, 300, 94], [18, 330, 94], [18, 315, 94], [18, 315, 94], "Dialled in"], "sour then bitter goes in between, and the grams stay");
  assert.deepEqual(await G.page.evaluate(() => {
    shots = []; const s = { style: "v60", simple: true, dose: 15, yield: 250, cups: 1, temp: 93, grind: "pre-ground", gsize: "medium", taste: 0, strength: 0 }, n = o => { const x = dialNext("v60", { ...s, ...o }); return [x.w, x.temp]; };
    return [n({ taste: 1 }), n({ taste: .5 }), n({ strength: 1 }), n({ strength: .5 }), tasteWord({ ...s, taste: .5 }), strengthWord({ strength: -.5 })];
  }), [[250, 91], [250, 92], [275, 93], [265, 93], "A bit bitter", "A bit weak"], "an in-between taste gets a smaller change");
  await G.page.evaluate(() => { shots = []; setup.simple = {}; save(); saveSetup(); show("journal"); });
  await G.page.click("#logAny"); await G.page.click("[data-logm=french]");
  await G.page.click("[data-q=taste] [data-v='0.5']"); await G.page.click("[data-q=strength] [data-v='0']"); await G.page.click("#saveRate");
  assert.deepEqual(await G.page.evaluate(() => [shots.at(-1).style, shots.at(-1).taste]), ["french", 0.5], "a coffee can be logged from the journal, with an in-between taste");
  await G.page.evaluate(() => { openShot(shots.at(-1).id); }); await G.page.click("[data-editbrew]");
  assert.equal(await G.page.getAttribute("[data-q=taste] [data-v='0.5']", "aria-pressed"), "true", "correcting a cup keeps the in-between taste");
  // spoons instead of a scale, and one cup next to another
  await G.page.evaluate(() => { shots = []; setup.simple = {}; setup.ground = "pre"; save(); saveSetup(); pickMethod("v60"); });
  await G.page.click("[data-msr=tbsp]"); assert.equal(await G.page.textContent("#amtC"), "3", "15 g is 3 tablespoons");
  await G.page.click("[data-amt=c][data-dir='1']"); assert.deepEqual(await G.page.evaluate(() => amounts("v60")), { c: 17.5, w: 292 }, "half a spoon more, and the water follows");
  await G.page.click("[data-msr=tsp]"); await G.page.click("#logBrew"); assert.equal(await G.page.inputValue("[data-rf=c]"), "10.5");
  assert.equal(await G.page.evaluate(() => { const [a, b] = document.querySelectorAll("[data-q=taste] .rbtn"), r = a.getBoundingClientRect(), q = b.parentElement; q.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1, clientX: r.left + 9, clientY: r.bottom + 1 })); return a.getAttribute("aria-pressed"); }), "true", "a tap in the gap counts for the nearest choice");
  await G.page.fill("[data-rf=c]", "9"); await G.page.click("[data-q=taste] [data-v='-1']"); await G.page.click("[data-q=strength] [data-v='0']"); await G.page.click("#saveRate");
  assert.equal(await G.page.evaluate(() => shots.at(-1).dose), 15, "spoons are kept as grams");
  await G.page.click("#again"); assert.equal(await G.page.locator("#cmpBox th[scope=col]").count(), 2, "last cup next to the next one");
  await G.page.click("#logBrew"); await G.page.click("[data-q=taste] [data-v='0']"); await G.page.click("[data-q=strength] [data-v='0']"); await G.page.click("#saveRate");
  assert.match(await G.page.textContent("#tip"), /Better than the cup before/); await G.page.click("#again");
  assert.equal(await G.page.locator("#cmpBox th[scope=col]").count(), 3); assert.ok(await G.page.locator("#cmpBox td.chg").count() > 0, "what changed is marked");
  assert.deepEqual(await G.page.evaluate(() => { // every tip and step in spoons, in three languages
    const bad = []; for (const sp of ["tbsp", "tsp"]) { setup.spoon = sp; for (const k in METHODS) { setup.simple = {}; pickMethod(k); const a = amounts(k);
      for (const taste of [-1, 0, 1]) for (const strength of [-1, 0, 1]) { const x = dialNext(k, { style: METHODS[k].style, simple: true, dose: a.c, yield: a.w, cups, time: k === "espresso" ? 28 : 240, temp: METHODS[k].temp, grind: "pre-ground", gsize: "medium", taste, strength });
        for (const l of ["pt", "nl"]) { setup.lang = l; for (const t of [...x.heads, x.why, ...planNotes(k), ...brewSteps(k).map(s => s[1])]) if (trText(t) == null) bad.push([l, t]); } setup.lang = "en"; if (x.heads.some(h => /\d g\b/.test(h))) bad.push(x.heads); } } }
    setup.noScale = false; return bad.slice(0, 5); }), [], "tips in spoons");
  // learning: a new coffee starts from what this person liked, one cup counts for half; two cups on both sides narrow it down
  assert.deepEqual(await G.page.evaluate(() => { const mk = (id, o) => ({ id, at: "2026-12-24T10:00", simple: true, style: "v60", grind: "pre-ground", gsize: "medium", cups: 1, dose: 15, yield: 250, temp: 93, time: 180, dt: 0, taste: 0, strength: 0, ...o });
    setup.simple = {}; shots = []; const none = learned("v60").n; shots = [mk(1, { bean: "gone", temp: 97, yield: 220 })]; const one = learned("v60"), other = learned("french"); mset("v60").bean = "g-illy-espresso"; pickMethod("v60"); dialBag("v60"); renderRecipe(); const rec = [tempOf("v60") - formulaNow("v60").temp, amounts("v60").w < 250, planState("v60")]; resetDial("v60"); const reset = [amounts("v60").w, offs("v60").temp];
    shots = [mk(1, { taste: -1, temp: 92 }), mk(2, { taste: 1, temp: 98 }), mk(3, { taste: .5, temp: 95 })]; const b = dialNext("v60", shots[2]).temp;
    setup.simple = {}; shots = []; return [none, one.temp, one.ratio < 1 && one.ratio > .9, other.temp, other.ratio > one.ratio, rec, reset, b]; }), [0, 2, true, 0, true, [2, true, "Learned from your cups"], [250, 0], 94], "the app learns from liked cups");
  await G.page.evaluate(() => { setup.lang = "en"; save(); saveSetup(); });
  // the chart: every drink and brew method, each around its own recipe; a coffee; an empty state; hostile names stay text
  assert.deepEqual(await G.page.evaluate(() => { const bad = [], keep = [shots, beans, setup.simple, sm, cups]; setup.simple = {}; shots = [];
    for (const k in METHODS) for (const n of METHODS[k].sizes || Array.from({ length: METHODS[k].max }, (_, i) => i + 1)) { sm = k; cups = n; const a = stdAmounts(k, cups), b = chBox(METHODS[k].style, a.c), t = k === "cold" ? 50400 : k === "kyoto" ? hrsOf(k) * 3600 : timed(brewSteps(k)), r = a.w / a.c; if (r < b.lo || r > b.hi || (!b.free && (t < b.tLo || t > b.tHi))) bad.push([k, n, r, t]); const st = STYLES[METHODS[k].style]; if (st.lo !== b.lo || st.hi !== b.hi) bad.push("two targets " + k); if (!CH_SURE[METHODS[k].style] || !CH_SRC[METHODS[k].style]) bad.push("no source " + k); }
    beans = [...beans, { id: "x1", name: "<img src=x onerror=alert(1)>", roast: "medium" }];
    show("hist"); const opts = [...$("chStyle").options].map(o => o.value); for (const k in METHODS) if (!opts.includes(METHODS[k].style)) bad.push("missing " + k);
    const mk = (id, o) => ({ id, at: "2026-12-24T10:00", simple: true, style: "moka", grind: "pre-ground", bean: "x1", dose: 14, yield: 130, time: 240, taste: 0, strength: 0, cups: 3, ...o });
    chSel.style = "moka"; chSel.bean = ""; renderHist(); if ($("chNone").hidden) bad.push("no empty state");
    shots = [mk(1, {}), mk(2, { time: 250 }), mk(3, { time: null }), mk(4, { style: "espresso", dose: 18, yield: 36, time: 26 })]; chSel.bean = "x1"; renderHist(); if (document.querySelectorAll("#chart g[data-j]").length !== 3 || $("chart").querySelector(".chSweet") || $("chNoTime").hidden) bad.push("moka dots");
    shots.push(mk(5, { time: 230 })); renderHist(); if (!$("chart").querySelector(".chSweet")) bad.push("no sweet spot");
    // a moka pot is never judged by its time; a cup called just right outside the box makes the box bigger, a slip far outside doesn't
    const inBox = s => { const v = chView("moka", [s]); return v.fx(s) >= v.box[0] && v.fx(s) <= v.box[1] && v.fy(s) >= v.box[2] && v.fy(s) <= v.box[3]; };
    if (!inBox(mk(6, { time: 100 })) || !inBox(mk(6, { time: 640, yield: 100 }))) bad.push("moka time judged");
    if (chOwn(chBox("moka"), [mk(6, { yield: 84 })])?.lo !== 6 || chOwn(chBox("moka"), [mk(6, { yield: 30 })]) || chOwn(chBox("moka"), [mk(6, { yield: 84, taste: 1 })])) bad.push("own box");
    shots.push(mk(7, { yield: 84 })); renderHist(); if (!$("chart").querySelector(".chOwn") || !/cup/.test($("chTips").textContent)) bad.push("own box not drawn");
    // only the coffee that came out is known: the water in is worked out from it
    editBrew(7); $("outSwap").click(); if (rateState.f.out !== 84 || inOf("moka", rateState.f) !== 105) bad.push(["out", rateState.f]); for (const l of ["pt", "nl"]) for (const e of document.querySelectorAll("#rate .field span,#outSwap")) { if (trText(e.textContent) == null && !(e.textContent in (l === "pt" ? PT : NL))) bad.push([l, e.textContent]); } $("saveRate").click(); if (shots.find(x => x.id === 7).yield !== 105) bad.push("not saved"); shots = shots.filter(x => x.id !== 7); show("hist"); chSel.style = "moka";
    chSel.style = "all"; renderHist(); if (document.querySelectorAll("#chart g[data-j]").length !== 5) bad.push("all"); if (/NaN|undefined/.test($("tab-hist").innerHTML)) bad.push("NaN"); if (document.querySelector("#tab-hist img")) bad.push("html");
    for (const l of ["pt", "nl"]) for (const st of opts) for (const xs of [shots, []]) { const all = shots; shots = xs; setup.lang = "en"; chSel.style = st; renderHist(); setup.lang = l; for (const e of document.querySelectorAll("#chart text,#chHint,#chartBox,#chNone b,#chNone p,#chNone button,#chNoTime,#chTapHint,#chTips li,#chSure b,#chSure p")) { const t = e.textContent; if (t && !/^[\d:.sh –]+$/.test(t) && trText(t) == null) bad.push([l, t]); } shots = all; }
    setup.lang = "en"; [shots, beans, setup.simple, sm, cups] = keep; chSel.style = "phin"; chSel.bean = ""; shots = []; renderHist(); return bad.slice(0, 5); }), [], "the chart works for every way of making coffee");
  await G.page.click("[data-chmake=phin]"); assert.equal(await G.page.evaluate(() => sm + page), "phinrecipe", "an empty chart leads to the recipe");
  console.log("✔ dial-in for every brewer, formula from grams, ground packs, correcting a brew");

  // 11. Content Security Policy: no violations anywhere
  for (const [n, d] of [["A", A], ["B", B], ["C", C], ["D", D], ["E", E], ["F", F], ["G", G]]) {
    const v = await d.page.evaluate(() => window.__csp);
    if (v.length) problems.push(`${n} CSP: ${v.join(" | ")}`);
  }
  if (problems.length) { console.log("Problems:\n" + problems.join("\n")); process.exitCode = 1; }
  else console.log("✔ no CSP violations, page errors or console errors");
} catch (e) {
  console.error("✖", e.message); if (problems.length) console.log(problems.join("\n")); process.exitCode = 1;
} finally {
  for (const c of open) await c.close().catch(() => {}); // an open browser would keep the test (and the emulators) running
  server.kill(); rmSync(dir, { recursive: true, force: true });
}

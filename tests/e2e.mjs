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

const problems = [];
async function device(name, seed) {
  const ctx = await engine.launchPersistentContext("", { serviceWorkers: "block", ...(BROWSER === "webkit" ? PHONE : {}) });
  await ctx.addInitScript(s => {
    window.__csp = [];
    document.addEventListener("securitypolicyviolation", e => window.__csp.push(e.violatedDirective + " " + e.blockedURI));
    if (!localStorage.getItem("__seeded")) {
      localStorage.setItem("__seeded", "1");
      localStorage.setItem("tourDone", "1");
      for (const [k, v] of Object.entries(s || {})) localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
    }
  }, seed);
  const page = await ctx.newPage();
  page.on("pageerror", e => problems.push(`${name} pageerror: ${e.message}`));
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
  await A.page.click("#whoBtn");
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
  await B.page.click("#whoBtn");
  await B.page.click("#acctIn");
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
  await B.page.evaluate(() => { shots.push({ id: Date.now(), at: "2026-12-11T09:00", bean: "b1", style: "espresso", dose: 18, yield: 38, time: 28, temp: 93, grind: "12", taste: 0 }); save(); });
  await A.page.waitForFunction(() => JSON.parse(localStorage.getItem("shots") || "[]").length === 2, null, { timeout: 15000 });
  console.log("✔ a shot logged on B appears on A");

  // 5. Account screen, download, then delete the account from A
  await A.page.click("#whoBtn");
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

  // 6. A device from the name-only era is moved over and its anonymous login removed
  const C = await device("C", { setup, who: "ana", whoName: "Ana" });
  await C.page.waitForTimeout(1500);
  assert.equal(await C.page.evaluate(() => localStorage.getItem("who")), null);
  await C.page.click("#whoBtn");
  assert.match(await C.page.textContent("#whoBody"), /Signing in with just a name has ended/);
  console.log("✔ old name-only devices see the move notice");

  // 7. Content Security Policy: no violations anywhere
  for (const [n, d] of [["A", A], ["B", B], ["C", C]]) {
    const v = await d.page.evaluate(() => window.__csp);
    if (v.length) problems.push(`${n} CSP: ${v.join(" | ")}`);
  }
  await A.ctx.close(); await B.ctx.close(); await C.ctx.close();
  if (problems.length) { console.log("Problems:\n" + problems.join("\n")); process.exitCode = 1; }
  else console.log("✔ no CSP violations, page errors or console errors");
} catch (e) {
  console.error("✖", e.message); if (problems.length) console.log(problems.join("\n")); process.exitCode = 1;
} finally {
  server.kill(); rmSync(dir, { recursive: true, force: true });
}

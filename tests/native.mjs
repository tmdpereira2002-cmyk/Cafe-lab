// Tests native.js (the iPhone app glue) in Chromium with a fake Capacitor bridge, on the files
// that ship in the app (www/). The real bridge is tested in the iOS Simulator job of ios.yml.
// Run: npm run test:native   (needs Playwright, like the e2e test)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const www = new URL("../www/", import.meta.url).pathname;
if (!existsSync(www + "index.html")) { console.error("Run npm run ios:www first"); process.exit(1); }
const server = spawn("python3", ["-m", "http.server", "8766", "--bind", "127.0.0.1"], { cwd: www, stdio: "ignore" });
await new Promise(r => setTimeout(r, 800));
const URL0 = "http://127.0.0.1:8766/index.html";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
const setup = { grinder: "custom", machine: "custom", drink: "espresso", dose: 18, done: true, mode: "pro", units: "C", lang: "en", cg: {}, cm: {}, sec: {}, simple: {} };

// A stand-in for the native bridge: records every plugin call; `fail` makes a plugin method reject.
function fakeBridge(opts) {
  window.__calls = [];
  window.__csp = [];
  document.addEventListener("securitypolicyviolation", e => window.__csp.push(e.violatedDirective + " " + e.blockedURI));
  if (!localStorage.getItem("__seeded")) { localStorage.setItem("__seeded", "1"); localStorage.setItem("tourDone", "1"); localStorage.setItem("setup", JSON.stringify(opts.setup)); }
  if (!opts.native) return;
  const plugin = (name, methods) => Object.fromEntries(methods.map(m => [m, async arg => {
    window.__calls.push([name + "." + m, arg]);
    const f = (window.__fail || {})[name + "." + m];
    if (f) throw new Error(f);
    if (m === "writeFile") return { uri: "file:///cache/" + arg.path };
    return {};
  }]));
  const Plugins = opts.plugins ? {
    Haptics: plugin("Haptics", ["impact", "notification"]),
    Share: plugin("Share", ["share"]),
    Filesystem: plugin("Filesystem", ["writeFile", "deleteFile"]),
    Browser: plugin("Browser", ["open"]),
    SystemBars: plugin("SystemBars", ["setStyle"]),
    // in-app purchases: a tiny StoreKit stand-in that remembers what was bought
    NativePurchases: (() => {
      const owned = [], rec = (m, a) => window.__calls.push(["NativePurchases." + m, a]);
      const fail = m => (window.__fail || {})["NativePurchases." + m];
      const P = { "cafelab.pro.monthly": "€2,99", "cafelab.pro.yearly": "€19,99", "cafelab.pro.lifetime": "€49,99" };
      return {
        getProducts: async a => { rec("getProducts", a); if (fail("getProducts")) throw new Error(fail("getProducts")); return { products: a.productIdentifiers.filter(i => P[i]).map(i => ({ identifier: i, title: i, priceString: P[i], price: 1, currencyCode: "EUR" })) }; },
        purchaseProduct: async a => { rec("purchaseProduct", a); if (fail("purchaseProduct")) throw new Error(fail("purchaseProduct")); const t = { transactionId: "t" + owned.length, productIdentifier: a.productIdentifier, purchaseDate: new Date().toISOString(), willCancel: false, isActive: true, ...(a.productType === "subs" ? { expirationDate: new Date(Date.now() + 30 * 864e5).toISOString() } : {}) }; owned.push(t); return t; },
        getPurchases: async a => { rec("getPurchases", a); return { purchases: owned.slice() }; },
        restorePurchases: async () => { rec("restorePurchases"); },
        manageSubscriptions: async () => { rec("manageSubscriptions"); },
        addListener: async () => ({ remove: async () => {} }),
      };
    })()
  } : {};
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins };
}

const problems = [];
async function open(browser, name, opts) {
  const ctx = await browser.newContext({ serviceWorkers: "block", userAgent: IPHONE, viewport: { width: 390, height: 844 }, acceptDownloads: true });
  await ctx.addInitScript(fakeBridge, { setup, ...opts });
  const page = await ctx.newPage();
  page.on("pageerror", e => problems.push(`${name} pageerror: ${e.message}`));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) problems.push(`${name} console: ${m.text()}`); });
  await page.goto(URL0);
  await page.waitForTimeout(3000); // the install bar decides after 2.5 s
  return { ctx, page, calls: () => page.evaluate(() => window.__calls.splice(0)) };
}
const names = calls => calls.map(c => c[0]);
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
try {
  // 1. On the web, native.js does nothing
  const W = await open(browser, "web", { native: false });
  assert.equal(await W.page.evaluate(() => typeof window.cafeNative), "undefined");
  assert.equal(await W.page.evaluate(() => !!document.getElementById("nativeBar")), false, "no status bar strip on the web");
  assert.equal(await W.page.evaluate(() => LEARN.find(l => l[0] === "phone")[1]), "Use it like an app");
  assert.ok(await W.page.evaluate(() => !!document.querySelector(".instBar:not([hidden])")), "web on iPhone still shows the install hint");
  await W.ctx.close();
  console.log("✔ on the web native.js is inert and the install hint stays");

  // 2. In the app: no install hints, the lesson about installing is replaced, status bar follows the theme
  const A = await open(browser, "app", { native: true, plugins: true });
  assert.equal(await A.page.evaluate(() => !!document.querySelector(".instBar:not([hidden])")), false, "no install bar");
  assert.equal(await A.page.evaluate(() => !!document.getElementById("installBox")), false, "no install box in Setup");
  assert.equal(await A.page.evaluate(() => [...document.querySelectorAll(".appLink")].every(e => e.hidden)), true, "no 'install the app' link");
  assert.equal(await A.page.evaluate(() => LEARN.find(l => l[0] === "phone")[1]), "Keep your log safe");
  assert.ok(!(await A.page.textContent("#learnCards")).includes("Use it like an app"));
  // the page starts below the status bar, with a strip in the page colour behind it
  assert.deepEqual(await A.page.evaluate(() => { const b = getComputedStyle(document.body, "::before"); return [b.position, b.top, b.pointerEvents, getComputedStyle(document.body).paddingTop]; }), ["fixed", "0px", "none", "20px"]);
  let c = await A.calls();
  assert.deepEqual(c.filter(x => x[0] === "SystemBars.setStyle").map(x => x[1].style), ["LIGHT"]);
  await A.page.emulateMedia({ colorScheme: "dark" });
  await A.page.waitForTimeout(200);
  assert.deepEqual((await A.calls()).filter(x => x[0] === "SystemBars.setStyle").map(x => x[1].style), ["DARK"]);
  await A.page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  await A.page.waitForTimeout(200);
  assert.deepEqual((await A.calls()).filter(x => x[0] === "SystemBars.setStyle").map(x => x[1].style), ["LIGHT"]);
  console.log("✔ app: no install hints, lesson replaced, status bar follows the theme");

  // 3. Haptics: shot timer start and stop (tapping the icon inside the button), and a saved shot
  await A.page.evaluate(() => show("log"));
  await A.page.click("#timerBtn svg");
  await A.page.waitForTimeout(300);
  await A.page.click("#timerBtn svg");
  c = await A.calls();
  assert.deepEqual(c.filter(x => x[0].startsWith("Haptics")), [["Haptics.impact", { style: "MEDIUM" }], ["Haptics.notification", { type: "SUCCESS" }]]);
  await A.page.fill("#grind", "12");
  await A.page.fill("#time", "28");
  await A.page.click("#saveBtn");
  await A.page.waitForTimeout(800); // the app moves to the Dial-in tab after saving
  assert.deepEqual((await A.calls()).filter(x => x[0].startsWith("Haptics")), [["Haptics.impact", { style: "LIGHT" }]]);
  console.log("✔ haptics on timer start/stop and on a saved shot");

  // 4. Download backup goes to the share sheet, and the file holds the backup
  await A.page.evaluate(() => show("hist"));
  let downloaded = false;
  A.page.on("download", () => { downloaded = true; });
  await A.page.click("#backupFile");
  await A.page.waitForTimeout(300);
  c = await A.calls();
  assert.deepEqual(names(c), ["Filesystem.writeFile", "Share.share", "Filesystem.deleteFile"]);
  const w = c[0][1];
  assert.match(w.path, /^cafe-lab-data-\d{4}-\d\d-\d\d\.json$/);
  assert.equal(w.directory, "CACHE"); assert.equal(w.encoding, "utf8");
  const backup = JSON.parse(w.data);
  assert.equal(backup.app, "bica-lab"); assert.equal(backup.shots.length, 1);
  assert.deepEqual(c[1][1].files, ["file:///cache/" + w.path]);
  assert.match(await A.page.textContent("#toast"), /Done\. You can restore it from this file in History\./);
  assert.equal(downloaded, false, "no browser download in the app");
  // cancelling the share sheet says nothing; a failure says what to do instead (in Portuguese here)
  await A.page.evaluate(() => { window.__fail = { "Share.share": "Share canceled" }; document.getElementById("toast").textContent = ""; });
  await A.page.click("#backupFile"); await A.page.waitForTimeout(300);
  assert.equal((await A.page.textContent("#toast")).trim(), "");
  assert.deepEqual(names(await A.calls()), ["Filesystem.writeFile", "Share.share", "Filesystem.deleteFile"]);
  await A.page.evaluate(() => { window.__fail = { "Share.share": "Error sharing item" }; setLang("pt"); });
  await A.page.waitForTimeout(300);
  await A.page.click("#backupFile"); await A.page.waitForTimeout(300);
  assert.match(await A.page.textContent("#toast"), /Não foi possível abrir a partilha/);
  await A.calls();
  console.log("✔ backups open the share sheet; cancel is quiet; errors are explained (PT checked)");

  // 5. Legal pages open from the published site in the in-app browser; the app page stays.
  //    Offline, the copy inside the app opens if there is one (a stand-in page here), else the site.
  await A.page.evaluate(() => document.querySelector('a[href="privacy.html"]').click());
  await A.page.waitForTimeout(300);
  assert.deepEqual(await A.calls(), [["Browser.open", { url: "https://tmdpereira2002-cmyk.github.io/Cafe-lab/privacy.html" }]]);
  assert.equal(A.page.url(), URL0);
  const csp = await A.page.evaluate(() => window.__csp);
  assert.deepEqual(csp, [], "no CSP violations");
  await A.page.evaluate(() => Object.defineProperty(navigator, "onLine", { get: () => false, configurable: true })); // offline, but the app's own files still load
  await A.page.evaluate(() => { const a = document.createElement("a"); a.href = "no-such-page.html"; document.body.append(a); a.click(); });
  await A.page.waitForTimeout(300);
  assert.deepEqual(await A.calls(), [["Browser.open", { url: "https://tmdpereira2002-cmyk.github.io/Cafe-lab/no-such-page.html" }]]);
  writeFileSync(www + "native-test-page.html", "<!doctype html><title>local</title><p>local copy</p>");
  await A.page.evaluate(() => { const a = document.createElement("a"); a.href = "native-test-page.html"; document.body.append(a); a.click(); });
  await A.page.waitForURL(/native-test-page\.html$/, { timeout: 5000 });
  assert.deepEqual(await A.calls(), []);
  await A.ctx.close();
  console.log("✔ legal pages open in the in-app browser, or from the app's own copy when offline");

  // 6. A bridge without the plugins: everything falls back to the web behaviour
  const B = await open(browser, "app without plugins", { native: true, plugins: false });
  await B.page.evaluate(() => show("hist"));
  const [dl] = await Promise.all([B.page.waitForEvent("download"), B.page.click("#backupFile")]);
  assert.equal(JSON.parse(readFileSync(await dl.path(), "utf8")).app, "bica-lab");
  await B.page.evaluate(() => show("log"));
  await B.page.click("#timerBtn"); await B.page.click("#timerBtn");
  await B.ctx.close();
  console.log("✔ without plugins the app falls back to a normal download");

  // 7. Café Lab Pro: hidden on the web; in the app, prices from the store, buy, restore, manage
  const W2 = await open(browser, "web pro", { native: false });
  assert.deepEqual(await W2.page.evaluate(() => [window.cafePro.available, window.cafePro.active(), !!document.getElementById("proBox")]), [false, false, false]);
  await W2.ctx.close();
  const P = await open(browser, "app pro", { native: true, plugins: true });
  assert.equal(await P.page.evaluate(() => window.cafePro.active()), false);
  await P.calls();
  await P.page.click("#setupBtn");
  await P.page.waitForSelector('#proBox [data-pro="buy"]');
  if (process.env.SHOT) await P.page.locator("#proBox").screenshot({ path: process.env.SHOT.replace(".png", "-plans.png") });
  const proText = await P.page.textContent("#proBox");
  for (const t of ["Café Lab Pro", "€2,99", "€19,99", "€49,99", "Restore purchases", "renew automatically", "Terms of use"]) assert.ok(proText.includes(t), t);
  assert.deepEqual(names(await P.calls()).filter(n => n === "NativePurchases.getProducts").length, 2, "prices load when Settings opens");
  await P.page.evaluate(() => { window.__fail = { "NativePurchases.purchaseProduct": "User cancelled" }; document.getElementById("toast").textContent = ""; });
  await P.page.click('#proBox [data-id="cafelab.pro.yearly"]'); await P.page.waitForTimeout(300);
  assert.equal((await P.page.textContent("#toast")).trim(), "", "a cancelled purchase says nothing");
  assert.equal(await P.page.evaluate(() => window.cafePro.active()), false);
  await P.page.evaluate(() => { window.__fail = {}; window.__pro = []; window.cafePro.onChange(on => window.__pro.push(on)); });
  await P.page.click('#proBox [data-id="cafelab.pro.yearly"]'); await P.page.waitForTimeout(300);
  assert.deepEqual((await P.calls()).find(x => x[0] === "NativePurchases.purchaseProduct")[1], { productIdentifier: "cafelab.pro.yearly", productType: "subs", quantity: 1 });
  assert.deepEqual(await P.page.evaluate(() => [window.cafePro.active(), window.__pro]), [true, [true]]);
  assert.match(await P.page.textContent("#proBox"), /Pro is on\..*Renews on/s);
  if (process.env.SHOT) await P.page.locator("#proBox").screenshot({ path: process.env.SHOT });
  await P.page.click('#proBox [data-pro="manage"]'); await P.page.waitForTimeout(100);
  assert.ok(names(await P.calls()).includes("NativePurchases.manageSubscriptions"));
  // Portuguese and Dutch texts
  await P.page.evaluate(() => setLang("nl")); await P.page.waitForTimeout(200);
  assert.match(await P.page.textContent("#proBox"), /Pro staat aan/);
  await P.page.evaluate(() => setLang("en"));
  // a damaged saved hint never turns Pro on by itself, and StoreKit's answer wins at the next launch
  await P.page.evaluate(() => localStorage.setItem("cafeLabPro", JSON.stringify({ active: "yes", product: "<img src=x onerror=alert(1)>" })));
  await P.page.reload(); await P.page.waitForTimeout(1500);
  assert.equal(await P.page.evaluate(() => window.cafePro.active()), false, "fake bridge forgets purchases on reload");
  assert.equal(await P.page.evaluate(() => JSON.parse(localStorage.getItem("cafeLabPro")).active), false);
  await P.ctx.close();
  console.log("✔ Pro: hidden on the web; prices, buy, cancel and manage in the app");

  if (problems.length) { console.log("Problems:\n" + problems.join("\n")); process.exitCode = 1; }
  else console.log("✔ no page errors or console errors");
} catch (e) {
  console.error("✖", e.stack || e.message); if (problems.length) console.log(problems.join("\n")); process.exitCode = 1;
} finally {
  await browser.close(); server.kill(); rmSync(www + "native-test-page.html", { force: true });
}

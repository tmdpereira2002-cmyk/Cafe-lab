// What you type, and what is found, stays above the on-screen keyboard (keyboard.js).
// A test browser has no real keyboard, so its two kinds are imitated: one that slides over the page (iPhone, iPad, Chrome on Android)
// and one that makes the page smaller (some other Android browsers).
// Run: npm run test:keyboard   (nothing leaves this computer; SHOTS=folder also saves pictures)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname, SHOTS = process.env.SHOTS;
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(0, "127.0.0.1", r));
const KIND = process.env.E2E_BROWSER || "chromium", browser = await pw[KIND].launch();
const DEVICES = [["iPhone", 390, 664, 336], ["small Android phone", 360, 640, 290], ["phone on its side", 844, 390, 210], ["iPad", 820, 1106, 400], ["tablet on its side", 1180, 800, 420], ["Android, page gets smaller", 360, 740, 290, true], ["iPhone, Safari moves the page", 390, 664, 336, false, 250]];
const problems = [];
let fields = 0;
const pages = await Promise.allSettled(DEVICES.map(async ([name, width, height, kb, shrinks, moves = 0]) => { // side by side: faster
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, serviceWorkers: "block", reducedMotion: "reduce" }), p = await ctx.newPage();
  p.on("pageerror", e => problems.push(e.message));
  await p.route("**/*.cloudfunctions.net/**", r => r.abort());
  await p.addInitScript(() => {
    const real = window.visualViewport, v = Object.assign(new EventTarget(), { kb: 0, offsetTop: 0, offsetLeft: 0, scale: 1, moves: 0, eye: () => v.pageTop + document.documentElement.getBoundingClientRect().top });
    Object.defineProperties(v, { height: { get: () => innerHeight - v.kb }, width: { get: () => innerWidth }, pageTop: { get: () => scrollY + (v.moves ? 0 : v.offsetTop) } });
    real.addEventListener("resize", () => v.dispatchEvent(new Event("resize")));
    Object.defineProperty(window, "visualViewport", { value: v });
    window.keys = (h, top = 0) => { v.kb = h; v.offsetTop = top; v.dispatchEvent(new Event("resize")); };
    // iPhone: Safari reports that it moved the page, but its measurements moved along, and fixed windows are drawn that much higher
    window.iPhone = n => { v.moves = n; const st = document.createElement("style"); st.textContent = `html.kbOpen dialog[open]{translate:0 -${n}px}`; document.head.append(st); };
    localStorage.setItem("tourDone", "2"); localStorage.setItem("beans", JSON.stringify([{ id: "mine", roaster: "", name: "My beans", roast: "medium", robusta: null, startTemp: 92 }]));
    localStorage.setItem("setup", JSON.stringify({ grinder: "encore", machine: "bambino", drink: "espresso", dose: 18, done: true, mode: "pro", units: "C", lang: "en", langSet: true, ground: "whole" }));
  });
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html`); await p.waitForFunction(() => window.cafeLabReady === true); if (moves) await p.evaluate(n => iPhone(n), moves);
  const keyboard = async (up, top = 0) => { if (shrinks) await p.setViewportSize({ width, height: up ? height - kb : height }); else await p.evaluate(([h, t]) => keys(h, t), [up ? kb : 0, up && moves || top]); await p.waitForTimeout(80); };
  const look = sel => p.locator(sel).first().evaluate(e => { const r = e.getBoundingClientRect(), v = visualViewport, x = Math.max(1, Math.min(innerWidth - 2, r.left + r.width / 2)), hit = document.elementFromPoint(x, r.top + Math.min(r.height / 2, 20)); return r.top >= v.eye() - 1 && Math.min(r.bottom, r.top + 60) <= v.eye() + v.height + 1 && !!hit && (hit === e || e.contains(hit) || !!hit.closest("label")?.contains(e)); });
  const seen = async sel => { for (let i = 0; i < 12; i++) { if (await look(sel)) return true; await p.waitForTimeout(60); } return false; }; // a phone needs a moment to settle too
  const shot = n => SHOTS && p.screenshot({ path: join(SHOTS, `${name.replace(/\W+/g, "-")}-${n}.png`) });
  // finding a coffee: the box and the first coffees found are both above the keyboard
  await p.evaluate(() => show("beans")); await p.tap("#fcQ"); await keyboard(true); await p.keyboard.type("lavazza"); await p.waitForSelector("#fcOut [data-fc]"); await p.waitForTimeout(450); await shot("find");
  assert.ok(await seen("#fcQ"), `${name}: the coffee search box is visible`); await p.locator("#fcOut [data-fc]").first().evaluate(b => { let c = b; while (c.parentElement.id !== "fcOut" && !/avazza/.test(c.innerText)) c = c.parentElement; c.dataset.first = "1"; }); assert.ok(await seen("[data-first]"), `${name}: the first coffee found is visible`);
  assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById("nav")).visibility), "hidden", `${name}: no menu bar between the field and the keyboard`);
  await p.evaluate(() => document.activeElement.blur()); await keyboard(false); await p.waitForTimeout(450);
  assert.deepEqual(await p.evaluate(() => [document.documentElement.className.includes("kb"), getComputedStyle(document.getElementById("nav")).visibility, getComputedStyle(document.documentElement).paddingBottom]), [false, "visible", "0px"], `${name}: all back when the keyboard closes`);
  // a choice list with a search box
  await p.evaluate(() => openSetup()); await p.waitForSelector("#setupDlg[open]"); const btn = p.locator("#setupDlg .pkBtn").first(); await btn.scrollIntoViewIfNeeded(); await btn.tap(); await p.tap(".pkSearch"); await keyboard(true, shrinks ? 0 : 40); await p.keyboard.type("ba"); await p.waitForTimeout(450); await shot("list");
  assert.ok(await seen(".pkSearch"), `${name}: the search box of a list is visible`); assert.ok(await seen(".pkList .pkRow"), `${name}: what the list found is visible`);
  const end = await p.evaluate(() => { const l = document.querySelector(".pkList"); l.scrollTop = 1e6; const r = l.lastElementChild.getBoundingClientRect(); return visualViewport.eye() + visualViewport.height - r.bottom; }); assert.ok(end >= -1, `${name}: the end of the list can be reached (${end})`);
  await p.keyboard.press("Escape"); await keyboard(false); await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await p.waitForTimeout(450);
  // a slow iPad moves the page once more, 2 seconds later: the field comes back. After a finger or wheel moved the page, it stays there.
  await p.evaluate(() => { show("learn"); scrollTo(0, 0); document.getElementById("learnSearch").focus(); }); await keyboard(true); await p.waitForTimeout(2000); const slide = () => p.evaluate(() => scrollBy({ top: 300, behavior: "instant" }));
  assert.ok(await seen("#learnSearch"), `${name}: the lesson search is visible`); await slide(); assert.ok(!(await look("#learnSearch")), `${name}: the page moved`); await p.waitForTimeout(250); assert.ok(await seen("#learnSearch"), `${name}: it comes back when the browser moves the page late`);
  await p.evaluate(() => document.dispatchEvent(new Event("touchmove"))); await slide(); await p.waitForTimeout(500); assert.ok(!(await look("#learnSearch")), `${name}: a finger may scroll the page away from the field`);
  await p.evaluate(() => document.activeElement.blur()); await keyboard(false); await p.waitForTimeout(450);
  // every other field of the app, on every page and in every window
  const each = async where => {
    const n = await p.evaluate(() => { const top = [...document.querySelectorAll("dialog[open]")].pop() || document.querySelector("main") || document.body; let n = 0; document.querySelectorAll("[data-kbt]").forEach(e => e.removeAttribute("data-kbt")); top.querySelectorAll("input,textarea").forEach(e => { if (!/^(button|checkbox|radio|range|file|color|date|hidden)$/.test(e.type) && !e.readOnly && !e.disabled && e.checkVisibility()) e.dataset.kbt = n++; }); return n; });
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll("[data-kbt]")].filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.id || e.outerHTML.slice(0, 90))), [], `${name}: iPhones zoom in on letters under 16px: ${where}`);
    for (let i = 0; i < n; i++) { const sel = `[data-kbt="${i}"]`; if (!(await p.locator(sel).count())) continue;
      await p.locator(sel).evaluate(e => e.focus()); await keyboard(true); await p.waitForTimeout(20); fields++;
      assert.ok(await seen(sel), `${name}: hidden while typing: ${where}, ${await p.locator(sel).evaluate(e => e.id || e.outerHTML.slice(0, 120))}`);
      if (i % 2) { await p.evaluate(() => document.activeElement.blur()); await keyboard(false); } } // also from one field straight to the next
    await p.evaluate(() => document.activeElement.blur()); await keyboard(false); await p.waitForTimeout(420); };
  for (const k of ["brew", "tools", "beans", "journal", "hist", "learn", "know", "you", "log", "dial"]) { await p.evaluate(k => { show(k); document.querySelectorAll("main details").forEach(d => { d.open = true; }); }, k); await p.waitForTimeout(60); await each(k); }
  await p.evaluate(() => { openSetup(); document.querySelectorAll("#setupDlg [hidden]").forEach(e => { e.hidden = false; }); }); await each("setup"); await p.evaluate(() => document.getElementById("setupDlg").close());
  await p.evaluate(() => { const d = document.getElementById("gearDlg"); d.showModal(); d.querySelectorAll("[hidden]").forEach(e => { e.hidden = false; }); }); await each("your own gear");
  await ctx.close(); console.log("ok", name);
}));
for (const r of pages) if (r.status === "rejected") throw r.reason;
{ // a computer without a touch screen: a smaller window is not a keyboard
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: "block" }), p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${server.address().port}/index.html`); await p.waitForFunction(() => window.cafeLabReady === true);
  await p.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); show("beans"); document.getElementById("fcQ").focus(); }); await p.setViewportSize({ width: 1200, height: 500 }); await p.waitForTimeout(100);
  if (await p.evaluate(() => !navigator.maxTouchPoints)) assert.equal(await p.evaluate(() => document.documentElement.classList.contains("kbOpen")), false); await ctx.close();
}
assert.deepEqual(problems, []); assert.ok(fields > 100, "fields tried: " + fields);
await browser.close(); server.close(); console.log("keyboard: all good,", fields, "fields");

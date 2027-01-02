// Presses every button, link, switch and list on every screen, like an impatient visitor. After each press: no error, nothing
// broken on the screen, nothing wider than the phone, and a small thing to press is never under something else.
// Run: npm run test:press   (nothing leaves this computer)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname;
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".json": "application/json" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(0, "127.0.0.1", r)); const port = server.address().port;
const browser = await pw[process.env.E2E_BROWSER || "chromium"].launch(), problems = [];
async function open(setup = {}, width = 390) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, serviceWorkers: "block", reducedMotion: "reduce", locale: "en-GB" }), p = await ctx.newPage();
  p.on("pageerror", e => problems.push(`${p.at || "start"}: ${e.message}`)); p.on("dialog", d => d.dismiss().catch(() => {}));
  ctx.on("page", x => { if (x !== p) x.close().catch(() => {}); }); // a link that opens a new tab
  await p.route("**/*", r => new URL(r.request().url()).hostname === "127.0.0.1" ? r.continue() : r.abort());
  await p.addInitScript(s => { if (localStorage.getItem("setup")) return; localStorage.setItem("tourDone", "2"); localStorage.setItem("setup", JSON.stringify(s));
    localStorage.setItem("beans", JSON.stringify([{ id: "mine", roaster: "", name: "My beans", roast: "medium", robusta: null, startTemp: 92 }, { id: "b2", roaster: "Example", name: "Two", roast: "dark", robusta: 30, startTemp: 90, roastDate: "2026-12-15" }]));
    const at = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 16);
    localStorage.setItem("shots", JSON.stringify(["espresso", "espresso", "espresso", "espresso", "ristretto", "drip", "moka", "espresso"].map((k, i) => ({ id: 1766e9 + i, at: at(8 - i), bean: i % 4 ? "mine" : "b2", style: k, drink: k, grinder: "encore", machine: "bambino", grind: "10", dose: 18, yield: k === "drip" ? 250 : 36, time: 26 + i % 3, temp: 93, pre: 3, taste: [0, 0, 1, 0, -1, 0, 0, 0][i], strength: 0, flavours: [], notes: "", _t: 1766e9, ...(k === "drip" || k === "moka" ? { simple: true } : {}) }))));
  }, { grinder: "encore", machine: "bambino", drink: "espresso", dose: 18, done: true, mode: "pro", units: "C", lang: "en", langSet: true, ground: "whole", ...setup });
  const start = async () => { await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForFunction(() => window.cafeLabReady === true); };
  await start(); p.start = start; p.saved = await p.evaluate(() => JSON.stringify(localStorage)); return p;
}
const ACT = "button,a[href],summary,select,[role=button],[role=tab],[role=slider],input[type=checkbox],input[type=radio]";
let pressed = 0;
async function everything(p, name, to) {
  const go = async () => { await p.evaluate(to[0], to[1]); await p.evaluate(() => document.querySelectorAll("main details").forEach(d => { if (d.checkVisibility() && !d.closest("#libBrowse")) d.open = true; })); };
  await go(); const count = await p.evaluate(a => [...document.querySelectorAll(a)].filter(e => e.closest("main") && e.checkVisibility()).length, ACT);
  for (let i = 0; i < Math.min(count, 70); i++) {
    p.at = `${name}, thing ${i}`;
    const look = () => p.evaluate(([a, i]) => { const e = [...document.querySelectorAll(a)].filter(e => e.closest("main") && e.checkVisibility())[i]; if (!e || e.disabled) return null;
      e.scrollIntoView({ block: "center", behavior: "instant" }); const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, top = document.elementFromPoint(x, y);
      return { w: (e.getAttribute("aria-label") || e.innerText || e.id || e.tagName).trim().slice(0, 40), sel: e.tagName === "SELECT", away: e.tagName === "A" && !/^#/.test(e.getAttribute("href")), x, y, by: top && `${top.tagName} ${top.id} ${top.getAttribute("class") || ""}`, free: !top || e.contains(top) || top.contains(e) || !!top.closest("label")?.contains(e) || !!e.closest("svg"), out: b.width > 0 && (b.right > innerWidth + 1 || b.left < -1) && !e.closest(".lessonRow,[style*=overflow]") && (() => { for (let n = e.parentElement; n; n = n.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(n).overflowX) && n !== document.body && n !== document.documentElement) return false; return true; })() }; }, [ACT, i]); let t = await look(); if (t && !t.free) { await p.waitForTimeout(400); t = await look(); } // something may still be moving
    if (!t) continue; p.at = `${name}, "${t.w}"`; pressed++;
    if (!t.free) problems.push(`${p.at} is under something else: ${t.by}`); if (t.out) problems.push(`${p.at} sticks out of the screen`);
    if (t.away) continue; // another page: nothing to press
    if (t.sel) await p.evaluate(([a, i]) => { const e = [...document.querySelectorAll(a)].filter(e => e.closest("main") && e.checkVisibility())[i]; e.selectedIndex = e.options.length - 1; e.dispatchEvent(new Event("change", { bubbles: true })); }, [ACT, i]);
    else await p.mouse.click(t.x, t.y);
    await p.waitForTimeout(25);
    const after = await p.evaluate(() => { const D = [...document.querySelectorAll("dialog[open]")], top = D.at(-1) || document.querySelector("main"), bad = (top.innerText.match(/[^\n]*(\bundefined\b|\bNaN\b|\[object)[^\n]*/) || [""])[0]; return { bad: bad.slice(0, 80), wide: document.documentElement.scrollWidth - innerWidth, blank: top.innerText.trim().length < 8, url: location.pathname }; }).catch(() => null);
    if (after) { if (after.bad) problems.push(`${p.at} shows "${after.bad}"`); if (after.wide > 1) problems.push(`${p.at}: the page is ${after.wide}px too wide`); if (after.blank) problems.push(`${p.at}: an empty screen`); }
    // clean up: the next press starts from the same place
    const same = await p.evaluate(was => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const ok = JSON.stringify(localStorage) === was && !run; if (!ok) { localStorage.clear(); for (const [k, v] of Object.entries(JSON.parse(was))) localStorage.setItem(k, v); } return ok; }, p.saved).catch(() => false);
    if (!same) { await p.evaluate(was => { window.onbeforeunload = null; addEventListener("pagehide", () => { localStorage.clear(); for (const [k, v] of Object.entries(JSON.parse(was))) localStorage.setItem(k, v); }); }, p.saved).catch(() => {}); await p.start(); }
    await go();
  }
}
const PAGES = ["brew", "drinks", "tools", "beans", "journal", "hist", "learn", "taste", "know", "you", "log", "dial"], jobs = [];
for (const k of PAGES) jobs.push([k, {}, 390, [k => show(k), k]]);
for (const m of await (async () => { const p = await open(), l = await p.evaluate(() => Object.keys(METHODS)); await p.context().close(); return l; })()) jobs.push([`recipe ${m}`, { mode: "simple" }, 320, [m => pickMethod(m), m]]);
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) { const p = await open(j[1], j[2]); await everything(p, j[0], j[3]); await p.context().close(); } }));
console.log(pressed, "things pressed"); assert.ok(pressed > 400, "far fewer things to press than expected");
assert.deepEqual([...new Set(problems)], []); await browser.close(); server.close(); console.log("press: all good");

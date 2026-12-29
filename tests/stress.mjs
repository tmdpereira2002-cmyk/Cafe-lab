// Advice, numbers and damaged data: thousands of made-up cups through the real advice code, and saved data that once broke the app.
// Run: npm run test:stress   (nothing leaves this computer)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname;
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(8771, "127.0.0.1", r));
const browser = await pw[process.env.E2E_BROWSER || "chromium"].launch(), problems = [];
async function open(setup = {}, store = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", reducedMotion: "reduce" }), page = await ctx.newPage();
  page.on("pageerror", e => problems.push(e.message));
  await page.route("**/*.cloudfunctions.net/**", r => r.abort()); // never the live server
  await page.addInitScript(s => { if (localStorage.getItem("setup")) return; localStorage.setItem("tourDone", "2"); for (const k in s) localStorage.setItem(k, JSON.stringify(s[k])); },
    { setup: { grinder: "encore", machine: "bambino", drink: "espresso", dose: 18, done: true, mode: "pro", units: "C", lang: "en", langSet: true, ground: "whole", ...setup }, beans: [{ id: "mine", roaster: "", name: "My beans", roast: "medium", robusta: null, startTemp: 92 }], ...store });
  await page.goto("http://127.0.0.1:8771/index.html"); await page.waitForFunction(() => window.cafeLabReady === true, null, { timeout: 10000 });
  return { p: page, done: () => ctx.close() };
}
const SHOT = { id: 1, at: "2026-12-10T08:00", bean: "mine", grinder: "encore", machine: "bambino", style: "espresso", dose: 18, yield: 36, time: 28, temp: 93, grind: "12", taste: 0, strength: 0 };

{ // the advice never points the wrong way, for every grinder and machine
  const { p, done } = await open();
  const bad = await p.evaluate(() => {
    let seed = 7; const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, P = a => a[Math.floor(R() * a.length)];
    const gs = Object.keys(GRINDERS), ms = Object.keys(MACHINES), out = [];
    for (let i = 0; i < 20000; i++) {
      const g = G(P(gs)), S = STYLES.espresso, dose = P([14, 18, 20]), taste = P([-2, -1, -.5, 0, .5, 1, 2]), temp = P([70, 88, 92, 96, 110]);
      const s = { id: 1, style: "espresso", grinder: g.id, machine: P(ms), dose, yield: Math.round(dose * 2), time: P([10, 20, 25, 30, 45]), temp, taste, strength: 0, grind: g.none ? "pre-ground" : fmtGrind(Math.floor(R() * (maxIdx(g) + 1)), g) };
      const a = advise(s), inTime = s.time >= S.tLo && s.time <= S.tHi, say = w => out.length < 5 && out.push(w + " " + JSON.stringify(s));
      if (inTime && taste < 0 && a.step > 0) say("sour, but coarser"); if (inTime && taste > 0 && a.step < 0) say("bitter, but finer");
      if (a.nextTemp != null && MACHINES[s.machine].temp && (taste < 0 && a.nextTemp < temp || taste > 0 && a.nextTemp > temp)) say("temperature the wrong way");
      if (/undefined|NaN|null|\?/.test(grindMove(a) + a.why + (a.tempWhy || ""))) say("a gap in the text");
    }
    return out; });
  assert.deepEqual(bad, []);
  assert.deepEqual(await p.evaluate(() => [0, -400, 3].map(d => daysOff({ roastDate: localAt(new Date(Date.now() - d * 864e5)).slice(0, 10) }))), [0, 0, 3], "days since roasting are whole and never negative");
  const names = await p.evaluate(() => Object.values(GRINDERS).map(g => g.name)); assert.equal(new Set(names).size, names.length, "two grinders share a name");
  await done();
}
for (const lang of ["pt", "nl"]) { // advice that names your machine is translated for every machine
  const { p, done } = await open({ lang });
  assert.deepEqual(await p.evaluate(() => { const miss = new Set(); for (const id of Object.keys(MACHINES)) for (const taste of [-.5, .5]) for (const temp of [80, 92, 105]) { const a = advise({ id: 1, style: "espresso", grinder: "encore", machine: id, dose: 18, yield: 36, time: 25, temp, taste, strength: 0, grind: "12" }); if (a.tempWhy && trText(a.tempWhy) == null) miss.add(a.tempWhy); } for (const t of ["0.2 steps finer", "0.33 steps coarser", "1 step finer"]) if (trText(t) == null) miss.add(t); return [...miss].slice(0, 5); }), [], `not translated: ${lang}`);
  await done();
}
for (const bad of [{ at: 1e300 }, { at: -9e15 }, { at: 12345 }, { at: "yesterday" }, { dose: 0 }, { yield: null }, { time: -5 }, { taste: undefined }, { taste: 77 }, { strength: "x" }, { grind: "" }, { temp: 1e9 }, { machine: "gone" }, { grinder: "gone" }, { dose: 1e300, yield: 1e-300 }]) { // one damaged shot never stops the app
  const { p, done } = await open({}, { shots: [{ ...SHOT, ...bad }, { ...SHOT, id: 2 }] });
  await p.evaluate(() => { for (const k of ["brew", "dial", "log", "hist", "journal", "beans", "learn", "tools"]) show(k); for (const s of [...shots]) renderDial(s.id); });
  assert.ok(await p.evaluate(() => shots.some(s => s.id === 2)), `the good shot is kept next to ${JSON.stringify(bad)}`); await done();
}
{ // impossible numbers are refused, and an edited shot carries the time of the change (sync needs it)
  const { p, done } = await open({}, { shots: [SHOT] });
  await p.evaluate(() => { show("dial"); renderDial(1, { edit: true }); });
  await p.fill('#editForm [data-e="yield"]', "99999"); await p.click("#editForm [type=submit]"); assert.equal(await p.evaluate(() => shots[0].yield), 36);
  await p.fill('#editForm [data-e="yield"]', "40"); await p.click("#editForm [type=submit]"); assert.deepEqual(await p.evaluate(() => [shots[0].yield, shots[0]._t > 0]), [40, true]);
  await p.evaluate(() => show("log")); await p.click("#gsHave"); await p.fill("#time", "99999999999"); assert.ok(!/too slow/.test(await p.innerText("#advice")));
  await done();
}
assert.deepEqual(problems, []); await browser.close(); server.close(); console.log("stress: all good");

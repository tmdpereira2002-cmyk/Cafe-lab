// Made-up cups with every kind of machine, grinder, brewer and drink, in Portuguese, Dutch and Italian: no piece of advice may
// stay in English. (test:lang walks through the screens; this one reaches the texts that only some cups or machines bring up.)
// Run: npm run test:advice   (nothing leaves this computer)
import { createRequire } from "node:module";
const pw = createRequire(import.meta.url)("playwright");
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
const root = new URL("..", import.meta.url).pathname, TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };
const server = createServer((q, s) => { const f = join(root, new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": TYPE[extname(f)] || "text/plain" }); s.end(readFileSync(f)); });
await new Promise(r => server.listen(0, "127.0.0.1", r)); const port = server.address().port;
const browser = await pw[process.env.E2E_BROWSER || "chromium"].launch(), english = new Map(), errors = []; let looked = 0;
await Promise.all(["pt", "nl", "it"].map(async lang => {
  const p = await (await browser.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 }, reducedMotion: "reduce" })).newPage(); p.on("pageerror", e => errors.push(`${lang}: ${e.message}`));
  await p.route("**/*", r => new URL(r.request().url()).hostname === "127.0.0.1" ? r.continue() : r.abort());
  await p.addInitScript(lang => { localStorage.setItem("tourDone", "2"); localStorage.setItem("setup", JSON.stringify({ grinder: "encore", machine: "bambino", done: true, lang, langSet: true, mode: "pro", ground: "whole" })); }, lang);
  await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForFunction(() => window.cafeLabReady === true);
  for (let round = 0; round < 6; round++) {
    const r = await p.evaluate(async seed => {
      let x = seed * 7919 + 13; const R = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = a => a[Math.floor(R() * a.length)], out = []; let n = 0;
      const day = d => localAt(new Date(Date.now() - d * 864e5)).slice(0, 10);
      // words that only English has; two of them make an English sentence, names of products have one at most
      const EN = /(?<![\p{L}'’-])(the|and|with|your|you|this|that|these|it|its|are|were|to|so|if|when|used|went|keep|keeps|grind|grinder|hotter|cooler|finer|coarser|from|on|for|can|has|have|uses|next|time|bag|off|days|ago|more|less|change|too|but|then|balanced|sour|one)(?![\p{L}'’-])/giu;
      const look = () => { for (const w = document.createTreeWalker(document.querySelector("main"), 4); w.nextNode();) { const t = w.currentNode.data.trim(), e = w.currentNode.parentElement; if (!/\p{L}{2}/u.test(t) || e.closest("option,script,style,a,#libBrowse") || !e.checkVisibility()) continue; n++; const m = new Set((t.match(EN) || []).map(v => v.toLowerCase())); if (m.size > 1) out.push(t); } };
      beans = [{ id: "mine", name: "Zzz", roast: "medium", robusta: null, startTemp: 92, roastDate: day(3) }, { id: "d", name: "Yyy", roast: "dark", robusta: 40, startTemp: 88, roastDate: day(90) }, { id: "l", name: "Www", roast: "light", robusta: 0, startTemp: 94, decaf: true, roastDate: day(14) }].map(b => ({ roaster: "", ...b }));
      for (let i = 0; i < 40; i++) {
        setup.machine = pick(Object.keys(MACHINES)); setup.grinder = pick(Object.keys(GRINDERS)); setup.units = pick(["C", "F"]); setup.ground = "whole"; setup.noScale = false; shots = [];
        if (i % 2) { const k = pick(Object.keys(STYLES)), S = STYLES[k], dose = pick([7, 14, 18, 20, 30]); for (let j = 0; j <= i % 3; j++) shots.push({ id: Date.now() + i * 10 + j, at: day(5 - j) + "T08:00", bean: pick(["mine", "d", "l"]), style: k, drink: k, grind: pick(["5", "10", "12", "20"]), dose, yield: Math.round(dose * (S.lo * .6 + R() * (S.hi * 1.5 - S.lo * .6))), time: Math.round((S.tLo || 25) * (.4 + R() * 1.9)), taste: pick([-2, -1, 0, 0, 1, 2]), strength: pick([-1, 0, 0, 1]), temp: pick([null, 88, 92, 95]), preinfusion: pick([0, 5]), flavours: [], notes: "" }); show("dial"); renderDial(shots.at(-1).id); }
        else { setup.ground = pick(["whole", "pre"]); setup.noScale = pick([false, true, "tsp"]); setup.mode = pick(["simple", "pro"]); if (R() < .2) setup.machine = "none"; if (R() < .2) setup.grinder = "none"; pickMethod(pick(Object.keys(METHODS))); cups = pick([1, 2, 4]); renderRecipe(); document.querySelectorAll("#recipe details").forEach(d => d.open = true); }
        await new Promise(r => setTimeout(r, 12)); look();
      }
      return { out, n };
    }, round + 1); looked += r.n;
    for (const t of r.out) { const k = t.replace(/\d+([.,]\d+)?/g, "#"); if (!english.has(k)) english.set(k, `${lang}: ${t.slice(0, 160)}`); }
  }
}));
console.log(looked, "texts looked at"); assert.ok(looked > 5000); assert.deepEqual([...english.values()], [], "still in English"); assert.deepEqual(errors, []);
await browser.close(); server.close(); console.log("advice: all good");

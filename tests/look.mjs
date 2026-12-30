// What people see first: tapping a picture shows the same picture, only bigger, every drawing keeps its colours, and all text can be read.
// Run: npm run test:look   (nothing leaves this computer)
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
const KIND = process.env.E2E_BROWSER || "chromium", browser = await pw[KIND].launch(), problems = [], unread = new Map();
const lab = await (await browser.newContext()).newPage(); // an empty page to look at screenshots in
await lab.evaluate(() => {
  window.pic = async (b64, w, h) => { const i = new Image(); i.src = "data:image/png;base64," + b64; await i.decode(); const c = document.createElement("canvas"); c.width = w || i.width; c.height = h || i.height; const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, c.width, c.height); return x.getImageData(0, 0, c.width, c.height); };
  // how much of picture b looks different from picture a (0 to 1), both made small first
  window.differ = async (a, b) => { const [p, q] = [await pic(a, 40, 40), await pic(b, 40, 40)]; let n = 0; for (let i = 0; i < p.data.length; i += 4) if (Math.max(...[0, 1, 2].map(k => Math.abs(p.data[i + k] - q.data[i + k]))) > 40) n++; return n / 1600; };
  // the contrast of every text with what is really behind it: `b64` is the screen without its letters
  window.weak = async (b64, texts) => { const s = await pic(b64), f = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, L = c => .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]);
    return texts.flatMap(t => { const r = []; for (let y = 1; y < 6; y++) for (let x = 1; x < 10; x++) { const X = Math.round(t.x + t.w * x / 10), Y = Math.round(t.y + t.h * y / 6); if (X < 0 || Y < 0 || X >= s.width || Y >= s.height) continue; const i = (Y * s.width + X) * 4, bg = [...s.data.slice(i, i + 3)], fg = t.c.map((v, k) => v * t.a + bg[k] * (1 - t.a)), a = L(fg), b = L(bg); r.push((Math.max(a, b) + .05) / (Math.min(a, b) + .05)); }
      if (r.length < 9) return []; r.sort((a, b) => a - b); const mid = r[r.length >> 2]; return mid < (t.big ? 3 : 4.5) - .05 ? [`${mid.toFixed(2)} ${t.where} "${t.text}"`] : []; }); };
});
async function open(theme, lang = "en") {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", reducedMotion: "reduce", colorScheme: theme }), page = await ctx.newPage();
  page.on("pageerror", e => problems.push(e.message));
  await page.route("**/*.cloudfunctions.net/**", r => r.abort()); // never the live server
  await page.addInitScript(lang => { localStorage.setItem("tourDone", "2"); localStorage.setItem("setup", JSON.stringify({ grinder: "encore", machine: "bambino", drink: "espresso", dose: 18, done: true, mode: "pro", units: "C", lang, langSet: true, ground: "whole" })); localStorage.setItem("beans", JSON.stringify([{ id: "mine", roaster: "", name: "My beans", roast: "medium", robusta: null, startTemp: 92 }])); }, lang);
  await page.goto("http://127.0.0.1:8771/index.html"); await page.waitForFunction(() => window.cafeLabReady === true);
  return { p: page, done: () => ctx.close() };
}
// colours, shapes and links inside drawings that point at nothing, and words that only a mistake can show
const broken = (p, sel = "body") => p.evaluate(sel => { const out = new Set(), R = document.querySelector(sel);
  for (const e of R.querySelectorAll("svg *")) for (const a of e.attributes) { for (const m of a.value.matchAll(/url\(["']?#([^)"']+)/g)) if (!document.getElementById(m[1])) out.add("#" + m[1]); if (/(^|:)href$/.test(a.name) && /^#./.test(a.value) && !document.getElementById(a.value.slice(1))) out.add(a.value); }
  for (const w = document.createTreeWalker(R, 4); w.nextNode();) if (w.currentNode.parentElement.checkVisibility() && /\bundefined\b|\bNaN\b|\[object/.test(w.currentNode.data)) out.add(w.currentNode.data.trim().slice(0, 60)); return [...out]; }, sel);

// ---------- every picture, enlarged
// a drawing, photographed in the same place, size and background as its copy
async function still(svg) { const was = await svg.evaluate(e => { const s = e.getAttribute("style") || ""; e.style.cssText = s + ";position:fixed!important;left:20px;top:20px;width:300px!important;height:auto!important;background:#F6E9D6;z-index:9"; return s; }); const shot = await svg.screenshot({ animations: "disabled" }); await svg.evaluate((e, s) => s ? e.setAttribute("style", s) : e.removeAttribute("style"), was); return shot; }
for (const theme of ["light", "dark"]) {
  const { p, done } = await open(theme); let n = 0;
  const list = await p.evaluate(() => [...allLearn().map((l, i) => ["learn", i, l[0]]), ...TASTE_CARDS.map((c, i) => ["taste", i, c[0]]), ...DRINKS.map((d, i) => ["drink", i, d.n])]);
  for (const [kind, i, name] of list) {
    await p.evaluate(([k, i]) => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const b = document.createElement("button"); b.dataset.open = k + ":" + i; document.body.append(b); b.click(); b.remove(); }, [kind, i]);
    if (!(await p.evaluate(() => sheet.open && !sheetArt.hidden && !!sheetArt.querySelector("svg")))) continue; // a lesson without a picture on top
    const wheel = await p.evaluate(() => !!document.getElementById("wheelZoom")), small = p.locator("#sheetArt svg").first();
    await p.addStyleTag({ content: "#sheetArt::after,#closeSheet{visibility:hidden!important}" });
    const a = await still(small);
    await (wheel ? p.locator("#wheelZoom") : small).click(); await p.waitForSelector("#zoomDlg[open]");
    assert.deepEqual(await broken(p, "#zoomArt"), [], `${kind} "${name}", enlarged, lost its colours`);
    const big = p.locator("#zoomArt svg"), box = await big.boundingBox(); assert.ok(box.width > 200 && box.x >= 0 && box.x + box.width <= 390 && box.y >= 0 && box.y + box.height <= 844, `${kind} "${name}", enlarged, doesn't fit: ${JSON.stringify(box)}`);
    if (!wheel && theme === "light") { const d = await lab.evaluate(([a, b]) => differ(a, b), [a, await still(big)].map(x => x.toString("base64"))); assert.ok(d < .02, `${kind} "${name}", enlarged, looks different (${Math.round(d * 100)}%, ${theme})`); }
    assert.equal(await p.evaluate(() => { const ids = [...document.querySelectorAll("#sheetArt [id],#zoomArt [id]")].map(e => e.id); return ids.length - new Set(ids).size; }), 0, `${kind} "${name}": the copy uses the same names`);
    await p.mouse.click(60, 780); await p.waitForFunction(() => !zoomDlg.open); assert.equal(await p.evaluate(() => sheet.open), true, "closing the picture leads back to the page it came from"); n++;
  }
  assert.ok(n > 55, `only ${n} pictures were checked`); await done(); console.log(`${theme}: ${n} pictures enlarge well`);
}

// ---------- every screen: whole drawings and readable text
async function readable(p, where) {
  await p.waitForTimeout(60); const lost = await broken(p); assert.deepEqual(lost, [], `${where} shows something broken`);
  const texts = await p.evaluate(() => { const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); c.canvas.width = c.canvas.height = 1; const rgba = s => { c.clearRect(0, 0, 1, 1); c.fillStyle = s; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
    const top = [...document.querySelectorAll("dialog[open]")].pop() || document.body, out = [];
    for (const w = document.createTreeWalker(top, 4); w.nextNode();) { const t = w.currentNode, e = t.parentElement, text = t.data.trim(); if (!/[\p{L}\p{N}]/u.test(text) || /^(script|style|option|title|desc)$/i.test(e.tagName) || e.closest(":disabled,[aria-disabled=true]") || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect(); if (b.width < 3 || b.height < 5) continue;
      const m = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); if (!m || !(m === e || e.contains(m) || m.contains(e))) continue; // under a bar, or scrolled away
      const s = getComputedStyle(e), svg = !!e.closest("svg"), col = rgba(svg ? s.fill : s.color); let op = svg ? +s.fillOpacity : 1; for (let a = e; a; a = a.parentElement) op *= +getComputedStyle(a).opacity;
      const px = svg ? b.height * .8 : parseFloat(s.fontSize); out.push({ x: b.x, y: b.y, w: b.width, h: b.height, c: col.slice(0, 3), a: col[3] / 255 * op, big: px >= 24 || px >= 18.6 && +s.fontWeight >= 700, text: text.slice(0, 40), where: `${e.tagName.toLowerCase()}.${e.getAttribute("class") || ""} in ${(e.closest("[id]") || {}).id}` }); }
    return out; });
  const st = await p.addStyleTag({ content: "*,*::before,*::after{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;transition:none!important}svg text{opacity:0!important}" });
  const shot = (await p.screenshot({ animations: "disabled" })).toString("base64"); await st.evaluate(e => e.remove());
  for (const x of await lab.evaluate(([s, t]) => weak(s, t), [shot, texts])) if (!unread.has(x)) unread.set(x, where);
  return texts.length;
}
for (const theme of ["light", "dark"]) {
  const { p, done } = await open(theme); await p.setViewportSize({ width: 390, height: 6000 }); let n = 0;
  const shut = () => p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  for (const k of ["brew", "drinks", "tools", "beans", "journal", "hist", "learn", "taste", "know", "you", "log", "dial"]) { await p.evaluate(k => { show(k); document.querySelectorAll("main details").forEach(d => { d.open = d.checkVisibility() && !d.closest("#libBrowse"); }); }, k); n += await readable(p, `${k} (${theme})`); }
  for (const m of await p.evaluate(() => Object.keys(METHODS))) { await p.evaluate(m => pickMethod(m), m); n += await readable(p, `recipe ${m} (${theme})`); }
  for (const t of await p.evaluate(() => LGROUPS.map(g => g[0]))) { await p.evaluate(t => { learnTopic = t; show("topic"); }, t); n += await readable(p, `topic ${t} (${theme})`); }
  for (const t of await p.evaluate(() => { show("learn"); return [...document.querySelectorAll('#schChapters [data-topic]')].map(b => b.dataset.topic); })) { await p.evaluate(t => { learnTopic = t; show("topic"); }, t); await p.waitForTimeout(150); n += await readable(p, `chapter ${t} (${theme})`);
    for (const l of await p.evaluate(() => [...document.querySelectorAll("#topicCards [data-lesson-open]")].map(b => b.dataset.lessonOpen))) { await p.evaluate(l => document.querySelector(`#topicCards [data-lesson-open="${l}"]`).click(), l); await p.waitForSelector("#sheet[open]"); await p.evaluate(() => document.querySelector("#sheet .schDeepBtn")?.click()); n += await readable(p, `lesson ${l} (${theme})`); await shut(); } }
  for (const [i, l] of await p.evaluate(() => allLearn().map((l, i) => [i, l[0]]))) { await p.evaluate(i => openLearn(i), i); if (/^parts-/.test(l)) await p.waitForTimeout(1200); /* it opens up first */ n += await readable(p, `lesson ${l} (${theme})`); await shut(); }
  for (const i of [0, 9, 18]) { await p.evaluate(i => { show("drinks"); document.querySelector(`[data-open="drink:${i}"]`).click(); }, i); n += await readable(p, `drink ${i} (${theme})`); await shut(); }
  await p.evaluate(() => openSetup()); n += await readable(p, `setup (${theme})`); await shut();
  await p.evaluate(() => document.getElementById("whoBtn").click()); n += await readable(p, `account (${theme})`); await shut();
  await done(); console.log(`${theme}: ${n} texts looked at`);
}
if (process.env.LOOK_LIST) for (const [x, w] of unread) console.log(w, "|", x);
else assert.deepEqual([...unread].map(([x, w]) => `${w}: ${x}`), [], "text that is hard to read");
assert.deepEqual(problems, []); await browser.close(); server.close(); console.log("look: all good");

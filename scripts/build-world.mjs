// Makes lib/world.js (the shapes on the coffee globe) from the public-domain Natural Earth map, 1:110m, as packed in npm "world-atlas".
// Run once: node scripts/build-world.mjs path/to/world-atlas/countries-110m.json
// Every ring is [lon, lat, step, step, …] in tenths of a degree. Hawaii is cut out of the United States, because it has its own page.
import { readFileSync, writeFileSync } from "node:fs";
const t = JSON.parse(readFileSync(process.argv[2], "utf8")), { scale: [sx, sy], translate: [tx, ty] } = t.transform;
const ID = { "076": "brazil", 170: "colombia", 231: "ethiopia", 404: "kenya", 646: "rwanda", 108: "burundi", 800: "uganda", 834: "tanzania", 887: "yemen", 320: "guatemala", 188: "costa-rica", 340: "honduras", 222: "el-salvador", 558: "nicaragua", 591: "panama", 484: "mexico", 604: "peru", 388: "jamaica", 704: "vietnam", 360: "indonesia", 356: "india", 598: "png", 156: "china" };
const arcs = t.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * sx + tx, (y += dy) * sy + ty]); });
const ring = r => { const p = []; for (const i of r) { const a = i < 0 ? [...arcs[~i]].reverse() : arcs[i]; p.push(...(p.length ? a.slice(1) : a)); }
  const q = p.map(([x, y]) => [Math.round(x * 10), Math.round(y * 10)]), out = [...q[0]]; let l = q[0]; for (const c of q.slice(1)) if (c[0] !== l[0] || c[1] !== l[1]) { out.push(c[0] - l[0], c[1] - l[1]); l = c; } return out; };
const c = {}, rest = [];
for (const g of t.objects.countries.geometries) for (const poly of g.type === "Polygon" ? [g.arcs] : g.arcs) {
  const rs = poly.map(ring).filter(r => r.length > 6); if (!rs.length) continue;
  const id = g.id === "840" && rs[0][0] < -1500 && rs[0][1] < 230 ? "hawaii" : ID[g.id]; id ? (c[id] ||= []).push(...rs) : rest.push(...rs); }
const miss = [...Object.values(ID), "hawaii"].filter(x => !c[x]); if (miss.length) throw Error("missing " + miss);
writeFileSync(new URL("../lib/world.js", import.meta.url), `// Made by scripts/build-world.mjs from Natural Earth (public domain). Don't edit by hand.\n(window.LIB=window.LIB||{}).world=${JSON.stringify({ c, rest })};\n`);

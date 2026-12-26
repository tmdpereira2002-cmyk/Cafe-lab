// Makes scan/off.json: which barcode is which coffee, from Open Food Facts (Open Database License, see licenses.html).
// Only their facts go in (barcode, brand, product name, whole/ground, decaf). Never add coffees from another source to that
// file: it is a separate database that we share under the same licence.
// Run: npm run barcodes   (reads about 1.6 GB, writes nothing else). Then raise the number of the cache in scan.js and sw.js.
import { createGunzip } from "node:zlib";
import { createInterface } from "node:readline";
import { createReadStream, writeFileSync } from "node:fs";
import { Readable } from "node:stream";
import "../scan.js";
const { gtin } = globalThis.BagCodes;
const URL_ = "https://openfoodfacts-ds.s3.eu-west-3.amazonaws.com/en.openfoodfacts.org.products.csv.gz";
const src = process.argv[2] ? createReadStream(process.argv[2]) : Readable.fromWeb((await fetch(URL_)).body);
const YES = ["en:coffees", "en:ground-coffees", "en:coffee-beans"];
// not something you brew: capsules, instant, drinks, desserts
const NO = /capsule|pods|instant|dessert|dair|snack|coffee-drink|coffee-milk|iced-coffee|frozen|biscuit|chocolate|confection|chicory|substitute|syrup|liqueur|spread|ice-cream|yogurt|supplement|ready-to-drink|cappuc/;
const NO_NAME = /c[aá]psul|kapsel|capsul|capsules|\bpods?\b|\bpads?\b|dosettes?|cialde|nespresso|dolce gusto|tassimo|instant|solub|l[oö]slich|oplos|liofil|lyophil|nescaf|\b3 ?in ?1\b|cappuc|latte|frapp|chicor|k-?cup|monodos|macchiato|ice(d)? coffee|cold brew|mocha drink/i;
const text = (t, n) => t.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/[\u0000-\u001f<>\\"]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const rows = new Map(), spell = new Map(); let at = null, lines = 0;
for await (const line of createInterface({ input: src.pipe(createGunzip()), crlfDelay: Infinity })) {
  const c = line.split("\t");
  if (!at) { at = Object.fromEntries(["code", "product_name", "quantity", "brands", "categories_tags"].map(k => [k, c.indexOf(k)])); if (Object.values(at).includes(-1)) throw new Error("the columns changed"); continue; }
  lines++; const tags = c[at.categories_tags] || ""; if (!tags.includes("coffee") || !YES.some(t => tags.split(",").includes(t)) || NO.test(tags)) continue;
  const code = gtin(c[at.code]), name = text(c[at.product_name] || "", 80), brand = text((c[at.brands] || "").split(",")[0], 40); if (!code || name.length < 3 || NO_NAME.test(name) || !brand && name.length < 8) continue;
  const all = tags + " " + name.toLowerCase(), g = /ground-coffee|moulu|moído|moido|molido|macinat|gemahlen|gemalen|snelfilter|\bground\b/.test(all), w = /coffee-beans|en grains?\b|em grão|en grano|in grani|bohnen|\bbeans\b|bonen|whole bean/.test(all);
  rows.set(code, { brand, name, f: (g && !w ? "g" : w && !g ? "w" : "") + (/decaf|descaf|déca|entkoff|cafe[iï]nevrij|sin cafe|decaffein/.test(all) ? "d" : "") });
  if (brand) { const k = brand.toLowerCase(), m = spell.get(k) || spell.set(k, new Map()).get(k); m.set(brand, (m.get(brand) || 0) + 1); }
}
if (lines < 1e6) throw new Error(`only ${lines} products: the download stopped early`);
const by = new Map(); for (const [code, r] of [...rows].sort(([a], [b]) => a < b ? -1 : 1)) { const b = r.brand ? [...spell.get(r.brand.toLowerCase())].sort((a, c) => c[1] - a[1])[0][0] : ""; (by.get(b) || by.set(b, []).get(b)).push(r.f ? [code, r.name, r.f] : [code, r.name]); }
const list = [...by].sort(([a], [b]) => a < b ? -1 : 1);
writeFileSync(new URL("../scan/off.json", import.meta.url), `{"about":"Contains information from Open Food Facts (https://world.openfoodfacts.org), made available under the Open Database License 1.0 (https://opendatacommons.org/licenses/odbl/1-0/). This file is a selection of that database and is available under the same licence. Made by scripts/barcodes.mjs.","made":"${new Date().toISOString().slice(0, 10)}","brands":[\n${list.map(x => JSON.stringify(x)).join(",\n")}\n]}\n`);
console.log(`${rows.size} coffees, ${list.length} brands, out of ${lines} products`);

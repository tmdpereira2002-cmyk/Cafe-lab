// From words on a photo to a bag (read-bag.js): run with npm run test:read
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
await import("../read-bag.js");
const { understand, CACHE, FILES } = globalThis.BagReader, root = new URL("..", import.meta.url);
const NOW = Date.parse("2026-12-26"), CAT = [["Delta Cafés", "Roast Portugal (Lote Portugal), universal grind", true], ["Sical", "5 Estrelas", false], ["Sical", "5 Estrelas, ground", true], ["Nicola", "Bocage, ground", true], ["Douwe Egberts", "Aroma Rood, ground", true], ["Lavazza", "Qualità Rossa", false], ["Lavazza", "Qualità Rossa, ground", true], ["illy", "Classico", false], ["Café Altura", "Fraijanes, ground", true], ["Don Maco Coffee", "Tueste Medio, ground", true]].map(([roaster, name, ground], i) => ({ id: "c" + i, roaster, name, ground }));
// "TEXT/height", from top to bottom, as the reader gives them
const L = (s, x = 700) => s.split(" | ").map((l, i) => { const m = /^(.*)\/(\d+)$/.exec(l); return { t: m[1], h: +m[2], x, y: 150 + i * 130 }; });
const one = s => { const r = understand(L(s), CAT, NOW); assert.equal(r.length, 1); return r[0]; };
const pick = (b, ...k) => k.map(x => b[x]);

test("Portuguese", () => {
  let r = one("DELTA/187 | Roast Portugal/93 | CAFE TORRADO MOIDO/51 | Moagem universal/54 | Torra média/52 | Peso liquido 250 g/57");
  assert.deepEqual(pick(r.bag, "roaster", "name", "roast", "form", "gsize", "robusta"), ["Delta Cafés", "Roast Portugal", "medium", "ground", "", null]); assert.equal(r.same[0].id, "c0"); assert.equal(r.how.roast, "read"); assert.equal(r.how.name, "guess");
  r = one("SICAL/157 | 5 ESTRELAS/78 | Café em grāo/60 | Torra escura/52 | 80% Arábica 20% Robusta/53 | 1kg/58");
  assert.deepEqual(pick(r.bag, "roaster", "name", "roast", "form", "robusta", "withRobusta"), ["Sical", "5 Estrelas", "dark", "whole", 20, true]); assert.deepEqual(r.same.map(c => c.id), ["c1"]);
  r = one("Café furora/135 | Lote da Serra/99 | Café de especialidade/51 | Grao inteiro/50 | Torra clara/52 | Colombia · Huila/49 | Descafeinado/49");
  assert.deepEqual(pick(r.bag, "roaster", "name", "roast", "form", "decaf"), ["Café furora", "Lote da Serra", "light", "whole", true]); assert.match(r.bag.notes, /Colombia/); assert.equal(r.how.roaster, "guess");
  r = one("Nicola/169 | Bocage/102 | Café moido/55 | Intensidade 8/50 | Mistura de arábica e robusta/47 | 2509/58");
  assert.deepEqual(pick(r.bag, "roaster", "name", "roast", "form", "robusta", "withRobusta"), ["Nicola", "Bocage", "", "ground", null, true]);
});
test("Dutch", () => {
  let r = one("Douwe Egberts/112 | Aroma Rood/91 | Snelfiltermaling/54 | Gemalen koffie/49 | Medium gebrand/52 | 500g/60");
  assert.deepEqual(pick(r.bag, "roaster", "name", "roast", "form", "gsize"), ["Douwe Egberts", "Aroma Rood", "medium", "ground", "medium"]);
  r = one("Kaldi Koffie/104 | Huisblend Donker/83 | Hele bonen/57 | Donkere branding/55 | 70%arabica/ 30% robusta/51 | Gebrand op 02-12-2026/54");
  assert.deepEqual(pick(r.bag, "roaster", "name", "roast", "form", "robusta", "roastDate"), ["Kaldi Koffie", "Huisblend Donker", "dark", "whole", 30, "2026-12-02"]); assert.equal(r.same.length, 0);
  r = one("Boon & Zoon/110 | Zomer Espresso/87 | Espressomaling/62 | Fijn gemalen/59 | Brazilie, India/58 | 60% robusta/57");
  assert.deepEqual(pick(r.bag, "roaster", "name", "form", "gsize", "robusta"), ["Boon & Zoon", "Zomer Espresso", "ground", "fine", 60]);
});
test("English", () => {
  let r = one("Example/119 | Roasters/94 | Ethiopia Guji/93 | Light roast · Whole beans/55 | Natural process/51 | Notes: peach, jasmine, honey/51 | 100% Arabica/53 | 250g/58");
  assert.deepEqual(pick(r.bag, "roast", "form", "robusta", "withRobusta"), ["light", "whole", 0, false]); assert.match(r.bag.notes, /Ethiopia\. peach/); assert.match(r.bag.roaster + r.bag.name, /Example.*Guji/);
  r = one("LAVAZZA/132 | QUALITA ROSSA/82 | Ground coffee/51 | Medium roast/52 | Arabica & Robusta/49 | Best before 11/2027/51");
  assert.deepEqual(pick(r.bag, "roaster", "name", "roast", "form", "robusta", "withRobusta", "roastDate"), ["Lavazza", "Qualita Rossa", "medium", "ground", null, true, ""]); assert.deepEqual(r.same.map(c => c.id), ["c6"]);
  r = one("illy/180 | Classico/87 | Whole bean coffee/50 | Medium roast/52 | 100%Arabica/50 | Decaffeinated/50"); assert.deepEqual(pick(r.bag, "roaster", "decaf", "robusta"), ["illy", true, 0]);
});
test("two real bags on one photo", () => {
  const at = (t, h, x, y) => ({ t, h, x, y });
  const r = understand([at("MOLIDO", 27, 1475, 875), at("DON MACO", 58, 1320, 1240), at("COFFEE", 28, 1325, 1290), at("CAFED", 88, 580, 1360), at("ALTURA", 66, 575, 1450), at("CAFE DE TRADICION", 38, 510, 1780), at("REG", 30, 900, 1780), at("FRAIJANES", 111, 510, 1870), at("ESTRICTAMENTE DURO", 36, 500, 1960), at("MOLI00*", 59, 490, 2190), at("BLEND", 28, 1690, 2230), at("TUESTE MEDIO", 29, 1450, 2250), at("100%ARABICA", 27, 1230, 2285), at("PESO NET0:454g/16z/b", 78, 480, 2320), at("NETWT: 500g/17.6OZ/1.1Ib", 51, 1440, 2385)], CAT, NOW);
  assert.equal(r.length, 2); assert.deepEqual(pick(r[0].bag, "roaster", "name", "form"), ["Café Altura", "Fraijanes", "ground"]); assert.equal(r[0].same[0].id, "c8");
  assert.deepEqual(pick(r[1].bag, "roaster", "roast", "form", "robusta"), ["Don Maco Coffee", "medium", "ground", 0]);
});
test("what isn't on the bag stays empty", () => {
  let r = one("Morning Hill/120 | 250 g/40 | 0%ARABICA/30"); assert.deepEqual(pick(r.bag, "name", "roaster", "roast", "robusta", "form", "decaf", "roastDate"), ["Morning Hill", "", "", null, null, false, ""]);
  r = one("Hill/120 | WHOLE BEANS/40 | GROUND/40 | Roasted on 31-02-2026/30"); assert.deepEqual(pick(r.bag, "form", "roastDate"), [null, ""]);
  assert.deepEqual(understand([], CAT), []); assert.deepEqual(understand(L("12345/50"), CAT), []);
  r = one('<img src=x onerror=alert(1)>/90 | "><script>/80'); assert.doesNotMatch(JSON.stringify(r), /[<>]/);
});
test("the service worker keeps the reader and the iPhone app ships it", () => {
  assert.ok(readFileSync(new URL("sw.js", root), "utf8").includes(`"${CACHE}"`)); for (const f of FILES) assert.ok(readFileSync(new URL(f, root)).length > 100, f);
  assert.match(readFileSync(new URL("scripts/build-www.mjs", root), "utf8"), /"reader"/);
});

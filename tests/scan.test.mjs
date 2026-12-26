// Barcodes, QR codes and the barcode list (scan.js, scan/off.json): run with npm run test:scan
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
await import("../scan.js");
const { gtin, understand } = globalThis.BagCodes, root = new URL("..", import.meta.url), read = f => readFileSync(new URL(f, root), "utf8");
const qr = text => understand({ format: "QRCode", text });

test("product numbers", () => {
  assert.equal(gtin("5601082000325"), gtin("05601082000325")); assert.equal(gtin("036000291452"), "0036000291452"); assert.equal(gtin("96385074"), "96385074");
  for (const x of ["5601082000326", "2012345678900", "0212345678909", "0000000000000", "12345", "", null, {}, "5601082000325x"]) assert.equal(gtin(x), "", String(x));
  assert.deepEqual(understand({ format: "EAN-13", text: "0036000291452" }), { gtin: "0036000291452" }); assert.equal(understand({ format: "EAN-13", text: "0036000291453" }), null);
});
test("QR codes: a number or words, never a link to open", () => {
  assert.deepEqual(qr("https://id.example.com/01/00036000291452/10/L1?x=1"), { gtin: "0036000291452" });
  assert.deepEqual(qr("https://www.kaldi.nl/producten/huisblend-donker-250?utm_source=bag&mail=ana"), { product: true, site: ["kaldi"], words: ["huisblend", "donker"] });
  assert.equal(qr("https://example.com/our-story").product, false); assert.deepEqual(qr("https://qr.link/a8Xk29ZpQ").words, []);
  for (const x of ["javascript:alert(1)", "WIFI:S:home;P:secret;;", "mailto:ana@example.com", "tel:+3120", "https://", ""]) assert.equal(qr(x), null, x);
  assert.ok(qr("https://x.example/shop/%E0%A4%A").words.length < 9); assert.equal(understand(null), null);
});
test("the barcode list", () => {
  const j = JSON.parse(read("scan/off.json")), seen = new Set(); let n = 0;
  assert.match(j.about, /Open Food Facts.*Open Database License/);
  for (const [brand, xs] of j.brands) for (const [code, name, flags = ""] of xs) { n++; assert.equal(gtin(code), code); assert.ok(!seen.has(code)); seen.add(code); assert.ok(name.length > 1 && name.length <= 80 && brand.length <= 40); assert.ok(!/[<>]/.test(brand + name)); assert.match(flags, /^[gw]?d?$/); }
  assert.ok(n > 5000, `${n} coffees`);
});
test("the files are kept under the same name everywhere", () => {
  const name = /CACHE="(bica-scan-\d+)"/.exec(read("scan.js"))[1]; assert.ok(read("sw.js").includes(`"${name}"`)); assert.ok(!/https?:/.test(read("scan/worker.js")));
});

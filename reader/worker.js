// Reads the words on a photo of a coffee bag, on this device: nothing is sent anywhere.
// The steps of PP-OCR (Apache-2.0, see licenses.html): find the lines of text, straighten each one, read it.
// Runs as a worker, so the app keeps moving. find-coffee.js starts it and turns the words into a bag.
import * as ort from "./ort.min.js";
const SIDE = 1280, HIGH = 48, MAX_LINES = 60;
const BASE = new URL("./", import.meta.url).href;
let ready = null;

// The files are stored gzipped. A server may already have unpacked them, so look at the first two bytes.
async function load(name) {
  const r = await fetch(BASE + name); if (!r.ok) throw new Error("reader-files");
  const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2);
  return h[0] !== 0x1f || h[1] !== 0x8b ? b : new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
const start = () => ready ||= (async () => {
  const [wasm, det, rec, chars] = await Promise.all(["ort.wasm.gz", "find.onnx.gz", "read.onnx.gz", "chars.json"].map(load));
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = wasm; ort.env.logLevel = "error";
  const o = { executionProviders: ["wasm"] };
  return { det: await ort.InferenceSession.create(new Uint8Array(det), o), rec: await ort.InferenceSession.create(new Uint8Array(rec), o), chars: JSON.parse(new TextDecoder().decode(chars)) };
})().catch(e => { ready = null; throw e; });

const paper = (w, h) => { const c = new OffscreenCanvas(w, h), x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; return x; };
// the models expect blue, green, red
function tensor(x, w, h, mean, std, wide = w) {
  const p = x.getImageData(0, 0, w, h).data, n = wide * h, d = new Float32Array(n * 3);
  for (let c = 0; c < 3; c++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[c * n + j * wide + i] = (p[(j * w + i) * 4 + 2 - c] / 255 - mean[c]) / std[c];
  return new ort.Tensor("float32", d, [1, 3, h, wide]);
}
const run = async (s, t) => (await s.run({ [s.inputNames[0]]: t }))[s.outputNames[0]];

// ---------- Where is text? ----------
function hull(ps) {
  ps.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const side = xs => { const o = []; for (const p of xs) { while (o.length > 1) { const [a, b] = o.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; o.pop(); } o.push(p); } o.pop(); return o; };
  return [...side(ps), ...side([...ps].reverse())];
}
// the smallest turned box around the points: centre, direction of the text, width, height
function boxOf(ps) {
  const h = hull(ps); if (h.length < 3) return null; let best = null;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!l) continue;
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of h) { const x = p[0] * u[0] + p[1] * u[1], y = p[1] * u[0] - p[0] * u[1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const area = (x1 - x0) * (y1 - y0); if (!best || area < best.area) best = { area, u, w: x1 - x0, h: y1 - y0, mx: (x0 + x1) / 2, my: (y0 + y1) / 2 };
  }
  if (!best) return null; let { u, w, h: t, mx, my } = best; const c = [mx * u[0] - my * u[1], mx * u[1] + my * u[0]];
  if (Math.abs(u[0]) < Math.abs(u[1])) { u = [-u[1], u[0]]; [w, t] = [t, w]; }  // the side that lies most level is the width
  if (u[0] < 0) u = [-u[0], -u[1]];
  return { c, u, w, h: t };
}
function boxes(map, w, h) {
  const seen = new Uint8Array(w * h), out = [], stack = [];
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || map[s] <= .3) continue; seen[s] = 1; stack.push(s); let n = 0, sum = 0; const edge = [];
    while (stack.length) {
      const p = stack.pop(), x = p % w, y = (p - x) / w; n++; sum += map[p]; let rim = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      for (const [q, ok] of [[p - 1, x > 0], [p + 1, x < w - 1], [p - w, y > 0], [p + w, y < h - 1]]) { if (!ok) continue; if (map[q] <= .3) rim = true; else if (!seen[q]) { seen[q] = 1; stack.push(q); } }
      if (rim) edge.push([x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]);
    }
    if (n < 12 || sum / n < .5) continue;
    const b = boxOf(edge); if (!b || Math.min(b.w, b.h) < 4) continue;
    const grow = b.w * b.h * 1.6 / (2 * (b.w + b.h)); b.w += 2 * grow; b.h += 2 * grow; out.push(b); // the model marks a core that is smaller than the letters
  }
  return out;
}

// ---------- What does it say? ----------
function decode(o, chars) {
  const [, T, C] = o.dims, d = o.data; let t = "", s = 0, n = 0, last = 0;
  for (let i = 0; i < T; i++) { let k = 0, m = -1; for (let c = 0; c < C; c++) { const v = d[i * C + c]; if (v > m) { m = v; k = c; } } if (k && k !== last) { t += chars[k]; s += m; n++; } last = k; }
  return { t: t.trim(), s: n ? s / n : 0 };
}
async function line(R, img, b, f, turn) {
  let { u, w, h } = b; if (turn) { u = [-u[1] * turn, u[0] * turn]; [w, h] = [h, w]; }
  const k = HIGH / (h * f), wide = Math.max(8, Math.min(1600, Math.round(w * f * k))), kx = wide / (w * f), x = paper(wide, HIGH);
  // photo point -> along the line and across it
  x.setTransform(kx * u[0], -k * u[1], kx * u[1], k * u[0], wide / 2 - kx * f * (b.c[0] * u[0] + b.c[1] * u[1]), HIGH / 2 - k * f * (b.c[1] * u[0] - b.c[0] * u[1]));
  x.drawImage(img, 0, 0); const half = [.5, .5, .5];
  return { ...decode(await run(R.rec, tensor(x, wide, HIGH, half, half, Math.max(320, wide))), R.chars), h: h * f };
}
async function read(photo) {
  const R = await start(), img = await createImageBitmap(new Blob([photo], { type: "image/jpeg" })), k = Math.min(1, SIDE / Math.max(img.width, img.height));
  const w = Math.max(32, Math.round(img.width * k / 32) * 32), h = Math.max(32, Math.round(img.height * k / 32) * 32), x = paper(w, h); x.drawImage(img, 0, 0, w, h);
  const map = (await run(R.det, tensor(x, w, h, [.485, .456, .406], [.229, .224, .225]))).data, found = boxes(map, w, h).sort((a, b) => b.w * b.h - a.w * a.h).slice(0, MAX_LINES), out = [], f = 1 / k;
  for (const b of found) {
    const up = b.h > b.w * 1.5; let r = await line(R, img, b, f, up ? 1 : 0); if (up) { const q = await line(R, img, b, f, -1); if (q.s > r.s) r = q; }
    if (r.t && r.s > .6) out.push({ t: r.t.slice(0, 120), h: Math.round(r.h), x: Math.round(b.c[0] * f), y: Math.round(b.c[1] * f) });
  }
  const H = img.height; img.close(); return { lines: out.sort((a, b) => a.y - b.y), high: H };
}
onmessage = async e => { const { id, photo } = e.data; try { postMessage({ id, ...await read(photo) }); } catch (x) { postMessage({ id, error: String(x && x.message || x).slice(0, 200) }); } };

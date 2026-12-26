// Finds barcodes and QR codes in a picture, on this device. zxing-cpp (Apache-2.0) compiled by zxing-wasm (MIT), see licenses.html.
import { prepareZXingModule, readBarcodes } from "./zxing.js";
let ready = null;
// The file is stored gzipped. A server may already have unpacked it, so look at the first two bytes.
const start = () => ready ||= (async () => {
  const r = await fetch(new URL("./zxing.wasm.gz", import.meta.url)); if (!r.ok) throw new Error("scan-files");
  const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2);
  const wasmBinary = h[0] !== 0x1f || h[1] !== 0x8b ? b : await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  await prepareZXingModule({ overrides: { wasmBinary }, fireImmediately: true });
})().catch(e => { ready = null; throw e; });
// only the bytes come over: not every browser can move the memory of a whole ImageData
onmessage = async ({ data: { id, w, h, b } }) => {
  try {
    await start();
    const found = await readBarcodes(new ImageData(new Uint8ClampedArray(b), w, h), { formats: ["EAN-13", "EAN-8", "UPC-A", "UPC-E", "QRCode", "DataMatrix"], maxNumberOfSymbols: 8, tryHarder: true, textMode: "Plain" });
    postMessage({ id, codes: found.filter(c => c.isValid).map(c => ({ format: String(c.format), text: c.text })) });
  } catch (e) { postMessage({ id, codes: [], error: String(e && e.message).slice(0, 200) }); }
};

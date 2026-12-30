// Serves both apps to a simulated phone: made-up data, no server functions, no Firebase. Usage: node server.mjs <port> <home folder> [<business folder>]
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname, normalize } from "node:path";
const [port, home, biz] = process.argv.slice(2), TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webmanifest": "application/manifest+json", ".json": "application/json" };
const seed = readFileSync(new URL("./seed.js", import.meta.url)), pages = readFileSync(new URL("./pages.js", import.meta.url));
createServer((q, s) => {
  const p = normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)); let dir = home, f = p; if (p.startsWith("/biz/")) { dir = biz; f = p.slice(4); } if (f === "/keyboard.js") dir = home; // the same file in both apps: test the new one
  const send = (b, t = ".js") => { s.writeHead(200, { "content-type": TYPE[t] || "application/octet-stream", "cache-control": "no-store" }); s.end(b); };
  if (/\/(cloud|fb|sw|config)\.js$/.test(f)) return send(""); if (f.endsWith("/_seed.js")) return send(seed); if (f.endsWith("/_pages.js")) return send(pages);
  if (f.endsWith("/")) f += "index.html"; const full = dir && join(dir, f); if (!full || !existsSync(full)) { s.writeHead(404); return s.end(); }
  let b = readFileSync(full); if (f === "/index.html") b = b.toString().replace(/<head>/i, '<head><script src="_seed.js"></script>').replace(/<\/body>/i, '<script src="_pages.js"></script></body>');
  send(b, extname(full)); }).listen(+port, "0.0.0.0", () => console.log("serving on " + port));

// Serves both apps to a simulated phone: made-up data, no server functions, no Firebase. Usage: node server.mjs <port> <home folder> [<business folder>]
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join, extname, normalize } from "node:path";
const [port, home, biz] = process.argv.slice(2), TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webmanifest": "application/manifest+json", ".json": "application/json" };
const seed = readFileSync(new URL("./seed.js", import.meta.url)), pages = readFileSync(new URL("./pages.js", import.meta.url));
// CHANNEL=1: the test posts JavaScript to /_do, the open page fetches it with /_next and sends the answer back with its next request
const channel = !!process.env.CHANNEL, chan = readFileSync(new URL("./channel.js", import.meta.url)), todo = [], waiting = new Map(); let page = null, ids = 0;
const body = q => new Promise(r => { let t = ""; q.on("data", c => t += c); q.on("end", () => r(t)); });
const hand = () => { if (page && todo.length) { const s = page; page = null; s.writeHead(200, { "content-type": "application/json" }); s.end(JSON.stringify(todo.shift())); } };
const talk = async (q, s) => { const t = await body(q);
  if (q.url === "/_do") { const id = ++ids, timer = setTimeout(() => { waiting.delete(id); const n = todo.findIndex(c => c.id === id); if (n >= 0) todo.splice(n, 1); s.writeHead(504); s.end(JSON.stringify({ e: "the page did not answer" })); }, 30000); waiting.set(id, r => { clearTimeout(timer); s.writeHead(200); s.end(JSON.stringify(r)); }); todo.push({ id, js: t }); return hand(); }
  if (t) { const r = JSON.parse(t), w = waiting.get(r.id); waiting.delete(r.id); if (w) w(r); }
  if (page) { page.writeHead(204); page.end(); } page = s; q.socket.on("close", () => { if (page === s) page = null; }); setTimeout(() => { if (page === s) { page = null; s.writeHead(204); s.end(); } }, 20000); hand(); };
createServer((q, s) => { if (channel && q.method === "POST") return void talk(q, s).catch(() => s.destroy());
  const p = normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)); let dir = home, f = p; if (p.startsWith("/biz/")) { dir = biz; f = p.slice(4); } if (f === "/keyboard.js") dir = home; // the same file in both apps: test the new one
  const send = (b, t = ".js") => { s.writeHead(200, { "content-type": TYPE[t] || "application/octet-stream", "cache-control": "no-store" }); s.end(b); };
  if (/\/(cloud|fb|sw|config)\.js$/.test(f)) return send(""); if (f.endsWith("/_seed.js")) return send(seed); if (f.endsWith("/_pages.js")) return send(pages); if (f.endsWith("/_chan.js")) return send(chan);
  if (f.endsWith("/")) f += "index.html"; const full = dir && join(dir, f); if (!full || !existsSync(full)) { s.writeHead(404); return s.end(); }
  let b = readFileSync(full); if (f === "/index.html") b = b.toString().replace(/<head>/i, '<head><script src="_seed.js"></script>').replace(/<\/body>/i, '<script src="_pages.js"></script>' + (channel ? '<script src="_chan.js"></script>' : "") + '</body>');
  if (channel && f === "/index.html") b = b.replace("script-src 'self'", "script-src 'self' 'unsafe-eval'");
  send(b, extname(full)); }).listen(+port, "0.0.0.0", () => console.log("serving on " + port));

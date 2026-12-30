// The keyboard check on Apple's simulator, in Safari. Usage: node ios.mjs <name> <udid> <folder for pictures> [<ready-made test helper>]
// Appium (port 4723) only does what a hand does: tapping, typing, turning. The page itself answers through server.mjs (port 8099, CHANNEL=1).
import { execFileSync } from "node:child_process"; import http from "node:http"; import { writeFileSync, mkdirSync } from "node:fs"; import { run } from "./run.mjs";
const [name, udid, out, wda] = process.argv.slice(2), sleep = ms => new Promise(r => setTimeout(r, ms)); mkdirSync(out, { recursive: true });
// node:http instead of fetch: starting can take more than fetch's 5 minutes
const post = (port, m, p, b) => new Promise((ok, no) => { const q = http.request({ host: "127.0.0.1", port, path: p, method: m, headers: { "content-type": "application/json" } }, r => { let t = ""; r.on("data", c => t += c); r.on("end", () => { try { ok(JSON.parse(t)); } catch (e) { no(e); } }); }); q.on("error", no); q.end(b); });
const req = async (m, p, b) => { const v = (await post(4723, m, p, b ? JSON.stringify(b) : undefined)).value; if (v && v.error) throw new Error(p + " " + v.error + ": " + String(v.message).slice(0, 400)); return v; };
const page = async js => { const r = await post(8099, "POST", "/_do", js); if (r.e) throw new Error(r.e); return r.v; };
const caps = { platformName: "iOS", "appium:automationName": "XCUITest", "appium:udid": udid, "appium:bundleId": "com.apple.mobilesafari", "appium:noReset": true, "appium:connectHardwareKeyboard": false, "appium:forceSimulatorSoftwareKeyboardPresence": true, "appium:wdaLaunchTimeout": 600000, "appium:wdaConnectionTimeout": 600000, "appium:simulatorStartupTimeout": 300000, "appium:newCommandTimeout": 900, "appium:waitForIdleTimeout": 0, ...(wda ? { "appium:usePreinstalledWDA": true, "appium:prebuiltWDAPath": wda } : {}) };
const S = "/session/" + (await req("POST", "/session", { capabilities: { alwaysMatch: caps } })).sessionId; console.log("Appium is ready", new Date().toISOString().slice(11, 19));
const native = (cmd, a = {}) => req("POST", S + "/execute/sync", { script: "mobile: " + cmd, args: [a] });
let opened = false; const tops = new Map();
const d = { name, px: 1, guess: 62, slow: true, eval: page, evalAsync: js => page(`return ${js}`),
  open: async u => { if (opened) await page(`setTimeout(() => { location.href = ${JSON.stringify(u)}; }, 50)`).catch(() => {}); else for (let n = 0; ; n++) try { execFileSync("xcrun", ["simctl", "openurl", udid, u]); break; } catch (e) { if (n > 4) throw e; console.log("Safari did not open yet"); await sleep(15000); } opened = true; await sleep(3000); },
  drag: (by, h) => { const from = Math.round(62 + h / 2 + by / 2); return native("dragFromToForDuration", { duration: 0.1, fromX: 8, fromY: from, toX: 8, toY: from - by }); }, // along the edge, where nothing can be pressed
  tapAt: (x, y) => native("tap", { x, y }),
  clear: () => name === "iPhone" ? native("tap", { x: 364, y: 614 }) : null, // the cross of Safari's own first-time tip, which lies over the page
  type: async t => { try { const el = await req("GET", S + "/element/active"); await req("POST", `${S}/element/${Object.values(el)[0]}/value`, { text: t }); } catch (e) { console.log("typing:", e.message); await native("keys", { keys: [...t] }).catch(e => console.log("keys:", e.message)); } },
  shot: async n => { execFileSync("xcrun", ["simctl", "io", udid, "screenshot", `${out}/${name}-${n}.png`], { stdio: "ignore" }); },
  keyboardTop: async () => { const h = await page("return Math.round(visualViewport.height * visualViewport.scale) + \"x\" + screen.width + innerWidth"); if (tops.has(h)) return tops.get(h); const top = await d.askTop(); if (top != null) tops.set(h, top); return top; }, // asking the phone is slow on a full page, so once per size
  askTop: async () => { const els = await req("POST", S + "/elements", { using: "class name", value: "XCUIElementTypeKeyboard" }); if (!els.length) return null; const r = await req("GET", `${S}/element/${Object.values(els[0])[0]}/rect`); return r.height > 60 ? r.y : null; },
  turn: side => req("POST", S + "/orientation", { orientation: side ? "LANDSCAPE" : "PORTRAIT" }) };
let r; try { r = await run(d, { base: "http://127.0.0.1:8099" }); } catch (e) { console.log("Error", e.message); await d.shot("stopped"); process.exit(1); }
writeFileSync(`${out}/${name}.json`, JSON.stringify(r, null, 1)); await req("DELETE", S).catch(() => {});
if (!r.keyboards) { console.log("no keyboard ever appeared: this run proves nothing"); process.exit(1); } process.exit(r.bad.length ? 1 : 0);

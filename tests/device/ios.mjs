// The keyboard check on Apple's simulator, in Safari, through Appium. Usage: node ios.mjs <name> <udid> <folder for pictures>   (needs appium on 4723, server on 8099)
import { execFileSync } from "node:child_process"; import { writeFileSync, mkdirSync } from "node:fs"; import { run } from "./run.mjs";
const [name, udid, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const req = async (m, p, b) => { const r = await fetch("http://127.0.0.1:4723" + p, { method: m, headers: { "content-type": "application/json" }, body: b ? JSON.stringify(b) : undefined }), j = await r.json(); if (j.value && j.value.error) throw new Error(p + " " + j.value.error + ": " + j.value.message); return j.value; };
const s = await req("POST", "/session", { capabilities: { alwaysMatch: { platformName: "iOS", browserName: "Safari", "appium:automationName": "XCUITest", "appium:udid": udid, "appium:noReset": true, "appium:connectHardwareKeyboard": false, "appium:forceSimulatorSoftwareKeyboardPresence": true, "appium:wdaLaunchTimeout": 600000, "appium:wdaConnectionTimeout": 600000, "appium:simulatorStartupTimeout": 300000, "appium:webviewConnectTimeout": 60000, "appium:newCommandTimeout": 600, "appium:safariInitialUrl": "http://127.0.0.1:8099/" } } });
const S = "/session/" + s.sessionId, cur = {}, ctx = async c => { if (cur.c !== c) { await req("POST", S + "/context", { name: c }); cur.c = c; } };
await req("POST", S + "/timeouts", { script: 20000 });
let web = (await req("GET", S + "/contexts")).find(c => /WEBVIEW/.test(c)); console.log("context", web);
const exec = async (js, a = "sync") => { await ctx(web); return req("POST", `${S}/execute/${a}`, { script: js, args: [] }); }, native = async (cmd, a = {}) => { await ctx("NATIVE_APP"); return req("POST", S + "/execute/sync", { script: "mobile: " + cmd, args: [a] }); };
const d = { name, px: 1, guess: 60, open: async u => { await ctx(web); await req("POST", S + "/url", { url: u }); }, eval: js => exec(js),
  evalAsync: js => exec(`const done = arguments[arguments.length - 1]; Promise.resolve(${js}).then(v => done({ v }), e => done({ e: String(e) }));`, "async").then(r => { if (r.e) throw new Error(r.e); return r.v; }),
  tapAt: (x, y) => native("tap", { x, y }), type: async t => { await ctx("NATIVE_APP"); await native("keys", { keys: [...t] }).catch(async () => { const el = await req("GET", S + "/element/active"); await req("POST", `${S}/element/${Object.values(el)[0]}/value`, { text: t }); }); },
  shot: async n => { execFileSync("xcrun", ["simctl", "io", udid, "screenshot", `${out}/${name}-${n}.png`], { stdio: "ignore" }); },
  keyboardTop: async () => { await ctx("NATIVE_APP"); const els = await req("POST", S + "/elements", { using: "class name", value: "XCUIElementTypeKeyboard" }); if (!els.length) return null; const r = await req("GET", `${S}/element/${Object.values(els[0])[0]}/rect`); return r.height > 60 ? r.y : null; },
  turn: async side => { await ctx("NATIVE_APP"); await req("POST", S + "/orientation", { orientation: side ? "LANDSCAPE" : "PORTRAIT" }); } };
const r = await run(d, { base: "http://127.0.0.1:8099" }); writeFileSync(`${out}/${name}.json`, JSON.stringify(r, null, 1)); await req("DELETE", S).catch(() => {});
if (!r.keyboards) { console.log("no keyboard ever appeared: this run proves nothing"); process.exit(1); } process.exit(r.bad.length ? 1 : 0);

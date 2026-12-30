// The keyboard check on an Android emulator, in Chrome. Usage: node android.mjs <name> <folder for pictures>   (needs adb, playwright, server on 8099)
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process"; import { writeFileSync, mkdirSync } from "node:fs"; import { run } from "./run.mjs";
const { _android } = createRequire(import.meta.url)("playwright"), [name, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const adb = (...a) => execFileSync("adb", a, { maxBuffer: 1e8 }), sh = (...a) => adb("shell", ...a).toString(), sleep = ms => new Promise(r => setTimeout(r, ms));
sh("settings", "put", "secure", "show_ime_with_hard_keyboard", "1"); sh("settings", "put", "system", "accelerometer_rotation", "0"); adb("reverse", "tcp:8099", "tcp:8099");
const [dev] = await _android.devices(), ctx = await dev.launchBrowser(), page = ctx.pages()[0] || await ctx.newPage(); console.log("Chrome", ctx.browser()?.version());
page.on("pageerror", e => console.log("page error:", e.message));
await page.goto("http://127.0.0.1:8099/"); const px = await page.evaluate(() => devicePixelRatio);
const d = { name, px, guess: 80 * px, open: u => page.goto(u), eval: js => page.evaluate(`(()=>{${js}})()`), evalAsync: js => page.evaluate(js),
  tapAt: async (x, y) => { sh("input", "tap", String(Math.round(x)), String(Math.round(y))); }, type: async t => { sh("input", "text", t); },
  shot: async n => writeFileSync(`${out}/${name}-${n}.png`, adb("exec-out", "screencap", "-p")),
  keyboardTop: async () => { const m = [...sh("dumpsys", "window").matchAll(/type=ime[^\n]*?frame=\[(-?\d+),(-?\d+)\]\[(\d+),(\d+)\][^\n]*?visible=true/g)].find(m => +m[4] > +m[2]); return m ? +m[2] : null; },
  turn: async side => { const now = +(/rotation=(\d)/.exec(sh("dumpsys", "window", "displays")) || [0, 0])[1]; d.home ??= now; sh("settings", "put", "system", "user_rotation", String(side ? (d.home + 1) % 4 : d.home)); await sleep(500); } };
const r = await run(d, { base: "http://127.0.0.1:8099" }); writeFileSync(`${out}/${name}.json`, JSON.stringify(r, null, 1)); await ctx.close().catch(() => {});
if (!r.keyboards) { console.log("no keyboard ever appeared: this run proves nothing"); process.exit(1); } process.exit(r.bad.length ? 1 : 0);

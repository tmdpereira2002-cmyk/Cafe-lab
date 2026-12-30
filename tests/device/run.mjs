// Opens every screen where something can be typed on a real (simulated) phone or tablet, taps each field with a finger and
// looks whether it is still visible above the real on-screen keyboard. Used by android.mjs and ios.mjs.
// d: { name, eval(js), tapAt(deviceX, deviceY), type(text), shot(name), keyboardTop() in device pixels or null, turn(sideways), px: device pixels per page pixel }
const LIMIT = +process.env.LIMIT || 6, sleep = ms => new Promise(r => setTimeout(r, ms));
export async function run(d, { base, apps = process.env.APP === "business" ? ["/biz/"] : process.env.APP === "home" ? ["/"] : ["/", "/biz/"] }) {
  const bad = [], seen = [], gone = []; let shots = 0, off = null, keyboards = 0;
  const E = (f, ...a) => d.eval(`return (${f})(${a.map(x => JSON.stringify(x)).join(",")})`);
  const tap = async i => { // finger on field i; the browser's own bars move, so learn from each tap where the page starts
    for (let n = 0; n < 4; n++) {
      let p = await E(i => KB.place(i), i); for (let m = 0; m < 6; m++) { if (!p) return false; await sleep(250); const q = await E(i => KB.place(i), i); const still = q && Math.abs(q.y - p.y) < 1 && q.vt === p.vt; p = q; if (still) break; } // wait until the keyboard of the last field is gone
      if (n && d.drag) for (let m = 0; m < 60; m++) { p = await E(i => KB.where(i), i); if (!p || p.away <= 0 && p.away > 100 - p.h) break; await d.drag(Math.max(-250, Math.min(250, p.away)), p.h); await sleep(700); } // missed: scroll there with a finger, like a person
      if (n && p) console.log("again", i, n, JSON.stringify(p), JSON.stringify(await E(() => window.__tap)));
      if (!p) return false; await E(() => { KB.watch(); return 1; });
      const x = p.x * d.px, y = Math.max(d.top || 0, (p.y - p.vt) * d.px + (off ?? d.guess)); // never on the browser's own buttons
      await d.tapAt(x, y); await sleep(350);
      const t = await E(() => window.__tap); if (t && Math.abs(y - t.y * d.px - d.guess) < 150 * d.px) off = y - t.y * d.px; else { off = d.guess + [25, -20, 0, 0][n] * d.px; if (n && d.clear) await d.clear(); } // nothing felt: start again from the usual place, and close any question of the browser's own that lies over the page
      if (n === 3 && !(t && +t.i === i)) console.log("tap", JSON.stringify({ p, x, y, t, off, px: d.px }));
      if (t && +t.i === i) return true; await E(() => { document.activeElement && document.activeElement.blur(); scrollBy({ top: -40, behavior: "instant" }); return 1; }); await sleep(400); } // Safari sometimes shows an older scroll position: move once more
    return false; };
  const about = () => E(() => { const v = visualViewport; return { js: !!document.getElementById("kbCss"), touch: navigator.maxTouchPoints, coarse: matchMedia("(any-pointer:coarse)").matches, inner: innerHeight, client: document.documentElement.clientHeight, w: document.documentElement.clientWidth, vv: v.height, vt: v.offsetTop, eye: KB.eye(), scale: v.scale, y: scrollY, cls: document.documentElement.className, ev: window.__ev, ua: navigator.userAgent }; });
  const check = async (what, i) => { let s, top, low, real; for (let n = 0; n < 8; n++) { await sleep(250); s = await E(i => ({ ...KB.see(i), ok: KB.ok(KB.see(i)) }), i); 
      top = await d.keyboardTop(); low = s.gone ? 0 : s.bottom * d.px + off; real = top == null || s.gone || low <= top + 3 * d.px;
      if (s.ok && s.kbOpen && real && n) break; }
    if (s.gone) { gone.push(what); console.log("GONE", what); }
    // the keyboard itself, as the phone reports it: the field's lower edge must be above its top
    if (top != null) keyboards++;
    seen.push({ what, ...s, keyboardTop: top, fieldBottom: Math.round(low) });
    if (!s.gone && !(s.ok && real)) { bad.push({ what, ...s, keyboardTop: top, fieldBottom: Math.round(low) }); console.log("HIDDEN", JSON.stringify(bad.at(-1)), JSON.stringify(await about())); if (shots++ < 12) await d.shot("hidden-" + what.replace(/\W+/g, "-").slice(0, 60)); }
    if (seen.length < 3 || !s.kbOpen && seen.length < 12) console.log("ABOUT", what, JSON.stringify(await about())); return top; };
  for (const app of apps) {
    const label = app === "/" ? "home" : "business"; await d.open(base + app); for (let n = 0; n < 60 && !(await E(() => !!window.KB)); n++) await sleep(500);
    const screens = await E(() => KB.screens), rest = screens.filter(s => !/^(recipe|after the brew) (?!v60|moka)/.test(s));
    for (const s of rest) { let fields; if (d.slow) console.log(new Date().toISOString().slice(11, 19), label, s); try { fields = await d.evalAsync(`KB.go(${JSON.stringify(s)})`); } catch (e) { console.log("could not open", label, s, String(e.message).slice(0, 200)); bad.push({ what: `${label}: ${s}`, error: "not opened" }); continue; }
      const step = Math.max(1, Math.ceil(fields.length / LIMIT)), pick = [...new Set([...Array(fields.length).keys()].filter(i => i % step === 0).concat(fields.length ? [fields.length - 1] : []))];
      for (const i of pick) try { const what = `${label}: ${s}: ${fields[i]}`; if (!(await tap(i))) { const away = await E(i => !KB.place(i), i); if (away) { gone.push(what); console.log("GONE", what); } else { bad.push({ what, error: "could not tap it" }); console.log("NOT TAPPED", what); await d.shot("untapped-" + what.replace(/\W+/g, "-").slice(0, 60)); } continue; }
        await check(what, i); if (i === pick[0] && /beans|list|sign in|prices|moka|account|dial$|log/.test(s)) { await sleep(1200); await d.shot(`${label}-${s.replace(/\W+/g, "-")}`); }
        await E(() => { document.activeElement && document.activeElement.blur(); return 1; }); await sleep(450); } catch (e) { console.log("Error", label, s, String(e.message).slice(0, 300)); bad.push({ what: label + ": " + s, error: "stopped" }); await d.open(base + app); await sleep(2500); break; } }
    if (label === "home") { // typing for real, and turning the device while the keyboard is open
      await d.evalAsync(`KB.go("beans")`); if (await tap(0)) { await E(() => { const q = document.activeElement; q.value = ""; q.dispatchEvent(new Event("input", { bubbles: true })); return 1; }); await d.type("lavazza"); await sleep(1200); await check("typing: lavazza", 0); await d.shot("typing"); const list = await E(() => { const e = document.querySelector("#fcOut .fcCard b"); if (!e) return false; const r = e.getBoundingClientRect(), v = visualViewport; return r.top >= KB.eye() && r.bottom <= KB.eye() + v.height; }); if (!list) { bad.push({ what: "the coffees found are hidden" }); console.log("HIDDEN the coffees found"); }
        if (d.turn) for (const side of [true, false]) { await d.turn(side); await sleep(2500); const s = await E(() => ({ ...KB.see(0), ok: KB.ok(KB.see(0)) })); await d.shot(side ? "turned-sideways" : "turned-back"); console.log("turned", side, JSON.stringify(s)); if (!s.ok) bad.push({ what: "after turning " + (side ? "sideways" : "back"), ...s }); } } }
  }
  console.log(`${d.name}: ${seen.length} fields tapped, keyboard seen ${keyboards} times, ${gone.length} replaced while typing, ${bad.length} problems`);
  return { bad, seen, keyboards };
}

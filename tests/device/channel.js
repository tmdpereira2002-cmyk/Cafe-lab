// Lets the test talk to the page through the test server instead of Safari's debugger, which stops answering on slow computers.
// Only in the pages that server.mjs serves with CHANNEL=1, never in the app itself.
(async () => { const me = Math.random().toString(36).slice(2); let done = "";
  for (;;) try { const r = await fetch("/_next?me=" + me, { method: "POST", body: done }); done = ""; if (r.status !== 200) continue; const c = await r.json(); let v, e; try { v = await new Function(c.js)(); } catch (x) { e = String(x); } done = JSON.stringify({ id: c.id, v, e }); }
  catch (e) { await new Promise(r => setTimeout(r, 300)); } })();

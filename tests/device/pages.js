// Runs inside the page: opens every screen and window of either app where something can be typed (used by all keyboard tests).
// Nothing here reaches the live apps: it runs on made-up data from tests/device/server.mjs.
window.__ev = []; for (const k of ["resize", "scroll"]) visualViewport.addEventListener(k, () => { __ev.push(k[0] + Math.round(visualViewport.height) + "y" + Math.round(scrollY) + "@" + Math.round(performance.now())); __ev.splice(0, __ev.length - 12); });
window.KB = (() => {
  const biz = !document.getElementById("fcQ") && typeof MENUS === "object", $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms));
  const closeAll = () => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); document.querySelectorAll(".pkWrap").forEach(d => d.remove()); };
  const unfold = r => r.querySelectorAll("details").forEach(d => { d.open = true; });
  const open = (sel, wasHidden) => { unfold(document.querySelector(sel)); (wasHidden ? document.querySelectorAll(wasHidden) : []).forEach(e => { e.hidden = false; }); };
  const S1 = {}; // name -> function that opens it
  if (!biz) {
    for (const k of ["brew", "tools", "beans", "journal", "hist", "learn", "taste", "know", "you", "log", "dial"]) S1[k] = () => { show(k); open("main", ".editBag"); };
    for (const k of Object.keys(METHODS)) if (k !== "espresso") {
      S1["recipe " + k] = () => { pickMethod(k); open("main"); };
      S1["after the brew " + k] = () => { pickMethod(k); startRate(null); open("main"); }; }
    S1["log, all settings"] = () => { show("log"); if ($("gsFields").hidden) $("gsEdit").click(); if (!$("gsHave").hidden) $("gsHave").click(); open("main"); };
    S1["coffee words"] = async () => { show("know"); renderLibrary($("knowSimple"), "en", libOpen, "words"); await wait(500); };
    S1["traditions"] = async () => { show("know"); renderLibrary($("knowSimple"), "en", libOpen, "trad"); await wait(500); };
    S1["a saved shot"] = () => { show("dial"); renderDial(shots[0].id, { edit: true }); open("main"); };
    S1["describe a coffee"] = () => { show("beans"); const q = $("fcQ"); q.value = "zzqqxx"; q.dispatchEvent(new Event("input", { bubbles: true })); };
    S1["window: setup"] = () => { openSetup(); open("#setupDlg", "#setupDlg [hidden]"); };
    S1["window: your own gear"] = () => { const d = $("gearDlg"); d.showModal(); open("#gearDlg", "#gearDlg [hidden]"); };
    S1["window: create account"] = () => { openWho(true); open("#whoDlg"); };
    S1["window: sign in"] = () => { openWho(true); $("acctIn").click(); open("#whoDlg"); };
    S1["list: grinder"] = () => { openSetup(); document.querySelector("#setupDlg .pkBtn").click(); };
    S1["list: coffee"] = () => { show("log"); Picker.open($("bean")); };
  } else {
    S1["sign in"] = () => {}; S1["new café"] = () => document.querySelector('[data-m="up"]').click();
    for (const role of ["boss", "trainee"]) for (const [s] of MENUS[role]) S1[role + " " + s] = () => { S.role = role; S.section = s; go(); open("#view"); };
    const boss = f => () => { S.role = "boss"; S.section = "recipes"; go(); f(); open("#dlg"); };
    S1["window: a drink"] = boss(() => editDrink(S.menu[0])); S1["window: prices"] = boss(() => editPrices()); S1["window: milk and extras"] = boss(() => editOpts());
    S1["window: hygiene"] = boss(() => openHyg()); S1["window: allergens"] = boss(() => editAlg()); S1["lists to pick from"] = async () => { S.role = "boss"; S.section = "setup"; go(); await wait(200); document.querySelector("#view .pkBtn").click(); };
    S1["coffee words"] = async () => { S.role = "boss"; S.section = "know"; kTab = "lib"; kSec = "words"; go(); await wait(600); };
  }
  document.addEventListener("click", e => { if (e.target.closest && e.target.closest("a[href]")) e.preventDefault(); }, true); // a tap beside the field must not leave the app
  // where the visible part starts, measured like getBoundingClientRect does (iPhones move those measurements along: see keyboard.js)
  const eye = () => visualViewport.pageTop + document.documentElement.getBoundingClientRect().top;
  let left = false;
  const visible = e => { const r = e.getBoundingClientRect(); return e.checkVisibility() && r.width > 0 && r.height > 0; };
  return { eye,
    screens: Object.keys(S1), biz,
    async go(name) { document.activeElement && document.activeElement.blur(); closeAll(); await wait(60);
      if (biz && !left && !/sign in|new café/.test(name)) { left = true; (document.querySelector('[data-m="in"]') || document.body).click(); $("lgLook").click(); await wait(500); }
      await S1[name](); await wait(350);
      const top = [...document.querySelectorAll("dialog[open]")].pop() || $("loginGate") || document.body; document.querySelectorAll("[data-kbt]").forEach(e => e.removeAttribute("data-kbt")); let n = 0;
      top.querySelectorAll("input,textarea,[contenteditable]").forEach(e => { if (!/^(button|checkbox|radio|range|file|color|date|hidden|submit)$/.test(e.type) && !e.readOnly && !e.disabled && visible(e)) e.dataset.kbt = n++; });
      return [...document.querySelectorAll("[data-kbt]")].map(e => e.id || Object.entries(e.dataset).filter(([k]) => k !== "kbt").map(([k, v]) => k + "=" + String(v).slice(0, 14)).join() || e.name || e.type); },
    // before the tap: the field as low on the screen as it goes, the worst place for a keyboard
    place(i) { const e = document.querySelector(`[data-kbt="${i}"]`); if (!e) return null; for (let n = e.parentElement; n; n = n.parentElement) if (n.tagName === "DETAILS") n.open = true; // an earlier tap may have folded it
      e.scrollIntoView({ block: "end", behavior: "instant" });
      const nav = document.querySelector("body>nav"), r0 = e.getBoundingClientRect(), v = visualViewport, low = nav && !e.closest("dialog") ? nav.getBoundingClientRect().top : eye() + v.height;
      if (r0.bottom > low - 4 && !e.closest("dialog")) scrollBy({ top: r0.bottom - low + 8, behavior: "instant" });
      const r = e.getBoundingClientRect(); if (!r.width) return null; return { x: r.left + Math.min(r.width / 2, 60), y: r.top + Math.min(r.height / 2, 24), vt: eye() }; },
    // where the field is now, without moving anything, and how far a finger has to move the page to get it just above the bottom
    where(i) { const e = document.querySelector(`[data-kbt="${i}"]`); if (!e) return null; const r = e.getBoundingClientRect(), nav = document.querySelector("body>nav"), v = visualViewport, low = nav && !e.closest("dialog") ? nav.getBoundingClientRect().top : eye() + v.height;
      return r.width ? { x: r.left + Math.min(r.width / 2, 60), y: r.top + Math.min(r.height / 2, 24), vt: eye(), away: Math.round(Math.min(r.bottom, r.top + 60) - low + 30), h: Math.round(v.height), sy: Math.round(scrollY), doc: document.documentElement.scrollHeight } : null; },
    watch() { window.__tap = null; addEventListener("pointerdown", e => { window.__tap = { y: e.clientY - eye(), i: e.target.dataset ? e.target.dataset.kbt : null, on: e.target.tagName + "." + (e.target.id || e.target.className) }; }, { once: true, capture: true }); },
    // where is the field now?
    see(i) { const e = document.querySelector(`[data-kbt="${i}"]`), v = visualViewport; if (!e) return { gone: true }; const r = e.getBoundingClientRect(), x = Math.max(1, Math.min(innerWidth - 2, r.left + Math.min(r.width / 2, 60))), hit = document.elementFromPoint(x, r.top + Math.min(r.height / 2, 20));
      return { focus: document.activeElement === e, top: Math.round(r.top - eye()), bottom: Math.round(Math.min(r.bottom, r.top + 60) - eye()), search: e.type === "search", left: Math.round(r.left - v.offsetLeft), room: Math.round(v.height), scale: +v.scale.toFixed(2), kbOpen: document.documentElement.classList.contains("kbOpen"), free: !!hit && (hit === e || e.contains(hit) || !!(hit.closest("label") && hit.closest("label").contains(e))), over: hit ? hit.id || hit.className || hit.tagName : null }; },
    ok: s => s.gone || s.top >= -1 && s.bottom <= s.room + 1 && s.free && s.scale < 1.02 && (!s.search || s.top < s.room * 0.45),
  };
})();

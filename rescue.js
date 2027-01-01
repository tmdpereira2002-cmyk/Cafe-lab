// Rescue screen. If the app can't start (for example because the data saved on this device is damaged),
// show a way out instead of a dead page: save a copy of the data, then start fresh. app.js sets
// window.cafeLabReady at its very end. Built with DOM methods only (no innerHTML), so it can't inject anything.
(() => {
  const KEEP = /^(cafeWork|clb|cafeLabBusiness)/; // Café Lab Business may share this web address: leave its data alone
  let lang = "en";
  try { const s = JSON.parse(localStorage.getItem("setup") || "{}"); if (["en", "pt", "nl", "it"].includes(s && s.lang)) lang = s.lang; } catch (e) { /* damaged setup */ }
  if (lang === "en") { const n = String(navigator.language || "").slice(0, 2).toLowerCase(); if (n === "pt" || n === "nl" || n === "it") lang = n; }
  const T = {
    en: ["Café Lab couldn't start", "Something in the data saved on this device stops the app from starting. Save a copy of your data first, then start fresh. If you use an account, your synced data comes back when you sign in.", "Save a copy of my data", "Start fresh on this device", "Delete everything Café Lab saved on this device and start again?"],
    pt: ["O Café Lab não conseguiu abrir", "Algo nos dados guardados neste dispositivo impede a app de abrir. Guarda primeiro uma cópia dos teus dados e depois começa de novo. Se usas uma conta, os dados sincronizados voltam quando iniciares sessão.", "Guardar uma cópia dos meus dados", "Começar de novo neste dispositivo", "Apagar tudo o que o Café Lab guardou neste dispositivo e começar de novo?"],
    nl: ["Café Lab kon niet starten", "Iets in de gegevens op dit apparaat houdt de app tegen. Bewaar eerst een kopie van je gegevens en begin dan opnieuw. Gebruik je een account, dan komen je gesynchroniseerde gegevens terug zodra je inlogt.", "Bewaar een kopie van mijn gegevens", "Opnieuw beginnen op dit apparaat", "Alles wissen wat Café Lab op dit apparaat heeft bewaard en opnieuw beginnen?"],
    it: ["Café Lab non è riuscito ad avviarsi", "Qualcosa nei dati salvati su questo dispositivo impedisce all'app di avviarsi. Prima salva una copia dei tuoi dati, poi ricomincia da capo. Se usi un account, i dati sincronizzati tornano quando accedi.", "Salva una copia dei miei dati", "Ricomincia da capo su questo dispositivo", "Eliminare tutto quello che Café Lab ha salvato su questo dispositivo e ricominciare?"]
  }[lang];
  function save() {
    const out = { app: "bica-lab-rescue", at: new Date().toISOString(), localStorage: {} };
    try { for (const k of Object.keys(localStorage)) if (!KEEP.test(k)) out.localStorage[k] = localStorage.getItem(k); } catch (e) { /* storage blocked */ }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
    a.download = "cafe-lab-data-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function fresh() {
    if (!confirm(T[4])) return;
    try { for (const k of Object.keys(localStorage)) if (!KEEP.test(k)) localStorage.removeItem(k); } catch (e) { /* storage blocked */ }
    location.reload();
  }
  function show() {
    if (document.getElementById("rescue")) return;
    const box = document.createElement("div"); box.id = "rescue"; box.setAttribute("role", "alertdialog"); box.setAttribute("aria-labelledby", "rescueT");
    Object.assign(box.style, { position: "fixed", inset: "0", zIndex: "9999", background: "#f4ede6", color: "#2a1d16", padding: "max(24px, env(safe-area-inset-top)) 20px 24px", overflow: "auto", font: "16px/1.5 system-ui, sans-serif" });
    const h = document.createElement("h1"); h.id = "rescueT"; h.textContent = T[0]; Object.assign(h.style, { fontSize: "22px", margin: "0 0 12px" });
    const p = document.createElement("p"); p.textContent = T[1]; p.style.maxWidth = "34em";
    const btn = (label, fn, main) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.addEventListener("click", fn);
      Object.assign(b.style, { display: "block", width: "100%", maxWidth: "24em", minHeight: "48px", margin: "12px 0 0", borderRadius: "12px", font: "inherit", fontWeight: "600", cursor: "pointer",
        border: main ? "0" : "1px solid #b8732a", background: main ? "#8a4f14" : "transparent", color: main ? "#fff" : "#8a4f14" }); return b; };
    box.append(h, p, btn(T[2], save, true), btn(T[3], fresh, false));
    document.body.appendChild(box);
  }
  let failed = false;
  addEventListener("error", () => { failed = true; });
  addEventListener("load", () => setTimeout(() => {
    if (window.cafeLabReady || window.top !== window.self) return; // started fine, or blanked by the frame guard
    if (failed || document.getElementById("whoBtn")) show();
  }, 400));
})();

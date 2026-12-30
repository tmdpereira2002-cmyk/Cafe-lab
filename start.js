// First script on the page. Right after an update the phone can hold a mix: the new page with older saved scripts.
// If the app doesn't start because of that, wait for the new version to finish installing and open again, once.
// Nothing saved on the device is touched. If it still doesn't start, rescue.js offers a way out.
// The name of this file must stay new to old versions (their service worker hands out saved copies of files it knows).
(() => {
  const KEY = "startAgain", wait = ms => new Promise(ok => setTimeout(ok, ms));
  let tried = true; try { tried = sessionStorage.getItem(KEY) === "1"; } catch (e) { /* no storage: don't risk a loop */ }
  const SAY = { pt: "A atualizar o Café Lab…", nl: "Café Lab bijwerken…", en: "Updating Café Lab…" };
  async function again() {
    try { sessionStorage.setItem(KEY, "1"); if (sessionStorage.getItem(KEY) !== "1") return; } catch (e) { return; }
    let lang = ""; try { lang = JSON.parse(localStorage.getItem("setup") || "{}").lang; } catch (e) { /* damaged setup */ }
    const box = document.createElement("div"); box.setAttribute("role", "status"); box.textContent = SAY[lang] || SAY[String(navigator.language).slice(0, 2)] || SAY.en;
    Object.assign(box.style, { position: "fixed", inset: "0", zIndex: "10000", display: "grid", placeItems: "center", background: "#f2f0ea", color: "#1b1a17", font: "600 18px system-ui,sans-serif" }); // above the rescue screen
    document.body.append(box);
    try { // the new version is complete when no worker is installing any more
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) { await Promise.race([reg.update(), wait(8000)]).catch(() => {}); for (let i = 0; i < 60 && (reg.installing || reg.waiting); i++) await wait(250); await wait(300); }
    } catch (e) { /* no service worker */ }
    location.reload();
  }
  addEventListener("load", () => {
    if (window.cafeLabReady) { try { sessionStorage.removeItem(KEY); } catch (e) { /* nothing to clear */ } return; }
    if (!tried && navigator.onLine !== false && window.top === window.self) again();
  });
})();

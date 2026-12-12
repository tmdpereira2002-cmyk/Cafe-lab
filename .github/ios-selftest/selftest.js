// CI only (never shipped): runs inside the iOS Simulator build, after native.js, and writes
// "SELFTEST" lines to the console, which Capacitor copies to the app's output in Debug builds,
// and to Documents/selftest-log.txt in the app's own folder (the workflow reads both).
// It checks the real native bridge: plugins, files, haptics, status bar, the shot timer hook,
// the backup share sheet (left open for the screenshot) and whether Firebase Auth accepts
// requests from the app's origin (one sign-in attempt with an address that cannot exist).
(async () => {
  const C = window.Capacitor, P = (C && C.Plugins) || {};
  const lines = []; let saving = Promise.resolve();
  const keep = line => {
    console.log(line); lines.push(line);
    const data = lines.join("\n") + "\n";
    saving = saving.then(() => P.Filesystem && P.Filesystem.writeFile({ path: "selftest-log.txt", data, directory: "DOCUMENTS", encoding: "utf8" })).catch(() => {});
  };
  const log = (...a) => keep("SELFTEST " + a.join(" "));
  const fail = (...a) => keep("SELFTEST FAIL " + a.join(" "));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  log("origin", location.href, "native", !!(C && C.isNativePlatform && C.isNativePlatform()), "platform", C && C.getPlatform && C.getPlatform());
  log("plugins", Object.keys(P).sort().join(","));
  for (const p of ["Haptics", "Share", "Filesystem", "Browser", "SystemBars"]) if (!P[p]) fail("missing plugin", p);
  log("languages", JSON.stringify(navigator.languages), "app language", setup.lang);
  log("secureContext", window.isSecureContext, "serviceWorker", "serviceWorker" in navigator, "indexedDB", typeof indexedDB);
  const installUi = !!document.querySelector(".instBar:not([hidden])") || !!document.getElementById("installBox") || ![...document.querySelectorAll(".appLink")].every(e => e.hidden);
  (installUi ? fail : log)("install hints shown", installUi);
  const lesson = LEARN.find(l => l[0] === "phone")[1];
  (lesson === "Keep your log safe" ? log : fail)("lesson", lesson);
  log("cafeNative", typeof window.cafeNative);
  // the page starts below the status bar (native.js): more than the web's 20px on a phone with a notch
  const top = parseFloat(getComputedStyle(document.body).paddingTop);
  (top > 20 ? log : fail)("page top padding", top + "px", "status bar strip", getComputedStyle(document.body, "::before").height);

  try {
    const r = await P.Filesystem.writeFile({ path: "selftest.txt", data: "ok", directory: "CACHE", encoding: "utf8" });
    const back = await P.Filesystem.readFile({ path: "selftest.txt", directory: "CACHE", encoding: "utf8" });
    await P.Filesystem.deleteFile({ path: "selftest.txt", directory: "CACHE" });
    (back.data === "ok" ? log : fail)("filesystem", r.uri.replace(/\/Users\/[^/]+/, "~"), "read back", back.data);
  } catch (e) { fail("filesystem", e.message); }
  try { await P.Haptics.impact({ style: "MEDIUM" }); await P.Haptics.notification({ type: "SUCCESS" }); log("haptics ok"); } catch (e) { fail("haptics", e.message); }
  try { log("status bar style", (await P.SystemBars.getStyle()).style); } catch (e) { fail("status bar", e.message); }

  // the shot timer through the real button (native.js adds haptics on start and stop)
  try {
    show("log"); const b = document.getElementById("timerBtn");
    b.click(); await wait(1600); b.click();
    log("shot timer", document.getElementById("time").value, "s");
  } catch (e) { fail("shot timer", e.message); }

  // Firebase Auth from capacitor://localhost: a wrong password must come back as "wrong credentials",
  // not as a blocked origin, a blocked API key or a network error
  try {
    await ensureDB();
    log("firebase sdk loaded", typeof window.cafeSync);
    try { await DB.signIn("selftest-" + Date.now() + "@example.invalid", "not-the-password-" + Math.random()); fail("firebase", "sign-in unexpectedly worked"); }
    catch (e) {
      const code = String(e && e.code || e && e.message || e);
      (/invalid-credential|user-not-found|wrong-password|invalid-login-credentials|invalid-email/.test(code) ? log : fail)("firebase auth answer", code);
    }
  } catch (e) { fail("firebase load", e && (e.code || e.message)); }

  // backup: opens the share sheet and leaves it open for the screenshot
  try {
    show("hist"); await wait(300);
    const handled = window.cafeNative && window.cafeNative.saveFile("cafe-lab-selftest.json", JSON.stringify({ app: "bica-lab", v: 1, shots: [] }));
    (handled ? log : fail)("share sheet requested", !!handled);
  } catch (e) { fail("share", e.message); }
  log("done");
})().catch(e => console.log("SELFTEST FAIL crashed " + (e && e.stack || e)));

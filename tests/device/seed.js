try { if (!localStorage.getItem("setup")) {
  localStorage.setItem("tourDone", "2"); ["clbTour:boss", "clbTour:trainee", "cafeLabBusinessInstallHide"].forEach(k => localStorage.setItem(k, "1"));
  localStorage.setItem("beans", JSON.stringify([{ id: "mine", roaster: "", name: "My beans", roast: "medium", robusta: null, startTemp: 92 }]));
  localStorage.setItem("shots", JSON.stringify(Array.from({ length: 10 }, (_, i) => ({ id: "s" + i, at: Date.now() - i * 864e5, bean: "mine", style: "espresso", grind: "12", dose: 18, yield: 36, time: 28, temp: 92, taste: 0 }))));
  localStorage.setItem("setup", JSON.stringify({ grinder: "encore", machine: "bambino", drink: "espresso", dose: 18, done: true, mode: "pro", units: "C", lang: "en", langSet: true, ground: "whole" }));
} } catch (e) { /* no storage */ }

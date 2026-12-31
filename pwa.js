// Installed-app extras: install button, and what update.js needs to know (it also registers sw.js).
(()=>{
 // a brew or a shot timer goes on; after an update the same tab opens again, at the same place
 window.updateHooks={busy:()=>!!run||!!timer||!!localStorage.getItem("brewRun"),keep:()=>({tab:PAGES[page][1],y:isTab(page)?scrollY:0}),restore:x=>{if(!TABS.some(t=>t[0]===x.tab))return;if(x.tab!=="brew")show(x.tab);scrollTo({top:+x.y||0,behavior:"instant"})}};
 let deferred=null;const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone;
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1; // iPadOS says "Mac"
 function box(){let b=document.getElementById("installBox");if(b)return b;const f=document.querySelector("#setupDlg form button[type=submit]");if(!f)return null;b=document.createElement("div");b.id="installBox";b.className="installBox";f.parentNode.insertBefore(b,f);return b}
 function paint(){const b=box();if(!b)return;if(standalone){b.innerHTML=`<p class="hint">Installed. Café Lab works offline on this device.</p>`;return}
   if(deferred){b.innerHTML=`<button type="button" class="ghost" id="installBtn">Install Café Lab on this device</button><p class="hint">Adds an icon to your home screen. Works without internet.</p>`;document.getElementById("installBtn").onclick=async()=>{deferred.prompt();await deferred.userChoice;deferred=null;paint()}}
   else if(ios)b.innerHTML=`<p class="hint"><b>Install on iPhone or iPad:</b> tap the Share button in Safari, then "Add to Home Screen". It then works without internet, and your data stays: Safari can clear data from websites you haven't opened for a while.</p>`;
   else b.innerHTML=`<p class="hint"><b>Install:</b> open your browser menu and choose "Install app" or "Add to Home screen". It then works without internet.</p>`}
 addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;paint()});addEventListener("appinstalled",()=>{deferred=null;try{toast("Installed. Café Lab now works offline.")}catch{}});
 if(!window.Capacitor?.isNativePlatform?.()){document.addEventListener("DOMContentLoaded",paint);if(document.readyState!=="loading")paint()} // the iPhone app is installed already
 /* Install bar: one clear way to install, or to get to Chrome when this browser can't install. */
 function installBar(o){
   const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone||window.Capacitor?.isNativePlatform?.();if(standalone)return;
   try{if(localStorage.getItem("cafeLabInstallHide")==="1")return}catch(e){}
   const ua=navigator.userAgent,android=/android/i.test(ua),ios=/iphone|ipad|ipod/i.test(ua)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1;
   const intent="intent://"+o.url.replace(/^https:\/\//,"")+"#Intent;scheme=https;package=com.android.chrome;end";
   const el=document.createElement("div");el.className="instBar";el.setAttribute("role","region");el.setAttribute("aria-label","Install");el.hidden=true;o.place(el);
   let shown=false;
   const close=()=>{el.hidden=true;try{localStorage.setItem("cafeLabInstallHide","1")}catch(e){}};
   function paint(){const d=o.getDeferred();let h="";
     if(d)h=`<div class="ibTxt"><b>${o.t("Install","Installeer")} ${o.name}</b><span>${o.t("Adds it to your home screen. Works without internet.","Zet het op je beginscherm. Werkt zonder internet.")}</span></div><button type="button" class="ibGo">${o.t("Install","Installeren")}</button>`;
     else if(android)h=`<div class="ibTxt"><b>${o.t("Install","Installeer")} ${o.name}</b><span>${o.t("No Install button? This page is probably open inside another app. Open it in Chrome, then tap Install here. Already installed? Open it from your home screen.","Geen installeerknop? Deze pagina staat waarschijnlijk open in een andere app. Open hem in Chrome en tik hier op Installeer. Al geïnstalleerd? Open hem vanaf je beginscherm.")}</span></div><a class="ibGo" href="${intent}">${o.t("Open in Chrome","Open in Chrome")}</a>`;
     else if(ios)h=`<div class="ibTxt"><b>${o.t("Install","Installeer")} ${o.name}</b><span>${o.t("In Safari, tap Share, then Add to Home Screen. Your data is safer there: Safari can clear data from websites you haven't opened for a while.","Tik in Safari op Delen en dan op Zet op beginscherm. Daar zijn je gegevens veiliger: Safari kan gegevens wissen van websites die je een tijd niet hebt geopend.")}</span></div>`;
     else{el.hidden=true;return}
     el.innerHTML=h+`<button type="button" class="ibX" aria-label="${o.t("Close","Sluiten")}">✕</button>`;el.hidden=false;shown=true;
     el.querySelector(".ibX").onclick=close;
     const g=el.querySelector("button.ibGo");if(g)g.onclick=async()=>{const dd=o.getDeferred();if(!dd)return;dd.prompt();const r=await dd.userChoice;o.clearDeferred();if(r&&r.outcome==="accepted")el.hidden=true;else paint()}}
   addEventListener("beforeinstallprompt",()=>setTimeout(paint,0));
   addEventListener("appinstalled",()=>{el.hidden=true});
   setTimeout(()=>{if(!shown)paint()},2500);
   return paint;
 }
 
 installBar({name:"Café Lab",url:"https://tmdpereira2002-cmyk.github.io/Cafe-lab/",getDeferred:()=>deferred,clearDeferred:()=>{deferred=null},t:(en,nl)=>{const l=typeof setup!=="undefined"?setup.lang:"en";return l==="nl"?nl:l==="pt"&&typeof PT!=="undefined"&&PT[en]?PT[en]:XL.tx(l,en)},place:el=>{const m=document.querySelector("main");m?m.prepend(el):document.body.prepend(el)}});
 // offline badge
 // shows for 4 s when the connection drops (or the app opens offline), then again for 4 s every 3 min while still offline
 const bar=document.createElement("div");bar.className="offlineBar";bar.setAttribute("role","status");bar.textContent="Offline. Everything still works and saves on this phone.";bar.hidden=true;document.body.appendChild(bar);
 const SHOW_MS=4000,EVERY_MS=180000;let hideT=null,every=null;
 const flash=()=>{bar.hidden=false;bar.classList.remove("in");void bar.offsetWidth;bar.classList.add("in");clearTimeout(hideT);hideT=setTimeout(()=>{bar.hidden=true},SHOW_MS)};
 const goneOffline=()=>{flash();clearInterval(every);every=setInterval(()=>{if(!navigator.onLine)flash()},EVERY_MS)};
 const backOnline=()=>{clearInterval(every);every=null;clearTimeout(hideT);bar.hidden=true};
 addEventListener("online",backOnline);addEventListener("offline",goneOffline);if(!navigator.onLine)goneOffline()})();

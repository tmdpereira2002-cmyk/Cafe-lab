/* older phones: switch highlight without :has, and pop-ups without <dialog> support */
(function(){var sync=function(){document.querySelectorAll(".modeSw,.seg").forEach(function(g){var b=g.querySelector(":scope>button:nth-child(2)");g.classList.toggle("on2",!!b&&b.getAttribute("aria-pressed")==="true")})};
 new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:["aria-pressed"],childList:true});sync();
 if(typeof HTMLDialogElement!=="function"){document.documentElement.classList.add("noDialog");document.querySelectorAll("dialog").forEach(function(d){d.showModal=d.show=function(){d.setAttribute("open","")};d.close=function(){d.removeAttribute("open");d.dispatchEvent(new Event("close"))}})}})();

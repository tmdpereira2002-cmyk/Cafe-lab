// Beeps when a brew timer runs out, so you can walk away from the coffee. Loaded before app.js.
// The sound is made on the device (no audio files, no network). The choice to silence it stays on this device.
// Browsers only allow sound after a tap: starting a timer is that tap, and after a reload any tap will do.
(function(){
let ctx=null,out=null;
const on=()=>{try{return localStorage.getItem("beeps")!=="off"}catch{return true}};
const active=()=>typeof run!=="undefined"&&(!!run||!!timer);
function unlock(){try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state!=="running")ctx.resume().catch(()=>{})}catch{}}
function hush(){if(!out)return;try{out.disconnect()}catch{}out=null;try{navigator.vibrate?.(0)}catch{}}
// one short beep: go on to the next step. Three beeps, twice: a long wait is over or the coffee should be ready.
async function ring(ready){if(!on())return;hush();try{if(ready)navigator.vibrate?.([200,100,200,100,200])}catch{}
  if(!ctx)return;try{if(ctx.state!=="running")await Promise.race([ctx.resume(),new Promise(r=>setTimeout(r,500))]);if(ctx.state!=="running")return;
    hush();const g=out=ctx.createGain(),t=ctx.currentTime+.03;g.gain.value=.7;g.connect(ctx.destination);
    for(const at of ready?[0,.28,.56,1.5,1.78,2.06]:[0]){const o=ctx.createOscillator(),e=ctx.createGain();o.type="triangle";o.frequency.value=1760;
      e.gain.setValueAtTime(0,t+at);e.gain.linearRampToValueAtTime(1,t+at+.01);e.gain.setValueAtTime(1,t+at+.13);e.gain.linearRampToValueAtTime(0,t+at+.17);
      o.connect(e);e.connect(g);o.start(t+at);o.stop(t+at+.2)}}catch{}}
// back in the app long after the time was up: you can see it on the screen, so no beep any more
const late=s=>s>5&&document.visibilityState==="visible";
window.BEEP={ring,hush,on,
  // a step of a recipe ran out; key is the moment that step began, so each one sounds once
  step(r,st,i,over){if(r.rung===r.stepT0)return;r.rung=r.stepT0;if(!late(over))ring(st[2]>=60||!r.steps.slice(i+1).some(s=>s[2]))},
  // the stopwatch for a shot or a brew: beeps once, when this drink is usually ready
  shot(t,sec){if(sec&&!t.rung&&Date.now()-t.t0>=sec*1000){t.rung=true;if(!late((Date.now()-t.t0)/1000-sec))ring(true)}},
  html(){const y=on();return `<button type="button" class="linkBtn beepBtn" data-beep aria-pressed="${y}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 1.500H5zM10 20.500h4${y?"":"M4 4l16 16"}"/></svg><span>${y?X("Beep when it's ready: on","Apitar quando estiver pronto: sim","Piepen als het klaar is: aan"):X("Beep when it's ready: off","Apitar quando estiver pronto: não","Piepen als het klaar is: uit")}</span></button>`}};
document.addEventListener("click",e=>{hush(); // any tap ends the beeping
  const b=e.target.closest?.("[data-beep]");
  if(b){try{localStorage.setItem("beeps",on()?"off":"on")}catch{}document.querySelectorAll("[data-beep]").forEach(x=>{x.outerHTML=BEEP.html()});[...document.querySelectorAll("[data-beep]")].find(x=>x.offsetParent)?.focus({preventScroll:true})}
  if(on()&&(b||active()||e.target.closest?.("#startBrew,#timerBtn")))unlock();
  if(b&&on())ring(false)},true);
})();

(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = $("canvas");
  const tabs = [...document.querySelectorAll("[data-stage]")];
  const state = {style:location.hash === "#render" ? "render" : "photo"};
  const pressed = (el,value) => el.setAttribute("aria-pressed", String(value));
  let life, loom;
  function visit(stage, reset = false) {
    life?.abort();
    life = new AbortController();
    loom = window.mountIndigo({
      stage, state, reset, canvas, reduced, directory:"./", signal:life.signal,
      sound:() => {}, engage:() => {},
      update({label,message,title,phase,done,blue,style,busy,again,own}) {
        $("#status").textContent = title;
        $("#hint").textContent = message;
        $("#action").textContent = done ? ["前往染坊","前往晒场",own ? "再织一块" : "去织布"][stage] : label;
        $("#action").disabled = busy;
        $("#action").onclick = () => {
          if (!done) loom.act();
          else if (stage < 2) visit(stage+1);
          else visit(0, own);
        };
        $("#again").hidden = !again;
        $("#yarn").hidden = stage !== 0 || done;
        pressed($("#white"), !blue);
        pressed($("#blue"), blue);
        pressed($("#render"), style === "render");
        pressed($("#photo"), style === "photo");
        tabs.forEach((tab,i) => {
          pressed(tab, i === stage);
          tab.disabled = i !== stage && (busy || phase === "wet");
        });
        $("#back").style.backgroundImage = "url(" + style + ".png)";
        $("#back").style.backgroundPosition = (stage*50) + "% center";
        document.body.dataset.stage = stage;
        document.body.dataset.phase = phase;
      }
    });
  }
  for (const mode of ["photo","render"]) {
    $("#" + mode).onclick = () => {
      loom.choose(mode);
      history.replaceState(null, "", "#" + state.style);
    };
  }
  tabs.forEach((tab,i) => { tab.onclick = () => { if (Number(document.body.dataset.stage) !== i) visit(i); }; });
  $("#white").onclick = () => loom.yarn(false);
  $("#blue").onclick = () => loom.yarn(true);
  $("#again").onclick = () => loom.act();
  visit(0);
})();

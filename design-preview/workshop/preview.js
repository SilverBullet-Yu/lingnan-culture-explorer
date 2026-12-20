(() => {
  const $ = s => document.querySelector(s);
  const scene = $(".workshop-scene");
  const tabs = [...document.querySelectorAll("[data-stage]")];
  const cloth = $(".dye-cloth"), yard = $(".yard-lift");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const rows = [], colors = [];
  const stages = {
    weave: ["第一幕 / 织布", "织一块布", "一道纬线，一行织纹。", "55%", "75%", "01"],
    dye: ["第二幕 / 浸染", "让布慢慢显出蓝", "每一抹蓝，都从绿开始。", "28%", "67%", "02"],
    yard: ["第三幕 / 晾晒", "把蓝布挂起来", "看看阳光下的织纹。", "26%", "40%", "03"],
  };
  let view = "weave", phase = "weaving", start = 0, depth = 0, drag;
  const busy = () => ["soaking","soaked","lifting","oxidizing"].includes(phase);
  const yarn = () => $("input:checked").value;
  const cotton = "#f3e4c6";
  const shift = (el,y) => { el.style.translate = "0 " + y + "px"; };

  function render() {
    scene.dataset.view = view;
    scene.dataset.phase = phase;
    const [step,title,lead,x,y,number] = stages[view];
    $("#step").textContent = step;
    $("#title").textContent = title;
    $("#lead").textContent = lead;
    $("#folio").textContent = "河源 " + number + " / 03";
    scene.style.setProperty("--spot-x",x);
    scene.style.setProperty("--spot-y",y);
    for (const tab of tabs) {
      const id = tab.dataset.stage;
      tab.disabled = (busy() && id !== view) || (id==="dye" && rows.length<12) || (id==="yard" && !colors.length);
      if (id === view) tab.setAttribute("aria-current","step");
      else tab.removeAttribute("aria-current");
    }
    $("#yarns").hidden = view !== "weave";
    for (const input of document.querySelectorAll("#yarns input")) input.disabled = rows.length === 12;
    $("#again").hidden = view !== "dye" || phase !== "dyed" || colors.length >= 3;
    const weaving = view === "weave";
    $("#samples").replaceChildren(...(weaving ? Array.from({length:12},(_,i)=>rows[i]) : colors).map(color => {
      const sample = document.createElement("span");
      sample.style.background = color || "#dedccc";
      return sample;
    }));
    const blue = colors.at(-1) || cotton;
    yard.style.color = blue;
    shift(yard,phase === "hung" ? 0 : 200);
    shift(cloth,["soaking","soaked"].includes(phase) ? 160 : 0);
    cloth.style.color = phase === "lifting" ? "#718854" : blue;
    const complete = rows.length === 12;
    let label, hint, spot, status, count;
    if (weaving) {
      $("#woven-area").setAttribute("height",rows.length*25);
      $(".weave-reed").style.transform = "translateY(" + (18+rows.length*25) + "px)";
      $(".weave-shuttle").style.translate = rows.length%2 ? "283px 0" : "63px 0";
      $("#spool").style.fill = $("#thread").style.stroke = yarn()==="indigo" ? "#19385c" : cotton;
      label = complete ? "前往染坊" : "织入一行";
      hint = complete ? "坯布织好了，带着这块布去染色吧。" : "选一色纬线，点织机穿梭。中途换色，就能织出条纹。";
      spot = complete ? "去染坊 →" : "点织机 · 织一行";
      status = "织布进度";
      count = rows.length + " / 12 行";
    } else if (view === "dye") {
      const messages = {
        ready:["浸入染缸","按住布匹往下拖，让它浸入染缸。","↓ 向下拖入染缸"],
        soaking:["正在浸染","让染液浸透棉布。","浸染中"],
        soaked:["提起布匹","浸得越久，颜色越深。现在向上拖出布匹。","↑ 向上提布"],
        lifting:["正在提布","刚出缸时，布面还是青绿色。","提布中"],
        oxidizing:["正在氧化","布匹接触空气，看看青绿怎样变成蓝。","观察布色"],
        dyed:["前往晒场",colors.length<3 ? "喜欢现在的蓝就去晾晒，也可以再染一次，加深布色。" : "三次浸染完成，去院子里晒布吧。","去晒场 →"],
        hung:["前往晒场","这块蓝布已经挂在竹竿上了。","查看蓝布"],
      };
      [label,hint,spot] = messages[phase];
      status = "浸染次数";
      count = colors.length + " / 3 浸";
    } else {
      const done = phase === "hung";
      label = done ? "再织一块" : "挂上蓝布";
      hint = done ? "蓝布已挂好。找一找，刚才织进去的纬线在哪里？" : "按住蓝布往上拖，把它搭上院子里的竹竿。";
      spot = done ? "已挂好 ✓" : "↑ 拖到竹竿上";
      status = done ? "已晾挂" : "等待晾挂";
      count = "12 行 · " + colors.length + " 浸";
    }
    $("#hint").textContent = hint;
    $("#status").textContent = status;
    $("#count").textContent = count;
    $("#action").textContent = label;
    $(".hotspot-label").textContent = spot;
    $("#action").disabled = busy() && phase !== "soaked";
    $(".hotspot").disabled = $("#action").disabled || (view==="yard" && phase==="hung");
  }
  function setPhase(next) {
    phase = next;
    render();
  }

  function dip() {
    start = performance.now();
    setPhase("soaking");
    setTimeout(() => setPhase("soaked"),850);
  }

  function lift() {
    const ms = Math.min(5500,performance.now()-start);
    depth += (1-depth)*.82*ms/(ms+2100);
    const color = [201,218,232].map((v,i)=>Math.round(v+([28,54,94][i]-v)*depth));
    setPhase("lifting");
    setTimeout(() => {
      colors.push("rgb(" + color.join(",") + ")");
      setPhase("oxidizing");
      setTimeout(() => setPhase("dyed"),3000);
    },reduced.matches ? 0 : 400);
  }

  function act() {
    if (drag || $("#action").disabled) return;
    if (view === "weave") {
      if (rows.length === 12) view = "dye";
      else {
        if (yarn() === "indigo") {
          const band = document.createElementNS("http://www.w3.org/2000/svg","rect");
          band.setAttribute("width",180);
          band.setAttribute("height",25);
          band.setAttribute("y",rows.length*25);
          $("#stripes").append(band);
        }
        rows.push(yarn()==="indigo" ? "#213f63" : cotton);
        if (rows.length === 12) phase = "ready";
      }
    } else if (view === "dye") {
      if (phase === "ready") return dip();
      if (phase === "soaked") return lift();
      view = "yard";
    } else if (phase === "hung") {
      rows.length = colors.length = depth = 0;
      $("#stripes").replaceChildren();
      $("input[value=cotton]").checked = true;
      phase = "weaving";
      view = "weave";
    } else phase = "hung";
    render();
  }

  for (const el of [$("#action"), $(".hotspot"), $(".loom-frame")]) el.addEventListener("click",act);
  $("#again").onclick = () => { if (!drag && phase==="dyed" && colors.length<3) dip(); };
  $("#yarns").onchange = render;
  for (const tab of tabs) {
    tab.onclick = () => { if (!drag) { view = tab.dataset.stage; render(); } };
    tab.onkeydown = e => {
      if (!["ArrowRight","ArrowLeft","Home","End"].includes(e.key) || drag) return;
      const available = tabs.filter(t=>!t.disabled);
      const i = available.indexOf(tab) + (e.key==="ArrowRight" ? 1 : -1);
      const target = e.key==="Home" ? available[0] : e.key==="End" ? available.at(-1) : available[(i+available.length)%available.length];
      e.preventDefault();
      target.focus();
      target.click();
    };
  }

  // 屏幕位移换成所在图层的局部坐标，松手不足半程就回到原位。
  function finish(commit) {
    if (!drag) return;
    const {el,id,amount} = drag;
    drag = null;
    el.classList.remove("dragging");
    if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
    if (commit && amount >= .45) act();
    else render();
  }
  for (const el of [cloth,yard]) {
    el.onpointerdown = e => {
      if (drag || !e.isPrimary || e.button !== 0) return;
      if (el === cloth ? !["ready","soaked"].includes(phase) : phase !== "dyed") return;
      const from = el === yard ? 200 : phase === "soaked" ? 160 : 0;
      const distance = from ? -from : 160;
      drag = {el,from,distance,id:e.pointerId,y:e.clientY,scale:el.parentNode.getScreenCTM().d,amount:0};
      el.setPointerCapture(e.pointerId);
      el.classList.add("dragging");
      e.preventDefault();
    };
    el.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      drag.amount = Math.max(0,Math.min(1,(e.clientY-drag.y)/drag.scale/drag.distance));
      shift(el,drag.from+drag.distance*drag.amount);
    };
    el.onpointerup = e => { if (drag?.id === e.pointerId) finish(true); };
    el.onpointercancel = el.onlostpointercapture = e => { if (drag?.id === e.pointerId) finish(false); };
  }
  window.addEventListener("keydown",e=>{ if(e.key==="Escape") finish(false); });
  window.addEventListener("blur",()=>finish(false));
  render();
})();

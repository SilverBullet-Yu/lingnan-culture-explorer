(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const scene = $("#scene");
  const controls = $("#controls");
  const feedback = $("#feedback");
  const challenge = $("#challenge");
  const next = $("#next");
  const trial = $("#trial");
  const notes = $("#notes");
  const stamps = new Set();
  const stops = [
    {
      id: "street", mark: "廊", place: "广州 · 恩宁路", title: "骑楼避雨",
      goal: "不进店，走哪条路到隔壁才不会淋雨？",
      photo: "architecture/arcade-enning-142-140/route-daylight.webp",
      credit: "新华网 · 李清摄。照片展示街段，142、140 号请看三维示意。仅供内部看样。"
    },
    {
      id: "hall", mark: "祠", place: "广州 · 陈家祠", title: "入祠寻路",
      goal: "从广场走进正门厅，依次点出三处落脚点。",
      photo: "architecture/chen-clan-entrance-hall/route-daylight.webp",
      credit: "陈家祠正门厅 · Shujianyang 摄 · CC BY-SA 4.0"
    },
    {
      id: "role", mark: "槌", place: "普宁 · 上场前", title: "双槌取景",
      goal: "拖动取景框，调大范围，把双手和两根槌都框进来。",
      photo: "yingge/assets/pn-yingge-costume.jpg",
      credit: "泥沟乡英歌表演者 · 深圳民俗摄影学会。"
    },
    {
      id: "beat", mark: "拍", place: "普宁 · 合练", title: "听拍击槌",
      goal: "先听四拍，再跟着亮点敲四下。",
      photo: "yingge/assets/pn-yingge-team.jpg",
      credit: "普宁市人民政府门户网站 · 演出照片。合成提示音只用于合拍练习。"
    },
    {
      id: "team", mark: "阵", place: "普宁 · 排练场", title: "换位齐步",
      goal: "同伴向右走两格。调整新人的起步和步幅，让间距始终保持一格。",
      photo: "yingge/assets/yg-train.png",
      credit: "排练参考图 · 换位为协作示意，不代表特定套路。"
    },
    {
      id: "shrimp", mark: "饺", place: "广州 · 西关茶楼", title: "虾饺",
      goal: "薄皮里透出了什么？选三份食材，配一座灶台。",
      photo: "assets/food/yuefu-xiajiao.jpg"
    },
    {
      id: "rice", mark: "粿", place: "普宁 · 街市", title: "牛肉粿条",
      goal: "碗里宽扁的白条由什么做成？选三份食材，再选灶台。",
      photo: "assets/food/chaoshan-guotiao.jpg"
    },
    {
      id: "tofu", mark: "酿", place: "和平 · 家宴", title: "酿豆腐",
      goal: "找出能包住肉馅的食材，再选馅料、调味料和灶台。",
      photo: "assets/food/hakka-niangdoufu.jpg"
    }
  ];
  let index = 0;
  let cleanup = () => {};

  function button(parent, label, action) {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = label;
    el.onclick = action;
    parent.append(el);
    return el;
  }

  function mainAction(label, action) {
    const el = button($(".actions"), label, action);
    el.className = "primary";
    return el;
  }

  function say(message, ok = false, status = "") {
    const action = $(".actions .primary");
    const wasFocused = ok && action && action === document.activeElement;
    $("#title").textContent = status || (ok ? "完成观察 · 试试下一题" : stops[index].title);
    feedback.textContent = message;
    feedback.classList.toggle("ok", ok);
    challenge.textContent = index < 5 ? "挑战集印" : "制作集印";
    challenge.hidden = !ok;
    next.hidden = ok || Boolean(action);
    if (action) action.hidden = ok;
    if (wasFocused) challenge.focus({preventScroll: true});
  }

  function range(label, min, max, value, onChange) {
    const wrap = document.createElement("label");
    const input = document.createElement("input");
    Object.assign(input, {type:"range", min, max, value});
    input.oninput = onChange;
    wrap.append(label, input);
    controls.append(wrap);
    return input;
  }

  function drawPhoto(url) {
    scene.innerHTML = '<div class="lens"><div class="picture"><img draggable="false"><div class="overlay"></div></div></div>';
    const img = $(".picture img");
    img.alt = stops[index].place + "，" + stops[index].title;
    img.onload = () => img.style.setProperty("--ratio", img.naturalWidth / img.naturalHeight);
    img.src = url;
    return $(".overlay");
  }

  function architecture(url) {
    const hall = index === 1;
    const layer = drawPhoto(url);
    // 坐标对应原照片中的实物，纸签由引线向上引出，避免挡住路面和台阶。
    const pins = hall
      ? [[49, 73, "门洞"], [68, 97, "前场"], [41, 92, "台阶"]]
      : [[19, 85, "街边"], [42, 77, "柱廊内"], [63, 72, "穿店"]];
    const diagram = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    diagram.setAttribute("viewBox", "0 0 100 100");
    diagram.setAttribute("preserveAspectRatio", "none");
    diagram.setAttribute("aria-hidden", "true");
    layer.append(diagram);
    const path = [];
    function trace(points, ok) {
      if (points.length < 2) return;
      diagram.innerHTML = '<polyline points="' + points.join(" ") + '" class="' +
        (ok ? "route" : "detour") + '" pathLength="1"/>';
    }
    const markers = pins.map(([x, y, name], i) => {
      const pin = button(layer, name, () => {
        if (!hall) {
          markers.forEach((node, n) => {
            node.setAttribute("aria-pressed", n === i);
            node.classList.toggle("wrong", n === i && i !== 1);
          });
          trace([["10,82","19,85","51,90"], ["30,76","42,77","55,78"], ["60,80","63,72","65,69"]][i], i === 1);
          const messages = [
            "街边没有连续的遮盖。看一看柱子的另一侧。",
            "楼板伸到柱廊上方。打开三维对照，沿廊看看它怎样遮雨。",
            "店门一关就走不通了。再找找店门外的路。"
          ];
          say(messages[i], i === 1, i === 1 ? "沿廊避雨 · 路线走通" : "换条路试试");
          return;
        }
        markers.forEach(node => node.classList.remove("wrong"));
        if (i !== [1,2,0][path.length]) {
          pin.classList.add("wrong");
          say(path.length ? "先看清脚下的高差，再迈下一步。" : "先从建筑前方的空地出发。", false, "入祠寻路 · " + path.length + " / 3");
          return;
        }
        path.push(x + "," + y);
        pin.disabled = true;
        pin.textContent = path.length + " · " + name;
        trace(path, true);
        say(["从空地往上走，先踏上哪里？", "找一找两根石柱之间的开口。", "从前场登阶，穿过门洞。转动模型，看看入口的高差。"][path.length - 1],
          path.length === 3, "入祠寻路 · " + path.length + " / 3");
      });
      if (!hall) pin.setAttribute("aria-pressed", "false");
      pin.style.left = x + "%";
      pin.style.top = y + "%";
      return pin;
    });
    const model = url.replace("route-daylight.webp", "index.html");
    const observation = {title: "", hint: ""};
    const compare = button(controls, "三维对照", () => {
      const open = scene.classList.toggle("comparing");
      compare.setAttribute("aria-pressed", open);
      compare.textContent = open ? "回到实景" : "三维对照";
      layer.inert = open;
      if (!open) {
        scene.querySelector("iframe").remove();
        if (!scene.classList.contains("recorded")) {
          $("#title").textContent = observation.title;
          feedback.textContent = observation.hint;
        }
        return;
      }
      scene.classList.remove("recorded");
      observation.title = $("#title").textContent;
      observation.hint = feedback.textContent;
      $("#title").textContent = "实景与三维对照 · 教学示意";
      feedback.textContent = hall ? "拖动模型，从侧面看台阶怎样通向门厅。" : "选「沿廊看店」，再拖动拆解条，找出遮雨的楼板。";
      const frame = document.createElement("iframe");
      frame.title = "建筑三维操作台";
      frame.src = model;
      scene.append(frame);
    });
    compare.className = "primary";
    compare.setAttribute("aria-pressed", "false");
    const link = document.createElement("a");
    link.href = model;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "完整模型 ↗";
    link.setAttribute("aria-label", "在新窗口操作完整三维模型");
    controls.append(link);
    say(stops[index].goal, false, hall ? "入祠寻路 · 0 / 3" : "雨天走骑楼 · 点选路线");
  }

  function crop(url) {
    const layer = drawPhoto(url);
    layer.innerHTML = '<div class="finder" tabindex="0" role="group" aria-label="拖动取景框，或按方向键移动"><i></i></div>';
    const box = $(".finder");
    const size = range("取景范围", 20, 96, 46, update);
    const output = document.createElement("output");
    controls.append(output);
    let left = 39, top = 18, width, height;
    function update() {
      height = Number(size.value);
      width = height * .73;
      const visible = Math.min(100, 100 * scene.clientWidth / (layer.clientWidth || scene.clientWidth));
      left = Math.max(1, Math.min(visible - width - 1, left));
      top = Math.max(1, Math.min(99 - height, top));
      layer.style.setProperty("--x", left + "%");
      layer.style.setProperty("--y", top + "%");
      layer.style.setProperty("--end-x", (left + width) + "%");
      layer.style.setProperty("--end-y", (top + height) + "%");
      box.classList.remove("framed");
      output.textContent = size.value + "%";
      size.setAttribute("aria-valuetext", output.textContent);
      say(stops[index].goal, false, "双槌取景 · 拖动或按方向键");
    }
    const observer = new ResizeObserver(() => {
      const right = scene.getBoundingClientRect().right;
      if (box.getBoundingClientRect().right > right + 1) update();
    });
    observer.observe(layer);
    observer.observe(scene);
    cleanup = () => observer.disconnect();
    box.onkeydown = event => {
      const delta = {ArrowLeft:[-2,0], ArrowRight:[2,0], ArrowUp:[0,-2], ArrowDown:[0,2]}[event.key];
      if (!delta) return;
      event.preventDefault();
      left += delta[0];
      top += delta[1];
      update();
    };
    layer.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      const rect = layer.getBoundingClientRect();
      if (!box.contains(event.target)) {
        left = 100 * (event.clientX - rect.left) / rect.width - width / 2;
        top = 100 * (event.clientY - rect.top) / rect.height - height / 2;
        update();
      }
      const x = left, y = top;
      layer.setPointerCapture(event.pointerId);
      layer.onpointermove = move => {
        if (!layer.hasPointerCapture(move.pointerId)) return;
        left = x + 100 * (move.clientX - event.clientX) / rect.width;
        top = y + 100 * (move.clientY - event.clientY) / rect.height;
        update();
      };
    };
    mainAction("检查取景", () => {
      const high = left <= 8 && top <= 10 && left + width >= 20 && top + height >= 35;
      const low = left <= 7 && top <= 58 && left + width >= 30 && top + height >= 77;
      box.classList.toggle("framed", high && low);
      if (high && low) return say("两只手各握一根槌。看一张照片，能知道哪只手先动吗？", true, "双槌已入镜");
      say(height < 67 ? "取景框偏小，先调大范围，再找上下两个槌头。" :
        high ? "还差下方的槌头，沿手臂往左下方找。" : "向左上方移动，让举起的手和槌头都入镜。", false, "再调一调");
    });
    update();
  }

  function beat(url) {
    drawPhoto(url);
    scene.insertAdjacentHTML("beforeend",
      '<div class="practice bar"><span id="cue">准备合练</span>' +
      '<div id="beats"><i></i><i></i><i></i><i></i></div>' +
      '<button id="strike" disabled>击槌<span> · 空格</span></button></div>');
    const marks = [...document.querySelectorAll("#beats i")];
    const strike = $("#strike"), cue = $("#cue");
    let audio, frame, start, period, last, running = false, hits = [], extra = 0;
    const speed = range("每分钟", 60, 100, 76, () => {
      tempo.textContent = speed.value + " 拍";
    });
    const tempo = document.createElement("output");
    tempo.textContent = "76 拍";
    controls.append(tempo);

    function knock(frequency) {
      if (!audio || audio.state !== "running") return;
      const osc = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
      osc.frequency.value = frequency;
      gain.gain.value = .17;
      gain.gain.exponentialRampToValueAtTime(.001, now + .12);
      osc.connect(gain).connect(audio.destination);
      osc.start();
      osc.stop(now + .13);
    }

    function stop() {
      running = false;
      speed.disabled = false;
      strike.disabled = true;
      cancelAnimationFrame(frame);
      marks.forEach(m => m.classList.remove("on"));
    }

    function tick(time) {
      if (notes.open) {
        stop();
        cue.textContent = "合练中断";
        say("翻完手记后，重新听四拍预备。", false, "合练已中断");
        return;
      }
      const beat = Math.floor((time - start) / period);
      if (beat >= 8) {
        stop();
        const count = hits.filter(value => Math.abs(value) < period * .22).length;
        cue.textContent = "合拍 " + count + " / 4";
        marks.forEach((m, i) => {
          const value = Math.round(hits[i]);
          m.textContent = hits[i] == null ? "漏" : m.textContent;
          m.dataset.offset = hits[i] == null ? "漏拍" : (value > 0 ? "+" : "") + value;
        });
        const ok = count === 4 && !extra;
        const message = extra ? "多敲了 " + extra + " 下。预备四拍只听，后四拍每拍只敲一下。"
          : ok ? "四拍都跟上了！换位时，怎样才能跟同伴保持间距？"
          : "对照每一拍的偏差，跟着亮点再来一次。";
        say(message, ok, "击槌偏差 · 毫秒（负数偏早，正数偏晚）");
        if (!notes.open) (ok ? challenge : begin).focus({preventScroll:true});
        return;
      }
      if (beat >= 0 && beat !== last) {
        last = beat;
        knock(beat % 4 === 0 ? 335 : 235);
        cue.textContent = (beat < 4 ? "先听" : "合拍") + "　" + (beat % 4 + 1);
        marks.forEach((m,i) => m.classList.toggle("on", i === beat % 4));
      }
      frame = requestAnimationFrame(tick);
    }

    const begin = mainAction("开始合练", () => {
      stop();
      if (window.AudioContext) {
        audio ??= new AudioContext();
        audio.resume().catch(() => {});
      }
      last = -1;
      hits = [];
      extra = 0;
      running = true;
      strike.disabled = false;
      speed.disabled = true;
      period = 60000 / Number(speed.value);
      start = performance.now() + 300;
      marks.forEach(m => { m.textContent = ""; m.removeAttribute("data-offset"); });
      cue.textContent = "准备";
      begin.textContent = "重新合练";
      strike.focus({preventScroll:true});
      say("先听四拍，看到「合拍」就跟着敲。", false, "点击「击槌」或按空格");
      frame = requestAnimationFrame(tick);
    });
    strike.onclick = () => {
      if (!running) return;
      const delta = performance.now() - start - 4 * period;
      const i = Math.min(3, Math.round(delta / period));
      if (i < 0 || hits[i] != null) { extra++; return; }
      knock(715);
      hits[i] = delta - i * period;
      marks[i].textContent = Math.abs(hits[i]) < period * .22 ? "✓" : hits[i] < 0 ? "早" : "晚";
    };
    function keyboard(event) {
      if (running && event.code === "Space" && !notes.open && (event.target === strike || event.target === document.body)) {
        event.preventDefault();
        if (!event.repeat) strike.click();
      }
    }
    document.addEventListener("keydown", keyboard);
    cleanup = () => {
      stop();
      document.removeEventListener("keydown", keyboard);
      audio?.close();
    };
    say(stops[index].goal, false, "英歌合练 · 教学节拍");
  }

  function team(url) {
    drawPhoto(url);
    scene.insertAdjacentHTML("beforeend",
      '<div class="practice formation bar"><div class="lane"><b>同伴</b><b>新人</b></div>' +
      '<span id="gap"></span></div>');
    const [leader, newcomer] = scene.querySelectorAll(".lane b");
    const gap = $("#gap");
    const delay = range("起步", 0, 2, 2, preview);
    const stride = range("步幅", 1, 3, 1, preview);
    let frame;
    function pose(a, b) {
      leader.style.left = (35 + 10*a) + "%";
      newcomer.style.left = (25 + 10*b) + "%";
      const distance = 1 + a - b;
      gap.textContent = distance < 0 ? "新人已超前" : "相距 " + Number(distance.toFixed(1)) + " 格";
      gap.classList.toggle("near", Math.abs(distance - 1) > .05);
    }
    function preview() {
      cancelAnimationFrame(frame);
      pose(0, 0);
      const timing = ["早一拍","同时","晚一拍"][delay.value];
      delay.setAttribute("aria-valuetext", timing);
      stride.setAttribute("aria-valuetext", "两拍走" + stride.value + "格");
      say("同伴向右走两格，怎样让两人始终相隔一格？", false,
        "新人" + timing + "出发 · 两拍走 " + stride.value + " 格");
    }
    mainAction("一起走一遍", () => {
      preview();
      const start = performance.now(), diff = delay.value - 1, steps = Number(stride.value);
      const progress = t => Math.max(0, Math.min(1, t / 2));
      function walk(now) {
        const t = (now - start) / 600;
        pose(2 * progress(t - 1), steps * progress(t - 1 - diff));
        if (t < 4) { frame = requestAnimationFrame(walk); return; }
        const ok = !diff && steps === 2;
        say(diff ? (diff < 0 ? "新人先迈步，间距缩小了。" : "新人起步晚，间距拉大了。") + "试试同拍出发。"
          : !ok ? "起步一致了，走的距离却不同。再调调步幅。"
          : "起步看信号，迈步看同伴。这次全程都保持了一格间距。",
          ok, ok ? "换位成功" : "再调一调");
      }
      frame = requestAnimationFrame(walk);
    });
    cleanup = () => cancelAnimationFrame(frame);
    preview();
  }

  const dishes = [
    {
      region: "广府", recipe: ["虾","澄面","猪肉"], items: ["青菜","澄面","虾","米","猪肉"],
      tip: "从虾仁、薄皮和肉馅三个部分找线索。",
      story: "澄面是小麦淀粉，蒸出的薄皮能透出虾仁的粉红色。"
    },
    {
      region: "潮汕", recipe: ["米","青菜","牛肉"], items: ["牛肉","面粉","青菜","米","蒜末"],
      tip: "粿条由米浆制成，另两份是肉和绿叶菜。",
      story: "把米浆蒸成薄片，再切成宽条，就有了碗里的粿条。"
    },
    {
      region: "客家", recipe: ["豆腐","猪肉","蒜末"], items: ["面粉","猪肉","蒜末","虾","豆腐"],
      tip: "把肉馅放进豆腐中，再选一种切碎的调味料。",
      story: "把肉馅填进豆腐的小窝，这个动作就是菜名中的「酿」。"
    }
  ];
  const art = ["豆腐","猪肉","蒜末","虾","米","玉米","青菜"];

  function food(url) {
    const dish = dishes[index - 5];
    const chosen = new Set();
    let stove = "";
    drawPhoto(url);
    scene.insertAdjacentHTML("beforeend", '<div class="bowls" role="group" aria-label="选三份食材"></div>');
    const bowls = $(".bowls");
    for (const item of dish.items) {
      const el = button(bowls, item, () => {
        if (chosen.has(item)) chosen.delete(item);
        else if (chosen.size === 3) return say("已选三份，点一下选中的小碟就能放回。", false, "备菜碟已满");
        else chosen.add(item);
        el.setAttribute("aria-pressed", chosen.has(item));
        update();
      });
      const icon = document.createElement("i");
      if (art.includes(item)) icon.style.backgroundPosition = art.indexOf(item) * 100 / 6 + "% center";
      else {
        icon.className = "pantry";
        icon.style.backgroundPosition = item === "牛肉" ? "50% center" : "0 center";
      }
      el.setAttribute("aria-pressed", "false");
      el.prepend(icon);
    }
    controls.innerHTML = '<div class="stoves" role="group" aria-label="选择灶台"></div>';
    const stoves = $(".stoves");
    for (const {region} of dishes) {
      const el = button(stoves, region, () => {
        stove = region;
        for (const node of stoves.children) node.setAttribute("aria-pressed", node === el);
        update();
      });
      el.setAttribute("aria-pressed", "false");
    }
    function update() {
      scene.classList.remove("served");
      const status = "备菜 " + chosen.size + " / 3　·　" + (stove ? stove + "灶" : "待选灶台");
      const message = !chosen.size ? stops[index].goal
        : chosen.size < 3 ? "再选 " + (3 - chosen.size) + " 份食材。点已选的小碟可以放回。"
        : stove ? "核对食材和灶台，准备开灶。" : "食材齐了，给这道菜选一座灶台。";
      say(message, false, status);
      cook.disabled = chosen.size !== 3 || !stove;
    }
    const cook = mainAction("开灶", () => {
      if (!dish.recipe.every(item => chosen.has(item))) return say(dish.tip, false, "换一份食材");
      if (stove !== dish.region) return say("食材搭对了。看看地点，换一座灶台。", false, "再选灶台");
      say("按先后顺序完成三步，就能上桌。", true, dish.region + "灶 · 备菜完成");
    });
    update();
  }

  const trials = [
    ["商铺打烊了，哪项变化会让行人中途淋雨？",["锁上店门","拆去两店之间柱廊上方的楼板","换掉招牌"],[1],"沿街走时，头顶连续的遮盖才是避雨的关键。"],
    ["画入口侧视图，哪一段要画出高度变化？",["前场走上台阶","沿前场横向走","在门洞里转身"],[0],"从侧面看，哪一步需要抬脚向上？"],
    ["哪句照片说明还需要录像才能核对？",["双手各握一根槌","画面里能看到槌头","右手先动，左手随后跟上"],[2],"照片记录一个瞬间，确认先后需要连续观察。"],
    ["四次都晚一点，间隔却和同伴一样。怎么调？",["整组稍早开始，保持间隔","每一拍都加速","最后多补一槌"],[0],"间隔相同说明速度一致，试着对齐第一拍。"],
    ["两人同拍迈步，后面的新人越走越近。怎么调？",["新人迈大一点","新人缩小步幅，保持同拍","新人提前出发"],[1],"同样的时间里，后面的人走得更远了。"],
    ["包一只虾饺",["放入虾馅","捏合收口","擀成薄皮"],[2,0,1],"先有能托住馅的皮，收口前要放好馅。"],
    ["做出宽扁的粿条",["切成宽条","米浆铺盘","蒸成薄片"],[1,2,0],"米浆还会流动，蒸成片后才能切条。"],
    ["把肉馅酿进豆腐",["调好肉馅","填进豆腐窝","煎至定形"],[0,1,2],"先调馅，再嵌进豆腐里，最后加热定形。"]
  ];

  const findings = [
    "沿街的柱廊上方有连续楼板，店门关着也能避雨通行。",
    "台阶把前场和较高的门厅连起来，侧面更容易看清高差。",
    "照片能记录握槌姿势，判断动作先后还要看连续画面。",
    "间隔已经一致，只需要把第一拍稍稍提前。",
    "同拍起步后，步幅一致才能保持间距。",
    ...dishes.map(dish => dish.story)
  ];

  function tally() {
    $("#tally").textContent = "印记 " + stamps.size + " / " + stops.length;
    document.querySelectorAll("#stops a").forEach(a => {
      const earned = stamps.has(a.hash);
      a.classList.toggle("earned", earned);
      a.setAttribute("aria-label", a.textContent + (earned ? "，已集印" : ""));
    });
  }

  $("#journal").onclick = () => {
    const current = stops[index];
    $("#notes-title").textContent = current.title;
    $("#notes-place").textContent = current.place + "　·　随行手记";
    $("#goal").textContent = stamps.has("#" + current.id) ? findings[index] : current.goal;
    const imprints = $("#imprints");
    imprints.replaceChildren();
    for (const stop of stops) {
      const mark = document.createElement("span");
      mark.textContent = stop.mark;
      const earned = stamps.has("#" + stop.id);
      mark.classList.toggle("earned", earned);
      mark.title = stop.title + (earned ? " · 已集印" : " · 待探索");
      mark.setAttribute("aria-label", mark.title);
      imprints.append(mark);
    }
    $("#summary").textContent = stamps.size === stops.length ? "八枚印记已集齐。"
      : "本次已集 " + stamps.size + " 枚。完成现场任务和挑战即可盖印，刷新后重新开始。";
    notes.showModal();
  };

  challenge.onclick = () => {
    const body = $("#answers"), note = $("#hint");
    const [title,items,order,hint] = trials[index];
    $("#trial .seal").textContent = stops[index].mark;
    $("#topic").textContent = stops[index].title + "　·　" + (index >= 5 ? "制作顺序" : "情境挑战");
    $("#question").textContent = title;
    body.replaceChildren();
    let step = 0;
    note.textContent = index >= 5 ? "按制作顺序点出三步。" : "选出你的判断。";
    const choices = items.map((label,i) => button(body, label, () => {
      if (i !== order[step]) {
        note.textContent = hint;
        choices[i].classList.add("miss");
        return;
      }
      step++;
      choices[i].textContent = step + " · " + label;
      choices[i].disabled = true;
      choices.forEach(b => b.classList.remove("miss"));
      if (step < order.length) {
        note.textContent = "已完成 " + step + " / 3，下一步呢？";
        choices.find(b => !b.disabled).focus();
        return;
      }
      if (scene.classList.contains("comparing")) scene.classList.add("recorded");
      stamps.add("#" + stops[index].id);
      tally();
      trial.close();
      challenge.hidden = true;
      next.hidden = false;
      $("#title").textContent = stamps.size === stops.length ? "八枚印记已集齐" : "已盖印 · " + stops[index].title;
      feedback.textContent = findings[index];
      if (index >= 5) scene.classList.add("served");
      $("#journal .seal").classList.add("stamped");
      next.focus({preventScroll:true});
    }));
    trial.showModal();
  };

  function render() {
    cleanup();
    cleanup = () => {};
    trial.close();
    notes.close();
    index = Math.max(0, stops.findIndex(stop => "#" + stop.id === location.hash));
    const {id, mark, place, title, photo, credit} = stops[index];
    const group = index < 2 ? 0 : index < 5 ? 1 : 2;
    const url = "../../../public/" + photo;
    document.body.dataset.station = id;
    document.body.dataset.group = ["architecture","yingge","food"][group];
    document.body.style.setProperty("--background", "url('" + url + "')");
    document.title = title + " · 岭南游纪";
    $("#place").textContent = place;
    $("#journal .seal").classList.remove("stamped");
    $("#journal .seal").textContent = mark;
    scene.className = "";
    scene.replaceChildren();
    controls.replaceChildren();
    $(".actions .primary")?.remove();
    const first = [0,2,5][group], last = [2,5,8][group];
    $("#stops").replaceChildren();
    stops.slice(first,last).forEach((stop, i) => {
      const a = document.createElement("a");
      a.href = "#" + stop.id;
      a.textContent = "0" + (i + 1) + "　" + stop.title;
      if (id === stop.id) a.setAttribute("aria-current", "step");
      $("#stops").append(a);
    });
    document.querySelectorAll("#topics a").forEach((a,i) => {
      if (i === group) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    $("#credit").textContent = credit || "菜品为人工智能生成的示意图，食材搭配与制作步骤经过简化。";
    if (index === 1) {
      const a = document.createElement("a");
      a.href = "https://commons.wikimedia.org/wiki/File:Chen_Clan_Ancestral_Hall_2025.06_02.jpg";
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = "　出处 ↗";
      $("#credit").append(a);
    }
    tally();
    const upcoming = stops[(index + 1) % stops.length];
    next.href = "#" + upcoming.id;
    next.textContent = upcoming.title + " →";
    [architecture, architecture, crop, beat, team, food, food, food][index](url);
  }

  $("#reset").onclick = render;
  window.addEventListener("hashchange", render);
  render();
})();

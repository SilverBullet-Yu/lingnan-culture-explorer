// 工坊独立页和游历中的三幕共用布样、动作判定和绘制时钟。
window.mountIndigo = options => {
  "use strict";
  const {canvas, stage, state, reset, directory, reduced, signal, sound, engage, update} = options;
  const fresh = () => ({depth:0, dips:0, hanging:false});
  const rows = state.rows ??= [];
  state.work ??= fresh();
  state.practice ??= fresh();
  state.style ??= "photo";
  if (reset && stage === 0) {
    rows.length = 0;
    state.blue = false;
    state.work = fresh();
  }
  // 在院里直接试挂的是预染样布。白坯的纹样和染色经历只跟随自己的布。
  const own = !stage || (rows.length === 12 && (stage !== 2 || state.work.dips > 0));
  const piece = own ? state.work : state.practice;
  if (reset && stage === 1) Object.assign(piece, fresh());
  if (reset && stage === 2) piece.hanging = false;
  const pattern = own ? rows : [];
  const source = own ? "自织布" : stage === 2 && !piece.dips ? "预染练习布" : "练习布";
  const draw = window.createIndigoPainter(canvas, reduced);
  const photos = state.photos ??= {photo:new Image(), render:new Image()};
  const clamp = v => Math.max(0, Math.min(1, v));
  const listen = (node, name, fn) => node.addEventListener(name, fn, {signal});
  let {depth, dips} = piece;
  if (stage === 2 && !dips) depth = .55;
  let phase = stage === 1 && dips ? "done" : "ready";
  let target = Number(stage === 2 && !piece.hanging), offset = target;
  let shuttle = rows.length % 2, wind = 0, started = 0, lifted = 0, ripple = -5000;
  let drag, last = -100, frame, dirty = true;

  function info() {
    let title, message, label, done, aria;
    if (!stage) {
      const dir = rows.length % 2 ? "左" : "右";
      done = rows.length === 12;
      title = "引梭 · " + rows.length + " / 12 行";
      label = dir === "右" ? "引梭 →" : "← 引梭";
      message = done ? "经纬交织成布，带上自己的花纹去染坊。" : "握住梭子向" + dir + "划，折返再织一行。换线能织出横纹。";
      aria = "织机，按向" + dir + "键引梭";
    } else if (stage === 1) {
      done = phase === "done";
      title = source + " · " + dips + " / 3 浸";
      [label, message] = {
        ready:["入缸","按住布往下拖，让布浸进染液。"],
        soak:["浸染中","布已入缸，等染液浸透。"],
        wet:["提布","把布向上提，留意它离开水面后的颜色。"],
        air:["显色中","布接触空气，青绿色渐渐转蓝。"],
        done:["去晒场", dips < 3 ? "布出缸后渐渐显蓝。可以再浸一次，比较前后的深浅。" : "复染后颜色更深了。去晒场看看。"]
      }[phase];
      aria = "染缸，向下键入缸，向上键提布";
    } else {
      done = piece.hanging;
      title = source + " · " + (done ? "迎风晾晒" : "院中挂布");
      label = "挂布";
      message = done ? (own ? "布在出缸后已经显蓝。拨拨布角，让风带走水分。" : "这块是练习布。带着自己织染的布，再来晾晒。")
        : "托住布往上拖，搭在竹竿上。";
      aria = "晒场，向上键挂布，左右键拨动布角";
    }
    canvas.setAttribute("aria-label", aria);
    dirty = true;
    update({phase, label, message, title, done, own, source, stage, dips, rows, style:state.style,
      blue:!!state.blue, busy:phase === "soak" || phase === "air", again:phase === "done" && dips < 3});
    wake();
  }

  function choose(style) {
    if (drag) return;
    state.style = style;
    const image = photos[style];
    if (!image.src) image.src = directory + style + ".png";
    info();
  }
  function yarn(blue) {
    if (drag || stage !== 0 || rows.length >= 12) return;
    state.blue = blue;
    info();
  }
  function weave() {
    if (rows.length >= 12) return;
    rows.push(!!state.blue);
    sound("shuttle");
    info();
  }
  function soak() {
    if (dips >= 3 || !["ready","done"].includes(phase)) return;
    started = ripple = performance.now();
    phase = "soak";
    target = 1;
    sound("water");
    info();
  }
  function lift() {
    if (phase !== "wet") return;
    lifted = ripple = performance.now();
    depth += (1 - depth) * .42;
    dips++;
    target = 0;
    phase = "air";
    sound("drip");
    info();
  }
  function hang() {
    if (piece.hanging) return;
    piece.hanging = true;
    target = 0;
    sound("cloth");
    info();
  }
  function act() {
    if (drag || signal.aborted) return;
    if (!stage) weave();
    else if (stage === 1) phase === "wet" ? lift() : soak();
    else hang();
  }

  // 手势起点跟随梭子或布面，空白处的触碰不会改变工序。
  function contact(x,y) {
    const cg = state.style === "render";
    if (!stage) {
      const a = rows.length / 12;
      const edge = cg ? 301-96*a : 421-145*a;
      const x0 = (cg ? 460 : 452) + (2*shuttle-1)*(edge-55);
      const y0 = (cg ? 736-424*a : 757-467*a) - 12;
      return Math.abs(x-x0) < 142 && Math.abs(y-y0) < 112;
    }
    const water = cg ? 598 : 711;
    const top = stage === 1 ? water-410+offset*330 : (cg ? 307 : 280)+offset*320;
    return Math.abs(x-450) <= 206 && y >= top-50 && y < (stage === 1 ? water+48 : top+490);
  }
  function start(e) {
    if (drag || !e.isPrimary || e.button !== 0 || phase === "soak" || phase === "air") return;
    if ((!stage && rows.length >= 12) || (stage === 1 && dips >= 3)) return;
    const r = canvas.getBoundingClientRect();
    const scale = 900 / r.width;
    if (!contact((e.clientX-r.left)*scale, (e.clientY-r.top)*scale)) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, scale};
    engage(true);
    wake();
  }
  function move(e) {
    if (drag?.id !== e.pointerId) return;
    const dx = (e.clientX-drag.x)*drag.scale, dy = (e.clientY-drag.y)*drag.scale;
    dirty = true;
    if (!stage) {
      if (rows.length === 12) return;
      const base = rows.length % 2, dir = base ? -1 : 1;
      const travel = Math.max(220, (state.style === "render" ? 492-16*rows.length : 732-24*rows.length)*.78);
      if (dx*dir < 0) drag.x = e.clientX;
      const p = clamp(dx*dir / travel);
      shuttle = base + dir*p;
      if (p === 1) {
        drag.x = e.clientX;
        weave();
      }
    } else if (stage === 1) {
      if (phase === "soak") { drag.y = e.clientY; return; }
      if (phase === "air" || dips >= 3) return;
      offset = clamp(target + dy/330);
      if (phase !== "wet" && offset >= .68) {
        drag.y = e.clientY;
        offset = 1;
        soak();
      } else if (phase === "wet") {
        drag.y = Math.max(drag.y, e.clientY);
        if (offset <= .32) { lift(); end(e); }
      }
    } else if (!piece.hanging) offset = clamp(1 + dy/320);
    else wind = Math.max(-90, Math.min(90, dx*.5));
    wake();
  }
  function end(e) {
    if (!drag || (e && drag.id !== e.pointerId)) return;
    const {id} = drag;
    drag = null;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    engage(false);
    wake();
  }
  listen(canvas, "pointerdown", start);
  listen(canvas, "pointermove", move);
  listen(canvas, "pointerup", e => {
    if (drag?.id !== e.pointerId) return;
    move(e);
    if (stage === 2 && !piece.hanging && offset <= .36) hang();
    else if (stage === 2 && piece.hanging && Math.abs(wind) > 25) sound("cloth", .45);
    end(e);
  });
  for (const type of ["pointercancel","lostpointercapture"]) listen(canvas, type, end);
  listen(window, "blur", () => end());
  listen(window, "keydown", e => { if (e.key === "Escape") end(); });
  listen(canvas, "keydown", e => {
    if (drag || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Enter"," "].includes(e.key)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (stage === 2 && piece.hanging && ["ArrowLeft","ArrowRight"].includes(e.key)) {
      wind = e.key === "ArrowLeft" ? -76 : 76;
      sound("cloth", .45);
      return;
    }
    const key = !stage ? rows.length % 2 ? "ArrowLeft" : "ArrowRight" : stage === 1 && phase !== "wet" ? "ArrowDown" : "ArrowUp";
    if (e.key === key || e.key === "Enter" || e.key === " ") act();
  });

  function wake() {
    if (!signal.aborted && !frame && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    if (signal.aborted) return;
    if (phase === "soak" && now - started >= 850) {
      phase = "wet";
      info();
    }
    if (phase === "air" && now - lifted >= 3000) {
      phase = "done";
      Object.assign(piece, {dips, depth, hanging:false});
      info();
    }
    const dt = Math.min(80, now - last);
    if (dirty || dt >= 32) {
      last = now;
      const ease = reduced.matches ? 1 : 1 - Math.exp(-dt/100);
      if (!drag) {
        offset += (target-offset)*ease;
        shuttle += (rows.length%2-shuttle)*ease;
        wind *= reduced.matches ? 0 : Math.exp(-dt/420);
      }
      draw({photos, style:state.style, rows:pattern, stage, blue:!!state.blue,
        shuttle, depth, dips, phase, ripple, drag, lifted, offset, wind}, now);
      dirty = false;
    }
    frame = 0;
    const moving = Math.abs(offset-target) + Math.abs(shuttle-rows.length%2) + Math.abs(wind) > .001;
    if (drag || moving || phase === "soak" || phase === "air" || (stage && !reduced.matches)) wake();
  }
  const repaint = () => { dirty = true; wake(); };
  listen(document, "visibilitychange", () => { if (document.hidden) end(); else repaint(); });
  listen(reduced, "change", repaint);
  for (const image of Object.values(photos)) listen(image, "load", repaint);
  signal.addEventListener("abort", () => { cancelAnimationFrame(frame); end(); }, {once:true});
  choose(state.style);
  return {act, yarn, choose};
};

const INK = "#24466a";
const LIGHT = "#f9f2e2";
const BLUE = "#557c9f";
const GOLD = "#987046";

const STEPS = {
  weave: [
    { title: "横向拨梭", duration: 1750 },
    { title: "下压纬线", note: "梭子到位后，用同一只手向下压。", duration: 1550 },
    { title: "张手确认", note: "手掌张开并停一下，织入一行。", duration: 1600 },
  ],
  dye: [
    { title: "下压浸布", note: "一只手张开向下移，布会随手入缸。", duration: 2050 },
    { title: "上抬提布", note: "想结束浸染时，保持手掌在画面中并向上抬。", duration: 1900 },
  ],
  yard: [
    { title: "双手展开", note: "两只手张开，先靠近，再向两侧分开。", duration: 2050 },
    { title: "双手上抬", note: "保持双手分开，一起上抬挂上蓝布。", duration: 1900 },
  ],
};

function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function arrow(ctx, x1, y1, x2, y2) {
  ctx.save();
  ctx.setLineDash([3, 4]);
  line(ctx, x1, y1, x2, y2, GOLD, 1.5);
  ctx.setLineDash([]);
  ctx.translate(x2, y2);
  ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
  line(ctx, -7, -4, 0, 0, GOLD, 1.5);
  line(ctx, 0, 0, -7, 4, GOLD, 1.5);
  ctx.restore();
}

function hand(ctx, shape, x, y, mirror = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(mirror ? -1 : 1, 1);
  ctx.fillStyle = LIGHT;
  ctx.fill(shape);
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = INK;
  ctx.stroke(shape);
  line(ctx, -3, 6, 7, 6, "#b7a58d");
  ctx.restore();
}

function cloth(ctx, x, y, width, height) {
  ctx.fillStyle = BLUE;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = "#b9d0dc";
  ctx.fillRect(x, y + 8, width, 4);
  ctx.fillRect(x, y + height - 8, width, 3);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, width, height);
}

function drawWeave(ctx, shape, step, progress, direction) {
  const movingX = 80 + direction * (step === 0 ? 48 * (progress - .5) : 24);
  const movingY = step === 0 ? 60 : 60 + 27 * (step === 1 ? progress : 1);
  if (step === 0) arrow(ctx, 80 - 38 * direction, 101, 80 + 38 * direction, 101);
  else if (step === 1) arrow(ctx, movingX + 34, 55, movingX + 34, 105);
  else {
    ctx.beginPath();
    ctx.ellipse(movingX, movingY - 2, 27 + progress * 3, 30 + progress * 3, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  hand(ctx, shape, movingX, movingY);
  for (let x = 197; x <= 271; x += 6) line(ctx, x, 36, x, 104, "#839aa7");
  for (const x of [179, 282]) line(ctx, x, 28, x, 113, GOLD, 7);
  line(ctx, 178, 31, 282, 31, GOLD, 7);
  line(ctx, 178, 108, 282, 108, GOLD, 7);
  cloth(ctx, 193, 44, 76, step === 2 ? 33 : 25);
  const bar = step === 0 ? 73 : 73 + 8 * (step === 1 ? progress : 1);
  line(ctx, 187, bar, 274, bar, GOLD, 4);
  const shuttle = 230 + direction * (step === 0 ? 61 * (progress - .5) : 30.5);
  line(ctx, shuttle - 8, bar - 5, shuttle + 8, bar - 5, INK, 5);
}

function drawDye(ctx, shape, step, progress) {
  const depth = step === 0 ? progress : 1 - progress;
  arrow(ctx, 103, step === 0 ? 36 : 103, 103, step === 0 ? 103 : 36);
  hand(ctx, shape, 68, 49 + depth * 39);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(225, 88, 62, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  cloth(ctx, 204, 25 + depth * 43, 42, 59);
  ctx.fillStyle = "#867152";
  ctx.beginPath();
  ctx.moveTo(164, 89);
  ctx.quadraticCurveTo(225, 112, 286, 89);
  ctx.lineTo(275, 117);
  ctx.quadraticCurveTo(224, 130, 175, 117);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawYard(ctx, shape, step, progress) {
  const span = step === 0 ? 44 + progress * 45 : 89;
  const height = step === 0 ? 0 : progress * 38;
  line(ctx, 54, 31, 266, 31, GOLD, 5);
  cloth(ctx, 168 - span, 70 - height, span * 2 - 16, 49);
  if (step === 0) {
    arrow(ctx, 110, 46, 65, 46);
    arrow(ctx, 210, 46, 255, 46);
  } else {
    arrow(ctx, 37, 107, 37, 51);
    arrow(ctx, 283, 107, 283, 51);
  }
  hand(ctx, shape, 160 - span, 86 - height);
  hand(ctx, shape, 160 + span, 86 - height, true);
}

const DRAW = { weave: drawWeave, dye: drawDye, yard: drawYard };

export function createGestureGuide(preview, onReplay) {
  const template = document.querySelector("#gesture-guide-template");
  const camera = preview.querySelector(".gesture-camera");
  const [guide, replay] = template.content.cloneNode(true).children;
  camera.before(guide);
  camera.after(replay);
  const skip = guide.querySelector("[data-guide-skip]");
  const next = guide.querySelector("[data-guide-next]");
  const title = guide.querySelector("[data-guide-title]");
  const note = guide.querySelector("[data-guide-note]");
  const toggle = preview.parentElement.querySelector(".gesture-header button");
  const canvas = guide.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const shape = new Path2D("M -7 18 Q -10 12 -14 6 Q -18 1 -15 -1 Q -12 -3 -8 3 L -8 -12 Q -8 -16 -5 -15 Q -3 -15 -3 -11 L -3 -19 Q -3 -22 0 -22 Q 3 -22 3 -18 L 3 -12 L 4 -18 Q 4 -21 7 -20 Q 9 -20 9 -16 L 8 -10 Q 12 -17 14 -13 Q 15 -12 14 -8 L 13 5 Q 12 13 7 18 Z");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const reduceMotion = () => motion.matches || document.documentElement.classList.contains("reduced-motion");
  let selection;
  let mode;
  let step;
  let direction;
  let frame = 0;

  function showStep() {
    title.textContent = selection[step].title;
    note.textContent = selection[step].note ?? `张开一只手，向${direction > 0 ? "右" : "左"}拨梭。`;
    next.textContent = step < selection.length - 1 ? "下一个动作" : "开始操作";
  }

  function paint(progress, index) {
    const move = Math.max(0, Math.min(1, (progress - .13) / .62));
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.fillStyle = "#e6eef0";
    ctx.fillRect(0, 0, 320, 138);
    DRAW[mode](ctx, shape, index, move * move * (3 - 2 * move), direction);
  }

  function end(restoreFocus = true) {
    const shouldFocusReplay = restoreFocus && guide.contains(document.activeElement);
    cancelAnimationFrame(frame);
    frame = 0;
    guide.hidden = true;
    camera.hidden = false;
    replay.hidden = false;
    if (shouldFocusReplay) (replay.disabled ? toggle : replay).focus({ preventScroll: true });
  }

  function play(stage, options = {}) {
    if (!guide.hidden) return;
    mode = stage;
    const { liftOnly = false } = options;
    direction = options.direction ?? 1;
    selection = liftOnly ? STEPS.dye.slice(1) : STEPS[mode];
    step = 0;
    const manual = reduceMotion() && !liftOnly;
    next.hidden = !manual;
    const focusGuide = document.activeElement === replay;
    guide.hidden = false;
    camera.hidden = replay.hidden = true;
    if (focusGuide) skip.focus({ preventScroll: true });
    showStep();
    const index = () => step + (liftOnly ? 1 : 0);
    if (manual) {
      paint(1, index());
      return;
    }
    let started = performance.now();
    function tick(now) {
      const progress = (now - started) / selection[step].duration;
      if (progress >= 1) {
        step++;
        if (step === selection.length) {
          end();
          return;
        }
        started = now;
        showStep();
      }
      paint(reduceMotion() ? 1 : (now - started) / selection[step].duration, index());
      frame = requestAnimationFrame(tick);
    }
    paint(reduceMotion() ? 1 : 0, index());
    frame = requestAnimationFrame(tick);
  }

  skip.addEventListener("click", () => end());
  next.addEventListener("click", () => {
    step++;
    if (step === selection.length) end();
    else {
      showStep();
      paint(1, step);
    }
  });
  replay.addEventListener("click", onReplay);
  return {
    play,
    end,
    setReplayEnabled(value) { replay.disabled = !value; },
    get playing() { return !guide.hidden; },
  };
}

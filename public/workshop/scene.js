const WIDTH = 960;
const HEIGHT = 960;
const CENTER = 480;
// 染缸与吊杆共用画布坐标，拖动命中范围随下沉位置变化。
const CLOTH_TOP = 298;
const CLOTH_HEIGHT = 307;
const HOIST_LEFT = 338;
const HOIST_WIDTH = 273;
const CLOTH_GAP = 12;
const VAT_Y = 673;

export const DIP_DISTANCE = 265;

function gradient(ctx, x0, y0, x1, y1, colors) {
  const fill = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of colors) fill.addColorStop(offset, color);
  return fill;
}

function clothOutline(ctx, y) {
  ctx.beginPath();
  ctx.moveTo(356, y + 3);
  ctx.bezierCurveTo(370, y + 11, 387, y + 11, 414, y + 6);
  ctx.bezierCurveTo(471, y - 1, 522, y + 17, 594, y + 4);
  ctx.bezierCurveTo(601, y + 59, 585, y + 101, 591, y + 154);
  ctx.bezierCurveTo(595, y + 213, 607, y + 252, 590, y + 300);
  ctx.bezierCurveTo(549, y + 321, 533, y + 290, 485, y + 300);
  ctx.bezierCurveTo(445, y + 310, 417, y + 324, 364, y + 302);
  ctx.bezierCurveTo(376, y + 241, 352, y + 212, 360, y + 153);
  ctx.bezierCurveTo(369, y + 112, 343, y + 37, 356, y + 3);
  ctx.closePath();
}

function measureBatch(count) {
  const width = Math.min(HOIST_WIDTH, (520 - CLOTH_GAP * (count - 1)) / count);
  const span = width * count + CLOTH_GAP * (count - 1);
  return { width, span, left: HOIST_LEFT + (HOIST_WIDTH - span) / 2 };
}

function drawCloth(ctx, textile, state) {
  const { offset, color, wet } = state;
  const y = CLOTH_TOP + offset;
  ctx.save();
  ctx.save();
  ctx.shadowColor = "rgba(27,31,26,.30)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 12;
  ctx.shadowOffsetY = 13;
  clothOutline(ctx, y);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();

  clothOutline(ctx, y);
  ctx.clip();
  textile(ctx, state, 342, y + 4, 268, CLOTH_HEIGHT - 2);

  ctx.fillStyle = gradient(ctx, 349, y, 605, y, [
    [0, "rgba(33,27,20,.18)"], [.08, "rgba(255,248,222,.16)"], [.18, "transparent"],
    [.295, "rgba(29,29,24,.27)"], [.36, "rgba(255,248,222,.12)"], [.46, "transparent"],
    [.54, "rgba(42,38,29,.14)"], [.65, "rgba(255,248,222,.13)"], [.74, "transparent"],
    [.85, "rgba(38,32,26,.24)"], [.92, "rgba(255,248,222,.13)"], [1, "rgba(27,26,22,.19)"],
  ]);
  ctx.fillRect(341, y - 2, 270, CLOTH_HEIGHT + 22);
  ctx.fillStyle = gradient(ctx, CENTER, y, CENTER, y + CLOTH_HEIGHT, [
    [0, "rgba(46,31,21,.26)"], [.16, "transparent"], [.71, "transparent"],
    [1, wet ? "rgba(13,34,42,.29)" : "rgba(39,35,29,.10)"],
  ]);
  ctx.fillRect(341, y - 2, 270, CLOTH_HEIGHT + 22);
  ctx.restore();
}

function drawHoist(ctx, left, width, y, ceiling) {
  const knots = [left + width * .194, left + width * .839];
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "#777462";
  ctx.beginPath();
  ctx.moveTo(knots[0] - 4, ceiling);
  ctx.lineTo(knots[0], y - 10);
  ctx.moveTo(knots[1] + 4, ceiling);
  ctx.lineTo(knots[1], y - 10);
  ctx.stroke();

  ctx.fillStyle = gradient(ctx, left, y - 14, left, y + 2,
    [[0, "#c3a37c"], [.42, "#8c6747"], [1, "#584333"]]);
  ctx.beginPath();
  ctx.roundRect(left, y - 9, width, 18, 5);
  ctx.fill();
  for (const x of knots) {
    ctx.strokeStyle = "#5d584a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(x, y - 8, 4, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawRipples(ctx, amount) {
  if (amount <= 0) return;
  ctx.save();
  ctx.globalAlpha = amount;
  for (const size of [140, 176, 208]) {
    ctx.beginPath();
    ctx.ellipse(CENTER, VAT_Y + 2, size * (1.3 - .24 * amount), size * .12, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = "rgba(201,228,250,.75)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();
}

export function createScene(canvas, textile) {
  const ctx = canvas.getContext("2d");
  const backdrop = new Image();
  backdrop.addEventListener("load", () => paint(), { once: true });
  backdrop.src = "./assets/close-vat.jpg";

  let state = { offset: 0, color: "#eee1c9", rows: [], rowCount: 12, wet: false, ripple: 0 };
  let scale = 1;
  let left = 0;
  let top = 0;
  let density = 1;

  function paint(next = state) {
    state = next;
    if (!backdrop.naturalWidth) return;
    ctx.setTransform(scale, 0, 0, scale, left, top);
    ctx.drawImage(backdrop, 0, 0, WIDTH, HEIGHT);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, WIDTH, VAT_Y);
    ctx.clip();
    const count = state.batchCount ?? 1;
    const batch = measureBatch(count);
    for (let index = 0; index < count; index++) {
      ctx.save();
      ctx.translate(batch.left + index * (batch.width + CLOTH_GAP), 0);
      ctx.scale(batch.width / HOIST_WIDTH, 1);
      ctx.translate(-HOIST_LEFT, 0);
      drawCloth(ctx, textile, state);
      ctx.restore();
    }
    drawHoist(ctx, batch.left, batch.span, CLOTH_TOP + state.offset, -top / scale);
    if (state.offset > 45) {
      ctx.fillStyle = gradient(ctx, CENTER, VAT_Y - 55, CENTER, VAT_Y, [[0, "#0b284300"], [1, "#001432bf"]]);
      ctx.fillRect(batch.left, VAT_Y - 55, batch.span, 55);
    }
    ctx.restore();
    drawRipples(ctx, state.ripple);
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    density = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(box.width * density));
    canvas.height = Math.max(1, Math.round(box.height * density));
    scale = Math.max(canvas.width / WIDTH, canvas.height / HEIGHT);
    left = (canvas.width - WIDTH * scale) / 2;
    top = (canvas.height - HEIGHT * scale) / 2;
    paint();
  }

  function pointer(event) {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) * density - left) / scale,
      y: ((event.clientY - box.top) * density - top) / scale,
    };
  }

  function isOverCloth(point) {
    const topEdge = CLOTH_TOP + state.offset - 14;
    const { left, span } = measureBatch(state.batchCount ?? 1);
    return point.x >= left - 5 && point.x <= left + span + 5
      && point.y >= topEdge && point.y <= Math.min(topEdge + CLOTH_HEIGHT + 24, VAT_Y);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return { paint, pointer, isOverCloth, dispose: () => observer.disconnect() };
}

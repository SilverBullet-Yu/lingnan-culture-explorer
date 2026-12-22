import { mixColor } from "./textile.js";
import { drawDesignedTextile } from "./motifs.js";

const WIDTH = 900;
const HEIGHT = 900;
const SERIF = '"Source Han Serif SC", "Noto Serif CJK SC", SimSun, serif';
const SANS = '"Microsoft YaHei", "PingFang SC", sans-serif';

// 纬线随木织机的透视投影，真实布纹与后续工序共用。
export function createLoom(canvas, textile, repaint) {
  const ctx = canvas.getContext("2d");
  const picture = new Image();
  picture.addEventListener("load", repaint, { once: true });
  picture.src = "./assets/close-loom.jpg";
  const fabric = document.createElement("canvas");
  fabric.width = 820;
  fabric.height = 468;
  const tex = fabric.getContext("2d");
  const mid = 452;
  const half = y => 276 + (y - 290) * 145 / fabric.height;
  return (cloth, pose, yarn) => {
    if (!picture.naturalWidth) return;
    ctx.drawImage(picture, 0, 0, WIDTH, HEIGHT);
    const n = cloth.rows.length;
    const height = Math.round(fabric.height * n / cloth.rowCount);
    const y = 290 + height + (pose?.press ?? 0) * 16;
    const travel = pose?.shuttle ?? 0;
    const shuttle = n % 2 ? 1 - travel : travel;
    const blue = yarn === "indigo";
    const spread = Math.sin(travel * Math.PI) * 6;
    if (spread > .1) {
      for (let j = y; j < 758; j += 3) {
        const left = mid - half(j);
        const dx = spread * Math.sin(Math.PI * (j - y) / (758 - y));
        const sx = picture.naturalWidth / WIDTH;
        const sy = picture.naturalHeight / HEIGHT;
        ctx.drawImage(picture, left * sx, j * sy, half(j) * 2 * sx, 3 * sy, left - dx, j, half(j) * 2 + 2 * dx, 3);
      }
    }
    if (height) {
      textile(tex, cloth, 0, 0, fabric.width, fabric.height);
      for (let j = 0; j < height; j++) {
        const radius = half(290 + j);
        ctx.drawImage(fabric, 0, j, fabric.width, 1, mid - radius, 290 + j, radius * 2, 1.2);
      }
    }
    const x = mid + (2 * shuttle - 1) * (half(y) - 83);
    ctx.save();
    ctx.shadowColor = "#100905bf";
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 6;
    ctx.strokeStyle = blue ? "#1c3c63" : "#f4e3bf";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mid + (n % 2 ? 1 : -1) * half(y), y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.translate(x, y - 12);
    ctx.rotate((shuttle - .5) * .12);
    const wood = ctx.createLinearGradient(0, -22, 0, 22);
    ["#502311", "#efb46c", "#9e5121", "#592612", "#c98749"].forEach((color, i) => wood.addColorStop(i / 4, color));
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.moveTo(-105, 0);
    ctx.bezierCurveTo(-57, -31, 56, -31, 105, 0);
    ctx.bezierCurveTo(56, 31, -57, 31, -105, 0);
    ctx.fill();
    ctx.shadowBlur = ctx.shadowOffsetY = 0;
    ctx.fillStyle = "#37190c";
    ctx.fillRect(-63, -10, 126, 20);
    for (let i = -47; i < 48; i += 2) {
      ctx.fillStyle = blue ? (i % 3 ? "#183563" : "#567898") : (i % 3 ? "#efdebb" : "#b79568");
      ctx.fillRect(i, -10, 2, 20);
    }
    ctx.restore();
  };
}

function drawHangingCloth(ctx, textile, cloth, sceneX, sceneWidth, length, sway, top) {
  const width = 245;
  const drop = 287;
  ctx.save();
  // 竹竿上沿是所有布匹的悬挂基准。
  ctx.translate(sceneX, top);
  ctx.scale(sceneWidth / width, length * 1.55);
  ctx.shadowColor = "#25252160";
  ctx.shadowBlur = 15;
  ctx.shadowOffsetX = 9;
  ctx.shadowOffsetY = 10;
  ctx.beginPath();
  ctx.moveTo(width - 12, 1);
  ctx.quadraticCurveTo(width + 1, -2, width + 5, 8);
  ctx.bezierCurveTo(width + 5, 89, width + 23 - sway * .3, 169, width + 10, 235);
  ctx.quadraticCurveTo(width - 7, 244, width - 31, 227);
  ctx.closePath();
  ctx.fillStyle = mixColor(cloth.color, "#232834", .37);
  ctx.fill();
  ctx.shadowColor = "transparent";

  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.bezierCurveTo(23, -2, width - 25, -3, width, 3);
  ctx.bezierCurveTo(width - 8, 89, width + 9 + sway * .6, 209, width - 6 + sway, drop - 11);
  ctx.bezierCurveTo(203 + sway, drop + 1, 186 + sway, drop - 11, 156 + sway, drop - 4);
  ctx.bezierCurveTo(119 + sway, drop + 6, 106 + sway, drop - 9, 79 + sway, drop - 4);
  ctx.bezierCurveTo(44 + sway, drop + 1, 28 + sway, drop - 8, 2 + sway, drop - 2);
  ctx.bezierCurveTo(-5 + sway * .6, 215, 5, 99, 0, 4);
  ctx.closePath();
  ctx.fillStyle = cloth.color;
  ctx.fill();
  ctx.clip();
  textile(ctx, cloth, -17, -3, width + 34, drop + 10);
  const folds = ctx.createLinearGradient(0, 0, width, 0);
  for (const [stop, color] of [[0, "#15191655"], [.13, "#fff3d633"], [.34, "#10162628"],
    [.53, "#fff5e330"], [.74, "#111b3a40"], [1, "#f2f5ee24"]]) {
    folds.addColorStop(stop, color);
  }
  ctx.fillStyle = folds;
  ctx.fillRect(-17, -3, width + 34, drop + 10);
  for (const [x, spread, lean, alpha] of [[6, 22, 7, .85], [51, 35, 12, .76], [96, 25, -10, .44],
    [142, 44, 14, .68], [182, 19, -6, .55], [220, 28, 9, .85]]) {
    ctx.save();
    ctx.transform(1, 0, (lean + sway) / drop, 1, x, 0);
    ctx.globalAlpha = alpha * .49;
    const shade = ctx.createLinearGradient(-spread, 0, spread, 0);
    for (const [at, tone] of [[0, "#fff5d900"], [.28, "#fff5d96a"], [.54, "#1121369c"],
      [.68, "#101c3870"], [.87, "#fff7da21"], [1, "#fff7da00"]]) shade.addColorStop(at, tone);
    ctx.fillStyle = shade;
    ctx.fillRect(-spread, 0, 2 * spread, drop + 8);
    ctx.restore();
  }
  const drape = ctx.createLinearGradient(0, 0, 0, 25);
  drape.addColorStop(0, "#f4e8c752");
  drape.addColorStop(.38, "#141b3440");
  drape.addColorStop(1, "transparent");
  ctx.fillStyle = drape;
  ctx.fillRect(0, 0, width, 25);
  ctx.restore();
}

function measureHangingBatch(count) {
  const gap = 19;
  const width = Math.min(333, (682 - gap * (count - 1)) / count);
  const span = count * width + gap * (count - 1);
  return { gap, width, span };
}

function drawHangingBatch(ctx, textile, cloth, sway, pose) {
  const count = cloth.batchCount ?? 1;
  const { gap, width, span } = measureHangingBatch(count);
  const spread = pose ? .33 + .67 * pose.spread : 1;
  const rise = pose?.rise ?? 1;
  const left = 450 - span * spread / 2;
  const top = 279 + 210 * (1 - rise);
  for (let index = 0; index < count; index++) {
    const x = left + index * (width + gap) * spread;
    const length = (count === 1 ? 1 : .94 + (index % 3) * .03) * (.68 + .32 * rise);
    drawHangingCloth(ctx, textile, cloth, x, width * spread, length, index % 2 ? sway * -.8 : sway, top);
  }
}

export function createYard(canvas, textile) {
  const ctx = canvas.getContext("2d");
  const picture = new Image();
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let currentCloth;
  let hung = false;
  let gesturePose = null;
  let sway = 0;
  let animation = 0;

  function draw() {
    if (!picture.complete || !picture.naturalWidth) {
      ctx.fillStyle = "#d6d2c4";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      return;
    }
    ctx.drawImage(picture, 0, 0, WIDTH, HEIGHT);
    if (currentCloth && (hung || gesturePose)) {
      drawHangingBatch(ctx, textile, currentCloth, sway, hung ? null : gesturePose);
    }
  }

  picture.addEventListener("load", draw);


  function paint(cloth, isHung) {
    currentCloth = cloth;
    hung = isHung;
    const count = cloth.batchCount ?? 1;

    canvas.setAttribute("aria-label", hung ? `晒场挂着 ${count} 条蓝布` : `晒场竹竿待挂 ${count} 条蓝布`);
    if (!picture.getAttribute("src")) picture.src = "./assets/close-yard.jpg";
    draw();
  }

  function animateHang() {
    cancelAnimationFrame(animation);
    sway = 0;
    if (reducedMotion.matches) return;
    const start = performance.now();
    function frame(now) {
      if (canvas.hidden || !hung) {
        sway = 0;
        return;
      }
      const progress = Math.min(1, (now - start) / 1550);
      sway = 14 * Math.sin(progress * Math.PI * 4.5) * (1 - progress) ** 2;
      draw();
      if (progress < 1) animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
  }

  return {
    paint,
    animateHang,
    setGesturePose(pose) {
      gesturePose = pose;
      if (!canvas.hidden) draw();
    },
  };
}

export function drawPostcard(canvas, textile, cloth, dips, motifs) {
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  ctx.fillStyle = "#f7efde";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#1e3a6e";
  ctx.fillRect(0, 0, width, 16);
  for (let x = 6; x < width; x += 24) {
    ctx.fillRect(x, 22, 12, 7);
    ctx.fillRect(x, height - 29, 12, 7);
  }
  ctx.fillRect(0, height - 16, width, 16);
  ctx.font = `600 39px ${SANS}`;
  ctx.fillText("墩头蓝", 76, 124);
  ctx.font = `500 82px STXingkai, KaiTi, serif`;
  ctx.fillText("一块布的旅程", 70, 244);
  ctx.strokeStyle = "#a9a38d";
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 290, width - 144, 770);
  ctx.fillStyle = "#f4ead3";
  ctx.fillRect(76, 294, width - 152, 762);

  const clothWidth = 492;
  const clothX = 116;
  ctx.strokeStyle = "#b3ab96";
  ctx.fillStyle = "#244568";
  ctx.font = "46px KaiTi, serif";
  ctx.fillText("寄给远方的你", 661, 448);
  for (const line of [620, 706, 792, 904]) {
    ctx.beginPath();
    ctx.moveTo(666, line);
    ctx.lineTo(965, line);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(943, 148);
  ctx.rotate(-.12);
  ctx.fillStyle = "#9e3828";
  ctx.fillRect(-55, -55, 110, 110);
  ctx.strokeStyle = "#fff8e8";
  ctx.lineWidth = 2;
  ctx.strokeRect(-48, -48, 96, 96);
  ctx.fillStyle = "#fff8e8";
  ctx.font = "44px KaiTi, serif";
  ctx.fillText("岭南", -44, -5);
  ctx.fillText("游纪", -44, 39);
  ctx.restore();
  ctx.save();
  ctx.shadowColor = "#16243e63";
  ctx.shadowBlur = 36;
  ctx.shadowOffsetX = 15;
  ctx.shadowOffsetY = 19;
  ctx.fillStyle = cloth.color;
  ctx.fillRect(clothX, 347, clothWidth, 656);
  ctx.restore();
  drawDesignedTextile(ctx, textile, cloth, { x: clothX, y: 347, width: clothWidth, height: 656 }, motifs);
  ctx.save();
  ctx.strokeStyle = "#f7eed6bf";
  ctx.setLineDash([8, 7]);
  ctx.strokeRect(clothX + 10, 357, clothWidth - 20, 636);
  ctx.translate(864, 1070);
  ctx.rotate(-.21);
  ctx.strokeStyle = ctx.fillStyle = "#9e3828bf";
  ctx.lineWidth = 4;
  ctx.setLineDash([]);
  for (const r of [99, 88]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.ellipse(0, -40, 10, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = "#1e3a6e";
  ctx.font = `500 41px ${SERIF}`;
  ctx.fillText("广东河源 · 和平墩头", 76, 1160);
  ctx.font = `500 30px ${SANS}`;
  const batchNote = cloth.batchCount > 1 ? `  ·  ${cloth.batchCount} 条蓝布` : "";
  ctx.fillText(`${cloth.rows.length} 行织纹  ·  ${dips} 次浸染${batchNote}`, 76, 1223);
}

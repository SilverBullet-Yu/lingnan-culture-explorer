import { createScene, DIP_DISTANCE } from "./scene.js";
import { createTextile, mixColor } from "./textile.js";
import { createYard, createLoom, drawPostcard } from "./workshop-art.js";
import { showWorkshopOpening } from "./opening.js";
import { createPatternEditor } from "./pattern.js";
import { createDyeGestures } from "./lift-gesture.js";
import { createProcessGestures } from "./process-gestures.js";
import { createStudio } from "./studio.js";
import { setupKnowledgeBox } from "./knowledge.js";
import { createLearningDialogs } from "./learning.js";
import { setupWorkshopExit } from "./exit.js";

const $ = (selector) => document.querySelector(selector);
const steps = {
  weave: {
    title: "织一块布", lead: "一道纬线，一行织纹。",
    intro: "任选一色纬线，逐行织入。中途可以换线，织满后把布带进染坊。",
    label: "织布机", image: "loom-reference.jpg?v=2", alt: "院落檐下的木织机和搭在机架上的靛蓝布",
    canvas: $("#loom"),
  },
  dye: {
    title: "墩头蓝染坊", lead: "每一抹蓝，都从绿开始。",
    intro: "先选同批布匹的数量。浸久一点，蓝就深一点。出缸后，留意青绿怎样变蓝。",
    label: "浸染台", image: "dye-vat-reference.jpg", alt: "染匠从染缸里提起一块浸湿的蓝布",
    canvas: $("#scene"),
  },
  yard: {
    title: "院中晒蓝", lead: "留意阳光下的深浅变化。",
    intro: "蓝布挂上竹竿后，找一找织线留下的横纹。想一想，什么样的纹样适合这块布？",
    label: "墩头晒场",
    canvas: $("#yard"),
  },
  pattern: {
    title: "纹样搭配", lead: "给你的蓝布添一点花样。",
    intro: "从纹样库点选图形，拖动摆放，用滑杆调整大小。",
    label: "布面构图", canvas: $("#pattern-view"),
  },
  card: {
    title: "织染明信片", lead: "把你织染的这一块带走。",
    intro: "织纹、染色和你搭配的纹样都在卡面上。下载后，可以把作品分享出去。",
    label: "明信片预览", canvas: $("#postcard"),
  },
  studio: {
    title: "蓝布文创", lead: "同一块蓝布，做成不同物件。",
    intro: "选一款样机，看看你的织纹、布色和纹样用在日常物件上的样子。",
    label: "文创预览", canvas: $("#studio-preview"),
  },
};

const nav = [...document.querySelectorAll("[data-step].step-link")];
const action = $("#workshop-action");
const restart = $("#reset-button");
const finishDye = $("#finish-dye");
const finishStudio = $("#finish-studio");
const studioRoute = $("#studio-route");
const studioOptions = $("#studio-options");
const batchChoice = $("#batch-choice");
const batchInput = $("#batch-count");
const batchHint = $("#batch-hint");
const resetDye = $("#reset-dye");
const yarn = $("#yarn-choice");
const dyePreview = $("#dye-preview");
const previewColor = $("#dye-preview-color");
const previewTitle = $("#dye-preview-title");
const previewDetails = $("#dye-preview-details");
const dyeSamples = $("#dye-samples");
const motifLibrary = $("#motif-library");
const stageView = $("#stage-view");
const reference = $("#reference");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const learning = createLearningDialogs($("#learning-dialog"));
let repaintOpening;
const textile = createTextile(() => {
  paint();
  repaintOpening?.();
});
const drawLoom = createLoom(steps.weave.canvas, textile, paintLoom);
const vat = createScene(steps.dye.canvas, textile);
const yard = createYard(steps.yard.canvas, textile);
const pattern = createPatternEditor(textile, change);
const gesture = createDyeGestures($("#dye-gestures"), gestureAction,
  (event, fields) => change(event, fields, true), paintGesturePosition);
const processGestures = createProcessGestures($("#process-gestures"), paintProcessPose, (mode) => {
  const event = mode === "weave" ? "weave" : "hang";
  return step === mode && !busy && controls().event === event ? change(event) : false;
}, () => work?.rows.length % 2 ? -1 : 1);
const studio = createStudio(steps.studio.canvas, textile, () => {
  if (step === "studio") render();
});

let work = null;
let step = "weave";
let shownStep = "";
let skew = 0;
let busy = false;
let syncState = "";
let drag = null;
let gestureOffset = null;
let loomPose = null;
let moving = "";
let animationFrame = 0;
let clockTimer = 0;
let previewTimer = 0;
let pendingLesson;
let quizOffered = false;
const shownLessons = new Set();
const visual = { offset: 0, wet: false, color: "#eee1c9", ripple: 0 };

function elapsedUntil(end) {
  return Math.max(0, end - Date.now() - skew);
}

function dyeStarted() {
  return Boolean(work?.dips || work?.liftAfter);
}

function validBatchCount() {
  const count = batchInput.valueAsNumber;
  return Number.isInteger(count) && count >= 1 && count <= Number(batchInput.max);
}

function dyeBatchCount() {
  return !dyeStarted() && validBatchCount() ? batchInput.valueAsNumber : work?.batchCount ?? 1;
}

function gestureAction() {
  if (step !== "dye" || busy || drag || $("#learning-dialog").open) return undefined;
  const event = controls().event;
  return event === "dip" && !dyeStarted() && !validBatchCount() ? undefined : event;
}

function available(target) {
  if (target === "weave") return true;
  if (!work) return false;
  if (target === "dye") return work.rows.length === work.settings.rowCount;
  if (target === "yard") return work.dips > 0 && !work.liftAfter && !elapsedUntil(work.oxidationUntil);
  return ["pattern", "card", "studio"].includes(target) && work.hung;
}

function currentHash() {
  return location.hash.slice(1);
}

function navigate(target, replace = false, focus = false) {
  if (!available(target)) {
    target = available("yard") ? "yard" : available("dye") ? "dye" : "weave";
    replace = true;
  }
  // 按钮与浏览器前进、后退共用工序切换逻辑。关闭知识页后继续原来的跳转。
  const finishesLesson = (step === "dye" && target === "yard")
    || (step === "pattern" && ["card", "studio"].includes(target));
  if (finishesLesson && !busy && !document.querySelector("dialog[open]")) {
    const from = step;
    if (showLesson(from, () => {
      if (step === from) navigate(target, replace, focus);
    })) return;
  }
  step = target;
  if (currentHash() !== target) {
    history[replace ? "replaceState" : "pushState"](null, "", `#${target}`);
  }
  render();
  if (focus) {
    const picker = { pattern: motifLibrary, studio: studioOptions }[step];
    const nextControl = picker?.querySelector("[aria-pressed=true]") ?? action;
    nextControl.focus();
  }
}

function showLesson(stage, resume) {
  if (shownLessons.has(stage)) return false;
  shownLessons.add(stage);
  learning.showLesson(stage, resume);
  return true;
}

function showCompletedLesson() {
  if (pendingLesson !== step || busy || document.querySelector("dialog[open]")) return;
  if (pendingLesson === "dye" && !available("yard")) return;
  const stage = pendingLesson;
  pendingLesson = undefined;
  showLesson(stage);
}

function setWork(next) {
  // 比较已确认的作品状态，保存响应丢失后重新同步也能识别刚完成的工序。
  if (!work || work.clothId !== next.clothId) {
    shownLessons.clear();
    pendingLesson = undefined;
    quizOffered = false;
  } else if (dyeStarted() && !next.dips && !next.liftAfter) {
    for (const stage of ["dye", "yard", "pattern"]) shownLessons.delete(stage);
    pendingLesson = undefined;
    quizOffered = false;
  } else if (work.rows.length < next.settings.rowCount && next.rows.length === next.settings.rowCount) {
    pendingLesson = "weave";
  } else if (work.dips < next.settings.maxDips && next.dips === next.settings.maxDips) {
    pendingLesson = "dye";
  } else if (!work.hung && next.hung) {
    pendingLesson = "yard";
  }
  batchInput.max = next.settings.maxBatchCount ?? 8;
  if (work?.clothId !== next.clothId || dyeStarted() || work?.batchCount !== next.batchCount) {
    batchInput.value = next.batchCount ?? 1;
  }
  work = next;
  skew = next.serverTime - Date.now();
}

function cloth(color = work?.color ?? "#eee1c9") {
  return { rows: work?.rows ?? [], rowCount: work?.settings.rowCount ?? 12, color, batchCount: work?.batchCount ?? 1 };
}

function dyeColor(depth) {
  const { palette } = work.settings.dyeCurve;
  const next = palette.findIndex(([stop]) => stop >= depth);
  if (next <= 0) return palette[next === 0 ? 0 : palette.length - 1][1];
  const [start, from] = palette[next - 1];
  const [end, to] = palette[next];
  return mixColor(from, to, (depth - start) / (end - start));
}

function paintDyePreview() {
  if (step !== "dye" || !work) return;
  const { maxSoakMs, halfDepthMs, gainLimit } = work.settings.dyeCurve;
  const counted = work.gestureDip ? gesture.soakMs : Date.now() + skew - work.dipStartedAt;
  const elapsed = Math.min(maxSoakMs, Math.max(0, counted));
  const depth = work.liftAfter
    ? work.dyeDepth + (1 - work.dyeDepth) * gainLimit * elapsed / (elapsed + halfDepthMs)
    : work.dyeDepth;
  const percent = Math.round(depth * 100);
  previewColor.style.backgroundColor = work.liftAfter ? dyeColor(depth) : work.color;
  previewTitle.textContent = work.liftAfter || elapsedUntil(work.oxidationUntil) ? "预计氧化后的布色" : "当前布色";
  const detail = work.liftAfter
    ? `浸染 ${(elapsed / 1000).toFixed(1)} 秒 · 预计色深 ${percent}%`
    : `色深 ${percent}%`;
  previewDetails.textContent = work.liftAfter && elapsed >= maxSoakMs ? `${detail} · 本次已达上限` : detail;
}

function paintDyeSamples() {
  if (step !== "dye" || !work) return;
  dyeSamples.hidden = work.dyeSamples.length === 0;
  dyeSamples.replaceChildren(...work.dyeSamples.map((sample) => {
    const item = document.createElement("li");
    const chip = document.createElement("span");
    chip.className = "dye-chip";
    chip.setAttribute("aria-hidden", "true");
    chip.style.backgroundColor = dyeColor(sample.depth);
    item.append(chip, `第 ${sample.dip} 浸 · ${(sample.soakMs / 1000).toFixed(1)} 秒`);
    return item;
  }));
}

function drawVat(changes = {}) {
  Object.assign(visual, changes);
  vat.paint({ ...visual, ...cloth(visual.color), batchCount: dyeBatchCount() });
  $("#cloth-swatch").style.backgroundColor = visual.color;
}

function paintGesturePosition(position, lifted = false) {
  if (step !== "dye" || !work || drag || moving) return;
  const nextOffset = position === null ? null : position * DIP_DISTANCE;
  if (nextOffset === gestureOffset && !lifted) return;
  gestureOffset = nextOffset;
  if (gestureOffset === null) paint();
  else drawVat({
    offset: gestureOffset, wet: Boolean(work.dips || work.liftAfter),
    color: lifted ? work.settings.outOfVatColor : work.color,
    ripple: gestureOffset > 32 ? .34 : 0,
  });
}

function paintCard() {
  drawPostcard(steps.card.canvas, textile, cloth(), work.dips, work.motifs);
  $("#cloth-log").textContent = `织入 ${work.rows.length} 行纬线，浸染 ${work.dips} 次，晾挂 ${work.batchCount ?? 1} 条蓝布，搭配 ${work.motifs.length} 个纹样。`;
  steps.card.canvas.setAttribute("aria-label", work.motifs.length
    ? `你的作品明信片，含 ${work.motifs.length} 个纹样` : "你的作品明信片");
}

function paintLoom() {
  drawLoom(cloth(work?.settings.undyedColor), loomPose, yarn.querySelector(":checked").value);
}

function paintProcessPose(mode, pose) {
  if (mode === "weave") {
    loomPose = pose;
    if (step === "weave") paintLoom();
  } else {
    yard.setGesturePose(pose);
  }
}

function paint() {
  if (step === "weave") paintLoom();
  if (step === "yard") yard.paint(cloth(), work?.hung);
  if (step === "pattern" && work?.hung) pattern.paint(cloth(), work);
  if (step === "card" && work?.hung) paintCard();
  if (step === "studio" && work?.hung) studio.paint(cloth(), work.motifs);
  if (step !== "dye" || !work) return;
  if (moving || drag || gestureOffset !== null) {
    drawVat();
    return;
  }
  const remaining = elapsedUntil(work.oxidationUntil);
  const progress = (reduceMotion.matches || document.documentElement.classList.contains('reduced-motion')) && remaining ? 0 : 1 - remaining / work.settings.oxidationMs;
  const color = remaining ? mixColor(work.settings.outOfVatColor, work.color, progress) : work.color;
  drawVat({ offset: work.liftAfter ? DIP_DISTANCE : 0, color, wet: work.dips > 0, ripple: 0 });
}

function controls() {
  if (!work) return { phase: "loading", title: "准备织布", hint: "正在读取作品进度。", label: "织入一行" };
  const { rows, settings, dips, hung, liftAfter, oxidationUntil, batchCount = 1 } = work;
  if (step === "weave") {
    return rows.length === settings.rowCount
      ? { phase: "woven", title: "坯布织好了", hint: "布纹已保存，可以带去浸染。", label: "前往染坊", next: "dye" }
      : { phase: "weaving", title: rows.length ? `已织 ${rows.length} 行` : "选一色纬线", hint: "每按一次，梭子带着纬线穿过经线。", label: "织入一行", event: "weave" };
  }
  if (step === "yard") {
    return hung
      ? { phase: "hung", title: `已挂上 ${batchCount} 条蓝布`, hint: "可以给蓝布搭配纹样了。", label: "搭配纹样", next: "pattern" }
      : { phase: "yard", title: "晾晒你的蓝布", hint: "将这一批蓝布搭上院中的竹竿。", label: batchCount === 1 ? "挂上蓝布" : `挂上 ${batchCount} 条蓝布`, event: "hang" };
  }
  if (step === "pattern") {
    return { phase: "pattern", title: busy ? "正在保存纹样…" : "当前布面", hint: "搭配会自动保存，并随布面带到明信片。", label: "制作明信片", next: "card" };
  }
  if (step === "card") {
    return { phase: "card", title: "你的作品明信片", hint: "下载可保存为 1080 × 1320 的 PNG 图片。", label: "下载明信片", event: "download" };
  }
  if (step === "studio") {
    const ready = studio.state === "ready";
    const hint = ready ? "下载可保存为 1080 × 850 的 PNG 图片。"
      : studio.state === "error" ? "样机加载失败，请重新选择。" : "正在加载样机。";
    return { phase: "studio", title: "你的蓝布作品", hint, label: "下载样机", event: ready ? "download" : undefined };
  }
  if (moving === "dip") return { phase: "dipping", title: "正在浸入", hint: "让染液浸透布面。", label: "正在浸入" };
  if (moving === "lift") return { phase: "lifting", title: "正在提布", hint: "留意布面刚出缸时的颜色。", label: "正在提起" };
  if (liftAfter) {
    return elapsedUntil(liftAfter)
      ? { phase: "soaking", title: "布在染液中", hint: "留意色样的变化。", label: "等待浸染" }
      : { phase: "soaked", title: "布在染液中", hint: work.gestureDip
        ? "满意时上抬手掌，也可以点击提布。" : "蓝色满意时，就向上拖动或点击提布。", label: "提起布匹", event: "lift" };
  }
  if (elapsedUntil(oxidationUntil)) return { phase: "oxidizing", title: "正在氧化", hint: "布面接触空气，青绿逐渐变蓝。", label: "正在氧化" };
  return {
    phase: dips === settings.maxDips ? "dyed" : "ready",
    title: dips === 0 ? "未染坯布" : work.dyeDepth < .46 ? "浅蓝" : work.dyeDepth < .78 ? "靛蓝" : "深蓝",
    hint: dips === settings.maxDips ? "布色已经定下，可以去晒场。" :
      dips ? "喜欢这个蓝色就去晒场，也可以继续复染。" : "向下拖动布匹，或点击按钮。",
    label: dips === settings.maxDips ? "前往晒场" : dips ? "继续浸染" : "浸入染缸",
    next: dips === settings.maxDips ? "yard" : undefined,
    event: dips < settings.maxDips ? "dip" : undefined,
  };
}

function setControls(error) {
  const ui = controls();
  const retry = syncState === "failed";
  if (retry || syncState === "syncing") {
    ui.title = "保存结果待确认";
    ui.label = retry ? "重新同步" : "正在同步…";
    ui.hint = retry ? "同步失败，修改已锁定。请重新同步。" : "正在读取服务器上的最新作品，暂不能修改。";
  } else if (syncState === "synced") {
    ui.hint = "已同步服务器上的最新作品，请核对上次操作是否生效。";
  }
  const started = dyeStarted();
  const invalidCount = step === "dye" && !started && !validBatchCount();
  const status = $("#phase-label");
  status.textContent = ui.title;
  status.dataset.phase = ui.phase;
  $(".workshop-status").toggleAttribute("data-warning", Boolean(error || retry || syncState === "syncing"));
  $("#pole-guide").hidden = step !== "yard" || Boolean(work.hung);
  $("#action-hint").textContent = error || ui.hint;
  $("#cloth-swatch").style.backgroundColor = step === "dye" ? visual.color : cloth().color;
  const progress = $("#stage-count");
  if (step === "weave") progress.textContent = `${work?.rows.length ?? 0} / ${cloth().rowCount} 行`;
  else if (step === "dye") progress.textContent = `${dyeBatchCount()} 条 · ${work.dips} / ${work.settings.maxDips} 浸`;
  else if (step === "yard") progress.textContent = `${work.batchCount ?? 1} 条蓝布${work.hung ? " · 已晾挂" : ""}`;
  else if (step === "pattern") progress.textContent = `${work.motifs.length} 个纹样`;
  else if (step === "studio") progress.textContent = studio.name;
  else progress.textContent = work.hung ? `${work.dips} 次浸染 · 已晾挂` : `${work.dips} 次浸染`;
  action.textContent = ui.label;
  action.setAttribute("aria-disabled", !retry && (busy || !(ui.event || ui.next)));
  batchInput.disabled = busy || started;
  if (invalidCount) batchInput.setAttribute("aria-invalid", "true");
  else batchInput.removeAttribute("aria-invalid");
  batchHint.textContent = started
    ? `本批共 ${work.batchCount ?? 1} 条。重新浸染会清除本批染色，可重新选择数量。`
    : `请填写 1 至 ${batchInput.max} 条的整数。同批布使用你织好的布纹。`;
  resetDye.hidden = !started;
  resetDye.disabled = busy;
  restart.disabled = busy || !work?.rows.length;
  finishDye.hidden = step !== "dye" || !available("yard") || ui.next === "yard";
  finishDye.disabled = busy;
  studioRoute.hidden = !["pattern", "card", "studio"].includes(step);
  studioRoute.disabled = busy;
  studioRoute.textContent = step === "studio" ? "修改纹样" : "去文创设计";
  finishStudio.hidden = step !== "studio";
  finishStudio.disabled = busy || studio.state !== "ready";
  if (step === "studio") studio.setBusy(busy);
  yarn.disabled = busy || ui.phase !== "weaving";
  if (step === "pattern") pattern.setBusy(busy);
  gesture.update(step === "dye", invalidCount ? "invalid-count" : ui.phase, busy, Boolean(work?.gestureDip));
  processGestures.update(["weaving", "yard"].includes(ui.phase) ? step : null, busy);
  steps.dye.canvas.toggleAttribute("data-draggable", step === "dye" && !busy && !invalidCount && ["dip", "lift"].includes(ui.event));
  for (const button of nav) {
    const active = button.dataset.step === step;
    if (active) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
    button.setAttribute("aria-disabled", !active && (busy || !available(button.dataset.step)));
  }
}

function schedule() {
  clearTimeout(clockTimer);
  clearTimeout(previewTimer);
  cancelAnimationFrame(animationFrame);
  if (!work || moving || step !== "dye") return;
  if (work.liftAfter) {
    const updatePreview = () => {
      paintDyePreview();
      if (work.liftAfter && (work.gestureDip || elapsedUntil(work.dipStartedAt + work.settings.dyeCurve.maxSoakMs))) {
        previewTimer = setTimeout(updatePreview, 100);
      }
    };
    updatePreview();
  }
  const delay = elapsedUntil(work.liftAfter) || elapsedUntil(work.oxidationUntil);
  if (!delay) return;
  clockTimer = setTimeout(() => render(), delay + 20);
  if (elapsedUntil(work.oxidationUntil) && !(reduceMotion.matches || document.documentElement.classList.contains('reduced-motion'))) {
    const frame = () => {
      paint();
      if (elapsedUntil(work.oxidationUntil)) animationFrame = requestAnimationFrame(frame);
    };
    animationFrame = requestAnimationFrame(frame);
  }
}

function render(error) {
  if (step !== shownStep) {
    gestureOffset = null;
    shownStep = step;
    $(".intro").scrollTop = 0;
    $(".guide").open = step === "yard" || !matchMedia("(max-width: 860px)").matches;
    const info = steps[step];
    $("#workshop-title").textContent = info.title;
    $("#stage-lead").textContent = info.lead;
    $("#stage-intro").textContent = info.intro;
    $("#stage-label").textContent = info.label;
    yarn.hidden = step !== "weave";
    batchChoice.hidden = step !== "dye";
    dyePreview.hidden = step !== "dye";
    motifLibrary.hidden = step !== "pattern";
    studioOptions.hidden = step !== "studio";
    stageView.dataset.step = step;
    document.body.dataset.step = step;
    document.body.classList.toggle("design", ["pattern", "card", "studio"].includes(step));
    $("#chapter").textContent = "壹贰叁肆伍陆"[Object.keys(steps).indexOf(step)];
    $("#cloth-log").hidden = step !== "card";
    reference.parentElement.open = false;
    reference.parentElement.hidden = !info.image;
    if (info.image && !reference.src.endsWith(`/${info.image}`)) {
      reference.src = `./assets/${info.image}`;
      reference.alt = info.alt;
    }
    for (const [name, view] of Object.entries(steps)) view.canvas.hidden = name !== step;
  }
  paint();
  setControls(error);
  paintDyePreview();
  paintDyeSamples();
  schedule();
  showCompletedLesson();
}

async function readState() {
  const response = await fetch("/api/workshop", { cache: "no-store", signal: AbortSignal.timeout(4500) });
  if (!response.ok) throw new Error("无法连接工作坊。");
  setWork(await response.json());
}

function tween(duration, update) {
  if ((reduceMotion.matches || document.documentElement.classList.contains('reduced-motion'))) {
    update(1);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const start = performance.now();
    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      update(progress * progress * (3 - 2 * progress));
      if (progress < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
}

async function moveCloth(event, from, oldColor) {
  moving = event;
  setControls();
  const lifting = event === "lift";
  const to = lifting ? 0 : DIP_DISTANCE;
  await tween(490, (progress) => drawVat({
    offset: from + (to - from) * progress,
    color: lifting ? mixColor(oldColor, work.settings.outOfVatColor, progress) : oldColor,
    wet: lifting || work.dips > 0,
    ripple: .7 * Math.sin(progress * Math.PI),
  }));
  moving = "";
}

async function syncAfterSave() {
  // 保存可能已经生效，保持修改锁，只重新读取作品，不重放动作。
  syncState = "syncing";
  setControls();
  try {
    await readState();
  } catch {
    syncState = "failed";
    render();
    return;
  }
  syncState = "synced";
  loomPose = null;
  busy = false;
  if (!available(step)) navigate(step, true);
  else render();
}

async function change(event, fields = {}, fromGesture = false) {
  if (busy || !work) return false;
  if (event === "dip" && !dyeStarted()) {
    if (!batchInput.reportValidity()) return false;
    fields = { ...fields, batchCount: batchInput.valueAsNumber };
  }
  if (event === "lift" && work.gestureDip && fields.gestureSoakMs === undefined) {
    fields = { ...fields, gestureSoakMs: gesture.soakMs };
  }
  const currentYarn = $("input[name=yarn]:checked").value;
  const body = JSON.stringify({ action: event, revision: work.revision, yarn: currentYarn, ...fields });
  busy = true;
  const { offset, color } = visual;
  if (!fromGesture) gestureOffset = null;
  syncState = "saving";
  setControls();
  let response, result;
  try {
    response = await fetch("/api/workshop", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(4500),
      keepalive: fromGesture,
    });
    result = await response.json();
    syncState = "";
  } catch {
    gestureOffset = null;
    await syncAfterSave();
    return false;
  }
  let message;
  let reset = false;
  try {
    if (!response.ok) {
      if (result.state) setWork(result.state);
      throw new Error(result.error || "操作暂未保存。");
    }
    if (event === "weave" && !loomPose && step === "weave") {
      // 仅在服务端接受本行后播放梭子动作，手势模式直接沿用用户的拨梭位置。
      await tween(265, (progress) => {
        if (step === "weave") {
          drawLoom(cloth(work.settings.undyedColor), { shuttle: Math.min(progress * 1.3, 1), press: Math.max(0, progress * 4 - 3) }, currentYarn);
        }
      });
    }
    setWork(result);
    if (event === "weave") loomPose = null;
    if (!fromGesture && step === "dye" && (event === "dip" || event === "lift")) await moveCloth(event, offset, color);
    if (step === "yard" && event === "hang") yard.animateHang();
    if (event === "reset-dye") {
      reset = true;
      message = "已恢复坯布。可以重新选择数量并浸染。";
    }
    if (event === "reweave") {
      $("input[value=cotton]").checked = true;
      navigate("weave", false, true);
    }
    return true;
  } catch (problem) {
    message = problem.message === "Failed to fetch" ? "连接中断，请重试。" : problem.message;
    return false;
  } finally {
    gestureOffset = null;
    busy = false;
    if (!available(step)) navigate(step, true);
    render(message);
    if (reset && step === "dye") batchInput.focus({ preventScroll: true });
  }
}

async function downloadWork() {
  if (busy) return;
  const target = step;
  if (target === "studio" && studio.state !== "ready") return;
  busy = true;
  setControls();
  let error;
  let downloadStarted = false;
  try {
    if (target === "card") {
      await readState();
      if (!available(target)) {
        navigate(step, true);
        return;
      }
      if (step !== target) return;
      paintCard();
    }
    const image = await new Promise((resolve) => steps[target].canvas.toBlob(resolve, "image/png"));
    if (!image) throw new Error("图片生成失败，请重试。");
    const url = URL.createObjectURL(image);
    const link = document.createElement("a");
    link.href = url;
    const subject = target === "studio" ? studio.name : "明信片";
    link.download = `墩头蓝${subject}-${work.clothId}.png`;
    link.click();
    downloadStarted = true;
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch (problem) {
    error = problem.message;
  } finally {
    busy = false;
    render(error);
  }
  if (downloadStarted && target === "studio" && step === "studio" && !quizOffered) startStudioQuiz();
}

function startStudioQuiz() {
  quizOffered = true;
  learning.startQuiz();
}

action.disabled = false;
action.addEventListener("click", () => {
  if (syncState === "failed") {
    syncAfterSave();
    return;
  }
  if (busy || drag) return;
  if (!work) {
    start();
    return;
  }
  const ui = controls();
  if (ui.next) navigate(ui.next, false, true);
  else if (ui.event === "download") downloadWork();
  else if (ui.event) change(ui.event);
});
restart.addEventListener("click", () => {
  if (!drag) change("reweave");
});
yarn.addEventListener("change", () => {
  paintLoom();
});
batchInput.addEventListener("input", () => {
  if (step !== "dye" || dyeStarted() || busy || drag) return;
  paint();
  setControls();
});
resetDye.addEventListener("click", () => {
  if (!drag) change("reset-dye");
});
finishDye.addEventListener("click", () => {
  if (!busy && !drag && available("yard")) navigate("yard", false, true);
});
finishStudio.addEventListener("click", () => {
  if (!busy && step === "studio" && studio.state === "ready") startStudioQuiz();
});
studioRoute.addEventListener("click", () => {
  if (!busy && !drag && work?.hung) navigate(step === "studio" ? "pattern" : "studio", false, true);
});
for (const button of nav) {
  button.addEventListener("click", () => {
    if (!busy && !drag && available(button.dataset.step)) navigate(button.dataset.step);
  });
}
window.addEventListener("hashchange", () => {
  if (!work) return;
  if ($("#learning-dialog").open) $("#learning-dialog").close();
  navigate(currentHash(), true);
});
setupWorkshopExit($(".back-to-site"), () => syncState);
setupKnowledgeBox($("#knowledge-launch"), $("#knowledge-box"));
document.addEventListener("close", showCompletedLesson, true);

const dyeCanvas = steps.dye.canvas;
dyeCanvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !event.isPrimary || !dyeCanvas.hasAttribute("data-draggable")) return;
  const start = vat.pointer(event);
  if (!vat.isOverCloth(start)) return;
  drag = { id: event.pointerId, y: start.y, from: visual.offset, event: controls().event };
  gestureOffset = null;
  dyeCanvas.setPointerCapture(event.pointerId);
  dyeCanvas.setAttribute("data-dragging", "");
  if (event.pointerType === "mouse") event.preventDefault();
});
dyeCanvas.addEventListener("pointermove", (event) => {
  if (drag?.id !== event.pointerId) return;
  const offset = Math.max(0, Math.min(DIP_DISTANCE, drag.from + vat.pointer(event).y - drag.y));
  drawVat({ offset, ripple: offset > 33 ? .36 : 0 });
});
function endDrag(event, canceled) {
  if (drag?.id !== event.pointerId) return;
  const operation = drag.event;
  const position = visual.offset;
  drag = null;
  dyeCanvas.removeAttribute("data-dragging");
  if (!canceled && step === "dye" && (operation === "dip" ? position > DIP_DISTANCE * .44 : position < DIP_DISTANCE * .57)) {
    change(operation);
  } else {
    paint();
  }
}
dyeCanvas.addEventListener("pointerup", (event) => endDrag(event, false));
dyeCanvas.addEventListener("pointercancel", (event) => endDrag(event, true));
dyeCanvas.addEventListener("lostpointercapture", (event) => endDrag(event, true));

async function start() {
  if (busy) return;
  busy = true;
  render();
  try {
    await readState();
    busy = false;
    const requested = currentHash();
    const resume = available("card") ? "card" : available("yard") ? "yard" : available("dye") ? "dye" : "weave";
    navigate(requested || resume, true);
    if (!requested && !work.rows.length) {
      repaintOpening = showWorkshopOpening(textile, () => {
        repaintOpening = undefined;
        action.focus({ preventScroll: true });
      });
    }
  } catch {
    busy = false;
    render("工作坊暂未连接，请重新连接。");
    action.textContent = "重新连接";
    action.setAttribute("aria-disabled", "false");
  }
}

async function watchSiteUpdates() {
  const currentVersion = $('meta[name="workshop-version"]').content;
  if (!currentVersion) return;
  if (!document.hidden) {
    try {
      const result = await fetch("/api/site-version", { signal: AbortSignal.timeout(2500) });
      if (result.ok) {
        const { version } = await result.json();
        if (version && version !== currentVersion && !busy && !drag
            && !$("#pattern-art").hasAttribute("data-dragging") && !$("#motif-size:active")) {
          location.reload();
          return;
        }
      }
    } catch {
      // Keep the current page available while the Python service restarts.
    }
  }
  setTimeout(watchSiteUpdates, 1400);
}

start();
setTimeout(watchSiteUpdates, 1400);

import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";

const entry = new URL("./index.html", import.meta.url);
const output = name => fileURLToPath(new URL(`./${name}`, import.meta.url));
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, reducedMotion: "no-preference" });
const errors = [];
page.on("pageerror", error => errors.push(error.message));
page.on("requestfailed", request => errors.push(request.url()));

const screenshots = [];
async function capture(name, time) {
  if (!process.argv.includes("--screenshots")) return;
  await page.waitForTimeout(500);
  await page.locator(".motion-overlay").evaluate((svg, ms) => {
    for (const animation of svg.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = ms;
    }
  }, time);
  await page.screenshot({ path: output(name) });
  screenshots.push(name);
}

// 暂停真实动画，在同一时刻读取各层屏幕位置，避免仅凭动画名称判断。
async function checkMotion(stage) {
  const failures = await page.locator(`.motion-${stage}`).evaluate((group, stage) => {
    const failures = new Set();
    const check = (ok, message) => { if (!ok) failures.add(message); };
    const animations = group.getAnimations({ subtree: true }).filter(a => a instanceof CSSAnimation);
    for (const animation of animations) animation.pause();
    const at = time => {
      for (const animation of animations) animation.currentTime = time;
    };
    const point = (element, x, y) => new DOMPoint(x, y).matrixTransform(element.getScreenCTM());
    const unit = group.getScreenCTM().a;
    const samples = (element, read) => {
      const { duration, delay } = element.getAnimations()[0].effect.getTiming();
      return Array.from({ length: 21 }, (_, i) => {
        at(delay + duration * i / 20);
        return read();
      });
    };
    const cloth = group.querySelector(`.${stage}-cloth`);
    const fabric = cloth.querySelector("path");
    const box = fabric.getBBox();
    const line = group.querySelector(stage === "dye" ? ".dye-glint" : ".yard-hem");
    const ends = [line.getPointAtLength(0), line.getPointAtLength(line.getTotalLength())];
    const frames = samples(cloth, () => {
      const inverse = fabric.getScreenCTM().inverse();
      for (const end of ends) {
        const local = end.matrixTransform(line.getScreenCTM()).matrixTransform(inverse);
        check(Math.hypot(local.x - end.x, local.y - end.y) < .1, stage === "dye" ? "高光偏移" : "布边偏移");
        if (stage === "yard") check(fabric.isPointInStroke(local), "布边错位");
        else check(fabric.isPointInFill(local), "高光越界");
      }
      const { x, y } = point(fabric, box.x + box.width / 2, box.y + box.height);
      return { x, y, fill: getComputedStyle(fabric).fill };
    });

    if (stage === "dye") {
      const high = frames[0].y;
      const low = frames[6].y;
      check(low - high > 30 * unit && frames[9].y === low && frames[13].y === high, "提布位置");
      check(frames.slice(6, 15).every(frame => frame.fill === "rgb(105, 142, 138)"), "青绿保持");
      check(frames.slice(13, 20).every(frame => frame.y === high)
        && frames[16].fill !== frames[14].fill && frames[16].fill !== frames[18].fill
        && frames[18].fill === "rgb(49, 81, 107)", "显蓝时机");
      for (const bubble of group.querySelectorAll(".dye-bubble")) {
        const path = samples(bubble, () => {
          const { x, y } = point(bubble, bubble.cx.baseVal.value, bubble.cy.baseVal.value);
          return { x, y, opacity: Number(getComputedStyle(bubble).opacity) };
        });
        const visible = path.filter(p => p.opacity > .05);
        check(visible.length > 5 && visible.every((p, i) =>
          Math.abs(p.x - path[0].x) < .1 && p.y < (visible[i - 1] ?? path[0]).y)
          && path[0].y - visible.at(-1).y > 35 * unit, "气泡上升");
      }
    } else {
      check(Math.abs(frames[10].x - frames[0].x) > 10 * unit, "晾晒摆动");
      const hem = samples(line, () => line.getPointAtLength(line.getTotalLength() / 2).y);
      check(Math.abs(hem[10] - hem[0]) > 3, "布边未起伏");
    }
    return [...failures];
  }, stage);
  assert.deepEqual(failures, [], `${stage} 动效检查失败`);
}

try {
  await page.goto(entry.href);
  assert.equal(await page.locator(".viewport-notice").isVisible(), false);
  await page.evaluate(() => document.fonts.ready);
  const image = await page.locator(".yard-image").evaluate(async el => {
    await el.decode();
    const rect = el.getBoundingClientRect();
    return { width: el.naturalWidth, height: el.naturalHeight, fit: getComputedStyle(el).objectFit, filter: getComputedStyle(el).filter, rect: { width: rect.width, height: rect.height } };
  });
  assert.equal(image.width, 1920);
  assert.equal(image.height, 1200);
  assert.equal(image.fit, "cover");
  assert.equal(image.filter, "none");
  assert.equal(image.rect.width / image.rect.height, 1.6);
  assert.equal(await page.getByRole("tab").count(), 3);
  const animationName = selector => page.locator(selector).evaluate(el => getComputedStyle(el).animationName);
  assert.equal(await page.locator(".weave-shuttle").count(), 1);
  assert.equal(await page.locator(".weave-reed").count(), 1);
  assert.equal(await page.locator(".weave-weft").count(), 1);
  assert.equal(await page.locator(".dye-cloth").count(), 1);
  assert.equal(await page.locator(".dye-bubble").count(), 3);
  assert.equal(await page.locator(".dye-glint").count(), 1);
  assert.equal(await page.locator(".yard-cloth").count(), 1);
  assert.equal(await page.locator(".yard-hem").count(), 1);

  const weave = page.locator("#tab-weave");
  assert.equal(await weave.getAttribute("aria-selected"), "true");
  assert.equal(await animationName(".weave-shuttle"), "shuttle-pass");
  assert.equal(await animationName(".weave-reed"), "reed-tap");
  assert.equal(await animationName(".weave-weft"), "weft-draw");
  assert.match(await page.locator("[data-pane=weave]").innerText(), /0\s*\/\s*12 行/);
  await capture("motion-v2-01-织布-1600x900.png", 500);

  await page.locator("#tab-dye").click();
  assert.equal(await animationName(".weave-shuttle"), "none");
  assert.equal(await page.locator("#tab-dye").getAttribute("aria-selected"), "true");
  assert.equal(await animationName(".dye-cloth"), "dye-cycle");
  assert.equal(await animationName(".dye-bubble:first-of-type"), "bubble-rise");
  assert.equal(await animationName(".dye-glint"), "dye-glint");
  assert.match(await page.locator("[data-pane=dye]").innerText(), /浸入染缸.*提布观察.*接触空气/s);
  await capture("motion-v2-02-浸染提布-1600x900.png", 3000);

  await page.locator("#tab-dye").focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await animationName(".dye-cloth"), "none");
  assert.equal(await page.locator("#tab-yard").getAttribute("aria-selected"), "true");
  assert.equal(await animationName(".yard-cloth"), "yard-sway");
  assert.equal(await animationName(".yard-hem"), "hem-flutter");
  assert.equal(await page.locator("#hotspot-label").innerText(), "走到晾布架");
  assert.match(await page.locator("[data-pane=yard]").innerText(), /挂上竹竿/);
  await capture("motion-v2-03-庭院晾晒-1600x900.png", 1100);

  const sizes = [[1600, 900], [1366, 768], [1024, 768]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    for (const stage of ["dye", "yard"]) {
      await page.locator(`#tab-${stage}`).click();
      await checkMotion(stage);
    }
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const stage of ["weave", "dye", "yard"]) {
    await page.locator(`#tab-${stage}`).click();
    const active = await page.locator(".motion-overlay").evaluate(svg =>
      svg.getAnimations({ subtree: true }).filter(a => a instanceof CSSAnimation).length);
    assert.equal(active, 0, `${stage} 减少动态效果时仍有动画`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.getByText("旋转设备横向体验", { exact: true }).isVisible(), true);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ viewports: [...sizes.map(size => size.join("×")), "390×844"], image, checks: ["三幕鼠标切换", "织布进度和工序顺序", "三幕动画", "气泡上升、高光与布边跟随、提起后显蓝", "键盘方向键切换", "减少动态效果", "窄屏横向提示", "无页面错误/资源失败"], screenshots }, null, 2));
} finally {
  await browser.close();
}

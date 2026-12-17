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
  await page.waitForTimeout(500);
  assert.match(await page.locator("[data-pane=weave]").innerText(), /0\s*\/\s*12 行/);
  await page.screenshot({ path: output("motion-v2-01-织布-1600x900.png") });

  await page.locator("#tab-dye").click();
  assert.equal(await page.locator("#tab-dye").getAttribute("aria-selected"), "true");
  assert.equal(await animationName(".dye-cloth"), "dye-cycle");
  assert.equal(await animationName(".dye-bubble:first-of-type"), "bubble-rise");
  assert.equal(await animationName(".dye-glint"), "dye-glint");
  await page.waitForTimeout(500);
  assert.match(await page.locator("[data-pane=dye]").innerText(), /浸入染缸.*提布观察.*接触空气/s);
  await page.screenshot({ path: output("motion-v2-02-浸染提布-1600x900.png") });

  await page.locator("#tab-dye").focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.locator("#tab-yard").getAttribute("aria-selected"), "true");
  assert.equal(await animationName(".yard-cloth"), "yard-sway");
  assert.equal(await animationName(".yard-hem"), "hem-flutter");
  await page.waitForTimeout(500);
  assert.equal(await page.locator("#hotspot-label").innerText(), "走到晾布架");
  assert.match(await page.locator("[data-pane=yard]").innerText(), /挂上竹竿/);
  await page.screenshot({ path: output("motion-v2-03-庭院晾晒-1600x900.png") });

  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const selector of [".yard-cloth", ".weave-reed", ".weave-weft", ".dye-bubble:first-of-type", ".dye-glint", ".yard-hem"]) {
    assert.equal(await animationName(selector), "none", `${selector} should respect reduced motion`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.getByText("旋转设备横向体验", { exact: true }).isVisible(), true);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ viewports: ["1600×900", "390×844"], image, checks: ["三幕鼠标切换", "织布进度和工序顺序", "三幕动画", "键盘方向键切换", "减少动态效果", "窄屏横向提示", "无页面错误/资源失败"], screenshots: ["motion-v2-01-织布-1600x900.png", "motion-v2-02-浸染提布-1600x900.png", "motion-v2-03-庭院晾晒-1600x900.png"] }, null, 2));
} finally {
  await browser.close();
}

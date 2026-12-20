import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { fileURLToPath } from "node:url";

const browser = await chromium.launch({channel: "msedge"});
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, reducedMotion: "no-preference" });
page.setDefaultTimeout(4500);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
page.on("requestfailed", request => errors.push(request.url()));
const find = selector => page.locator(selector);
const scene = find(".workshop-scene");
const action = find("#action");
const phase = value => expect(scene).toHaveAttribute("data-phase", value);

async function drag(selector, dy, cancel = false) {
  await find(selector).evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  const box = await find(selector).boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const scale = (await scene.boundingBox()).height / 1200;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + dy * scale, { steps: 8 });
  const moved = await find(selector).boundingBox();
  assert.ok(Math.abs(moved.y - box.y - dy * scale) < 3, "布面应随指针移动");
  if (cancel) await page.keyboard.press("Escape");
  await page.mouse.up();
}

async function capture(name) {
  if (!process.argv.includes("--screenshots") || page.viewportSize().width !== 1600) return;
  await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect.getTiming().iterations === 1).map(a => a.finished)));
  await page.screenshot({ path: fileURLToPath(new URL("./" + name + ".png", import.meta.url)) });
}

async function weave() {
  await expect(find("#tab-dye")).toBeDisabled();
  await expect(find("#tab-yard")).toBeDisabled();
  await find("input[value=indigo]").check();
  await find(".hotspot").click();
  await expect(find("#count")).toHaveText("1 / 12 行");
  await find("input[value=cotton]").check();
  await action.focus();
  await page.keyboard.press("Space");
  for (let i = 2; i < 12; i++) {
    if (i % 3 === 0) await find("input[value=indigo]").check();
    if (i % 3 === 1) await find("input[value=cotton]").check();
    await action.click();
  }
  await expect(find("#count")).toHaveText("12 / 12 行");
  await expect(find("#stripes rect")).toHaveCount(4);
  await expect(action).toHaveText("前往染坊");
  await capture("hand-01");
  await action.click();
  await expect(scene).toHaveAttribute("data-view", "dye");
}
try {
  await page.goto(new URL("./index.html", import.meta.url).href);
  await page.evaluate(() => document.fonts.ready);
  await expect(find("#count")).toHaveText("0 / 12 行");
  await weave();
  await drag(".dye-cloth", 30);
  await phase("ready");
  await drag(".dye-cloth", 130, true);
  await phase("ready");
  await drag(".dye-cloth", 145);
  await phase("soaking");
  await expect(action).toBeDisabled();
  await phase("soaked");
  await capture("hand-02");
  await drag(".dye-cloth", -145);
  await phase("lifting");
  await expect(find("#tab-yard")).toBeDisabled();
  await phase("oxidizing");
  await expect(action).toBeDisabled();
  await phase("dyed");
  await expect(find("#samples span")).toHaveCount(1);
  await action.click();
  await expect(scene).toHaveAttribute("data-view", "yard");
  await drag(".yard-lift", -240);
  await phase("hung");
  await expect(find("#stripes rect")).toHaveCount(4);
  await capture("hand-03");
  await action.click();
  await expect(find("#count")).toHaveText("0 / 12 行");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1366, height: 768 });
  await weave();
  for (let i = 1; i <= 3; i++) {
    await (i === 1 ? action : find("#again")).click();
    await phase("soaked");
    await action.click();
    await phase("dyed");
    await expect(find("#samples span")).toHaveCount(i);
  }
  await expect(find("#again")).toBeHidden();
  await action.click();
  await action.click();
  await phase("hung");
  assert.equal(await find(".motion-overlay").evaluate(el => el.getAnimations({subtree:true}).length), 0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(find(".viewport-notice")).toBeVisible();
  assert.deepEqual(errors, []);
  console.log("三幕手动交互检查通过");
} finally {
  await browser.close();
}

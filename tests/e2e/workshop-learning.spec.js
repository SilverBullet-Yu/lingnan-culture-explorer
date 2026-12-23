import { test, expect } from "@playwright/test";
import { questions } from "../../public/workshop/quiz-bank.js";
import { cards } from "../../public/workshop/lesson-cards.js";

async function readLesson(frame, stage) {
  const lesson = frame.locator("#learning-lesson");
  const entries = cards.filter(card => card.stage === stage);
  for (const [index, card] of entries.entries()) {
    await expect(lesson.locator("#lesson-title")).toHaveText(card.title);
    if (index === 1) {
      await lesson.locator("#lesson-back").click();
      await expect(lesson.locator("#lesson-title")).toHaveText(entries[0].title);
      await lesson.locator("#lesson-next").click();
    }
    await lesson.locator("#lesson-next").click();
  }
  await expect(lesson).toBeHidden();
}

async function weave(frame) {
  const action = frame.locator("#workshop-action");
  for (let n = 0; n < 12; n++) {
    await expect(frame.locator("#stage-count")).toContainText(n + " / 12");
    await action.click();
  }
  await readLesson(frame, "weave");
}

async function download(page, frame) {
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    frame.locator("#workshop-action").click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/\.png$/);
  expect(await file.failure()).toBeNull();
}

test("主站织染全流程、作品下载、测验和重织", async ({ page }) => {
  test.setTimeout(60000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#workshop");
  const frame = page.frameLocator(".workshop-frame");
  const action = frame.locator("#workshop-action");
  const dialog = frame.locator("#learning-dialog");
  await frame.locator("#workshop-opening button").click();
  await frame.locator("#knowledge-launch").click();
  await frame.locator("#knowledge-draw").click();
  await frame.locator("#knowledge-flip").click();
  await expect(frame.locator("#knowledge-story")).toBeVisible();
  await frame.locator(".knowledge-close").click();
  await weave(frame);
  await action.click();
  await expect(frame.locator("body")).toHaveAttribute("data-step", "dye");
  await action.click();
  await expect(action).toBeEnabled();
  await action.click();
  await frame.locator("#finish-dye").click();
  await readLesson(frame, "dye");
  await expect(frame.locator("body")).toHaveAttribute("data-step", "yard");
  await action.click();
  await readLesson(frame, "yard");
  await action.click();
  await frame.locator(".motif-tile").first().click();
  await expect(frame.locator("#stage-count")).toContainText("1");
  await action.click();
  await readLesson(frame, "pattern");
  await expect(frame.locator("body")).toHaveAttribute("data-step", "card");
  await download(page, frame);
  await expect(dialog).toBeHidden();
  await frame.locator("#studio-route").click();
  await expect(frame.locator("#finish-studio")).toBeEnabled();
  await page.setViewportSize({ width: 1366, height: 768 });
  for (const id of ["reset-button", "studio-route", "finish-studio", "workshop-action"]) {
    await expect(frame.locator("#" + id)).toBeInViewport({ ratio: 0.98 });
  }
  await download(page, frame);
  await expect(frame.locator("#quiz-form")).toBeVisible();
  for (let i = 0; i < 12; i++) {
    const prompt = await frame.locator("#quiz-question").textContent();
    const question = questions.find(q => q.prompt === prompt);
    const inputs = frame.locator("#quiz-answers input");
    if (question.type === "fill") await inputs.fill(i === 1 ? "?" : question.answer);
    else await frame.locator('#quiz-answers input[value="' + question.answer + '"]').check();
    await frame.locator("#quiz-next").click();
  }
  await expect(frame.locator("#quiz-score")).toContainText("11 / 12");
  await expect(frame.locator("#quiz-review article")).toHaveCount(1);
  await frame.locator("#quiz-retry").click();
  await expect(frame.locator("#quiz-progress")).toContainText("1 / 12");
  await dialog.locator(".learning-header button").click();
  await download(page, frame);
  await expect(dialog).toBeHidden();
  await frame.locator("#finish-studio").click();
  await expect(frame.locator("#quiz-form")).toBeVisible();
  await dialog.locator(".learning-header button").click();
  await frame.locator("#reset-button").click();
  await weave(frame);
  expect(errors).toEqual([]);
});

test("织满时保存响应丢失，回读后展示知识且不重复写入", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  let writes = 0;
  await page.route("**/api/workshop", async route => {
    if (route.request().method() === "POST" && ++writes === 12) {
      const response = await route.fetch();
      expect(response.ok()).toBeTruthy();
      return route.abort();
    }
    await route.continue();
  });
  await page.goto("/workshop/index.html#weave");
  await weave(page);
  expect(writes).toBe(12);
  await expect(page.locator("#stage-count")).toContainText("12 / 12");
});

test("笔记本窗口织布示范支持逐步阅读、跳过与重看", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/workshop/index.html#weave");
  await page.locator("html").evaluate(node => node.classList.add("reduced-motion"));
  const panel = page.locator("#process-gestures");
  const toggle = panel.locator(".gesture-header button");
  await toggle.click();
  const guide = panel.locator(".gesture-guide");
  await expect(guide).toBeVisible();
  await expect(guide.locator("canvas")).toBeInViewport({ ratio: 0.95 });
  await expect(panel.locator(".gesture-camera")).toBeHidden();
  for (let i = 0; i < 3; i++) await panel.locator("[data-guide-next]").click();
  await expect(panel.locator(".gesture-camera")).toBeVisible();
  await panel.locator("[data-guide-replay]").click();
  await panel.locator("[data-guide-skip]").click();
  await panel.locator("[data-guide-replay]").click();
  await toggle.click();
  await expect(panel.locator(".gesture-preview")).toBeHidden();
  await expect(page.locator("#stage-count")).toContainText("0 / 12");
});
test("染满三次、重染及晒场手势演示", async ({ page }) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/workshop/index.html#weave");
  const action = page.locator("#workshop-action");
  await weave(page);
  await action.click();

  async function guideFor(selector) {
    const panel = page.locator(selector);
    const toggle = panel.locator(".gesture-header button");
    await toggle.click();
    await expect(panel.locator(".gesture-guide")).toBeVisible();
    await panel.locator("[data-guide-next]").click();
    await panel.locator("[data-guide-next]").click();
    await expect(panel.locator(".gesture-camera")).toBeVisible();
    await panel.locator("[data-guide-replay]").click();
    await expect(panel.locator(".gesture-guide")).toBeVisible();
    await toggle.click();
    await expect(panel.locator(".gesture-preview")).toBeHidden();
  }

  await guideFor("#dye-gestures");
  for (let i = 1; i <= 3; i++) {
    await action.click();
    await action.click();
    await expect(page.locator("#stage-count")).toContainText(i + " / 3");
  }
  await readLesson(page, "dye");
  await action.click();
  await guideFor("#process-gestures");
  await page.locator(".step-link[data-step=dye]").click();
  await page.locator("#reset-dye").click();
  await expect(page.locator("#stage-count")).toContainText("0 / 3");
  await action.click();
  await action.click();
  await expect(page.locator("#finish-dye")).toBeVisible();
  await page.evaluate(() => { location.hash = "yard"; });
  await expect(page.locator("#learning-lesson")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-step", "yard");
  await action.click();
  await readLesson(page, "yard");
  await action.click();
  await page.locator("#studio-route").click();
  await readLesson(page, "pattern");
  await page.locator("#finish-studio").click();
  await expect(page.locator("#quiz-form")).toBeVisible();
});

test("gesture-guide / requestAnimationFrame", async ({ page }) => {
  // 使用持续输出的视频流，避免浏览器自带的模拟设备在示范结束前断开。
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 480;
      canvas.height = 360;
      const ctx = canvas.getContext("2d");
      const stream = canvas.captureStream(15);
      const track = stream.getVideoTracks()[0];
      const timer = setInterval(() => {
        if (track.readyState === "ended") return clearInterval(timer);
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }, 65);
      return stream;
    };
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/workshop/index.html#weave");
  const panel = page.locator("#process-gestures");
  const toggle = panel.locator(".gesture-header button");
  await toggle.click();
  const guide = panel.locator(".gesture-guide");
  await expect(guide).toBeVisible();
  await expect(guide.locator("[data-guide-next]")).toBeHidden();
  await expect(panel.locator(".gesture-camera")).toBeVisible({ timeout: 10000 });
  await expect(guide).toBeHidden();
  await expect(page.locator("#stage-count")).toContainText("0 / 12");
  await expect.poll(() => panel.locator("video").evaluate(video => video.currentTime)).toBeGreaterThan(0);
  await panel.locator("[data-guide-replay]").click();
  await expect(guide).toBeVisible();
  await panel.locator("video").evaluate(video => video.srcObject.getVideoTracks()[0].dispatchEvent(new Event("ended")));
  await expect(panel.locator(".gesture-preview")).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#workshop-action")).toBeEnabled();
});

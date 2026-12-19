/* E05 三维地图首屏性能基线。
   在课堂设备用 `npm run test:perf`（单 worker）采集：首帧耗时、稳定期帧率、three chunk 体积。
   本用例只断言 3D 真正出帧、资源可读，不设严格帧率门槛，避免把机器差异当成功能失败；
   具体数值写入测试附件与开发进度，作为是否进一步拆包的判断依据。 */
import { expect, test } from '@playwright/test';

test('三维地图首屏性能基线', async ({ page }, testInfo) => {
  test.setTimeout(60000);
  const started = Date.now();
  await page.goto('/#atlas');
  await page.waitForFunction(() => window.__atlas3dInfo?.().frames > 0, null, { timeout: 30000 });
  const firstFrameMs = Date.now() - started;

  /* 3D 地图按需渲染：空闲时不重绘，直接数帧会把停帧误判成低帧率。
     这里在画布中心连续滚轮缩放，让镜头动画持续期间采样渲染帧率。 */
  const canvas = page.locator('.atlas3d-canvas');
  await canvas.scrollIntoViewIfNeeded();
  await expect(canvas).toBeInViewport();
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const startFrames = await page.evaluate(() => window.__atlas3dInfo().frames);
  const interactionStart = Date.now();
  for (let i = 0; i < 16; i += 1) {
    await page.mouse.wheel(0, i % 2 === 0 ? 120 : -120);
    await page.waitForTimeout(80);
  }
  const interactionMs = Date.now() - interactionStart;
  const sample = await page.evaluate(() => {
    const resources = performance.getEntriesByType('resource')
      .filter(entry => /\/assets\/three-[^/]+\.js$/.test(entry.name))
      .map(entry => ({
        name: entry.name.split('/').pop(),
        transferSize: entry.transferSize,
        decodedBodySize: entry.decodedBodySize,
        duration: Math.round(entry.duration),
      }));
    return {
      frames: window.__atlas3dInfo().frames,
      backend: window.__atlas3dInfo().backend,
      resources,
      threeBytes: resources.reduce((sum, item) => sum + (item.decodedBodySize || 0), 0),
    };
  });
  const frames = sample.frames - startFrames;
  const metrics = {
    firstFrameMs,
    interactionFrames: frames,
    interactionMs,
    interactionFps: Math.round(frames / (interactionMs / 1000) * 10) / 10,
    backend: sample.backend,
    resources: sample.resources,
    threeBytes: sample.threeBytes,
  };
  console.log('[perf] ' + JSON.stringify(metrics));
  await testInfo.attach('map-performance.json', {
    body: JSON.stringify(metrics, null, 2),
    contentType: 'application/json',
  });

  expect(metrics.interactionFrames).toBeGreaterThan(0);
  expect(metrics.interactionFps).toBeGreaterThan(0);
  expect(metrics.threeBytes).toBeGreaterThan(0);
});

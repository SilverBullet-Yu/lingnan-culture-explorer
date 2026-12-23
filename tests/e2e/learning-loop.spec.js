import { expect, test } from '@playwright/test';

const GZ = '#route/route-gz-architecture';
const CZ = '#route/route-yingge-before';
const scenes = ['role', 'team', 'legacy'].map(key => 'scene-cz-yingge-' + key);
const observations = ['arcade-typical', 'chen-clan-entrance-hall'].map(key => 'route-gz-architecture:' + key);
const go = (page, hash) => page.goto('/?map=svg' + hash);
async function seed(page, stops, done = {}) {
  await page.addInitScript(({ stops, done }) => {
    if (!localStorage.getItem('lingnan-progress')) localStorage.setItem('lingnan-progress', JSON.stringify(Object.fromEntries(stops.map(id => [id, true]))));
    if (!localStorage.getItem('lingnan-route-completed')) localStorage.setItem('lingnan-route-completed', JSON.stringify(done));
  }, { stops, done });
}

async function openStudy(page, section = 'understanding') {
  await page.locator('[data-study-open="understanding"]').click();
  if (section !== 'understanding') await page.locator('[data-study-page="' + section + '"]').click();
  await expect(page.locator('[data-study-view="' + section + '"]')).toBeVisible();
}

async function expectCompleted(page, count) {
  await expect(page.locator('.guide-stats')).toContainText('已完成路线 ' + count + ' / 2');
}

async function expectNoAchievement(page) {
  // 在另一标签页核对已落盘的进度，原页继续保留失败现场和可重试的输入。
  const peer = await page.context().newPage();
  await go(peer, '#me');
  await expectCompleted(peer, 0);
  await peer.close();
}

async function confirmAction(page, action, message) {
  const dialog = page.getByRole('dialog', { name: '核对这次操作' });
  await expect(dialog).toContainText(message);
  await dialog.getByRole('button', { name: action }).click();
}

async function expectSaveFailure(page) {
  const dialog = page.getByRole('dialog', { name: '保存提示' });
  await expect(dialog).toContainText('本机存储不可用');
  await dialog.getByRole('button', { name: '知道了' }).click();
}

for (const [width, height] of [[1366, 768], [1920, 1080]]) {
  test.describe(width + 'px 学习闭环', () => {
    test.use({ viewport: { width, height }, reducedMotion: 'reduce' });

    test('首次打开请从地图选地点，不显示续学捷径', async ({ page }) => {
      await go(page, '#home');
      await expect(page.locator('#lh-progress')).toContainText('在地图选择地点');
      await expect(page.locator('#lh-progress .lh-continue')).toHaveCount(0);
      await page.locator('#lh-profile-btn').click();
      await expectCompleted(page, 0);
      await expect(page.locator('[data-resume]')).toHaveCount(0);
      await expect(page.locator('[data-start] a')).toHaveAttribute('href', '#home');
    });

    test('首次进入地区先查看本区路线，不跳过路线说明', async ({ page }) => {
      for (const [pin, city, hash] of [['广州', 'guangzhou', GZ], ['普宁 · 英歌', 'chaoshan', CZ]]) {
        await go(page, '#home');
        await page.getByRole('button', { name: pin, exact: true }).press('Enter');
        await expect(page).toHaveURL(new RegExp('#explore/' + city + '$'));
        const entry = page.locator('[data-spot="local"] button');
        await expect(entry).toHaveAttribute('data-destination', hash);
        await entry.click();
        await expect.poll(() => new URL(page.url()).hash).toBe(hash);
        await expect(page.locator('.trip-main h1')).toHaveText(hash === GZ ? '建筑与街巷' : '英歌上场前');
        await expect(page.locator('[data-route-next]')).toHaveText(hash === GZ ? '从骑楼开始' : '从首站开始');
      }
    });

    test('广州小结写入失败不点亮，保留输入以便重试', async ({ page }) => {
      await seed(page, observations);
      await go(page, GZ + '/compare');
      await page.evaluate(() => {
        const write = Storage.prototype.setItem;
        window.failRouteWrite = true;
        Storage.prototype.setItem = function (key, value) {
          if (key === 'lingnan-route-completed' && window.failRouteWrite) throw new Error('Test storage failure');
          return write.call(this, key, value);
        };
      });
      const input = page.locator('#gz-compare-text');
      const submit = page.locator('[data-arch-compare-submit]');
      const note = '骑楼沿廊通行，陈家祠从前檐进门。';
      await input.fill(note);
      await submit.click();
      await expect(page.locator('[data-arch-compare-status]')).toContainText('暂未保存');
      await expect(input).toHaveValue(note);
      await expect(page.locator('[data-arch-outcome]')).toBeHidden();
      await expectNoAchievement(page);
      await expect(input).toHaveValue(note);
      await page.evaluate(() => { window.failRouteWrite = false; });
      await submit.click();
      await expect(page.locator('[data-arch-outcome]')).toBeVisible();
      await page.locator('[data-arch-outcome]').click();
      await expectCompleted(page, 1);
    });

    test('中途退出后四处续学统一指向第一道已解锁待交题', async ({ page }) => {
      await seed(page, [observations[0], scenes[0]]);
      const target = '#scene/' + scenes[0] + '/task';
      await go(page, '#home');
      await expect(page.locator('#lh-progress .lh-continue')).toHaveAttribute('href', target);
      await go(page, '#region/region-cz');
      await page.locator('#field-sheet a[href="' + CZ + '"]').click();
      await expect(page.locator('[data-route-next]')).toHaveAttribute('href', target);
      await page.locator('[data-trip-open="notes"]').click();
      await expect(page.locator('[data-route-task="task-cz-1"]')).toHaveAttribute('href', target);
      await go(page, '#me');
      await expect(page.locator('[data-resume] .cta')).toHaveAttribute('href', target);
    });

    test('两条路线各自指向未完成动作，走完站点不提前点亮', async ({ page }) => {
      await seed(page, [...observations, ...scenes]);
      await go(page, '#home');
      await expect(page.locator('#lh-progress')).toContainText('站点进度 5/5');
      await expect(page.locator('#lh-progress')).not.toContainText('已全部点亮');
      await page.locator('#lh-profile-btn').click();
      await expectCompleted(page, 0);
      await expect(page.locator('[data-resume]')).toContainText('任务 0/3');
      await expect(page.locator('[data-resume] a')).toHaveAttribute('href', '#scene/' + scenes[0] + '/task');
      await go(page, '#region/region-gz');
      await page.locator('#field-sheet a[href="' + GZ + '"]').click();
      const compare = page.getByRole('link', { name: '写对比小结' });
      await expect(compare).toHaveAttribute('href', GZ + '/compare');
      await compare.click();
      const note = page.locator('#gz-compare-text');
      await expect(note).toBeFocused();
      await page.reload();
      await expect(note).toBeFocused();
      await note.fill('骑楼的柱列围出廊道，陈家祠的前檐石柱引导人走向门洞。');
      await page.locator('[data-arch-compare-submit]').click();
      await page.getByRole('link', { name: '查看建筑路线成果 →' }).click();
      await expect(page.getByText('建筑与街巷（3D 观察路线） · 已完成', { exact: true })).toBeVisible();
      await go(page, '#region/region-cz');
      await page.locator('#field-sheet a[href="' + CZ + '"]').click();
      const resume = page.getByRole('link', { name: '补交文化任务' });
      await expect(resume).toHaveAttribute('href', '#scene/' + scenes[0] + '/task');
      await resume.click();
      await expect(page.locator('#task-card')).toBeFocused();
      await page.locator('#task-card [data-a]').first().click();
      await page.locator('#task-submit').click();
      await go(page, '#region/region-cz');
      await page.locator('#field-sheet a[href="' + CZ + '"]').click();
      await expect(resume).toHaveAttribute('href', '#scene/' + scenes[1] + '/task');
    });

    test('潮汕地区只开放英歌上场前的图文主线', async ({ page }) => {
      await go(page, '#region/region-cz');
      const overview = page.locator('#field-sheet');
      await expect(overview.locator('h2')).toHaveText('潮汕');
      await expect(overview.locator('.regions-hint')).toContainText('观察问题');
      const routes = overview.locator('a[href^="#route/"]');
      await expect(routes).toHaveCount(1);
      await expect(routes).toHaveAttribute('href', CZ);
      await expect(overview.getByText('可选拓展，不影响图文路线进度。', { exact: true })).toHaveCount(0);
    });

    test('本站理解题提交后引导作答，任务提交后引导下一站', async ({ page }) => {
      await go(page, '#scene/' + scenes[0]);
      await openStudy(page);
      const next = page.locator('[data-scene-next]');
      await expect(page.locator('[data-study-continue]')).toBeHidden();
      await expect(page.locator('[data-scene-completion]')).toContainText('提交理解题后即可进行文化任务');
      await expect(next).toHaveText('先提交本站理解题');
      await page.locator('[data-understanding="1"]').click();
      await page.locator('[data-understanding-submit]').click();
      await expect(page.locator('[data-step-state="interaction"]')).toContainText('再想想');
      const forward = page.locator('[data-study-continue]');
      await expect(forward).toHaveText('文化任务 →');
      await forward.click();
      await expect(page.locator('[data-study-page="task"]')).toBeFocused();
      await expect(page.locator('#task-card')).toBeInViewport();
      await page.locator('#task-card [data-a]').nth(1).click();
      await page.locator('#task-submit').click();
      await expect(page.locator('#task-result')).toContainText('已记录本次提交');
      await expect(next).toBeVisible();
      await expect(next).toHaveAttribute('href', '#scene/' + scenes[1]);
    });

    test('首次写入理解动作失败时保留选择，重试成功才计一次', async ({ page }) => {
      const id = scenes[0];
      await go(page, '#scene/' + id);
      await openStudy(page);
      const choice = page.locator('[data-understanding="0"]');
      const submit = page.locator('[data-understanding-submit]');
      const saved = () => page.evaluate(id => JSON.parse(localStorage.getItem('lingnan-scene-steps') || '{}')[id], id);
      await choice.click();
      const before = await saved();
      // 只拒绝本站第一次提交，保留阅读记录，允许用户原地重试。
      await page.evaluate(id => {
        const write = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (this === localStorage && key === 'lingnan-scene-steps' && JSON.parse(value)[id]?.interaction) {
            Storage.prototype.setItem = write;
            throw new Error('模拟理解动作写入失败');
          }
          return write.call(this, key, value);
        };
      }, id);
      await submit.click();
      await expect(page.locator('[data-scene-completion]')).toContainText('本机存储不可用');
      await expect(choice).toHaveAttribute('aria-checked', 'true');
      await expect(page.locator('#task-submit')).toBeDisabled();
      expect(await saved()).toEqual(before);
      await submit.click();
      await expect(page.locator('#task-submit')).toBeEnabled();
      await page.reload();
      await openStudy(page);
      await expect(choice).toHaveAttribute('aria-checked', 'true');
      expect(await saved()).toMatchObject({ interaction: true, understandingChoice: 0, understandingAttempts: 1 });
    });

    test('理解题选项已保存但进度拒写时，任务保持锁定并可重试', async ({ page }) => {
      const id = scenes[0];
      await go(page, '#scene/' + id);
      await openStudy(page);
      const choice = page.locator('[data-understanding]').first();
      const progress = page.locator('[data-scene-status]');
      const task = page.locator('#task-submit');
      const submit = page.locator('[data-understanding-submit]');
      await choice.click();
      await page.evaluate(id => {
        const write = Storage.prototype.setItem;
        let reject = true;
        Storage.prototype.setItem = function (key, value) {
          if (reject && key === 'lingnan-progress' && JSON.parse(value)[id]?.done) {
            reject = false;
            throw new Error('拒绝首次写入站点完成标记');
          }
          return write.call(this, key, value);
        };
      }, id);
      await submit.click();
      await expect(task).toBeDisabled();
      await expect(progress).toContainText('未完成');
      await expect(choice).toHaveAttribute('aria-checked', 'true');
      await expect(page.locator('[data-step-state="interaction"]')).toContainText('重试');
      await expect(page.locator('#lh-progress')).toContainText('站点进度 0/5');
      await page.reload();
      await openStudy(page);
      await expect(progress).toContainText('未完成');
      await expect(task).toBeDisabled();
      await expect(choice).toHaveAttribute('aria-checked', 'true');
      await submit.click();
      await expect(task).toBeEnabled();
      await expect(progress).toContainText('已完成');
      await page.reload();
      await openStudy(page, 'task');
      await expect(task).toBeEnabled();
      expect(await page.evaluate(id => JSON.parse(localStorage.getItem('lingnan-scene-steps'))[id].understandingAttempts, id)).toBe(1);
    });

    test('路线汇总可直接补做已经解锁的本站任务', async ({ page }) => {
      await seed(page, [scenes[0]]);
      await go(page, CZ);
      await page.locator('[data-trip-open="notes"]').click();
      await expect(page.locator('[data-route-task="task-cz-1"]')).toHaveAttribute('href', '#scene/' + scenes[0] + '/task');
      const last = page.locator('[data-route-task="task-cz-3"]');
      await expect(last).toHaveAttribute('data-route-task-locked', 'true');
      await expect(last.getByRole('link', { name: /去本站/ })).toHaveAttribute('href', '#scene/' + scenes[2]);
    });

    test('乱序补交后不推荐已经完成的站点', async ({ page }) => {
      await seed(page, scenes);
      await page.addInitScript(() => localStorage.setItem('lingnan-task-results', JSON.stringify({ 'task-cz-2': { answer: 0 } })));
      await go(page, '#scene/' + scenes[0] + '/task');
      await page.locator('#task-card [data-a]').first().click();
      await page.locator('#task-submit').click();
      await expect(page.locator('[data-scene-next]')).toHaveAttribute('href', '#scene/' + scenes[2] + '/task');
    });

    test('潮汕末题保存失败不点亮，并可按原选择重试', async ({ page }) => {
      await seed(page, scenes);
      await page.addInitScript(() => {
        if (!localStorage.getItem('lingnan-task-results')) localStorage.setItem('lingnan-task-results', JSON.stringify({ 'task-cz-1': { answer: 0 }, 'task-cz-2': { answer: 0 } }));
      });
      await go(page, '#scene/' + scenes[2] + '/task');
      await page.evaluate(() => {
        const write = Storage.prototype.setItem;
        window.failRouteWrite = true;
        Storage.prototype.setItem = function (key, value) {
          if (key === 'lingnan-route-completed' && window.failRouteWrite) throw new Error('Test storage failure');
          return write.call(this, key, value);
        };
      });
      const choice = page.locator('#task-card [data-a]').first();
      const submit = page.locator('#task-submit');
      await choice.click();
      await submit.click();
      await expect(page.locator('#task-result')).toContainText('本机存储不可用');
      await expect(choice).toHaveAttribute('aria-checked', 'true');
      await expectNoAchievement(page);
      await expect(choice).toHaveAttribute('aria-checked', 'true');
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lingnan-task-results'))['task-cz-3'])).toBeUndefined();
      await page.evaluate(() => { window.failRouteWrite = false; });
      await submit.click();
      await page.getByRole('link', { name: '查看路线成果 →', exact: true }).click();
      await expect(page.getByText('英歌上场前 · 已完成', { exact: true })).toBeVisible();
      await expectCompleted(page, 1);
    });

    test('删除潮汕成果后，行程手记与个人中心一致且刷新不恢复', async ({ page }) => {
      await seed(page, scenes, { 'route-yingge-before': '2026-12-06T00:00:00.000Z' });
      await page.addInitScript(() => {
        if (!localStorage.getItem('lingnan-task-results')) localStorage.setItem('lingnan-task-results', JSON.stringify({ 'task-cz-1': { answer: 0 }, 'task-cz-2': { answer: 0 }, 'task-cz-3': { answer: 0 } }));
      });
      await go(page, CZ);
      await page.locator('[data-trip-open="notes"]').click();
      await expect(page.locator('.gz-banner')).toContainText('「英歌上场前」已完成');
      await page.locator('.gz-banner a[href="#me"]').click();
      await expectCompleted(page, 1);
      const recordsBefore = await page.evaluate(() => [localStorage.getItem('lingnan-progress'), localStorage.getItem('lingnan-task-results')]);
      await page.locator('[data-route-del="route-yingge-before"]').click();
      await confirmAction(page, '删除成果', '删除这条路线成果');
      await expect(page.getByText('英歌上场前 · 已完成', { exact: true })).toHaveCount(0);
      await expectCompleted(page, 0);
      await go(page, '#region/region-cz');
      await page.locator('#field-sheet a[href="' + CZ + '"]').click();
      for (const refresh of [false, true]) {
        if (refresh) await page.reload();
        await expect(page.locator('[data-trip-count]')).toHaveText('3 / 3');
        await page.locator('[data-trip-open="notes"]').click();
        await expect(page.locator('.gz-banner')).toHaveCount(0);
        const status = page.locator('[data-route-progress]');
        await expect(status).toHaveText('站点 3/3 已完成 · 任务已提交 3/3');
        await expect(status).toBeVisible();
        await status.scrollIntoViewIfNeeded();
        expect(await status.evaluate(el => {
          const bounds = el.getBoundingClientRect(), panel = el.closest('dialog').getBoundingClientRect();
          return bounds.right <= panel.right && bounds.bottom <= panel.bottom && bounds.left >= panel.left;
        })).toBe(true);
        await page.keyboard.press('Escape');
        await expect(page.locator('[data-trip-sheet="notes"]')).toBeHidden();
      }
      await go(page, '#me');
      await expectCompleted(page, 0);
      expect(await page.evaluate(() => [localStorage.getItem('lingnan-progress'), localStorage.getItem('lingnan-task-results')])).toEqual(recordsBefore);
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lingnan-route-completed'))['route-yingge-before'])).toBeUndefined();
    });

    test('末题提交后落到成果，并可返回地图', async ({ page }) => {
      await seed(page, scenes);
      await page.addInitScript(() => {
        if (!localStorage.getItem('lingnan-task-results')) localStorage.setItem('lingnan-task-results', JSON.stringify(Object.fromEntries(['task-cz-1', 'task-cz-2'].map(id => [id, { answer: 0 }]))));
      });
      await go(page, '#scene/' + scenes[2] + '/task');
      await page.locator('#task-card [data-a]').first().click();
      await page.locator('#task-submit').click();
      await page.getByRole('link', { name: '查看路线成果 →', exact: true }).click();
      await expect(page.getByText('英歌上场前 · 已完成', { exact: true })).toBeVisible();
      await page.getByRole('link', { name: '返回文化地图', exact: false }).first().click();
      await expect(page).toHaveURL(/#home$/);
    });
  });
}

test('理解题与路线任务选项支持方向键和 Home/End', async ({ page }) => {
  await seed(page, scenes);
  await go(page, '#scene/' + scenes[0]);
  await openStudy(page);
  const understanding = page.locator('#scene-interaction [data-understanding]');
  await expect(understanding.first()).toHaveAttribute('tabindex', '0');
  await understanding.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(understanding.nth(1)).toHaveAttribute('aria-checked', 'true');
  await expect(understanding.nth(1)).toBeFocused();
  await expect(understanding.nth(1)).toHaveAttribute('tabindex', '0');
  await expect(understanding.first()).toHaveAttribute('tabindex', '-1');
  await page.keyboard.press('End');
  await expect(understanding.last()).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Home');
  await expect(understanding.first()).toHaveAttribute('aria-checked', 'true');
  await page.locator('[data-study-page="task"]').click();
  const task = page.locator('#task-card [data-a]');
  await task.first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(task.nth(1)).toHaveAttribute('aria-checked', 'true');
  await expect(task.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(task.first()).toHaveAttribute('aria-checked', 'true');
  /* 调整电脑窗口后重新打开手记，核对焦点顺序和方向键选中。 */
  await page.setViewportSize({ width: 1536, height: 864 });
  await page.reload();
  await openStudy(page);
  const resizedUnderstanding = page.locator('#scene-interaction [data-understanding]');
  await expect(resizedUnderstanding.first()).toHaveAttribute('tabindex', '0');
  await resizedUnderstanding.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(resizedUnderstanding.nth(1)).toHaveAttribute('aria-checked', 'true');
  await expect(resizedUnderstanding.nth(1)).toBeFocused();
  await expect(resizedUnderstanding.nth(1)).toHaveAttribute('tabindex', '0');
  await page.locator('[data-study-page="task"]').click();
  await task.first().press('End');
  await expect(task.last()).toHaveAttribute('aria-checked', 'true');
  await expect(task.last()).toBeFocused();
  await page.keyboard.press('Home');
  await expect(task.first()).toHaveAttribute('aria-checked', 'true');
  await expect(task.first()).toBeFocused();
});

test('收藏写入失败时回滚并提示，刷新后仍不是已收藏', async ({ page }) => {
  await go(page, '#scene/' + scenes[0]);
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    window.failFavWrite = true;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'lingnan-favorites' && window.failFavWrite) throw new Error('Test storage failure');
      return write.call(this, key, value);
    };
  });
  await openStudy(page, 'note');
  const fav = page.locator('[data-fav="' + scenes[0] + '"]');
  await fav.click();
  await expect(fav).toHaveAttribute('aria-pressed', 'false');
  await expectSaveFailure(page);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lingnan-favorites') || '[]'))).not.toContain(scenes[0]);
  await page.reload();
  await openStudy(page, 'note');
  await expect(page.locator('[data-fav="' + scenes[0] + '"]')).toHaveAttribute('aria-pressed', 'false');
});

test('移除场景记录写入失败时保留记录并提示', async ({ page }) => {
  await seed(page, [scenes[0]]);
  await go(page, '#me');
  const remove = page.locator('[data-remove="' + scenes[0] + '"]');
  await expect(remove).toBeVisible();
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    window.failProgressWrite = true;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'lingnan-progress' && window.failProgressWrite) throw new Error('Test storage failure');
      return write.call(this, key, value);
    };
  });
  await remove.click();
  await confirmAction(page, '移除记录', '移除');
  await expectSaveFailure(page);
  await expect(remove).toBeVisible();
  await page.reload();
  await expect(page.locator('[data-remove="' + scenes[0] + '"]')).toBeVisible();
});

test('删除路线成果写入失败时保留记录并提示', async ({ page }) => {
  await seed(page, scenes, { 'route-yingge-before': '2026-12-06T00:00:00.000Z' });
  await go(page, '#me');
  const done = page.getByText('英歌上场前 · 已完成', { exact: true });
  await expect(done).toBeVisible();
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    window.failRouteDoneWrite = true;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'lingnan-route-completed' && window.failRouteDoneWrite) throw new Error('Test storage failure');
      return write.call(this, key, value);
    };
  });
  await page.locator('[data-route-del="route-yingge-before"]').click();
  await confirmAction(page, '删除成果', '删除这条路线成果');
  await expectSaveFailure(page);
  await expect(done).toBeVisible();
  await page.reload();
  await expect(page.getByText('英歌上场前 · 已完成', { exact: true })).toBeVisible();
});

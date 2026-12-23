import { test, expect } from '@playwright/test';
const scene = '/?map=svg#scene/scene-cz-yingge-legacy';
test.use({viewport:{width:1366,height:768},reducedMotion:'reduce'});
async function openStudy(page) {
  await page.locator('[data-study-open="task"]').click();
  await expect(page.locator('#task-card')).toBeVisible();
}

test('跟读自评保留现场输入、选项和音频节点', async ({page})=>{
  await page.goto(scene); await openStudy(page); const note=page.locator('#note-text');
  await page.locator('#task-card [data-a="2"]').click();
  await page.locator('[data-study-page="note"]').click();
  await note.fill('尚未保存的观察');
  await page.locator('[data-study-page="sound"]').click();
  const audio=page.locator('audio[data-audio-kind="phrase"]'); await expect(audio).toHaveCount(1);
  await audio.evaluate(el=>{window.initialAudio=el}); await page.locator("[data-phrase-assess]").first().click();
  await expect(page.locator('.phrase-meaning')).toContainText('普通话释义');
  expect(await audio.evaluate(el=>window.initialAudio===el)).toBe(true);
  await expect(page.locator("#phrase-lang")).toHaveCount(0);
  await page.locator('[data-study-page="note"]').click();
  await expect(note).toHaveValue('尚未保存的观察');
  await page.locator('[data-study-page="task"]').click();
  await expect(page.locator('#task-card [data-a="2"]')).toHaveAttribute('aria-checked','true');
});
test('文化任务支持错答反馈、刷新回显及改答', async ({page})=>{
  await page.goto(scene);
  await openStudy(page);
  const submit=page.locator('#task-submit'), result=page.locator('#task-result');
  const wrong=page.locator('#task-card [data-a="2"]'), correct=page.locator('#task-card [data-a="1"]');
  await wrong.click();
  await submit.click();
  await expect(result).toContainText('再想想');
  await expect(page.locator('[data-scene-status]')).toContainText('已完成');
  await page.reload();
  await openStudy(page);
  await expect(wrong).toHaveAttribute('aria-checked','true');
  await expect(result).toContainText('再想想');
  await correct.click();
  await submit.click();
  await expect(result).toContainText('回答正确');
  await page.reload();
  await openStudy(page);
  await expect(correct).toHaveAttribute('aria-checked','true');
  await expect(result).toContainText('回答正确');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('lingnan-task-results'))['task-cz-3'])).toMatchObject({answer:1,attempts:2});
});
test('只有历史进度时不虚构任务选项，可补充作答', async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem('lingnan-progress',JSON.stringify({'scene-cz-yingge-legacy':true})));
  await page.goto(scene);
  await openStudy(page);
  await expect(page.locator('#task-card [data-a][aria-checked="true"]')).toHaveCount(0);
  await expect(page.locator('#task-result')).toBeHidden();
  await page.locator('#task-card [data-a="1"]').click();
  await page.locator('#task-submit').click();
  await expect(page.locator('#task-result')).toContainText('回答正确');
});
test('作答深链在首次载入和页内跳转都聚焦题目', async ({page})=>{
  await page.goto(scene+'/task'); const target=page.locator('#task-card'); await expect(target).toBeFocused();
  await expect(target).toBeInViewport(); await page.goto(scene); await expect(page.locator('#app h1')).toBeFocused();
  await page.goto(scene+'/task');await expect(target).toBeFocused();await expect(target).toBeInViewport();
});
test('从潮汕地区进入图文路线，刷新后仍返回潮汕地区', async ({page})=>{
  await page.goto('/?map=svg#region/region-cz');
  await page.locator('#field-sheet a[href="#route/route-yingge-before"]').click();
  const back=page.locator('.trip-bar').getByRole('link',{name:/返回潮汕地区/});
  await expect(back).toHaveAttribute('href','#region/region-cz');
  await page.reload();
  await back.click();
  await expect(page).toHaveURL(/#region\/region-cz$/);
});
test('潮汕路线：各站提交文化任务即完成，刷新保留成果', async ({page})=>{
  test.setTimeout(60000);
  await page.goto('/?map=svg#route/route-yingge-before');
  await page.getByRole('link',{name:'从首站开始'}).click();
  const scenes=['scene-cz-yingge-role','scene-cz-yingge-team','scene-cz-yingge-legacy'];
  for(const [i,id] of scenes.entries()){
    await expect(page.locator('[data-scene-study]')).toHaveAttribute('data-scene-study',id);
    await openStudy(page);
    await expect(page.locator('#task-submit')).toBeEnabled();
    await expect(page.locator('[data-scene-status="'+id+'"]')).toContainText('未完成');
    await page.locator('#task-card [data-a="0"]').click();
    await page.locator('#task-submit').click();
    await expect(page.locator('#task-result')).toContainText('你的选择');
    await expect(page.locator('[data-scene-status="'+id+'"]')).toContainText('已完成');
    await page.locator('[data-study-close]').click();
    if(i<scenes.length-1) await page.locator('.yg-stations summary').click();
    if(i<scenes.length-1) await page.locator('.navigator a[href="#scene/'+scenes[i+1]+'"]').click();
  }
  await page.locator('.yg-back[href="#route/route-yingge-before"]').click();
  for(const [i,id] of scenes.entries()){
    await page.locator('[data-trip-open="notes"]').click();
    const nextTask=page.locator('[data-route-task="task-cz-'+(i+1)+'"]');
    await expect(nextTask).toContainText('已提交');
    await expect(nextTask).toHaveAttribute('href','#scene/'+id+'/task');
    await nextTask.click();
    await expect(page.locator('#task-card')).toBeFocused();
    await expect(page.locator('#task-card [data-a="0"]')).toHaveAttribute('aria-checked','true');
    await expect(page.locator('#task-result')).toContainText('你的选择');
    await page.locator('[data-study-close]').click();
    await page.locator('.yg-back[href="#route/route-yingge-before"]').click();
  }
  await page.locator('[data-trip-open="notes"]').click();
  await page.locator('.gz-banner a[href="#me"]').click();
  await expect(page.locator('[data-h5-page="me"]')).toBeVisible();
  await page.reload();
  await expect(page.locator('.record').filter({hasText:'英歌上场前 · 已完成'})).toContainText('英歌上场前 · 已完成');
});
test('直接打开正式英歌路线，返程回到地图并保留查询参数', async ({page})=>{
  await page.goto('/?map=svg&source=direct#route/route-yingge-before');
  await expect(page.getByRole('heading',{name:'英歌上场前',exact:true})).toBeVisible();
  await page.locator('.trip-bar').getByRole('link',{name:/返回地图/}).click();
  await expect(page).toHaveURL(/\?map=svg&source=direct#home$/);
});

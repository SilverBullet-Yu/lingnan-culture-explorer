import { test, expect } from '@playwright/test';
const scene = '/?map=svg#scene/scene-cz-yingge-legacy';
test.use({viewport:{width:1366,height:768},reducedMotion:'reduce'});
async function openStudy(page) {
  await page.locator('[data-study-open="understanding"]').click();
  await expect(page.locator('#scene-interaction')).toBeVisible();
}

test('切换释义保留现场输入、选项和音频节点', async ({page})=>{
  await page.goto(scene); await openStudy(page); const note=page.locator('#note-text'), lang=page.locator('#phrase-lang');
  await page.locator('[data-understanding="2"]').click();
  await page.locator('[data-study-page="note"]').click();
  await note.fill('尚未保存的观察');
  await page.locator('[data-study-page="sound"]').click();
  const audio=page.locator('audio[data-audio-kind="phrase"]'); await expect(audio).toHaveCount(1);
  await audio.evaluate(el=>{window.initialAudio=el}); await lang.click();
  await expect(page.locator('.phrase-meaning')).toContainText('Meaning');
  expect(await audio.evaluate(el=>window.initialAudio===el)).toBe(true);
  await lang.click(); await expect(page.locator('.phrase-meaning')).toContainText('普通话释义');
  await page.locator('[data-study-page="note"]').click();
  await expect(note).toHaveValue('尚未保存的观察');
  await page.locator('[data-study-page="understanding"]').click();
  await expect(page.locator('[data-understanding="2"]')).toHaveAttribute('aria-checked','true');
});
test('理解动作支持错答反馈、刷新回显及改答', async ({page})=>{
  await page.goto(scene); await openStudy(page); const submit=page.locator('[data-understanding-submit]'),status=page.locator('[data-step-state="interaction"]');
  await page.locator('[data-understanding="2"]').click(); await submit.click(); await expect(status).toContainText('再想想');
  await page.reload(); await openStudy(page); await expect(page.locator('[data-understanding="2"]')).toHaveAttribute('aria-checked','true');
  await page.locator('[data-understanding="0"]').click(); await submit.click(); await expect(status).toContainText('正确');
  await page.reload(); await openStudy(page); await expect(page.locator('[data-understanding="0"]')).toHaveAttribute('aria-checked','true');
});
test('历史理解记录不虚构选项，可补充答案', async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem('lingnan-scene-steps',JSON.stringify({'scene-cz-yingge-legacy':{interaction:true}})));
  await page.goto(scene); await openStudy(page); await expect(page.locator('[data-step-state="interaction"]')).toContainText('未记录选项');
  await expect(page.locator('[data-understanding][aria-checked="true"]')).toHaveCount(0);
  await page.locator('[data-understanding="0"]').click(); await page.locator('[data-understanding-submit]').click();
  await expect(page.locator('[data-step-state="interaction"]')).toContainText('正确');
});
test('已解锁作答深链在首次载入和页内跳转都聚焦题目', async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem('lingnan-progress',JSON.stringify({'scene-cz-yingge-legacy':true})));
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
test('潮汕路线：提交理解动作即完成并解锁本页任务，刷新保留成果', async ({page})=>{
  test.setTimeout(60000);
  await page.goto('/?map=svg#route/route-yingge-before');
  await page.getByRole('link',{name:'从首站开始'}).click();
  await expect(page.locator('#task-submit')).toBeDisabled();
  const scenes=['scene-cz-yingge-role','scene-cz-yingge-team','scene-cz-yingge-legacy'];
  for(const [i,id] of scenes.entries()){
    await expect(page.locator('[data-scene-study]')).toHaveAttribute('data-scene-study',id);
    await openStudy(page);
    const submit=page.locator('[data-understanding-submit="'+id+'"]');
    await expect(submit).toBeVisible();
    await page.locator('[data-understanding="0"]').click(); await submit.click();
    await expect(page.locator('[data-scene-status="'+id+'"]')).toContainText('已完成');
    await expect(page.locator('[data-scene-completion]')).toContainText('已完成');
    await page.locator('[data-study-continue]').click();
    await expect(page.locator('#task-submit')).toBeEnabled();
    await page.locator('[data-study-close]').click();
    if(i<scenes.length-1) await page.locator('.yg-stations summary').click();
    if(i<scenes.length-1) await page.locator('.navigator a[href="#scene/'+scenes[i+1]+'"]').click();
  }
  await page.locator('.yg-back[href="#route/route-yingge-before"]').click();
  for(const id of scenes){
    const nextTask=page.getByRole('link',{name:'补交文化任务',exact:true});
    await expect(nextTask).toHaveAttribute('href','#scene/'+id+'/task');
    await nextTask.click();
    await expect(page.locator('#task-card')).toBeFocused();
    await page.locator('#task-card [data-a="0"]').click();await page.locator('#task-submit').click();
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

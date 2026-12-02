import { test, expect } from '@playwright/test';
const scene = '/?map=svg#scene/scene-gz-qilou';
test.use({viewport:{width:1366,height:768},reducedMotion:'reduce'});
test('切换释义保留现场输入、选项和音频节点', async ({page})=>{
  await page.goto(scene); const note=page.locator('#note-text'), lang=page.locator('#phrase-lang');
  await note.fill('尚未保存的观察'); await page.locator('[data-understanding="2"]').click();
  await page.evaluate(()=>{window.initialAudio=document.querySelector('audio')}); await lang.click();
  await expect(page.locator('.phrase-meaning')).toContainText('Meaning'); await expect(note).toHaveValue('尚未保存的观察');
  await expect(page.locator('[data-understanding="2"]')).toHaveAttribute('aria-checked','true');
  expect(await page.evaluate(()=>window.initialAudio===document.querySelector('audio'))).toBe(true);
  await lang.click(); await expect(page.locator('.phrase-meaning')).toContainText('普通话释义');
});
test('理解动作支持错答反馈、刷新回显及改答', async ({page})=>{
  await page.goto(scene); const submit=page.locator('[data-understanding-submit]'),status=page.locator('[data-step-state="interaction"]');
  await page.locator('[data-understanding="2"]').click(); await submit.click(); await expect(status).toContainText('再想想');
  await page.reload(); await expect(page.locator('[data-understanding="2"]')).toHaveAttribute('aria-checked','true');
  await page.locator('[data-understanding="0"]').click(); await submit.click(); await expect(status).toContainText('正确');
  await page.reload(); await expect(page.locator('[data-understanding="0"]')).toHaveAttribute('aria-checked','true');
});
test('历史理解记录不虚构选项，可补充答案', async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem('lingnan-scene-steps',JSON.stringify({'scene-gz-qilou':{interaction:true}})));
  await page.goto(scene); await expect(page.locator('[data-step-state="interaction"]')).toContainText('未记录选项');
  await expect(page.locator('[data-understanding][aria-checked="true"]')).toHaveCount(0);
  await page.locator('[data-understanding="0"]').click(); await page.locator('[data-understanding-submit]').click();
  await expect(page.locator('[data-step-state="interaction"]')).toContainText('正确');
});
test('已解锁作答深链在首次载入和页内跳转都聚焦题目', async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem('lingnan-progress',JSON.stringify({'scene-gz-qilou':true,'scene-gz-xiguan':true,'scene-gz-street':true})));
  await page.goto(scene+'/task'); const target=page.locator('#task-card'); await expect(target).toBeFocused();
  await expect(target).toBeInViewport(); await page.goto(scene); await expect(page.locator('#app h1')).toBeFocused();
  await page.goto(scene+'/task');await expect(target).toBeFocused();await expect(target).toBeInViewport();
});
for(const from of ['region/region-cz','culture/chaoshan']) test('英歌拓展返回来源 '+from,async({page})=>{
  await page.goto('/?map=svg#'+from);await page.locator('.yingge-entry-card').click();
  const back=page.locator('.yingge-embed-back');await expect(back).toHaveAttribute('href','#'+from);await page.reload();await back.click();
  await expect(page).toHaveURL(new RegExp('#'+from+'$'));
});
test('广州路线：中断后续学，解锁后逐题提交，刷新保留成果', async ({page})=>{
  test.setTimeout(60000);
  await page.goto('/?map=svg#route/route-arcade-market/learning');
  await page.getByRole('link',{name:'开始第一站'}).click();
  await page.locator('[data-scene-read]').click(); await page.locator('.jtop summary').click(); await page.locator('.jtop nav a[href="#me"]').click();
  const resume=page.locator('#app a[href="#scene/scene-gz-qilou"]').first(); await resume.click();
  await expect(page.locator('[data-scene-read]')).toBeDisabled();
  for(let i=0;i<3;i++){
    if(i) await page.locator('[data-scene-read]').click();
    await page.locator('[data-understanding="0"]').click(); await page.locator('[data-understanding-submit]').click();
    await page.locator('[data-scene-fallback]').click();
    if(i<2) await page.locator('.endcap a').filter({hasText:'下一站'}).click();
  }
  await page.locator('.endcap .paperbtn[href="#route/route-arcade-market/learning"]').click();
  for(let i=0;i<3;i++){
    await page.getByRole('link',{name:'去作答任务 →',exact:true}).first().click();
    await expect(page.locator('#task-card')).toBeFocused();
    await page.locator('#task-card [data-a="0"]').click();await page.locator('#task-submit').click();
    await expect(page.locator('#task-result')).toContainText('你的选择');
    await page.locator('.endcap .paperbtn[href="#route/route-arcade-market/learning"]').click();
  }
  await page.locator('.banner a[href="#me"]').click();await page.reload();
  await expect(page.locator('#app .record').first()).toContainText('骑楼与市井 · 已完成');
});
test('直接打开英歌回到地图',async({page})=>{await page.goto('/?map=svg#yingge');await expect(page.locator('.yingge-embed-back')).toHaveAttribute('href','#home')});

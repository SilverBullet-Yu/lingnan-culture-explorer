import { test, expect } from '@playwright/test';

for (const [name, title, image, clue] of [
  ['潮汕','脸谱与双槌','yingge/assets/pn-yingge-performance.png','无法判断整队的节奏'],
]) {
  test(name+'文字入口：读图、展开线索、返回原站', async ({page})=>{
    await page.goto('/?map=svg#regions');
    const pin=page.getByRole('group',{name:'地图选站'}).getByRole('button',{name,exact:true});
    await pin.press('Enter');
    const entry=page.getByRole('button',{name:'进入观察',exact:true});
    await expect(entry).toBeVisible();
    await expect(entry.locator('img, svg')).toHaveCount(0);
    await entry.press('Enter');
    const dialog=page.getByRole('dialog',{name:title});
    await expect(dialog).toBeVisible();
    const photo=dialog.getByRole('img');
    await expect(photo).toHaveAttribute('src',image);
    await expect.poll(()=>photo.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
    const answer=dialog.getByText(clue,{exact:false});
    await expect(answer).not.toBeVisible();
    await dialog.getByText('核对观察线索',{exact:true}).press('Enter');
    await expect(answer).toBeVisible();
    await dialog.getByRole('button',{name:'返回地区选站'}).click();
    await expect(entry).toBeFocused();
    await expect(pin).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#regions-journal h2')).toHaveText(name);
    await entry.press('Enter');
    await expect(answer).not.toBeVisible();
    await page.keyboard.press('Escape');
    await expect(entry).toBeFocused();
    await expect(page).toHaveURL(/#regions$/);
  });
}

test('六地索引保留，另四地只有简介、没有观察入口', async ({page})=>{
  await page.goto('/?map=svg#regions');
  const index=page.getByRole('group',{name:'地区索引'});
  await expect(index.getByRole('button')).toHaveCount(6);
  for(const name of ['佛山','梅州','香港','澳门']){
    await index.getByRole('button',{name:new RegExp(name)}).click();
    await expect(page.getByRole('link',{name:/查看简介/})).toBeVisible();
    await expect(page.getByRole('button',{name:'进入观察'})).toHaveCount(0);
  }
});

test('广州不再展示旧骑楼读图弹窗，入口通向新分类',async({page})=>{
  await page.goto('/?map=svg#regions');
  const card=page.locator('#regions-journal');
  await expect(card.getByRole('button',{name:'进入观察'})).toHaveCount(0);
  await card.getByRole('link',{name:/进入广州/}).click();
  await expect(page.getByRole('heading',{name:'广州文化路线',exact:true})).toBeVisible();
});

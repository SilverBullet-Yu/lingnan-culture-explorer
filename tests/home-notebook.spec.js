import { test, expect } from '@playwright/test';
import { join } from 'node:path';

for (const [width,height] of [[1440,900],[1366,768],[390,844]]) {
  test('地图手记：先选站，显式进入，两条现有路线可达 '+width,async ({page})=>{
    await page.setViewportSize({width,height});
    const faults=[]; page.on('pageerror', e=>faults.push(e.message));
    await page.goto('/?map=svg#home');
    const gz=page.getByRole('radio',{name:'广州｜骑楼',exact:true}), pn=page.getByRole('radio',{name:'普宁｜英歌',exact:true});
    await expect(gz).toBeChecked({timeout:3000});
    await expect(page.getByRole('img',{name:'广东选站地图'})).toBeVisible();
    const enter=name=>page.getByRole('link',{name:'进入'+name,exact:true});
    const check=async()=>{expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);if(width>400){for(const el of [gz.locator('..'),pn.locator('..'),enter('广州骑楼')]){const r=await el.boundingBox();expect(r.y).toBeGreaterThanOrEqual(0);expect(r.y+r.height).toBeLessThanOrEqual(height);}}};
    await check();
    if(process.env.P2_SCREEN_DIR){
      await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
      await page.screenshot({animations:'disabled',path:join(process.env.P2_SCREEN_DIR,'首页_'+width+'.png')});
    }
    await gz.focus();await page.keyboard.press('ArrowRight');await expect(pn).toBeChecked();await expect(page).toHaveURL(/#home$/);await expect(enter('广州骑楼')).toHaveCount(0);await expect(enter('普宁英歌')).toHaveAttribute('href','#route/route-yingge-before');
    expect(await pn.locator('..').evaluate(el=>getComputedStyle(el).outlineStyle)).not.toBe('none');
    await page.keyboard.press('Tab');await expect(enter('普宁英歌')).toBeFocused();await page.keyboard.press('Enter');await expect(page).toHaveURL(/#route\/route-yingge-before$/);await expect(page.locator('main h1')).toContainText('英歌');
    await page.goBack();await expect(gz).toBeVisible();await gz.locator('..').click();await expect(page).toHaveURL(/#home$/);await enter('广州骑楼').click();await expect(page).toHaveURL(/#route\/route-arcade-market$/);await expect(page.locator('main h1')).toContainText('骑楼');expect(faults).toEqual([]);
  });
}

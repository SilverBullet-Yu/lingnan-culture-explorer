import { test, expect } from '@playwright/test';

const pages = ['regions','me','topics','route',
  ...['gz','cz','fs','mz','hk','mo'].map(id=>'region/region-'+id),
  ...['guangfu','chaoshan','kejia'].map(id=>'culture/'+id),
  ...['architecture','folk','craft','food'].map(id=>'topics/'+id)];

for (const [width,height] of [[1920,944],[1366,768],[1920,1080],[2560,1440]]) {
  test('手记贴边与内页滚动 '+width + '×' + height, async ({page})=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.addInitScript(()=>localStorage.setItem('lingnan-notice-dismissed','1'));
    for (const hash of pages) {
      await page.goto('/?map=svg&case='+encodeURIComponent(hash)+'#'+hash);
      const inner=page.locator('.book-pages');
      await inner.waitFor();
      const gaps=await inner.evaluate(async el=>{
        await Promise.all([...el.querySelectorAll('img')].filter(i=>i.loading!=='lazy').map(i=>i.decode()));
        const frame=el.parentElement;
        const first=frame.getBoundingClientRect();
        el.scrollTop=el.scrollHeight;
        const last=frame.getBoundingClientRect();
        return [first.left,innerWidth-first.right,first.top-parseFloat(getComputedStyle(document.body).paddingTop),
          innerHeight-first.bottom,first.top-last.top,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight-el.scrollTop,
          document.documentElement.scrollHeight-innerHeight].map(v=>Math.round(Math.abs(v)));
      });
      expect.soft(Math.max(...gaps),hash+' '+gaps).toBeLessThanOrEqual(1);
    }
  });
}

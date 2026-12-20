import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge'});
try {
  for(const [width,height] of [[1600,900],[1366,768],[1920,1200],[390,844]]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:width===390?'reduce':'no-preference'});
    page.setDefaultTimeout(5000);
    await page.goto(new URL('/map-preview.html',process.env.PREVIEW_ORIGIN || 'http://127.0.0.1:5293').href);
    const tags=page.locator('.n-mark-label');
    await tags.first().waitFor();
    await page.waitForLoadState('networkidle');
    const issues=await page.evaluate(()=>{
      const tags=[...document.querySelectorAll('.n-mark-label')];
      const problems=[];
      for(const tag of tags){
        const a=tag.getBoundingClientRect();
        if(a.left<0||a.right>innerWidth||a.top<0||a.bottom>innerHeight)problems.push(tag.textContent);
        for(const other of document.querySelectorAll('.home-paper-map text,.n-mark-label,.n-pin-dot')){
          if(tag===other)continue;
          const b=other.getBoundingClientRect();
          if(b.width&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)problems.push([tag.textContent,other.textContent]);
        }
      }
      return problems;
    });
    console.log(width,issues);
    assert.deepEqual(issues,[]);
    if(width===1600){
      const screenshot=await page.screenshot({type:'jpeg',quality:92});
      const target=await readFile(new URL('./target.jpg',import.meta.url));
      assert.ok(screenshot.equals(target),'1600×900 首页截图与目标图不一致');
    }
    assert.equal(await tags.count(),3);
    const stage=page.locator('#replica-map');
    const view=()=>stage.evaluate(el=>el.paperView);
    const initial=await view();
    assert.equal(initial.zoom,100);
    for(const [i,name] of ['guangzhou','chaoshan','heyuan'].entries()){
      await page.locator('[data-map-action=zoom-in]').click();
      await page.waitForFunction(()=>document.querySelector('#atlas-zoom').textContent==='125%');
      const before=await view();
      const box=await stage.boundingBox();
      const x=box.x+box.width*0.2, y=box.y+box.height*0.5;
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.mouse.move(x-14,y+9,{steps:4});
      await page.mouse.up();
      const moved=await view();
      assert.notDeepEqual(moved,before);
      const marker=page.locator('.n-marker').nth(i);
      if(i===0)await marker.press('Enter');
      else await tags.nth(i).click();
      await page.waitForURL('**#explore/'+name);
      await page.locator('a.back').click();
      await tags.first().waitFor();
      await page.waitForFunction(()=>document.activeElement.matches('.n-marker[aria-current=location]'));
      assert.equal(await marker.evaluate(el=>el===document.activeElement),true);
      assert.deepEqual(await view(),moved);
      await page.locator('[data-map-action=reset]').click();
      await page.waitForFunction(()=>document.querySelector('#atlas-zoom').textContent==='100%');
      assert.deepEqual(await view(),initial);
    }
    await page.close();
  }
} finally {await browser.close()}

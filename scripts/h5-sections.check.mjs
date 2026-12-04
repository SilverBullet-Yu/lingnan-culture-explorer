import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const base=process.env.H5_ORIGIN||'http://127.0.0.1:5173';
const b=await chromium.launch({channel:'msedge'});try{
const page=await b.newPage({reducedMotion:'reduce',viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{if(!location.protocol.startsWith('http'))return;localStorage.setItem('lingnan-scene-steps',JSON.stringify({'scene-cz-yingge-team':{read:true}}));localStorage.setItem('lingnan-favorites',JSON.stringify(['scene-gz-xiguan']));});
for(const [path,title] of [['topics','主题索引'],['route','文化路线'],['me','我的探索']]){
await page.goto(base+'/?map=svg#'+path);await page.locator('[data-h5-page="'+path+'"]').waitFor();if(process.env.H5_SHOTS){await page.evaluate(()=>document.fonts.ready);await page.screenshot({animations:'disabled',path:process.env.H5_SHOTS+'/'+path+'.png'});}assert.equal(await page.locator('#app h1').first().innerText(),title);assert.equal(await page.locator('.regions-spread.field-section').count(),1);assert.equal(await page.locator('.regions-top .regions-directory summary').isVisible(),true);
if(path==='topics'){await page.locator('details.field-catalog summary').click();assert.equal(await page.locator('details.field-catalog a[href^="#topics/"]').count(),7);await page.locator('details.field-catalog a[href="#topics/architecture"]').click();await page.getByRole('heading',{name:'特色建筑与历史遗迹',exact:true}).waitFor();assert.equal(await page.locator('.regions-top a.regions-paper-button').getAttribute('href'),'#topics');}
if(path==='route'){assert.equal(await page.locator('.regions-spread.field-section [data-route-card]').count(),2);await page.locator('.regions-folio a.regions-entry[href="#route/route-gz-architecture"]').click();await page.locator('.gz-two-stops .gz-tile').first().waitFor();}
if(path==='me'){assert.equal(await page.locator('.bookmark .cta').getAttribute('href'),'#scene/scene-cz-yingge-team');assert.equal(await page.locator('#fav-count').innerText(),'1');await page.locator('[data-fav="scene-gz-xiguan"]').click();assert.equal(await page.locator('#fav-count').innerText(),'0');await page.locator('#takes-list').waitFor();await page.locator('#clear-all').waitFor();}
}
await page.setViewportSize({width:390,height:844});for(const path of ['topics','route','me']){await page.goto(base+'/#'+path);await page.locator('[data-h5-page="'+path+'"]').waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,path+' overflow');}
for(const path of ['home','regions','scene/scene-gz-xiguan']){await page.goto('about:blank');await page.goto(base+'/?map=svg#'+path);await page.locator('#app h1').first().waitFor();assert.equal(await page.locator('.regions-spread.field-section').count(),0);}
assert.deepEqual(errors,[]);console.log('通过：正式三栏目、7主题、建筑观察与两条图文路线、真实续学与收藏、档案控件、窄屏、非目标路由');}finally{await b.close()}

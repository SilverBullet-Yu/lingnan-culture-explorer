import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const url=new URL('index.html',import.meta.url);
assert.ok(existsSync(url),'缺少两页交互看样');
const b=await chromium.launch({channel:'msedge'});
try{const page=await b.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url.href);async function checkImage(){await page.waitForFunction(()=>{let i=document.querySelector('#photo');return i.complete&&i.naturalWidth>0})}
for(const [id,title] of [['gz','骑楼柱廊'],['pn','脸谱与双槌']]){const pin=page.locator('[data-station='+id+']');await pin.focus();await pin.press('Enter');assert.equal(await pin.getAttribute('aria-pressed'),'true');await checkImage();if(id==='gz')await page.screenshot({path:fileURLToPath(new URL('选站.png',url))});await page.locator('#enter').click();assert.equal(await page.locator('h1').innerText(),title);await checkImage();if(id==='gz')await page.screenshot({path:fileURLToPath(new URL('场景.png',url))});await page.locator('#observe').click();assert.equal(await page.locator('#evidence').isVisible(),true);await page.locator('#back').click();assert.equal(await pin.getAttribute('aria-pressed'),'true');assert.equal(await pin.evaluate(e=>e===document.activeElement),true)}
await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);console.log('通过：两站键盘选择、场景匹配、图片加载、观察反馈、返回选择与焦点、窄屏宽度、脚本无异常');}finally{await b.close()}

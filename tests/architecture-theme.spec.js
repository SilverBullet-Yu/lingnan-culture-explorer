import { test, expect } from '@playwright/test';

const route='/?map=svg#route/route-gz-architecture';
const stations=[
  {id:'arcade-typical',panel:'.side',bottom:['.side:first-child .small:last-child','#state']},
  {id:'chen-clan-entrance-hall',panel:'.card',bottom:['.note','#status','.key','.usage']},
];

test('路线卡给两站同一种主按钮和可见键盘焦点',async({page})=>{
  await page.goto(route);
  const buttons=page.locator('.gz-two-stops .gz-action');
  await expect(buttons).toHaveCount(2);
  for (const link of await buttons.all()) {
    await expect(link).toHaveCSS('background-color','rgb(46, 77, 61)');
    await expect(link).toHaveCSS('min-height','44px');
    await expect(link).toHaveCSS('border-radius','2px');
    await link.press('Tab');
    await link.focus();
    await expect(link).toHaveCSS('outline-color','rgb(145, 63, 48)');
    await expect(link).toHaveCSS('outline-width','2px');
  }
});

for(const {id,panel,bottom} of stations){
  test(id+' 嵌入区使用纸本主题',async({page})=>{
    await page.setViewportSize({width:1600,height:900});
    await page.goto('/?map=svg#building/'+id);
    const frame=page.frameLocator('[data-gz-stage] iframe');
    await expect(frame.locator('#slider')).toBeEnabled({timeout:15000});
    await expect(frame.locator('header')).toHaveCSS('background-color','rgb(251, 248, 235)');
    await expect(frame.locator(panel).first()).toHaveCSS('background-color','rgb(251, 248, 235)');
    await expect(frame.locator(panel).first()).toHaveCSS('color','rgb(37, 57, 47)');
    await expect(frame.locator('#slider')).toHaveCSS('accent-color','rgb(46, 77, 61)');
  });

  for(const [width,height] of [[1600,900],[1143,878],[901,760]]){
    test(id+' '+width+'px：底部信息在嵌入区内完整可见',async({page})=>{
      await page.setViewportSize({width,height});
      await page.goto('/?map=svg#building/'+id);
      const iframe=page.locator('[data-gz-stage] iframe');
      await expect(iframe.contentFrame().locator('#slider')).toBeEnabled({timeout:15000});
      const geometry=await iframe.evaluate((frame,selectors)=>{
        const doc=frame.contentDocument, vh=frame.contentWindow.innerHeight;
        return {scroll:doc.documentElement.scrollHeight-vh,overflowX:doc.documentElement.scrollWidth-frame.contentWindow.innerWidth,items:selectors.map(s=>{
          const el=doc.querySelector(s), b=el.getBoundingClientRect();
          return [s,b.height>0&&b.top>=0&&b.bottom<=vh];
        })};
      },bottom);
      expect(geometry).toEqual({scroll:0,overflowX:0,items:bottom.map(s=>[s,true])});
    });
  }
}

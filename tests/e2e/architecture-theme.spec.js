import { test, expect } from '@playwright/test';

const route='/?map=svg#route/route-gz-architecture';
const stations=[
  {id:'arcade-typical',panel:'.side:last-child',bottom:['.mode','.range','#slider','#reset']},
  {id:'chen-clan-entrance-hall',panel:'.model-strip',bottom:['.line','#slider','.controls','.model-strip summary']},
];

test('行程两站采用相同的圆形缩略图、编号和可见键盘焦点',async({page})=>{
  await page.goto(route);
  const buttons=page.locator('.gz-stops .gz-action');
  await expect(buttons).toHaveCount(2);
  await page.locator('.trip-bar [data-fullscreen]').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('.trip-bar .ai-guide')).toBeFocused();
  for (const link of await buttons.all()) {
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS('color','rgb(255, 251, 234)');
    await expect(link.locator('.trip-thumb')).toHaveCSS('border-radius','50%');
    await expect(link.locator('.trip-thumb i')).toHaveCSS('background-color','rgb(21, 76, 63)');
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(link).toHaveCSS('outline-color','rgb(255, 220, 139)');
    await expect(link).toHaveCSS('outline-width','3px');
  }
});

for(const {id,panel,bottom} of stations){
  test(id+' 嵌入区使用深绿工具条与纸色文字',async({page})=>{
    await page.setViewportSize({width:1600,height:900});
    await page.goto('/?map=svg#building/'+id);
    await page.getByRole('button',{name:'观察模型'}).click();
    const frame=page.frameLocator('[data-gz-stage] iframe');
    await expect(frame.locator('#slider')).toBeEnabled({timeout:15000});
    await expect(frame.locator('header')).toBeHidden();
    await expect(frame.locator(panel)).toBeVisible();
    await expect(frame.locator(panel)).toHaveCSS('background-color','rgb(21, 76, 63)');
    await expect(frame.locator(panel)).toHaveCSS('color','rgb(255, 248, 232)');
    await expect(frame.locator('#slider')).toHaveCSS('accent-color','rgb(255, 223, 164)');
  });

  for(const [width,height] of [[1600,900],[1143,878],[901,760]]){
    test(id+' '+width+'px：底部信息在嵌入区内完整可见',async({page})=>{
      await page.setViewportSize({width,height});
      await page.goto('/?map=svg#building/'+id);
      await page.getByRole('button',{name:'观察模型'}).click();
      const iframe=page.locator('[data-gz-stage] iframe');
      await expect(iframe.contentFrame().locator('#slider')).toBeEnabled({timeout:15000});
      await expect(iframe.contentFrame().locator(panel)).toBeVisible();
      const geometry=await iframe.evaluate((frame,selectors)=>{
        const doc=frame.contentDocument, vh=frame.contentWindow.innerHeight;
        return {scroll:doc.documentElement.scrollHeight-vh,overflowX:doc.documentElement.scrollWidth-frame.contentWindow.innerWidth,items:selectors.map(s=>{
          const el=doc.querySelector(s), b=el.getBoundingClientRect();
          return [s,b.height>0&&b.width>0&&b.top>=0&&b.bottom<=vh&&b.left>=0&&b.right<=frame.contentWindow.innerWidth];
        })};
      },bottom);
      expect(geometry).toEqual({scroll:0,overflowX:0,items:bottom.map(s=>[s,true])});
    });
  }
}

test('陈家祠拆解时屋脊、背面、石柱和台基标注互不遮挡',async({page})=>{
  await page.goto('/#building/chen-clan-entrance-hall');
  await page.locator('[data-gz-model]').click();
  const frame=page.frameLocator('[data-gz-stage] iframe');
  const slider=frame.locator('#slider');
  await expect(slider).toBeEnabled({timeout:15000});
  for (const value of [34,54,67,100]) {
    const gaps=await slider.evaluate(async (el,percentage)=>{
      el.value=String(percentage);
      el.dispatchEvent(new Event('input'));
      await new Promise(resolve=>requestAnimationFrame(resolve));
      const rects=['roof','rear','column','base'].map(id=>
        document.querySelector('#callouts [data-part="'+id+'"] rect').getBoundingClientRect());
      return rects.slice(1).map((box,i)=>box.top-rects[i].bottom);
    },value);
    expect(Math.min(...gaps)).toBeGreaterThan(0);
  }
});

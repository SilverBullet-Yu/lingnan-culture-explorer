import {test,expect} from '@playwright/test';

test.use({reducedMotion:'reduce'});
const ids=['role','team','legacy'].map(s=>'scene-cz-yingge-'+s);
const gz=['arcade-typical','chen-clan-entrance-hall'].map(s=>'route-gz-architecture:'+s);
const at='2026-12-01T01:02:03.000Z';
const done={'route-yingge-before':at,'route-gz-architecture':at};
const progress=Object.fromEntries([...gz,...ids].map(id=>[id,true]));
const steps=Object.fromEntries(ids.map((id,i)=>[id,{interaction:true,understandingChoice:i===0?1:0}]));
const tasks=Object.fromEntries([2,0,1].map((answer,i)=>['task-cz-'+(i+1),{version:2,answer}]));
const full={progress,'scene-steps':steps,'task-results':tasks,'route-completed':done};
async function seed(page,data,hash='me'){
  await page.goto('/?map=svg#home');
  await expect(page.locator('.n-marker:visible')).toHaveCount(3);
  await page.evaluate(data=>{for(const [key,value] of Object.entries(data))localStorage.setItem('lingnan-'+key,JSON.stringify(value));},data);
  await page.goto('/?seeded&map=svg#'+hash);
}
const stamps=page=>page.locator('#app [data-stamps]');
async function confirmAction(page,action){
  const dialog=page.getByRole('dialog',{name:'核对这次操作'});
  await dialog.getByRole('button',{name:action,exact:true}).click();
  await expect(dialog).toHaveCount(0);
}
async function redoTasks(page){
  await page.getByRole('button',{name:'学习手记'}).click();
  await page.locator('[data-route-reset]').click();
  await confirmAction(page,'重做任务');
  await expect(page.locator('[data-route-next]')).toHaveAttribute('href','#scene/'+ids[0]+'/task');
}
async function returnToJournal(page){
  const back=page.getByRole('link',{name:'返回我的探索',exact:true});
  await expect(back).toHaveAttribute('href','#me');
  await back.click();
}
test('空档、只读资料不算参与；地图不建工坊会话，空游记不推荐续学',async({page})=>{
  await seed(page,{'scene-steps':{[ids[1]]:{read:true}}},'home');
  await expect(stamps(page)).toContainText('0/4');
  await expect(stamps(page).locator('[data-status="未探索"]')).toHaveCount(4);
  await expect(stamps(page).locator('a')).toHaveCount(0);
  await expect(page.locator('#lh-progress .lh-continue')).toHaveCount(0);
  expect((await page.context().cookies()).filter(c=>c.name==='duntou_cloth')).toHaveLength(0);
  await page.goto('/?seeded&map=svg#me');
  await expect(stamps(page)).toContainText('0/4');
  await expect(page.locator('[data-resume],.bookmark .cta,#lh-progress a')).toHaveCount(0);
});
test('五站走完不等于两条路线；缺交、错答和不可比分列，优先补已解锁的任务',async({page})=>{
  await seed(page,{progress,'scene-steps':steps,'task-results':{'task-cz-1':{answer:0},'task-cz-2':{},'task-cz-3':{version:2,answer:0}}});
  await expect(stamps(page)).toContainText('0/4');
  await expect(page.locator('#lh-progress')).toContainText('5/5');
  await expect(page.locator('[data-resume]')).toHaveCount(1);
  await expect(page.locator('[data-resume] a')).toHaveAttribute('href','#scene/'+ids[1]+'/task');
  const recent=page.locator('[data-recent]');
  await expect(recent).toContainText('理解题：答对 2 · 待回顾 1 · 未交 0 · 不可比 0');
  await expect(recent).toContainText('文化任务：答对 0 · 待回顾 1 · 未交 1 · 不可比 1');
  await expect(recent).toContainText('旧版');
});
test('两条路线为 2/4，全交有错仍待回顾；重做保留原日期与章，清除成果才撤销',async({page})=>{
  await seed(page,full,'home');
  await expect(stamps(page)).toContainText('2/4');
  await expect(page.locator('#lh-progress')).not.toContainText('已全部点亮');
  await page.goto('/?seeded&map=svg#me');
  await expect(stamps(page)).toContainText('2/4');
  await expect(page.locator('[data-recent]')).toContainText('待回顾 1');
  await expect(page.locator('[data-resume]')).toHaveCount(0);
  await page.goto('/?seeded&map=svg#route/route-yingge-before');
  await redoTasks(page);
  await page.reload();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('lingnan-route-completed')))).toEqual(done);
  await page.goto('/?seeded&map=svg#me');
  await expect(stamps(page)).toContainText('2/4');
  await expect(page.locator('[data-recent]')).toContainText('文化任务：答对 0 · 待回顾 0 · 未交 3');
  await expect(page.locator('[data-resume] a')).toHaveAttribute('href','#scene/'+ids[0]+'/task');
  await page.locator('[data-route-del="route-yingge-before"]').click();
  await confirmAction(page,'删除成果');
  await expect(stamps(page)).toContainText('1/4');
});
test('两个互动项各算一次，已保存作品与真实笔记在学习明细之前，清空后不复活',async({page})=>{
  let complete=true;
  await page.route('**/api/workshop',r=>{
    if(r.request().method()==='POST')complete=false;
    return r.fulfill({json:{revision:1,rows:complete?Array(12).fill('cotton'):[],dips:complete?1:0,hung:complete,settings:{rowCount:12,maxDips:3}}});
  });
  await seed(page,{...full,notes:{[ids[0]]:{text:'我看到一对英歌槌'}},'food-quiz-participated':1,'food-quiz-unlocked':['chaoshan-guotiao'],'food-quiz-settlement':{recipeId:'chaoshan-guotiao',correctCount:1}});
  await expect(stamps(page)).toContainText('4/4');
  await expect(page.locator('.regions-folio')).toContainText('我看到一对英歌槌');
  await expect(page.locator('#workshop-record')).toContainText('已织 12 / 12');
  await expect(page.locator('[data-resume]')).toHaveCount(0);
  await page.locator('#clear-all').click();
  await confirmAction(page,'清除记录');
  await expect(stamps(page)).toContainText('0/4');
  expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('lingnan-food-quiz-')))).toEqual([]);
});
test('工坊离线、存储异常显示重试，恢复后不靠最高分发食桌章',async({page})=>{
  await page.route('**/api/workshop',r=>r.abort());
  await seed(page,{'food-quiz-highscore':120,'task-results':'bad'});
  await expect(stamps(page).locator('[data-status="读取失败"]')).toHaveCount(2);
  await page.unroute('**/api/workshop');
  await page.evaluate(()=>localStorage.removeItem('lingnan-task-results'));
  await stamps(page).getByRole('button',{name:'重试'}).click();
  await expect(stamps(page)).toContainText('0/4');
  await expect(stamps(page).locator('[data-status="探索中"]')).toHaveCount(1);
});
test('可跳过的文化线索只在地图定位，不自动进入另一玩法',async({page})=>{
  await seed(page,{...full,'route-completed':{'route-gz-architecture':at}});
  const clue=page.locator('[data-clue]');
  await expect(clue).toHaveCount(1);
  const code=await clue.getAttribute('data-clue');
  await clue.click();
  await expect(page).toHaveURL(/#home$/);
  await expect(page.locator('.n-marker[aria-current=location]')).toHaveAttribute('data-code',code);
  await expect(page.locator('.n-marker[aria-current=location]')).toBeFocused();
  await expect(page.locator('.gz-explore,.workshop-frame,.food-quiz-frame')).toHaveCount(0);
});

test('重做不删除缺答冲突的旧日期，也不把它直接当作有效成果',async({page})=>{
  await seed(page,{...full,'task-results':{...tasks,'task-cz-2':{at}}},'route/route-yingge-before');
  await expect(page.locator('.gz-banner')).toHaveCount(0);
  await redoTasks(page);
  await page.reload();
  await page.getByRole('button',{name:'学习手记'}).click();
  await expect(page.locator('[data-route-progress]')).toBeVisible();
  await expect(page.locator('[data-route-progress]')).toContainText('任务已提交 0/3');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('lingnan-route-completed')))).toEqual(done);
  await page.goto('/?seeded&map=svg#me');
  await expect(stamps(page)).toContainText('1/4');
  for(const i of [2,1,3]){
    await page.goto('/?seeded&map=svg#scene/'+ids[i-1]+'/task');
    await page.locator('#task-card [data-a="0"]').click();
    await page.locator('#task-submit').click();
    await page.goto('/?seeded&map=svg#me');
    await expect(stamps(page)).toContainText(i===3?'2/4':'1/4');
  }
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('lingnan-route-completed')))).toEqual(done);
});
test('从游记逐站回看，返回后还在原来的折叠明细与同一入口',async({page})=>{
  await seed(page,full);
  await page.locator('[data-recent] summary').click();
  const link=page.locator('[data-recent] a').first();
  await link.click();
  await returnToJournal(page);
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
});
test('从游记的同址学习明细回来，不被前面的逐站回看夺走焦点',async({page})=>{
  await seed(page,{'scene-steps':{[ids[1]]:{read:true}}});
  const link=page.locator('[data-learning] .record-actions a');
  await link.click();
  await returnToJournal(page);
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
});

for(const [width,height] of [[1366,768],[1920,1080]])test('地图文化章不挡标记或控件，长笔记不撑破游记 · '+width,async({page})=>{
  await page.setViewportSize({width,height});
  const text='我看到队员互相调整位置。'+'Observe'.repeat(38);
  await seed(page,{...full,notes:{[ids[0]]:{text}}},'home');
  await expect(stamps(page)).toContainText('2/4');
  await expect(stamps(page)).toBeInViewport({ratio:1});
  await expect(page.locator('.n-marker:visible')).toHaveCount(3);
  const overlap=await stamps(page).evaluate(el=>{
    const s=el.getBoundingClientRect();
    return [...document.querySelectorAll('.n-marker,.n-tools,.n-rail,.home-paper-map text')].filter(n=>{
      const r=n.getBoundingClientRect();
      return r.width&&r.height&&r.left<s.right&&r.right>s.left&&r.top<s.bottom&&r.bottom>s.top;
    }).map(n=>n.textContent.trim());
  });
  expect(overlap).toEqual([]);
  await page.goto('/?seeded&map=svg#me');
  await expect(stamps(page)).toContainText('2/4');
  await expect(page.locator('.regions-folio .record p')).toHaveText(text);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.locator('[data-note-edit]').click();
  await expect(page.locator('#edit-note-text')).toHaveValue(text);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

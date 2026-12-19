import { test } from 'node:test';
import assert from 'node:assert/strict';

test('工坊外壳把当前条目的真实返回位置和文案交给 iframe，裸链接回地图', async () => {
  globalThis.location = { hash: '#workshop' };
  globalThis.history = { state: null, replaceState(state) { this.state = state; } };
  const { workshopPage } = await import('../../src/pages/workshop.js');
  const { rememberVisit, visitBack } = await import('../../src/visit.js');
  for (const from of [undefined, '#route', '#me', '#culture/kejia']) {
    rememberVisit({ from });
    const { hash, label } = visitBack();
    assert.equal(hash, from || '#home');
    assert.ok(workshopPage().includes('data-return="' + hash + '"'));
    assert.ok(workshopPage().includes('data-return-label="' + label + '"'));
  }
});

test('工坊退出保留主站查询参数，只有保存未确认才提醒，取消时留在原处', async () => {
  const { setupWorkshopExit } = await import('../../public/workshop/exit.js');
  const link = new EventTarget();
  const click = () => link.dispatchEvent(new Event('click', { cancelable: true }));
  let syncState = '', prompts = 0, destination, focused = 0;
  const dialog = new EventTarget();
  dialog.showModal = () => { prompts++; };
  link.focus = () => { focused++; };
  const host = {
    frameElement: { dataset: { return: '#explore/heyuan', returnLabel: '返回河源' } },
    parent: { location: { href: 'https://example.test/?map=svg#workshop' } },
    document: { getElementById: () => dialog },
    top: { location: { assign: href => { destination = href; } } },
  };
  setupWorkshopExit(link, () => syncState, host);
  assert.equal(link.href, 'https://example.test/?map=svg#explore/heyuan');
  assert.equal(link.textContent, '← 返回河源');
  assert.ok(click());
  syncState = 'synced';
  assert.ok(click());
  assert.equal(prompts, 0);
  for (syncState of ['saving', 'syncing', 'failed']) {
    assert.equal(click(), false);
    dialog.dispatchEvent(new Event('close'));
    assert.equal(destination, undefined);
  }
  assert.equal(focused, 3);
  assert.equal(prompts, 3);
  assert.equal(click(), false);
  dialog.returnValue = 'accept';
  dialog.dispatchEvent(new Event('close'));
  assert.equal(destination, link.href);
});

import { WorkshopStore } from '../../backend/workshop/store.js';
import { newCloth, advance } from '../../backend/workshop/state.js';
import * as api from '../../src/workshop-api.js';

test('工坊：当前工序与历史分离，挂布持久化后重染、重织不掉章，主动清除才重置', async t=>{
  const db=new WorkshopStore(':memory:');
  t.after(()=>db.close());
  const {session}=db.read(null);
  const install=work=>db.update.run(JSON.stringify(work),session);
  const cloth=newCloth();
  const oldFetch=globalThis.fetch;
  t.after(()=>{globalThis.fetch=oldFetch;});
  globalThis.fetch=async (_,opt)=>Response.json(opt.body?db.change(session,JSON.parse(opt.body)):db.read(session).state);
  assert.equal(typeof api.readWorkshopAchievement,'function');
  const read=api.readWorkshopAchievement;
  assert.equal((await read()).participated,false);
  advance(cloth,'weave','cotton',100); install(cloth);
  assert.equal((await read()).participated,true);
  assert.equal((await read()).completed,false);
  for(let i=1;i<12;i++)advance(cloth,'weave','indigo',100+i);
  advance(cloth,'dip',null,1000);advance(cloth,'lift',null,3000);install(cloth);
  assert.equal((await read()).completed,false);
  const saved=db.change(session,{action:'hang',revision:cloth.revision});
  assert.equal((await read()).completed,true);
  const redo=db.change(session,{action:'reset-dye',revision:saved.revision});
  assert.equal((await read()).completed,true);
  db.change(session,{action:'reweave',revision:redo.revision});
  assert.equal((await read()).completed,true);
  assert.equal(await api.resetWorkshopCloth(),true);
  assert.equal((await read()).completed,false);
  assert.equal((await read()).participated,false);
  install({...cloth,hung:true});
  assert.equal((await read()).completed,true);
  install({...cloth,hung:true,rows:['cotton']});
  assert.equal((await read()).completed,false);
  globalThis.fetch=async()=>Response.json({});
  await assert.rejects(read);
});

import { createApiServer } from '../../backend/server.js';
test('地图和游记只查看已存作品，不发新会话；现有会话能读回实际工序', async t=>{
  const server=createApiServer({workshopDb:':memory:'});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port+'/api/workshop';
  const headers={'X-Workshop-View':'summary'};
  const view=await fetch(url,{headers});
  assert.equal(view.headers.get('set-cookie'),null);
  assert.deepEqual((await view.json()).rows,[]);
  const first=await fetch(url);
  const cookie=first.headers.get('set-cookie').split(';')[0];
  const revision=(await first.json()).revision;
  const changed=await fetch(url,{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify({revision,action:'weave',yarn:'cotton'})});
  assert.equal(changed.status,200);
  const again=await fetch(url,{headers:{...headers,cookie}});
  assert.deepEqual((await again.json()).rows,(await changed.json()).rows);
});

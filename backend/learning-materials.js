import { readFile } from 'node:fs/promises';
import { buildingEvidence } from '../src/learning-context.js';
import { architectureRouteId, architectureStops, places, yinggeRouteId } from '../src/route-links.js';
import { cards, sources } from '../public/workshop/knowledge-cards.js';
import { RECIPES } from '../src/food/data/recipes.js';
import { DISH_INFO } from '../src/food/data/encyclopedia.js';
import { ATLAS_STICKERS, CULTURES } from '../src/atlas/config.js';

// 以课程资料为边界，出处从原条目读取，不采用模型填写的链接。
export async function learningMaterials(seedPath) {
  const { qa, scenes, regions, architecture_reading: reading } = JSON.parse(await readFile(seedPath, 'utf8'));
  const library = new Map();
  for (const area of regions) {
    library.set(area.id, { items: [
      { title: '地区资料 · ' + area.name, text: area.description, url: area.source_url },
    ] });
  }
  for (const [key, culture] of Object.entries(CULTURES)) {
    if (!culture.desc) continue;
    const items = [{ title: '文化图录 · ' + culture.name, text: culture.desc }];
    for (const sticker of ATLAS_STICKERS.filter(item => item.culture === key)) {
      items.push({ title: '地图风物 · ' + sticker.name, text: sticker.name + '。' + sticker.note });
    }
    library.set(key, { items });
  }
  const architecture = architectureStops.map(({ id, title }) => {
    const item = { title: '建筑观察站 · ' + title, text: buildingEvidence[id] };
    library.set(id, { items: [item] });
    return item;
  });
  const street = { title: reading.title, text: reading.story, url: reading.source_url };
  library.get(architectureStops[0].id).items.push(street);
  library.set(architectureRouteId, {
    items: [...architecture, street],
    rubric: '看两站是否各有一个具体构件、是否说清其作用，以及是否比较沿街通行与向内进入的方向。优先追问缺失的一点。',
  });
  const yingge = [];
  for (const scene of scenes) {
    const items = qa.filter(q => q.scene_id === scene.id && q.review_status === 'reviewed')
      .map(q => ({ title: q.source, url: q.source_url, text: q.question + ' ' + q.answer }));
    library.set(scene.id, {
      items,
      rubric: '围绕“' + scene.title + '”，检查笔记中的具体观察能否支持学生的理解。区分教学示意和真实民俗。',
    });
    yingge.push(...items);
  }
  library.set(yinggeRouteId, {
    items: yingge,
    rubric: '检查学生如何用角色、声音或排练中的具体线索解释队伍协作。建议补充一处联系。',
  });
  library.set('workshop', {
    items: cards.map(card => {
      const links = Array.from(card.source.matchAll(/\[(\d+)\]/g), match => sources[match[1]]);
      return { title: '墩头蓝知识卡 · ' + card.source, links, text: card.title + '。' + card.body.join('') };
    }),
  });
  library.set('food-quiz', {
    items: RECIPES.map(dish => {
      const { origin, method, taste } = DISH_INFO[dish.id];
      return { title: '岭南美食百科 · ' + dish.name, text: dish.region + ' · ' + dish.name + '。' + origin + method + taste };
    }),
  });
  const routes = Object.values(places).map(place => place.title + '（' + place.local + '）');
  library.set('home', { items: [
    { title: '文化地图 · 三地探索', text: '点击地图上的地点纸签进入探索。' + routes.join('、') + '。广州可观察骑楼和陈家祠正门厅，潮汕可从角色、声音和排练了解英歌，河源可在墩头蓝工坊体验织布和染色。' },
    ...Object.values(CULTURES).filter(culture => culture.desc)
      .map(culture => ({ title: '文化图录 · ' + culture.name, text: culture.name + '：' + culture.desc })),
  ] });
  return library;
}

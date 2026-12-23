import { architectureRouteId, architectureStops, yinggeRouteId } from './route-links.js';

export const buildingEvidence = {
  'arcade-typical': '先辨认靠街的廊柱，再找后退的店门。沿两家铺面看过去，哪一段路上方一直有楼板？',
  'chen-clan-entrance-hall': '从台阶下往上看，找出两侧石柱之间的开口。再看侧面，山墙的位置与门洞有什么不同？判断走法时请看完整态。',
};

// 页面入口与服务端共用场景标识。资料、评价依据由服务端决定。
export const topics = new Map([
  ['home', ['粤港澳文化地图', '广州、潮汕和河源分别能体验什么？']],
  [architectureRouteId, ['建筑与街巷', '骑楼和正门厅里的行人走向有什么不同？']],
  [architectureStops[0].id, ['恩宁路骑楼', '店铺关门，为什么还能沿街避雨？']],
  [architectureStops[1].id, ['陈家祠正门厅', '怎样从台阶和石柱找到入口？']],
  [yinggeRouteId, ['普宁英歌', '队员靠什么配合动作？']],
  ['scene-cz-yingge-role', ['角色与装备', '英歌槌有什么用途？']],
  ['scene-cz-yingge-team', ['声音与协作', '锣鼓声和队员的动作有什么关系？']],
  ['scene-cz-yingge-legacy', ['排练与传承', '新人怎样跟上队伍的节奏？']],
  ['workshop', ['墩头蓝工坊', '布离开染缸后为什么还会变色？']],
  ['food-quiz', ['岭南食桌', '潮汕鱼饭里有米饭吗？']],
  ['guangfu', ['广府文化', '广式早茶有哪些点心？']],
  ['kejia', ['客家文化', '从围龙屋可以看出怎样的生活方式？']],
  ['chaoshan', ['潮汕文化', '工夫茶怎样体现待客之道？']],
  ...['gz', 'fs', 'cz', 'mz', 'hk', 'mo'].map((code, i) => [
    'region-' + code, [['广州','佛山','潮汕','梅州','香港','澳门'][i], '可以从哪些细节认识这里的文化？'],
  ]),
]);

export function guideTopic([page, id]) {
  if (page === 'home') return page;
  if (page === 'explore') return new Map([
    ['guangzhou', architectureRouteId], ['chaoshan', yinggeRouteId], ['heyuan', 'workshop'],
  ]).get(id);
  if (page === 'topics') return new Map([
    ['architecture', architectureRouteId], ['folk', yinggeRouteId], ['food', 'food-quiz'], ['craft', 'workshop'],
  ]).get(id);
  if (page === 'regions') return 'region-gz';
  if (['route', 'building', 'scene', 'culture', 'region'].includes(page)) return id;
  if (page === 'food-quiz' || page === 'workshop') return page;
}

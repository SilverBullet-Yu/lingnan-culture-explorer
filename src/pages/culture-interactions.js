/* 互动模块按「文化圈 × 主题」归属的纯数据与筛选逻辑。
   猜菜覆盖广府、潮汕、客家三个饮食文化圈；工坊属客家非遗技艺。
   地区页不另挂入口；与页面渲染分离，便于在 Node 环境直接做单元测试。 */
const CULTURE_INTERACTIONS = {
  guangfu: [{ id:'food-quiz', topic:'food', kicker:'互动学习 · 广府灶台', title:'美食合成猜菜', desc:'题库包含广府灶台的早茶与烧腊家常味，挑食材、配组合，60 秒内完成合成。', href:'#food-quiz', label:'进入猜菜' }],
  chaoshan: [{ id:'food-quiz', topic:'food', kicker:'互动学习 · 潮汕灶台', title:'美食合成猜菜', desc:'题库包含潮汕灶台的海鲜与粿条味，挑食材、配组合，60 秒内完成合成。', href:'#food-quiz', label:'进入猜菜' }],
  kejia: [
    { id:'food-quiz', topic:'food', kicker:'互动学习 · 客家灶台', title:'美食合成猜菜', desc:'题库包含客家灶台的山居饮食味，挑食材、配组合，60 秒内完成合成。', href:'#food-quiz', label:'进入猜菜' },
    { id:'workshop', topic:'craft', kicker:'互动学习 · 客家非遗', title:'墩头蓝织染工坊', desc:'从一道纬线开始织布，浸染、晾晒，再搭配纹样做成明信片。', href:'#workshop', label:'进入工坊' },
  ],
};

/* 返回当前文化圈在指定主题下应展示的互动模块；未指定主题或「全部主题」时全部返回。
   未知文化圈、未知主题返回空数组。返回新数组，调用方修改不会污染源数据。 */
export function interactionsFor(cultureKey, topic) {
  const list = CULTURE_INTERACTIONS[cultureKey] || [];
  if (!topic || topic === 'all') return list.slice();
  return list.filter(item => item.topic === topic);
}

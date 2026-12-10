/* 广州建筑观察与旧课深链共用的入口；新站点 ID 不复用旧路线记录。 */
export const guangzhouRegionId = 'region-gz';
/* 不需要三维底图的路由：首页用纸图，工坊与美食合成猜菜是全屏内嵌的独立文档。
   主站与 atlas3d 共用这一份，避免两处各写一张表。 */
export const noAtlas3DRoutes = ['home', 'workshop', 'food-quiz'];
export const regionHash = id => '#region/' + encodeURIComponent(id);
export const guangzhouRegionHash = regionHash(guangzhouRegionId);
export const architectureRouteId = 'route-gz-architecture';
export const architectureRouteHash = '#route/' + architectureRouteId;
export const architectureCompareHash = architectureRouteHash + '/compare';
export const architectureReadingSlug = 'enning-reading';
export const architectureReadingHash = architectureRouteHash + '/' + architectureReadingSlug;
export const retiredSceneId = 'scene-gz-qilou';
export const retiredRouteId = 'route-arcade-market';

export const architectureStops = [
  { id:'arcade-typical', title:'恩宁路 142、140 号骑楼', kind:'街道空间', question:'沿廊观察：左 142 号、右 140 号，柱列和后退的铺面怎样连成连续廊道？', cover:'architecture/arcade-enning-142-140/cover.webp' },
  { id:'chen-clan-entrance-hall', title:'陈家祠正门厅', kind:'单体入口', question:'旋转并拆解模型：区分前檐石柱、屋面和山墙，再看它们如何组织门厅入口。', cover:'architecture/chen-clan-entrance-hall/assembled.png' },
];
export const architectureTitle = '建筑与街巷';
export const buildingHash = id => '#building/' + encodeURIComponent(id);
export const observationId = id => architectureRouteId + ':' + id;
export function routeLearningHash(id){return '#route/' + encodeURIComponent(id);}
export function replacementHash(hash){
  const parts=hash.slice(1).split('/');
  if(parts[0]==='yingge')return routeLearningHash('route-yingge-before');
  if(parts[0]==='scene'&&parts[1]==='scene-gz-street')return architectureReadingHash;
  if((parts[0]==='scene'&&parts[1]==='scene-gz-xiguan')||(parts[0]==='route'&&parts[1]==='route-gz-city-life'))return architectureRouteHash;
  if(parts[0]==='scene'&&parts[1]===retiredSceneId)return architectureRouteHash;
  if(parts[0]==='route'&&parts[1]===retiredRouteId)return parts.length===2?guangzhouRegionHash:architectureRouteHash;
  return hash;
}
const archivedGuangzhouLabels = {
  'route-gz-city-life':'西关生活手记','route-arcade-market':'原广州路线',
  'scene-gz-xiguan':'西关茶楼','scene-gz-street':'恩宁路街区','scene-gz-qilou':'原广州场景',
  'phrase-yue-10':'西关茶楼方言表达','phrase-yue-11':'恩宁路街区方言表达','phrase-yue-09':'原广州方言表达',
  'task-gz-1':'原广州任务','task-gz-2':'西关茶楼任务','task-gz-3':'恩宁路街区任务',
};
export function retiredRecordLabel(id){
  const key=id.startsWith('card:')?id.slice(5):id;
  return Object.hasOwn(archivedGuangzhouLabels,key)?'已归档 · '+archivedGuangzhouLabels[key]:'';
}

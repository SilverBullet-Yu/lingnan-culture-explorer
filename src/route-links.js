/* 广州建筑观察与旧课深链共用的入口；新站点 ID 不复用旧路线记录。 */
export const guangzhouRegionId = 'region-gz';
/* 不需要三维底图的路由：首页用纸图，工坊与美食合成猜菜是全屏内嵌的独立文档。
   主站与 atlas3d 共用这一份，避免两处各写一张表。 */
export const noAtlas3DRoutes = ['home', 'workshop', 'food-quiz', 'explore', 'building', 'scene', 'route', 'region', 'culture', 'regions', 'topics', 'me'];
export const guangzhouExploreHash = '#explore/guangzhou';
export const yinggeRouteId = 'route-yingge-before';
export const yinggeRouteHash = '#route/' + yinggeRouteId;
export const places = {
  [guangzhouExploreHash]: { href:guangzhouExploreHash, code:'440100', city:'广州', label:'广州', tag:'广州', name:'广州', key:'gz', local:'建筑与街巷', title:'广州 · 西关恩宁路' },
  '#explore/chaoshan': { href:'#explore/chaoshan', code:'445200', city:'揭阳', label:'普宁 · 英歌', tag:'潮汕', name:'潮汕', key:'cs', local:'民俗文化', title:'潮汕 · 普宁英歌' },
  '#explore/heyuan': { href:'#explore/heyuan', code:'441600', city:'河源', label:'河源', tag:'河源', name:'河源', key:'hy', local:'非遗技艺', title:'河源 · 和平县墩头村' }
};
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
  { id:'arcade-typical', title:'恩宁路 142、140 号骑楼', kind:'街道空间', question:'下雨时，从左边 142 号走到右边 140 号，哪里能一路遮雨？', cover:'architecture/arcade-enning-142-140/cover.webp' },
  { id:'chen-clan-entrance-hall', title:'陈家祠正门厅', kind:'单体入口', question:'从前场看向正门厅，台阶、石柱和门洞怎样引导人入内？', cover:'architecture/chen-clan-entrance-hall/assembled.png' },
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

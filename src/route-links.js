/* 广州默认进入地区观察；完整学习仍沿用原路线 ID 和记录。 */
export const arcadeRouteId = 'route-arcade-market';
export const arcadeOverviewHash = '#route/' + arcadeRouteId;
export const guangzhouRegionHash = '#region/region-gz';

export function routeLearningHash(id){
  return '#route/' + encodeURIComponent(id) + (id===arcadeRouteId?'/learning':'');
}

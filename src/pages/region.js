/* 地区详情页：与广州地区页共用统一纸页框架（route-paper.js），
   按路线分类卡呈现；未开放地区给实义空态，不伪造入口。 */
import { state, esc, safeUrl, routes, scene } from '../store.js';
import { assetBadge } from '../asset-badges.js';
import { missingPage } from './missing.js';
import { regionPaper } from './route-paper.js';

export function regionPage(id) {
  const r = state.data.regions.find(function (region) { return region.id === id; });
  if (!r) return missingPage('地区');
  const regionRoutes = routes().filter(function (rt) {
    return (rt.scene_ids || []).some(function (sid) { var s = scene(sid); return s && s.region_id === id; });
  });
  const locked = r.status !== 'open' || !regionRoutes.length;
  const proposition = '<strong>核心教育命题</strong><br>'
    + esc(regionRoutes[0] && regionRoutes[0].core_proposition ? regionRoutes[0].core_proposition : r.description);
  return regionPaper({
    kicker: '地区资料 ／ ' + r.name,
    title: r.name + '文化路线',
    proposition: proposition,
    photo: r.cover_image ? {
      image: r.cover_image,
      alt: r.cover_caption || r.name,
      credit: assetBadge(r.cover_image) + esc(r.cover_caption || '') + (r.source_url ? ' · <a href="' + esc(safeUrl(r.source_url)) + '" target="_blank" rel="noopener noreferrer">查看背景资料 ↗</a>' : '')
    } : null,
    routes: locked ? [] : regionRoutes.map(function (rt) {
      const count = (rt.scene_ids || []).filter(function (sid) { var s = scene(sid); return s && s.region_id === id; }).length;
      return {
        kicker: (rt.theme_name || '文化路线') + ' · ' + count + ' 站图文',
        title: rt.name,
        desc: rt.description || '',
        image: rt.cover_image,
        alt: rt.cover_caption || rt.name,
        credit: assetBadge(rt.cover_image) + esc(rt.cover_caption || ''),
        href: '#route/' + rt.id,
        label: '查看图文文化路线',
        primary: true
      };
    }),
    emptyTitle: r.name + '的学习内容暂未开放',
    emptyIntro: '这里可以查看地区简介。想开始学习，请到地区资料选择广州或潮汕。'
  });
}

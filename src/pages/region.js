/* 地区详情页：地区介绍与路线入口；未开放地区只展示简介。 */
import { state, esc, safeUrl, routes } from '../store.js';
import { assetBadge } from '../asset-badges.js';
import { missingPage } from './missing.js';
import { yinggeEntry } from './yingge-entry.js';
import { routeCard } from './route-card.js';
import { paperDetail } from './directory.js';

export function regionPage(id){
  var r=state.data.regions.find(function(region){return region.id===id});if(!r)return missingPage('地区');
  var scenes=state.data.scenes.filter(function(s){return s.region_id===id});
  var regionRoutes=routes().filter(function(rt){
    return (rt.scene_ids||[]).some(function(sid){var s=state.data.scenes.find(function(x){return x.id===sid});return s&&s.region_id===id});
  });
  var locked=r.status!=='open'||!scenes.length;
  /* 首版不加载未开放地区的封面照片（授权未落地，且会随构建一并分发）：与 region-card.js 同口径。 */
  var photo=r.cover_image&&!locked?'<figure class="culture-photo"><img src="'+esc(r.cover_image)+'" alt="'+esc(r.cover_caption||r.name)+'" width="600" height="360"><figcaption>'+assetBadge(r.cover_image)+esc(r.cover_caption)+(r.source_url?' · <a href="'+esc(safeUrl(r.source_url))+'" target="_blank" rel="noopener noreferrer">查看背景资料 ↗</a>':'')+'</figcaption></figure>':'';
  var intro='<div class="'+(photo?'columns':'region-intro')+'"><div><span class="tag">'+esc(r.culture_name)+'</span>'+(locked?' <span class="region-status">未开放</span>':'')+'<h1>'+esc(r.name)+' · 文化探索</h1><p class="muted">'+esc(r.description)+'</p><div class="culture-keywords">'+r.keywords.map(function(word){return '<span>'+esc(word)+'</span>'}).join('')+'</div><a class="btn secondary" href="#home">← 返回文化地图</a></div>'+photo+'</div>';
  var content;
  if(locked){
    content='<div class="region-coming-soon"><span class="tag">内容准备中</span><h2>'+esc(r.name)+'的学习内容暂未开放</h2><p>这里可以查看地区简介。想开始学习，请到地区资料选择广州或潮汕。</p><a class="btn" href="#regions">返回地区资料 →</a></div>';
  }else{
    var czProp=id==='region-cz'?'<div class="card" style="margin:14px 0;border-left:3px solid #913f30"><b>观察问题</b><p style="margin:4px 0 0">表演中的角色、节奏和规矩怎样让队员配合？在图文路线按站寻找线索，完成每站的理解题和文化任务。</p></div>':'';
    content=czProp+'<div class="head"><div><h2>'+(id==='region-cz'?'图文学习主线':'本地区的文化路线')+'</h2><p>按站序阅读图文、练习方言、完成文化任务。</p></div></div>'
      +(regionRoutes.length?'<div class="grid">'+regionRoutes.map(function(rt){
        var count=(rt.scene_ids||[]).filter(function(sid){var s=state.data.scenes.find(function(x){return x.id===sid});return s&&s.region_id===id}).length;
        return routeCard(rt, {regionName:r.name, sceneCount:count});
      }).join('')+'</div>':'<div class="empty">本地区暂无开放路线。</div>')
      +(id==='region-cz'?'<p class="muted">可选拓展，不影响图文路线进度。</p>'+yinggeEntry():'');
  }
  return paperDetail('regions','<section class="region-overview"><p class="regions-kicker">地区资料 ／ '+esc(r.name)+'</p>'+intro+content+'</section>');
}

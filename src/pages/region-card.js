/* 地区卡片：首页、探索地区、文化圈页共用；未开放地区置灰并标「未开放」。 */
import { state, esc, routes } from '../store.js';
export function regionCard(r){
  var scenes=state.data.scenes.filter(function(s){return s.region_id===r.id});
  var count=scenes.length;
  var routeCount=routes().filter(function(rt){return (rt.scene_ids||[]).some(function(id){var s=state.data.scenes.find(function(x){return x.id===id});return s&&s.region_id===r.id})}).length;
  var locked=r.status!=='open'||!count;
  var cover=r.cover_image?'<img class="region-cover-image" src="'+esc(r.cover_image)+'" alt="'+esc(r.cover_caption||r.name)+'" loading="lazy" width="600" height="360">':'<div class="region" style="background:'+esc(r.color)+'" aria-hidden="true">'+esc(r.icon)+'</div>';
  var statusTag=locked?'<span class="region-status">未开放</span>':'';
  var meta=count?('<span>'+routeCount+' 条路线 · '+count+' 个学习场景</span>'):'<span>学习场景准备中</span>';
  var action=locked?'<a href="#region/'+esc(r.id)+'">查看简介 →</a>':'<a href="#region/'+esc(r.id)+'">进入 '+esc(r.name)+' →</a>';
  return '<article class="card region-card'+(locked?' region-locked':'')+'">'+cover+statusTag+'<span class="tag">'+esc(r.culture_name)+'</span><h3>'+esc(r.name)+'</h3><p>'+esc(r.description)+'</p><div class="meta">'+meta+action+'</div></article>';
}

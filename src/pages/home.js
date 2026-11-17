/* 首页：立体地图 + 可交互场景样本 + 图文卡 + 推荐路线 + 地区入口 */
import { state, fav, esc, safeUrl, scene, phraseFor, defaultRoute, routes, isDone } from '../store.js';
import { CULTURES } from '../atlas/config.js';
import { atlasMarkup } from '../atlas/render.js';
import { regionCard } from './region-card.js';
import { playerMarkup } from '../audio/player.js';

/* 照片卡：卡片是 <article>，内部并列「打开详情的链接」与「收藏按钮」两个可操作元素。
   HTML 不允许 <button> 嵌在 <a> 内，并列后链接名只来自图片与文字，按钮单独可聚焦、
   单独接收点击，点收藏不会跳转，也不需要靠 stopPropagation 兜住不合法结构。 */
function photoGallery(){
  return '<section class="photo-journal" aria-labelledby="photo-heading"><div class="head"><div><span class="eyebrow">看见岭南</span><h2 id="photo-heading">文化，在生活里发生</h2><p>从戏台到节俗，看看不同文化的真实片段。</p></div></div><div class="photo-grid">'+['guangfu','kejia','chaoshan'].map(function(key){
    var c=CULTURES[key];var pid='photo:'+key;var on=fav(pid);
    return '<article class="photo-story">'
      +'<a class="photo-story-link" href="#culture/'+key+'">'
      +'<img src="assets/'+c.photo+'" alt="'+esc(c.caption)+'" loading="lazy" width="600" height="380">'
      +'<div><span class="tag">'+esc(c.name)+(c.place?' · '+esc(c.place):'')+'</span><h3>'+esc(c.cardTitle||c.subtitle)+'</h3><p>'+esc(c.caption)+'</p><span class="photo-link">认识'+esc(c.name)+' ↗</span></div>'
      +'</a>'
      +'<button class="fav-chip overlay'+(on?' on':'')+'" data-fav="'+pid+'" data-fav-off="☆ 收藏" data-fav-on="★ 已收藏" aria-pressed="'+on+'" aria-label="收藏图文卡：'+esc(c.name)+'">'+(on?'★ 已收藏':'☆ 收藏')+'</button>'
      +'</article>';
  }).join('')+'</div></section>';
}

function sampleSection(){
  var r=defaultRoute();if(!r||!r.scene_ids||!r.scene_ids.length)return '';
  var s=scene(r.scene_ids[0]);if(!s)return '';
  var p=phraseFor(s.phrase_id);if(!p)return '';
  var cid='card:'+s.id;
  var img=s.cover_image?'<img src="'+esc(s.cover_image)+'" alt="'+esc(s.cover_caption||s.title)+'" width="1160" height="600" loading="lazy">':'';
  var cap=s.cover_caption?'<figcaption>'+esc(s.cover_caption)+(s.source_url?' · <a href="'+esc(safeUrl(s.source_url))+'" target="_blank" rel="noopener noreferrer">查看来源 ↗</a>':'')+'</figcaption>':'';
  return '<section class="home-sample" aria-labelledby="sample-heading"><div class="home-sample-media">'+img+'<button class="fav-chip overlay'+(fav(cid)?' on':'')+'" data-fav="'+esc(cid)+'" data-fav-off="☆ 收藏图文卡" data-fav-on="★ 已收藏图文卡" aria-pressed="'+fav(cid)+'" aria-label="收藏图文卡：'+esc(s.title)+'">'+(fav(cid)?'★ 已收藏图文卡':'☆ 收藏图文卡')+'</button>'+cap+'</div><div class="home-sample-body"><span class="tag">先试一个场景</span><h2 id="sample-heading">'+esc(s.title)+'</h2><p>'+esc(s.narrative.story)+'</p><div class="sample-phrase"><b>'+esc(p.text)+'</b><span>'+esc(p.meaning_zh)+'</span><small>'+esc(p.reading)+'</small></div>'+playerMarkup(p.audio_url,'方言示范 · '+p.text,p.audio_url?(p.audio_label||'合成语音 · 非真人录音'):(p.audio_note||'音频待提供'),false,'phrase')+'<details class="sample-details"><summary>展开方言表达卡</summary><div class="facts" style="grid-template-columns:1fr 1fr"><div class="fact"><b>原文</b>'+esc(p.text)+'</div><div class="fact"><b>读音</b>'+esc(p.reading)+'</div><div class="fact"><b>普通话释义</b>'+esc(p.meaning_zh)+'</div><div class="fact"><b>英文释义</b>'+esc(p.meaning_en)+'</div><div class="fact"><b>说话人</b>'+esc(p.speaker)+'</div><div class="fact"><b>使用对象</b>'+esc(p.audience)+'</div><div class="fact"><b>使用场合</b>'+esc(p.occasion)+'</div><div class="fact"><b>来源地区</b>'+esc(p.source_region)+'</div></div></details><div class="actions"><a class="btn" href="#scene/'+esc(s.id)+'">进入完整场景 →</a><a class="btn secondary" href="#route/'+esc(r.id)+'">查看这条路线</a></div></div></section>';
}

function routeSection(){
  var list=routes();if(!list.length)return '';
  /* 摘要按路线数据实时生成，避免路线内容收敛后文案再次过期 */
  var intro=list.map(function(r){return '「'+esc(r.name)+'」'+esc(r.description)}).join(' ');
  return '<section class="map-selection route-recommend"><div><span class="tag">推荐路线</span><h2>两条路线，从街巷走进岭南</h2><p>'+intro+'</p></div><a class="btn secondary" href="#route">查看全部路线</a></section><div class="grid">'+list.map(function(r){
    var total=(r.scene_ids||[]).length;var done=(r.scene_ids||[]).filter(isDone).length;var pct=total?Math.round(done/total*100):0;
    return '<a class="card route-card" href="#route/'+esc(r.id)+'">'+(r.cover_image?'<img class="region-cover-image" src="'+esc(r.cover_image)+'" alt="'+esc(r.cover_caption||r.name)+'" loading="lazy" width="600" height="360">':'')+'<span class="tag">'+esc(r.theme_name||'文化路线')+'</span><h3>'+esc(r.name)+'</h3><p>'+esc(r.description||'')+'</p><div class="meta"><span>'+total+' 个场景 · 约 '+esc(r.estimated_minutes||30)+' 分钟</span><span>'+done+'/'+total+'</span></div><div class="bar"><i style="width:'+pct+'%"></i></div></a>'
  }).join('')+'</div>';
}

export function home(){return atlasMarkup()+sampleSection()+routeSection()+photoGallery()+'<section><div class="head"><div><h2>从一座城开始</h2><p>走进广东的街巷与节庆，也看看香港和澳门的城市文化。</p></div><a class="btn secondary" href="#regions">查看全部地区</a></div><div class="grid">'+state.data.regions.map(regionCard).join('')+'</div></section>'}

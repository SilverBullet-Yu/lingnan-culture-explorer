/* 首页：立体地图 + 可交互场景样本 + 图文卡 + 推荐路线 + 地区入口 */
import { state, fav, esc, safeUrl, scene, phraseFor, defaultRoute, routes, isDone } from '../store.js';
import { assetBadge } from '../asset-badges.js';
import { CULTURES } from '../atlas/config.js';
import { atlasMarkup } from '../atlas/render.js';
import { regionCard } from './region-card.js';
import { playerMarkup } from '../audio/player.js';

/* 照片卡：卡片是 <article>，内部并列「打开详情的链接」与「收藏按钮」两个可操作元素。
   HTML 不允许 <button> 嵌在 <a> 内，并列后链接名只来自图片与文字，按钮单独可聚焦、
   单独接收点击，点收藏不会跳转，也不需要靠 stopPropagation 兜住不合法结构。 */
function photoGallery(){
  return '<section class="photo-journal" aria-labelledby="photo-heading"><div class="head"><div><span class="eyebrow">看见岭南</span><h2 id="photo-heading">文化，在生活里发生</h2><p>从一件戏服、一只麒麟头和一张供桌，认识三种文化。</p></div></div><div class="photo-grid">'+['guangfu','kejia','chaoshan'].map(function(key){
    var c=CULTURES[key];var pid='photo:'+key;var on=fav(pid);
    return '<article class="photo-story">'
      +'<a class="photo-story-link" href="#culture/'+key+'">'
      +'<img src="assets/'+c.photo+'" alt="'+esc(c.caption)+'" loading="lazy" width="600" height="380">'
      +'<div>'+assetBadge(c.photo)+'<span class="tag">'+esc(c.name)+(c.place?' · '+esc(c.place):'')+'</span><h3>'+esc(c.cardTitle||c.subtitle)+'</h3><p>'+esc(c.caption)+'</p><span class="photo-link">认识'+esc(c.name)+' ↗</span></div>'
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
  var cap=s.cover_caption?'<figcaption>'+assetBadge(s.cover_image)+esc(s.cover_caption)+(s.source_url?' · <a href="'+esc(safeUrl(s.source_url))+'" target="_blank" rel="noopener noreferrer">文化资料 ↗</a>':'')+'</figcaption>':'';
  return '<section class="home-sample" aria-labelledby="sample-heading"><div class="home-sample-media">'+img+'<button class="fav-chip overlay'+(fav(cid)?' on':'')+'" data-fav="'+esc(cid)+'" data-fav-off="☆ 收藏图文卡" data-fav-on="★ 已收藏图文卡" aria-pressed="'+fav(cid)+'" aria-label="收藏图文卡：'+esc(s.title)+'">'+(fav(cid)?'★ 已收藏图文卡':'☆ 收藏图文卡')+'</button>'+cap+'</div><div class="home-sample-body"><span class="tag">先试一个场景</span><h2 id="sample-heading">'+esc(s.title)+'</h2><p>'+esc(s.narrative.story)+'</p><div class="sample-phrase"><b>'+esc(p.text)+'</b><span>'+esc(p.meaning_zh)+'</span><small>'+esc(p.reading)+'</small></div>'+playerMarkup(p.audio_url,'方言示范 · '+p.text,p.audio_url?(p.audio_label||'合成语音 · 非真人录音'):(p.audio_note||'音频待提供'),false,'phrase')+'<details class="sample-details"><summary>展开方言表达卡</summary><div class="facts" style="grid-template-columns:1fr 1fr"><div class="fact"><b>原文</b>'+esc(p.text)+'</div><div class="fact"><b>读音</b>'+esc(p.reading)+'</div><div class="fact"><b>普通话释义</b>'+esc(p.meaning_zh)+'</div><div class="fact"><b>英文释义</b>'+esc(p.meaning_en)+'</div><div class="fact"><b>说话人</b>'+esc(p.speaker)+'</div><div class="fact"><b>使用对象</b>'+esc(p.audience)+'</div><div class="fact"><b>使用场合</b>'+esc(p.occasion)+'</div><div class="fact"><b>来源地区</b>'+esc(p.source_region)+'</div></div></details><div class="actions"><a class="btn" href="#scene/'+esc(s.id)+'">进入完整场景 →</a><a class="btn secondary" href="#route/'+esc(r.id)+'">查看这条路线</a></div></div></section>';
}

function routeSection(){
  var list=routes();if(!list.length)return '';
  /* 摘要按路线数据实时生成，避免路线内容收敛后文案再次过期 */
  var intro=list.map(function(r){return '「'+esc(r.name)+'」'+esc(r.description)}).join(' ');
  return '<section class="map-selection route-recommend"><div><span class="tag">推荐路线</span><h2>两条路线，从街巷走进岭南</h2><p>'+intro+'</p></div><a class="btn secondary" href="#route">查看全部路线</a></section><div class="grid">'+list.map(function(r){
    var total=(r.scene_ids||[]).length;var done=(r.scene_ids||[]).filter(isDone).length;var pct=total?Math.round(done/total*100):0;
    return '<a class="card route-card" href="#route/'+esc(r.id)+'">'+(r.cover_image?'<img class="region-cover-image" src="'+esc(r.cover_image)+'" alt="'+esc(r.cover_caption||r.name)+'" loading="lazy" width="600" height="360">'+assetBadge(r.cover_image):'')+'<span class="tag">'+esc(r.theme_name||'文化路线')+'</span><h3>'+esc(r.name)+'</h3><p>'+esc(r.description||'')+'</p><div class="meta"><span>'+total+' 个场景 · 约 '+esc(r.estimated_minutes||30)+' 分钟</span><span>'+done+'/'+total+'</span></div><div class="bar"><i style="width:'+pct+'%"></i></div></a>'
  }).join('')+'</div>';
}

/* 地图手记：原生单选负责预览，路线链接负责导航；不写学习记录。 */
const stations = [
  {key:'gz', name:'广州骑楼', label:'广州｜骑楼', route:'route-arcade-market', caption:'骑楼廊下 · 结构示意', question:'不进店，行人为什么也能从楼下走过？'},
  {key:'pn', name:'普宁英歌', label:'普宁｜英歌', route:'route-yingge-before', caption:'鼓与双槌 · 静物观察', question:'找一找：两支木槌放在鼓的哪一边？'}
];
function stationArt(key){
  if(key==='pn')return '<img class="nb-station-art" src="yingge/assets/yingge-hero.svg" width="1440" height="900" alt="两支短木槌并排放在布面上，右后方是一面鼓">';
  return '<img class="nb-station-art" src="assets/gz-arcade.webp" width="1920" height="1200" alt="原创骑楼廊下示意：近处临街柱、退后的木铺门及其间的石板路">';
}
function bookPreview(s,i){
  const r=routes().find(r=>r.id===s.route); if(!r)return '';
  const done=r.scene_ids.filter(isDone).length;
  return '<section class="nb-preview nb-'+s.key+'"><div class="nb-kicker"><b>0'+(i+1)+'　／　'+s.name+'</b><small>'+s.caption+'</small></div>'+stationArt(s.key)+'<h2>'+s.question+'</h2><a class="btn nb-enter" aria-label="进入'+s.name+'" href="#route/'+esc(r.id)+'">进入'+s.name+' <span aria-hidden="true">→</span></a><footer>0'+(i+1)+'　／　观察'+(done?'　·　已完成 '+done+'/'+r.scene_ids.length:'')+'</footer></section>';
}
function notebook(){
  return '<section class="nb-spread" aria-label="岭南游纪地图手记"><div class="nb-leaf"><small>田野手记　 ───</small><div class="nb-title" role="heading" aria-level="1">岭南游纪</div><p id="nb-question">今天想去哪一站？</p><div class="nb-map" role="radiogroup" aria-labelledby="nb-question"><img src="assets/home-provincial-map.svg" alt="广东选站地图"><span aria-hidden="true" class="nb-north">北 ↑</span>'+stations.map((s,i)=>'<label class="nb-pin nb-pin-'+s.key+'"><input type="radio" name="notebook-station" value="'+s.key+'"'+(!i?' checked':'')+'>'+s.label+'</label>').join('')+'</div><footer>01–02　／　广东选题地图</footer></div><div class="nb-right">'+stations.map(bookPreview).join('')+'</div></section><div class="nb-other"><span>换一种逛法</span><button type="button" data-notebook-map>按地图探索 →</button><a href="#topics">浏览文化资料 →</a><a href="#me">我的记录 →</a></div>';
}
document.addEventListener('click', e=>{if(!e.target.closest('[data-notebook-map]'))return;const title=document.getElementById('atlas-heading');if(title){title.tabIndex=-1;title.focus();title.scrollIntoView({block:'start'});}});
function home(){return notebook()+'<div class="home-secondary">'+atlasMarkup()+sampleSection()+photoGallery()+'<section><div class="head"><div><h2>从一座城开始</h2><p>走进广东的街巷与节庆，也看看香港和澳门的城市文化。</p></div><a class="btn secondary" href="#regions">查看全部地区</a></div><div class="grid">'+state.data.regions.map(regionCard).join('')+'</div></section></div>'}
export { home };

/* 文化圈页：广府/客家/潮汕的介绍、主题筛选与相关地区 */
import { state, fav, esc, safeUrl } from '../store.js';
import { CULTURES, TOPICS, TOPIC_ORDER, SCENE_TOPICS } from '../atlas/config.js';
import { missingPage } from './missing.js';
import { interactionsFor } from './culture-interactions.js';
import { folioArt } from '../folio-art.js';

const localArt={guangfu:folioArt.gz,chaoshan:folioArt.cs,kejia:folioArt.hy};
function interactionCard(item, art){
  const sketch=item.id==='workshop'?art.scene:art.dish;
  return '<article class="card" data-interaction="'+esc(item.id)+'"><img class="guide-sketch" src="'+sketch+'" alt="" loading="lazy"><span class="tag">'+esc(item.kicker)+'</span><h3>'+esc(item.title)+'</h3><p>'+esc(item.desc)+'</p><div class="meta"><a href="'+esc(item.href)+'">'+esc(item.label)+' →</a></div></article>';
}

// 图录与地区共用实拍和地点说明。
function culturePhoto(c, pid) {
  const region = state.data.regions.find(r => r.id === c.photoRegion);
  const saved = fav(pid);
  const off = '&#9734; 收藏图片';
  const on = '&#9733; 已收藏';
  return `<figure class="culture-photo">
    <img src="${esc(region.cover_image)}" alt="${esc(c.photoAlt)}" width="1600" height="788">
    <figcaption>
      <div>${esc(region.cover_caption)}</div>
      <div class="culture-actions">
        <a href="${esc(safeUrl(c.source))}" target="_blank" rel="noopener noreferrer">文化资料 · ${esc(c.sourceTopic)} &#8599;</a>
        <button class="fav-chip${saved ? ' on' : ''}" data-fav="${pid}" data-fav-off="${off}" data-fav-on="${on}" aria-pressed="${saved}">${saved ? on : off}</button>
      </div>
    </figcaption>
  </figure>`;
}

export function culturePage(key){
  var c=CULTURES[key];if(!Object.hasOwn(CULTURES,key)||key==='other')return missingPage('文化圈');
  if(state.atlas.culture!==key){state.atlas.culture=key;state.atlas.topic='all'}
  var topic=state.atlas.topic;
  function topicOf(s){return s.topic||SCENE_TOPICS[s.id]||'other'}
  var matches=state.data.scenes.filter(function(s){return c.regions.includes(s.region_id)&&(topic==='all'||topicOf(s)===topic)});
  var pid='photo:'+key;
  /* 互动模块只随「地方饮食／非遗技艺」主题出现；「全部主题」下全部展示。 */
  var interactions=interactionsFor(key,topic);
  var interactionBlock=interactions.length?'<div class="head"><div><h2>互动学习</h2><p>在文化圈的饮食与技艺主题里动手体验。</p></div></div><div class="grid">'+interactions.map(item=>interactionCard(item,localArt[key])).join('')+'</div>':'';
  /* 空态文案与互动块是否出现保持一致：没有互动块时不再指向不存在的下方内容。 */
  var emptyText=topic==='all'
    ?(key==='kejia'?'客家文化暂无图文学习场景，可在下方互动学习中体验客家饮食与非遗技艺。':'当前文化圈暂无图文学习场景，可在下方互动学习中体验。')
    :interactions.length
      ?'该主题暂无图文学习场景，可在下方互动学习中体验。'
      :key==='kejia'
        ?'客家文化暂无图文学习场景。可先查看上方的图文介绍，或切换「地方饮食」「非遗技艺」体验互动学习。'
        :'这个主题暂无学习场景，请选上方其他主题。';
  return '<section class="culture-overview" style="--accent:'+c.color+'"><p class="regions-kicker">文化地图 ／ '+esc(c.name)+'</p><div class="columns"><div><span class="tag">'+esc(c.name)+'</span><h2>'+esc(c.subtitle)+'</h2><p class="muted">'+esc(c.desc)+'</p><div class="culture-keywords">'+c.keywords.map(function(w){return '<span>'+esc(w)+'</span>'}).join('')+'</div>'+'</div>'+culturePhoto(c,pid)+'</div>'+'<div class="head"><div><h2>按主题找场景</h2><p>选择主题，再打开对应的学习场景。</p></div></div><div class="culture-topic-row" role="group" aria-label="场景主题">'+['all'].concat(TOPIC_ORDER.filter(t=>interactionsFor(key,t).length || state.data.scenes.some(item=>c.regions.includes(item.region_id) && topicOf(item)===t))).map(function(t){return '<button data-culture-topic="'+t+'" aria-pressed="'+(t===topic)+'">'+esc(TOPICS[t])+'</button>'}).join('')+'</div>'+ (matches.length?'<div class="grid">'+matches.map(function(s){var r=state.data.regions.find(function(r){return r.id===s.region_id});return '<article class="card"><span class="tag">'+esc(r?r.name:'')+' · '+esc(TOPICS[topicOf(s)]||'')+'</span><h3>'+esc(s.title)+'</h3><p>阅读场景图文、练习地方表达，再完成任务。</p><div class="meta"><a href="#scene/'+esc(s.id)+'">进入学习场景 →</a></div></article>'}).join('')+'</div>':'<div class="culture-empty">'+emptyText+'</div>')+interactionBlock+'</section>';
}

/* 主题详情：索引页（#topics）由 h5-sections.js 承接观察选题与七类主题目录，
   本文件只负责 #topics/:key 的主题详情。 */
import { state, esc, routeForScene, region } from '../store.js';
import { assetBadge } from '../asset-badges.js';
import { TOPICS, SCENE_TOPICS } from '../atlas/config.js';
import { missingPage } from './missing.js';
import {architectureRouteHash,architectureStops} from '../route-links.js';

export function hallPlate(){
  const photo={ image: 'architecture/chen-clan-entrance-hall/route-daylight.webp', alt: '陈家祠首进正门厅日间实拍', credit: '<a href="https://commons.wikimedia.org/wiki/File:Chen_Clan_Ancestral_Hall_2025.06_02.jpg" target="_blank" rel="noopener noreferrer">Shujianyang 摄</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · 缩放压缩，未裁切' };
  return '<figure class="regions-photo"><img src="'+esc(photo.image)+'" alt="'+esc(photo.alt)+'"><figcaption>'+esc(photo.alt)+' · '+photo.credit+'</figcaption></figure>';
}

function topicOf(s){return s.topic||SCENE_TOPICS[s.id]||'other'}
function scenesOf(key){return state.data.scenes.filter(function(s){return topicOf(s)===key})}
function sceneCard(s){
  var rg=region(s.region_id);var rt=routeForScene(s.id);
  return '<a class="card topic-scene" href="#scene/'+esc(s.id)+'">'+(s.cover_image?'<figure><img class="region-cover-image" src="'+esc(s.cover_image)+'" alt="'+esc(s.cover_caption||s.title)+'" loading="lazy" width="600" height="360"><figcaption>'+assetBadge(s.cover_image)+esc(s.cover_caption||'')+'</figcaption></figure>':'')+'<span class="tag">'+esc(rg?rg.name:'')+(rt?' · '+esc(rt.name):'')+'</span><h3>'+esc(s.title)+'</h3><p>'+esc(s.narrative&&s.narrative.story?s.narrative.story.slice(0,72)+'…':'')+'</p><div class="meta"><span>进入场景 →</span></div></a>';
}
function topicDetail(key){
  if(!Object.hasOwn(TOPICS,key)||key==='all')return missingPage('主题');
  var list=scenesOf(key);
  const modelRoute=key==='architecture'?'<article class="card topic-scene">'+hallPlate()+'<a href="'+architectureRouteHash+'"><span class="tag">广州 · 两站 3D</span><h3>建筑与街巷</h3><p>对照'+esc(architectureStops[0].title)+'和陈家祠正门厅。</p><div class="meta">查看建筑文化路线 →</div></a></article>':'';
  const detail=modelRoute?'转动两座 3D 教学模型，比较沿街廊道和正门厅如何组织通行。':list.length?'可直接打开下方场景，不必先进入整条路线。':'该主题暂无路线。';
  return '<div class="regions-note-head"><b>文化主题</b></div><h2>'+esc(TOPICS[key])+'</h2>'
    +(list.length||modelRoute?'<p>'+detail+'</p><div class="topic-plates">'+modelRoute+list.map(sceneCard).join('')+'</div>':'<p class="regions-hint">这个主题暂无资料。请在左页选择已开放的主题。</p>');
}
export function topicsPage(key){return topicDetail(key)}

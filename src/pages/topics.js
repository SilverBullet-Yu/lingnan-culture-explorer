/* 主题详情：索引页（#topics）由 h5-sections.js 承接观察选题与七类主题目录，
   本文件只负责 #topics/:key 的主题详情。 */
import { paperDetail } from './directory.js';
import { state, esc, routeForScene, region } from '../store.js';
import { assetBadge } from '../asset-badges.js';
import { TOPICS, SCENE_TOPICS } from '../atlas/config.js';
import { missingPage } from './missing.js';
import {architectureRouteHash,architectureStops} from '../route-links.js';

function topicOf(s){return s.topic||SCENE_TOPICS[s.id]||'other'}
function scenesOf(key){return state.data.scenes.filter(function(s){return topicOf(s)===key})}
function sceneCard(s){
  var rg=region(s.region_id);var rt=routeForScene(s.id);
  return '<a class="card topic-scene" href="#scene/'+esc(s.id)+'">'+(s.cover_image?'<img class="region-cover-image" src="'+esc(s.cover_image)+'" alt="'+esc(s.cover_caption||s.title)+'" loading="lazy" width="600" height="360">'+assetBadge(s.cover_image):'')+'<span class="tag">'+esc(rg?rg.name:'')+(rt?' · '+esc(rt.name):'')+'</span><h3>'+esc(s.title)+'</h3><p>'+esc(s.narrative&&s.narrative.story?s.narrative.story.slice(0,72)+'…':'')+'</p><div class="meta"><span>进入场景 →</span></div></a>';
}
function topicDetail(key){
  if(!TOPICS[key]||key==='all')return missingPage('主题');
  var list=scenesOf(key);
  const modelRoute=key==='architecture'?'<a class="card topic-scene" href="'+architectureRouteHash+'"><img class="region-cover-image" src="'+architectureStops[1].cover+'" alt="陈家祠正门厅教学模型"><span class="tag">广州 · 两站 3D</span><h3>建筑与街巷</h3><p>对照'+esc(architectureStops[0].title)+'和陈家祠正门厅。</p><div class="meta">查看建筑文化路线 →</div></a>':'';
  const detail=modelRoute?'转动两座 3D 教学模型，比较沿街廊道和正门厅如何组织通行。':list.length?'可直接打开下方场景，不必先进入整条路线。':'该主题暂无路线。';
  return paperDetail('topics','<div class="head"><div><p class="regions-kicker">主题索引</p><h1>'+esc(TOPICS[key])+'</h1><p>'+detail+'</p></div></div>'
    +(list.length||modelRoute?'<div class="grid">'+modelRoute+list.map(sceneCard).join('')+'</div>':'<div class="empty"><h2>该主题暂无路线</h2><p>返回主题索引选择其他主题，或打开地区资料按地点查找。</p><a class="btn" href="#topics">换一个主题</a> <a class="btn secondary" href="#regions">按地区浏览</a></div>'));
}
export function topicsPage(key){return topicDetail(key)}

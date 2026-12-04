import { journalHeading } from './journal-shell.js';
import { paperDetail } from './directory.js';
/* 主题索引：七类主题与地区索引等价的入口；暂无路线的主题显示明确空态。 */
import { state, esc, routeForScene, region } from '../store.js';
import { assetBadge } from '../asset-badges.js';
import { TOPICS, TOPIC_ORDER, SCENE_TOPICS } from '../atlas/config.js';
import { missingPage } from './missing.js';
import {architectureRouteHash,architectureStops} from '../route-links.js';

function topicOf(s){return s.topic||SCENE_TOPICS[s.id]||'other'}
function scenesOf(key){return state.data.scenes.filter(function(s){return topicOf(s)===key})}
function sceneCard(s){
  var rg=region(s.region_id);var rt=routeForScene(s.id);
  return '<a class="card topic-scene" href="#scene/'+esc(s.id)+'">'+(s.cover_image?'<img class="region-cover-image" src="'+esc(s.cover_image)+'" alt="'+esc(s.cover_caption||s.title)+'" loading="lazy" width="600" height="360">'+assetBadge(s.cover_image):'')+'<span class="tag">'+esc(rg?rg.name:'')+(rt?' · '+esc(rt.name):'')+'</span><h3>'+esc(s.title)+'</h3><p>'+esc(s.narrative&&s.narrative.story?s.narrative.story.slice(0,72)+'…':'')+'</p><div class="meta"><span>进入场景 →</span></div></a>';
}
function topicIndex(){
  var cards=TOPIC_ORDER.map(function(key){
    var count=scenesOf(key).length;
    return '<a class="card topic-card'+(count?'':' topic-card-empty')+'" href="#topics/'+esc(key)+'"><span class="tag">'+ (count?count+' 个场景':'暂无路线') +'</span><h3>'+esc(TOPICS[key])+'</h3><p>'+(count?'打开场景，看看有哪些可观察的生活细节。':'本主题还没有可学习的场景。')+'</p><div class="meta"><span>'+(count?'查看场景 →':'查看主题 →')+'</span></div></a>'
  }).join('');
  return '<div class="crumb"><a href="#home">文化地图</a> / 主题索引</div><div class="head"><div><span class="tag">按主题浏览</span><h1>主题索引</h1><p>选一个主题查看场景。还没有场景的主题也保留在索引里。</p></div><a class="btn secondary" href="#regions">按地区浏览</a></div><div class="grid cols3">'+cards+'</div><p class="muted" style="margin-top:18px">当前已开放内容主要集中在建筑与民俗；饮食、自然景观、方言与地方词语、非遗技艺、历史人物与故事的主题场景仍在筹备中。</p>';
}
function topicDetail(key){
  if(!TOPICS[key]||key==='all')return missingPage('主题');
  var list=scenesOf(key);
  const modelRoute=key==='architecture'?'<a class="card topic-scene" href="'+architectureRouteHash+'"><img class="region-cover-image" src="'+architectureStops[1].cover+'" alt="陈家祠正门厅教学模型"><span class="tag">广州 · 两站 3D</span><h3>建筑与街巷</h3><p>对照'+esc(architectureStops[0].title)+'和陈家祠正门厅。</p><div class="meta">查看建筑文化路线 →</div></a>':'';
  const detail=modelRoute?'转动两座 3D 教学模型，比较沿街廊道和正门厅如何组织通行。':list.length?'可直接打开下方场景，不必先进入整条路线。':'该主题暂无路线。';
  return paperDetail('topics','<div class="head"><div><p class="regions-kicker">主题索引</p><h1>'+esc(TOPICS[key])+'</h1><p>'+detail+'</p></div></div>'
    +(list.length||modelRoute?'<div class="grid">'+modelRoute+list.map(sceneCard).join('')+'</div>':'<div class="empty"><h2>该主题暂无路线</h2><p>返回主题索引选择其他主题，或打开地区资料按地点查找。</p><a class="btn" href="#topics">换一个主题</a> <a class="btn secondary" href="#regions">按地区浏览</a></div>'));
}
function journalIndex(){
  const groups=TOPIC_ORDER.map(key=>({key,list:scenesOf(key)})),open=groups.filter(g=>g.list.length);
  const strips=open.map(({key,list})=>{
    const route=routeForScene(list[0].id),area=region(list[0].region_id),img=route?.cover_image||list[0].cover_image;
    const rows=list.map((s,i)=>{const [title,...sub]=s.title.split('：');return '<a class="scene" href="#scene/'+esc(s.id)+'"><span class="idx">'+String(i+1).padStart(2,'0')+'</span><strong>'+esc(title)+'</strong><span class="subtitle">'+esc(sub.join('：'))+'</span><span aria-hidden="true">↗</span></a>'}).join('');
    return '<article class="strip"><figure><img src="'+esc(img)+'" alt="'+esc(route?.cover_caption||list[0].cover_caption||list[0].title)+'"></figure><div class="subject"><small>'+esc(area?.name||'')+' · '+esc(area?.culture_name||'')+'</small><h2><a href="#topics/'+esc(key)+'">'+esc(TOPICS[key])+'</a></h2><p>'+esc(route?.name||'')+' · '+list.length+' 个场景</p></div><div class="sceneList">'+rows+'</div></article>';
  }).join('');
  return journalHeading('主题索引','按主题找场景','选一个场景，直接进入学习。')+'<div class="tagrow"><span>开放学习</span><small>'+open.length+' 个主题　/　'+open.reduce((n,g)=>n+g.list.length,0)+' 个场景</small></div>'+strips+'<div class="reserved"><b>筹备中的主题</b>'+groups.filter(g=>!g.list.length).map(g=>'<a href="#topics/'+esc(g.key)+'">'+esc(TOPICS[g.key])+'</a>').join('')+'</div>';
}
export function topicsPage(key,desktop=false){return key?topicDetail(key):desktop?journalIndex():topicIndex()}

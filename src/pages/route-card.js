/* 路线卡共用内容来源；首页提供简览，地区和路线列表保留各自元数据。 */
import { state, isDone, esc } from '../store.js';
import { assetBadge } from '../asset-badges.js';

/* 路线任务与场景分开计数：完成度按「场景 + 任务」合并，避免只完成场景就显示 100% */
function taskStat(r){
  var list=(state.data&&Array.isArray(state.data.tasks))?state.data.tasks.filter(function(t){return t&&t.route_id===r.id}):[];
  var submitted=list.filter(function(t){var v=state.results[t.id];return v&&typeof v==='object'}).length;
  return {total:list.length,submitted:submitted};
}
/* 学习中：场景已确认部分步骤（图文 / 理解动作 / 声音）但尚未完成，不应再报「未开始」 */
function learningScene(ids){
  return ids.some(function(id){
    if(isDone(id))return false;
    var s=state.sceneSteps[id];
    if(!s||typeof s!=='object')return false;
    return !!(s.read||s.interaction||s.audio||s.fallback);
  });
}

export function routeCard(r, {index, regionName, sceneCount, href='#route/'+r.id}={}){
  var ids=Array.isArray(r.scene_ids)?r.scene_ids:[];
  var total=ids.length;
  var task=taskStat(r);
  var taskText=task.total?' · '+task.total+' 道任务':'';
  var minutes='约 '+esc(r.estimated_minutes||30)+' 分钟';
  href=esc(href);
  var title='<h3>'+esc(r.name)+'</h3>';
  var theme=esc(r.theme_name||'文化路线');
  if(index!==undefined){
    return '<a class="card route-card route-card-compact" href="'+href+'"><span class="route-card-index" aria-hidden="true">'+String(index).padStart(2,'0')+'</span><div>'+title+'<p>'+theme+' · '+total+' 个场景'+taskText+'</p></div><span class="route-card-time">'+minutes+' <span aria-hidden="true">→</span></span></a>';
  }
  var cover=r.cover_image?'<img class="region-cover-image" src="'+esc(r.cover_image)+'" alt="'+esc(r.cover_caption||r.name)+'" loading="lazy" width="600" height="360">'+assetBadge(r.cover_image):'';
  var left,right,progress='';
  if(regionName!==undefined){
    left=sceneCount+' 个'+esc(regionName)+'场景'+taskText+' · '+minutes;
    right='进入路线 →';
  }else{
    var done=ids.filter(isDone).length;
    var status=state.routeDone[r.id]?'已完成':done?'进行中':(learningScene(ids)?'学习中':'未开始');
    left=total+' 个场景'+taskText+' · '+minutes;
    right='场景 '+done+'/'+total+' · 任务 '+task.submitted+'/'+task.total+' · '+status;
    var denom=total+task.total;
    var pct=denom?Math.round((done+task.submitted)/denom*100):0;
    progress='<div class="bar"><i data-route-card-pct style="width:'+pct+'%"></i></div>';
  }
  return '<a class="card route-card" data-route-card="'+esc(r.id)+'" href="'+href+'">'+cover+'<span class="tag">'+theme+'</span>'+title+'<p>'+esc(r.description||'')+'</p><div class="meta"><span>'+left+'</span><span>'+right+'</span></div>'+progress+'</a>';
}

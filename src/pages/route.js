/* 路线页：路线列表与单条路线详情（进度、场景时间线、任务入口与路线笔记） */
import { state, isDone, scene, region, taskFor, fmtDate, fav, esc, TASK_TYPES, routes, routeById } from '../store.js';
import { routeCard } from './route-card.js';
import { missingPage } from './missing.js';
import { assetBadge } from '../asset-badges.js';
import { arcadeRouteId, guangzhouRegionHash } from '../route-links.js';
import '../styles/journal-routes.css';

function routeList(){
  var list=routes();
  var doneCount=list.filter(function(r){return state.routeDone[r.id]}).length;
  return '<div class="crumb"><a href="#home">文化地图</a> / 文化路线</div><div class="head"><div><span class="tag">按路线探索</span><h1>文化路线</h1><p>先比较主题、时长、场景与任务数量，再选一条开始；学习进度保存在本机浏览器。</p></div><a class="btn secondary" href="#topics">按主题浏览</a></div>'
    +(list.length?'<div class="grid route-grid">'+list.map(function(r){return routeCard(r)}).join('')+'</div>':'<div class="empty">路线正在筹备中，请稍后再来。</div>')
    +'<div class="card" style="margin-top:22px"><div class="head"><div><h3>路线完成判定</h3><p>每条路线 3 个场景全部完成，并完整提交 3 题路线任务，即记为完成。任务不计分、不排名，可重做。</p></div><span class="tag">已完成 '+doneCount+'/'+list.length+' 条</span></div><a class="btn secondary" href="#me">查看我的探索 →</a></div>';
}
function architectureBack(r){
  return r.id===arcadeRouteId?' <a class="btn secondary" href="'+guangzhouRegionHash+'">← 返回建筑与街巷</a>':'';
}
function routeDetail(r){
  var data=state.data||{};
  var ids=Array.isArray(r.scene_ids)?r.scene_ids:[];
  var total=ids.length;
  var tasksAll=Array.isArray(data.tasks)?data.tasks.filter(function(t){return t&&t.route_id===r.id}):[];
  var results=(state.results&&typeof state.results==='object')?state.results:{};
  var routeDone=(state.routeDone&&typeof state.routeDone==='object')?state.routeDone:{};
  var notes=(state.notes&&typeof state.notes==='object')?state.notes:{};
  function sOf(id){try{return scene(id)||null}catch(e){return null}}
  function rOf(id){try{return region(id)||null}catch(e){return null}}
  function tOf(id){try{return taskFor(id)||null}catch(e){return null}}
  function isFav(id){try{return fav(id)}catch(e){return false}}
  function resOf(t){return t&&t.id!=null?results[t.id]:null}
  function dateOf(res){return res&&res.at?esc(fmtDate(res.at)):''}
  function titleOf(s){return s&&s.title?esc(s.title):'未知场景'}
  var pending=ids.filter(function(id){return !isDone(id)});
  var done=total-pending.length;
  var submitted=tasksAll.filter(function(t){return resOf(t)}).length;
  var completedAt=routeDone[r.id];
  var missing=pending.map(function(id){return titleOf(sOf(id))});
  var gap='';if(missing.length)gap+='未完成场景 '+missing.length+' 个：'+missing.join('、')+'；';if(submitted<tasksAll.length)gap+='还需提交 '+(tasksAll.length-submitted)+' 道任务。';
  var next=pending[0]||null;
  /* 任务解锁口径与场景页一致：本路线全部场景完成后才开放提交 */
  var unlocked=total>0&&done===total;
  var regionNames=[];ids.forEach(function(id){var s=sOf(id);var rg=s?rOf(s.region_id):null;if(rg&&rg.name&&regionNames.indexOf(rg.name)<0)regionNames.push(rg.name)});
  var regionText=regionNames.map(esc).join(' · ')||'—';
  var firstPending=tasksAll.filter(function(t){return !resOf(t)})[0];
  var nextRoute=r.next_route_id?routeById(r.next_route_id):null;
  var allDone=routes().length>0&&routes().every(function(x){return routeDone[x.id]});
  var list=ids.length?ids.map(function(id,i){
    var s=sOf(id);var d=isDone(id);var t=tOf(id);var sub=t?resOf(t):null;
    return '<a class="card timeline" href="#scene/'+esc(id)+'"><span class="'+(d?'step done':'step')+'">'+(d?'✓':i+1)+'</span><div><b>'+titleOf(s)+'</b><p>'+(d?'已完成':'未完成')+' · '+(sub?'任务已提交':'任务未提交')+(s?'':' · 场景数据缺失')+'</p></div></a>'
  }).join(''):'<div class="empty">路线场景正在筹备中。</div>';
  var banner=completedAt?'<div class="banner"><div><span class="tag">路线完成</span><p class="banner-title">「'+esc(r.name||'当前路线')+'」已完成</p><p>完成日期：'+esc(fmtDate(completedAt))+' · '+total+' 个场景 · 提交任务 '+submitted+' 次</p>'+(nextRoute?'<p class="muted">接下来可以衔接下一条路线。</p>':allDone?'<p class="muted">两条路线都已走完，可以回到路线列表或查看探索成果。</p>':'<p class="muted">下一条路线正在筹备中</p>')+'</div><div class="actions" style="margin:0">'+(nextRoute?'<a class="btn" href="#route/'+esc(nextRoute.id)+'">衔接下一条路线：'+esc(nextRoute.name||nextRoute.id)+' →</a>':'<a class="btn secondary" href="#route">返回路线列表</a>')+'<a class="btn" href="#me">查看探索成果 →</a></div></div>':'';
  var denom=total+tasksAll.length;
  var pct=denom?Math.round((done+submitted)/denom*100):0;
  var rule=r.completion_rule?esc(r.completion_rule):'完成全部场景并提交一次任务';
  var routeMap='<div class="atlas3d-route-map"><div class="atlas3d-route-map-head"><b>这条路线在地图上</b><span>光带串起 '+total+' 个场景</span></div><div id="atlas3d-route-slot" class="atlas3d-route-slot"></div></div>';
  var progressCard='<div class="card" style="margin-top:22px" data-route-progress><div class="head"><div><h2>路线进度</h2><p>场景 '+done+'/'+total+' 已完成 · 任务已提交 '+submitted+'/'+tasksAll.length+'</p></div><b data-route-pct>'+pct+'%</b></div><div class="bar"><i style="width:'+pct+'%"></i></div><p class="muted" style="margin:12px 0 0">完成条件：'+rule+'</p><p class="muted" style="margin:4px 0 0">完成度按场景与任务合并计算</p>'+(gap?'<p style="margin:4px 0 0">距完成还差：'+gap+'</p>':'')+'</div>';
  var guideHref=(firstPending&&firstPending.scene_id)?'#scene/'+esc(firstPending.scene_id)+'/task':'';
  var guide=(total&&done===total&&submitted<tasksAll.length&&firstPending&&guideHref)?'<div class="card" style="margin:27px 0 0;border:2px solid var(--peach);background:#fdf3f0;display:flex;justify-content:space-between;align-items:center;gap:18px;flex-wrap:wrap"><div><span class="tag" style="background:var(--peach);color:#5c2e2b">继续完成任务</span><p style="margin:8px 0 2px;font-size:22px;font-weight:700">场景已全部完成，还需提交 '+(tasksAll.length-submitted)+' 道任务</p><p>每个场景对应一道题，完整提交后即可点亮路线。</p></div><a class="btn" href="'+guideHref+'">去作答任务 →</a></div>':'';
  var nextScene=next?sOf(next):null;
  var taskRows=tasksAll.map(function(t,i){
    var s=sOf(t.scene_id);var res=resOf(t);var tn=TASK_TYPES[t.type]||t.type||'任务';
    var st=res?('已提交'+(dateOf(res)?' · '+dateOf(res):'')):'未提交';
    if(!t.scene_id)return '<div class="card timeline" data-route-task="'+esc(t.id)+'" data-route-task-locked="true"><span class="step">'+(i+1)+'</span><div><b>'+titleOf(s)+'</b><p><span class="tag">'+esc(tn)+'</span> '+st+'</p></div><b class="muted" style="margin-left:auto;white-space:nowrap">场景缺失</b></div>';
    /* 解锁：直接进入任务深链；未解锁：不放假作答按钮，改为列出缺项并指向下一场景 */
    if(unlocked)return '<a class="card timeline" data-route-task="'+esc(t.id)+'" href="#scene/'+esc(t.scene_id)+'/task"><span class="'+(res?'step done':'step')+'">'+(res?'✓':i+1)+'</span><div><b>'+titleOf(s)+'</b><p><span class="tag">'+esc(tn)+'</span> '+st+'</p></div><b style="margin-left:auto;white-space:nowrap">'+(res?'重新作答 →':'去作答 →')+'</b></a>';
    var body='<span class="step">'+(i+1)+'</span><div><b>'+titleOf(s)+'</b><p><span class="tag">'+esc(tn)+'</span> 未解锁 · 还差 '+pending.length+' 个场景</p><p class="muted">需先完成：'+missing.join('、')+'</p></div>';
    var nextLink=nextScene?'<a class="mini-btn" style="margin-left:auto;white-space:nowrap" href="#scene/'+esc(next)+'">先去完成：'+titleOf(nextScene)+' →</a>':'';
    return '<div class="card timeline" data-route-task="'+esc(t.id)+'" data-route-task-locked="true">'+body+nextLink+'</div>'
  }).join('');
  var taskCard=tasksAll.length?'<div class="head"><div><h2>文化任务</h2><p>本路线共 '+tasksAll.length+' 道任务，每个场景对应 1 题；需完整提交全部 3 题才计入路线完成，可重做且不计分。</p></div>'+(submitted?'<button class="mini-btn" data-route-reset="'+esc(r.id)+'">重做本路线任务</button>':'')+'</div><div class="timeline">'+taskRows+'</div>':'';
  var note=notes[r.id];
  var noteText=note&&typeof note.text==='string'?note.text:'';
  var noteLine=note&&note.at?'最后更新：'+esc(fmtDate(note.at)):'笔记仅保存在本机浏览器。';
  var primary=next?'<a class="btn" href="#scene/'+esc(next)+'">'+(done?'继续探索':'开始第一站')+'</a>':(total?'':'<span class="muted">首个场景正在筹备中</span>');
  var themeName=esc(r.theme_name||'岭南文化');
  return '<div class="crumb"><a href="#home">首页</a> / <a href="#route">文化路线</a> / '+esc(r.name||'路线')+architectureBack(r)+'</div>'+banner+guide+'<div class="columns"><div><span class="tag">'+themeName+'</span><h1>'+esc(r.name||'当前路线')+'</h1><p class="muted">'+esc(r.description||'')+'</p><div class="actions">'+primary+'<button class="btn secondary" data-fav="'+esc(r.id)+'" data-fav-off="收藏路线" data-fav-on="已收藏 ✓">'+(isFav(r.id)?'已收藏 ✓':'收藏路线')+'</button></div>'+progressCard+routeMap+'</div><aside><div class="card"><h3>路线信息</h3><div class="facts" style="grid-template-columns:1fr"><div class="fact"><b>主题</b>'+themeName+'</div><div class="fact"><b>地区</b>'+regionText+'</div><div class="fact"><b>预计时长</b>'+(r.estimated_minutes?'约 '+esc(r.estimated_minutes)+' 分钟':'待定')+'</div><div class="fact"><b>场景数量</b>'+total+' 个场景</div><div class="fact"><b>任务数量</b>'+tasksAll.length+' 道任务</div><div class="fact"><b>学习方式</b>图文 · 方言 · 任务</div></div></div><div class="card" style="margin-top:16px"><h3>路线笔记</h3><p class="muted">'+noteLine+'</p><textarea class="note-area" id="note-text" aria-label="路线笔记" placeholder="记下这条路线的安排，或想比较的地点…">'+esc(noteText)+'</textarea><button class="btn secondary" style="width:100%" data-note="'+esc(r.id)+'">'+(note?'更新笔记':'保存笔记')+'</button></div></aside></div><div class="head"><div><h2>'+total+' 个场景</h2><p>先理解场景，再接触语言，最后完成任务。</p></div></div><div class="timeline">'+list+'</div>'+taskCard+(completedAt?'':'<div class="card" style="margin-top:18px"><b>如何完成这条路线？</b><p style="margin:6px 0 0">'+rule+'。每个场景需确认已读图文卡、提交理解动作，并完整播放声音或使用文字稿替代；随后完成本路线对应的 3 道任务。</p></div>');
}
/* —— 桌面手记版（desktop=true）——
   结构对齐 design-preview/desktop-route-journal.html，类名沿用预览稿，视觉由主审的 .jdesk 样式承接；
   数据全部来自 store（路线、场景、任务、进度、收藏、笔记），不移植预览稿的示例数据与事件脚本。 */

/* 场景配图：种子数据未登记场景图，按预览稿登记；缺图时回退路线封面。 */
var STATION_FIGURES={
  'scene-gz-qilou':{image:'assets/gz-arcade.png',caption:'广州骑楼廊下：临街柱与退后铺门 · 项目原创空间示意，非特定店面实景'},
  'scene-gz-xiguan':{image:'assets/gz-teahouse.webp',caption:'西关茶楼门面：半开的趟栊门与门上彩窗 · 项目原创空间示意，非陶陶居实景'},
  'scene-gz-street':{image:'assets/gz-arcade.png',caption:'广州骑楼街廊空间 · 项目原创示意，非恩宁路改造前后实景'},
  'scene-cz-yingge-role':{image:'yingge/assets/pn-yingge-costume.jpg',caption:'泥沟乡英歌表演者的脸谱、头饰与双槌 · 来源：深圳民俗摄影学会'},
  'scene-cz-yingge-team':{image:'yingge/assets/pn-yingge-team.jpg',caption:'普宁英歌表演：观察哪些队员位于画面前排 · 来源：普宁市人民政府门户网站'},
  'scene-cz-yingge-legacy':{image:'yingge/assets/yg-train.png',caption:'多人英歌练习：观察持槌、站位与协作 · 背景参考图，非特定传承人记录'}
};

/* 路线任务：与路线卡同口径，场景与任务分开计数 */
function routeTasks(r){
  return (state.data&&Array.isArray(state.data.tasks))?state.data.tasks.filter(function(t){return t&&t.route_id===r.id}):[];
}
function submittedCount(tasks){
  return tasks.filter(function(t){var v=state.results[t.id];return v&&typeof v==='object';}).length;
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
/* 场景标题拆成「站名 + 副题」（如「骑楼柱廊：一条有瓦遮头的街」） */
function sceneParts(title){
  var t=String(title||'');
  var i=t.indexOf('：');
  return i>0?{name:t.slice(0,i),sub:t.slice(i+1)}:{name:t,sub:''};
}
/* 地区行：地区 · 文化（广州 · 广府文化） */
function regionLine(r){
  var names=[];
  function push(id){
    var g=region(id);
    if(!g||!g.name)return;
    var line=g.name+(g.culture_name?' · '+g.culture_name:'');
    if(names.indexOf(line)<0)names.push(line);
  }
  (Array.isArray(r.region_ids)?r.region_ids:[]).forEach(push);
  if(!names.length)(Array.isArray(r.scene_ids)?r.scene_ids:[]).forEach(function(sid){
    var s=scene(sid);
    if(s)push(s.region_id);
  });
  return names.length?names.map(esc).join('　/　'):'—';
}

/* 列表：两张 .itinerary 并排（.pair） */
function desktopRouteList(){
  var list=routes();
  var hero='<header class="hero"><div><div class="kicker">田野手记 <i></i> 按路线出发</div><h1>文化路线</h1><p>先比较主题、时长、场景与任务数量，再选一条开始；学习进度保存在本机浏览器。</p></div><div class="atlas" aria-hidden="true"><img src="assets/home-provincial-map.svg" alt=""><span>北<br>↑</span></div></header>';
  if(!list.length)return hero+'<div class="empty">路线正在筹备中，请稍后再来。</div>';
  var scenes=0,tasks=0,doneRoutes=0;
  list.forEach(function(r){
    scenes+=(Array.isArray(r.scene_ids)?r.scene_ids.length:0);
    tasks+=routeTasks(r).length;
    if(state.routeDone[r.id])doneRoutes++;
  });
  var cards=list.map(function(r){return desktopItinerary(r);}).join('');
  var rule=list[0].completion_rule?esc(list[0].completion_rule):'完成全部场景并提交一次任务';
  return hero
    +'<div class="tagrow"><span>可学习的路线</span><small>'+list.length+' 条路线　/　'+scenes+' 个场景　/　'+tasks+' 道路线任务　/　已完成 '+doneRoutes+' 条</small></div>'
    +'<div class="pair">'+cards+'</div>'
    +'<p class="rule">完成规则　/　'+rule+'；任务不计分、不排名，可重做。</p>'
    +'<div class="actionline"><a class="cta" href="#topics">按主题浏览 →</a><a class="cta" href="#me">查看我的探索 →</a></div>';
}

/* 单张行程卡：封面 + 图注 + 角标 + 三站 + 进度 + 入口 */
export function desktopItinerary(r){
  var ids=Array.isArray(r.scene_ids)?r.scene_ids:[];
  var tasks=routeTasks(r);
  var submitted=submittedCount(tasks);
  var done=ids.filter(function(id){return isDone(id);}).length;
  var denom=ids.length+tasks.length;
  var pct=denom?Math.round((done+submitted)/denom*100):0;
  var status=state.routeDone[r.id]?'已完成':done?'进行中':(learningScene(ids)?'学习中':'未开始');
  var stops=ids.map(function(id,i){
    var s=scene(id);
    return '<span><b>'+(i+1)+'</b>'+esc(sceneParts(s&&s.title).name||'未知场景')+'</span>';
  }).join('');
  var cover=r.cover_image?'<img src="'+esc(r.cover_image)+'" alt="'+esc(r.cover_caption||r.name)+'">':'';
  var minutes=r.estimated_minutes?'约 '+esc(r.estimated_minutes)+' 分钟':'待定';
  return '<a class="itinerary route-card" data-route-card="'+esc(r.id)+'" href="#route/'+esc(r.id)+'">'
    +'<figure>'+cover+'<figcaption>'+esc(r.cover_caption||r.name)+' '+assetBadge(r.cover_image)+'</figcaption></figure>'
    +'<div class="it-body"><div class="foliohead"><span>'+regionLine(r)+'</span><span>'+minutes+'</span></div>'
    +'<span class="tag">'+esc(r.theme_name||'文化路线')+'</span>'
    +'<h2>'+esc(r.name||'当前路线')+'</h2><p>'+esc(r.description||'')+'</p>'
    +'<div class="stops">'+stops+'</div>'
    +'<div class="bar"><i data-route-card-pct style="width:'+pct+'%"></i></div>'
    +'<div class="actionline"><small>'+ids.length+' 个场景 · '+tasks.length+' 道任务 · 场景 '+done+'/'+ids.length+' · 任务 '+submitted+'/'+tasks.length+' · '+pct+'% · '+status+'</small>'
    +'<span class="cta" aria-hidden="true">进入'+esc(r.name||'当前路线')+' →</span></div></div></a>';
}

/* 详情：沿途三站（.journey / .station）+ 行程进度条（.logbar），其余沿用旧版片段 */
function desktopRouteDetail(r){
  var ids=Array.isArray(r.scene_ids)?r.scene_ids:[];
  var total=ids.length;
  var tasksAll=routeTasks(r);
  var submitted=submittedCount(tasksAll);
  var done=ids.filter(function(id){return isDone(id);}).length;
  var pending=ids.filter(function(id){return !isDone(id);});
  var missing=pending.map(function(id){var s=scene(id);return s&&s.title?s.title:'未知场景';});
  var firstPending=tasksAll.filter(function(t){return !state.results[t.id];})[0];
  var unlocked=total>0&&done===total;
  var completedAt=state.routeDone[r.id];
  var denom=total+tasksAll.length;
  var pct=denom?Math.round((done+submitted)/denom*100):0;
  var rule=r.completion_rule?esc(r.completion_rule):'完成全部场景并提交一次任务';
  var themeName=esc(r.theme_name||'岭南文化');
  var next=pending[0]||null;
  var nextScene=next?scene(next):null;
  var guideHref=(firstPending&&firstPending.scene_id)?'#scene/'+esc(firstPending.scene_id)+'/task':'';
  var notes=(state.notes&&typeof state.notes==='object')?state.notes:{};
  var note=notes[r.id];
  var noteText=note&&typeof note.text==='string'?note.text:'';
  var noteLine=note&&note.at?'最后更新：'+esc(fmtDate(note.at)):'笔记仅保存在本机浏览器。';
  var nextRoute=r.next_route_id?routeById(r.next_route_id):null;
  var allDone=routes().length>0&&routes().every(function(x){return state.routeDone[x.id]});

  /* 沿站卡片：站名、副题、配图与真实进度 */
  var stations=ids.map(function(id,i){
    var s=scene(id);
    var parts=sceneParts(s&&s.title);
    var fig=STATION_FIGURES[id]||{image:r.cover_image,caption:r.cover_caption||r.name};
    var st=isDone(id)?'已完成':(learningScene([id])?'学习中':'待探索');
    var t=taskFor(id);
    var taskText=(t&&state.results[t.id])?' · 任务已提交':' · 任务未提交';
    return '<a class="station" href="#scene/'+esc(id)+'">'
      +'<div class="waypoint"><b>'+String(i+1).padStart(2,'0')+'</b><span></span><small data-st="'+esc(id)+'">'+st+taskText+'</small></div>'
      +(fig&&fig.image?'<img src="'+esc(fig.image)+'" alt="'+esc(fig.caption||'')+'">':'')
      +'<div class="stationcopy"><h2>'+esc(parts.name||'未知场景')+'</h2><p>'+esc(parts.sub||'')+'</p><strong>打开场景　→</strong></div></a>';
  }).join('');

  /* 行程进度条：进度按场景与任务合并计算，继续 / 任务入口按真实进度指向 */
  var ctaText,ctaHref;
  if(next){ctaText=done?'继续探索':'开始第一站';ctaHref='#scene/'+esc(next);}
  else if(firstPending&&firstPending.scene_id){ctaText='去完成任务';ctaHref='#scene/'+esc(firstPending.scene_id)+'/task';}
  else{ctaText='查看我的探索';ctaHref='#me';}
  var hint=next?'先完成图文、理解与声音步骤':(firstPending?'三站已完成，可以作答':'路线已完成');
  var logbar='<div class="logbar card" data-route-progress><div><div class="kicker">路线进度 <i></i> 场景与任务合并计算</div>'
    +'<p>场景 '+done+'/'+total+' 已完成 · 任务已提交 '+submitted+'/'+tasksAll.length+'</p>'
    +'<b data-route-pct>'+pct+'%</b>'
    +'<progress max="'+denom+'" value="'+(done+submitted)+'"></progress></div>'
    +'<div><b>'+hint+'</b><p class="muted">三站完成后开放三题；提交即可，不计分。</p></div>'
    +'<a class="cta" href="'+ctaHref+'">'+ctaText+'</a></div>';

  var banner=completedAt?'<div class="banner"><div><span class="tag">路线完成</span><p class="banner-title">「'+esc(r.name||'当前路线')+'」已完成</p><p>完成日期：'+esc(fmtDate(completedAt))+' · '+total+' 个场景 · 提交任务 '+submitted+' 次</p>'+(nextRoute?'<p>接下来可以衔接下一条路线。</p>':allDone?'<p>两条路线都已走完，可以回到路线列表或查看探索成果。</p>':'<p>下一条路线正在筹备中</p>')+'</div><div class="actions" style="margin:0">'+(nextRoute?'<a class="btn" href="#route/'+esc(nextRoute.id)+'">衔接下一条路线：'+esc(nextRoute.name||nextRoute.id)+' →</a>':'<a class="btn secondary" href="#route">返回路线列表</a>')+'<a class="btn" href="#me">查看探索成果 →</a></div></div>':'';
  var guide=(unlocked&&submitted<tasksAll.length&&firstPending&&guideHref)?'<div class="card" style="margin:27px 0 0;border:2px solid #a8b39c;background:#f8f6e9;display:flex;justify-content:space-between;align-items:center;gap:18px;flex-wrap:wrap"><div><span class="tag">继续完成任务</span><p style="margin:8px 0 2px;font-size:22px;font-weight:700">场景已全部完成，还需提交 '+(tasksAll.length-submitted)+' 道任务</p><p>每个场景对应一道题，完整提交后即可点亮路线。</p></div><a class="btn" href="'+guideHref+'">去作答任务 →</a></div>':'';

  var taskRows=tasksAll.map(function(t,i){
    var s=scene(t.scene_id);
    var res=state.results[t.id];
    var tn=TASK_TYPES[t.type]||t.type||'任务';
    var title=s&&s.title?s.title:'未知场景';
    var st=res?('已提交'+(res.at?' · '+esc(fmtDate(res.at)):'')):'未提交';
    if(!t.scene_id)return '<div class="card timeline" data-route-task="'+esc(t.id)+'" data-route-task-locked="true"><span class="step">'+(i+1)+'</span><div><b>'+esc(title)+'</b><p><span class="tag">'+esc(tn)+'</span> '+st+'</p></div><b class="muted" style="margin-left:auto;white-space:nowrap">场景缺失</b></div>';
    if(unlocked)return '<a class="card timeline" data-route-task="'+esc(t.id)+'" href="#scene/'+esc(t.scene_id)+'/task"><span class="'+(res?'step done':'step')+'">'+(res?'✓':i+1)+'</span><div><b>'+esc(title)+'</b><p><span class="tag">'+esc(tn)+'</span> '+st+'</p></div><b style="margin-left:auto;white-space:nowrap">'+(res?'重新作答 →':'去作答 →')+'</b></a>';
    var body='<span class="step">'+(i+1)+'</span><div><b>'+esc(title)+'</b><p><span class="tag">'+esc(tn)+'</span> 未解锁 · 还差 '+pending.length+' 个场景</p><p class="muted">需先完成：'+missing.map(esc).join('、')+'</p></div>';
    var nextLink=nextScene?'<a class="mini-btn" style="margin-left:auto;white-space:nowrap" href="#scene/'+esc(next)+'">先去完成：'+esc(nextScene.title)+' →</a>':'';
    return '<div class="card timeline" data-route-task="'+esc(t.id)+'" data-route-task-locked="true">'+body+nextLink+'</div>';
  }).join('');
  var taskCard=tasksAll.length?'<div class="head"><div><h2>文化任务</h2><p>本路线共 '+tasksAll.length+' 道任务，每个场景对应 1 题；需完整提交全部 '+tasksAll.length+' 题才计入路线完成，可重做且不计分。</p></div>'+(submitted?'<button class="mini-btn" data-route-reset="'+esc(r.id)+'">重做本路线任务</button>':'')+'</div><div class="timeline">'+taskRows+'</div>':'';

  var facts='<div class="card"><h3>路线信息</h3><div class="facts" style="grid-template-columns:1fr 1fr">'
    +'<div class="fact"><b>主题</b>'+themeName+'</div>'
    +'<div class="fact"><b>地区</b>'+regionLine(r)+'</div>'
    +'<div class="fact"><b>预计时长</b>'+(r.estimated_minutes?'约 '+esc(r.estimated_minutes)+' 分钟':'待定')+'</div>'
    +'<div class="fact"><b>场景数量</b>'+total+' 个场景</div>'
    +'<div class="fact"><b>任务数量</b>'+tasksAll.length+' 道任务</div>'
    +'<div class="fact"><b>学习方式</b>图文 · 方言 · 任务</div></div></div>';
  var routeMap='<div class="atlas3d-route-map"><div class="atlas3d-route-map-head"><b>这条路线在地图上</b><span>光带串起 '+total+' 个场景</span></div><div id="atlas3d-route-slot" class="atlas3d-route-slot"></div></div>';
  var noteCard='<div class="card"><h3>路线笔记</h3><p class="muted">'+noteLine+'</p><textarea class="note-area" id="note-text" aria-label="路线笔记" placeholder="记下这条路线的安排，或想比较的地点…">'+esc(noteText)+'</textarea><button class="btn secondary" style="width:100%" data-note="'+esc(r.id)+'">'+(note?'更新笔记':'保存笔记')+'</button></div>';

  return '<div class="crumb2"><a href="#home">首页</a> <i>／</i> <a href="#route">文化路线</a> <i>／</i> 路线手记'+architectureBack(r)+'</div>'
    +banner+guide
    +'<header class="triphead"><div class="kicker">行程手记 <i></i> '+regionLine(r)+'</div>'
    +'<div class="triptitle"><h1>'+esc(r.name||'当前路线')+'</h1><span>'+themeName+'　/　'+(r.estimated_minutes?'约 '+esc(r.estimated_minutes)+' 分钟':'时长待定')+'</span></div>'
    +'<p>'+esc(r.description||'')+'</p></header>'
    +'<div class="actionline"><button class="btn secondary" data-fav="'+esc(r.id)+'" data-fav-off="收藏路线" data-fav-on="已收藏 ✓">'+(fav(r.id)?'已收藏 ✓':'收藏路线')+'</button><span class="muted">收藏后可在「我的探索」查看</span></div>'
    +'<div class="journeycap"><b>沿途三站</b><small>按站阅读，或点选感兴趣的场景</small></div>'
    +'<div class="journey">'+stations+'</div>'
    +logbar
    +'<p class="working">进度、收藏与笔记都保存在本机浏览器；场景与任务都可重做。</p>'
    +'<div class="columns"><div>'+facts+routeMap+'</div><aside>'+noteCard+'</aside></div>'
    +taskCard
    +'<p class="rule">如何完成这条路线　/　'+rule+'。每个场景需确认已读图文卡、提交理解动作，并完整播放声音或使用文字稿替代；随后完成本路线对应的 '+tasksAll.length+' 道任务。</p>'
    +'<div class="actionline"><a class="cta" href="#route">← 返回路线列表</a><a class="cta" href="#me">查看我的探索 →</a></div>';
}

export function route(id, desktop=false){
  if(!id)return desktop?desktopRouteList():routeList();
  var r=routeById(id);
  if(!r)return missingPage('路线');
  return desktop?desktopRouteDetail(r):routeDetail(r);
}

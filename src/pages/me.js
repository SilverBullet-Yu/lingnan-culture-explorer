import { journeyConfirm, journeyNotice } from '../journey-ui.js';
import { TRAVEL_KEY } from '../travel.js';
import { journalHeading } from './journal-shell.js';
/* 我的探索：六类记录集中查看与管理（收藏、进度、任务结果、录音、笔记、成果） */
import { taskSubmitted, routeCompletedAt, recordedTask, state, editingNote, isDone, doneAt, scene, phraseFor, fmtDate, esc, routes, routeById, clearObservations, nextReadyTask } from '../store.js';
import {retiredRecordLabel,architectureRouteId,architectureTitle} from '../route-links.js';
import { CULTURES } from '../atlas/config.js';
import { clearAllTakes } from '../audio/recorder.js';
import { resetWorkshopCloth } from '../workshop-api.js';

export function readYinggeSummary(){
  try{
    var prog=JSON.parse(localStorage.getItem('yingge-progress')||'null');
    var res=JSON.parse(localStorage.getItem('yingge-result')||'null');
    var works=JSON.parse(localStorage.getItem('yingge-works')||'null');
    var chapters=prog&&prog.chapters&&typeof prog.chapters==='object'?Object.keys(prog.chapters).length:0;
    var explored=prog&&prog.explored&&typeof prog.explored==='object'?Object.keys(prog.explored).length:0;
    var reviewCount=res&&res.review&&typeof res.review==='object'?Object.keys(res.review).length:0;
    var workCount=Array.isArray(works)?works.length:0;
    var hasAny=chapters>0||explored>0||reviewCount>0||workCount>0;
    return {hasAny:hasAny,chapters:chapters,explored:explored,reviewCount:reviewCount,workCount:workCount,updatedAt:prog&&prog.updatedAt?prog.updatedAt:null};
  }catch(e){
    return {hasAny:false,chapters:0,explored:0,reviewCount:0,workCount:0,updatedAt:null};
  }
}

function allSceneIds(){
  var seen={},out=[];
  routes().forEach(function(r){(r.scene_ids||[]).forEach(function(id){if(!seen[id]){seen[id]=true;out.push(id)}})});
  return out;
}
function favLabel(id){
  const retired=retiredRecordLabel(id);if(retired)return {t:retired,href:''};
  if(id.indexOf('scene-')===0){var s=scene(id);return s?{t:s.title,href:'#scene/'+id}:{t:id,href:''}}
  if(id.indexOf('phrase-')===0){var p=phraseFor(id);if(!p)return {t:id,href:''};var owner=null;for(var i=0;i<state.data.scenes.length;i++)if(state.data.scenes[i].phrase_id===id)owner=state.data.scenes[i];return {t:'「'+p.text+'」· '+p.region_name+'方言',href:owner?'#scene/'+owner.id:''}}
  if(id.indexOf('photo:')===0){var c=CULTURES[id.slice(6)];return c?{t:c.name+' · 图文卡',href:'#culture/'+id.slice(6)}:{t:id,href:''}}
  if(id.indexOf('card:')===0){var s2=scene(id.slice(5));return s2?{t:s2.title+' · 图文卡',href:'#scene/'+s2.id}:{t:id,href:''}}
  var rt=routeById(id);return rt?{t:rt.name,href:'#route/'+rt.id}:{t:id,href:''};
}
function favGroup(prefixes,label){
  var list=Array.isArray(prefixes)?prefixes:[prefixes];
  var items=state.favorites.filter(function(x){return list.some(function(p){return x.indexOf(p)===0})});
  if(!items.length)return '<div class="card"><h3>'+label+'</h3><p class="muted">暂无收藏。</p></div>';
  return '<div class="card"><h3>'+label+'</h3>'+items.map(function(id){var f=favLabel(id);return '<div class="record"><div class="info"><b>'+(f.href?'<a href="'+esc(f.href)+'">'+esc(f.t)+'</a>':esc(f.t))+'</b></div><div class="record-actions"><button class="mini-btn" data-fav="'+esc(id)+'">移除</button></div></div>'}).join('')+'</div>';
}
function noteHeading(id){
  if(id===architectureRouteId)return architectureTitle+' · 对比小结';
  const retired=retiredRecordLabel(id);if(retired)return retired+'笔记';
  var rt=routeById(id);if(rt)return '路线「'+rt.name+'」';
  var s=scene(id);return s?'场景「'+s.title+'」':'笔记 · '+id;
}
export function routeFavCount(rid){
  var rt=routeById(rid);if(!rt)return 0;
  var ids={};ids[rid]=true;
  (rt.scene_ids||[]).forEach(function(sid){ids[sid]=true;ids['card:'+sid]=true;var s=scene(sid);if(s&&s.phrase_id)ids[s.phrase_id]=true});
  return state.favorites.filter(function(x){return ids[x]}).length;
}
/* 笔记记录的只读形态：页面渲染与「保存修改」后的局部替换共用同一份模板 */
export function noteRecordHtml(k){
  var n=state.notes[k];if(!n||typeof n!=='object')return '';
  var text=typeof n.text==='string'?n.text:'';
  return '<div class="record"><div class="info"><b>'+esc(noteHeading(k))+'</b><p>'+esc(text).replace(/\n/g,'<br>')+'</p><span class="muted">更新于 '+esc(fmtDate(n.at))+'</span></div><div class="record-actions"><button class="mini-btn" data-note-edit="'+esc(k)+'">编辑</button><button class="mini-btn" data-note-del="'+esc(k)+'">删除</button></div></div>';
}
/* 学习中：场景已确认部分步骤但尚未完成（图文卡 / 理解动作 / 声音三项） */
function learningSteps(id){
  var steps=state.sceneSteps[id]||{};
  var done=[],todo=[];
  if(steps.read)done.push('图文卡');else todo.push('图文卡');
  if(steps.interaction)done.push('理解动作');else todo.push('理解动作');
  if(steps.audio||steps.fallback)done.push('声音');else todo.push('声音');
  return {done:done,todo:todo};
}
function isLearning(id){
  if(isDone(id))return false;
  return learningSteps(id).done.length>0;
}
export async function clearAll(){
  if(!await journeyConfirm('确定清除全部本机学习数据吗？将清除到访足迹、学习进度、路线完成记录、任务结果、收藏、笔记、跟读录音、美食合成猜菜的成绩、图鉴、参与和结算记录、旧版英歌的进度、答题结果和创作作品、墩头蓝工坊的作品，以及首次使用提示条的关闭标记。界面设置（释义语言、动效开关）会保留。删除后不可恢复，确定继续吗？','清除记录'))return;
  var failures=[], localCleared=true;
  /* 录音库失败不能静默：明确记录失败项，避免用户误以为录音也已清除。 */
  try{await clearAllTakes()}catch(e){failures.push('跟读录音未能清除（浏览器录音库不可用，请检查存储权限）')}
  try{
    [TRAVEL_KEY,'lingnan-progress','lingnan-scene-steps','lingnan-favorites','lingnan-task-results','lingnan-notes','lingnan-route-completed','lingnan-phrase-assess','lingnan-notice-dismissed','lingnan-trace','lingnan-food-quiz-highscore','lingnan-food-quiz-unlocked','lingnan-food-quiz-participated','lingnan-food-quiz-settlement','yingge-progress','yingge-result','yingge-works'].forEach(function(k){localStorage.removeItem(k)});
    clearObservations();
    // 从未保存过笔记时没有键可删除，其他标签页仍须清空输入中的草稿。
    const channel=new BroadcastChannel('lingnan-clear-drafts');
    channel.postMessage('clear');
    channel.close();
  }catch(e){localCleared=false;failures.push('本机学习记录未能清除（浏览器存储不可用，请检查存储权限）')}
  /* 工坊作品在后端会话里：清成本机数据后单独重置，失败同样进入失败清单。 */
  if(!await resetWorkshopCloth())failures.push('墩头蓝工坊的作品未能清除（请启动 npm run backend 后重试）');
  if(failures.length)await journeyNotice('清除未全部完成：'+failures.join('；')+'。'+(localCleared?'其余本机记录已清除。':'')+'请在「我的探索」再次点击「清除全部本机数据」重试。');
  location.reload();
}
function journalMe(list,learnIds,doneIds,h5=false){
  const hasStarted=r=>r.scene_ids.some(id=>isDone(id)||learnIds.includes(id));
  const rt=list.find(r=>!routeCompletedAt(r.id)&&nextReadyTask(r.scene_ids))||list.find(r=>r.scene_ids.includes(learnIds[0]))||list.find(r=>hasStarted(r)&&!routeCompletedAt(r.id));
  const ready=rt&&nextReadyTask(rt.scene_ids);
  const next=rt&&!ready&&(rt.scene_ids.find(id=>learnIds.includes(id))||rt.scene_ids.find(id=>!isDone(id)));
  const target=next?scene(next):null,first=list[0],image=target||rt||first,steps=target?learningSteps(next):null;
  const tasks=rt?state.data.tasks.filter(t=>t.route_id===rt.id):[],pending=ready;
  const href=next?'#scene/'+esc(next):rt&&pending?'#scene/'+esc(pending.scene_id)+'/task':'#route';
  const label=next?'继续学习 →':rt&&pending?'继续路线任务 →':'查看文化路线 →';
  const title=target?target.title:rt&&pending?'继续完成路线任务':doneIds.length?'回看你的探索成果':'从第一站开始';
  const intro=target?'第 '+(rt.scene_ids.indexOf(next)+1)+' 站。'+(steps.done.length?'已完成'+steps.done.join('、')+'。':'')+'接下来：'+steps.todo.join('、')+'。':rt&&pending?'「'+scene(pending.scene_id).title.split('：')[0]+'」的文化任务已解锁，尚未提交。':doneIds.length?'已完成的场景与成果都保存在下方。':'选择一条图文路线，学习进度会保存在这台设备上。';
  const track=steps?'<div class="track">'+[...steps.done.map(x=>'✓ '+x),...steps.todo.map(x=>'○ '+x)].map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>':'';
  const foot=rt?'<div class="records"><b>路线足迹</b>'+rt.scene_ids.map(id=>'<span>'+ (isDone(id)?'✓ ':learnIds.includes(id)?'● ':'○ ')+esc((scene(id)?.title||id).split('：')[0])+'</span>').join('')+'</div>':'';
  const counts=rt?'场景 '+rt.scene_ids.filter(isDone).length+'/'+rt.scene_ids.length+'　·　任务 '+tasks.filter(t=>taskSubmitted(state.results[t.id])).length+'/'+tasks.length:'进度与笔记仅存本机';
  return (h5?'':journalHeading('我的探索','个人手记','从已有进度继续，回看沿途留下的笔记与收藏。'))+'<div class="bookmark"><figure class="bookphoto">'+(image?.cover_image?'<img src="'+esc(image.cover_image)+'" alt="'+esc(image.cover_caption||image.name||title)+'">':'')+'</figure><div class="bookbody"><div class="foliohead"><span>图文路线 · 续学手记'+(rt?'　/　'+esc(rt.name):'')+'</span><span>本机学习记录</span></div><h2>'+esc(title)+'</h2><p class="muted">'+esc(intro)+'</p>'+track+'<div class="actionline"><small>'+counts+'</small><a class="cta" href="'+href+'">'+label+'</a></div></div></div>'+foot;
}
const archivedScenes=['scene-gz-xiguan','scene-gz-street','scene-gz-qilou'];
const archivedTasks=['task-gz-2','task-gz-3','task-gz-1'];
const archivedRoutes=['route-gz-city-life','route-arcade-market'];

function archivedRecords(){
  return [
    ...archivedRoutes.filter(id=>state.routeDone[id]).map(id=>[id,'路线成果 · '+fmtDate(state.routeDone[id])]),
    ...archivedScenes.filter(id=>isDone(id)||Object.values(state.sceneSteps[id]||{}).some(Boolean)).map(id=>[id,isDone(id)?'已完成场景 · '+(doneAt(id)?fmtDate(doneAt(id)):'完成时间未记录'):'保留原学习进度']),
    ...archivedTasks.filter(id=>state.results[id]&&typeof state.results[id]==='object').map(id=>[id,'任务提交 · '+fmtDate(state.results[id].at)+(Number.isInteger(state.results[id].answer)?' · 原选项 '+(state.results[id].answer+1):'')]),
  ];
}
export function hasArchivedRecords(){return archivedRecords().length>0;}

export function journalNotes(){
  const noteKeys=Object.keys(state.notes);
  var noteRows=noteKeys.map(function(k){var n=state.notes[k];if(!n||typeof n!=='object')return '';var text=typeof n.text==='string'?n.text:'';var label=noteHeading(k);
    if(editingNote===k)return '<div class="record"><div class="info"><b>'+esc(label)+'</b><textarea class="note-area" id="edit-note-text" aria-label="编辑笔记">'+esc(text)+'</textarea><span class="muted">更新于 '+esc(fmtDate(n.at))+'</span><div class="record-actions" style="margin-top:8px"><button class="mini-btn" data-note-save="'+esc(k)+'">保存修改</button><button class="mini-btn" data-note-cancel="'+esc(k)+'">取消</button></div></div></div>';
    return noteRecordHtml(k);
  }).join('');
  return '<div class="head"><div><h2>探索笔记</h2></div></div>'+(noteRows?'<div class="card">'+noteRows+'</div>':'<p class="muted">还没有笔记。</p>');
}

export function me(desktop=false){
  var list=routes();
  const archived=archivedRecords();
  var ids=allSceneIds();
  var doneIds=ids.filter(function(id){return isDone(id)});
  var learnIds=ids.filter(isLearning);
  var submittedTasks=state.data.tasks.filter(t=>taskSubmitted(state.results[t.id])).length;
  var doneRoutes=Object.keys(state.routeDone).filter(function(rid){return (routeById(rid)&&routeCompletedAt(rid))||rid==='route-gz-architecture'});
  /* 统计口径与明细渲染一致：损坏的记录值不计入，也不进明细 */
  var noteKeys=Object.keys(state.notes).filter(function(k){var n=state.notes[k];return n&&typeof n==='object'});
  var assessKeys=Object.keys(state.phraseAssess||{}).filter(function(k){var a=state.phraseAssess[k];return a&&typeof a==='object'&&a.level});
  var assessRows=assessKeys.map(function(pid){
    var p=phraseFor(pid);var a=state.phraseAssess[pid];
    return '<div class="record"><div class="info"><b>'+(p?'「'+esc(p.text)+'」· '+esc(p.region_name):esc(retiredRecordLabel(pid)||pid))+'</b><span class="muted">自评：'+esc(a.level)+' · '+esc(fmtDate(a.at))+'</span></div></div>';
  }).join('');
  var head='<div class="crumb"><a href="#home">首页</a> / 我的探索</div><h1>我的探索</h1><p class="muted">收藏、进度、任务结果、录音、笔记与成果都保存在这台设备的浏览器中，可在此集中查看与管理。</p>';
  var takesSection='<div class="head"><div><h2>跟读录音</h2><p>在场景页方言卡录制的跟读音频，仅保存在本机浏览器（IndexedDB），不会上传。</p></div><button class="btn secondary" id="takes-clear" hidden>清空全部录音</button></div><div class="card"><div id="takes-list" aria-live="polite"><p class="muted">正在加载录音记录…</p></div></div>';
  var stats='<div class="grid cols4" style="margin-top:18px"><div class="card"><span class="tag">完成场景</span><h2>'+doneIds.length+'/'+ids.length+'</h2><p>全部路线</p></div><div class="card"><span class="tag">任务提交</span><h2>'+submittedTasks+'</h2><p>可重做 · 不作考核</p></div><div class="card"><span class="tag">收藏内容</span><h2 id="fav-count">'+state.favorites.length+'</h2><p>路线 · 场景 · 表达 · 图文卡</p></div><div class="card"><span class="tag">路线成果</span><h2>'+doneRoutes.length+'/'+list.length+'</h2><p>已完成路线</p></div></div>';
  if(desktop==='h5'){
    head='<div class="h5-layout"><div class="h5-profile"><div class="h5-stats">'+[[doneIds.length+'/'+ids.length,'完成场景'],[list.filter(r=>routeCompletedAt(r.id)).length,'已完成图文路线'],[state.favorites.length,'收藏线索']].map(([n,label],i)=>'<div class="h5-card"><strong'+(i===2?' id="fav-count"':'')+'>'+n+'</strong><small>'+label+'</small></div>').join('')+'</div></div><aside class="h5-side"><div class="h5-panel"><span class="h5-tag">探索足迹</span><h2>'+doneIds.length+' / '+ids.length+' 个场景</h2><progress aria-label="场景进度" max="'+(ids.length||1)+'" value="'+doneIds.length+'"></progress><p>已提交 '+submittedTasks+' 道路线任务，留下 '+noteKeys.length+' 篇笔记。</p></div><div class="h5-panel"><h3>本机档案</h3><p>在下方管理收藏、笔记、任务与录音。记录只保存在这台设备。</p></div></aside></div>';
    stats='';
  }else if(desktop)head=journalMe(list,learnIds,doneIds);
  if(!desktop&&!archived.length&&!doneIds.length&&!learnIds.length&&!submittedTasks&&!state.favorites.length&&!noteKeys.length)return head+stats+'<div class="empty" style="margin-top:18px">还没有探索记录。完成场景、提交任务或收藏内容后，记录会集中出现在这里。<br><a class="btn" href="#home" style="margin-top:12px">去文化地图看看</a></div>'+takesSection;
  var achRows=doneRoutes.map(function(rid){
    if(rid==='route-gz-architecture'){
      return '<div class="record"><div class="info"><b>建筑与街巷（3D 观察路线） · 已完成</b><p>完成日期 '+esc(fmtDate(state.routeDone[rid]))+' · 两站 3D 模型观察与对比小结均已完成</p></div><div class="record-actions"><a class="mini-btn" href="#route/route-gz-architecture">回看路线</a><button class="mini-btn" data-route-del="'+esc(rid)+'">删除成果</button></div></div>';
    }
    var rt=routeById(rid);var sub=state.data.tasks.filter(function(t){return t.route_id===rid&&taskSubmitted(state.results[t.id])}).length;
    var count=rt?(rt.scene_ids||[]).filter(isDone).length:0;var favCount=routeFavCount(rid);
    return '<div class="record"><div class="info"><b>'+esc(rt.name)+' · 已完成</b><p>完成日期 '+esc(fmtDate(state.routeDone[rid]))+' · 本轮场景 '+count+' 个 · 提交任务 '+sub+' 次 · 本路线收藏 <span data-route-fav="'+esc(rid)+'">'+favCount+'</span> 项</p></div><div class="record-actions"><a class="mini-btn" href="#route/'+esc(rid)+'">回看路线</a><button class="mini-btn" data-route-del="'+esc(rid)+'">删除成果</button></div></div>';
  }).join('');
  var learnRows=learnIds.map(function(id){
    var s=scene(id);var st=learningSteps(id);var rt=null;var rs=routes();
    for(var i=0;i<rs.length;i++)if((rs[i].scene_ids||[]).indexOf(id)>=0){rt=rs[i];break}
    return '<div class="record" data-learning="'+esc(id)+'"><div class="info"><b><a href="#scene/'+esc(id)+'">'+esc(s?s.title:id)+'</a></b><span class="muted">'+(rt?esc(rt.name)+' · ':'')+'学习中 · 已完成'+esc(st.done.join('、'))+(st.todo.length?'，还差'+esc(st.todo.join('、')):'')+'</span></div><div class="record-actions"><a class="mini-btn" href="#scene/'+esc(id)+'">继续学习 →</a></div></div>';
  }).join('');
  var learningSection=learnIds.length?'<div class="head"><div><h2>学习中</h2><p>只完成部分步骤的场景会留在这里，可回到原场景继续完成剩余步骤。</p></div></div><div class="card">'+learnRows+'</div>':'';
  var sceneRows=doneIds.map(function(id){var at=doneAt(id);var s=scene(id);var rt=null;var rs=routes();for(var i=0;i<rs.length;i++)if((rs[i].scene_ids||[]).indexOf(id)>=0){rt=rs[i];break}return '<div class="record"><div class="info"><b><a href="#scene/'+esc(id)+'">'+esc(s?s.title:id)+'</a></b><span class="muted">'+(rt?esc(rt.name)+' · ':'')+(at?'完成于 '+esc(fmtDate(at)):'完成时间未记录（旧数据）')+'</span></div><div class="record-actions"><button class="mini-btn" data-remove="'+esc(id)+'">移除记录</button></div></div>'}).join('');
  var resultRows=Object.keys(state.results).map(function(tid){
    const task=state.data.tasks.find(t=>t.id===tid);
    if(!task)return '';
    const res=state.results[tid], question=recordedTask(task,res);
    const choice=question&&Number.isInteger(res.answer)?question.options[res.answer]:undefined;
    const valid=choice!==undefined, ok=valid&&res.answer===question.answer;
    const label=!taskSubmitted(res)?'未提交':valid?(ok?'回答正确':'回答错误'):'记录不可比';
    const title=(question===task?'':'旧版任务 · ')+label+' · '+(question?.prompt||'题版未知');
    const solution=valid&&!ok?'<br>正确答案：'+esc(question.options[question.answer]):'';
    const status=taskSubmitted(res)?'提交于 '+esc(fmtDate(res.at)):'未提交';
    return '<div class="record"><div class="info"><b>'+esc(title)+'</b><p>你的选择：'+esc(choice??'记录不完整')+solution+'</p><span class="muted">'+status+' · <a href="#scene/'+esc(task.scene_id)+'">回看场景重做 →</a></span></div><div class="record-actions"><button class="mini-btn" data-result-del="'+esc(tid)+'">删除记录</button></div></div>';
  }).join('');
  return head+stats
    +(archived.length?'<section aria-labelledby="archived-records-title"><div class="head"><div><h2 id="archived-records-title">已下线学习记录</h2><p>仅供回顾，不计入当前路线进度或成果。</p></div></div><div class="card">'+archived.map(([id,desc])=>'<div class="record"><div class="info"><b>'+esc(retiredRecordLabel(id))+'</b><p>'+esc(desc)+'</p></div></div>').join('')+'</div></section>':'')
    +'<div class="head"><div><h2>路线成果</h2><p>达成完成条件后，这里会记录完成日期、任务数据与本路线收藏。</p></div><a class="btn secondary" href="#route">查看路线</a></div><div class="card">'+(achRows||'<p class="muted">完成一条路线后，成果卡会出现在这里。</p>')+'</div>'
    +learningSection
    +'<div class="head"><div><h2>已完成场景</h2><p>移除单条场景记录会一并清除该场景的任务提交，并撤销因此不再成立的路线成果；移除后可回到场景重新完成。</p></div></div>'+(sceneRows?'<div class="card">'+sceneRows+'</div>':'<p class="muted">还没有已完成的场景。</p>')
    +'<div class="head"><div><h2>收藏明细</h2><p>按路线、场景、表达和图文卡查看；也可以移除单条收藏。</p></div></div><div class="grid cols2">'+favGroup('route','收藏的路线')+favGroup('scene','收藏的场景')+favGroup('phrase','收藏的表达')+favGroup(['photo:','card:'],'收藏的图文卡')+'</div>'
    +(function(){
      var yg=readYinggeSummary();
      if(!yg.hasAny)return '';
      return '<div class="head"><div><h2>旧版英歌拓展记录</h2><p>仅供回顾，不计入现行英歌图文路线进度。</p></div></div><div class="card" data-yingge-summary>'
        +'<div class="record"><div class="info"><b>普宁 · 英歌上场前（旧版互动故事）</b><p>已读章节 '+yg.chapters+'/4 · 探索知识点 '+yg.explored+' 个 · 回顾题 '+yg.reviewCount+'/3 · 创作作品 '+yg.workCount+' 件'+(yg.updatedAt?' · 更新于 '+esc(fmtDate(yg.updatedAt)):'')+'</p></div></div></div>';
    })()
    +'<div class="head"><div><h2>方言跟读自评</h2><p>在场景页声音手记中标记的听辨与跟读感受。</p></div></div>'+(assessRows?'<div class="card">'+assessRows+'</div>':'<p class="muted">还没有方言自评记录。</p>')
    +(desktop==='h5'?'':journalNotes())
    +'<div class="head"><div><h2>任务结果</h2><p>按原题版记录最近提交的正误与日期，可回场景重做或删除单条记录。</p></div></div>'+(resultRows?'<div class="card">'+resultRows+'</div>':'<p class="muted">还没有提交过任务。</p>')
    +takesSection
    +'<div class="head"><div><h2>导出与数据管理</h2><p>课堂回顾时，可把小结、笔记和自评导出为 Markdown 文件。原记录仍只保存在当前浏览器。</p></div></div><div class="card" style="text-align:center"><button class="btn" id="export-journal" type="button" style="margin-right:10px">导出探索记录（Markdown）</button><button class="btn danger" id="clear-all">清除全部本机数据</button><p class="muted" id="export-status" role="status" aria-live="polite" style="margin-top:10px">将删除学习进度、路线完成记录、任务结果、收藏、笔记、方言自评与跟读录音，删除后不可恢复；释义语言与动效开关等界面设置会保留。</p></div>';
}

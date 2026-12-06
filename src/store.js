/* 全局状态与本地存储：学习记录与界面设置。 */
import { architectureRouteId, architectureStops, observationId } from './route-links.js';
/* 读出后按期望容器类型校验：键被改坏（旧版本残留、浏览器扩展或同源脚本写入）时
   回到空容器，而不是让渲染链路对非对象/非数组取值抛错、每次刷新都白屏 */
function loadStore(key,fallback,kind){try{var v=JSON.parse(localStorage.getItem(key));if(kind==='array')return Array.isArray(v)?v:fallback;return v&&typeof v==='object'&&!Array.isArray(v)?v:fallback}catch(e){return fallback}}

// 每站单独写入，避免不同标签页的答对操作互相覆盖；既有聚合键保留作只读兼容。
const observationStoragePrefix='lingnan-architecture-observation:';
const observationKeys=architectureStops.map(stop=>observationId(stop.id));
let observations;
function reloadObservations(){
  observations=Object.fromEntries(observationKeys.map(id=>[id,loadStore(observationStoragePrefix+id,null)]));
}
reloadObservations();
export function saveObservation(id){
  if(!observationKeys.includes(id))return false;
  try{
    const legacy=loadStore('lingnan-progress',{});
    const key=observationStoragePrefix+id;
    const saved=loadStore(key,null);
    const old=legacy[id];
    if(!saved?.done&&old!==true&&!old?.done){
      localStorage.setItem(key,JSON.stringify({done:true,at:new Date().toISOString()}));
    }
    state.progress=legacy;
    reloadObservations();
    return true;
  }catch(e){return false;}
}
// 先写小结，再写成果；成果落盘后才更新内存，不调用全量 save()。
export function saveArchitectureCompare(text, complete){
  const note={text,at:new Date().toISOString()};
  try{
    const notes={...loadStore('lingnan-notes',{}),[architectureRouteId]:note};
    localStorage.setItem('lingnan-notes',JSON.stringify(notes));
    state.notes=notes;
    if(complete){
      const done=loadStore('lingnan-route-completed',{});
      if(!done[architectureRouteId]){
        done[architectureRouteId]=note.at;
        localStorage.setItem('lingnan-route-completed',JSON.stringify(done));
      }
      state.routeDone=done;
    }
    return true;
  }catch(e){return false;}
}
export function clearObservations(){
  observationKeys.forEach(id=>localStorage.removeItem(observationStoragePrefix+id));
  reloadObservations();
}

/* 界面设置（跨刷新保留；清除学习记录时不清除） */
var defaultSettings={phraseLang:'zh',motion:false};
function loadSettings(){
  var s=loadStore('lingnan-settings',{});
  if(!s||typeof s!=='object'||Array.isArray(s))s={};
  Object.keys(defaultSettings).forEach(function(k){if(s[k]===undefined)s[k]=defaultSettings[k]});
  return s;
}
/* 收藏元素级净化：容器是数组但元素非字符串（改坏数据）时剔除，
   避免「我的探索」favGroup 对数字或对象取 indexOf 抛错 */
function sanitizeFavorites(list){return list.filter(function(x){return typeof x==='string'})}
var settings=loadSettings();
function saveSettings(){try{localStorage.setItem('lingnan-settings',JSON.stringify(settings))}catch(e){/* 存储不可用时保留会话内设置 */}}

export var state={atlas:{culture:'guangfu',topic:'all'},data:null,progress:loadStore('lingnan-progress',{}),sceneSteps:loadStore('lingnan-scene-steps',{}),favorites:sanitizeFavorites(loadStore('lingnan-favorites',[],'array')),results:loadStore('lingnan-task-results',{}),notes:loadStore('lingnan-notes',{}),routeDone:loadStore('lingnan-route-completed',{}),phraseAssess:loadStore('lingnan-phrase-assess',{}),trace:loadStore('lingnan-trace',[],'array')};
/* 会话内 UI 状态（不入库）：方言卡语言跨页保留，编辑中的笔记 id 仅当前页有效 */
export var phraseLang=settings.phraseLang==='en'?'en':'zh';
export var editingNote='';
/* 跨标签页一致性：另一页清除或改写本机数据后（storage 事件只在非改动页触发），
   本页重读全部键并同步设置——否则旧内存状态会在下次 save() 时“复活”已被清除的记录 */
export function reloadState(){
  state.progress=loadStore('lingnan-progress',{});
  reloadObservations();
  state.sceneSteps=loadStore('lingnan-scene-steps',{});
  state.favorites=sanitizeFavorites(loadStore('lingnan-favorites',[],'array'));
  state.results=loadStore('lingnan-task-results',{});
  state.notes=loadStore('lingnan-notes',{});
  state.routeDone=loadStore('lingnan-route-completed',{});
  state.phraseAssess=loadStore('lingnan-phrase-assess',{});
  state.trace=loadStore('lingnan-trace',[],'array');
  settings=loadSettings();
  phraseLang=settings.phraseLang==='en'?'en':'zh';
}
export var TASK_TYPES={listening:'听辨',choice:'选择',matching:'配对',relation:'人物关系',route:'路线判断'};
export function setPhraseLang(v){phraseLang=v;settings.phraseLang=v;saveSettings()}
export function setEditingNote(v){editingNote=v}
export function setMotion(v){settings.motion=!!v;saveSettings()}
export function motionPref(){return !!settings.motion}
export function resetSession(){editingNote=''}
export function save(){try{localStorage.setItem('lingnan-progress',JSON.stringify(state.progress));localStorage.setItem('lingnan-scene-steps',JSON.stringify(state.sceneSteps));localStorage.setItem('lingnan-favorites',JSON.stringify(state.favorites));localStorage.setItem('lingnan-task-results',JSON.stringify(state.results));localStorage.setItem('lingnan-notes',JSON.stringify(state.notes));localStorage.setItem('lingnan-route-completed',JSON.stringify(state.routeDone));localStorage.setItem('lingnan-phrase-assess',JSON.stringify(state.phraseAssess));localStorage.setItem('lingnan-trace',JSON.stringify((state.trace||[]).slice(0,30)));return true}catch(e){/* 存储被禁或已满：保留会话内状态，但调用方必须显式处理失败 */return false}}
export function recordTrace(type,text,hash){
  if(!text)return;
  state.trace=loadStore('lingnan-trace',[],'array');
  var top=state.trace[0];
  if(top&&top.type===type&&top.text===text&&top.hash===(hash||''))return;
  state.trace.unshift({at:new Date().toISOString(),type:type||'visit',text:text,hash:hash||''});
  if(state.trace.length>30)state.trace.length=30;
  try{localStorage.setItem('lingnan-trace',JSON.stringify(state.trace));}catch(e){/* 足迹不影响学习进度保存。 */}
}

/* 英歌子应用同源完成桥：读取 yingge-progress / yingge-result，读满 4 章或完成 3 道回顾题即标记 embed:yingge 完成 */
export function syncYinggeBridge(){
  try{
    var prog=JSON.parse(localStorage.getItem('yingge-progress')||'null');
    var res=JSON.parse(localStorage.getItem('yingge-result')||'null');
    var chapters=prog&&prog.chapters&&typeof prog.chapters==='object'?Object.keys(prog.chapters).length:0;
    var reviews=res&&res.review&&typeof res.review==='object'?Object.keys(res.review).length:0;
    if(chapters>=4||reviews>=3){
      // 可选拓展只同步自身标记，不回填主线成果或重写其他记录。
      const key='lingnan-progress', progress=loadStore(key,{});
      const saved=progress['embed:yingge'];
      if(saved===true||saved?.done)return false;
      progress['embed:yingge']={done:true,at:prog&&prog.updatedAt?prog.updatedAt:new Date().toISOString()};
      localStorage.setItem(key,JSON.stringify(progress));
      state.progress=progress;
      return true;
    }
  }catch(e){}
  return false;
}

/* 路线完成条件：支持混合站点 stops[]（scene / building-3d / embed）与传统 scene_ids[] */
export function routeSatisfied(r, results=state.results, done=isDone){
  if(!r||!state.data)return false;
  var tasks=(state.data.tasks||[]).filter(function(t){return t.route_id===r.id});
  if(Array.isArray(r.stops)&&r.stops.length){
    var stopsOk=r.stops.every(function(st){
      if(!st||!st.id)return false;
      if(st.optional)return true;
      if(st.type==='building-3d')return done(st.progress_key||('route-gz-architecture:'+st.id));
      if(st.type==='embed')return done(st.progress_key||('embed:'+st.id));
      return done(st.id);
    });
    var sceneStops=r.stops.filter(function(st){return !st.type||st.type==='scene'});
    var tasksOk=tasks.length===sceneStops.length&&tasks.every(function(t){var v=results[t.id];return v&&typeof v==='object'&&typeof v.answer==='number'});
    return stopsOk&&tasksOk;
  }
  if(!Array.isArray(r.scene_ids)||!r.scene_ids.length)return false;
  var all=r.scene_ids.every(function(id){return done(id)});
  var submitted=tasks.length===r.scene_ids.length&&tasks.every(function(t){var v=results[t.id];return v&&typeof v==='object'&&typeof v.answer==='number'});
  return all&&submitted;
}
// 理解题选项独立保存。只有站点记录写入成功，才更新任务解锁所依据的进度。
export function saveSceneCompletion(id, mode){
  const key='lingnan-progress';
  let previous, wroteProgress=false;
  try{
    previous=localStorage.getItem(key);
    const progress=loadStore(key,{}), done=loadStore('lingnan-route-completed',{});
    const at=new Date().toISOString();
    progress[id]={done:true,mode,at};
    const route=routeForScene(id);
    const completes=route&&!done[route.id]&&routeSatisfied(route,state.results,key=>Boolean(observations[key]?.done||progress[key]===true||progress[key]?.done));
    localStorage.setItem(key,JSON.stringify(progress));
    wroteProgress=true;
    if(completes){
      done[route.id]=at;
      localStorage.setItem('lingnan-route-completed',JSON.stringify(done));
    }
    state.progress=progress;
    state.routeDone=done;
    return true;
  }catch(e){
    if(wroteProgress){
      try{if(previous===null)localStorage.removeItem(key);else localStorage.setItem(key,previous);}catch(restoreError){/* 不把未确认的进度发布到页面。 */}
    }
    return false;
  }
}
// 先写答案，再写新增成果；成果拒写时恢复原答案，保留页面当前选项供重试。
export function saveRouteTask(task, answer){
  const resultsKey='lingnan-task-results', doneKey='lingnan-route-completed';
  let previous, wroteAnswer=false;
  try{
    previous=localStorage.getItem(resultsKey);
    const results=loadStore(resultsKey,{}), done=loadStore(doneKey,{});
    const at=new Date().toISOString();
    results[task.id]={answer,at,attempts:(results[task.id]?.attempts||0)+1};
    const completes=!done[task.route_id]&&routeSatisfied(routeById(task.route_id),results);
    localStorage.setItem(resultsKey,JSON.stringify(results));
    wroteAnswer=true;
    if(completes){
      done[task.route_id]=at;
      localStorage.setItem(doneKey,JSON.stringify(done));
    }
    state.results=results;
    state.routeDone=done;
    return true;
  }catch(e){
    if(wroteAnswer){
      try{if(previous===null)localStorage.removeItem(resultsKey);else localStorage.setItem(resultsKey,previous);}catch(restoreError){/* 存储不可写，不在当前页面显示未确认的成果。 */}
    }
    return false;
  }
}
/* 撤销已不再成立的成果记录（F-12：清除场景进度后不能留下“没有浏览过但已完成”）；返回被撤销的路线名 */
export function pruneRouteDone(){
  var revoked=[];
  routes().forEach(function(r){if(state.routeDone[r.id]&&!routeSatisfied(r)){delete state.routeDone[r.id];revoked.push(r.name||r.id)}});
  return revoked;
}
export function understandingFeedback(s,steps){
  if(!steps.interaction)return '待提交';
  var choice=steps.understandingChoice,options=s.understanding_options||[];
  if(!Number.isInteger(choice)||options[choice]===undefined)return '已提交（旧记录未记录选项，可重新选择）';
  if(choice===s.understanding_answer)return '正确：'+options[choice];
  var attempts=steps.understandingAttempts||1;
  if(attempts<2)return '再想想（第 1 次尝试）：请回看上方图文与现场细节线索后再试一次；再次答错将给出参考答案。';
  return '再想想：对照图文，留意「'+options[s.understanding_answer]+'」。可以修改后再提交。';
}
function progressFor(id){return observations[id]?.done?observations[id]:state.progress[id]}
export function isDone(id){var v=progressFor(id);if(!v)return false;if(v===true)return true;return !!v.done}
export function doneAt(id){var v=progressFor(id);return v&&v!==true&&v.done&&v.at?v.at:null}
export function fmtDate(iso){if(!iso)return '—';var d=new Date(iso);return isNaN(d)?String(iso).slice(0,10):d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
export function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
/* 外链地址白名单：只放行 http(s)/blob/mailto 与站内相对地址，其余（javascript:/data: 等
   可执行 scheme）丢弃换 '#'。种子数据当前均为 https 与相对路径，这里挡住 scheme 从数据侧混入 */
export function safeUrl(u){var s=String(u==null?'':u);return /^(https?:|blob:|mailto:|#|\/|\.{1,2}\/)/i.test(s)||s.indexOf(':')<0?s:'#'}
export function scene(id){if(!state.data)return null;for(var i=0;i<state.data.scenes.length;i++)if(state.data.scenes[i].id===id)return state.data.scenes[i];return null}
export function region(id){if(!state.data)return null;for(var i=0;i<state.data.regions.length;i++)if(state.data.regions[i].id===id)return state.data.regions[i];return null}
export function phraseFor(id){if(!state.data)return null;for(var i=0;i<state.data.phrases.length;i++)if(state.data.phrases[i].id===id)return state.data.phrases[i];return null}
/* 跨页续学：在路线顺序中优先找已解锁、未提交的本站任务。 */
export function nextReadyTask(ids){
  return ids.filter(isDone).map(taskFor).find(t=>t&&!state.results[t.id]);
}
export function taskFor(id){if(!state.data)return null;for(var i=0;i<state.data.tasks.length;i++)if(state.data.tasks[i].scene_id===id)return state.data.tasks[i];return null}
export function routes(){return state.data&&Array.isArray(state.data.routes)?state.data.routes:[]}
export function routeById(id){var list=routes();for(var i=0;i<list.length;i++)if(list[i].id===id)return list[i];return null}
export function defaultRoute(){var list=routes();return list.length?list[0]:null}
export function routeForScene(sceneId){var list=routes();for(var i=0;i<list.length;i++){if(list[i].scene_ids&&list[i].scene_ids.indexOf(sceneId)>=0)return list[i]}return null}
export function fav(id){return state.favorites.indexOf(id)>=0}

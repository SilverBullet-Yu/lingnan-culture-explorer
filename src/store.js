/* 全局状态与本地存储：学习记录与界面设置。 */
import { CULTURES } from './atlas/config.js';
import { architectureRouteId, architectureStops, observationId, architectureReadingSlug, places } from './route-links.js';
/* 读出后按期望容器类型校验：键被改坏（旧版本残留、浏览器扩展或同源脚本写入）时
   回到空容器，而不是让渲染链路对非对象/非数组取值抛错、每次刷新都白屏 */
const failedReads=new Set();
function loadStore(key,fallback,kind){
  try{
    const raw=localStorage.getItem(key);
    if(raw===null){failedReads.delete(key);return fallback;}
    const value=JSON.parse(raw);
    if(kind==='array'?Array.isArray(value):value&&typeof value==='object'&&!Array.isArray(value)){
      failedReads.delete(key);
      return value;
    }
  }catch(e){/* 同样按读取失败处理，不把空档与损坏记录混为一谈。 */}
  failedReads.add(key);
  return fallback;
}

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
    if(failedReads.has(key)||storeReadFailed('progress'))return false;
    const old=legacy[id];
    if(!saved?.done&&old!==true&&!old?.done){
      localStorage.setItem(key,JSON.stringify({done:true,at:new Date().toISOString()}));
    }
    state.progress=selectRecords('progress',legacy);
    reloadObservations();
    return true;
  }catch(e){return false;}
}
// 先写小结，再写成果；成果落盘后才更新内存，不调用全量 save()。
export function saveArchitectureCompare(text, complete){
  const note={text,at:new Date().toISOString()};
  try{
    const notes={...loadStore('lingnan-notes',{}),[architectureRouteId]:note};
    const done=complete?loadStore('lingnan-route-completed',{}):null;
    if(storeReadFailed('notes')||(complete&&storeReadFailed('routeDone')))return false;
    localStorage.setItem('lingnan-notes',JSON.stringify(notes));
    state.notes=selectRecords('notes',notes);
    if(complete){
      if(!done[architectureRouteId]){
        done[architectureRouteId]=note.at;
        localStorage.setItem('lingnan-route-completed',JSON.stringify(done));
      }
      state.routeDone=selectRecords('routeDone',done);
    }
    return true;
  }catch(e){return false;}
}
export function clearObservations(){
  observationKeys.forEach(id=>localStorage.removeItem(observationStoragePrefix+id));
  reloadObservations();
}

/* 界面设置（跨刷新保留；清除学习记录时不清除） */
var defaultSettings={motion:false};
function loadSettings(){
  var s=loadStore('lingnan-settings',{});
  if(!s||typeof s!=='object'||Array.isArray(s))s={};
  Object.keys(defaultSettings).forEach(function(k){if(s[k]===undefined)s[k]=defaultSettings[k]});
  return s;
}
// 以当次加载的课程和站点确定记录归属。共用存储中不属于当前课程的部分只在写回时原样保留。
function currentRoute(id){return id===architectureRouteId||!!routeById(id);}
function currentFavorite(id){
  return typeof id==='string'&&(currentRoute(id)||!!scene(id)||!!phraseFor(id)
    ||(id.startsWith('card:')&&!!scene(id.slice(5)))
    ||(id.startsWith('photo:')&&Object.hasOwn(CULTURES,id.slice(6))));
}
function currentTrace(item){
  if(typeof item?.text!=='string')return false;
  const hash=item.hash;
  if(typeof hash!=='string'||!hash.startsWith('#'))return true;
  const [page,id,step,...extra]=hash.slice(1).split('/');
  if(extra.length)return false;
  if(page==='scene')return !!scene(id)&&(!step||step==='task');
  if(page==='building')return !step&&architectureStops.some(stop=>stop.id===id);
  if(page==='route')return currentRoute(id)&&(!step||id===architectureRouteId&&['compare',architectureReadingSlug].includes(step));
  return Object.hasOwn(places,hash)||['#home','#regions','#topics','#me','#workshop','#food-quiz'].includes(hash);
}
const belongs={
  progress:id=>!!scene(id)||observationKeys.includes(id),
  sceneSteps:id=>!!scene(id),
  notes:id=>!!scene(id)||currentRoute(id),
  results:id=>state.data?.tasks.some(task=>task.id===id),
  routeDone:currentRoute,
  phraseAssess:id=>!!phraseFor(id),
  favorites:currentFavorite,
  trace:currentTrace,
};
function selectRecords(field,records,current=true){
  const matches=value=>Boolean(belongs[field](value))===current;
  if(Array.isArray(records))return records.filter(matches);
  return Object.fromEntries(Object.entries(records).filter(([id])=>matches(id)));
}
function readRecords(field){
  const array=field==='favorites'||field==='trace';
  const records=loadStore(SAVE_KEYS[field],array?[]:{},array?'array':'object');
  const selected=selectRecords(field,records);
  return field==='favorites'?[...new Set(selected)]:selected;
}
function preservedRecords(field,raw){
  const array=field==='favorites'||field==='trace';
  if(raw===null)return array?[]:{};
  const records=JSON.parse(raw);
  if(!records||typeof records!=='object'||Array.isArray(records)!==array)throw new Error('学习记录格式异常');
  return selectRecords(field,records,false);
}
function mergedRecords(field,previous){
  const preserved=preservedRecords(field,previous);
  return Array.isArray(preserved)?state[field].concat(preserved):{...preserved,...state[field]};
}
export function clearCurrentRecords(){
  for(const [field,key] of Object.entries(SAVE_KEYS)){
    const raw=localStorage.getItem(key);
    if(raw===null)continue;
    const keep=preservedRecords(field,raw);
    if(!Object.keys(keep).length)localStorage.removeItem(key);
    else if(JSON.stringify(keep)!==raw)localStorage.setItem(key,JSON.stringify(keep));
  }
}
var settings=loadSettings();
function saveSettings(){try{localStorage.setItem('lingnan-settings',JSON.stringify(settings))}catch(e){/* 存储不可用时保留会话内设置 */}}

export var state={atlas:{culture:'guangfu',topic:'all'},data:null,progress:{},sceneSteps:{},favorites:[],results:{},notes:{},routeDone:{},phraseAssess:{},trace:[]};
/* 会话内 UI 状态（不入库）：编辑中的笔记 id 仅当前页有效 */
export var editingNote='';
/* 跨标签页一致性：另一页清除或改写本机数据后（storage 事件只在非改动页触发），
   本页重读全部键并同步设置——否则旧内存状态会在下次 save() 时“复活”已被清除的记录 */
export function reloadState(){
  for(const field of Object.keys(SAVE_KEYS))state[field]=readRecords(field);
  reloadObservations();
  settings=loadSettings();
}
export var TASK_TYPES={listening:'听辨',choice:'选择',matching:'配对',relation:'人物关系',route:'路线判断'};
export function setEditingNote(v){editingNote=v}
export function setMotion(v){settings.motion=!!v;saveSettings()}
export function motionPref(){return !!settings.motion}
export function resetSession(){editingNote=''}
// 只写本次操作涉及的记录，避免旧快照覆盖其他标签页的更新。足迹由 recordTrace 单独写入。
const SAVE_KEYS={
  progress:'lingnan-progress', sceneSteps:'lingnan-scene-steps', favorites:'lingnan-favorites',
  results:'lingnan-task-results', notes:'lingnan-notes', routeDone:'lingnan-route-completed',
  phraseAssess:'lingnan-phrase-assess', trace:'lingnan-trace',
};
// 最近一次读取结果，按 save 的字段名查询；建筑分站独立于共用的 progress。
export function storeReadFailed(...fields){
  return fields.some(field=>field==='observations'
    ? observationKeys.some(id=>failedReads.has(observationStoragePrefix+id))
    : failedReads.has(SAVE_KEYS[field]));
}
export function save(...fields){
  // 读取失败时的空容器只供展示，不能用它覆盖未能读取的原档。
  if(storeReadFailed(...fields))return false;
  const written=[];
  try{
    for(const field of fields){
      const key=SAVE_KEYS[field];
      const previous=localStorage.getItem(key);
      const value=JSON.stringify(mergedRecords(field,previous));
      if(previous===value)continue;
      localStorage.setItem(key,value);
      written.push({key,previous});
    }
    return true;
  }catch(e){
    for(const {key,previous} of written.reverse()){
      try{
        if(previous===null)localStorage.removeItem(key);
        else localStorage.setItem(key,previous);
      }catch(restoreError){/* 调用方提示保存失败。 */}
    }
    return false;
  }
}

export function saveNote(id,text){
  const previous=state.notes;
  state.notes=readRecords('notes');
  if(text)state.notes[id]={text,at:new Date().toISOString()};
  else delete state.notes[id];
  if(save('notes'))return true;
  state.notes=previous;
  return false;
}
export function recordTrace(type,text,hash){
  if(!text)return;
  state.trace=readRecords('trace');
  var top=state.trace[0];
  if(top&&top.type===type&&top.text===text&&top.hash===(hash||''))return;
  state.trace.unshift({at:new Date().toISOString(),type:type||'visit',text:text,hash:hash||''});
  if(state.trace.length>30)state.trace.length=30;
  save('trace');
}

// 与路线完成判据一致：下标 0 和答错都算提交，只有记录对象不算。
export function taskSubmitted(result){
  return result!==null&&typeof result==='object'&&typeof result.answer==='number';
}
// 仅遮蔽与缺答记录冲突的成果，不改写原日期，也不撤销只有成果日期的历史档案。
export function routeCompletedAt(id){
  const at=state.routeDone[id];
  if(at&&state.data?.tasks?.some(t=>t.route_id===id&&Object.hasOwn(state.results,t.id)&&!taskSubmitted(state.results[t.id])))return '';
  return at;
}

/* 路线完成条件：支持混合站点 stops[]（scene / building-3d）与传统 scene_ids[] */
export function routeSatisfied(r, results=state.results, done=isDone){
  if(!r||!state.data)return false;
  var tasks=(state.data.tasks||[]).filter(function(t){return t.route_id===r.id});
  if(Array.isArray(r.stops)&&r.stops.length){
    var stopsOk=r.stops.every(function(st){
      if(!st||!st.id)return false;
      if(st.optional)return true;
      if(st.type==='building-3d')return done(st.progress_key||('route-gz-architecture:'+st.id));
      return done(st.id);
    });
    var sceneStops=r.stops.filter(function(st){return !st.type||st.type==='scene'});
    var tasksOk=tasks.length===sceneStops.length&&tasks.every(t=>taskSubmitted(results[t.id]));
    return stopsOk&&tasksOk;
  }
  if(!Array.isArray(r.scene_ids)||!r.scene_ids.length)return false;
  var all=r.scene_ids.every(function(id){return done(id)});
  var submitted=tasks.length===r.scene_ids.length&&tasks.every(t=>taskSubmitted(results[t.id]));
  return all&&submitted;
}
// 无版号是旧题。只在回看时取出当时的题面，绝不把旧下标套到新题上。
export function recordedTask(task, result){
  if(!result)return null;
  if((result.version??1)===(task.version??1))return task;
  return (result.version??1)===1 ? task.previous : null;
}
// 每站只提交一次。沿用多键保存的回滚逻辑，答题记录、站点和路线成果一起生效。
export function saveRouteTask(task, answer){
  if(!Number.isInteger(answer)||task.options[answer]===undefined)return false;
  const previous={results:state.results,progress:state.progress,routeDone:state.routeDone};
  const results=readRecords('results'),progress=readRecords('progress'),routeDone=readRecords('routeDone');
  if(storeReadFailed('results','progress','routeDone'))return false;
  const last=results[task.id],at=new Date().toISOString();
  const sameQuestion=taskSubmitted(last)&&recordedTask(task,last)===task&&task.options[last.answer]!==undefined;
  const attempts=sameQuestion&&Number.isSafeInteger(last.attempts)&&last.attempts>0?last.attempts:0;
  results[task.id]={answer,at,attempts:attempts+1,version:task.version??1};
  if(attempts&&last.answer===task.answer&&answer!==task.answer)results[task.id].firstError=true;
  Object.assign(state,{results,progress,routeDone});
  if(!isDone(task.scene_id))progress[task.scene_id]={done:true,mode:'task',at};
  if(!routeDone[task.route_id]&&routeSatisfied(routeById(task.route_id)))routeDone[task.route_id]=at;
  if(save('results','progress','routeDone'))return true;
  Object.assign(state,previous);
  return false;
}
/* 撤销已不再成立的成果记录（F-12：清除场景进度后不能留下“没有浏览过但已完成”）；返回被撤销的路线名 */
export function pruneRouteDone(){
  var revoked=[];
  routes().forEach(function(r){if(state.routeDone[r.id]&&!routeSatisfied(r)){delete state.routeDone[r.id];revoked.push(r.name||r.id)}});
  return revoked;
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
  return ids.filter(isDone).map(taskFor).find(t=>t&&!taskSubmitted(state.results[t.id]));
}
export function taskFor(id){if(!state.data)return null;for(var i=0;i<state.data.tasks.length;i++)if(state.data.tasks[i].scene_id===id)return state.data.tasks[i];return null}
export function routes(){return state.data&&Array.isArray(state.data.routes)?state.data.routes:[]}
export function routeById(id){var list=routes();for(var i=0;i<list.length;i++)if(list[i].id===id)return list[i];return null}
export function routeForScene(sceneId){var list=routes();for(var i=0;i<list.length;i++){if(list[i].scene_ids&&list[i].scene_ids.indexOf(sceneId)>=0)return list[i]}return null}
export function fav(id){return state.favorites.indexOf(id)>=0}

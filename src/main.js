/* 入口：样式、首次使用提示条、hash 路由与种子数据加载。
   首屏不等种子数据：#home 用预计算地图数据立即渲染，其余区块在数据到达后填充。 */
import './styles/styles.css';
import './styles/map.css';
import './styles/photo.css';
import './styles/atlas3d.css';
import './styles/editorial.css';
import './storage-notice.js';
import './audio/recorder.js';
import { state, save, resetSession, setPhraseLang, setEditingNote, phraseLang, isDone, scene, taskFor, fav, routes, checkRoute, pruneRouteDone, setMotion, motionPref, defaultRoute, esc, safeUrl, reloadState } from './store.js';
import { atlasMarkup, mountAtlas, disposeAtlas } from './atlas/render.js';

import { home } from './pages/home.js';
import { regions } from './pages/regions.js';
import { route } from './pages/route.js';
import { scenePage } from './pages/scene.js';
import { me, clearAll } from './pages/me.js';
import { culturePage } from './pages/culture.js';
import { regionPage } from './pages/region.js';
import { topicsPage } from './pages/topics.js';
import { missingPage } from './pages/missing.js';

/* 三维地图层按需加载：three 单独成块（约 240KB gzip），首屏不等它；
   层加载完成后由 syncAtlas3D 接管「路由 → 镜头位姿」 */
var atlas3d=null, atlas3dRoute='home', atlas3dParam='';
function syncAtlas3D(route,param){
  atlas3dRoute=route||'home';atlas3dParam=param||'';
  if(atlas3d)atlas3d.syncAtlas3D(atlas3dRoute,atlas3dParam);
}
import('./atlas3d/index.js').then(function(mod){
  atlas3d=mod;
  mod.initAtlas3D();
  /* 三维层是异步加载的：加载期间发生的路由变化要先存着，层就绪后补一次，
     否则带深链首开（例如 #route/route-food-street）会退回总览位姿 */
  mod.syncAtlas3D(atlas3dRoute,atlas3dParam);
}).catch(function(error){console.warn('[atlas3d] 模块加载失败，继续使用 SVG 地图：',error)});

var app=document.getElementById('app');
function shell(x){return '<div>'+x+'</div>'}
function toggle(id){if(fav(id))state.favorites=state.favorites.filter(function(x){return x!==id});else state.favorites.push(id);save();render()}
function syncNav(p0){document.querySelectorAll('nav a').forEach(function(a){var current=a.hash==='#'+p0||(p0==='culture'&&a.hash==='#home')||(p0==='region'&&a.hash==='#regions')||(p0==='scene'&&a.hash==='#route');if(current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}

var autoTimer=0;
function markSceneDone(id,rerender){
  if(!id||isDone(id))return;
  state.progress[id]={done:true,at:new Date().toISOString()};
  checkRoute();save();
  if(rerender){render();return}
  var tag=document.querySelector('[data-scene-status="'+id+'"]');if(tag)tag.textContent=tag.textContent.replace('未完成','已完成');
  var btn=document.getElementById('done');if(btn){btn.textContent='已完成 ✓';btn.disabled=true}
  var hint=document.querySelector('.auto-done-hint');if(hint)hint.textContent='已记为完成；进度已保存在本机浏览器。';
}
function scheduleAutoDone(id){
  if(autoTimer){clearTimeout(autoTimer);autoTimer=0}
  /* 场景不存在时不计时：否则 #scene/任意拼写 4 秒后会写入垃圾进度键，并出现在“我的探索 · 已完成场景”里 */
  if(!id||!scene(id)||isDone(id))return;
  autoTimer=setTimeout(function(){
    autoTimer=0;
    if(location.hash!=='#scene/'+id)return;
    if(document.visibilityState==='hidden')return;
    markSceneDone(id,false);
  },4000);
}

function normQ(s){return String(s||'').toLowerCase().replace(/[\s，。！？、；：“”‘’（）()《》〈〉·…,.!?;:'"\-]/g,'')}
function scoreQA(q,question){
  var n=normQ(question),score=0;
  (q.keywords||[]).forEach(function(k){var nk=normQ(k);if(nk&&n.indexOf(nk)>=0)score+=Math.max(2,nk.length)});
  var qn=normQ(q.question);
  for(var i=0;i<qn.length-1;i++){if(n.indexOf(qn.slice(i,i+2))>=0)score+=1}
  return score;
}
function askQA(question){
  var id=location.hash.split('/')[1];
  var list=(state.data&&state.data.qa?state.data.qa:[]).filter(function(q){return q.scene_id===id});
  var box=document.getElementById('qa-result');if(!box)return;
  if(!normQ(question)){box.className='qa-result warn';box.innerHTML='<b>请先输入一个问题</b><p>可以点下方建议问题，或围绕本场景的地点、人物、物件与故事提问。</p>';return}
  var best=null,bestScore=0;
  list.forEach(function(q){var s=scoreQA(q,question);if(s>bestScore){bestScore=s;best=q}});
  if(best&&bestScore>=2){
    box.className='qa-result good';
    box.innerHTML='<b>回答</b><p>'+esc(best.answer)+'</p><p class="muted">来源：'+esc(best.source)+(best.source_url?' · <a href="'+esc(safeUrl(best.source_url))+'" target="_blank" rel="noopener noreferrer">场景图片来源 ↗</a>':'')+'</p>';
  }else{
    box.className='qa-result warn';
    /* 兜底链接只指向真实场景：id 取自地址栏，拼写错误时退回路线列表 */
    var back=scene(id)?'#scene/'+esc(id):'#route';
    box.innerHTML='<b>当前内容暂未覆盖</b><p>这个问题还没有审核过的答案。可以回到上方场景图文卡，或换一个与场景有关的问题。</p><p class="muted"><a href="'+back+'">回到场景内容</a></p>';
  }
}

/* 业务路由名；静态骨架内的锚点（如 index.html 的“跳到主要内容”→ #main-content）不属于它们 */
var ROUTES=['home','regions','topics','route','scene','me','culture','region'];
var lastRoute='';

function render(){
  if(autoTimer){clearTimeout(autoTimer);autoTimer=0}
  var h=location.hash.slice(1)||'home';var p=h.split('/');
  /* 命中 #main-content / #app 这类页面内锚点时回到上一个有效路由：
     直接走 dispatch 会被当成无效地址渲染成引导页，把整页内容（含焦点目标）替换掉 */
  if(h&&ROUTES.indexOf(p[0])<0&&document.getElementById(p[0])){location.hash=lastRoute||'#home';return}
  if(ROUTES.indexOf(p[0])>=0)lastRoute='#'+h;
  disposeAtlas();
  if(!state.data){
    if(p[0]==='home'){
      app.innerHTML=shell(atlasMarkup()+'<p class="empty" style="margin-top:18px">正在展开岭南文化地图…</p>');
      mountAtlas();
      syncAtlas3D(p[0],'');
      syncNav(p[0]);
    }else{
      app.innerHTML='<div class="empty">正在展开岭南文化地图…</div>';
      app.setAttribute('aria-busy','true');
    }
    return;
  }
  var html=p[0]==='home'?home():p[0]==='regions'?regions():p[0]==='topics'?topicsPage(p[1]):p[0]==='route'?route(p[1]):p[0]==='scene'?scenePage(p[1]):p[0]==='me'?me():p[0]==='culture'?culturePage(p[1]):p[0]==='region'?regionPage(p[1]):missingPage('页面');
  app.innerHTML=shell(html);
  app.setAttribute('aria-busy','false');
  bind();
  mountAtlas();
  syncAtlas3D(p[0],p[1]);
  syncNav(p[0]);
  if(p[0]==='scene')scheduleAutoDone(p[1]);
}

function bind(){
  document.querySelectorAll('[data-culture-topic]').forEach(function(button){button.onclick=function(){state.atlas.topic=button.dataset.cultureTopic;render()}});
  document.querySelectorAll('[data-fav]').forEach(function(x){x.onclick=function(e){e.preventDefault();e.stopPropagation();toggle(x.dataset.fav)}});
  document.querySelectorAll('[data-remove]').forEach(function(x){x.onclick=function(){
    var id=x.dataset.remove,s=scene(id),t=taskFor(id);
    var resetTask=!!(t&&state.results[t.id]);
    var revoke=routes().filter(function(r){return state.routeDone[r.id]&&Array.isArray(r.scene_ids)&&r.scene_ids.indexOf(id)>=0}).map(function(r){return r.name||r.id});
    var msg='移除「'+(s?s.title:id)+'」的浏览记录？';
    if(resetTask)msg+='该场景已提交的任务结果会一并清除。';
    if(revoke.length)msg+='清除后「'+revoke.join('、')+'」不再满足完成条件（场景未全部完成），其成果记录会被撤销。';
    msg+='删除后不可恢复，学习进度只影响这一条场景。';
    if(!confirm(msg))return;
    delete state.progress[id];
    if(resetTask)delete state.results[t.id];
    pruneRouteDone();
    save();render();
  }});
  document.querySelectorAll('[data-note]').forEach(function(x){x.onclick=function(){var el=document.getElementById('note-text');var t=el?el.value.replace(/^\s+|\s+$/g,''):'';if(t)state.notes[x.dataset.note]={text:t,at:new Date().toISOString()};else delete state.notes[x.dataset.note];save();render()}});
  var b=document.getElementById('done');
  if(b)b.onclick=function(){var id=location.hash.split('/')[1];markSceneDone(id,true)};
  b=document.getElementById('phrase-lang');
  if(b)b.onclick=function(){setPhraseLang(phraseLang==='en'?'zh':'en');render()};
  var sub=document.getElementById('task-submit');
  if(sub)sub.onclick=function(){
    var t=taskFor(location.hash.split('/')[1]);
    var sel=document.querySelector('#task-card .option.selected');
    var box=document.getElementById('task-result');
    if(!box||!t)return;
    if(!sel){box.hidden=false;box.className='result warn';box.textContent='请先选择一个选项，再点「提交答案」。';return}
    state.results[t.id]={answer:Number(sel.dataset.a),at:new Date().toISOString()};
    checkRoute();save();render();
  };
  document.querySelectorAll('#task-card .option').forEach(function(x){x.onclick=function(){document.querySelectorAll('#task-card .option').forEach(function(y){y.classList.remove('selected')});x.classList.add('selected')}});
  document.querySelectorAll('[data-note-edit]').forEach(function(x){x.onclick=function(){setEditingNote(x.dataset.noteEdit);render()}});
  document.querySelectorAll('[data-note-cancel]').forEach(function(x){x.onclick=function(){setEditingNote('');render()}});
  document.querySelectorAll('[data-note-del]').forEach(function(x){x.onclick=function(){if(confirm('删除这条笔记？删除后不可恢复。')){delete state.notes[x.dataset.noteDel];save();render()}}});
  document.querySelectorAll('[data-note-save]').forEach(function(x){x.onclick=function(){var el=document.getElementById('edit-note-text');var t=el?el.value.replace(/^\s+|\s+$/g,''):'';if(t)state.notes[x.dataset.noteSave]={text:t,at:new Date().toISOString()};else delete state.notes[x.dataset.noteSave];setEditingNote('');save();render()}});
  document.querySelectorAll('[data-result-del]').forEach(function(x){x.onclick=function(){if(confirm('删除这条任务结果？删除后不可恢复；已完成路线的成果记录会保留。')){delete state.results[x.dataset.resultDel];save();render()}}});
  document.querySelectorAll('[data-route-del]').forEach(function(x){x.onclick=function(){if(confirm('删除这条路线成果记录？删除后不可恢复；学习进度与任务结果不受影响。')){delete state.routeDone[x.dataset.routeDel];save();render()}}});
  document.querySelectorAll('[data-route-reset]').forEach(function(x){x.onclick=function(){if(confirm('重做本路线全部任务？已提交的任务结果会被清除，路线成果记录保留。')){var rid=x.dataset.routeReset;Object.keys(state.results).forEach(function(tid){var t=null;for(var i=0;i<state.data.tasks.length;i++)if(state.data.tasks[i].id===tid)t=state.data.tasks[i];if(t&&t.route_id===rid)delete state.results[tid]});save();render()}}});
  var ca=document.getElementById('clear-all');
  if(ca)ca.onclick=clearAll;
  var qaForm=document.getElementById('qa-form');
  if(qaForm)qaForm.onsubmit=function(e){e.preventDefault();var input=document.getElementById('qa-input');askQA(input?input.value:'')};
  document.querySelectorAll('[data-qa-suggest]').forEach(function(x){x.onclick=function(){var input=document.getElementById('qa-input');if(input)input.value=x.dataset.qaSuggest;askQA(x.dataset.qaSuggest)}});
}

function applyMotion(on){document.body.classList.toggle('reduced-motion',on);var btn=document.getElementById('motion');if(btn){btn.setAttribute('aria-pressed',String(on));btn.textContent=on?'恢复动效':'减少动效'}}
applyMotion(motionPref());
document.getElementById('motion').onclick=function(){var on=!document.body.classList.contains('reduced-motion');applyMotion(on);setMotion(on)};

render();
/* 页面切换柔转（View Transitions，渐进增强）：仅 hash 路由切换走 startViewTransition，
   同页重渲（收藏、笔记、释义切换等）不产生过渡；减少动效（手动开关或系统偏好）
   或浏览器不支持时直接重渲，F-13 两条关闭通道不受影响 */
/* 回顶与焦点/标题更新必须等新 DOM 就绪：VT 下 render 异步执行，若跟在
   routeRender() 调用之后同步执行，拿到的是即将被替换的旧页面 h1 */
function settlePage(){
  window.scrollTo(0,0);
  var heading=app.querySelector('h1');
  if(heading){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});document.title=heading.textContent+' · 岭南游纪'}
}
function routeRender(){
  var reduced=document.body.classList.contains('reduced-motion')||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduced&&document.startViewTransition)document.startViewTransition(function(){render();settlePage()});
  else{render();settlePage()}
}
window.addEventListener('hashchange',function(){if(autoTimer){clearTimeout(autoTimer);autoTimer=0}resetSession();routeRender()});
/* 加载失败不逼用户整页刷新：页内一键重试（验收演示时直接恢复，不用碰开发者工具） */
function loadSeedFailed(){
  app.setAttribute('aria-busy','false');
  app.innerHTML='<div class="empty">种子数据加载失败，请在 原型/ 目录运行 npm run dev（或 npm run preview）后访问对应本地地址。<br><button class="btn" id="seed-retry" style="margin-top:12px">重试加载</button></div>';
  var retry=document.getElementById('seed-retry');if(retry)retry.onclick=loadSeed;
}
function loadSeed(){fetch('assets/seed-data.json').then(function(r){return r.json()}).then(function(d){state.data=d;state.favorites=state.favorites.filter(function(x,i,a){return a.indexOf(x)===i}).map(function(x){return x==='route'?(defaultRoute()?defaultRoute().id:x):x}).filter(function(x,i,a){return a.indexOf(x)===i});save();render()}).catch(loadSeedFailed)}
loadSeed();
loadSeed();
/* 跨标签页一致性：其他标签页清除或改写本机数据（storage 事件不在改动页自身触发）时，
   重读状态并重渲——否则本页旧内存状态会在下次保存时“复活”已被清除的记录 */
window.addEventListener('storage',function(e){
  if(e.key&&e.key.indexOf('lingnan-')!==0)return;
  reloadState();
  applyMotion(motionPref());
  render();
});

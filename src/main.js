/* 入口：样式、首次使用提示条、hash 路由与种子数据加载。
   #home 为沉浸式地图；#atlas 保留既有完整地图深链。 */
import './styles/base.css';
import './styles/immersive-home.css';
import './styles/workshop.css';
import './styles/food-quiz.css';
import './storage-notice.js';
import './audio/recorder.js';
import './audio/scene-completion.js';
import { syncMusic } from './audio/bgm.js';
import { state, save, saveNote, saveArchitectureCompare, saveRouteTask, routeCompletedAt, resetSession, setPhraseLang, setEditingNote, phraseLang, isDone, scene, phraseFor, taskFor, fav, routes, pruneRouteDone, setMotion, motionPref, esc, reloadState, fmtDate, recordTrace } from './store.js';
import { syncHud } from './pages/hud.js';
import { atlasMarkup, mountAtlas, disposeAtlas } from './atlas/render.js';
import { bindReviews, mountLearningAI } from './learning-ai.js';

import './styles/desktop-journal.css';
import { journalShell } from './pages/journal-shell.js';
import { home, bindHome } from './pages/home.js';
import { bindExplore, placeExplore } from './pages/guangzhou-explore.js';
import { recordTravel, TRAVEL_KEY } from './travel.js';
import { bindLens } from './pages/lens.js';
import { bindItinerary, itinerary } from './pages/itinerary.js';
import { syncFullscreen, journeyNotice, journeyConfirm } from './journey-ui.js';
import { visit, rememberVisit, captureEntry, enterVisit, restoreEntry } from './visit.js';
import { regions, bindRegions } from './pages/regions.js';
import { route } from './pages/route.js';
import { bindSceneStudy, scenePage, syncSceneNext, taskResultHtml } from './pages/scene.js';
import { me, clearAll, routeFavCount, noteRecordHtml } from './pages/me.js';
import { buildingPage, bindBuildingPage, syncArchitectureRoute, syncBuildingProgress } from './pages/guangzhou-architecture.js';
import { yinggeRouteId, architectureStops, architectureRouteHash, architectureCompareHash, architectureRouteId, architectureReadingSlug, places, observationId, noAtlas3DRoutes } from './route-links.js';
import { isGuide } from './pages/directory.js';
import { missingPage } from './pages/missing.js';
import { h5Section, bindField } from './pages/h5-sections.js';
import { workshopPage } from './pages/workshop.js';
import { foodQuizPage } from './pages/food-quiz.js';
import { syncWorkshopRecord } from './pages/field-me.js';
import { readQuizRecord } from './food/quiz/record.js';
import { readWorkshopCloth, describeWorkshopCloth } from './workshop-api.js';
import './styles/bgm.css';

/* 三维地图层按需加载：three 单独成块（约 240KB gzip），首屏不等它；
   层加载完成后由 syncAtlas3D 接管「路由 → 镜头位姿」 */
var atlas3d=null, atlas3dRoute='home', atlas3dParam='';
function syncAtlas3D(route,param){
  atlas3dRoute=route||'home';atlas3dParam=param||'';
  if(atlas3d)atlas3d.syncAtlas3D(atlas3dRoute,atlas3dParam);
}
var forceSvgMap=false;
try{forceSvgMap=new URLSearchParams(window.location.search).get('map')==='svg'}catch(e){}
/* 三维层按需加载：首页用纸图、syncAtlas3D 对不需要底图的路由直接移除画布，所以这些路由首屏不请求 three；
   其余路由都把 3D 当底图，切换时立即加载。 */
function currentRoute(){return (location.hash||'').replace(/^#/,'').split('/')[0]||'home'}
function loadAtlas3D(){
  if(atlas3d||forceSvgMap)return Promise.resolve(atlas3d);
  return import('./atlas3d/index.js').then(function(mod){
    if(atlas3d)return atlas3d;
    atlas3d=mod;
    mod.initAtlas3D();
    /* 三维层是异步加载的：加载期间发生的路由变化要先存着，层就绪后补一次，
       否则带深链首开（例如 #route/route-yingge-before）会退回总览位姿 */
    mod.syncAtlas3D(atlas3dRoute,atlas3dParam);
    return atlas3d;
  }).catch(function(error){console.warn('[atlas3d] 模块加载失败，继续使用 SVG 地图：',error);return null});
}
if(!forceSvgMap){
  var firstRoute=(location.hash||'').replace(/^#/,'').split('/')[0]||'home';
  if(noAtlas3DRoutes.indexOf(firstRoute)<0){
    loadAtlas3D();
  }else{
    /* 首页：纸图不挂画布，先不下载 three。停留 5 秒后再用空闲时间预热，
       避开首屏样式、主包和地图几何的带宽竞争；5 秒内就跳走的，hashchange 立即加载。
       工坊与美食合成猜菜是全屏内嵌文档，不预热。 */
    window.addEventListener('hashchange',function(){if(noAtlas3DRoutes.indexOf(currentRoute())<0)loadAtlas3D()});
    if(firstRoute==='home')window.addEventListener('load',function(){
      setTimeout(function(){
        const preheat=()=>{ if(currentRoute()==='home')return loadAtlas3D(); };
        if('requestIdleCallback' in window)requestIdleCallback(preheat,{timeout:4000});
        else preheat();
      },5000);
    },{once:true});
  }
}

var app=document.getElementById('app');
function shell(x){return '<div>'+x+'</div>'}

/* ---------- 操作级局部更新：收藏 / 笔记 / 任务 ----------
   这三类操作不改变路由，只更新受影响的 DOM，不再整页重建 #app：
   触发控件不被替换（焦点保留），笔记草稿与光标不丢，<audio> 不被销毁。 */
/* 写操作失败统一提示：必须显式告诉用户未保存，不能用界面状态冒充成功。 */
function saveFailed(message){journeyNotice('本机存储不可用：'+message+'，请检查浏览器存储权限后重试。')}
function toggle(id){
  var on=!fav(id), before=state.favorites;
  state.favorites=on?before.concat(id):before.filter(function(x){return x!==id});
  if(!save('favorites')){state.favorites=before;saveFailed('收藏未保存');return}
  var favScene=scene(id);
  recordTrace('fav',(on?'收藏':'取消收藏')+'「'+(favScene?favScene.title.split('：')[0]:id)+'」',favScene?'#scene/'+id:'');
  syncFavorite(id,on);
  var hp=(location.hash.slice(1)||'home').split('/');
  syncHud(hp[0],hp[1]);
}
/* 收藏状态：同一 id 在页面上可能出现在多个位置（收藏按钮、图文卡角标、我的探索列表） */
function syncFavorite(id,on){
  document.querySelectorAll('[data-fav]').forEach(function(btn){
    if(btn.dataset.fav!==id)return;
    if(btn.classList.contains('mini-btn')){removeFavoriteRow(btn);return}
    if(btn.classList.contains('fav-chip'))btn.classList.toggle('on',on);
    if(btn.hasAttribute('aria-pressed'))btn.setAttribute('aria-pressed',String(on));
    var text=on?btn.dataset.favOn:btn.dataset.favOff;
    if(text)btn.textContent=text;
  });
  syncFavoriteCounts();
}
function syncFavoriteCounts(){
  document.querySelectorAll('#fav-count, [data-fav-count]').forEach(function(el){el.textContent=String(state.favorites.length)});
  document.querySelectorAll('[data-route-fav]').forEach(function(el){el.textContent=String(routeFavCount(el.dataset.routeFav))});
}
/* 「我的探索」的收藏明细：移除单条记录与所在的记录行 */
function removeFavoriteRow(btn){
  var row=btn.closest('.record');if(!row)return;
  var card=row.parentElement;
  var heading=card?card.querySelector('h3'):null;
  var headingText=heading?heading.textContent:'收藏';
  var next=row.nextElementSibling||row.previousElementSibling;
  row.remove();
  if(card&&!card.querySelector('.record')){
    card.textContent='';
    var h=document.createElement('h3');h.textContent=headingText;card.appendChild(h);
    var p=document.createElement('p');p.className='muted';p.textContent='暂无收藏。';card.appendChild(p);
  }
  /* 触发按钮已随记录行移除，焦点交给同组下一条移除按钮；组内没有记录时交给分组卡片 */
  var target=next?next.querySelector('[data-fav]'):null;
  if(target)target.focus();
  else if(card){card.setAttribute('tabindex','-1');card.focus({preventScroll:true})}
}
/* 笔记保存：只改「最后更新」与按钮文案，textarea 保持原值，草稿与光标不受影响 */
function syncNote(id){
  var btn=document.querySelector('[data-note]');
  if(!btn||btn.dataset.note!==id)return;
  var note=state.notes[id];
  var card=btn.closest('.card');
  var meta=card?card.querySelector('p.muted'):null;
  if(meta)meta.textContent=note&&note.at?'最后更新：'+fmtDate(note.at):'笔记仅保存在本机浏览器。';
  btn.textContent=note?'更新笔记':'保存笔记';
}
/* 任务提交：支架式反馈（首次答错先给线索，二次答错再展示解析） */
function syncTaskResult(t){
  var res=state.results[t.id];if(!res)return;
  var ok=res.answer===t.answer;
  var box=document.getElementById('task-result');
  if(box){
    box.hidden=false;
    box.setAttribute('aria-live','polite');
    box.className='result '+(ok?'good':'bad');
    box.innerHTML=taskResultHtml(t,res);
  }
  syncSceneNext(t.scene_id);
  syncHud('scene',t.scene_id);
  var btn=document.getElementById('task-submit');
  if(btn)btn.textContent='重新提交';
}
/* 「跳到主要内容」：#main-content 是页面内锚点，不是业务路由。浏览器默认先改 hash，
   再触发 hashchange → routeRender 整页重渲，历史里多一条 #main-content；按返回又被
   路由守卫改回原路由，形成来回跳转。这里拦下链接的点击/Enter，只把焦点交给主内容区：
   不改 hash、不增历史、不进入路由判定，任意路由（含带参数页与 404）都成立。 */
function initSkipLink(){
  document.querySelectorAll('a[href="#main-content"]').forEach(function(link){
    link.addEventListener('click',function(e){
      var target=document.getElementById('main-content');
      if(!target)return;
      e.preventDefault();
      target.focus();
      target.scrollIntoView({block:'start'});
    });
  });
}
initSkipLink();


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
    box.innerHTML='<b>回答</b><p>'+esc(best.answer)+'</p>';
  }else{
    box.className='qa-result warn';
    /* 兜底链接只指向真实场景：id 取自地址栏，拼写错误时退回路线列表 */
    var back=scene(id)?'#scene/'+esc(id):'#route';
    box.innerHTML='<b>当前内容暂未覆盖</b><p>知识库还没有这道问题的审核答案。请回看场景图文，或试着问一个更具体的问题。</p><p class="muted"><a href="'+back+'">回到场景内容</a></p>';
  }
}

/* 页面标题与当前页 h1 同源：深链首开也走这里，不再只在 hashchange 后补标题。 */
function setPageTitle(p0){
  if(p0==='home'){document.title='岭南游纪 · 文化地图';return}
  const guideArticle=app.querySelector('.guide-book #field-sheet h2');
  if(p0!=='atlas' && guideArticle){document.title=guideArticle.textContent+' · 岭南图录';return}
  if(p0==='atlas'){document.title='粤港澳 · 文化地图 · 岭南游纪';return}
  if(p0==='workshop'){document.title='墩头蓝织染工坊 · 岭南游纪';return}
  if(places[location.hash]){document.title=places[location.hash].title+' · 岭南游纪';return}
  if(p0==='food-quiz'){document.title='岭南美食合成猜菜 · 岭南游纪';return}
  var heading=app.querySelector('h1, [role=heading][aria-level="1"]');
  if(heading)document.title=heading.textContent.trim().replace(/\s+/g,' ')+' · 岭南游纪';
}

/* 业务路由名；静态骨架内的锚点（如 index.html 的“跳到主要内容”→ #main-content）不属于它们 */
var ROUTES=['home','explore','atlas','regions','topics','route','scene','me','culture','region','building','workshop','food-quiz'];
let lastRoute='';
const releasePage=[];

// 草稿仅在本次浏览中保留，关闭手记不提交。
let compareDraft;
function render(navigating=false){
  var h=location.hash.slice(1)||'home';var p=h.split('/');
  /* 命中 #main-content / #app 这类页面内锚点时回到上一个有效路由：
     直接走 dispatch 会被当成无效地址渲染成引导页，把整页内容（含焦点目标）替换掉 */
  if(h&&ROUTES.indexOf(p[0])<0&&document.getElementById(p[0])){location.hash=lastRoute||'#home';return}
  if(ROUTES.indexOf(p[0])>=0)lastRoute='#'+h;
  document.body.classList.toggle('is-immersive-home',p[0]==='home'&&!!state.data);
  const exploring=places[location.hash];
  const trip=p[0]==='route' && (p[1]===architectureRouteId?'gz':p[1]===yinggeRouteId?'cs':null);
  const station=p[0]==='scene' && state.data && scene(p[1]);
  const building=p[0]==='building' && p.length===2 && architectureStops.some(stop=>stop.id===p[1]);
  document.body.classList.toggle('is-field-view',!!(exploring||station||building||trip)&&!!state.data);
  document.body.classList.toggle('is-atlas-view',p[0]==='atlas');
  document.body.classList.toggle('is-loading',!state.data);
  document.body.classList.toggle('is-gz-explore',!!exploring&&!!state.data);
  document.body.classList.toggle('is-workshop',p[0]==='workshop');
  document.body.classList.toggle('is-food-quiz',p[0]==='food-quiz');
  disposeAtlas();
  for (const release of releasePage.splice(0)) release();
  if(!state.data){
    app.innerHTML='<div class="empty">正在载入地图和学习路线…</div>';
    app.setAttribute('aria-busy','true');
    syncHud(p[0],p[1]);
    syncAtlas3D(p[0],p[1]);
    applyMotion(motionPref());
    return;
  }
  // 目录内页按纸页排版，行程与站点使用全屏场景。
  const journalDetail=!!station;
  var desktop=matchMedia('(min-width: 901px)').matches && journalDetail;
  const guide = isGuide(p[0],p[1]);
  let html;
  if(exploring) html=placeExplore(exploring);
  else if(trip) html=itinerary(trip,location.hash);
  else if(p[0]==='me'&&!p[1]) html=h5Section('me');
  else if(guide && ['route','topics'].includes(p[0])) html=h5Section(p[0],p[1]);
  else if(guide && p[0]!=='atlas') html=regions(p[0],p[1]);
  else switch(p[0]){
    case 'home': html=home();break;
    case 'atlas': html=regions('regions')+'<dialog class="guide-atlas" aria-labelledby="atlas-heading"><button class="regions-paper-button journey-slip" autofocus>← 收起地图</button>'+atlasMarkup()+'</dialog>';break;
    case 'route': html=route(p[1]);break;
    case 'scene': html=scenePage(p[1],desktop);break;
    case 'me': html=me(desktop);break;
    case 'building': html=buildingPage(building?p[1]:null);break;
    case 'workshop': html=workshopPage();break;
    case 'food-quiz': html=foodQuizPage();break;
    default: html=missingPage('页面');
  }
  app.innerHTML=shell(journalDetail?journalShell(html,!desktop):html);
  releasePage.push(mountLearningAI(app,p));
  app.setAttribute('aria-busy','false');
  bind();
  bindHome(app.querySelector('.immersive-home'));
  if(exploring)releasePage.push(bindExplore(app.querySelector('.gz-explore')));
  if(trip)releasePage.push(bindItinerary(app));
  if(station)releasePage.push(bindSceneStudy(app));
  if(exploring||station||building)releasePage.push(bindLens(app.firstElementChild));
  bindRegions(app.querySelector('.guide-book'));
  const paper=app.querySelector('.gz-paper, .paper-detail');
  if(paper){
    const archBtn=paper.querySelector('[data-arch-compare-submit]');
    if(archBtn){
      const textBox=paper.querySelector('#gz-compare-text');
      if(compareDraft!==undefined)textBox.value=compareDraft;
      textBox.oninput=()=>{compareDraft=textBox.value;};
      archBtn.onclick=()=>{
        const input=paper.querySelector('#gz-compare-text');
        const st=paper.querySelector('[data-arch-compare-status]');
        const text=input?input.value.trim():'';
        if(!text){if(st)st.textContent='请先写下一句两处建筑的构件对比，再提交。';return;}
        const bothDone=architectureStops.every(stop=>isDone(observationId(stop.id)));
        const stored=saveArchitectureCompare(text,bothDone);
        if(st)st.textContent=!stored?'本机存储不可用，暂未保存为路线成果；输入保留，可重新提交。':bothDone?'已完成「建筑与街巷」路线成果，已记入我的探索。':'对比笔记已保存；完成两站 3D 观察后再次提交即可达成路线成果。';
        if(stored)compareDraft=undefined;
        if(stored&&bothDone)syncArchitectureRoute(app);
      };
    }
  }
  if(building)releasePage.push(bindBuildingPage(app));
  bindField(app.querySelector('.field-section'));
  if(p[0]==='me'||p[0]==='home')syncWorkshopRecord(app,render);
  const atlas=app.querySelector('dialog.guide-atlas');
  if(atlas){
    const back=()=>{location.hash=visit().atlasSource||'#regions';};
    atlas.querySelector('button').onclick=back;
    atlas.oncancel=event=>{event.preventDefault();back();};
    atlas.showModal();
  }
  mountAtlas();
  /* HUD 必须先挂载，目录当前项、动效按钮和镜头指示牌才能同步到本次路由 */
  syncHud(p[0],p[1]);
  syncAtlas3D(p[0],p[1]);
  applyMotion(motionPref());
  if(navigating===true && app.querySelector('.gz-explore,.gz-building,.trip-page,[data-scene-study],.workshop-frame,.food-quiz-frame')){
    recordTravel(location.hash,visit());
  }
  syncFullscreen();
  const releaseMusic = syncMusic(app);
  if (releaseMusic) releasePage.push(releaseMusic);
  setPageTitle(p[0]);
  if(p[0]==='scene'&&scene(p[1]))recordTrace('visit','进入「'+scene(p[1]).title.split('：')[0]+'」','#scene/'+p[1]);
  else if(p[0]==='building'&&p.length===2){
    const stop=architectureStops.find(item=>item.id===p[1]);
    if(stop)recordTrace('visit','进入 3D 观察「'+stop.title+'」','#building/'+stop.id);
  }
}

function bind(){
  document.querySelectorAll('[data-culture-topic]').forEach(function(button){button.onclick=function(){state.atlas.topic=button.dataset.cultureTopic;render()}});
  document.querySelectorAll('[data-fav]').forEach(function(x){x.onclick=function(e){e.preventDefault();e.stopPropagation();toggle(x.dataset.fav)}});
  document.querySelectorAll('[data-remove]').forEach(function(x){x.onclick=async function(){
    var id=x.dataset.remove,s=scene(id),t=taskFor(id);
    var resetTask=!!(t&&state.results[t.id]);
    var revoke=routes().filter(function(r){return state.routeDone[r.id]&&Array.isArray(r.scene_ids)&&r.scene_ids.indexOf(id)>=0}).map(function(r){return r.name||r.id});
    var msg='移除「'+(s?s.title:id)+'」的浏览记录？';
    if(resetTask)msg+='该场景已提交的任务结果会一并清除。';
    if(revoke.length)msg+='清除后「'+revoke.join('、')+'」不再满足完成条件（场景未全部完成），其成果记录会被撤销。';
    msg+='删除后不可恢复，学习进度只影响这一条场景。';
    if(!await journeyConfirm(msg,'移除记录') || !x.isConnected)return;
    var before={progress:state.progress,sceneSteps:state.sceneSteps,results:state.results,routeDone:state.routeDone};
    state.progress=Object.assign({},before.progress);delete state.progress[id];
    state.sceneSteps=Object.assign({},before.sceneSteps);delete state.sceneSteps[id];
    state.results=Object.assign({},before.results);if(resetTask)delete state.results[t.id];
    state.routeDone=Object.assign({},before.routeDone);
    pruneRouteDone();
    if(!save('progress','sceneSteps','results','routeDone')){
      state.progress=before.progress;state.sceneSteps=before.sceneSteps;state.results=before.results;state.routeDone=before.routeDone;
      saveFailed('浏览记录未删除');return;
    }
    render();
  }});
  document.querySelectorAll('[data-note]').forEach(function(x){x.onclick=function(){
    var el=document.getElementById('note-text');
    var t=el?el.value.replace(/^\s+|\s+$/g,''):'';
    var id=x.dataset.note;
    if(!saveNote(id,t)){
      var meta=x.closest('.card')?x.closest('.card').querySelector('p.muted'):null;
      if(meta)meta.textContent='本机存储不可用：笔记只保留在当前页面，请检查浏览器存储权限后重试。';
      return;
    }
    syncNote(id);
  }});
  var b=document.getElementById('phrase-lang');
  if(b)b.onclick=function(){setPhraseLang(phraseLang==='en'?'zh':'en');syncPhrase()};
  var sub=document.getElementById('task-submit');
  if(sub)sub.onclick=function(){
    var sceneId=location.hash.split('/')[1];
    var t=taskFor(sceneId);
    if(!isDone(sceneId)){var taskMessage=document.getElementById('task-result');if(taskMessage){taskMessage.hidden=false;taskMessage.setAttribute('aria-live','polite');taskMessage.className='result warn';taskMessage.textContent='请先提交本场景的理解动作，再提交文化任务。'}return}
    var sel=document.querySelector('#task-card .option.selected');
    var box=document.getElementById('task-result');
    if(!box||!t)return;
    if(!sel){box.hidden=false;box.setAttribute('aria-live','polite');box.className='result warn';box.textContent='请先选择一个选项，再点「提交答案」。';return}
    if(!saveRouteTask(t,Number(sel.dataset.a))){
      box.hidden=false;box.setAttribute('aria-live','polite');box.className='result warn';box.textContent='本机存储不可用：答案只保留在当前页面，请检查浏览器存储权限后重试。';
      return;
    }
    syncTaskResult(t);
  };
  document.querySelectorAll('[data-phrase-assess]').forEach(function(btn){
    btn.onclick=function(){
      var pid=btn.dataset.phraseId, level=btn.dataset.phraseAssess;
      if(!pid||!level)return;
      var before=state.phraseAssess;
      state.phraseAssess=Object.assign({},before);
      state.phraseAssess[pid]={level:level,at:new Date().toISOString()};
      if(!save('phraseAssess')){state.phraseAssess=before;saveFailed('方言自评未保存');return}
      document.querySelectorAll('[data-phrase-assess][data-phrase-id="'+pid+'"]').forEach(function(b){
        var active=b.dataset.phraseAssess===level;
        b.classList.toggle('on',active);
        b.setAttribute('aria-pressed',String(active));
      });
      var st=document.querySelector('[data-phrase-assess-status="'+pid+'"]');
      if(st)st.textContent='已记录自评：'+level;
    };
  });
  document.querySelectorAll('#task-card .option').forEach(function(x){x.onclick=function(){document.querySelectorAll('#task-card .option').forEach(function(y){var on=y===x;y.classList.toggle('selected',on);y.setAttribute('aria-checked',String(on));y.tabIndex=on?0:-1});}});
  document.querySelectorAll('[data-note-edit]').forEach(function(x){x.onclick=function(){setEditingNote(x.dataset.noteEdit);render()}});
  document.querySelectorAll('[data-note-cancel]').forEach(function(x){x.onclick=function(){setEditingNote('');render()}});
  document.querySelectorAll('[data-note-del]').forEach(function(x){x.onclick=async function(){
    if(!await journeyConfirm('删除这条笔记？删除后不可恢复。','删除笔记') || !x.isConnected)return;
    if(!saveNote(x.dataset.noteDel,'')){saveFailed('笔记未删除');return}
    if(x.dataset.noteDel===architectureRouteId)compareDraft=undefined;
    render();
  }});
  document.querySelectorAll('[data-note-save]').forEach(function(x){x.onclick=function(){
    var el=document.getElementById('edit-note-text');
    var t=el?el.value.replace(/^\s+|\s+$/g,''):'';
    var k=x.dataset.noteSave;
    if(!saveNote(k,t)){
      var tip=x.closest('.record')?x.closest('.record').querySelector('.muted'):null;
      if(tip)tip.textContent='本机存储不可用：修改未保存，请检查浏览器存储权限后重试。';
      return;
    }
    if(k===architectureRouteId)compareDraft=undefined;
    setEditingNote('');
    var row=x.closest('.record');
    if(state.notes[k]){
      /* 只把这一条记录从编辑态换成只读态，其余记录与焦点之外的内容不动 */
      if(row)row.outerHTML=noteRecordHtml(k);
      bindReviews(app);
      bind();
      var edit=document.querySelector('[data-note-edit="'+k+'"]');
      if(edit)edit.focus({preventScroll:true});
    }else if(row){
      /* 清空后保存等于删除这条笔记：移除记录行，空列表回退为空态文案 */
      var card=row.parentElement;
      var head=card?card.previousElementSibling:null;
      row.remove();
      if(card&&!card.querySelector('.record')){
        card.textContent='';
        var empty=document.createElement('p');empty.className='muted';empty.textContent='还没有笔记。';
        card.replaceWith(empty);
      }
      var heading=head?head.querySelector('h2'):null;
      if(heading){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true})}
    }
  }});
  document.querySelectorAll('[data-result-del]').forEach(function(x){x.onclick=async function(){
    if(!await journeyConfirm('删除这条任务结果？删除后不可恢复；若路线不再满足完成条件，成果记录也会撤销。','删除结果') || !x.isConnected)return;
    var before={results:state.results,routeDone:state.routeDone};
    state.results=Object.assign({},before.results);delete state.results[x.dataset.resultDel];
    state.routeDone=Object.assign({},before.routeDone);
    pruneRouteDone();
    if(!save('results','routeDone')){state.results=before.results;state.routeDone=before.routeDone;saveFailed('任务结果未删除');return}
    render();
  }});
  document.querySelectorAll('[data-route-del]').forEach(function(x){x.onclick=async function(){
    if(!await journeyConfirm('删除这条路线成果记录？删除后不可恢复；学习进度与任务结果不受影响。','删除成果') || !x.isConnected)return;
    var before=state.routeDone;
    state.routeDone=Object.assign({},before);delete state.routeDone[x.dataset.routeDel];
    if(!save('routeDone')){state.routeDone=before;saveFailed('路线成果未删除');return}
    render();
  }});
  document.querySelectorAll('[data-route-reset]').forEach(function(x){x.onclick=async function(){
    if(!await journeyConfirm('重做本路线全部任务？将清空本轮任务答案，保留已完成的站点、历史成果和文化章。','重做任务') || !x.isConnected)return;
    var rid=x.dataset.routeReset, before={results:state.results,routeDone:state.routeDone};
    const conflict=before.routeDone[rid]&&!routeCompletedAt(rid);
    state.results=Object.assign({},before.results);
    for(const task of state.data.tasks){
      if(task.route_id!==rid)continue;
      // 旧日期与缺答冲突时，本轮三题都标为待交，交齐前不恢复该日期的效力。
      if(conflict)state.results[task.id]={version:task.version};
      else delete state.results[task.id];
    }
    if(!save('results')){state.results=before.results;saveFailed('路线任务未重做');return}
    render();
  }});
  var ca=document.getElementById('clear-all');
  if(ca)ca.onclick=clearAll;
  var exp=document.getElementById('export-journal');
  if(exp)exp.onclick=async function(){
    var lines=['# 岭南游纪 · 个人探索记录','导出时间：'+fmtDate(new Date().toISOString()),''];
    var doneRoutes=Object.keys(state.routeDone||{}).filter(routeCompletedAt);
    lines.push('## 路线成果（'+doneRoutes.length+'）');
    if(doneRoutes.length)doneRoutes.forEach(function(rid){var rt=routes().find(function(r){return r.id===rid});lines.push('- '+(rt?rt.name:(rid==='route-gz-architecture'?'建筑与街巷（3D）':rid))+'（完成于 '+fmtDate(state.routeDone[rid])+'）');});
    else lines.push('- 暂无已完成路线');
    lines.push('','## 探索笔记');
    var nks=Object.keys(state.notes||{}).filter(function(k){return state.notes[k]&&state.notes[k].text});
    if(nks.length)nks.forEach(function(k){var s=scene(k);lines.push('### '+(s?s.title:(k==='route-gz-architecture'?'建筑与街巷 · 两地对比小结':k)),state.notes[k].text,'');});
    else lines.push('- 暂无笔记','');
    lines.push('## 方言跟读自评');
    var aks=Object.keys(state.phraseAssess||{}).filter(function(k){return state.phraseAssess[k]&&state.phraseAssess[k].level});
    if(aks.length)aks.forEach(function(pid){var p=phraseFor(pid);lines.push('- '+(p?p.text:pid)+'：'+state.phraseAssess[pid].level+'（'+fmtDate(state.phraseAssess[pid].at)+'）');});
    else lines.push('- 暂无方言自评');
    var quiz=readQuizRecord();
    lines.push('','## 美食合成猜菜','- 最佳成绩：'+quiz.high+' 分','- 已解锁图鉴：'+quiz.unlocked+' / '+quiz.total+' 道');
    lines.push('','## 墩头蓝织染工坊');
    try{lines.push('- '+describeWorkshopCloth(await readWorkshopCloth()))}
    catch(error){lines.push('- 工坊记录读取失败（后端未运行）')}
    var blob=new Blob([lines.join('\n')],{type:'text/markdown;charset=utf-8'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='lingnan-field-journal.md';a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href)},1000);
    var st=document.getElementById('export-status');if(st)st.textContent='已导出 lingnan-field-journal.md。';
  };
  var qaForm=document.getElementById('qa-form');
  if(qaForm)qaForm.onsubmit=function(e){e.preventDefault();var input=document.getElementById('qa-input');askQA(input?input.value:'')};
  document.querySelectorAll('[data-qa-suggest]').forEach(function(x){x.onclick=function(){var input=document.getElementById('qa-input');if(input)input.value=x.dataset.qaSuggest;askQA(x.dataset.qaSuggest)}});
}

function syncPhrase(){
  var b=document.getElementById('phrase-lang'),meaning=document.querySelector('.phrase-meaning');
  if(!b||!meaning)return;
  var s=scene(location.hash.split('/')[1]),p=s&&phraseFor(s.phrase_id),en=phraseLang==='en';
  if(!p)return;
  meaning.innerHTML='<b>'+(en?'Meaning (EN)：':'普通话释义：')+'</b>'+esc(en?p.meaning_en:p.meaning_zh);
  b.textContent=en?'中文释义':'英文释义';b.setAttribute('aria-pressed',String(en));
}
/* 动效开关只有一个状态：HUD 顶栏、个人中心抽屉和场景页脚共用同一组按钮 */
function applyMotion(on){
  document.documentElement.classList.toggle('reduced-motion',on);
  document.body.classList.toggle('reduced-motion',on);
  for(const frame of app.querySelectorAll('iframe')){
    const apply=()=>frame.contentDocument?.documentElement.classList.toggle('reduced-motion',on);
    frame.onload=apply;
    apply();
  }
  document.querySelectorAll('[data-motion-toggle]').forEach(function(btn){
    btn.setAttribute('aria-pressed',String(on));
    btn.textContent=on?'恢复动效':'减少动效';
  });
}
applyMotion(motionPref());
document.addEventListener('click',function(e){
  var btn=e.target.closest('[data-motion-toggle]');
  if(!btn)return;
  var on=!document.body.classList.contains('reduced-motion');
  applyMotion(on);setMotion(on);
});

render();
/* 页面切换柔转（View Transitions，渐进增强）：仅 hash 路由切换走 startViewTransition，
   同页局部更新（收藏、笔记、任务）已不再重渲，释义切换等仍走重渲但不产生过渡；减少动效
   （手动开关或系统偏好）或浏览器不支持时直接重渲，F-13 两条关闭通道不受影响 */
/* 回顶与焦点交接必须等新 DOM 就绪：VT 下 render 异步执行，若跟在
   routeRender() 调用之后同步执行，拿到的是即将被替换的旧页面 h1；标题已在 render 内同源设置 */
function focusLearningAction(){
  if(location.hash===architectureCompareHash){
    const compare=document.getElementById('gz-compare-text');
    if(!compare)return false;
    // 矮横屏从两张照片开始对照，避免自动唤起键盘挤走图片。
    if(matchMedia('(orientation: landscape) and (max-height: 600px)').matches){
      compare.closest('dialog').querySelector('[data-trip-close]').focus({preventScroll:true});
      return true;
    }
    compare.focus({preventScroll:true});compare.scrollIntoView({block:'nearest'});return true;
  }
  if(!/^#scene\/[^/]+\/task$/.test(location.hash))return false;
  var task=document.getElementById('task-card'),submit=document.getElementById('task-submit');
  if(!task||!submit||submit.disabled)return false;
  task.setAttribute('tabindex','-1');task.focus({preventScroll:true});task.scrollIntoView({block:'center'});return true;
}
function settlePage(){
  window.scrollTo(0,0);
  if(app.querySelector('.guide-atlas[open]'))return;
  if(visit().returnToMap && app.querySelector('.guide-map')){
    app.querySelector('.guide-map').focus({preventScroll:true});
    return;
  }
  if(restoreEntry(app))return;
  if(location.hash===architectureRouteHash+'/'+architectureReadingSlug){
    const summary=app.querySelector('#enning-reading > summary');
    if(summary){summary.scrollIntoView({block:'start'});summary.focus({preventScroll:true});return;}
  }
  var heading=app.querySelector('h1, [role=heading][aria-level="1"]');
  if(heading){heading.setAttribute('tabindex','-1');if(!focusLearningAction())heading.focus({preventScroll:true})}
}
function routeRender(){
  var reduced=document.body.classList.contains('reduced-motion')||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 交互子页必须即时响应首击，避免过渡快照挡住按钮。
  const embed=['workshop','food-quiz'].includes(currentRoute()) || document.body.matches('.is-workshop,.is-food-quiz');
  const update=()=>{render(true);settlePage()};
  const turning = app.querySelector('.guide-book') && isGuide(...location.hash.slice(1).split('/'));
  if(!reduced&&!embed&&!turning&&document.startViewTransition)document.startViewTransition(update);
  else update();
}
document.addEventListener('click',captureEntry);
window.addEventListener('hashchange',function(){
  enterVisit();
  resetSession();
  routeRender();
});
/* 加载失败不逼用户整页刷新：页内一键重试（验收演示时直接恢复，不用碰开发者工具） */
function loadSeedFailed(){
  app.setAttribute('aria-busy','false');
  app.innerHTML='<div class="empty" role="alert"><h1>暂时打不开旅行手记</h1><p>地图与学习资料加载失败，请检查连接后重试。</p><button class="btn" id="seed-retry">重试加载</button></div>';
  var retry=document.getElementById('seed-retry');if(retry)retry.onclick=loadSeed;
}
function fetchSeedData(){
  return fetch('/api/seed-data').then(function(r){
    if(!r.ok)throw new Error('HTTP '+r.status);
    return r.json();
  }).catch(function(){
    return fetch('assets/seed-data.json').then(function(r){
      if(!r.ok)throw new Error('STATIC HTTP '+r.status);
      return r.json();
    });
  });
}
function loadSeed(){
  fetchSeedData().then(function(d){
    state.data=d;
    reloadState();
    render(true);
    if(!restoreEntry(app))focusLearningAction();
  }).catch(function(error){console.error('[seed] 加载或首屏渲染失败：',error);loadSeedFailed()});
}
loadSeed();
const draftChannel=new BroadcastChannel('lingnan-clear-drafts');
draftChannel.onmessage=()=>{
  document.querySelector('dialog.learning-ai[open]')?.close();
  compareDraft=undefined;
  const input=app.querySelector('#note-text, #edit-note-text, #gz-compare-text');
  if(input)input.value='';
};
/* 跨标签页重读存储，避免下次保存旧数据；界面偏好和详情页收藏不重建编辑器或录音节点。 */
window.addEventListener('storage',function(e){
  if(e.storageArea!==localStorage||(e.key&&e.key.indexOf('lingnan-')!==0))return;
  if(e.key===TRAVEL_KEY){
    if(currentRoute()==='home'){
      const stage=app.querySelector('.atlas-stage');
      if(stage?.paperView)rememberVisit({map:stage.paperView});
      render();
    }
    if(currentRoute()==='me'&&!app.querySelector('#edit-note-text'))render();
    return;
  }
  var editor=document.querySelector('[data-note], [data-note-save]');
  var id=editor&&(editor.dataset.note||editor.dataset.noteSave);
  var oldNote=state.notes[id];
  const compare=document.getElementById('gz-compare-text');
  const oldCompare=state.notes[architectureRouteId];
  reloadState();
  var cleared=!e.key||(e.key==='lingnan-notes'&&e.newValue===null);
  if(cleared||e.key==='lingnan-notes')document.querySelector('dialog.learning-ai[data-review][open]')?.close();
  if(cleared || oldCompare?.text!==state.notes[architectureRouteId]?.text)compareDraft=undefined;
  applyMotion(motionPref());
  // 同源子页写入成绩也会触发父窗口的存储事件，不能重建正在操作的子页。
  if(app.querySelector('.food-quiz-frame, .workshop-frame, .gz-explore'))return;
  syncPhrase();
  // clear() 或整键删除即使原来没有这条笔记，也要丢弃未保存草稿。
  if(compare){
    const saved=state.notes[architectureRouteId];
    // 仅采用远端保存值或明确清空；普通进度更新不触碰输入框及其选区。
    if(cleared||JSON.stringify(oldCompare)!==JSON.stringify(saved))compare.value=saved?.text||'';
    if(!['lingnan-settings','lingnan-notice-dismissed','lingnan-trace'].includes(e.key))syncArchitectureRoute(app);
    return;
  }
  var conflict=cleared||JSON.stringify(oldNote)!==JSON.stringify(state.notes[id]);
  var input=document.querySelector('#note-text, #edit-note-text');
  if(input&&conflict){input.value=state.notes[id]?.text||'';syncNote(id)}
  if(e.key==='lingnan-settings'||e.key==='lingnan-notice-dismissed'||e.key==='lingnan-trace')return;
  if(input&&input.id==='note-text'&&!cleared&&(e.key==='lingnan-notes'||e.key==='lingnan-favorites')){
    // 详情页保留原控件与媒体节点；即使其他键的事件先送到，也用存储中的最新收藏。
    if(e.key==='lingnan-favorites')new Set(Array.from(app.querySelectorAll('[data-fav]'),function(b){return b.dataset.fav})).forEach(function(k){syncFavorite(k,fav(k))});
    return;
  }
  if(input&&input.id==='edit-note-text'&&e.key==='lingnan-favorites'&&!conflict){
    // 编辑中的个人页已有记录，仅替换收藏明细，不碰正在输入的记录行。
    var fresh=document.createElement('template');fresh.innerHTML=me('h5');
    var groups=document.querySelector('.field-records .grid.cols2');
    if(groups){
      groups.replaceWith(fresh.content.querySelector('.grid.cols2'));
      syncFavoriteCounts();
      bind();
      return;
    }
  }
  if(location.hash.startsWith('#building/')){
    syncBuildingProgress(app);
    return; // 不重建模型，保留视角与拆解状态。
  }
  // 进度、记录列表等结构变化仍重绘；仅还原同一条未冲突的编辑，不写入存储。
  var focused=input&&input===document.activeElement;
  var start=input?.selectionStart,end=input?.selectionEnd,direction=input?.selectionDirection;
  if(input&&input.id==='edit-note-text'&&!state.notes[id])setEditingNote('');
  render();
  var next=input&&!conflict&&document.getElementById(input.id);
  if(next){next.value=input.value;if(focused)next.focus({preventScroll:true});next.setSelectionRange(start,end,direction)}
});

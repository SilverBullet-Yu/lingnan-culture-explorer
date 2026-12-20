import {state,isDone,routes,esc,taskSubmitted,taskFor,nextReadyTask,routeCompletedAt,storeReadFailed,reloadState} from '../store.js';
import { folioArt } from '../folio-art.js';
import {readTravel} from '../travel.js';

import {me,journalNotes} from './me.js';
import {places,architectureCompareHash,architectureRouteHash,architectureRouteId,architectureStops,observationId,buildingHash} from '../route-links.js';
import {architectureProgress} from './guangzhou-architecture.js';
import {readQuizRecord} from '../food/quiz/record.js';
import {readWorkshopAchievement,describeWorkshopCloth} from '../workshop-api.js';
import {achievements,recentAnswers} from '../achievements.js';

function footprints(){
  const byKey=Object.fromEntries(Object.values(places).map(place=>[place.key,place]));
  const trail=readTravel();
  if(!trail.length)return '';
  const steps=trail.map(id=>'<li><a href="'+byKey[id].href+'">'+esc(byKey[id].name)+'</a></li>');
  return '<section class="journal-travel"><h2>到访足迹</h2><ol>'+steps.join('')+'</ol></section>';
}

function stampLine({stamps,count,error}){
  return '<strong>文化章 '+(error?'已确认 ':'')+count+'/4</strong>'+stamps.map(({name,status})=>
    '<span data-status="'+status+'" title="'+name+' · '+status+'">'+name+'<small>'+status+'</small></span>').join('')
    +(error?'<button class="mini-btn" type="button">重试</button>':'');
}

function workSample(cloth){
  const {rows,color,settings}=cloth;
  if(!rows.length||!/^#[0-9a-f]{6}$/i.test(color)||!Number.isInteger(settings?.rowCount)||settings.rowCount<rows.length)return '';
  const bands=rows.map(yarn=>'<i class="'+(yarn==='indigo'?'indigo':'cotton')+'"></i>');
  return '<figure class="journal-sample"><div style="--dye:'+color+';--rows:'+settings.rowCount+'">'+bands.join('')+'</div><figcaption>我的布样</figcaption></figure>';
}

function clue({stamps,count,error}){
  if(!count||count===4||error)return '';
  const tips=[['440100','骑楼的柱子之间，哪里能躲雨？','广州'],['445200','队员怎样跟着鼓点一起迈步？','潮汕'],['441600','刚出缸的布，为什么还不是蓝色？','河源'],['440100','虾饺皮透出的颜色，能提示馅料吗？','广州']];
  const [code,question,place]=tips[stamps.findIndex(s=>s.status!=='已达成')];
  return '<p>沿途线索 · '+question+' <a href="#home" data-clue="'+code+'">在地图上找'+place+' →</a></p>';
}

// 异步结果只更新本次渲染的纸页，不重建输入框、地图或正在操作的内嵌体验。
export async function syncWorkshopRecord(root,render){
  const target=root.querySelector('[data-stamps]');
  if(!target)return;
  let work;
  try{work=await readWorkshopAchievement();}catch{work={readError:true};}
  if(!target.isConnected)return;
  const report=achievements(readQuizRecord(),work);
  target.innerHTML=stampLine(report);
  const retry=target.querySelector('button');
  if(retry)retry.onclick=()=>{reloadState();render();};
  const box=root.querySelector('#workshop-record');
  if(!box)return;
  const start=root.querySelector('[data-start]');
  if(start)start.hidden=Boolean(work.participated||report.error);
  if(work.participated)box.querySelector('[data-cloth]').innerHTML=workSample(work.cloth);
  box.querySelector('p').textContent=work.readError?'工坊作品读取失败，请检查连接后重试。':describeWorkshopCloth(work.cloth);
  box.querySelector('a').textContent=work.participated?(work.cloth.rows.length&&!work.cloth.hung?'继续织染 →':'回到工坊 →'):'进入工坊 →';
  root.querySelector('[data-trail]').innerHTML=clue(report);
}

function recent(){
  if(storeReadFailed('sceneSteps','progress','results'))return '<p data-recent>答题记录读取失败，请在文化章旁重试。</p>';
  const rows=recentAnswers();
  const counts=key=>['答对','待回顾','未交','不可比'].map(s=>s+' '+rows.filter(row=>row[key]===s).length).join(' · ');
  return '<section data-recent><h2>普宁英歌 · 最近作答</h2><p>理解题：'+counts('understanding')+'</p><p>文化任务：'+counts('application')+'</p>'
    +'<details><summary>逐站回看与订正</summary><p>文化章只记录体验达成。旧版任务按原题回看，缺少选项或题版不一致的记录不与现题比较。</p>'
    +rows.map(row=>'<p><b>'+esc(row.title)+'</b> · 理解题 '+row.understanding+' · 文化任务 '+row.application+' <a href="#scene/'+row.id+(row.application==='待回顾'&&row.understanding!=='待回顾'&&isDone(row.id)?'/task':'')+'">回到本站 →</a></p>').join('')+'</details></section>';
}

function resume(){
  const ids=routes()[0].scene_ids;
  const ready=nextReadyTask(ids);
  const next=ids.find(id=>!isDone(id)&&state.sceneSteps[id]?.interaction)||ids.find(id=>!isDone(id));
  if(!storeReadFailed('progress','results','sceneSteps','routeDone')&&(ready||(!routeCompletedAt(routes()[0].id)&&ids.some(id=>isDone(id)||state.sceneSteps[id]?.interaction)&&next))){
    const submitted=ids.filter(id=>taskSubmitted(state.results[taskFor(id).id])).length;
    const target=ready?ready.scene_id+'/task':next;
    return '<div class="bookmark" data-resume><span>普宁英歌 · 任务 '+submitted+'/'+ids.length+'</span><h2>'+esc(state.data.scenes.find(s=>s.id===(ready?.scene_id||next)).title.split('：')[0])+'</h2><a class="cta" href="#scene/'+target+'">'+(ready?'补交文化任务':'继续下一站')+' →</a></div>';
  }
  if(storeReadFailed('progress','observations','notes','routeDone')||routeCompletedAt(architectureRouteId)||!architectureStops.some(s=>isDone(observationId(s.id))))return '';
  const building=architectureStops.find(s=>!isDone(observationId(s.id)));
  return '<div class="field-blank" data-resume><span>广州 / 建筑观察</span><h3>建筑与街巷</h3><p>'+architectureProgress()+'</p><a class="regions-entry" href="'+(building?buildingHash(building.id):architectureCompareHash)+'">'+(building?'继续建筑观察':'写路线小结')+'</a></div>';
}

export function fieldMe(){
  const quiz=readQuizRecord();
  const hasRecords=architectureStops.some(s=>isDone(observationId(s.id)))||state.favorites.length||Object.values(state.notes).some(n=>n&&typeof n==='object')
    ||state.data.tasks.some(t=>state.results[t.id]&&typeof state.results[t.id]==='object')||quiz.hasAny||Object.keys(state.phraseAssess).length
    ||routes().some(r=>Object.hasOwn(state.routeDone,r.id)||r.scene_ids.some(id=>isDone(id)||Object.values(state.sceneSteps[id]||{}).some(Boolean)))||state.routeDone[architectureRouteId]||state.trace.length;
  const heading='<p class="regions-kicker">岭南游纪 ／ 个人篇</p><h1 id="regions-heading">我的探索</h1>';
  const blank='<div class="field-blank" data-start><h3>今天，从哪里开始？</h3><a class="regions-entry" href="#home">去地图看看　→</a></div>';
  const review=routeCompletedAt(architectureRouteId)?'<div class="field-blank"><span>广州 · 已达成</span><a class="regions-entry" href="'+architectureRouteHash+'">回看建筑与街巷</a></div>':'';
  const visits=footprints();
  const completed=[architectureRouteId,...routes().map(r=>r.id)].filter(routeCompletedAt).length;
  const summary='<div class="guide-stats"><span>已完成路线 <b>'+completed+' / '+(routes().length+1)+'</b></span><span>收藏 <b data-fav-count>'+state.favorites.length+'</b></span></div>';
  const fresh=!hasRecords&&!visits;
  const left='<div class="regions-left">'+heading+(fresh?'':summary)+'<img class="journal-river" src="assets/folio/riverside.webp" width="1240" height="404" alt="">'+visits+resume()+'<div class="journey-stamps" data-stamps role="status">正在读取文化章…</div><div data-trail></div>'+review+(fresh?blank:'')+'</div>';
  const storage='<div class="regions-note-foot"><span>笔记与成绩保存在本机</span><a class="regions-entry" href="#home">返回文化地图　→</a></div>';
  const food=quiz.readError?'食桌记录读取失败，请重试。':quiz.hasAny?'最佳成绩 '+quiz.high+' 分 · 已解锁 '+quiz.unlocked+' / '+quiz.total+' 道':'还没有猜菜记录。';
  const folio='<article class="regions-folio"><div class="regions-note-head"><b>个人游记</b><span>作品与笔记</span></div>'
    +(storeReadFailed('notes')?'<p>笔记读取失败，请重试。</p>':journalNotes())
    +'<div class="field-blank" id="workshop-record"><div data-cloth><img src="'+folioArt.hy.scene+'" alt=""></div><span>河源 · 和平 / 当前工坊会话</span><h3>墩头蓝织染工坊</h3><p>正在读取工坊作品…</p><a class="regions-entry" href="#workshop">进入工坊 →</a></div>'
    +'<div class="field-blank"><img src="'+folioArt.gz.dish+'" alt=""><h3>美食合成猜菜</h3><p>'+food+'</p><a class="regions-entry" href="#food-quiz">'+(quiz.hasAny?'再玩一局':'开始猜菜')+' →</a></div>'
    +(fresh?'':storage)+'</article>';
  const trace=state.trace.filter(t=>typeof t?.text==='string').slice(0,8);
  const activity=trace.length?'<details class="guide-activity"><summary>最近的学习活动</summary>'+trace.map(t=>{
    const title=esc(t.text);
    const stamp=String(t.at||'').slice(0,10);
    const link=typeof t.hash==='string'&&t.hash.startsWith('#')?'<a href="'+esc(t.hash)+'">'+title+' →</a>':title;
    return '<p><small>'+esc(stamp)+'</small> '+link+'</p>';
  }).join('')+'</details>':'';
  const records='<div class="field-records">'+activity+recent()+me('h5')+'</div>';
  return left+folio+(hasRecords?records:'<details class="field-record-management"><summary>查看录音与本机数据管理</summary>'+(fresh?summary+storage:'')+records+'</details>');
}

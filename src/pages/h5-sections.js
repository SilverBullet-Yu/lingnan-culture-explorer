import { folioArt } from '../folio-art.js';
import {hallPlate, topicsPage} from './topics.js';
import { assetBadge } from '../asset-badges.js';
import { paperFooter, guideSpread } from './directory.js';
import {state,esc,isDone,routes,scene,taskSubmitted} from '../store.js';
import {TOPIC_ORDER} from '../atlas/config.js';
import { rememberVisit, visit } from '../visit.js';
import { missingPage } from './missing.js';
import {fieldMe} from './field-me.js';
import {architectureProgress} from './guangzhou-architecture.js';
import {architectureRouteHash,architectureReadingHash,architectureRouteId,architectureStops,architectureTitle,buildingHash} from '../route-links.js';
import '../styles/regions-journal.css';
import '../styles/h5-sections.css';
import './guide-plates.css';

/* 观察选题：id 是按钮与面板的对应键；ask 是列表里的问题，hint 是面板里的观察问题，area 是面板的地点标注。 */
const prompts=[
  {id:'topic-architecture',mark:'建筑与空间',ask:'沿街廊道和门厅入口，分别从哪里通过？',title:architectureTitle,hint:'对照'+architectureStops[0].title+'和陈家祠正门厅，找出两处通行线索。',sceneId:null,kind:null,area:'广州 · 建筑'},
  {id:'topic-sound',mark:'声音与协作',ask:'英歌队怎样跟上同一个节拍？',title:'锣鼓里的队形',hint:'阅读图文，找出锣鼓与队员动作配合的线索。',sceneId:'scene-cz-yingge-team',kind:null,area:'普宁 · 英歌'},
  {id:'topic-street',mark:'街区与记忆',ask:'街区的哪些细节变了？',title:'恩宁路的新与旧',hint:'对照场景图文，找出仍能看到的街区旧貌线索。',sceneId:null,kind:'reading',area:'广州 · 街区'},
];
const num=n=>String(n+1).padStart(2,'0');
/* 按钮与面板用 id 对应，不再依赖位置索引：饮食组插入新行后位置会错位。 */
const row=(id,mark,title,sub,first)=>'<button type="button" class="field-row" data-field-choice="'+esc(id)+'" aria-controls="field-sheet" aria-pressed="'+(!!first)+'"><i>'+mark+'</i><span><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></span><em aria-hidden="true">›</em></button>';
const noteHead=(a,b)=>'<div class="regions-note-head"><b>'+esc(a)+'</b><span>'+esc(b)+'</span></div>';
const foot=(href,label)=>'<div class="regions-note-foot"><a class="regions-entry" href="'+esc(href)+'">'+label+'　→</a></div>';
function routeEntries(){
  return [
    {id:architectureRouteId,mark:'广',title:architectureTitle,sub:'广州　/　两站模型观察与一份对照小结'},
    ...routes().map(r=>({id:r.id,mark:'潮',title:r.name,sub:'普宁　/　'+r.scene_ids.length+' 站图文 · '+state.data.tasks.filter(t=>t.route_id===r.id).length+' 道任务'}))
  ];
}
function sheetArt(id){
  const artwork={
    [architectureRouteId]:folioArt.gz.scene,
    'route-yingge-before':folioArt.cs.scene,
  };
  return artwork[id]?'<img class="field-sketch" src="'+artwork[id]+'" alt="">':'';
}

function sheet(key,id){

  if(key==='topics'){
    const i=prompts.findIndex(p=>p.id===id),p=prompts[i];
    if(!p)return '';
    if(p.kind==='reading'){
      const reading=state.data.architecture_reading;
      return noteHead('观察选题 / '+num(i),p.area)+'<h2>'+p.title+'</h2>'+(reading?'<figure class="regions-photo"><img src="'+esc(reading.cover_image)+'" alt="'+esc(reading.cover_caption)+'"><figcaption>'+esc(reading.cover_caption)+'</figcaption></figure>':'')+'<p class="regions-hint"><b>观察问题</b>'+p.hint+'</p>'+foot(architectureReadingHash,'阅读街区选读');
    }
    if(!p.sceneId)return noteHead('观察选题 / '+num(i),p.area)+'<h2>'+p.title+'</h2>'+hallPlate()+'<p class="regions-hint"><b>观察问题</b>'+p.hint+'</p>'+foot(architectureRouteHash,'查看建筑文化路线');
    return noteHead('观察选题 / '+num(i),p.area)+'<h2>'+p.title+'</h2>'+sceneImage(scene(p.sceneId))+'<p class="regions-hint"><b>观察问题</b>'+p.hint+'</p>'+foot('#scene/'+p.sceneId,'进入观察');
  }
  /* 路线手记面板：两条路线的站序、进度与成果达成条件用同一套口径，与路线详情页一致 */
  const entries=routeEntries();
  const i=entries.findIndex(e=>e.id===id),e=entries[i];
  if(!e)return '';
  if(e.id===architectureRouteId)return noteHead('路线手记 / '+num(i),'广州 · '+architectureStops.length+' 站 3D')+'<h2>'+architectureTitle+'</h2>'+sheetArt(e.id)+'<div class="field-journey">'+architectureStops.map((s,k)=>'<a href="'+buildingHash(s.id)+'"><i>'+num(k)+'</i><span><b>'+esc(s.title)+'</b><small>'+esc(s.kind)+'</small></span></a>').join('')+'</div><p class="regions-hint"><b>站点进度</b>'+architectureProgress()+' · 成果：提交对比小结</p>'+foot(architectureRouteHash,'打开实景行程');
  const r=routes().find(x=>x.id===e.id),ids=r.scene_ids,tasks=state.data.tasks.filter(t=>t.route_id===r.id);
  const done=ids.filter(sid=>isDone(sid)).length,submitted=tasks.filter(t=>taskSubmitted(state.results[t.id])).length;
  return noteHead('路线手记 / '+num(i),(r.region_ids.includes('region-gz')?'广州':'普宁')+' · '+ids.length+' 站图文')+'<h2>'+esc(r.name)+'</h2>'+sheetArt(e.id)+'<div class="field-journey">'+ids.map((sid,k)=>{const [t,sub]=scene(sid).title.split('：');return '<a href="#scene/'+sid+'"><i>'+num(k)+'</i><span><b>'+esc(t)+'</b><small>'+esc(sub||'')+'</small></span></a>'}).join('')+'</div><p class="regions-hint"><b>站点进度</b>站点 '+done+'/'+ids.length+' 已完成 · 任务已提交 '+submitted+'/'+tasks.length+'</p>'+foot('#route/'+r.id,'打开实景行程');
}
function sceneImage(photo){
  return '<figure class="regions-photo"><img src="'+esc(photo.cover_image)+'" alt="'+esc(photo.cover_caption)+'"><figcaption>'+assetBadge(photo.cover_image)+esc(photo.cover_caption)+'</figcaption></figure>';
}
function topicIndex(id){
  const themes = {architecture:'建筑',folk:'民俗',food:'饮食',craft:'技艺'};
  const picks = Object.entries(themes).map(([key,label])=>'<a href="#topics/'+key+'" '+(key===id?'aria-current="page"':'')+'>'+label+'</a>').join('');
  const rows=prompts.map((p,i)=>row(p.id,num(i),p.mark,p.ask,!id&&i===0)).join('');
  return '<div class="guide-heading"><b>文化主题</b></div><div class="guide-picks">'+picks+'</div><div class="guide-heading"><b>带着问题观察</b></div><div class="field-rows">'+rows+'</div>';
}

export function h5Section(key,id){
  if(key==='me')return '<section class="regions-spread field-section" data-h5-page="me"><div class="regions-layout book-pages" role="region" aria-labelledby="regions-heading" tabindex="0">'+fieldMe()+paperFooter()+'</div></section>';
  if(key==='topics'){
    if(id && !TOPIC_ORDER.includes(id))return missingPage('主题');
    const topic = id ? topicsPage(id) : sheet(key,prompts[0].id);
    return guideSpread(key,topicIndex(id),topic);
  }
  const rows=routeEntries().map((e,i)=>row(e.id,e.mark,e.title,e.sub,i===0)).join('');
  return guideSpread(key,'<div class="guide-heading"><b>两地行程</b></div><div class="field-rows">'+rows+'</div>',sheet(key,architectureRouteId));
}
export function bindField(root){
  if(!root || !root.matches('.guide-book'))return;
  const book = root.querySelector('[data-food-book]');
  book?.addEventListener('click', async () => {
    if (book.getAttribute('aria-busy') === 'true') return;
    book.setAttribute('aria-busy', 'true');
    try {
      const { openFoodBook } = await import('../food/book.js');
      if (book.isConnected) openFoodBook(root);
      book.textContent = '美食百科';
    } catch (error) {
      book.textContent = '百科加载失败，点击重试';
      console.error('无法打开美食百科', error);
    } finally {
      book.removeAttribute('aria-busy');
    }
  });
  root.addEventListener('click',e=>{
    const button=e.target.closest('button[data-field-choice]');
    if(!button)return;
    const panel=root.querySelector('#field-sheet');
    if(button.getAttribute('aria-pressed')!=='true'){
      root.querySelectorAll('[data-field-choice]').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));
      root.querySelector('.guide-picks [aria-current]')?.removeAttribute('aria-current');
      panel.innerHTML=sheet(root.dataset.h5Page,button.dataset.fieldChoice);
      rememberVisit({choice:button.dataset.fieldChoice,entry:undefined});
    }
    // 窄屏定位到新内容开头，双页模式保留左侧目录并回到页首。
    if(matchMedia('(max-width: 850px)').matches)panel.scrollIntoView({block:'start'});
    else root.querySelector('.book-pages').scrollTop=0;
  });
  const choice=!visit().entry && visit().choice;
  if(choice) [...root.querySelectorAll('[data-field-choice]')].find(b=>b.dataset.fieldChoice===choice)?.click();
}

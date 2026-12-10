import { directoryPanel } from './directory.js';
import {state,esc,isDone,routes,scene} from '../store.js';
import {TOPICS,TOPIC_ORDER,SCENE_TOPICS} from '../atlas/config.js';
import {desktopItinerary} from './route.js';
import {fieldMe} from './field-me.js';
import {architectureProgress} from './guangzhou-architecture.js';
import {architectureRouteHash,architectureReadingHash,architectureRouteId,architectureStops,architectureTitle,buildingHash} from '../route-links.js';
import '../styles/regions-journal.css';
import '../styles/h5-sections.css';

const pages={topics:['主题索引','选一个观察问题，再到图文或模型里找线索。'],route:['文化路线','按文化类型选一条路线，查看站点和任务。'],me:['我的探索','']};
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
const foot=(href,label)=>'<div class="regions-note-foot"><span>岭南游纪 / 粤港澳文化地图</span><a class="regions-entry" href="'+esc(href)+'">'+label+'　→</a></div>';
const routeTypes=[['architecture','建筑'],['food','饮食'],['folk','民俗']];
const orderedJournalRoutes=()=>routeTypes.flatMap(([key])=>routes().filter(r=>r.theme_key===key));
/* 文化路线索引条目：数组顺序即面板编号顺序（建筑 → 饮食 → 民俗 → 其他文化类型）。 */
function routeEntries(){
  const list=orderedJournalRoutes();
  const entries=[{id:architectureRouteId,group:'architecture',mark:'广',title:architectureTitle,sub:'广州　/　'+architectureStops.length+' 站 3D 观察'}];
  routeTypes.filter(([key])=>key!=='architecture').forEach(([key])=>{
    list.filter(r=>r.theme_key===key).forEach(r=>entries.push({id:r.id,group:key,mark:r.region_ids.includes('region-gz')?'广':'潮',title:r.name,sub:r.region_ids.includes('region-gz')?'广州　/　图文学习':'普宁　/　'+r.scene_ids.length+' 站图文 · '+state.data.tasks.filter(t=>t.route_id===r.id).length+' 道任务'}));
    if(key==='food')entries.push({id:'food-quiz',group:'food',mark:'食',title:'美食合成猜菜',sub:'岭南饮食　/　合成猜菜互动'});
  });
  entries.push({id:'workshop',group:'other',mark:'染',title:'墩头蓝织染工坊',sub:'河源和平　/　织布浸染互动'});
  return entries;
}
function routeTypeRows(){
  const entries=routeEntries();
  const groups=routeTypes.map(([key,title])=>{
    const rows=entries.map((e,i)=>e.group===key?row(e.id,e.mark,e.title,e.sub,i===0):'').join('');
    return '<div class="field-route-type" role="group" aria-labelledby="route-type-'+key+'"><h2 id="route-type-'+key+'">'+title+'</h2>'+(rows||'<p>筹备中</p>')+'</div>';
  });
  const typeKeys=routeTypes.map(([key])=>key);
  const planned=TOPIC_ORDER.filter(key=>!typeKeys.includes(key)&&key!=='craft').map(key=>'<li>'+esc(TOPICS[key])+'</li>').join('');
  const otherRows=entries.map((e,i)=>e.group==='other'?row(e.id,e.mark,e.title,e.sub,i===0):'').join('');
  return groups.join('')+'<div class="field-route-type field-route-planned" role="group" aria-labelledby="route-type-other"><h2 id="route-type-other">其他文化类型</h2>'+otherRows+'<p>筹备中 · 暂无开放路线</p><ul>'+planned+'</ul></div>';
}
function sheet(key,id){
  if(key==='topics'){
    const i=prompts.findIndex(p=>p.id===id),p=prompts[i];
    if(!p)return '';
    if(p.kind==='reading'){
      const reading=state.data.architecture_reading;
      return noteHead('观察选题 / '+num(i),p.area)+'<h2>'+p.title+'</h2>'+(reading?'<figure class="regions-photo"><img src="'+esc(reading.cover_image)+'" alt="'+esc(reading.cover_caption)+'"><figcaption>'+esc(reading.cover_caption)+'</figcaption></figure>':'')+'<p class="regions-hint"><b>观察问题</b>'+p.hint+'</p>'+foot(architectureReadingHash,'阅读街区选读');
    }
    if(!p.sceneId)return noteHead('观察选题 / '+num(i),p.area)+'<h2>'+p.title+'</h2>'+'<figure class="regions-photo"><img src="'+esc(architectureStops[1].cover)+'" alt="陈家祠正门厅教学模型"><figcaption>两座 3D 教学模型 · 非测绘复原</figcaption></figure><p class="regions-hint"><b>观察问题</b>'+p.hint+'</p>'+foot(architectureRouteHash,'查看建筑文化路线');
    return noteHead('观察选题 / '+num(i),p.area)+'<h2>'+p.title+'</h2>'+'<p class="regions-hint"><b>观察问题</b>'+p.hint+'</p>'+foot('#scene/'+p.sceneId,'进入观察');
  }
  /* 路线手记面板：两条路线的站序、进度与成果达成条件用同一套口径，与路线详情页一致 */
  const entries=routeEntries();
  const i=entries.findIndex(e=>e.id===id),e=entries[i];
  if(!e)return '';
  if(e.id===architectureRouteId)return noteHead('路线手记 / '+num(i),'广州 · '+architectureStops.length+' 站 3D')+'<h2>'+architectureTitle+'</h2><div class="field-journey">'+architectureStops.map((s,k)=>'<a href="'+buildingHash(s.id)+'"><i>'+num(k)+'</i><span><b>'+esc(s.title)+'</b><small>'+esc(s.kind)+'</small></span></a>').join('')+'</div><p class="regions-hint"><b>站点进度</b>'+architectureProgress()+' · 成果：提交对比小结</p>'+foot(architectureRouteHash,'查看路线');
  if(e.id==='food-quiz')return noteHead('互动学习 / '+num(i),'岭南饮食')+'<h2>美食合成猜菜</h2><p class="regions-hint"><b>怎么玩</b>看目标菜名，从食材手牌里挑对原料并选对灶台，60 秒内合成地道岭南味；答对解锁菜品图鉴。</p>'+foot('#food-quiz','进入美食合成猜菜');
  if(e.id==='workshop')return noteHead('互动学习 / '+num(i),'河源 · 和平墩头')+'<h2>墩头蓝织染工坊</h2><p class="regions-hint"><b>怎么玩</b>织布、浸染、晾晒，再给蓝布搭配纹样并做成明信片；作品保存在后端会话。</p>'+foot('#workshop','进入墩头蓝织染工坊');
  const r=routes().find(x=>x.id===e.id),ids=r.scene_ids,tasks=state.data.tasks.filter(t=>t.route_id===r.id);
  const done=ids.filter(sid=>isDone(sid)).length,submitted=tasks.filter(t=>state.results[t.id]).length;
  return noteHead('路线手记 / '+num(i),(r.region_ids.includes('region-gz')?'广州':'普宁')+' · '+ids.length+' 站图文')+'<h2>'+esc(r.name)+'</h2><div class="field-journey">'+ids.map((sid,k)=>{const [t,sub]=scene(sid).title.split('：');return '<a href="#scene/'+sid+'"><i>'+num(k)+'</i><span><b>'+esc(t)+'</b><small>'+esc(sub||'')+'</small></span></a>'}).join('')+'</div><p class="regions-hint"><b>站点进度</b>站点 '+done+'/'+ids.length+' 已完成 · 任务已提交 '+submitted+'/'+tasks.length+'</p>'+foot('#route/'+r.id,'查看路线');
}
function catalog(key){
  if(key==='route')return '<details class="field-catalog"><summary>路线进度与完成条件</summary><p>建筑路线先记录两站观察，再提交对比小结。图文路线完成全部场景和对应任务后，才记录为路线成果。已达成的图文路线：'+routes().filter(r=>state.routeDone[r.id]).length+' / '+routes().length+' 条。</p>'+'<p><a href="'+architectureRouteHash+'">建筑与街巷 →</a> · '+architectureProgress()+'</p>'+routes().map(desktopItinerary).join('')+'<a href="#me">回看我的探索 →</a></details>';
  const items=state.data.scenes;return '<details class="field-catalog"><summary>全部主题与场景</summary><p>已完成 '+items.filter(s=>isDone(s.id)).length+' / '+items.length+' 个场景</p>'+TOPIC_ORDER.map(k=>{const ss=items.filter(s=>(s.topic||SCENE_TOPICS[s.id])===k);return '<div class="field-topic-group"><a href="#topics/'+k+'">'+esc(TOPICS[k])+(ss.length||k==='architecture'?'':' · 筹备中')+'</a>'+(k==='architecture'?'<a href="'+architectureRouteHash+'">建筑与街巷 · 3D 路线</a>':'')+ss.map(s=>'<a href="#scene/'+s.id+'">'+esc(s.title)+'</a>').join('')+'</div>'}).join('')+'<a href="#regions">地区资料 →</a></details>';
}
export function h5Section(key){
  const [t,intro]=pages[key];const rows=key==='topics'?prompts.map((p,i)=>row(p.id,num(i),p.mark,p.ask,i===0)).join(''):key==='route'?routeTypeRows():'';
  const firstId=key==='topics'?prompts[0].id:architectureRouteId;
  const inner=key==='me'?fieldMe():'<div class="regions-left"><h1>'+t+'</h1><p class="regions-intro">'+intro+'</p><div class="field-rows">'+rows+'</div>'+(key==='route'?'<p class="field-margin">按站序观察；路线任务不计分。</p>':'')+catalog(key)+'</div><article class="regions-folio" id="field-sheet" aria-live="polite">'+sheet(key,firstId)+'</article>';
  return '<section class="regions-spread field-section" data-h5-page="'+key+'"><div class="regions-top"><a href="#home" class="regions-brand"><span aria-hidden="true">岭</span>岭南游纪 · 粤港澳文化地图</a><div class="regions-tools"><a class="regions-paper-button" href="#home">← 返回文化地图</a><details class="regions-directory"><summary class="regions-paper-button">▤　目录</summary>'+directoryPanel(key)+'</details></div></div><div class="regions-layout">'+inner+'</div><div class="regions-end"><span>岭南游纪 / 粤港澳文化地图</span><button class="directory-motion" type="button" data-regions-motion>减少动效</button><span>内部演示版 · 素材待授权</span></div></section>';
}
export function bindField(root){if(!root)return;
  // 复用实际续学书签，不复制节点、记录 ID 或操作事件。
  const records=root.querySelector('.regions-layout > .field-records');
  if(records){const bookmark=records.querySelector('.bookmark');if(bookmark)root.querySelector('.regions-left').append(bookmark);}
  root.addEventListener('click',e=>{const b=e.target.closest('button[data-field-choice]');if(!b||b.getAttribute('aria-pressed')==='true')return;root.querySelectorAll('[data-field-choice]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));root.querySelector('#field-sheet').innerHTML=sheet(root.dataset.h5Page,b.dataset.fieldChoice);});}

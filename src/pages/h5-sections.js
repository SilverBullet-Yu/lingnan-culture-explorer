import { directoryPanel } from './directory.js';
import {state,esc,isDone,routes,scene} from '../store.js';
import {TOPICS,TOPIC_ORDER,SCENE_TOPICS} from '../atlas/config.js';
import {desktopItinerary} from './route.js';
import {fieldMe} from './field-me.js';
import '../styles/regions-journal.css';
import '../styles/h5-sections.css';

const pages={topics:['02','主题索引','从一个生活里的问题出发，去现场寻找证据。'],route:['03','文化路线','选一条路线，按顺序读懂三处现场。'],me:['04','我的探索','']};
const prompts=[['空间与生活','雨天，行人为什么可以沿街走？','柱廊下的雨天','不进店，行人为什么也能从楼下走过？','scene-gz-qilou'],['声音与协作','英歌队怎样跟上同一个节拍？','锣鼓里的队形','听一听，队员如何借锣鼓声配合动作？','scene-cz-yingge-team'],['街区与记忆','一条老街里，哪些地方变了？','恩宁路的新与旧','哪些街区细节留下了过去的痕迹？','scene-gz-street']];
const num=n=>String(n+1).padStart(2,'0');
const row=(i,mark,title,sub)=>'<button type="button" class="field-row" data-field-choice="'+i+'" aria-controls="field-sheet" aria-pressed="'+(i===0)+'"><i>'+mark+'</i><span><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></span><em aria-hidden="true">›</em></button>';
const noteHead=(a,b)=>'<div class="regions-note-head"><b>'+esc(a)+'</b><span>'+esc(b)+'</span></div>';
const foot=(href,label)=>'<div class="regions-note-foot"><span>岭南游纪 / 田野手记</span><a class="regions-entry" href="'+esc(href)+'">'+label+'　→</a></div>';
function sheet(key,i){
  if(key==='topics'){
    const [, ,title,question,id]=prompts[i],s=scene(id);
    return noteHead('观察选题 / '+num(i),i===1?'普宁 · 英歌':'广州 · 街区')+'<h2>'+title+'</h2><figure class="regions-photo"><img src="'+esc(s.cover_image)+'" alt="'+esc(s.title)+'"><figcaption>'+esc(s.cover_caption)+'</figcaption></figure><p class="regions-hint"><b>观察问题</b>'+question+'</p>'+foot('#scene/'+id,'进入观察');
  }
  const r=routes()[i],ids=r.scene_ids;
  return noteHead('路线手记 / '+num(i),(i===0?'广州':'普宁')+' · '+ids.length+'站')+'<h2>'+esc(r.name)+'</h2><div class="field-journey">'+ids.map((id,k)=>{const [t,sub]=scene(id).title.split('：');return '<a href="#scene/'+esc(id)+'"><i>'+num(k)+'</i><span><b>'+esc(t)+'</b><small>'+esc(sub||'')+'</small></span></a>'}).join('')+'</div>'+foot('#route/'+r.id,'查看路线');
}
function catalog(key){
  if(key==='route')return '<details class="field-catalog"><summary>路线进度与完成条件</summary><p>完成所选路线的全部场景并提交全部任务，可点亮路线。已点亮 '+routes().filter(r=>state.routeDone[r.id]).length+' / '+routes().length+' 条。</p>'+routes().map(desktopItinerary).join('')+'<a href="#me">回看我的探索 →</a></details>';
  const items=state.data.scenes;return '<details class="field-catalog"><summary>全部主题与场景</summary><p>已完成 '+items.filter(s=>isDone(s.id)).length+' / '+items.length+' 个场景</p>'+TOPIC_ORDER.map(k=>{const ss=items.filter(s=>(s.topic||SCENE_TOPICS[s.id])===k);return '<div class="field-topic-group"><a href="#topics/'+k+'">'+esc(TOPICS[k])+(ss.length?'':' · 筹备中')+'</a>'+ss.map(s=>'<a href="#scene/'+esc(s.id)+'">'+esc(s.title)+'</a>').join('')+'</div>'}).join('')+'<a href="#regions">地区资料 →</a></details>';
}
export function h5Section(key){
  const [n,t,intro]=pages[key];const rows=key==='topics'?prompts.map(([a,b],i)=>row(i,num(i),a,b)).join(''):key==='route'?routes().map((r,i)=>row(i,i?'潮':'广',r.name,i?'普宁　/　角色、锣鼓与排练':'广州　/　建筑、早茶与街区')).join(''):'';
  const inner=key==='me'?fieldMe():'<div class="regions-left"><p class="regions-kicker">田野手记 / '+n+'</p><h1>'+t+'</h1><p class="regions-intro">'+intro+'</p><div class="field-rows">'+rows+'</div>'+(key==='route'?'<p class="field-margin">路线按地点串联观察，不计关卡与积分。</p>':'')+catalog(key)+'</div><article class="regions-folio" id="field-sheet" aria-live="polite">'+sheet(key,0)+'</article>';
  return '<section class="regions-spread field-section" data-h5-page="'+key+'"><div class="regions-top"><a href="#home" class="regions-brand"><span aria-hidden="true">岭</span>岭南游纪 · 田野手记</a><div class="regions-tools"><a class="regions-paper-button" href="#home">← 文化地图</a><details class="regions-directory"><summary class="regions-paper-button">▤　目录</summary>'+directoryPanel(key)+'</details></div></div><div class="regions-layout">'+inner+'</div><div class="regions-end"><span>岭南游纪 / 粤港澳文化地图</span><button class="directory-motion" type="button" data-regions-motion>减少动效</button><span>内部演示版 · 素材待授权</span></div></section>';
}
export function bindField(root){if(!root)return;
  // 复用实际续学书签，不复制节点、记录 ID 或操作事件。
  const records=root.querySelector('.regions-layout > .field-records');
  if(records){const bookmark=records.querySelector('.bookmark');if(bookmark)root.querySelector('.regions-left').append(bookmark);}
  root.addEventListener('click',e=>{const b=e.target.closest('button[data-field-choice]');if(!b||b.getAttribute('aria-pressed')==='true')return;root.querySelectorAll('[data-field-choice]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));root.querySelector('#field-sheet').innerHTML=sheet(root.dataset.h5Page,Number(b.dataset.fieldChoice));});}

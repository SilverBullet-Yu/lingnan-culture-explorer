import { directoryPanel } from './directory.js';
/* 探索地区：地图选站与地区索引共用一个手记。 */
import '../styles/regions-journal.css';
import { state, esc, routes, scene } from '../store.js';
import {architectureStops, regionHash} from '../route-links.js';

const stations = {
  'region-gz': { x:46.97, y:45.12, image:'architecture/chen-clan-entrance-hall/assembled.png', caption:'陈家祠正门厅 · 教学模型，非测绘复原', question:'进入广州后，沿建筑路线观察骑楼廊道和正门厅。' },
  'region-cz': { x:83.84, y:41.93, image:'assets/sticker-6.jpg', caption:'潮汕工夫茶 · 项目原创示意' },
};
const observations = {
  'region-cz': { title:'脸谱与双槌', image:'yingge/assets/pn-yingge-performance.png', alt:'普宁英歌表演者持双槌腾跃', credit:'照片：普宁市人民政府门户网站 · 内部演示，公开使用授权待核验', question:'先看脸，再看手：脸上画了什么？两手各拿着什么？', hint:'留意脸上的色块和线条，再找左手和右手握着的器物。', answer:'脸谱是辨认角色形象的线索，两手各握着一支表演用的英歌槌。只凭这张照片，无法判断整队的节奏或动作顺序。' },
};
const compass = '<svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="19" stroke="#879980"/><path d="M24 1v46M1 24h46" stroke="#879980" stroke-width=".7"/><path d="m24 6 6 18-6-3-6 3z" fill="#315645"/><path d="m24 42 6-18-6 3-6-3z" stroke="#315645"/></svg>';

function entries(){
  return state.data.regions.map(region=>{
    const count=state.data.scenes.filter(s=>s.region_id===region.id).length;
    return {...region, count, open:region.status==='open'&&(count>0||region.id==='region-gz'&&architectureStops.length>0)};
  }).sort((a,b)=>Number(b.open)-Number(a.open));
}

function journal(region,index,total){
  const station=stations[region.id];
  const routeCount=region.open?routes().filter(route=>(route.scene_ids||[]).some(id=>scene(id)?.region_id===region.id)).length:0;
  const picture=region.open&&station?.image
    ? '<figure class="regions-photo"><img src="'+esc(station.image)+'" alt="'+esc(station.caption)+'"><figcaption>'+esc(station.caption)+'</figcaption></figure>'
    : '<div class="regions-placeholder" aria-hidden="true">'+esc(region.icon||region.name)+'</div>';
  return '<div class="regions-note-head"><b>'+String(index+1).padStart(2,'0')+' / '+String(total).padStart(2,'0')+'　·　'+esc(region.culture_name)+'</b><span>'+(region.open?'可进入学习':'仅可查看简介')+'</span></div>'
    +'<h2>'+esc(region.name)+'</h2><p class="regions-keywords">'+(region.keywords||[]).map(esc).join(' / ')+'</p>'+picture
    +'<p class="regions-hint"><b>'+(station?.question?'观察提示':'地区手记')+'</b>'+esc(station?.question||region.description)+'</p>'
    +'<div class="regions-note-foot"><span>'+(region.id==='region-gz'?architectureStops.length+' 站 3D 观察 · 街区选读':region.open?routeCount+' 条路线 · '+region.count+' 个学习场景':'暂无学习场景')+'</span>'
    +(region.open&&observations[region.id]?'<button type="button" class="regions-paper-button" data-observe="'+esc(region.id)+'" aria-haspopup="dialog">进入观察</button>':'')
    +'<a class="regions-entry" href="'+regionHash(region.id)+'">'+(region.open?'进入'+esc(region.name):'查看简介')+'　→</a></div>';
}

export function regions(){
  const list=entries(), current=list[0];
  const openList=list.filter(r=>r.open), plannedList=list.filter(r=>!r.open);
  const renderTab=r=>'<button type="button" class="regions-tab" data-select-region="'+esc(r.id)+'" aria-controls="regions-journal" aria-pressed="'+(r===current)+'"><b>'+esc(r.name)+'</b><small>'+(r.open?'已开放':'可看简介')+'</small></button>';
  const tabs=openList.map(renderTab).join('')
    +(plannedList.length?'<div class="regions-planned-label" style="grid-column:1/-1;font-size:12px;color:var(--regions-muted);margin-top:4px;border-top:1px dashed var(--regions-line);padding-top:6px">以下 '+plannedList.length+' 个地区仅可查看简介</div>'+plannedList.map(renderTab).join(''):'');
  const pins=list.filter(r=>r.open&&stations[r.id]).map(r=>{
    const {x,y}=stations[r.id];
    return '<button type="button" class="regions-pin" style="--x:'+x+'%;--y:'+y+'%" data-select-region="'+esc(r.id)+'" aria-controls="regions-journal" aria-pressed="'+(r===current)+'"><span>'+esc(r.name)+'</span></button>';
  }).join('');
  return '<section class="regions-spread" aria-labelledby="regions-heading"><div class="regions-top"><a href="#home" class="regions-brand"><span aria-hidden="true">岭</span>岭南游纪 · 田野手记</a>'
    +'<div class="regions-tools"><a class="regions-paper-button" href="#home" aria-label="返回文化地图">← 返回文化地图</a><details class="regions-directory"><summary class="regions-paper-button"><span aria-hidden="true">▤</span> 目录</summary>'+directoryPanel('regions')+'</details></div></div>'
    +'<div class="regions-layout"><div class="regions-left"><p class="regions-kicker">田野手记 / 01</p><h1 id="regions-heading">地区资料</h1><p class="regions-intro">从地图或地区索引选一站，再查看该地区的路线或简介。</p>'
    +'<div class="regions-map"><img src="assets/home-provincial-map.svg" alt="广东文化分区示意图"><div class="regions-compass" aria-hidden="true">北'+compass+'</div><div role="group" aria-label="地图选站">'+pins+'</div></div>'
    +'<div class="regions-ledger"><div class="regions-index-head"><b>地区索引</b><small>选择地区，查看右侧手记</small></div><div class="regions-tabs" role="group" aria-label="地区索引">'+tabs+'</div></div></div>'
    +'<article class="regions-folio" id="regions-journal" aria-label="地区手记" aria-live="polite">'+(current?journal(current,0,list.length):'<p>暂无地区资料。</p>')+'</article></div>'
    +'<div class="regions-end"><span>岭南游纪 / 粤港澳文化地图</span><button class="directory-motion" type="button" data-regions-motion>减少动效</button><span>内部演示版 · 素材待授权</span></div></section>';
}

export function showRegionObservation(id, entry, section, closeLabel='返回观察案例'){
  const item=observations[id];
  if(!item)return;
  const dialog=document.createElement('dialog');
  dialog.className='regions-observation';
  dialog.setAttribute('aria-labelledby','regions-observation-title');
  dialog.innerHTML='<form method="dialog"><button class="regions-paper-button" autofocus>'+esc(closeLabel)+'</button></form>'
    +'<h2 id="regions-observation-title">'+esc(item.title)+'</h2><p><strong>'+esc(item.question)+'</strong> '+esc(item.hint)+'</p>'
    +'<figure class="regions-photo"><img src="'+esc(item.image)+'" alt="'+esc(item.alt)+'"><figcaption>'+esc(item.credit)+'</figcaption></figure>'
    +'<details><summary>核对观察线索</summary><p>'+esc(item.answer)+'</p></details>';
  section.append(dialog);
  dialog.addEventListener('close',()=>{dialog.remove();entry.focus();},{once:true});
  dialog.showModal();
}

export function bindRegions(section){
  if(!section)return;
  const list=entries();
  const panel=section.querySelector('#regions-journal');
  const menu=section.querySelector('.regions-directory');
  const summary=menu.querySelector('summary');
  const motion=section.querySelector('[data-regions-motion]');
  const globalMotion=document.getElementById('motion');
  const syncMotion=()=>{
    motion.textContent=globalMotion.textContent;
    motion.setAttribute('aria-pressed',globalMotion.getAttribute('aria-pressed'));
  };
  syncMotion();
  section.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&menu.open){menu.open=false;summary.focus();event.preventDefault();}
  });
  section.addEventListener('click',event=>{
    if(!menu.contains(event.target))menu.open=false;
    if(event.target.closest('[data-regions-motion]')){globalMotion.click();syncMotion();return;}
    if(event.target.closest('[aria-current="page"]')){menu.open=false;summary.focus();return;}
    const entry=event.target.closest('[data-observe]');
    if(entry){
      showRegionObservation(entry.dataset.observe,entry,section,'返回地区选站');
      return;
    }
    const button=event.target.closest('[data-select-region]');
    if(!button||button.getAttribute('aria-pressed')==='true')return;
    const id=button.dataset.selectRegion;
    const index=list.findIndex(r=>r.id===id);
    if(index<0)return;
    section.querySelectorAll('[data-select-region]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.selectRegion===id)));
    panel.innerHTML=journal(list[index],index,list.length);
  });
}

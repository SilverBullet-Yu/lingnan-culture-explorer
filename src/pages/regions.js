import { guideSpread } from './directory.js';
import { state, esc } from '../store.js';
import { architectureStops, regionHash } from '../route-links.js';
import { CULTURES } from '../atlas/config.js';
import { culturePage } from './culture.js';
import { missingPage } from './missing.js';
import { regionDescriptor } from './region.js';
import { guangzhouRegionDescriptor } from './guangzhou-architecture.js';
import '../styles/regions-journal.css';
import './guide-plates.css';

const observations = {
  'region-cz': { title:'脸谱与双槌', image:'yingge/assets/pn-yingge-performance.png', alt:'普宁英歌表演者持双槌腾跃', credit:'照片：普宁市人民政府门户网站 · 仅限课堂内部演示，素材待授权', question:'先看脸，再看手：脸上画了什么？两手各拿着什么？', hint:'留意脸上的色块和线条，再找左手和右手握着的器物。', answer:'脸谱是辨认角色形象的线索，两手各握着一支表演用的英歌槌。只凭这张照片，无法判断整队的节奏或动作顺序。' },
};
function entries(){
  return state.data.regions.map(region=>{
    const count=state.data.scenes.filter(s=>s.region_id===region.id).length;
    return {...region, count, open:region.status==='open'&&(count>0||region.id==='region-gz'&&architectureStops.length>0)};
  }).sort((a,b)=>Number(b.open)-Number(a.open));
}


// 六地的封面、背景资料和可用学习入口在同一页呈现。
function journal(region,index,total) {
  const detail = region.id==='region-gz' ? guangzhouRegionDescriptor() : regionDescriptor(region.id);
  const photo = detail.photo;
  const route = detail.routes.find(item=>item.href);
  const cover = photo ? '<figure class="regions-photo"><img src="'+esc(photo.image)+'" alt="'+esc(photo.alt)+'"><figcaption>'+photo.credit+'</figcaption></figure>' : '';
  const observation = observations[region.id]
    ? '<button type="button" class="regions-paper-button" data-observe="'+esc(region.id)+'" aria-haspopup="dialog">观察脸谱与双槌</button>' : '';
  const learn = route ? '<a class="regions-entry" href="'+esc(route.href)+'">'+esc(route.title)+'　→</a>' : '';
  const number = value=>String(value).padStart(2,'0');
  return '<div class="regions-note-head"><b>'+number(index+1)+' / '+number(total)+'　·　'+esc(region.culture_name)+'</b><span>'+esc((region.keywords||[]).join(' / '))+'</span></div>'
    +'<h2 data-region="'+esc(region.id)+'">'+esc(region.name)+'</h2>'
    +(region.keywords?.length?'<p class="regions-keywords"><b>关键词</b>'+esc(region.keywords.join(' ｜ '))+'</p>':'')+cover
    +(route ? '<p class="regions-hint">'+detail.proposition+'</p>' : '<p class="guide-copy">'+esc(region.description)+'</p>')
    +'<div class="regions-note-foot">'+observation+learn+'</div>';
}

export function regions(page,id){
  const list=entries();
  const culture = page==='culture';
  const city = page==='region' ? list.find(r=>r.id===id) : list[0];
  if(!city)return missingPage('地区');
  const circles=['guangfu','kejia','chaoshan'];
  if(culture && !circles.includes(id))return missingPage('文化圈');
  const tabs=list.map(r=>'<a class="regions-tab" href="'+regionHash(r.id)+'" '+(!culture && r===city?'aria-current="page"':'')+'>'
    +(r.cover_image?'<img src="'+esc(r.cover_image)+'" alt="">':'')+'<span><b>'+esc(r.name)+'</b><small>'+esc(r.culture_name)+'</small></span></a>').join('');
  const cultures=circles.map(k=>'<a href="#culture/'+k+'" '+(culture&&id===k?'aria-current="page"':'')+'>'+esc(CULTURES[k].name)+'</a>').join('');
  const index='<div class="guide-heading"><b>六地风物</b><a class="guide-map" href="#atlas" aria-haspopup="dialog">展开完整地图　↗</a></div>'
    +'<div class="regions-tabs">'+tabs+'</div>'
    +'<div class="guide-heading"><b>文化圈</b></div><div class="guide-picks">'+cultures+'</div>';
  return guideSpread('regions',index,culture?culturePage(id):journal(city,list.indexOf(city),list.length));
}

export function showRegionObservation(id, entry, section, closeLabel='返回观察案例'){
  const item=observations[id];
  if(!item)return;
  const dialog=document.createElement('dialog');
  dialog.className='regions-observation journey-panel';
  dialog.setAttribute('aria-labelledby','regions-observation-title');
  // 局部图共用原片，取景框按 1080 × 720 像素标定。
  const details=[
    ['545 131 130 130','看脸谱','眉眼周围有哪些颜色？'],
    ['406 0 178 178','看高举的手','槌身朝哪边倾斜？'],
    ['565 312 178 178','看腰旁的手','手指握在槌的什么位置？'],
  ].map(([frame,label,ask],i)=>`<li>
    <svg aria-hidden="true" viewBox="${frame}"><image width="1080" height="720" href="${esc(item.image)}"/></svg>
    <div><b><i>0${i+1}</i>${label}</b><span>${ask}</span></div>
  </li>`).join('');
  dialog.innerHTML=`<form method="dialog"><span>普宁英歌　／　实景观察</span><button class="regions-paper-button" autofocus>${esc(closeLabel)}</button></form>
    <h2 id="regions-observation-title">${esc(item.title)}</h2>
    <p>${esc(item.question)}</p>
    <div class="guide-observe">
      <figure><img src="${esc(item.image)}" alt="${esc(item.alt)}"><figcaption>${esc(item.credit)}</figcaption></figure>
      <ol>${details}</ol>
    </div>
    <details><summary>核对观察线索</summary><p>${esc(item.hint)}${esc(item.answer)}</p></details>`;
  section.append(dialog);
  dialog.addEventListener('close',()=>{dialog.remove();entry.focus();},{once:true});
  dialog.showModal();
}

export function bindRegions(section){
  const button=section?.querySelector('[data-observe]');
  if(button)button.onclick=()=>showRegionObservation(button.dataset.observe,button,section,'返回图录');
}

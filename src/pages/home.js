/* 首页专用地图图志。#atlas 仍由既有完整版页面承载。 */
import { atlasMarkup } from '../atlas/render.js';
import { readTravel } from '../travel.js';
import { esc } from '../store.js';
import { markerImage } from '../folio-art.js';
import { places } from '../route-links.js';
import { rememberVisit, visit } from '../visit.js';

const stations = Object.values(places);
const icon = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" aria-hidden="true"><path d="'+path+'"/></svg>';
const trailIcon = icon('M6 9a3 3 0 1 1 0-6 3 3 0 0 1 0 6m3-3h8a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h8m3 3a3 3 0 1 1 0-6 3 3 0 0 1 0 6');
const placesByKey = new Map(stations.map(station => [station.key, station.tag]));

function travelLog(history) {
  if (!history.length) return '<p>选一枚纸签，走进当地。</p><small>广东 21 市　·　香港　·　澳门</small>';
  const recent = history.slice(-3).map(key => '<span>'+placesByKey.get(key)+'</span>').join(' → ');
  return '<div class="n-travel"><b>'+trailIcon+(history.length > 3 ? '最近行程' : '我的足迹')+'</b>' +
    '<div>'+recent+'</div><small>已到访 '+new Set(history).size+' / 3 地　·　按到访顺序连线</small></div>';
}
const compass = '<svg  viewBox="-29 -29 58 58"><circle r="21" stroke="#987342" stroke-width=".6" fill="none"/><circle r="19" stroke="#887142" stroke-width=".5" stroke-dasharray="1 3" fill="none"/><path d="M-28 0h56M0-28v56M-14-14l28 28M-14 14l28-28" stroke="#a2824f" stroke-width=".5"/><path d="M0-24L6 2L0-1L-6 2Z" fill="#184538"/><path d="M0 24L5 3L0 6L-5 3Z" fill="#957448"/><circle r="2" fill="#f2d997"/></svg>';
const info = '到访顺序、进度、收藏、任务结果和笔记保存在当前浏览器的 localStorage，跟读录音保存在 IndexedDB。保存时这些记录都不会上传。仅当你主动确认发送 AI 提问或点评时，本次文字和相关课程资料才会发送给模型服务。工坊作品单独保存在后端会话。在「我的探索」选择「清除本机学习记录」后，学习记录无法恢复，界面设置会保留。清除浏览器数据也可能移除这些记录。';

export function home(){
  const history = readTravel();
  const heading = '<div class="n-ink"><h1 id="atlas-heading">岭南游纪<span aria-hidden="true">粤</span></h1>' +
    '<h2>粤港澳文化地图</h2>'+travelLog(history)+'</div>';
  const menu = '<div class="map-stamps" data-stamps role="status" aria-label="文化章">正在读取文化章…</div>';
  const markers = '<div class="n-markers" role="group" aria-label="探索地点">'+stations.map(s=>{
    const seen = history.includes(s.key);
    const attrs = 'aria-label="'+s.label+'"'+(visit().city===s.code?' aria-current="location"':'')+
      (seen?' aria-description="'+(history.at(-1)===s.key?'最近到访':'已到访')+'"':'');
    const classes = 'n-marker'+(seen?' visited':'')+(history.at(-1)===s.key?' latest':'');
    return '<button type="button" class="'+classes+'" data-city="'+s.city+'" data-code="'+s.code+'" '+attrs+' hidden>'+
      '<span class="n-mark-label"><img draggable="false" src="'+markerImage(s.key)+'" alt="">'+s.tag+icon('M9 5l7 7-7 7')+'</span>'+
      '<span class="n-pin-dot" aria-hidden="true">'+(seen?icon('M5 12l5 5 9-11'):'')+'</span>'+
      '<svg class="n-leader" aria-hidden="true"><path/></svg></button>';
  }).join('')+'</div>';
  const tools = '<div class="n-compass" aria-hidden="true">北'+compass+'</div><div class="n-rail">拖动平移　·　滚轮缩放</div>';
  const privacy = '<aside class="n-data"><button type="button" aria-expanded="false" aria-controls="home-privacy">学习记录仅存本机</button><div id="home-privacy" hidden><p>'+esc(info)+'</p><button type="button" class="n-ack">知道了</button></div></aside>';
  return atlasMarkup({ immersive:true, heading, markers, overlays:menu+tools+privacy });
}

export function bindHome(section){
  if(!section)return;
  const q = selector => section.querySelector(selector);
  const markers = [...section.querySelectorAll('.n-marker')];
  const pairs = ['.n-dir','.n-data>button'].map(selector=>{
    const button=q(selector);
    if(!button)return null;
    const panel=section.querySelector('#'+button.getAttribute('aria-controls'));
    return panel?[button, panel]:null;
  }).filter(Boolean);
  const expand = (button,panel,on) => { panel.hidden=!on; button.setAttribute('aria-expanded',String(on)); };
  pairs.forEach(([button,panel])=>{
    button.onclick=()=>{
      const open=panel.hidden;
      pairs.forEach(([b,p])=>expand(b,p,b===button&&open));
    };
    panel.addEventListener('click',event=>{
      if(event.target.closest('a')){
        expand(button,panel,false);
        if(event.target.closest('a').hash===location.hash)button.focus();
      }
    });
  });
  section.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const pair=pairs.find(([,panel])=>!panel.hidden);
    if(pair){expand(...pair,false);pair[0].focus();}
    else return;
    event.preventDefault();
  });
  section.addEventListener('pointerdown',event=>{
    pairs.forEach(([button,panel])=>{if(!panel.hidden&&!panel.contains(event.target)&&!button.contains(event.target))expand(button,panel,false);});
  });
  q('.n-ack').onclick=()=>{
    document.querySelector('#lingnan-storage-notice button')?.click();
    const dataPair=pairs.find(([b])=>b.getAttribute('aria-controls')==='home-privacy');
    if(dataPair){expand(...dataPair,false);dataPair[0].focus();}
  };
  markers.forEach(marker=>{
    const station=stations.find(s=>s.code===marker.dataset.code);
    marker.onclick=()=>{
      pairs.forEach(([b,p])=>expand(b,p,false));
      rememberVisit({map:q('.atlas-stage').paperView, city:station.code});
      location.hash=station.href;
    };
  });
  const stage=q('.atlas-stage');
  stage.addEventListener('atlas:layout',event=>placeMarkers(section,markers,event.detail));
  const returning=q('.n-marker[aria-current=location]');
  if(returning){
    // SVG 异步布局和降级列表都会先解除 hidden。
    const ready=new MutationObserver(()=>{
      if(returning.hidden)return;
      ready.disconnect();
      returning.focus({preventScroll:true});
    });
    ready.observe(returning,{attributes:true,attributeFilter:['hidden']});
  }
}

/* 纸签与锚点是同一个按钮。只挪动纸签，锚点始终留在地理位置。 */
function placeMarkers(section, markers, { points, width }) {
  const rect = section.querySelector('.atlas-stage').getBoundingClientRect();
  const margin = 10;
  const blocked = [...section.querySelectorAll('.n-tools, .map-stamps, .n-compass')].map(el => el.getBoundingClientRect());
  const visible = [];
  for (const marker of markers) {
    const [x, y] = points[marker.dataset.code];
    marker.hidden = x < margin || x > rect.width - margin || y < margin || y > rect.height - margin;
    if (marker.hidden) continue;
    visible.push({marker, x, y});
    blocked.push({left:rect.left+x-12, right:rect.left+x+12, top:rect.top+y-12, bottom:rect.top+y+12});
  }
  const clamp = (value, max) => Math.min(max-margin, Math.max(margin,value));
  for (const {marker, x, y} of visible) {
    const w = marker.offsetWidth, h = marker.offsetHeight;
    const gap = Math.max(24, width * .055);
    const left = [x - gap - w, y - Math.max(width * .085, 48) - h/2];
    const above = [x - w * .28, y - gap - h];
    const below = [x + gap - w * .14, y + gap * 1.35];
    const right = [x + gap, y - h/2];
    const choices = marker.dataset.code === '440100' ? [left, above, below, right]
      : marker.dataset.code === '441600' ? [above, right, left, below] : [below, right, above, left];
    const boxes = choices.map(([tx,ty]) => {
      const l = rect.left + clamp(tx,rect.width-w), t = rect.top + clamp(ty,rect.height-h);
      return {left:l, top:t, right:l+w, bottom:t+h};
    });
    const box = boxes.find(b => blocked.every(o => b.right+6<=o.left || b.left-6>=o.right ||
      b.bottom+6<=o.top || b.top-6>=o.bottom)) || boxes[0];
    blocked.push(box);
    const tx = box.left-rect.left, ty = box.top-rect.top, dx = x-tx, dy = y-ty;
    marker.style.left = tx+'px';
    marker.style.top = ty+'px';
    marker.style.setProperty('--dot-x', dx+'px');
    marker.style.setProperty('--dot-y', dy+'px');
    const side = dx < 0 || dx > w;
    const endX = side ? w/2 : dx;
    const endY = side ? h/2 : dy < 0 ? 0 : h;
    const bend = dx < 0 ? 'H'+(dx*.58)+' V'+endY : 'V'+endY;
    marker.querySelector('.n-leader path').setAttribute('d', 'M'+dx+' '+dy+' '+bend+' H'+endX);
  }
}

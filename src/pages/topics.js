/* 主题详情：索引页（#topics）由 h5-sections.js 承接观察选题与七类主题目录，
   本文件只负责 #topics/:key 的主题详情。 */
import { state, esc } from '../store.js';
import { assetBadge } from '../asset-badges.js';
import { TOPICS, SCENE_TOPICS } from '../atlas/config.js';
import { missingPage } from './missing.js';
import {architectureRouteHash, architectureStops, yinggeRouteHash} from '../route-links.js';
import {folioArt} from '../folio-art.js';

export function hallPlate(){
  const photo={ image: 'architecture/chen-clan-entrance-hall/route-daylight.webp', alt: '陈家祠首进正门厅日间实拍', credit: '<a href="https://commons.wikimedia.org/wiki/File:Chen_Clan_Ancestral_Hall_2025.06_02.jpg" target="_blank" rel="noopener noreferrer">Shujianyang 摄</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · 缩放压缩，未裁切' };
  return '<figure class="regions-photo"><img src="'+esc(photo.image)+'" alt="'+esc(photo.alt)+'"><figcaption>'+esc(photo.alt)+' · '+photo.credit+'</figcaption></figure>';
}

function heading(label, area, title, question){
  return `<div class="regions-note-head guide-plate-head"><b>文化主题 ／ ${label}</b><span>${area}</span></div>
    <h2>${esc(title)}</h2><p class="guide-plate-ask">${question}</p>`;
}
function action(href, label){
  return `<div class="regions-note-foot"><a class="regions-entry" href="${href}">${label}　→</a></div>`;
}
function captions(items){
  return '<ol class="guide-captions">'+items.map(([label,detail],i)=>
    `<li><b><i>0${i+1}</i>${esc(label)}</b><span>${esc(detail)}</span></li>`).join('')+'</ol>';
}
function architecture(){
  return heading('建筑','广州 · 两站模型观察',TOPICS.architecture,'沿街走和进门时，屋檐下的柱子怎样引导脚步？')
    +'<div class="guide-hall">'+hallPlate()+'</div>'
    +captions([[architectureStops[0].title,'找一找，哪段廊道能一路遮雨？'],[architectureStops[1].title,'从台阶望过去，入口在哪里？']])
    +action(architectureRouteHash,'查看建筑与街巷路线');
}
function folk(){
  const scenes=state.data.scenes.filter(s=>(s.topic||SCENE_TOPICS[s.id])==='folk');
  const entries=scenes.map((s,i)=>{
    const [name,subject]=s.title.split('：');
    return `<a class="guide-folk-stop" href="#scene/${esc(s.id)}">
      <img src="${esc(s.cover_image)}" alt="${esc(s.cover_caption)}">
      <div><h3><i>0${i+1}</i>${esc(name)}</h3><strong>${esc(subject)}</strong>
      <small>${assetBadge(s.cover_image)}${esc(s.cover_caption)}</small></div><span aria-hidden="true">›</span></a>`;
  }).join('');
  return heading('民俗','普宁 · 英歌上场前',TOPICS.folk,'从一个人的动作到一支队伍的配合，英歌队员怎样跟上同一拍？')
    +'<div class="guide-folk">'+entries+'</div>'+action(yinggeRouteHash,'查看英歌路线');
}
function food(){
  const dishes=[[folioArt.gz.dish,'广府','虾饺'],[folioArt.cs.dish,'潮汕','粿条'],[folioArt.hy.dish,'客家','酿豆腐']];
  const table=dishes.map(([image,area,name])=>
    `<figure><img src="${image}" alt="${name}水彩插画"><figcaption><span>${area}</span>${name}</figcaption></figure>`).join('');
  return heading('饮食','广府 · 潮汕 · 客家','岭南食桌','看看这三道菜，你能从外形猜出它们用了哪些食材吗？')
    +'<div class="guide-dishes">'+table+'</div>'
    +captions([['认菜名','看清菜名和地方风味'],['配食材','选好食材，送到对应灶台'],['翻文化卡','合成后读一读菜里的故事']])
    +`<div class="regions-note-foot">
      <button type="button" class="regions-paper-button" data-food-book aria-haspopup="dialog">美食百科</button>
      <a class="regions-entry" href="#food-quiz">进入岭南食桌　→</a>
    </div>`;
}

function craft(){
  const cloth = '<div class="guide-indigo"><img src="'+folioArt.hy.scene+'" alt="三块蓝布"></div>';
  const steps = [['选线织布','选好线色，织出布面'],['浸染晾晒','浸入染缸，挂上晾架'],['布面构图','选好纹样，制成明信片']];
  return heading('技艺','河源 · 和平','墩头蓝织染工坊','哪一块布的颜色最深？哪一块有白色的花纹？')
    +cloth+captions(steps)+action('#workshop','进入工坊');
}

export function topicsPage(key){
  if(!Object.hasOwn(TOPICS,key)||key==='all')return missingPage('主题');
  const displays={architecture,folk,food,craft};
  if(displays[key])return displays[key]();
  return '<div class="regions-note-head"><b>文化主题</b></div><h2>'+esc(TOPICS[key])+'</h2><p class="regions-hint">这个主题暂无资料。请在左页选择已开放的主题。</p>';
}

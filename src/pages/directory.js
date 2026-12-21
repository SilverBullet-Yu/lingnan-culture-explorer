import '../styles/handbook-menu.css';
import { esc } from '../store.js';

const paths = {
  home: 'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2z M9 3v16m6-14v16',
  regions: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  topics: 'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
  route: 'M8 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0h10a3.5 3.5 0 1 1 0 7H6a3.5 3.5 0 1 0 0 7h10a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  me: 'M6 2h14v20H6z M3 6h5m-5 6h5m-5 6h5m3-11h6m-6 4h4',
  next: 'M9 5l7 7-7 7',
  close: 'M5 5l14 14M19 5 5 19',
  menu: 'M3 6h18M3 12h18M3 18h18',
  back: 'M21 12H3m7-7-7 7 7 7',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0z M4 21v-2a8 6 0 0 1 16 0v2',
  full: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  exit: 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
};

export function hudIcon(name) {
  return '<svg class="lh-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + paths[name] + '"/></svg>';
}


// 地区、专题与行程共用一册图录。散发过的链接仍可直达对应内容。
export const isGuide = (page, id) => ['regions','region','topics','culture','atlas'].includes(page) || (page === 'route' && !id);

export function guideTabs(tab){
  const tabs = [['regions','地区'],['topics','主题'],['route','路线']];
  const links = tabs.map(([id,name]) =>
    '<a href="#'+id+'" '+(id===tab?'aria-current="page"':'')+'>'+hudIcon(id)+name+'</a>'
  ).join('');
  return '<p class="regions-kicker">岭南游纪 ／ 查阅篇</p><h1>岭南图录</h1><nav class="guide-tabs" aria-label="图录分类">'+links+'</nav>';
}

export function guideSpread(tab, index, content) {
  return '<section class="regions-spread field-section guide-book" data-h5-page="'+tab+'">'
    +'<div class="regions-layout book-pages"><div class="regions-left">'+guideTabs(tab)+index+'</div>'
    +'<article class="regions-folio" id="field-sheet" aria-live="polite">'+content+'</article>'
    +paperFooter()+'</div></section>';
}

/* 纸页顶栏只保留返回入口；分区导航统一由常驻 HUD 承接，避免每页重复一套目录。 */
export function paperTop(back,label){
  return '<div class="regions-top"><a href="'+esc(back)+'" class="regions-paper-button">← '+esc(label)+'</a></div>';
}

/* 纸页页脚：品牌、演示边界各只出现一次。 */
export function paperFooter(){
  return '<div class="regions-end"><span>岭南游纪 / 粤港澳文化地图</span><span>内部演示版 · 素材待授权</span></div>';
}

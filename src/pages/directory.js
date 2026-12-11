import '../styles/handbook-menu.css';
import { esc } from '../store.js';

/* 五项常驻目录：HUD 菜单与纸页共用的唯一分区索引。 */
export const directoryItems=[['home','文化地图'],['regions','地区资料'],['topics','主题索引'],['route','文化路线'],['me','我的探索']];

export function directoryPanel(activeKey){
  return '<nav class="handbook-menu" aria-label="手记目录"><strong>手记目录</strong>'+directoryItems.map(([id,title])=>'<a href="#'+id+'"'+(id===activeKey?' aria-current="page"':'')+'>'+title+'<small aria-hidden="true">'+(id===activeKey?'当前':'→')+'</small></a>').join('')+'</nav>';
}

/* 纸页顶栏只保留返回入口；分区导航统一由常驻 HUD 承接，避免每页重复一套目录。 */
export function paperTop(back,label){
  return '<div class="regions-top"><a href="'+esc(back)+'" class="regions-paper-button">← '+esc(label)+'</a></div>';
}

/* 纸页页脚：品牌、演示边界各只出现一次。 */
export function paperFooter(){
  return '<div class="regions-end"><span>岭南游纪 / 粤港澳文化地图</span><span>内部演示版 · 素材待授权</span></div>';
}

export function paperDetail(key,body){
  const item=directoryItems.find(([id])=>id===key);
  const label='返回'+(item?item[1]:'文化地图');
  return '<section class="regions-spread paper-detail">'+paperTop('#'+key,label)+'<div class="paper-detail-content">'+body+'</div>'+paperFooter()+'</section>';
}

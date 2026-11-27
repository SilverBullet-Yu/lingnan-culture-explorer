import '../styles/handbook-menu.css';
export const directoryItems=[['home','文化地图'],['regions','地区资料'],['topics','主题索引'],['route','文化路线'],['me','我的探索']];
export function directoryPanel(key,home=false){
  const active=key==='scene'?'route':key;
  return '<nav class="handbook-menu'+(home?' n-menu':'')+'"'+(home?' id="home-directory" hidden':'')+' aria-label="手记目录"><strong>手记目录</strong>'+directoryItems.map(([id,title])=>'<a href="#'+id+'"'+(id===active?' aria-current="page"':'')+'>'+title+'<small aria-hidden="true">'+(id===active?'当前':'→')+'</small></a>').join('')+'</nav>';
}

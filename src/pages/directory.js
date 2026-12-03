import '../styles/handbook-menu.css';
import { esc } from '../store.js';
export const directoryItems=[['home','文化地图'],['regions','地区资料'],['topics','主题索引'],['route','文化路线'],['me','我的探索']];
export function directoryPanel(key,home=false){
  const active=key==='scene'?'route':key;
  return '<nav class="handbook-menu'+(home?' n-menu':'')+'"'+(home?' id="home-directory" hidden':'')+' aria-label="手记目录"><strong>手记目录</strong>'+directoryItems.map(([id,title])=>'<a href="#'+id+'"'+(id===active?' aria-current="page"':'')+'>'+title+'<small aria-hidden="true">'+(id===active?'当前':'→')+'</small></a>').join('')+'</nav>';
}

export function paperNavigation(key,back='#'+key,label='返回'+directoryItems.find(([id])=>id===key)[1]){
  return '<div class="regions-top"><a href="'+esc(back)+'" class="regions-paper-button">← '+esc(label)+'</a></div>';
}

export function paperDetail(key,body){
  return '<section class="regions-spread paper-detail">'+paperNavigation(key)+'<div class="paper-detail-content">'+body+'</div>'
    +'<div class="regions-end"><span>岭南游纪 / 粤港澳文化地图</span><button class="directory-motion" type="button" data-regions-motion>减少动效</button><span>内部演示版 · 素材待授权</span></div></section>';
}

export function bindPaperNavigation(root){
  if(!root)return;
  const menu=root.querySelector('.regions-directory');
  if(menu){
    const summary=menu.querySelector('summary');
    const close=()=>{menu.open=false;summary.focus();};
    root.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&menu.open){close();event.preventDefault();}
    });
    root.addEventListener('click',event=>{
      if(!menu.contains(event.target))menu.open=false;
    });
    menu.querySelector('nav').addEventListener('click',event=>{
      if(event.target.closest('a'))close();
    });
  }
  const motion=root.querySelector('[data-regions-motion]');
  if(!motion)return;
  const control=document.getElementById('motion');
  const sync=()=>{motion.textContent=control.textContent;motion.setAttribute('aria-pressed',control.getAttribute('aria-pressed'));};
  sync();
  motion.onclick=()=>{control.click();sync();};
}

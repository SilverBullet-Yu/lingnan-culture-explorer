import './guangzhou-explore.css';
import { folioArt } from '../folio-art.js';
import { architectureRouteHash, yinggeRouteHash } from '../route-links.js';
import { rememberVisit, visit } from '../visit.js';

const art = 'assets/guangzhou-explore/';
const paths = {
  full:'M9 4H4v5m11-5h5v5m0 6v5h-5M4 15v5h5',
  zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6M7 10h6m-3-3v6',
  map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  note:'M5 3h15v18H5zM9 3v18M3 7h3M3 12h3M3 17h3M12 8h5M12 12h4',
  local:'M2 5h3l2-2h10l2 2h3M3 21V7h18v14M2 21h20M5 21v-7a2 2 0 0 1 4 0v7m1 0v-7a2 2 0 0 1 4 0v7m1 0v-7a2 2 0 0 1 4 0v7M5 9h3m2 0h4m2 0h3',
  cs:'M4 12a8 2.5 0 0 0 16 0 8 2.5 0 0 0-16 0l2 6q6 4 12 0l2-6M4 3l6 7m10-7-6 7M8 17h.2m3.7 1h.2m3.7-1h.2',
  hy:'M2 5h20M4 3v17M20 3v17M7 5v12l5 2 5-2V5M10 8v7m4-7v7',
  food:'M2 12c0-4 20-4 20 0s-20 4-20 0l4 7q6 3 12 0l4-7M4 22h16M9 7c3-2-2-3 1-5m4 5c3-2-2-3 1-5'
};
const icon = key => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.25"><path d="'+paths[key]+'"/></svg>';

const scenes = {
  gz:{ photo:art+'street.webp',title:art+'guangzhou.webp',
    point:[[398,457,398,594],[1092,617,1092,753]], place:'西关 · 恩宁路', ask:'沿着骑楼走走，还是先去叹早茶？',
    sub:'广府',loc:'恩宁路',seal:'西关',tail:'广府 · 广州',alt:'骑楼廊柱与楼板',head:'檐下的路',
    question:'雨要来了。从这间铺子走到下一间，<br>你会走在柱子的哪一侧？<br>抬头看看，是什么替你挡住了雨？',
    food:'虾饺',taste:'一盅两件',bite:'一盅茶，两样点心。<br>如果第一笼选了虾饺，<br>你还想配一道什么？' },
  cs:{ point:[[398,363,398,497],[1180,498,1180,649]],place:'普宁 · 英歌上场前',ask:'先看英歌，还是先尝一碗粿条？',
    sub:'普宁',loc:'普宁',seal:'英歌',tail:'潮汕 · 普宁',alt:'鼓面与双槌',head:'一起举槌',
    question:'看前排两位队员的手。<br>双槌举到的位置一样吗？<br>只看这一刻，能判断鼓点快慢吗？',
    food:'粿条',taste:'一碗粿条',bite:'从一粒米到碗里的粿条，<br>中间要经过哪些变化？' },
  hy:{ point:[[693,772,480,889],[1184,724,1184,789]],place:'和平县 · 墩头村',ask:'去晒场看蓝布，还是先尝酿豆腐？',
    sub:'客家',loc:'和平县',seal:'客家',tail:'河源 · 和平',alt:'竹架上的蓝布',head:'出缸以后',
    question:'同一块布刚出缸时是什么颜色？<br>接触空气一会儿后，会有变化吗？<br>去工坊里找找线索。',
    food:'酿豆腐',taste:'客家酿豆腐',bite:'仔细看一块酿豆腐。<br>你能找到外层和馅料的分界吗？' }
};
// 纸签与实物共用 1920 × 1200 坐标，河源染缸需要斜引线。
function spot(c,key) {
  const food = key === 'food';
  const destination = {gz: architectureRouteHash, cs: yinggeRouteHash, hy: '#workshop'}[c.key];
  const [x,y,ax,ay]=c.point[food?1:0], dx=ax-x, dy=ay-y;
  const style='--x:'+x/19.2+'%;--y:'+y/12+'%;--dx:'+dx/19.2+'cqw;--dy:'+dy/19.2+'cqw;--stem:'+Math.hypot(dx,dy-31)/19.2+'cqw;--rot:'+(-Math.atan2(dx,dy-31))+'rad';
  const control = food ? ' aria-controls="gz-food" aria-pressed="false"' : ' data-destination="'+destination+'"';
  return '<div class="spot '+key+'" data-spot="'+key+'" style="'+style+'">'
    + '<button type="button" class="pin journey-slip"'+control+'><span class="glyph">'+icon(food?'food':c.key==='gz'?'local':c.key)+'</span>'+(food?'地方饮食':c.local)+'<i class="chev"></i></button>'
    + '<span class="thread"></span><span class="beacon" aria-hidden="true"></span>'
    + (food ? '<div class="action" id="gz-food" hidden><a href="#food-quiz">'+c.food+' · 去食桌</a></div>' : '')+'</div>';
}

export function placeExplore(place) {
  const c={...place,...scenes[place.key]}, file='assets/explore/'+c.key;
  return '<section class="gz-explore '+c.key+'" aria-label="'+c.name+'探索">'
    + '<a class="back journey-slip" href="#home">'+icon('map')+'返回地图</a>'
    + '<button type="button" data-fullscreen aria-label="全屏">'+icon('full')+'</button>'
    + '<div class="world"><img class="photo" data-lens="'+c.key+'" draggable="false" src="'+(c.photo||file+'.webp')+'" alt="'+c.place+' · 教学情境示意">'
    + spot(c,'local')+spot(c,'food')+'</div>'
    + '<div class="id"><h1><img src="'+(c.title&&c.key==='gz'?c.title:file+'Title.webp')+'" alt="'+c.name+' · '+c.sub+'"></h1><p class="place">'+c.place+'</p><p class="ask">'+c.ask+'</p></div>'
    + '<div class="gz-credit"><button type="button" aria-haspopup="dialog" data-lens-open="'+c.key+'">'+icon('zoom')+'点画面看细节</button>教学情境示意</div>'
    + '<button type="button" class="handle" aria-expanded="false" aria-controls="gz-book"><img src="'+art+'bookmark.webp" alt="地点手记"></button>'
    + '<aside class="book" id="gz-book" aria-label="地点手记" hidden><div class="sheet">'
    + '<div class="book-top"><i class="ribbon">'+icon('note')+'</i>地点手记<button type="button" aria-label="收起" aria-expanded="true" aria-controls="gz-book">收起 〉</button></div>'
    + '<h2>'+c.name+'<small>· '+c.loc+'</small><span class="seal">'+c.seal+'</span></h2>'
    + '<img class="observ" src="'+(c.key==='gz'?'assets/folio/riverside.webp':folioArt[c.key].scene)+'" alt="'+c.alt+'">'
    + '<section class="field"><h3>'+c.head+'</h3><p>'+c.question+'</p></section>'
    + '<section class="foodnote"><img src="'+folioArt[c.key].dish+'" alt="'+c.food+'"><h3>'+c.taste+'</h3><p>'+c.bite+'</p></section>'
    + '<div class="book-end"><span>岭南游纪</span><span>'+c.tail+'</span></div></div></aside></section>';
}

export function bindExplore(root) {
  const handle = root.querySelector('.handle'), book = root.querySelector('.book');
  const close = book.querySelector('button');
  const spots = [...root.querySelectorAll('[data-spot]')];
  function update() {
    const {note, pick} = visit();
    book.hidden = !note;
    if (!note) book.scrollTop = 0;
    handle.hidden = !!note;
    handle.setAttribute('aria-expanded', String(!!note));
    for (const spot of spots) {
      const selected = spot.dataset.spot === pick;
      const action=spot.querySelector('.action');
      if (action) {
        spot.querySelector('.pin').setAttribute('aria-pressed', String(selected));
        action.hidden = !selected;
        spot.querySelector('.pin').setAttribute('aria-expanded', String(selected));
      }
    }
  }
  function toggleNote() {
    const note = book.hidden;
    rememberVisit({note});
    update();
    if (!note) root.scrollTop = 0;
    (note ? close : handle).focus({preventScroll:true});
  }
  function select(spot, cancel=false) {
    const key = spot.dataset.spot;
    const destination = spot.querySelector('.pin').dataset.destination;
    if (!cancel && destination) {
      rememberVisit({pick:key});
      location.hash = destination;
      return;
    }
    rememberVisit({pick:visit().pick === key ? '' : key});
    update();
    spot.querySelector('.pin').focus({preventScroll:true});
  }
  handle.onclick = close.onclick = toggleNote;
  for (const spot of spots) {
    spot.querySelector('.pin').onclick = spot.querySelector('.beacon').onclick = () => select(spot);
  }
  // 点击街景空白处时焦点可能落在 body，离开场景立即撤销监听。
  const onEscape = event => {
    if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog:modal')) return;
    event.preventDefault();
    if (!book.hidden) toggleNote();
    else if (visit().pick) select(spots.find(s => s.dataset.spot === visit().pick),true);
    else location.hash = '#home';
  };
  update();
  document.addEventListener('keydown', onEscape);
  return () => document.removeEventListener('keydown', onEscape);
}

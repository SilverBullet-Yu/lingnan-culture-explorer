import '../styles/hud.css';
import { state, isDone, routes, scene, nextReadyTask, routeCompletedAt, esc } from '../store.js';
import { architectureStops, architectureCompareHash, architectureRouteId, buildingHash, guangzhouRegionId, observationId } from '../route-links.js';
import { hudIcon, isGuide } from './directory.js';

let mounted = false;

function allTrackableStops() {
  const list = [];
  architectureStops.forEach(s => {
    list.push({ id: observationId(s.id), title: s.title, hash: buildingHash(s.id), regionId: guangzhouRegionId });
  });
  routes().forEach(r => {
    (r.scene_ids || []).forEach(sid => {
      const s = scene(sid);
      if (s && !list.some(x => x.id === sid)) {
        list.push({ id: sid, title: s.title, hash: '#scene/' + sid, regionId: s.region_id });
      }
    });
  });
  return list;
}

// 首页只提示一项最接近完成的学习活动，详细统计统一放在个人手记。
function nextLearning(stops){
  const groups = [
    {id:architectureRouteId, items:stops.slice(0,architectureStops.length)},
    ...routes().map(r=>({id:r.id,items:r.scene_ids.map(id=>stops.find(s=>s.id===id)).filter(Boolean)}))
  ];
  const pending=[];
  for(const group of groups){
    const ids=group.items.map(s=>s.id);
    const done=ids.filter(isDone).length;
    const ready=nextReadyTask(ids);
    const incomplete=group.items.filter(s=>!isDone(s.id));
    const started=incomplete.find(s=>state.sceneSteps[s.id]?.interaction);
    if((routeCompletedAt(group.id)&&!ready)||(!done&&!started))continue;
    const next=started||incomplete[0];
    if(ready)pending.push({priority:incomplete.length?1:0,hash:'#scene/'+ready.scene_id+'/task',title:'补交文化任务'});
    else if(!next && group.id===architectureRouteId)pending.push({priority:0,hash:architectureCompareHash,title:'写路线小结'});
    else if(next)pending.push({priority:done?2:3,hash:next.hash,title:next.title.split('：')[0]});
  }
  return pending.sort((a,b)=>a.priority-b.priority)[0];
}

function ensureMount() {
  if (mounted) return;
  mounted = true;
  document.body.classList.add('has-lingnan-hud');
  const wrap = document.createElement('div');
  wrap.id = 'lingnan-hud-root';
  wrap.innerHTML = `
    <div class="lingnan-hud" role="navigation" aria-label='常驻探索栏'>
      <div class="lh-left">
        <a class="lh-btn primary" id="lh-guide" href="#regions"></a>
        <a class="lh-btn" id="lh-back-map" href="#home" aria-label='返回文化地图' hidden>${hudIcon('back')}<span>文化地图</span></a>
      </div>
      <div class="lh-progress" id="lh-progress" aria-live="polite"></div>
      <div class="lh-right">
        <button type="button" class="lh-btn lh-motion" id="motion" data-motion-toggle aria-pressed="false">减少动效</button>
        <a class="lh-btn lh-profile" id="lh-profile-btn" href="#me">${hudIcon('me')}<span>我的探索</span></a>
        <button type="button" class="lh-btn lh-full" data-fullscreen aria-label='全屏' title='全屏'>${hudIcon('full')}${hudIcon('exit')}</button>
      </div>
    </div>
    `;
  document.body.appendChild(wrap);
}

export function syncHud(routeName, param) {
  ensureMount();
  const home = routeName === 'home' || !routeName;
  const guide = document.getElementById('lh-guide');
  const journal = document.getElementById('lh-profile-btn');
  const back = document.getElementById('lh-back-map');
  const progBox = document.getElementById('lh-progress');
  guide.hidden = !state.data || isGuide(routeName, param);
  guide.innerHTML = home
    ? '<img class="lh-icon" src="./assets/red-sail-book.png" alt="">岭南图册'
    : hudIcon('topics') + '岭南图录';
  back.hidden = !state.data || home;
  journal.hidden = !state.data || routeName === 'me';
  if (!state.data) {
    progBox.innerHTML = '<div class="lh-global"><strong>正在加载进度…</strong></div>';
    return;
  }
  const stops = allTrackableStops();
  const next = home && nextLearning(stops);
  const marks = stops.map(stop => '<i' + (isDone(stop.id) ? ' class="is-done"' : '') + '></i>').join('');
  const count = stops.filter(stop => isDone(stop.id)).length;
  const resume = next
    ? '<a class="lh-continue" href="' + esc(next.hash) + '">继续 · ' + esc(next.title) + ' →</a>'
    : home && !count ? '<span class="lh-quiet">在地图选择地点</span>' : '';
  progBox.innerHTML = '<div class="lh-global"><strong>站点进度 <span class="lh-marks" aria-hidden="true">' + marks + '</span><b>' + count + '/' + stops.length + '</b></strong>' + resume + '</div>';
}

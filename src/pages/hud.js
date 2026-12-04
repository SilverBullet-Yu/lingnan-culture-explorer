import '../styles/hud.css';
import { state, isDone, routes, scene, routeForScene, esc } from '../store.js';
import { architectureStops, architectureRouteHash, architectureRouteId, architectureTitle, buildingHash, guangzhouRegionId, observationId } from '../route-links.js';

let mounted = false;
let drawerOpen = false;
let drawerTrigger = null;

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

function fmtTraceTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function ensureMount() {
  if (mounted) return;
  mounted = true;
  document.body.classList.add('has-lingnan-hud');
  const wrap = document.createElement('div');
  wrap.id = 'lingnan-hud-root';
  wrap.innerHTML =
    '<div class="lingnan-hud" role="navigation" aria-label="常驻探索栏">'
    + '<div class="lh-left"><a class="lh-btn" id="lh-back-map" href="#home" hidden>← 文化地图</a><a class="lh-brand" href="#home" aria-label="岭南游纪 · 文化地图"><span class="lh-stamp" aria-hidden="true">岭</span><span>岭南游纪</span></a></div>'
    + '<div class="lh-progress" id="lh-progress" aria-live="polite"></div>'
    + '<button type="button" class="lh-profile" id="lh-profile-btn" aria-expanded="false" aria-controls="lh-drawer"><span class="lh-seal" aria-hidden="true">记</span><span>个人中心</span><span class="lh-count" id="lh-profile-count">0/0</span></button>'
    + '</div>'
    + '<div class="lh-backdrop" id="lh-backdrop"></div>'
    + '<aside class="lh-drawer" id="lh-drawer" role="dialog" aria-modal="true" aria-label="个人中心" inert>'
    + '<div class="lh-dhead"><div><p class="lh-kicker">我的田野手记</p><h2>个人中心</h2></div><button type="button" class="lh-btn" id="lh-drawer-close" style="height:34px;padding:0 12px">关闭</button></div>'
    + '<div class="lh-dbody" id="lh-dbody"></div>'
    + '<div class="lh-dfoot"><span>学习记录仅存本机浏览器</span><a href="#me" id="lh-full-me" style="color:#2e4d3d;font-weight:700">完整记录与导出 →</a></div>'
    + '</aside>';
  document.body.appendChild(wrap);

  document.getElementById('lh-profile-btn').onclick = () => setDrawer(!drawerOpen);
  document.getElementById('lh-drawer-close').onclick = () => setDrawer(false);
  document.getElementById('lh-backdrop').onclick = () => setDrawer(false);
  document.getElementById('lh-full-me').onclick = e => setDrawer(false, e.currentTarget.hash === location.hash);
  document.addEventListener('keydown', e => {
    if (!drawerOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      setDrawer(false);
    } else if (e.key === 'Tab') {
      const items = wrap.querySelectorAll('.lh-drawer button:not([disabled]), .lh-drawer a[href]');
      const first = items[0];
      const last = items[items.length - 1];
      const inside = wrap.querySelector('.lh-drawer').contains(document.activeElement);
      if (!inside || document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first)?.focus();
      }
    }
  });
}

function setDrawer(open, restoreFocus = true) {
  if (open === drawerOpen) return;
  drawerOpen = open;
  const drawer = document.getElementById('lh-drawer');
  const backdrop = document.getElementById('lh-backdrop');
  const btn = document.getElementById('lh-profile-btn');
  if (!drawer || !backdrop || !btn) return;
  drawer.classList.toggle('open', drawerOpen);
  backdrop.classList.toggle('open', drawerOpen);
  btn.setAttribute('aria-expanded', String(drawerOpen));
  drawer.inert = !drawerOpen;
  if (drawerOpen) {
    drawerTrigger = document.activeElement;
    renderDrawer();
    document.getElementById('lh-drawer-close').focus({ preventScroll: true });
  } else {
    if (restoreFocus) (drawerTrigger?.isConnected ? drawerTrigger : btn).focus({ preventScroll: true });
    drawerTrigger = null;
  }
}

function renderDrawer() {
  const body = document.getElementById('lh-dbody');
  if (!body || !state.data) return;
  const stops = allTrackableStops();
  const total = stops.length;
  const doneCount = stops.filter(s => isDone(s.id)).length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;
  const nextStop = stops.find(s => !isDone(s.id));
  const allRoutes = [{ id: architectureRouteId, name: architectureTitle, hash: architectureRouteHash, stops: architectureStops.map(s => observationId(s.id)), tag: '广州 · 3D 建筑' }]
    .concat(routes().map(r => ({ id: r.id, name: r.name, hash: '#route/' + r.id, stops: r.scene_ids || [], tag: r.theme_name || '文化路线' })));
  const doneRoutes = allRoutes.filter(r => state.routeDone[r.id] || (r.stops.length > 0 && r.stops.every(id => isDone(id)))).length;

  const routeRows = allRoutes.map(r => {
    const d = r.stops.filter(id => isDone(id)).length;
    const all = r.stops.length > 0 && d === r.stops.length;
    return '<a class="lh-item" href="' + esc(r.hash) + '"><div><b>' + esc(r.name) + '</b><small>' + esc(r.tag) + ' · 已完成 ' + d + '/' + r.stops.length + ' 站</small></div><span class="' + (all ? 'lh-tag-done' : 'lh-tag-todo') + '">' + (all ? '已点亮' : '进入 →') + '</span></a>';
  }).join('');

  const traces = Array.isArray(state.trace) ? state.trace.slice(0, 8) : [];
  const traceRows = traces.length
    ? traces.map(t => {
        const tag = t.type === 'done' ? '<span class="lh-tag-done">完成</span>' : t.type === 'fav' ? '<span class="lh-tag-todo">收藏</span>' : '<span class="lh-tag-todo">足迹</span>';
        const inner = '<div><b>' + esc(t.text) + '</b><small>' + esc(fmtTraceTime(t.at)) + (t.hash ? ' · 点击回看' : '') + '</small></div>' + tag;
        return t.hash ? '<a class="lh-item" href="' + esc(t.hash) + '">' + inner + '</a>' : '<div class="lh-item">' + inner + '</div>';
      }).join('')
    : '<div class="lh-item"><div><b>暂无探索足迹</b><small>进入任意路线或站点后自动记录</small></div></div>';

  const planned = (state.data.regions || []).filter(r => r.status !== 'open').map(r => '<span>' + esc(r.name) + ' · 筹备中</span>').join('');

  body.innerHTML =
    '<div class="lh-summary"><div class="lh-sum-top"><span>岭南探索总进度</span><strong>' + pct + '%</strong></div>'
    + '<div class="lh-track" style="width:100%;height:7px"><div class="lh-fill" style="width:' + pct + '%"></div></div>'
    + '<div class="lh-stats"><div class="lh-stat"><b>' + doneCount + '/' + total + '</b><small>已完成站点</small></div><div class="lh-stat"><b>' + doneRoutes + '/' + allRoutes.length + '</b><small>已点亮路线</small></div><div class="lh-stat"><b>' + (state.favorites || []).length + '</b><small>收藏记录</small></div></div>'
    + (nextStop ? '<a class="lh-btn primary" href="' + esc(nextStop.hash) + '" style="width:100%;margin-top:12px">继续学习：' + esc(nextStop.title.split('：')[0]) + ' →</a>' : '<div style="margin-top:12px;font-size:12px;color:#2e4d3d;font-weight:700;text-align:center">✓ 已完成全部开放站点</div>') + '</div>'
    + '<div><p class="lh-kicker">路线进度与成果</p><div class="lh-list">' + routeRows + '</div></div>'
    + '<div><p class="lh-kicker">探索足迹追踪</p><div class="lh-list">' + traceRows + '</div></div>'
    + (planned ? '<div><p class="lh-kicker">筹备中地区</p><div class="lh-chips">' + planned + '</div></div>' : '');

  body.querySelectorAll('a').forEach(a => { a.onclick = () => setDrawer(false, a.hash === location.hash); });
}

export function syncHud(routeName, param) {
  ensureMount();
  const backBtn = document.getElementById('lh-back-map');
  const progBox = document.getElementById('lh-progress');
  const countEl = document.getElementById('lh-profile-count');
  if (!backBtn || !progBox || !countEl) return;
  backBtn.hidden = (routeName === 'home' || !routeName);
  if (!state.data) {
    progBox.innerHTML = '<div class="lh-global"><strong>正在加载进度…</strong></div>';
    return;
  }
  const stops = allTrackableStops();
  const total = stops.length;
  const doneCount = stops.filter(s => isDone(s.id)).length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;
  countEl.textContent = doneCount + '/' + total;

  // 判断是否处于具体路线或站点内：自动切换为连续站序条
  let activeRoute = null;
  let activeStopId = null;
  if (routeName === 'building' || (routeName === 'route' && param === architectureRouteId)) {
    activeRoute = { name: architectureTitle, hash: architectureRouteHash, items: architectureStops.map(s => ({ id: observationId(s.id), title: s.title, hash: buildingHash(s.id) })) };
    if (routeName === 'building' && param) activeStopId = observationId(param);
  } else if (routeName === 'scene' && param) {
    const rt = routeForScene(param);
    if (rt) {
      activeRoute = { name: rt.name, hash: '#route/' + rt.id, items: (rt.scene_ids || []).map(sid => ({ id: sid, title: (scene(sid)?.title || sid).split('：')[0], hash: '#scene/' + sid })) };
      activeStopId = param;
    }
  } else if (routeName === 'route' && param) {
    const rt = routes().find(r => r.id === param);
    if (rt) {
      activeRoute = { name: rt.name, hash: '#route/' + rt.id, items: (rt.scene_ids || []).map(sid => ({ id: sid, title: (scene(sid)?.title || sid).split('：')[0], hash: '#scene/' + sid })) };
    }
  }

  if (activeRoute) {
    const nodes = activeRoute.items.map((item, i) => {
      const done = isDone(item.id);
      const active = item.id === activeStopId;
      return (i > 0 ? '<span class="lh-line" aria-hidden="true"></span>' : '')
        + '<a class="lh-step' + (done ? ' is-done' : '') + (active ? ' is-active' : '') + '"' + (active ? ' aria-current="step"' : '') + ' href="' + esc(item.hash) + '"><span class="lh-dot">' + (done ? '✓' : (i + 1)) + '</span><span>' + esc(item.title) + '</span></a>';
    }).join('');
    progBox.innerHTML = '<div class="lh-steps"><a class="lh-route-name" href="' + esc(activeRoute.hash) + '">' + esc(activeRoute.name) + '</a>' + nodes + '</div>';
    progBox.scrollLeft = 0;
    const current = progBox.querySelector('.is-active');
    if (current && progBox.scrollWidth > progBox.clientWidth) {
      progBox.scrollLeft = Math.max(0, current.getBoundingClientRect().right - progBox.getBoundingClientRect().right + 8);
    }
  } else {
    const isRegion = routeName === 'region';
    const scopedStops = isRegion ? stops.filter(s => s.regionId === param) : stops;
    const count = isRegion ? scopedStops.filter(s => isDone(s.id)).length : doneCount;
    const size = scopedStops.length;
    const percent = isRegion ? (size ? Math.round(count / size * 100) : 0) : pct;
    const showGlobalResume = routeName === 'home' || routeName === 'me';
    const nextStop = (isRegion || showGlobalResume) && scopedStops.find(s => !isDone(s.id));
    const contHtml = nextStop
      ? '<a class="lh-continue" href="' + esc(nextStop.hash) + '">继续：' + esc(nextStop.title.split('：')[0]) + ' →</a>'
      : isRegion ? '<span>' + (size ? '本区站点已走完' : '本区暂无开放站点') + '</span>'
      : showGlobalResume ? '<button type="button" class="lh-continue" id="lh-open-done">已全部点亮 · 查看成果 →</button>' : '';
    progBox.innerHTML = '<div class="lh-global"><strong>' + (isRegion ? '本区站点 ' : '总进度 ') + count + '/' + size + '</strong><div class="lh-track"><div class="lh-fill" style="width:' + percent + '%"></div></div><span>' + percent + '%</span>' + contHtml + '</div>';
    progBox.scrollLeft = 0;
    const doneBtn = document.getElementById('lh-open-done');
    if (doneBtn) doneBtn.onclick = () => setDrawer(true);
  }
  if (drawerOpen) renderDrawer();
}
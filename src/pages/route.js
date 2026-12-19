/* 路线页：统一纸页框架的潮汕图文路线 descriptor。
   骨架、区块顺序与分类口径由 route-paper.js 统一承接；本文件只负责把种子数据
   换成 descriptor（站序、进度、成果、任务解锁、笔记、路线地图）。 */
import { state, isDone, scene, region, taskFor, recordedTask, fmtDate, fav, esc, TASK_TYPES, routes, routeById, nextReadyTask, taskSubmitted, routeCompletedAt } from '../store.js';
import { missingPage } from './missing.js';
import { assetBadge } from '../asset-badges.js';
import { visitBack } from '../visit.js';
import { routePaper } from './route-paper.js';

/* 场景配图：种子数据未登记场景图，按站登记；缺图时回退路线封面。 */
var STATION_FIGURES = {
  'scene-cz-yingge-role': { image: 'yingge/assets/pn-yingge-costume.jpg', caption: '泥沟乡英歌表演者的脸谱、头饰与双槌 · 来源：深圳民俗摄影学会' },
  'scene-cz-yingge-team': { image: 'yingge/assets/pn-yingge-team.jpg', caption: '普宁英歌表演：观察哪些队员位于画面前排 · 来源：普宁市人民政府门户网站' },
  'scene-cz-yingge-legacy': { image: 'yingge/assets/yg-train.png', caption: '多人英歌练习：观察持槌、站位与协作 · 背景参考图，非特定传承人记录' }
};

/* 路线任务：与路线卡同口径，站点与任务分开计数 */
function routeTasks(r) {
  return (state.data && Array.isArray(state.data.tasks)) ? state.data.tasks.filter(function (t) { return t && t.route_id === r.id; }) : [];
}
function submittedCount(tasks) {
  return tasks.filter(t => taskSubmitted(state.results[t.id])).length;
}
/* 学习中：场景已确认部分步骤（图文 / 理解动作 / 声音）但尚未完成，不应再报「未开始」 */
function learningScene(ids) {
  return ids.some(function (id) {
    if (isDone(id)) return false;
    var s = state.sceneSteps[id];
    if (!s || typeof s !== 'object') return false;
    return !!(s.read || s.interaction || s.audio || s.fallback);
  });
}
/* 场景标题拆成「站名 + 副题」（如「骑楼柱廊：一条有瓦遮头的街」） */
function sceneParts(title) {
  var t = String(title || '');
  var i = t.indexOf('：');
  return i > 0 ? { name: t.slice(0, i), sub: t.slice(i + 1) } : { name: t, sub: '' };
}
/* 地区行：地区 · 文化（广州 · 广府文化） */
function regionLine(r) {
  var names = [];
  function push(id) {
    var g = region(id);
    if (!g || !g.name) return;
    var line = g.name + (g.culture_name ? ' · ' + g.culture_name : '');
    if (names.indexOf(line) < 0) names.push(line);
  }
  (Array.isArray(r.region_ids) ? r.region_ids : []).forEach(push);
  if (!names.length) (Array.isArray(r.scene_ids) ? r.scene_ids : []).forEach(function (sid) {
    var s = scene(sid);
    if (s) push(s.region_id);
  });
  return names.length ? names.join('　/　') : '—';
}
function ownerRegion(r) {
  return (Array.isArray(r.region_ids) && r.region_ids.length === 1) ? region(r.region_ids[0]) : null;
}

// 提交即记录。订正提示只对照本次作答的题目版本，不改变解锁条件。
function stationState(id) {
  const step = state.sceneSteps[id], question = scene(id), task = taskFor(id);
  if (!task || !question) return '场景资料缺失';
  const result = state.results[task.id], submitted = taskSubmitted(result);
  const original = recordedTask(task, result);
  const choice = step?.understandingChoice;
  const reviseUnderstanding = step?.interaction && Number.isInteger(choice) &&
    question.understanding_options?.[choice] !== undefined && choice !== question.understanding_answer;
  const reviseTask = submitted && original?.options?.[result.answer] !== undefined && result.answer !== original.answer;
  if (!isDone(id) && !submitted) {
    if (step?.read || step?.audio || step?.fallback) return '学习中 · 待做理解题';
    return (id === 'scene-cz-yingge-legacy' ? '参考图' : '实拍') + ' · 文化任务';
  }
  const understanding = reviseUnderstanding ? '理解题待订正' : isDone(id) ? '理解题已交' : '理解题待交';
  return understanding + ' · ' + (reviseTask ? '任务待订正' : submitted ? '任务已交' : '任务待交');
}

/* 任务行：解锁后直接进任务深链；未解锁不放假作答按钮，改为列出缺项并指向本站 */
function taskRow(t, i) {
  var s = scene(t.scene_id);
  var res = state.results[t.id];
  var submitted = taskSubmitted(res);
  var tn = TASK_TYPES[t.type] || t.type || '任务';
  var title = s && s.title ? s.title : '未知场景';
  var st = submitted ? ('已提交' + (res.at ? ' · ' + fmtDate(res.at) : '')) : '未提交';
  if (!t.scene_id) {
    return '<div class="gz-outcome-task" data-route-task="' + esc(t.id) + '" data-route-task-locked="true"><span class="step">' + (i + 1) + '</span><div><b>' + esc(title) + '</b><p><span class="tag">' + esc(tn) + '</span> ' + st + '</p></div><b class="gz-outcome-act muted">场景缺失</b></div>';
  }
  if (isDone(t.scene_id)) {
    st += '<span class="trip-result">' + esc(stationState(t.scene_id)) + '</span>';
    return '<a class="gz-outcome-task" data-route-task="' + esc(t.id) + '" href="#scene/' + esc(t.scene_id) + '/task"><span class="step' + (submitted ? ' done' : '') + '">' + (submitted ? '✓' : i + 1) + '</span><div><b>' + esc(title) + '</b><p><span class="tag">' + esc(tn) + '</span> ' + st + '</p></div><b class="gz-outcome-act">' + (submitted ? '重新作答 →' : '去作答 →') + '</b></a>';
  }
  return '<div class="gz-outcome-task" data-route-task="' + esc(t.id) + '" data-route-task-locked="true"><span class="step">' + (i + 1) + '</span><div><b>' + esc(title) + '</b><p><span class="tag">' + esc(tn) + '</span> 提交本站理解题后可作答</p></div>'
    + (s ? '<a class="gz-action" href="#scene/' + esc(t.scene_id) + '">去本站 →</a>' : '') + '</div>';
}

/** 潮汕图文路线 descriptor（规范第 4 节）。 */
export function routeDescriptor(r) {
  var ids = Array.isArray(r.scene_ids) ? r.scene_ids : [];
  var total = ids.length;
  var tasksAll = routeTasks(r);
  var submitted = submittedCount(tasksAll);
  var done = ids.filter(function (id) { return isDone(id); }).length;
  var completedAt = routeCompletedAt(r.id) || '';
  var pending = ids.filter(function (id) { return !isDone(id); });
  var firstPending = tasksAll.find(t => !taskSubmitted(state.results[t.id]));
  var ready = nextReadyTask(ids);
  var next = pending.find(function (id) { return learningScene([id]); }) || pending[0] || null;
  var denom = total + tasksAll.length;
  var pct = denom ? Math.round((done + submitted) / denom * 100) : 0;
  var owner = ownerRegion(r);
  var notes = (state.notes && typeof state.notes === 'object') ? state.notes : {};
  var note = notes[r.id];

  return {
    id: r.id,
    name: r.name || '当前路线',
    kicker: (owner ? owner.name : '岭南') + ' ／ 图文文化路线',
    proposition: '<strong>核心教育命题</strong><br>' + esc(r.core_proposition || r.description || ''),
    backHash: visitBack().hash,
    backLabel: visitBack().label,
    sequence: { label: '观察顺序', text: ids.map(function (id) { return sceneParts((scene(id) || {}).title).name || '未知站点'; }).join(' → ') },
    progressText: '站点 ' + done + '/' + total + ' 已完成 · 任务已提交 ' + submitted + '/' + tasksAll.length,
    pct: pct,
    fav: { id: r.id, on: fav(r.id) },
    cta: ready
      ? { href: '#scene/' + esc(ready.scene_id) + '/task', label: '补交文化任务' }
      : !completedAt && next ? { href: '#scene/' + esc(next), label: (done || learningScene([next])) ? '继续探索' : '开始第一站' } : null,
    stops: ids.map(function (id, i) {
      var s = scene(id);
      var parts = sceneParts(s && s.title);
      var fig = STATION_FIGURES[id] || { image: r.cover_image, caption: r.cover_caption || r.name };
      var stateText = isDone(id) ? '已完成' : (learningScene([id]) ? '学习中' : '待探索');
      return {
        id: id,
        kicker: String(i + 1).padStart(2, '0') + ' ／ 图文 · 方言 ／ ' + stateText,
        status: stationState(id),
        title: parts.name || '未知场景',
        desc: parts.sub || '',
        image: fig.image,
        alt: fig.caption || parts.name || '',
        credit: assetBadge(fig.image) + esc(fig.caption || ''),
        href: '#scene/' + esc(id),
        label: '进入第 ' + (i + 1) + ' 站 · 图文',
        primary: true
      };
    }),
    outcome: {
      intro: '本路线共 ' + tasksAll.length + ' 道任务，每个站点对应 1 题；需完整提交全部 ' + tasksAll.length + ' 题才计入路线完成，可重做且不计分。',
      html: '<div class="gz-outcome-tasks">' + tasksAll.map(taskRow).join('') + '</div>',
      actions: submitted ? '<div class="gz-outcome-actions"><button class="mini-btn" data-route-reset="' + esc(r.id) + '">重做本路线任务</button></div>' : ''
    },
    facts: [
      ['主题', r.theme_name || '岭南文化'],
      ['地区', regionLine(r)],
      ['预计时长', r.estimated_minutes ? '约 ' + r.estimated_minutes + ' 分钟' : '待定'],
      ['站点数量', total + ' 个站点'],
      ['任务数量', tasksAll.length + ' 道任务'],
      ['学习方式', '图文 · 方言 · 任务']
    ],
    note: {
      key: r.id,
      text: note && typeof note.text === 'string' ? note.text : '',
      line: note && note.at ? '最后更新：' + fmtDate(note.at) : '笔记仅保存在本机浏览器。',
      saved: !!note,
      placeholder: '记下这条路线的安排，或想比较的地点…'
    },
    total: total,
    submittedText: '本轮任务 ' + submitted + '/' + tasksAll.length,
    completedAt: completedAt,
    guide: (total && done === total && submitted < tasksAll.length && firstPending) ? {
      title: '站点已全部完成，还需提交 ' + (tasksAll.length - submitted) + ' 道任务',
      intro: completedAt ? '已保留原成果，以下是本轮练习的进度。' : '每个站点对应一道题，完整提交后即可点亮路线。',
      href: '#scene/' + esc(firstPending.scene_id) + '/task',
      label: '去作答任务'
    } : null,
    reading: ''
  };
}

export function route(id) {
  if (!id) return missingPage('路线');
  var r = routeById(id);
  if (!r) return missingPage('路线');
  return routePaper(routeDescriptor(r));
}

/* 索引页折叠目录里的路线行程卡：与路线页同一套分类口径（站序、进度、成果达成条件）。 */
export function desktopItinerary(r) {
  var ids = Array.isArray(r.scene_ids) ? r.scene_ids : [];
  var tasks = routeTasks(r);
  var submitted = submittedCount(tasks);
  var done = ids.filter(function (id) { return isDone(id); }).length;
  var denom = ids.length + tasks.length;
  var pct = denom ? Math.round((done + submitted) / denom * 100) : 0;
  var status = routeCompletedAt(r.id) ? '已完成' : done ? '进行中' : (learningScene(ids) ? '学习中' : '未开始');
  var stops = ids.map(function (id, i) {
    var s = scene(id);
    return '<span><b>' + (i + 1) + '</b>' + esc(sceneParts(s && s.title).name || '未知场景') + '</span>';
  }).join('');
  var cover = r.cover_image ? '<img src="' + esc(r.cover_image) + '" alt="' + esc(r.cover_caption || r.name) + '">' : '';
  var minutes = r.estimated_minutes ? '约 ' + esc(r.estimated_minutes) + ' 分钟' : '待定';
  return '<a class="itinerary route-card" data-route-card="' + esc(r.id) + '" href="#route/' + esc(r.id) + '">'
    + '<figure>' + cover + '<figcaption>' + esc(r.cover_caption || r.name) + ' ' + assetBadge(r.cover_image) + '</figcaption></figure>'
    + '<div class="it-body"><div class="foliohead"><span>' + regionLine(r) + '</span><span>' + minutes + '</span></div>'
    + '<span class="tag">' + esc(r.theme_name || '文化路线') + '</span>'
    + '<h2>' + esc(r.name || '当前路线') + '</h2><p>' + esc(r.description || '') + '</p>'
    + '<div class="stops">' + stops + '</div>'
    + '<div class="bar"><i data-route-card-pct style="width:' + pct + '%"></i></div>'
    + '<div class="actionline"><small>' + ids.length + ' 个站点 · ' + tasks.length + ' 道任务 · 站点 ' + done + '/' + ids.length + ' · 任务 ' + submitted + '/' + tasks.length + ' · ' + pct + '% · ' + status + '</small>'
    + '<span class="cta" aria-hidden="true">进入' + esc(r.name || '当前路线') + ' →</span></div></div></a>';
}

export { routes };

import './guangzhou-architecture.css';
import '../styles/station-book.css';
import { visitBack } from '../visit.js';
import { routePaper, syncRoutePaper } from './route-paper.js';
import { esc, state, isDone, fav, saveObservation, safeUrl, recordTrace } from '../store.js';
import { regionPhotoCredit } from '../asset-badges.js';
import { syncHud } from './hud.js';
import { architectureStops, architectureTitle, architectureRouteHash, architectureCompareHash, architectureRouteId, guangzhouRegionId, buildingHash, observationId } from '../route-links.js';

const buildingId = architectureStops[1].id;
const arcadeBuildingId = architectureStops[0].id;
const asset = 'architecture/' + buildingId + '/';
const arcadeAsset = 'architecture/arcade-enning-142-140/';
const stopCount = () => architectureStops.filter(s => isDone(observationId(s.id))).length;
export function architectureProgress() { return stopCount() + ' / ' + architectureStops.length + ' 站已观察'; }

/* 两站日间实拍：实拍交代地点，模型解释构件；出处与授权标注不得省略。 */
const stopPhotos = [
  { image: 'architecture/arcade-enning-142-140/route-daylight.webp', alt: '恩宁路骑楼街段日间实拍', credit: '街段实拍，非特定门牌 · 新华网李清摄 · <a href="https://www.news.cn/politics/20251203/95d6884e736b4db4b4ca9b489399a74e/c.html" target="_blank" rel="noopener noreferrer">出处</a> · 仅供内部预览，公开复用许可未核' },
  { image: 'architecture/chen-clan-entrance-hall/route-daylight.webp', alt: '陈家祠首进正门厅日间实拍', credit: '<a href="https://commons.wikimedia.org/wiki/File:Chen_Clan_Ancestral_Hall_2025.06_02.jpg" target="_blank" rel="noopener noreferrer">Shujianyang 摄</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a> · 缩放压缩，未裁切' }
];

/* 广州地区页：按路线分类，筹备项只给状态不给入口。 */
export function guangzhouRegionDescriptor() {
  const gz = state.data.regions.find(r => r.id === guangzhouRegionId);
  return {
    kicker: '地区资料 ／ 广州',
    title: '广州文化路线',
    proposition: '<strong>观察问题</strong><br>沿街廊道和正门厅怎样组织通行？完成两站 3D 观察，也可选读恩宁路街区变迁。',
    photo: gz && gz.cover_image ? {
      image: gz.cover_image,
      alt: gz.cover_caption || gz.name,
      credit: regionPhotoCredit(gz)
    } : null,
    routes: [
      { kicker: '建筑 · 两站 3D 教学模型', title: architectureTitle, desc: '沿恩宁路骑楼找遮雨廊道，再到陈家祠正门厅看石柱和门洞怎样引导人进入。', ...stopPhotos[1], href: architectureRouteHash, label: '查看建筑文化路线', primary: true },
      { kicker: '民俗 · 暂未开放', title: '广府民俗', desc: '广州民俗路线还在筹备，这里暂不开放学习入口。', image: 'assets/opera-art.svg', alt: '粤剧戏服、水袖与折扇教学插画' }
    ]
  };
}


const buildingQuiz = {
  'arcade-typical': {
    prompt: '下雨了，两家店都没开门。从 142 号走到 140 号，哪条路全程有楼板遮挡？',
    options: ['沿柱列外侧，贴着街边走到隔壁', '在临街柱列与后退的铺面之间走到隔壁', '走进 142 号铺面，从店里穿到 140 号'],
    answer: 1,
    hints: {
      0: '假如你站在柱列外侧，抬头看，头顶还有楼板遮雨吗？',
      2: '两家店都没开门，你从哪里进去，又能从哪里走到隔壁？'
    },
    explain: '临街柱列和后退的铺面之间留出了通廊，上方楼板跨过通廊。沿廊走既不用进店，也不用绕到柱外的街边。'
  },
  'chen-clan-entrance-hall': {
    prompt: '从前场走进正门厅，哪条路线与完整建筑上的入口位置相符？',
    options: ['登上台阶，沿前檐石柱横走到侧墙', '沿台阶下缘横走，绕到山墙外侧', '从前场登上台阶，穿过前檐石柱之间的门洞'],
    answer: 2,
    hints: {
      0: '在完整态上沿柱列横走，看看你会经过哪些开口，最后停在哪里？',
      1: '从台阶下缘望向山墙，比较一下你脚下的位置和门厅地面的高度。'
    },
    explain: '台阶与正面的门洞相对，前檐石柱分列入口两旁。顺着台阶向里走能穿过门洞，沿柱列横走只会经过门前。'
  }
};

function architectureReading(open) {
  const reading = state.data.architecture_reading;
  if (!reading) return '';
  return '<details class="gz-compare gz-compare-box" id="enning-reading" aria-labelledby="enning-reading-title"' + (open ? ' open' : '') + '>'
    + '<summary id="enning-reading-title">' + esc(reading.title) + '</summary>'
    + '<p>补充阅读，不计入路线任务或学习进度。</p><figure class="regions-photo"><img src="' + esc(reading.cover_image) + '" alt="' + esc(reading.cover_caption) + '" loading="lazy"><figcaption>' + esc(reading.cover_caption) + '</figcaption></figure>'
    + '<p>' + esc(reading.story) + '</p><p><small>' + esc(reading.source_note) + ' <a href="' + esc(safeUrl(reading.source_url)) + '" target="_blank" rel="noopener noreferrer">阅读报道原文 ↗</a></small></p></details>';
}

function compareAction(done, ready) { return done ? '更新对比小结' : ready ? '提交对比并完成路线' : '暂存对比笔记'; }
function compareStatus(done, ready) { return done ? '已完成「建筑与街巷」路线成果，已记入我的探索。' : ready ? '两站均已观察，提交对比小结即可达成路线成果。' : '先完成两站观察；也可以先暂存对比笔记。'; }

/* 广州路线 descriptor：3D 站不配 tasks，成果由对比小结达成，不伪造题目。 */
export function architectureDescriptor(openReading = false) {
  const total = architectureStops.length;
  const done = stopCount();
  const bothDone = done === total;
  const savedCompare = state.notes[architectureRouteId]?.text || '';
  const routeDone = !!state.routeDone[architectureRouteId];
  const completedAt = state.routeDone[architectureRouteId] || '';
  const nextStop = architectureStops.find(s => !isDone(observationId(s.id)));
  const pct = Math.round(done / total * 100);
  const back = visitBack();
  return {
    id: architectureRouteId,
    name: architectureTitle,
    kicker: '广州 ／ 建筑文化路线',
    proposition: '<strong>观察问题</strong><br>沿街廊道和正门厅怎样组织通行？先在骑楼找廊道，再找出门厅的入内路径，最后对照两处证据。',
    backHash: back.hash,
    backLabel: back.label,
    sequence: { label: '观察顺序', text: '街道空间 → 单体入口 → 对照两处证据' },
    progressText: architectureProgress() + (routeDone ? ' · 路线已完成' : ''),
    pct,
    fav: { id: architectureRouteId, on: fav(architectureRouteId) },
    cta: routeDone ? null : bothDone
      ? { href: architectureCompareHash, label: '写路线小结' }
      : { href: buildingHash((nextStop || architectureStops[0]).id), label: done ? '继续探索' : '开始第一站' },
    stops: architectureStops.map((s, i) => ({
      id: s.id,
      kicker: '0' + (i + 1) + ' ／ ' + s.kind + (isDone(observationId(s.id)) ? ' · 已观察' : ''),
      title: s.title,
      desc: s.question,
      image: stopPhotos[i].image,
      alt: stopPhotos[i].alt,
      credit: stopPhotos[i].credit,
      href: buildingHash(s.id),
      label: '进入第 ' + (i + 1) + ' 站 · 观察',
      primary: true
    })),
    outcome: {
      intro: '两站均已观察后，提交对比小结即可达成路线成果；未完成两站时可先暂存。',
      html: '<h3>对照两处观察 · 路线小结</h3>'
        + '<p id="gz-compare-frame">可以这样写：骑楼的____让人能____；陈家祠正门厅的____引导人____。两处走法的不同是____。</p>'
        + '<p id="gz-compare-check">自检：两站各举了一个构件吗？说清了各自的作用吗？比较了两处的通行方向吗？</p>'
        + '<textarea class="gz-compare-input" id="gz-compare-text" aria-label="对照两处观察的路线小结" aria-describedby="gz-compare-frame gz-compare-check" rows="3" placeholder="用自己的话写下观察和比较。">' + esc(savedCompare) + '</textarea>',
      actions: '<div class="gz-compare-actions"><button type="button" class="gz-action gz-primary" data-arch-compare-submit>' + compareAction(routeDone, bothDone) + '</button>'
        + '<span role="status" aria-live="polite" data-arch-compare-status>' + compareStatus(routeDone, bothDone) + '</span>'
        + '<a data-arch-outcome class="gz-action" href="#me"' + (routeDone ? '' : ' hidden') + '>查看建筑路线成果 →</a></div>',
      submitLabel: compareAction(routeDone, bothDone),
      statusText: compareStatus(routeDone, bothDone)
    },
    facts: [
      ['主题', '特色建筑与历史遗迹'],
      ['地区', '广州 · 广府文化'],
      ['预计时长', '待定'],
      ['站点数量', total + ' 个站点'],
      ['任务数量', '0 道任务'],
      ['学习方式', '3D 观察 · 对比小结']
    ],
    note: { readonly: true, line: '本路线的对比小结即路线笔记，已在上方「路线成果」记录。' },
    total,
    submittedText: routeDone ? '对比小结已提交' : '对比小结未提交',
    completedAt,
    guide: (!routeDone && bothDone) ? {
      title: '两站已观察，还需提交对比小结',
      intro: '两站各选一个构件，说明它的作用，再比较两处的通行方向。',
      href: architectureCompareHash,
      label: '去写小结'
    } : null,
    reading: architectureReading(openReading)
  };
}

export function guangzhouArchitecture(openReading = false) {
  return routePaper(architectureDescriptor(openReading));
}

// 跨页进度同步只刷新与观察有关的节点，不重建正在输入的小结。
export function syncArchitectureRoute(root) {
  syncRoutePaper(root, architectureDescriptor());
  syncHud('route', architectureRouteId);
}

function nextBuildingAction(id) {
  if (!isDone(observationId(id))) return null;
  const remaining = architectureStops.find(stop => !isDone(observationId(stop.id)));
  if (remaining) return { href: buildingHash(remaining.id), label: '下一站 · ' + (remaining.id === arcadeBuildingId ? '恩宁路骑楼' : remaining.title) + ' →' };
  return { href: architectureCompareHash, label: state.routeDone[architectureRouteId] ? '回看路线小结 →' : '写路线小结 →' };
}

export function syncBuildingProgress(root) {
  const mark = root.querySelector('[data-observed]');
  if (!mark) return;
  const id = mark.dataset.observed;
  mark.textContent = isDone(observationId(id)) ? '本站已观察' : '答对后自动记录';
  const action = nextBuildingAction(id);
  const next = root.querySelector('[data-building-next]');
  if (next) {
    next.textContent = action?.label || '';
    if (action) next.setAttribute('href', action.href);
    else next.removeAttribute('href');
    next.hidden = !action;
  }
  syncHud('building', id);
}

const stationIcons = {
  back: 'M20 12H4m7-7-7 7 7 7',
  photo: 'M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4M16 8h1',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  lens: 'M20 20l-5-5M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14M7 10h6m-3-3v6',
  model: 'M13 7C7 7 2 9 2 12s5 5 10 5h3m-3 3 3-3-3-3M17 8c3 1 5 2 5 4 0 1-1 2-3 3M9 4 6 7l3 3',
  book: 'M6 3h14v18H6zM3 7h5m-5 5h5m-5 5h5m4-10h4m-4 4h3',
  close: 'M5 5l14 14M19 5 5 19'
};
function stationIcon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${stationIcons[name]}"/></svg>`;
}

function buildingNotes(id, index, title) {
  const q = buildingQuiz[id];
  const next = nextBuildingAction(id);
  const checked = isDone(observationId(id));
  return `<aside class="gz-quiz station-book" id="gz-quiz" data-quiz-id="${id}" aria-label="学习手记" hidden>
    <div class="gz-sheet-head"><span>${stationIcon('book')} 学习手记 · 第 ${index + 1} 站</span>
      <button type="button" data-gz-fold aria-label="收起手记">${stationIcon('close')}</button>
    </div>
    <div class="gz-sheet-body">
      <h3 class="station-heading"><img src="assets/stations/${index ? 'hall' : 'arcade'}-heading.webp" alt="${title}"></h3>
      <h2 tabindex="-1" id="gz-question">${esc(q.prompt)}</h2>
      <div class="gz-quiz-options" role="radiogroup" aria-labelledby="gz-question">
        ${q.options.map((opt, idx) => `<button type="button" class="gz-quiz-opt" role="radio" aria-checked="false" tabindex="${idx === 0 ? '0' : '-1'}" data-gz-opt="${idx}">${esc(opt)}</button>`).join('')}
      </div>
      <div class="gz-response" aria-live="polite" role="status">
        <p data-gz-quiz-status>${checked ? '已保留本站观察记录，可重新作答。' : '提交正确判断后，将自动记录本站已观察。'}</p>
        <p data-observed-status></p>
      </div>
    </div>
    <div class="gz-building-next">
      <span data-observed="${id}">${checked ? '本站已观察' : '答对后自动记录'}</span>
      <button type="button" class="station-submit" data-gz-quiz-submit>提交观察判断</button>
      <a data-building-next${next ? ' href="' + next.href + '"' : ' hidden'}>${next ? esc(next.label) : ''}</a>
    </div>
  </aside>`;
}

export function buildingPage(id) {
  if (id !== buildingId && id !== arcadeBuildingId) return '<section class="empty"><h1>没有找到这个建筑</h1><p>请从地区索引重新选择观察案例。</p><a class="btn" href="#regions">← 返回地区索引</a></section>';
  const back = visitBack();
  const arcade = id === arcadeBuildingId;
  const index = arcade ? 0 : 1;
  const other = architectureStops[1 - index];
  const title = arcade ? '恩宁路骑楼' : '陈家祠正门厅';
  const photo = stopPhotos[index];
  const lead = arcade ? '下雨时，怎样从一家店走到隔壁，又不被淋湿？' : '站在前场，找一条穿过石柱、走进正门厅的路。';
  const evidence = arcade ? '左 142 号、右 140 号。模型依据现状绘制，非测绘复原。' : '首进正门厅教学示意，非测绘复原。拆解不代表实际营造顺序。';
  const question = arcade ? '从街边往里看，哪一段路头顶有楼板？' : '看台阶正对着哪里，找出进入正门厅的路。';
  const clues = arcade ? '先辨认靠街的廊柱，再找后退的店门。沿两家铺面看过去，哪一段路上方一直有楼板？' : '从台阶下往上看，找出两侧石柱之间的开口。再看侧面，山墙的位置与门洞有什么不同？判断走法时请看完整态。';
  const fig = arcade ? '<figure><img decoding="async" data-src="' + arcadeAsset + 'front.webp" alt="恩宁路骑楼正面：左 142 号，右 140 号"><figcaption>左 142 号、右 140 号。找出临街柱列、后退的店门和跨在通廊上方的楼板，看看通廊在哪里接到隔壁。</figcaption></figure>' : '<figure><img decoding="async" data-src="' + asset + 'assembled.png" alt="正门厅完整态"><figcaption>完整态 · 从前场的台阶向上看，比较门洞和两侧前檐石柱的位置。</figcaption></figure><figure><img decoding="async" data-src="' + asset + 'exploded.png" alt="正门厅拆解态"><figcaption>拆解态 · 对照两侧山墙的位置。判断通行方向时请看完整态。</figcaption></figure>';
  return `<section class="gz-building" aria-labelledby="gz-building-title" data-stop="${index}">
    <div class="gz-station-nav">
      <div class="gz-building-bar">
        <a class="journey-slip" href="${esc(back.hash)}">${stationIcon('back')}${esc(back.label)}</a>
        <button type="button" class="journey-slip" data-gz-return hidden>${stationIcon('back')}返回实景</button>
      </div>
      <nav class="gz-station-step" aria-label="广州建筑观察站">
        <span>广州　／　建筑与街巷</span>
        <a href="${buildingHash(other.id)}" aria-label="${arcade ? '下一站' : '上一站'} · ${other.title}" title="${other.title}">
          ${arcade ? '' : '‹　'}第 ${index + 1} 站 · 共 2 站${arcade ? '　›' : ''}
        </a>
      </nav>
      <div class="gz-station-right">
        <button type="button" data-lens-open="${index}" data-lens-original aria-haspopup="dialog" aria-label="查看原图">${stationIcon('photo')}<span>查看原图</span></button>
        <button type="button" data-fullscreen aria-label="全屏">${stationIcon('full')}</button>
      </div>
    </div>
    <div class="gz-station-scene" data-gz-scene>
      <div class="gz-daylight" style="background-image:url('${photo.image}')"></div>
      <img class="gz-station-photo" src="${photo.image}" alt="${photo.alt}" data-lens="${index}">
      <div class="gz-station-prompt">
        <div class="gz-station-tag">${arcade ? '西关 · 柱廊观察' : '前场与门厅'}
          <button type="button" data-lens-open="${index}" aria-haspopup="dialog">${stationIcon('lens')}点图看细节</button>
        </div>
        <h1 id="gz-building-title" tabindex="-1">${title}</h1>
        <p>${lead}</p>
        <div class="gz-station-actions">
          <button type="button" class="journey-slip" data-gz-model>${stationIcon('model')}<span>观察模型</span></button>
          <button type="button" data-gz-notes>${stationIcon('book')}学习手记</button>
        </div>
      </div>
      <div class="gz-station-credit">${photo.credit}</div>
    </div>
    <div class="gz-workbench" data-gz-bench hidden>
      <button type="button" class="station-art" hidden>
        <img loading="lazy" src="assets/stations/${arcade ? 'arcade' : 'hall'}.webp" alt="${title}场景示意">
        <span>生成示意 · <b>观察模型</b> →</span>
      </button>
      <div class="gz-drawing">
        <div class="gz-building-brief">
          <div class="gz-plate-title"><h2 tabindex="-1">${title}<small>教学模型</small></h2>
            <p>${question}</p>
          </div>
          <details><summary>${stationIcon('lens')}观察线索</summary><p>${clues}</p></details>
        </div>
        <div data-gz-stage></div>
        <div class="gz-building-figures" data-gz-figures hidden>${fig}</div>
        <div class="gz-building-tools">
          <div class="gz-plate-credit"><p data-gz-status role="status"></p><p>${evidence}</p></div>
          <button type="button" data-gz-mode hidden>切换为图文观察</button>
          <button type="button" data-gz-open aria-controls="gz-quiz">${stationIcon('book')}学习手记</button>
        </div>
      </div>
      ${buildingNotes(id, index, title)}
    </div>
  </section>`;
}

// 原正门厅按控制台左边界布置构件标注。将常用操作放在画布下面，其余原控件按需展开。
function arrangeHallControls(doc) {
  const panel = doc.querySelector('.right');
  const strip = doc.createElement('div');
  strip.className = 'model-strip';
  const tools = doc.createElement('details');
  const title = doc.createElement('summary');
  title.textContent = '更多设置';
  const fields = doc.createElement('div');
  fields.className = 'model-fields';
  strip.append(panel.querySelector('.ctrl'), panel.querySelector('.controls'), tools);
  fields.append(...panel.children);
  tools.append(title, fields);
  panel.append(strip);
}

/* 独立页是同源静态交付物；以原有加载指示和拆解控件判断就绪，不只看 iframe load。 */
export function bindBuildingPage(root) {
  const stage = root.querySelector('[data-gz-stage]');
  if (!stage) return () => {};
  const mark = root.querySelector('[data-observed]');
  root.dataset.building = mark.dataset.observed;
  const markObserved = () => {
    const key = observationId(mark.dataset.observed);
    const wasDone = isDone(key);
    const stored = saveObservation(key);
    if (stored) {
      if (!wasDone) recordTrace('done', '完成 3D 观察「' + (mark.dataset.observed === 'arcade-typical' ? '恩宁路骑楼' : '陈家祠正门厅') + '」', '#building/' + mark.dataset.observed);
      syncBuildingProgress(root);
    }
    root.querySelector('[data-observed-status]').textContent = stored ? '已保存到我的探索。' : '本机存储不可用，尚未保存。恢复后可重新提交。';
  };
  const quizBox = root.querySelector('#gz-quiz');
  if (quizBox) {
    const q = buildingQuiz[quizBox.dataset.quizId];
    // 建筑错答只在本页提示，不生成观察记录。
    let wrongAttempts = 0;
    quizBox.querySelectorAll('[data-gz-opt]').forEach(btn => {
      btn.onclick = () => {
        if (!btn.classList.contains('selected')) {
          quizBox.dataset.result = '';
          qStatus.textContent = '选好后，请提交观察判断。';
          root.querySelector('[data-observed-status]').textContent = '';
        }
        quizBox.querySelectorAll('[data-gz-opt]').forEach(b => { b.classList.remove('selected'); b.setAttribute('aria-checked', 'false'); b.tabIndex = b === btn ? 0 : -1; });
        btn.classList.add('selected'); btn.setAttribute('aria-checked', 'true');
      };
    });
    const qSubmit = quizBox.querySelector('[data-gz-quiz-submit]');
    const qStatus = quizBox.querySelector('[data-gz-quiz-status]');
    if (qSubmit && q) {
      qSubmit.onclick = () => {
        const picked = quizBox.querySelector('[data-gz-opt].selected');
        if (!picked) { qStatus.textContent = '请先选择一个选项，再提交判断。'; qStatus.scrollIntoView({block:'nearest'}); return; }
        const ans = Number(picked.dataset.gzOpt);
        quizBox.dataset.result = ans === q.answer ? 'right' : 'retry';
        if (ans === q.answer) {
          qStatus.textContent = '判断准确：' + q.explain;
          markObserved();
          if (isDone(observationId(mark.dataset.observed))) wrongAttempts = 0;
        } else if (++wrongAttempts === 1) {
          qStatus.textContent = '再想想（第 1 次尝试）：' + q.hints[ans] + '再试一次。';
        } else {
          qStatus.textContent = '参考结论：' + q.options[q.answer] + '。' + q.explain + '请重新选择并提交正确判断。';
        }
        qStatus.scrollIntoView?.({ block: 'nearest' });
      };
    }
  }
  const figures = root.querySelector('[data-gz-figures]'), toggle = root.querySelector('[data-gz-mode]');
  const status = root.querySelector('[data-gz-status]'), compact = matchMedia('(max-width: 900px)');
  const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame, observer, timer;
  function clearWatch() { observer?.disconnect(); observer = undefined; clearTimeout(timer); }
  function removeFrame() { clearWatch(); frame?.remove(); frame = undefined; }
  function showFigures(message, allow3D) {
    const hadFrameFocus = frame && document.activeElement === frame;
    removeFrame();
    figures.hidden = false;
    figures.querySelectorAll('img[data-src]').forEach(img => { img.src = img.dataset.src; delete img.dataset.src; });
    toggle.hidden = !allow3D; toggle.textContent = '打开 3D 观察'; status.textContent = message;
    if (hadFrameFocus) (allow3D ? toggle : root.querySelector('.gz-building-brief h2')).focus({ preventScroll: true });
  }
  function failed() { showFigures('3D 无法使用，已切换到图文观察。', false); }
  function showViewer() {
    removeFrame(); figures.hidden = true; toggle.hidden = false; toggle.textContent = '切换为图文观察'; status.textContent = '正在加载 3D 建筑…';
    frame = document.createElement('iframe');
    const current = frame;
    const arcade = root.dataset.building === arcadeBuildingId;
    current.title = architectureStops[arcade ? 0 : 1].title + '三维模型';
    current.addEventListener('error', failed);
    current.addEventListener('load', () => {
      if (frame !== current) return;
      try {
        const doc = current.contentDocument, loading = doc?.getElementById('loading'), slider = doc?.getElementById('slider');
        function sync() {
          if (frame !== current) return;
          if (!loading || !slider || /无法(?:加载|绘制)/.test(loading.textContent)) { failed(); return; }
          if (!loading.hidden || slider.disabled) return;
          clearWatch(); status.textContent = '拖动旋转 · 滚轮缩放';
          if (!arcade) arrangeHallControls(doc);
          if (document.body.classList.contains('reduced-motion') || systemMotion.matches) {
            for (const id of ['auto', 'dust']) { const control = doc.getElementById(id); if (control) { control.disabled = true; control.title = '已启用减少动效'; } }
          }
          doc.querySelector('canvas')?.addEventListener('webglcontextlost', failed, { once: true });
        }
        if (loading && slider) { observer?.disconnect(); observer = new MutationObserver(sync); observer.observe(loading, { attributes: true, childList: true, subtree: true, characterData: true }); observer.observe(slider, { attributes: true, attributeFilter: ['disabled'] }); }
        sync();
      } catch { failed(); }
    });
    current.src = (arcade ? arcadeAsset : asset) + 'index.html#viewport';
    timer = setTimeout(failed, 15000);
    stage.append(current);
  }
  const scene = root.querySelector('[data-gz-scene]');
  const bench = root.querySelector('[data-gz-bench]');
  const goBack = root.querySelector('[data-gz-return]');
  const link = root.querySelector('.gz-building-bar a');
  const model = root.querySelector('[data-gz-model]');
  const notes = root.querySelector('[data-gz-notes]');
  const open = root.querySelector('[data-gz-open]');
  const art = bench.querySelector('.station-art');
  const drawing = bench.querySelector('.gz-drawing');
  let opener;
  function updateModelLabel() {
    root.querySelector('[data-gz-model] span').textContent = compact.matches ? '图文观察' : '观察模型';
  }
  function adapt() {
    updateModelLabel();
    art.querySelector('b').textContent = compact.matches ? '图文观察' : '观察模型';
    if (bench.hidden && !frame && figures.hidden) return;
    drawing.hidden = !art.hidden && !compact.matches;
    if (compact.matches) showFigures('窄屏可对照图文完成同一判断。', false);
    else if (!frame && !figures.hidden) showFigures('', true);
  }
  function setNotes(visible) {
    quizBox.hidden = !visible;
    open.hidden = visible;
    if (visible) {
      quizBox.querySelector('h2').focus({preventScroll:true});
      quizBox.querySelector('.gz-sheet-body').scrollTop = 0;
    } else {
      revealDrawing();
      open.focus({ preventScroll: true });
    }
  }
  function revealDrawing() {
    art.hidden = true;
    drawing.hidden = false;
    if (compact.matches) adapt();
    else if (!frame && figures.hidden) showViewer();
  }
  function enter(withNotes) {
    opener = withNotes ? notes : model;
    scene.hidden = link.hidden = true;
    bench.hidden = goBack.hidden = false;
    art.hidden = !withNotes;
    if (withNotes) {
      adapt();
      window.scrollTo(0, 0);
    }
    setNotes(withNotes);
    if (!withNotes) {
      bench.querySelector('h2').focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }
  art.onclick = () => {
    revealDrawing();
    drawing.querySelector('h2').focus();
  };
  model.onclick = () => enter(false);
  notes.onclick = () => enter(true);
  open.onclick = () => setNotes(true);
  root.querySelector('[data-gz-fold]').onclick = () => setNotes(false);
  goBack.onclick = () => {
    art.hidden = true;
    bench.hidden = goBack.hidden = true;
    scene.hidden = link.hidden = false;
    opener.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };
  toggle.onclick = () => frame ? showFigures('', true) : showViewer();
  compact.addEventListener('change', adapt);
  updateModelLabel();
  return () => { compact.removeEventListener('change', adapt); removeFrame(); };
}

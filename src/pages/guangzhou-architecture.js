import './guangzhou-architecture.css';
import { routePaper, regionPaper, syncRoutePaper } from './route-paper.js';
import { esc, state, isDone, fav, saveObservation, safeUrl, recordTrace } from '../store.js';
import { assetBadge } from '../asset-badges.js';
import { syncHud } from './hud.js';
import { architectureStops, architectureTitle, architectureRouteHash, architectureCompareHash, architectureRouteId, guangzhouRegionId, guangzhouRegionHash, buildingHash, observationId } from '../route-links.js';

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
    proposition: '<strong>核心教育命题</strong><br>沿街廊道和正门厅怎样组织通行？完成两站 3D 观察，也可选读恩宁路街区变迁。',
    photo: gz && gz.cover_image ? {
      image: gz.cover_image,
      alt: gz.cover_caption || gz.name,
      credit: assetBadge(gz.cover_image) + esc(gz.cover_caption || '') + (gz.source_url ? ' · <a href="' + esc(safeUrl(gz.source_url)) + '" target="_blank" rel="noopener noreferrer">查看背景资料 ↗</a>' : '')
    } : null,
    routes: [
      { kicker: '建筑 · 两站 3D 教学模型', title: architectureTitle, desc: '沿恩宁路骑楼找遮雨廊道，再到陈家祠正门厅看石柱和门洞怎样引导人进入。', image: architectureStops[1].cover, alt: '陈家祠正门厅教学模型', href: architectureRouteHash, label: '查看建筑文化路线', primary: true },
      { kicker: '民俗 · 暂未开放', title: '广府民俗', desc: '广州民俗路线还在筹备，这里暂不开放学习入口。', image: 'assets/opera.svg', alt: '粤剧戏服、水袖与折扇教学插画' }
    ]
  };
}
export function guangzhouRoutes() { return regionPaper(guangzhouRegionDescriptor()); }

const buildingQuiz = {
  'arcade-typical': {
    prompt: '观察微判断：哪组构件共同构成了骑楼下“可连续通行的遮雨空间”？',
    options: ['临街柱列、后退铺面与上方楼板', '仅靠店招与门口台阶', '独立的院墙与天井'],
    answer: 0,
    hint: '提示：切到「沿廊看店」，先找靠街的柱子，再看后退的铺面和头顶的楼板。',
    explain: '临街柱列靠街、铺面后退，上方楼板覆盖其间，形成连续遮雨的步行廊道。'
  },
  'chen-clan-entrance-hall': {
    prompt: '观察微判断：对照正门厅的完整态与拆解态，以下哪项准确描述了屋面与山墙的位置关系？',
    options: ['屋面在上方覆盖，山墙位于屋面两端的侧面', '屋面和山墙是同一块正面墙体', '前檐石柱直接替代了两侧山墙'],
    answer: 0,
    hint: '提示：拖动拆解滑块，先找最上方的屋面，再沿屋面左右两端往下看。',
    explain: '屋面位于上方，沿屋面两端向下可见两侧山墙；前檐石柱则沿正面入口排开。'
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
  return {
    id: architectureRouteId,
    name: architectureTitle,
    kicker: '广州 ／ 建筑文化路线',
    proposition: '<strong>核心教育命题</strong><br>沿街廊道和正门厅怎样组织通行？先在骑楼找廊道，再在门厅辨构件，最后对照两处证据。',
    backHash: guangzhouRegionHash,
    backLabel: '返回广州地区',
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
        + '<p>骑楼让人沿街走，也方便进店；陈家祠正门厅引导人从台阶走向门洞。请在两处各找一个构件，说说它怎样帮助人通行。</p>'
        + '<textarea class="gz-compare-input" id="gz-compare-text" aria-label="对照两处观察的路线小结" rows="3" placeholder="例如：骑楼靠临街柱列和后退铺面连成廊道；陈家祠正门厅通过前檐石柱和门洞组织入口…">' + esc(savedCompare) + '</textarea>',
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
      intro: '在两处各举一个构件，说明它怎样帮助人通行。',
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
    next.classList.toggle('gz-action', Boolean(action));
    next.hidden = !action;
  }
  syncHud('building', id);
}

export function buildingPage(id) {
  if (id !== buildingId && id !== arcadeBuildingId) return '<section class="empty"><h1>没有找到这个建筑</h1><p>请从地区索引重新选择观察案例。</p><a class="btn" href="#regions">← 返回地区索引</a></section>';
  const arcade = id === arcadeBuildingId;
  const title = architectureStops[arcade ? 0 : 1].title;
  const caseNo = arcade ? '第 1 站 · 街道空间' : '第 2 站 · 单体入口';
  const checked = isDone(observationId(id));
  const next = nextBuildingAction(id);
  const evidence = arcade ? '左 142 号、右 140 号；基于现状形态的教学示意，非测绘复原。' : '首进正门厅教学示意，非测绘复原。拆解不代表实际营造顺序。';
  const question = arcade ? '切到「沿廊看店」：比较临街柱列与后退铺面，找出两开间之间可连续通行的遮雨空间。' : '对照正面和侧面，再看拆解状态：你能指出前檐石柱、屋面和山墙各在哪里吗？';
  const clues = arcade ? '廊柱靠街、铺面后退，楼板覆盖其间的步行空间。切到「正面对照」，还可比较左侧的彩玻窗带与右侧的浅弧山花。' : '前檐石柱沿正面排开；屋面与山墙不是同一个构件：屋面在上方，沿屋面两端往下找，可见侧面的山墙。';
  const fig = arcade ? '<figure><img decoding="async" data-src="' + arcadeAsset + 'front.webp" alt="恩宁路骑楼正面：左 142 号，右 140 号"><figcaption>左 142 号看连续彩玻窗带，右 140 号看中央浅弧山花。临街柱列和后退铺面之间是连续廊道。</figcaption></figure>' : '<figure><img decoding="async" data-src="' + asset + 'assembled.png" alt="正门厅完整态"><figcaption>完整态 · 从入口两侧找沿前檐排列的石柱。</figcaption></figure><figure><img decoding="async" data-src="' + asset + 'exploded.png" alt="正门厅拆解态"><figcaption>拆解态 · 屋面与下方体块拉开，可对照两端山墙的位置。</figcaption></figure>';
  return '<section class="gz-building" aria-labelledby="gz-building-title">'
    + '<div class="gz-building-bar"><a class="gz-action" href="' + architectureRouteHash + '">← 返回建筑路线</a><span class="gz-kicker">广州 / 建筑与街巷 / ' + caseNo + '</span></div>'
    + '<div class="gz-building-brief"><div><h1 id="gz-building-title" tabindex="-1">' + title + '</h1><p class="gz-evidence">' + evidence + '</p></div>'
    + '<div class="gz-question"><p><strong>观察任务</strong>｜' + question + '</p>'
    + '<details><summary>查看观察线索</summary><p>' + clues + '</p></details></div></div>'
    + '<div class="gz-building-tools"><button class="gz-action" type="button" data-gz-mode hidden>切换为图文观察</button><p data-gz-status role="status"></p></div>'
    + '<div data-gz-stage></div><div class="gz-building-figures" data-gz-figures hidden>' + fig + '</div>'
    + (function () {
        const q = buildingQuiz[id];
        if (!q) return '';
        return '<div class="gz-quiz" id="gz-quiz" data-quiz-id="' + id + '"><h2>' + esc(q.prompt) + '</h2>'
          + '<div class="gz-quiz-options" role="radiogroup" aria-label="建筑观察微判断">'
          + q.options.map((opt, idx) => '<button type="button" class="gz-quiz-opt" role="radio" aria-checked="false" data-gz-opt="' + idx + '">' + esc(opt) + '</button>').join('')
          + '</div><div class="gz-compare-actions"><button type="button" class="gz-action" data-gz-quiz-submit>提交观察判断</button>'
          + '<span role="status" aria-live="polite" data-gz-quiz-status>' + (checked ? '已保留本站观察记录，可重新作答。' : '提交正确判断后，将自动记录本站已观察。') + '</span></div></div>';
      })()
    + '<div class="gz-building-next"><button type="button" class="gz-action gz-primary" data-observed="' + id + '" disabled>' + (checked ? '本站已观察' : '答对后自动记录') + '</button><p data-observed-status role="status" aria-live="polite"></p>'
    + '<a data-building-next' + (next ? ' class="gz-action" href="' + next.href + '">' + esc(next.label) : ' hidden>') + '</a></div></section>';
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
    let attempts = 0;
    quizBox.querySelectorAll('[data-gz-opt]').forEach(btn => {
      btn.onclick = () => {
        quizBox.querySelectorAll('[data-gz-opt]').forEach(b => { b.classList.remove('selected'); b.setAttribute('aria-checked', 'false'); });
        btn.classList.add('selected'); btn.setAttribute('aria-checked', 'true');
      };
    });
    const qSubmit = quizBox.querySelector('[data-gz-quiz-submit]');
    const qStatus = quizBox.querySelector('[data-gz-quiz-status]');
    if (qSubmit && q) {
      qSubmit.onclick = () => {
        const picked = quizBox.querySelector('[data-gz-opt].selected');
        if (!picked) { qStatus.textContent = '请先选择一个选项，再提交判断。'; return; }
        attempts++;
        const ans = Number(picked.dataset.gzOpt);
        if (ans === q.answer) {
          qStatus.textContent = '判断准确：' + q.explain;
          markObserved();
        } else if (attempts < 2) {
          qStatus.textContent = '再想想（第 1 次尝试）：' + q.hint;
        } else {
          qStatus.textContent = '参考结论：' + q.options[q.answer] + '。' + q.explain + '请重新选择并提交正确判断。';
        }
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
    if (hadFrameFocus) (allow3D ? toggle : root.querySelector('h1')).focus({ preventScroll: true });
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
          clearWatch(); status.textContent = '';
          if (document.body.classList.contains('reduced-motion') || systemMotion.matches) {
            for (const id of ['auto', 'dust']) { const control = doc.getElementById(id); if (control) { control.disabled = true; control.title = '已启用减少动效'; } }
          }
          doc.querySelector('canvas')?.addEventListener('webglcontextlost', failed, { once: true });
        }
        if (loading && slider) { observer?.disconnect(); observer = new MutationObserver(sync); observer.observe(loading, { attributes: true, childList: true, subtree: true, characterData: true }); observer.observe(slider, { attributes: true, attributeFilter: ['disabled'] }); }
        sync();
      } catch { failed(); }
    });
    current.src = (arcade ? arcadeAsset : asset) + 'index.html';
    timer = setTimeout(failed, 15000);
    stage.append(current);
  }
  const narrow = () => showFigures(root.dataset.building === arcadeBuildingId ? '窄屏使用图文观察；请参照下方模型图。' : '窄屏使用图文观察；对照两张图也能完成同一个问题。', false);
  const adapt = () => { if (compact.matches) narrow(); else if (!frame) showFigures('', true); };
  toggle.onclick = () => frame ? showFigures('', true) : showViewer();
  compact.addEventListener('change', adapt);
  if (compact.matches) narrow(); else showViewer();
  return () => { compact.removeEventListener('change', adapt); removeFrame(); };
}

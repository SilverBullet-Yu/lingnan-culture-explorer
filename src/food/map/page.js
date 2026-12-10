/* 岭南美食地图：hub + 美食百科目录 + 菜品科普详情。
 * 路由（hash）：
 *   #food-map                → hub：美食厨房 / 美食百科 两个板块入口
 *   #food-map/encyclopedia   → 百科目录：24 道菜，可按地区筛选
 *   #food-map/dish/:id       → 菜品详情：起源、做法、风味、介绍视频
 */
import { RECIPES, REGIONS, RECIPE_MAP } from '../data/recipes.js';
import { DISH_INFO } from '../data/encyclopedia.js';
import { DISH_VIDEOS } from '../data/videos.js';
import { esc } from '../../store.js';

const regionColor = { '潮汕': '#2374AB', '广府': '#607866', '客家': '#A67C52' };

/* ---------- hub ---------- */
function hub() {
  const stats = '<div class="fm-stats"><span><b>24</b>道菜</span><span><b>3</b>大菜系</span><span><b>18</b>种食材</span></div>';
  const sections = `
    <div class="fm-sections">
      <a class="fm-section fm-sec-book" href="#food-map/encyclopedia">
        <span class="fm-sec-ico" aria-hidden="true">📖</span>
        <div class="fm-sec-body">
          <span class="tag">板块一 · 美食科普</span>
          <h2>美食百科</h2>
          <p>24 道菜的起源故事、家常做法、风味特点与介绍视频。读懂潮汕、广府、客家三大菜系，从一道菜走进一方水土。</p>
          <span class="fm-sec-cta">浏览 24 道菜 →</span>
        </div>
      </a>
      <a class="fm-section fm-sec-game" href="./food-quiz.html">
        <span class="fm-sec-ico" aria-hidden="true">🍳</span>
        <div class="fm-sec-body">
          <span class="tag">板块二 · 互动学习</span>
          <h2>美食厨房</h2>
          <p>合成猜菜小游戏：看目标菜名，从食材背包挑对原料、选对灶台，60 秒内合成地道岭南味。答对解锁菜品，连击得高分。</p>
          <span class="fm-sec-cta">开始美食合成挑战 →</span>
        </div>
      </a>
    </div>`;
  const teaser = `
    <section class="fm-teaser">
      <div class="head">
        <div><span class="tag">认识 24 道岭南味</span><h2>从一道菜，读懂一方水土</h2><p>潮汕靠海取鲜、广府求精求巧、客家山居存味——点击菜品，进入完整科普。</p></div>
        <a class="btn secondary" href="#food-map/encyclopedia">查看全部 →</a>
      </div>
      <div class="fm-grid">${RECIPES.map(dishCard).join('')}</div>
    </section>`;
  return '<div class="crumb"><a href="#home">← 文化地图</a> / 美食地图</div>'
    + '<div class="head"><div><span class="tag">岭南饮食</span><h1>岭南美食地图</h1><p>潮汕、广府、客家三大风味，24 道代表性菜肴。在游戏里合成它们，在百科里读懂它们。</p></div></div>'
    + stats + sections + teaser;
}

/* ---------- 百科目录 ---------- */
function catalog() {
  const filters = ['<button class="fm-filter on" type="button" data-filter="all">全部</button>']
    .concat(REGIONS.map(r => '<button class="fm-filter" type="button" data-filter="' + esc(r.id) + '">' + esc(r.id) + '</button>')).join('');
  const list = RECIPES.map(dishCard).join('');
  return '<div class="crumb"><a href="#home">文化地图</a> / <a href="#food-map">美食地图</a> / 美食百科</div>'
    + '<div class="head"><div><span class="tag">美食科普</span><h1>美食百科</h1><p>24 道菜，按地区筛选，点击卡片查看起源、做法与介绍视频。</p></div><a class="btn secondary" href="#food-map">← 返回美食地图</a></div>'
    + '<div class="fm-filter-bar" role="group" aria-label="按地区筛选">' + filters + '</div>'
    + '<div class="fm-grid" id="fm-catalog-grid">' + list + '</div>';
}

function dishCard(d) {
  return '<a class="fm-dish-card" href="#food-map/dish/' + esc(d.id) + '" data-region="' + esc(d.region) + '" data-difficulty="' + esc(d.difficulty) + '">'
    + '<div class="fm-dish-img-wrap"><img class="fm-dish-img" src="' + esc(d.image) + '" alt="' + esc(d.name) + '" loading="lazy" onerror="this.style.background=\'#f0e6d2\'">'
    + '<span class="fm-dish-region" style="background:' + regionColor[d.region] + '">' + esc(d.region) + '</span></div>'
    + '<div class="fm-dish-body"><b>' + esc(d.name) + '</b><span class="fm-dish-meta">' + esc(d.difficulty) + ' · ' + d.ingredients.length + ' 种原料</span></div></a>';
}

/* ---------- 菜品详情 ---------- */
function detail(id) {
  const r = RECIPE_MAP[id];
  if (!r) return missingDish();
  const info = DISH_INFO[id] || { origin: '', method: [], features: '', videos: [] };
  const idx = RECIPES.findIndex(x => x.id === id);
  const prev = RECIPES[(idx - 1 + RECIPES.length) % RECIPES.length];
  const next = RECIPES[(idx + 1) % RECIPES.length];
  const methodHtml = (info.method && info.method.length)
    ? '<ol class="fm-method">' + info.method.map(m => '<li>' + esc(m) + '</li>').join('') + '</ol>'
    : '';
  const ingHtml = r.ingredients.map(i => '<i class="ri-chip">' + i + '</i>').join('');
  const videos = (DISH_VIDEOS[id] && DISH_VIDEOS[id].length) ? DISH_VIDEOS[id] : (info.videos || []);
  const videoHtml = videos.length ? videos.map(videoBlock).join('') : emptyVideo();
  const related = RECIPES.filter(x => x.region === r.region && x.id !== id).slice(0, 3).map(dishCard).join('');
  return '<div class="crumb"><a href="#home">文化地图</a> / <a href="#food-map">美食地图</a> / <a href="#food-map/encyclopedia">美食百科</a> / ' + esc(r.name) + '</div>'
    + '<div class="fm-detail-head">'
      + '<a class="btn secondary fm-back" href="#food-map/encyclopedia">← 返回百科</a>'
      + '<div class="fm-detail-hero"><img src="' + esc(r.image) + '" alt="' + esc(r.name) + '" loading="lazy">'
        + '<div class="fm-detail-info"><span class="fm-dish-region" style="background:' + regionColor[r.region] + '">' + esc(r.region) + '</span>'
        + '<h1>' + esc(r.name) + '</h1><p class="fm-detail-culture">' + esc(r.culture) + '</p>'
        + '<div class="fm-detail-tags"><span class="tag">难度：' + esc(r.difficulty) + '</span><span class="tag">' + r.ingredients.length + ' 种原料</span></div>'
        + '<div class="recipe-ing"><span class="ri-label">所需原料</span>' + ingHtml + '</div>'
        + '<a class="btn" href="./food-quiz.html" style="margin-top:12px">去美食厨房挑战这道菜 →</a></div></div>'
    + '</div>'
    + '<div class="fm-detail-body">'
      + '<section class="fm-sec"><h2>🍃 起源</h2><p>' + esc(info.origin) + '</p></section>'
      + '<section class="fm-sec"><h2>👨‍🍳 做法</h2>' + methodHtml + '<p class="muted">以上为教学化简版，食材用量与步骤不代表专业菜谱。</p></section>'
      + '<section class="fm-sec"><h2>✨ 风味特点</h2><p>' + esc(info.features) + '</p></section>'
      + '<section class="fm-sec"><h2>🎬 介绍视频</h2><p class="muted">点击封面播放；视频来自公开视频平台，版权归原作者所有。</p>' + videoHtml + '</section>'
      + (related ? '<section class="fm-sec"><h2>🍽 同菜系推荐</h2><div class="fm-grid fm-grid-small">' + related + '</div></section>' : '')
    + '</div>'
    + '<nav class="fm-pager" aria-label="菜品切换"><a class="fm-pager-link" href="#food-map/dish/' + esc(prev.id) + '">← ' + esc(prev.name) + '</a><a class="fm-pager-link" href="#food-map/encyclopedia">回到目录</a><a class="fm-pager-link" href="#food-map/dish/' + esc(next.id) + '">' + esc(next.name) + ' →</a></nav>';
}

function videoBlock(v) {
  const plat = v.platform === 'youtube' ? 'YouTube' : v.platform === 'bilibili' ? '哔哩哔哩' : (v.platform || '视频');
  return '<div class="fm-video" data-embed="' + esc(v.embed) + '" data-url="' + esc(v.url || v.embed) + '" data-platform="' + esc(v.platform) + '">'
    + '<button class="fm-video-poster" type="button" aria-label="播放：' + esc(v.title) + '">'
      + '<span class="fm-play" aria-hidden="true">▶</span>'
      + '<span class="fm-video-meta"><b>' + esc(v.title) + '</b><small>' + esc(plat) + (v.note ? ' · ' + esc(v.note) : '') + '</small></span>'
    + '</button></div>';
}

function emptyVideo() {
  return '<div class="fm-video-empty">暂无视频，正在补充中……</div>';
}

function missingDish() {
  return '<div class="crumb"><a href="#food-map">← 美食地图</a></div><div class="empty"><h2>没有找到这道菜</h2><p>它可能还没被收录进百科。</p><a class="btn" href="#food-map/encyclopedia">查看全部菜品</a></div>';
}

/* ---------- 路由分发 ---------- */
export function foodMapPage(parts) {
  parts = parts || [];
  if (parts[0] === 'encyclopedia') return catalog();
  if (parts[0] === 'dish') return detail(parts[1]);
  return hub();
}

/* ---------- 交互：地区筛选 + 视频懒加载 ---------- */
export function bindFoodMap() {
  document.querySelectorAll('.fm-filter').forEach(function (btn) {
    btn.onclick = function () {
      document.querySelectorAll('.fm-filter').forEach(function (b) { b.classList.toggle('on', b === btn); });
      const f = btn.dataset.filter;
      document.querySelectorAll('#fm-catalog-grid .fm-dish-card').forEach(function (card) {
        card.classList.toggle('hidden', f !== 'all' && card.dataset.region !== f);
      });
    };
  });
  /* 视频：点击封面才挂载 iframe（autoplay=0，避免自动播放与音频残留）；
     路由切换时整页 DOM 重建，iframe 随之卸载。 */
  document.querySelectorAll('.fm-video-poster').forEach(function (poster) {
    poster.onclick = function () {
      const wrap = poster.closest('.fm-video');
      if (!wrap) return;
      const embed = wrap.dataset.embed;
      if (!embed) return;
      const src = wrap.dataset.url || embed;
      wrap.innerHTML = '<div class="fm-video-frame"><iframe src="' + esc(embed) + '" title="美食介绍视频" loading="lazy" allowfullscreen referrerpolicy="no-referrer" allow="fullscreen; autoplay; encrypted-media; picture-in-picture" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"></iframe></div>'
        + '<p class="muted fm-video-src"><a href="' + esc(src) + '" target="_blank" rel="noopener noreferrer">在新标签打开原视频 ↗</a></p>';
    };
  });
}

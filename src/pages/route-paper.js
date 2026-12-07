/* 统一纸页路线框架（v1.0，见 docs/统一路线页框架规范.md）
   —— 路线详情页与地区页共用同一外壳、同一区块顺序、同一内容分类口径。
   —— 广州 3D 路线（无 tasks，成果=对比小结）与潮汕图文路线（每站一题，成果=任务列表）
      的差异只体现在 descriptor 内容，骨架与分类口径完全一致。
   —— descriptor 契约见规范第 4 节；模板不感知站点类型。 */
import '../styles/route-paper.css';
import { paperNavigation } from './directory.js';
import { esc, fmtDate } from '../store.js';

/* 顶栏 + 报头 + 正文 + 页脚：路线页与地区页唯一的外壳入口 */
function paperShell({ backHash, backLabel, kicker, title, proposition, body }) {
  return '<section class="regions-spread gz-paper">'
    + paperNavigation('route', backHash, backLabel)
    + '<div class="gz-mast"><div><p class="regions-kicker">' + esc(kicker) + '</p><h1>' + esc(title) + '</h1></div>'
    + '<p>' + proposition + '</p></div>'
    + body
    + '<div class="regions-end"><span>岭南游纪 / 粤港澳文化地图</span>'
    + '<button class="directory-motion" type="button" data-regions-motion>减少动效</button>'
    + '<span>内部演示版 · 素材待授权</span></div></section>';
}

/* 站点卡 / 路线分类卡：同一张 gz-tile，kicker 统一为「序号 ／ 类型 ／ 状态」 */
function tile({ id, kicker, title, desc, image, alt, credit, href, label, primary = false }) {
  return '<article class="gz-tile"><figure><img src="' + esc(image) + '" alt="' + esc(alt) + '">'
    + (credit ? '<figcaption>' + credit + '</figcaption>' : '') + '</figure>'
    + '<div class="gz-tile-copy"><p class="gz-kicker"' + (id ? ' data-stop-kicker="' + esc(id) + '"' : '') + '>' + esc(kicker) + '</p>'
    + '<h2>' + esc(title) + '</h2><p>' + esc(desc) + '</p>'
    + (href ? '<a class="gz-action' + (primary ? ' gz-primary' : '') + '" href="' + esc(href) + '">' + esc(label) + ' →</a>'
      : '<span class="gz-pending">筹备中</span>')
    + '</div></article>';
}

/* 完成横幅：两条路线同一位置、同一文案口径 */
function banner(d) {
  if (!d.completedAt) return '';
  return '<div class="gz-banner"><div><span class="tag">路线完成</span>'
    + '<p class="gz-banner-title">「' + esc(d.name) + '」已完成</p>'
    + '<p>完成日期：' + esc(fmtDate(d.completedAt)) + ' · ' + d.total + ' 个站点 · ' + esc(d.submittedText) + '</p></div>'
    + '<div class="gz-outcome-actions" style="margin:0"><a class="gz-action" href="' + esc(d.backHash) + '">← ' + esc(d.backLabel) + '</a>'
    + '<a class="gz-action gz-primary" href="#me">查看探索成果 →</a></div></div>';
}

/* 继续引导：站点走完但成果未达成时出现 */
function guide(d) {
  if (!d.guide) return '';
  return '<div class="gz-guide"><div><span class="tag">继续完成路线</span>'
    + '<p class="gz-guide-title">' + esc(d.guide.title) + '</p><p>' + esc(d.guide.intro) + '</p></div>'
    + '<a class="gz-action gz-primary" href="' + esc(d.guide.href) + '">' + esc(d.guide.label) + ' →</a></div>';
}

/* 顺序条：左观察顺序，右进度百分比、收藏与主入口 */
function sequence(d) {
  const fav = d.fav
    ? '<button type="button" class="gz-action" data-fav="' + esc(d.fav.id) + '" data-fav-off="收藏路线" data-fav-on="已收藏 ✓" aria-pressed="' + d.fav.on + '">' + (d.fav.on ? '已收藏 ✓' : '收藏路线') + '</button>'
    : '';
  return '<div class="gz-sequence"><b>' + esc(d.sequence.label) + '</b><span>' + esc(d.sequence.text) + '</span>'
    + '<span class="gz-progress" data-route-progress>' + esc(d.progressText) + '</span>'
    + '<b class="gz-pct" data-route-pct>' + d.pct + '%</b>'
    + fav
    + (d.cta ? '<a class="gz-action gz-primary" data-route-next href="' + esc(d.cta.href) + '">' + esc(d.cta.label) + '</a>' : '')
    + '</div>';
}

/* 成果区：标题与说明位统一；内部由路线提供（任务列表或对比小结） */
function outcome(d) {
  return '<section class="gz-outcome" aria-labelledby="gz-outcome-title">'
    + '<h2 id="gz-outcome-title">路线成果</h2>'
    + '<p>' + esc(d.outcome.intro) + '</p>'
    + d.outcome.html
    + (d.outcome.actions || '')
    + '</section>';
}

/* 路线笔记：成果区已占用同一存储键时只给说明，不重复渲染输入框 */
function noteBlock(note) {
  if (!note) return '';
  const head = '<h3>路线笔记</h3><p class="muted">' + esc(note.line) + '</p>';
  if (note.readonly) return head;
  return head
    + '<textarea class="note-area" id="note-text" aria-label="路线笔记" placeholder="' + esc(note.placeholder) + '">' + esc(note.text) + '</textarea>'
    + '<button class="btn secondary" data-note="' + esc(note.key) + '">' + (note.saved ? '更新笔记' : '保存笔记') + '</button>';
}

/* 信息与笔记：左路线信息 + 路线地图，右路线笔记 */
function info(d) {
  return '<div class="gz-info"><div>'
    + '<div class="gz-facts">' + d.facts.map(function (row) {
      return '<div class="fact"><b>' + esc(row[0]) + '</b>' + esc(row[1]) + '</div>';
    }).join('') + '</div>'
    + '<div class="atlas3d-route-map"><div class="atlas3d-route-map-head"><b>这条路线在地图上</b>'
    + '<span>光带串起 ' + d.total + ' 个站点</span></div>'
    + '<div id="atlas3d-route-slot" class="atlas3d-route-slot"></div></div>'
    + '</div><aside class="gz-note">' + noteBlock(d.note) + '</aside></div>';
}

/** 统一路线详情页。d 为 descriptor（规范第 4 节）。 */
export function routePaper(d) {
  const body = banner(d) + guide(d) + sequence(d)
    + '<div class="gz-grid gz-stops">' + d.stops.map(tile).join('') + '</div>'
    + outcome(d)
    + info(d)
    + (d.reading || '');
  return paperShell({
    backHash: d.backHash, backLabel: d.backLabel,
    kicker: d.kicker, title: d.name, proposition: d.proposition, body
  });
}

/** 统一地区页：报头 + 地区封面 + 路线分类卡 + 返回文化地图次入口；无开放路线时给实义空态。 */
export function regionPaper(d) {
  const photo = d.photo
    ? '<figure class="culture-photo gz-region-photo"><img src="' + esc(d.photo.image) + '" alt="' + esc(d.photo.alt) + '" width="600" height="360">'
      + '<figcaption>' + d.photo.credit + '</figcaption></figure>'
    : '';
  const body = photo + (d.routes.length
    ? '<div class="gz-grid gz-categories">' + d.routes.map(tile).join('') + '</div>'
    : '<section class="gz-outcome"><h2>' + esc(d.emptyTitle || '本地区暂无开放路线') + '</h2>'
      + '<p>' + esc(d.emptyIntro || '') + '</p>'
      + '<div class="gz-outcome-actions"><a class="gz-action gz-primary" href="#regions">返回地区资料 →</a></div></section>')
    + '<p class="gz-subback"><a class="gz-action" href="#home">← 返回文化地图</a></p>';
  return paperShell({
    backHash: '#regions', backLabel: '返回地区资料',
    kicker: d.kicker, title: d.title, proposition: d.proposition, body
  });
}

/**
 * 跨页进度同步：只刷新与进度有关的节点，不重建正在输入的成果表单与笔记。
 * descriptor 由调用方重新构造，保证读的是最新 state。
 */
export function syncRoutePaper(root, d) {
  if (!root) return;
  const progress = root.querySelector('[data-route-progress]');
  if (progress) progress.textContent = d.progressText;
  const pct = root.querySelector('[data-route-pct]');
  if (pct) pct.textContent = d.pct + '%';
  d.stops.forEach(function (stop) {
    const label = root.querySelector('[data-stop-kicker="' + stop.id + '"]');
    if (label) label.textContent = stop.kicker;
  });
  const submit = root.querySelector('[data-arch-compare-submit]');
  if (submit && d.outcome.submitLabel) submit.textContent = d.outcome.submitLabel;
  const status = root.querySelector('[data-arch-compare-status]');
  if (status && d.outcome.statusText) status.textContent = d.outcome.statusText;
  const link = root.querySelector('[data-arch-outcome]');
  if (link) link.hidden = !d.completedAt;
  const favBtn = root.querySelector('.gz-sequence [data-fav]');
  if (favBtn && d.fav) {
    favBtn.textContent = d.fav.on ? '已收藏 ✓' : '收藏路线';
    favBtn.setAttribute('aria-pressed', String(d.fav.on));
  }
}

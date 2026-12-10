import { esc } from '../../store.js';
import { CUISINES, CUISINE_MAP, GAME_DURATION_MS, INGREDIENT_MAP, RECIPES, RECIPE_MAP, ingredientArt } from './data.js';
import { FoodEngine } from './engine.js';
import { loadFoodRecord, discoverFoodRecipe, completeFoodRound } from './storage.js';

const svg = (src, className, label = '') => `<svg class="${className}" viewBox="0 0 120 120" role="img" aria-label="${esc(label)}"><use href="${esc(src)}"></use></svg>`;
const cuisineTag = recipe => `<span class="food-cuisine food-cuisine-${recipe.cuisine}">${esc(CUISINE_MAP[recipe.cuisine].name)}</span>`;
const seconds = ms => (Math.max(0, ms) / 1000).toFixed(1);

function recipeCard(recipe, discovered) {
  return `<details class="food-recipe-card">
    <summary>${svg(recipe.art, 'food-recipe-art', recipe.name)}<span class="food-recipe-summary">${cuisineTag(recipe)}<strong>${esc(recipe.name)}</strong><small>${esc(recipe.short)}</small><em>${discovered ? '✓ 已发现' : '待挑战'} · 文化笔记</em></span></summary>
    <div class="food-recipe-note"><p>${esc(recipe.culture)}</p><span>${recipe.ingredients.map(id => esc(INGREDIENT_MAP[id].name)).join(' · ')}</span></div>
  </details>`;
}

export class FoodGame {
  constructor(root) {
    this.root = root;
    this.screen = root.querySelector('#food-screen');
    this.live = root.querySelector('#food-live');
    this.disposed = false;
    this.timer = null;
    this.drag = null;
    this.roundNew = [];
    this.storageWarning = false;
    this.record = loadFoodRecord();
    this.engine = new FoodEngine({
      now: () => performance.now(),
      onDiscovery: recipe => this.onDiscovery(recipe),
      onResult: () => this.onResult(),
    });
    this.onClick = event => this.handleClick(event);
    this.onKeyDown = event => this.handleKey(event);
    this.onVisibility = () => this.handleVisibility();
    this.onPointerDown = event => this.startDrag(event);
    this.onPointerMove = event => this.moveDrag(event);
    this.onPointerUp = event => this.endDrag(event);
    this.onPointerCancel = () => this.clearDrag();
  }

  mount() {
    this.root.addEventListener('click', this.onClick);
    this.root.addEventListener('pointerdown', this.onPointerDown);
    document.addEventListener('pointermove', this.onPointerMove, { passive: false });
    document.addEventListener('pointerup', this.onPointerUp);
    document.addEventListener('pointercancel', this.onPointerCancel);
    document.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.render();
    this.timer = window.setInterval(() => {
      if (this.disposed) return;
      const revision = this.engine.revision;
      this.engine.tick();
      if (this.disposed) return;
      if (revision !== this.engine.revision) this.render();
      else this.updateClock();
    }, 50);
  }

  onDiscovery(recipe) {
    const result = discoverFoodRecipe(recipe.id);
    this.record = result.record;
    if (result.isNew) this.roundNew.push(recipe.id);
    if (!result.saved) this.storageWarning = true;
  }

  onResult() {
    const result = completeFoodRound(this.engine.score);
    this.record = result.record;
    if (!result.saved) this.storageWarning = true;
  }

  handleClick(event) {
    if (this.disposed) return;
    const ingredient = event.target.closest('[data-ingredient]');
    const button = event.target.closest('[data-food-action]');
    if (!ingredient && !button) return;
    /* 只吞掉拖拽源随后产生的合成 click，不误伤用户紧接着点击的其他按钮。 */
    if (performance.now() < (this.suppressClickUntil || 0) && this.suppressClickTarget && (event.target === this.suppressClickTarget || this.suppressClickTarget.contains(event.target))) {
      this.suppressClickUntil = 0;
      this.suppressClickTarget = null;
      return;
    }
    if (ingredient) {
      this.engine.selectIngredient(ingredient.dataset.ingredient);
      this.render();
      return;
    }
    const action = button.dataset.foodAction;
    if (action === 'start' || action === 'restart') {
      this.roundNew = [];
      this.engine.start();
    } else if (action === 'pause') this.engine.pause();
    else if (action === 'resume') this.engine.resume();
    else if (action === 'finish') this.engine.finish();
    else if (action === 'act') this.engine.act();
    else if (action === 'deliver') this.engine.deliver();
    else return;
    this.render();
  }

  handleKey(event) {
    if (this.disposed || event.repeat || String(event.key).toLowerCase() !== 'p') return;
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (this.engine.phase === 'running') {
      event.preventDefault();
      this.engine.pause();
      this.render('[data-food-action="resume"]');
    } else if (this.engine.phase === 'paused') {
      event.preventDefault();
      this.engine.resume();
      this.render('[data-food-action="pause"]');
    }
  }

  handleVisibility() {
    if (this.disposed || !document.hidden || this.engine.phase !== 'running') return;
    this.engine.pause();
    this.engine.message = { kind: 'info', text: '页面切到后台，已自动暂停。回到页面后点击“继续烹饪”。' };
    this.render();
  }

  focusSelector() {
    const active = document.activeElement;
    if (!this.root.contains(active)) return '';
    if (active.dataset.foodAction) return `[data-food-action="${active.dataset.foodAction}"]`;
    if (active.dataset.ingredient) return `[data-ingredient="${active.dataset.ingredient}"]`;
    return '';
  }

  render(preferredFocus = '') {
    if (this.disposed) return;
    const previousFocus = preferredFocus || this.focusSelector();
    if (this.engine.phase === 'idle') this.screen.innerHTML = this.idleMarkup();
    else if (this.engine.phase === 'result') this.screen.innerHTML = this.resultMarkup();
    else if (this.engine.phase === 'paused') this.screen.innerHTML = this.pausedMarkup();
    else this.screen.innerHTML = this.runningMarkup();
    this.live.textContent = this.engine.message.text;
    this.updateClock();
    if (previousFocus) {
      let target = this.screen.querySelector(previousFocus);
      if (target?.disabled) target = this.screen.querySelector('[data-food-action="act"]:not([disabled]), [data-food-action="deliver"]:not([disabled]), [data-ingredient]:not([disabled])');
      target?.focus({ preventScroll: true });
    }
  }

  idleMarkup() {
    const record = loadFoodRecord();
    this.record = record;
    return `<div class="food-crumb"><a href="#home">文化地图</a><span>/</span><span>美食厨房</span></div>
      <section class="food-hero">
        <div class="food-hero-copy"><span class="food-eyebrow">岭南小馆 · 互动学习</span><h1>美食厨房</h1><p>听订单、备食材、掌火候，把粤菜、客家菜和潮汕菜一道道送到客人手中。</p>
          <div class="food-hero-actions"><button class="food-primary" type="button" data-food-action="start">开始 90 秒挑战 <span>→</span></button><a href="#topics/food">先读饮食主题</a></div>
          <small>点击即可完整游玩，也可把食材拖入操作台。按 P 随时暂停。</small>
        </div>
        <div class="food-hero-visual" aria-hidden="true">${svg('assets/food/customers.svg#customer-1', 'food-hero-customer', '')}<div class="food-shop-sign"><b>今日开火</b><span>三系风味 · 六道上灶</span></div></div>
        <div class="food-record"><div><span>最佳成绩</span><strong>${record.bestScore}</strong><small>分</small></div><div><span>已玩局数</span><strong>${record.plays}</strong><small>局</small></div><div><span>美食图鉴</span><strong>${record.discovered.length}</strong><small>/ ${RECIPES.length}</small></div></div>
      </section>
      <section class="food-how" aria-labelledby="food-how-title"><div><span class="food-section-kicker">怎么玩</span><h2 id="food-how-title">四步做一道岭南菜</h2></div><ol><li><b>01</b><span><strong>看订单</strong><small>留意菜系、菜名与客人耐心</small></span></li><li><b>02</b><span><strong>选食材</strong><small>从本单食材架排除 2 个干扰项</small></span></li><li><b>03</b><span><strong>按序烹饪</strong><small>处理后开火，成熟及时出锅</small></span></li><li><b>04</b><span><strong>装盘交付</strong><small>速度与连续成功都有加分</small></span></li></ol></section>
      <section class="food-round" aria-labelledby="food-round-title"><div class="food-section-head"><div><span class="food-section-kicker">本局菜单</span><h2 id="food-round-title">每个菜系随机 2 道</h2></div><p>顾客会持续下单，订单数不限；前六单覆盖本局全部菜单。</p></div><div class="food-round-menu">${this.engine.menu.map(recipe => `<article class="food-menu-item">${svg(recipe.art, 'food-menu-art', recipe.name)}<div>${cuisineTag(recipe)}<h3>${esc(recipe.name)}</h3><p>${esc(recipe.short)}</p></div><span class="food-cook-count">${recipe.cookCount} 段烹饪</span></article>`).join('')}</div></section>
      <section class="food-cookbook" aria-labelledby="food-cookbook-title"><div class="food-section-head"><div><span class="food-section-kicker">12 道美食图鉴</span><h2 id="food-cookbook-title">边玩边认识三大菜系</h2></div><p>展开菜品可读文化笔记；成功交付后，图鉴会立即保存在本机。</p></div>${CUISINES.map(cuisine => `<div class="food-cookbook-group"><h3><span class="food-dot food-dot-${cuisine.id}"></span>${esc(cuisine.name)}<small>${esc(cuisine.place)}风味</small></h3><div class="food-recipe-grid">${RECIPES_FOR(cuisine.id).map(recipe => recipeCard(recipe, record.discovered.includes(recipe.id))).join('')}</div></div>`).join('')}</section>
      <p class="food-disclaimer">教学化简：游戏中的步骤与秒数只用于认识烹饪流程，不代表真实菜谱用量或标准火候。本机记录仅保存最佳成绩、游玩次数与已发现菜谱。</p>`;
  }

  runningMarkup() {
    const engine = this.engine;
    const order = engine.current;
    const recipe = order.recipe;
    const step = recipe.steps[order.stepIndex];
    const ready = order.stage === 'ready';
    const cooking = order.cooking;
    const customerId = `customer-${(order.number - 1) % 3 + 1}`;
    return `<div class="food-running-head"><div><span class="food-eyebrow">岭南小馆 · 营业中</span><h1>美食厨房</h1></div><button type="button" class="food-icon-button" data-food-action="pause" aria-label="暂停游戏（P）">Ⅱ <span>暂停</span></button></div>
      <div class="food-hud"><div class="food-time-block"><span>本局剩余</span><strong id="food-time">${seconds(engine.remainingMs)}</strong><small>秒</small></div><div class="food-hud-bar"><span id="food-time-bar"></span></div><dl><div><dt>得分</dt><dd id="food-score">${engine.score}</dd></div><div><dt>已交付</dt><dd>${engine.delivered}</dd></div><div><dt>连击</dt><dd>${engine.combo}<small> / 最高 ${engine.bestCombo}</small></dd></div><div><dt>当前单</dt><dd>#${order.number}</dd></div></dl></div>
      <div class="food-kitchen-grid">
        <section class="food-customer-card" data-drop="customer" aria-labelledby="food-order-title"><div class="food-panel-label">客人订单 <span>#${order.number}</span></div><div class="food-customer-wrap">${svg(`assets/food/customers.svg#${customerId}`, 'food-customer-art', `第 ${order.number} 位顾客`)}<div class="food-speech"><span>我想要一份</span><h2 id="food-order-title">${esc(recipe.name)}</h2>${cuisineTag(recipe)}</div></div><p class="food-order-hint">${esc(recipe.short)}</p><div class="food-patience-head"><span>客人耐心</span><strong id="food-patience-text">${seconds(order.patienceMs)} 秒</strong></div><div class="food-patience" role="progressbar" aria-label="顾客耐心" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" id="food-patience-bar"><span></span></div><small class="food-drop-hint">成品可拖到这里交付</small></section>
        <section class="food-workbench" data-drop="prep" aria-labelledby="food-work-title"><div class="food-panel-label">操作台 <span>${ready ? '可以交付' : cooking ? '注意火候' : '按顺序操作'}</span></div><h2 id="food-work-title" class="food-sr-only">制作${esc(recipe.name)}</h2><ol class="food-steps">${recipe.steps.map((item, index) => `<li class="${index < order.stepIndex ? 'is-done' : index === order.stepIndex && !ready ? 'is-current' : ''}"><span>${index < order.stepIndex ? '✓' : index + 1}</span><div><strong>${esc(item.label)}</strong>${item.type === 'cook' ? `<small>${esc(item.method)} · ${item.seconds.toFixed(1)} 秒＋${item.grace.toFixed(1)} 秒宽限</small>` : item.hint ? `<small>${esc(item.hint)}</small>` : ''}</div></li>`).join('')}</ol>
          <div class="food-station ${cooking ? 'is-cooking' : ''} ${ready ? 'is-ready' : ''}">${ready ? `<button type="button" class="food-finished-dish" data-food-action="deliver" data-food-drag="dish" aria-label="交付${esc(recipe.name)}，也可拖给顾客">${svg(recipe.art, 'food-station-art', recipe.name)}<span>完成！交给客人</span></button>` : `${svg(cooking ? 'assets/food/utensils.svg#pot' : 'assets/food/utensils.svg#board', 'food-station-art', cooking ? '烹饪锅具' : '备料操作台')}<span id="food-cook-status">${cooking ? '烹饪中，留意成熟时间' : order.stage === 'ingredients' ? '先从食材架备料' : `下一步：${esc(step?.label || '')}`}</span>`}${cooking ? '<div class="food-cook-track"><span id="food-cook-bar"></span></div>' : ''}</div>
          <div class="food-work-actions"><button type="button" class="food-secondary" data-food-action="act" id="food-act-button" ${order.stage === 'ingredients' || ready ? 'disabled' : ''}>${ready ? '已完成装盘' : order.stage === 'ingredients' ? '请先备齐食材' : cooking ? '查看火候' : step?.type === 'cook' ? `开始${esc(step.method)}` : esc(step?.label || '继续')}</button><button type="button" class="food-primary" data-food-action="deliver" ${ready ? '' : 'disabled'}>交给客人 <span>→</span></button></div>
        </section>
        <section class="food-pantry" aria-labelledby="food-pantry-title"><div class="food-panel-label">本单食材架 <span>${order.selected.length} / ${recipe.ingredients.length}</span></div><h2 id="food-pantry-title">选择 ${esc(recipe.name)} 所需食材</h2><p>顺序不限；选错扣 3 秒耐心，重复选择不处罚。</p><div class="food-ingredients">${order.options.map(id => { const item = INGREDIENT_MAP[id]; const selected = order.selected.includes(id); return `<button type="button" class="food-ingredient ${selected ? 'is-selected' : ''}" data-ingredient="${id}" data-food-drag="ingredient" ${selected || order.stage !== 'ingredients' ? 'disabled' : ''} aria-pressed="${selected}">${svg(ingredientArt(id), 'food-ingredient-art', item.name)}<span>${esc(item.name)}</span>${selected ? '<b aria-hidden="true">✓</b>' : ''}</button>`; }).join('')}</div><div class="food-shared-note"><b>共用食材库</b><span>鸡、米、肉馅、姜葱和调味料会在不同菜系中反复出现，便于比较做法。</span></div></section>
      </div><div class="food-message food-message-${engine.message.kind}" id="food-message" role="status">${esc(engine.message.text)}</div><p class="food-keyboard-note">键盘：Tab 选择按钮，Enter / Space 操作，P 暂停。烹饪成熟后仍需点击出锅。</p>`;
  }

  pausedMarkup() {
    const order = this.engine.current;
    return `<section class="food-pause-card" aria-labelledby="food-pause-title"><span class="food-eyebrow">厨房已暂歇</span><h1 id="food-pause-title">游戏已暂停</h1><p>全局倒计时、客人耐心与锅具时间都已冻结，不会趁你离开时偷跑。</p><div class="food-pause-order">${svg(order.recipe.art, 'food-pause-art', order.recipe.name)}<div><span>当前第 ${order.number} 单</span><h2>${esc(order.recipe.name)}</h2><p>剩余 ${seconds(this.engine.remainingMs)} 秒 · 当前 ${this.engine.score} 分</p></div></div><div class="food-pause-actions"><button type="button" class="food-primary" data-food-action="resume">继续烹饪 <span>→</span></button><button type="button" class="food-secondary" data-food-action="finish">提前结算</button><a href="#home">离开厨房</a></div><small>也可以按 P 继续；切回可见页面后需要手动恢复。</small></section>`;
  }

  resultMarkup() {
    const result = this.engine.getResult();
    const learned = result.discovered.map(id => RECIPE_MAP[id]);
    const facts = learned.length ? learned : this.engine.menu.slice(0, 3);
    return `<section class="food-result" aria-labelledby="food-result-title"><div class="food-result-head"><span class="food-eyebrow">本局打烊 · 学习成果</span><h1 id="food-result-title">${result.delivered ? '好味上桌，辛苦了！' : '再练一次，火候会更熟！'}</h1><p>本局从 6 道菜单中持续接单，共完成 ${result.orders} 次点单。</p><strong class="food-final-score">${result.score}<small>分</small></strong><span class="food-best-label">本机最佳 ${this.record.bestScore} 分</span></div><dl class="food-result-stats"><div><dt>成功交付</dt><dd>${result.delivered}<small>单</small></dd></div><div><dt>本局菜单发现</dt><dd>${result.discovered.length}<small>/ ${result.menuCount}</small></dd></div><div><dt>最高连击</dt><dd>${result.bestCombo}<small>单</small></dd></div><div><dt>失误 / 失败</dt><dd>${result.mistakes}<small> / ${result.failed}</small></dd></div></dl><div class="food-new-discoveries"><h2>${this.roundNew.length ? '新发现已收入图鉴' : '本局美食图鉴'}</h2><p>${this.roundNew.length ? this.roundNew.map(id => esc(RECIPE_MAP[id].name)).join('、') : learned.length ? learned.map(recipe => esc(recipe.name)).join('、') : '成功交付一道菜后，就会立即点亮对应图鉴。'}</p></div><section class="food-culture-recap" aria-labelledby="food-recap-title"><div class="food-section-head"><div><span class="food-section-kicker">带走一点风味知识</span><h2 id="food-recap-title">不只是快，还要读懂这道菜</h2></div></div><div class="food-recap-grid">${facts.map(recipe => `<article>${svg(recipe.art, 'food-recap-art', recipe.name)}${cuisineTag(recipe)}<h3>${esc(recipe.name)}</h3><p>${esc(recipe.culture)}</p></article>`).join('')}</div></section><div class="food-result-actions"><button type="button" class="food-primary" data-food-action="restart">换一份菜单，再来一局 <span>→</span></button><a class="food-secondary" href="#topics/food">返回饮食主题</a><a href="#home">回文化地图</a></div>${this.storageWarning ? '<p class="food-storage-warning">浏览器未允许本机存储：本次图鉴与成绩只保留在当前页面。</p>' : '<p class="food-disclaimer">图鉴、最佳成绩与游玩次数仅保存在本机浏览器，不上传；进行中的订单不会保存。</p>'}</section>`;
  }

  updateClock() {
    if (this.disposed || this.engine.phase !== 'running' || !this.engine.current) return;
    const engine = this.engine;
    const order = engine.current;
    const time = this.screen.querySelector('#food-time');
    if (!time) return;
    time.textContent = seconds(engine.remainingMs);
    time.closest('.food-time-block')?.classList.toggle('is-urgent', engine.remainingMs <= 10000);
    const timeBar = this.screen.querySelector('#food-time-bar');
    if (timeBar) timeBar.style.transform = `scaleX(${Math.max(0, engine.remainingMs / GAME_DURATION_MS)})`;
    const patienceText = this.screen.querySelector('#food-patience-text');
    if (patienceText) patienceText.textContent = `${seconds(order.patienceMs)} 秒`;
    const patienceBar = this.screen.querySelector('#food-patience-bar');
    if (patienceBar) {
      const ratio = Math.max(0, order.patienceMs / order.maxPatienceMs);
      patienceBar.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      patienceBar.classList.toggle('is-urgent', ratio <= 0.25);
      patienceBar.querySelector('span').style.transform = `scaleX(${ratio})`;
    }
    if (!order.cooking) return;
    const cooking = order.cooking;
    const remaining = cooking.durationMs - cooking.elapsedMs;
    const progress = Math.min(1, cooking.elapsedMs / cooking.durationMs);
    const cookBar = this.screen.querySelector('#food-cook-bar');
    if (cookBar) cookBar.style.transform = `scaleX(${progress})`;
    const status = this.screen.querySelector('#food-cook-status');
    const step = order.recipe.steps[order.stepIndex];
    if (status) status.textContent = remaining > 0 ? `${step.method}中 · 约 ${seconds(remaining)} 秒成熟` : `已成熟，点击出锅！宽限剩余 ${seconds(cooking.durationMs + cooking.graceMs - cooking.elapsedMs)} 秒`;
    const act = this.screen.querySelector('#food-act-button');
    if (act) {
      act.textContent = remaining > 0 ? `烹饪中 ${seconds(remaining)} 秒 · 查看火候` : `出锅：${step.label}`;
      act.classList.toggle('is-ready', remaining <= 0);
    }
  }

  startDrag(event) {
    if (this.engine.phase !== 'running' || event.button !== 0) return;
    const element = event.target.closest('[data-food-drag]');
    if (!element || element.disabled) return;
    this.drag = { element, pointerId: event.pointerId, type: element.dataset.foodDrag, id: element.dataset.ingredient || '', x: event.clientX, y: event.clientY, active: false, ghost: null };
    try { element.setPointerCapture(event.pointerId); } catch (error) { /* 不支持捕获时仍可使用点击 */ }
  }

  moveDrag(event) {
    const drag = this.drag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (!drag.active && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 9) return;
    if (!drag.active) {
      drag.active = true;
      const ghost = document.createElement('div');
      ghost.className = 'food-drag-ghost';
      ghost.textContent = drag.type === 'ingredient' ? INGREDIENT_MAP[drag.id].name : this.engine.current.recipe.name;
      document.body.appendChild(ghost);
      drag.ghost = ghost;
    }
    event.preventDefault();
    drag.ghost.style.transform = `translate(${event.clientX + 12}px, ${event.clientY + 12}px)`;
  }

  endDrag(event) {
    const drag = this.drag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.active) {
      const target = document.elementFromPoint(event.clientX, event.clientY);
      const drop = target?.closest('[data-drop]');
      let completed = false;
      if (drop && drag.type === 'ingredient' && drop.dataset.drop === 'prep') {
        this.engine.selectIngredient(drag.id);
        completed = true;
      } else if (drop && drag.type === 'dish' && drop.dataset.drop === 'customer') {
        this.engine.deliver();
        completed = true;
      }
      this.suppressClickUntil = performance.now() + 250;
      this.suppressClickTarget = drag.element;
      this.clearDrag();
      if (completed) this.render();
      else this.live.textContent = '已取消拖拽，不产生处罚；也可以直接点击按钮完成。';
    } else this.clearDrag();
  }

  clearDrag() {
    if (this.drag?.ghost) this.drag.ghost.remove();
    this.drag = null;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    this.root.removeEventListener('click', this.onClick);
    this.root.removeEventListener('pointerdown', this.onPointerDown);
    document.removeEventListener('pointermove', this.onPointerMove);
    document.removeEventListener('pointerup', this.onPointerUp);
    document.removeEventListener('pointercancel', this.onPointerCancel);
    document.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.clearDrag();
  }
}

function RECIPES_FOR(cuisine) {
  return Object.values(RECIPE_MAP).filter(recipe => recipe.cuisine === cuisine);
}

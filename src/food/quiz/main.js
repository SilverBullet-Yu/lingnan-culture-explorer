/* 岭南美食合成猜菜 · 游戏主逻辑。
 * 状态契约（务必与 UI 文案保持一致，参考经验 100021562）：
 *  - 答对：combo += 1（再算倍率），score += round(100 * mult)，time 上限 60s，关闭文化卡后进入下一题
 *  - 答错：score = max(0, score-30)，combo = 0，不扣倒计时，食材归还，不泄露配方
 *  - 每轮手牌 = 目标菜的全部食材 + 干扰项凑满 7 张（保证可解，参考经验 100028003）
 *  - 目标提示只显示去地区前缀的菜名，不泄露灶台（参考经验 100021562 文案一致性）
 */
import './style.css';
import '../../styles/bgm.css';
import { opening, playing, result, gallery, recipePage, cultureCard, icon } from './views.js';
import {
  RECIPES, RECIPE_MAP, INGREDIENT_POOL,
  comboKey, difficultyForCorrectCount, comboMultiplier,
} from '../data/recipes.js';
import {
  QUIZ_HIGH_KEY, QUIZ_UNLOCKED_KEY,
  readQuizState, saveQuizParticipation, saveQuizDish, saveQuizResult,
} from './record.js';


/* ---------- 状态 ---------- */
const state = {
  phase: 'idle',            // idle | playing | culture | result | gallery
  galleryFrom: 'idle',
  score: 0,
  combo: 0,
  bestCombo: 0,
  correctCount: 0,          // 本局累计答对（驱动难度池）
  timeLeft: 60_000,
  target: null,             // 目标菜谱对象
  lastTargetId: null,       // 避免连续重复
  hand: [],                 // 7 张食材卡片（字符串）
  slots: [],                // 合成槽（长度随目标菜所需食材数变化）
  selectedStove: null,      // region id
  answered: [],             // 本局答对的菜谱
  savedDish: null,          // 只认本局答对且图鉴写入成功的菜
  ...readQuizState(),
  newRecord: false,         // 本局结算是否真的刷新了历史最高
  timer: null,
  lastTick: 0,
};

/* ---------- 抽题 & 发牌 ---------- */
function pickTarget() {
  const diff = difficultyForCorrectCount(state.correctCount);
  // 放宽难度或重复限制时也只在本次入口的菜谱中选择。
  const candidates = targetRecipes.filter(r => r.id !== state.lastTargetId);
  const byDiff = candidates.filter(r => r.difficulty === diff);
  const lockedByDiff = byDiff.filter(r => !state.unlocked.has(r.id));
  const lockedAny = candidates.filter(r => !state.unlocked.has(r.id));
  let pool;
  if (lockedByDiff.length) pool = lockedByDiff;
  else if (lockedAny.length) pool = lockedAny;
  else if (byDiff.length) pool = byDiff;
  else pool = candidates.length ? candidates : targetRecipes;
  const target = pool[Math.floor(Math.random() * pool.length)];
  state.target = target;
  state.lastTargetId = target.id;
  // 手牌：目标的全部食材 + 从食材池里挑不重复、且不属于目标组合的干扰项，凑满 7 张
  const targetSet = new Set(target.ingredients);
  const distractors = INGREDIENT_POOL.filter(i => !targetSet.has(i));
  shuffle(distractors);
  const need = Math.max(0, 7 - target.ingredients.length);
  const hand = [...target.ingredients, ...distractors.slice(0, need)];
  shuffle(hand);
  state.hand = hand;
  // 合成槽数量 = 目标菜所需食材数（2 至 5 份）
  state.slots = Array(target.ingredients.length).fill(null);
  state.selectedStove = null;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* ---------- 判定 ---------- */
function judge() {
  if (state.phase !== 'playing') return;
  const needCount = state.target.ingredients.length;
  if (state.slots.some(s => s === null)) { toast(`请放入 ${needCount} 份食材`, 'bad'); return; }
  if (!state.selectedStove) { toast('请选择一个灶台', 'bad'); return; }
  if (!state.participated) state.participated = saveQuizParticipation();
  const chosenCombo = comboKey(state.slots);
  const isCorrect =
    chosenCombo === comboKey(state.target.ingredients) &&
    state.selectedStove === state.target.region;
  if (isCorrect) onCorrect();
  else onWrong(explainWrong(state.target.ingredients, state.slots, state.selectedStove, state.target.region));
}

// 提交时槽位已满且手牌不重复，只提示多余食材，不透露缺少的食材。
function explainWrong(targetIng, chosenIng, chosenStove, targetStove) {
  const extra = chosenIng.filter(i => !targetIng.includes(i));
  if (!extra.length) {
    return { level: 'stove', text: `食材放对了！灶台选错了，这道菜实际属于 ${targetStove} 风味` };
  }
  if (chosenStove === targetStove) {
    return { level: 'ingredient', text: `灶台选对了，但不需要 ${extra.join('、')}` };
  }
  return { level: 'both', text: `这道菜不需要 ${extra.join('、')}` };
}

function onWrong(diag) {
  state.score = Math.max(0, state.score - 30);
  state.combo = 0;
  state.slots.forEach((s, i) => { if (s !== null) { state.hand.push(s); state.slots[i] = null; } });
  state.selectedStove = null;
  render();
  toast(diag.text, 'bad', 3200);
}

function onCorrect() {
  state.combo += 1;
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  const gain = Math.round(100 * comboMultiplier(state.combo));
  state.score += gain;
  state.correctCount += 1;
  state.timeLeft = Math.min(state.timeLeft + 8_000, 60_000);
  const recipe = state.target;
  const saved = saveQuizDish(recipe.id);
  if (saved) {
    state.unlocked.add(recipe.id);
    state.savedDish = recipe.id;
  } else {
    state.unsaved = true;
  }
  state.answered.push(recipe);
  render();
  showCultureCard(recipe, gain, saved); // 关闭后自动进入下一题
}

/* ---------- 倒计时 ----------
   rAF 在后台标签页不执行，回到前台时首帧的 now 会直接跳到当前时刻；
   因此切后台必须停表并在恢复时重置起点，否则离线时长会被一次性扣进倒计时。 */
function startTimer() {
  stopTimer();
  state.lastTick = performance.now();
  state.timer = requestAnimationFrame(function loop(now) {
    const dt = now - state.lastTick;
    state.lastTick = now;
    const previousSecond = Math.ceil(state.timeLeft / 1000);
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      finish();
      return;
    }
    if (Math.ceil(state.timeLeft / 1000) !== previousSecond) updateHud();
    state.timer = requestAnimationFrame(loop);
  });
}
function stopTimer() { if (state.timer) { cancelAnimationFrame(state.timer); state.timer = null; } }
/* 挂起 / 恢复：文化卡与后台标签页共用这一对入口，恢复时由 startTimer 重置 lastTick */
function suspendTimer() {
  stopTimer();
}
function resumeTimer() {
  if (state.phase !== 'playing' || document.hidden) return;
  startTimer();
}

/* ---------- 流程 ---------- */
function startGame() {
  state.phase = 'playing';
  state.score = 0; state.combo = 0; state.bestCombo = 0; state.correctCount = 0;
  state.timeLeft = 60_000; state.answered = []; state.lastTargetId = null;
  state.savedDish = null;
  state.newRecord = false;
  state.unsaved = false;
  pickTarget();
  render();
  startTimer();
}

function finish() {
  stopTimer();
  state.phase = 'result';
  // 本局得分始终可见，历史最高、图鉴和文化章只认落盘的结果。
  const result = saveQuizResult(state.score, state.savedDish, state.correctCount);
  state.unsaved ||= !result.saved;
  state.newRecord = result.newRecord;
  Object.assign(state, readQuizState());
  render();
}

// 弹窗保留当前选料。取消或按 Esc 时恢复这一题，确认后直接回开场，不触发结算。
function askToLeave() {
  const dialog = app().querySelector('.exit-dialog');
  cancelDrag?.();
  suspendTimer();
  state.phase = 'leaving';
  dialog.addEventListener('close', () => {
    if (dialog.returnValue !== 'leave') {
      state.phase = 'playing';
      resumeTimer();
      return;
    }
    state.phase = 'idle';
    state.score = 0; state.combo = 0; state.bestCombo = 0; state.correctCount = 0;
    state.answered = []; state.slots = []; state.hand = []; state.selectedStove = null;
    state.savedDish = null;
    render();
    app().querySelector('#btn-start').focus();
  }, { once: true });
  dialog.showModal();
}

/* ---------- 渲染 ---------- */
const app = () => document.getElementById('app');
// 同源外壳只传回站内锚点。独立打开没有外壳，返回主站地图。
const host = window.frameElement?.classList.contains('food-quiz-frame') ? window.frameElement : null;
const intro = new Map([
  ['#explore/guangzhou', RECIPE_MAP['yuefu-xiajiao']],
  ['#explore/chaoshan', RECIPE_MAP['chaoshan-guotiao']],
  ['#explore/heyuan', RECIPE_MAP['hakka-niangdoufu']],
]).get(host?.dataset.return);
const targetRecipes = intro ? RECIPES.filter(r => r.region === intro.region) : RECIPES;
function leaveTable(className) {
  const link = document.createElement('a');
  link.className = className;
  link.target = '_top';
  link.href = host ? window.parent.location.href.split('#')[0] + '#' + host.dataset.return.slice(1) : './#home';
  link.innerHTML = icon('back');
  const label = host?.dataset.returnLabel || '返回地图';
  const [destination, topic] = label.split(' · ');
  link.append(destination);
  if (topic) {
    const detail = document.createElement('span');
    detail.className = 'back-topic';
    detail.textContent = ' · ' + topic;
    link.append(detail);
    link.setAttribute('aria-label', label);
  }
  return link.outerHTML;
}

// 局内计时结束等重绘会替换整桌，旧食材的拖动也随之结束。
let cancelDrag = null;
function render() {
  cancelDrag?.();
  const root = app();
  if (state.phase === 'playing') {
    root.innerHTML = playing(state, fmtTime(state.timeLeft));
  } else {
    const back = leaveTable('back tag back-map journey-slip');
    if (state.phase === 'idle') root.innerHTML = opening(state, back, intro);
    else if (state.phase === 'gallery') root.innerHTML = gallery(state, back);
    else if (state.phase === 'result') root.innerHTML = result(state, back);
  }
  host?.dispatchEvent(new CustomEvent('food-toolbar', { detail: root.querySelector('.table-actions') }));
}

/* ---------- 交互绑定（仅在初始化时绑定一次，避免每次 render 叠加监听器导致一次点击多次触发） ---------- */
/* 拖拽放入后会补发一次合成 click：只吞掉「同一次拖拽的源卡片」在极短窗口内的那次点击，
   其余点击照常处理，避免把用户紧接着点的“合成提交”也吞掉。 */
let suppressClickTarget = null;
let suppressClickUntil = 0;
function initInteractions() {
  document.addEventListener('click', (e) => {
    const swallow = suppressClickTarget
      && performance.now() < suppressClickUntil
      && (e.target === suppressClickTarget || suppressClickTarget.contains(e.target));
    suppressClickTarget = null;
    if (swallow || state.phase === 'culture' || state.phase === 'leaving') return;
    if (e.target.id === 'btn-start') { startGame(); return; }
    const el = e.target.closest('[data-act]');
    if (e.target.id === 'btn-gallery-start' || el?.dataset.act === 'gallery') {
      state.galleryFrom = state.phase;
      state.phase = 'gallery';
      render();
      const current = app().querySelector('.gcard[aria-pressed="true"]');
      (current || app().querySelector('[data-act="close-gallery"]')).focus();
      return;
    }
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'help') {
      const rules = app().querySelector('.rules');
      rules.showModal();
      rules.scrollTop = 0;
      return;
    }
    if (act === 'submit') return judge();
    if (act === 'stove') {
      state.selectedStove = el.dataset.region;
      render();
      app().querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      return;
    }
    if (act === 'restart') return startGame();
    if (act === 'exit') return askToLeave();
    if (act === 'from-gallery-start') return startGame();
    if (act === 'close-gallery') {
      state.phase = state.galleryFrom;
      render();
      app().querySelector(state.phase === 'idle' ? '#btn-gallery-start' : '[data-act="gallery"]').focus();
      return;
    }
    if (act === 'gcard') {
      const dish = RECIPE_MAP[el.dataset.id];
      if (!dish || !state.unlocked.has(dish.id)) return;
      app().querySelector('.gcard[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
      el.setAttribute('aria-pressed', 'true');
      const detail = app().querySelector('.detail');
      detail.innerHTML = recipePage(dish, state.answered);
      detail.scrollTop = 0;
      return;
    }
    if (act === 'hand') {
      const index = Number(el.dataset.hand);
      placeFromHand(index);
      const next = state.slots.includes(null) ? '[data-hand="' + Math.min(index, state.hand.length - 1) + '"]' : '.stove';
      app().querySelector(next).focus({ preventScroll: true });
      return;
    }
    if (act === 'slot') {
      const index = Number(el.dataset.slot);
      if (!state.slots[index]) return;
      returnToHand(index);
      app().querySelector('[data-hand="' + (state.hand.length - 1) + '"]').focus({ preventScroll: true });
    }
  });
  bindDrag();
  /* 切到后台停表，回到前台恢复；文化卡打开期间由卡片自己挂起，这里不抢 */
  document.addEventListener('visibilitychange', () => {
    if (state.phase !== 'playing') return;
    if (document.hidden) suspendTimer();
    else resumeTimer();
  });
  window.addEventListener?.('storage', (event) => {
    if (event.key !== null && event.key !== QUIZ_HIGH_KEY && event.key !== QUIZ_UNLOCKED_KEY) return;
    const previousUnlocked = state.unlocked;
    const latest = readQuizState();
    if (latest.readError) return;
    if (event.key === null) {
      state.unlocked = latest.unlocked;
      state.highScore = latest.highScore;
    } else if (event.key === QUIZ_UNLOCKED_KEY) {
      state.unlocked = event.newValue === null || latest.unlocked.size === 0
        ? latest.unlocked
        : new Set([...state.unlocked, ...latest.unlocked]);
    } else {
      state.highScore = event.newValue === null ? latest.highScore : Math.max(state.highScore, latest.highScore);
    }
    state.participated = latest.participated;
    state.completed = latest.completed;
    state.readError = latest.readError;
    if (state.phase === 'gallery' && [...previousUnlocked].some(id => !state.unlocked.has(id))) {
      state.phase = state.galleryFrom;
      render();
      return;
    }
    if (state.phase !== 'playing' && state.phase !== 'culture' && state.phase !== 'leaving') render();
  });
}

function placeFromHand(handIdx) {
  const empty = state.slots.indexOf(null);
  if (empty === -1) { toast('备菜碟已满，点一下碟里的食材可放回', 'bad'); return; }
  state.slots[empty] = state.hand[handIdx];
  state.hand.splice(handIdx, 1);
  render();
}
function returnToHand(slotIdx) {
  if (state.slots[slotIdx] === null) return;
  state.hand.push(state.slots[slotIdx]);
  state.slots[slotIdx] = null;
  render();
}

/* 一次拖动由按下食材的主指针完成。失焦或取消时只撤去预览，不更改所选食材。 */
function bindDrag() {
  let active = null;
  const onDown = (event) => {
    const card = event.target.closest('[data-hand]');
    if (!card || active || event.button !== 0 || !event.isPrimary) return;
    suppressClickTarget = null;
    active = { card, id: event.pointerId, x: event.clientX, y: event.clientY, ghost: null };
    cancelDrag = cleanupDrag;
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
    window.addEventListener('blur', cleanupDrag);
  };
  const onMove = (event) => {
    if (event.pointerId !== active.id) return;
    const { card, x, y } = active;
    if (!active.ghost) {
      if (Math.abs(event.clientX - x) <= 6 && Math.abs(event.clientY - y) <= 6) return;
      const ghost = card.cloneNode(true);
      ghost.inert = true;
      ghost.classList.add('ghost');
      ghost.style.width = card.offsetWidth + 'px';
      document.body.appendChild(ghost);
      active.ghost = ghost;
    }
    active.ghost.style.left = event.clientX + 'px';
    active.ghost.style.top = event.clientY + 'px';
    highlightSlot(event);
  };
  const cleanupDrag = () => {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('pointercancel', onCancel);
    window.removeEventListener('blur', cleanupDrag);
    active.ghost?.remove();
    clearSlotHighlight();
    active = null;
    cancelDrag = null;
  };
  const onCancel = (event) => {
    if (event.pointerId === active.id) cleanupDrag();
  };
  const onUp = (event) => {
    if (event.pointerId !== active.id) return;
    const { card, ghost } = active;
    cleanupDrag();
    if (!ghost || !card.isConnected || state.phase !== 'playing') return;
    // 在原食材处松手也属于拖动，避免紧随其后的点击又自动选料。
    suppressClickTarget = card;
    suppressClickUntil = performance.now() + 300;
    const slot = slotAtPoint(event.clientX, event.clientY);
    if (slot === null || state.slots[slot] !== null) return;
    const index = Number(card.dataset.hand);
    state.slots[slot] = state.hand[index];
    state.hand.splice(index, 1);
    render();
  };
  app().addEventListener('pointerdown', onDown);
}

function slotAtPoint(x, y) {
  const el = document.elementFromPoint(x, y);
  const slot = el && el.closest('[data-slot]');
  return slot ? parseInt(slot.dataset.slot, 10) : null;
}
function highlightSlot(pt) {
  clearSlotHighlight();
  const i = slotAtPoint(pt.clientX, pt.clientY);
  if (i !== null) {
    const el = document.querySelector(`[data-slot="${i}"]`);
    if (el && state.slots[i] === null) el.classList.add('over');
  }
}
function clearSlotHighlight() {
  document.querySelectorAll('.slot.over').forEach(e => e.classList.remove('over'));
}

/* ---------- 文化卡弹层 ---------- */
function showCultureCard(recipe, gain, saved) {
  state.phase = 'culture';
  suspendTimer();
  app().inert = true;
  const mask = document.createElement('div');
  mask.className = 'modal-mask';
  mask.innerHTML = cultureCard(recipe, gain, saved);
  document.body.appendChild(mask);
  const ok = mask.querySelector('[data-act="culture-ok"]');
  ok.focus();
  mask.addEventListener('click', (e) => {
    if (e.target !== ok && e.target !== mask) return;
    mask.remove();
    app().inert = false;
    state.phase = 'playing';
    pickTarget();
    render();
    resumeTimer();
    app().querySelector('.submit-btn').focus();
  });
}

/* ---------- HUD / 工具 ---------- */
function updateHud() {
  const t = document.getElementById('stat-time');
  if (t) {
    t.querySelector('b').textContent = fmtTime(state.timeLeft);
    t.classList.toggle('low', state.timeLeft <= 10_000);
  }
}
function fmtTime(ms) { return Math.ceil(ms / 1000) + ' 秒'; }

let toastTimer = null;
function toast(msg, kind, durationMs = 1800) {
  const el = document.querySelector('.toast');
  el.textContent = msg;
  el.className = 'toast show ' + (kind || '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), durationMs);
}

/* ---------- 启动 ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initInteractions();
  render();
});
